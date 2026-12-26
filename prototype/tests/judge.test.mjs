import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_LIMIT, aroundLimit, fallbackOf, judge, pickOf } from '../web/judge.js';

const photo = (sharpness, more = {}) => ({ birds: [{}], eye: [0.5, 0.5], eyes_agree: true, tracked: 'Eye', sharpness, ...more });
const verdict = (p) => judge(p, DEFAULT_LIMIT);

test('a photo at the limit is blurry, just above it is not', () => {
  assert.deepEqual([0.07, 0.071].map((v) => verdict(photo(v)).kind), ['dim', 'keep']);
});
test('the pick is the sharpest photo that is not blurry', () => assert.equal(pickOf([photo(0.1), photo(0.3), photo(0.05)], verdict).sharpness, 0.3));
test('a burst of blurry photos has no pick', () => assert.equal(pickOf([photo(0.01), photo(0.02)], verdict), null));
test('photos the models could not read are never folded', () => {
  const unread = [photo(null, { eye: null }), photo(0.01, { eyes_agree: false }), photo(null, { birds: [] }), photo(null)];
  assert.deepEqual(unread.map((p) => verdict(p).kind), ['ask', 'ask', 'ask', 'ask']);
});
test('no bird needs the camera to have tracked nothing too', () => assert.equal(verdict(photo(null, { birds: [], tracked: 'None' })).reason, '沒有鳥'));

test('a wholly blurry burst keeps its least blurry photo as a fallback', () => assert.equal(fallbackOf([photo(0.01), photo(0.05), photo(0.02)], verdict).sharpness, 0.05));
test('a burst that still shows a photo needs no fallback', () => {
  assert.equal(fallbackOf([photo(0.01), photo(0.2)], verdict), null);
  assert.equal(fallbackOf([photo(0.01), photo(null, { eye: null })], verdict), null);
});
test('a burst without birds has no fallback', () => assert.equal(fallbackOf([photo(null, { birds: [], tracked: 'None' })], verdict), null));

test('the photos around the limit come nearest first, and unread ones stay out', () => {
  const { below, above } = aroundLimit([0.2, 0.01, null, 0.08, 0.07, 0.05].map((v) => photo(v)), verdict, 2);
  assert.deepEqual([below, above].map((list) => list.map((p) => p.sharpness)), [[0.07, 0.05], [0.08, 0.2]]);
});
