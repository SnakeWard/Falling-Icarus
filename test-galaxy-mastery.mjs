// Exercise the real game XP curve and Galactic War controller without a live map or network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
const read=f=>readFileSync(f,'utf8');
const slots=new Map();
const localStorage={getItem:key=>slots.get(key),setItem:(key,value)=>slots.set(key,value)};
const makeNode=()=>({close(){},showModal(){}});
const scope=createContext({
    window:{addEventListener(){}},document:{getElementById:makeNode,addEventListener(){}},
    navigator:{webdriver:false},location:{protocol:'file:',search:''},localStorage,URLSearchParams,clearInterval
});
for(const file of ['engine/war-rules.js','engine/galaxy.js','engine/forge.js','vendor/catalog.js']){
    runInContext(read(file),scope);
}
const game=read('falling-icarus.html').split('<script>')[1].split('</script>')[0];
const {R,Game,primary,secondary,orb,rankXP}=runInContext(game+`
    registerVendor(window.icarusCatalog);
    ({R:IcarusWarRules,Game:FallingIcarusGame,primary:PRIMARY_WEAPONS,secondary:SECONDARY_WEAPONS,orb:ORB_WEAPONS,rankXP})
`,scope);
const start=Date.UTC(2026,0,5);
const board=(ids,solo=false,time=start)=>{
    const b=R.fresh(time,solo);
    for(const id of ids)b.points[id]=R.threshold(b,R.systems[id]);
    return b;
};
const ids=[0,1,2,3,4,6,7,8,9,10,12,13,14,15,16];
for(const [n,cap] of [[0,3],[2,3],[3,4],[5,4],[6,5],[8,5],[15,5]]){
    assert.equal(R.mastery(board(ids.slice(0,n))).cap,cap);
}
for(const solo of [true,false]){
    for(const [n,capitals,cap] of [[7,[5],5],[8,[5],6],[10,[5],7],[12,[5],7],[12,[5,11],8],[15,[5,11],9]]){
        assert.equal(R.mastery(board([...ids.slice(0,n-capitals.length),...capitals],solo)).cap,cap);
    }
}
const partial=board([0,1]);partial.points[2]=199;
assert.equal(R.mastery(partial).cap,3);
function pilot(){
    const g=Object.assign(Object.create(Game.prototype),{
        elapsed:0,state:'playing',round:1,addFloatingText(){},sound:{playPowerup(){}},
        startNewRun(op){
            this.operation=op;
            this.player={modules:{},livery:{},primary:{id:'gatling'},secondary:{id:'multi_stream'},training:{}};
            this.galaxy.equip(this.player);
            this.syncTraining();
        }
    });
    g.forge=Object.assign(Object.create(scope.window.IcarusForge.prototype),{
        catalog:{...primary,...secondary},g,refresh(){}
    });
    g.galaxy=new scope.window.IcarusGalaxy(g);
    g.galaxy.chart={sync(){}};
    return g;
}
const deploy=(g,b)=>{
    const c=g.galaxy;
    c.board=b;if(b.solo)c.solo=b;
    c.prepare(R.systems.find(s=>R.open(b,s)),0);
};
const first=board([]),g=pilot();
deploy(g,first);
g.player.primary.id='flak';
g.player.secondary.id='chain_lightning';
g.player.orbs[2].weaponId='crescent';
g.galaxy.launch({isTrusted:false});
const variant=Object.keys(primary).find(id=>primary[id].base);
assert.ok(variant);
g.mastery(variant).xp=1052.75;
g.mastery('chain_lightning').xp=1143.25;
g.mastery('flak',true).xp=rankXP(3);
g.mastery('flak').xp=rankXP(3)-.1;g.syncTraining();
g.trainWeapon(primary.flak);
assert.equal(g.mastery('flak').level,3);
g.mastery('flak').forge='linger';
g.mastery('flak',true).forge='cloud';
g.galaxy.flush(true);
for(let i=0;i<12;i++)g.trainWeapon(primary.flak);
assert.equal(g.mastery('flak').xp,rankXP(3)); // No hidden XP above cap.
const retry=pilot();
deploy(retry,board([0,1,2]));
assert.equal(retry.masteryCap(),4);
assert.equal(retry.player.primary.id,'flak');
assert.equal(retry.player.primary.level,3);
assert.equal(retry.player.secondary.level,2);
assert.equal(retry.player.orbs[2].weaponId,'crescent');
assert.equal(retry.mastery('chain_lightning').xp,1143.25);
assert.equal(retry.mastery(variant).xp,1052.75);
assert.equal(retry.forge.choice('flak',false)[0],'linger');
assert.equal(retry.forge.choice('flak',true)[0],'cloud');
retry.galaxy.launch({isTrusted:false});
retry.elapsed=5;
retry.trainWeapon(orb.flak,true);
const gained=retry.mastery('flak',true).xp;
assert.ok(gained>rankXP(3));
assert.equal(retry.mastery('flak').xp,rankXP(3));
assert.equal(retry.galaxy.profile(retry.operation.slot).training['orb:flak'].xp,gained);
const solo=board([],true);
deploy(g,solo);
assert.equal(g.mastery('flak').xp,0);
g.galaxy.launch({isTrusted:true});g.trainWeapon(primary.gatling);g.galaxy.flush();
const xp=g.mastery('gatling').xp;
deploy(g,first);
assert.equal(g.mastery('gatling').xp,0);
deploy(g,solo);
assert.ok(xp>0);assert.equal(g.mastery('gatling').xp,xp);
for(const s of R.systems)solo.points[s.id]=100;
g.galaxy.renew();deploy(g,g.galaxy.solo);
assert.equal(g.mastery('gatling').xp,0);
const next=board([],false,R.ends(first));
deploy(g,next);
assert.equal(g.mastery('flak').xp,0);
assert.equal(g.mastery('flak').forge,undefined);
assert.equal(g.player.primary.id,'gatling');
g.galaxy.launch({isTrusted:false});g.trainWeapon(primary.gatling);g.galaxy.flush();
retry.galaxy.flush(true); // Late save from an old season must not overwrite the new one.
deploy(g,next);assert.ok(g.mastery('gatling').xp>0);assert.equal(g.mastery('flak').xp,0);
const slot=g.operation.slot;
localStorage.setItem(slot,JSON.stringify({cycle:next.season,loadout:{primary:'constructor'},training:{
    'ship:flak':{xp:77,level:99,forge:'linger'},'ship:pulse_laser':{xp:1e9,forge:'bad'},
    'orb:gatling':{xp:700},'ship:absent':{xp:1000},'ship:flak:extra':{xp:999}
}}));
deploy(g,next);
assert.equal(g.player.primary.id,'gatling');
assert.equal(g.mastery('flak').level,1);
assert.equal(g.mastery('flak').forge,undefined);
assert.equal(g.mastery('pulse_laser').xp,rankXP(3));
assert.equal(g.mastery('pulse_laser').forge,undefined);
assert.ok(!g.player.training['orb:gatling']&&!g.player.training['ship:absent']&&!g.player.training['ship:flak:extra']);
g.galaxy.store={setItem(){throw Error('Storage disabled')}};
g.galaxy.flush(true);deploy(g,next);
assert.equal(g.mastery('flak').xp,77);
assert.equal(g.galaxy.store,null);
g.operation=null;g.round=1;assert.equal(g.masteryCap(),3);
g.round=21;assert.equal(g.masteryCap(),9);
g.war={};assert.equal(g.masteryCap(),Infinity);
console.log('Galactic mastery passed • territory, ship and orb XP, Forge, variants, reset and isolation');
