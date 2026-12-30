import { DIR_DELTA, getTileChannels } from '../puzzle/graph.js';
import { address, at, stones } from './quarter.js';

// Positions on the printing block, independent of the lattice used by
// the flow solver. A short street need not have a long one’s compass.
export const plan={
  A3:[107,304],B3:[195,301],C3:[268,295],C4:[211,353],C5:[221,441],
  D5:[346,466],E5:[450,421],E4:[439,324],E3:[424,272],F3:[526,252],G3:[599,253],
  G4:[620,355],H4:[714,356],I4:[819,356],J4:[919,356],K4:[1055,335],
  K5:[1056,476],L5:[1152,456],M5:[1258,431],M6:[1269,578],M7:[1322,637],
  N7:[1408,602],O7:[1464,596],P7:[1513,621],
  E6:[456,532],E7:[427,601],F7:[520,610],G7:[596,557],H7:[687,562],
  I7:[826,557],J7:[988,574],J6:[982,530],K6:[1057,527],
  P3:[1487,278],O3:[1420,281],N3:[1352,254],M3:[1263,235],M2:[1254,136],
  L2:[1158,162],K2:[1066,141],J2:[985,146],J3:[963,244],I3:[854,210],
  I5:[822,448],H5:[677,435],H6:[681,509],H8:[690,736],H9:[663,811],
  G9:[580,806],F9:[481,828],E9:[365,818],D9:[259,802],C9:[184,812],
  C8:[185,719],B8:[121,731],A8:[53,725],M4:[1245,337],
  E8:[419,718],D8:[327,706],D7:[265,598],C7:[162,627],
  I2:[842,188],I1:[789,115],H1:[709,147],G1:[626,123],F1:[521,143],E1:[449,125],
  D1:[362,137],C1:[316,131],C2:[325,206],D3:[346,336],D2:[385,181],B2:[184,176],
  F5:[536,413],F6:[510,553],D6:[354,548],C6:[240,549],B6:[104,532],B5:[128,444],
  G6:[558,534],G5:[589,439],G2:[613,185],H3:[736,222],H2:[747,197],
  N5:[1350,476],O5:[1434,466],O4:[1453,427],P4:[1544,424],J5:[977,453]
};
// Building locations and extents also determine where an umbrella fits.
// For a building on a baseline the last two values are the half-width
// and the height of its carved silhouette.
export const landmarks=[
  ['indigo',86,244,149,132],['vermilion',1508,211,158,144],
  ['jars',477,210,70,65],['wall',58,494,78,64],
  ['bench',780,641,114,91],['rice',503,744,125,95],
  ['pines',1340,555,91,86],['well',1512,597,109,104],['lantern',63,690,102,96]
];
export const windows=[
  [341,373,1,2,63,74],[1125,267,-1,1,57,71],[1151,588,-1,0,52,77]
];
const houses=[
  ['B2',62,'gate',34,47,0,-38,.82],['F5',64,'kiln',31,45,18,-29,.89],
  ['P4',77,'fish',37,51,10,-18,.95],
  ['G2',57,'market',32,42,14,-28,.85],['H2',55,'spring',35,31],
  ['J5',62,'skiff',36,32]
];
export function laneEnds(vertical) {
  return houses.map(([id,width,kind,a,b,dx=0,dy=0,s=1])=>{
    const [u,v]=plan[id],r=vertical?s:1;
    return {id,kind,x:u+(vertical?dx:0),y:v+(vertical?dy:0),w:width*r,rx:a*r,h:b*r};
  });
}
export const radius=43;
export const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const here=p=>plan[address(p)];
export const clamp=x=>Math.max(0,Math.min(1,x));
export const dirPoint=([x,y],d,r)=>[x+DIR_DELTA[d].dx*r,y+DIR_DELTA[d].dy*r];

export function joint(t,d) {
  const m=here(t);
  if(!d) return m;
  const {dx,dy}=DIR_DELTA[d],id=address({x:t.x+dx,y:t.y+dy});
  if(stones.includes(address(t))) return dirPoint(m,d,radius);
  const other=plan[id];
  if(stones.includes(id)) return dirPoint(other,d,-radius);
  return mix(m,other,.5);
}

// One path for the dry key, the Sunday impressions and the live pour.
// Only a lifted strip departs from it between the two old ports.
export function path(p,from,to) {
  const m=here(p),a=joint(p,from),b=joint(p,to),stone=stones.includes(address(p));
  const pts=[];
  const bank=address(p)==='H6';
  const n=stone?30:15;
  for(let i=0;i<=n;i++) {
    const t=i/n,s=1-t;
    const q=m.map((v,k)=>a[k]*s*s+v*2*s*t+b[k]*t*t);
    // Two short north/south approaches meet the pond bank. Let both
    // ends run tangent to the stone before bending around the water.
    if(bank) {
      q[0]=a[0]+(b[0]-a[0])*t*t*(3-2*t);
      q[1]=a[1]+(b[1]-a[1])*t;
    }
    pts.push(q);
  }
  return pts;
}

export function line(points) {
  const c=new Path2D();
  c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++) c.lineTo(...points[i]);
  return c;
}
export function mismatch(order,p) {
  const t=at(order,address(p));
  return !t.locked&&!getTileChannels(t)[0].ports.every(d=>p.in===d||p.out===d);
}
export function trace(order,walk,raise=true,turn) {
  const door=at(order,order.walkers.find(w=>w.who===walk.who).from);
  const parts=[{...door,in:null,out:door.outDir},...walk.cells];
  if(walk.end.kind!=='spill') parts.push({...walk.end,in:walk.end.dir,out:null});
  const spans={},points=[],lengths=[];
  let length=0;
  for(const p of parts) {
    const start=length,id=address(p);
    const target=raise&&mismatch(order,p)?1:0;
    const lift=turn?.id===id?+mismatch(turn.before,p)*(1-turn.progress)+target*turn.progress:target;
    const steps=path(p,p.in,p.out);
    for(const q of steps) {
      if(points.length) {
        const d=distance(points.at(-1),q);
        if(d<.001) continue;
        length+=d;
      }
      points.push(q);lengths.push(length);
    }
    spans[id]={id,start,mid:(length+start)/2,end:length,up:lift>0,lift,steps,p};
  }
  // Raise a continuous length of already printed paper, including both
  // approaches to the stone. Zero slope at the folds keeps the tangent
  // of the old street and avoids a dog-leg where the sheet leaves it.
  for(const span of Object.values(spans)) {
    if(!span.up) continue;
    const horizontal='EW'.includes(span.p.in)&&'EW'.includes(span.p.out);
    const shift=horizontal?[0,-35]:[span.p.in,span.p.out].includes('E')?[9,-43]:[-33,-37];
    const half=horizontal?105:127;
    const a=lengths.findIndex(d=>d>=span.mid-half);
    const b=lengths.findIndex(d=>d>=span.mid+half);
    span.shadow=points.slice(a,b<0?undefined:b);
    for(let i=a;i<(b<0?points.length:b);i++) {
      const k=(lengths[i]-span.mid)/half;
      const h=span.lift*Math.cos(k*Math.PI*.5)**2;
      points[i]=points[i].map((x,j)=>x+shift[j]*h);
    }
    span.steps=points.slice(a,b<0?undefined:b);
  }
  return {walk,spans,points,lengths,length};
}
export function point(route,d) {
  const {lengths,points}=route;
  if(d<=0) return points[0];
  if(d>=route.length) return points.at(-1);
  let a=0,b=lengths.length-1;
  while(b-a>1) {
    const i=(a+b)>>1;
    if(lengths[i]<d) a=i;else b=i;
  }
  return mix(points[a],points[b],(d-lengths[a])/(lengths[b]-lengths[a]));
}
export function portion(route,a,b) {
  if(b<=a) return [];
  const {lengths,points}=route;
  return [point(route,a),...points.filter((_,i)=>lengths[i]>a&&lengths[i]<b),point(route,b)];
}

export function fixedPath(t) {
  const {ports}=getTileChannels(t)[0];
  if(t.type==='cross2d'||t.type==='bridge') return [path(t,'N','S'),path(t,'W','E')];
  return [t.type==='source'?path(t,null,...ports):path(t,...ports)];
}
