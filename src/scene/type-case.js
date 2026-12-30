// Printer's furniture and case. All dimensions are in the same units as the type.
import * as THREE from 'three';
import { gridToWorld } from './asset-manifest.js';

export function seeded(seed) {
  let s = seed;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const WALNUT = 0, END = 1, BRASS = 2, EDGE = 3, PAPER = 4, STUD = 5, LABEL = 6, BASE = 7;
const gold = 0xe8b868;
const tau = Math.PI * 2;

// One atlas, including end grain for the shorter pieces of furniture. Leave a
// few texels around each rectangle so the mip levels don't bleed into the next.
function surfaces() {
  const rnd = seeded(118);
  return canvasTexture(1024, 1024, c => {
    for (let n=0; n<8; n++) {
      c.save();
      c.translate(n%2*512, Math.floor(n/2)*256);
      c.beginPath(); c.rect(0,0,512,256); c.clip();
      c.fillStyle = '#e2ddd6'; c.fillRect(0,0,512,256);
      const gradient = (x,y,...colors) => {
        const g = c.createLinearGradient(0,0,x,y);
        colors.forEach((s,i) => g.addColorStop(i/(colors.length-1),s));
        c.fillStyle = g; c.fillRect(0,0,512,256);
      };
      if ([WALNUT,EDGE,BASE].includes(n)) {
        for (let i=0; i<420; i++) {
          const y = rnd()*290-17, f = Math.exp(-(((y-164)/60)**2));
          c.strokeStyle = rnd() < .52 ? '#37271825' : '#fff5de40';
          c.lineWidth = .3 + rnd()**3*4;
          c.beginPath(); c.moveTo(-10,y);
          c.bezierCurveTo(50,y+10,137,y-12,207,y-4-22*f);
          c.bezierCurveTo(268,y-2-38*f-rnd()*7,260,y-3,530,y+3);
          c.stroke();
        }
        gradient(0,256,'#231007a0','#442c1800','#442c1800','#442c1800','#2310076a');
        if (n === EDGE) {
          gradient(0,256,'#fff5dbcd','#fbeccc0f','#41180433','#3c100445','#f4c88093');
          for (let i=0;i<380;i++) {
            c.fillStyle = rnd()<.5 ? '#3911055f' : '#fff1c679';
            c.fillRect(rnd()*512,(rnd()<.5 ? 14 : 228)+rnd()*14,rnd()*10,rnd()*10);
          }
        }
        if (n === BASE) {
          gradient(0,256,'#100a07eb','#1b060614','#1f080811','#10060596');
          gradient(512,0,'#100507d8','#1f080800','#1f080800','#100705b3');
        }
      } else if (n===END) {
        for (let i=0;i<180;i++) {
          const r = 10+rnd()*490;
          c.strokeStyle = rnd()<.5 ? '#60342355' : '#fff9dc6b'; c.lineWidth=.4+rnd()*3;
          c.beginPath(); c.ellipse(-45,310,r*1.48,r,.3,0,tau); c.stroke();
        }
        for(let i=0;i<2800;i++) {
          c.fillStyle = '#180d1040'; c.fillRect(rnd()*512,rnd()*256,1,2.6);
        }
      } else if (n===BRASS || n===STUD || n===LABEL) {
        gradient(23,250,'#543926','#f2d588','#d9be83','#d9c195','#ac875d','#d5af78','#563926');
        gradient(512,0,'#63290585','#fffab587','#9d743200','#fffbc240','#33150478');
        if (n===STUD) {
          for (const [r,color] of [[101,'#553821'],[84,'#fff7c5'],[68,'#b7915a']]) {
            c.beginPath(); c.ellipse(256,128,2*r,r,0,0,tau); c.fillStyle=color; c.fill();
          }
          c.strokeStyle='#4c321b'; c.lineWidth=20; c.beginPath(); c.moveTo(133,160); c.lineTo(379,96); c.stroke();
        }
        if (n===LABEL) {
          c.fillStyle='#56381e'; c.fillRect(61,31,390,194);
          c.fillStyle='#f6e7c5'; c.fillRect(70,51,372,156);
          c.fillStyle='#533b28';
          for(const x of [153,256,359]) {
            c.save(); c.translate(x,130); c.rotate(.785); c.fillRect(-25,-25,50,50); c.restore();
          }
        }
      }
      for (let i=0;i<5600;i++) {
        c.fillStyle=rnd()<.5 ? '#35170926' : '#fff9de3d';
        c.fillRect(rnd()*512,rnd()*256,.4+rnd()*4,.5+rnd()*1.4);
      }
      c.restore();
    }
  });
}

// Trim the corners, then run a narrow bevel around the printing face.
// Different heights and rotations come entirely from the instance matrices.
function sortGeometry() {
  const vertices = [], indices = [];
  const corners = [[-.42,-.5],[.42,-.5],[.5,-.42],[.5,.42],[.42,.5],[-.42,.5],[-.5,.42],[-.5,-.42]];
  for (const [y,k] of [[-.5,1],[.41,1],[.5,.87]]) {
    for (const [x,z] of corners) vertices.push(x*k,y,z*k);
  }
  for (let i=0;i<16;i++) {
    const j = i%8===7 ? i-7 : i+1;
    indices.push(i,i+8,j,j,i+8,j+8);
  }
  for (let i=1;i<7;i++) indices.push(16,17+i,16+i,0,i,i+1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

function punches() {
  const drop = new THREE.Shape();
  drop.moveTo(0,.37); drop.bezierCurveTo(.07,.19,.255,.02,.24,-.1);
  drop.bezierCurveTo(.2,-.39,-.2,-.39,-.24,-.1); drop.bezierCurveTo(-.255,.02,-.07,.19,0,.37);
  const wave = new THREE.Shape();
  wave.moveTo(-.36,.04); wave.bezierCurveTo(-.18,.34,.16,-.11,.36,.18);
  wave.lineTo(.36,-.04); wave.bezierCurveTo(.16,-.33,-.18,.12,-.36,-.18);
  const poly = points => new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
  const diamond = poly([[0,.36],[.32,0],[0,-.36],[-.32,0]]);
  diamond.holes.push(poly([[0,.15],[-.13,0],[0,-.15],[.13,0]]));
  const star = poly(Array.from({length:16}, (_,i) => {
    const r = i%2 ? .13 : .37;
    return [Math.cos(i*tau/16)*r,Math.sin(i*tau/16)*r];
  }));
  const bar = poly([[-.09,.36],[.09,.36],[.09,-.36],[-.09,-.36]]);
  const bend = poly([[-.12,.36],[.09,.36],[.09,.16],[.17,.09],[.36,.09],[.36,-.12],[.1,-.12],[-.06,-.06],[-.12,.07]]);
  return [drop,wave,diamond,star,bar,bend].map(shape => new THREE.ExtrudeGeometry(shape,
    {depth:1, curveSegments:4, bevelEnabled:false}).rotateX(-Math.PI/2));
}

function batch(root, geometry, material, list, name) {
  if (!list.length) return;
  const mesh = new THREE.InstancedMesh(geometry,material,list.length);
  const t = new THREE.Object3D();
  const atlas = [];
  list.forEach(({x,y,z,w,h,d,color,turn,side,n},i) => {
    t.position.set(x,y,z); t.rotation.set(0,turn,side,'YXZ'); t.scale.set(w,h,d);
    t.updateMatrix();
    mesh.setMatrixAt(i,t.matrix);
    mesh.setColorAt(i,color);
    atlas.push(n);
  });
  if (material.map || material.defines?.CASE) geometry.setAttribute('surface',new THREE.InstancedBufferAttribute(new Float32Array(atlas),1));
  mesh.name = name;
  mesh.receiveShadow = true;
  root.add(mesh);
}

function boxMaterial() {
  const material = new THREE.MeshLambertMaterial({map:surfaces()});
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float surface; varying vec3 vRim;\n' + shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec2 cell = vec2(mod(surface,2.0),floor(surface/2.0));
      vec2 grain = uv;
      if(surface<1.5) grain = .68*uv+.31*fract(abs(instanceMatrix[3].xz)*13.);
      vMapUv = (vec2(cell.x,3.0-cell.y) + .04 + grain*.92) * vec2(.5,.25);
      vRim = vec3(uv,surface);`);
    shader.fragmentShader = 'varying vec3 vRim;\n' + shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 dist = min(vRim.xy,1.-vRim.xy);
      if(vRim.z==5. && length(vRim.xy-.5)>.43) discard;
      if(vRim.z<=3.) {
        float border = min(dist.x*2.,dist.y);
        diffuseColor.rgb *= .62+.38*smoothstep(0.,.023,border);
        float shine = smoothstep(.009,.02,border)*(1.-smoothstep(.02,.04,border));
        diffuseColor.rgb += vec3(.28,.19,.13)*shine*diffuseColor.rgb;
      }`);
  };
  return material;
}

export class TypeCase {
  constructor(root, light, print) {
    this.root = root;
    this.contact = canvasTexture(512,512,()=>{});
    this.contact.colorSpace = THREE.NoColorSpace;
    this.contact.wrapS = this.contact.wrapT = THREE.ClampToEdgeWrapping;
    this.wood = boxMaterial();
    light(this.wood);
    if (print) {
      this.cabinet = print('CASE');
      this.clay = print('SORT');
      this.marks = print('MARK');
    } else {
      this.clay = new THREE.MeshLambertMaterial();
      this.marks = new THREE.MeshLambertMaterial();
      light(this.clay);
      light(this.marks);
    }
  }

  clear() {
    for (const mesh of this.root.children) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.root.clear();
  }

  dispose() {
    this.clear();
    this.wood.map.dispose();
    this.contact.dispose();
    this.wood.dispose();
    this.cabinet?.dispose();
    this.clay.dispose();
    this.marks.dispose();
  }

  arrange(level, spacing, hx, hz, bench) {
    this.clear();
    const rnd = seeded(317);
    // Bake occlusion once per lock-up. Darken the floor around, not the
    // movable surfaces above it. Works from all five directions.
    const c = this.contact.image.getContext('2d');
    c.setTransform(32,0,0,32,256,256);
    c.fillStyle = '#fff';
    c.fillRect(-8,-8,16,16);
    const shadow = (x,z,w,d,fuzz) => {
      c.fillStyle = 'rgba(0,0,0,.26)';
      for(let i=0;i<6;i++) {
        const e=fuzz*i/5;
        c.fillRect(x-w/2-e,z-d/2-e,w+2*e,d+2*e);
      }
    };
    for(const tile of level.tiles) {
      const {wx,wz}=gridToWorld(tile.x,tile.y,level.width,level.height,spacing);
      shadow(wx+.03,wz+.014,.96,.96,.155);
    }
    this.contact.needsUpdate = true;
    const timber = [], sorts = [], marks = Array.from({length:6},()=>[]);
    const item = (x,y,z,w,h,d,color,n=0,turn=0,side=0) => ({x,y,z,w,h,d,color:new THREE.Color(color),n,turn,side});
    const box = (...args) => timber.push(item(...args));
    const bar = (x,z,w,d,y,h,color,n=EDGE) => {
      if(w<d) box(x,y,z,d,h,w,color,n,Math.PI/2);
      else box(x,y,z,w,h,d,color,n);
    };
    const stud = (x,z,y) => box(x,y,z,.063,.008,.063,gold,STUD,rnd()*Math.PI);
    // A lip with corner protectors and slotted screws, separated from the
    // working surface by the very narrow chase that locks the forme.
    for(const a of [-1,1]) {
      for (const [offset,w,y,h,color,n] of [
        [.116,.23,.015,.17,0x735344,EDGE],[.24,.029,.088,.02,gold,BRASS],
        [.045,.018,.102,.007,0xc8863b,BRASS],[.285,.043,.055,.07,0x563022,WALNUT],
      ]) {
        bar(0,a*(hz-offset),2*(hx-offset)+w,w,y,h,color,n);
        bar(a*(hx-offset),0,w,2*(hz-offset)-w,y,h,color,n);
      }
      for(const b of [-1,1]) {
        const x=a*(hx-.126), z=b*(hz-.126);
        bar(x-a*.16,z,.56,.24,.106,.013,gold,BRASS);
        bar(x,z-b*.255,.238,.274,.106,.013,gold,BRASS);
        for(const [dx,dz] of [[0,0],[.32,0],[0,.32]]) stud(x-a*dx,z-b*dz,.117);
      }
    }
    // Empty cells are locked up in strips. End-grain stock supports the
    // carved faces, which span one or more cells. Keep a rule at each joint.
    const cells = new Set(level.tiles.map(t=>t.x+','+t.y));
    for (let j=0;j<level.height;j++) for(let i=0;i<level.width;i++) {
      if(cells.has(i+','+j)) continue;
      const {wx,wz} = gridToWorld(i,j,level.width,level.height,spacing);
      rnd(); // Preserve the sequence for the sorts outside the frame.
      const grain = rnd()>.5;
      const segments = grain ? [.22,.47,.31] : [.32,.68];
      let edge = -spacing/2;
      for(const [k,f] of segments.entries()) {
        const d = spacing*f, at = edge + d/2;
        const color = [0x5a4437,0x48342e,0x624a38,0x513e34][Math.floor(rnd()*4)];
        const strip = (p,w,y,h,c,n) => {
          bar(wx,wz+p,spacing-.012,w,y,h,c,n);
        };
        strip(at,d-.012,.08,.12+rnd()*.004,color,END);
        if(k===0) strip(edge+.011,.017,.13,.031,0xc99a5f,BRASS);
        edge+=d;
      }
    }
    const frameCount = timber.length;
    const divider = (x,z,w,d) => {
      bar(x,z,w,d,-.089,.32,0x987054);
      bar(x,z,w>d?w:.013,w>d?.013:d,.073,.008,0xcd9862);
    };
    const palette = [0xb88868,0xd0b997,0x825747,0x494349,0x9c6550,0x526988];
    const fill = (l,r,back,front,kind) => {
      const w=r-l, d=front-back;
      const pick = Math.floor(rnd()*13), hue=pick===12 ? 5 : pick%5;
      const punch = Math.floor(rnd()*6);
      const loose = rnd()<.36;
      const size = this.cabinet ? .374+rnd()*.074 : (loose ? .28 : .22)+rnd()*.073;
      box((l+r)/2,-.246,(back+front)/2,w,.028,d,0x543424,BASE);
      if(kind==='paper') {
        for (let i=0;i<9;i++) box((l+r)/2+i*.004,-.21+i*.026,(back+front)/2,w*.77,.024,d*.8,i%2?0xb9a078:0xdacba6,PAPER,rnd()*.17-.085);
        // Fold and bind the slips with two loops of twine.
        for (const dx of [-.045,0,.033])
          box((l+r)/2+dx,.017,(front+back)/2,.019,.022,d*.82,0xbc8f55,PAPER,.015);
        box((l+r)/2,.022,(front+back)/2,w*.8,.022,.027,0xb28b61,PAPER);
        box((l+r)/2,.046,(front+back)/2,.11,.047,.05,0xb79066,PAPER,.83);
        return;
      }
      if (kind==='tools') {
        // A pair of awls. Wood handles, brass ferrules, dark iron points.
        for (const a of [-1,1]) {
          const angle = .14*a+.07;
          const handle = (t,len,y,size,color,n) => box((l+r)/2+Math.cos(angle)*t*w,-.158+y,
            (back+front)/2+a*.16-Math.sin(angle)*t*w,len*w,size,size,color,n,angle);
          handle(.18,.41,0,.126,0x9d5e37,EDGE);
          handle(-.072,.087,0,.122,gold,BRASS);
          handle(-.26,.29,0,.036,0x81766c,BRASS);
        }
        return;
      }
      const cols=Math.floor((w-.1)/size), rows=Math.floor((d-.09)/size);
      for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
        if (rnd()<(loose ? .53 : .065)) continue;
        const side = loose && rnd()<.47;
        const k = (loose?.74:.88)*(1-rnd()*.09);
        const x = (l+r)/2 + (i-(cols-1)/2)*size + (rnd()-.5)*size*.06;
        const z = (back+front)/2 + (j-(rows-1)/2)*size + (rnd()-.5)*size*.09;
        const turn = (rnd()-.5)*(loose?1.12:.15);
        const h = side ? .219 : .253 + rnd()*.044, a = Math.min(size*k,this.cabinet && side ? .289 : size);
        const tint = new THREE.Color(palette[rnd()<.82?hue:Math.floor(rnd()*5)]).multiplyScalar(.66+.38*rnd());
        const type = item(x,-.23+(side?a:h)/2,z,a,h,a,tint,0,turn,side?Math.PI/2:0);
        shadow(x+.021,z+.025,a,a,.085);
        sorts.push(type);
        const mark = item(x,-.23+h,z,a,.028,a,tint.clone().multiplyScalar(1.65).addScalar(.018),0,turn);
        if (side) {
          mark.x -= Math.cos(turn)*h/2;
          mark.z += Math.sin(turn)*h/2;
          mark.y = type.y;
          mark.side = Math.PI/2;
        }
        // Keep a sample of every face in the small case.
        const kind=(bench || this.cabinet) && sorts.length<=6 ? sorts.length-1 : rnd()<.9?punch:Math.floor(rnd()*6);
        marks[kind].push(mark);
      }
    };
    const column = (l,r,back,front,side) => {
      divider(l,(back+front)/2,.081,front-back);
      let z=back;
      while(z<front-.1) {
        let stop=z+.91+rnd()*.97;
        if(stop>front-.83) stop=front;
        if(stop<front) divider((l+r)/2,stop,r-l-.08,.074);
        fill(l,r,z,stop,side===1 && z===back ? 'paper' : side===0 && z===back && l<-.45 && r>-.45 ? 'tools' : null);
        if (rnd()<.32 && stop<front) {
          const x = (l+r)/2;
          box(x,.089,stop,.47,.033,.148,0xdbad70,LABEL);
          stud(x-.198,stop,.11); stud(x+.198,stop,.11);
        }
        z=stop;
      }
    };
    if (bench) {
      // A separate, shallow case behind the lamp, the chase on its own
      // foot, and a ream just in front of the hand press.
      const x=-hx-.17, z=-hz-.54;
      for(let i=0;i<3;i++) column(x-(i+1)*1.27,x-i*1.27,z,-.15,-1);
      divider(x,(z-.15)/2,.09,-.15-z);
      for (const end of [z,-.15]) divider(x-1.907,end,3.92,.106);
      box(0,-.17,0,2*hx-.03,.164,2*hz-.03,0x854831,WALNUT);
      // Only the outside receives the shadows of the rims. The inside
      // already has contact shadows under each piece of type.
      for(const a of [-1,1]){
        shadow(a*(hx+.05),0,.1,hz*2,.12);
        shadow(0,a*(hz+.05),2*hx,.1,.12);
      }
      shadow(x-1.907,-.113,3.82,.08,.12);
      const px=hx+1.08,pz=1.08;
      for(let i=0;i<17;i++) box(px+rnd()*.054,-.24+.017*i,pz,1.66,.016,1.25,
        i%2 ? 0xb0916a : 0xf0ddb1,PAPER,-.28+rnd()*.16);
      shadow(px,pz+.6,1.56,.06,.13);
      shadow(-hx-1.46,1.36,2.34,1.05,.17);
      if (level.height>1) {
        shadow(-1,hz+1,.46,1.35,.17);
        shadow(-.19,hz+1.4,1.66,.16,.12);
      }
    } else {
      for (const a of [-1,1]) {
        let x=hx+.034;
        for(const width of [1.26,1.62,1.46]) {
          column(a===1?x:-x-width,a===1?x+width:-x,-hz-.62,hz+3.7,a);
          x+=width;
        }
      }
      divider(0,hz+.04,hx*2,.078);
      divider(0,-hz-.34,hx*2,.64);
      if (level.height===1) bar(0,hz+1.52,hx*2,2.9,-.096,.32,0x4c392f,WALNUT);
      else {
        const n=Math.round(hx*1.57);
        for(let i=0;i<n;i++) column(-hx+2*hx*i/n,-hx+2*hx*(i+1)/n,hz+.04,hz+3.7,0);
      }
      divider(0,hz+3.9,2*hx+8.7,.5);
    }
    const cabinet = this.cabinet && timber.splice(frameCount);
    batch(this.root,new THREE.BoxGeometry(),this.wood,timber,'Furniture and case');
    batch(this.root,sortGeometry(),this.clay,sorts,'Ceramic sorts');
    punches().forEach((g,i)=>batch(this.root,g,this.marks,marks[i],'Punch '+i));
    if(cabinet) batch(this.root,new THREE.BoxGeometry(),this.cabinet,cabinet,'Printed case');
  }
}
