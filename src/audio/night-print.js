// Only the still prints have a tempo of their own. Fit the lengths of
// the drawn streets between a few rendezvous, preserving walking order
// even when the keepers use a road in opposite directions.
import { address, begin, send, turn } from '../town/days.js';
import { places } from '../town/map.js';
import { journey, network } from '../night-town/streets.js';
import { note, side, weight, phrasing, pluck } from './night-notes.js';

// Entrance, door, and instants shared on the print (seconds).
const phrases = [
  [[0, 4.04]],
  [[0, 3.82], [.59, 3.41]],
  [[0, 4.08, { I6: 2.47 }], [.83, 3.09, { I6: 2.72 }]],
  [[0, 3.81, { I3: 2.03 }], [.46, 4.43, { I3: 2.03 }]],
  [[0, 4.13], [.54, 4.74]],
  [[.29, 4.23, { H4: 3.21, I4: 3.42, I3: 3.64 }],
    [0, 4.59, { H4: 3.21, I4: 3.42, I3: 3.64 }]],
  [[0, 4.21, { I6: 1.96 }], [1.49, 3.81, { K5: 2.55 }],
    [1.32, 4.55, { I6: 1.96, K5: 2.55 }]],
  [[.36, 4.85, { I3: 3.91, I2: 4.18 }], [0, 4.85, { I3: 3.91, I2: 4.18 }]]
];

// Nobody ordered the ninth sheet, so nobody wrote its tempo. All walk at
// one pace, and whoever sets out later is timed so that they stand in the
// middle of their common road together with the one who was there before.
function unwritten(routes) {
  const rows = [];
  const lane = c => address(c) + [c.in, c.out].sort().join('');
  for (const r of routes) {
    const { who, cells } = r.walk;
    let total = 0;
    const times = [...r.spans.map(s => s.mid), r.length].map((mid, i, all) => total += 74 + mid - (all[i - 1] ?? 0));
    let shift = rows.length * 560;
    for (const old of rows) {
      const theirs = new Map(old.cells.map((c, i) => [c.byBoat ? null : lane(c), i]));
      const both = cells.map((c, i) => [i, c.byBoat ? undefined : theirs.get(lane(c))]).filter(([, j]) => j !== undefined);
      if (!both.length) continue;
      const [i, j] = both[both.length >> 1];
      shift = old.shift + old.times[j] - times[i];
      break;
    }
    rows.push({ who, cells, times, shift });
  }
  const first = Math.min(...rows.map(({ times, shift }) => times[0] + shift));
  const last = Math.max(...rows.map(({ times, shift }) => times.at(-1) + shift));
  const seconds = Math.min(5.4, Math.max(2.2, (last - first) / 1050));
  // A shared path in the same direction can have several coincidences
  // besides the chosen midpoint. Pin all of them, allowing for roundoff.
  const ticks = new Map();
  return new Map(rows.map(({ who, times, shift }) => {
    const held = new Set();
    const beats = times.map((t, i) => {
      const beat = (t + shift - first) / (last - first) * seconds;
      const tick = Math.round(beat * 1e6);
      const other = ticks.get(tick);
      if (other) {
        other.held.add(other.i);
        held.add(i);
        return other.beat;
      }
      ticks.set(tick, { held, i, beat });
      return beat;
    });
    return [who, { held, times: beats }];
  }));
}

function timings(r, [start, end, anchors = {}]) {
  const notes = [...r.spans, { mid: r.length, id: address(r.walk.end) }];
  const times = [], held = new Set();
  let a = 0, prev = start;
  for (let b = 0; b < notes.length; b++) {
    const target = b === notes.length - 1 ? end : anchors[notes[b].id];
    if (target === undefined) continue;
    // Retain some room to articulate the three very close shop steps.
    const widths = [];
    let total = 0;
    for (let i = a; i <= b; i++) {
      const width = 74 + notes[i].mid - (notes[i - 1]?.mid ?? 0);
      total += width;
      widths.push(total);
    }
    for (const width of widths) times.push(prev + (target - prev) * width / total);
    times[b] = target;
    held.add(b);
    prev = target;
    a = b + 1;
  }
  return { times, held };
}

const bass = [38, 42, 47, 38, 45, 42, 47, 38, 45];

// The melody passes from hand to hand. On the seventh evening leave the
// child's line behind both adults until they have reached their doors.
function distance(number, index, at) {
  if (number === 7) {
    if (index === 2) return at > 4.21 ? .64 : .36;
    return index === (at <= 1.96 || at > 3.25 ? 0 : 1) ? 1 : .46;
  }
  const lead = at < 1.42 || (at > 2.7 && at < 3.7) ? 0 : 1;
  return index === lead ? 1 : .56;
}

export function tomorrow(sheet, routes, v) {
  const { number } = sheet.order;
  const walkers = sheet.order.walkers.filter(w => routes.some(r => r.walk.who === w.who));
  const own = phrases[number - 1] ? null : unwritten(routes);
  const plays = [];
  const breathe = (at, pitch, gain) => plays.push({ at, key: 'air/' + pitch, gain, pan: 0 });
  breathe(0, bass[number - 1], .112);
  // Let the bass change hands at the bend of the long phrase.
  const [at, pitch] = [[1.74, 45], [1.83, 47], [2.47, 38], [3.49, 45],
    [2.61, 42], [1.76, 47], [3.29, 45], [2.46, 47], [1.62, 42]][number - 1];
  breathe(at, pitch, .098);
  for (const [index, { who }] of walkers.entries()) {
    const r = routes.find(r => r.walk.who === who);
    const { times, held } = own?.get(who) ?? timings(r, phrases[number - 1][index]);
    const line = phrasing(r, held);
    const merge = number === 8 ? r.spans.indexOf(r.find('I3')) : Infinity;
    for (const [i, beat] of times.entries()) {
      // Keep at least half the interval on long free walks. The whole
      // final unison is fixed, including the longer approach to G1.
      const { strength, push } = line[i];
      const at = push && i < merge ? beat + Math.max((times[i - 1] - beat) / 4,
        Math.min((times[i + 1] - beat) / 4, push)) : beat;
      const c = r.walk.cells[i];
      const id = c ? r.spans[i].id : address(r.walk.end);
      const pitch = note(i >= merge ? 'indigo' : who, id, c?.z);
      const pond = c?.byBoat && places[id] === 'pond';
      let scale = walkers.length === 1 ? 1 : distance(number, index, at);
      if (!c && number !== 7) scale = Math.max(.85, scale);
      if (i >= merge) scale = .64;
      if (c?.byBoat) scale = .46;
      const touch = strength * scale;
      const key = pond ? 'air/' + pitch : pluck(who, pitch, touch);
      plays.push({ at, key, id, who, pan: side(v, id),
        gain: weight[who] * touch, kind: c ? 'step' : 'door' });
      if (pond) {
        plays.push({ at, key: 'boat', id, pan: side(v, id), gain: .09, length: .33 });
      }
    }
  }
  if (number === 4) breathe(2.03, 50, .108);
  if (number === 6) breathe(3.21, 45, .096);
  if (number === 7) breathe(1.96, 42, .079);
  if (number === 8) {
    breathe(3.91, 50, .082);
    breathe(4.85, 38, .154);
  }
  if (own) breathe(Math.max(...Array.from(own.values(), row => row.times.at(-1))), 38, .132);
  plays.sort((a, b) => a.at - b.at);
  return { number, plays, over: plays.at(-1).at + (number === 8 ? 1.76 : 1.03) };
}

// A visitor can open the atlas directly. For a missing print re-enact
// the turns in DAYS-REPORT, never replace a player's actual solution.
const examples = [
  ['E6'], ['I2 E4', ''], ['I2 G4 E6', ''], ['E4', 'K4 E6'],
  ['G4', 'G4 I4 G6'], ['K6', 'I2 G4'], ['I4', 'K4', 'K4 G6 K6'],
  ['G4 G6', 'G4 I4 G6']
];
export function example(number) {
  let sheet = begin(number);
  const people = sheet.order.walkers.map(w => w.who);
  if (number === 6) people.reverse();
  for (const [i, ids] of examples[number - 1].entries()) {
    for (const id of ids.split(' ').filter(Boolean)) sheet = turn(sheet, id);
    sheet = send(sheet, people[i]);
  }
  return sheet;
}

export function printOf(sheet, v) {
  const { routes } = journey(sheet, network(sheet.order, v));
  return tomorrow(sheet, routes, v);
}

export function town(prints) {
  const begins = [], plays = [];
  let start = .18;
  for (const { number, plays: notes } of prints) {
    begins.push(start);
    const [pace, gain, rest] = [
      [.94, .94, .52], [.91, .88, .35], [.98, .98, .42], [1.02, 1, .46],
      [.92, .87, .31], [.95, .96, .28], [.92, .9, .43], [1.06, 1, 3]
    ][number - 1];
    const end = notes.at(-1).at;
    for (const p of notes) {
      const key = number === 8 && p.at === end && p.key === 'air/38' ? 'air/38/last' : p.key;
      plays.push({ ...p, key, at: start + p.at * pace, gain: p.gain * gain });
    }
    start += end * pace + (number === prints.at(-1).number ? Math.max(1.76, rest) : rest);
  }
  return { plays, begins, over: start };
}
