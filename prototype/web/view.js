// @ts-check
/** @typedef {import('./judge.js').Photo} Photo */
/** @typedef {'eye' | 'af' | 'centre'} Anchor */
/** Shared by every photo shown with it: `scale` is screen pixels per photo pixel, and the offset counts from each photo's own anchor.
 * @typedef {{fit: boolean, scale: number, dx: number, dy: number}} View */

const MAX_SCALE = 4;
const PREVIEW_WIDTH = 1620;
const REGION = 2600;

/** @param {Photo} photo @param {Anchor} anchor @returns {[number, number]} */
export function anchorOf(photo, anchor) {
  const af = photo.af[0] ?? photo.tracking;
  const focus = af && /** @type {[number, number]} */ ([af[0] + af[2] / 2, af[1] + af[3] / 2]);
  const at = (anchor === 'eye' && photo.eye) || (anchor !== 'centre' && focus) || [0.5, 0.5];
  return [at[0] * photo.width, at[1] * photo.height];
}

/** @param {Photo} photo @param {number} w @param {number} h */
export const fitScale = (photo, w, h) => Math.min(w / photo.width, h / photo.height);

/** Where the photo lands on a w × h screen area. Edges stay outside unless the photo is smaller than the area.
 * @param {Photo} photo @param {View} view @param {Anchor} anchor @param {number} w @param {number} h */
export function place(photo, view, anchor, w, h) {
  const scale = view.fit ? fitScale(photo, w, h) : view.scale;
  const [ax, ay] = anchorOf(photo, anchor);
  /** @param {number} centre @param {number} size @param {number} area */
  const start = (centre, size, area) => {
    const length = size * scale;
    return length <= area ? (area - length) / 2 : Math.min(0, Math.max(area - length, area / 2 - centre * scale));
  };
  return { scale, x: start(ax + view.dx, photo.width, w), y: start(ay + view.dy, photo.height, h) };
}

/** Keeps the photo point under (px, py) still. @param {Photo} photo @param {View} view @param {Anchor} anchor
 * @param {number} w @param {number} h @param {number} px @param {number} py @param {number} scale @returns {View} */
export function zoomAt(photo, view, anchor, w, h, px, py, scale) {
  const now = place(photo, view, anchor, w, h);
  const smallest = fitScale(photo, w, h);
  if (scale <= smallest * 1.001) return { ...view, fit: true };
  const next = Math.min(MAX_SCALE, scale);
  const [ax, ay] = anchorOf(photo, anchor);
  const [ix, iy] = [(px - now.x) / now.scale, (py - now.y) / now.scale];
  return { fit: false, scale: next, dx: ix + (w / 2 - px) / next - ax, dy: iy + (h / 2 - py) / next - ay };
}

/** @param {Photo} photo @param {View} view @param {Anchor} anchor @param {number} w @param {number} h @param {number} mx @param {number} my @returns {View} */
export function pan(photo, view, anchor, w, h, mx, my) {
  const now = place(photo, view, anchor, w, h);
  const [ax, ay] = anchorOf(photo, anchor);
  return { fit: view.fit, scale: view.scale, dx: (w / 2 - now.x - mx) / now.scale - ax, dy: (h / 2 - now.y - my) / now.scale - ay };
}

/** @param {string} kind @param {number} id */
const url = (kind, id) => `/image/${kind}/${id}`;

/** Decoded pictures, oldest released first. Full photos are large, so only a few stay. */
class Shelf {
  /** @param {number} limit @param {() => void} changed */
  constructor(limit, changed) {
    this.limit = limit;
    this.changed = changed;
    /** @type {Map<string, {bitmap: ImageBitmap | null}>} */
    this.items = new Map();
  }

  /** @param {string} key @param {() => Promise<ImageBitmap>} load */
  get(key, load) {
    const known = this.items.get(key);
    if (known) {
      this.items.delete(key);
      this.items.set(key, known);
      return known.bitmap;
    }
    /** @type {{bitmap: ImageBitmap | null}} */
    const entry = { bitmap: null };
    this.items.set(key, entry);
    load().then((bitmap) => {
      if (this.items.get(key) !== entry) return bitmap.close();
      entry.bitmap = bitmap;
      this.changed();
    }, () => this.items.delete(key));
    for (const [old, { bitmap }] of this.items) {
      if (this.items.size <= this.limit) break;
      this.items.delete(old);
      bitmap?.close();
    }
    return null;
  }
}

export class Painter {
  /** @param {() => void} changed */
  constructor(changed) {
    this.previews = new Shelf(60, changed);
    this.fulls = new Shelf(5, changed);
    this.regions = new Shelf(48, changed);
  }

  /** @param {Photo} photo */
  preview(photo) {
    return this.previews.get(String(photo.id), () => fetchBlob(url('preview', photo.id)).then((b) => createImageBitmap(b)));
  }

  /** @param {Photo} photo */
  full(photo) {
    return this.fulls.get(String(photo.id), () => fetchBlob(url('full', photo.id)).then((b) => createImageBitmap(b)));
  }

  /** @param {Photo} photo @param {number} cx @param {number} cy */
  region(photo, cx, cy) {
    const [w, h] = [Math.min(REGION, photo.width), Math.min(REGION, photo.height)];
    const step = REGION / 4;
    const x = Math.round(Math.min(photo.width - w, Math.max(0, Math.round((cx - w / 2) / step) * step)));
    const y = Math.round(Math.min(photo.height - h, Math.max(0, Math.round((cy - h / 2) / step) * step)));
    const bitmap = this.regions.get(`${photo.id}/${x}/${y}`, () => fetchBlob(url('full', photo.id)).then((b) => createImageBitmap(b, x, y, w, h)));
    return { bitmap, x, y, w, h };
  }

  /** @param {HTMLCanvasElement} canvas @param {Photo} photo @param {View} view @param {Anchor} anchor
   * @param {Set<string>} layers @param {'full' | 'region'} detail */
  draw(canvas, photo, view, anchor, layers, detail) {
    const [w, h] = resize(canvas);
    const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    const { scale, x, y } = place(photo, view, anchor, w, h);
    context.clearRect(0, 0, w, h);
    context.imageSmoothingEnabled = scale < 2;
    context.imageSmoothingQuality = 'high';
    const preview = this.preview(photo);
    if (preview) context.drawImage(preview, x, y, photo.width * scale, photo.height * scale);
    let ready = preview !== null;
    if (scale > PREVIEW_WIDTH / photo.width) {
      if (detail === 'full') {
        const full = this.full(photo);
        ready = full !== null;
        if (full) context.drawImage(full, x, y, photo.width * scale, photo.height * scale);
      } else {
        const part = this.region(photo, (w / 2 - x) / scale, (h / 2 - y) / scale);
        ready = part.bitmap !== null;
        if (part.bitmap) context.drawImage(part.bitmap, x + part.x * scale, y + part.y * scale, part.w * scale, part.h * scale);
      }
    }
    canvas.dataset.ready = String(ready);
    this.overlay(context, photo, layers, scale, x, y);
  }

  /** @param {CanvasRenderingContext2D} context @param {Photo} photo @param {Set<string>} layers @param {number} scale @param {number} x @param {number} y */
  overlay(context, photo, layers, scale, x, y) {
    const style = getComputedStyle(document.documentElement);
    const unit = devicePixelRatio;
    const [w, h] = [photo.width * scale, photo.height * scale];
    /** @param {string} name @param {import('./judge.js').Box} box @param {number} width @param {number[]} dash */
    const rect = (name, box, width, dash) => {
      context.strokeStyle = style.getPropertyValue(name);
      context.lineWidth = width * unit;
      context.setLineDash(dash.map((d) => d * unit));
      context.strokeRect(x + box[0] * w, y + box[1] * h, box[2] * w, box[3] * h);
      context.setLineDash([]);
    };
    if (layers.has('bird')) photo.birds.forEach((b, i) => rect('--bird', b.box, i === photo.main_bird ? 2 : 1, []));
    if (layers.has('af')) {
      photo.af.slice(0, 50).forEach((box) => rect('--af', box, 1.5, []));
      if (photo.tracking) rect('--af', photo.tracking, 1, [3, 3]);
    }
    const eye = photo.head?.eye;
    if (layers.has('eye') && eye && photo.head) {
      const reach = Math.hypot((eye[0] - photo.head.beak[0]) * w, (eye[1] - photo.head.beak[1]) * h);
      context.strokeStyle = style.getPropertyValue('--eye');
      context.lineWidth = 2 * unit;
      context.beginPath();
      context.arc(x + eye[0] * w, y + eye[1] * h, Math.max(5 * unit, reach * 0.45), 0, Math.PI * 2);
      context.stroke();
    }
  }
}

/** @param {HTMLCanvasElement} canvas @returns {[number, number]} */
export function resize(canvas) {
  const w = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
  const h = Math.max(1, Math.round(canvas.clientHeight * devicePixelRatio));
  if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  return [w, h];
}

/** @param {string} address */
async function fetchBlob(address) {
  const reply = await fetch(address);
  if (!reply.ok) throw new Error(`${address}: ${reply.status}`);
  return reply.blob();
}
