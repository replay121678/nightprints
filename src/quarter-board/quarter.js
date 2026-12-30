// The survey is independent of the artwork. Each run lists its corners,
// including both ends. Omitted intermediate addresses are fixed straight
// streets. A run can finish at a turning stone without prescribing its pose.
import { ORDERS } from '../puzzle/orders.js';
import { rotateTile, getTileChannels, DIR_DELTA, OPPOSITE } from '../puzzle/graph.js';
import { judge, pour, walkOf } from '../puzzle/walks.js';

export const address=({x,y})=>String.fromCharCode(65+x)+(y+1);
export const cell=s=>({x:s.charCodeAt(0)-65,y:Number(s.slice(1))-1});
export const at=(o,id)=>o.tiles.find(t=>address(t)===id);
export const stones=['C2','E5','G3','K5','M5','E7','H7','M3','I3','H5','C8','C5'];
export const streets=[
  'A3 C3','C3 C5','C5 E5',
  'E5 E3 G3','G3 G4 K4 K5',
  'E5 E7','E7 H7','H7 J7 J6 K6 K5',
  'K5 M5','M5 M7 P7',
  'P3 M3','M3 M2 J2 J3 I3','I3 I5 H5',
  'H5 H7','H7 H9 C9 C8','C8 A8',
  'M3 M5','E7 E8 D8 D7 C7 C8',
  // Old market road to the north gate.
  'I3 I1 C1 C2','C2 B2','C2 D2 D3',
  // Spur roads are also real. A misdirected walk can reach a neighbour.
  'E5 F5','C5 B5 B6 G6 G5 H5','G3 G2','I3 H3 H2',
  'M5 O5 O4 P4','K5 J5'
];
export const places={
  A3:'indigo',P3:'vermilion',P7:'well',A8:'lantern',H7:'bench',
  E3:'jars',M7:'pines',B6:'wall',F9:'rice',I4:'bridge',B2:'gate'
};
const doors={A3:'indigo',P3:'vermilion'};
const ends=['P7','A8','B2','F5','D3','G2','H2','P4','J5'];
const slopes={H4:0,J4:2};
export function expand(run) {
  const [head,...via]=run.split(' ');
  const points=[head];
  let {x,y}=cell(head);
  for(const end of via) {
    const q=cell(end);
    if(x!==q.x&&y!==q.y) throw Error('Diagonal at '+end);
    while(x!==q.x||y!==q.y) {
      x+=Math.sign(q.x-x);y+=Math.sign(q.y-y);
      points.push(address({x,y}));
    }
  }
  return points;
}

function build() {
  const links=new Map();
  function link(id,to) {
    const a=cell(id),b=cell(to);
    const dir=b.y<a.y?'N':b.x>a.x?'E':b.y>a.y?'S':'W';
    if(!links.has(id)) links.set(id,new Set());
    links.get(id).add(dir);
  }
  for(const run of streets) {
    const ids=expand(run);
    for(let i=1;i<ids.length;i++) {
      link(ids[i-1],ids[i]);link(ids[i],ids[i-1]);
    }
  }
  return Array.from(links,([id,edges])=>{
    const ports=[...edges];
    const t={id,...cell(id),rot:0,locked:!stones.includes(id),place:places[id]};
    if(doors[id]) return {...t,type:'source',initialColor:doors[id],outDir:ports[0]};
    if(!t.locked) return {...t,type:id==='H7'?'straight':'curve'};
    if(id==='I4') return {...t,type:'bridge'};
    if(id in slopes) return {...t,type:'ramp',rot:slopes[id]};
    if(ends.includes(id)) return {...t,type:'imprint',inDir:ports[0]};
    if(ports.length===4) return {...t,type:'cross2d'};
    if(ports.length!==2) throw Error('Incomplete junction '+id+' '+ports);
    for(const type of ['straight','curve']) for(let rot=0;rot<4;rot++) {
      const [ch]=getTileChannels({type,rot});
      if(ch.ports.every(d=>edges.has(d))) return {...t,type,rot};
    }
    throw Error('Bad port '+id);
  });
}
const survey=build();
const poses={3:[3,2,1,1,3,0,1,1,0,0,3,2],4:[1,3,2,0,1,3,0,3,1,2,2,1]};
export const playableDays=Object.keys(poses).map(Number);
export function orderFor(number) {
  const {title,line,wishes}=ORDERS[number-1];
  const tiles=survey.map(t=>t.locked?{...t}:{...t,rot:poses[number][stones.indexOf(t.id)]});
  return {number,title,line,width:16,height:9,tiles,wishes,walkers:[
    {who:'indigo',from:'A3',to:'P7'},{who:'vermilion',from:'P3',to:'A8'}
  ]};
}

// The in-memory prints travel with the walks, so undoing a pour also
// restores the old picture. A null entry records an unsuccessful reprint.
export function record(book,day,verdict,walks) {
  return {...book,[day]:verdict.done?walks:null};
}
export function examples(through) {
  const book={};
  for(let d=1;d<=through;d++) book[d]=Object.fromEntries(archive(d).map(w=>[w.who,w]));
  return book;
}
export function printedDays(state) {
  const n=state.order.number;
  return Object.keys(state.book).map(Number).filter(d=>d<=n&&state.book[d]&&(d<n||state.done));
}
export function begin(day,book=examples(day-1)) {
  const order=orderFor(day),walks={indigo:null,vermilion:null};
  return {order,walks,book,pressed:false,wet:null,last:null,...judge(order,walks)};
}
export function turn(state,id,delta=1) {
  const t=at(state.order,id);
  if(!t||t.locked) return state;
  return {...state,order:rotateTile(state.order,t.x,t.y,delta),pressed:false,wet:null,last:id};
}
export function send(state,who) {
  const {order}=state,{walk,walks}=pour(order,state.walks,who);
  const verdict=judge(order,walks);
  const book=record(state.book,order.number,verdict,walks);
  return {...state,walks,book,pressed:verdict.done,wet:walk.end.kind==='home'?null:walk,...verdict};
}

// A small archive for the prototype. Record paths through the same
// survey, never line art. Days other than 3 and 4 are illustrative only.
const bridge={C5:0,E5:3,G3:2,K5:0,M5:2};
const bench={C5:0,E5:2,E7:0,H7:1,K5:1,M5:2};
const bank={M3:0,I3:1,H5:1,H7:0,C8:2};
const market={M3:0,I3:0,C2:3};
const low={M3:1,M5:3,K5:1,H7:1,E7:1,C8:3};
const wall={C5:3,H5:2,H7:0,C8:2};
const records=[[bench],[bridge,market],[bridge,bank],[bench,bank],
  [bridge,market],[bridge,low],[bench,low],[wall,bank]];
// A proof for the map, independent of the live order and its undo stack.
// The final search will supply the bench constraint for day eight.
export function lastPrint(history={}) {
  const order=orderFor(3);
  const {title,line}=ORDERS[7];
  Object.assign(order,{number:8,title,line});
  order.walkers[0].to='A8';
  order.wishes=[{kind:'home'}];
  const book={...examples(7),...history,...{8:Object.fromEntries(archive(8).map(w=>[w.who,w]))}};
  const walks=book[8];
  return {order,walks,book,pressed:true,wet:null,...judge(order,walks)};
}
export function archive(day) {
  return records[day-1].map((pose,i)=>{
    let state=begin(3,{});
    for(const [id,r] of Object.entries(pose)) state=turn(state,id,r-at(state.order,id).rot);
    const who=i?'vermilion':'indigo';
    const to=pose===market?'B2':pose===wall?'A8':null;
    if(to) state.order.walkers.find(w=>w.who===who).to=to;
    return walkOf(state.order,who);
  });
}

// What a clockwise turn would connect, out to the next break on each side.
// Follow height on the slopes, including when tracing backwards to a door.
export function preview(order,id) {
  const t=at(order,id);
  if(!t||t.locked) return [];
  const [a,b]=getTileChannels({...t,rot:t.rot+1})[0].ports;
  function side(exit) {
    let p=t,z=0;
    const cells=[],seen=new Set([id]);
    while(exit) {
      const {dx,dy}=DIR_DELTA[exit],q=at(order,address({x:p.x+dx,y:p.y+dy}));
      if(!q||seen.has(q.id)) break;
      seen.add(q.id);
      const entry=OPPOSITE[exit];
      const path=getTileChannels(q).find(ch=>ch.ports.includes(entry)&&(ch.portLevels?.[entry]??ch.z)===z);
      if(!path) break;
      exit=path.straightThrough?OPPOSITE[entry]:path.ports.find(d=>d!==entry);
      z=path.portLevels?.[exit]??z;
      cells.push({...cell(q.id),in:entry,out:exit,z});
      p=q;
    }
    return cells;
  }
  return [...side(a).reverse().map(p=>({...p,in:p.out,out:p.in})),{...cell(id),in:a,out:b,z:0},...side(b)];
}
