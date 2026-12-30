import { getTileChannels, rotateTile } from '../puzzle/graph.js';
import { judge, pour } from '../puzzle/walks.js';
import { ORDERS } from '../puzzle/orders.js';
import { width, height, streets, stones, places, doors, slopes, crossing } from './map.js';

export const address = ({ x, y }) => String.fromCharCode(65 + x) + (y + 1);
export const cell = id => ({ x: id.charCodeAt(0) - 65, y: Number(id.slice(1)) - 1 });
export const at = (order, id) => order.tiles.find(t => t.id === id);

export function expand(run) {
  const [head, ...via] = run.split(' ');
  const path = [head];
  let { x, y } = cell(head);
  for (const id of via) {
    const q = cell(id);
    if (q.x !== x && q.y !== y) throw Error('Diagonal at ' + id);
    while (q.x !== x || q.y !== y) {
      x += Math.sign(q.x - x);
      y += Math.sign(q.y - y);
      path.push(address({ x, y }));
    }
  }
  return path;
}

function survey() {
  const links = new Map();
  function join(id, next) {
    const a = cell(id), b = cell(next);
    if (!links.has(id)) links.set(id, new Set());
    links.get(id).add(b.x > a.x ? 'E' : b.x < a.x ? 'W' : b.y < a.y ? 'N' : 'S');
  }
  for (const run of streets) {
    const path = expand(run);
    for (let i = 1; i < path.length; i++) {
      join(path[i - 1], path[i]);
      join(path[i], path[i - 1]);
    }
  }
  return Array.from(links, ([id, ports]) => {
    const t = { id, ...cell(id), rot: 0, locked: true, place: places[id] };
    if (doors[id]) return { ...t, type: 'imprint', inDir: [...ports][0] };
    if (stones.includes(id)) return { ...t, type: 'double' };
    if (places[id] === 'bridge') return { ...t, type: 'bridge' };
    if (id in slopes) return { ...t, type: 'ramp', rot: slopes[id] };
    if (ports.size === 2) {
      for (const type of ['straight', 'curve']) for (let rot = 0; rot < 4; rot++) {
        if (getTileChannels({ type, rot })[0].ports.every(d => ports.has(d))) return { ...t, type, rot };
      }
    }
    throw Error('Incomplete street at ' + id);
  });
}

const lots = survey();

export function build({ number, pose, active, walkers, boat }) {
  const { title, line, wishes } = ORDERS[number - 1];
  const tiles = lots.map(t => {
    const source = walkers.find(w => w.from === t.id);
    if (source) {
      const { inDir, ...door } = t;
      return { ...door, type: 'source', outDir: inDir, initialColor: source.who === 'child' ? 'clear' : source.who };
    }
    if (t.type !== 'double') return { ...t };
    return { ...t, rot: Number(pose[stones.indexOf(t.id)]), locked: !active.includes(t.id) };
  });
  const pond = [...crossing];
  return { number, title: { ...title }, line: { ...line }, tiles, width, height,
    walkers: walkers.map(w => ({ ...w, to: Array.isArray(w.to) ? [...w.to] : w.to })),
    wishes: wishes.map(w => Array.isArray(w.who) ? { ...w, who: [...w.who] } : { ...w }),
    ...(boat ? { crossing: pond, boat: { start: boat, crossing: pond } } : {}) };
}

export function blank(order) {
  const walks = Object.fromEntries(order.walkers.map(w => [w.who, null]));
  return { order, walks, wet: null, last: null, lifted: [], boat: order.boat?.start, ...judge(order, walks) };
}

export function turn(state, id, delta = 1) {
  const t = at(state.order, id);
  if (!t || t.locked) return state;
  const order = rotateTile(state.order, t.x, t.y, delta);
  return { ...state, order, last: id, wet: null, lifted: [] };
}

export function send(state, who) {
  const { order } = state;
  const { walk, walks, boat, lifted } = pour(order, state.walks, who);
  return { ...state, walks, boat, lifted, wet: walk.end.kind === 'home' ? null : walk, ...judge(order, walks) };
}
