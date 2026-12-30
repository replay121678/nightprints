import { cut, draw, key, paper, disk, ink, motif, sign, sky, grass, ripples, bridge } from '../open/prints.js';
import { boat, river, pineBranch } from '../flat-board/landscape.js';
import { tooth } from '../flat-board/stock.js';
import { cottage,plumTree } from '../flat-board/garden.js';
import { districts } from './districts.js';
import { yesterday } from './tracks.js';
import { inlay } from './inlay.js';
import { keepsakes } from './tracks.js';
import { stones,streets,expand,at } from './quarter.js';
import { fixedPath, line, plan, joint, landmarks as places, windows, laneEnds } from './survey.js';

export const water='#82aaaa',slate='#3f6171';
export function upright(c,x,y,vertical,paint) {
  draw(c,x,y,1,1,()=>{
    if(vertical) c.rotate(-Math.PI/2);
    paint();
  });
}

// The market street climbs out towards a second row of roofs in the pass.
function foothills(c) {
  draw(c,0,88,1,1,()=>{
    for(const [x,h] of [[261,29],[284,37],[312,21],[1237,21],[1257,34],[1308,24]]) {
      draw(c,x,0,h/30,h/30,()=>{
        cut(c,'M-22 0L-8-9-24-6-6-19-16-14 0-33 17-23 7-22 25-8 6-14 20 0Z',slate);
        cut(c,'M0-27L-12-19-5-20ZM-16-11L-4-15-8-10Z',paper);
      });
    }
    cut(c,'M176 0L314-4 459-2 542 2 381 2ZM1088 1L1215-2 1379-1 1462 3Z','#3d596b');
  });
}

function pond(c) {
  // A walking bank under the bridge. The channel of water follows
  // that bank into a pool between the two longer streets.
  c.save();c.translate(0,-39);
  cut(c,'M818 221Q824 236 796 269C757 310 795 344 774 396Q748 445 799 489L799 501Q670 538 780 578Q838 586 925 561L954 541 931 535Q960 517 879 506L832 499Q775 451 806 414C822 371 785 336 816 280Q833 252 818 221Z',water);
  cut(c,'M766 532Q789 502 849 509Q776 516 766 532M784 445L789 423 784 460ZM791 316Q787 275 813 255Q794 292 791 316ZM792 298L792 282 783 318ZM773 557Q855 577 935 539Q905 572 773 557M740 549L820 546 764 552ZM832 528L941 534 883 535Z',paper);
  cut(c,'M773 569Q851 606 947 555Q889 587 773 569M778 426L773 453 783 421ZM777 306L772 340 779 319ZM806 260L815 244 815 234Z',slate);
  ripples(c,790,309,.42,paper);
  grass(c,780,285,.51,slate);
  cut(c,'M826 486Q895 498 935 484L960 519 893 530 847 520 815 505Z','#d8e4cf');
  cut(c,'M842 515L917 521 899 524ZM897 531L963 510 931 527Z',paper);
  ripples(c,841,543,.73,paper);
  ripples(c,891,564,.5,slate);
  grass(c,919,529,.82,slate);
  grass(c,784,561,.64,slate);
  c.restore();
}

// Each of the short dead ends serves a different trade or landmark.
export function neighbour(c,roof,w) {
  draw(c,0,0,w/70,w/70,()=>{
    switch(roof) {
      case 'gate':
        cut(c,'M-26 1L-24-28H-38L-20-39-15-54H14L19-42 36-28H24V0H16L14-25H-14L-17 1ZM-35 1L14-2 38 3Z',key);
        cut(c,'M-20-33L-12-49-16-36 14-35ZM3-48L13-37 8-37Z',paper);
        cut(c,'M-11-31L11-32 9-24-10-23Z',slate);
        break;
      case 'market':
        cut(c,'M-25-28V-4H-31V-28L-39-30-28-48 22-49 36-30H28V-1H21L20-31ZM-37-12H32L30-1H-34Z',slate);
        cut(c,'M-35-30L-27-46-20-47-23-30-25-26H-34ZM-13-29L-10-46H-4V-27H-12ZM8-27L5-47H13L18-28 14-25ZM-30-8L20-7-23-5Z',paper);
        for(const x of [-16,-7,8,16]) disk(c,x,-15,x>0?4:5,'#aa593e');
        break;
      case 'kiln':
        cut(c,'M-32 1Q-33-25-10-29L-10-47H0L2-29Q30-25 26-1ZM-38 3L22-3 35 2Z',slate);
        cut(c,'M-25-5L-22-13-18-16-17-12-13-17-13-5ZM-6-24L9-22 19-14ZM-8-41H0V-38H-8Z',paper);
        cut(c,'M-23-6L-20-10-19-9-16-11-16-6Z','#b64424');
        break;
      case 'spring':
        cut(c,'M-33-7L-28-18-23-13-17-26-8-22-1-32 8-23 21-21 32-5 2 1Z',slate);
        cut(c,'M-24-16L-18-22-11-19-16-19ZM-6-24L0-28 8-22 0-24Z',paper);
        cut(c,'M-37-5L-17-10 19-5 37-1 23 3-29 2Z',water);
        ripples(c,-3,-2,.58,paper);
        break;
      case 'fish':
        cut(c,'M-33 2L-31-36H-27V-31L25-34 26-39 30-38 31 1 27 1 25-29-27-27-28 2Z',slate);
        for(const x of [-18,-7,4,17]) draw(c,x,-28,1,1,()=>{
          cut(c,'M-4 0L0 3 4 0 1 6Q8 14 0 22Q-8 18-1 6Z',slate);
          disk(c,1,17,1,paper);
        });
        cut(c,'M-39 3L23-1 39 3Z',slate);
        break;
      case 'skiff':
        cut(c,'M-39-14Q-8-8 33-16L19-1H-21ZM-23-4L20-33 24-31-21-1Z',slate);
        cut(c,'M-26-9L23-12 16-9Z',paper);
        ripples(c,0,2,.89,water);
        break;
    }
  });
}

function watch(c,x,y,mirror,style) {
  draw(c,x,y,mirror,1,()=>{
    if(style===2) {
      cut(c,'M-51 1V-36L-62-34-38-48-14-73 38-64 59-33H47V-1Z',key);
      cut(c,'M-46-37L-13-64-34-39 36-38 22-52 42-37 39-34-46-33ZM-38-29H-6V-2H-38ZM4-29H39V-7H4Z',paper);
      cut(c,'M10-30H14V-6H10ZM20-29H25V-6H20ZM30-30H33V-6H30ZM4-23H40V-19H4ZM-55 4L53 0 37 6Z',key);
    } else if(style===1) {
      cut(c,'M-47 2V-45L-28-59 49-47V1ZM-58-42L-34-68 37-65 55-39Z',key);
      cut(c,'M-45-45L-31-62 43-44-30-54ZM-35-35H36V-4H-35ZM-49 2L48-2 62 2Z',paper);
      cut(c,'M4-35H9V-3H4ZM17-35H22V-3H17ZM26-35H32V-3H26ZM-36-19H38V-16H-36Z',key);
    } else cottage(c,0,0,97,96,key);
    draw(c,-17,-9,1,1,()=>{
      cut(c,'M-14 5V-21H14V5Z',paper);
      cut(c,'M-13 4Q-13-5-5-6Q-14-12-6-21Q-13-30-3-29Q4-28 1-22Q9-21 10-14L13-11 8-10Q8-4 2-4L10 3Z',key);
      cut(c,'M0-13L5-17 10-11 6-10 5-7 0-7Z',paper);
      disk(c,5,-13,.9,key);
      cut(c,'M-8 2L-6-6 0-3 5-5 7 1Z',style?'#a53e2b':'#456b7d');
      cut(c,'M-27 2H26L23 6H-29Z',key);
    });
  });
}

// A shop front belongs to its threshold. Its sign is repeated at the
// destination so the two orders can be read without labels on the map.
export function landmarks(c,vertical,atlas,days=[]) {
  for(const [id,x,y,w,h] of places) upright(c,x,y,vertical,()=>{
    if(id==='bench'&&days.includes(4)||days.includes(5)&&(id==='jars'||id==='pines')||
      id==='lantern'&&days.includes(8)) return;
    if(id!=='well'||!days.includes(1)) motif(c,id,0,0,w,h,key,ink.vermilion);
    if(id==='well'||id==='lantern') {
      const who=id==='well'?'indigo':'vermilion';
      const [u,v]=id==='well'&&vertical?[-18,10]:[25,33];
      disk(c,u,v,24,paper);sign(c,who,u,v,21);
    }
  });
  for(const [x,y,mirror,style] of windows) {
    if(x===1125&&days.includes(2)||x===1151&&days.includes(6)) continue;
    upright(c,x,y,vertical,()=>watch(c,0,0,mirror,style));
  }
  for(const {x,y,w,kind} of laneEnds(vertical)) {
    upright(c,x,y,vertical,()=>neighbour(c,kind,w));
  }
  if(atlas) upright(c,1200,vertical?753:782,vertical,()=>boat(c,0,0,vertical?.97:1.18,key));
  for(const [x,y,s] of [[75,538,.74],[402,778,.69],[1458,434,.52],[1462,651,.77]]) {
    upright(c,x,y,vertical,()=>grass(c,0,0,s,slate));
  }
  upright(c,602,737,vertical,()=>plumTree(c,0,0,1.02));
}

function beds(c,order,atlas,roads,vertical) {
  const lanes=new Path2D();
  for(const t of order.tiles.filter(t=>t.locked)) {
    for(const pts of fixedPath(t)) lanes.addPath(line(pts));
  }
  for(const {id,x,y} of laneEnds(vertical)) {
    const [u,v]=plan[id];
    if(x!==u||y!==v) lanes.addPath(line([[u,v],[x,y]]));
  }
  if(atlas) {
    for(const run of streets) {
      const ids=expand(run);
      for(const [id,n] of [[ids[0],ids[1]],[ids.at(-1),ids.at(-2)]]) {
        if(!stones.includes(id)) continue;
        const t=at(order,id),q=at(order,n);
        const dir=t.x<q.x?'E':t.x>q.x?'W':t.y>q.y?'N':'S';
        lanes.addPath(line([plan[id],joint(t,dir)]));
      }
    }
  }
  if(atlas) for(const r of roads) if(stones.includes(r.id)) lanes.addPath(line(r.points));
  c.lineJoin='round';c.lineCap='butt';
  cut(c,lanes,'#74694e8f',15);
  cut(c,lanes,'#fbf3d8',13);
}

export function footprints(c,pts,color,scale=1) {
  const stride=13*scale;
  let next=0,n=0;
  for(let i=1;i<pts.length;i++) {
    const [x,y]=pts[i-1],dx=pts[i][0]-x,dy=pts[i][1]-y,len=Math.hypot(dx,dy);
    if(!len) continue;
    while(next<len) {
      draw(c,x+dx*next/len,y+dy*next/len,scale,scale,()=>{
        c.rotate(Math.atan2(dy,dx));c.scale(1,n%2?1:-1);
        cut(c,'M-1 1Q3-1 5 2Q6 6-1 6ZM-3 1V6H-5Q-7 3-5 1Z',color);
      });
      next+=stride;n++;
    }
    next-=len;
  }
}

function traces(c,tracks,atlas) {
  for(const f of tracks) draw(c,f.x,f.y,1,1,()=>{
    c.rotate(f.angle);
    c.globalAlpha=atlas?.65:.45;
    cut(c,'M-.7-2Q5-3 5 0Q5 3-1 1.7ZM-2-1.6V1.8Q-5 2-5 .3Q-5-2-2-1.6Z',ink[f.who]);
  });
}

export function landscape(c,state,faces,vertical) {
  const {order,book}=state,day=order.number;
  const {tracks,roads}=yesterday(order,book,day);
  c.fillStyle='#fbf0d3';c.fillRect(0,0,1600,900);
  districts(c);
  sky(c,1600,88,1);
  foothills(c);
  river(c,1600,900,46);
  pineBranch(c,0,0,.86);
  pineBranch(c,1600,-12,1.01,-1);
  if(day===8) {
    cut(c,'M782 867Q863 845 957 755T1343 706Q1464 682 1600 683V893L1543 862 1375 867Z','#b4caca');
    cut(c,'M793 862Q884 828 926 784L894 833ZM1010 750Q1146 680 1291 707L1143 709ZM1344 703L1530 685 1447 700Z',slate);
    for(const [x,y,s] of [[987,823,1.6],[1095,783,.9],[1301,810,1.24],[1440,735,1.45],[1470,793,2.1]]) {
      ripples(c,x,y,s,paper);
    }
    grass(c,1026,714,1.3,key);
    grass(c,1490,686,1.7,slate);
  }
  pond(c);beds(c,order,day===8,roads,vertical);
  if(day===8) {
    for(const t of keepsakes(order,book)) draw(c,...plan[t.id],.89,.89,()=>inlay(c,faces,t,[0,0],false,0));
  }
  traces(c,tracks,day===8);
  tooth(c,1600,900);

}

export function railing(c) {
  bridge(c,...plan.I4,.91);
}
