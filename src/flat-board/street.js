import { ORDERS } from '../puzzle/orders.js';
import { judge, pour } from '../puzzle/walks.js';
import { rotateTile, DIR_DELTA } from '../puzzle/graph.js';

export const address = t => 'ABCDEF'[t.x] + (t.y+1);
export const same = (a,b) => a.x===b.x && a.y===b.y;
export const tileAt = (o,p) => o.tiles.find(t=>same(t,p));
export const door = (o,who) => o.tiles.find(t=>t.initialColor===who);

export function morning(day) {
  const order = ORDERS[day===4 ? 3 : 2];
  const walks = {indigo:null,vermilion:null};
  return {order, walks, pressed:false, wet:null, ...judge(order,walks)};
}

export function turn(state,cell,steps) {
  const t=tileAt(state.order,cell);
  if(!t || t.locked) return state;
  return {...state, order:rotateTile(state.order,t.x,t.y,steps), pressed:false, wet:null};
}

export function send(state,who) {
  const {order}=state;
  const {walk,walks}=pour(order,state.walks,who);
  const verdict=judge(order,walks);
  // Turning changes the presentation of the sheet, not its verdict.
  return {order,walks,pressed:verdict.done,wet:walk.end.kind==='home'?null:walk,...verdict};
}

export function lift(state,who) {
  const walks={...state.walks,[who]:null};
  return {order:state.order,walks,pressed:false,wet:null,...judge(state.order,walks)};
}

// Map survey, in hundredths of a street. Move the houses and stagger
// individual gardens. A joint is shared by the two neighbouring plots.
const shifts = [
  [[-8,9],[10,1],[2,-11],[1,-5],[6,8],[14,9]],
  [[-8,6],[-15,12],[-7,-6],[1,1],[4,4],[13,9]],
  [[-4,5],[-7,2],[0,0],[0,0],[9,-2],[18,-4]],
  [[-2,8],[3,8],[8,12],[14,-9],[3,13],[0,-2]],
  [[1,3],[3,6],[2,6],[0,-6],[-5,3],[6,-2]],
];
export function centre({x,y}) {
  const [a,b]=shifts[y]?.[x]??[0,0];
  return [x*100+a,y*100+b];
}
export function joint(t,dir) {
  const {dx,dy}=DIR_DELTA[dir];
  const q=centre({x:t.x+dx,y:t.y+dy});
  return centre(t).map((v,i)=>(v+q[i])/2);
}

// The same path engraves a dry road and prints a wet one. Never look
// up the current exits when tracing a walk back from the paper.
export function lane(t,from,to) {
  const m=centre(t);
  const a=from?joint(t,from):m, b=to?joint(t,to):m;
  const bend=from && to && 'NS'.includes(from)!=='NS'.includes(to);
  const points=[a];
  for(let i=1;i<20;i++) {
    const k=i/20, j=1-k;
    points.push(m.map((v,d)=>{
      const n=b[d?0:1]-a[d?0:1];
      const drift=Math.sin(k*Math.PI)*Math.sin((t.x*23+t.y*53+d)*3.7)*n*.033;
      return (bend ? v+(a[d]-v)*j**3+(b[d]-v)*k**3 : j*a[d]+k*b[d]) + drift;
    }));
  }
  return [...points,b];
}

export function trace(o,walk) {
  const start=door(o,walk.who);
  const parts=[{...start,in:null,out:start.outDir},...walk.cells];
  if(walk.end.kind!=='spill') parts.push({...walk.end,in:walk.end.dir,out:null});
  let length=0;
  const path=[], spans=[];
  for(const p of parts) {
    const start=length;
    const points=lane(p,p.in,p.out);
    if(path.length) points.shift();
    for(const xy of points) {
      const prev=path.at(-1);
      if(prev) length+=Math.hypot(xy[0]-prev.xy[0],xy[1]-prev.xy[1]);
      path.push({xy,length});
    }
    spans.push({cell:p,start,end:length,mid:(start+length)/2});
  }
  return {path,length,walk,spans};
}

export function pointAt(route,d) {
  const {path}=route;
  const i=path.findIndex(p=>p.length>=d);
  if(i<0) return path.at(-1).xy;
  if(!i || path[i].length===d) return path[i].xy;
  const a=path[i-1], b=path[i];
  const t=(d-a.length)/(b.length-a.length);
  return a.xy.map((v,k)=>v+(b.xy[k]-v)*t);
}

export function section(route,start=0,end=route.length) {
  if(end<=start) return [];
  return [pointAt(route,start),...route.path.filter(p=>p.length>start && p.length<end).map(p=>p.xy),pointAt(route,end)];
}
