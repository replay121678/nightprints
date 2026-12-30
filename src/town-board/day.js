import { ORDERS } from '../puzzle/orders.js';
import { rotateTile, DIR_DELTA, getTileChannels } from '../puzzle/graph.js';
import { judge, pour } from '../puzzle/walks.js';

export const square = ({x,y}) => String.fromCharCode(65+x) + (y+1);
export const at = (order,p) => order.tiles.find(t => t.x===p.x && t.y===p.y);
export const door = (order,who) => order.tiles.find(t=>t.id===order.walkers.find(w=>w.who===who).from);

// One hinge per garden. Leave a line of sight down the two old walks.
const gardens={
  3:{C1:'pine',E1:'maple',B2:'sprig',D2:'bamboo',C3:'rail',F3:'wall',
    B4:'jars',E4:'cat',F4:'sprig',C5:'roof2'},
  4:{C1:'pine',D2:'roof0',F2:'bamboo',F3:'cat',B4:'jars',D4:'maple',
    E4:'wall',C5:'reeds',B5:'roof2'}
};
export const garden=(number,t)=>t.place??gardens[number][square(t)];

export function day(number) {
  const order = ORDERS[number-1];
  const walks = {indigo:null,vermilion:null};
  return {order, walks, resting:false, wet:null, result:judge(order,walks)};
}

export function turn(state,id,delta=1) {
  const t = state.order.tiles.find(t=>square(t)===id);
  if (!t || t.locked) return state;
  return {...state, order:rotateTile(state.order,t.x,t.y,delta), resting:false, wet:null};
}

// The board can change between impressions. Only committing a pour ever
// changes the sheet, and failed attempts live separately until the next turn.
export function print(state,who) {
  const {order}=state, {walk,walks}=pour(order,state.walks,who);
  const result=judge(order,walks);
  return {order,walks,wet:walks[who]?null:walk,result,resting:result.done};
}

// Turning wakes the ground without lifting either impression. Invalid
// prints and incomplete days leave every piece available to work on.
export function unused(state) {
  if(!state.result.done)return new Set();
  const used=new Set(Object.values(state.walks).flatMap(w=>w.cells.map(square)));
  return new Set(state.order.tiles.filter(t=>!['source','imprint'].includes(t.type)&&
    !used.has(square(t))).map(square));
}

// Stand in the space between the two approaches, clear of both inks.
export const encounter={
  pair:{x:1.035,y:1.27,width:.997},
  bench:{x:1.278,y:1.805,width:.626}
};

export const RISE = .29;
export const GROUND = .105;
const edge = d => d ? [DIR_DELTA[d].dx/2, DIR_DELTA[d].dy/2] : [0,0];

// x and y are map coordinates. h is up. The same curve parameterises
// paving, printed soles, the shower front and the keeper's shoe position.
export function lane(a,b,start=0,end=start) {
  const [x,y]=edge(a), [u,v]=edge(b);
  const bend = a && b && x*u+y*v===0;
  const steps = bend ? 24 : 12;
  return Array.from({length:steps+1},(_,i)=>{
    const k=i/steps, f=bend ? (1-k)**2 : 1-k, g=bend ? k*k : k;
    return {x:x*f+u*g, y:y*f+v*g, h:RISE*(start*(1-k)+end*k)};
  });
}

export function paving(tile) {
  return getTileChannels(tile).map(({ports,z,portLevels})=>{
    const [a,b]=ports;
    return lane(a,b,portLevels?.[a]??z,portLevels?.[b]??z);
  });
}

export function displaced(order,walk) {
  return walk.cells.filter(c=>!getTileChannels(at(order,c)).some(ch=>
    ch.ports.includes(c.in)&&ch.ports.includes(c.out)&&(ch.portLevels?.[c.out]??ch.z)===c.z
  )).map(square);
}

// Only unsupported paper arches. A second impression presses both
// strips onto the clay wherever they share the same level.
export function raisedPaper(order,walk,meetings) {
  const flat=new Set(meetings.map(square));
  return displaced(order,walk).filter(id=>!flat.has(id));
}

export function route(order,walk) {
  const src=door(order,walk.who);
  const points=[];
  function add(tile,path) {
    for (const p of path.slice(points.length?1:0)) {
      const x=p.x+tile.x, y=p.y+tile.y, prev=points.at(-1);
      const d=prev ? prev.d+Math.hypot(x-prev.x,y-prev.y,p.h-prev.h) : 0;
      points.push({x,y,h:p.h,d,id:square(tile)});
    }
  }
  add(src,lane(null,src.outDir));
  for (const [i,c] of walk.cells.entries()) {
    const z=at(order,c).type==='ramp' ? walk.cells[i-1]?.z??0 : c.z;
    add(c,lane(c.in,c.out,z,c.z));
  }
  if (walk.end.kind!=='spill') add(walk.end,lane(walk.end.dir,null));
  return points;
}

// Use the workshop's existing water, spill, paper and press samples. A
// press belongs to the joint verdict, never to a single arrival.
export function cues(after,walk,reduced) {
  const voice=after.wet?'spill':after.result.done?'press':'paper';
  const over=reduced?.12:.68+walk.cells.length*.425;
  return {over,plays:[
    {voice:'rush',args:[over,1],at:0,pan:0,gain:.38,rate:1,echo:.12},
    {voice,args:[1],at:over,pan:0,gain:.48,rate:1,echo:.2}
  ]};
}

// During a replay let the figures reach the bench together, whatever
// the approach lengths and the order in which the two roads were set.
export function rendezvous(active,previous,bench,k) {
  function fraction(path){
    const p=path.find(p=>p.x===bench.x && p.y===bench.y);
    return p.d/path.at(-1).d;
  }
  const a=fraction(active), b=fraction(previous);
  // Stage the two figures next to the bench before changing their
  // umbrellas. Use travelled distance, so a longer route takes the
  // same time to step in and step out of the meeting.
  const distance=Math.abs(k-a)*active.at(-1).d;
  const f=Math.max(0,Math.min(1,(1.15-distance)/.785));
  return {
    approach:f*f*(3-2*f),
    paired:distance<.365,
    passed:k>=a,
    previous:k<a ? b*k/a : b+(1-b)*(k-a)/(1-a)
  };
}

export function sample(points,d) {
  let i=1;
  while (i<points.length-1 && points[i].d<d) i++;
  const a=points[i-1],b=points[i];
  const k=Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d)));
  return {x:a.x+(b.x-a.x)*k, y:a.y+(b.y-a.y)*k, h:a.h+(b.h-a.h)*k, angle:Math.atan2(b.y-a.y,b.x-a.x)};
}
