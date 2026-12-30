import * as T from 'three';
import { seeded } from '../scene/type-case.js';
import { cut, disk, draw, grass, road, ripples } from '../open/prints.js';
import { paint, halo, flat } from './paths.js';

export function wash(c,y,h,colors) {
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function dust(c,w,h,count) {
  const rand=seeded(93);
  for(let i=0;i<count;i++){
    c.fillStyle=i%3?'#fff4c328':'#040f2e33';
    c.fillRect(rand()*w,rand()*h,rand()*4,1+rand()*1.6);
  }
}
// Keep the falloff with the set, including in the stored colour pass.
// A CSS radial gradient over both full-size canvases was being painted
// again by WebKit for every single shower frame.
function falloff(stage) {
  const edge=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 st;
    void main(){
      float r=length((st-vec2(.51,.48))*vec2(1.386,1.36));
      float a=.11*smoothstep(.34,.59,r)+.51*smoothstep(.59,1.,r);
      float v=.10*smoothstep(.68,1.,st.y)+.208*smoothstep(.7,1.,1.-st.y);
      gl_FragColor=vec4(.032,.103,.196,a+(1.-a)*v);
    }`
  }));
  edge.frustumCulled=false;
  edge.renderOrder=100;
  stage.add(edge);
}

export function sky(stage,w,h,horizon) {
  falloff(stage);
  stage.background=paint(1800,Math.round(1800*h/w),(c,w,h)=>{
    const f=h*horizon;
    c.fillStyle=wash(c,0,f,['#102d49','#485f79','#ca8375','#ffb461']);
    c.fillRect(0,0,w,h);
    const r=Math.min(f*.24,w*.069);
    const x=w*.614,y=f*.29;
    const light=c.createRadialGradient(x,y,0,x,y,r*2);
    light.addColorStop(0,'#ffd982bb');light.addColorStop(1,'#ffb45200');
    disk(c,x,y,r*2,light);
    disk(c,x,y,r,'#ffe4a1');
    const rnd=seeded(411);
    for(let i=0;i<44;i++){
      draw(c,rnd()*w,rnd()*f,1+rnd()*2,.6+rnd(),()=>{
        cut(c,'M-68 2L-9 -2 70 1 23 3 -39 2 -28 6Z','#ffdc9866');
      });
    }
    dust(c,w,h,Math.min(55000,Math.round(w*h*.035)));
  });
}
export function hills(stage,x,y,width,depth) {
  const rnd=seeded(184);
  for(let j=0;j<3;j++) {
    const map=paint(2048,288,(c,w,h)=>{
      for(let i=-1;i<13;i++) {
        const a=50+190*rnd(), b=h*(.13+rnd()*.39);
        draw(c,i*183,b,a/80,(h-b)/86,()=>{
          cut(c,'M-162 96L-74 56 -59 52 -30 21 -16 18 -3 0 6 -2 20 14 31 13 73 51 91 53 174 88 175 120 -153 120Z',['#857583','#415973','#203d54'][j]);
          cut(c,'M-72 57L-31 21 -14 20 4 -2 -7 22 -12 14 -20 35 -26 30ZM10 9L31 14 53 38 36 32 23 20Z',['#d09d8c','#828699','#527087'][j]);
          cut(c,'M-33 53L-16 34 -19 44 -9 37ZM-9 27L2 3 -3 22Z','#ffdb9e88');
        });
      }
      for(let i=0;i<40;i++){
        draw(c,rnd()*w,h*.7+rnd()*h*.3,rnd()*3,1,()=>cut(c,'M-78 5L-19 -2 91 1 34 7 12 13Z','#ecc6a442'));
      }
      dust(c,w,h,25500);
    });
    const m=new T.Mesh(new T.PlaneGeometry(width,depth*(1.3-j*.22)),
      new T.MeshBasicMaterial({map,transparent:true,alphaTest:.018}));
    m.renderOrder=-8+j;
    m.position.set(x,depth*(.5-j*.11),y-.046*(2-j));
    stage.add(m);
  }
}

function ground(c,w,h,number) {
  const rng=seeded(852);
  c.fillStyle=wash(c,0,h,['#101e37','#24384a','#193546','#10233a','#112e44','#0b172b']);
  c.fillRect(0,0,w,h);
  c.save();
  c.translate(w/2-250,360); c.scale(100,100);
  // A soft elliptical pool, tapering to dark wet clay between the
  // shops and the silhouette at the far bank.
  function pool(x,y,rx,ry,colour) {
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    for(const [k,a] of [[0,'ff'],[.53,'e0'],[.71,'ab'],[.87,'50'],[1,'00']])
      g.addColorStop(k,colour+a);
    disk(c,0,0,1,g);c.restore();
  }
  pool(2.5,2.33,4.34,3.36,'#c89b69');
  pool(1.22,2.66,2.49,2.57,'#f4d18c');
  pool(3.68,2.42,2.58,2.69,'#eec682');
  for (const x of [0,5]){
    pool(x,.14,1.88,1.95,'#c67a42');
    pool(x,.17,1.01,1.43,'#ffc666');
    pool(x,3.95,1.1,1.24,'#d39c5d');
  }
  for(let i=0;i<3500;i++){
    const x=rng()*16-5.5,y=rng()*10-2;
    disk(c,x,y,.015+rng()**2*.22,i%2?'#29152e15':'#fff7ca13',.009+rng()*.037);
  }
  c.save();c.scale(.01,.01);
  // Roads from the previous print enter at the backs of the shops.
  c.globalAlpha=.27;
  road(c,[[-650,230],[-216,230],[-191,226],[-176,212],[-173,118],[-166,107],[-134,100],[-108,94],[-102,76],[-102,22],[-89,10],[0,0]],'#304f75',24);
  road(c,[[-702,146],[-312,146],[-263,140],[-250,125],[-248,-51],[-238,-72],[-221,-76],[466,-76],[490,-67],[500,0]],'#a8422c',22);
  if(number===4)road(c,[[-300,305],[-173,305],[-173,184]],'#ad5834',22);
  c.globalAlpha=.20;
  for(let i=0;i<21;i++) {
    const xx=rng()*516+621,yy=rng()*713-81;
    draw(c,xx,yy,.35+rng(),.35+rng(),()=>{
      cut(c,'M-34 26V-4L-46 -5Q-21 -12 -16 -32L17 -33Q28 -6 42 -10L38 -6H32V26ZM-39 30H35M-29 -3H31M-18 26V4H1V26M8 11V2H23V13Z','#b9c7bf',1.2);
    });
  }
  c.restore();
  // River bank with long gold reflections.
  c.beginPath();c.moveTo(-20,14);
  for (let x=-20;x<=21;x+=.1) c.lineTo(x,5.04+Math.sin(x*2.6)*.11+rng()*.09);
  c.lineTo(20,14);c.closePath();
  c.fillStyle=wash(c,5,1.84,['#46615d','#274958','#1b374c','#132a41','#0b1c33']); c.fill();
  for(let i=0;i<1800;i++){
    const x=rng()*18-7,y=5.13+rng()*4;
    const light=Math.cos(x*2.18+y*.5+.15*rng())>.6;
    disk(c,x,y,rng()*.37,light?'#ffca6966':'#ffeab91c',.004+rng()*.01);
  }
  for(let i=0;i<115;i++)ripples(c,rng()*14-4,rng()*3+5,.001+rng()*.006,'#fff6d472');
  for(let i=0;i<200;i++)grass(c,rng()*17-7,5.07+rng()*.16,.001+rng()*.009,'#1a433f');
  c.restore();dust(c,w,h,71000);
}

export function light(stage,x,y,h,size=1) {
  stage.add(halo(x,y,h,2*size,1.4*size,'#ff8725',.52,true));
  const glow=halo(x,y,h+.24*size,.86*size,.86*size,'#ff8822',.76,true);
  glow.rotation.x=-.5;
  glow.position.z+=.07;
  stage.add(glow);
}
// Distant town cut in two continuous sheets. The broad tiled roofs,
// watchtower, arched walls and bare tree lines have their own silhouettes.
export function skyline(stage,x,y,width,height,lit=1) {
  for(let sheet=0;sheet<2;sheet++){
    const map=paint(3200,204,(c,w,h)=>{
      const rand=seeded(1833+sheet);
      const ink=sheet?'#112536':'#324758',eaves=sheet?'#435052':'#4c6171';
      const window=sheet?'#f8bd77':'#db9953';
      const windows=[];
      function lightWindow(x,y,w,h){
        if ((x*17%100)/100>=lit) return;
        c.fillStyle=window;c.fillRect(x,y,w,h);
        windows.push([x+w/2,y+h/2]);
      }
      function roof(x,y,rx,ry){
        draw(c,x,y,rx/90,ry/35,()=>{
          cut(c,'M-90 -4Q-65 6 -48 -29L43 -30Q55 -4 92 -9L82 0Q14 7 -80 2Z',ink);
          cut(c,'M-86 -1Q-24 3 71 -5L62 -2Q-10 5 -79 1ZM-55 -33L56 -35 46 -30 -46 -29Z',eaves);
        });
      }
      for(let i=0;i<55;i++){
        const x=rand()*w,y=70+rand()*120;
        draw(c,x,y,.35+rand(),.3+rand()*.55,()=>{
          cut(c,'M-12 180L-3 49 -48 79 -21 38 -40 45 -17 20 -33 28 -5 0 15 17 9 19 29 43 15 42 41 74 4 52 10 180Z',ink);
        });
      }
      for(let x=-54;x<w+60;) {
        const wide=54+rand()*136,y=128+rand()*52;
        c.fillStyle=ink;c.fillRect(x,y,wide,h-y);
        roof(x+wide*.5,y,wide*.6,23+rand()*42);
        if(rand()<.39) {
          lightWindow(x+wide*.22,y+10,9,12);
          if(wide>87)lightWindow(x+wide*.22+13,y+10,6,12);
        }
        x+=wide+rand()*66;
      }
      if(!sheet)for(const x of [308,1071,2517]) {
        for(let j=0;j<(x===1071?2:3);j++){
          const y=146-j*43;
          c.fillStyle=ink;c.fillRect(x-44+7*j,y,88-14*j,56);
          lightWindow(x+18-j*6,y+11,6,13);
          roof(x,y,86-j*13,32);
        }
        if(x!==1071)cut(c,`M${x-4} 42l4 -34 4 34Z`,ink);
      }
      c.fillStyle=ink;c.fillRect(0,186,w,18);
      c.globalCompositeOperation='source-atop';
      for(const [x,y] of windows) {
        const g=c.createRadialGradient(x,y,1,x,y,39);
        g.addColorStop(0,'#ff9c3b73');g.addColorStop(1,'#f88a2a00');
        disk(c,x,y,39,g);
      }
    });
    const m=new T.Mesh(new T.PlaneGeometry(width,height*(sheet?.72:1.04)),
      new T.MeshBasicMaterial({map,transparent:true,side:T.FrontSide}));
    m.position.set(x,height*(sheet?.343:.51),y+sheet*.102);
    m.renderOrder=-3+sheet;
    stage.add(m);
  }
}

export function settlement(stage,number,phone) {
  const map=paint(2400,1280,(c,w,h)=>ground(c,w,h,number));
  const back=phone?-2.04:-1.015;
  map.repeat.y=(9.2-back)/12.8;
  const groundFace=new T.MeshBasicMaterial({map});
  stage.add(flat(groundFace,2.5,(9.2+back)/2,0,24,9.2-back));
  hills(stage,2.5,back,19,phone?2.4:.84);
  skyline(stage,2.5,back+.02,13,phone?1.55:.62);
  return amount=>groundFace.color.setRGB(1-.56*amount,1-.55*amount,1-.36*amount);
}
