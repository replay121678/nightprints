import assert from 'node:assert/strict';
import test from 'node:test';
import { DIR_DELTA, OPPOSITE, getTileChannels, rotateTile } from './graph.js';
import { ORDERS } from './orders.js';
import { judge, pour, walkOf } from './walks.js';

const at = (o, x, y) => o.tiles.find(t => t.x === x && t.y === y);
const tileOf = (o, id) => o.tiles.find(t => t.id === id);

test('eight bilingual orders with the requested sequence of wishes', () => {
  assert.deepEqual(ORDERS.map(o => o.number), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(ORDERS.map(o => o.wishes.map(w => w.kind)), [
    [], ['apart'], ['apart'], ['meet'], ['apart', 'pass', 'pass'], ['together'], ['meet', 'meet', 'apart'], ['first', 'home'],
  ]);
  for (const o of ORDERS) {
    for (const text of [o.title, o.line]) {
      assert.match(text.ko, /[가-힣]/);
      assert.match(text.en, /[a-z]/);
    }
    for (const wish of o.wishes.filter(w => w.at)) {
      assert.equal(o.tiles.filter(t => t.place === wish.at).length, 1);
    }
  }
  assert.equal(tileOf(ORDERS[0], 'home-i').place, 'well');
  assert.deepEqual(ORDERS[4].wishes.slice(1).map(w => [w.who, w.at]),
    [['indigo', 'jars'], ['vermilion', 'pines']]);
  assert.deepEqual(ORDERS[6].wishes.slice(0, 2).map(w => w.who),
    [['child', 'indigo'], ['child', 'vermilion']]);
});

for (const order of ORDERS) test(`${order.number}. ${order.title.en} — tray, doors and first rain`, () => {
  const { width, height, tiles, walkers, number } = order;
  assert.ok(width >= 4 && width <= 6 && height >= 3 && height <= 5);
  if (number === 1) assert.deepEqual([width, height], [4, 3]);
  if (number >= 3) assert.equal(tiles.length, width * height);
  for (const t of tiles) {
    assert.ok(t.x >= 0 && t.x < width && t.y >= 0 && t.y < height);
    assert.equal(at(order, t.x, t.y), t, 'duplicate tile');
    assert.ok(['source', 'imprint', 'curve', 'straight', 'ramp', 'bridge'].includes(t.type));
    assert.ok([0, 1, 2, 3].includes(t.rot));
    if (t.locked) {
      for (const channel of getTileChannels(t)) for (const d of channel.ports) {
        const { dx, dy } = DIR_DELTA[d];
        const neighbor = at(order, t.x + dx, t.y + dy);
        assert.ok(neighbor, 'white tile facing an empty lot');
        if (neighbor.locked) assert.ok(getTileChannels(neighbor).some(c => c.ports.includes(OPPOSITE[d])));
      }
    }
    const moved = rotateTile(order, t.x, t.y);
    assert.equal(at(moved, t.x, t.y).rot, t.locked ? t.rot : (t.rot + 1) % 4);
    assert.deepEqual(rotateTile(moved, t.x, t.y, -1), order);
  }
  assert.deepEqual(walkers.map(w => w.who), ['indigo', 'vermilion', 'child'].slice(0, number === 1 ? 1 : number === 7 ? 3 : 2));
  assert.equal(tiles.filter(t => t.type === 'source').length, walkers.length);
  assert.equal(tiles.filter(t => t.type === 'imprint').length, number === 8 ? 1 : walkers.length);
  assert.equal(tileOf(order, walkers[0].from).x, 0);
  if (number > 1) assert.equal(tileOf(order, walkers[1].from).x, width - 1);
  for (const w of walkers) {
    const source = tileOf(order, w.from);
    assert.equal(source.type, 'source');
    assert.equal(source.initialColor, w.who === 'child' ? 'clear' : w.who);
    assert.equal(tileOf(order, w.to).type, 'imprint');
    const wet = walkOf(order, w.who);
    assert.equal(wet.end.kind, 'spill');
    assert.ok(wet.cells.length, 'the first pour gives some direction');
  }
  const blank = judge(order, {});
  assert.equal(blank.done, false);
  assert.ok(blank.wishes.every(w => w.ok === null));
});

test('the first day can be printed with a single clockwise tap', () => {
  const order = rotateTile(ORDERS[0], 1, 1);
  const { walks } = pour(order, {}, 'indigo');
  assert.equal(judge(order, walks).done, true);
});

test('two arrivals, then reprint just one road on the same sheet', () => {
  let order = rotateTile(ORDERS[1], 2, 2, 2);
  const { walks: first } = pour(order, {}, 'indigo');
  order = rotateTile(rotateTile(order, 2, 2, 2), 2, 1);
  const { walks: near } = pour(order, first, 'vermilion');
  assert.equal(near.vermilion.end.kind, 'home');
  assert.deepEqual(judge(order, near).meetings, [{ x: 2, y: 2 }]);
  assert.equal(judge(order, near).done, false);
  for (const [x, y, n] of [[3, 2, -1], [4, 2], [4, 1], [3, 1]]) order = rotateTile(order, x, y, n);
  const { walks: final } = pour(order, near, 'vermilion');
  assert.equal(final.indigo, first.indigo);
  assert.notDeepEqual(final.vermilion, near.vermilion);
  assert.equal(judge(order, final).done, true);
  assert.equal(walkOf(order, 'indigo').end.kind, 'spill', 'the board alone no longer shows the answer');
});
