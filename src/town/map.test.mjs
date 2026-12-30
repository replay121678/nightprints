import assert from 'node:assert/strict';
import test from 'node:test';
import { DIR_DELTA, OPPOSITE, getTileChannels } from '../puzzle/graph.js';
import { walkOf, judge } from '../puzzle/walks.js';
import { ORDERS } from '../puzzle/orders.js';
import { width, height, stones, streets, doors, places, shops, childHouse, crossing } from './map.js';
import { expand, at, address, build, cell } from './survey.js';
import { DAYS, begin, turn } from './days.js';

const all = build(DAYS[0]);
const ports = t => (t.type === 'double' ? [0, 1] : [t.rot])
  .flatMap(rot => getTileChannels({ ...t, rot }))
  .flatMap(c => c.ports.map(d => [d, c.portLevels?.[d] ?? c.z]));

test('runs are connected, with a house at each end and matching levels at every rim', () => {
  const links = new Map();
  for (const run of streets) {
    const chain = expand(run);
    for (const [i, id] of chain.entries()) {
      if (!links.has(id)) links.set(id, new Set());
      if (i) links.get(id).add(chain[i - 1]);
      if (i + 1 < chain.length) links.get(id).add(chain[i + 1]);
    }
  }
  const seen = new Set([all.tiles[0].id]);
  for (const id of seen) for (const q of links.get(id)) seen.add(q);
  assert.equal(seen.size, links.size);
  assert.equal(links.size, all.tiles.length);
  assert.deepEqual(new Set(all.tiles.map(address)), seen);
  for (const t of all.tiles) {
    assert.equal(t.id, address(t));
    assert.equal(links.get(t.id).size === 1, Boolean(doors[t.id]));
    assert.equal(t.type === 'source' || t.type === 'imprint', Boolean(doors[t.id]));
    const neighbors = new Set();
    for (const [d, z] of ports(t)) {
      const { dx, dy } = DIR_DELTA[d];
      const id = address({ x: t.x + dx, y: t.y + dy });
      const q = at(all, id);
      assert.ok(q && ports(q).some(([side, level]) => side === OPPOSITE[d] && z === level), t.id + d);
      neighbors.add(id);
    }
    assert.deepEqual(neighbors, links.get(t.id), t.id);
  }
  assert.throws(() => expand('A2 B1'), /Diagonal/);
});

test('the sheet leaves space for the text and for fingers in either orientation', () => {
  assert.equal(width, 16);
  assert.ok([8, 9].includes(height));
  assert.ok(stones.length >= 9 && stones.length <= 10);
  for (const { x, y } of all.tiles) {
    assert.ok(x >= 0 && y >= 0 && x < width && y < height);
    assert.ok(x < width - 6 || y < height - 2);
  }
  for (const id of stones) {
    const t = cell(id);
    assert.equal(at(all, id).type, 'double');
    for (const rot of [0, 1]) {
      const channels = getTileChannels({ ...at(all, id), rot });
      assert.deepEqual(channels.flatMap(c => c.ports).sort(), ['E', 'N', 'S', 'W']);
      assert.deepEqual(channels.map(c => c.z), [0, 0]);
    }
    for (const q of stones.filter(s => s !== id).map(cell)) {
      assert.ok(Math.hypot(t.x - q.x, t.y - q.y) >= 2);
    }
  }
});

test('one survey, eight sets of locks, actual place cells and the original text and wishes', () => {
  const fixed = o => o.tiles.map(t => [t.id, t.place, doors[t.id] ? 'door' : t.type, t.type === 'double' ? null : t.rot]);
  for (const [id, place] of Object.entries(places)) assert.equal(at(all, id).place, place);
  for (const place of ['indigo', 'vermilion', 'well', 'lantern', 'bench', 'jars', 'pines', 'wall', 'rice', 'pond', 'bridge']) {
    assert.equal(all.tiles.filter(t => t.place === place).length, 1);
  }
  assert.equal(cell(shops.indigo.edge).x, 0);
  assert.equal(cell(shops.vermilion.edge).x, width - 1);
  assert.equal(at(all, 'I6').type, 'bridge');
  assert.deepEqual(expand(crossing[0] + ' ' + crossing.at(-1)), crossing);
  assert.equal(DAYS.length, 8);
  for (const [i, day] of DAYS.entries()) {
    const s = begin(i + 1), o = s.order;
    assert.equal(o.number, i + 1);
    assert.deepEqual(fixed(o), fixed(all));
    for (const k of ['title', 'line', 'wishes']) assert.deepEqual(o[k], ORDERS[i][k]);
    assert.match(day.pose, /^[01]{10}$/);
    assert.equal(day.pose.length, stones.length);
    assert.deepEqual(stones.map(id => at(o, id).rot).join(''), day.pose);
    assert.equal(day.active.length, o.tiles.filter(t => !t.locked).length);
    assert.deepEqual(o.walkers.map(w => w.from), ['A6', 'O6', childHouse].slice(0, o.walkers.length));
    assert.equal(Boolean(o.boat), i >= 4);
    assert.deepEqual(o.walkers.map(w => w.who), ['indigo', 'vermilion', 'child'].slice(0, i === 0 ? 1 : i === 6 ? 3 : 2));
    for (const { from, to } of o.walkers) {
      assert.equal(at(o, from).type, 'source');
      for (const id of [to].flat()) assert.equal(at(o, id).type, 'imprint');
    }
    for (const { at: place } of o.wishes) if (place) {
      assert.equal(o.tiles.filter(t => t.place === place).length, 1);
    }
    for (const t of o.tiles) {
      const moved = turn(s, t.id);
      if (day.active.includes(t.id)) {
        assert.equal(at(moved.order, t.id).rot, 1 - t.rot);
        assert.equal(t.type, 'double');
        assert.deepEqual(turn(moved, t.id).order, o);
      } else assert.equal(moved, s);
    }
  }
});


test('every setting leads to a door or the empty bank, and simultaneous prints never meet', () => {
  for (const spec of DAYS) {
    const o = build(spec);
    const active = spec.active.map(id => at(o, id));
    const docks = o.boat ? [crossing[0], crossing.at(-1)] : [undefined];
    for (let bits = 0; bits < 2 ** active.length; bits++) {
      active.forEach((t, i) => { t.rot = (bits >> i) & 1; });
      for (const dock of docks) {
        const walks = {};
        for (const { who } of o.walkers) {
          const w = walkOf(o, who, dock);
          if (w.end.kind === 'spill') {
            assert.equal(w.end.reason, 'no-boat');
            assert.ok(o.boat);
            assert.ok([crossing[0], crossing.at(-1)].includes(address(w.end)));
            assert.notEqual(address(w.end), dock);
          } else {
            assert.ok(doors[address(w.end)]);
            assert.ok(['wrong', 'home'].includes(w.end.kind));
          }
          walks[who] = w;
        }
        assert.equal(judge(o, walks).stretches.length, 0);
      }
    }
  }
});
