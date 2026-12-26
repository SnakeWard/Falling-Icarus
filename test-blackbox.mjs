import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
const element=()=>({append(){},replaceChildren(){},querySelector:element,
    getContext:()=>({drawImage(){}}),style:{setProperty(){}}});
const document={getElementById:element,createElement:element};
runInNewContext(readFileSync('engine/blackbox.js','utf8'),{window,document,cancelAnimationFrame(){}});
const game={state:'playing',width:480,height:750,ctx:{canvas:{}},player:{hp:100,shield:40,x:0,y:0},
    difficulty:{name:'Guardian'},score:520,round:1};
const storage=new Map();
const log=new window.IcarusBlackBox(game,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)});
log.volley('Primary',{name:'Missiles'});
const origin=log.source;
log.volley('Orb',{name:'Missiles'});
log.connect();log.connect();
assert.equal(log.source.row.connected,1);
log.source=origin;
log.deal(14,-60,{house:{name:'Solar Synod'}});
log.deal(24,22);
assert.equal(origin.row.damage,16);
assert.equal(origin.row.connected,1);
assert.equal(log.kills.get('Solar Synod'),1);
const shot={x:0,y:12,vx:0,vy:10};
log.near(shot,5);log.near(shot,7);assert.equal(log.grazes,1);
log.receive('railShell',40,20);
assert.equal(log.hull,20);assert.equal(log.shield,40);
for(let i=0;i<=720;i++){log.time=i/60;log.capture()}
assert.equal(log.frames.length,100);
game.state='cinematic';log.capture();
log.finish();
assert.ok(log.duration>9.8&&log.duration<=10);
assert.equal(log.last,'Rail Shell');
log.seek(2);assert.equal(game.score,520);
log.reset();assert.equal(log.frames.length,0);assert.equal(log.rows.size,0);
game.score=10;log.finish();
assert.equal(JSON.parse(storage.get('icarus-flight-v1:Campaign:Guardian')).score,520);
console.log('Black Box attribution, replay limits, damage, grazes, reset and local records verified.');
