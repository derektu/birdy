// @ts-check
import { DEFAULT_LIMIT, aroundLimit, fallbackOf, judge, pickOf } from './judge.js';
import { Painter, fitScale, pan, place, resize, zoomAt } from './view.js';

/** @typedef {import('./judge.js').Photo} Photo */
/** @typedef {import('./view.js').View} View */
/** @typedef {{choice: 'keep' | 'reject' | null, wrong: string[]}} Mark */

/** @template {HTMLElement} T @param {string} id @param {new () => T} type @returns {T} */
function part(id, type) {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`找不到 #${id}`);
  return found;
}

const [library, marks] = await Promise.all(['/api/library', '/api/marks'].map((a) => fetch(a).then((r) => r.json())));
/** @type {Photo[]} */
const photos = library.photos.map((/** @type {Photo} */ p, /** @type {number} */ id) => ({ ...p, id }));
/** @type {Map<number, Photo[]>} */
const bursts = Map.groupBy(photos, (p) => p.burst);
const folders = [...Map.groupBy(photos, (p) => p.folder)];
const LIMIT_KEY = `birdy-limit-${library.measure}`;
let limit = Number(localStorage.getItem(LIMIT_KEY) ?? DEFAULT_LIMIT);

let keepFallback = localStorage.getItem('birdy-fallback') !== 'off';

/** @returns {View} */
const whole = () => ({ fit: true, scale: 1, dx: 0, dy: 0 });
const state = {
  folder: folders[0]?.[0] ?? '',
  current: photos[0],
  layers: new Set(['af', 'bird', 'eye']),
  /** @type {import('./view.js').Anchor} */ anchor: 'eye',
  view: whole(),
  groupView: whole(),
  filter: 'all',
  /** Bursts opened by hand, and whether everything is. */
  opened: /** @type {Set<number>} */ (new Set()),
  showFolded: false,
  compare: false,
};

const big = part('big', HTMLCanvasElement);
const strip = part('strip', HTMLElement);
const cells = part('cells', HTMLElement);
/** @type {Map<number, HTMLElement>} */
const thumbs = new Map();
let queued = false;
const painter = new Painter(repaint);

/** @param {Photo} p */
const verdictOf = (p) => judge(p, limit);
/** @param {Photo} p @returns {Photo[]} */
const burstOf = (p) => bursts.get(p.burst) ?? [];
/** @param {Photo} p */
const isPick = (p) => pickOf(burstOf(p), verdictOf) === p;
/** @param {Photo} p */
const isFallback = (p) => keepFallback && fallbackOf(burstOf(p), verdictOf) === p;
/** Birdy's own opinion, whatever Derek marked. @param {Photo} p */
const birdyFolds = (p) => verdictOf(p).kind === 'dim' && !isFallback(p);
/** @param {Photo} p @returns {Mark} */
const markOf = (p) => marks[p.path] ?? { choice: null, wrong: [] };

/** Derek's own choice wins over Birdy's. @param {Photo} p */
function isFolded(p) {
  const { choice } = markOf(p);
  return choice ? choice === 'reject' : birdyFolds(p);
}

/** @param {Photo} p */
function visible(p) {
  if (p.folder !== state.folder) return false;
  if (state.filter === 'mine') return markOf(p).choice === 'keep';
  if (state.filter !== 'all') return verdictOf(p).kind === state.filter;
  return state.showFolded || state.opened.has(p.burst) || !isFolded(p);
}

/** @param {HTMLElement} element @param {Photo} p */
function decorate(element, p) {
  const { kind, reason } = verdictOf(p);
  const pick = isPick(p);
  const { choice, wrong } = markOf(p);
  const fallback = isFallback(p);
  element.classList.toggle('dim', kind === 'dim' && !fallback);
  element.classList.toggle('fallback', fallback);
  element.classList.toggle('ask', kind === 'ask');
  element.classList.toggle('pick', pick);
  element.classList.toggle('folded', isFolded(p));
  element.setAttribute('aria-current', String(p === state.current));
  element.title = reason;
  const label = element.querySelector('span');
  if (label) label.textContent = pick ? '★ 挑的' : fallback ? '備選 · 模糊' : kind === 'ask' ? '？請確認' : kind === 'dim' ? reason : '';
  element.querySelector('.mark')?.remove();
  if (choice || wrong.length) {
    const badge = document.createElement('b');
    badge.className = `mark ${choice ?? 'keep'}`;
    badge.textContent = `${choice === 'keep' ? '留' : choice === 'reject' ? '✕' : ''}${wrong.length ? '!' : ''}`;
    element.append(badge);
  }
}

function buildFolders() {
  part('folder-list', HTMLElement).replaceChildren(...folders.map(([name, list]) => {
    const button = document.createElement('button');
    const count = document.createElement('small');
    count.textContent = String(list.length);
    button.append(name === '.' ? library.root : name, count);
    button.setAttribute('aria-pressed', String(name === state.folder));
    button.onclick = () => {
      state.folder = name;
      closeCut();
      buildFolders();
      buildStrip();
      const first = list.find(visible);
      if (first) go(first);
    };
    return button;
  }));
}

function buildStrip() {
  thumbs.clear();
  const all = Map.groupBy(photos.filter((p) => p.folder === state.folder), (p) => p.burst);
  const shown = [...all].map(([number, whole]) => /** @type {const} */ ([number, whole, whole.filter(visible)]))
    .filter(([, , list]) => state.filter === 'all' || list.length > 0);
  strip.replaceChildren(...shown.map(([number, whole, list]) => {
    const box = document.createElement('div');
    box.className = 'burst';
    box.dataset.burst = String(number);
    const name = document.createElement('span');
    name.textContent = `第 ${number} 組 · ${bursts.get(number)?.length} 張`;
    const row = document.createElement('div');
    row.append(...list.map((p) => {
      const button = document.createElement('button');
      button.className = 'thumb';
      button.dataset.id = String(p.id);
      const image = new Image();
      image.loading = 'lazy';
      image.src = `/image/thumb/${p.id}`;
      image.alt = p.path;
      button.append(image, document.createElement('span'));
      button.onclick = () => go(p);
      thumbs.set(p.id, button);
      decorate(button, p);
      return button;
    }));
    const away = whole.filter(isFolded).length;
    if (state.filter === 'all' && !state.showFolded && away > 0) {
      const fold = document.createElement('button');
      const open = state.opened.has(number);
      fold.className = 'fold';
      fold.textContent = open ? '收起' : list.length ? `+${away}` : `${away} 張都收起`;
      fold.title = open ? '' : '點一下展開';
      fold.onclick = () => openBurst(number);
      row.append(fold);
    }
    box.append(name, row);
    return box;
  }));
  if (shown.length === 0) strip.innerHTML = '<p class="none">沒有照片</p>';
  const here = thumbs.get(state.current?.id) ?? strip.querySelector(`[data-burst="${state.current?.burst}"]`);
  here?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

const cut = part('cut', HTMLElement);
/** Pictures stay in place between two steps of the slider, so that they do not flicker. @type {Map<number, HTMLElement>} */
const cutCards = new Map();
const CUT_COUNT = 5;

/** What the slider decides right now: the last photos it folds and the first ones it leaves. */
function buildCut() {
  const { below, above } = aroundLimit(photos.filter((p) => p.folder === state.folder), verdictOf, CUT_COUNT);
  cut.replaceChildren(...[
    { name: '剛好收起', list: below, none: '沒有因為模糊收起的照片' }, { name: '剛好留下', list: above, none: '沒有留下的照片' },
  ].map(({ name, list, none }, folded) => {
    const row = document.createElement('section');
    row.className = folded === 0 ? 'below' : 'above';
    const title = document.createElement('b');
    title.textContent = list.length ? name : none;
    const cards = document.createElement('div');
    cards.append(...list.map((p) => {
      let card = cutCards.get(p.id);
      if (!card) {
        card = document.createElement('button');
        const image = new Image();
        image.src = `/image/preview/${p.id}`;
        image.alt = p.path;
        card.append(image, document.createElement('span'));
        card.onclick = () => { closeCut(); go(p); };
        cutCards.set(p.id, card);
      }
      const label = card.querySelector('span');
      if (label) label.textContent = `第 ${p.burst} 組${isFallback(p) ? ' · 備選，仍會顯示' : ''}`;
      return card;
    }));
    row.append(title, cards);
    return row;
  }));
  const hint = document.createElement('p');
  hint.textContent = '點一張看大圖，按 Esc 回到剛才的照片';
  cut.append(hint);
  cut.hidden = false;
}

function closeCut() {
  cut.hidden = true;
  cut.replaceChildren();
  cutCards.clear();
}

/** @param {number} number */
function openBurst(number) {
  if (!state.opened.delete(number)) state.opened.add(number);
  const list = bursts.get(number) ?? [];
  const first = list.find(isPick) ?? list[0];
  buildStrip();
  if (state.current.burst !== number && first) go(first);
}

function buildGroup() {
  const list = burstOf(state.current);
  part('group-name', HTMLElement).textContent = `第 ${state.current.burst} 組連拍 · ${list.length} 張`;
  const columns = Math.max(1, Math.ceil(Math.sqrt(list.length * 0.9)));
  cells.style.setProperty('--columns', String(columns));
  cells.replaceChildren(...list.map((p) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.id = String(p.id);
    const canvas = document.createElement('canvas');
    steer(canvas, () => p, () => state.groupView, (v) => { state.groupView = v; }, () => go(p));
    cell.append(canvas, document.createElement('span'));
    return cell;
  }));
  cells.scrollLeft = 0;
}

/** @param {Photo} p */
function go(p) {
  closeCut();
  const changed = p.burst !== state.current.burst || cells.childElementCount === 0;
  thumbs.get(state.current.id)?.setAttribute('aria-current', 'false');
  state.current = p;
  part('wrong-menu', HTMLElement).hidden = true;
  if (changed) buildGroup();
  thumbs.get(p.id)?.setAttribute('aria-current', 'true');
  thumbs.get(p.id)?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  cells.querySelector(`[data-id="${p.id}"]`)?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  repaint();
}

function refresh() {
  for (const [id, element] of thumbs) decorate(element, photos[id]);
  repaint();
}

function repaint() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    paint();
  });
}

function paint() {
  const p = state.current;
  if (!p) return;
  if (!state.compare) {
    painter.draw(big, p, state.view, state.anchor, state.layers, 'full');
    if (big.dataset.ready === 'true') for (const step of [1, -1]) {
      const near = neighbour(step);
      if (near) state.view.fit ? painter.preview(near) : painter.full(near);
    }
    part('zoom', HTMLElement).textContent = `${Math.round(place(p, state.view, state.anchor, big.width, big.height).scale * 100)}%`;
  }
  const frame = cells.getBoundingClientRect();
  for (const cell of /** @type {NodeListOf<HTMLElement>} */ (cells.querySelectorAll('.cell'))) {
    const photo = photos[Number(cell.dataset.id)];
    decorate(cell, photo);
    const at = cell.getBoundingClientRect();
    const canvas = cell.querySelector('canvas');
    if (canvas && at.right > frame.left && at.left < frame.right) painter.draw(canvas, photo, state.groupView, state.anchor, state.layers, 'region');
  }
  const { kind, reason } = verdictOf(p);
  const facts = part('facts', HTMLElement);
  const title = document.createElement('b');
  title.className = kind;
  title.textContent = `${isPick(p) ? '★ Birdy 挑的 · ' : isFallback(p) ? '備選 · ' : ''}${reason}`;
  const detail = document.createElement('small');
  detail.textContent = [p.path.split('/').at(-1), `ISO ${p.iso}`,
    p.sharpness === null ? '' : `清晰度 ${p.sharpness.toFixed(3)}`,
    p.eye_from === 'camera' ? '依相機追蹤的鳥眼' : p.eye_from === 'model' ? '依模型找到的鳥眼' : ''].filter(Boolean).join(' · ');
  facts.replaceChildren(title, detail);
  const { choice, wrong } = markOf(p);
  press('keep', choice === 'keep');
  press('reject', choice === 'reject');
  press('wrong', wrong.length > 0);
  press('hide', state.showFolded);
  press('fallback', keepFallback);
  press('compare', state.compare);
  for (const [group, active] of /** @type {[string, (v: DOMStringMap) => boolean][]} */ ([
    ['layers', (d) => state.layers.has(d.layer ?? '')], ['anchors', (d) => d.anchor === state.anchor],
    ['filters', (d) => d.filter === state.filter], ['wrong-menu', (d) => wrong.includes(d.wrong ?? '')]])) {
    for (const b of part(group, HTMLElement).querySelectorAll('button')) b.setAttribute('aria-pressed', String(active(b.dataset)));
  }
  part('limit', HTMLInputElement).value = String(limit);
  const here = photos.filter((photo) => photo.folder === state.folder);
  part('limit-value', HTMLElement).textContent = `這個資料夾收起 ${here.filter(isFolded).length} / ${here.length} 張`;
  const cell = cells.querySelector('canvas');
  if (cell) {
    const low = Math.log(fitScale(p, cell.width, cell.height));
    const now = Math.log(place(p, state.groupView, state.anchor, cell.width, cell.height).scale);
    part('group-zoom', HTMLInputElement).value = String(Math.min(100, (100 * (now - low)) / -low));
  }
}

/** @param {string} id @param {boolean} on */
const press = (id, on) => part(id, HTMLElement).setAttribute('aria-pressed', String(on));

/** @param {number} step */
function neighbour(step) {
  const list = photos.filter((p) => visible(p) || p === state.current);
  return list[list.indexOf(state.current) + step];
}

/** @param {number} step */
function burstStep(step) {
  const numbers = [...new Set(photos.filter((p) => visible(p) || p === state.current).map((p) => p.burst))];
  const list = (bursts.get(numbers[numbers.indexOf(state.current.burst) + step]) ?? []).filter(visible);
  const next = list.find(isPick) ?? list[0];
  if (next) go(next);
}

/** Wheel zooms at the pointer, dragging moves, a still press clicks.
 * @param {HTMLCanvasElement} canvas @param {() => Photo} photoOf @param {() => View} get @param {(v: View) => void} set @param {() => void} click */
function steer(canvas, photoOf, get, set, click) {
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const [w, h] = resize(canvas);
    const p = photoOf();
    const now = place(p, get(), state.anchor, w, h).scale;
    const distance = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const factor = Math.exp(-Math.max(-120, Math.min(120, distance)) * (event.ctrlKey ? 0.012 : 0.0035));
    set(zoomAt(p, get(), state.anchor, w, h, event.offsetX * devicePixelRatio, event.offsetY * devicePixelRatio, now * factor));
    repaint();
  }, { passive: false });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    let [x, y, moved] = [event.clientX, event.clientY, false];
    const [x0, y0] = [x, y];
    /** @param {PointerEvent} e */
    const move = (e) => {
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return;
      moved = true;
      canvas.classList.add('dragging');
      const [w, h] = resize(canvas);
      if (!get().fit) set(pan(photoOf(), get(), state.anchor, w, h, (e.clientX - x) * devicePixelRatio, (e.clientY - y) * devicePixelRatio));
      [x, y] = [e.clientX, e.clientY];
      repaint();
    };
    canvas.addEventListener('pointermove', move);
    const done = (/** @type {Event} */ e) => {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', done);
      canvas.removeEventListener('pointercancel', done);
      canvas.classList.remove('dragging');
      if (!moved && e.type === 'pointerup') click();
    };
    canvas.addEventListener('pointerup', done);
    canvas.addEventListener('pointercancel', done);
  });
}

/** Switches between the whole photo and 100%. Around the view's centre the last position is kept.
 * @param {View} view @returns {View} */
const toggled = (view) => (view.fit ? { fit: false, scale: 1, dx: state.anchor === 'centre' ? view.dx : 0, dy: state.anchor === 'centre' ? view.dy : 0 } : { ...view, fit: true });

const pointer = { overGroup: false };
part('group', HTMLElement).onpointerenter = () => { pointer.overGroup = true; };
part('group', HTMLElement).onpointerleave = () => { pointer.overGroup = false; };

function toggleZoom() {
  if (state.compare || pointer.overGroup) state.groupView = toggled(state.groupView);
  else state.view = toggled(state.view);
  repaint();
}

/** @param {number} factor */
function zoomBy(factor) {
  const group = state.compare || pointer.overGroup;
  const canvas = group ? cells.querySelector('canvas') : big;
  if (!canvas) return;
  const [w, h] = resize(canvas);
  const view = group ? state.groupView : state.view;
  const next = zoomAt(state.current, view, state.anchor, w, h, w / 2, h / 2, place(state.current, view, state.anchor, w, h).scale * factor);
  if (group) state.groupView = next; else state.view = next;
  repaint();
}

/** @param {(m: Mark) => Mark} change */
async function mark(change) {
  const p = state.current;
  const before = marks[p.path];
  const shown = { ...verdictOf(p), folded: birdyFolds(p), fallback: isFallback(p), pick: isPick(p), sharpness: p.sharpness, limit, measure: library.measure, eye_from: p.eye_from };
  marks[p.path] = change(markOf(p));
  refresh();
  const reply = await fetch('/api/marks', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: p.path, mark: marks[p.path], shown }),
  }).catch(() => null);
  if (reply?.ok) return;
  if (before) marks[p.path] = before; else delete marks[p.path];
  refresh();
  part('facts', HTMLElement).textContent = '無法儲存標記';
}

/** @param {'keep' | 'reject'} choice */
const choose = (choice) => mark((m) => ({ ...m, choice: m.choice === choice ? null : choice }));
function toggleMenu() {
  const menu = part('wrong-menu', HTMLElement);
  menu.hidden = !menu.hidden;
}
/** @param {string} layer */
function toggleLayer(layer) {
  if (!state.layers.delete(layer)) state.layers.add(layer);
  repaint();
}
/** @param {import('./view.js').Anchor} anchor */
function setAnchor(anchor) {
  const turn = (/** @type {View} */ v) => {
    if (anchor !== 'centre') return { fit: false, scale: v.fit ? 1 : v.scale, dx: 0, dy: 0 };
    return v;
  };
  if (anchor === 'centre') {
    const [w, h] = resize(big);
    const now = place(state.current, state.view, state.anchor, w, h);
    const [x, y] = [(w / 2 - now.x) / now.scale, (h / 2 - now.y) / now.scale];
    state.view = { fit: false, scale: state.view.fit ? 1 : state.view.scale, dx: x - state.current.width / 2, dy: y - state.current.height / 2 };
  } else if (state.compare || pointer.overGroup) state.groupView = turn(state.groupView);
  else state.view = turn(state.view);
  state.anchor = anchor;
  repaint();
}
function toggleCompare() {
  state.compare = !state.compare;
  part('strip', HTMLElement).parentElement?.classList.toggle('compare', state.compare);
  repaint();
}
/** @param {string} filter */
function setFilter(filter) {
  state.filter = filter;
  closeCut();
  buildStrip();
  const list = photos.filter(visible);
  if (list[0] && !list.includes(state.current)) go(list[0]);
  repaint();
}
function toggleFolded() {
  state.showFolded = !state.showFolded;
  closeCut();
  state.opened.clear();
  buildStrip();
  if (!visible(state.current)) {
    const near = photos.find((p) => p.id > state.current.id && visible(p)) ?? photos.find(visible);
    if (near) go(near);
  }
  repaint();
}

function toggleFallback() {
  keepFallback = !keepFallback;
  if (!cut.hidden) buildCut();
  localStorage.setItem('birdy-fallback', keepFallback ? 'on' : 'off');
  buildStrip();
  repaint();
}

/** @type {Record<string, () => void>} */
const keys = {
  ArrowLeft: () => { const p = neighbour(-1); if (p) go(p); },
  ArrowRight: () => { const p = neighbour(1); if (p) go(p); },
  ArrowUp: () => burstStep(-1), ArrowDown: () => burstStep(1), Space: toggleZoom,
  Digit1: () => setAnchor('eye'), Digit2: () => setAnchor('af'), Digit3: () => setAnchor('centre'),
  KeyA: () => toggleLayer('af'), KeyB: () => toggleLayer('bird'), KeyE: () => toggleLayer('eye'),
  Enter: () => openBurst(state.current.burst), KeyH: toggleFolded, KeyP: () => choose('keep'), KeyX: () => choose('reject'), KeyW: toggleMenu, KeyC: toggleCompare,
  Equal: () => zoomBy(1.25), Minus: () => zoomBy(0.8),
  Escape: () => { closeCut(); part('wrong-menu', HTMLElement).hidden = true; if (state.compare) toggleCompare(); },
};
addEventListener('keydown', (event) => {
  const act = keys[event.code];
  if (!act || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  event.preventDefault();
  // The current photo is covered now, so a mark would land on a photo nobody sees.
  if (!cut.hidden && ['KeyP', 'KeyX', 'KeyW'].includes(event.code)) return;
  if (event.repeat && !event.code.startsWith('Arrow')) return;
  act();
});

steer(big, () => state.current, () => state.view, (v) => { state.view = v; }, () => {});
for (const [id, act] of /** @type {[string, () => void][]} */ ([
  ['fit', () => { state.view = toggled(state.view); repaint(); }], ['keep', () => choose('keep')], ['reject', () => choose('reject')],
  ['wrong', toggleMenu], ['hide', toggleFolded], ['fallback', toggleFallback], ['compare', toggleCompare],
  ['group-fit', () => { state.groupView = whole(); repaint(); }],
  ['group-eye', () => { state.groupView = { fit: false, scale: 1, dx: 0, dy: 0 }; repaint(); }]])) part(id, HTMLElement).onclick = act;
document.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest('button') : null;
  if (!button) return;
  const { layer, anchor, filter, wrong } = button.dataset;
  if (layer) toggleLayer(layer);
  if (anchor === 'eye' || anchor === 'af' || anchor === 'centre') setAnchor(anchor);
  if (filter) setFilter(filter);
  if (wrong) {
    const blur = ['clear', 'mid', 'blurry'];
    mark((m) => {
      const others = m.wrong.filter((w) => w !== wrong && !(blur.includes(wrong) && blur.includes(w)));
      return { ...m, wrong: m.wrong.includes(wrong) ? others : [...others, wrong] };
    });
  }
  button.blur();
});
part('group-zoom', HTMLInputElement).oninput = (event) => {
  const cell = cells.querySelector('canvas');
  if (!cell || !(event.target instanceof HTMLInputElement)) return;
  const low = Math.log(fitScale(state.current, cell.width, cell.height));
  const t = Number(event.target.value) / 100;
  state.groupView = t === 0 ? { ...state.groupView, fit: true } : { ...state.groupView, fit: false, scale: Math.exp(low * (1 - t)) };
  repaint();
};
part('limit', HTMLInputElement).oninput = (event) => {
  if (!(event.target instanceof HTMLInputElement)) return;
  limit = Number(event.target.value);
  localStorage.setItem(LIMIT_KEY, String(limit));
  // The strip shows the slider's effect only where folded photos are left out.
  state.showFolded = false;
  state.opened.clear();
  if (state.filter === 'mine' || state.filter === 'ask') state.filter = 'all';
  if (state.compare) toggleCompare();
  buildStrip();
  buildCut();
  repaint();
};
for (const slider of document.querySelectorAll('input')) slider.onchange = () => slider.blur();
cells.addEventListener('scroll', repaint);
new ResizeObserver(repaint).observe(big);
new ResizeObserver(repaint).observe(cells);

buildFolders();
buildStrip();
const first = photos.find(visible) ?? photos[0];
if (first) go(first);
