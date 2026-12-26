// @ts-check

/**
 * @typedef {[number, number, number, number]} Box
 * @typedef {{eyes: [number, number, number][], beak: [number, number, number], eye: [number, number, number] | null}} Head
 * @typedef {{path: string, folder: string, burst: number, width: number, height: number, iso: number,
 *   af: Box[], tracked: string, tracking: Box | null, birds: {box: Box, score: number}[], main_bird: number | null,
 *   head: Head | null, eye: [number, number] | null, eye_from: 'camera' | 'model' | null, eyes_agree: boolean | null,
 *   eye_px: number, edge_width: number | null, id: number}} Photo
 * @typedef {{kind: 'clear' | 'mid' | 'dim' | 'ask', reason: string}} Verdict
 */

const SHARP_SHARE = 4.2 / 6.5;
export const DEFAULT_LIMIT = 6.5;

/** Blur limits are kept per photo size, because edges measure wider in larger photos.
 * @param {Photo} photo @param {number} limit @returns {Verdict} */
export function judge(photo, limit) {
  if (photo.birds.length === 0) {
    return photo.tracked === 'None' ? { kind: 'dim', reason: '沒有鳥' } : { kind: 'ask', reason: '找不到鳥' };
  }
  if (!photo.eye) return { kind: 'ask', reason: '找不到鳥眼' };
  if (photo.eyes_agree === false) return { kind: 'ask', reason: '相機和模型的鳥眼不同' };
  if (photo.edge_width === null) return { kind: 'ask', reason: '鳥眼太小' };
  if (photo.edge_width > limit) return { kind: 'dim', reason: '模糊' };
  if (photo.edge_width > limit * SHARP_SHARE) return { kind: 'mid', reason: '介於中間' };
  return { kind: 'clear', reason: '清楚' };
}

/** What the tidy strip folds away: no bird, blurry, and in-between photos that a clear one or the clearest in-between one stands for.
 * Photos that could not be judged always stay in sight.
 * @param {Photo} photo @param {Photo[]} burst @param {(photo: Photo) => Verdict} verdictOf */
export function folded(photo, burst, verdictOf) {
  const { kind } = verdictOf(photo);
  return kind === 'dim' || (kind === 'mid' && pickOf(burst, verdictOf) !== photo);
}

/** The sharpest eye of a burst, unless every photo in it is dimmed or could not be measured.
 * @param {Photo[]} burst @param {(photo: Photo) => Verdict} verdictOf @returns {Photo | null} */
export function pickOf(burst, verdictOf) {
  const able = burst.filter((p) => p.birds.length > 0 && p.edge_width !== null && p.eyes_agree !== false && verdictOf(p).kind !== 'dim');
  return able.reduce((/** @type {Photo | null} */ best, p) => (best === null || Number(p.edge_width) < Number(best.edge_width) ? p : best), null);
}
