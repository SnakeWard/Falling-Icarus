import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const window={};
runInNewContext(readFileSync('engine/squadron.js','utf8'),{window,Path2D:class {}});
let save;
const storage={getItem:()=>save,setItem:(_,v)=>save=v};
const p={x:22,y:460,hp:90,maxHp:100,shield:50,maxShield:50};
const g={player:p,width:300,height:520,state:'hangar',elapsed:0,round:1,
    enemies:[],enemyBullets:[],playerBullets:[],lightningArcs:[],
    addFloatingText(){},spawnShockwave(){},interceptShot(b){this.enemyBullets.splice(this.enemyBullets.indexOf(b),1)}};
const load=()=>new window.IcarusSquadron(g,storage);
let s=load();
s.choose('paladin');s.choose('cherub');assert.equal(s.slots.length,1);
s.launch();g.state='playing';
for(let j=0;j<76;j++)s.tick(1);
s.save();s=load();
assert.equal(s.credits,1);assert.equal(s.experience('paladin'),76);
s.choose('paladin');assert.equal(s.slots.length,1);
g.state='hangar';s.choose('cherub');s.launch();
g.state='playing';s.tick(1);
assert.equal(p.hp,93);
assert.ok(Math.hypot(s.active[0].x-p.x,s.active[0].y-p.y)>=36);
for(let j=0;j<80;j++)s.tick(1);
assert.equal(s.active[0].rank,3);
const incoming={x:22,y:340,vy:100,vx:0,breakable:true};
g.enemyBullets.push({...incoming},{...incoming},{...incoming,breakable:false});
s.tick(1);assert.equal(g.enemyBullets.length,1);assert.equal(s.active[0].stats.aid,2);
g.war={};s.reset();g.state='hangar';
s.choose('ophanim');s.choose('revenant');s.choose('cherub');
assert.equal(s.slots.join(','),'ophanim,revenant');
g.enemies=[{x:50,y:110,hp:50},{x:66,y:120,hp:90}];
s.launch();s.tick(1);
assert.ok(g.enemies.every(e=>e.chillTimer>0));
assert.equal(g.playerBullets[0].tag,'BLAST');
s.choose('revenant');s.choose('valkyrie');s.launch();s.tick(1);
assert.equal(g.playerBullets.at(-1).tag,'PIERCE');
s.reset();assert.equal(s.experience('valkyrie'),0);
g.war=null;s=load();assert.equal(s.slots.join(','),'paladin,cherub');
assert.equal(s.experience('paladin'),158);

// Fly the same encounter both with and without the renderer. Combat outputs,
// timers, training and movement must match, including at reduced motion.
const ids=['paladin','valkyrie','cherub','ophanim','revenant'];
for(const id of ids){
    const plate=readFileSync('engine/escorts/'+id+'.webp');
    assert.equal(plate.toString('ascii',8,12),'WEBP');
    assert(plate.includes('ALPH'),id+' transparency');
}
function encounter(id,art,reduced=false){
    const env={window:{},Path2D:class{}};
    if(art)runInNewContext(readFileSync('engine/escorts.js','utf8'),env);
    runInNewContext(readFileSync('engine/squadron.js','utf8'),env);
    const game={...g,war:{},sky:{reduced},state:'hangar',player:{...p,x:170,hp:20},
        enemies:[{x:92,y:120,hp:100},{x:97,y:150,hp:150}],
        enemyBullets:[{...incoming,x:150},{...incoming,x:156}],playerBullets:[],lightningArcs:[]};
    const squad=new env.window.IcarusSquadron(game);
    squad.choose(id);squad.warXP[id]=150;squad.launch();game.state='playing';
    const wing=squad.active[0];
    for(let i=0;i<36;i++){
        game.player.x+=1;
        squad.tick(1/60);
    }
    if(art){
        const v=wing.visual;
        assert(reduced?v.bank===0&&v.count===0:v.bank>0&&v.count>0&&v.count<=9);
        if(id==='paladin')assert.equal(v.signals.length,2,'both interceptions have shields');
        if(id==='cherub')assert.equal(v.signals.length,1);
        if(id==='ophanim')assert.equal(v.signals[0].radius,108);
        if(id==='revenant'||id==='valkyrie'){
            assert.equal(game.playerBullets[0].escort,id);
            assert(v.fire>0&&v.time-v.fire<.25);
        }
    }
    wing.solarJam=1;
    const waits=wing.wait;
    for(let i=0;i<90;i++)squad.tick(1/60);
    assert.equal(wing.wait,waits);
    if(art)assert.equal(wing.visual.signals.length,0,'expired even during solar disruption');
    return JSON.stringify([wing.x,wing.y,wing.wait,wing.stats,wing.rank,squad.warXP,
        game.player,game.enemies,game.enemyBullets,game.playerBullets]);
}
for(const id of ids){
    const expected=encounter(id,false);
    assert.equal(encounter(id,true),expected,id);
    assert.equal(encounter(id,true,true),expected,id+' reduced motion');
}
console.log('Squadron recruitment, training, mode isolation, all five visual cues and combat parity verified.');
