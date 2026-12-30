import assert from 'node:assert/strict';
import test from 'node:test';
import { judge, pour, walkOf } from '../puzzle/walks.js';
import { rotateTile } from '../puzzle/graph.js';

//    I   V
//    B-C-D
//    v   i
// Turn both landings a quarter turn to come back.
const w = (who, from, to) => ({ who, from, to });
const door = (x, id) => ({ x, y: 0, id, type: 'source', outDir: 'S' });
const end = (x, id) => ({ x, y: 2, id, type: 'imprint', inDir: 'N' });
const i = 'indigo', v = 'vermilion';
const out = {
  width: 3, height: 3,
  walkers: [w(i, 'I', ['i', 'new']), w(v, 'V', 'v')],
  tiles: [door(0, 'I'), door(2, 'V'), end(0, 'v'), end(2, 'i'),
    { id: 'B', x: 0, y: 1, type: 'curve', rot: 0 },
    { id: 'C', x: 1, y: 1, type: 'straight', rot: 1 },
    { id: 'D', x: 2, y: 1, type: 'curve', rot: 2 }],
  boat: { crossing: ['B', 'C', 'D'], start: 'B' },
  wishes: [{ kind: 'apart' }],
};
const back = rotateTile(rotateTile(out, 0, 1), 2, 1);

test('a walker accepts any listed door and rejects the others', () => {
  const tryDoors = to => walkOf({ ...out, walkers: [w(i, 'I', to)] }, i).end.kind;
  assert.equal(tryDoors(['new', 'i']), 'home');
  assert.equal(tryDoors('i'), 'home');
  assert.equal(tryDoors(['new', 'v']), 'wrong');
  assert.equal(tryDoors([]), 'wrong');
});

for (const reverse of [false, true]) {
  const [one, two, start, far] = reverse ? [v, i, 'D', 'B'] : [i, v, 'B', 'D'];
  const board = o => ({ ...o, boat: { ...o.boat, start } });
  const first = board(reverse ? back : out), second = board(reverse ? out : back);
  test(one + ' leaves the boat for ' + two + ', with no meetings at either landing', () => {
    const wrong = pour(second, {}, two);
    assert.deepEqual(wrong.walk.end, {
      kind: 'spill', x: reverse ? 0 : 2, y: 1, dir: reverse ? 'E' : 'W', reason: 'no-boat',
    });
    assert.equal(wrong.walk.cells.length, 1);
    assert.equal(wrong.boat, start);
    assert.equal(wrong.walks[two], null);
    const a = pour(first, wrong.walks, one);
    assert.equal(a.boat, far);
    assert.deepEqual(a.walk.voyages, [{ from: start, to: far }]);
    const b = pour(second, a.walks, two);
    assert.equal(b.boat, start);
    assert.equal(b.walks[one], a.walk);
    assert.deepEqual(Object.keys(b.walks), [one, two]);
    assert.deepEqual(judge(second, b.walks), { done: true, meetings: [], wishes: [{ ok: true, cells: [] }] });
    const again = pour(second, b.walks, two);
    assert.deepEqual(again, b);
    const replaced = pour(first, b.walks, one);
    assert.deepEqual(replaced.lifted, [two]);
    assert.equal(replaced.walks[two], null);
    assert.equal(replaced.boat, far);
    assert.equal(replaced.walk.end.kind, 'home');
    assert.deepEqual(Object.keys(replaced.walks), [two, one]);
    assert.deepEqual(pour(second, replaced.walks, two), b);
    const failed = pour(second, b.walks, one);
    assert.deepEqual(failed.lifted, [two]);
    assert.equal(failed.boat, start);
    assert.deepEqual(Object.values(failed.walks), [null, null]);
    assert.equal(judge(second, b.walks).done, true);
  });
}

test('a spill beyond the pond or a wrong door cannot lend the boat', () => {
  const wet = pour(rotateTile(out, 2, 1), {}, i);
  assert.equal(wet.walk.end.kind, 'spill');
  assert.equal(wet.boat, 'B');
  const wrong = pour({ ...out, walkers: [w(i, 'I', 'v')] }, {}, i);
  assert.equal(wrong.walk.end.kind, 'wrong');
  assert.equal(wrong.boat, 'B');
  assert.equal(pour(back, wrong.walks, v).walk.end.reason, 'no-boat');
});

test('reprinting moves a dry walk to the end without re-evaluating its neighbours', () => {
  const land = { ...out, width: 4, walkers: [...out.walkers, w('child', 'K', 'k')],
    tiles: [...out.tiles, door(3, 'K'), { x: 3, y: 1, id: 'E', type: 'straight' }, end(3, 'k')] };
  const a = pour(land, {}, 'child'), b = pour(land, a.walks, i);
  const c = pour(rotateTile(land, 0, 1), b.walks, 'child');
  assert.deepEqual(Object.keys(c.walks), [i, 'child']);
  assert.equal(c.boat, 'D');
  assert.equal(c.walks[i], b.walk);
  assert.deepEqual(c.lifted, []);
});

test('a later passenger can still go after the invalid return trip drops out', () => {
  const add = order => ({ ...order, walkers: [...order.walkers, w('child', 'I', 'i')] });
  const a = pour(add(out), {}, i);
  const b = pour(add(back), a.walks, v);
  const c = pour(add(out), b.walks, 'child');
  assert.equal(c.boat, 'D');
  const again = pour(add(out), c.walks, i);
  assert.deepEqual(again.lifted, [v]);
  assert.equal(again.walks.child, c.walk);
  assert.equal(again.walks[i], null);
  assert.equal(again.walk.end.reason, 'no-boat');
  assert.equal(again.boat, 'D');
});

test('the crossing is a gap in a run, even when both travel the same way', () => {
  const order = { ...out, walkers: [...out.walkers, w('child', 'I', 'i')],
    wishes: [{ kind: 'together', who: [i, 'child'], steps: 3 }] };
  const a = pour(order, {}, i);
  const b = pour({ ...back, walkers: order.walkers }, a.walks, v);
  const c = pour(order, b.walks, 'child');
  assert.deepEqual(judge(order, c.walks), { done: false, meetings: [], wishes: [{ ok: false, cells: [] }] });
});

test('old surveys preserve their fixed drawing order and original pour result', () => {
  const old = { ...out };
  delete old.boat;
  const sheet = { [i]: null, [v]: null };
  const b = pour(old, sheet, i);
  assert.deepEqual(Object.keys(b.walks), [i, v]);
  assert.deepEqual(b, { walk: walkOf(old, i), walks: { [i]: walkOf(old, i), [v]: null } });
});
