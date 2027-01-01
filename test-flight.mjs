import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(f,'utf8');
const window={};
const env={window,document:{getElementById:()=>null},Image:class{}};
for(const name of ['fleet','airframes','lighting','starfighter'])runInNewContext(read('engine/'+name+'.js'),env);
const html=read('falling-icarus.html').split('<script>')[1].split('</script>')[0];
const {SHIP_MODULES:parts,LIVERY:looks,LIVERY_SLOTS:slots,registerVendor}=runInNewContext(
    html+';({SHIP_MODULES,LIVERY,LIVERY_SLOTS,registerVendor})',env);
window.IcarusAirframes.register(parts,looks,slots);
runInNewContext(read('vendor/catalog.js'),env);
registerVendor(window.icarusCatalog);
for(const slot of ['hull','wings']){
    const models=parts[slot];
    const extras=models.filter(p=>p.id.startsWith('seraph_'));
    assert.equal(extras.length,4);
    assert.equal(extras.filter(v=>v.cost===0).length,1);
    assert.equal(new Set(models.map(m=>m.plate)).size,10);
    assert.equal(models.filter(v=>!v.cost).length,4);
    for(const model of models){
        assert(parts[slot].some(v=>v.id===(model.base||model.id)&&!v.base),'fallback plate');
        if(model.rarity)assert.equal(model.plate,model.base,'inherit Foundry art');
        for(const k in parts[slot][0].stats)assert(Number.isFinite(model.stats[k]),model.id+' / '+k);
        const file=readFileSync('engine/frames/'+model.plate+'.webp');
        assert.equal(file.toString('ascii',8,12),'WEBP');
        assert(file.includes('ALPH'),'transparent '+model.plate);
    }
}
for(const catalog of [...Object.values(parts),...Object.values(slots).map(k=>looks[k])]){
    assert.equal(new Set(catalog.map(p=>p.id)).size,catalog.length,'unique IDs within each slot');
    assert(catalog.some(p=>p.cost===0));
}
assert(looks[slots.crown].some(p=>p.id==='rose'&&!p.cost));
for(const id of ['carriage','turbine']){
    assert(readFileSync('engine/frames/'+id+'.webp').includes('ALPH'));
}
const airframes=new window.IcarusAirframes();
const rig=new window.IcarusStarfighter();
for(const hull of parts.hull)for(const wing of parts.wings){
    const pilot={x:270,y:500,bank:.75,computed:{hullPlate:hull.plate,wingPlate:wing.plate}};
    assert(airframes.mount(pilot).every(Number.isFinite));
    const trail=airframes.trail(pilot,1.25);
    assert(trail.lx<pilot.x&&pilot.x<trail.rx);
    assert(Object.values(trail).every(Number.isFinite));
}
const mount=Object.freeze({id:'railgun'});
rig.fire(mount,1,{x:130,y:90},80,250);
assert.equal(rig.fired.get(mount).time,1);
assert(rig.fired.get(mount).angle>0);
const game={sky:{theme:0},enemies:[],width:480,height:800,elapsed:1};
const lighting=new window.IcarusLighting(game);
const ship={x:200,y:320,radius:17,computed:{shieldColor:'#33fbff'}};
lighting.begin();
const basic=lighting.sample(ship);
assert(basic.high>0);
lighting.impact(ship,{x:210,y:320});
lighting.begin();
assert.equal(lighting.ripple.angle,0);
assert.equal(lighting.sample(ship).first.color,ship.computed.shieldColor);
assert.equal(lighting.sample({x:0,y:0}).first.color,basic.first.color);
game.elapsed+=.8;
lighting.begin();
assert.equal(lighting.flashes.length,0);
for(let i=0;i<90;i++)lighting.flash(i*10,10,'#ffeabb');
assert(lighting.flashes.length<=24);
game.sky.reduced=true;
game.war={next:{theme:9,sunPosition:()=>({x:21,y:32})},blend:1};
lighting.begin();
assert.equal(lighting.sources.length,1);
assert.equal(lighting.sources[0].x,21);
assert(lighting.lean);
const fleet=new window.IcarusFleet(game);
const velocities=new Set();
for(const type of ['drone','raider','seeker','weaver','lancer','warden','heavy','reaper','oracle']){
    const e={x:180,y:110,type,phase:1};
    fleet.movement(e,0,false);
    for(let i=1;i<13;i++){
        e.x+=3;e.y+=1;
        fleet.movement(e,i/60,false);
    }
    const bank=fleet.movement(Object.freeze(e),12/60,false);
    assert(bank.bank<0&&bank.thrust>0&&bank.flex>0);
    velocities.add(bank.bank);
    const stopped=fleet.movement(e,13/60,false);
    assert(stopped.brake>bank.brake);
    assert.equal(fleet.movement(e,14/60,true).bank,0);
}
assert.equal(velocities.size,9,'different responses to the same flight');
const sniper={type:'lancer',x:100,y:40};
fleet.movement(sniper,0,false);
sniper.x=120;sniper.charging=.42;
assert.equal(fleet.movement(sniper,.05,false).bank,0,'aim stays centered');
console.log('Airframe inventory, lighting falloff and limits, scene transitions, flight responses and motion settings verified.');
