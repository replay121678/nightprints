import { Vector3, Matrix3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TRIPO_ASSETS, assetPath, TILE_FOOTPRINT } from '../scene/asset-manifest.js';
import { normalizeModel } from '../scene/tile-meshes.js';
import { cut, draw, disk, paper } from '../open/prints.js';

// An orthographic impression of the Tripo surface. The map never orbits,
// so resolve visibility once at the press, including under the parapet.
// Keep normals in stone coordinates to light all four orientations.
const N=256;
function surface(scene) {
  const z=new Float32Array(N*N).fill(-Infinity);
  const normals=new Float32Array(N*N*3);
  let triangles=0;
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    if(!mesh.isMesh) return;
    const {position,normal}=mesh.geometry.attributes, index=mesh.geometry.index;
    const m=new Matrix3().getNormalMatrix(mesh.matrixWorld);
    const verts=[];
    for(let i=0;i<position.count;i++) {
      const p=new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      const n=new Vector3().fromBufferAttribute(normal,i).applyMatrix3(m).normalize();
      const x=p.x*2/TILE_FOOTPRINT,y=p.z*2/TILE_FOOTPRINT;
      // Ease the corners inwards, leaving the four doorways in place.
      const u=x*Math.sqrt(1-.50*y*y)+.01*Math.sin(4*y+1);
      const v=y*Math.sqrt(1-.50*x*x)+.013*Math.sin(6*x);
      verts.push({x:(.5+.477*u)*N,y:(.5+.477*v)*N,h:p.y,n});
    }
    const vertex=i=>verts[index?index.getX(i):i];
    for(let i=0;i<(index?.count??position.count);i+=3) {
      triangles++;
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
      const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
      const det=dx*ey-dy*ex;
      if(!det) continue;
      const right=Math.min(N-1,Math.max(a.x,b.x,c.x));
      const bottom=Math.min(N-1,Math.max(a.y,b.y,c.y));
      const left=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));
      const top=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)));
      for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
        const u=((x-a.x)*ey-(y-a.y)*ex)/det;
        const v=((y-a.y)*dx-(x-a.x)*dy)/det;
        const w=1-u-v;
        if(u<0||v<0||w<0) continue;
        const k=y*N+x,h=a.h*w+b.h*u+c.h*v;
        if(h<=z[k]) continue;
        z[k]=h;
        normals[3*k]=a.n.x*w+b.n.x*u+c.n.x*v;
        normals[3*k+1]=a.n.y*w+b.n.y*u+c.n.y*v;
        normals[3*k+2]=a.n.z*w+b.n.z*u+c.n.z*v;
      }
    }
  });
  // Distance from the real outline, in texels. The rolled lip needs to
  // follow the uneven shoulders of each model through all four turns.
  const rim=z.map(h=>Number.isFinite(h)?N:0);
  for(const step of [1,-1]) {
    for(let i=step>0?0:rim.length-1;i>=0&&i<rim.length;i+=step) {
      if(!rim[i]) continue;
      const j=i-N*step;
      rim[i]=Math.min(rim[i],1+(rim[i-step]??0),1+(rim[j]??0),
        1.414+(rim[j-1]??0),1.414+(rim[j+1]??0));
    }
  }
  return {z,normals,rim,triangles};
}


// The same Tripo projection as the earlier map, separated into four
// solid inks. At the foot, a second pull in dark ink gives the stone
// thickness. No translucent highlights or blurred cast shadow.
export const palette=['#0d3835','#276952','#83bfa1','#c6deac'];
const rgb=palette.map(color=>color.slice(1).match(/../g).map(v=>parseInt(v,16)));
function print({z,rim,normals},rot) {
  const face=document.createElement('canvas');
  face.width=face.height=N;
  const c=face.getContext('2d'),image=c.createImageData(N,N);
  const a=Math.round(Math.cos(rot*Math.PI/2)),b=Math.round(Math.sin(rot*Math.PI/2));
  for(let i=0;i<z.length;i++) {
    if(!Number.isFinite(z[i])) continue;
    const u=i%N-127.5,v=Math.floor(i/N)-127.5;
    const x=a*u-b*v,y=b*u+a*v;
    const nx=normals[i*3],nz=normals[i*3+2],ny=normals[i*3+1];
    const light=ny-.28*(a*nx-b*nz)-.46*(a*nz+b*nx)-.0018*(x+y);
    const d=rim[i];
    const index=d<5?0:d<15?(x+y<-54?3:1):light<.80?1:light>1.15?3:2;
    image.data.set(rgb[index],4*((y+127.5)*N+x+127.5));
    image.data[4*((y+127.5)*N+x+127.5)+3]=255;
  }
  c.putImageData(image,0,0);
  const foot=face.cloneNode(),f=foot.getContext('2d');
  f.drawImage(face,0,0);
  f.globalCompositeOperation='source-in';f.fillStyle=palette[0];f.fillRect(0,0,N,N);
  const tile=document.createElement('canvas');
  tile.width=tile.height=320;
  const p=tile.getContext('2d');
  p.translate(160,160);p.scale(3,3);
  disk(p,0,4,42,palette[0]);
  disk(p,0,0,41,palette[1]);
  p.save();
  p.beginPath();p.arc(0,0,41,0,Math.PI*2);p.clip();
  p.drawImage(foot,-42,-39,86,86);
  p.drawImage(face,-43,-43,86,86);
  p.restore();
  // Slivers on the shoulder of the glaze, roughened by turning it.
  cut(p,'M-36-12Q-26-39-4-37L-14-34-8-35-26-26ZM-36 9L-37-6-34-2ZM28-22L34-14 29-16Z',palette[3]);
  cut(p,'M-25-25L-15-33-11-33ZM-35-14L-30-23-31-18ZM-35-5L-33-12-32-9Z',paper);
  cut(p,'M38-3Q37 29 10 36L27 27 20 31 32 17ZM-25 24L-18 30-25 27ZM12-31L24-27 19-27Z',palette[1]);
  cut(p,'M26 24L30 17 31 19ZM19 26L22 24 18 30ZM-21 22L-12 28-17 27Z',palette[3]);
  return tile;
}

export async function engrave() {
  const loader=new GLTFLoader(),faces={};
  let triangles=0;
  for(const type of ['curve','straight']) {
    const asset=TRIPO_ASSETS.find(a=>a.id==='ceramic_'+type);
    const {scene}=await loader.loadAsync(assetPath(asset));
    const relief=surface(normalizeModel(scene,asset));
    triangles+=relief.triangles;
    faces[type]=[0,1,2,3].map(r=>print(relief,r));
    scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
  }
  return {faces,triangles};
}

// The fixed socket and the moving shoulder are separate impressions.
// Its broken outer ring shows which material can turn, even in greyscale.
function socket(c,focus) {
  const [edge,wash,,chalk]=palette;
  cut(c,'M-48 9Q-40 60 18 48L36 42 16 53-3 55-27 49ZM13 54L40 41 26 51Z',edge);
  disk(c,0,0,49,edge);
  disk(c,0,0,47,focus?paper:chalk);
  disk(c,0,0,44,edge);
  for(let q=0;q<4;q++) draw(c,0,0,1,1,()=>{
    c.rotate(q*Math.PI/2);
    cut(c,'M-7-50L-6-43 7-43 8-50ZM20-43L28-38 25-37Z',wash);
    cut(c,'M-31-35L-14-45-22-38ZM14-45L20-42 16-41Z',paper);
  });
  if(focus) {
    cut(c,'M-56 14Q-62-43-11-55Q-57-36-56 14M55-18Q66 27 19 54Q53 36 55-18Z',edge);
    cut(c,'M-57-18L-48-43-50-29ZM43 45L54 26 53 36Z',wash);
  }
}

function incision(c,straight) {
  // The cut opens right through the lip. One dark floor, a single bright
  // bevel and only a few short knife marks on the inner wall.
  const [edge,wash,,chalk]=palette;
  if(straight) {
    cut(c,'M-10-47L-8-30-9-10-8 18-10 47 9 47 7 31 8 10 7-26 10-47Z',edge);
    cut(c,'M6-40L9-39 7 19 6-6 4 24ZM5 26L8 37 5 42Z',paper);
    cut(c,'M-6-37L-4-20-5 20-7 34ZM-4-28L-2-23-3 7Z',wash);
    cut(c,'M9-25L11 12 8 4ZM-6 25L-4 28-6 35Z',chalk);
  } else {
    cut(c,'M-10-47L-8-33Q-7 10 35 8L47 10 47-10 34-8Q8-8 8-33L10-47Z',edge);
    cut(c,'M6-40Q1-3 39-6L38-8Q6-8 10-39ZM9-25L17-14 11-18Z',paper);
    cut(c,'M-6-35Q-6 7 35 6L23 3Q-4 0-6-35ZM-3-24L2-10-2-15Z',wash);
    cut(c,'M14-16Q19-11 28-11L23-9ZM34 4L40 6 30 6Z',chalk);
  }
}
export function inlay(c,faces,t,[x,y],focus,turn) {
  draw(c,x,y,1,1,()=>{
    socket(c,focus);
    if(focus) c.translate(0,-3);
    if(turn) c.rotate(turn);
    c.drawImage(faces[t.type][t.rot],-53.33,-53.33,106.66,106.66);
    // Short cuts at slightly different bearings show the shoulder
    // revolving inside the stationary ring.
    const wear=(t.x*41+t.y*77)%12;
    draw(c,0,0,1,1,()=>{
      c.rotate(wear*.5);
      cut(c,'M-30 16L-21 25-18 31ZM-37 2L-31 11-33 12ZM-4-35L6-37 2-33Z',palette[1]);
      cut(c,'M17-29L25-24 21-24ZM18 28L14 30 6 32Z',palette[3]);
    });
    c.rotate(t.rot*Math.PI/2);
    incision(c,t.type==='straight');
  });
}
