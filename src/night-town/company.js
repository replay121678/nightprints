import {point,walkingDistance,progress,clamp} from './streets.js';
import {mount} from './imprint.js';

const stills=new WeakMap();
export function bystanders(map,sheet,j) {
  return stills.get(map)(sheet,j);
}

// Search the verge at the actual size of the cutout. Even when the
// walking line doubles back, keep the two silhouettes clear of the hinges.
function overlap(a,b,gap=0) {
  return Math.abs(a.x-b.x)<(a.w+b.w)*.5+gap&&Math.abs(a.y-b.y)<(a.h+b.h)*.5+gap;
}
export function company(d,tags=[]) {
  const {map}=d,{v}=map;
  const box=([x,y],w,h=w)=>({x,y,w,h});
  const fixed=[...map.walls.map(t=>box(v.pin(t.id),103,98)),
    box(v.pin(map.bridge),v.vertical?101:248,v.vertical?248:103)];
  const reserved=[...fixed,...d.lots,...d.badges];
  function clear(b) {
    return b.x>b.w/2+4&&b.x<v.width-b.w/2-4&&b.y>v.horizon+b.h/2-4&&b.y<v.height-b.h/2-3&&
      fixed.every(a=>!overlap(a,b));
  }
  const space=[];
  const samples=map.lanes.flatMap(l=>l.points.filter((p,i)=>i%3===0));
  for(let x=52;x<v.width-45;x+=8)for(let y=v.horizon+47;y<v.height-44;y+=8) {
    const b=box([x,y],97+14*y/v.height);
    if(!clear(b)||reserved.some(a=>overlap(a,b)))continue;
    const road=samples.some(([u,v])=>Math.abs(x-u)<b.w*.46+13&&Math.abs(y-v)<b.w*.48+12);
    const feet=samples.some(([u,v])=>Math.abs(x-u)<33&&Math.abs(y+b.h*.41-v)<25);
    space.push({...b,road,feet});
  }

  function nearest(p,others,rest,previous) {
    let best,cost=Infinity;
    for(const b of space) {
      const reach=(p[0]-b.x)**2+(p[1]-(rest?0:34)-b.y)**2;
      if(reach>cost)continue;
      const travel=previous?(previous.x-b.x)**2+(previous.y-b.y)**2:0;
      const score=reach+(b.road?(rest?27500:5800):0)+(b.feet?13900:0)+.27*Math.min(travel,64000);
      if(score>cost||others.some(a=>overlap(a,b,3))||rest&&tags.some(a=>overlap(a,b)))continue;
      best=b;cost=score;
    }
    return best;
  }
  function arrange(sheet,j,f,previous=[]) {
    if(d.print)return [];
    const players=[];
    const moving=[];
    for(const {who,from} of sheet.order.walkers) {
      const r=j.routes.find(r=>r.walk.who===who);
      const blue=who==='indigo';
      let pose=blue?(d.n===4?'bench':'bridge'):'peek',dir=blue?1:-1;
      let target;
      if(!r) {
        const [x,y]=v.pin(from);
        if(blue) {
          players.push({...box(v.vertical?[x+151,y+49]:[x+104,y-101],98),who,dir,pose});
          continue;
        }
        target=v.vertical?[x+134,y-58]:[x-128,y-93];
        if(who==='child') target=v.vertical?[x-35,y-123]:[x-122,y+3];
      } else if(f.rest||r!==j.moving&&!j.pause||f.arrived) {
        target=point(r,r.length);
        pose=r.walk.end.kind==='home'?'still':'wet';
        dir*=-1;
      } else {
        moving.push(r);continue;
      }
      const b=nearest(target,players,true);
      players.push({...b,who,dir,pose});
    }
    for(const r of moving) {
      const who=r.walk.who;
      const distance=walkingDistance(j,r,f),target=point(r,distance);
      let dir=point(r,distance+10)[0]<point(r,distance-10)[0]?-1:1;
      let pose=['swing','still','stride','still'][Math.floor(distance/43)%4];
      let b;
      if(j.apart&&Math.abs(f.d-j.pause)<55) {
        const [x,y]=v.pin(map.bridge);
        const pos=v.vertical?(r.deck?[x+107,y-77]:[x-109,y+80]):r.deck?[x-89,y-104]:[x+179,y-75];
        b=box(pos,v.vertical?98:101);
        dir=r.deck?-1:1;
        pose=f.wait>.24&&f.wait<.85?'proud':'away';
      } else if(f.passing&&j.together) {
        const bench=d.lots.find(l=>l.name==='bench');
        const pos=v.vertical?[bench.x,bench.y-105]:[bench.x-55,bench.y];
        return [{...nearest(pos,[],false),who:'plum',dir:1,pose:f.wait>.4?'together':'shy'}];
      }
      if(!b||!clear(b))b=nearest(target,players,false,previous.find(a=>a.who===who));
      players.push({...b,who,dir,pose});
    }
    return players;
  }
  // Keep one short sequence of poses per walk. Between clear, adjacent
  // poses walk continuously. When a house or a wall hides the middle
  // of a stride, let the paper figure disappear and re-emerge on its
  // new verge, never sweep a full umbrella across the obstacle.
  const sequences=new WeakMap();
  // A spectator is part of the stationary picture for this walk. The
  // bridge and the bench reprise both travellers, so neither stays put.
  const stays=(j,a)=>!j.pause&&a.who!==j.moving.walk.who;
  stills.set(map,(sheet,j)=>arrange(sheet,j,progress(j,0)).filter(a=>stays(j,a)));
  const beat=96;
  function visibleBetween(a,b) {
    if(Math.hypot(b.x-a.x,b.y-a.y)>127)return false;
    const envelope={x:(a.x+b.x)/2,y:(a.y+b.y)/2,
      w:Math.max(a.w,b.w)+Math.abs(b.x-a.x),h:Math.max(a.h,b.h)+Math.abs(b.y-a.y)};
    return fixed.every(q=>!overlap(q,envelope));
  }
  function figures(sheet,j,f) {
    if(f.rest||!j.moving)return arrange(sheet,j,f);
    let poses=sequences.get(j);
    if(!poses) {poses=[];sequences.set(j,poses);}
    const i=Math.floor(f.time/beat);
    while(poses.length<=i+1) {
      const sample=progress(j,poses.length*beat);
      poses.push(arrange(sheet,j,sample,poses.at(-1)));
    }
    const u=f.time/beat-i,left=u<.5,primary=poses[left?i:i+1];
    const riding=mount(j,f);
    return primary.filter(a=>!stays(j,a)&&(!riding||a.who!==j.moving.walk.who)).map(a=>{
      const b=poses[left?i+1:i].find(q=>q.who===a.who),k=left?u:1-u;
      if(!b||!visibleBetween(a,b))return {...a,opacity:clamp(1-2.25*k)};
      const x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k,w=a.w+(b.w-a.w)*k;
      return {...a,x,y,w,h:w};
    });
  }
  return {figures,clear};
}
