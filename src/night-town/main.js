import { prepare,clearPortraits } from '../flat-board/portraits.js';
import { clearStock,MissingCanvas } from '../flat-board/stock.js';
import { NightSound } from '../audio/night-sound.js';
import { turnScore } from '../audio/night-notes.js';
import { cut,draw,motif,bridge } from '../open/prints.js';
import { DAYS,at,orderFor,address } from '../town/days.js';
import { point,journey,progress,view,clamp } from './streets.js';
import { district } from './quarter.js';
import { kiln } from './kiln.js';
import { scenery,actor,answer,clearScenery } from './paper.js';
import { evening,lanes } from './evening.js';
import { colors,strips,walls } from './strips.js';
import { swing,turnTime } from './imprint.js';
import { company } from './company.js';
import { releaseWalk } from './sheets.js';

import { apply,ninth,ink } from './after.js';
import { readBook,saveChange,syncBook,hasUnsavedPrint,replay,empty,applyToBook } from './ledger.js';
import { dusk,moon,keep } from './title.js';
import { account,marks,reply,longest,wallName,by } from './counter.js';
import { recorder } from './record.js';

const query=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const $=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const plate=query.get('plate')==='1',preview=query.get('night')==='1';
const direct=preview||plate;
let book=direct?empty():readBook(),cover=!direct;
let lang=(query.get('lang')??book.lang??navigator.language).startsWith('ko')?'ko':'en';
const say=(en,ko)=>lang==='ko'?ko:en;
const shop=()=>say('Nightprints','밤에 찍은 길');
const names={indigo:['Send Indigo','쪽빛 보내기'],vermilion:['Send Vermilion','주홍 보내기'],child:['Send the child','꼬마 보내기']};
const calendar=DAYS.map(day=>orderFor(day.number));
document.documentElement.lang=lang;
// The CSS serif fallback is playable even if the cut font never arrives.
const font=document.fonts.load(lang==='ko'?'18px "Song Myung"':'18px Fell').catch(()=>{});
const model=kiln();
$('#look').hidden=true;
$('#look').append($('#night-type').content);
document.body.insertAdjacentHTML('beforeend',`
  <main id="quarter" hidden>
    <canvas id="paper"></canvas><canvas id="land"></canvas><canvas id="print"></canvas>
    <canvas id="doors"></canvas><canvas id="jade"></canvas><canvas id="actors"></canvas><canvas id="scene" role="img"></canvas>
    <section id="order"><h1></h1><p></p><canvas width="128" height="128"></canvas></section>
    <div id="plots"></div><div id="walkers"></div>
    <button id="press" class="slip" hidden></button>
    <nav id="edges"><button id="undo" class="slip"></button><button id="hush" class="slip"></button><button id="menu" class="slip"></button></nav>
    <h2 id="caption"></h2><button id="sheet" hidden></button><p id="save-note" hidden></p>
    <section id="proof" hidden><h2></h2><button class="slip" id="keep"></button>
      <button class="slip" id="another"></button><button class="slip" id="more"></button></section>
  </main>
  <dialog id="book">
    <header><h2></h2><button id="resume"></button></header>
    <section id="months">${calendar.map(d=>`<button data-day="${d.number}">
      <canvas width="100" height="100" aria-hidden="true"></canvas><span></span></button>`).join('')}</section>
    <section id="binding"><button id="atlas"></button><button id="ninth"></button>
      <button id="reset"></button><button id="language"></button><button id="sound"></button>
      <button id="restart"></button></section>
    <p id="save-menu-note" hidden></p>
  </dialog>
  <dialog id="erase" aria-labelledby="question"><p id="question"></p><button id="no"></button><button id="yes"></button></dialog>
  <dialog id="souvenir"><img><p></p><button></button></dialog>
`);
const main=$('#quarter'),dialog=$('#book');
$('#order').after($('#free-line'));
main.classList.toggle('plate',plate);
const sound=Object.assign(new NightSound(),{muted:plate||book.muted});
if(!plate)sound.soon();
// The whole town sounds as it was printed here, also on an earlier visit.
const song=()=>sound.town(v,n=>book.prints[n]&&replay(n,book.prints[n]));
const record=recorder();
const [fired]=await Promise.all([model,font]);
let state,actions=[],layout,atlas=false,d,v,cast,j,hover,active,raf,stats=[],figures=[],clickDelay;
let review=false,afterEight=false,townPage;
let saveLost=false,unsavedWarned=false,pendingSheetNote=false,sheetSaveNote=false,liveSaveNote=false;
const displayed=()=>townPage??state;
const free=()=>state.order.number===ninth;
const reached=n=>direct||n===1||!!book.prints[n-1];
const saveNote=()=>say(
  'This browser does not save the game. Your prints last until you close this page.',
  '여기서는 찍은 길이 남지 않는다. 다시 열면 없다.'
);
function dismissSaveNote() {
  if(!sheetSaveNote)return;
  sheetSaveNote=false;
  $('#save-note').textContent='';
  $('#save-note').hidden=true;
}
function persist(change,freshPrint=false) {
  if(direct) {
    applyToBook(book,change);
    return true;
  }
  const ok=saveChange(book,change);
  if(ok||change.replace) {
    saveLost=unsavedWarned=pendingSheetNote=sheetSaveNote=liveSaveNote=false;
    $('#save-note').textContent='';$('#save-note').hidden=true;
    $('#save-menu-note').textContent='';$('#save-menu-note').hidden=true;
  } else if(hasUnsavedPrint(book)) {
    saveLost=true;
    if(freshPrint&&!unsavedWarned) {
      unsavedWarned=true;
      pendingSheetNote=true;
      liveSaveNote=true;
    }
  }
  return ok;
}
function remember(page=state,{draft=false,print=false,clearDraft=false}={}) {
  const n=page.order.number;
  const mode=afterEight?'town':review?'review':page.done?'print':'play';
  const change={day:n,mode};
  if(print&&page.done) {
    change.prints={[n]:actions};
    if(!review)change.drafts={[n]:null};
  } else if(clearDraft) {
    change.drafts={[n]:null};
  } else if(draft&&!page.done) {
    change.drafts={[n]:actions};
  }
  persist(change,print&&page.done&&!review);
}
function labels() {
  document.documentElement.lang=lang;
  const {number,title}=state.order;
  $('#name').textContent=shop();
  // The tag on the title plate names the evening that the press opens.
  $('#start').textContent=!book.prints[1]?say('The first evening','첫날 밤'):atlas?say('The whole town','마을'):title[lang];
  $('#order h1').textContent=title[lang];
  slip();
  $('#caption').textContent=title[lang];
  $('#caption').dataset.told=say('Printed tonight. Walked tomorrow.','오늘 밤 찍었으니 내일 걷는다.');
  $('#proof h2').textContent=title[lang];
  $('#undo').textContent=say('Undo','무르기');
  $('#hush').textContent=sound.muted?say('Sound','소리'):say('Mute','조용히');
  $('#hush').setAttribute('aria-pressed',sound.muted);
  $('#hush').setAttribute('aria-label',say('Mute','조용히'));
  $('#menu').textContent=$('#more').textContent=say('Menu','메뉴');
  $('#press').textContent=say('Print it','찍기');
  $('#keep').textContent=say('Keep it','간직하기');
  $('#another').textContent=say('Another','한 장 더');
  $('#book h2').textContent=shop();
  dialog.setAttribute('aria-label',$('#menu').textContent);
  $('#souvenir').setAttribute('aria-label',$('#keep').textContent);
  $('#souvenir p').textContent=say('Press and hold the picture to save it.','그림을 길게 누르면 간직할 수 있다.');
  $('#resume').textContent=$('#no').textContent=$('#souvenir button').textContent=say('Back','돌아가기');
  $('#language').textContent=say('우리말','English');
  $('#language').lang=say('ko','en');
  $('#reset').textContent=say('This evening again','이 밤 다시');
  $('#sound').textContent=sound.muted?say('Sound off','소리 없음'):say('Sound on','소리 있음');
  $('#sound').setAttribute('aria-pressed',!sound.muted);
  $('#sound').setAttribute('aria-label',say('Sound','소리'));
  $('#restart').textContent=say('From the first evening','첫날부터 다시');
  $('#question').textContent=say('Erase every print and start again?','찍은 길을 다 지우고 첫날부터 다시 할까?');
  $('#yes').textContent=say('Erase them','다 지우기');
  $('#atlas').textContent=say('The whole town','마을');
  $('#ninth').textContent=say('The Nameless Order','이름 없는 주문');
  $('#ninth').hidden=!reached(9);
  $('#save-menu-note').textContent=saveLost?saveNote():'';
  $('#save-menu-note').hidden=!saveLost;
  for(const e of all('#months button')) {
    const n=Number(e.dataset.day),printed=!!book.prints[n];
    e.disabled=!reached(n);
    e.querySelector('span').textContent=e.disabled?'':calendar[n-1].title[lang];
    e.setAttribute('aria-label',n+'. '+(e.disabled?say('Blank','아직'):e.textContent.trim())+(printed?say('. Printed','. 찍었다'):''));
    e.setAttribute('aria-current',String(n===number));
    moon(e.querySelector('canvas'),n,printed,n===number);
  }
  for(const b of all('[data-who]')) b.textContent=say(...names[b.dataset.who]);
  const c=$('#order canvas').getContext('2d'),col='#a93923';
  c.clearRect(0,0,128,128);
  c.lineCap=c.lineJoin='round';
  if(free())return;
  draw(c,64,64,1.24,1.24,()=>{
    cut(c,'M-44-43L43-44 44 43-45 44Z',col,5);
    if(number===3) bridge(c,0,-4,.34);
    else if(number===5) {
      motif(c,'jars',-12,12,42,39,col);motif(c,'pines',12,-10,53,51,col);
    } else motif(c,['','well','home','','bench','','stones','child','home'][number],0,0,70,68,col);
  });
}
// The slip says what was ordered, or in what way tonight's print is not it yet.
function slip() {
  const {number,line}=state.order;
  const text=!active&&reply(state,say)||
    (number===5?say('The rain took the plank. There is one boat. ','널판은 비에 떠내려갔다. 배는 한 척뿐이다. '):'')+line[lang];
  if($('#order p').textContent!==text)$('#order p').textContent=text;
}
function indicate() {
  const walking=!!active?.who,done=state.done&&!atlas,proof=done&&free();
  Object.assign(main.dataset,{day:state.order.number,done,walking,atlas,wet:displayed().wet?.who??'',boat:state.boat??'',
    turned:!!state.last,free:free(),proof});
  const watching=walking||done||atlas;
  for(const el of all('#walkers,#order,#plots,#edges'))el.inert=watching;
  $('#order').hidden=free();
  $('#free-line').hidden=!free()||watching;
  $('#press').hidden=!free()||watching||!ink(state).length;
  $('#proof').hidden=!proof;
  $('#sheet').hidden=!watching||proof;
  // The whole sheet can be pressed. A slip on it says where that leads.
  const next=review?say('Play this evening again','이 밤 다시'):
    state.order.number===calendar.length?say('The whole town','마을'):say('Next evening','다음 밤');
  const leads=walking?say('Finish the walk','마저 걷기'):atlas?
    (afterEight&&(!preview||plate)?say('The Nameless Order','이름 없는 주문'):say('Back','돌아가기')):next;
  $('#sheet').setAttribute('aria-label',leads);
  $('#sheet').innerHTML=walking||!watching||proof?'':'<span></span>';
  if($('#sheet span'))$('#sheet span').textContent=leads;
  slip();
  for(const b of all('[data-cell]')) {
    const t=at(state.order,b.dataset.cell);
    b.setAttribute('aria-label',wallName(t,d.map,say));
    b.dataset.rot=t.rot;
  }
  for(const b of all('[data-who]')) {
    b.dataset.printed=!!state.walks[b.dataset.who]&&active?.who!==b.dataset.who;
    b.disabled=free()&&!!state.walks[b.dataset.who];
    b.hidden=b.disabled;
  }
  if(free()&&!layout.outside&&!watching) {
    const remaining=all('[data-who]:not([hidden])');
    remaining.forEach((tag,i)=>box(tag,layout.w*(.078+i*.15),layout.h*.962,tag.offsetWidth,tag.offsetHeight));
  }
  if(pendingSheetNote&&done&&!walking&&!atlas) {
    pendingSheetNote=false;
    sheetSaveNote=true;
  }
  const showSaveNote=sheetSaveNote&&done&&!atlas&&!walking;
  $('#save-note').textContent=showSaveNote?saveNote():'';
  $('#save-note').hidden=!showSaveNote;
  const details=account(state,say);
  const title=free()?$('#free-line [lang='+lang+']').textContent:$('#order h1').textContent+'.';
  const description=atlas?say('The whole town. Eight moons above the walks.','마을. 길 위에 달 여덟.')+' '+account(displayed(),say):
    title+' '+(done?'':marks(state,say))+' '+details;
  $('#scene').setAttribute('aria-label',description);
  let line=cover||walking?'':atlas?description:done?details:
    reply(state,say)||details||(free()?description:description+' '+$('#order p').textContent);
  if(liveSaveNote&&done&&!cover&&!walking&&!atlas) {
    line=(line?line+' ':'')+saveNote();
    liveSaveNote=false;
  }
  if($('#status').textContent!==line)$('#status').textContent=line;
}
function layer(id,clear=true) {
  const el=$('#'+id),c=el.getContext('2d');
  c.resetTransform();
  if(clear)c.clearRect(0,0,el.width,el.height);
  c.setTransform(el.width/v.width,0,0,el.height/v.height,0,0);
  return c;
}
function screen(x,y) {
  return [x*layout.w/v.width,y*layout.h/v.height];
}
function box(el,x,y,w,h) {
  w=Math.max(44,w);h=Math.max(44,h);
  const left=Math.max(0,Math.min(layout.w-w,x-w*.5)),top=Math.max(0,y-h*.5);
  Object.assign(el.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'});
}
// A small portrait plate needs two samples across a one-pixel gouge
// even on a low-density display. The map and the buttons keep their size.
const densityFor=(w,h)=>Math.min(2,w<560&&h>w?2:devicePixelRatio,2400/Math.max(w,h));
let resizeTimer,orientTimer,fittedWidth,fittedHeight,fittedRatio;
function pageHeight() {
  const vp=window.visualViewport,width=document.documentElement.clientWidth;
  if(!vp)return innerHeight;
  // A pinch should magnify the current layout, not make a smaller board.
  if(vp.scale!==1)return width===fittedWidth?fittedHeight:innerHeight;
  if(vp.height>0&&Math.round(vp.width)===width)return Math.min(innerHeight,Math.round(vp.height));
  return innerHeight;
}
// Prepare the dry paper and the newly opened story before starting the
// walk clock. The last stride and the pause at the door only use copies.
function impressions(next) {
  const w=document.documentElement.clientWidth,h=pageHeight(),k=densityFor(w,h);
  const districtAtRest=district(next,v);
  const plates={district:districtAtRest,journey:journey(next,districtAtRest.map)};
  for(const id of ['paper','doors']) {
    const plate=plates[id]=document.createElement('canvas');
    plate.width=Math.round(w*k);plate.height=Math.round(h*k);
    const c=plate.getContext('2d');
    if(!c) {
      plate.width=0;
      if(plates.paper)plates.paper.width=0;
      return null; // Draw this print on arrival instead.
    }
    c.setTransform(plate.width/v.width,0,0,plate.height/v.height,0,0);
    if(id==='paper')evening(c,v,districtAtRest);
    else scenery(c,districtAtRest);
  }
  return plates;
}
function copyPlate(id,source) {
  const c=layer(id);
  c.resetTransform();c.drawImage(source,0,0);
}
function resize(prepared) {
  clearTimeout(resizeTimer);
  const width=document.documentElement.clientWidth,height=pageHeight(),vertical=height>width*1.13;
  fittedWidth=width;fittedHeight=height;fittedRatio=devicePixelRatio;
  document.documentElement.style.setProperty('--vh',height/100+'px');
  const outside=vertical||width<1050||height<604;
  const play=!state.done&&!atlas;
  const rail=outside&&!vertical&&width>=540&&height<600&&play&&!plate;
  const tight=rail&&height<360;
  const w=rail?width-Math.min(250,Math.max(200,Math.round(width*.27))):width;
  v=view(vertical);
  main.classList.toggle('outside',outside);
  main.classList.toggle('vertical',vertical);
  main.classList.toggle('rail',rail);
  main.classList.toggle('tight',tight);
  main.style.setProperty('--rail',width-w+'px');
  main.style.setProperty('--f',Math.min(1.5,Math.max(.7,Math.min(w/1600,height/900))));
  main.dataset.day=state.order.number;
  $('#order').hidden=free();
  // The slip keeps the height of its order when it answers in fewer words.
  // Under the map it also keeps room for its longest answer.
  const words=$('#order p'),text=words.textContent;
  words.style.minHeight='';
  let tall=reply(state,say)?0:words.offsetHeight;
  if(outside&&!free()) {
    words.textContent=longest(state.order,say);
    tall=Math.max(tall,words.offsetHeight);
    words.textContent=text;
  }
  if(tall)words.style.minHeight=tall+'px';
  const reserve=plate||rail?0:outside&&play?(free()?167:$('#order').offsetHeight+117):
    outside&&free()&&state.done&&!atlas?94:0;
  const h=Math.max(250,height-reserve);
  const scale=Math.min(w/v.width,h/v.height);
  layout={w,h,vertical,scale,outside,rail};
  main.style.height=height+'px';
  main.style.setProperty('--map',h+'px');
  const density=densityFor(w,h);
  for(const c of all('#quarter>canvas')) {
    c.width=Math.round(w*density);c.height=Math.round(h*density);
    c.style.height=h+'px';c.style.width=w+'px';
  }
  const targets=all('[data-who]');
  targets.forEach((tag,i)=>{
    tag.style.cssText='--dye:'+colors[tag.dataset.who];
    if(rail) {
      const step=tight?46:47,top=height-(tight?52:54)-(targets.length-i)*step-(free()?49:0);
      Object.assign(tag.style,{left:w+7+'px',top:top+'px',width:width-w-14+'px',height:'44px'});
    } else if(outside) {
      const gap=5,slot=Math.min((w-8)/targets.length,195);
      box(tag,w/2+(i-(targets.length-1)/2)*slot,h+27,slot-gap,46);
    } else {
      if(free())return; // The unprinted names are placed together in indicate().
      const p={indigo:[117,706],vermilion:[1484,664],child:[674,865]}[tag.dataset.who];
      box(tag,...screen(...p),tag.offsetWidth,tag.offsetHeight);
    }
  });
  // In short portrait maps the bench and kiln can be less than a
  // finger apart. Share the adjustment between their two hit areas.
  const cells=all('[data-cell]');
  const pair=vertical&&cells.some(b=>b.dataset.cell==='I4')&&cells.some(b=>b.dataset.cell==='K4');
  const gap=pair?(v.pin('K4')[1]-v.pin('I4')[1])*h/v.height:44;
  const shift=Math.max(0,44-gap)/2;
  for(const b of cells) {
    const id=b.dataset.cell,[x,y]=screen(...v.pin(id));
    box(b,x,y+(id==='K4'?shift:id==='I4'?-shift:0),scale*111,scale*105);
  }
  const paper=$('#paper');
  try {
    settle(prepared?.paper?.width===paper.width&&prepared.paper.height===paper.height?prepared:null);
  } catch(error) {
    if(!(error instanceof MissingCanvas)||!active?.who)throw error;
    $('#status').textContent='';
    return finish(true,true);
  }
  if(cover) {
    $('#look').style.height=height+'px';
    $('#begin').style.paddingBottom=height*.83+'px';
    dusk($('#begin canvas'),fired,calendar.filter(d=>book.prints[d.number]).length,height);
  }
}
function settle(prepared) {
  releaseWalk(d?.map);
  d=prepared?.district??district(displayed(),v,atlas);
  if(free()) { d.days=d.days.slice(0,8);d.moons=d.moons.slice(0,8); }
  // A visitor to the other shop can stand behind its Send button.
  const tags=d.print||layout.outside||free()?[]:all('[data-who],#order').map(b=>{
    const r=b.getBoundingClientRect(),sx=v.width/layout.w,sy=v.height/layout.h;
    return {x:(r.x+r.width/2)*sx,y:(r.y+r.height/2)*sy,w:r.width*sx,h:r.height*sy};
  });
  cast=d.print?{figures:()=>[]}:company(d,tags);
  main.dataset.scenes=d.days.join(',');
  if(prepared)copyPlate('paper',prepared.paper);
  else evening(layer('paper'),v,d);
  if(active?.who) {
    const turned=active.j.moving.height!==v.height;
    active.j=journey(active.next,d.map,active.who);
    active.duration=active.j.duration;
    if(turned)active.score=sound.reframe(active.score,active.j,active.next,v,active.start);
  }
  refresh(prepared);
}
function base() {
  lanes(layer('land'),d);
}
let hintTimer,hintFrame,hintLight,nudge;
function glaze() {
  const c=layer('jade');
  // Grey glaze is nailed down, green glaze turns. The hint moves one green
  // wall. Where nothing may move, a line of light lies round it instead.
  walls(c,d,fired,j,active??nudge,hover);
  if(active||!nudge||!reduced.matches)return;
  const [x,y]=v.pin(nudge.id),r=v.vertical?78:67;
  c.save();c.translate(x,y-5);
  c.lineWidth=5;c.strokeStyle='#ffffe7';c.shadowColor='#ffb248';c.shadowBlur=9;
  for(const a of [0,Math.PI]) {
    c.beginPath();c.ellipse(0,0,r,r*.84,0,a+.42,a+Math.PI-.42);c.stroke();
  }
  c.restore();
}
function stopHint() {
  clearTimeout(hintTimer);clearTimeout(hintLight);cancelAnimationFrame(hintFrame);
  nudge=null;
}
function hints() {
  stopHint();
  if(cover||plate||state.order.number!==1||state.done||atlas||state.last||dialog.open)return;
  function hint() {
    if(active||document.hidden) {hintTimer=setTimeout(hint,8000);return;}
    const start=performance.now();
    function move(now) {
      const t=clamp((now-start)/820);
      const s=Math.sin(t*Math.PI)**2;
      nudge=t===1?null:{id:'E6',angle:reduced.matches?0:s*17,t:reduced.matches?0:s*.5};
      glaze();expose([boxAt(v.pin('E6'),115)]);
      if(t===1)return;
      if(reduced.matches)hintLight=setTimeout(()=>move(start+820),820);
      else hintFrame=requestAnimationFrame(move);
    }
    move(start);hintTimer=setTimeout(hint,8000);
  }
  hintTimer=setTimeout(hint,6000);
}
// Composite only changed patches. A full transparent stack would make
// the browser blend the whole sheet again for every footprint.
const planes=['paper','land','print','doors','jade','actors'].map(id=>$('#'+id));
function expose(patches) {
  const c=$('#scene').getContext('2d',{alpha:false});
  const sx=c.canvas.width/v.width,sy=c.canvas.height/v.height;
  for(const [x,y,w,h] of patches) {
    const a=Math.max(0,Math.floor(x*sx)),b=Math.max(0,Math.floor(y*sy));
    const u=Math.min(c.canvas.width,Math.ceil((x+w)*sx))-a;
    const z=Math.min(c.canvas.height,Math.ceil((y+h)*sy))-b;
    if(u<=0||z<=0)continue;
    for(const plane of planes)c.drawImage(plane,a,b,u,z,a,b,u,z);
  }
}
const full=()=>[[0,0,v.width,v.height]];
const boxAt=([x,y],r)=>[x-r,y-r,2*r,2*r];
function paint(tick=false) {
  const sheet=active?.next??displayed();
  const frame=progress(j,active?.time??0);
  if(active?.who&&j.shared.length)record.crossings(active,frame.d);
  const passing=!!frame.passing&&frame.wait>.24&&frame.wait<.78;
  if((main.dataset.passing==='true')!==passing)main.dataset.passing=passing;
  const patches=tick?[]:full();
  if(!tick||active.previous!==frame.d) {
    const ink=layer('print',!tick);
    ink.save();
    if(tick) {
      const p=point(j.moving,frame.d);
      const dirty=boxAt(p,111+Math.abs(frame.d-active.previous));
      patches.push(dirty);
      // Align the clip to device pixels. Fractional clipping would leave
      // a fringe in the wet ink at every previous edge of this patch.
      const matrix=ink.getTransform();
      const [x,y,w,h]=dirty;
      const physical=[Math.floor(x*matrix.a),Math.floor(y*matrix.d),
        Math.ceil(w*matrix.a)+2,Math.ceil(h*matrix.d)+2];
      ink.resetTransform();
      ink.beginPath();ink.rect(...physical);ink.clip();ink.clearRect(...physical);
      ink.setTransform(matrix);
    }
    try { strips(ink,d,sheet,j,frame); }
    finally { ink.restore(); }
    if(active)active.previous=frame.d;
  }
  const before=figures;
  figures=cast.figures(sheet,j,frame);
  const wrong=sheet.wet?.end.kind==='wrong'&&(frame.arrived||frame.rest);
  const id=wrong?address(sheet.wet.end):'';
  if(main.dataset.answer!==id)main.dataset.answer=id;
  const actors=layer('actors',!tick);
  if(tick) {
    if(wrong)actors.clearRect(0,0,v.width,v.height);
    for(const {x,y,w} of before)actors.clearRect(x-w-8,y-w-8,2*w+16,2*w+24);
    for(const {x,y,w} of [...before,...figures])patches.push(boxAt([x,y],w+16));
  }
  for(const f of figures) {
    actors.globalAlpha=f.opacity??1;actor(actors,f);
  }
  actors.globalAlpha=1;
  if(wrong) {
    const b=d.lots.find(l=>l.id===id&&l.door);
    answer(actors,b);
    patches.push(boxAt([b.x,b.y],150));
  }
  expose(patches);
  if(!tick)for(const b of all('[data-person]')) {
    const f=figures.find(f=>f.who===b.dataset.person);
    b.hidden=!f||!!active?.who||layout.outside||free()&&!!state.walks[b.dataset.person];
    if(!b.hidden)box(b,...screen(f.x,f.y),layout.scale*f.w,layout.scale*f.w);
  }
}
function refresh(prepared) {
  const sheet=displayed();
  d.boat=sheet.boat;
  j=active?.j??prepared?.journey??journey(sheet,d.map);
  d.map.walls=d.map.walls.map(t=>at(sheet.order,t.id));
  indicate();base();glaze();
  if(prepared)copyPlate('doors',prepared.doors);
  else scenery(layer('doors'),active?.who?{...d,badges:[]}:d);
  paint();
}
const keyboardFocus={preventScroll:true,focusVisible:true};
function finish(early=false,rebuild=false) {
  cancelAnimationFrame(raf);
  const walking=active?.who;
  if(walking) {
    if(early)sound.hurry(active.score);
    record.crossings(active,Infinity);
    state=active.next;
    record.arrival(state,active.who);
  }
  const prepared=active?.prepared;
  active=null;
  if(!state.done&&!rebuild)refresh();
  else if(!rebuild&&prepared&&!layout.outside&&prepared.paper.width===$('#scene').width&&prepared.paper.height===$('#scene').height) {
    // The desktop print keeps the same area as the walk. Reuse all seven
    // buffers. On phones the print needs the space released by the tags.
    // sheets.js shrinks the sheets that a walk does not need to one pixel,
    // and the new district does not know about them.
    for(const plane of planes)if(plane.width!==prepared.paper.width) {
      plane.width=prepared.paper.width;plane.height=prepared.paper.height;
    }
    settle(prepared);
  } else resize(prepared);
  if(prepared)prepared.paper.width=prepared.doors.width=0;
  if(walking&&lastKey)$(state.done?'#sheet':free()?'#press':'[data-who='+walking+']').focus(keyboardFocus);
  if(walking)hints();
  if(state.done)window.scrollTo(0,0);
}
function frame(now) {
  if(!active)return;
  if(active.last!==undefined)stats.push(now-active.last);
  else clickDelay=performance.now()-active.input;
  active.last=now;active.start??=now;
  active.time=now-active.start;
  const t=clamp(active.time/active.duration);
  if(t>=1||reduced.matches)return finish(t<1);
  if(active.id) {
    active.t=t;active.angle=active.delta*90*(1-swing(t));
    glaze();expose([boxAt(v.pin(active.id),100)]);
  } else if(active.time>0) { // refresh already painted the first pose.
    try {
      paint(true);
    } catch(error) {
      if(!(error instanceof MissingCanvas)||!active?.who)throw error;
      $('#status').textContent='';
      return finish(true);
    }
  }
  raf=requestAnimationFrame(frame);
}
function rotate(id,delta) {
  const input=performance.now();
  if(active?.who||atlas||state.done)return;
  if(active)finish();
  stopHint();
  const action=delta>0?id:'-'+id;
  actions=[...actions,action];state=apply(state,action);remember(state,{draft:true});
  record.note(state,'turned',{wall:by[id],delta});
  sound.wake();sound.quiet();sound.play(turnScore(id,v));
  if(reduced.matches)return refresh();
  active={input,id,delta,angle:delta*90,t:0,duration:turnTime};stats=[];
  refresh();raf=requestAnimationFrame(frame);
}
function pour(who) {
  const input=performance.now();
  if(active?.who||atlas||state.done)return;
  if(active)finish();
  if(free()&&state.walks[who])return;
  stopHint();
  const next=apply(state,who),path=journey(next,d.map,who);
  actions=[...actions,who];remember(next,{draft:!next.done,print:next.done});
  record.note(state,'sent',{who});
  sound.wake();sound.quiet();
  const score=sound.plan(path,next,v);
  active={input,who,next,met:new Set(),j:path,time:0,duration:path.duration,score};stats=[];
  hover=null;
  if(reduced.matches) {
    // Moving walks clear the previous report in indicate(). A second
    // identical attempt needs a fresh announcement in still mode too.
    $('#status').textContent='';
    sound.pour(score,true);return finish();
  }
  try {
    // The child is one small print of its own and has no portrait to prepare.
    prepare({...path,routes:path.routes.filter(r=>r.walk.who!=='child'),pass:path.apart,meeting:path.together});
    if(next.done)active.prepared=impressions(next);
    refresh();
  } catch(error) {
    // The walk is already recorded. Use the still path if a spare
    // canvas was refused before the first frame could be scheduled.
    if(!(error instanceof MissingCanvas))throw error;
    $('#status').textContent='';
    sound.pour(score,true);return finish();
  }
  sound.pour(score);
  if(lastKey)$('#sheet').focus(keyboardFocus);
  raf=requestAnimationFrame(frame);
}
function undo() {
  if(!actions.length||active?.who||state.done||atlas)return;
  const fromPrint=document.activeElement===$('#press')&&actions.at(-1);
  sound.quiet();sound.paper();
  active=null;actions=actions.slice(0,-1);state=replay(state.order.number,actions);remember(state,{draft:true});finish();hints();
  if(fromPrint&&$('#press').hidden)$('[data-who='+fromPrint+']').focus(keyboardFocus);
}
function look(id) {
  if(hover===id||atlas||state.done||active?.who)return;
  hover=id;glaze();expose(full());
}
function navigate(e,id) {
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();
  const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=(e.key==='ArrowDown')-(e.key==='ArrowUp');
  const [x,y]=v.pin(id);
  let nearest,score=Infinity;
  for(const next of all('[data-cell]')) {
    const [u,z]=v.pin(next.dataset.cell);
    const dist=dx*(u-x)+dy*(z-y),cost=dist+Math.abs(dy*(u-x)-dx*(z-y))*2;
    if(dist>10&&cost<score) {nearest=next;score=cost;}
  }
  nearest?.focus();
}
function mount(saveOpts) {
  $('#plots').replaceChildren();
  for(const id of state.order.tiles.filter(t=>!t.locked).map(t=>t.id)) {
    const b=document.createElement('button');
    b.className='stone';b.dataset.cell=id;
    b.onclick=e=>rotate(id,e.shiftKey?-1:1);
    b.oncontextmenu=e=>{e.preventDefault();rotate(id,-1);};
    b.onpointerenter=e=>{if(e.pointerType==='mouse')look(id);};
    b.onfocus=()=>{if(b.matches(':focus-visible'))look(id);};
    b.onpointerleave=b.onblur=()=>{if(hover===id)look(null);};
    b.onkeydown=e=>navigate(e,id);
    $('#plots').append(b);
  }
  $('#walkers').innerHTML=state.order.walkers.map(({who})=>`
    <button tabindex="-1" aria-hidden="true" data-person="${who}"></button><button data-who="${who}" class="slip"></button>`).join('');
  for(const b of all('#walkers button')) b.onclick=()=>pour(b.dataset.who??b.dataset.person);
  labels();resize();hints();
  record.reset();
  if(!cover&&saveOpts!==null)remember(state,saveOpts);
}
function playDay(n,mode='play',fresh=false,saveOpts) {
  sound.quiet();cancelAnimationFrame(raf);stopHint();
  active=null;hover=null;townPage=null;review=mode==='review';atlas=afterEight=mode==='town';
  actions=fresh?[]:(mode==='play'?book.drafts:book.prints)[n]??[];
  state=replay(n,actions);
  mount(saveOpts===undefined?(fresh?{clearDraft:true}:{}):saveOpts);
}
function focusPage() {
  const first=atlas?'#sheet':state.done?(free()?'#keep':'#sheet'):'[data-cell]';
  $(first)?.focus(keyboardFocus);
}
function advance() {
  const keys=lastKey;
  if(active?.who) {
    finish(true);return;
  }
  const n=state.order.number;
  if(atlas) {
    if(afterEight) {
      // Preserve the looping eight-plate preview at the old filming URL.
      if(preview&&!plate) {book=empty();playDay(1);}
      else playDay(ninth);
    } else {sound.quiet();atlas=false;townPage=null;resize();hints();}
  } else if(state.done&&!free()) {
    if(review)playDay(n);
    else if(n<calendar.length)playDay(n+1);
    else {song();atlas=afterEight=true;resize();remember();}
  }
  if(keys)focusPage();
}
let lastKey=false;
document.addEventListener('pointerdown',()=>lastKey=false,true);
document.addEventListener('click',dismissSaveNote,true);
document.addEventListener('keydown',e=>{
  if($('#load'))return;
  lastKey=true;
  if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!['Tab','Shift','Control','Alt','Meta'].includes(e.key))dismissSaveNote();
},true);
function enter() {
  if(!cover)return;
  const keys=lastKey;
  cover=false;$('#look').hidden=true;main.inert=false;
  $('#begin canvas').width=0;
  sound.wake();hints();
  indicate();
  if(keys)focusPage();
}
function menu() {
  if(nudge){stopHint();glaze();expose(full());}
  stopHint();if(!direct)syncBook(book);labels();dialog.showModal();
}
function hush() {
  if(plate)return;
  sound.setMuted(!sound.muted);persist({muted:sound.muted});labels();
}
function choose(n,fresh=false,saveOpts) {
  const keys=lastKey;
  dialog.close();
  playDay(n,!fresh&&book.prints[n]?'review':'play',fresh,saveOpts);
  if(keys)focusPage();
}
$('#begin').onclick=enter;
$('#sheet').onclick=advance;
$('#undo').onclick=undo;
$('#hush').onclick=$('#sound').onclick=hush;
$('#menu').onclick=$('#more').onclick=menu;
$('#atlas').onclick=()=>{
  dialog.close();
  if(active)finish();
  song();
  townPage=book.prints[8]?replay(8,book.prints[8]):{...state,wet:null};
  atlas=true;resize();
  if(lastKey)$('#sheet').focus(keyboardFocus);
};
$('#resume').onclick=()=>dialog.close();
dialog.onclose=hints;
// WebKit can open a dialog from a pointer without focusing the opener.
for(const [id,opener] of [['book','#menu'],['erase','#restart'],['souvenir','#keep']]) {
  $('#'+id).addEventListener('close',e=>{
    if(id==='erase')dialog.inert=false;
    const focus=document.activeElement;
    if(!lastKey||(!focus.matches('body,dialog')&&!e.target.contains(focus)))return;
    const target=id==='book'&&state.done?(free()?'#more':'#sheet'):opener;
    $(target).focus({focusVisible:true});
  });
}
$('#language').onclick=()=>{lang=say('ko','en');persist({lang});labels();resize();};
$('#reset').onclick=()=>choose(state.order.number,true);
$('#restart').onclick=()=>{$('#erase').showModal();dialog.inert=true;};
$('#no').onclick=()=>$('#erase').close();
$('#yes').onclick=()=>{$('#erase').close();persist({replace:true,day:1,mode:'play',lang,muted:sound.muted});choose(1,true,null);};
for(const b of all('#months button'))b.onclick=()=>choose(Number(b.dataset.day));
$('#ninth').onclick=()=>choose(ninth);
$('#press').onclick=()=>{
  if(!free()||active?.who||state.done||!ink(state).length)return;
  if(active)finish();
  const keys=lastKey;
  state=apply(state,'print');actions=[...actions,'print'];remember(state,{print:true});
  record.note(state,'printed');
  sound.wake();sound.press(state,v);
  labels();resize();
  if(keys)focusPage();
};
$('#keep').onclick=()=>keep($('#scene'),state.order.title[lang],shop(),lang,$('#souvenir'));
$('#souvenir button').onclick=()=>$('#souvenir').close();
$('#another').onclick=()=>choose(ninth,true);
document.addEventListener('keydown',e=>{
  if($('#load'))return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  // A held key can reach a new button after the first press moves focus.
  if(e.repeat&&['Enter',' ','Escape','z','Z'].includes(e.key)) {
    e.preventDefault();return;
  }
  if($('dialog[open]'))return;
  if(plate&&e.key==='Escape'&&!active?.who)return;
  if(cover||active?.who||atlas||state.done&&!free()) {
    if(!cover&&e.key==='Escape'&&!active?.who&&!atlas){e.preventDefault();menu();return;}
    if(['Enter',' '].includes(e.key)||!cover&&e.key==='Escape') {
      e.preventDefault();
      cover?enter():advance();
    }
    return;
  }
  if(e.key==='Escape'){e.preventDefault();menu();}
  if(e.key.toLowerCase()==='z')undo();
});
function fit() {
  const sameWidth=fittedWidth===document.documentElement.clientWidth;
  clearTimeout(resizeTimer);
  if(sameWidth&&fittedHeight===pageHeight()&&fittedRatio===devicePixelRatio)return;
  // Let a sliding toolbar settle before rebuilding a moving town.
  if(active?.who&&sameWidth)resizeTimer=setTimeout(()=>resize(),120);
  else resize();
}
// A window can cross screens without changing its CSS width or height.
function watchDensity() {
  matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{
    watchDensity();
    fit();
  },{once:true});
}
watchDensity();
window.addEventListener('resize',fit);
window.visualViewport?.addEventListener('resize',fit);
window.addEventListener('orientationchange',()=>{clearTimeout(orientTimer);orientTimer=setTimeout(fit,150);});
// A sleeping tab can lose the backing stores without a size change.
// Rebuild the hidden layers too. A live walk must discard its prepared
// print and let finish() draw it again from the saved moves.
let repaint;
function redraw() {
  if(document.hidden||repaint)return;
  repaint=requestAnimationFrame(()=>{
    repaint=null;
    clearStock();clearPortraits();clearScenery();
    if(active?.prepared) {
      active.prepared.paper.width=active.prepared.doors.width=0;
      active.prepared=null;
    }
    labels();resize();
  });
}
document.addEventListener('visibilitychange',redraw);
window.addEventListener('pageshow',e=>{if(e.persisted)redraw();});
document.addEventListener('contextrestored',redraw,true);
reduced.addEventListener('change',()=>{if(reduced.matches&&active)finish(true);hints();glaze();expose(full());});
main.hidden=false;
main.inert=cover;
const initial=Number(query.get('day'));
if(direct)playDay(Number.isInteger(initial)&&initial>=1&&initial<=ninth?initial:preview?3:1);
else {
  playDay(book.day,book.mode);
  const count=calendar.filter(d=>book.prints[d.number]).length;
  $('#begin').setAttribute('aria-label',shop()+'. '+$('#begin [lang='+lang+']').textContent+
    say(' Town at dusk. Moons printed, ',' 밤 마을. 찍은 달 ')+count+
    (count?say('. Continue','. 이어서'):say('. Begin','. 첫날')));
  // Flush deferred canvas work while the title plate is being prepared.
  for(const canvas of [$('#scene'),$('#begin canvas')])canvas.getContext('2d').getImageData(0,0,1,1);
  $('#look').hidden=false;
  window.report?.clear?window.report.clear():$('#load')?.remove();
  // Signal a ready title after its first presentation. Input is already live.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
}
window.__rtf3dStats=()=>({triangles:fired.triangles,modelsSettled:!!fired.triangles,loadedGlbs:1});
window.__night=()=>({ready:true,cover,nudge,triangles:fired.triangles,layout,stats,clickDelay,active:!!active,state,
  atlas,figures,sheet:state,district:d,view:v,journey:j,angle:active?.angle});
