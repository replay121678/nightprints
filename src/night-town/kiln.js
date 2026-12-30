import {nightInks} from './gouge.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Fire an entire revolution in one pass. The atlas is a set of views
// of the mesh under a stationary lamp, never a rotated flat image.
const size=208,frames=64,rest=276;
const span=512, height=256, boatSize=184, bearings=15;
const width=8*size,night=width+height*2+boatSize+rest,h=night+height;
// Six bearings beside the bridge, nine across the row below it.
const berth=i=>i<6?[span*2+i%3*boatSize,width+Math.floor(i/3)*boatSize]:
  [(i-6)*boatSize,width+2*height];
const frame=angle=>(Math.round(angle/360*frames)%frames+frames)%frames;
const seat=angle=>[40,56,8].indexOf(frame(angle));
let pieces,film;
export function dryClay(c,name,w,angle=0) {
  if(name==='wall')c.drawImage(film,span*2+size*seat(angle),night,size,size,-w*.78,-w*.78,w*1.56,w*1.56);
  else c.drawImage(film,name==='rail'?span:0,night,span,height,-w*.54,-w*(.27+.585*.175-.029),w*1.08,w*.54);
}
export function ceramic(...args) { pieces(...args); }
const vertexShader=`
  varying vec3 N, P;
  void main() {
    N=mat3(modelMatrix)*normal;
    P=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
// All cuts are in the original block. Only the choice between the two
// large planes depends on the direction the block faces.
const fragmentShader=`
  varying vec3 N,P;
  uniform float piece, front, portrait;
  const vec3 key=vec3(.067,.086,.16);
  float seam(float t) {return abs(fract(t+.5)-.5);}
  // A short pointed cut, staggered from one course to the next.
  bool nick(float across, float along) {
    float u=across+.08*sin(along*4.);
    float v=seam(along+.37*floor(u)+.14*sin(floor(u)*8.));
    return v<.32 && abs(fract(u)-.5)<.15-.45*v;
  }
  void main() {
    vec3 n=normalize(N);
    if(portrait>.5) n.xz=vec2(-n.z,n.x);
    float light=dot(n,normalize(vec3(-.53,.81,.26)));
    float x=P.x,y=P.y,z=abs(P.z);
    vec3 ink;
    if(piece<.5) {
      bool fixedWall=piece<-.5;
      vec3 shade=fixedWall?vec3(.21,.23,.32):vec3(.141,.329,.314);
      vec3 face=fixedWall?vec3(.42,.445,.53):vec3(.373,.682,.592);
      vec3 ridge=fixedWall?vec3(.76,.75,.74):vec3(.749,.890,.804);
      float tile=(x+.461)*16.;
      ink=light>.3?face:shade;
      if(y>.395) {
        ink=light>.16?ridge:face;
        if(y<.404)ink=shade;
      } else if(y>.271) {
        if(seam(tile)<.095 || y<.284)ink=key;
        else {
          // Long tapered scoops down the flutes, alternating in length.
          float run=(z-.05)/(.11+.036*sin(floor(tile)*7.));
          if(run>0. && run<1. && abs(fract(tile)-.34-.09*run)<.14*(1.-run))ink=ridge;
        }
      } else {
        ink=shade;
        if(nick(35.*y+z*4.,x*6.))ink=face;
        if(y<.098)ink=light>.1?face:shade;
        if(abs(y-.103)<.012 || y>.248)ink=key;
      }
    } else {
      vec3 umber=vec3(.27,.17,.20), wood=vec3(.53,.31,.23), straw=vec3(.84,.615,.33);
      ink=light>.27?wood:umber;
      if(piece<1.5) {
        float crown=.046+.17*pow(cos(3.54*min(abs(x),.44)),2.);
        float level=y-crown;
        if(front>.5 && (P.z<.082 || level<-.012)) discard;
        float post=seam(x*6.74);
        if(z<.093 && level>-.024) {
          if(seam(x*23.)<.085)ink=key;
          else if(nick(x*46.,P.z*6.))ink=straw;
        } else if(level>.108) {
          // The round finials remain in silhouette, stamped in dark timber.
          ink=post<.031 && level<.132?wood:umber;
        } else if(level>.061) {
          ink=level<.074?key:light>.52?straw:wood;
        } else if(level>-.012) {
          ink=post<.116?wood:umber;
          if(abs(post-.117)<.025 || level<.003)ink=key;
          else if(nick(x*48.,level*10.))ink=straw;
        } else {
          float arch=length(vec2(x,y*1.48));
          if(abs(arch-.237)<.008 || abs(level+.036)<.006)ink=key;
          else if(nick(level*49.,x*8.))ink=light>.2?straw:wood;
        }
      } else {
        float rim=y-.28*x*x;
        if(y>.163 && x>-.14 && x<.25) {
          ink=light>.27?straw:wood;
          if(seam(18.*x)<.095 || y<.179)ink=key;
        } else if(abs(rim-.113)<.013)ink=key;
        else if(rim>.115 && light>.3)ink=straw;
        else if(nick(rim*41.,x*6.))ink=light>.27?straw:wood;
      }
    }
    gl_FragColor=vec4(ink,1.);
  }`;

// Trace the alpha of the complete projected mesh once per atlas. The
// inside shoulder is dark, the outside is the narrow unprinted paper.
function outline(renderer,plate) {
  const [dark,body,cut]=nightInks.map(hex=>'vec3('+hex.slice(1).match(/../g)
    .map(x=>parseInt(x,16)+'.').join(',')+')/255.');
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{plate:{value:plate.texture},pixel:{value:new T.Vector2(1/plate.width,1/plate.height)}},
    vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D plate;
      uniform vec2 pixel;
      void main(){
        vec2 p=gl_FragCoord.xy*pixel;
        // Each half-texel fetch integrates four samples of the mesh.
        // Expand and contract coverage, including at diagonal edges.
        vec2 u=vec2(pixel.x,0.),v=vec2(0.,pixel.y);
        vec2 a=(u+v)*.5,b=(u-v)*.5;
        vec4 here=.25*(texture2D(plate,p+a)+texture2D(plate,p-a)
                      +texture2D(plate,p+b)+texture2D(plate,p-b));
        vec4 axes=vec4(texture2D(plate,p+u*1.5).a,texture2D(plate,p-u*1.5).a,
                       texture2D(plate,p+v*1.5).a,texture2D(plate,p-v*1.5).a);
        vec4 corners=vec4(texture2D(plate,p+a*3.).a,texture2D(plate,p-a*3.).a,
                          texture2D(plate,p+b*3.).a,texture2D(plate,p-b*3.).a);
        vec4 hi=max(axes,corners),lo=min(axes,corners);
        float outer=max(max(hi.x,hi.y),max(hi.z,hi.w));
        float inner=min(min(lo.x,lo.y),min(lo.z,lo.w));
        vec3 ink=here.rgb/max(.001,here.a);
        // Keep the knife marks crisp inside a fully covered tile.
        if(here.a==1.)ink=mix(ink,texture2D(plate,p).rgb,.23);
        // The extra row holds only sleeping pieces, with the same cuts
        // and no paper border. No readback or threshold on the canvas.
        if(gl_FragCoord.y<${height}.) {
          float value=dot(ink,vec3(.33,.5,.17));
          vec3 dim=value<.19?${dark}:value<.41?${body}:${cut};
          gl_FragColor=vec4(mix(${dark},dim,inner)*here.a,here.a);
        } else {
          vec3 core=mix(vec3(.067,.086,.16),ink,inner);
          float paper=max(0.,outer-here.a);
          gl_FragColor=vec4(core*here.a+vec3(.99,.90,.71)*paper,here.a+paper);
        }
      }`
  }));
  quad.frustumCulled=false;
  renderer.setRenderTarget(null);
  renderer.render(quad,new T.Camera());
  quad.geometry.dispose();quad.material.dispose();plate.dispose();
}

function shape({scene},piece) {
  scene.updateMatrixWorld(true);
  const model=new T.Group();
  let triangles=0;
  scene.traverse(m=>{
    if(!m.isMesh) return;
    const geo=m.geometry.clone().applyMatrix4(m.matrixWorld);
    if(piece!==2)geo.rotateY(Math.PI/2);
    triangles+=(geo.index?.count??geo.attributes.position.count)/3;
    model.add(new T.Mesh(geo,new T.ShaderMaterial({
      uniforms:{piece:{value:piece},front:{value:0},portrait:{value:0}},vertexShader,fragmentShader
    })));
  });
  function dispose() {
    model.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});
    scene.traverse(o=>{
      if(!o.isMesh) return;
      for(const m of Object.values(o.material)) if(m?.isTexture)m.dispose();
      o.geometry.dispose();o.material.dispose();
    });
  }
  return {model,triangles,dispose};
}

export async function kiln() {
  const loader=new GLTFLoader();
  // No texture maps are needed to print a block.
  loader.register(parser=>({name:'Glaze',beforeRoot() {
    for(const m of parser.json.materials) {
      delete m.normalTexture;
      delete m.pbrMetallicRoughness.baseColorTexture;
      delete m.pbrMetallicRoughness.metallicRoughnessTexture;
    }
  }}));
  const models=await Promise.all(['jade_wall','wood_bridge','ferry_boat'].map(
    name=>loader.loadAsync('./assets/glb/'+name+'.glb')));
  // A lost context can throw halfway through a batch or silently drop
  // the draws. Re-fire once from the loaded meshes on a fresh canvas.
  for(let attempt=0;;attempt++) {
    let renderer,gl,sheet,kept=false;
    try {
      renderer=new T.WebGLRenderer({antialias:false,alpha:true});
      gl=renderer.getContext();
      const result=fire(renderer,models.map(shape));
      if(gl.isContextLost())throw Error('WebGL context lost');
      sheet=film;
      // Keep the one irreplaceable sheet outside the canvas backing stores,
      // and release the temporary 2D canvas only when the bitmap is ready.
      if(typeof createImageBitmap==='function') {
        try {
          const bitmap=await createImageBitmap(sheet);
          if(bitmap)film=bitmap;
        } catch {}
      }
      kept=true;
      return result;
    } catch(error) {
      if(!attempt&&gl?.isContextLost())continue;
      if(gl?.isContextLost()||/WebGL|getShaderPrecisionFormat/i.test(String(error))) {
        throw Error('WebGL 2 unavailable: '+(error?.message??error));
      }
      throw error;
    } finally {
      if(sheet&&film!==sheet)sheet.width=0;
      else if(!kept&&film instanceof HTMLCanvasElement)film.width=0;
      renderer?.dispose();
      if(renderer)renderer.domElement.width=0;
    }
  }
}

function fire(renderer,fired) {
  renderer.setSize(width,h,false);
  const camera=new T.OrthographicCamera(-.78,.78,.78,-.78,.01,8);
  camera.position.set(0,3.24,2.345);
  camera.lookAt(0,0,0);
  camera.position.y+=.16;
  const plate=new T.WebGLRenderTarget(width,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  renderer.setRenderTarget(plate);
  // The atlas uses one physical pixel per texel.
  const viewport=(...args)=>{plate.viewport.set(...args);renderer.setRenderTarget(plate);};
  renderer.setClearColor(0x000000,0);
  renderer.autoClear=false;
  renderer.clear();
  const [{model:wall,triangles},{model:bridge},{model:boat}]=fired;
  for(let i=0;i<frames;i++) {
    wall.rotation.y=i*2*Math.PI/frames;
    viewport(i%8*size,h-size-Math.floor(i/8)*size,size,size);
    renderer.render(wall,camera);
  }
  // Oversample the three resting diagonals for the fine tile cuts.
  for(let i=0;i<6;i++) {
    for(const o of wall.children)o.material.uniforms.piece.value=i<3?0:-1;
    wall.rotation.y=(i%3-1.5)*Math.PI/2;
    viewport(i*rest,height,rest,rest);
    renderer.render(wall,camera);
  }
  for(let i=0;i<3;i++) {
    for(const o of wall.children)o.material.uniforms.piece.value=0;
    wall.rotation.y=(i-1.5)*Math.PI/2;
    viewport(span*2+i*size,height-size,size,size);
    renderer.render(wall,camera);
  }
  // The other two pieces share the same camera elevation and lamp.
  camera.position.y-=.16;
  function lens(w,a) {
    Object.assign(camera,{left:-w/2,right:w/2,top:a/2,bottom:-a/2});
    camera.updateProjectionMatrix();
  }
  lens(1.08,.54);
  camera.position.y+=.175;
  for(let i=0;i<4;i++) {
    for(const o of bridge.children) {
      o.material.uniforms.front.value=i%2;
      o.material.uniforms.portrait.value=i>>1;
    }
    viewport(i%2*span,h-width-(1+(i>>1))*height,span,height);
    renderer.render(bridge,camera);
    if(i<2) {
      viewport(i*span,0,span,height);
      renderer.render(bridge,camera);
    }
  }
  camera.position.y-=.175;
  lens(1.14,1.14);
  for(let i=0;i<bearings;i++) {
    boat.rotation.y=-i*2*Math.PI/bearings;
    const [x,y]=berth(i);
    viewport(x,h-y-boatSize,boatSize,boatSize);
    renderer.render(boat,camera);
  }
  outline(renderer,plate);
  film=document.createElement('canvas');
  film.width=width;film.height=h;
  film.getContext('2d').drawImage(renderer.domElement,0,0);
  for(const shape of fired)shape.dispose();
  pieces=(c,name,w,angle=0,vertical=false)=>{
    if(name==='boat') {
      const i=(Math.round(angle*bearings/(2*Math.PI))+bearings)%bearings;
      const a=i*2*Math.PI/bearings;
      // Correct for the fraction of a bearing left between baked views.
      const projected=t=>Math.atan2(.81*Math.sin(t),Math.cos(t));
      c.save();c.rotate(projected(angle)-projected(a));
      c.drawImage(film,...berth(i),boatSize,boatSize,-w*.57,-w*.57,w*1.14,w*1.14);
      c.restore();
    } else {
      c.drawImage(film,name==='rail'?span:0,width+Number(vertical)*height,span,height,
        -w*.54,-w*(.27+.585*.175-.029),w*1.08,w*.54);
    }
  };
  return {triangles,draw(c,angle,width,locked=false) {
    const i=frame(angle);
    const w=1.56*width;
    const pose=seat(angle);
    if(pose>=0)c.drawImage(film,(pose+(locked?3:0))*rest,night-rest,rest,rest,-w/2,-w/2,w,w);
    else c.drawImage(film,i%8*size,Math.floor(i/8)*size,size,size,-w/2,-w/2,w,w);
  }};
}
