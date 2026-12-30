import {cut} from '../open/prints.js';
import {seeded} from '../scene/type-case.js';

// Key, body and the pale cut of a block with its lamps out.
export const nightInks=['#121429','#302d42','#665762'];

// Only the dry impression is faceted. The original surveyed points still
// carry the wet ink, and the knife must land exactly on each port.
export function edge(points,{rand,pull}) {
  const path=new Path2D();
  let [x,y]=points[0];
  path.moveTo(x,y);
  for(let i=1;i<points.length;i+=2+Math.floor(rand()*3)) {
    const [a,b]=points[i];
    const u=a+rand()*1.14-.57,v=b+rand()*1.14-.57;
    const k=(rand()<.5?-1:1)*2.35/Math.max(1,Math.hypot(x-u,y-v));
    const ox=(y-v)*k,oy=(u-x)*k;
    if(rand()<.72)pull(x+ox,y+oy,u+ox,v+oy,.9+rand()*2.2,.6-rand(),rand()<.39?'#31192dc4':'#ffdc99ab');
    if(rand()<.14)pull(x+2*ox,y+2*oy,u+ox,v+oy,1.5,.35,'#f6ce8eb6');
    path.lineTo(u,v);x=u;y=v;
  }
  path.lineTo(...points.at(-1));
  return path;
}

// Lift the gouge out of the block at both ends. One shoulder occasionally
// splits where the blade caught a fibre. Batch the slivers by ink colour.
export function knives(seed) {
  const rand=seeded(seed);
  const groups=new Map();
  function pull(x,y,u,v,width,bow,color) {
    let p=groups.get(color);
    if(!p)groups.set(color,p=new Path2D());
    const dx=u-x,dy=v-y,length=Math.hypot(dx,dy)||1;
    const nx=-dy/length,ny=dx/length;
    const edge=(t,w)=>{
      const k=w*width+bow*4*t*(1-t);
      p.lineTo(x+t*dx+k*nx,y+t*dy+k*ny);
    };
    p.moveTo(x,y);
    edge(.11+rand()*.23,-.14-rand()*.39);
    edge(.54+rand()*.24,-.2-rand()*.25);
    edge(1,0);
    if(rand()<.19) {edge(.83,.21);edge(.73,0);edge(.81,.3);}
    edge(.53,.19+rand()*.55);edge(.14,.33);p.closePath();
  }
  function print(c) {
    for(const [color,path] of groups)cut(c,path,color);
    groups.clear();
  }
  return {rand,pull,print};
}

// A family of broken contours, cut in runs instead of individual hairs.
export function contour(c,fn,end,width,seed,n,depth,light,shadow) {
  const {rand,pull,print}=knives(seed);
  for(let j=0;j<n;j++) {
    let x=-rand()*75;
    const slope=rand()*5;
    const y=u=>fn(u)+j*depth+Math.sin(u*.016+slope)*j*.47;
    while(x<end) {
      const u=x+9+width*rand()**1.45;
      const w=.7+rand()**2*3.2;
      if(rand()>.26) {
        pull(x,y(x),u,y(u),w,(rand()-.5)*3,j%3===2?shadow:light);
        if(rand()<.33)pull(x-1,y(x)+2,u-8,y(u)+3,w*.51,.7,shadow);
        if(j<5&&rand()>.86) {
          // Broken ink on the uphill edge, in small patches of bare stock.
          for(let i=0;i<11;i++) {
            const a=x+rand()*(u-x),b=a+rand()**2*6+1,h=rand()*3;
            pull(a,y(a)+h,b,y(b)+h-.6,.42+rand()*1.28,.2,'#f9d79866');
          }
        }
      }
      x=u+rand()**2*13;
    }
  }
  print(c);
}

// The cleared area around a lamp runs in concentric, broken crescents.
export function halo(c,x,y,rx,ry,rose=false) {
  const {rand,pull,print}=knives(Math.round(x*617+y));
  for(let j=0;j<13;j++) {
    const r=.31+j*.055;
    for(let a=rand();a<6.28;a+=.23+rand()*.32) {
      if(rand()<.47)continue;
      const b=a+.055+rand()*.38;
      const u=rx*r,v=ry*r;
      pull(x+u*Math.cos(a),y+v*Math.sin(a),x+u*Math.cos(b),y+v*Math.sin(b),
        .9+rand()**2*2.8,-v*(b-a)**2*.12,rand()>.29?(rose?'#ffd39c59':'#ffda835a'):'#31143040');
    }
  }
  print(c);
}

// Fine breaks in a few high-pressure edges of the cut, in the block's
// own coordinates. Never scatter marks across the two little faces.
export function wear(c,lot) {
  const {pull,print,rand}=knives(lot.name.charCodeAt(0)*37);
  const bench=lot.name==='bench'&&lot.story;
  const roof=lot.shop||lot.house;
  if(!bench&&!roof)return;
  for(const side of [-1,1]) {
    for(let j=0;j<74;j++) {
      const a=rand()*.82,b=Math.min(1,a+.05+rand()**2*.43);
      const rib=rand();
      const at=t=>bench?[50+side*(7+rib*39)*Math.sqrt(t),8+t*25-side*t*3]:
        [50+side*(12+23*rib+11*t),9+30*t];
      pull(...at(a),...at(b),.21+rand()*.74,side*rand()*.31,j%5?'#ffe7a57e':'#2816318a');
    }
  }
  for(let i=0;i<100;i++) {
    const y=73+rand()*23,x=rand()*93;
    pull(x,y,x+rand()**2*8+.6,y-.3,.16+rand()*.76,rand()*.31,i%4?'#ffecb784':'#35152a8a');
  }
  print(c);
}

// Parallel cuts describe three slopes. The side hills fall toward
// the centre, the field runs across the valley and the bank toward us.
export function valley(c,{width:w,height:h,horizon}) {
  const {pull,print,rand}=knives(870);
  const depth=h-horizon;
  const back=t=>horizon+depth*(.13+.095*Math.sin(t*Math.PI)+.037*Math.sin(13*t-2));
  const bank=t=>horizon+depth*(.73+.085*Math.sin(t*Math.PI)-.043*Math.cos(7*t-1.2));
  const layers=[
    {top:()=>horizon,color:'#303c56',sun:'#46516b',dark:'#232e4b',tilt:.59,count:84},
    {top:back,color:'#393140',sun:'#514050',dark:'#2b2539',tilt:-.09,count:135},
    {top:bank,color:'#171c35',sun:'#303046',dark:'#10152a',tilt:-.72,count:102}
  ];
  for(const [i,{top,color,sun,dark,tilt,count}] of layers.entries()) {
    const path=new Path2D();
    path.moveTo(-6,h+1);
    for(let x=-6;x<=w+35;x+=17+rand()*16)path.lineTo(x,top(x/w)+(i?rand()*5:0));
    path.lineTo(w+36,h+1);path.closePath();
    cut(c,path,color);
    c.save();c.clip(path);
    for(let j=0;j<count;j++) {
      const x=rand()*w,a=top(x/w),b=layers[i+1]?.top(x/w)??h;
      const y=a+(b-a)*rand()**1.7;
      const m=(tilt+.055*Math.sin(x*.01))*(i===0&&x>w/2?-1:1);
      for(let k=0;k<2+rand()*4;k++) {
        const u=x+rand()*29,v=y+k*5,l=13+rand()**2*(i===1?145:91);
        pull(u,v,u+l,v+l*m,1+rand()**2*4,rand()*2-1,k%3?sun:dark);
      }
    }
    print(c);
    if(!i) {
      contour(c,x=>horizon+5*Math.sin(x*.013),w,156,81,6,3,'#45506a','#1b2842');
    } else {
      const line=x=>top(x/w)+2;
      contour(c,line,w,136,820+i,4,4,i===1?'#745560':'#564456',dark);
    }
    c.restore();
  }
}
