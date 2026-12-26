// @ts-check

/**
 * @typedef {[number, number, number, number]} Box
 * @typedef {{eyes: [number, number, number][], beak: [number, number, number], eye: [number, number, number] | null}} Head
 * @typedef {{path: string, folder: string, burst: number, width: number, height: number, iso: number,
 *   af: Box[], tracked: string, tracking: Box | null, birds: {box: Box, score: number}[], main_bird: number | null,
 *   head: Head | null, eye: [number, number] | null, eye_from: 'camera' | 'model' | null, eyes_agree: boolean | null,
 *   eye_px: number, sharpness: number | null, id: number}} Photo
 * @typedef {{kind: 'keep' | 'dim' | 'ask', reason: string}} Verdict
 */

export const DEFAULT_LIMIT = 0.07;

/** Clear and in-between are not told apart, because no measure tried so far can do it.
 * @param {Photo} photo @param {number} limit @returns {Verdict} */
export function judge(photo, limit) {
  if (photo.birds.length === 0) {
    return photo.tracked === 'None' ? { kind: 'dim', reason: '沒有鳥' } : { kind: 'ask', reason: '找不到鳥' };
  }
  if (!photo.eye) return { kind: 'ask', reason: '找不到鳥眼' };
  if (photo.eyes_agree === false) return { kind: 'ask', reason: '相機和模型的鳥眼不同' };
  if (photo.sharpness === null) return { kind: 'ask', reason: '鳥眼太小' };
  return photo.sharpness <= limit ? { kind: 'dim', reason: '模糊' } : { kind: 'keep', reason: '不模糊' };
}

/** The sharpest photo of a burst among those that are not blurry.
 * @param {Photo[]} burst @param {(photo: Photo) => Verdict} verdictOf @returns {Photo | null} */
export function pickOf(burst, verdictOf) {
  return burst.filter((p) => verdictOf(p).kind === 'keep')
    .reduce((/** @type {Photo | null} */ best, p) => (best === null || Number(p.sharpness) > Number(best.sharpness) ? p : best), null);
}

/** The photos closest to the limit on either side, nearest first: what the next small move of the slider changes.
 * @param {Photo[]} photos @param {(photo: Photo) => Verdict} verdictOf @param {number} count @returns {{below: Photo[], above: Photo[]}} */
export function aroundLimit(photos, verdictOf, count) {
  const scored = photos.filter((p) => p.sharpness !== null).sort((a, b) => Number(a.sharpness) - Number(b.sharpness));
  return {
    below: scored.filter((p) => verdictOf(p).kind === 'dim').reverse().slice(0, count),
    above: scored.filter((p) => verdictOf(p).kind === 'keep').slice(0, count),
  };
}

/** The least blurry photo of a burst that would otherwise disappear whole, for birds with nothing better.
 * @param {Photo[]} burst @param {(photo: Photo) => Verdict} verdictOf @returns {Photo | null} */
export function fallbackOf(burst, verdictOf) {
  if (burst.some((p) => verdictOf(p).kind !== 'dim')) return null;
  return burst.filter((p) => p.birds.length > 0 && p.sharpness !== null)
    .reduce((/** @type {Photo | null} */ best, p) => (best === null || Number(p.sharpness) > Number(best.sharpness) ? p : best), null);
}
