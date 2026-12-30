import {cut,draw,disk,ripples} from '../open/prints.js';
import {press,colors} from './pressure.js';
import {plum} from '../flat-board/portraits.js';
import {wallLight,wallAngle,dryPortions,ferryPose,mount} from './imprint.js';
import {point,line,lift,halfSpan} from './streets.js';
import {pool,actor} from './paper.js';
import {ceramic} from './kiln.js';
import {plane,prepareWalk,wetPatch} from './sheets.js';
import {bystanders} from './company.js';

export {colors};
const cream='#fff3ce';
export function walls(c,d,kiln,j,active,hover) {
  plane(c,d,'jade');
  const v=d.map.v;
  c.imageSmoothingQuality='high';
  for(const t of d.map.walls) {
    const [x,y]=v.pin(t.id);
    const moving=t.id===active?.id;
    const angle=wallAngle(t,v)+(moving?active.angle:0);
    if(d.print&&!d.hinges.has(t.id))continue;
    const changed=d.print&&wallLight(t,j);
    const selected=hover===t.id&&!active&&!d.print;
    const w=(v.vertical?(d.print?110:132):104)*(1+(y/v.height-.5)*.13);
    c.save();c.translate(x,y);
    if(selected||changed) pool(c,0,-6,87,73,'#ffe09c',selected?.56:.4);
    const a=angle*Math.PI/180,dx=w*.461*Math.cos(a),dy=-w*.373*Math.sin(a);
    c.save();c.translate(7,7);c.rotate(Math.atan2(dy,dx));
    pool(c,0,0,w*.67,29,'#08081a',.93);
    c.lineCap='round';cut(c,line([[-w*.41,0],[w*.41,0]]),'#0a0c2199',18);
    c.restore();
    const bob=moving?Math.sin(active.t*Math.PI)*6:0;
    c.translate(0,-bob);
    // Grey stays grey on the printed sheet. Only the whole town knows no locks.
    const locked=t.locked&&!d.atlas;
    kiln.draw(c,angle,w,locked);
    if(locked) {
      for(const side of [-1,1]) {
        c.save();c.translate(side*dx*.77,side*dy*.77-9);c.rotate(Math.atan2(dy,dx));
        cut(c,'M-5-8H5V9H-5Z','#15182e');
        cut(c,'M-3-6H3V6H-3Z','#95919c');
        cut(c,'M-2-4L2 2M2-4L-2 2','#1b1931',1.9);
        c.restore();
      }
    }
    if(!d.print&&!t.locked&&!moving&&!active?.who&&(selected||d.n===1)) {
      c.save();c.scale(w/122,w/122);
      if(dx*dy<0)c.rotate(Math.PI/2);
      for(let i=0;i<2;i++) {
        c.rotate(Math.PI);
        const mark='M-8-47Q14-53 32-40L32-47 44-32 24-34 30-37Q16-49-8-47Z';
        cut(c,mark,'#2c1a27',3);cut(c,mark,'#ffe1a1');
      }
      c.restore();
    }
    if(changed||selected) {
      const p=line([[-dx,-dy-.165*w],[dx,dy-.165*w]]);
      cut(c,p,'#262135',4);cut(c,p,'#ffedb9',2);
    }
    c.restore();
  }
}

export function bridge(c,d,rails) {
  if(!d.bridgeUsed)return;
  const {v,bridge}=d.map;
  const [x,y]=v.pin(bridge);
  c.save();c.translate(x,y);
  if(v.vertical)c.transform(0,.918,-.94,0,0,0);
  const path=line(Array.from({length:69},(_,i)=>{
    const u=(i-34)*halfSpan/34;
    return [u,-lift(u)];
  }));
  c.lineCap='round';c.lineJoin='round';
  const w=246;
  if(!rails) {
    pool(c,8,11,156,57,'#080b20',.89);
    for(const side of [-1,1])pool(c,side*85+6,26,58,27,'#09091b',.92);
    const shade=c.createLinearGradient(0,8,0,40);
    shade.addColorStop(0,'#05051bec');shade.addColorStop(.40,'#08091b71');shade.addColorStop(1,'#08091b00');
    cut(c,'M-52 0H52L51 40H-51Z',shade);
    ceramic(c,'body',w,0,v.vertical);
    if(!d.print) {
      cut(c,path,'#17162a',19);cut(c,path,'#dca35a',17);
      cut(c,path,'#17162a',12);cut(c,path,'#f2c88a',5.8);
    }
  } else ceramic(c,'rail',w,0,v.vertical);
  c.restore();
}

function strip(c,r,a,b,color,feet,shared) {
  for(const [from,to] of dryPortions(r,a,b)) {
    if(to-from>.1)press(c,r,from,to,color,feet,shared);
  }
}

function boat(c,d,j,f) {
  const {here:[x,y],angle,roll,sailing}=ferryPose(d,j,f);
  const w=96,dx=w*Math.cos(angle),dy=w*.81*Math.sin(angle);
  draw(c,x,y,1,1,()=>{
    const a=dx*.404-dy*.085,b=dy*.404+dx*.06;
    ripples(c,0,7,1.09,'#f6dfb4');
    c.save();c.rotate(Math.atan2(dy,dx));pool(c,5,7,65,31,'#050926',.96);c.restore();
    pool(c,a,b+6,40,27,'#ffb438',.83);
    for(let i=0;i<5;i++)disk(c,a+Math.sin(i*5)*4,b+4+i*4,9-i,'#ffd271db',1.3);
    c.translate(0,roll*1.8);c.rotate(roll*.047);
    pool(c,a,b-28,26,26,'#ffb44a',.48);
    ceramic(c,'boat',w,angle);
    if(sailing) {
      const size=64,u=dx*.075-Math.abs(dy)*.095,v=dy*.075+Math.abs(dx)*.16;
      c.save();c.beginPath();c.rect(u-size,v-size*1.08,size*2,size*1.05);c.clip();
      actor(c,{x:u,y:v-size*.49,w:size,dir:dx<0?-1:1,who:j.moving.walk.who,pose:'still',riding:true});
      c.restore();
    }
    cut(c,line([[a,b-9],[a,b-36]]),'#271929',3.7);
    disk(c,a,b-29,8,'#441c24',10);disk(c,a,b-29,6.6,'#ed6c30',8);
    disk(c,a-1,b-30,4.4,'#ffef9a',6.1);
    disk(c,a-2,b-32,2.8,'#fffdda');
  });
}
export function strips(c,d,sheet,j,f) {
  if(!d.bridgeUsed&&j.routes.some(r=>r.find(d.map.bridge)))d={...d,bridgeUsed:true};
  c.lineJoin=c.lineCap='round';
  const lead=r=>r===j.moving&&!f.rest?f.lead:r.length;
  const feet=r=>r===j.moving&&!f.rest?f.d:r.length;
  const print=(c,r,a=0,b=r.length)=>{
    if(lead(r)<=a)return;
    c.save();
    const ink=f.rest&&r.walk===sheet.wet?'#664353':colors[r.walk.who];
    strip(c,r,a,Math.min(lead(r),b),ink,feet(r));
    c.restore();
  };
  function joint(c,s,from=0) {
    const {r,start,end}=s;
    if(lead(r)<=start)return;
    strip(c,r,Math.max(start,from),Math.min(lead(r),end),colors.plum,feet(r),{...s,lead:lead(r)});
    if(j.together) {
      const mid=r.find(j.landmark).mid;
      if(lead(r)>=mid) {
        const [x,y]=point(r,mid);
        disk(c,x,y,21,cream);disk(c,x,y,19,colors.plum);plum(c,x,y,1.72,cream);
      }
    }
  }
  const r=j.moving;
  const ferry=(ctx)=>boat(ctx,{...d,boat:sheet.boat},j,f);
  function crossing(ctx) {
    bridge(ctx,d,false);
    const [x,y]=d.map.v.pin(d.map.bridge);
    ctx.save();ctx.beginPath();
    // Wider than the shade of the bridge, or its edge cuts the wet ink.
    if(d.map.v.vertical)ctx.rect(x-94,y-168,178,336);
    else ctx.rect(x-168,y-81,336,157);
    ctx.clip();
    for(const route of j.routes)if(route.deck)print(ctx,route,route.deck.mid-174,route.deck.mid+174);
    ctx.restore();
  }
  if(f.rest) {
    for(const path of j.routes)print(c,path);
    crossing(c);
    for(const s of j.shared)joint(c,s);
    bridge(c,d,true);
    if(sheet.boat&&d.pondUsed)ferry(c);
    return;
  }
  const front=prepareWalk(c,d,j,(ground,over)=>{
    for(const path of j.routes)if(path!==r)print(ground,path);
    for(const s of j.shared)if(s.r!==r)joint(ground,s);
    if(r.deck)bridge(ground,d,false);
    else crossing(over);
    bridge(over,d,true);
    if(sheet.boat&&!r.water)ferry(over);
  },ctx=>{
    for(const person of bystanders(d.map,sheet,j))actor(ctx,person);
  });
  const {from,rect}=wetPatch(c,d,r,f);
  print(c,r,from);
  for(const s of j.shared)if(s.r===r)joint(c,s,from);
  if(f.lead<r.length&&(!r.water||f.lead<r.water.start||f.lead>r.water.end)) {
    const [x,y]=point(r,f.lead);
    disk(c,x,y,15,colors[r.walk.who]);disk(c,x-5,y-6,4,cream);
    for(let i=1;i<12;i++)disk(c,x+Math.sin(i*2.4)*24,y+Math.cos(i*2.4)*24,1+i%3,colors[r.walk.who]);
  }
  if(mount(j,f)==='deck') {
    const [x,y]=point(r,f.d),w=78;
    actor(c,{x,y:y-w*.49,w,dir:point(r,f.d+9)[0]<x?-1:1,who:r.walk.who,pose:'stride',riding:true});
  }
  if(r.water)ferry(c);
  c.save();c.resetTransform();c.drawImage(front,...rect,...rect);c.restore();
}
