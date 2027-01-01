import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const window={};
const images=[];
class Image {
    set src(path){images.push(path)}
}
runInNewContext(readFileSync('engine/fleet.js','utf8'),{
    window, Image, document:{getElementById:()=>null}
});
const fleet=new window.IcarusFleet({height:800,mutationDue:e=>e.nextMutation});
const ctx={save(){},restore(){},scale(){}};
const enemy={type:'heavy',radius:16,phase:0,fireCooldown:.3,y:150,targetY:100};
const ids=['drone','raider','heavy','seeker','weaver','lancer','oracle','reaper','warden'];
assert.deepEqual(images,ids.map(id=>'engine/'+id+'.webp'));
for(const path of images){
    assert.equal(readFileSync(path).toString('ascii',8,12),'WEBP');
}
assert.equal(fleet.draw(ctx,enemy,0,false),false,'use the original plate while loading');
for(const type of ids)assert.equal(fleet.draw(ctx,{type},0,false),false);
assert.ok(fleet.readiness(enemy)>.5);
for(const condition of [
    {y:85},{y:740},{slot:{ready:false}},{guard:{}},{retreating:true},
    {solarJam:1},{fireCooldown:undefined},{fireCooldown:2},{escort:{}}
]){
    assert.equal(fleet.readiness({...enemy,...condition}),0);
}
const escort={...enemy,escort:{},dive:{age:.87,fired:false}};
assert.ok(fleet.readiness(escort)>.9);
assert.equal(fleet.readiness({...escort,dive:{age:.92,fired:true}}),0);

const sniper={...enemy,type:'lancer',fireCooldown:-.3};
assert.equal(fleet.readiness(sniper),0,'no warning until the aim line appears');
assert.equal(fleet.readiness({...sniper,charging:.33}),.5);
assert.ok(fleet.readiness({...sniper,charging:.01})>.98);
assert.equal(fleet.readiness({...sniper,charging:.33,solarJam:1}),0);
assert.equal(fleet.readiness({...sniper,genes:{}}),0,'preview outside an Evolve round');
fleet.game.currentRung={evolution:{interval:4}};
assert.equal(fleet.readiness({...sniper,genes:{},nextMutation:true}),1);

// Capture actual draw inputs. Parallel attackers of the same type keep
// independent recoil and hit timers, even if both are in the same frame.
const art={frost:{},flash:{}};
fleet.models.set('heavy',{combat:art});
const frames=[];
fleet.render=(_ctx,id,layers,time,charge,age,still)=>frames.push({id,layers,time,charge,age,still});
const wing={...enemy,chillTimer:1};
fleet.fire(enemy,1);
fleet.impact(wing,1);
assert.ok(fleet.draw(ctx,enemy,1.05,false));
assert.ok(fleet.draw(ctx,wing,1.05,false));
assert.ok(frames[0].age>0&&frames[0].age<.06);
assert.equal(frames[1].age,Infinity);
assert.equal(frames[1].layers,art.frost);
assert.equal(frames[2].layers,art.flash);
fleet.draw(ctx,wing,1.05,true);
assert.equal(frames.length,4,'no strobe in reduced motion');
assert.equal(frames.at(-1).still,true);
fleet.draw(ctx,wing,2,false);
assert.equal(frames.length,5,'hit flash expires');
console.log('Fleet artwork, fallback, shot readiness, independent recoil, frost and reduced motion verified.');
