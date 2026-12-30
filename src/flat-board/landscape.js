import { seeded } from '../scene/type-case.js';
import { key, slate, pale, paper, cut, draw, disk, motif, keeper, grass, sky, ripples, road, birds, ink } from '../open/prints.js';
import { cottage } from './garden.js';
import { centre, door } from './street.js';

export function sheet(c,w,h) {
  const wash=c.createRadialGradient(.38*w,.36*h,0,.46*w,.42*h,Math.max(w,h)*.78);
  wash.addColorStop(0,'#fff9e7');
  wash.addColorStop(.63,'#faf0d6');
  wash.addColorStop(1,'#efdab0');
  c.fillStyle=wash;
  c.fillRect(0,0,w,h);
}

export function pineBranch(c,x,y,s,flip=1) {
  draw(c,x,y,flip*s,s,()=>{
    cut(c,'M-30 4Q19 46 55 45L77 27 69 0 81 23 99 6 66 47 135 55 169 30 148 54Q187 58 212 31L202 49 244 44 249 47 191 58 217 70 182 59 130 64 100 60 122 92 169 87 124 99 95 80 81 61 37 62-28 31Z',key);
    cut(c,'M-10 25L6 26 19 41 50 53 24 49ZM69 53L126 59 86 59ZM-10 33L16 46 0 43Z',slate);
    for(const [u,v,r] of [[23,21,.91],[77,19,1.1],[122,38,.74],[168,25,1],[227,43,.78],[255,52,.51],[152,84,.71],[33,71,1.25]]) {
      draw(c,u,v,r,r,()=>{
        cut(c,'M-66 15L-40-5-39-11-24-12-14-28 2-20 15-23 38-8 37-3 69 8 53 13 29 10 20 15-3 7-36 17-32 10Z',key);
        cut(c,'M-46 7L-21-7-34 5ZM-17-11L-9-21-13-10ZM3-13L26-7 13-7ZM33 3L53 6 43 8ZM-7 3L15 5 6 8Z',slate);
      });
    }
  });
}

export function boat(c,x,y,s,col) {
  draw(c,x,y,s,s,()=>{
    cut(c,'M-92-22Q-19-8 82-22L69-7 54 1-56 2-74-5ZM-31-21V-40Q-14-78 9-41L18-21ZM-3-51L47-49Q63-41 64-17H12Z',col);
    cut(c,'M-26-21L-26-39Q-14-69 4-41L11-21ZM-58-11Q20-7 73-17L64-12 1-7ZM17-44L38-43 48-26 26-26ZM-31-4L17-5-4-2Z',paper);
    cut(c,'M-38-20L-41-41-35-49-36-58-44-59-33-67-20-59-29-57-29-51-25-46-18-41-8-45-10-40-19-38-25-40-23-22Z M-88 3L-3-53-4-49-85 6Z',col);
    ripples(c,-18,10,1.6,col);
  });
}

export function river(c,w,h,high=74) {
  const rand=seeded(150);
  draw(c,0,h-high,w/1600,high/80,()=>{
    for(let i=0;i<35;i++) {
      const x=rand()*1700-50;
      draw(c,x,rand()*80,rand()*2.5,1,()=>cut(c,'M-98 0L55-4 103 1 35 0-3 4Z',i%3?pale:slate));
    }
    for(let i=0;i<32;i++) {
      const x=rand()*1600;
      grass(c,x,69+rand()*22,.6+rand()*1.4,rand()<.5?key:slate);
    }
  });
}

export function horizon(c,w,h) {
  const rand=seeded(143);
  sky(c,w,h*.88,1);
  const col='#496272';
  for(const [x,size,flip] of [[.09,.37,1],[.205,.47,-1],[.437,.29,-1],[.558,.42,1],[.858,.29,-1],[.908,.43,1]]) {
    draw(c,w*x,.877*h,flip*size*h/100,size*h/100,()=>motif(c,'pines',0,-45,109,96,col));
  }
  cottage(c,w*.392,.91*h,h*.60,h*.52,col);
  draw(c,w*.651,.91*h,-.68*h/100,.61*h/100,()=>{
    cut(c,'M-55 0V-45L-20-66 56-51V0ZM-73-36L-49-51-21-73 59-60 71-41Z',col);
    cut(c,'M-48-9L-49-38-21-59-14-38V-9H-19V-34H-39V-9ZM-8-39H49V-7H-8Z',paper);
    cut(c,'M1-35H41V-12H1Z',col);
    cut(c,'M8-32L11-31V-16H8ZM20-32H23V-16H20ZM31-32H34V-16H31Z',paper);
  });
  for(let i=0;i<12;i++) {
    draw(c,rand()*w,(.93+rand()*.12)*h,rand()+.36,.55,()=>cut(c,'M-78 0L29-2 88 2 1 4Z',pale));
  }
  birds(c,w*.35,h*.3,h/127);
  birds(c,w*.87,h*.39,h/112);
}

// Print the earlier chapters just outside the living gardens. Empty
// outlines carry the eye round the bend towards the unprinted districts.
function outskirts(c,order,compact) {
  const [ix,iy]=centre(door(order,'indigo')),[vx,vy]=centre(door(order,'vermilion'));
  if(compact) {
    c.save(); c.globalAlpha=.24;
    road(c,[[ix,iy],[ix,-189],[211,-189]],ink.indigo,14);
    road(c,[[vx,vy],[vx,-184],[314,-184],[314,-215],[230,-215]],ink.vermilion,14);
    motif(c,'well',211,-205,47);
    keeper(c,'vermilion',413,-181,54,2);
    keeper(c,'indigo',77,-187,53,1);
    c.restore();
    return;
  }
  c.save();
  c.globalAlpha=.17;
  c.lineCap='round';
  cut(c,'M-317 186H-221Q-191 186-191 155V119Q-191 92-161 92H-116Q-88 92-88 68V31Q-88 9-8 9',ink.indigo,9);
  cut(c,'M514 9H683Q709 9 709 45V56H815',ink.vermilion,9);
  motif(c,'well',-215,112,50,45);
  keeper(c,'indigo',-149,93,57,1,true);
  keeper(c,'vermilion',690,15,56,2);
  c.globalAlpha=.16;
  motif(c,'pines',642,181,81,63,slate);
  cottage(c,681,279,69,64,slate);
  cut(c,'M566 9Q594 9 594 52V99Q594 142 642 142H669Q710 142 710 191V299Q710 328 673 328H625Q582 328 582 381V412Q582 461 506 461',slate,3.2);
  c.restore();
  ripples(c,602,373,.8,slate);
}

export function landscape(c,o,{w,h,sx,sy,x,y,compact}) {
  sheet(c,w,h);
  const top=compact?Math.max(38,y-245*sy):Math.min(y*.51,w*.092);
  horizon(c,w,top);
  draw(c,x,y,sx,sy,()=>outskirts(c,o,compact));
  river(c,w,h,compact?h*.077:h*.054);
  if(!compact) {
    boat(c,w*.931,h*.903,sy*.66,slate);
  }
  pineBranch(c,0,0,Math.min(w/1580,top/135));
  pineBranch(c,w,-31,Math.min(w/1360,top/106),-1);
}
