import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
for(const module of ['factions','nemesis']){
    runInNewContext(readFileSync('engine/'+module+'.js','utf8'),{window,Path2D:class {}});
}
const defs=['aurelius','daedalus','talos','chimera','helios','maw','cathedral','seraph','mothership'].map(id=>({id,name:id}));
let saved;
const store={getItem:()=>saved,setItem:(_,s)=>saved=s};
const load=()=>new window.IcarusNemesis(defs,window.IcarusFactions,store);
let c=load();
const fight=(id='aurelius')=>({nemesis:c.encounter(id)});
assert.equal(new Set(c.roster.map(r=>c.name(r))).size,9);
const b=fight();
c.hit(b,'ARC',12);c.hit(b,'SOLAR',40);
c.finish(b,false);assert.equal(c.finish(b,false),undefined);
c=load();
const r=c.roster[0],name=c.name(r);
assert.equal(r.wins,1);assert.equal(r.tag,'SOLAR');
assert.equal(c.leader(r.house),r);
for(let i=0;i<2;i++)c.finish(fight('helios'),false);
assert.equal(c.leader(r.house).id,'helios');
for(let i=0;i<5;i++){
    const ship=fight();
    c.hit(ship,'CRYO',80);c.finish(ship,false);
}
assert.equal(c.leader(r.house),r);
const boss=fight();
assert.equal(c.hit(boss,'CRYO',20),.88);
assert.equal(c.hit(boss,'ARC',20),1);
assert.equal(c.recovery(boss),.91);
assert.equal(c.finish(boss,true).bounty,55);
assert.equal(c.finish(boss,true),undefined);
c=load();
assert.equal(c.equipped.seals,1);
assert.equal(c.equipped.best,6);
assert.notEqual(c.name(c.equipped),name);
assert.equal(c.equipped.wins,0);
assert.equal(c.equipped.tag,null);
assert.equal(c.leader(r.house).id,'helios');
assert.equal(c.finish(fight(),true).bounty,0);
const group={...fight(),group:{}};
assert.equal(c.finish(group,false),undefined);
assert.equal(c.hit(group,'CRYO',12),1);
saved='invalid';
assert.equal(load().roster[0].fallen,0);
console.log('Nemesis persistence, adaptation, leadership, rewards, succession and exclusions verified.');
