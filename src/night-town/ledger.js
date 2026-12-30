import { start, apply, ninth } from './after.js';
import { stones } from '../town/map.js';

export const key='nightprints.nights';
export const brokenKey=key+'.broken';
export const empty=()=>({version:1,prints:{},drafts:{},day:1,mode:'play',muted:false});

export function replay(day,actions=[]) {
  if(!Array.isArray(actions)) return null;
  let state=start(day);
  const unlocked=new Map(state.order.tiles
    .filter(t=>!t.locked&&stones.includes(t.id))
    .map(t=>[t.id,t]));
  for(const action of actions) {
    if(state.done||typeof action!=='string') return null;
    const back=action.charCodeAt(0)===45,id=back?action.slice(1):action;
    const tile=unlocked.get(id);
    if(tile) {
      const period=tile.type==='double'?2:4;
      tile.rot=(((tile.rot||0)+(back?-1:1))%period+period)%period;
      state.last=id;state.wet=null;state.lifted=[];
      continue;
    }
    state=apply(state,action);
    if(!state) return null;
  }
  return state;
}

const plain=v=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const cloneList=v=>Array.isArray(v)?[...v]:v;
const freshPending=()=>({replace:false,prints:{},drafts:{}});
const meta=new WeakMap();

function parseRaw(raw) {
  if(raw==null) return {kind:'empty',data:null};
  if(typeof raw!=='string') return {kind:'broken',data:null};
  try {
    return {kind:'json',data:JSON.parse(raw)};
  } catch {
    return {kind:'broken',data:null};
  }
}

function decodeData(data) {
  const book=empty();
  if(!plain(data)||data.version!==book.version) return book;
  if(['en','ko'].includes(data.lang)) book.lang=data.lang;
  book.muted=data.muted===true;
  // Validate the contiguous run of nights. Never unlock a blank moon
  // on the strength of a stored day number alone.
  let last=1;
  for(let n=1;n<=ninth;n++) {
    last=n;
    const page=data.prints?.[n],draft=data.drafts?.[n];
    const valid=(log,done)=>Array.isArray(log)&&replay(n,log)?.done===done;
    if(valid(draft,false)) book.drafts[n]=[...draft];
    if(!valid(page,true)) break;
    book.prints[n]=[...page];
  }
  book.day=Number.isInteger(data.day)&&data.day>0&&data.day<=last?data.day:last;
  if(data.mode==='town'&&book.day===8&&book.prints[8]) book.mode='town';
  if(['print','review'].includes(data.mode)&&book.prints[book.day]) book.mode=data.mode;
  return book;
}

function snapshot(book) {
  const snap={day:book.day,mode:book.mode,muted:book.muted,prints:{},drafts:{}};
  if(book.lang!==undefined) snap.lang=book.lang;
  for(let n=1;n<=ninth;n++) {
    if(book.prints[n]) snap.prints[n]=JSON.stringify(book.prints[n]);
    if(book.drafts[n]) snap.drafts[n]=JSON.stringify(book.drafts[n]);
  }
  return snap;
}

function mergePending(p,change) {
  if(change.replace) {
    p.replace=true;
    p.prints={};
    p.drafts={};
    p.day=1;
    p.mode='play';
    delete p.lang;
    delete p.muted;
  }
  if(change.day!==undefined) p.day=change.day;
  if(change.mode!==undefined) p.mode=change.mode;
  if(change.lang!==undefined) p.lang=change.lang;
  if(change.muted!==undefined) p.muted=change.muted;
  if(change.prints) {
    for(const [n,val] of Object.entries(change.prints)) {
      p.prints[n]=val?cloneList(val):null;
    }
  }
  if(change.drafts) {
    for(const [n,val] of Object.entries(change.drafts)) {
      p.drafts[n]=val?cloneList(val):null;
    }
  }
}

export function applyToBook(book,change) {
  if(change.replace) {
    book.prints={};
    book.drafts={};
    book.day=1;
    book.mode='play';
    delete book.lang;
    book.muted=false;
  }
  if(change.day!==undefined) book.day=change.day;
  if(change.mode!==undefined) book.mode=change.mode;
  if(change.lang!==undefined) book.lang=change.lang;
  if(change.muted!==undefined) book.muted=change.muted;
  if(change.prints) {
    for(const [n,val] of Object.entries(change.prints)) {
      if(val===null) delete book.prints[n];
      else book.prints[n]=cloneList(val);
    }
  }
  if(change.drafts) {
    for(const [n,val] of Object.entries(change.drafts)) {
      if(val===null) delete book.drafts[n];
      else book.drafts[n]=cloneList(val);
    }
  }
}

function buildNext(parsed,p) {
  const base=!p.replace&&parsed.kind==='json'&&plain(parsed.data)&&parsed.data.version===1
    ?{
      ...parsed.data,
      prints:plain(parsed.data.prints)?{...parsed.data.prints}:{},
      drafts:plain(parsed.data.drafts)?{...parsed.data.drafts}:{}
    }
    :empty();
  if(p.day!==undefined) base.day=p.day;
  if(p.mode!==undefined) base.mode=p.mode;
  if(p.lang!==undefined) base.lang=p.lang;
  if(p.muted!==undefined) base.muted=p.muted;
  for(const [n,val] of Object.entries(p.prints)) {
    if(val===null) delete base.prints[n];
    else base.prints[n]=cloneList(val);
  }
  for(const [n,val] of Object.entries(p.drafts)) {
    if(val===null) delete base.drafts[n];
    else base.drafts[n]=cloneList(val);
  }
  return base;
}

function diffBook(book,snap) {
  const change={prints:{},drafts:{}};
  if(book.day!==snap.day) change.day=book.day;
  if(book.mode!==snap.mode) change.mode=book.mode;
  if(book.lang!==snap.lang&&book.lang!==undefined) change.lang=book.lang;
  if(book.muted!==snap.muted) change.muted=book.muted;
  for(let n=1;n<=ninth;n++) {
    const p=book.prints[n]?JSON.stringify(book.prints[n]):undefined;
    if(p!==snap.prints[n]) change.prints[n]=book.prints[n]?cloneList(book.prints[n]):null;
    const d=book.drafts[n]?JSON.stringify(book.drafts[n]):undefined;
    if(d!==snap.drafts[n]) change.drafts[n]=book.drafts[n]?cloneList(book.drafts[n]):null;
  }
  return change;
}

function syncPages(book,decoded) {
  book.prints=decoded.prints;
  book.drafts=decoded.drafts;
}

export function readBook(storage) {
  let raw,readable=true;
  try { raw=(storage??window.localStorage).getItem(key); }
  catch { readable=false; }
  const parsed=readable?parseRaw(raw):{kind:'empty',data:null};
  const book=parsed.kind==='json'?decodeData(parsed.data):empty();
  meta.set(book,{readable,pending:freshPending(),snap:snapshot(book)});
  return book;
}

export function hasUnsavedPrint(book) {
  const entry=meta.get(book);
  return !!entry&&Object.values(entry.pending.prints).some(Boolean);
}

export function syncBook(book,storage) {
  const entry=meta.get(book);
  if(!entry) return false;
  let raw;
  try { raw=(storage??window.localStorage).getItem(key); }
  catch { return false; }
  entry.readable=true;
  const parsed=parseRaw(raw);
  const next=buildNext(parsed,entry.pending);
  syncPages(book,decodeData(next));
  entry.snap=snapshot(book);
  return true;
}

function writeStore(store,parsed,raw,next,replace) {
  if(parsed.kind==='broken') {
    try { store.setItem(brokenKey,raw); }
    catch { if(!replace) return false; }
  }
  try {
    store.setItem(key,JSON.stringify(next));
  } catch {
    return false;
  }
  return true;
}

export function saveChange(book,change,storage) {
  let entry=meta.get(book);
  if(!entry) {
    entry={readable:true,pending:freshPending(),snap:snapshot(book)};
    meta.set(book,entry);
  }
  applyToBook(book,change);
  mergePending(entry.pending,change);
  let store,raw;
  try { store=storage??window.localStorage;raw=store.getItem(key); }
  catch { return false; }
  entry.readable=true;
  const parsed=parseRaw(raw);
  const next=buildNext(parsed,entry.pending);
  if(!writeStore(store,parsed,raw,next,entry.pending.replace)) return false;
  entry.pending=freshPending();
  syncPages(book,decodeData(next));
  entry.snap=snapshot(book);
  return true;
}

export function writeBook(book,storage) {
  const entry=meta.get(book);
  if(entry) {
    const change=diffBook(book,entry.snap);
    mergePending(entry.pending,change);
    let store,raw;
    try { store=storage??window.localStorage;raw=store.getItem(key); }
    catch { return false; }
    entry.readable=true;
    const parsed=parseRaw(raw);
    const next=buildNext(parsed,entry.pending);
    if(!writeStore(store,parsed,raw,next,entry.pending.replace)) return false;
    entry.pending=freshPending();
    syncPages(book,decodeData(next));
    entry.snap=snapshot(book);
    return true;
  }
  // An explicit restart or fresh book replaces the whole stored book,
  // still refusing to write before a read succeeds and backing up non-JSON text.
  let store,raw;
  try { store=storage??window.localStorage;raw=store.getItem(key); }
  catch { return false; }
  const parsed=parseRaw(raw);
  return writeStore(store,parsed,raw,book,true);
}
