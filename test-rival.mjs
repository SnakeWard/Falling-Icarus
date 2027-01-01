import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const noop=()=>{},view=()=>({classList:{toggle:noop,remove:noop},style:{setProperty:noop}});
const panel={...view(),querySelector:view,querySelectorAll:()=>[]};
const window={},document={getElementById:()=>panel};
runInNewContext(readFileSync(new URL('./engine/rival.js',import.meta.url),'utf8'),{window,document});

// A streamed MP3 can report a finite duration but rewind to zero on every
// seek. Simulate a late start and a short stall with the real sound engine.
const gameScript=readFileSync(new URL('./falling-icarus.html',import.meta.url),'utf8')
    .split('<script>')[1].split('</script>')[0];
const SoundEngine=runInNewContext(gameScript+';SoundEngine',{window:{}});
for(const duration of [108.84,119.472]){
    let position=0;
    const track={
        duration,playbackRate:duration/110,readyState:4,paused:false,ended:false,
        get currentTime(){return position},
        set currentTime(value){assert.fail('Unexpected seek to '+value+' on a streaming duel track')}
    };
    const sound=Object.assign(Object.create(SoundEngine.prototype),{
        musicTracks:{duel:track},musicKind:'duel',musicActive:true,duelLength:110
    });
    const speed=track.playbackRate;
    for(let clock=4;clock<110;clock++){
        const stalled=clock===26;
        track.readyState=stalled?2:4;
        const prior=track.playbackRate;
        sound.syncDuel(clock);
        assert.ok(track.playbackRate>=speed*.95&&track.playbackRate<=speed*1.05);
        if(stalled)assert.equal(track.playbackRate,prior);
        else position+=track.playbackRate;
    }
    assert.ok(Math.abs(duration-position)<.16,'Drift should settle before the end of the music');
}

const cleared=[],incoming=[],explosions=[],music=[];
const p={x:240,y:550,primary:{level:2},secondary:{level:1},orbs:[{weaponId:'swarm'}],computed:{speedMult:1}};
const mode={manualSteering:true,manualFiring:true};
const g={
    width:480,height:640,player:p,stage:view(),state:'playing',difficulty:{},
    sky:{reduced:false},sound:{
        cue:noop,playWarning:noop,playExplosion:(pan,size)=>explosions.push(size),
        prepareDuel:(file,length)=>music.push([file,length]),setMusicKind:(key,restart)=>{
            assert.equal(key,'duel');assert.equal(restart,true);
        },syncDuel:noop
    },
    resetControlInput:noop,syncManualControls:()=>a.sync(),updateHUD:noop,
    input:{joystickX:0,firePointers:new Set()},getControlMode:()=>mode,
    mastery:()=>({level:3}),advanceVulcan:noop,ventPulse:noop,
    updatePlayerAI:dt=>a.fly(dt,mode),updateProjectilesAndEffects:noop,updateMissileQueue:noop,
    spawnBurst:noop,spawnEnemyBullet:b=>incoming.push(b),spawnShockwave:noop,afterBoss:d=>cleared.push(d)
};
const a=new window.IcarusRival(g);
for(const k of ['name','level','bar','speed','phase','prompt','fuel','beat','clock'])a.views[k]=view();
const round={clearedRound:5};
const tap=keys=>{for(const k of keys){a.press(k);a.release(k)}};
const steps=n=>{while(n-->0&&a.live)a.tick(1/60)};
const until=fn=>{for(let i=0;i<800&&a.live&&!fn();i++)steps(1);assert.ok(fn(),String(fn))};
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
assert.equal(music.length,0);
assert.ok(a.start(round));
assert.deepEqual(music.at(-1),['duel-breath-before-the-dive.mp3',110]);
assert.equal(a.views.clock.textContent,'1:50');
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
    assert.ok(ship.hp>=ship.maxHp*(10-i)/10);
    assert.ok(a.bands===i||a.stripped);
    until(()=>a.bands===i);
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
assert.ok(a.clock>98&&a.clock<104);
steps(6599-Math.round(a.clock*60));
assert.equal(a.live,true);assert.ok(ship.y<0);
steps(1);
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
    a.hit(1e6);until(()=>a.bands===1);assert.equal(a.immune,a.phaseTime);
    a.stop();assert.equal(cleared.length,1);
}
// Even with no shots, the reactor burns out on schedule. Only level 20
// has a bottom exit, a major explosion and the Final Dual II recording.
const hulls=new Set();
for(const [round,track] of [[20,'final-dual-ii'],[25,'final-dual'],[30,'breath-before-the-dive'],
    [35,'black-halo'],[40,'black-halo-ii']]){
    const d={clearedRound:round,gauntletStage:2,gauntletFinal:true};
    a.start(d);explosions.length=0;
    assert.deepEqual(music.at(-1),['duel-'+track+'.mp3',110]);
    assert.equal(a.evolution,round/5-4);
    if(a.evolution)hulls.add(a.skin[0]);
    steps(60*99);
    assert.equal(a.bands,8);
    const e=a.ship;
    if(round===20){
        steps(344);
        assert.equal(a.phase,'retreat');assert.equal(a.lost,false);
        assert.ok(e.y<g.height&&e.y>g.height*.7);
        steps(1);assert.ok(a.lost);
        assert.equal(explosions.filter(size=>size>2).length,1);
        steps(60);assert.ok(e.y>g.height);
    }else{
        steps(405);assert.ok(!a.lost);
        assert.ok(!explosions.some(size=>size>2));
    }
    assert.equal(e.hp,e.maxHp/10);
    assert.equal(a.bands,9);
    steps(254);assert.ok(a.live);
    steps(1);assert.ok(!a.live);assert.equal(cleared.at(-1),d);
}
assert.equal(hulls.size,4);
a.preload({clearedRound:45});
assert.deepEqual(music.at(-1),['duel-final-dual.mp3',110]);
a.reset();assert.equal(a.visits,0);assert.equal(a.bias,0);
mode.manualSteering=false;a.start(round);
until(()=>a.phase==='edge');
assert.equal(a.habit.loop,1);
console.log('Rival Ace maneuvers, music, 110-second clock, overdrive, false death and evolved returns passed.');
