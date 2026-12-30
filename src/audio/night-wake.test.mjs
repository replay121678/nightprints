import test from 'node:test';
import assert from 'node:assert/strict';
import { journey, network, view } from '../night-town/streets.js';
import { start, apply } from '../night-town/after.js';
import { NightSound } from './night-sound.js';

function makeClock(t, { emitStatechange = true } = {}) {
  let ms = 0, seq = 0, docHidden = false;
  const tasks = new Map(), starts = [];
  function replace(name, value) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]);
  }
  function later(fn, dt = 0) {
    tasks.set(++seq, { fn, at: ms + dt });
    return seq;
  }
  replace('setTimeout', later);
  replace('clearTimeout', id => tasks.delete(id));
  replace('requestAnimationFrame', fn => later(() => fn(performance.now()), 16));
  replace('cancelAnimationFrame', id => tasks.delete(id));
  replace('performance', { now: () => ms });
  const doc = new EventTarget();
  Object.defineProperty(doc, 'hidden', { configurable: true, get: () => docHidden });
  replace('document', doc);
  replace('Worker', class {
    postMessage(keys) {
      for (const key of keys) this.onmessage({ data: { key, data: { key, length: 32000 } } });
    }
    terminate() {}
  });
  const node = () => ({
    connect(next) { this.next = next; }, disconnect() { this.next = null; },
    gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }
  });
  const base = emitStatechange ? new EventTarget() : {};
  const card = Object.assign(base, {
    destination: node(), state: 'running', outputLatency: .012, currentTime: 10,
    suspend() { setState('suspended'); return Promise.resolve(); },
    createBuffer() { return { copyToChannel(data) { this.key = data.key; } }; },
    createGain: node,
    createBufferSource() {
      return {
        ...node(),
        start(at, offset = 0) { this.at = at; this.offset = offset; starts.push(this); },
        stop(at = card.currentTime) { this.stopAt = at; }
      };
    }
  });
  function setHidden(value) {
    docHidden = value;
    doc.dispatchEvent(new Event('visibilitychange'));
  }
  function setState(value) {
    card.state = value;
    if (emitStatechange) card.dispatchEvent(new Event('statechange'));
  }
  async function advance(dt) {
    await Promise.resolve();
    await Promise.resolve();
    const end = ms + dt;
    function tick(time) {
      if (card.state === 'running') card.currentTime += (time - ms) / 1000;
      ms = time;
    }
    for (;;) {
      let next;
      for (const [id, task] of tasks) if (task.at <= end && (!next || task.at < next.at)) next = { ...task, id };
      if (!next) break;
      tasks.delete(next.id);
      tick(Math.max(ms, next.at));
      next.fn();
      await Promise.resolve();
      await Promise.resolve();
    }
    tick(end);
    await Promise.resolve();
    await Promise.resolve();
  }
  const sound = new NightSound();
  sound.wake(card);
  return { card, sound, advance, starts, setState, setHidden, now: () => ms };
}

test('slow resume (>16 ms) during a walk schedules only future notes on time and never twice', async t => {
  const { card, sound, advance, starts, setState } = makeClock(t);
  await advance(20);
  setState('suspended');
  let resolvers = [];
  card.resume = () => new Promise(resolve => {
    resolvers.push(resolve);
  });
  const finishResume = () => {
    setState('running');
    for (const r of resolvers.splice(0)) r();
  };

  const sheet = apply(apply(start(1), 'E6'), 'indigo');
  const v = view();
  const plan = sound.plan(journey(sheet, network(sheet.order, v), 'indigo'), sheet, v);
  const { plays } = plan();

  starts.length = 0;
  // Simulate touchend + click both calling wake() before resume() resolves.
  sound.wake();
  sound.wake();
  sound.pour(plan);
  await advance(16); // rAF fires at t = 16ms -> score starts anchored here while suspended
  const scoreStartMs = 16;
  await advance(400); // 400 ms passes while still suspended (well past 16 ms)
  assert.equal(starts.filter(s => !s.loop).length, 0, 'nothing scheduled while suspended');

  const cardAtResume = card.currentTime;
  const elapsedSec = (416 - scoreStartMs) / 1000;
  finishResume();
  await advance(plays.at(-1).at * 1000 + 1000);

  const nonLoop = starts.filter(s => !s.loop);
  const expected = plays.filter(p => p.at >= elapsedSec);
  const past = plays.filter(p => p.at < elapsedSec);
  assert.ok(past.length > 0, 'test requires at least one past note to prove past notes are skipped');
  assert.ok(expected.length > 0, 'test requires future notes');
  assert.equal(nonLoop.length, expected.length, `expected ${expected.length} future notes, got ${nonLoop.length}`);
  for (const [i, p] of expected.entries()) {
    assert.equal(nonLoop[i].buffer.key, p.key);
    const errMs = Math.abs((nonLoop[i].at + card.outputLatency - cardAtResume) - (p.at - elapsedSec)) * 1000;
    assert.ok(errMs <= 40, `note ${i} (${p.key}) off by ${errMs.toFixed(1)} ms`);
  }
});

test('slow resume (>16 ms) during town song works even without statechange events', async t => {
  const { card, sound, advance, starts, setState } = makeClock(t, { emitStatechange: false });
  await advance(20);
  setState('suspended');
  let finishResume;
  card.resume = () => new Promise(resolve => {
    finishResume = () => { card.state = 'running'; resolve(); };
  });

  starts.length = 0;
  sound.town(view());
  await advance(350);
  assert.equal(starts.filter(s => !s.loop).length, 0, 'nothing scheduled while suspended');

  finishResume();
  await advance(5000);
  const played = starts.filter(s => !s.loop);
  assert.ok(played.length >= 5, `expected town song notes after slow resume, got ${played.length}`);
  // Make sure no duplicate burst at t = resume.
  const firstAt = played[0].at;
  assert.ok(played.filter(s => s.at === firstAt).length <= 3, 'past notes must not burst together on resume');
});

test('cancelled, muted, hidden, interrupted, or finished scores stay dropped on slow resume', async t => {
  for (const reason of ['quiet', 'muted', 'hidden', 'interrupted', 'ended']) {
    const { card, sound, advance, starts, setState, setHidden } = makeClock(t);
    await advance(20);
    setState('suspended');
    let finishResume;
    card.resume = () => new Promise(resolve => {
      finishResume = () => { setState('running'); resolve(); };
    });

    const sheet = apply(start(1), 'indigo');
    const v = view();
    const plan = sound.plan(journey(sheet, network(sheet.order, v), 'indigo'), sheet, v);
    starts.length = 0;
    sound.wake();
    sound.pour(plan);
    await advance(100);

    if (reason === 'quiet') sound.quiet();
    else if (reason === 'muted') sound.setMuted(true);
    else if (reason === 'hidden') setHidden(true);
    else if (reason === 'interrupted') setState('interrupted');
    else if (reason === 'ended') await advance(plan().plays.at(-1).at * 1000 + 500);

    finishResume();
    await advance(1000);
    assert.equal(starts.filter(s => !s.loop).length, 0, `${reason}: score should stay dropped`);
  }
});
