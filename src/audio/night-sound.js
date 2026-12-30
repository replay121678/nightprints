import { RATE, fillBank } from './night-voices.js';
import { bank, press, rain } from './night-notes.js';
import { example, printOf, tomorrow, town } from './night-print.js';
import { walkScore } from './night-score.js';

const hidden = () => globalThis.document?.hidden;
const context = () => globalThis.AudioContext ?? globalThis.webkitAudioContext;

// An opaque origin can reject either the constructor or the module load.
// Keep the sounds already delivered. In the fallback even a single long
// rain loop is divided between separate turns of the event loop.
export function prepare(keep) {
  const missing = new Set(bank);
  return new Promise(resolve => {
    let worker;
    function accept(key, data) {
      if (!missing.delete(key)) return;
      keep(key, data);
      if (!missing.size) {
        worker?.terminate();
        resolve();
      }
    }
    function fallback(e) {
      e?.preventDefault();
      worker?.terminate();
      fillBank(missing, accept, 1.5);
    }
    try {
      worker = new Worker(new URL('./night-worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => accept(data.key, data.data);
      worker.onerror = worker.onmessageerror = fallback;
      worker.postMessage(bank);
    } catch {
      fallback();
    }
  });
}

export class NightSound {
  muted = false;
  prints = new Map();
  #raw = new Map();
  #urgent = new Set();
  #buffers = new Map();
  #rain = new Map();
  #session;
  #fades = new Set();
  #ready;

  constructor() {
    const doc = globalThis.document;
    const start = () => { if (!this.ctx) this.wake(); };
    doc?.addEventListener('click', start, { once: true });
    doc?.addEventListener('touchend', start, { once: true, passive: true });
    // A later activation may be on a silent control such as Menu, or on touchend in Safari.
    const retry = () => { if (this.ctx && this.ctx.state !== 'running') this.wake(); };
    doc?.addEventListener('click', retry, true);
    doc?.addEventListener('keydown', retry, true);
    doc?.addEventListener('touchend', retry, { capture: true, passive: true });
    doc?.addEventListener('visibilitychange', () => {
      if (doc.hidden) this.#silence();
      else if (this.ctx) this.wake();
    });
  }

  #keep = (key, data) => {
    this.#urgent.delete(key);
    if (this.#buffers.has(key) || this.#raw.has(key)) return;
    this.#raw.set(key, data);
    if (key.startsWith('rain/')) this.#outside();
  };

  soon() {
    if (context() || this.ctx) this.#ready ??= prepare(this.#keep);
    return this.#ready;
  }

  wake(device) {
    if (this.muted || hidden()) return;
    if (this.ctx?.state === 'closed') {
      this.#silence(false);
      this.ctx = null;
    }
    if (!this.ctx) {
      const Context = context();
      if (!device && !Context) return;
      if (device) this.ctx = device;
      else try {
        this.ctx = new Context({ latencyHint: 'interactive' });
      } catch {
        try { this.ctx = new Context(); } catch { return; }
      }
      const c = this.ctx;
      c.addEventListener?.('statechange', () => {
        if (this.ctx !== c) return;
        if (c.state === 'running') this.#outside();
        // iOS may pause just the audio clock while the walk continues.
        else if (c.state === 'interrupted') this.quiet(true);
        else this.#silence(false);
      });
      this.soon();
    }
    if (this.ctx.state !== 'running') {
      const c = this.ctx;
      c.resume()?.then(() => {
        if (this.ctx !== c || c.state !== 'running') return;
        if (rain.every(p => this.#buffers.has(p.key))) this.#outside();
        this.#session?.pending?.();
      }).catch(() => {});
    }
    // Do not copy two rain buffers on the first tap.
    if (this.#rain.size < rain.length) setTimeout(() => this.#outside(), 0);
  }

  #buffer(key) {
    if (this.#raw.has(key)) {
      const data = this.#raw.get(key);
      const buffer = this.ctx.createBuffer(1, data.length, RATE);
      buffer.copyToChannel(data, 0);
      this.#buffers.set(key, buffer);
      this.#raw.delete(key);
    }
    // A worker can be slow without ever reporting an error. Prepare
    // only the missing cue in slices, outside the gesture. First copy wins.
    if (!this.#buffers.has(key) && !this.#urgent.has(key)) {
      this.#urgent.add(key);
      fillBank([key], this.#keep, 1.5);
    }
    return this.#buffers.get(key);
  }

  #source(p, buffer, into, at, loop = false, offset = 0) {
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain();
    src.buffer = buffer;
    src.loop = loop;
    src.connect(g);
    if (c.createStereoPanner) {
      const ear = c.createStereoPanner();
      ear.pan.value = p.pan;
      g.connect(ear);
      ear.connect(into);
    } else {
      g.connect(into);
    }
    g.gain.setValueAtTime(loop || offset ? 0 : p.gain, at);
    if (offset) g.gain.linearRampToValueAtTime(p.gain, at + .003);
    if (loop) g.gain.linearRampToValueAtTime(p.gain, at + .38);
    if (p.length) {
      g.gain.setValueAtTime(p.gain, at + p.length - .021);
      g.gain.linearRampToValueAtTime(0, at + p.length);
    }
    src.start(at, offset);
    if (p.length) src.stop(at + p.length);
    return src;
  }

  #outside() {
    if (this.ctx?.state !== 'running' || this.muted || hidden()) return;
    for (const p of rain) {
      if (this.#rain.has(p.key)) continue;
      const buffer = this.#buffer(p.key);
      if (buffer) this.#rain.set(p.key, this.#source(p, buffer, this.ctx.destination, this.ctx.currentTime, true));
    }
  }

  #silence(suspend = true) {
    this.quiet(true);
    for (const bus of this.#fades) bus.disconnect();
    this.#fades.clear();
    for (const src of this.#rain.values()) {
      src.disconnect();
      try { src.stop(); } catch {}
    }
    this.#rain.clear();
    // Sound or a visible tab may have been requested during suspend().
    if (suspend) this.ctx?.suspend()?.then(() => this.wake()).catch(() => {});
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if (this.muted) this.#silence();
    else this.wake();
  }

  quiet(immediate = false) {
    const s = this.#session;
    if (!s) return;
    this.#session = null;
    s.pending = null;
    clearTimeout(s.timer);
    if (s.frame != null) cancelAnimationFrame(s.frame);
    if (!s.bus) return;
    const now = this.ctx.currentTime, stop = now + (immediate ? 0 : .007);
    if (immediate) s.bus.disconnect();
    else {
      s.bus.gain.setValueAtTime(1, now);
      s.bus.gain.linearRampToValueAtTime(0, stop);
      this.#fades.add(s.bus);
      setTimeout(() => {
        s.bus.disconnect();
        this.#fades.delete(s.bus);
      }, 15);
    }
    for (const source of s.sources) {
      try { source.stop(stop); } catch {}
    }
  }

  #begin() {
    this.quiet();
    if (!this.ctx || this.ctx.state === 'interrupted' || this.muted || hidden()) return;
    return this.#session = {};
  }

  // Only schedule the near future. Absolute deadlines come from the first
  // picture frame. Late/missing data never shifts the rest of the walk.
  #start(s, plays, elapsed = 0, latency = 0) {
    const c = this.ctx;
    if (s !== this.#session || !c || this.muted || hidden()) return;
    // Wait until a suspended context reaches running, anchored to the picture's clock.
    if (c.state !== 'running') {
      if (c.state !== 'suspended') return;
      const at = performance.now();
      s.pending = () => {
        s.pending = null;
        if (s !== this.#session || this.ctx !== c || c.state !== 'running' || this.muted || hidden()) return;
        const passed = elapsed + Math.max(0, performance.now() - at) / 1000;
        const ahead = plays.filter(p => p.at >= passed);
        if (ahead.length) this.#start(s, ahead, passed, latency);
      };
      return;
    }
    const origin = c.currentTime - latency - elapsed;
    // A walk, print or atlas tap only reserves a session. Build its
    // graph on the scheduling turn, and never if cancelled before then.
    s.origin = origin;
    s.bus = c.createGain();
    s.bus.connect(c.destination);
    s.sources = new Set();
    let i = 0;
    const schedule = () => {
      if (s !== this.#session || hidden()) return;
      const now = c.currentTime;
      // Cover a 500 ms main-thread stall even just before the 55 ms poll.
      while (i < plays.length && origin + plays[i].at <= now + .6) {
        const p = plays[i], at = origin + p.at;
        const buffer = this.#buffer(p.key), wall = p.key.startsWith('wall/');
        if (!buffer && at > now - (wall ? .25 : .055)) break;
        i++;
        if (!buffer || at < now - (wall ? .25 : .12)) continue;
        // Join a cold turn in progress so the heavy impact stays on time.
        const offset = wall && now - at > .04 ? now - at : 0;
        const src = this.#source(p, buffer, s.bus, Math.max(at, now), false, offset);
        s.sources.add(src);
        src.onended = () => s.sources.delete(src);
      }
      if (i < plays.length) s.timer = setTimeout(schedule,
        this.#ready && !this.#buffers.has(plays[i].key) && !this.#raw.has(plays[i].key) ? 8 : 55);
    };
    schedule();
  }

  play(plays) {
    const s = this.#begin();
    if (s) this.#start(s, plays);
  }

  paper() {
    this.wake();
    this.play([{ at: 0, key: 'paper', gain: .14, pan: 0 }]);
  }

  // Keep the actual print even when muted, or if the next page is opened
  // before the first frame. Do no scoring inside the gesture.
  plan(path, sheet, v) {
    if (sheet.done) this.prints.set(sheet.order.number, { sheet, routes: path.routes });
    let result;
    return () => result ??= walkScore(path, sheet, v);
  }

  reframe(previous, path, sheet, v, since) {
    const plan = this.plan(path, sheet, v);
    // A hidden or muted walk has already been cancelled.
    if (this.#session?.plan === previous) this.pour(plan, false, since);
    return plan;
  }

  pour(plan, reduced = false, since) {
    const s = this.#begin();
    if (!s) return;
    s.plan = plan;
    const start = now => {
      s.frame = null;
      if (s !== this.#session || !this.ctx) return;
      const { plays, over } = plan();
      const elapsed = since == null ? 0 : Math.min(over, (now - since) / 1000);
      const c = this.ctx;
      const latency = reduced ? 0 : (c.outputLatency || c.baseLatency || 0);
      const drift = reduced ? 0 : Math.max(0, performance.now() - now) / 1000;
      this.#start(s, elapsed ? plays.filter(p => p.at >= elapsed) : plays, elapsed + drift, latency);
    };
    if (reduced) s.timer = setTimeout(start, 0);
    else s.frame = requestAnimationFrame(start);
  }

  hurry(plan) {
    if (this.#session?.plan !== plan) return;
    // A tap can land in the pause after the door has already sounded.
    const { origin } = this.#session;
    if (origin != null && this.ctx.currentTime >= origin + plan().arrival) return;
    const s = this.#begin();
    if (!s) return;
    s.timer = setTimeout(() => {
      const { plays, arrival } = plan();
      const ending = plays.filter(p => p.at >= arrival).map(p => ({ ...p, at: p.at - arrival }));
      this.#start(s, ending);
    }, 0);
  }

  // The ninth sheet is pressed by hand. The town answers it like the others.
  press(sheet, v) {
    const s = this.#begin();
    if (!s) return;
    s.timer = setTimeout(() => {
      const { plays } = printOf(sheet, v);
      this.#start(s, [{ ...press, at: 0 }, ...plays.map(p => ({ ...p, at: p.at + .53 }))]);
    }, 0);
  }

  // `page` gives the kept print of an evening. Without it the evenings of
  // this visit sound, and the first solution stands in for a missing one.
  town(v, page) {
    this.wake();
    const s = this.#begin();
    if (!s) return;
    const pages = [];
    let n = 0;
    const next = () => {
      if (this.#session !== s) return;
      // A short book can have six empty pages. Do not pay one clamped
      // timer per missing page. Yield between costlier groups of prints.
      const until = performance.now() + 3;
      do {
        n++;
        if (page) {
          const sheet = page(n);
          if (sheet) pages.push(printOf(sheet, v));
        } else {
          const kept = this.prints.get(n);
          pages.push(kept ? tomorrow(kept.sheet, kept.routes, v) : printOf(example(n), v));
        }
      } while (n < 8 && performance.now() < until);
      if (n < 8) s.timer = setTimeout(next, 0);
      else if (pages.length) this.#start(s, town(pages).plays);
    };
    s.timer = setTimeout(next, 0);
  }
}
