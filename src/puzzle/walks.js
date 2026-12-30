import { evaluateLevel } from './graph.js';
import { follow, judgeLanes } from './lanes.js';

const paired = order => order.tiles.some(t => t.type === 'double');

const keepers = ['indigo', 'vermilion'];
const xy = ({ x, y }) => `${x},${y}`;
const point = ({ x, y }) => ({ x, y });
const distinct = cells => [...new Map(cells.map(c => [xy(c), point(c)])).values()];

// A single source and no forks: the graph's stream order is already walking order.
// Door and destination bookend the print. dir is the wet edge of the end tile.
function trace(order, who) {
  const walker = order.walkers.find(w => w.who === who);
  if (!walker) throw new Error(`Unknown walker: ${who}`);
  if (paired(order)) return follow(order, walker);
  const tiles = order.tiles.filter(t => t.type !== 'source' || t.id === walker.from);
  const { streams, leaks, truncated } = evaluateLevel({ ...order, tiles });
  const last = streams.at(-1);
  if (!last) throw new Error(`Missing door: ${walker.from}`);

  const cells = streams.filter(s => s.enterDir !== 'SRC' && s.exitDir !== 'END')
    .map(s => ({ x: s.x, y: s.y, z: s.z, in: s.enterDir, out: s.exitDir }));
  if (!truncated && !leaks.length && last.exitDir === 'END') {
    const home = tiles.find(t => t.type === 'imprint' && xy(t) === xy(last));
    const doors = Array.isArray(walker.to) ? walker.to : [walker.to];
    const kind = home && doors.includes(home.id) ? 'home' : 'wrong';
    return { who, cells, end: { kind, ...point(last), dir: last.enterDir } };
  }
  const leak = leaks[0] ?? last;
  return { who, cells, end: { kind: 'spill', ...point(leak), dir: leak.dir ?? last.exitDir } };
}

// The survey includes the continuous course of the boat, from landing to
// landing. A turn along the bank doesn't board it. Keep the crossing in
// the walk (so it interrupts 'together') and record which way it went.
export function walkOf(order, who, boat = order.boat?.start) {
  const walk = trace(order, who);
  const crossing = order.boat?.crossing ?? order.crossing;
  if (!crossing) return walk;
  const ids = new Map(order.tiles.map(t => [xy(t), t.id]));
  const path = walk.cells.map(c => ids.get(xy(c)));
  walk.voyages = [];
  for (let i = 0; i < path.length; i++) {
    const from = path[i];
    const forward = from === crossing[0];
    if (!forward && from !== crossing.at(-1)) continue;
    if (path[i + 1] !== (forward ? crossing[1] : crossing.at(-2))) continue;
    if (boat !== from) {
      const bank = walk.cells[i];
      walk.cells.length = i + 1;
      walk.end = { kind: 'spill', ...point(bank), dir: bank.out, reason: order.boat ? 'no-boat' : 'closed' };
      break;
    }
    const to = forward ? crossing.at(-1) : crossing[0];
    walk.voyages.push({ from, to });
    boat = to;
    for (const c of walk.cells.slice(i, i + crossing.length)) c.byBoat = true;
    i += crossing.length - 1;
  }
  return walk;
}

// Replay only the actions in the dry ink. Its stones may now face quite
// different ways. Failed walks (even failures after rowing) leave no boat
// movement on the sheet. Object keys for the walkers are in printing order.
export function pour(order, walks, who) {
  // The original boards also use the keys of the sheet as a fixed
  // drawing order. Preserve that order and the original return shape.
  if (!order.boat && !order.crossing && !paired(order)) {
    const walk = walkOf(order, who);
    return { walk, walks: { ...walks, [who]: walk.end.kind === 'home' ? walk : null } };
  }
  const next = { ...walks };
  delete next[who];
  let boat = order.boat?.start;
  const lifted = [];
  if (order.boat) {
    for (const [name, print] of Object.entries(next)) {
      if (!print) continue;
      const before = boat;
      for (const { from, to } of print.voyages) {
        if (boat !== from) {
          next[name] = null;
          lifted.push(name);
          boat = before;
          break;
        }
        boat = to;
      }
    }
  }
  const walk = walkOf(order, who, boat);
  const kept = walk.end.kind === 'home';
  next[who] = kept ? walk : null;
  if (kept && walk.voyages?.length) boat = walk.voyages.at(-1).to;
  return { walk, walks: next, boat, lifted };
}

// A run must be consecutive on BOTH originals, before filtering out the gaps.
function longestRun(a, b, same) {
  let best = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      let n = 0;
      while (i + n < a.length && j + n < b.length && same(a[i + n], b[j + n])) n++;
      if (n > best.length) best = a.slice(i, i + n);
    }
  }
  return best;
}

export function judge(order, walks) {
  if (paired(order)) return judgeLanes(order, walks);
  const map = new Map(order.tiles.map(t => [xy(t), t]));
  const tile = c => map.get(xy(c));
  // The graph records EXIT height. A slope is one surface even on the return trip.
  const same = (a, b) => !a.byBoat && !b.byBoat && xy(a) === xy(b) &&
    (a.z === b.z || tile(a)?.type === 'ramp');
  const shared = (a, b) => a.filter(c => b.some(d => same(c, d)));
  const printed = order.walkers.map(w => w.who).filter(w => walks[w]?.end.kind === 'home');
  const roads = new Map(printed.map(w => [w, walks[w].cells.filter(c =>
    tile(c)?.type !== 'source' && tile(c)?.type !== 'imprint')]));
  const meetings = [];
  for (const [i, a] of printed.entries()) {
    for (const b of printed.slice(i + 1)) meetings.push(...shared(roads.get(a), roads.get(b)));
  }

  function check(wish) {
    const [one, two] = wish.kind === 'pass' ? [wish.who] : wish.who ?? keepers;
    const a = roads.get(one), b = roads.get(two);
    if (!a || (two && !b)) return { ok: null, cells: [] };
    const here = c => tile(c)?.place === wish.at;
    if (wish.kind === 'pass') {
      const cells = distinct(a.filter(here));
      return { ok: cells.length > 0, cells };
    }
    if (wish.kind === 'home') {
      const ok = xy(walks[one].end) === xy(walks[two].end);
      return { ok, cells: ok ? [point(walks[one].end)] : [] };
    }
    const cells = distinct(shared(a, b));
    switch (wish.kind) {
      case 'apart': return { ok: cells.length === 0, cells };
      case 'meet':
        return { ok: cells.length === (wish.times ?? 1) && (!wish.at || cells.some(here)), cells };
      case 'together': {
        const run = longestRun(a, b, same);
        return { ok: run.length >= wish.steps, cells: run.map(point) };
      }
      case 'first': {
        const i = a.findIndex(c => b.some(d => same(c, d)));
        const j = b.findIndex(c => a.some(d => same(c, d)));
        const ok = i >= 0 && here(a[i]) && a.length - i === b.length - j &&
          a.slice(i).every((c, k) => same(c, b[j + k]));
        return { ok, cells };
      }
      default: throw new Error(`Unknown wish: ${wish.kind}`);
    }
  }

  const wishes = order.wishes.map(check);
  const done = printed.length === order.walkers.length && wishes.every(w => w.ok);
  return { done, wishes, meetings: distinct(meetings) };
}
