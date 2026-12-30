import { shape, light, place } from './cuts.js';
import { signs } from './people.js';

export const skyOf = level => 'ciimimimi'[level.number - 1] ?? 'i';

// Top left cell, width and depth. The two sides of the street are closed to
// each other in 3 and 5. By the kiln the two roof lines almost touch.
const town = [
  [],
  [['vermilion',2,0,2],['indigo',0,1]],
  [['indigo',0,0,2,2],['vermilion',3,0,2,2],['hills',0,3,2],['pines',0,4],['well',1,4],['stones',2,4],['jars',4,3],['wall',4,4]],
  [['indigo',0,0,2],['vermilion',4,0],['bench',0,2]],
  [['indigo',0,0,2],['vermilion',3,0,2],['pines',4,1],['wall',4,2],['rice',0,4,2],['lantern',4,4]],
  [['indigo',0,0],['vermilion',1,0],['pines',4,0],['lantern',4,3],['hills',4,4]],
  [['indigo',3,0,2],['pines',5,0],['vermilion',5,1],['well',0,2],['jars',3,2],['stones',5,2],['rice',0,4],['bench',3,4],['lantern',5,4]],
  [['hills',0,0,2],['pines',3,0],['lantern',5,0],['bench',5,3],['indigo',3,4],['vermilion',4,4],['jars',5,4]],
  [['pines',0,3],['lantern',4,4]],
];

export function townOf(level) {
  return (town[level.number-1] ?? []).map(([motif,x,y,w=1,h=1]) => ({
    motif,x,y,w,h, shut:level.number === 3 || level.number === 5,
  }));
}

const ground = shape('M2 90Q31 84 65 87L95 84 99 90 65 92 79 95 12 94 33 92ZM6 96L39 96 13 98ZM58 98L88 93 96 95Z');
const bank = light('M15 90L51 88 40 91ZM72 89L93 87 83 90Z');
const wall = [
  shape('M2 42Q50 48 98 40L98 58 92 59 92 90 7 91 7 61 2 60Z'),
  light('M5 52Q44 59 95 51L94 55Q50 61 6 56ZM9 66L34 65 37 68 8 69ZM45 65L87 63 88 67 44 68ZM24 74L68 72 62 77 25 78ZM10 82L41 80 43 84 13 85ZM54 81L85 80 88 82 54 84Z'),
  light('M12 45L8 52 15 51ZM36 47L34 53 38 53ZM58 47L56 53 61 52ZM84 45L82 51 87 51Z'),
];

function shop({motif,shut,w,h}) {
  const red = motif === 'vermilion', wide = w > h;
  const roof = red ? 'M0 39Q20 47 34 11L28 5Q48 11 74 4L69 12Q78 40 99 37L93 48Q53 56 6 50Z'
    : 'M0 38Q16 44 23 12L17 3Q47 10 80 4L75 12Q83 41 100 37L94 49Q46 55 5 48Z';
  const tiles = Array.from({length:11},(_,i) => {
    const x = i*8 + 10, a = (50-x)*(red ? .62 : .4);
    const y = 45 - .0025*(50-x)**2;
    return `M${x} ${y-2}Q${x+a*.71} 31 ${x+a} 14Q${x+3.6+a*.71} 32 ${x+3.7} ${y-2}ZM${x} ${y}l4 .3 -1 2 -3 -.3Z`;
  }).join('');
  const shutters = shut
    ? 'M12 56H56V60H12ZM13 82L54 80V84H13ZM16 63L19 62 18 80 16 78ZM23 62L25 62 26 71 23 74ZM32 60H36V81H32ZM43 61L45 63 44 79 42 78ZM49 62L52 62 51 74ZM13 72L31 70 31 73 12 75M37 69L55 68 55 71 37 72'
    : 'M9 59L17 53 18 83 10 80ZM21 58H55V84H21ZM57 56L63 59 61 82 57 84Z';
  const windows = shape('M21 56H54V62H21ZM27 61H30V83H27ZM37 61H40V84H37ZM20 69L41 68V71L20 72ZM46 64H51V77H46ZM18 78H39V80H18Z');
  const facade = [
    shape('M8 45H90L89 89 10 90ZM3 85L94 84 98 92 6 94Z'),
    light(shutters),
    ...(!shut ? [windows] : []),
    light(roof,4), shape(roof),
    light('M3 40Q44 52 97 39Q71 52 5 44ZM25 10Q51 14 75 9L73 13Q56 16 28 13Z' + tiles),
    light('M59 44L94 42 94 86 78 82 60 87Z'),
    shape('M62 47L92 45 90 82 77 78 63 82Z','badge'),
    light('M64 49L89 47 81 50ZM65 77L78 73 87 77 78 76Z'),
    place([light(signs[motif],6)],77,62,.56,wide ? .89 : .72),
    light('M5 89L41 86 64 90ZM77 86L94 84 87 87ZM10 55L12 53 11 68ZM57 55L60 53 58 66Z'),
  ];
  if (!shut) return facade;
  // On either side of the road the end wall steps down towards the crossing.
  return [
    place(wall,red ? 0 : 70,28,.3,.69),
    place(facade,red ? 100 : 0,0,red ? -.8 : .8,1),
    shape(red ? 'M0 51L4 46 21 49V54Z' : 'M79 52V47L97 45 100 50Z'),
  ];
}

// Chisel away slivers on the lit side of a bent pine. Three separate tiers
// let the trees read in silhouette on a small proof.
const pine = [
  shape('M39 93L49 68 43 38 56 29 55 60 72 50 58 68 51 86 70 93Z'),
  shape('M48 8L57 3 59 10 69 9 77 18 86 22 63 27 48 24 22 33 27 23 38 20 36 15Z M38 28L61 32 72 29 85 41 98 43 91 48 66 49 46 43 8 55 12 44 20 42 27 32Z M31 51L48 56 43 69 2 76 12 64 19 63 21 58ZM67 54L82 53 94 63 79 67 61 64Z'),
  light('M29 24L51 17 44 22ZM56 13L71 17 66 18ZM18 46L39 37 32 43ZM55 35L77 42 60 41ZM15 69L35 60 31 65ZM45 89L54 64 51 82Z'),
];
const hills = [
  shape('M1 82L4 61 19 30 29 47 47 10 66 45 77 26 94 53 99 83Z'),
  light('M7 68L19 35 20 47ZM23 76L47 16 43 36 50 32 62 54 47 46 42 55 39 49ZM61 66L77 32 78 48ZM79 36L91 54 85 51ZM27 63L34 52 29 62ZM50 21L56 31 55 34ZM64 49L69 46 66 52ZM73 55L77 49 75 57ZM9 59L13 49 13 53Z'),
  shape('M2 77Q20 65 45 77Q76 55 99 72L97 88 4 91Z'),
  light('M1 75Q25 60 46 73Q71 52 99 68L98 72Q73 59 47 80Q25 68 2 79ZM10 81Q23 73 38 81Q24 78 10 84M58 79Q79 67 89 76Q81 73 58 83Z'),
];
const jar = [
  shape('M22 11Q51 4 78 11L77 21 72 24Q112 43 79 89Q56 97 24 90Q-10 43 29 25L22 21Z'),
  light('M23 18L78 17 62 22 30 21ZM28 31Q8 44 21 69Q16 43 38 30ZM25 76Q51 85 81 73L74 80Q49 88 25 76ZM13 44Q48 54 74 43L69 49Q50 58 12 48ZM28 14Q43 10 64 14ZM15 60Q42 65 57 58L48 63Q30 66 15 60ZM18 64L23 72 20 71ZM73 30L82 39 77 37Z'),
];

const blossom = [
  shape('M-2-8Q-7-17-14-10T-12 0Q-20 3-14 11T-2 10Q1 20 9 13T11 4Q21 1 15-6T6-7Q9-16 1-16T-2-8Z','badge'),
  light('M-5 1L-1-5 5-2 3 4-3 6Z'),
];
const motifs = {
  pines: [place(pine,3,26,.54,.72),place(pine,34,0,.66,1)],
  hills, wall,
  jars: [place(jar,0,31,.51,.65),place(jar,37,2,.62,.95)],
  stones: [
    shape('M37 9L66 6 76 15 64 24 36 22 32 17ZM13 35L41 31 51 42 41 49 9 49 5 41ZM58 53L79 44 95 57 84 66 57 65 52 60ZM18 78L42 71 52 85 37 94 13 90 6 83Z'),
    light('M35 17L61 11 51 16ZM14 40L36 35 30 40ZM62 56L78 48 78 53ZM13 84L40 76 30 83Z'),
  ],
  well: [
    shape('M19 76L20 23 12 23 27 6 76 5 92 22 81 21 81 77 74 75 74 24 26 24 26 76ZM10 58Q55 46 91 59L86 89 15 89Z'),
    shape('M30 30H69V38H53V49H49V37H30ZM33 35V49H29V35ZM40 45H60L56 58H44Z'),
    light('M41 32L54 31 52 34ZM43 48L57 47 55 50 43 51ZM24 17L37 8 35 13ZM59 7L63 12 67 12ZM41 25L69 27 48 28Z'),
    light('M22 16L75 11 80 15ZM13 60Q45 68 90 59L89 64Q45 73 14 65ZM16 74H48V78H17ZM55 72L83 71V76H55ZM30 80H36V88H32Z'),
  ],
  rice: [
    shape('M2 71L24 15 77 13 99 84 37 93Z'),
    light('M25 21L71 17 76 31 21 33ZM20 39L79 37 84 52 15 55ZM12 61L86 57 92 77 39 83 9 71Z'),
    shape([22,43,65].map((y,i)=>[30-i*6,50,68+i*6].map(x=>`M${x} ${y+12}l-7 -10 6 3 2 -9 2 8 6 -4 -6 12Z`).join('')).join('')),
  ],
  bench: [
    shape('M5 5Q13 15 31 19L46 9 38 20Q45 24 67 21L81 14 75 22 98 25Q78 27 65 25L57 32 58 25Q18 28 2 15ZM15 16L26 35 15 29Z'),
    place(blossom,28,17,.5),place(blossom,51,11,.37),place(blossom,72,25,.47),place(blossom,90,14,.33),
    shape('M10 56L83 52 98 66 6 71ZM18 66L28 65 25 89H14ZM73 63L83 61 91 86H80ZM22 44L26 65H33L31 42ZM67 41L68 56H74L77 37ZM14 36L84 31V45L16 52Z'),
    light('M20 42L79 35 74 39ZM16 61L86 57 63 62ZM22 66L94 62 89 65Z'),
    shape('M36 76L31 82 39 80ZM62 77L70 72 67 77Z','badge'),
  ],
  lantern: [
    shape('M18 89L23 14 28 7 32 85 41 89ZM9 16L90 10 88 18 11 23ZM30 39L49 15 57 16 32 47ZM65 15H70V32H65Z'),
    shape('M53 28L79 27 80 34Q100 52 80 69L79 75 71 75 74 89 65 90 66 75 54 75 54 69Q35 54 54 34Z','badge'),
    light('M51 37L82 36 80 40 53 41ZM50 46L86 44 85 50 49 52ZM50 56L85 55 81 61 53 62ZM56 66L78 65 76 69 57 70Z'),
  ],
};

export function townCut(piece) {
  const { motif } = piece;
  const art = motifs[motif] ?? shop(piece);
  return motif === 'stones' ? art : [...art,ground,bank];
}
