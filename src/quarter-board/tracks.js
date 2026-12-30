import {getTileChannels} from '../puzzle/graph.js';
import {address,at} from './quarter.js';
import {distance,point,path} from './survey.js';

// Lay one set of soles per traveller on the street itself. Canonical
// orientation keeps the two rows separate even for opposing walks.
export function yesterday(order,book,day) {
  const roads=new Map(),shapes=new Map();
  for(let n=day-1;n>0;n--) {
    if(!book[n]) continue;
    for(const walk of Object.values(book[n])) {
      if(!walk) continue;
      const door=at(order,order.walkers.find(w=>w.who===walk.who).from);
      const cells=[{...door,in:null,out:door.outDir},...walk.cells,
        {...walk.end,in:walk.end.dir,out:null}];
      for(const p of cells) {
        const id=address(p);
        const forward=(p.in||'')<(p.out||'');
        const ports=forward?[p.in,p.out]:[p.out,p.in];
        const key=id+ports.join('');
        if(!roads.has(key)) {
          const points=path(p,...ports),lengths=[0];
          for(let i=1;i<points.length;i++) lengths.push(lengths.at(-1)+distance(points[i-1],points[i]));
          roads.set(key,{id,points,lengths,length:lengths.at(-1),walkers:new Map()});
          shapes.set(id,1+(shapes.get(id)||0));
        }
        const row=roads.get(key).walkers;
        if(!row.has(walk.who)) row.set(walk.who,forward);
      }
    }
  }
  const tracks=[];
  for(const r of roads.values()) {
    // Do not overprint the middle of an intersection or superimpose
    // competing turns. Leave a clean cut at that junction instead.
    const t=at(order,r.id);
    if(shapes.get(r.id)>1&&!t.locked) continue;
    const count=Math.round(r.length/14);
    const names=[...r.walkers.keys()].sort();
    for(const [j,who] of names.entries()) {
      const off=(j-(names.length-1)*.5)*6.5;
      for(let k=0;k<count;k++) {
        const d=(k+.5)*r.length/count;
        if(shapes.get(r.id)>1&&Math.abs(d-r.length*.5)<19) continue;
        const a=point(r,d-1),b=point(r,d+1),centre=point(r,d);
        const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
        const x=centre[0]-off*Math.sin(angle),y=centre[1]+off*Math.cos(angle);
        if(tracks.some(f=>Math.abs(x-f.x)<10&&Math.abs(y-f.y)<10&&
          (f.id!==r.id||f.who===who)&&Math.hypot(x-f.x,y-f.y)<10)) continue;
        tracks.push({who,x,y,angle:angle+(r.walkers.get(who)?0:Math.PI),id:r.id,centre});
      }
    }
  }
  return {tracks,roads:[...roads.values()]};
}

// Preserve the last actual setting used at four remembered turns. They
// are part of the inked map and have no active target in the final view.
export function keepsakes(order,book) {
  const found=new Map();
  for(let d=1;d<8;d++) for(const w of Object.values(book[d]??{})) {
    for(const p of w.cells) {
      const id=address(p);
      if(!['C2','G3','E7','M5'].includes(id)) continue;
      const t=at(order,id);
      const rot=[0,1,2,3].find(rot=>getTileChannels({...t,rot})[0].ports.every(x=>x===p.in||x===p.out));
      found.set(id,{...t,rot});
    }
  }
  return [...found.values()];
}
