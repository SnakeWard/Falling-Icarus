// Run with node test-presentation.mjs, no dependencies or network access.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const check=(...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))};
const grad=()=>({addColorStop:check});
let depth=0,labels=[];
function surface(){
    const c={globalAlpha:1,save(){depth++},restore(){assert.ok(depth>0);depth--},
        createLinearGradient:grad,createRadialGradient:grad,
        measureText:text=>({width:20*text.length}),
        fillText(text,x,y,max){labels.push(text);assert.ok(max<=g.width);check(x,y)}};
    for(const op of ['beginPath','arc','fill','fillRect','moveTo','lineTo','stroke','drawImage',
        'translate','scale','rotate','setTransform'])c[op]=check;
    return {getContext:()=>c};
}
const panel={querySelector:()=>({}),querySelectorAll:()=>[],addEventListener(){}};
const media={matches:false};
const window={matchMedia:()=>media};
let saved='{"rate":-8,"quality":"constructor","entrances":-1}';
const env={window,document:{hidden:false,createElement:surface,getElementById:id=>id==='graphics-panel'?panel:{hidden:true},
    querySelectorAll:()=>[],documentElement:{classList:{toggle(){}}}},
    localStorage:{getItem:()=>saved,setItem:(k,v)=>{saved=v}},Path2D:class{}};
for(const file of ['graphics','entrances'])runInNewContext(readFileSync('engine/'+file+'.js','utf8'),env);
let draws=0,blends=0,ships=0,cues=0;
const canvas=surface(),c=canvas.getContext('2d');
const style={removeProperty(k){delete this[k]}};
const g={canvas,width:320,height:480,dom:{bossHud:{style}},stage:{classList:{toggle(){}}},state:'playing',elapsed:0,
    sizeSurface(scale){this.dpr=scale},sky:{theme:1,job:1,draw(){draws++}},
    war:{next:{},overlay(){blends++}},sound:{cue(){cues++}},
    drawBoss(ctx,b,d){assert.ok(d>=0&&d<=1);ships++},drawCapitalGroup(...a){this.drawBoss(...a)}};
const graphics=g.graphics=new window.IcarusGraphics(g);
assert.equal(graphics.options.quality,'auto');
assert.equal(graphics.options.rate,60);
assert.equal(graphics.options.entrances,true);
const simulate=(start,step,count,ms)=>{
    for(let n=0;n<count;n++){
        const now=start+n*step;
        if(graphics.due(now))graphics.sample(now,ms);
    }
};
// A single slow second must not downshift. Tier switches take effect before
// the next render, never by clearing the last presented frame.
simulate(0,40,30,26);
assert.equal(graphics.level,'high');
simulate(1200,40,21,26);
assert.equal(graphics.level,'high');
simulate(2040,40,3,26);
assert.equal(graphics.level,'balanced');
assert.equal(g.dpr,1.5);
simulate(2160,40,52,24);
assert.equal(graphics.level,'low');
// The first recovery window still contains some slow frames.
simulate(4240,1000/60,570,4);
assert.equal(graphics.level,'balanced');
simulate(13740,1000/60,490,4);
assert.equal(graphics.level,'high');
graphics.set({quality:'balanced',rate:30,meter:true});
simulate(22000,1000/120,490,3);
assert.equal(g.fps,30);
assert.equal(graphics.level,'balanced');
assert.equal(JSON.parse(saved).rate,30);
assert.equal(graphics.meter.hidden,false);
g.state='paused';graphics.due(27000);
assert.equal(graphics.meter.hidden,true);
g.state='playing';graphics.due(27100);
env.document.hidden=true;assert.equal(graphics.due(28000),false);
env.document.hidden=false;
for(const [quality,total] of [['high',60],['balanced',30],['low',20]]){
    graphics.set({quality});
    draws=blends=0;
    for(let i=0;i<60;i++){g.elapsed=i/60;graphics.backdrop(c)}
    assert.equal(draws,total);assert.equal(blends,total);
    g.sky.job++;graphics.backdrop(c);
    assert.equal(draws,total+1);
    g.width++;graphics.backdrop(c);assert.equal(draws,total+2);
}
media.matches=true;graphics.set({motion:'system'});
assert.ok(g.sky.reduced&&g.war.next.reduced);
const e=new window.IcarusEntrances(g);
assert.ok(!e.enabled);
graphics.set({motion:'full',entrances:false});assert.ok(!e.enabled);
graphics.set({entrances:true});
assert.ok(!g.sky.reduced&&!g.war.next.reduced);
for(const id of ['aurelius','daedalus','talos','chimera','helios','maw','cathedral','seraph','mothership','group']){
    const b=g.boss={archetype:{id},group:id==='group',x:160,y:-100,targetY:200,entering:true};
    const before=ships;
    assert.ok(e.start(b,'Fleet',id,'Approach'));
    for(const p of [0,.025,.12,.25,.45,.56,.71,.91,.999]){
        b.y=-100+p*300;
        const snapshot=JSON.stringify(b);
        e.tick(b);e.prepare(c);assert.ok(e.draw(c,b));
        assert.equal(depth,0);assert.equal(JSON.stringify(b),snapshot);
    }
    assert.ok(ships>before&&labels.includes(id));
    b.entering=false;b.y=200;e.prepare(c);
    assert.ok(!e.active&&!e.draw(c,b)&&!e.tile&&!style.visibility);
}
assert.equal(cues,20);
const b=g.boss={entering:true,y:-118,targetY:224,archetype:{id:'maw'}};
e.start(b,'Fleet','Maw','Approach');e.prepare(c);
assert.equal(style.visibility,'hidden');
graphics.set({motion:'reduced'});e.prepare(c);
assert.ok(!e.active&&!style.visibility);
console.log('Frame pacing, auto tiers, warm caches, motion preferences and entrance handoffs passed.');
