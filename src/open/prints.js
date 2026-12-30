import { carve } from '../cuts.js';
import { signs, guest } from '../people.js';
import { townCut } from '../town.js';
import { seeded } from '../scene/type-case.js';
import { inkOf } from './edition.js';

export const ink={indigo:'#214994',vermilion:'#c83f25',plum:'#822c60',child:'#238f93',clear:'#238f93'};
export const paper='#fff6dc', key='#172c43', slate='#456779', pale='#95aba6', gold='#bd803b';
export function draw(c,x,y,w,h,fn) {
  c.save(); c.translate(x,y); c.scale(w,h); fn(); c.restore();
}
export function cut(c,d,color=key,width=0) {
  const p=typeof d==='string'?new Path2D(d):d;
  if(width) {c.strokeStyle=color; c.lineWidth=width; c.stroke(p);}
  else { c.fillStyle=color; c.fill(p); }
}
export function disk(c,x,y,r,color,ry=r) {
  c.beginPath(); c.ellipse(x,y,r,ry,0,0,2*Math.PI);
  c.fillStyle=color; c.fill();
}
export function sign(c,who,x,y,r,bg=ink[who],fg=paper) {
  disk(c,x,y,r,bg);
  draw(c,x,y,r/24,r/24,()=>cut(c,signs[inkOf(who)],fg,4.8));
}
const house = [
  'M4 43Q19 46 26 11L18 6Q46 13 78 6L72 12Q81 43 98 40L95 48H87V91H12V51H3Z',
  'M21 54H78V91H21ZM10 43Q45 51 93 42L83 47H23ZM23 35L30 17 26 34ZM35 38L41 19 39 38ZM49 38L51 18 53 38ZM63 37L62 16 67 37Z',
  'M28 57H71V91H28ZM4 92L86 89 99 96H2Z'
];
export function motif(c,name,x,y,w,h=w,color=key,badge=ink.vermilion) {
  draw(c,x-w/2,y-h/2,w/100,h/100,()=>{
    if(name==='home'||name==='child'){
      house.forEach((d,i)=>cut(c,d,i===1?paper:color));
      sign(c,name==='home'?'plum':'child',49,71,15);
    } else carve(c,townCut({motif:name,w,h}),{ink:color,light:paper,badge:ink[name]??badge});
  });
}
const impressions=new Map();
export function keeper(c,who,x,feet,size,number,flip=false,wet=false) {
  // Cut each pose once. On a pour only the paper position changes.
  const id=[who,number,wet].join('-');
  let plate=impressions.get(id);
  if(!plate) {
    plate=document.createElement('canvas');
    plate.width=plate.height=336;
    cutKeeper(plate.getContext('2d'),who,number,wet);
    if(impressions.size>=24)impressions.delete(impressions.keys().next().value);
    impressions.set(id,plate);
  }
  draw(c,x,feet-size,flip?-size:size,size,()=>c.drawImage(plate,-.56,-.06,1.12,1.12));
}
function cutKeeper(c,who,number,wet) {
  const color=ink[who];
  draw(c,168,18,3,3,()=>{
    const paths=guest(inkOf(who),number);
    const palette={ink:'#12273b',light:paper,canopy:color,ribs:paper,rim:key,sign:paper};
    // A narrow unprinted key around the figure, even where it crosses a road.
    for(const [dx,dy] of [[-2.2,0],[2.2,0],[0,-2.2],[0,2.2]]) {
      draw(c,dx,dy,1,1,()=>carve(c,paths,Object.fromEntries(Object.keys(palette).map(k=>[k,paper]))));
    }
    // Different bolts of cloth under the same umbrella. The two body
    // cuts sit on the rod, before the canopy in the original block.
    const bodies=paths[1].paths;
    const coat=(p,tone)=>({...p,paths:p.paths.map(sh=>sh.tone==='ink'?{...sh,tone}:sh)});
    if(who==='plum') {
      bodies[1]=coat(bodies[1],'coat');
      bodies[2]=coat(bodies[2],'apron');
    } else if(who!=='child') bodies[1]=coat(bodies[1],who==='indigo'?'coat':'apron');
    carve(c,paths,{...palette,coat:'#17386c',apron:'#9f3125'});
    if(who==='plum') {
      disk(c,-19,57,1.4,'#df7145');disk(c,-16,55,1.1,key);
      disk(c,18,61,1.4,'#df7145');disk(c,16,59,1.1,key);
    }
    if(wet) {
      cut(c,'M-18 81L-8 83 12 80 16 88 11 87 9 93 7 87 -3 88 -6 94 -7 88 -17 89Z','#16354e');
      cut(c,'M-40 62l-3 9 -2 -2ZM39 66l-2 8 -2 -2ZM28 84l3 5 5 -7 -4 1 -1 3Z',slate);
      cut(c,'M-40 38L-39 55 -37 42 -34 47 -33 36M28 37L31 48 34 37M-15 89L-14 100 -11 88Z','#4784a3');
      disk(c,-14,101,1.7,'#4784a3'); disk(c,32,52,1.7,'#4784a3');
    }
  });
}
export function grass(c,x,y,s,col=slate) {
  draw(c,x,y,s,s,()=>cut(c,'M-25 0L-9-2Q-10-7-20-12L-10-9-4-3Q-7-17-11-19Q-3-16 0-4L2-22 5-7 11-13 8-4Q13-9 20-10L11-2 26-1 9 1-13 3Z',col));
}
export function birds(c,x,y,s=1) {
  for(const [i,j,k] of [[0,0,1],[26,-16,.63],[-27,-9,.7],[39,3,.55]]) {
    draw(c,x+i*s,y+j*s,k*s,k*s,()=>cut(c,'M-16-9Q-6-7 0 0Q5-5 16-4Q9-3 1 4L-4 3Q-8-4-16-9Z',key));
  }
}
export function sky(c,w,h,seed=1) {
  const rand=seeded(seed*1553);
  c.save(); c.beginPath(); c.rect(0,0,w,h); c.clip();
  const sun=w*(.28+(seed%3)*.205);
  disk(c,sun,h*.41,h*.295,'#dc5234');
  for(let j=0;j<3;j++) {
    const col=['#c2c8b9','#96adaa','#588097'][j];
    const step=w/(6+j*2);
    for(let i=-1;i<=w/step+1;i++) {
      const x=i*step+rand()*step*.6, y=h*(.05+j*.27+rand()*.44);
      if(Math.abs(x-sun)<step*.6&&j===0) continue;
      draw(c,x,y,step/100,(h-y)/100,()=>{
        cut(c,'M-148 100L-98 66 -67 56 -55 37 -39 44 -15 9 -3 5 0 0 17 22 30 26 48 53 63 48 84 69 147 100Z',col);
        cut(c,'M-69 63L-54 43 -52 48ZM-46 63L-15 16 -21 32 0 7 -10 31 -9 43 -17 34 -26 50 -26 40ZM20 33L33 35 44 55Z',paper);
      });
    }
  }
  for(let i=0;i<22;i++) {
    const x=rand()*w,y=h*(.12+rand()*.87),r=17+rand()*118;
    draw(c,x,y,r/100,.6+rand(),()=>cut(c,'M-99 2L-13-2 100 0 70 2 1 1 28 4-55 4Z',paper));
  }
  birds(c,w*.56,h*.28,.85);
  c.restore();
}
export function ripples(c,x,y,s,col=slate) {
  draw(c,x,y,s,s,()=>cut(c,'M-52-3Q-22-10-3-6Q-42-4-47 0Q-36 5-4 6Q-53 7-52-3M13-5Q71-1 28 4Q61-1 13-5ZM-29 0Q-24-5-6-3Q-23 0-11 2L19 3Q-23 5-29 0M-3-2L0-13 3-4 12-9 7-1Z',col));
}
export function paperDust(c,w,h,seed=30) {
  const rand=seeded(seed);
  for(let i=0;i<w*h/75;i++) {
    const x=rand()*w,y=rand()*h;
    c.fillStyle=i%3?'#fff6dc88':'#432a2130';
    c.fillRect(x,y,.25+2*rand()**2,.3+1.7*rand());
  }
}

// Two cuts for the sole and heel. Space the steps by distance along the
// printed line, alternating feet, so that the road reads in either direction.
export function road(c,points,color,width,offset=0,steps=true) {
  if(points.length<2) return offset;
  const path=new Path2D();
  path.moveTo(...points[0]);
  for(let i=1;i<points.length;i++) path.lineTo(...points[i]);
  c.lineCap='round'; c.lineJoin='round';
  cut(c,path,color,width);
  if(!steps) return;
  const stride=width*.68;
  let d=offset;
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1], dx=points[i][0]-x,dy=points[i][1]-y, length=Math.hypot(dx,dy);
    for(let n=Math.floor(d/stride)+1;n*stride<=d+length;n++) {
      const f=(n*stride-d)/length;
      draw(c,x+dx*f,y+dy*f,width/40,width/40,()=>{
        c.rotate(Math.atan2(dy,dx));
        c.scale(1,n%2?1:-1);
        cut(c,'M-2 4Q4 0 9 4Q11 8 8 11Q5 13-2 10ZM-4 4L-4 10-8 10Q-11 7-8 4Z',paper);
        cut(c,'M-9-16L9-17 0-15ZM-10 16L3 14 9 15Z','#fff1cfaa');
      });
    }
    d+=length;
  }
  return d;
}
export function bridge(c,x,y,s=1) {
  draw(c,x,y,s,s,()=>{
    const bow='M-99 18Q0 9 99 18L97 57 80 60Q4 3-78 60L-99 55Z';
    cut(c,bow,paper,6);cut(c,bow,key);
    cut(c,'M-96 27Q0 7 96 26Q0 13-96 31ZM-93 47Q-61 29-33 32Q-70 39-93 53ZM-88 31L-81 31-83 43ZM63 33L90 41 92 51Z',paper);
    for(const y of [-25,18]){
      const rail=`M-102 ${y}q101 -12 204 -1l-3 6q-90 -10 -200 1Z`;
      cut(c,rail,paper,3);cut(c,rail,key);
      for(let i=-2;i<=2;i++) {
        const u=i*46,v=y-17+i*i*1.5;
        cut(c,`M${u-3} ${v}h6v17h-6Z`,key);
        disk(c,u,v,5,key);disk(c,u-1,v-1,2,paper);
      }
    }
  });
}

export function blossoms(c,x,y,n,s=1) {
  const rand=seeded(713);
  for(let i=0;i<n;i++){
    const a=i*2.4,r=(89+rand()*59)*s;
    const m=s*(.65+rand()*.72);
    draw(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.75,m,m,()=>{
      c.rotate(a);
      cut(c,'M0 5Q-10 2-5-6L-2-4 0-9Q8-5 0 5Z',i%3?'#ba4962':'#eb8863');
      cut(c,'M-2 0L-4-5 0-1Z',paper);
    });
  }
}
