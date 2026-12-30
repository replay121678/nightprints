import { begin } from '../town/days.js';
import { district,moons } from './quarter.js';
import { evening,lanes } from './evening.js';
import { scenery } from './paper.js';
import { strips,walls } from './strips.js';
import { journey,view } from './streets.js';
import { seeded } from '../scene/type-case.js';

// Give the existing ridge a little more sky. No order, cast or target marks
// on the title plate. The playing sheet underneath is already dry on input.
export function dusk(canvas,fired,count,height=innerHeight) {
  const v=view(height>innerWidth*1.13),s=begin(1);
  const d=district(s,v);
  d.moons=moons(count,Array.from({length:count},(_,i)=>i+1),v.width,v.horizon);
  d.badges=[];
  for(const b of d.lots) {b.lit=b.shop||b.name==='lantern';b.quiet=!b.lit;}
  const density=Math.min(2,devicePixelRatio,2400/Math.max(innerWidth,height));
  const w=canvas.width=Math.round(innerWidth*density),h=canvas.height=Math.round(height*density);
  const c=canvas.getContext('2d');
  const top=Math.round(h*.16);
  c.setTransform(w/v.width,0,0,(h-top)/v.height,0,top);
  evening(c,v,d);
  const j=journey(s,d.map);
  c.globalAlpha=.76;
  lanes(c,d);
  c.globalAlpha=1;
  strips(c,d,s,j,{rest:true});
  scenery(c,d);
  d.print=d.atlas=true; // the whole town in jade, no wall locked yet
  d.hinges=new Set(d.map.walls.map(t=>t.id));
  walls(c,d,fired,j);
  c.resetTransform();
  const g=c.createLinearGradient(0,0,0,top+h*.02);
  g.addColorStop(0,'#09142a');g.addColorStop(.78,'#112641');
  g.addColorStop(.9,'#10233e');g.addColorStop(1,'#10233e00');
  c.fillStyle=g;
  c.fillRect(0,0,w,top+h*.02);
  const rand=seeded(24);
  for(let i=0;i<460;i++) {
    const x=rand()*w,y=rand()*top,r=rand()**4;
    c.fillStyle=i%7?'#ffeaa33d':'#fff2ce85';
    c.fillRect(x,y,(1+1.4*r)*density,(1+r)*density);
  }
}

export function moon(face,n,printed,current) {
  const c=face.getContext('2d');
  c.clearRect(0,0,100,100);
  c.fillStyle=printed?'#192940':'#e9c897';
  c.strokeStyle=current?'#96371f':'#79512e';
  c.lineWidth=current?5:2;
  c.beginPath();c.arc(50,50,46,0,Math.PI*2);c.fill();c.stroke();
  c.save();
  c.clip();
  const random=seeded(n*971);
  for(let i=0;i<60;i++) {
    c.fillStyle=printed?'#ffeac076':'#92552c5e';
    c.fillRect(random()*100,random()*100,random()*2,1.4);
  }
  c.fillStyle=printed?'#ffe4a4':'#88311f';
  c.beginPath();c.arc(50,50,35,-Math.PI/2,Math.PI/2);
  for(let k=0;k<=48;k++) {
    const t=k*Math.PI/48;
    c.lineTo(50+35*(1-n/4)*Math.sin(t),50+35*Math.cos(t));
  }
  c.fill();
  // A low ridge and two slivers of cloud, cut in the paper of the seal.
  c.fillStyle=printed?'#bd8055':'#69382a';
  c.fill(new Path2D('M0 79L20 65 29 71 47 58 62 74 80 65 100 83V100H0Z'));
  c.fillStyle=printed?'#ffdea0':'#e9c897';
  c.fill(new Path2D('M36 69L47 58 56 68 44 64ZM6 46L26 44 49 46 28 47ZM48 55L77 53 98 54 79 56Z'));
  c.fillStyle=printed?'#192940':'#88311f';
  c.fill(new Path2D('M0 85L23 75 36 81 53 72 66 76 79 71 100 83V100H0Z'));
  c.restore();
}

export function keep(scene,title,shop,lang,dialog) {
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d');
  const w=sheet.width=scene.width,h=scene.height,foot=Math.round(w*.125);
  sheet.height=h+foot;
  c.drawImage(scene,0,0);
  c.fillStyle='#101c31';c.fillRect(0,h,w,foot);
  c.fillStyle='#e1ae68';c.fillRect(w*.05,h+foot*.08,w*.9,Math.max(1,w/700));
  c.textAlign='center';c.textBaseline='middle';
  const font=lang==='en'?'Fell':'"Song Myung"';
  c.font=w*.046+'px '+font;c.fillStyle='#ffefca';c.fillText(title,w/2,h+foot*.42,w*.93);
  c.font=w*.025+'px '+font;c.fillStyle='#ffcc87';c.fillText(shop,w/2,h+foot*.8);
  const image=dialog.querySelector('img');
  image.alt=title+' · '+shop;
  image.src=sheet.toDataURL('image/png');
  sheet.width=0;
  // A frame cannot reliably ask its parent about the downloads sandbox.
  // iOS in-app WKWebViews (Instagram, KakaoTalk, X) also expose a.download yet
  // ignore it. Always leave a real image for a long press, and never risk a
  // top-frame data: navigation in an iOS WebView or a browser ignoring download.
  dialog.showModal();
  const ua=navigator.userAgent;
  const iosWebView=/iPhone|iPad|iPod/.test(ua)&&!/Safari\/|CriOS|FxiOS|EdgiOS/.test(ua);
  if(window===window.top&&!iosWebView&&'download' in HTMLAnchorElement.prototype) {
    const link=document.createElement('a');
    link.href=image.src;link.download=shop+' - '+title+'.png';
    link.target='_blank';link.rel='noopener';
    link.click();
  }
}
