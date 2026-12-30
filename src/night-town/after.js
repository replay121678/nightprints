import { begin, DAYS, send, turn, address, at } from '../town/days.js';
import { build, blank } from '../town/survey.js';
import { stones, places } from '../town/map.js';
import { walkOf } from '../puzzle/walks.js';
import { judgeLanes } from '../puzzle/lanes.js';

export const ninth = 9;
const titles = {
  one: ['One Set of Footprints','발자국 하나'],
  apart: ['Separate Ways','다른 길'],
  once: ['Once on the Way','길에서 한 번'],
  bench: ['By the Bench','긴 의자 옆'],
  pines: ['Under the Pines','소나무 아래'],
  jars: ['Among the Jars','항아리 사이'],
  long: ['A Long Way Together','긴 길을 같이'],
  three: ['Three on One Road','세 길이 한 길'],
  water: ['At the Water’s Edge','물가에서'],
  door: ['One Door for Two','둘이 한 문으로'],
  again: ['More Than Once','한 번 더']
};

export function start(number) {
  if(number!==ninth) return begin(number);
  const order=build({...DAYS[6], active:stones});
  order.number=ninth;
  order.title={en:'The Nameless Order',ko:'이름 없는 주문'};
  order.line={en:'',ko:''};
  order.wishes=[];
  for(const w of order.walkers) w.to=[];
  return blank(order);
}

export const ink=sheet=>Object.values(sheet.walks).filter(Boolean);
const spot=c=>places[address(c)];
// On an open sheet a landing is as good an end as a door. Give the lane
// judge a copy with all ends admitted, retaining the actual ends on paper.
function freeWalk(state,who) {
  const walk=walkOf(state.order,who,state.boat);
  if(walk.end.kind==='wrong') walk.end.kind='home';
  const walks={...state.walks};
  delete walks[who];
  walks[who]=walk;
  const arrived=Object.fromEntries(ink({walks}).map(w=>[w.who,{...w,end:{...w.end,kind:'home'}}]));
  const result=judgeLanes(state.order,arrived);
  return {...state,...result,done:false,walks,boat:walk.voyages.at(-1)?.to??state.boat};
}

export function nameOf(sheet) {
  const walks=ink(sheet);
  // A crossing alone tells us nothing about a meeting. Keep the approaches
  // on either side of the arch, where people may actually share a lane.
  const runs=sheet.stretches.map(r=>r.cells.filter(c=>spot(c)!=='bridge')).filter(c=>c.length);
  if(walks.some(w=>w.end.kind==='spill')) return 'water';
  if(walks.length===1) return 'one';
  if(walks.length===3) {
    const shared=walks.map(w=>new Set(w.cells.filter(c=>!c.byBoat&&spot(c)!=='bridge')
      .map(c=>address(c)+[c.in,c.out].sort().join(''))));
    if([...shared[0]].some(k=>shared[1].has(k)&&shared[2].has(k))) return 'three';
  }
  if(new Set(walks.map(w=>address(w.end))).size<walks.length) return 'door';
  if(!runs.length) return 'apart';
  if(runs.some(run=>run.length>=6)) return 'long';
  if(runs.length>1) return 'again';
  return runs[0].map(spot).find(p=>['bench','jars','pines'].includes(p))??'once';
}

// The same transitions drive clicks, saved prints and unfinished evenings.
// A bad action invalidates that page, never supplies tiles or prose to the UI.
export function apply(sheet,action) {
  if(sheet.done||typeof action!=='string') return null;
  const {order}=sheet,free=order.number===ninth;
  if(action==='print'&&free&&ink(sheet).length) {
    const kind=nameOf(sheet),walks=ink(sheet);
    const [en,ko]=kind==='door'&&walks.length===3&&new Set(walks.map(w=>address(w.end))).size===1
      ?['One Door for Three','세 길이 한 문으로']:titles[kind];
    return {...sheet,done:true,order:{...order,title:{en,ko}}};
  }
  if(order.walkers.some(w=>w.who===action)) {
    if(!free) return send(sheet,action);
    return sheet.walks[action]?null:freeWalk(sheet,action);
  }
  const back=action.startsWith('-'),id=back?action.slice(1):action;
  if(!stones.includes(id)||at(order,id).locked) return null;
  return turn(sheet,id,back?-1:1);
}
