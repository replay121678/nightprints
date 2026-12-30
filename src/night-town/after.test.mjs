import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start,apply,ink,nameOf } from './after.js';
import { key,empty,readBook,writeBook,replay } from './ledger.js';
import { wallName,account,reply } from './counter.js';
import { network,view,journey } from './streets.js';
import { stones,places } from '../town/map.js';
import { getTileChannels } from '../puzzle/graph.js';
import { at } from '../town/days.js';
const en=a=>a,ko=(a,b)=>b;

test('a blank ninth sheet has ten hinges, three walkers and one boat',()=>{
  const s=start(9);
  assert.deepEqual(s.order.wishes,[]);
  assert.equal(s.order.tiles.filter(t=>!t.locked).length,10);
  assert.equal(s.order.walkers.length,3);
  assert.equal(s.boat,'G6');
  assert.equal(apply(s,'print'),null);
  const a=apply(s,'indigo');
  assert.equal(a.boat,'G4');
  assert.equal(apply(a,'indigo'),null);
  assert.equal(apply(a,'G6').walks.indigo,a.walks.indigo);
});
const examples={
  one:'indigo',long:'indigo K6 vermilion',apart:'indigo vermilion',
  once:'K6 indigo K6 vermilion',water:'E4 G4 E6 indigo',door:'I4 indigo I2 vermilion',
  again:'E6 indigo E2 G2 vermilion',three:'K6 indigo E4 vermilion E6 child',
  pines:'indigo G2 G4 I4 vermilion',jars:'G2 G4 indigo E4 G4 vermilion',
  bench:'E4 I4 K4 indigo I2 I4 vermilion'
};
for(const [name,steps] of Object.entries(examples)) test('real ninth proof, '+name,()=>{
  const s=replay(9,steps.split(' '));
  assert.equal(s.done,false);
  assert.equal(nameOf(s),name);
  const p=apply(s,'print');
  assert.ok(p.done&&p.order.title.en&&p.order.title.ko);
  assert.equal(p.walks,s.walks);
  assert.equal(journey(p,network(p.order,view())).routes.length,ink(s).length);
});
test('the bridge alone gives no meeting title',()=>{
  const s=replay(9,['indigo','vermilion']);
  assert.equal(nameOf({...s,stretches:[{cells:[{x:8,y:5}]}]}),'apart');
});
test('storage denial, unknown versions, stale poses and forged unlocks',()=>{
  const denied={getItem(){throw Error();},setItem(){throw Error();}};
  assert.deepEqual(readBook(denied),empty());
  writeBook(empty(),denied);
  for(const raw of ['{','null','{"version":3,"lang":"ko"}','{"version":1,"day":8,"prints":{"1":["K6"]}}']) {
    assert.deepEqual(readBook({getItem:()=>raw}),empty());
  }
});
test('a single versioned entry replays the walks, boat, directions and unfinished turns',()=>{
  const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const b={...empty(),lang:'ko',muted:true,prints:{1:['-E2','indigo']},day:2,drafts:{2:['I2','E4','indigo']}};
  writeBook(b,store);
  assert.deepEqual([...data.keys()],[key]);
  assert.deepEqual(readBook(store),b);
  assert.ok(replay(2,b.drafts[2]).walks.indigo);
});
test('every wall has two spoken lanes and the compass follows the screen',()=>{
  const s=start(9);
  for(const say of [en,ko]) for(const vertical of [false,true]) {
    const map=network(s.order,view(vertical));
    const names=stones.map(id=>wallName(at(s.order,id),map,say));
    assert.equal(new Set(names).size,10);
    assert.ok(names.every(n=>!/[A-Z]\d|\b[NESW]\b/.test(n)&&n.split('.').length===4));
    if(say===en) assert.match(names[0],vertical?/down/:/right/);
    // A word anywhere in the description can belong to the other lane.
    // Check each unlabelled exit against its projected rim on the screen.
    const seen=new Set();
    for(const [i,id] of stones.entries()) {
      const [x,y]=map.v.pin(id);
      const lanes=names[i].split('. ').slice(1);
      for(const [j,{ports}] of getTileChannels(at(s.order,id)).entries()) {
        const ends=lanes[j].replace(/\.$/,'').split(say(' to ','에서 '));
        assert.equal(ends.length,2);
        for(const [k,dir] of ports.entries()) {
          const {lane,reverse}=map.out.get(id+dir);
          if(lane.ids.some(q=>q!==id&&places[q]))continue;
          const [u,v]=lane.points.at(reverse?-1:0);
          const expected=Math.abs(u-x)>Math.abs(v-y)?
            (u>x?say('right','오른쪽'):say('left','왼쪽')):
            (v>y?say('down','아래'):say('up','위'));
          const [dirWord,target]=ends[k].replace(/으?로$/,'').split(say(' (',' 쪽 '));
          assert.equal(dirWord,expected,id+' '+dir);
          assert.ok(target,id+' '+dir);
          seen.add(expected);
        }
      }
    }
    assert.equal(seen.size,4);
  }
  assert.match(account(replay(1,['indigo']),en),/Indigo reached the mill/);
  assert.match(account(replay(9,examples.bench.split(' ')),en),/Indigo met Vermilion by the bench/);
});

test('ninth sheet One Door for Three when all three share a door, One Door for Two when only two share it',()=>{
  const threeSame=replay(9,['I4','indigo','I2','vermilion','I2','G4','child']);
  assert.equal(nameOf(threeSame),'door');
  const printed3=apply(threeSame,'print');
  assert.deepEqual(printed3.order.title,{en:'One Door for Three',ko:'세 길이 한 문으로'});
  // Replaying an earlier stored print produces the updated title too.
  assert.deepEqual(replay(9,['I4','indigo','I2','vermilion','I2','G4','child','print']).order.title,
    {en:'One Door for Three',ko:'세 길이 한 문으로'});
  // Three walkers where only two share a door keeps One Door for Two.
  const twoOfThree=replay(9,['I4','indigo','I2','vermilion','child']);
  assert.equal(nameOf(twoOfThree),'door');
  assert.deepEqual(apply(twoOfThree,'print').order.title,{en:'One Door for Two',ko:'둘이 한 문으로'});
  // Two walkers sharing a door keeps One Door for Two.
  const two=replay(9,['I4','indigo','I2','vermilion','print']);
  assert.deepEqual(two.order.title,{en:'One Door for Two',ko:'둘이 한 문으로'});
});

test('Evening 7 apart reply names Indigo and Vermilion while other evenings stay unchanged',()=>{
  const day7=replay(7,['G2','G4','vermilion','G4','I4','indigo','G2','G6','K6','child']);
  assert.equal(reply(day7,en),'Not yet. Indigo and Vermilion shared a stretch. Send one of them another way.');
  assert.equal(reply(day7,ko),'아직이다. 쪽빛, 주홍이 같은 데를 걸었다. 하나는 다른 길로 보내자.');
  const day2={order:start(2).order,wet:null,done:false,wishes:[{ok:false}]};
  assert.equal(reply(day2,en),'Not yet. They shared a stretch. One of them has to go another way.');
  assert.equal(reply(day2,ko),'아직이다. 둘이 같은 데를 걸었다. 하나는 다른 길로 보내자.');
});
