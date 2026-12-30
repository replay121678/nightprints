import { getTileChannels,rotateDir } from '../puzzle/graph.js';
import { places,doors } from '../town/map.js';
import { address,cell } from '../town/days.js';
import { ink } from './after.js';

const words={
  indigo:['Indigo','쪽빛'],vermilion:['Vermilion','주홍'],child:['The child','꼬마'],
  well:['the well','우물'],lantern:['the lantern','등'],gate:['the gate','문'],
  kiln:['the kiln','가마'],new:['the new house','새집'],mill:['the mill','물방아'],
  jars:['the jars','항아리'],pines:['the pines','소나무'],bench:['the bench','긴 의자'],
  bridge:['the bridge','다리'],pond:['the water','물가'],rice:['the fields','논'],wall:['the fence','담장'],
  blue:['the indigo shop','쪽빛 가게'],red:['the vermilion shop','주홍 가게'],
  N:['up','위'],S:['down','아래'],E:['right','오른쪽'],W:['left','왼쪽']
};
export const by={E2:'well',G2:'lantern',I2:'gate',E4:'jars',G4:'pond',I4:'bench',K4:'kiln',E6:'blue',G6:'new',K6:'red'};
const place=id=>({A6:'blue',O6:'red'})[id]??places[id];

export function wallName(tile,map,say) {
  const name=key=>say(...words[key]);
  const wall=id=>say('Wall by '+name(by[id]),name(by[id])+(by[id]==='well'?'가':' 옆')+' 담');
  function lane(dir) {
    // Fixed bends have no button of their own. Follow them to a door
    // or to the next named control, keeping landmarks along the road.
    const via=[],side=name(rotateDir(dir,map.v.vertical?1:0));
    let id=tile.id;
    for(;;) {
      const {lane,reverse}=map.out.get(id+dir);
      const ids=reverse?[...lane.ids].reverse():lane.ids;
      via.push(...ids.slice(1,-1).map(place).filter(Boolean).map(name));
      id=ids.at(-1);
      if(place(id))return [...via,name(place(id))].join(', ');
      const next=map.walls.find(t=>t.id===id);
      if(!next.locked) {
        const road=via.join(', ')||side;
        return say(road+' ('+wall(id).toLowerCase()+')',road+' 쪽 '+wall(id));
      }
      const incoming=p=>map.out.get(id+p).lane===lane;
      const bend=getTileChannels(next).find(c=>c.ports.some(incoming));
      dir=bend.ports.find(p=>!incoming(p));
    }
  }
  const pairs=getTileChannels(tile).map(({ports})=>{
    const [a,b]=ports.map(lane);
    const tail=(b.charCodeAt(b.length-1)-0xac00)%28;
    return say(a+' to '+b,a+'에서 '+b+(tail===0||tail===8?'로':'으로'));
  });
  return wall(tile.id)+'. '+pairs.join('. ')+'.';
}

// Speak the same coloured door marks and boat as the map.
export function marks(sheet,say) {
  const name=key=>say(...words[key]);
  const goals=sheet.order.walkers.map(({who,to})=>{
    const destinations=[to].flat().map(id=>name(place(id)));
    if(!destinations.length)return '';
    return say(name(who)+' to '+destinations.join(' or ')+'.',
      name(who)+' 길. '+destinations.join(', ')+'.');
  });
  if(sheet.boat) {
    const near=name(by[sheet.boat]);
    goals.push(say('Boat by '+near+'.','배는 '+near+' 옆.'));
  }
  return goals.filter(Boolean).join(' ');
}

export function meetingPlace(sheet,cells) {
  const stops=cells.map(c=>places[address(c)]).filter(Boolean);
  const meeting=sheet.order.wishes.find(w=>w.kind==='meet'&&stops.includes(w.at));
  return meeting?.at??stops.find(p=>p!=='bridge')??stops[0];
}

// What the order slip answers while the print is not right yet. The face in
// a wrong window alone did not tell a newcomer what had happened.
export function reply(sheet,say) {
  const name=key=>say(...words[key]);
  const {wet,order}=sheet;
  if(sheet.done||!order.wishes.length&&!order.walkers.some(w=>[w.to].flat().length))return '';
  if(wet) {
    const learn=order.number<3?say(' Press a green wall to turn it. Send them again.',' 초록 담은 누르면 돌아간다. 돌리고 다시 보내자.'):'';
    if(wet.end.kind==='spill')
      return say('No boat here. It is at the other shore.','여기엔 배가 없다. 배는 건너편에 있다.')+learn;
    const here=name(place(address(wet.end)));
    const goals=[...new Set([order.walkers.find(w=>w.who===wet.who).to].flat().map(id=>name(place(id))))];
    return say('That is '+here+'. '+name(wet.who)+' wanted '+(goals[1]?'one of the lit doors':goals[0])+'.',
      '여기는 '+here+'. '+name(wet.who)+' 길은 '+(goals[1]?'둘이 고른 문':goals[0])+'까지다.')+learn;
  }
  const broken=sheet.wishes.findIndex(w=>w.ok===false);
  if(broken<0)return '';
  const wish=order.wishes[broken],at=wish.at&&name(wish.at);
  const [a,b]=(wish.kind==='pass'?[wish.who]:wish.who??['indigo','vermilion']).map(name);
  return say('Not yet. ','아직이다. ')+{
    apart:()=>order.number===7
      ?say('Indigo and Vermilion shared a stretch. Send one of them another way.','쪽빛, 주홍이 같은 데를 걸었다. 하나는 다른 길로 보내자.')
      :say('They shared a stretch. One of them has to go another way.','둘이 같은 데를 걸었다. 하나는 다른 길로 보내자.'),
    pass:()=>say(a+' has to pass '+at+'.',a+' 길은 '+at+' 옆을 지나야 한다.'),
    meet:()=>say(a+' and '+b+' have to share the road once'+(at?', by '+at:'')+'.',a+', '+b+' 길이 '+(at?at+'에서 ':'')+'한 번 만나야 한다.'),
    together:()=>say('They have to share three steps in a row.','이어서 세 걸음을 같이 걸어야 한다.'),
    first:()=>say('From '+at+' on they have to share one road.',at+'부터는 한길로 가야 한다.'),
    home:()=>say('They have to go in at one door.','한 문으로 가야 한다.')
  }[wish.kind]();
}

// The longest thing the slip can say on this evening, to keep room for it
// where the slip lies under the map.
export function longest(order,say) {
  const wrong=order.walkers.flatMap(({who})=>Object.keys(doors).map(id=>({order,wet:{who,end:{...cell(id),kind:'wrong'}}})));
  const spill={order,wet:{who:order.walkers[0].who,end:{kind:'spill'}}};
  const broken=order.wishes.map((_,i)=>({order,wishes:order.wishes.map((_,k)=>({ok:k!==i}))}));
  return [...wrong,...order.boat||order.number>4?[spill]:[],...broken].map(s=>reply(s,say)).reduce((a,b)=>b.length>a.length?b:a,'');
}

export function account(sheet,say) {
  const name=key=>say(...words[key]);
  const lines=[...ink(sheet),sheet.wet].filter(Boolean).map(({who,end})=>{
    const dest=name(end.kind==='spill'?'pond':place(address(end)));
    return say(name(who)+' reached '+dest+'.',name(who)+', '+dest+'에 도착.')+
      (end.reason==='no-boat'?say(' No boat.',' 배가 없다.'):'');
  });
  for(const {who:[a,b],cells} of sheet.stretches) {
    const at=meetingPlace(sheet,cells);
    const where=at?name(at):'';
    const other=name(b).replace(/^The /,'the ');
    lines.push(say(name(a)+' met '+other+(where?' by '+where:'')+'.',
      name(a)+', '+name(b)+'. '+(where?where+'에서 ':'')+'같이 걸었다.'));
  }
  if(sheet.done) lines.push(sheet.order.title[say('en','ko')]+say('. Printed.','. 찍었다.'));
  else if(sheet.wishes.some(w=>w.ok===false)) lines.push(say('The order still stands.','주문을 다시 보자.'));
  return lines.join(' ');
}
