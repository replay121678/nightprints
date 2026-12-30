import { road, ink } from '../open/prints.js';
import { seeded } from '../scene/type-case.js';

export class MissingCanvas extends Error {}
export function drawingContext(canvas,options) {
  const c=canvas.getContext('2d',options);
  if(!c) {
    canvas.width=0;
    throw new MissingCanvas('Cannot allocate a drawing buffer');
  }
  return c;
}

// Three scales of smooth variation, with periodic boundaries so the tooth
// of a small block of handmade stock can repeat across a large map.
export function mottling(seed) {
  const rand=seeded(seed);
  const samples=Float32Array.from({length:256*256},()=>rand()-.5);
  const at=(u,v)=>samples[(u&255)+256*(v&255)];
  const smooth=x=>x*x*(3-2*x);
  function octave(x,y,n) {
    const u=Math.floor(x),v=Math.floor(y),a=smooth(x-u),b=smooth(y-v);
    const row=j=>at(u&n,j&n)*(1-a)+at((u+1)&n,j&n)*a;
    return row(v)*(1-b)+row(v+1)*b;
  }
  return (x,y)=>octave(x*8,y*8,7)+.57*octave(x*32,y*32,31)+.32*octave(x*128,y*128,127);
}

let stock;
export function clearStock() {
  if(stock)stock.width=0;
  stock=null;
  for(const s of swatches.values())s.width=0;
  swatches.clear();
  patterns=new WeakMap();
}
export function tooth(c,w,h) {
  if(!stock) {
    const n=512,rand=seeded(531),soft=mottling(1923);
    stock=document.createElement('canvas');
    stock.width=stock.height=n;
    const f=stock.getContext('2d');
    const imprint=f.createImageData(n,n);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      const i=(y*n+x)*4;
      const ink=soft(x/n,y/n)*.7+rand()+rand()-.99;
      const speck=rand()>.998;
      const d=imprint.data;
      d[i]=ink<0?115:255;d[i+1]=ink<0?71:253;d[i+2]=ink<0?33:236;
      d[i+3]=speck?110:Math.abs(ink)*(ink<0?24:37);
    }
    f.putImageData(imprint,0,0);
    for(let i=0;i<1850;i++) {
      const x=n*rand(),y=n*rand(),a=rand()*Math.PI;
      const u=Math.sin(a),v=Math.cos(a),s=2+rand()**4*15;
      f.strokeStyle=i%3?'#fffcee66':'#83562633';
      f.lineWidth=.3+rand()*.72;
      f.beginPath(); f.moveTo(x,y);
      f.quadraticCurveTo(x+u*s*.6-v,y+v*s*.55+u,x+u*s,y+v*s);
      f.stroke();
    }
  }
  c.fillStyle=c.createPattern(stock,'repeat');
  c.fillRect(0,0,w,h);
}

const edges={[ink.plum]:'#571837',[ink.child]:'#125663',[ink.indigo]:'#0d2659',[ink.vermilion]:'#93281a'};
// Keep the tooth on moving ink without compositing another transparent
// layer the size of the whole screen on every frame.
const swatches=new Map();
let patterns=new WeakMap();
function pigment(c,color) {
  if(!patterns.has(c)) patterns.set(c,new Map());
  const palette=patterns.get(c);
  if(palette.has(color)) return palette.get(color);
  if(!swatches.has(color)) {
    const swatch=document.createElement('canvas');
    swatch.width=swatch.height=512;
    const paint=swatch.getContext('2d');
    paint.fillStyle=color;paint.fillRect(0,0,512,512);
    paint.scale(1/1.52,1/1.52);
    tooth(paint,780,780);
    swatches.set(color,swatch);
  }
  const pattern=c.createPattern(swatches.get(color),'repeat');
  palette.set(color,pattern);
  return pattern;
}
// Ink pools at the shoulders of the cut. Print the dark edge first and
// leave the little white heel and sole cuts open on the second pass.
export function inkRoad(c,points,color,width,offset=0,steps=true) {
  road(c,points,edges[color]??color,width+2.15,0,false);
  road(c,points,pigment(c,color),width-.6,offset,steps);
}
