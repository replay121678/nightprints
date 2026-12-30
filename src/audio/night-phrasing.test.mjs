import test from 'node:test';
import assert from 'node:assert/strict';
import { replay } from '../night-town/ledger.js';
import { view } from '../night-town/streets.js';
import { example, printOf, town } from './night-print.js';
import { RATE, render } from './night-voices.js';
import { mix } from './night-mix.mjs';

test('both hands keep the appointed times through changes of touch', () => {
  for (const v of [view(), view(true)]) {
    const page = n => printOf(example(n), v).plays;
    const at = (plays, id) => plays.filter(p => p.id === id).map(p => p.at);
    const four = page(4);
    assert.deepEqual(at(four, 'I3'), [2.03, 2.03]);
    for (const [id, beat] of [['H4', 3.21], ['I4', 3.42], ['I3', 3.64]]) {
      assert.deepEqual(at(page(6), id), [beat, beat]);
    }
    for (const who of ['indigo', 'vermilion']) {
      const line = four.filter(p => p.who === who);
      assert.ok(line.some(p => p.key.endsWith('/light')));
      assert.ok(line.some(p => !p.key.endsWith('/light')));
      assert.ok(line.at(-1).gain > line.at(-2).gain);
      const seat = line.findIndex(p => p.id === 'I3');
      assert.ok(line[seat].gain > line[seat + 1].gain);
    }
  }
});

test('the longer common walk to G1 also stays in time after I2', () => {
  const sheet = replay(8, 'G2 I2 G4 G6 indigo G4 I4 G6 vermilion'.split(' '));
  for (const vertical of [false, true]) {
    const { plays } = printOf(sheet, view(vertical));
    const expected = vertical ? [3910, 4180, 4427, 4678, 4850] : [3910, 4180, 4428, 4680, 4850];
    for (const who of ['indigo', 'vermilion']) {
      const end = plays.filter(p => p.who === who).slice(-5);
      assert.deepEqual(end.map(p => p.id), ['I3', 'I2', 'H2', 'G2', 'G1']);
      assert.deepEqual(end.map(p => Math.round(p.at * 1000)), expected);
    }
  }
});

test('the child answers from behind the melody at both meetings', () => {
  const { plays } = printOf(example(7), view());
  for (const [id, at] of [['I6', 1.96], ['K5', 2.55]]) {
    const together = plays.filter(p => p.at === at && p.id === id);
    const child = together.find(p => p.who === 'child');
    const adult = together.find(p => p.who !== 'child');
    assert.ok(child.key.endsWith('/light') && child.gain < adult.gain / 3);
  }
});

test('rain stays below the lightest step and takes over from the final note', () => {
  const suite = town(Array.from({ length: 8 }, (_, i) => printOf(example(i + 1), view())));
  const outside = mix({ plays: [], over: suite.over });
  const inside = mix(suite, false);
  const power = a => a.reduce((total, s) => total + s * s, 0) / a.length;
  const floor = power(outside), levels = new Map();
  for (const { key, gain, kind } of suite.plays) {
    if (kind !== 'step') continue;
    if (!levels.has(key)) levels.set(key, power(render(key)));
    assert.ok(levels.get(key) * gain ** 2 / 2 > floor, key);
  }
  const early = a => power(a.subarray(-3 * RATE, -2 * RATE));
  const late = a => power(a.subarray(-RATE));
  assert.ok(early(inside) > early(outside));
  assert.ok(late(inside) < late(outside) && late(outside) > 0);
  assert.ok(inside.subarray(-RATE / 4).every(s => s === 0));
});
