// Offline twin of the mono sources, equal-power pan and gain ramps.
import { RATE, render } from './night-voices.js';
import { rain } from './night-notes.js';

const cache = new Map();
export function mix({ plays, over }, wet = true) {
  const b = new Float32Array(2 * Math.ceil(RATE * over));
  for (const p of wet ? [...rain, ...plays] : plays) {
    if (!cache.has(p.key)) cache.set(p.key, render(p.key));
    const data = cache.get(p.key), loop = p.key.startsWith('rain/');
    const from = Math.round(p.at * RATE);
    const to = Math.min(b.length / 2 - from, loop ? Infinity : data.length,
      Math.round((p.length ?? Infinity) * RATE));
    const angle = (p.pan + 1) * Math.PI / 4;
    const left = p.gain * Math.cos(angle), right = p.gain * Math.sin(angle);
    for (let i = 0; i < to; i++) {
      const fade = loop ? Math.min(1, i / (RATE * .38)) :
        p.length ? Math.min(1, (to - i) / (RATE * .021)) : 1;
      const s = data[i % data.length] * fade;
      b[2 * (from + i)] += left * s;
      b[2 * (from + i) + 1] += right * s;
    }
  }
  return b;
}
