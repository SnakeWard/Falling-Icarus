// Run with node test-forge.mjs from the repository root. No browser or live score service.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=path=>readFileSync(path,'utf8');
const window={};
runInNewContext(read('engine/forge.js'),{window});
runInNewContext(read('vendor/catalog.js'),{window});
const script=read('falling-icarus.html').split('<script>')[1].split('</script>')[0];
const {primary,secondary,orb,Game}=runInNewContext(script+`
    registerVendor(window.icarusCatalog);
    ({primary:PRIMARY_WEAPONS,secondary:SECONDARY_WEAPONS,orb:ORB_WEAPONS,Game:FallingIcarusGame})
`,{window});
const g=Object.create(Game.prototype);
const p=g.player={x:200,y:450,computed:{},training:{},sets:new Set(),primary:{id:'gatling'}};
g.width=400;g.height=500;g.sound={cue(){},playShot(){}};
g.forge=Object.assign(Object.create(window.IcarusForge.prototype),{g,catalog:{...primary,...secondary}});
let checks=0;
const paths=new Set();
for(const catalog of [primary,secondary,orb]){
    for(const id of Object.keys(catalog)){
        const mini=catalog===orb;
        const opts=g.forge.options(id);
        assert.equal(opts.length,2,id);
        for(const [key] of opts){
            paths.add(key);
            const m=g.mastery(id,mini);
            m.level=2;m.forge=key;
            assert(!g.forge.choice(id,mini));
            m.level=3;
            assert.equal(g.forge.choice(id,mini)[0],key);
            Object.assign(g,{playerBullets:[],enemyBullets:[],missileQueue:[],beamFlashes:[],lightningArcs:[],enemies:[],boss:null});
            p.vulcan=null;
            if(primary[id])g.firePrimaryWeapon(id,3,30,false,null,mini?{x:180,y:420}:null);
            else g.fireSecondaryOrOrbWeapon(id,3,30,false,180,420,null,mini);
            if(key==='relay'||key==='bolt')continue;
            const shots=[...g.playerBullets,...g.missileQueue,...g.beamFlashes];
            assert(shots.length>0,key);
            for(const shot of shots)if('dmg' in shot)assert(Number.isFinite(shot.dmg)&&shot.dmg>0,key);
            const first=shots[0];
            if(key==='heavy')assert.equal(first.splashRadius,23);
            if(key==='breach')assert.equal(first.splashRadius,39);
            if(key==='echo'){
                first.age=.5;g.advanceRelic(first,1/60);
                assert(first.vy>0&&first.dmg===12);
            }
            if(key==='shards'){
                g.forge.impact(first,180,180,null);g.forge.impact(first,160,140,null);
                assert.equal(g.playerBullets.length,6);
            }
            if(key==='cool'){
                const mount=mini?{weaponId:id}:{id};
                g.chargePulse(mount,3);
                assert(mount.heat<.05);
            }
            checks++;
        }
    }
}
assert.equal(paths.size,30);
assert.notEqual(p.training['orb:flak'],p.training['ship:flak']);
console.log('Verified',paths.size,'paths and',checks,'projectile or beam configurations.');
