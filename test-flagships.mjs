import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync('engine/flagships.js','utf8'),{window});
const {firingState}=window.IcarusFlagships;
const html=readFileSync('falling-icarus.html','utf8');
const defs=html.slice(html.indexOf('const BAY_NAMES='),html.indexOf('const MEGA_ROUND_IDS'));
const catalog=runInNewContext(defs+'; [...BOSS_ARCHETYPES,...MEGA_BOSSES]',{});
assert.equal(catalog.length,9);
let phases=0;
for(const {id,maxPhase=3} of catalog){
    assert.equal(readFileSync('engine/bosses/'+id+'.webp').toString('ascii',8,12),'WEBP');
    let prior=0;
    for(let phase=1;phase<=maxPhase;phase++){
        // Visual state can be read during combat without touching the simulation.
        const b=Object.freeze({maxPhase,phase,hp:100-(phase-1)*100/maxPhase,maxHp:100});
        const pose=(t,age=Infinity,still=false)=>firingState({...b,transitionTimer:t},age,10,still);
        assert.ok(Math.abs(pose(1.55).open-prior)<1e-8);
        assert.ok(pose(.775).open>=prior-1e-8&&pose(.775).open<=pose(0).open);
        assert.equal(pose(0).kick,0);
        assert.equal(pose(0,.04).kick,1);
        assert.equal(pose(0,.04,true).kick,0);
        assert.equal(pose(0,.04,true).open,pose(0).open);
        prior=pose(0).open;
        phases++;
    }
    assert.equal(prior,1);
}
const base={hp:24,maxHp:100,phase:3};
const state=extra=>firingState({...base,...extra},Infinity,2,false);
assert.equal(state({}).loss,.76);
assert.equal(state({hp:-5}).loss,1);
assert.equal(state({disabledSystems:{reactor:true}}).down,true);
assert.equal(state({warning:.38}).hot,.5);
assert.equal(state({pendingAttack:{duration:.8,timer:.4}}).hot,.5);
assert.equal(state({pendingAttack:{duration:.8,timer:0}}).hot,1);
console.log('Verified '+phases+' boss phases, asset coverage, charge, recoil, disabled reactor and reduced motion.');
