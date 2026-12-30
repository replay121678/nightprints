import { at, address } from '../town/days.js';
import { stones, crossing } from '../town/map.js';
import { getTileChannels, DIR_DELTA, OPPOSITE } from '../puzzle/graph.js';
import { plan } from './plan.js';

export const clamp = n => Math.max(0,Math.min(1,n));
const len = ([x,y],[u,v]) => Math.hypot(x-u,y-v);
const mix = (a,b,k) => [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
const step = (a,b,d) => mix(a,b,d/len(a,b));
export function view(vertical=false) {
  const ground = ([x,y]) => vertical ? [895-y*.94,85+x*.918] : [x,y];
  return {vertical,ground,pin:id=>ground(plan[id]),width:vertical?900:1600,
    height:vertical?1600:900,horizon:vertical?94:131};
}

export function point(r,d) {
  if(d<=0) return r.points[0];
  if(d>=r.length) return r.points.at(-1);
  let a=0,b=r.points.length-1;
  while(b-a>1) {
    const i=(a+b)>>1;
    if(r.lengths[i]<d) a=i; else b=i;
  }
  return mix(r.points[a],r.points[b],(d-r.lengths[a])/(r.lengths[b]-r.lengths[a]));
}

export function portion(r,start,end) {
  if(end<=start) return [];
  const p=[point(r,start)];
  for(let i=1;i<r.lengths.length&&r.lengths[i]<end;i++) if(r.lengths[i]>start) p.push(r.points[i]);
  p.push(point(r,end));
  return p;
}

export function line(points) {
  const p=new Path2D();
  for(const [x,y] of points) p.lineTo(x,y);
  return p;
}

function measured() {
  const points=[],lengths=[];
  const track={points,lengths,length:0};
  track.add=p=>{
    const d=points.length?len(p,points.at(-1)):0;
    if(points.length&&d<.001) return;
    track.length+=d;
    lengths.push(track.length);points.push(p);
  };
  return track;
}

function curve(a,b,c,d) {
  const n=Math.ceil((len(a,b)+len(b,c)+len(c,d))/4);
  return Array.from({length:n+1},(_,i)=>{
    const k=i/n;
    return mix(mix(mix(a,b,k),mix(b,c,k),k),mix(mix(b,c,k),mix(c,d,k),k),k);
  });
}

// A port is a fixed lintel on the street. The short bend beyond it is
// the only part that can be changed, and the ink keeps its own ports.
export function port(id,dir) {
  const [x,y]=plan[id],{dx,dy}=DIR_DELTA[dir];
  return [x+dx*66,y+dy*58];
}
export function corner(id,a,b,v) {
  const p=port(id,a),q=port(id,b);
  return curve(p,mix(p,plan[id],.275),mix(q,plan[id],.275),q).map(v.ground);
}
export const halfSpan=109;
export const lift = dx => 25*Math.cos(clamp(Math.abs(dx)/halfSpan)*Math.PI/2)**2;

// Make a single spline from one four-way junction (or door) to the
// next. Both directions use the very same samples, including the arch.
function stretch(ids,start,end,v,bridge,deck) {
  const p=ids.map(id=>plan[id]);
  if(start) p[0]=port(ids[0],start);
  if(end) p[p.length-1]=port(ids.at(-1),end);
  const ferry=ids.includes(crossing[1]);
  function handle(i,dir) {
    const a=p[i],b=p[i+dir],prev=p[i-dir],d=len(a,b)*.36;
    if(!prev) {
      const center=plan[ids[i]];
      return a===center?mix(a,b,.34):step(a,center,-d);
    }
    if(deck&&Math.abs(a[0]-plan[bridge][0])<=150) return [a[0]+dir*d*Math.sign(p.at(-1)[0]-p[0][0]),a[1]];
    const tangent=step(prev,b,Math.min(d,len(prev,a)*.65));
    return [a[0]+tangent[0]-prev[0],a[1]+tangent[1]-prev[1]];
  }
  const track=measured(),pins=[];
  for(let i=1;i<p.length;i++) {
    pins.push(track.points.length?track.points.length-1:0);
    for(const [x,y] of curve(p[i-1],handle(i-1,1),handle(i,-1),p[i])) {
      track.add(v.ground([x,y-(deck?lift(x-plan[bridge][0]):0)]));
    }
  }
  pins.push(track.points.length-1);
  return {...track,ids,pins,deck,ferry};
}

export function network(order,v) {
  const lanes=[],out=new Map();
  const bridge=order.tiles.find(t=>t.type==='bridge').id;
  for(const t of order.tiles) {
    if(t.type!=='double'&&t.type!=='source'&&t.type!=='imprint') continue;
    for(const dir of getTileChannels(t).flatMap(c=>c.ports)) {
      const key=t.id+dir;
      if(out.has(key)) continue;
      const ids=[t.id];
      let here=t,d=dir,deck=false;
      for(;;) {
        const {dx,dy}=DIR_DELTA[d];
        here=at(order,address({x:here.x+dx,y:here.y+dy}));
        ids.push(here.id);
        const entry=OPPOSITE[d];
        if(here.type==='double'||here.type==='source'||here.type==='imprint') {
          const lane=stretch(ids,t.type==='double'&&dir,here.type==='double'&&entry,v,bridge,deck);
          lanes.push(lane);
          out.set(key,{lane,reverse:false});
          out.set(here.id+entry,{lane,reverse:true});
          break;
        }
        const path=getTileChannels(here).find(c=>c.ports.includes(entry));
        if(here.id===bridge)deck=path.z===1;
        d=path.ports.find(p=>p!==entry);
      }
    }
  }
  return {lanes,out,bridge,v,ferry:lanes.find(l=>l.ferry),walls:stones.map(id=>at(order,id))};
}

export function route(map,order,walk) {
  const r=measured(),spans=[],bends=[];
  const source=at(order,order.walkers.find(w=>w.who===walk.who).from);
  function road(id,dir) {
    const {lane,reverse}=map.out.get(id+dir);
    const start=r.length;
    const pins=new Map(lane.pins.slice(1,-1).map((j,i)=>[j,lane.ids[i+1]]));
    const marks=[];
    for(let k=0;k<lane.points.length;k++) {
      const i=reverse?lane.points.length-1-k:k;
      r.add(lane.points[i]);
      if(pins.has(i)) marks.push({id:pins.get(i),mid:r.length});
    }
    marks.forEach((s,i)=>{
      s.start=i?(marks[i-1].mid+s.mid)/2:start;
      s.end=i<marks.length-1?(marks[i+1].mid+s.mid)/2:r.length;
      spans.push(s);
    });
    if(lane.ferry&&order.boat) r.water={start,end:r.length,from:id};
    if(lane.deck) r.deck=marks.find(m=>m.id===map.bridge);
  }
  road(source.id,source.outDir);
  for(const [i,p] of walk.cells.entries()) {
    const id=address(p);
    if(!stones.includes(id)) continue;
    const start=r.length;
    corner(id,p.in,p.out,map.v).forEach(r.add);
    const s={id,start,mid:(start+r.length)/2,end:r.length,p};
    spans.push(s);bends.push(s);
    if(i===walk.cells.length-1&&walk.end.kind==='spill') break;
    road(id,p.out);
  }
  return {...r,walk,spans,bends,height:map.v.height,find:id=>spans.find(s=>s.id===id)};
}

// The judge returns continuous shared runs, including single cells.
// Retain both directions so the second impression grows from its own end.
export function journey(sheet,map,who) {
  const {walks,wet,order,done}=sheet;
  const routes=[...Object.values(walks),wet].filter(Boolean).map(w=>route(map,order,w));
  const moving=routes.find(r=>r.walk.who===who);
  const shared=sheet.stretches.map(group=>{
    const id=group.cells.map(address);
    const pair=routes.filter(r=>group.who.includes(r.walk.who));
    const r=pair.includes(moving)?moving:pair.at(-1);
    const first=group.starts[group.who.indexOf(r.walk.who)];
    const spans=r.spans.slice(first,first+id.length);
    const home=done&&order.wishes.some(w=>w.kind==='home')&&spans.at(-1)===r.spans.at(-1);
    return {r,start:spans[0].start,end:home?r.length:spans.at(-1).end,id,who:group.who,forward:group.forward};
  });
  const bench=order.tiles.find(t=>t.place==='bench').id;
  const together=done&&order.wishes.some(w=>w.kind==='meet'&&w.at==='bench');
  const apart=done&&order.wishes.some(w=>w.kind==='apart')&&routes.length===2&&routes.every(r=>r.find(map.bridge));
  const landmark=together?bench:apart?map.bridge:null;
  const pause=landmark&&moving?moving.find(landmark).mid:null;
  const linger=wet?1050:170;
  const duration=moving?moving.length*1.85+linger+(pause?1080:0):0;
  return {moving,routes,shared,pause,duration,together,apart,landmark};
}

export function progress(j,time) {
  if(!j.moving||time>=j.duration) return {rest:true};
  const wait=j.pause?clamp((time-1.85*j.pause)/1080):0;
  let d=Math.min(j.moving.length,(time-wait*1080)/1.85);
  // Linger on the water, catching up on the two approaches. Preserve
  // both the midpoint of the crossing and the time of the last step.
  if(j.moving.water&&!j.pause) {
    const {start,end}=j.moving.water;
    const middle=(start+end)/2,half=(end-start)/2;
    const radius=Math.min(560,middle,j.moving.length-middle);
    const bank=Math.min(radius*.52,265),x=Math.abs(d-middle);
    if(x<radius&&bank>half) {
      const eased=x<=bank?x*half/bank:half+(x-bank)*(radius-half)/(radius-bank);
      d=middle+Math.sign(d-middle)*eased;
    }
  }
  return {d,time,wait,passing:wait>0&&wait<1,arrived:d>=j.moving.length,lead:Math.min(j.moving.length,d+clamp(time/220)*60)};
}

export function walkingDistance(j,r,f) {
  if(f.rest) return r.length;
  if(r===j.moving) return f.d;
  if(!j.pause) return r.length;
  const mid=r.find(j.landmark).mid;
  if(f.d<j.pause) return mid*f.d/j.pause;
  return mid+(r.length-mid)*(f.d-j.pause)/(j.moving.length-j.pause);
}
