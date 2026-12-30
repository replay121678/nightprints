import test from 'node:test';
import assert from 'node:assert/strict';
import {readBook,writeBook,empty} from './ledger.js';

test('a second tab changing one evening preserves new prints and drafts in the first',()=>{
  let raw=null;
  const store={getItem:()=>raw,setItem:(_,v)=>{raw=v;}};
  const a=readBook(store),b=readBook(store);
  const first=['E6','indigo'];
  a.prints[1]=first;a.day=2;a.drafts[2]=['I2'];writeBook(a,store);
  b.drafts[1]=['-E2'];writeBook(b,store);
  assert.deepEqual(readBook(store).prints[1],first);
  assert.deepEqual(readBook(store).drafts,{1:['-E2'],2:['I2']});
  a.drafts[2]=['I2','E4'];writeBook(a,store);
  assert.deepEqual(readBook(store).drafts,{1:['-E2'],2:['I2','E4']});
  b.lang='ko';writeBook(b,store);
  assert.deepEqual(readBook(store).drafts[2],a.drafts[2]);
  writeBook(empty(),store);
  assert.deepEqual(readBook(store),empty());
});
