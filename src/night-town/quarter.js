import { doors, places } from '../town/map.js';
import { address } from '../town/days.js';
import { network,point } from './streets.js';

const storySize={
  bench:[244,201],over:[101,104],under:[103,104],shutters:[214,110],letter:[119,129],
  steps:[164,131],home:[179,180],well:[178,113],jars:[165,90],pines:[176,122]
};
export {storySize};
const lots = {
  indigo:[-25,-64,146,122],vermilion:[24,-65,151,121],
  well:[-21,-35,99,71],lantern:[-24,-35,75,69],
  gate:[18,-40,116,78],kiln:[0,-42,109,82],
  new:[-17,35,116,78],mill:[-14,40,134,82],
  jars:[-14,-57,91,69],pines:[-70,-69,81,71],bench:[-99,28,92,55],
  wall:[65,27,108,48],rice:[-266,-72,134,89]
};
const portraitLots={
  indigo:[35,-33,116,93],vermilion:[30,40,116,92],
  well:[10,-37,107,81],lantern:[22,-27,82,63],gate:[14,26,108,62],kiln:[36,8,93,66],
  new:[-44,6,83,72],mill:[-51,-12,105,79],
  jars:[55,-12,71,57],pines:[-54,-24,74,69],bench:[-7,-61,98,67],
  wall:[-35,60,94,43],rice:[62,-156,102,92]
};

const stories=[
  [1,'well','well',-12,-44,.81,8,-34,.66],
  [2,'shutters','gate',12,-38,.65,16,30,.56],
  [3,'over','bridge',-104,-101,.88,90,-82,.72],
  [3,'under','bridge',166,-78,.91,-78,68,.76],
  [4,'bench','bench',-202,-29,.715,-35,-185,.66],
  [5,'jars','jars',-30,-67,.75,58,-20,.75],
  [5,'pines','pines',-40,61,.59,-56,-30,.61],
  [6,'steps','jars',-84,128,.85,-109,-124,.93],
  [7,'letter','kiln',120,182,.84,-189,147,.78],
  [8,'home','lantern',-29,-10,.56,57,-127,.72]
];
export function moons(number,days,width,horizon) {
  return Array.from({length:number},(_,i)=>({
    x:width*(.103+i*.1135), y:horizon*.323,
    phase:(i+1)/8, current:i===number-1
  })).filter((m,i)=>m.current||days.includes(i+1));
}

export function district(sheet,v,atlas=false) {
  const {order,done}=sheet,n=order.number;
  const print=done||atlas,map=network(order,v);
  const days=Array.from({length:atlas?8:n-1+Number(done)},(_,i)=>i+1);
  const visited=new Set(Object.values(sheet.walks).filter(Boolean).flatMap(w=>[...w.cells,w.end].map(address)));
  const sources=order.walkers.map(w=>w.from);
  const targets=order.walkers.flatMap(w=>w.to);
  const objects=[],badges=[];
  const scene=stories.filter(([day])=>atlas||done&&day===n).map(row=>{
    const [,name]=row;
    if(name==='over'&&atlas&&!v.vertical)return [3,name,'bridge',-178,-55,.76];
    if(name==='bench'&&atlas&&!v.vertical)return [4,name,'bench',-218,-31,.8];
    if(name==='home'&&!atlas) {
      const door=places[address(sheet.walks.indigo.end)];
      if(door==='gate')return [8,name,door,19,-33,.59,24,41,.48];
      if(door==='new')return [8,name,door,-3,40,.58,-42,-4,.49];
    }
    return row;
  });
  const site=name=>Object.keys(places).find(id=>places[id]===name);
  function add(name,id,[dx,dy,w,h],attrs) {
    const [x,y]=v.pin(id);
    objects.push({id,name,x:x+dx,y:y+dy,w,h,...attrs});
  }
  for(const [id,name] of Object.entries(places)) {
    if(!lots[name]||scene.some(([,pic,at])=>at===name&&pic!=='steps'&&pic!=='letter')) continue;
    const shop=['indigo','vermilion'].includes(name),door=!!doors[id];
    const wanted=order.wishes.some(w=>w.at===name);
    const lit=atlas||sources.includes(id)||(print?door&&visited.has(id):targets.includes(id)||wanted);
    let shape=(v.vertical?portraitLots:lots)[name];
    if(!v.vertical&&name==='pines'&&scene.some(([,pic])=>pic==='bench'))shape=[-10,55,76,58];
    add(name,id,shape,{
      shop,door,house:['mill','new','kiln'].includes(name),lit,
      mirror:name==='vermilion'?-1:1,quiet:!lit
    });
  }
  for(const [day,name,at,dx,dy,k,px,py,z] of scene) {
    const [w,h]=storySize[name],s=(v.vertical?z:k)*(day===4&&atlas?.79:1);
    add(name,site(at),[v.vertical?px:dx,v.vertical?py:dy,w*s,h*s],{
      story:true,day,lit:true,current:!atlas,door:!!doors[site(at)]&&name!=='letter',mirror:name==='over'?-1:1
    });
  }
  if(!print) for(const {who,to} of order.walkers) {
    for(const id of [to].flat()) {
      if(badges.some(b=>b.id===id))continue;
      const [x,y]=v.pin(id);
      badges.push({id,x,y,who:Array.isArray(to)?'plum':who});
    }
  }
  const landings=[point(map.ferry,0),point(map.ferry,map.ferry.length)];
  // In play a demanded crossing and the available ferry are already part
  // of the order. On a print, follow the actual footprints, even on night 9.
  const bridgeUsed=atlas||visited.has(map.bridge)||!print&&n===3;
  const pondUsed=atlas||visited.has(map.ferry.ids[1])||!print&&!!sheet.boat;
  const hinges=new Set(map.walls.filter(t=>visited.has(t.id)).map(t=>t.id));
  return {map,bridgeUsed,pondUsed,hinges,lots:objects,badges,landings,visited,atlas,days,print,n,boat:sheet.boat,moons:moons(atlas?8:n,days,v.width,v.horizon)};
}
