import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const noop=()=>{},view=()=>({classList:{toggle:noop,remove:noop},style:{setProperty:noop}});
const panel={...view(),querySelector:view,querySelectorAll:()=>[]};
const window={},document={getElementById:()=>panel};
runInNewContext(readFileSync(new URL('./engine/rival.js',import.meta.url),'utf8'),{window,document});

const cleared=[],incoming=[];
const p={x:240,y:550,primary:{level:2},secondary:{level:1},orbs:[{weaponId:'swarm'}],computed:{speedMult:1}};
const mode={manualSteering:true,manualFiring:true};
const g={
    width:480,height:640,player:p,stage:view(),state:'playing',difficulty:{},
    sky:{reduced:false},sound:{cue:noop,playWarning:noop},
    resetControlInput:noop,syncManualControls:()=>a.sync(),updateHUD:noop,
    input:{joystickX:0,firePointers:new Set()},getControlMode:()=>mode,
    mastery:()=>({level:3}),advanceVulcan:noop,ventPulse:noop,
    updatePlayerAI:dt=>a.fly(dt,mode),updateProjectilesAndEffects:noop,updateMissileQueue:noop,
    spawnEnemyBullet:b=>incoming.push(b),spawnShockwave:noop,afterBoss:d=>cleared.push(d)
};
const a=new window.IcarusRival(g);
for(const k of ['name','level','bar','speed','phase','prompt','fuel','beat'])a.views[k]=view();
const round={clearedRound:5};
const tap=keys=>{for(const k of keys){a.press(k);a.release(k)}};
const steps=n=>{while(n-->0&&a.live)a.tick(1/60)};
const until=fn=>{for(let i=0;i<600&&a.live&&!fn();i++)steps(1);assert.ok(fn(),String(fn))};
for(const name of ['Mortal','Guardian']){
    g.difficulty.name=name;
    assert.equal(a.start(round),false);
}
for(const name of ['Seraphim','Archangel']){
    g.difficulty.name=name;
    for(const r of [0,1,4,9,14,19,21,39])assert.equal(a.eligible({clearedRound:r}),false);
    for(const r of [5,10,15,20,25,40])assert.equal(a.eligible({clearedRound:r}),true);
    for(const last of [false,true]){
        assert.equal(a.eligible({clearedRound:20,gauntletStage:1,gauntletFinal:last}),last);
    }
}
assert.ok(a.start(round));
assert.equal(a.level,3);
const skin=a.skin,ship=a.ship;
a.hit(99999);
assert.equal(ship.hp,ship.maxHp);
until(()=>a.phase==='pass');
const key={code:'KeyA',preventDefault:noop};
a.keyboard(key,true);a.keyboard({...key,repeat:true},true);
assert.equal(a.move.kind,'dodge');
a.keyboard(key,false);tap('A');
assert.equal(a.move.kind,'roll');
steps(24);
assert.ok(a.lift>.8&&p.y<a.move.y);
until(()=>a.behind&&a.time>.5);
assert.ok(incoming.length>0);
tap('AD');
assert.equal(a.move.kind,'split');
tap('A'); // too early
assert.equal(a.combo,null);
steps(60);
tap('DA');
for(const key of 'DADA'){
    assert.equal(a.combo.key,key);
    until(()=>a.clock>=a.combo.next);
    tap(key);
}
assert.equal(a.move.kind,'scissors');
until(()=>a.phase==='edge');
assert.ok(p.y>ship.y&&p.lockedTarget===ship);
p.primary.level=5;steps(1);assert.equal(a.level,5);
for(let i=1;i<=9;i++){
    const pace=a.pace;
    a.hit(1e6);a.hit(1e6);
    assert.equal(ship.hp,ship.maxHp*(10-i)/10);
    assert.equal(a.bands,i);assert.ok(a.pace>pace);
    assert.equal(a.immune,1.5);
    if(i<9){
        steps(89);assert.ok(a.immune>0);a.hit(1000);assert.equal(a.bands,i);
        steps(1);assert.equal(a.immune,0);
    }
}
assert.equal(a.phase,'retreat');
assert.equal(cleared.length,0);
steps(90);
assert.equal(a.live,false);assert.equal(g.enemies.length,0);
assert.deepEqual(cleared,[round]);

g.difficulty.name='Seraphim';
for(const kind of ['loop','brake']){
    a.start({clearedRound:kind==='loop'?10:15});
    assert.notEqual(a.skin,skin);
    assert.equal(a.phaseTime,kind==='loop'?2:2.5);
    until(()=>a.behind&&a.time>.5);
    tap('WW');assert.ok(a.boost>0&&a.warp>10);
    if(kind==='loop')tap('WW');
    else{
        a.press('S');steps(15);assert.ok(!a.move);
        steps(4);a.release('S');assert.ok(a.warp<1);
    }
    assert.equal(a.move.kind,kind);
    until(()=>a.phase==='edge');
    assert.ok(p.y>a.ship.y&&p.lockedTarget===a.ship);
    a.hit(1e6);assert.equal(a.immune,a.phaseTime);
    a.stop();assert.equal(cleared.length,1);
}
a.reset();assert.equal(a.visits,0);assert.equal(a.bias,0);
mode.manualSteering=false;a.start(round);
until(()=>a.phase==='edge');
assert.equal(a.habit.loop,1);
console.log('Rival Ace eligibility, reversals, pursuit, phase gates, retreat and autopilot passed.');
