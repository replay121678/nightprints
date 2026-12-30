import test from 'node:test';
import assert from 'node:assert/strict';
import {address,stones,at,begin,archive,turn,send,record,printedDays,lastPrint} from './quarter.js';
import {keepsakes,yesterday} from './tracks.js';
import {distance,plan,mismatch} from './survey.js';
import {judge} from '../puzzle/walks.js';

const set=(s,pose)=>Object.entries(pose).reduce((st,[id,r])=>turn(st,id,r-at(st.order,id).rot),s);
const high={C5:0,E5:3,G3:2,K5:0,M5:2};
const low={C5:0,E5:2,E7:0,H7:1,K5:1,M5:2};
const bank={M3:0,I3:1,H5:1,H7:0,C8:2};
const days=n=>Array.from({length:n},(_,i)=>i+1);

for(const day of [3,4]) test('a kept wish, turns, a wrong reprint, undo and a spill on day '+day,()=>{
  const first=send(set(begin(day),day===3?high:low),'indigo');
  const win=send(set(first,bank),'vermilion');
  const raised=turn(win,'M5');
  const wrong=send(set(raised,day===3?low:high),'indigo');
  assert.deepEqual(printedDays(first),days(day-1));
  assert.equal(win.pressed,true);
  assert.equal(raised.pressed,false);
  assert.equal(raised.book,win.book);
  assert.deepEqual(printedDays(raised),days(day));
  assert.deepEqual(printedDays(wrong),days(day-1));
  assert.ok(wrong.walks.indigo&&wrong.walks.vermilion);
  assert.equal(judge(wrong.order,wrong.walks).done,false);
  assert.equal(wrong.book[day],null);
  assert.deepEqual(printedDays(win),days(day));
  assert.ok(printedDays(lastPrint(win.book)).includes(day));
  assert.ok(!printedDays(lastPrint(wrong.book)).includes(day));
  const spill=send(raised,'indigo');
  assert.ok(spill.wet);
  assert.deepEqual(printedDays(spill),days(day-1));
  assert.deepEqual(printedDays(send(set(spill,day===3?high:low),'indigo')),days(day));
});

test('exactly one picture per successful night in chronological order',()=>{
  let book={};
  for(const n of days(8)) {
    const walks=Object.fromEntries(archive(n).map(w=>[w.who,w]));
    book=record(book,n,{done:true},walks);
    const sheet={order:{number:n},done:true,book};
    assert.deepEqual(printedDays(sheet),days(n));
    const again=record(book,n,{done:true},walks);
    assert.deepEqual(printedDays({...sheet,book:again}),days(n));
    const missed=record(book,n,{done:false},walks);
    assert.deepEqual(printedDays({...sheet,done:false,book:missed}),days(n-1));
    assert.deepEqual(printedDays({order:{number:n+1},book:missed}),days(n-1));
    assert.deepEqual(printedDays({order:{number:n+1},book}),days(n));
  }
  assert.deepEqual(printedDays(lastPrint()),days(8));
  assert.deepEqual(printedDays(begin(3,book)),[1,2]);
  assert.deepEqual(printedDays(begin(4,book)),[1,2,3]);
});

test('one row per walker inside each lane even for opposite traffic',()=>{
  const {order,book}=lastPrint();
  const {tracks,roads}=yesterday(order,book,8);
  const both=roads.find(r=>r.id==='L5');
  assert.equal(both.walkers.size,2);
  assert.equal(both.walkers.get('indigo'),!both.walkers.get('vermilion'));
  const rows=tracks.filter(t=>t.id==='L5');
  assert.equal(rows.length,Math.round(both.length/14)*2);
  const single=tracks.filter(t=>t.id==='E4');
  assert.ok(single.length>0);
  assert.ok(single.every(t=>distance([t.x,t.y],t.centre)===0));
  assert.ok(tracks.every(t=>distance([t.x,t.y],t.centre)<3.26));
  assert.equal(yesterday(order,book,1).tracks.length,0);
  for(const [i,f] of tracks.entries()) {
    for(let j=0;j<i;j++) {
      const g=tracks[j];
      assert.ok(Math.hypot(g.x-f.x,g.y-f.y)>6.49,f.id+' '+g.id);
    }
  }
});

test('the four glazed turns in the last print have actual last-used bearings',()=>{
  const {order,book}=lastPrint();
  const memory=keepsakes(order,book);
  assert.equal(memory.length,4);
  for(const t of memory) {
    const walk=Object.values(book).slice(0,7).flatMap(day=>Object.values(day))
      .flatMap(w=>w.cells).filter(p=>address(p)===t.id);
    assert.ok(walk.length);
    assert.equal(mismatch({tiles:[t]},walk.at(-1)),false);
  }
});
test('stone targets retain their entire 44 px width on a narrow sheet',()=>{
  for(const id of stones) for(const other of stones) {
    if(id===other)continue;
    const [u,v]=plan[id],[x,y]=plan[other];
    assert.ok(Math.abs(u-x)*603/1600>=44||Math.abs(v-y)*320/900>=44,id+' '+other);
  }
});
