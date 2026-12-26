import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync('engine/terrain.js','utf8'),{window,document:{getElementById:()=>({})}});
const g={width:360,height:640,elapsed:1,formationActive:true,formationTimeLeft:50,
    player:{x:180,y:540,radius:13,shield:2,maxShield:50},scrap:0,enemies:[],
    spawnBurst(){},addFloatingText(){},damagePlayer(n){this.damage=n}};
const t=new window.IcarusTerrain(g);
function set(i){
    g.sky={key:'sky'+i,theme:i,name:'Sector '+i};
    t.tick(.016);
}
for(let i=0;i<18;i++){
    set(i);
    assert.ok(t.describe(g.sky));
    const b={x:65,y:222,vx:1,vy:240,breakable:true};
    assert.ok(t.step(b,.016,true)>0&&Number.isFinite(b.vx));
    const fixed={...b,breakable:false};
    assert.equal(t.step(fixed,.016,true),.016);
    if(i===1)assert.ok(b.vx>1);
    if(i===2)assert.ok(t.lead<1);
    if(i===7)assert.notEqual(g.player.x,180);
    if(i===9)assert.ok(t.heat>1&&t.cool<1);
}
set(3);t.tick(1.5);
const rock=t.rocks[0];rock.x=.5;
const shot={x:180,y:0,dmg:35,radius:2};
assert.equal(t.block(shot,180,620,false),true);
assert.equal(t.block(shot,180,620,true),true);
assert.equal(t.block(shot,180,620,false),false);
set(15);t.tick(1.5);
const a=t.rocks[0];a.y=.6;shot.x=a.x*g.width;
assert.equal(t.block(shot,shot.x,610,false),true);
assert.equal(g.scrap,3);
set(10);
for(let i=0;i<310;i++)t.tick(1/60);
assert.ok(t.gun);g.player.x=t.gun.x*g.width;
assert.ok(t.lane(g.player.x)<0);
assert.equal(g.damage,undefined);
for(let i=0;i<100;i++)t.tick(1/60);
assert.equal(g.damage,9);
g.boss={};t.tick(.01);assert.equal(t.gun,null);
set(9);g.war={next:{theme:6,name:'Ice'},blend:.5};t.tick(.01);
assert.equal(t.heat,1.13);
assert.ok(t.cool>1);
g.war.blend=1;t.tick(.01);assert.equal(t.heat,1);assert.equal(t.cool,1.35);
console.log('Verified 18 environments, warning lanes, protected trajectories, cover, salvage and blending.');
