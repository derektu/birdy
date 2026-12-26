import assert from 'node:assert/strict';
import test from 'node:test';
import { folded, judge, pickOf } from '../web/judge.js';

const photo = (edge, more = {}) => ({ birds: [{}], eye: [0.5, 0.5], eyes_agree: true, tracked: 'Eye', edge_width: edge, ...more });
const verdict = (p) => judge(p, 6.5);
const shown = (burst) => burst.filter((p) => !folded(p, burst, verdict)).map((p) => p.edge_width);

test('a clear photo stands for the in-between ones', () => assert.deepEqual(shown([photo(5), photo(3), photo(9), photo(4)]), [3, 4]));
test('without a clear photo only the clearest in-between one stays', () => assert.deepEqual(shown([photo(6), photo(5), photo(9)]), [5]));
test('a burst of blurry photos folds away and has no pick', () => {
  const burst = [photo(8), photo(9)];
  assert.deepEqual(shown(burst), []);
  assert.equal(pickOf(burst, verdict), null);
});
test('photos the models could not read stay in sight', () => {
  const burst = [photo(3), photo(null, { eye: null }), photo(4, { eyes_agree: false }), photo(null, { birds: [] })];
  assert.equal(shown(burst).length, 4);
});
test('no bird needs the camera to have tracked nothing too', () => assert.equal(verdict(photo(null, { birds: [], tracked: 'None' })).reason, '沒有鳥'));
