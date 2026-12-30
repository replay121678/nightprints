import { address } from '../town/days.js';
import { places, stones } from '../town/map.js';
import { progress } from '../night-town/streets.js';
import { note, side, weight, press, arrivals, phrasing, pluck } from './night-notes.js';
import { tomorrow } from './night-print.js';

// Invert the picture's clock, including the flat part of progress().d.
// A note on the plateau belongs to its leading edge. The tiny distance
// tolerance keeps rounding in the plateau from postponing it to the exit.
function seconds(path, distance) {
  let start = 0, end = path.duration;
  while (end - start > .05) {
    const mid = (start + end) * .5;
    if (progress(path, mid).d < distance - .00001) start = mid;
    else end = mid;
  }
  return end / 1000;
}

const beside = (walk, c) => walk.cells.some(d => !d.byBoat && address(d) === address(c) &&
  [d.in, d.out].every(k => k === c.in || k === c.out));
function neighbours(sheet, walk, cell, id) {
  const { who } = walk;
  if (cell.byBoat) return [];
  const answers = [];
  for (const old of Object.values(sheet.walks)) {
    if (!old || old.who === who) continue;
    const other = old.who;
    // On an open sheet one can pass a wall on both sides and share only one.
    const run = !beside(old, cell) ? -1 : sheet.stretches.findIndex(s => s.who.includes(who) &&
      s.who.includes(other) && s.cells.some(p => address(p) === id));
    if (run >= 0) {
      const forbidden = sheet.order.wishes.some(w => w.kind === 'apart' &&
        (w.who ?? ['indigo', 'vermilion']).every(k => k === who || k === other));
      answers.push({ other, kind: forbidden ? 'cut' : 'together', run, z: cell.z });
      continue;
    }
    for (const c of old.cells) {
      if (c.byBoat || address(c) !== id) continue;
      if (places[id] === 'bridge' && c.z !== cell.z) {
        answers.push({ other, kind: 'bridge', z: c.z });
      } else if (stones.includes(id) && ![c.in, c.out].some(d => d === cell.in || d === cell.out)) {
        answers.push({ other, kind: 'wall', z: c.z });
      }
    }
  }
  return answers;
}

const sustain = (p, pitch, gain) => ({ ...p, key: 'air/' + pitch, gain, kind: 'resonance' });

export function walkScore(path, sheet, v) {
  const { moving: r, duration } = path, { walk } = r, { who, cells, end } = walk;
  const plays = [], steps = [], seen = new Set();
  const line = phrasing(r);
  for (const [i, span] of r.spans.entries()) {
    const { id, mid } = span, cell = cells[i], at = seconds(path, mid);
    const pan = side(v, id), here = { at, id, pan };
    const answers = neighbours(sheet, walk, cell, id);
    const cut = answers.some(a => a.kind === 'cut');
    const shared = answers.some(a => a.kind === 'together');
    const bridge = answers.some(a => a.kind === 'bridge');
    const touch = line[i].strength * (shared ? 1.06 : 1);
    const key = pluck(who, note(who, id, cell.z), touch);
    const p = { ...here, who, key, gain: weight[who] * touch, kind: 'step' };
    if (cell.byBoat) {
      // Leave the walking pulse behind. One pull of the oar, then the
      // knock against the opposite bank. Keep the pitch beneath the water.
      p.kind = 'water';
      p.gain *= .43;
      if (places[id] === 'pond') p.key = 'air/' + note(who, id);
    }
    if (bridge && !cell.z) p.gain *= .72;
    if (cut) {
      // Stop the ringing that led into the forbidden chord as well.
      for (const prev of plays) {
        const length = at - prev.at + .078;
        if (length < 1.8) prev.length = Math.min(prev.length ?? Infinity, length);
      }
      p.length = .078;
    }
    steps.push(p);
    plays.push(p);
    if (mid === path.pause) plays.push(sustain(p, note(who, id, cell.z), .099));

    for (const { other, kind, run, z } of answers) {
      const response = .76 * touch;
      const answer = { ...here, who: other, kind, key: pluck(other, note(other, id, z), response),
        gain: weight[other] * response };
      if (kind === 'wall') {
        if (seen.has(other + id)) continue;
        seen.add(other + id);
        answer.gain *= .66;
        answer.length = .124;
        answer.pan += pan > 0 ? -.1 : .1;
      } else if (kind === 'bridge') {
        answer.gain *= z ? .78 : .54;
        answer.pan += z ? -.13 : .13;
        // Keep the upper lip and the arch a register apart in either order.
        plays.push(sustain(answer, z ? 74 : 47, z ? .059 : .098));
        if (mid === path.pause) {
          const lower = z ? p : answer;
          plays.push({ ...sustain(lower, 47, .087), at: at + .24 });
        }
      } else {
        answer.run = run;
        if (cut) answer.length = p.length;
        if (mid === path.pause) plays.push(sustain(answer, note(other, id, z), .088));
      }
      plays.push(answer);
    }
  }

  if (r.water) {
    const { start, end, from } = r.water;
    const to = walk.voyages[0].to;
    plays.push({ key: 'boat', who, id: from, pan: side(v, from), at: seconds(path, start), gain: arrivals.boat },
      { key: 'boat', who, id: to, pan: side(v, to), at: seconds(path, end), gain: .142, length: .154 });
  }

  const id = address(end), pan = side(v, id), arrival = seconds(path, r.length);
  const key = end.kind === 'spill' ? 'shore' : end.kind;
  plays.push({ key, who, id, at: arrival, gain: arrivals[key], pan });
  const over = duration / 1000;
  let replay = null;
  if (sheet.done) {
    plays.push({ ...press, at: over });
    replay = tomorrow(sheet, path.routes, v);
    for (const p of replay.plays) plays.push({ ...p, at: over + .53 + p.at });
  }
  plays.sort((a, b) => a.at - b.at);
  return { plays, steps, arrival, over, replay };
}
