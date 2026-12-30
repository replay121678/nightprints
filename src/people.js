import { shape, light, place } from './cuts.js';

// A square of 100 units, centred on the ferrule. Keep the badges broad even
// where the slope of the tray makes a circle look like a narrow oval.
export const signs = {
  clear: 'M-13 0A13 12 0 1 1 13 0A13 12 0 1 1-13 0Z',
  indigo: 'M-17-6Q-9-11 0-6T17-6M-17 6Q-9 1 0 6T17 6',
  vermilion: 'M0-13L17 0 0 13-17 0Z',
  plum: 'M0-13V13M-15 0H15M-11-9L11 9M-11 9L11-9',
};
const dome = 'M-48 39Q-46 14-13 7L-3 5-2 1 2 1 3 5Q42 9 48 39Q36 32 25 37Q14 32 0 37Q-12 32-25 37Q-36 33-48 39Z';
const ribs = 'M-44 35Q-34 15-17 12Q-33 20-39 34ZM-30 35Q-28 22-18 13Q-25 25-26 36ZM26 36Q25 23 18 12Q28 20 30 35ZM39 34Q34 20 19 13Q37 21 44 35Z';
function canopy(ink, angle) {
  return place([
    shape(dome,'canopy'), shape(ribs,'ribs'), shape(dome,'rim',3.6),
    ...(ink ? [place([shape(signs[ink],'sign',ink === 'plum' ? 4.4 : 5.4)],0,21,1,.82)] : []),
  ],0,0,1,1,angle);
}

// Each keeper faces right before setting the cut. Tip the hat up for a quarrel
// and down for the first walk home. Leave a chip of white for a cheek.
function tallHead(tilt) {
  return place([
    shape('M-10 0L8-1 12 5 9 6 8 11 3 11 4 17-7 16-6 10Q-12 7-10 0'),
    light('M-1 1L6 1 10 4 7 5 7 8 3 11-3 7-2 5Z'),
    shape('M-22-3L-9-4-7-14 7-14 9-4 21-3 24 0Q-1 4-24 0Z'),
    light('M-8-6L8-6 8-4-8-4ZM-5-12H1L-4-10-6-8Z'),
  ],0,0,1,1,tilt);
}

const palm = [
  shape('M5 2L17 7 23 4 27 5 31 2 36 4 47 3Q47 9 35 10L18 17 3 12Z'),
  light('M16 8L21 5 25 12 19 14Z'),
  shape('M34-4L37-11 39-5 37-3ZM43-8L47-13 46-7Z'),
];

function longCoat(pose, dry) {
  const vain = pose === 'flourish', huffy = pose === 'aloof', shy = pose === 'shy';
  return [
    // Shoes, swinging tails, collar and the loose end of the belt.
    shape(vain ? 'M-10 25L-24 32-30 30-33 33-24 39-4 29M4 25L10 39 23 38Q24 34 15 34L11 24'
      : 'M-10 24L-15 35-14 39-1 39Q0 35-7 34L-3 24M3 25L5 39 19 39Q19 35 11 34L10 22'),
    shape('M-5 0L7 1 12 14 10 17 16 32-5 31-4 24-9 31-21 29Q-12 22-11 9Z'),
    shape('M-9 7Q-23 8-26 0L-19 3-21-2Q-14 3-5 2Z'),
    light('M-6 1L2 6 6 1 2 11ZM-9 13L10 11 10 14-10 16ZM-14 27L-7 17-9 26ZM4 17L10 28 7 28Z'),
    place([tallHead(shy ? 13 : huffy ? -17 : vain ? -11 : -3)],huffy ? 3 : 0,-9),
    ...(dry ? palm : vain ? [
      shape('M4 3L14 6 24-1 28-10 39-13 40-9 32-6 31 3 19 15 6 10Z'),
      light('M22 0L25-3 31 1 28 5Z'),
    ] : [
      shape('M4 4L14 9 21 3 24 7 16 17 4 12Z'),
      light('M2 6L14 12 19 9 16 14 7 12Z'),
    ]),
  ];
}

// Topknot and hair stick, rolled sleeves, an apron tied over a bell-shaped skirt.
function knot(pose) {
  const proud = pose === 'proud' || pose === 'aloof';
  return place([
    shape('M-13-6Q-15-16-7-16Q2-16-1-7L-4-3ZM-19-6L2-10 1-7-19-3Z'),
    shape('M-12 4C-18-8 5-13 10-2L15 3 11 4Q12 11 4 11L5 15-8 14-6 10Z'),
    light('M-3 2Q4 1 5-4L11 2 8 4 7 7 1 8Z'),
  ],0,-9,pose === 'glance' ? -1 : 1,1,proud ? -15 : pose === 'shy' ? 13 : 2);
}

function apron(pose, dry, pair = false) {
  return [
    shape('M-16 21L-17 32-5 32-6 29-11 28-9 21M6 22L7 32 21 32Q21 28 14 28L15 20'),
    shape('M-6-1Q-18 0-20 9L-15 11Q-22 16-24 24Q-1 29 24 24Q22 16 17 12L19 8Q16 0 6-1Z'),
    light('M-7 0L-1 6 7 0 2 9 9 10 17 22Q9 25-7 22L-6 13-12 11-13 8-5 9Z'),
    shape('M-6 13L7 12 2 15-6 15ZM3 17L9 16 10 20 5 21Z'),
    ...(pair && dry ? [place(palm,-7,1,-.59,.86)] : [
      shape('M-15 1Q-28 0-28 11L-15 19-12 14-20 10-17 6Z'),
      light('M-26 8L-20 6-17 11-23 14Z'),
    ]),
    knot(pose),
    ...(dry && !pair ? palm : pose === 'proud' ? [
      shape('M12 2L22 0 31-11 30-16 34-18 37-11 29 5 14 11Z'),
      light('M20 0L24-4 30 0 26 5Z'),
    ] : [
      shape('M14 3Q24-4 26 6L15 17 10 13 17 9Z'),
      light('M16 9L21 6 24 10 19 14Z'),
    ]),
  ];
}

function child(dry) {
  return [
    shape('M-15 79L-17 88-24 89-24 95-10 95-6 79M3 79L10 96 23 94Q25 89 16 89L13 78'),
    shape('M-19 61Q-22 46-9 41Q4 38 12 51L17 55 10 57 7 62 16 68 23 85Q-4 88-28 83L-17 68-25 67Z'),
    light('M-9 51L-5 48-5 52 1 48 1 51 5 50 8 53 12 54 8 56Q7 62-2 61L-7 58ZM-14 51Q-14 44-4 44L-10 47Z M-16 61L0 67 7 62 4 70-1 71ZM-21 81L-14 70-17 80ZM5 72L10 80 7 79Z'),
    shape('M4 54L7 53 6 56 4 56ZM-16 62L-33 65-30 77-12 71Z'),
    light('M-30 66L-27 65-25 74-28 75ZM-10 72L-3 73-4 79-11 78ZM-16 87L-10 87-11 89-16 89ZM8 88L14 87 15 89 9 90Z'),
    ...(dry ? [place(palm,2,60)] : [
      shape('M6 65L22 56 27 67 12 73Z'),
      light('M18 60L21 58 25 67 22 69Z'),
    ]),
  ];
}

export function poseOf(ink, number) {
  if (ink === 'plum') return ({4:'shy',6:'sharing',7:'bustle',8:'lean'})[number] ?? 'sharing';
  if (!ink || ink === 'clear') return 'puddle';
  return ({2:'flourish',3:'aloof',4:'glance',5:'aloof',6:'proud',7:'bustle',8:'home'})[number] ?? 'walk';
}

export function guest(ink, number, dry = false) {
  const pose = poseOf(ink,number), pair = ink === 'plum';
  const left = ink === 'indigo' ? number !== 7 : ink === 'clear' || number === 7;
  const lean = pose === 'lean', shy = pose === 'shy';
  const tilt = dry ? -6 : pair ? 0 : pose === 'aloof' ? 5 : pose === 'flourish' ? -5 : -2;
  const rod = pair ? (lean ? -22 : 0) : ink === 'indigo' ? (pose === 'flourish' ? 28 : 24) : 19;
  const body = pair ? [
    place(longCoat(pose,false),lean ? -14 : -20,62,.85,.89,lean ? 12 : shy ? -4 : 0),
    place(apron(pose,dry,true),lean ? 12 : 20,67,-.9,.91,lean ? -10 : shy ? 4 : 0),
  ] : ink === 'indigo' ? [place(longCoat(pose,dry),-3,62,1,.89,pose === 'flourish' ? 7 : 0)]
    : ink === 'vermilion' ? [place(apron(pose,dry),-2,67,1.09,.91,pose === 'aloof' ? -5 : 0)] : child(dry);
  return [
    shape('M-42 96L29 94 44 96 23 98-14 99ZM-38 91L-21 92-36 94ZM28 90L40 92 25 93Z'),
    place([shape(`M${rod} 30L${rod} 67q0 7-6 5l-2-3`,'ink',3.5), ...body],0,0,left ? -1 : 1,1),
    canopy(ink,tilt * (left ? -1 : 1)),
  ];
}
