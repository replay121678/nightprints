import { stones } from '../town/map.js';

// One line per street, read in either direction. The rice fields take
// the opening three notes back down to the low A. I6 has two floors.
const street = {
  A6: 1, B6: 1, C6: 4, D6: 5, E6: 3, F6: 2, G6: 1, H6: 3,
  I6: 1, J6: 6, K6: 4, L6: 2, M6: 3, N6: 5, O6: 4,
  E7: 2, E8: 1, F8: 0, G8: 2, H8: 1, I8: 4, J8: 5, J7: 6, K7: 5,
  E5: 4, G5: 2, I5: 2, K5: 6,
  C4: 1, D4: 2, E4: 5, F4: 6, G4: 4, H4: 3, I4: 4, J4: 5, K4: 4,
  C3: 0, E3: 3, G3: 5, I3: 6, K3: 1, L3: 5,
  C2: 1, D2: 1, E2: 2, F2: 4, G2: 3, H2: 2, I2: 4, J2: 1, L2: 6,
  C1: 3, D1: 4, E1: 3, G1: 1, I1: 5, J1: 7, K1: 6, L1: 4, L4: 3,
  G7: 1, I7: 1
};
const parts = {
  indigo:    [45, 50, 52, 54, 57, 59, 62, 64],
  vermilion: [54, 59, 61, 62, 66, 67, 71, 73],
  child:     [62, 66, 67, 69, 73, 74, 78, 79]
};

export function note(who, id, z = 0) {
  const degree = id === 'I6' && z ? 6 : street[id];
  return parts[who][degree];
}

export const side = (v, id) => (2 * v.pin(id)[0] / v.width - 1) * .86;
export const weight = { indigo: .208, vermilion: .16, child: .134 };
export const rain = [
  { key: 'rain/0', at: 0, gain: .014, pan: -.78 },
  { key: 'rain/1', at: 0, gain: .014, pan: .78 }
];

export function turnScore(id, v) {
  return [{ key: 'wall/' + stones.indexOf(id), id, at: 0, gain: .102, pan: side(v, id) }];
}

export const press = { key: 'press', gain: .352, pan: 0 };
export const arrivals = { home: .19, wrong: .205, boat: .21, shore: .147 };

// Draw a line towards each meeting and the door. Break long approaches
// at a corner, drop the wrist, then start lightly on the far side.
// Only a print uses the timing suggestions, never the moving picture.
export function phrasing(r, held = new Set()) {
  const line = [], last = r.spans.length;
  function phrase(end, arrival) {
    const first = line.length, count = end - first + 1;
    for (let i = first; i <= end; i++) {
      const u = (i - first + 1) / count;
      const arc = Math.sin(Math.PI * u);
      const strength = arrival ? .47 + .63 * u ** 1.6 : .48 + .45 * arc;
      const push = arc * (.046 * Math.cos(Math.PI * u) - .024);
      line.push({ strength, push: i === end || i === 0 ? 0 : push });
    }
  }
  for (let i = 0; i <= last; i++) {
    if (i !== last && !held.has(i) && !['I3', 'I6'].includes(r.spans[i].id)) continue;
    while (i - line.length >= 7) {
      const mid = line.length + Math.min(5, Math.floor((i - line.length) / 2));
      const bend = [mid, mid - 1, mid + 1].find(j => r.spans[j].p);
      phrase(bend ?? mid, false);
    }
    phrase(i, true);
  }
  return line;
}

export const pluck = (who, pitch, strength) => who + '/' + pitch + (strength < .74 ? '/light' : '');

const strings = [
  ...Object.keys(parts).flatMap(who => parts[who].map(n => who + '/' + n)),
  // On either approach to the last door Vermilion takes Indigo's line.
  'vermilion/50', 'vermilion/52', 'vermilion/57'
];
export const bank = [
  ...stones.map((_, i) => 'wall/' + i),
  ...strings.flatMap(key => [key, key + '/light']),
  ...Object.keys(arrivals), 'paper', 'press', 'air/38/last',
  ...rain.map(p => p.key),
  ...new Set([38, 40, 42, 45, 47, ...Object.values(parts).flat()].map(n => 'air/' + n))
];
