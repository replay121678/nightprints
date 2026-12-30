import {point,clamp} from './streets.js';
import {tooth} from '../flat-board/stock.js';
import {cut} from '../open/prints.js';

export const colors={indigo:'#1d49b8',vermilion:'#db391f',child:'#ad6015',plum:'#8e134c'};
export const gait={
  indigo:{stride:23,size:1},
  vermilion:{stride:18,size:.82},
  child:{stride:14,size:.63}
};

// Measure curvature over one stride on either side. Keep distances in
// the survey's coordinates, never in the moving wet rectangle.
function section(r,d) {
  const [x,y]=point(r,d);
  const a=point(r,d-19),b=point(r,d+19);
  const u=x-a[0],v=y-a[1],i=b[0]-x,j=b[1]-y;
  const turn=clamp(Math.abs(u*j-i*v)/Math.max(1,Math.hypot(u,v)*Math.hypot(i,j)));
  const [l,t]=point(r,d-6),[h,k]=point(r,d+6);
  const angle=Math.atan2(k-t,h-l);
  const radius=9+5*y/r.height+3.5*turn+.38*Math.sin(.13*d)+.22*Math.sin(.38*d);
  return {x,y,d,angle,nx:-Math.sin(angle),ny:Math.cos(angle),radius};
}

const sections=new WeakMap();
function profile(r,a,b) {
  if(!sections.has(r))sections.set(r,[]);
  const cache=sections.get(r);
  const run=[section(r,a)];
  for(let i=Math.floor(a/4)+1;4*i<b;i++)run.push(cache[i]??=section(r,i*4));
  run.push(section(r,b));
  return run;
}

// Print both edges as one closed impression. Rounded ends grow with
// the wet front. The key and the paper edge follow the changing width.
function band(run,shared,shadowHeight) {
  const width=s=>s.radius+(shared?2.5+4.9*clamp(Math.min(s.d-shared.start,shared.end-s.d)/31):0);
  const depth=s=>shadowHeight?1+3*s.y/shadowHeight:0;
  const path=new Path2D();
  function side(s,dir) {
    const r=width(s)*dir;
    path.lineTo(s.x+s.nx*r,s.y+depth(s)+s.ny*r);
  }
  function cap(s,angle) {
    if(shared&&(s.d===shared.start&&s.d>0||s.d===shared.end&&s.d<shared.r?.length))return;
    path.arc(s.x,s.y+depth(s),width(s),angle,angle+Math.PI);
  }
  for(const s of run)side(s,-1);
  cap(run.at(-1),run.at(-1).angle-Math.PI/2);
  for(let i=run.length-1;i>=0;i--)side(run[i],1);
  cap(run[0],run[0].angle+Math.PI/2);
  path.closePath();
  return path;
}

// Space the prints along each person's own track. The inside file on
// a tight bend has less distance to walk. Its heels must not pile up.
const tracks=new WeakMap();
function footfalls(r,who,offset) {
  const {stride}=gait[who];
  if(!tracks.has(r))tracks.set(r,new Map());
  const cache=tracks.get(r),key=who+offset;
  if(cache.has(key))return cache.get(key);
  const feet=[];
  let next=9,last,length=0;
  for(const s of profile(r,0,r.length)) {
    const x=s.x+offset*s.nx,y=s.y+offset*s.ny;
    if(last) {
      const step=Math.hypot(x-last.x,y-last.y);
      while(next<length+step) {
        feet.push(last.d+(s.d-last.d)*(next-length)/step);
        next+=stride;
      }
      length+=step;
    }
    last={x,y,d:s.d};
  }
  cache.set(key,feet);
  return feet;
}

function soles(c,r,a,b,who,offset,dir) {
  const {size}=gait[who],marks=new Path2D();
  for(const [i,d] of footfalls(r,who,offset).entries()) {
    if(d<a)continue;
    if(d>=b)break;
    const [x,y]=point(r,d),[l,t]=point(r,d-6),[h,k]=point(r,d+6);
    const angle=Math.atan2(k-t,h-l),foot=i%2?1:-1;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    const swing=offset+foot*(offset?2.35:4.3)*size;
    const at=(u,v)=>{
      const along=(u-.09*foot*v)*size*dir,across=swing+(v+.09*foot*u)*size*dir;
      return [x+dx*along-dy*across,y+dy*along+dx*across];
    };
    marks.moveTo(...at(-.4,-3.3));
    marks.bezierCurveTo(...at(10,-6),...at(10,5.6),...at(.2,3.4));
    marks.closePath();
    marks.moveTo(...at(-2.4,-3.1));
    marks.bezierCurveTo(...at(-9,-4),...at(-9,4),...at(-2.2,3));
    marks.closePath();
  }
  cut(c,marks,'#fff5d2');
}

// The fibres stay registered to the paper while the front advances.
const stock=new Map();
function pigment(c,color) {
  if(!stock.has(color)) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=512;
    const p=tile.getContext('2d');
    p.fillStyle=color;p.fillRect(0,0,512,512);tooth(p,512,512);
    stock.set(color,c.createPattern(tile,'repeat'));
  }
  return stock.get(color);
}

// The incoming colour occupies the bank it approaches from. Run both
// inks through the join, cutting two long points into the plum between
// the files of feet. An advancing tip still has its round wet end.
function join(c,r,shared,d,dir,lead) {
  const outer=section(r,d-23*dir),origin=section(r,d);
  const side=Math.sign((outer.x-origin.x)*origin.nx+(outer.y-origin.y)*origin.ny)||1;
  const reach=Math.min(28,(shared.end-shared.start)*.45);
  const band=profile(r,Math.max(0,d-(dir>0?19:reach)),Math.min(lead,d+(dir>0?reach:19)));
  for(const who of shared.who) {
    const sign=who===r.walk.who?side:-side;
    const wedge=new Path2D();
    function trace(s,inside) {
      const t=(s.d-d)*dir;
      const k=clamp(t/reach);
      const w=s.radius+2.5+4.9*k;
      const rim=w-3.5*clamp(-t/9)-1.4*k;
      const u=sign*(inside?rim*k*k-.5*(1-k):rim);
      wedge.lineTo(s.x+u*s.nx,s.y+u*s.ny);
    }
    for(const s of band)trace(s,false);
    for(let i=band.length-1;i>=0;i--)trace(band[i],true);
    cut(c,wedge,pigment(c,colors[who]));
  }
}

export function press(c,r,a,b,color,feet,shared) {
  const run=profile(r,a,b);
  const path=band(run,shared);
  cut(c,band(run,shared,r.height),'#1c1429',8);
  cut(c,path,'#251732',7);
  cut(c,path,shared?'#ffdf9e':'#ffedbd',4.7);
  cut(c,path,pigment(c,color));
  const end=Math.min(feet,b);
  if(shared) {
    if(a===shared.start&&a>0)join(c,r,shared,a,1,b);
    if(b===shared.end&&b<r.length)join(c,r,shared,b,-1,shared.lead??r.length);
    // The two owners retain their own stride, even on a return journey.
    for(const [i,who] of shared.who.entries()) {
      const dir=shared.forward||who===r.walk.who?1:-1;
      soles(c,r,a,end,who,i?7.45:-7.45,dir);
    }
  } else soles(c,r,a,end,r.walk.who,0,1);
}
