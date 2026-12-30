import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,readBook,replay,writeBook} from './ledger.js';

test('the first turn beyond 10,000 survives a reload and cannot relock later evenings',()=>{
  let raw;
  const storage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  const turns=Array(10000).fill('E6');
  const draft=[...turns,'-E2'];
  const b={...empty(),drafts:{1:draft}};
  writeBook(b,storage);
  const saved=readBook(storage);
  assert.equal(saved.drafts[1]?.at(-1),'-E2');
  assert.deepEqual(replay(1,saved.drafts[1]),replay(1,draft));
  const print=[...turns,'E6','indigo'];
  const next={...empty(),day:3,prints:{1:print,2:['I2','E4','indigo','vermilion']},drafts:{3:['-I2']}};
  writeBook(next,storage);
  const restored=readBook(storage);
  assert.equal(restored.day,3);
  assert.deepEqual(restored.drafts,next.drafts);
  assert.deepEqual(replay(1,restored.prints[1]),replay(1,print));
});
