import { clays } from './palette.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { day, print, turn, route, sample, cues, paving, rendezvous, RISE, garden, unused, encounter, raisedPaper, displaced, square } from './day.js';
import { judge,walkOf } from '../puzzle/walks.js';
const set=(state,ids)=>ids.split(' ').reduce((s,id)=>turn(s,id),state);

for(const [n,blue,red] of [[3,'C3 C4 D4 E4','E2 E3 E3 D3 B4'],[4,'C4 D4 D4 D5 D5 E5 E4','D3 D3 C3 B3']]) {
  test('Day '+n+' uses both settings in RULES-REPORT',()=>{
    const a=print(set(day(n),blue),'indigo'), b=set(a,red);
    assert.equal(a.result.wishes[0].ok,null);
    assert.equal(b.walks.indigo,a.walks.indigo);
    const c=print(b,'vermilion');
    assert.deepEqual(c.result,judge(c.order,c.walks));
    assert.equal(c.result.done,true);
    assert.deepEqual(c.result.meetings,n===3?[]:[{x:2,y:2}]);
    assert.deepEqual(route(a.order,a.walks.indigo),route(b.order,b.walks.indigo));
    for(const w of Object.values(c.walks)) {
      const line=route(c.order,w);
      assert.equal(line.at(-1).x,w.end.x);
      assert.equal(line.at(-1).y,w.end.y);
      const mid=line.find(p=>p.x===2 && p.y===2);
      assert.equal(mid.h,n===3 && w.who==='vermilion'?RISE:0);
      for(let i=1;i<line.length;i++)assert.ok(line[i].d-line[i-1].d<.09);
    }
  });
  test('Day '+n+' paving matches walk ports at every rotation',()=>{
    for (const t of day(n).order.tiles) {
      if(t.locked)continue;
      const before=day(n), id=square(t);
      assert.deepEqual(set(before,[id,id,id,id].join(' ')),before);
      assert.deepEqual(turn(turn(before,id,-1),id),before);
      for(let i=0;i<4;i++) for(const line of paving({...t,rot:i})) {
        for(const p of [line[0],line.at(-1)]) assert.equal(Math.abs(p.x)+Math.abs(p.y),.5);
      }
    }
  });
}
test('Two displaced lanes cannot erase the road or change the verdict',()=>{
  const a=print(set(day(3),'C3 C4 D4 E4'),'indigo');
  const b=set(a,'B2 D4 E2 E3 E3 D3 B4');
  assert.equal(walkOf(b.order,'indigo').end.kind,'spill');
  assert.equal(print(b,'vermilion').result.done,true);
  assert.equal(turn(b,'A2'),b);
});

test('The replay reaches the bench together in both printing orders',()=>{
  const a=print(set(day(4),'C4 D4 D4 D5 D5 E5 E4'),'indigo');
  const b=print(set(a,'D3 D3 C3 B3'),'vermilion');
  const lines=Object.values(b.walks).map(w=>route(b.order,w));
  for(const [active,previous] of [lines,lines.slice().reverse()]){
    const bench=b.result.meetings[0];
    const k=active.find(p=>p.x===2&&p.y===2).d/active.at(-1).d;
    const cross=rendezvous(active,previous,bench,k);
    assert.ok(cross.paired);
    assert.equal(cross.approach,1);
    assert.equal(rendezvous(active,previous,bench,0).approach,0);
    const arriving=rendezvous(active,previous,bench,k-.65/active.at(-1).d);
    assert.ok(!arriving.paired&&arriving.approach>0&&arriving.approach<1);
    const p=sample(previous,cross.previous*previous.at(-1).d);
    assert.ok(Math.hypot(p.x-2,p.y-2)<1e-6);
    assert.equal(rendezvous(active,previous,bench,0).previous,0);
    assert.equal(rendezvous(active,previous,bench,1).previous,1);
  }
});

test('A fresh impression replaces a completed road by the same keeper',()=>{
  const first=print(set(day(3),'C3 C4 D4 E4'),'indigo');
  const second=print(set(first,'C2 C2 C2 C4 C4 C4'),'vermilion');
  const third=print(set(first,'E2 E3 E3 D3 B4'),'vermilion');
  const fresh=print({...third,walks:second.walks},'vermilion');
  assert.equal(fresh.walks.indigo,second.walks.indigo);
  assert.notDeepEqual(fresh.walks.vermilion,second.walks.vermilion);
  assert.deepEqual(fresh,third);
});
test('Press only after the wish. Spills and single prints get distinct effects',()=>{
  const a=print(day(3),'indigo');
  const b=print(set(day(3),'C3 C4 D4 E4'),'indigo');
  const c=print(set(b,'E2 E3 E3 D3 B4'),'vermilion');
  for(const [state,walk,voice] of [[a,a.wet,'spill'],[b,b.walks.indigo,'paper'],[c,c.walks.vermilion,'press']]){
    const {over,plays}=cues(state,walk,false);
    assert.deepEqual(plays.map(p=>p.voice),['rush',voice]);
    assert.equal(plays[1].at,over);
    assert.ok(cues(state,walk,true).over<over);
  }
});
test('Bench crossing works when vermilion prints before indigo too',()=>{
  const a=print(set(day(4),'D3 D3 C3 B3'),'vermilion');
  const b=print(set(a,'C3 C4 D4 D4 D5 D5 E5 E4'),'indigo');
  assert.equal(b.result.done,true);
  assert.deepEqual(b.result.meetings,[{x:2,y:2}]);
});
test('Either shop first. A spill lifts only its own print and stops at the leaking edge',()=>{
  const v=print(set(day(3),'C3 E2 E3 E3 D3 B4'),'vermilion');
  const both=print(set(v,'C4 D4 E4'),'indigo');
  assert.ok(both.result.done);
  const broken=print(turn(both,'B2'),'indigo');
  assert.equal(broken.walks.indigo,null);
  assert.equal(broken.walks.vermilion,both.walks.vermilion);
  assert.equal(broken.wet.end.kind,'spill');
  const line=route(broken.order,broken.wet);
  const p=sample(line,line.at(-1).d);
  assert.equal(p.x,.5);
  assert.equal(p.y,1);
  assert.equal(turn(broken,'B2').wet,null);
  assert.ok(print(turn(broken,'B2'),'indigo').result.done);
});
test('Same-height crossing is a failed day 3 even when both have arrived',()=>{
  const a=print(set(day(3),'C3 C4 D4 E4'),'indigo');
  const b=print(set(a,'C2 C2 C2 C4 C4 C4'),'vermilion');
  assert.ok(b.walks.vermilion);
  assert.equal(b.result.wishes[0].ok,false);
  assert.ok(b.result.meetings.length);
});
test('A crosswise lane lifts the saved paper, a half turn lays it flat again',()=>{
  const a=print(set(day(3),'C3 C4 D4 E4'),'indigo');
  const {indigo}=a.walks;
  const b=set(a,'B2 D4');
  assert.deepEqual(displaced(a.order,indigo),[]);
  assert.deepEqual(displaced(b.order,indigo),['B2','D4']);
  assert.deepEqual(displaced(set(b,'B2 D4').order,indigo),[]);
  assert.deepEqual(route(a.order,indigo),route(b.order,indigo));
});
test('Jade and fixed lanes have at least 3:1 contrast to their clay lips',()=>{
  function light(c){
    return c.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
      .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
      .reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],.05);
  }
  for(const {lip,bed,shade} of Object.values(clays)){
    assert.ok(light(lip)/Math.max(light(bed),light(shade))>=3);
  }
});
for (const n of [3,4]) test('Day '+n+' has negative space and distinct neighbouring cut-outs',()=>{
  const pots=day(n).order.tiles.filter(t=>!t.locked);
  const props=pots.filter(t=>garden(n,t));
  assert.ok((pots.length-props.length)*3>=pots.length);
  assert.equal(props.filter(t=>garden(n,t)==='cat').length,1);
  for(const t of props){
    const name=garden(n,t);
    assert.equal(typeof name,'string');
    for(const u of props)if(t!==u&&Math.hypot(t.x-u.x,t.y-u.y)<1.5)
      assert.notEqual(name,garden(n,u));
  }
});
test('The shared umbrella and the bench leave both approaches to C3 open',()=>{
  const {pair,bench}=encounter;
  for (const figure of [pair,bench]) {
    assert.ok(figure.x+figure.width*.55<2-.373/2);
    assert.ok(figure.y<2-.373/2);
  }
  assert.ok(pair.y+.50<bench.y);
});
for(const [n,a,b] of [[3,'C3 C4 D4 E4','E2 E3 E3 D3 B4'],[4,'C4 D4 D4 D5 D5 E5 E4','D3 D3 C3 B3']]){
  test('Day '+n+' sinks only unprinted ground and rises on the next turn',()=>{
    const first=print(set(day(n),a),'indigo'), both=print(set(first,b),'vermilion');
    assert.equal(first.resting,false);assert.equal(unused(first).size,0);
    assert.equal(both.resting,true);
    const down=unused(both);
    for(const t of both.order.tiles){
      const walk=Object.values(both.walks).some(w=>w.cells.map(square).includes(square(t)));
      assert.equal(down.has(square(t)),!walk&&!['source','imprint'].includes(t.type));
    }
    const raised=turn(both,'C3');
    assert.equal(raised.resting,false);
    assert.equal(raised.result,both.result);assert.equal(raised.walks,both.walks);
  });
}
test('A second impression flattens a rotated lane in either order at C3, not at B2 or D4',()=>{
  const blue='C4 D4 D4 D5 D5 E5 E4',red='D3 D3 C3 B3';
  for(const [first,walk,second,other] of [[blue,'indigo',red,'vermilion'],[red,'vermilion','C3 '+blue,'indigo']]){
    const b=set(print(set(day(4),first),walk),second);
    assert.deepEqual(raisedPaper(b.order,b.walks[walk],b.result.meetings),['C3']);
    const c=print(b,other);
    assert.deepEqual(raisedPaper(c.order,c.walks[walk],c.result.meetings),[]);
  }
  const d=print(set(print(set(day(3),'C3 C4 D4 E4'),'indigo'),'B2 D4 E2 E3 E3 D3 B4'),'vermilion');
  assert.deepEqual(raisedPaper(d.order,d.walks.indigo,d.result.meetings),['B2','D4']);
});
