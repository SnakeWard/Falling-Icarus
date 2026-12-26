import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync('engine/events.js','utf8'),{window});
const p={x:150,y:440,hp:60,maxHp:100,radius:10};
const g={player:p,width:300,height:500,state:'playing',score:0,formationActive:true,
    formationTimeLeft:60,difficulty:{rows:6},enemies:[],enemyBullets:[],
    damagePlayer(n){p.hp-=n},awardScore:n=>n,spawnBurst(){},spawnShockwave(){},
    sound:{playPowerup(){}},addFloatingText(){}};
const make=()=>{
    let n=71;
    return new window.IcarusEvents(g,()=>((n=n*16807%2147483647)/2147483647));
};
const ev=make(),other=make();
const order=Array.from({length:70},()=>ev.next());
assert.deepEqual(order,Array.from({length:70},()=>other.next()));
for(let i=0;i<70;i+=7)assert.equal(new Set(order.slice(i,i+7)).size,7);
assert.ok(order.every((k,i)=>k!==order[i-1]));
ev.plan(60);
const tick=n=>{for(let i=0;i<n;i++)ev.update(1/60)};
tick(550);assert.ok(ev.kind);
ev.start('platform');p.x=ev.paths[0].x*g.width;
g.enemies=[{x:p.x,y:90,hp:5}];
tick(119);assert.equal(p.hp,60);
tick(26);assert.equal(p.hp,50);assert.equal(g.enemies[0].hp,1);
ev.start('meteor');p.x=(ev.paths[0].x+ev.paths[0].shift*p.y/g.height)*g.width;
tick(235);assert.equal(p.hp,42);
ev.start('rescue');[p.x,p.y]=ev.pod;
tick(500);assert.equal(p.hp,52);assert.equal(g.score,300);
ev.start('flare');tick(140);assert.ok(ev.lead<1);
g.formationTimeLeft=10;tick(1);assert.equal(ev.lead,1);
g.formationTimeLeft=60;ev.start('gravity');p.x=22;tick(160);assert.ok(p.x>22);
g.boss={};tick(1);assert.equal(ev.kind,null);
ev.plan(0);assert.equal(ev.remaining,0);
console.log('Battlefield deck, timing, collisions, rewards and boss cutoff verified.');
