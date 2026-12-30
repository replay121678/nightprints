import { createDemoEvent } from '../telemetry/demo-events.js';
import { places } from '../town/map.js';
import { address } from '../town/days.js';
import { meetingPlace } from './counter.js';
import { ink } from './after.js';

export function recorder() {
  const events=window.__rtfDemoEvents=[];
  const start=performance.now();
  let total=0,turns=0,printed=0;
  function note(sheet,action,detail={}) {
    if(action==='turned') { total++;turns++; }
    if(action==='printed') printed++;
    const stage=sheet.order.number;
    events.push(createDemoEvent({
      tsMs:performance.now()-start,scene:'night-'+stage+':town',
      state:{stage_id:'night-'+stage,stage_index:stage,action,turns,total_turns:total,printed,...detail},
      judgment:{verdict:sheet.done?'PRINTED':sheet.wet?'WET':'PENDING',solved:sheet.done,
        walks:ink(sheet).length,meetings:sheet.meetings.length}
    }));
  }
  return {
    note,reset(){turns=0;},
    // Timestamp a meeting when the advancing footprints reach the shared
    // stretch. Skip and reduced motion consume any remaining events at once.
    crossings(walk,distance) {
      for(const [i,run] of walk.next.stretches.entries()) {
        if(!run.who.includes(walk.who)||walk.met.has(i)) continue;
        const shared=walk.j.shared[i];
        const at=walk.j.together?walk.j.pause:shared.start;
        if(at>distance)continue;
        walk.met.add(i);
        const where=meetingPlace(walk.next,run.cells)??'lane';
        note({...walk.next,done:false},'met',{who:run.who,where,steps:run.cells.length});
      }
    },
    arrival(sheet,who) {
      const {end}=sheet.walks[who]??sheet.wet;
      note(sheet,'arrived',{who,where:end.kind==='spill'?'water':places[address(end)],end:end.kind});
      if(sheet.done) note(sheet,'printed');
    }
  };
}
