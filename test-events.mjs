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

// Stellar Collapse warns first, then pulls toward the visible core. Both pilots and
// formations can oppose it. Fixed hostile lanes never acquire an extra displacement.
g.boss=null;g.formationActive=true;g.formationTimeLeft=60;
g.flightCeiling=g.height/2;
const collapse=(tier=3)=>{
    g.difficulty.rows=tier+3;
    const field=make();
    field.plan(60);field.start('gravity');field.anchor=.72;field.side=1;
    p.x=50;p.y=436;
    return field;
};
const gravity=collapse();
const fixed={x:34,breakable:false},loose={x:34,breakable:true};
g.enemyBullets=[fixed,loose];
gravity.update(1.9);
assert.equal(gravity.field,null);assert.equal(p.x,50);assert.equal(p.y,436);
gravity.t=3.49;gravity.update(.01);
assert.equal(gravity.field.x,g.width*.72);
assert.equal(gravity.field.y,g.height*.32);
assert.ok(p.x>50&&p.y<436);
assert.equal(fixed.x,34);assert.ok(loose.x>34);
const peak=p.tidal.speed;
const enemy={x:56,y:58};
for(let i=0;i<100;i++){
    enemy.x=56;enemy.y=58; // The route planner reassigns the same target each step.
    gravity.deflect(enemy,.016);
}
assert.ok(enemy.x>76&&enemy.y>68);
assert.ok(Math.hypot(enemy.x-56,enemy.y-58)<50);
const heavy={x:56,y:58};gravity.deflect(heavy,1.6,3.9);
assert.ok(heavy.x<enemy.x);
const core={x:gravity.field.x,y:gravity.field.y};gravity.deflect(core,.016);
assert.equal(core.tidal.speed,0);
const flying={x:280,y:230};
gravity.drift(flying,.016);assert.ok(flying.x<280&&flying.y<230);
gravity.cancel();
for(let i=0;i<200;i++){
    enemy.x=56;enemy.y=58;
    gravity.deflect(enemy,.016);
}
assert.equal(enemy.x,56);assert.equal(enemy.y,58);
const easy=collapse(0);easy.t=3.49;easy.update(.01);
assert.ok(p.tidal.speed<peak);
p.computed={speedMult:.65};p.disrupted=5;
const hard=collapse();hard.t=3.49;hard.update(.01);
assert.ok(p.tidal.speed<.65*.62*112);
delete p.computed;delete p.disrupted;
for(const fps of [30,60,120]){
    const wave=collapse();
    for(let i=0;i<9*fps;i++){
        wave.update(1/fps);
        assert.ok(p.x>=22&&p.x<=g.width-22&&p.y>=g.flightCeiling&&p.y<=g.height-36);
    }
    assert.ok(p.x>100&&p.y<310);
    wave.update(.01);assert.equal(wave.field,null);
}
// Full disk gravity follows the displayed center through a Forever War dissolve.
// It persists during the boss and never stacks with peak collapse.
const stage=collapse();stage.cancel();
g.sky={theme:0};g.war={next:{theme:1,time:0,images:[],horizon:(w,h)=>({x:w*.4,y:h*.42})},blend:.5};
stage.update(.01);assert.equal(stage.field,null);
g.war.next.images=[{}];stage.update(.01);
const half=stage.field.power;
assert.equal(stage.field.x,120);assert.equal(stage.field.y,210);
g.sky=g.war.next;g.war=null;g.boss={};stage.update(.01);
assert.equal(stage.field.power,2*half);
g.boss=null;stage.start('gravity');stage.t=3.49;stage.update(.01);
assert.equal(stage.field.power,124);
g.war={next:{theme:0},blend:1};stage.cancel();stage.update(.01);
assert.equal(stage.field,null);
console.log('Singularity pull, resistance, protected lanes, clearance, frame rates and disk blending verified.');

// A pair of coronal fronts affects only the craft crossing the bright shells.
// The path is deterministic, passes through a formation and never homes.
g.war=null;g.sky={theme:0};g.boss=null;g.squadron={active:[]};g.difficulty.rows=4;
g.width=400;g.height=650;
p.orbs=[{}];p.orbAngle=0;p.shield=60;
const eject=make();
function solar(){
    eject.plan(60);eject.start('flare');eject.anchor=.5;eject.side=1;
    p.x=126;p.y=590;g.enemies=[];g.squadron.active=[];
}
solar();
const firstFront=eject.front(eject.ejections[0],.5);
p.x=345;
assert.deepEqual(eject.front(eject.ejections[0],.5),firstFront);
p.x=126;
const victim={x:firstFront.x,y:firstFront.y,hp:26,charging:.34};
const nearby={x:360,y:victim.y,hp:30};
const wing={x:victim.x-14,y:victim.y};
g.enemies=[victim,nearby];g.squadron.active=[wing];
eject.update(2.6);
assert.equal(eject.jammed.size,0);
for(let i=0;i<106;i++)eject.update(1/60);
assert.ok(victim.solarJam>0&&wing.solarJam>0);
assert.equal(victim.charging,0);assert.equal(victim.hp,26);
assert.ok(!nearby.solarJam&&!p.solarJam);
assert.ok(eject.lane(126)<-140&&eject.lane(345)===0);
const oldHp=p.hp;
for(let i=0;i<52;i++)eject.update(1/60);
assert.ok(p.solarJam>0&&p.orbs[0].solarJam>0);
assert.equal(p.hp,oldHp);assert.equal(p.shield,60);
assert.ok(eject.ejections[0].hit.has(victim)&&!eject.ejections[0].hit.has(nearby));
const left=p.solarJam;
eject.update(.1);assert.ok(p.solarJam<left); // One jam per front.
p.x=272;
for(let i=0;i<95;i++)eject.update(1/60);
assert.equal(p.solarJam,0);
for(let i=0;i<87;i++)eject.update(1/60);
assert.ok(p.solarJam>0&&eject.ejections[1].hit.has(p));
for(let i=0;i<87;i++)eject.update(1/60);
assert.equal(eject.kind,null);
assert.equal(eject.jammed.size,0);assert.equal(p.solarJam,0);
for(const fps of [15,30,60,120]){
    solar();p.x=366;
    const hit={x:126,y:590,radius:4};
    g.enemies=[hit];
    for(let i=0;i<5.2*fps;i++)eject.update(1/fps);
    assert.ok(hit.solarJam>0);
    assert.ok(!p.solarJam);
    g.boss={};eject.update(.01);g.boss=null;
    assert.equal(hit.solarJam,0);assert.equal(eject.kind,null);
}
// A grazing hit on the right-hand orb should leave the fighter operational.
solar();
p.x=firstFront.x-firstFront.r-36;
p.y=firstFront.y-firstFront.sag;
for(let i=0;i<269;i++)eject.update(1/60);
assert.ok(p.orbs[0].solarJam>0);
assert.ok(!p.solarJam);
eject.cancel();assert.equal(p.orbs[0].solarJam,0);
console.log('Coronal ejections passed • warning, contact, both waves, recovery, countersteering and boss cleanup.');
