import { getTileChannels } from '../puzzle/graph.js';
import { draw, cut, key, ink, paper, disk, motif, sign, bridge } from '../open/prints.js';
import { centre, lane, address } from './street.js';

export const jadeInk='#123c3a', coral='#bd3d2c';
export function cottage(c,x,y,w,h,col=key) {
  draw(c,x,y,w/100,h/100,()=>{
    cut(c,'M-43 3V-42H41L42 2Z',paper);
    cut(c,'M-44 -38H42V3L-42 2ZM-55 5L26-1 57 3 29 6 -34 7Z',col);
    cut(c,'M-37-31H32V-2H-36Z',paper);
    cut(c,'M-29-29H-6V2H-29ZM2-28H27V-9H1ZM-56-44Q-35-39-24-65L-29-70Q0-66 30-70L24-64Q34-43 56-46L50-34Q0-26-51-35Z',col);
    cut(c,'M-50-40Q-6-32 51-41Q2-29-50-40M-27-44L-16-60-21-44ZM-12-43L-6-61-6-43ZM1-43L3-61 7-43ZM17-44L13-61 22-44ZM31-44L21-60 36-45ZM-24-24L-21-25-22-6ZM9-25H12V-11H9ZM16-25H19V-11H16ZM4-19H25V-16H4Z',paper);
  });
}

function cat(c,x,y,s) {
  draw(c,x,y,s,s,()=>{
    const tail='M-6-1C-19 2-13-14-23-12Q-29-9-25-6Q-22-14-20-5Q-18 4-6 2L4 3L5-5L3-11L6-16L5-24L1-20H-4L-9-25L-8-15L-6-11Z';
    cut(c,tail,jadeInk);
    cut(c,'M-6-17L-2-16-5-15ZM0-16L4-17 3-15ZM2-1L1-7 0-2Z',paper);
  });
}

export function plumTree(c,x,y,s,shade=jadeInk) {
  draw(c,x,y,s,s,()=>{
    cut(c,'M-6 2Q-16-11-5-24L-11-34-26-39-31-46-24-42-23-52-21-41-8-39-8-49-5-39-1-28 11-34 14-46 9-53 16-47 20-59 19-41 30-45 35-53 32-43 21-36 18-33 28-33 38-39 29-30 14-30 0-21Q-10-4 8-1L22 0 6 2-21 4-28 2Z',shade);
    cut(c,'M-8-3Q-14-9-4-21Q-11-11-8-3M-20 2L-6 0-8 2Z',paper);
    for(const [u,v,r] of [[-32,-45,5],[-21,-48,6],[-14,-40,4],[-8,-52,5],[-28,-34,4],[7,-52,6],[24,-56,6],[17,-48,4],[32,-50,5],[38,-40,6],[26,-37,5],[10,-32,4],[-3,-33,3]]) {
      draw(c,u,v,r/5,r/5,()=>{
        cut(c,'M-6 0Q-8-3-4-4Q-4-8 1-5Q5-7 5-2Q9 1 5 3Q4 8 0 5Q-4 8-4 4Q-9 3-6 0Z',paper,1.5);
        cut(c,'M-6 0Q-8-3-4-4Q-4-8 1-5Q5-7 5-2Q9 1 5 3Q4 8 0 5Q-4 8-4 4Q-9 3-6 0Z',coral);
        disk(c,0,0,1.7,paper);
      });
    }
  });
}

// Small separate blocks of type, stamped upright on a few of the inlays.
function plot(c,name,x,y,s,color) {
  draw(c,x,y,s,s,()=>{
    if(name==='house') {
      cottage(c,0,12,42,43,color);
      cut(c,'M13-9L19-11 18-18 15-18ZM10-24Q11-31 21-30Q28-30 26-36Q30-28 22-28Q11-28 10-24',color);
      cut(c,'M-10 1H-8V12H-10ZM-6 2H-5V11H-6Z','#96cead');
    } else if(name==='cat') {
      cut(c,'M-22 2L21 1V14L-20 16ZM-25-3L22-4 25 0-23 1Z',color);
      cut(c,'M-16 4L13 5-15 6M-19 10L17 8 18 10-13 11ZM-6 3V8H-8V4ZM9 11H10V14H8Z','#a2d9b8');
      cat(c,7,-4,.82);
    } else if(name==='tree') plumTree(c,0,15,.55,color);
    else if(name==='willow') {
      cut(c,'M-23 17L-8 15Q0 8-6-2Q-13-16 6-25Q-4-17-4-10C6 10 3 10 6 14L17 16Z',color);
      cut(c,'M-13-4Q-1-19 17-16Q-6-21-13-4M-19-13Q-13-19-3-16L-7-12Z',color);
      for(const [u,v,n] of [[-16,-14,7],[-11,-16,5],[5,-23,4],[10,-15,7],[16,-16,6]]) {
        const twig=new Path2D();
        twig.moveTo(u,v);
        twig.quadraticCurveTo(u-4,v+6,u+2,v+n*3.5);
        cut(c,twig,color,1);
        for(let i=0;i<n;i++) draw(c,u+3*(i/n)**2-1,v+i*3,i%2?1:-1,1,()=>cut(c,'M0 0Q5 2 3 6Z',color));
      }
    } else if(name==='reed') {
      cut(c,'M-20 12Q-3 10 20 13L7 15-21 14ZM-7 12Q-7 2-17-10Q-6-6-4 8L-5-18-1 5Q0-4 7-9L3 9Q5 4 13 3L7 13Z',color);
      cut(c,'M-4-11Q-8-31-4-18L-2-11ZM-2 10Q5-5 14-13L1 10ZM9-8Q18-21 15-13L10-6Z',color);
      cut(c,'M-14 17Q1 16 9 18L-2 19Z',color);
    } else if(name==='wall') {
      cut(c,'M-24 2L-13-3H5L17-6 22-4 20 10-1 12-8 11-22 14Z',color);
      cut(c,'M-27 1L-21-4-7-4 5-6 19-10 25-5 9-4-13 0Z',color);
      cut(c,'M-18 4L12 0 20 1-17 6ZM-19 10L-3 7 9 8-12 10ZM4 3L6 3 6 7H4ZM13 5L15 2 15 8H13Z','#9ad0b7');
    } else if(name==='heron') {
      cut(c,'M-20 16L-5 13-8 3-1 1 0 14 18 17ZM3 14L2 3 5 0Z',color);
      cut(c,'M-20-2Q-17-1-11-5L2-9C13-13-1-24 11-24L23-20 12-21C6-20 14-8 5-1Q0 7-13 3Z',paper);
      cut(c,'M-16 0L-2-6-6-2 1-4-5 1ZM10-23L16-22 24-20 13-20Z',color);
    } else motif(c,name,0,0,43,41,color);
  });
}

// The cut belongs to the stone. Its endpoints fade into the rolled rim.
// The printed walk has its own survey, continuing past that rim on paper.
export function etch(c,type,rotation,variant=0) {
  c.save();
  const fade=color=>{
    const wash=c.createRadialGradient(0,0,31,0,0,44);
    wash.addColorStop(0,color);
    wash.addColorStop(.36,color+'dc');
    wash.addColorStop(1,color+'00');
    return wash;
  };
  c.rotate(rotation*Math.PI/2);
  const length='M0-47C-1-3 1 7 0 47';
  const turn=[
    'M0-47C1-24-5-1 21 0Q32 1 47 0',
    'M0-47Q-1-30 0-22C1-5-11 5 13 1Q27-1 47 0',
    'M0-47Q-1-32 0-21C1-10 10 1 24 0Q34-1 47 0'
  ][variant];
  const across='M-47 0C-8 1 19-1 47 0';
  const lines=type==='bridge'?[length,across]:[type==='curve'?turn:type==='ramp'?across:length];
  c.lineCap=c.lineJoin='round';
  for(const path of lines) {
    const p=new Path2D(path);
    cut(c,p,fade('#95d1b4'),12);
    draw(c,0,0,1,1,()=>{
      c.rotate(-rotation*Math.PI/2);
      c.translate(1.1,1.6);
      c.rotate(rotation*Math.PI/2);
      cut(c,p,fade('#b4debf'),9);
    });
    cut(c,p,fade('#0c3930'),8.6);
    cut(c,p,fade('#103e34'),6.5);
  }
  // Short tapering chisel marks on one bank. The walking surface
  // stays unbroken, with a chip of reflected light near the turning.
  if(type==='curve') {
    cut(c,['M-7-24Q-11 1 5 6Q-8 0-7-24ZM9-12Q14-8 27-8Q13-7 9-12Z',
      'M-8-16Q-16 3-5 9Q-13 2-8-16ZM6-7L13-9 23-8Z',
      'M-7-17Q-4 4 16 7Q-3 1-7-17ZM7-20Q10-10 22-7Q12-11 7-20Z'][variant],'#1b5b4ba3');
  }
  if(type==='ramp') {
    // The posts and the tightening risers mark the high end.
    for(const side of [-1,1]) draw(c,0,0,1,side,()=>{
      cut(c,'M-33 9L32 10 32 16 18 14 14 12Z',jadeInk);
      disk(c,30,13,4,jadeInk);
      disk(c,29,12,1.6,'#b4e2c8');
      for(const x of [-22,-8,4,14,22,28])
        cut(c,'M'+x+' 3l1 5h-2Z','#9acbac');
    });
  }
  c.restore();
}

function fixed(c,t) {
  const [channel]=getTileChannels(t);
  const ports=t.type==='source'?[null,...channel.ports]:channel.ports;
  const [start,...rest]=lane(t,...ports);
  const p=new Path2D();
  p.moveTo(...start);
  for(const q of rest) p.lineTo(...q);
  c.lineCap=c.lineJoin='round';
  cut(c,p,'#82785e',4.4);
}

export function arch(c,t) {
  const [x,y]=centre(t);
  draw(c,x,y,1,1,()=>{
    if(t.rot%2) c.rotate(Math.PI/2);
    bridge(c,0,0,.56);
  });
}

export const plantings={
  C1:'tree',D1:'reed',E1:'cat',A3:'pines',F3:'house',B5:'heron',F4:'willow',C5:'pines'
};
const scaleAt=t=> .942+.056*Math.cos(19*t.x+3*t.y);

function vegetation(c,t,fold) {
  const [x,y]=centre(t), id=address(t);
  const col=t.locked?key:jadeInk;
  const what=t.place??plantings[id];
  if(!what) return;
  const ports=getTileChannels(t)[0].ports;
  const corner=t.type==='curve';
  const left=corner ? (ports.includes('W')?1:-1) : (t.x+t.y)%2?1:-1;
  const up=corner ? (ports.includes('N')?1:-1) : (t.x+t.y)%2?1:-1;
  const vertical=ports.includes('N');
  if(t.type==='source'||t.type==='imprint'||t.type==='bridge') return;
  let dx=corner?20*left:vertical?31*left:6*left;
  let dy=corner?19*up:vertical?5*up:30*up;
  let size=corner?.92:.69;
  if(what==='cat') {dy+=up*4;size*=.89;}
  if(id==='D1' || id==='B4') size*=.82;
  if(t.place==='bench') {dx=-39;dy=39;size=1.39;}
  if(t.locked) {size*=1.14; dx+=left*6;dy+=up*5;}
  draw(c,x+dx,y+dy+16,1,fold,()=>plot(c,what,0,-16,size,col));
}

export function garden(c,t,stones,lift,turn) {
  const [x,y]=centre(t),size=125*scaleAt(t);
  draw(c,x,y-lift,1,1,()=>{
    c.rotate(turn?.angle??0);
    if(!t.locked) {
      c.drawImage(stones[t.type][t.rot],-size/2,-size/2,size,size);
      draw(c,0,0,scaleAt(t),scaleAt(t),()=>etch(c,t.type,t.rot,(2*t.y+t.x)%3));
    }
    c.translate(-x,-y);
    if(t.locked) fixed(c,t);
    if(turn?.bridge) arch(c,t);
  });
  draw(c,0,-lift,1,1,()=>vegetation(c,turn?.old??t,turn?.fold??1));
}

export function streets(stones) {
  const plates=new Map();
  let day;
  return function gardens(c,{order:o,pressed,walks},hover,skip) {
    if(o.number!==day) {
      plates.clear();
      day=o.number;
    }
    const walked=pressed && new Set(Object.values(walks).flatMap(w=>w.cells.map(address)));
    for(const t of o.tiles) {
      if(t===skip) continue;
      const [x,y]=centre(t);
      const id=address(t),key=id+t.rot;
      if(pressed) {
        if(t.locked) continue;
        const stone=stones[t.type][t.rot],size=100*scaleAt(t);
        draw(c,x,y,size,size,()=>{
          if(!walked.has(id)) c.drawImage(stone.blind,-.625,-.625,1.25,1.25);
          else {
            c.globalAlpha=t.type==='curve'?.34:.13;
            c.drawImage(stone.print,-.405,-.405,.81,.81);
          }
        });
        continue;
      }
      if(!plates.has(key)) {
        const plate=document.createElement('canvas');
        plate.width=plate.height=352;
        const ctx=plate.getContext('2d');
        ctx.scale(2.5,2.5);ctx.translate(70-x,70-y);
        garden(ctx,t,stones,0);
        // Bound the cache even if every garden is turned through all four views.
        if(plates.size>=48) plates.delete(plates.keys().next().value);
        plates.set(key,plate);
      }
      c.drawImage(plates.get(key),x-70,y-70-(id===hover?4:0),140.8,140.8);
    }
    if(pressed && o.number===4) motif(c,'bench',149,261,67,60,jadeInk);
  };
}

export function buildings(c,o,compact) {
  for(const t of o.tiles) {
    const [x,y]=centre(t);
    if(t.type==='source') {
      const d=t.x?1:-1;
      const size=compact?82:111;
      const hx=x+(compact?0:100*d),hy=y-(compact?139:45);
      motif(c,t.initialColor,hx,hy,size,size*.92);
    } else if(t.type==='imprint') {
      const who=o.walkers.find(w=>w.to===t.id).who;
      motif(c,t.place,x,y,84,82,key,ink[who]);
      disk(c,x+23,y+27,18,paper);
      sign(c,who,x+23,y+27,16);
    }
  }
}
