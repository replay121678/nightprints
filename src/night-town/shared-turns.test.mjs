import test from 'node:test';
import assert from 'node:assert/strict';
import {address} from '../town/days.js';
import {replay} from './ledger.js';
import {journey,network,view} from './streets.js';

test('ninth print joins only the second pass through E6, after the child rows',()=>{
  for(const steps of [['indigo','E4','G4','child'],['indigo','E4','G4','child','print']]) {
    const sheet=replay(9,steps);
    const [run]=sheet.stretches;
    assert.equal(run.forward,false);
    const shared=run.cells.map(address);
    assert.equal(shared.length,17);
    for(const vertical of [true,false])for(const moving of [undefined,'child','indigo']) {
      const j=journey(sheet,network(sheet.order,view(vertical)),moving);
      const [{r,start,end}]=j.shared;
      const ids=r.spans.filter(s=>s.mid>start&&s.mid<end).map(s=>s.id);
      assert.deepEqual(ids,r.walk.who==='child'?[...shared].reverse():shared);
    }
  }
});
