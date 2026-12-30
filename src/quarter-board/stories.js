import {cut,draw,paper,disk,ink} from '../open/prints.js';
import {plum} from '../flat-board/portraits.js';
import {sites} from './sites.js';
import {upright} from './town.js';

const blue='#294467',brick='#a74732',dark='#213949';
const mulberry='#48203f',berry='#922858',rose='#cf5363',blush='#f39779',gold='#f6bc68';

function petals(c) {
  for(const [x,y,a,s] of [
    [-137,-105,-1.2,.69],[-105,-98,1,.7],[-126,-70,-.2,1.05],[-98,-29,1,.8],
    [-118,5,-1.5,.8],[-120,54,.3,.72],[-103,81,-2.2,.91],[113,68,1,.86],
    [105,41,-.55,.7],[98,8,1.5,.81],[127,-12,2,.7],[99,-74,2,.8],[77,-85,-1,.55]
  ]) draw(c,x,y,s,s,()=>{
    c.rotate(a);
    cut(c,'M-1 7Q-9-1-4-7L0-5 3-8Q9-3-1 7Z',s<.8?rose:berry);
    cut(c,'M-1 4L1-4 2-2Z',paper);
  });
}

function parasol(c) {
  cut(c,'M-3-57H4L2 35Q-4 46-14 37L-12 32-7 35-3 32Z',mulberry);
  draw(c,0,-93,1,1,()=>{
    c.rotate(-.045);
    const roof='M-111 57Q-87 13-14 7L-5 4-4-2 3-3 6 5Q80 12 110 55L89 54 66 57Q47 53 33 58Q12 54 0 59L-27 56-52 59-73 54-93 58Z';
    cut(c,'M-112 58Q-39 77 112 56L74 41-75 41Z',mulberry);
    cut(c,roof,mulberry,5);cut(c,roof,berry);
    cut(c,'M-101 47Q-16 38 100 46L108 55 87 52 62 55 25 52 4 56-28 54-52 56-73 51-96 56Z',mulberry);
    cut(c,'M-98 42Q-61 10-10 10Q-63 18-98 42M-7 11L-22 25-19 18ZM-4 2L6 3 2 6H-4Z',gold);
    for(const sign of [1,-1]) draw(c,0,0,sign,1,()=>{
      cut(c,'M12 12Q25 19 35 55L29 53Q23 24 12 12M21 12Q48 21 63 55L57 53Q48 26 21 12M42 18Q75 28 90 52L85 52Z',paper);
      cut(c,'M49 46L38 28 50 39ZM77 45L63 32 74 39ZM22 39L19 26 25 45Z',rose);
      cut(c,'M87 46L108 51 93 51ZM32 49L59 52 48 53Z',gold);
    });
    plum(c,0,33,1.94,paper);
    disk(c,0,33,5,gold);
    disk(c,0,33,2,mulberry);
  });
}

// Each face looks towards the shaft. The shared handle, the feet swinging
// in opposite directions and the gap on the slats tell this one evening.
function profile(c,hat,mulberry='#48203f',berry='#922858') {
  if(hat) {
    cut(c,'M-19-8L-12-10-9-28 10-26 15-8 32-5 29 0-25 1-37-4Z',mulberry);
    cut(c,'M-10-12L13-13 14-9-11-8ZM-7-24L0-26-6-16ZM-32-4L18-6 6-3Z',paper);
    cut(c,'M-17-5L11-6 15 3 20 6 15 9Q13 18 5 18L6 24-11 22-10 16Q-20 13-17-5Z',mulberry);
    cut(c,'M-4 0L10-2 12 4 16 6 12 7 10 14 4 15-4 11-7 4-2 6Z',paper);
    cut(c,'M-19 6L-25 17-17 12-20 23-12 17Z',mulberry);
  } else {
    cut(c,'M-19 0C-24-8-15-18-4-16Q14-16 15 2L19 6 15 9Q13 19 4 18L6 25-11 24-10 17Q-22 17-19 0Z',mulberry);
    disk(c,-17,-16,10,mulberry);
    cut(c,'M-8 6Q3 3 7-7L11 0 12 4 16 6 12 8 11 14 3 15-4 12Z',paper);
    cut(c,'M-18-21L-13-21-10-18ZM-11-9Q2-20 11-7L5-10Z',rose);
    cut(c,'M-31-9L-5-19-2-16-30-6Z',mulberry);
    plum(c,-17,-7,.91,blush);
    disk(c,-12,9,2.3,gold);
  }
  cut(c,'M3 4Q6 0 10 4L7 3 4 5Z',mulberry);
  disk(c,1,8,2.75,rose);
  cut(c,'M6 11L11 10Q9 14 6 11Z',berry);
}

export function oneBench(c) {
  petals(c);
  cut(c,'M-111 87L-69 82-18 84 60 81 109 86 16 91-39 89ZM-64 95L9 93 49 95Z',berry);
  cut(c,'M-90 15L91 11 90 24-91 27ZM-80 11L-70 10-66 82-78 86ZM77 12L85 13 79 85 69 84ZM-86 32L87 28 86 39-86 42ZM-98 48L91 44 99 50 96 58-97 60Z',mulberry);
  cut(c,'M-85 18L12 16-72 21ZM58 32L82 31 70 35ZM-92 52L83 49 25 53ZM-76 66L-73 81-72 64Z',blush);
  parasol(c);
  // Outer coat, knees and boots. One knee has been turned towards her.
  cut(c,'M-41 38L-3 41-6 51-33 56-25 73-34 76-51 54ZM-26 49L-4 47 0 70-11 73Z',berry);
  cut(c,'M-36 71L-24 69-18 77-13 77-13 81-29 82ZM-11 70L0 67 5 74 12 74 11 79-6 80Z',mulberry);
  cut(c,'M18 57L28 61 19 78 9 78ZM37 55L48 57 45 75 34 76Z',mulberry);
  cut(c,'M9 73L21 73 19 82 5 81 2 77ZM33 73L46 74 45 80 27 80Z',berry);
  cut(c,'M-26 7Q-56 13-56 35L-69 50-55 49-51 53-15 50-6 42-15 18Z',mulberry);
  cut(c,'M-39 14L-26 25-18 15-13 17-27 32ZM-48 24L-45 40-56 46ZM-35 47L-13 39-19 46Z',paper);
  cut(c,'M-46 17Q-78 28-87 16L-83 26-97 23Q-83 37-48 24Z',berry);
  cut(c,'M29 10Q52 6 57 27L55 40Q70 52 63 65Q32 70 7 61L17 35 11 22Z',berry);
  cut(c,'M29 12L36 21 48 15 40 26 47 32 42 34 34 28 32 37 25 36 30 23ZM18 57L29 41 26 56ZM42 43L58 61 50 61Z',paper);
  cut(c,'M30 42L41 62 33 61ZM47 39L59 51 57 54Z',rose);
  draw(c,-26,-4,1,1,()=>{c.rotate(.15);profile(c,true);});
  draw(c,27,-6,-1,1,()=>{c.rotate(.19);profile(c,false);});
  cut(c,'M-38 31L-32 22-17 32-5 24 1 31-17 43Z',berry);
  cut(c,'M-11 31L-5 24 5 25 6 30-6 37Z',paper);
  cut(c,'M38 30L32 23 17 34 7 31 4 38 22 45Z',mulberry);
  cut(c,'M11 34L6 31-3 32-3 36 8 40Z',paper);
  plum(c,53,55,.73,blush);
}


function atWell(c) {
  // Beam, hemp line, a pail being drawn above the lip.
  cut(c,'M-92 54L57 48 84 54 48 56-78 58ZM-9-12L-5 47H-13L-16-12ZM66-16H74L68 52H60Z',dark);
  cut(c,'M-29-16L-6-49 56-52 84-16 54-19 35-43 15-18Z',blue);
  cut(c,'M-20-23L-5-42 25-45-5-39ZM31-44L50-47 68-24 62-23 49-43ZM17-23H50L54-17H15Z',paper);
  cut(c,'M-36-18L51-20 83-18 84-12-33-13ZM12-17L-11 12-36 22-35 20-14 9 5-17Z',dark);
  disk(c,10,-14,5,dark);disk(c,9,-15,2.5,paper);
  cut(c,'M9-12L11 8M1 12Q10-7 19 13',dark,2.5);
  cut(c,'M-2 10L22 9 19 27 1 27Z',blue);
  cut(c,'M1 13H20V16H1ZM5 24L7 16 8 23ZM12 24L13 16 15 24Z',paper);
  cut(c,'M-12 24L37 20 77 25 67 51H-6Z',dark);
  cut(c,'M-9 26L35 23 67 26 22 29ZM-1 31H19V39H0ZM23 32H50L45 38H22ZM55 31L70 29 67 38H54ZM14 42L34 41 30 47H14ZM39 42L59 41V47H38Z',paper);
  cut(c,'M-62 29L-44 29-47 49-41 52-54 53-56 39-63 50-58 53-74 53Z',dark);
  cut(c,'M-60-5L-40-9-36 24-27 34-79 36-67 20ZM-57 3L-38 15-23 7-19 12-34 24-54 16Z',blue);
  cut(c,'M-52-5L-44 1-40-4-43 7ZM-65 18L-38 22-38 25-67 22ZM-66 31L-60 23-62 31Z',paper);
  cut(c,'M-41 18L-29 1-17 1-18 8-25 8-33 23Z',dark);
  disk(c,-18,4,3,gold);disk(c,-31,17,3.2,gold);
  draw(c,-54,-17,.76,.76,()=>{c.rotate(.3);profile(c,true,dark,blue);});
  cut(c,'M-10 14Q-3 21-8 23Q-12 22-10 14ZM-18 21Q-9 26-14 30Q-19 30-18 21Z','#29718b');
  cut(c,'M-22 32Q-8 33-4 40L-13 37ZM-15 24L-9 30-20 29Z',blue);
}

function back(c,hat,color) {
  cut(c,'M-13 5Q-21-16 0-16Q18-14 13 4L6 11H-7Z',dark);
  if(hat) {
    cut(c,'M-29-10L-11-14-8-27 8-28 12-15 29-10 21-6-26-6Z',dark);
    cut(c,'M-10-17L11-16 12-13H-10ZM-3-23L5-26-4-25Z',paper);
  } else {
    disk(c,0,-15,10,dark);
    cut(c,'M-15-18L17-11 15-8-19-15Z',dark);
    cut(c,'M-11-9L-2-16 9-12-2-13Z',paper);
    plum(c,10,-14,.66,rose);
  }
  cut(c,'M-7 6L-18 9-24 36Q3 42 23 34L17 11 8 6 0 10Z',color);
  cut(c,'M-11 8L-2 11 9 8 1 15ZM-17 29L-10 16-12 30ZM9 17L16 27 15 33Z',paper);
}

function shutters(c) {
  // Two neighbours keep the street in sight but not one another.
  cut(c,'M-93 49L-81-18-56-37 63-35 88-11 90 49ZM-109 51L76 46 109 52Z',dark);
  cut(c,'M-80-21L-63-49 58-52 89-19-3-14Z',blue);
  cut(c,'M-98-17L-69-44-75-24 29-20 61-47 90-23 110-21 91-14-33-13Z',dark);
  cut(c,'M-82-18L-67-29-69-23 72-20 63-37 85-18ZM-66-2H-8V39H-66ZM9-4H65V39H9Z',paper);
  for(let i=0;i<9;i++) {
    const x=-49+i*13;
    draw(c,x,-44,1,1,()=>cut(c,'M0 0L-6 18-3 17Z',paper));
  }
  for(const side of [-1,1]) draw(c,side*39,20,side*.72,.72,()=>{
    c.rotate(.16);
    back(c,side<0,side<0?blue:brick);
  });
  cut(c,'M-99-12L-62-4-66 42-104 34ZM60-8L97-18 102 31 65 42Z',blue);
  cut(c,'M-96-6L-69 0-72 35-100 30ZM67-4L93-10 96 27 71 37Z',paper);
  for(let i=0;i<4;i++) draw(c,0,i*8,1,1,()=>cut(c,'M-97-3L-69 3-69 8-98 2ZM66-1L93-8 95-3 68 4Z',dark));
  cut(c,'M-63 35H64V43H-64ZM-9-5L10-5 8 46H-7Z',dark);
  cut(c,'M-5 0L-2 25-1-2Z',paper);
}

// The open sleeve trails behind the walking figure. Both copies face
// outwards and the two canopies are cut at opposite angles.
function crossing(c,hat) {
  const dye=hat?blue:brick;
  cut(c,'M-15 18L-4 20-11 39-3 41-18 41-21 38ZM0 21L8 20 16 34 24 33 23 38 11 41Z',dark);
  cut(c,'M-11-5L4-6 9 10 20 19 6 24-7 25-25 22-16 8ZM-13-1Q-23 8-34 1L-30 9-42 5Q-33 19-12 5Z',dye);
  cut(c,'M-12-1L0 0 5-4 0 7ZM-15 10L9 8 8 12-16 13ZM-15 18L-9 13-10 21ZM4 14L10 20 8 16Z',paper);
  cut(c,'M14-30L17-30 15 11 12 11Z',dark);
  cut(c,'M-1 2L6 6 13 0 16 4 7 13-2 9Z',dye);
  disk(c,15,1,2.6,gold);
  draw(c,-1,-12,.61,.61,()=>{c.rotate(-.32);profile(c,hat,dark,dye);});
  draw(c,6,-49,1,1,()=>{
    c.rotate(hat?-.14:.12);
    cut(c,'M-46 25Q-35 3-6 2L0-3 5 1Q39 5 48 27Q25 22 0 27Q-23 22-46 25Z',dark,3);
    cut(c,'M-46 25Q-35 3-6 2L0-3 5 1Q39 5 48 27Q25 22 0 27Q-23 22-46 25Z',dye);
    cut(c,'M-34 23L-16 7-28 23ZM-22 23L-7 4-18 22ZM8 4L22 23 17 22ZM13 5L34 24 30 23Z',paper);
    cut(c,hat?'M-9 14Q-6 18 0 14T9 14M-9 19Q-6 23 0 19T9 19':'M-8 15L0 8 8 15 0 21Z',paper,2.4);
  });
  cut(c,'M-31 42L5 39 26 43Z',dark);
}

// Day five is one excuse in two halves. The outstretched fingers and
// the lifted chin point in quite different directions.
function counting(c) {
  for(const [x,y,s] of [[16,41,.77],[48,39,1.08],[-3,41,.5]]) {
    draw(c,x,y,s,s,()=>{
      cut(c,'M-15 0Q-37-35-16-50H17Q34-35 15 0ZM-20-54L20-55 18-48-18-47Z',dark);
      cut(c,'M-18-27Q-16-43-7-43L-15-23ZM-19-38Q2-28 20-38Q6-23-19-38ZM-12-6Q5-2 17-9L13-4-11-2ZM-14-52H11L-1-50Z',paper);
    });
  }
  cut(c,'M-84 43L46 39 82 43 0 45ZM-72 37L-69 13-52 10-37 37-50 36-57 25-62 37Z',dark);
  cut(c,'M-51-9Q-65-11-75 23L-40 26-42 13-24 17-10 6-14 1-25 6Z',blue);
  cut(c,'M-65 8L-45 13-47 16-68 11ZM-43 1L-29-14-24-9-37 10Z',paper);
  cut(c,'M-44 1L-30-14-27-12-27-22-24-21-23-14-17-20-15-18-22-7-34 8Z',dark);
  draw(c,-49,-18,.72,.72,()=>{c.rotate(.16);profile(c,true,dark,brick);});
  cut(c,'M-74 38L-44 39-40 41H-72Z',blue);
}

function pines(c) {
  cut(c,'M-80 57L-50 48-38 22-39-29-33-47-32 2-13-9-12-34-8-26-9-10 18-21 14-12-30 10-35 26-18 15 19 11 5 17-18 20-34 38-41 57ZM-64 52L-57 20-63-21-53-8-49 12-55 53Z',dark);
  for(const [x,y,s] of [[-37,-47,1.15],[-16,-26,1.24],[-60,-13,.81],[-48,7,.65],[4,3,.93]]) {
    draw(c,x,y,s,s,()=>{
      cut(c,'M-35 5L-21-6-12-5 1-15 10-9 18-10 34 5 12 3 3 8-14 2Z','#225152');
      cut(c,'M-22-1L-10-4-1-12-3-5 19 1 1-1-7 1Z',paper);
    });
  }
  cut(c,'M-87 58L68 55 85 60-17 61ZM53 51L47 55 62 55 62 43 54 42ZM31 53L28 56H44V44H36Z',dark);
  cut(c,'M45-7Q37 4 39 12Q25 16 22 45Q41 51 73 44Q68 21 60 13Q62-6 45-7Z',brick);
  cut(c,'M38 16L61 12 62 17 38 20ZM29 42L37 25 34 42ZM50 24L58 43 53 42Z',paper);
  cut(c,'M49 6L32 5 22-11 15-12 21 5 33 14Z',brick);
  draw(c,46,-14,-.81,.81,()=>{c.rotate(-.55);profile(c,false,dark,brick);});
}

function strides(c) {
  // Three wet pairs, getting further apart towards the bottom of the print.
  for(let i=0;i<3;i++) draw(c,0,28+i*15,.66+i*.14,.66+i*.12,()=>{
    cut(c,'M-83 5L-55-6 49-6 81 4 43 7-49 7Z','#92b7a3');
    for(const side of [-1,1]) {
      draw(c,side*30+(i%2?1:-1)*6,0,side,1,()=>{
        cut(c,'M-6 3L-6-2Q0-9 6-2L5 2ZM-5 4H6L4 6H-4Z',side<0?blue:brick);
      });
    }
  });
  for(const side of [-1,1]) draw(c,side*26,-38,side*.94,.94,()=>{
    cut(c,'M-19 21L-3 23 1 57 8 61-5 62-11 40-18 52-17 58-29 55-29 49Z',dark);
    cut(c,'M-19 29L15 27 28 45-16 44Z',side<0?blue:brick);
    back(c,side<0,side<0?blue:brick);
    cut(c,'M-20 20L-28 32-24 40-13 27ZM17 20L28 32 33 31 25 17Z',side<0?blue:brick);
    cut(c,'M-15 28L19 30 16 33-15 31ZM-11 40L-4 35-3 40Z',paper);
  });
  cut(c,'M-7-4L0-8 7-2 2 2-5 0Z',dark);
  cut(c,'M-4-4L0-6 5-2 1 0Z',gold);
}

function letter(c) {
  const teal='#236f71';
  cut(c,'M-64 56L-6 52 56 55 5 59ZM-19 28L-5 27-11 47 0 52-20 54ZM5 27L17 27 14 47 24 54 6 52Z',dark);
  cut(c,'M-7-19Q-36-16-39 9L-25 20-32 34Q1 40 25 32L21 16 31 12Q25-19-7-19Z',teal);
  cut(c,'M-24 30L-19 16-18 29ZM-9-12L9-15 13-11-4-6ZM-33 3L-24-4-28 7Z',paper);
  draw(c,4,-35,.94,.94,()=>{
    c.rotate(-.31);
    cut(c,'M-23 5Q-31-23-3-23Q20-21 17-3L23 3 16 6 14 15 3 18-8 16ZM-17-14Q-34-8-36-19Q-33-32-17-22Z',dark);
    cut(c,'M3 2L13-7 14 0 18 3 13 5 11 12 5 14-2 10Z',paper);
    disk(c,10,2,1.7,dark);disk(c,5,7,2.3,rose);
    cut(c,'M-22-12L-14-21-11-20-17-11-24 12-35 16Z',brick);
    cut(c,'M-10-16L5-20-3-15Z',paper);
  });
  draw(c,-5,9,1,1,()=>{
    c.rotate(-.23);
    cut(c,'M-24-14H23V16L-23 15Z',dark);
    cut(c,'M-21-11H20V13H-21Z',paper);
    cut(c,'M-21-9L0 5 21-9',dark,2);disk(c,0,4,4,brick);
    cut(c,'M-25 1L-17 3-18 9-26 8ZM18-1L24-4 25 2 17 5Z',gold);
  });
}

function doorway(c) {
  // Warm ink reaches beyond the sill. The pairs of shoes have been
  // left turned towards one another, as on the bench.
  cut(c,'M-72 86L-42 48 38 50 79 85 6 91Z','#e9aa54');
  cut(c,'M-72 57L-66-44-17-86 59-57 73 57Z',mulberry);
  cut(c,'M-44 54L-43-36 45-37 41 55Z','#ed942f');
  cut(c,'M-32 56L-17-27 35-29 31 55Z','#ffdb77');
  cut(c,'M-7 63L2-26 26-28 23 62Z',paper);
  cut(c,'M-91-33Q-62-36-40-74L-3-88 27-78Q46-49 88-41L81-33 4-39-62-32Z',mulberry);
  cut(c,'M-73-41L-40-65-50-46 42-46 16-68 52-46 72-42ZM-47-53L-38-71-31-76ZM-26-52L-21-71-15-75ZM7-74L20-51 16-67Z',paper);
  plum(c,-2,-62,1.44,gold);
  for(const sign of [1,-1]) draw(c,0,0,sign,1,()=>{
    cut(c,'M36-31L63-21 65 56 38 46Z',berry);
    cut(c,'M43-23L59-17 59 17 43 12Z',gold);
    cut(c,'M48-28V14H51V-28ZM54-20V18H56V-20ZM39-11L61-5 60-2 39-8ZM37 1L62 6 62 9 37 4Z',mulberry);
    disk(c,45,26,2,gold);
    for(let i=0;i<2;i++) draw(c,17+i*18,71-i*3,1,1,()=>{
      c.rotate(-.32);
      cut(c,'M-8 6Q-9-13 0-11Q7-12 8 6L6 11-7 10Z',sign<0?blue:brick);
      cut(c,'M-4 6L-5 0Q0-8 4 0L4 6Z',paper);
    });
  });
  cut(c,'M-81 54L67 51 85 55 38 57ZM-64 89L0 86 75 91Z',mulberry);
}

export const pictures={
  well:atWell,shutters,over:c=>crossing(c,true),under:c=>crossing(c,false),
  bench:oneBench,jars:counting,pines,steps:strides,letter,home:doorway
};

export function stories(c,days,vertical,today) {
  c.save();
  for(const site of sites(vertical,today)) {
    if(!days.includes(site.day)) continue;
    c.globalAlpha=today===8||today===site.day?1:.84;
    const {x,y,scale,mirror,name}=site;
    upright(c,x,y,vertical,()=>draw(c,0,0,scale*mirror,scale,()=>pictures[name](c)));
  }
  c.restore();
}
