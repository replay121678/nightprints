import {cut,draw,disk,grass,ripples} from '../open/prints.js';
import {seeded} from '../scene/type-case.js';
import {wash} from '../town-board/landscape.js';
import {tooth} from '../flat-board/stock.js';
import {warm,pool,shadow,relief} from './paper.js';
import {stock,plane} from './sheets.js';
import {corner,line,point} from './streets.js';
import {getTileChannels} from '../puzzle/graph.js';
import {dryClay} from './kiln.js';
import {wallAngle} from './imprint.js';
import {contour,knives,edge,valley,nightInks} from './gouge.js';

function sky(c,v,d) {
  const {width:w,horizon:h}=v,rng=seeded(713);
  c.fillStyle=wash(c,0,h,['#0f223e','#314b6a','#b57978','#efa368','#313855']);
  c.fillRect(0,0,w,h);
  contour(c,x=>h*.12+3*Math.sin(x*.008),w,160,215,13,5,'#f6bd743a','#17213956');
  for(let i=0;i<45;i++) draw(c,rng()*w,h*rng()*.75,.25+rng()*1.7,.25+rng()*.65,()=>{
    cut(c,'M-101 3L-18 0 -14 -3 84 1 31 2 2 5Z','#f6cf8b48');
  });
  for(let i=0;i<130;i++) disk(c,rng()*w,rng()*h*.49,rng()**3*1.5+.15,'#ffe7a962');
  for(const {x,y,current,phase} of d.moons) {
    const r=h*(current?.237:.093);
    if(current) pool(c,x,y,3*r,2.6*r,'#ffbd56',.44);
    const p=new Path2D();
    for(let i=0;i<=23;i++) {
      const a=Math.PI*i/23;
      p.lineTo(x+(r+.47*Math.cos(i*4))*Math.sin(a),y-r*Math.cos(a));
    }
    for(let i=0;i<=44;i++) {
      const a=Math.PI*i/44;
      p.lineTo(x+r*(1-2*phase)*Math.sin(a),y+r*Math.cos(a));
    }
    if(current) {
      c.save();c.translate(1.8,1.3);cut(c,p,'#e27642');c.restore();
    }
    cut(c,p,current?'#fff0b6':'#fff4c6ca');
  }
  for(let j=0;j<3;j++) {
    for(let x=-60;x<w+110;x+=98+rng()*167) {
      const y=h*(.5+rng()*.19+j*.116);
      draw(c,x,y,1.14+rng(),(h-y)/75,()=>{
        cut(c,'M-162 80L-74 56 -59 52 -30 21 -16 18 -3 0 6 -2 20 14 31 13 73 51 91 53 174 88 175 120 -153 120Z',['#816576','#415574','#263950'][j]);
        cut(c,'M-72 57L-31 21 -14 20 4 -2 -7 22 -12 14 -20 35 -26 30ZM10 9L31 14 53 38 36 32 23 20Z',['#d89a80','#927d81','#5d6373'][j]);
        cut(c,'M-33 53L-16 34 -19 44 -9 37ZM-9 27L2 3 -3 22Z','#ffdfb26a');
        const {pull,print,rand}=knives(Math.round(x*534));
        for(let i=0;i<12;i++) {
          const side=i%2?1:-1,u=rand()*57,z=12+u*.83+rand()*15;
          pull(side*u,z,side*(u+rand()*29+8),z+17,1+rand()*2,side*1.4,
            side>0?'#ffc89068':'#1219366b');
        }
        print(c);
      });
    }
    for(let i=0;i<28;i++) disk(c,rng()*w,(.72+.107*j+rng()*.1)*h,rng()*153,'#f5b97527',1+rng()*1.4);
  }
  for(let i=0;i<155;i++) {
    const x=rng()*w;
    draw(c,x,h,1,1,()=>{
      const s=rng()**3*19;
      cut(c,'M-12 0L-3 -5 0 -'+(6+s)+' 2 -6 9 0Z','#152740');
    });
  }
}

function pond(c,v,d) {
  const rng=seeded(431),track=d.map.ferry;
  const [x,y]=v.pin(track.ids[1]);
  draw(c,x,y,v.vertical?.94:1,v.vertical?.918:1,()=>{
    if(v.vertical)c.rotate(Math.PI/2);
    const p='M-130 0L-116-17 -97-29 -69-38 -53-39 -27-48 19-56 54-52 51-50 82-44 119-29 105-22 133-11 142 0 136 12 117 24 76 33 58 36 15 49 -37 54 -68 51 -94 32 -105 24Z';
    const sun=d.atlas||d.pondUsed;
    cut(c,p,'#181a32',11);cut(c,p,sun?'#ac7c53':'#634b4a',5);
    c.save();c.translate(1.6,1);cut(c,p,sun?'#e3af69':'#996b52',3);c.restore();
    cut(c,p,wash(c,-48,100,sun?['#142a46','#284e75','#34688d','#152e4d']:
      ['#101f39','#203d5f','#295376','#162945']));
    c.save();c.clip(new Path2D(p));
    c.translate(-145,-56);
    contour(c,x=>6*Math.sin(x*.035),291,55,314,29,4,sun?'#527894':'#3a5673',sun?'#142a46':'#101c35');
    c.translate(145,56);
    for(let i=0;i<43;i++) {
      const u=rng()*290-141;
      disk(c,u,rng()*106-54,rng()*23,sun?(Math.abs(u)<22?'#8d887e':'#557d98'):(Math.abs(u)<22?'#625965':'#3a5774'),rng()*1.65);
    }
    ripples(c,91,-7,.64,sun?'#c6d0c5':'#8394a1');ripples(c,-69,4,.51,sun?'#9bbdd7':'#67829b');
    c.restore();
    grass(c,-104,-25,.69,'#142640');grass(c,81,34,.7,sun?'#c59661':'#89624b');
  });
  if(d.print&&!d.pondUsed)return;
  if(!d.boat) {
    const p=line(track.points);
    cut(c,p,'#19172b',39);cut(c,p,'#775449',35);cut(c,p,'#302436',32);
    c.save();c.setLineDash([8,2,6,2]);cut(c,p,'#6f4c42',31);c.restore();
    return;
  }
  for(const a of [0,track.length]) {
    const toward=a===0?1:-1;
    const p=line([point(track,a),point(track,a+toward*17)]);
    cut(c,p,'#211b31',37);cut(c,p,'#d19a65',29);
    c.save();c.setLineDash([1,5]);cut(c,p,'#54322f',29);c.restore();
  }
  for(let i=23;i<track.length-12;i+=19) {
    const [x,y]=point(track,i);
    ripples(c,x,y,.31,'#c4e2f1');
  }
}

// Ink-wash branches grow into the frame from the river bank. Keep the
// warm crowns low enough to leave both the approaches and the sky clear.
function willow(c,town,x,y,s,mirror,far=false) {
  const rng=seeded(Math.round(x*137));
  const shade=town?(far?['#3d3d57','#513f56','#84504f']:['#24152f','#512139','#9e3b34']):
    (far?['#26233a','#502237','#833135']:['#21132a','#491c34','#8c302e']);
  shadow(c,x,y,110*s,124*s);
  draw(c,x,y,s*mirror,s,()=>{
    const color=far?'#202a46':'#100f27';
    cut(c,'M-51 6L-17-2Q-5-28-14-57L-44-81 -13-66 -17-120 -6-88 5-73 37-91 9-61Q8-30 3-22L12-7 37 2 6 1 -9-7 -26 4Z',color);
    cut(c,'M-16-3L-9-27-11-49 -4-33 -5-13 -12-7ZM-8-76L-9-82 0-74 11-73-2-66Z',town?'#8c5744':'#764438');
    for(const [a,b,r] of [[45,-97,35],[-25,-121,43],[8,-149,48],[-47,-85,37],[14,-111,42]]) {
      draw(c,a,b,1,1,()=>{
        for(let i=0;i<31;i++) {
          const u=r*(rng()-.5)*2,v=(rng()-.5)*r*.78;
          const w=11+rng()*17;
          draw(c,u,v,w*.04,.36+rng()*.43,()=>{
            cut(c,'M-27 7L-17-5 -11-1 -1-14 7-9 11-10 22 2 21 4 29 6 6 10 -18 9Z',shade[i%3]);
          });
          if(i%2)disk(c,u-11,v-5,3+rng()*6,town?(i%3?'#c18650':'#e95a32'):(i%3?'#914438':'#c24b32'),1+rng()*2.4);
        }
        for(let i=0;i<18;i++) {
          draw(c,rng()*r*2.9-r*1.3,rng()*r*1.7-r*.63,.7,.72,()=>{
            c.rotate(rng()*4);
            cut(c,'M-6 0Q-2-6 5 0Q-2 5-6 0Z',town?(far?'#b47752':'#cc8244'):(far?'#a84535':'#b15838'));
          });
        }
      });
    }
    grass(c,24,0,1.3,color);grass(c,-32,4,.9,color);
  });
}
function shore(c,v,d) {
  const w=v.width,h=v.height,rng=seeded(215);
  const top=x=>h-32+7*Math.sin(x*.016)+3*Math.sin(x*.037)-
    (!v.vertical?147/(1+Math.exp((1170-x)/44)):0);
  const p=new Path2D();
  p.moveTo(0,h);
  for(let x=0;x<=w+6;x+=4)p.lineTo(x,top(x)+rng()*4);
  p.lineTo(w,h);p.closePath();
  cut(c,p,'#0a152d',15);cut(c,p,'#c2925e',3);
  cut(c,p,wash(c,h-181,181,['#253454','#36587d','#1e3958','#0e223d']));
  c.save();c.clip(p);
  contour(c,top,w,100,928,6,4,'#e5ba7563','#0b1027b1');
  contour(c,x=>h-167+4*Math.cos(x*.024),w,136,397,39,4.4,'#9db9d560','#0f1a3599');
  for(let i=0;i<160;i++) {
    const x=rng()*w,y=top(x)+rng()*(h-top(x));
    disk(c,x,y,rng()**2*47,Math.sin(x*.019+y*.017)>.73?'#ffd08273':'#a9c7e53a',rng()**2*1.7+.21);
  }
  for(let i=0;i<28;i++) {
    const x=rng()*w;
    ripples(c,x,top(x)+14+rng()*77,.28+rng()*.88,'#e9d8a764');
  }
  c.restore();
  for(let i=0;i<77;i++) {
    const x=rng()*w;
    grass(c,x,top(x)+4,rng()**2*.8+.18,i%3?'#14172d':d.atlas?'#e4b363':'#976749');
  }
}

export const laneColor='#d2ae80',verge='#211c31';
function roads(d,carved) {
  const {map,print,hinges}=d,paths=new Path2D(),blade=knives(530);
  for(const l of map.lanes) {
    if(l.ferry&&d.boat)continue;
    const near=hinges.has(l.ids[0])||hinges.has(l.ids.at(-1));
    // At rest the lower lane belongs behind the unlit arch.
    if(print&&!d.bridgeUsed&&!l.deck&&l.ids.includes(map.bridge))continue;
    if(carved!==(print&&!d.atlas&&!near))continue;
    paths.addPath(print?line(l.points):edge(l.points,blade));
  }
  for(const t of map.walls) {
    if(carved!==(print&&!d.atlas&&!hinges.has(t.id)))continue;
    for(const {ports} of getTileChannels(t))paths.addPath(line(corner(t.id,...ports,map.v)));
  }
  return {paths,blade};
}

export function lanes(c,d) {
  plane(c,d,'land');
  const {paths,blade}=roads(d,false);
  c.save();c.lineJoin=c.lineCap='round';
  if(d.print) {
    if(d.atlas)cut(c,paths,verge,7);
    cut(c,paths,d.atlas?'#dab07d':'#a17c6e',d.atlas?3.65:1.95);
  } else {
    cut(c,paths,verge,10);
    cut(c,paths,laneColor,5.2);
    blade.print(c);
    // Crossing lanes never join. Cut the raised path over the lower
    // one even when the bridge is in its night inks.
    if(!d.bridgeUsed) {
      const deck=line(d.map.lanes.find(l=>l.deck).points);
      cut(c,deck,verge,12);
      cut(c,deck,laneColor,5.2);
    }
  }
  c.restore();
}

// Draw at the actual page density. Only the contour and the borders
// between inks have fractional coverage.
export function carving(c,d) {
  const {map}=d,{v}=map;
  c.save();c.lineCap=c.lineJoin='round';
  // Bilinear coverage keeps even the smallest cuts within the three inks.
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
  if(d.print&&!d.atlas)cut(c,roads(d,true).paths,nightInks[2],1.65);
  if(!d.bridgeUsed) {
    if(d.print) {
      const under=map.lanes.find(l=>!l.deck&&l.ids.includes(map.bridge));
      cut(c,line(under.points),nightInks[2],1.65);
    }
    c.save();c.translate(...v.pin(map.bridge));
    if(v.vertical)c.transform(0,.918,-.94,0,0,0);
    dryClay(c,'body',246);
    dryClay(c,'rail',246);
    c.restore();
  }
  if(d.print)for(const t of map.walls)if(!d.hinges.has(t.id)) {
    const [x,y]=v.pin(t.id);
    c.save();c.translate(x,y);
    dryClay(c,'wall',(v.vertical?110:104)*(1+(y/v.height-.5)*.13),wallAngle(t,v));
    c.restore();
  }
  relief(c,d);
  c.restore();
}

export function evening(c,v,d) {
  stock(c,d);
  const {width:w,height:h,horizon}=v,rng=seeded(731);
  const town=d.atlas;
  sky(c,v,d);
  valley(c,v);
  pool(c,w*.5,h*.54,.65*w,h*.55,'#df9260',town?.59:.105+d.n*.009);
  shore(c,v,d);
  pond(c,v,d);
  const g=c.createRadialGradient(w*.5,h*.46,w*.26,w*.5,h*.46,w*.59);
  g.addColorStop(0,'#0b203500');g.addColorStop(1,'#0b1b35ae');
  c.fillStyle=g;c.fillRect(0,horizon,w,h-horizon);
  if(!v.vertical) {
    willow(c,town,30,878,1.07,1);
    willow(c,town,113,850,.57,1);
    willow(c,town,1590,438,.89,-1,true);
    willow(c,town,1535,443,.5,-1,true);

    willow(c,town,378,795,.48,-1);
    willow(c,town,409,792,.31,1);
    willow(c,town,810,191,.34,1,true);
  } else {
    willow(c,town,20,464,.71,1);willow(c,town,874,1354,.76,-1,true);
  }
  // Short tufts on the same ground as the reeds along the water.
  for(const [x,y,s] of [[366,427,.5],[631,397,.33],[1087,337,.42],[984,176,.36],
    [425,571,.46],[1017,514,.32],[1374,360,.38],[546,818,.31],[158,457,.36]]) {
    grass(c,...v.ground([x,y]),s,town?'#362337':'#20192d');
  }
  for(const lot of d.lots)warm(c,lot,town);
  for(const {door,lit,x,y,w,h} of d.lots)if(door&&lit)shadow(c,x,y+.47*h,w,h);
  c.save();c.globalAlpha=.5;tooth(c,w,h);c.restore();
  for(const t of d.map.walls) {
    const bright=town||!d.print||d.hinges.has(t.id);
    const [x,y]=v.pin(t.id);
    c.save();c.translate(x,y);
    pool(c,0,0,91,76,'#100e23',.59);
    for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++) {
      if(Math.abs(i)+Math.abs(j)>3)continue;
      const u=i*22+(j%2)*4,a=j*16;
      draw(c,u,a,.94+rng()*.04,.82+.15*rng(),()=>{
        cut(c,'M-11-5L-8-8 9-7 11-3 10 6-8 7-11 4Z',rng()<.5?(bright?'#796059':'#473743'):(bright?'#69565a':'#392f40'));
        cut(c,'M-11-4L-8-8 9-7-7-6Z',bright?'#c39069':'#694f4d');
      });
    }
    c.restore();
  }
  carving(c,d);
}
