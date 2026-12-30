import * as T from 'three';
import { carve } from '../cuts.js';
import { townCut } from '../town.js';
import { seeded } from '../scene/type-case.js';
import { keeper, sign, cut, disk, draw, grass, motif } from '../open/prints.js';
import { paint, halo, inks } from './paths.js';

const soot='#152c38', gilt='#ffcf71', ivory='#fff0c9', pine='#163f42', red='#c13d22';
const roofs=['#183341','#233745','#813827','#425956'];
function house(c,kind) {
  const shop=kind==='indigo'||kind==='vermilion', night=kind==='dark';
  const color=shop?inks[kind]:roofs[Number(kind.at(-1))]??soot;
  const timber=night?'#385263':'#5e3527', paper=night?'#537178':'#f4cb8e';
  // Lintel, plaster bays, footings, the hand cut lattice of the lit doors.
  cut(c,'M9 91L11 40 90 40 92 92Z',timber);
  cut(c,'M15 54H43L42 87H15ZM58 54L87 53V87L58 87Z',paper);
  cut(c,'M19 57H39V84H19ZM62 56H83V84H62Z',soot);
  cut(c,'M21 59H37V79H21ZM64 58H81V79H64Z',night?'#efa953':'#ffbb48');
  cut(c,'M22 60H36V71L22 77ZM65 59H80L65 76Z','#ffef96');
  cut(c,'M25 57L27 56V81L25 78ZM31 58L33 57V80L31 82ZM19 65H40L38 67H20ZM17 71L40 70V73H18ZM68 57H70V80H68ZM74 57H76V80H74ZM63 63H82L81 66H64ZM63 71H81L82 73H63Z',timber);
  cut(c,'M8 88L93 87 99 95 1 96ZM8 51V45H93V54ZM44 56L56 55 55 87H44Z',soot);
  cut(c,'M11 89L90 88 93 90H12ZM16 85L41 84 41 86ZM9 53L44 52 39 54ZM47 55L53 54 54 84 51 80Z',paper);
  const roof='M1 38Q18 46 29 14L23 8Q46 14 76 7L71 13Q79 43 99 36L95 47Q56 57 6 48Z';
  cut(c,roof,soot,3);cut(c,roof,color);
  cut(c,'M4 40Q50 54 97 39L94 42Q49 55 6 43ZM26 10Q52 17 74 9L71 13Q52 19 29 13Z',ivory);
  for (let i=-5;i<=5;i++) {
    const a=50+i*3.9, b=49+i*7.3;
    const y=45-i*i*.2;
    cut(c,`M${a} 16Q${a+i*.5} 29 ${b} ${y}Q${a+i*1.4+3} 31 ${a+1.4} 15Z`,i<-2?'#eed6aa':'#90aca7');
    disk(c,b,y+3,1.45,ivory,1);
  }
  if(shop) {
    cut(c,'M53 46L89 44 89 90 70 84 54 89Z',soot,3);
    cut(c,'M53 46L89 44 89 90 70 84 54 89Z',ivory);
    cut(c,'M55 48L87 47 86 86 70 81 56 86Z',color);
    sign(c,kind,71,65,18,color,ivory);
    cut(c,'M57 51L84 49 63 53ZM62 80L71 77 82 81 71 80Z',gilt);
  }
}
function lamp(c) {
  cut(c,'M47 0H52V27H47ZM30 22H70V33H30ZM33 72L68 71 64 80H54L59 97 48 92 43 98 46 80H35Z',soot);
  cut(c,'M31 26Q-4 46 31 74L68 73Q102 46 69 26Z','#ae301d');
  disk(c,50,49,29,'#ff8622',21);
  disk(c,46,48,22,'#fff392',20);
  cut(c,'M20 37H80L79 40H21ZM16 48L86 47 85 50H17ZM21 58H80L79 61H22ZM28 67H72L69 69H31Z','#aa411f');
}
function maple(c) {
  cut(c,'M33 97L48 79 43 59 16 40 45 52 50 27 58 25 52 67 83 44 71 61 54 75 54 88 68 96Z',soot);
  const rnd=seeded(23);
  for(const [x,y,r] of [[31,55,21],[70,49,24],[21,36,18],[62,30,31],[40,18,19]]) {
    for(let j=0;j<44;j++) {
      const a=rnd()*Math.PI*2, b=rnd()*r;
      draw(c,x+b*Math.cos(a),y+b*.55*Math.sin(a),.46+rnd(),.4+rnd()*.65,()=>{
        c.rotate(rnd()*.8-.4);
        cut(c,'M-9 2L-5-3-1-3-2-6 3-4 6-5 10 1 6 4-2 5Z',
          j<23?'#782e2a':j%5?'#c04421':'#ec8835');
      });
    }
  }
}
function tree(c,shade) {
  const rnd=seeded(39);
  cut(c,'M21 96L43 86 51 68 29 51 58 34 59 17 66 15 64 36 42 51 62 69 54 88 71 97Z',soot);
  cut(c,'M46 89L56 70 53 84ZM35 52L51 40 40 51 48 61Z','#d7a461');
  for(const [x,y,r] of [[67,57,28],[28,43,27],[78,33,18],[52,26,27],[62,13,21]]) {
    draw(c,x,y,r/25,r/26,()=>{
      cut(c,'M-31 7L-19-2-13-2-8-10 4-12 12-7 19-8 29 4 13 7 9 4 4 7-17 9-14 5Z',shade);
      for(let i=0;i<20;i++){
        const x=rnd()*39-21,y=rnd()*10-11+Math.abs(x)*.26;
        cut(c,`M${x} ${y}l-5 6 9 -5Z`,i%3?'#578579':'#aec298');
      }
    });
  }
}
function cat(c) {
  cut(c,'M7 98L9 66H95V98Z','#c28955');
  cut(c,'M3 68Q50 72 98 66L98 58 4 60Z',soot);
  cut(c,'M8 63L94 61 56 65ZM12 75H40V78H12ZM45 76H76V78H45ZM34 88H91V90H34Z',ivory);
  cut(c,'M51 62Q36 51 50 35L45 15 55 21Q62 19 65 21L77 13 74 34 65 42 73 61Z',soot);
  cut(c,'M52 53Q24 65 30 41T21 22Q33 21 24 44T54 62',soot);
  disk(c,55,30,2,gilt);disk(c,67,29,2,gilt);
  cut(c,'M52 38L68 37 66 40 54 41Z',red);
}
function rail(c) {
  cut(c,'M0 47Q52 26 100 47V58Q50 41 0 58Z',soot);
  cut(c,'M0 49Q52 30 100 49Q53 35 0 52Z',gilt);
  for(let i=0;i<5;i++) {
    const x=3+i*23.5,y=13+(i-2)**2*2;
    c.fillStyle=soot; c.fillRect(x-1.65,y,3.3,67);
    disk(c,x,y,3,soot,7);disk(c,x-.5,y-2,1.65,gilt,4);
  }
  cut(c,'M0 75Q50 53 100 75V98L90 99Q52 58 10 99L0 96Z',soot);
  cut(c,'M0 79Q50 59 100 77Q50 65 0 83Z',ivory);
}

function fence(c) {
  cut(c,'M6 52L94 51 90 97 11 97Z','#523b2c');
  cut(c,'M14 54H87L86 90 14 92Z','#dfc396');
  cut(c,'M14 70L24 68 33 73 46 64 54 74 75 69 79 72 87 67 88 96 12 95Z','#5c6259');
  cut(c,'M12 79L85 76 85 79 73 79 71 95 68 95 70 78 37 81 36 94 32 94 34 81 11 83Z','#b19e76');
  cut(c,'M2 39Q38 52 98 36L94 56Q59 68 5 58Z',soot);
  cut(c,'M4 43Q60 54 97 39L71 51 11 49Z',ivory);
  for(let i=9;i<97;i+=12)disk(c,i,54-(i-41)**2*.002,2.7,'#8faca3',3.6);
}

function bamboo(c) {
  for(const [x,a] of [[15,-.24],[40,.12],[63,.35]]) {
    draw(c,x,95,.8,.86,()=>{
      c.rotate(a);
      cut(c,'M0 0L-2 -83 1 -97 5 -53 7 0Z',pine);
      cut(c,'M-4 -68L8 -67 5 -64 -2 -65ZM-4 -31L9 -29 8 -26 -3 -27Z',gilt);
      cut(c,'M2 -79Q-25 -94 -32 -63L-12 -78 -24 -49 1 -77Q25 -60 20 -47L25 -68 31 -60Q23 -79 2 -79ZM0 -42Q-24 -49 -27 -28L-12 -40 -20 -26Z','#345c42');
    });
  }
}
export function block(c,name) {
  if(name.startsWith('roof')||['indigo','vermilion','dark'].includes(name)) house(c,name);
  else if(name==='lamp')lamp(c);
  else if(name==='maple')maple(c);
  else if(name==='pine'||name==='near')tree(c,name==='pine'?pine:'#0a2530');
  else if(name==='cat')cat(c);
  else if(name==='fence')fence(c);
  else if(name==='bamboo')bamboo(c);
  else if(name.startsWith('flag')) {
    const who=name==='flag-i'?'indigo':'vermilion';
    cut(c,'M5 2H94V15H87V95L50 81 12 95V16H5Z',soot);
    cut(c,'M14 8L85 7V89L50 74 16 89Z',inks[who]);
    sign(c,who,50,42,39,inks[who],ivory);
    cut(c,'M14 9L86 6 82 11L14 14ZM18 78L50 68 84 79 51 73Z',gilt);
  }
  else if(name==='rail')rail(c);
  else if(name==='reeds') {
    for(let i=0;i<6;i++)grass(c,21+i*12,93-i%3*5,1.1+i%3,['#254438','#8b962f','#e3be63'][i%3]);
  } else if(name==='sprig') {
    grass(c,53,91,2,'#284537');
    grass(c,37,94,1.5,'#527742');
    for(const [x,y] of [[21,59],[62,73],[76,48],[50,35]]){
      disk(c,x,y,9,red);disk(c,x-2,y-1,4,gilt);
    }
  } else if(name==='home')motif(c,name,50,50,98);
  else if(name.startsWith('walker')) {
    const [,who,n,wet]=name.split('/');
    keeper(c,who,50,99,98,Number(n),false,!!wet);
  } else carve(c,townCut({motif:name}),{ink:name==='wall'?'#5d4536':soot,light:ivory,badge:red});
}

const plates=new Map(),plane=new T.PlaneGeometry(1,1).translate(0,.5,0);
function plate(name) {
  if(plates.has(name))return plates.get(name);
  const scale=name.startsWith('walker')||['indigo','vermilion','home'].includes(name)?6:4;
  const map=paint(scale*112,scale*112,(c,w,h)=>{
    c.scale(scale,scale);c.translate(6,6);
    block(c,name);
    // A pale bevel on the face and a warm sliver at the cut, both
    // following the silhouette (including the spaces between the ribs).
    const copy=document.createElement('canvas');
    copy.width=w; copy.height=h;
    const b=copy.getContext('2d');
    b.drawImage(c.canvas,0,0);
    b.globalCompositeOperation='source-in';
    c.resetTransform();c.globalCompositeOperation='destination-over';
    for(const [dy,color] of [[0,ivory],[2.15*scale,'#86532f']]){
      b.fillStyle=color; b.fillRect(0,0,w,h);
      const r=scale*(name.startsWith('walker')?.68:1.72);
      for(let j=0;j<12;j++) c.drawImage(copy,Math.sin(j*.524)*r,Math.cos(j*.524)*r+dy);
    }
    c.globalCompositeOperation='source-atop';
    const g=c.createLinearGradient(0,0,125,h);
    g.addColorStop(0,'#fff4bf18');g.addColorStop(.72,'#70211303');g.addColorStop(1,'#201c3040');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    const rnd=seeded(148);
    for(let i=0;i<2800;i++){
      c.fillStyle=i%3?'#16122333':'#fff8cf47';
      c.fillRect(rnd()*w,rnd()*h,rnd()*scale*1.15,1+rnd()*scale*.6);
    }
  });
  plates.set(name,map);return map;
}

// Stationary scenery shares the same cut, material and texture many
// times. Keep the individual transforms, submit each edition in one draw.
// The actors and folding joints are added only after this pass.
export function bindScenery(scene) {
  scene.updateMatrixWorld(true);
  const groups=new Map();
  scene.traverse(o=>{
    if(!o.isMesh||!o.material.map||o.matrixWorld.determinant()<0)return;
    const m=o.material;
    const key=[o.geometry.uuid,m.map.uuid,m.color.getHex(),m.opacity,m.alphaTest,m.blending].join();
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(o);
  });
  for(const list of groups.values()) {
    if(list.length<2)continue;
    const {geometry,material}=list[0];
    const batch=new T.InstancedMesh(geometry,material,list.length);
    list.forEach((obj,i)=>{
      batch.setMatrixAt(i,obj.matrixWorld);
      obj.removeFromParent();
    });
    scene.add(batch);
  }
}

export function pop(parent,name,x,y,h,w,size=w,{angle=0,tint=0xffffff,shadow=.42,lean=.32,flip=false}={}) {
  const map=plate(name), base=new T.Group();
  base.position.set(x,h,y);
  // Keep fractional coverage at the cut. A binary alpha test changes
  // the silhouette by whole pixels as the camera or the hinge moves.
  const front=new T.Mesh(plane,new T.MeshBasicMaterial({map,color:tint,transparent:true,
    alphaTest:.028,side:T.DoubleSide,forceSinglePass:true}));
  front.scale.set(w*1.12*(flip?-1:1),size*1.12,1);
  front.position.y=-.085*size;
  const hinge=new T.Group();
  hinge.rotation.order='YXZ';
  hinge.rotation.y=angle;
  hinge.rotation.x=-lean;
  hinge.add(front);
  base.add(hinge);
  // Project the actual openwork onto the horizontal surface along the
  // lantern light. The projected height falls with the paper hinge.
  const shade=new T.Mesh(plane,new T.MeshBasicMaterial({map,color:0x0a1720,
    transparent:true,opacity:shadow,forceSinglePass:true,depthWrite:false,side:T.DoubleSide}));
  if (shadow) {
    base.add(shade,halo(0,0,.004,w*1.18,w*.36));
    shade.matrixAutoUpdate=false;
  }
  function fold(factor) {
    hinge.rotation.x=-lean-(Math.PI*.5-lean)*factor;
    if(shadow) {
      front.updateMatrix();hinge.updateMatrix();
      shade.matrix.set(1,.53,0,0, 0,0,0,.006, 0,.72,1,0, 0,0,0,1)
        .multiply(hinge.matrix).multiply(front.matrix);
      shade.matrixWorldNeedsUpdate=true;
    }
  }
  fold(0);
  parent.add(base);
  return {base,hinge,front,fold};
}
