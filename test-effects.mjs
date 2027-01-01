// Renderer invariants without browser dependencies. Validate numeric canvas
// coordinates, transform isolation, finite budgets and read-only simulation inputs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const check=(...args)=>{for(const n of args)if(typeof n==='number')assert(Number.isFinite(n),'invalid paint coordinate')};
const gradient=()=>({addColorStop:check});
const contexts=[];
function canvas(){
    const el={width:0,height:0,getContext:()=>c};
    const c={canvas:el,globalAlpha:1,depth:0,
        save(){this.depth++},restore(){assert(this.depth>0);this.depth--},
        createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
        createLinearGradient:gradient,createRadialGradient:gradient};
    for(const key of ['beginPath','closePath','rect','moveTo','lineTo','ellipse','arc','translate','scale','rotate',
        'fill','stroke','clip','clearRect','fillRect','drawImage','putImageData'])c[key]=check;
    contexts.push(c);return el;
}
const window={},math=Object.create(Math);
math.random=()=>{throw Error('Rendering must not consume simulation randomness')};
const env={window,Math:math,document:{createElement:canvas},Path2D:class{lineTo=check;closePath=check}};
for(const id of ['destruction','ordnance'])runInNewContext(readFileSync('engine/'+id+'.js','utf8'),env);
const c=canvas().getContext('2d');
const model={img:{width:420,height:384},plan:{span:105,h:384}};
const game={sky:{reduced:false},lighting:{lean:false},elapsed:3,width:400,height:700,drawRailSlug(){},
    fleet:{models:new Map([['drone',{img:{width:420,height:420}}]])},
    flagships:{models:new Map([['talos',model]])}};
const fx=game.destruction=new window.IcarusDestruction(game),rounds=new window.IcarusOrdnance(game);
const boss=game.boss=Object.freeze({x:200,y:210,archetype:{id:'talos',accent:'#ffcd65'},visualScale:1.3});
const enemy=Object.freeze({type:'drone',x:50,y:64,radius:12,color:'#80cfff',vx:84,vy:50});
fx.fighter(enemy);
assert.equal(fx.events[0].shards.length,5);
fx.capital(boss,true);
const plate=fx.plate(model,true);
assert.equal(fx.events[1].shards.length,16);
assert.equal(fx.events[1].plate,plate);
assert(plate.pieces.reduce((n,p)=>n+p.img.width*p.img.height,0)<4*320*320);
fx.breach(c,boss,{timer:2.41,collapseStart:2.3,finalBlastAt:2.9,archetype:boss.archetype});
for(let j=0;j<100;j++)fx.blast(j*25,120,8,'#66deff');
assert.equal(fx.events.length,28);assert(fx.events.some(e=>e.core));
game.lighting.lean=true;
fx.fighter(enemy);assert.equal(fx.events.length,16);
fx.tick(.13);fx.draw(c);fx.tick(5);assert.equal(fx.events.length,0);
const kinds=['pulse','fork','needle','ribbon','scythe','shard','shell','hound','seed','mine','vortex','ionBolt',
    'pulseRing','hornet','gatlingPulse','railShell','plasma','orb','diamond','gate','dart','heavy','ring'];
const player=['gatling','pulse_laser','swarm','shotgun','flak','railgun','crescent','multi_stream','micro_spread','cherub','embers'];
const sample={x:20,y:90,vx:42,vy:176,age:.43,life:1,level:8,radius:6,span:22,color:'#b8ccff'};
const ray=Object.freeze({x1:88,y1:630,x2:120,y2:42,width:9,color:'#68dafa',life:.12,maxLife:.2,cryo:true});
for(const reduced of [false,true]){
    game.sky.reduced=reduced;
    fx.fighter(enemy);fx.capital(boss,true);fx.draw(c);
    if(reduced)assert(fx.events.every(e=>!e.sparks.length&&!e.shards.length));
    for(const kind of kinds)rounds.hostile(c,Object.freeze({...sample,kind,alien:true,breakable:kind==='mine'}));
    for(const art of player)assert(rounds.friendly(c,Object.freeze({...sample,art,dart:art==='gatling'})));
    for(const missileSize of ['mini','heavy'])assert(rounds.friendly(c,Object.freeze({...sample,missileSize,isMissile:true})));
    rounds.beam(c,ray);rounds.lightning(c,ray);rounds.column(c,{x:180,width:34});
    fx.reset();assert.equal(fx.events.length,0);
}
const size=rounds.tiles.size;
rounds.friendly(c,{...sample,art:'shotgun',age:-.1,boost:true});
assert.equal(rounds.tiles.size,size,'delayed volleys stay invisible');
for(let i=0;i<150;i++)rounds.plate(c,'swarm','#'+(i+1).toString(16).padStart(6,'0'));
assert.equal(rounds.tiles.size,96);
assert(contexts.every(ctx=>ctx.depth===0),'balanced saves and restores');
console.log('Wreckage timing, cache budgets, reduced motion, weapon effects and 23 hostile rounds verified.');
