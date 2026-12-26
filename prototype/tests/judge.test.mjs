import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_LIMIT, judge, pickOf } from '../web/judge.js';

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
