import { DIR_DELTA, OPPOSITE, getTileChannels } from './graph.js';

const pos = c => ({ x: c.x, y: c.y });
const index = (o, c) => c.y * o.width + c.x;

// On the double stones every rim is connected. A door is a possible
// destination even when someone else started there. Follow one channel
// at a time so revisiting a crossing on its other arc is unambiguous.
export function follow(order, walker) {
  const tiles = new Map(order.tiles.map(t => [index(order, t), t]));
  const source = order.tiles.find(t => t.id === walker.from);
  const goals = [walker.to].flat();
  const cells = [];
  let { x, y } = source, out = getTileChannels(source)[0].ports[0], z = 0;
  while (cells.length <= 2 * tiles.size) {
    const { dx, dy } = DIR_DELTA[out], entry = OPPOSITE[out];
    x += dx;
    y += dy;
    const t = tiles.get(y * order.width + x);
    const ch = t && t.x === x && getTileChannels(t).find(c =>
      c.ports.includes(entry) && (c.portLevels?.[entry] ?? c.z) === z);
    if (!ch) throw Error('Broken street beyond ' + (x - dx) + ',' + (y - dy));
    if (t.type === 'imprint' || t.type === 'source') {
      const kind = goals.includes(t.id) ? 'home' : 'wrong';
      return { who: walker.who, cells, end: { kind, x, y, dir: entry } };
    }
    out = ch.straightThrough ? out : ch.ports.find(d => d !== entry);
    z = ch.portLevels?.[out] ?? ch.z;
    cells.push({ x, y, z, in: entry, out });
  }
  throw Error('No exit from ' + source.id);
}

// A lane is the unordered pair of rims on one surface. A ramp has one
// surface even though its exit height depends on the direction of travel.
function common(a, b, tile) {
  const runs = [];
  for (const [i, c] of a.entries()) {
    if (c.byBoat) continue;
    const j = b.findIndex(d => !d.byBoat && d.x === c.x && d.y === c.y &&
      (d.z === c.z || tile(c).type === 'ramp') &&
      ((c.in === d.in && c.out === d.out) || (c.in === d.out && c.out === d.in)));
    if (j < 0) continue;
    const step = c.in === b[j].in ? 1 : -1;
    const last = runs.at(-1);
    if (last && step === last.step && i === last.i + last.cells.length && j === last.j + step * last.cells.length) {
      last.cells.push(pos(c));
    } else runs.push({ i, j, step, cells: [pos(c)] });
  }
  return runs;
}

export function judgeLanes(order, walks) {
  const tiles = new Map(order.tiles.map(t => [index(order, t), t]));
  const tile = c => tiles.get(index(order, c));
  const names = order.walkers.map(w => w.who).filter(w => walks[w]?.end.kind === 'home');
  const stretches = [];
  for (const [i, one] of names.entries()) for (const two of names.slice(i + 1)) {
    for (const r of common(walks[one].cells, walks[two].cells, tile)) {
      // Keep the occurrence on each walk. A wall can be visited on both arcs.
      const starts = [r.i, r.step === 1 ? r.j : r.j - r.cells.length + 1];
      stretches.push({ who: [one, two], cells: r.cells, forward: r.step === 1, starts });
    }
  }
  const wishes = order.wishes.map(w => {
    const [one, two] = w.kind === 'pass' ? [w.who] : w.who ?? ['indigo', 'vermilion'];
    if (!names.includes(one) || (two && !names.includes(two))) return { ok: null, cells: [] };
    const a = walks[one].cells, here = c => tile(c).place === w.at;
    if (w.kind === 'pass') {
      const cells = a.filter(here).map(pos);
      return { ok: cells.length > 0, cells };
    }
    if (w.kind === 'home') {
      const end = walks[one].end;
      const ok = index(order, end) === index(order, walks[two].end);
      return { ok, cells: ok ? [pos(end)] : [] };
    }
    const b = walks[two].cells, runs = common(a, b, tile);
    const cells = runs.flatMap(r => r.cells);
    switch (w.kind) {
      case 'apart': return { ok: !runs.length, cells };
      case 'meet': return { ok: runs.length === (w.times ?? 1) && (!w.at || cells.some(here)), cells };
      case 'together': {
        const best = runs.sort((x, y) => y.cells.length - x.cells.length)[0];
        return { ok: (best?.cells.length ?? 0) >= w.steps, cells: best?.cells ?? [] };
      }
      case 'first': {
        const r = runs[0];
        const ok = runs.length === 1 && r.step === 1 && here(cells[0]) &&
          r.i + cells.length === a.length && r.j + cells.length === b.length;
        return { ok, cells };
      }
      default: throw Error('Unknown wish ' + w.kind);
    }
  });
  return { done: names.length === order.walkers.length && wishes.every(w => w.ok),
    wishes, meetings: stretches.map(r => r.cells[0]), stretches };
}
