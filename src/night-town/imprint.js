import {getTileChannels} from '../puzzle/graph.js';
import {point} from './streets.js';

export const wallAngle=(tile,v)=>(getTileChannels(tile)[0].ports.includes('N')?-45:45)-(v.vertical?90:0);
export const turnTime=250;
export function swing(t) {
  return t*t*(3-2*t)+.078*Math.sin(Math.PI*t)*Math.sin((t-.57)*Math.PI*2);
}
export function wallLight(tile,j) {
  const paths=j.routes.filter(r=>r.bends.some(s=>s.id===tile.id));
  if(paths.length<2)return false;
  const bends=paths.map(r=>r.find(tile.id).p);
  return bends.some(a=>bends.some(b=>[a.in,a.out].filter(k=>k===b.in||k===b.out).length===1));
}

export function dryPortions(r,from,to) {
  if(!r.water)return [[from,to]];
  return [[from,Math.min(to,r.water.start)],[Math.max(from,r.water.end),to]].filter(([a,b])=>b>a);
}
export function ferryLocation(d,j,f) {
  const lane=d.map.ferry;
  const r=j.moving;
  if(!f.rest&&r?.water) {
    const {start,end}=r.water;
    const p=Math.max(start+21,Math.min(end-21,f.d));
    return point(r,p);
  }
  return point(lane,d.boat===lane.ids[0]?21:lane.length-21);
}

// Take a chord about as long as the hull. At rest face the opposite
// quay. Use the current sheet, including a landing reached since resize.
export function ferryPose(d,j,f) {
  const r=j.moving,lane=d.map.ferry;
  const course=!f.rest&&r?.water;
  const sailing=course&&f.d>=course.start&&f.d<=course.end;
  const track=course?r:lane;
  const a=course?course.start:0,b=course?course.end:lane.length;
  const back=!course&&d.boat!==lane.ids[0];
  const p=course?Math.max(a+21,Math.min(b-21,f.d)):back?b-21:a+21;
  const here=ferryLocation(d,j,f);
  const fore=point(track,Math.min(b,p+43)),aft=point(track,Math.max(a,p-43));
  const dx=(fore[0]-aft[0])*(back?-1:1),dy=(fore[1]-aft[1])*(back?-1:1);
  const roll=sailing?Math.sin((f.d-a)*Math.PI*2/(b-a)):0;
  return {here,angle:Math.atan2(dy/.81,dx),roll,sailing:!!sailing};
}

// While aboard, print the traveller on the object itself. Leave the
// opposing pair on the verges during the two-person tableau.
export function mount(j,f) {
  if(f.rest||!j.moving)return;
  const {water,deck}=j.moving;
  if(water&&f.d>=water.start&&f.d<=water.end)return 'ferry';
  if(!j.apart&&deck&&Math.abs(f.d-deck.mid)<118)return 'deck';
}

export function walkScore(path,done) {
  const plays=path.moving.spans.map((s,i)=>({
    voice:'drop',args:['wood',1+i%6],at:s.mid*.00185+(path.pause&&s.mid>path.pause?1.08:0),
    rate:1,gain:.16,pan:s.p?s.p.x/8-1:0,echo:.16
  }));
  if(done)plays.push({voice:'press',args:[1],at:path.duration/1000-.22,rate:1,gain:.54,pan:0,echo:.25});
  return {plays,over:path.duration/1000};
}
