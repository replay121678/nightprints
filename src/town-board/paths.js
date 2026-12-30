import * as T from 'three';
import { seeded } from '../scene/type-case.js';
import { cut, disk } from '../open/prints.js';
import { clays } from './palette.js';
import { GROUND } from './day.js';

export const inks={indigo:'#143ba2',vermilion:'#e23919',plum:'#892252',child:'#308793'};
export function paint(w,h,fn) {
  const sheet=document.createElement('canvas');
  sheet.width=w; sheet.height=h;
  fn(sheet.getContext('2d'),w,h);
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

const swatches=new Map();
function tread(c,w,h,{bed,shade,lip,fleck}) {
  const rand=seeded(413);
  const g=c.createLinearGradient(0,0,0,h);
  for(const [at,col] of [[0,lip+'00'],[.102,lip],[.146,lip],[.20,shade],[.34,bed],
    [.58,bed],[.78,shade],[.845,lip],[.91,lip],[1,lip+'00']])g.addColorStop(at,col);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  // Short striations in the clay, polished smooth along the centre.
  c.globalCompositeOperation='source-atop';
  for(let i=0;i<900;i++) {
    const x=rand()*w,y=13+rand()*(h-26);
    c.fillStyle=i%5?shade+'50':bed;
    c.fillRect(x,y,1+rand()**5*32,1+rand()*3);
  }
  for(let i=0;i<150;i++) {
    const x=rand()*w,y=i%2?13:83;
    disk(c,x,y+rand()*6-3,rand()*5+1,i%3?lip:fleck,rand()*2+.4);
  }
  // Broken impressions of a few old stones at walking scale, without
  // a bright line of evenly spaced paving or a cut across either end.
  for (let i=0;i<6;i++){
    const x=(.117+i*.151)*w,y=(i%2?29:51)+rand()*3;
    c.save();c.translate(x,y);
    c.scale(.85+rand()*.54,.73+rand()*.54);
    cut(c,'M-27 -1L23 -3 36 3 26 19 -25 20 -33 13Z',shade);
    cut(c,'M-28 1L21 -1 31 5 21 18 -19 16 -26 11Z',bed);
    cut(c,'M-28 1L21 -1 29 5 14 3 -23 5ZM23 9L32 7 24 13Z',lip+'80');
    c.restore();
  }
  const end=c.createLinearGradient(0,0,w,0);
  for(const [k,a] of [[0,.27],[.028,.83],[.086,1],[.914,1],[.972,.83],[1,.27]])
    end.addColorStop(k,`rgba(0,0,0,${a})`);
  c.globalCompositeOperation='destination-in';
  c.fillStyle=end;c.fillRect(0,0,w,h);
}

function footprints(c,w,h,who) {
  const rand=seeded(48);
  c.fillStyle='#fff4cf'; c.fillRect(0,0,w,h);
  c.fillStyle='#e5c48e'; c.fillRect(0,h-2,w,2);
  c.fillStyle=inks[who]; c.fillRect(0,10,w,h-20);
  // The torn fibres at the edge of the impression stop short of the
  // clean knife cut at the edge of the sheet.
  for(let i=0;i<940;i++) {
    const x=rand()*w, y=i%2?9:h-11;
    c.fillStyle=i%4?inks[who]:'#fff2bc';
    c.fillRect(x,y+(rand()-.5)*4,1+rand()*10,1+rand()*2);
  }
  for(let i=0;i<1700;i++) {
    c.fillStyle=i%4?'#fff2ce38':'#161d5150';
    c.fillRect(rand()*w,rand()*h,1+rand()**4*17,1+rand());
  }
  for(let i=0;i<14;i++){
    c.save();c.translate((i+.5)*w/14,h/2);
    c.scale(1.09,i%2===0?1.1:-1.1);c.rotate(.17);
    cut(c,'M-3 5Q7 1 14 5Q21 10 18 18Q15 25 5 24L-3 22ZM-8 6L-8 21-15 21Q-21 15-16 7Z','#fff8da');
    cut(c,'M-23 -29L15 -31 10 -28ZM-19 30L1 28 26 30Z','#f4de9a99');
    c.restore();
  }
}
function stock(c,w,h,kind) {
  if(kind==='shade'){
    const g=c.createLinearGradient(0,0,0,h);
    for(const [k,a] of [[0,0],[.1,.52],[.24,.89],[.76,.89],[.9,.52],[1,0]])
      g.addColorStop(k,`rgba(17,19,30,${a})`);
    c.fillStyle=g;c.fillRect(0,0,w,h);
  } else if(kind==='edge'){
    c.fillStyle='#a57347';c.fillRect(0,0,w,h);
  } else if(clays[kind])tread(c,w,h,clays[kind]);
  else footprints(c,w,h,kind);
}

// Strip from a centre line with distance-based UVs. The deck and the
// underpass share x/y but never share vertices or a depth.
export function strip(points,kind,width,lift=0) {
  if(!swatches.has(kind)) {
    const map=paint(clays[kind]?352:1024,96,(c,w,h)=>stock(c,w,h,kind));
    map.wrapS=T.RepeatWrapping;
    const shade=kind==='shade',soft=!!clays[kind]||shade;
    swatches.set(kind,new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:!!inks[kind],alphaTest:soft?.002:.38,
      transparent:soft,depthWrite:!soft,forceSinglePass:true}));
  }
  const pos=[],uv=[],index=[];
  let distance=0;
  points.forEach(({x,y,h},i)=>{
    const a=points[i-1]??points[i], b=points[i+1]??points[i];
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    distance+=Math.hypot(x-a.x,y-a.y,h-a.h);
    const r=width*.5*(1+(clays[kind]?.045:.005)*Math.sin(32*distance));
    for(const side of [-1,1]) {
      pos.push(x-side*Math.sin(angle)*r,GROUND+h+lift,y+side*Math.cos(angle)*r);
      uv.push(clays[kind]?i/(points.length-1):distance/3.25,(1-side)/2);
    }
    const j=i*2;
    if(i)index.push(j-2,j-1,j,j,j-1,j+1);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(inks[kind])geo.setAttribute('color',new T.BufferAttribute(new Float32Array(pos.length).fill(1),3));
  geo.setIndex(index);
  const road=new T.Mesh(geo,swatches.get(kind));
  if(clays[kind])road.renderOrder=-2;
  return road;
}

// The impression, thickness of the paper and its cast shadow follow
// the same arc-length parameter, even during a partial or failed pour.
export function impression(line,ink,width,lift) {
  const top=strip(line,ink,width,lift);
  const edge=strip(line,'edge',width,lift-.019);
  const shadow=strip(line,'shade',width+.136,.026);
  shadow.position.set(.014,0,.035);
  top.add(edge,shadow);
  return top;
}

const plane=new T.PlaneGeometry();
export function flat(material,x,y,h,w,depth=w) {
  const m=new T.Mesh(plane,material);
  m.rotation.x=-Math.PI/2;
  m.position.set(x,h,y);
  m.scale.set(w,depth,1);
  return m;
}
let plum;
export function stain({x,y},large) {
  if (!plum) {
    const map=paint(352,352,c=>{
      c.scale(1.6,1.6);
      const rand=seeded(37);
      disk(c,110,110,89,'#ffebc6');
      disk(c,110,110,83,inks.plum);
      for(let i=0;i<720;i++) {
        const a=i*.73,r=rand()*84;
        disk(c,110+Math.cos(a)*r,110+Math.sin(a)*r,rand()*2.4,
          i%5?'#c9434b5c':'#51206b84',rand()*1.7);
      }
      // A pair in each direction. Leave the centre open where the
      // perpendicular runs of ink have overprinted one another.
      for(const [x,y,a,col] of [[89,63,.09,'#fff5cc'],[130,150,-.08,'#fff5cc'],
        [65,127,Math.PI/2+.08,'#ffc884'],[155,93,Math.PI/2-.09,'#ffc884']]) {
        c.save();c.translate(x,y);c.rotate(a+Math.PI);c.scale(1.28,1.18);
        cut(c,'M-3 4Q-14 -1 -10 -15Q-7 -25 3 -24L10 -14 8 5ZM-6 9L8 10 7 18 0 22-7 17Z',col);
        c.restore();
      }
    });
    plum=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.015});
  }
  return flat(plum,x,y,GROUND+.139,large?.888:.62);
}

// A pair of shallow scratches in the bare clay after a piece subsides.
let keyline;
export function outline(x,y) {
  if(!keyline){
    const map=paint(256,256,c=>{
      const p='M27 44Q53 12 127 12Q213 11 238 56Q248 93 245 162Q243 219 200 236Q161 250 87 242Q16 234 12 170Q4 85 27 44Z';
      c.translate(0,3);
      cut(c,p,'#ffebbc74',2.5);
      c.translate(0,-3);
      cut(c,p,'#282d3790',3.3);
    });
    keyline=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.56});
  }
  return flat(keyline,x,y,.002,1.004);
}

const spots=new Map();
export function halo(x,y,h,w,depth,color='#132528',strength=.65,add=false) {
  const key=[color,strength,add].join();
  if(!spots.has(key)) {
    const map=paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,color); g.addColorStop(.38,color+'99');g.addColorStop(1,color+'00');
      disk(c,64,64,64,g);
    });
    spots.set(key,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:strength,
      blending:add?T.AdditiveBlending:T.NormalBlending}));
  }
  return flat(spots.get(key),x,y,h,w,depth);
}
