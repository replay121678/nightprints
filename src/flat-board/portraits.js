import { tooth,drawingContext } from './stock.js';
import { signs } from '../people.js';
import { draw, cut, disk, ink, key, paper } from '../open/prints.js';

const blue='#173b76', scarlet='#b73322', dark='#10273c';
const rouge='#dd6a43', lining='#f5ae6e';

export function plum(c,x,y,s,col) {
  draw(c,x,y,s,s,()=>{
    for(let i=0;i<5;i++) {
      c.rotate(Math.PI*2/5);
      cut(c,'M-1 0Q-6-5-2-8Q-1-9 0-8Q4-10 4-5Q4-3 1 0Z',col);
    }
    disk(c,0,0,2.2,'#a32b38');
    disk(c,0,0,1,lining);
  });
}

function canopy(c,who,tilt) {
  const pair=who==='plum';
  draw(c,0,5,pair?1.22:1,pair?.84:.94,()=>{
    c.rotate(tilt);
    const base='M-48 30Q-43 8-9 1L-3 0-2-5H2L3 0Q39 4 48 30Q35 26 25 30Q12 27 0 31Q-12 27-25 30Q-37 27-48 30Z';
    cut(c,'M-48 31Q-35 25 0 24Q35 23 48 31Q31 35 0 34Q-34 35-48 31Z',dark);
    cut(c,base,ink[who]);
    cut(c,'M-47 26Q-29 20-19 23Q-4 20 4 24L22 21Q35 21 46 25L46 30Q34 28 22 30L-3 28-23 30-46 29Z','#3b121b3b');
    for(const side of [-1,1]) draw(c,0,0,side,1,()=>{
      cut(c,'M19 4Q32 13 34 29L31 30Q28 14 19 4ZM10 3Q23 9 24 30L21 30Q20 13 10 3ZM35 14L44 25 42 26Z',paper);
      cut(c,'M6 3Q29 4 39 19Q22 6 6 3Z',lining);
      cut(c,'M26 21L23 11 29 24ZM37 22L34 17 42 25Z','#501c242c');
    });
    cut(c,base,dark,2.5);
    cut(c,'M-4 1H5L3 3H-3Z',paper);
    if(pair) plum(c,0,16,1.18,paper);
    else draw(c,0,16,.87,.72,()=>cut(c,signs[who],paper,4.7));
  });
}

// Both faces look right in the block. Cut the eyes and blush separately,
// leaving a little wedge of warm paper for the light on the cheek.
function face(c,indigo,shy,angle,look) {
  draw(c,0,0,1,1,()=>{
    c.rotate(angle);
    if(indigo) {
      cut(c,'M-12-3L7-5 10 0 13 3 10 5Q11 11 4 11L5 16H-6L-7 9Q-14 5-12-3Z',dark);
      cut(c,'M-3-3L6-3 8 0 10 3 8 4Q8 9 3 9L-3 6-4 2-1 2Z',paper);
      cut(c,'M-20-6L-9-8-7-16 6-16 9-8 21-6 22-4Q5-1-22-4Z',dark);
      cut(c,'M-6-14H1L-5-11ZM-9-9H8V-7H-9ZM-17-5L-5-6-7-5Z',paper);
      cut(c,'M-9-2L-8 10-3 13-9 11Z',lining);
    } else {
      cut(c,'M-11-6Q-18-18-7-17Q-1-17-2-9L-5-4ZM-20-9L4-14 4-12-20-6Z',dark);
      cut(c,'M-12 5C-20-11 4-17 10-2L13 2 10 4Q10 11 3 11L4 16-8 15-7 10Z',dark);
      cut(c,'M-4 3Q3 0 5-5L10 2 8 3Q8 8 3 9L-2 7Z',paper);
      cut(c,'M-12-4Q-6-11 2-8Q-5-8-12-4ZM-11-13L-9-16-6-15Z','#537382');
      plum(c,-11,-6,.5,'#ec7550');
      disk(c,-12,4,1.2,lining);
    }
    const eye=4.8+look;
    cut(c,shy?'M3 2Q5-1 7 2L5 1Z':'M3-1L7-2 7-1 3 0Z',dark);
    if(!shy) disk(c,eye,1.45,.99,dark,1.5);
    disk(c,.65,4.75,1.75,rouge,1.14);
    cut(c,shy?'M4 6Q6 6 7 5Q7 8 4 6Z':'M5 6H8L7 7Z',scarlet);
  });
}

function clothes(c,indigo,step) {
  const color=indigo?blue:scarlet;
  draw(c,0,0,1,1,()=>{
    draw(c,0,0,step<0?-1:1,1,()=>{
      cut(c,step?'M-12 25L-14 34-19 32-21 36-13 40-1 29ZM4 26L9 40H22Q22 36 14 36L11 24Z':
        'M-11 26L-12 39H-1Q0 36-6 35L-3 25ZM4 27L5 39H18Q19 36 11 35L10 25Z',dark);
    });
    if(indigo) {
      cut(c,'M-3 6Q-22 8-29 0L-27 5-37 1Q-30 13-10 10Z',blue);
      cut(c,'M-4 0Q-11 2-11 11Q-11 22-22 31L-8 33-4 29-5 34Q12 33 17 30L12 13 9 6 5 1Z',color);
      cut(c,'M-4 2L2 7 7 2 3 11ZM-10 13L11 12V15L-11 16ZM-16 29L-8 19-11 29ZM5 18L12 29 9 29Z',paper);
      cut(c,'M-3 17L0 29-3 31ZM-30 6L-16 10-24 9Z','#86a6be');
      cut(c,'M-8 15L-4 11-2 15-5 17Z',lining);
    } else {
      cut(c,'M-7 1L6 0Q15 5 15 14Q20 17 23 30Q0 37-24 29Q-22 19-16 14Q-18 3-7 1Z',color);
      cut(c,'M-18 29Q-15 19-10 17L-14 28ZM-9 30L-5 20-6 30ZM11 19L16 29 13 30Z','#ee8056');
      cut(c,'M-6 0L1 6 6 1 3 10 8 11 12 27Q5 30-6 28L-8 14-14 12-13 9-4 10Z',paper);
      cut(c,'M-6 14L8 13 5 16-6 16ZM-2 19L5 18 6 23 0 25Z',scarlet);
      cut(c,'M-13 1Q-24 3-23 13L-14 19-10 13-16 10-10 7Z',color);
      cut(c,'M-21 10L-18 7-15 11-17 14Z',paper);
    }
  });
}

function sitter(c,indigo,shy,step,tilt,look) {
  const origin=shy?19:0;
  draw(c,-origin,59,1,1,()=>{
    clothes(c,indigo,step);
    draw(c,shy?2:0,-6,.93,.93,()=>face(c,indigo,shy,tilt,look));
    const tone=indigo?blue:scarlet;
    cut(c,'M3 5L12 10 17 5 21 8 15 17 4 13Z',tone);
    cut(c,'M12 11L16 8 18 10 15 14Z',paper);
    cut(c,'M16 5L18 2 22 3 22 7 20 9 16 7Z',dark);
    cut(c,'M17 5L19 3 21 4 21 6 19 7 17 6Z',paper);
  });
}

// The apprentice can recognise the same tiny seal in the order and on
// the slip in the shopkeeper's hand, even before pouring any rain.
function request(c,bridge) {
  draw(c,31,61,1,1,()=>{
    c.rotate(-.19);
    cut(c,'M-11-11L9-13 11 13-12 12Z',dark);
    cut(c,'M-10-9L8-11 9 11-10 11Z','#f3d29b');
    cut(c,'M-11-8L8-10V-8L-10-6Z',paper);
    if(bridge) {
      cut(c,'M-8 0Q-2-2 7-1V3Q-1 0-8 4ZM-7-4H-6V2H-7ZM-1-5H0V2H-1ZM5-5H6V1H5Z',key);
    } else {
      cut(c,'M-7 0H6V2H-7ZM-6-5H5V-2H-6ZM-6 4L-5-4-4 1-4 4ZM3-4H4L5 4H3Z',key);
    }
    cut(c,'M2 5H7V9H2Z',scarlet);
    cut(c,'M-12-2L-6 1-8 4-13 3Z',dark);
    cut(c,'M-12 0L-8 1-9 3-12 2Z',paper);
  });
}

function figure(c,who,pose) {
  const pair=who==='plum',indigo=who==='indigo';
  const reading=pose==='bridge'||pose==='bench',peeking=pose==='peek';
  const bridge=pose==='away',wet=pose==='wet',proud=pose==='proud';
  c.lineJoin=c.lineCap='round';
  const pole=pair?0:19;
  draw(c,pole,0,1,1,()=>cut(c,'M-1.6 29H1.7V69Q1 78-6 73L-5 71Q-1 74-1.6 69Z',dark));
  cut(c,'M-41 99L-24 97 24 97 43 99 17 101-22 100Z',key);
  if(pair) {
    const tilt=pose==='shy'?.21:.08;
    sitter(c,true,true,0,tilt,0);
    draw(c,0,0,-1,1,()=>sitter(c,false,true,0,tilt,0));
  } else {
    const step=pose==='stride'?1:pose==='swing'?-1:0;
    const tilt=reading?.19:peeking?-.125:proud?-.38:bridge?-.22:wet?.21:0;
    sitter(c,indigo,false,step,tilt,reading||peeking||bridge||proud?.7:0);
    if(reading) request(c,pose==='bridge');
  }
  canopy(c,who,peeking?-.155:pair?-.035:proud?.14:bridge?.09:wet?-.12:-.04);
  if(wet) {
    cut(c,'M-43 35L-41 49-39 35ZM30 35L33 45 35 35ZM-12 90L-9 99-8 90Z','#4980a1');
    disk(c,-41,53,1.8,'#4980a1');disk(c,33,49,1.4,'#4980a1');
  }
}

// Cache each knife cut and the unprinted key around it at four pixels
// per unit. Turning a head then costs the same as standing still.
const plates=new Map();
export function clearPortraits() {
  for(const p of plates.values())p.width=0;
  plates.clear();
}
function plateFor(who,pose) {
  const id=who+pose;
  if(!plates.has(id)) {
    const face=document.createElement('canvas');
    face.width=520;face.height=448;
    try {
      const f=drawingContext(face);
      f.setTransform(4,0,0,4,260,20);
      figure(f,who,pose);
      f.setTransform(1.6,0,0,1.6,0,0);
      f.globalCompositeOperation='source-atop';
      tooth(f,325,280);
      const plate=face.cloneNode(),p=drawingContext(plate);
      for(const [u,v] of [[-7,0],[7,0],[0,-7],[0,7],[-5,5],[5,-5],[-5,-5],[5,5]]) p.drawImage(face,u,v);
      p.globalCompositeOperation='source-in';
      p.fillStyle=paper;p.fillRect(0,0,520,448);
      p.globalCompositeOperation='source-over';p.drawImage(face,0,0);
      plates.set(id,plate);
    } finally {
      face.width=0;
    }
  }
  return plates.get(id);
}

// Prepare just this walk's plates before the first step. No paper or
// portrait canvases need to be allocated while a person is moving.
export function prepare(j) {
  for(const r of j.routes) {
    const who=r.walk.who;
    plateFor(who,'still');
    if(r===j.moving||j.pause!==null) {
      plateFor(who,'stride');
      plateFor(who,'swing');
    }
    if(j.pass) {
      plateFor(who,'away');
      plateFor(who,'proud');
    }
    if(r.walk.end.kind!=='home') plateFor(who,'wet');
  }
  if(j.meeting) {
    plateFor('plum','shy');
    plateFor('plum','together');
  }
}

export function portrait(c,who,x,y,size,direction,pose) {
  const plate=plateFor(who,pose);
  draw(c,x,y,direction*size/100,size/100,()=>c.drawImage(plate,-65,-105,130,112));
}
