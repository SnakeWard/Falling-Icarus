import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const window={};
const scope=createContext({window,document:{getElementById:()=>({})}});
for(const name of ['terrain','director'])runInContext(readFileSync('engine/'+name+'.js','utf8'),scope);
function sortie(theme,rows=4,seconds=60,seed='ICARUS-77'){
    const g={width:350,height:564,round:1,difficulty:{rows},ladder:{seedStr:seed},
        modeSelect:{value:'campaign'},formationActive:!!seconds,elapsed:0,formationTimeLeft:seconds,
        sky:{key:'sky'+theme,theme},waveIndex:1,currentRung:{waveCount:4},
        player:{x:95,y:480,radius:13,hp:100,maxHp:100,shield:80,maxShield:80},
        enemies:Array.from({length:18},(_,index)=>({slot:{index,delay:0,age:0}})),
        attackFormation:{age:0,entry:1,cols:6},events:{},score:0,scrap:0,
        awardScore:n=>n,spawnBurst(){},addFloatingText(){},damagePlayer(){}};
    g.terrain=new window.IcarusTerrain(g);
    g.director=new window.IcarusDirector(g);
    g.director.plan(seconds,[{id:'dummy'}]);
    g.director.wave();
    g.at=(f,dt=.016)=>{
        g.formationTimeLeft=seconds*(1-f);g.elapsed+=dt;
        g.terrain.tick(dt);g.director.tick(dt);
    };
    return g;
}
const places=new Set();
for(let theme=0;theme<18;theme++){
    const g=sortie(theme),d=g.director;
    assert.ok(g.enemies.every(e=>Number.isFinite(e.x+e.y)));
    for(const [i,f] of [.01,.18,.4,.72,.93].entries()){
        g.at(f);assert.equal(d.stage,i);places.add(d.place);
        if(i===1){
            assert.ok(d.fork);assert.ok(d.lane(300)>d.lane(50));
            g.player.hp=25;assert.ok(d.lane(50)>d.lane(300));
        }
        if(i===2){
            assert.equal(d.route,'outer');
            // The outer route stays locked even when the ship crosses center.
            g.player.x=295;g.at(.57);assert.equal(d.route,'outer');
            assert.equal(d.cover.length,4);
            for(let n=0;n<15;n++)g.at(.57+n/600,.1);
            const a=d.cover[0],x=a.x*g.width,y=a.y*g.height;
            assert.ok(a.age>=1&&y>0&&a.hp>0);
            assert.ok(g.terrain.block({x,y:y+60,dmg:2,radius:1},x,y-60,true));
            assert.ok(g.terrain.block({x,y:y-60,dmg:99,radius:1},x,y+60,false));
            assert.ok(a.hp<=0);
        }
    }
    assert.equal(d.cover.length,0);assert.equal(g.scrap,0);
    const before=d.progress;g.at(.11);assert.equal(d.progress,before);
    d.arrival({});assert.equal(g.sky.passage,1);assert.equal(d.lane(50),0);
    assert.equal(d.tempo(g.enemies[0]),1);
}
assert.ok(places.size>75);
const makeBoss=()=>({hp:200,maxHp:200,bays:{spares:2},hardpoints:[{hp:100,maxHp:100}]});
for(const type of [0,1,2]){
    const g=sortie(15,6),d=g.director;
    d.task.type=type;d.task.need=2;
    g.player.x=270;
    g.at(.25);assert.equal(d.route,'inner');
    g.at(.36);assert.ok(d.task.live);
    if(type===2){
        for(const f of [.36,.45]){
            g.at(f);g.player.x=d.pods[0].x*g.width;
            d.pods[0].y=g.player.y/g.height;g.at(f+.001);
        }
    }else{
        const targets=g.enemies.filter(e=>e.beacon);
        assert.equal(targets.length,2);d.kill({});assert.equal(d.task.count,0);
        targets.forEach(e=>d.kill(e));
    }
    assert.ok(d.task.done);
    g.at(.57);assert.equal(d.cover.length,6);
    g.at(.83);g.at(.84);assert.equal(g.scrap,9);
    const b=makeBoss();d.arrival(b);d.arrival(b);
    assert.equal(b.bays.spares,type===1?1:2);
    assert.equal(b.relayFactor,type===0?.9:undefined);
    assert.equal(b.hp,type===2?184:200);assert.equal(b.maxHp,b.hp);
}
const easy=sortie(3,3);
easy.director.task={done:true,type:1};
const boss=makeBoss();boss.bays.spares=0;
easy.director.arrival(boss);assert.equal(boss.hardpoints[0].hp,85);
const expired=sortie(9);expired.at(.4);expired.at(.8);
expired.director.kill({beacon:true});assert.equal(expired.director.task.count,0);
const free=sortie(1);free.war={kills:0,next:{theme:2},blend:.95};
free.player.x=290;free.at(.25);free.at(.86);free.at(.93);
assert.equal(free.score,175);assert.equal(free.scrap,0);assert.equal(free.director.place,'Storm eye');
assert.equal(free.war.next.passage,free.sky.passage);
free.director.arrival(makeBoss());free.war.kills=1;
const bank=free.sky.bank;free.director.plan(60,[]);
assert.equal(free.sky.passage,1);assert.equal(free.sky.bank,bank);
const gauntlet=sortie(7,6,0);
for(let i=1;i<=4;i++){
    gauntlet.waveIndex=i;
    gauntlet.attackFormation.age=8;gauntlet.at(0);
    assert.ok(gauntlet.director.progress<=i/4);
}
assert.equal(gauntlet.director.stage,4);assert.equal(gauntlet.director.task.live,false);
assert.equal(gauntlet.director.route,null);
for(const seconds of [46,60,74]){
    const a=sortie(10,5,seconds),b=sortie(10,5,seconds);
    for(const hz of [30,60,120]){
        const game=sortie(10,5,seconds);
        for(let i=0;i<hz*seconds;i++)game.at(i/(hz*seconds),1/hz);
        assert.equal(game.director.seed,a.director.seed);
        assert.equal(game.director.stage,4);assert.equal(game.director.task.live,false);
        assert.ok(game.terrain.rocks.every(s=>!s.corridor));
    }
    assert.deepEqual(a.enemies,b.enemies);
}
console.log('Verified 18 journeys, weapons through cover, branching, optional objectives, gauntlets and continuous flight.');
