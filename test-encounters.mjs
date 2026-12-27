// Run the shipped director, terrain and event deck together on a fixed simulation clock.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
let loaded=true;
const window={};
class Image {get naturalWidth(){return loaded?1774:0}}
const scope=createContext({window,Image,document:{getElementById:()=>({})}});
for(const file of ['events','terrain','director','encounters']){
    runInContext(readFileSync('engine/'+file+'.js','utf8'),scope);
}
function game(theme,rows=4,seconds=60){
    const g={
        width:372,height:620,state:'playing',player:{x:180,y:542,radius:14,hp:120,maxHp:120,shield:10,maxShield:20},
        difficulty:{rows},ladder:{seedStr:'Procession'},modeSelect:{value:'campaign'},elapsed:0,round:7,
        formationActive:true,formationTimeLeft:seconds,waveIndex:1,attackFormation:{age:0,entry:1,cols:5},
        sky:{theme,key:'scene'+theme,images:[1],time:0,horizon:(w,h)=>({x:w*.5,y:h*.4})},enemyBullets:[],enemies:[],score:0,scrap:0,sounds:[],
        awardScore(n){return n},damagePlayer(n){this.player.hp-=n},spawnBurst(){},addFloatingText(){},
        sound:{playPowerup(){},cue(id){g.sounds.push(id)}}
    };
    let seed=34872;
    g.events=new window.IcarusEvents(g,()=>((seed=seed*16807%2147483647)/2147483647));
    g.terrain=new window.IcarusTerrain(g);
    g.director=new window.IcarusDirector(g);
    g.events.plan(seconds);g.director.plan(seconds,[{id:'test'}]);
    return g;
}
function launch(g){
    g.enemies=Array.from({length:g.difficulty.rows*5},(_,index)=>({
        hp:10,radius:12,x:0,y:0,slot:{delay:0,index,age:0}
    }));
    const original=g.enemies.slice();
    g.director.wave();
    return original;
}
for(let theme=0;theme<18;theme++){
    const g=game(theme);
    assert.equal(!!g.director.encounter,[1,9,10,15].includes(theme));
    assert.ok(g.director.brief().includes('→'));
}
for(const rows of [3,4,5,6])for(const hz of [30,60,120]){
    const g=game(10,rows),v=g.director.encounter;
    const assigned=launch(g);
    assert.equal(v.queue.length,rows);
    assert.equal(v.pending,true);
    assert.equal(g.enemies.length+v.queue.length,assigned.length);
    g.width=560;g.height=760;
    for(let i=0;i<3*hz;i++){
        const n=g.enemies.length;
        g.attackFormation.age+=1/hz;g.director.tick(1/hz);
        if(n!==g.enemies.length){
            const e=g.enemies.at(-1);
            assert.ok(e.x>0&&e.x<g.width&&e.y>0&&e.y<g.player.y-55);
            assert.equal(e.slot.age,e.slot.delay);
            assert.equal(e.vx,0);assert.equal(e.vy,0);
        }
    }
    assert.equal(v.pending,false);assert.equal(g.enemies.length,assigned.length);
    assert.deepEqual(new Set(g.enemies),new Set(assigned));
    assert.equal(g.score+g.scrap,0);
    const t=g.terrain;
    for(let i=0;i<5.1*hz;i++)t.tick(1/hz);
    const gun=t.gun;assert.ok(gun?.mount&&gun.y>.05&&gun.y<.4);
    const x=gun.x*g.width;
    g.player.x=x;
    const below={x,y:gun.y*g.height+45,radius:8},above={x,y:gun.y*g.height-45,radius:8};
    g.enemies=[above,below];assert.ok(t.lane(x)<0);
    for(let i=0;i<1.49*hz;i++)t.tick(1/hz);
    assert.equal(g.player.hp,120);
    for(let i=0;i<.38*hz;i++)t.tick(1/hz);
    assert.equal(g.player.hp,111);assert.equal(below.chillTimer,1.4);assert.equal(above.chillTimer,undefined);
    assert.equal(g.sounds.filter(k=>k==='procession-gun').length,1);
}
const retreat=game(10);
launch(retreat);
const visible=retreat.enemies.length;
retreat.director.encounter.withdraw();retreat.director.tick(3);
assert.equal(retreat.enemies.length,visible);
loaded=false;
const fallback=game(10),original=launch(fallback);
fallback.director.tick(3);
assert.equal(fallback.enemies.length,original.length);
fallback.director.arrival({y:-82,entering:true});
assert.equal(fallback.director.encounter.boss,null);
loaded=true;
for(const theme of [1,9,10,15]){
    const g=game(theme),d=g.director,v=d.encounter;
    const boss=g.boss={entering:true,x:180,y:-82,targetY:200,hp:450,bays:{spares:2}};
    d.arrival(boss);assert.equal(v.boss,boss);assert.equal(v.entry,0);
    for(let j=0;j<=90;j++){
        boss.y=-82+282*j/90;d.tick(.04);
        assert.ok(v.entry>=0&&v.entry<=1);
    }
    boss.entering=false;d.tick(.02);assert.equal(v.entry,1);assert.equal(boss.hp,450);
    assert.equal(g.sounds.length,1);assert.equal(v.drawEntrance(null,boss),false);
    if(theme===15)assert.equal(g.sky.rupture,1);
}
// Transition between two authored scenes without dropping or re-creating the incoming scene.
const war=game(9);
war.war={kills:3,next:{theme:15,key:'new',images:[1]},blend:.5};
war.formationTimeLeft=4;war.director.tick(.01);
const incoming=war.director.incoming;
assert.equal(incoming.weight,.5);assert.equal(war.director.encounter.weight,.5);
war.sky=war.war.next;war.war.next=null;war.director.tick(.01);
assert.equal(war.director.encounter,incoming);assert.equal(incoming.weight,1);
assert.equal(war.director.incoming,null);
for(const [theme,signature] of [[1,'gravity'],[9,'flare']]){
    for(const rows of [3,4,5,6])for(const duration of [46,60,74]){
        const g=game(theme,rows,duration),events=g.events,history=[];
        const slots=events.remaining;
        const begin=events.start.bind(events);
        events.start=k=>{history.push(k);begin(k)};
        for(let i=0;i<duration*30;i++){
            g.formationTimeLeft=duration-i/30;events.update(1/30);
        }
        assert.equal(history.at(-1),signature);
        assert.ok(history.length<=slots);
        assert.equal(events.kind,null);
    }
}
const sun=game(9),ev=sun.events;
ev.start('flare');ev.t=1.5;
const front=ev.front(ev.ejections[0],.3),e={x:front.x+4,y:front.y,radius:12,slot:{ready:true}};
ev.avoidFlare(e,.12);assert.ok(e.x>front.x+4);
sun.terrain.tick(.01);
const guided={x:106,y:74,vx:4},fixed={...guided};
sun.terrain.step(guided,.1);sun.terrain.step(fixed,.1,true);
assert.notEqual(guided.vx,4);assert.equal(fixed.vx,4);
ev.cancel();for(let i=0;i<100;i++)ev.avoidFlare(e,.02);
assert.equal(e.solarDodge,0);
console.log('Four encounters verified across launch timing, batteries, event budgets, image fallback, boss entry and sky transitions.');
