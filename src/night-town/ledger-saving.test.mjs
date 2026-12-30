import test from 'node:test';
import assert from 'node:assert/strict';
import { key, brokenKey, empty, readBook, writeBook, saveChange, hasUnsavedPrint, replay } from './ledger.js';

const p1 = ['E6', 'indigo'];
const p2 = ['I2', 'E4', 'indigo', 'vermilion'];
const p3 = ['vermilion', 'I2', 'G4', 'E6', 'indigo'];
const p9 = ['indigo', 'print'];

function memStore(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: k => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => { map.set(k, String(v)); }
  };
}

test('Point 1: setting changes carry only that setting and leave day, mode, and prints untouched', () => {
  const store = memStore();
  const a = readBook(store);
  const b = readBook(store);
  assert.equal(saveChange(b, { day: 3, mode: 'print', prints: { 1: p1, 2: p2, 3: p3 } }, store), true);
  assert.equal(saveChange(a, { muted: true }, store), true);
  let stored = JSON.parse(store.getItem(key));
  assert.deepEqual(stored.prints, { 1: p1, 2: p2, 3: p3 });
  assert.equal(stored.day, 3);
  assert.equal(stored.mode, 'print');
  assert.equal(stored.muted, true);

  assert.equal(saveChange(a, { lang: 'ko' }, store), true);
  stored = JSON.parse(store.getItem(key));
  assert.deepEqual(stored.prints, { 1: p1, 2: p2, 3: p3 });
  assert.equal(stored.day, 3);
  assert.equal(stored.mode, 'print');
  assert.equal(stored.lang, 'ko');
  assert.equal(stored.muted, true);

  // Only replace:true replaces the whole book.
  assert.equal(saveChange(a, { replace: true, day: 1, mode: 'play', lang: 'ko', muted: true }, store), true);
  stored = JSON.parse(store.getItem(key));
  assert.deepEqual(stored.prints, {});
  assert.equal(stored.day, 1);
});

test('Point 2: broken evening stays untouched until reprinted, restoring later evenings, and non-JSON backs up to .broken', () => {
  const store = memStore({
    [key]: JSON.stringify({
      version: 1, day: 3, mode: 'print', lang: 'en', muted: false,
      prints: { 1: p1, 2: ['bad'], 3: p3 },
      drafts: { 2: ['bad-draft'] }
    })
  });
  const book = readBook(store);
  assert.deepEqual(Object.keys(book.prints), ['1']);
  assert.equal(book.day, 2);

  // Muting and saving a draft leave broken prints[2] and valid prints[3] untouched.
  assert.equal(saveChange(book, { muted: true }, store), true);
  let stored = JSON.parse(store.getItem(key));
  assert.deepEqual(stored.prints[2], ['bad']);
  assert.deepEqual(stored.prints[3], p3);
  assert.deepEqual(stored.drafts[2], ['bad-draft']);

  // Reprinting Evening 2 replaces prints[2] and immediately brings back prints[3].
  assert.equal(saveChange(book, { day: 2, mode: 'print', prints: { 2: p2 }, drafts: { 2: null } }, store), true);
  assert.deepEqual(book.prints[3], p3);
  assert.deepEqual(readBook(store).prints, { 1: p1, 2: p2, 3: p3 });

  // Non-JSON text is copied to nightprints.nights.broken before anything new is written.
  const badStore = memStore({ [key]: '<<<not-json' });
  const fresh = readBook(badStore);
  assert.deepEqual(fresh, empty());
  assert.equal(badStore.getItem(brokenKey), null);
  assert.equal(saveChange(fresh, { day: 1, mode: 'play', drafts: { 1: ['E6'] } }, badStore), true);
  assert.equal(badStore.getItem(brokenKey), '<<<not-json');
  assert.deepEqual(JSON.parse(badStore.getItem(key)).drafts[1], ['E6']);
});

test('Point 3: failing reads block writes until a read succeeds, then merge in-memory play', () => {
  const backing = memStore({
    [key]: JSON.stringify({
      version: 1, day: 3, mode: 'print', lang: 'ko', muted: false,
      prints: { 1: p1, 2: p2, 3: p3 }, drafts: {}
    })
  });
  let blockRead = true, writesWhileBlocked = 0;
  const store = {
    getItem(k) {
      if (blockRead) throw Error('read failed');
      return backing.getItem(k);
    },
    setItem(k, v) {
      if (blockRead) writesWhileBlocked++;
      return backing.setItem(k, v);
    }
  };
  const book = readBook(store);
  assert.deepEqual(book, empty());
  assert.equal(saveChange(book, { day: 1, mode: 'print', prints: { 1: ['E2', 'indigo'] }, drafts: { 1: null } }, store), false);
  assert.equal(writesWhileBlocked, 0);
  assert.equal(hasUnsavedPrint(book), true);

  blockRead = false;
  assert.equal(saveChange(book, { muted: true }, store), true);
  assert.equal(hasUnsavedPrint(book), false);
  const stored = JSON.parse(backing.getItem(key));
  assert.deepEqual(stored.prints[1], ['E2', 'indigo']);
  assert.deepEqual(stored.prints[2], p2);
  assert.deepEqual(stored.prints[3], p3);
  assert.equal(stored.lang, 'ko');
  assert.equal(stored.muted, true);
});

test('Point 4: 50,000 turns replay accurately in well under a second and survive read/write', () => {
  const turns = Array.from({ length: 49999 }, (_, i) => i % 2 ? '-E2' : 'E2');
  const draft = [...turns, 'E6'];
  const print = [...turns, 'E2', 'E6', 'indigo'];
  const store = memStore();
  assert.equal(writeBook({ ...empty(), day: 2, prints: { 1: print }, drafts: { 1: draft } }, store), true);
  const t0 = performance.now();
  const read = readBook(store);
  const st = replay(1, read.drafts[1]);
  const ms = performance.now() - t0;
  assert.equal(read.prints[1].length, print.length);
  assert.equal(read.drafts[1].length, draft.length);
  assert.equal(st.last, 'E6');
  assert.ok(ms < 1000, `50,000-turn readBook + replay took ${ms.toFixed(1)} ms`);
});

test('Points 1+2+5 combined: two tabs, broken entry, write failure then recovery', () => {
  const backing = memStore({
    [key]: JSON.stringify({
      version: 1, day: 3, mode: 'print', lang: 'en', muted: false,
      prints: { 1: p1, 2: ['bad'], 3: p3 }, drafts: {}
    })
  });
  let failWriteA = true;
  const storeA = {
    getItem: k => backing.getItem(k),
    setItem: (k, v) => { if (failWriteA) throw Error('QuotaExceededError'); return backing.setItem(k, v); }
  };
  const tabA = readBook(storeA);
  const tabB = readBook(backing);

  // Tab A prints Evening 2 while writing fails.
  assert.equal(saveChange(tabA, { day: 2, mode: 'print', prints: { 2: p2 }, drafts: { 2: null } }, storeA), false);
  assert.equal(hasUnsavedPrint(tabA), true);
  assert.deepEqual(JSON.parse(backing.getItem(key)).prints[2], ['bad']);

  // Tab B sets language without disturbing broken prints[2] or valid prints[3].
  assert.equal(saveChange(tabB, { lang: 'ko' }, backing), true);
  assert.equal(JSON.parse(backing.getItem(key)).lang, 'ko');

  // Tab A recovers and prints Evening 9: both Evening 2 and Evening 9 are stored, prints[3] and lang='ko' stay.
  failWriteA = false;
  assert.equal(saveChange(tabA, { day: 9, mode: 'print', prints: { 9: p9 }, drafts: { 9: null } }, storeA), true);
  assert.equal(hasUnsavedPrint(tabA), false);
  const final = JSON.parse(backing.getItem(key));
  assert.deepEqual(final.prints[1], p1);
  assert.deepEqual(final.prints[2], p2);
  assert.deepEqual(final.prints[3], p3);
  assert.deepEqual(final.prints[9], p9);
  assert.equal(final.lang, 'ko');
});

test('Point 4 (last): broken non-JSON stays untouched if .broken fails, but explicit erase still writes', () => {
  const backing = memStore({ [key]: '<<<corrupt-book' });
  const store = {
    getItem: k => backing.getItem(k),
    setItem: (k, v) => {
      if (k === brokenKey) throw Error('QuotaExceededError');
      return backing.setItem(k, v);
    }
  };
  const book = readBook(store);
  assert.equal(saveChange(book, { day: 1, mode: 'print', prints: { 1: p1 }, drafts: { 1: null } }, store), false);
  assert.equal(backing.getItem(key), '<<<corrupt-book');
  assert.equal(backing.getItem(brokenKey), null);

  // Explicit erase writes the fresh book even when copying to .broken fails.
  assert.equal(saveChange(book, { replace: true, day: 1, mode: 'play', lang: 'en', muted: false }, store), true);
  assert.equal(backing.getItem(brokenKey), null);
  assert.deepEqual(JSON.parse(backing.getItem(key)).prints, {});

  // Later saves succeed normally.
  assert.equal(saveChange(book, { day: 1, mode: 'print', prints: { 1: p1 }, drafts: { 1: null } }, store), true);
  assert.deepEqual(JSON.parse(backing.getItem(key)).prints[1], p1);
});
