import assert from 'node:assert/strict';
import test from 'node:test';
import { rotateTile } from './graph.js';
import { judge, pour, walkOf } from './walks.js';

const [indigo, vermilion, child] = ['indigo', 'vermilion', 'child'].map(who =>
  ({ who, from: 'door-' + who[0], to: 'home-' + who[0] }));
const road = (x, y, type, rot = 0) => ({ x, y, type, rot });
const door = (x, y, w, outDir) => ({ x, y, type: 'source', id: w.from, outDir, locked: true });
const home = (x, y, w, inDir) => ({ x, y, type: 'imprint', id: w.to, inDir, locked: true });
const crossing = {
  width: 5, height: 5, walkers: [indigo, vermilion], wishes: [{ kind: 'apart' }],
  tiles: [
    door(0, 2, indigo, 'E'), road(1, 2, 'ramp'), road(2, 2, 'bridge'),
    road(3, 2, 'ramp', 2), home(4, 2, indigo, 'W'),
    door(2, 0, vermilion, 'S'), road(2, 1, 'straight'),
    road(2, 3, 'straight'), home(2, 4, vermilion, 'N'),
  ],
};

test('one tap at a time, east above south, with the graph’s exit heights', () => {
  const i = walkOf(crossing, 'indigo'), v = walkOf(crossing, 'vermilion');
  assert.deepEqual(i, { who: 'indigo', cells: [
    { x: 1, y: 2, z: 1, in: 'W', out: 'E' },
    { x: 2, y: 2, z: 1, in: 'W', out: 'E' },
    { x: 3, y: 2, z: 0, in: 'W', out: 'E' },
  ], end: { kind: 'home', x: 4, y: 2, dir: 'W' } });
  assert.deepEqual(v.cells[1], { x: 2, y: 2, z: 0, in: 'N', out: 'S' });
  assert.deepEqual(judge(crossing, { indigo: i, vermilion: v }),
    { done: true, meetings: [], wishes: [{ ok: true, cells: [] }] });
});

test('a break under the arch ends on the wet side of the last valid block', () => {
  const wet = walkOf(rotateTile(crossing, 2, 3), 'vermilion');
  assert.deepEqual(wet.end, { kind: 'spill', x: 2, y: 2, dir: 'S' });
  assert.equal(wet.cells.at(-1).z, 0);
  const low = walkOf(rotateTile(crossing, 2, 2), 'vermilion');
  assert.deepEqual(low.end, { kind: 'spill', x: 2, y: 1, dir: 'S' });
});

test('one print can return through the same bridge on another deck', () => {
  const order = { ...crossing, walkers: [indigo], wishes: [], tiles: [
    ...crossing.tiles.slice(0, 4), road(4, 2, 'curve', 3), road(4, 1, 'straight'),
    road(4, 0, 'curve', 2), road(3, 0, 'straight', 1), road(2, 0, 'curve', 1),
    road(2, 1, 'straight'), home(2, 3, indigo, 'N'), door(1, 0, vermilion, 'E'),
  ] };
  const i = walkOf(order, 'indigo');
  assert.equal(i.end.kind, 'home');
  assert.deepEqual(i.cells.filter(c => c.x === 2 && c.y === 2).map(c => c.z), [1, 0]);
  assert.deepEqual(judge(order, { indigo: i }), { done: true, meetings: [], wishes: [] });
  const both = { ...order, walkers: [indigo, { ...vermilion, to: indigo.to }] };
  const sheet = pour(rotateTile(both, 2, 0), { indigo: i }, 'vermilion').walks;
  assert.deepEqual(judge(both, sheet).meetings, [{ x: 2, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 2 }]);
});

test('the other home is wrong even when its channel fits perfectly', () => {
  const order = { ...crossing, walkers: [{ ...indigo, to: vermilion.to }, vermilion] };
  const wrong = pour(order, {}, 'indigo');
  assert.deepEqual(wrong.walk.end, { kind: 'wrong', x: 4, y: 2, dir: 'W' });
  assert.equal(wrong.walks.indigo, null);
  const result = judge(order, { indigo: wrong.walk, vermilion: walkOf(order, 'vermilion') });
  assert.equal(result.done, false);
  assert.equal(result.wishes[0].ok, null);
});

test('a dry ring cannot feed itself or turn a spill into a print', () => {
  const order = { ...crossing, walkers: [indigo], wishes: [], tiles: [
    door(0, 1, indigo, 'E'), road(1, 1, 'curve'), road(1, 0, 'curve', 1),
    road(2, 0, 'curve', 2), road(2, 1, 'curve', 3), home(3, 1, indigo, 'W'),
  ] };
  assert.deepEqual(walkOf(order, 'indigo').cells, []);
  // With only two ports a closed loop has no entrance. Feed it via a legacy T as a stress test.
  order.tiles[1].type = 'splitter';
  const loop = walkOf(order, 'indigo');
  assert.equal(loop.end.kind, 'spill');
  assert.ok(loop.cells.length >= 4 && loop.cells.length < 16);
  assert.equal(judge(order, { indigo: loop }).done, false);
});

test('printing in either order, lifting only the failed print, then recovering', () => {
  const print = (a, b) => pour(crossing, pour(crossing, {}, a).walks, b).walks;
  const sheet = print('indigo', 'vermilion');
  assert.deepEqual(sheet, print('vermilion', 'indigo'));
  const spill = pour(rotateTile(crossing, 1, 2), sheet, 'indigo');
  assert.equal(spill.walk.end.kind, 'spill');
  assert.equal(spill.walks.indigo, null);
  assert.equal(spill.walks.vermilion, sheet.vermilion);
  assert.equal(judge(crossing, spill.walks).done, false);
  assert.equal(judge(crossing, sheet).done, true);
  assert.deepEqual(pour(crossing, spill.walks, 'indigo').walks, sheet);
});

const print = (who, xs, end = 9) => ({
  who, cells: xs.map(x => ({ x, y: 0, z: 0, in: 'W', out: 'E' })),
  end: { kind: 'home', x: end, y: 0, dir: 'W' },
});
const pair = (a, b, ...wishes) => judge({
  tiles: [{ ...road(2, 0, 'straight'), place: 'bench' }],
  walkers: [indigo, vermilion], wishes,
}, { indigo: print('indigo', a), vermilion: print('vermilion', b) });

test('crossing at street level and following the same line both count', () => {
  const ground = { ...crossing, tiles: crossing.tiles.map(t =>
    ['ramp', 'bridge'].includes(t.type) ? road(t.x, t.y, 'straight', 1) : t) };
  const sheet = pour(rotateTile(ground, 2, 2), pour(ground, {}, 'indigo').walks, 'vermilion').walks;
  assert.deepEqual(judge(ground, sheet),
    { done: false, meetings: [{ x: 2, y: 2 }], wishes: [{ ok: false, cells: [{ x: 2, y: 2 }] }] });
  assert.equal(pair([1, 2], [2, 3], { kind: 'meet', times: 1 }).done, true);
});

test('count shared addresses once, even on a return visit, and check the specified place', () => {
  const bench = { kind: 'meet', at: 'bench', times: 1 };
  assert.equal(pair([2, 3, 2], [2, 2], bench).done, true);
  assert.equal(pair([1, 2], [2, 1], bench).done, false);
  assert.equal(pair([3, 2], [3], bench).done, false);
  assert.equal(pair([1, 2], [2, 1], { kind: 'meet', times: 2 }).done, true);
});

test('opposite ways up and down a single slope share its surface', () => {
  const i = walkOf(crossing, 'indigo');
  const v = { ...walkOf(crossing, 'vermilion'), cells: [{ x: 1, y: 2, z: 0, in: 'E', out: 'W' }] };
  assert.deepEqual(judge(crossing, { indigo: i, vermilion: v }).meetings, [{ x: 1, y: 2 }]);
});

test('together needs the same consecutive steps on both roads, in walking order', () => {
  const steps = { kind: 'together', steps: 3 };
  assert.equal(pair([1, 2, 3], [3, 2, 1], steps).done, false);
  assert.equal(pair([1, 0, 2, 3], [1, 2, 3], steps).done, false);
  assert.equal(pair([1, 2, 3], [1, 2, 0, 3], steps).done, false);
  assert.equal(pair([0, 1, 2, 3, 4], [2, 1, 2, 3, 4, 5], steps).wishes[0].cells.length, 4);
});

test('first needs the whole equal suffix starting at the first encounter on both roads', () => {
  const first = { kind: 'first', at: 'bench' };
  assert.equal(pair([1, 2, 3], [4, 5, 2, 3], first).done, true);
  assert.equal(pair([1, 2, 3], [1, 2, 3], first).done, false);
  assert.equal(pair([1, 2, 3], [3, 2, 3], first).done, false);
  assert.equal(pair([1, 2, 3], [2, 3, 4], first).done, false);
  assert.equal(pair([1, 2, 0, 3], [2, 4, 3], first).done, false);
  assert.equal(pair([1], [2], first).done, false);
});

test('a shared door and destination are excluded, and only home compares the ends', () => {
  const order = { tiles: [door(0, 0, indigo, 'E'), home(9, 0, indigo, 'W')],
    walkers: [indigo, vermilion], wishes: [{ kind: 'apart' }, { kind: 'home' }] };
  const i = print('indigo', [0, 1, 9]);
  const result = judge(order, { indigo: i, vermilion: print('vermilion', [0, 3, 9]) });
  assert.deepEqual(result.meetings, []);
  assert.deepEqual(result.wishes, [{ ok: true, cells: [] }, { ok: true, cells: [{ x: 9, y: 0 }] }]);
  assert.equal(judge(order, { indigo: i, vermilion: print('vermilion', [3], 8) }).done, false);
});

test('judge only the relevant people, including a single pass before the other tap', () => {
  const order = { tiles: [{ ...road(1, 0, 'curve'), place: 'jars' }], walkers: [indigo, vermilion, child],
    wishes: [{ kind: 'pass', who: 'indigo', at: 'jars' }, { kind: 'apart' },
      ...['indigo', 'vermilion'].map(w => ({ kind: 'meet', times: 1, who: ['child', w] }))] };
  const sheet = { indigo: print('indigo', [1]), child: print('child', [1, 2]), vermilion: null };
  const partial = judge(order, sheet);
  assert.deepEqual(partial.wishes.map(w => w.ok), [true, null, true, null]);
  assert.equal(partial.done, false);
  sheet.vermilion = print('vermilion', [2]);
  assert.deepEqual(judge(order, sheet).meetings, [{ x: 1, y: 0 }, { x: 2, y: 0 }]);
  assert.equal(judge(order, sheet).done, true);
  sheet.indigo = print('indigo', [2]);
  assert.deepEqual(judge(order, sheet).wishes.map(w => w.ok), [false, false, true, true]);
  assert.equal(judge(order, sheet).meetings.length, 1);
});
