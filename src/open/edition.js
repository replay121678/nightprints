// Local stand-in for the other edition's walkOf and judge, including the
// two end half-blocks for animation. No changes to the shared flow engine.
import { evaluateLevel } from '../puzzle/graph.js';

export const inkOf = who => who==='child'?'clear':who;
export const same = (p,q) => p.x===q.x && p.y===q.y;
export const tileAt = (order,p) => order.tiles.find(t=>same(p,t));
export function stream(order,who) {
  const {from}=order.walkers.find(w=>w.who===who);
  return evaluateLevel({...order,tiles:order.tiles.filter(t=>t.type!=='source'||t.id===from)
    .map(t=>({...t,initialColor:inkOf(who),expectedColor:inkOf(who)}))});
}

export function walkOf(order,who) {
  const result=stream(order,who);
  const cells=result.streams.map(({x,y,z,enterDir,exitDir})=>({x,y,z,in:enterDir,out:exitDir}));
  const last=cells.at(-1), to=order.walkers.find(w=>w.who===who).to;
  const kind=last.out==='END'?(tileAt(order,last).id===to?'home':'wrong'):'spill';
  return {who,cells,end:{kind,x:last.x,y:last.y,dir:last.out}};
}
const inside = w => w?.cells.filter(c=>c.in!=='SRC' && c.out!=='END')??[];
const share = (c,d) => same(c,d)&&c.z===d.z;
export function overlaps(a,b) {
  const other=inside(b);
  return inside(a).filter((c,i,all)=>other.some(d=>share(c,d))&&all.findIndex(d=>share(c,d))===i);
}
export function judge(order,walks) {
  const landed = who => walks[who]?.end.kind==='home';
  const meetings=overlaps(walks.indigo,walks.vermilion).map(({x,y})=>({x,y}));
  const wishes=order.wishes.map(w=>{
    const pair=w.kind==='pass'?[w.who]:w.who??['indigo','vermilion'];
    if(!pair.every(landed)) return {ok:null,cells:[]};
    const [a,b]=pair.map(who=>walks[who]);
    const shared=overlaps(a,b);
    const at=c=>tileAt(order,c)?.place===w.at;
    switch (w.kind) {
      case 'pass': {
        const cells=a.cells.filter(at);
        return {ok:!!cells.length,cells};
      }
      case 'apart': return {ok:!shared.length,cells:shared};
      case 'meet': return {ok:shared.length===w.times && (!w.at || shared.some(at)),cells:shared};
      case 'home': return {ok:same(a.end,b.end),cells:[a.end,b.end]};
      case 'first': {
        const tail=v=>inside(v).slice(inside(v).findIndex(c=>shared.some(d=>share(c,d))));
        const x=tail(a),y=tail(b);
        return {ok:!!shared.length && at(shared[0]) && x.length===y.length && x.every((c,i)=>share(c,y[i])),cells:shared};
      }
      case 'together': {
        const x=inside(a),y=inside(b);
        const ok=x.some((c,i)=>i+w.steps<=x.length && y.some((d,j)=>[1,-1].some(sign=>
          x.slice(i,i+w.steps).every((p,k)=>y[j+sign*k] && share(p,y[j+sign*k])))));
        return {ok,cells:shared};
      }
    }
  });
  return {done:order.walkers.every(w=>landed(w.who)) && wishes.every(w=>w.ok),meetings,wishes};
}
