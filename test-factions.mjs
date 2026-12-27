import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
const GAUNTLET_SEQUENCE=['maw','cathedral','seraph','mothership'];
runInNewContext(readFileSync('engine/factions.js','utf8'),{
    window,Path2D:class {},GAUNTLET_SEQUENCE,
    MEGA_ROUND_IDS:{5:'maw',10:'cathedral',15:'seraph'},EVOLVED_MEGA:{25:'maw'}
});
const f=window.IcarusFactions;
const houses=['helios','maw','chimera'].map(f.byId);
assert.equal(new Set(houses.flatMap(h=>h.ids)).size,9);
for(const h of houses){
    assert.equal(new Set([h,f.rival(h,1),f.rival(h,-1)]).size,3);
    for(const id of h.ids)assert.equal(f.byId(id),h);
}
const g={enemies:[{type:'heavy',maxHp:100},{type:'oracle'}],spawnBurst(){}};
const rung=g.currentRung={round:5,boss:{id:'helios'}};
f.assign(g,1);
const [a,b]=g.enemies;
assert.equal(a.house,houses[1]);
assert.equal(f.incoming(g,b,50),50);
a.solarJam=1;assert.equal(f.incoming(g,a,50),50);assert.equal(a.plating,true);
a.solarJam=0;assert.equal(f.incoming(g,a,50),30);
assert.equal(f.incoming(g,a,50),50);
rung.round=10;f.assign(g,1);
assert.ok(f.tempo(a,0)<f.tempo(b,0)&&f.tempo(a,2)>f.tempo(b,2));
rung.round=1;f.assign(g,1);
a.slot={attack:true};
assert.ok(f.tempo(a,0)>f.tempo(b,0));
g.war={};
for(let i=0;i<12;i++){
    rung.round=5*(i+1);
    assert.equal(f.fleet(g,rung),f.byId(GAUNTLET_SEQUENCE[i%4]));
}
console.log('Nine faction assignments, rival selection, doctrines and War rotations verified.');
