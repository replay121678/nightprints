// Mono originals. The worker, the time-sliced fallback and the offline
// player all run these same recipes, including the early reflections.
export const RATE = 32000;
// Repeatable chance, 0 to 1.
function dice(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const tau = 2 * Math.PI;
const sample = t => Math.round(t * RATE);
const hz = n => 440 * 2 ** ((n - 69) / 12);
const buffer = t => new Float32Array(sample(t));

// Two decays, initially in phase. Life is the time to lose 60 dB.
function ring(b, t, f, weight, life, rise = .003) {
  const w = tau * f / RATE, r = .001 ** (1 / sample(life));
  const a = 2 * r * Math.cos(w), q = r * r, k = .05 ** (1 / sample(rise));
  let x = 0, y = -weight * Math.sin(w) / r, attack = 1;
  const end = Math.min(b.length, sample(t + life));
  for (let i = sample(t); i < end; i++) {
    const s = a * x - q * y;
    b[i] += s * (1 - attack);
    y = x;
    x = s;
    attack *= k;
  }
}

function rub(b, rand, t, span, weight, lo, hi, grain = 0) {
  const u = 1 - Math.exp(-tau * hi / RATE), v = 1 - Math.exp(-tau * lo / RATE);
  let x = 0, y = 0, z = 0;
  const start = sample(t), n = sample(span);
  for (let i = 0; i < n; i++) {
    x += u * (rand() * 2 - 1 - x);
    y += u * (x - y);
    z += v * (y - z);
    const p = i / n;
    const ripple = grain ? .68 + .32 * Math.sin(grain * tau * p * (1.55 - p * .55)) : 1;
    b[start + i] += (y - z) * weight * ripple * Math.sin(Math.PI * p);
  }
}

function bead(b, t, f, weight, life = .058) {
  const start = sample(t), n = sample(life);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    b[start + i] += weight * Math.sin(tau * f * i / RATE * (1 + .19 * u)) *
      Math.min(1, i / 55) * Math.exp(-7 * u);
  }
}

function* finish(b, room = .1, tail) {
  for (const [t, amount] of [[.032, 1], [.071, .73], [.121, .41]]) {
    yield;
    const d = sample(t);
    for (let i = d; i < b.length; i++) b[i] += room * amount * b[i - d];
  }
  const fade = tail ? sample(tail) : Math.min(sample(.11), b.length / 5 | 0);
  for (let i = 0; i < fade; i++) b[b.length - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / fade);
  yield;
  let peak = 0;
  for (let i = 0; i < b.length; i++) peak = Math.max(peak, Math.abs(b[i]));
  for (let i = 0; i < b.length; i++) b[i] /= peak;
  return b;
}

// First reflections from the near walls lose their bright edge. Use
// the direct sound for all four paths, so there is no periodic echo.
function* room(b) {
  const dry = b.slice();
  for (const [t, gain] of [[.0087, .23], [.0153, -.17], [.0238, .14], [.0431, .09]]) {
    yield;
    let low = 0;
    const d = sample(t);
    for (let i = d; i < b.length; i++) {
      low += .35 * (dry[i - d] - low);
      b[i] += gain * low;
    }
  }
}

function* wall(index) {
  const b = buffer(.74), rand = dice(1171 + index);
  // Air in the hollow, flex of the clay, two close modes of the rim.
  // A thicker lip needn't mean a bigger cavity.
  const body = [164, 193, 151, 205, 143, 181, 158, 134, 174, 149][index];
  const lip = [570, 514, 446, 653, 487, 613, 541, 398, 470, 579][index];
  const split = 5 + rand() * 11;
  ring(b, 0, body, .43, .154, .005);
  ring(b, .001, lip, .25, .32);
  ring(b, .002, lip * 2.58, .105, .113);
  rub(b, rand, 0, .022, .47, 260, 2920);
  rub(b, rand, .009, .196, .68, 105, 840, 4 + rand() * 3);
  for (let n = 0; n < 17; n++) {
    if (!(n % 4)) yield;
    const t = .021 + rand() * .164, g = .03 + rand() ** 2 * .13;
    rub(b, rand, t, .009 + rand() * .017, g * 2, 340, 2390);
    ring(b, t, 230 + 218 * rand(), g, .027 + .034 * rand());
  }
  const end = .207 + rand() * .009;
  for (const [t, g] of [[end, 1], [end + .026, .29]]) {
    yield;
    rub(b, rand, t, .017, g * .6, 270, 2760);
    ring(b, t, 94, .56 * g, .155, .007);
    ring(b, t + .002, body, 1.05 * g, .35, .009);
    ring(b, t, body * 2.19, .55 * g, .24, .005);
    ring(b, t, lip, .48 * g, .71, .004);
    ring(b, t + .001, lip + split, .23 * g, .55, .006);
    ring(b, t, lip * 1.73, .18 * g, .347);
    ring(b, t + .002, lip * 2.58, .13 * g, .211);
  }
  yield* room(b);
  return yield* finish(b, .16);
}

// Indigo has a hollow body and a slow edge. Vermilion has a short,
// bright double string. The child's pickup is a pair of little bubbles.
function* step(who, pitch, light) {
  const b = buffer(1.03), f = hz(pitch), rand = dice(73 * pitch + who.length);
  const low = who === 'indigo', small = who === 'child';
  const life = low ? 1.38 : small ? .82 : 1.06;
  const rise = (low ? .019 : .009) + (light ? .009 : 0);
  // Pluck further from the bridge with the pad of the finger.
  const edge = light ? .32 : 1;
  const body = low ? 182 : small ? 385 : 266;
  ring(b, 0, body + rand() * 16, low ? .5 : .32, .094, light ? .01 : .005);
  ring(b, .004, body * 2.28, .25 * edge, .057);
  rub(b, rand, 0, .024, .57 * edge, 440, 3550);
  rub(b, rand, .013, .056, .26 * edge, 970, 4800);
  yield;
  ring(b, 0, f, .78, life, rise);
  ring(b, .001, f * 1.004, .24, life * .89, rise * 2);
  ring(b, .002, f * 2.002, low ? .52 : .23, life * .86, rise);
  yield;
  ring(b, 0, f * 3.009, (low ? .32 : .19) * edge, life * .69, .012);
  ring(b, 0, f * (small ? 4.17 : low ? 4.73 : 4.012), (low ? .13 : .23) * edge, .32, .005);
  ring(b, 0, f * 5.036, (small ? .06 : .13) * edge, .15);
  if (low) {
    ring(b, 0, f * 1.694, .24, .206);
    ring(b, .01, f * .5, .28, .87, .04);
  } else if (small) {
    bead(b, 0, 1117, .86 * edge);
    bead(b, .035, 1643, .53 * edge);
  } else {
    ring(b, 0, f * 2.024, .34 * edge, .42, .006);
    bead(b, .002, 718 + rand() * 126, .31 * edge);
  }
  return yield* finish(b, light ? .23 : .15);
}

function* air(pitch, last) {
  const b = buffer(last ? 2.76 : 1.76), f = hz(pitch);
  for (const [ratio, g, life] of [[1, .57, 3.94], [1.002, .43, 3.12], [2.004, .47, 2.91],
    [3, .31, 2.45], [4.01, .14, 2.1], [6, .08, 1.73]]) {
    yield;
    ring(b, 0, f * ratio, g, life, .65);
  }
  if (last) {
    // Keep the shared D3 and its octave audible beyond the short plucks,
    // even without the D2 underneath. No second attack at the handover.
    yield;
    ring(b, 0, 2 * f, .64, 4.8, .34);
    yield;
    ring(b, .017, 4.002 * f, .31, 4.1, .55);
    yield;
    ring(b, .029, 6.006 * f, .23, 3.96, .6);
  }
  return yield* finish(b, .18, last ? .72 : .11);
}

function* home() {
  const b = buffer(1.39), rand = dice(9);
  rub(b, rand, 0, .041, .58, 190, 3200);
  for (const [t, f, g] of [[0, 293.66, .81], [.061, 440, .41], [.147, 587.33, .49]]) {
    yield;
    ring(b, t, f, g, 1.83, .017);
    ring(b, t, f * 2.007, g * .41, 1.05);
    ring(b, t, f * 2.706, g * .16, .3);
  }
  return yield* finish(b, .18);
}

function* window() {
  const b = buffer(1.05), rand = dice(63);
  // A catch, a dragging wooden sash and a small question from inside.
  for (const t of [0, .049, .308]) {
    rub(b, rand, t, .018, 1, 640, 3700);
    ring(b, t, 267, .64, .103);
    ring(b, t, 764, .42, .069);
    ring(b, t, 1127, .22, .047);
  }
  yield;
  rub(b, rand, .07, .247, 1.32, 145, 1870, 13);
  for (const [t, f] of [[.45, 391.99], [.622, 493.88]]) {
    ring(b, t, f, .44, .49, .043);
    ring(b, t, f * 2, .21, .31, .061);
    ring(b, t, f * 3.01, .09, .21, .04);
  }
  return yield* finish(b);
}

function* shore() {
  const b = buffer(1.1), rand = dice(57);
  // A foot stops short. The water draws back under the empty landing.
  ring(b, 0, 156, .68, .23, .009);
  ring(b, .004, 367, .28, .18, .006);
  rub(b, rand, 0, .082, .59, 124, 1240);
  rub(b, rand, .038, .403, .57, 180, 1350, 2);
  yield;
  ring(b, .025, hz(62), .37, .78, .074);
  ring(b, .252, hz(59), .29, 1.18, .17);
  ring(b, .264, hz(47), .21, 1.2, .19);
  for (let i = 0; i < 13; i++) {
    if (!(i % 4)) yield;
    const t = .06 + rand() * .56;
    ring(b, t, 490 + rand() * 910, .078 * (1 - t), .048 + rand() * .083);
  }
  return yield* finish(b, .18);
}

function* boat() {
  const b = buffer(.66), rand = dice(48);
  ring(b, 0, 119, .79, .51);
  ring(b, .003, 246, .57, .47);
  ring(b, .005, 513, .25, .204);
  rub(b, rand, .016, .38, .72, 212, 2150, 3);
  rub(b, rand, .22, .29, .32, 900, 4930);
  for (let i = 0; i < 8; i++) ring(b, .18 + i * .013, 313 - 7 * i, .127, .11);
  ring(b, .37, 182, .48, .25);
  ring(b, .374, 451, .28, .17);
  bead(b, .455, 782, .38, .093);
  for (let i = 0; i < 47; i++) {
    if (!(i % 4)) yield;
    const t = rand() * .44;
    bead(b, t, 310 + rand() ** 2 * 2100, .05 + rand() * .21, .08);
  }
  return yield* finish(b);
}

function* press() {
  const b = buffer(1.24), rand = dice(72), down = .103;
  // Paper bends, then a single stroke into felt. Leave the open D and A
  // on the bed of the press through the first notes of the print.
  rub(b, rand, 0, .128, .48, 240, 1490);
  rub(b, rand, .053, .126, .81, 65, 530);
  ring(b, down, 96, .69, .218, .009);
  ring(b, down, 334, .36, .155, .006);
  ring(b, down, 643, .18, .105, .005);
  rub(b, rand, down, .06, .77, 110, 1290);
  yield;
  ring(b, down + .002, hz(38), 1.08, .57, .016);
  ring(b, down, hz(50), .88, .72, .012);
  ring(b, down + .004, hz(57), .41, .63, .021);
  ring(b, down, hz(69), .34, .47, .012);
  rub(b, rand, .169, .237, .22, 450, 1840);
  yield;
  ring(b, down + .016, hz(62), .42, 2.14, .14);
  ring(b, down + .024, hz(69), .19, 1.84, .18);
  yield* room(b);
  return yield* finish(b, .14);
}

function* paper() {
  const b = buffer(.35), rand = dice(93);
  rub(b, rand, 0, .178, 1, 634, 4900, 3);
  yield;
  rub(b, rand, .091, .211, .74, 230, 2060, 8);
  return yield* finish(b);
}

function drop(b, rand, t, g, pond) {
  if (pond) {
    // A little air trapped at the surface, then concentric ripples.
    const f = 480 + 690 * rand();
    rub(b, rand, t, .024, g * 1.6, 320, 2540);
    bead(b, t + .006, f, g * .68, .043 + .044 * rand());
    ring(b, t + .014, f * .63, g * .2, .117, .009);
  } else {
    // A roof tile gives even a very small impact a hollow aftersound.
    const f = 630 + rand() * 420;
    rub(b, rand, t, .012 + rand() * .014, g * 1.7, 620, 4180);
    ring(b, t, f, g * .46, .097 + rand() * .06);
    ring(b, t, f * 2.37, g * .21, .047);
  }
}

// Two different lengths, no common beat. A few near drops, then little
// showers passing along the roofs. There is no continuous noise source.
function* rain(side) {
  const rand = dice(803 + side), span = side ? 6.71 : 5.39;
  const n = sample(span), overlap = sample(.23);
  const b = new Float32Array(n + overlap);
  for (let i = 0; i < 15; i++) {
    const t = rand() * span, g = .16 + rand() * .42;
    for (let j = 0; j < 14; j++) {
      if (!(j % 4)) yield;
      const ripple = (t + rand() ** 2 * .82) % span;
      rub(b, rand, ripple, .034 + .09 * rand(), g, 160, 900 + rand() * 1800);
    }
  }
  for (let i = 0; i < 81; i++) {
    if (!(i % 3)) yield;
    drop(b, rand, rand() * span, .15 + .5 * rand() ** 3, rand() < (side ? .75 : .23));
  }
  for (const t of side ? [1.83, 4.72] : [.76, 3.31]) {
    yield;
    drop(b, rand, t, .89, !!side);
    drop(b, rand, t + .07 + rand() * .12, .28, !side);
  }
  for (let i = 0; i < overlap; i++) {
    const a = i * Math.PI / (2 * overlap);
    b[i] = Math.cos(a) * b[n + i] + Math.sin(a) * b[i];
  }
  yield;
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(b[i]));
  yield;
  for (let i = 0; i < n; i++) b[i] /= peak;
  return b.slice(0, n);
}

export function* synth(key) {
  const [name, value, touch] = key.split('/');
  switch (name) {
    case 'wall': return yield* wall(+value);
    case 'rain': return yield* rain(+value);
    case 'air': return yield* air(+value, touch === 'last');
    case 'indigo': case 'vermilion': case 'child': return yield* step(name, +value, touch === 'light');
    case 'home': return yield* home();
    case 'wrong': return yield* window();
    case 'shore': return yield* shore();
    case 'boat': return yield* boat();
    case 'press': return yield* press();
    case 'paper': return yield* paper();
    default: throw Error('Unknown sound ' + key);
  }
}

export function render(key) {
  const recipe = synth(key);
  let part;
  do part = recipe.next(); while (!part.done);
  return part.value;
}

// Both paths can yield inside a sound. Keep the first chunk out of the
// gesture even when a sandbox refuses to create the worker.
export function fillBank(keys, accept, budget) {
  function* recipes() {
    for (const key of keys) {
      accept(key, yield* synth(key));
      yield;
    }
  }
  const work = recipes();
  function slice() {
    const until = performance.now() + budget;
    do {
      if (work.next().done) return;
    } while (performance.now() < until);
    setTimeout(slice, 0);
  }
  setTimeout(slice, 0);
}
