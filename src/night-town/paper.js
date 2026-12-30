import {cut,draw,disk,sign,motif,grass} from '../open/prints.js';
import {tooth,drawingContext} from '../flat-board/stock.js';
import {portrait} from '../flat-board/portraits.js';
import {pictures} from '../quarter-board/stories.js';
import {block} from '../town-board/paper.js';

import {storySize as sizes} from './quarter.js';
import {halo,wear,nightInks} from './gouge.js';
import {plane} from './sheets.js';
const cream='#ffefca',soot='#101e31';
export function pool(c,x,y,w,h,col,amount=1) {
  draw(c,x,y,w,h,()=>{
    c.globalAlpha*=amount;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(.36,col+'bc');
    g.addColorStop(.73,col+'41');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
  });
}

// One workshop, one shape of roof, shutters and lattice. All lights are
// on the paper itself, with a second pool along the ground at the hinge.
const rows={
  mill:[3,35,2,17,'#705444'],new:[4,39,15,4,'#614041'],kiln:[2,29,0,8,'#4c4664']
};
function frontage(c,{name,lit}) {
  const [panes,width,rake,eave,roof]=rows[name];
  const wall=lit?'#cc8654':'#797989',beam=lit?'#472833':soot;
  cut(c,'M9 93V41H91L90 95Z',beam);
  cut(c,'M13 52L87 50 85 86 15 88Z',wall);
  cut(c,'M4 94L94 92 99 98 0 98Z',soot);
  for(let i=0;i<panes;i++) {
    const step=72/panes;
    draw(c,15+i*step,52,step/31,1,()=>{
      cut(c,'M0 0H28V40H0Z',beam);
      cut(c,'M3 3L25 2 26 31 3 33Z',lit?'#ffae46':'#202b43');
      cut(c,'M4 4H24L5 28Z',lit?'#ffec92':'#4a5971');
      cut(c,'M8 2H10V33H8ZM17 2H19V32H17ZM2 11H26V14H2ZM3 23L25 22V24L3 25Z',beam);
    });
  }
  cut(c,'M9 88L90 87 84 90 16 91ZM17 45L17 53 75 52 90 48Z',lit?'#ffdb9b':'#9692a1');
  const left=50-width,right=50+width,top=rake*.48+5;
  const roofline={
    mill:'M2 50L21 4 80 5 97 45 75 53 25 50Z',
    kiln:'M3 46Q18 25 45 19L45 2 59 2 59 14 95 50Z',
    new:'M3 56L18 10 68 3 95 46 77 51 64 38 53 53Z'
  }[name]??'M2 '+(46-eave)+'Q14 45 '+left+' '+top+'L'+right+' '+(top+2)+'Q88 38 98 '+(44-eave)+'L91 49Q51 52 8 51Z';
  cut(c,roofline,soot,4);cut(c,roofline,roof);
  c.save();c.clip(new Path2D(roofline));
  for(let i=-4;i<=4;i++){
    const a=50+i*width*.21;
    cut(c,'M'+a+' '+(top+3)+'q'+(i*.4)+' 21 '+(i*10+50-a)+' '+(38-top)+'l-2 1Z','#d7cca486');
  }
  cut(c,'M4 43Q60 53 95 41L93 44Q49 55 8 47Z',lit?'#ffda94':'#a69899');
  cut(c,'M'+(left-4)+' '+top+'q'+width+' 4 '+(2*width+8)+' 1l-4 4H'+left+'Z',soot);
  c.restore();
  if(name==='mill') {
    disk(c,74,69,24,soot);
    disk(c,74,69,20,wall);
    draw(c,74,69,1,1,()=>{for(let i=0;i<6;i++){c.rotate(Math.PI/6);cut(c,'M-2-21H2V21H-2Z',soot);}});
  }
  if(name==='new') cut(c,'M4 56H62L51 71H2Z','#bf7444');
}

function art(c,lot) {
  const {name,house,shop,story}=lot;
  if(story) {
    const rect=sizes[name];
    draw(c,50,51,100/rect[0],100/rect[1],()=>pictures[name](c));
  } else if(house) frontage(c,lot);
  else if(shop) {
    block(c,name);
    draw(c,-3,57,.21,.49,()=>block(c,'lamp'));
  } else if(name==='gate') {
    cut(c,'M13 46H88V98H66V51H32V98H13Z',soot);
    cut(c,'M17 48H29V93H17ZM69 48H84V93H69Z','#b75131');
    cut(c,'M21 53H25V91H21ZM77 53H81V90H77Z','#ffd083');
    cut(c,'M5 94H95L100 98H0ZM2 27Q20 29 25 4L76 5Q81 28 98 27L90 43H9Z',soot);
    cut(c,'M6 34Q50 47 96 32L91 38Q54 51 8 39ZM22 6L80 7 74 11H25Z','#edc18a');
    for(let i=-3;i<=3;i++) cut(c,'M'+(50+i*7)+' 11l'+(i*4)+' 20','#70849b',2);
    cut(c,'M34 32H66V51H34Z','#82412e');
    cut(c,'M37 34H63V48H37Z','#fac77b',1.6);
    for(const x of [41,55]) cut(c,'M'+x+' 41l4 -4 4 4 -4 4Z','#ffdd92');
    if(lot.lit) draw(c,39,41,.22,.39,()=>block(c,'lamp'));
  } else if(name==='rice') {
    cut(c,'M26 6L77 7 98 84 5 95Z','#273555');
    for(let i=0;i<5;i++) {
      const y=8+i*16,x=26-i*4;
      cut(c,'M'+x+' '+y+'l'+(100-2*x)+' -2 2 10 -'+(105-2*x)+' 3Z',i%2?'#bb8560':'#927272');
      for(let j=0;j<5;j++)grass(c,x+6+j*(90-2*x)/4,y+8,.19+i*.03,soot);
    }
    cut(c,'M20 40L78 37 70 41ZM15 74L80 69 85 72Z','#ffda8c');
  } else if(name==='wall') block(c,'fence');
  else motif(c,name,50,50,94,96,soot);
}

// Map the actual carved block before the cream surround and lamplight.
// Preserve its edge coverage, including the holes in a lattice or jar.
const levels=nightInks.map(hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)));
function extinguish(c,w) {
  const plate=c.getImageData(0,0,w,w),p=plate.data;
  for(let j=0;j<p.length;j+=4)if(p[j+3]) {
    const value=(p[j]+p[j+1]*2+p[j+2])/4;
    const ink=levels[value<58?0:value<136?1:2];
    p[j]=ink[0];p[j+1]=ink[1];p[j+2]=ink[2];
  }
  c.putImageData(plate,0,0);
}

const cache=new Map();
export function clearScenery() {
  for(const f of cache.values())f.width=0;
  cache.clear();
}
function leaf(lot) {
  const id=lot.name+'-'+!!lot.story+'-'+!!lot.lit;
  if(cache.has(id))return cache.get(id);
  const face=document.createElement('canvas');
  const scale=lot.quiet?2:lot.name==='bench'||lot.shop?4:2;
  const w=face.width=face.height=130*scale;
  const c=drawingContext(face,{willReadFrequently:!!lot.quiet});
  c.setTransform(scale,0,0,scale,scale*15,scale*15);
  c.lineJoin=c.lineCap='round';
  art(c,lot);
  c.save();c.globalCompositeOperation='source-atop';wear(c,lot);c.restore();
  if(lot.quiet) {
    extinguish(c,w);
    cache.set(id,face);
    return face;
  }
  const copy=face.cloneNode();
  try {
    const b=drawingContext(copy);
    b.drawImage(face,0,0);
    b.globalCompositeOperation='source-in';
    c.resetTransform();c.globalCompositeOperation='destination-over';
    // Pull the outline from the alpha, including the little holes in a
    // shutter. A single soft brown ply shows under the warm paper edge.
    for(const [y,col] of [[0,cream],[2.4,'#8b4a33']]) {
      b.fillStyle=col;b.fillRect(0,0,w,w);
      for(let j=0;j<12;j++) {
        const s=scale*(lot.story?1.35:1.55);
        c.drawImage(copy,Math.sin(j*Math.PI/6)*s,Math.cos(j*Math.PI/6)*s+scale*y);
      }
    }
  } catch(error) {
    face.width=0;
    throw error;
  } finally {
    copy.width=0;
  }
  c.globalCompositeOperation='source-atop';
  const g=c.createLinearGradient(0,0,w*.28,w);
  g.addColorStop(0,'#ffe4aa25');g.addColorStop(.61,'#f8974907');g.addColorStop(1,'#1d0e285d');
  c.fillStyle=g;c.fillRect(0,0,w,w);
  c.globalAlpha=.36;tooth(c,w,w);
  // The older letter and pine cuts used teal. Reserve celadon for
  // the actual clay and pull these two cuts in ochre and midnight blue.
  if(lot.story&&['letter','steps','pines'].includes(lot.name)) {
    const image=c.getImageData(0,0,w,w),p=image.data;
    for(let i=0;i<p.length;i+=4) {
      if(p[i+1]>p[i]+19&&p[i+1]>p[i+2]-9) {
        const k=p[i+1];
        if(lot.name==='pines') {p[i+1]=k*.78;p[i+2]=k*1.23;}
        else {p[i]=k*1.39;p[i+1]=k*.92;p[i+2]=k*.39;}
      }
    }
    c.putImageData(image,0,0);
  }
  cache.set(id,face);
  return face;
}


export function warm(c,b,town) {
  if(!b.lit) return;
  const {x,y,w,h,shop,story}=b;
  const plum=b.name==='bench'&&story;
  const v=y+h*.4;
  const r=plum?270:shop?259:story?167:141;
  const a=shop?x-b.mirror*w*.36:x, z=plum?y+38:v-9;
  if(plum)pool(c,a,z,r*1.18,r,'#fa3a75',town?.4:.68);
  pool(c,a,z,r*1.1,r*.8,plum?'#ea577c':'#ff9847',plum?.82:town?.45:shop?.67:.53);
  pool(c,a,z,r*.66,r*.44,plum?'#ff9065':'#ffc166',.72);
  halo(c,a,z,r*.87,r*.59,plum);
}

// Soft contact plus a single tapered cast. A compressed bitmap of
// thin slats aliases badly at this angle, especially on the bench.
export function shadow(c,x,y,w,h) {
  pool(c,x+w*.24,y+h*.10,w*.79,h*.235,'#0a0b21',.67);
  pool(c,x+w*.045,y,w*.57,h*.087,'#080b20',.88);
}

function stamp(c,b) {
  const {x,y,w,h,mirror=1}=b;
  const angle=.036*Math.sin(x*1.63);
  c.save();
  c.transform(w*mirror,angle*w*mirror,-angle*.38*h,h,x,y);
  c.drawImage(leaf(b),-.65,-.65,1.30,1.30);
  c.restore();
}

export function relief(c,d) {
  for(const b of d.lots)if(b.quiet)stamp(c,b);
}

export function scenery(c,d) {
  plane(c,d,'doors');
  c.imageSmoothingQuality='high';
  for(const b of d.lots.slice().sort((a,b)=>a.y+a.h/2-b.y-b.h/2)) {
    if(b.quiet)continue;
    const {x,y,w,h,mirror=1}=b;
    if(b.lit&&!b.door)shadow(c,x,y+.47*h,w,b.name==='over'?h*.42:h);
    stamp(c,b);
    if(b.lit&&b.door&&!b.story) {
      c.save();c.globalCompositeOperation='lighter';
      pool(c,x-(b.shop?mirror*w*.28:0),y+h*.18,w*.42,h*.53,'#ff913a',.33);
      c.restore();
    }
  }
  for(const {x,y,who} of d.badges) {
    disk(c,x+1,y+2,22,soot);
    disk(c,x,y,21,cream);
    sign(c,who,x,y,18,who==='child'?'#a8601b':undefined);
  }
}

export function answer(c,b) {
  const x=b.x+(b.shop?-.21*b.w*b.mirror:0),y=b.y+.1*b.h;
  pool(c,x,y,104,86,'#ff9238',.89);
  draw(c,x,y,1.12,1.12,()=>{
    cut(c,'M-21 20V-17H22V19Z',soot,6);
    cut(c,'M-21 20V-17H22V19Z','#ffdb84');
    cut(c,'M-25-23H25L28-17H-26ZM-25 18H26V22H-26ZM-21-16L-33-10V13L-21 18ZM22-16L33-11V12L22 18Z','#482431');
    cut(c,'M-29-9L-24-12V13L-29 10ZM25-11L30-9V10L25 12Z','#e89b4b');
    disk(c,5,-9,5,soot);
    disk(c,0,-1,10,soot);
    cut(c,'M-15 18Q-15 5 0 5Q13 6 15 18Z',soot);
    cut(c,'M-8-2L1-6 7-3Q9 4 0 7Q-7 6-8-2Z',cream);
    for(const u of [-1,1]) {
      disk(c,u*3,0,1.4,soot,2);disk(c,u*10,17,3,cream);
    }
    disk(c,0,4,1.55,'#a43b2d');
  });
}

export function actor(c,f) {
  const {x,y,w,dir,pose,who}=f,feet=y+.49*w;
  if(!f.riding) {
    pool(c,x,y+9,w*.82,w*.82,'#ffb25b',.48);
    shadow(c,x,feet,w,f.pose==='away'||f.pose==='proud'?w*.43:w);
  }
  c.imageSmoothingQuality='high';
  if(who==='child')draw(c,x,y,dir,1,()=>c.drawImage(leaf({name:'letter',story:true,lit:true}),-w*.6,-w*.65,w*1.2,w*1.3));
  else portrait(c,who,x,feet,w,dir,pose);
}
