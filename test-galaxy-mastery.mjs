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
const {R,Game,primary,secondary,orb,rankXP,modules,foundry}=runInContext(game+`
    registerVendor(window.icarusCatalog);
    ({R:IcarusWarRules,Game:FallingIcarusGame,primary:PRIMARY_WEAPONS,secondary:SECONDARY_WEAPONS,orb:ORB_WEAPONS,rankXP,modules:SHIP_MODULES,foundry:FOUNDRY})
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
            this.player={modules:{},livery:{},unlockedLivery:{paint:new Set()},primary:{id:'gatling'},secondary:{id:'multi_stream'},training:{}};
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
// Previous saves had mastery and a loadout, but no purchase records.
localStorage.setItem('icarus-war-mastery-v1-shared',JSON.stringify({
    cycle:first.season,training:{'ship:chain_lightning':{xp:7},'orb:crescent':{xp:17}},
    loadout:{primary:'flak',orbs:['multi_stream','flak','swarm']}
}));
deploy(g,first);
assert.equal(g.scrap,60);
assert.ok(g.player.unlockedPrimaries.has('swarm'));
assert.ok(g.player.unlockedSecondaries.has('chain_lightning'));
assert.ok(g.player.unlockedPrimaries.has('crescent'));
assert.equal(g.designLock(primary.crescent),'');
assert.equal(g.player.primary.id,'flak');
assert.equal(g.mastery('crescent',true).xp,17);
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

slots.clear();
const openHangar=b=>{
    const game=pilot();
    deploy(game,b);
    game.state='hangar';
    game.showToast=()=>{};
    return game;
};
const launch=game=>{
    game.state='playing';
    game.galaxy.launch({isTrusted:false});
};
const design=id=>foundry.find(d=>d.id===id);
const systems=n=>board(ids.slice(0,n));
const initial=openHangar(first);
assert.equal(initial.scrap,60);
assert.equal(initial.player.orbs.length,3);
assert.ok(initial.player.orbs.every(o=>initial.player.unlockedSecondaries.has(o.weaponId)));
assert.ok(!initial.player.unlockedPrimaries.has('flak'));
assert.ok(!initial.player.unlockedSecondaries.has('chain_lightning'));
assert.ok(!initial.buyItem(design('reaper'),initial.player.unlockedPrimaries));
assert.equal(initial.scrap,60);
assert.ok(initial.buyItem(primary.flak,initial.player.unlockedPrimaries));
assert.ok(initial.buyItem(orb.flak,initial.player.unlockedPrimaries));
assert.equal(initial.scrap,15);
assert.ok(!initial.buyItem(secondary.chain_lightning,initial.player.unlockedSecondaries));
const flight=openHangar(first); // Leave the hangar before launching.
assert.equal(flight.scrap,15);
assert.ok(flight.player.unlockedPrimaries.has('flak'));
launch(flight);
flight.scrap+=53;
flight.director={task:{done:true}};
flight.galaxy.flush(true);
assert.equal(flight.galaxy.balance(first),15);
assert.equal(flight.galaxy.settle(false).kept,26);
assert.equal(flight.galaxy.settle(false).kept,26);
assert.equal(flight.galaxy.balance(first),41);
const win=openHangar(first);
const scars=win.galaxy.battlefield(win.operation);
assert.equal(scars.sorties,1);
assert.equal(scars.losses,1);
assert.ok(scars.breach);
assert.match(win.galaxy.history(first,win.operation.system),/Fortified patrols/);
const freshSolo=openHangar(board([],true));
assert.equal(freshSolo.galaxy.battlefield(freshSolo.operation).sorties,0);
assert.ok(win.buyItem(design('pilgrim'),win.player.unlockedModules.hull));
win.player.modules.hull='pilgrim';
win.player.primary.id='flak';
win.player.orbs[0].weaponId='flak';
launch(win);
win.scrap+=117;
assert.equal(win.galaxy.settle(true).kept,117);
assert.equal(win.galaxy.balance(first),128);
const after=openHangar(first);
assert.equal(after.galaxy.battlefield(after.operation).sorties,2);
assert.equal(after.galaxy.battlefield(after.operation).losses,0);
assert.ok(after.galaxy.battlefield(after.operation).breach);
assert.equal(after.player.modules.hull,'pilgrim');
assert.equal(after.player.primary.id,'flak');
assert.equal(after.player.orbs[0].weaponId,'flak');
assert.equal(after.scrap,128);
launch(after);
assert.equal(after.galaxy.settle(false).kept,0);
assert.equal(after.galaxy.balance(first),128);
// Overlapping flights credit only their own haul, without undoing a purchase.
const concurrent=openHangar(first),buyer=openHangar(first),other=openHangar(first);
launch(concurrent);
assert.ok(buyer.buyItem(secondary.chain_lightning,buyer.player.unlockedSecondaries));
assert.ok(other.buyItem(secondary.chain_lightning,other.player.unlockedSecondaries));
concurrent.scrap+=12;
concurrent.galaxy.flush(true);
concurrent.galaxy.settle(true);
assert.equal(concurrent.galaxy.balance(first),100);
assert.ok(openHangar(first).player.unlockedSecondaries.has('chain_lightning'));
assert.equal(openHangar(board([],true)).scrap,60);
for(const [n,item] of [[3,modules.ai.find(m=>m.id==='ophanim')],[3,modules.thruster.find(m=>m.id==='grav_stab')],
    [6,design('covenant_ward')],[6,modules.hull.find(m=>m.id==='basilica')],[6,orb.swarm],
    [10,primary.crescent],[10,design('guidance_core')],[15,design('redshift')]]){
    assert.equal(openHangar(systems(n-1)).designLock(item),n+' SYSTEMS');
    assert.equal(openHangar(systems(n)).designLock(item),'');
}
for(const [capital,gear] of [[5,['vesper_arc','vesper_plumes']],[11,['reaper','cathedral_hull']],[17,['abyssal','choir_engine']]]){
    const secured=openHangar(board([...ids.slice(0,9),capital]));
    const elsewhere=openHangar(board([...ids.slice(0,9),(capital+6)%18]));
    for(const id of gear){
        assert.equal(elsewhere.designLock(design(id)),R.systems[capital].name.toUpperCase());
        assert.ok(!elsewhere.foundryPool().includes(design(id)));
        assert.ok(secured.foundryPool().includes(design(id)));
        assert.equal(secured.designLock(design(id)),'');
    }
}
const lastFront=openHangar(board([...ids.slice(0,14),5,11,17]));
for(const item of foundry)assert.equal(lastFront.designLock(item),'',item.name);
for(const id of ['omega_lance','judgment']){
    assert.equal(openHangar(board([...ids,5])).designLock(design(id)),'2 CAPITALS');
    assert.equal(openHangar(board([...ids.slice(0,6),5,11])).designLock(design(id)),'');
}
const stale=openHangar(first);launch(stale);
const reset=openHangar(next);
assert.equal(reset.scrap,60);
assert.equal(reset.galaxy.battlefield(reset.operation).sorties,0);
assert.ok(!reset.player.unlockedModules.hull.has('pilgrim')&&!reset.player.unlockedPrimaries.has('flak'));
stale.scrap+=500;stale.galaxy.settle(true);assert.equal(openHangar(next).scrap,60);
const personal=openHangar(board([],true));
assert.ok(personal.buyItem(primary.flak,personal.player.unlockedPrimaries));
launch(personal);personal.scrap+=74;personal.galaxy.settle(true);
assert.equal(personal.galaxy.balance(personal.galaxy.solo),89);
personal.galaxy.solo.points.fill(100);personal.galaxy.renew();
const restarted=openHangar(personal.galaxy.solo);
assert.equal(restarted.scrap,60);
assert.equal(restarted.galaxy.battlefield(restarted.operation).sorties,0);
assert.ok(!restarted.player.unlockedPrimaries.has('flak'));
console.log('Galactic economy passed • migration, gates, purchasing, settlement, storage and resets');
