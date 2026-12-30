import assert from 'node:assert/strict';
import test from 'node:test';
import { getTileChannels, rotateTile } from '../puzzle/graph.js';
import { walkOf, judge } from '../puzzle/walks.js';

const stone = { type: 'double', x: 1, y: 1, id: 'B2', rot: 0 };
const board = {
  width: 3, height: 3,
  tiles: [stone,
    { type: 'source', x: 1, y: 0, id: 'N', outDir: 'S' },
    { type: 'source', x: 1, y: 2, id: 'S', outDir: 'N' },
    { type: 'imprint', x: 0, y: 1, id: 'W', inDir: 'E' },
    { type: 'imprint', x: 2, y: 1, id: 'E', inDir: 'W' }],
  walkers: [{ who: 'indigo', from: 'N', to: ['E', 'W'] }, { who: 'vermilion', from: 'S', to: ['E', 'W'] }],
  wishes: [{ kind: 'apart' }, { kind: 'home' }],
};

test('two taps restore both independent arcs and every rim is always open', () => {
  const second = rotateTile(board, 1, 1);
  assert.deepEqual(rotateTile(second, 1, 1), board);
  assert.deepEqual(rotateTile(board, 1, 1, -1), second);
  for (const [i, o] of [board, second].entries()) {
    const paths = getTileChannels(o.tiles[0]);
    assert.deepEqual(paths.map(c => c.ports.join('')), i ? ['ES', 'WN'] : ['NE', 'SW']);
    assert.deepEqual(paths.map(c => c.z), [0, 0]);
    const indigo = walkOf(o, 'indigo'), vermilion = walkOf(o, 'vermilion');
    assert.deepEqual([indigo.end.x, vermilion.end.x], i ? [0, 2] : [2, 0]);
    assert.deepEqual(judge(o, { indigo, vermilion }).wishes.map(w => w.ok), [true, false]);
    const changed = walkOf(rotateTile(o, 1, 1), 'vermilion');
    assert.deepEqual(judge(o, { indigo, vermilion: changed }).wishes.map(w => w.ok), [true, true]);
    const single = { ...o, walkers: [{ ...o.walkers[0], to: ['E'] }] };
    assert.equal(walkOf(single, 'indigo').end.kind, i ? 'wrong' : 'home');
  }
});

const lane = (x, reverse = false) => ({ x, y: 0, in: reverse ? 'E' : 'W', out: reverse ? 'W' : 'E', z: 0 });
function check(a, b) {
  const order = { ...board, width: 8, tiles: [stone, ...Array.from({ length: 7 },
    (_, x) => ({ x, y: 0, type: 'straight', place: x === 2 ? 'bench' : undefined }))],
    wishes: [{ kind: 'meet', times: 1, at: 'bench' }, { kind: 'together', steps: 3 },
      { kind: 'first', at: 'bench' }] };
  const home = cells => ({ cells, end: { kind: 'home', x: 7, y: 0 } });
  return judge(order, { indigo: home(a), vermilion: home(b) });
}

test('meeting is a maximal common stretch, consecutive on both originals in either direction', () => {
  const a = [lane(1), lane(2), lane(3), lane(4)];
  const same = check(a, a.slice(1));
  assert.equal(same.stretches.length, 1);
  assert.equal(same.done, true);
  const back = check(a, [lane(4, true), lane(3, true), lane(2, true)]);
  assert.deepEqual(back.wishes.map(w => w.ok), [true, true, false]);
  assert.equal(back.stretches[0].forward, false);
  for (const other of [[lane(2), lane(6), lane(3), lane(4)], [lane(1), lane(2), lane(4)]]) {
    const gap = check(a, other);
    assert.equal(gap.stretches.length, 2);
    assert.deepEqual(gap.wishes.map(w => w.ok), [false, false, false]);
  }
  for (const change of [{ byBoat: true }, { z: 1 }, { out: 'S' }]) {
    const gap = check(a, [lane(2), { ...lane(3), ...change }, lane(4)]);
    assert.equal(gap.stretches.length, 2);
  }
});

test('first excludes an earlier contact or a parting on either side after the bench', () => {
  const suffix = [lane(2), lane(3), lane(4)];
  for (const [a, b] of [[suffix, suffix.slice(0, 2)], [suffix.slice(0, 2), suffix],
    [[lane(0), ...suffix], [lane(0), lane(6), ...suffix]]]) {
    assert.equal(check(a, b).wishes[2].ok, false);
  }
});
