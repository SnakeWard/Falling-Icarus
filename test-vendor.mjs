import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=file=>readFileSync(file,'utf8');
const game=read('falling-icarus.html').split('<script>')[1].split('</script>')[0];
const packs=readdirSync('vendor').filter(n=>n.endsWith('.json')).sort().map(name=>{
    const pack=JSON.parse(read('vendor/'+name));
    assert.equal(pack.version,1);
    return {name,items:pack.items,sets:pack.sets||[]};
});
const window={};
runInNewContext(read('vendor/catalog.js'),{window});
assert.equal(JSON.stringify(window.icarusCatalog),JSON.stringify(packs),'Run node build-vendor.mjs to refresh the local catalog');
const warnings=[];
const api=runInNewContext(game+';({registerVendor,registerSets,rollStock,activeSets,FOUNDRY_SETS,FOUNDRY,PRIMARY_WEAPONS,SECONDARY_WEAPONS,ORB_WEAPONS,MILESTONES,SHIP_MODULES,LIVERY})',
    {window,console:{warn:(...args)=>warnings.push(args.join(' '))}});
api.registerVendor(undefined);
assert.equal(api.FOUNDRY.length,0);
api.registerVendor(packs);
api.registerSets(packs);
assert.equal(api.FOUNDRY_SETS.length,packs.flatMap(p=>p.sets).length);
for(const family of api.FOUNDRY_SETS){
    const p={modules:{...family.parts},primary:{id:family.parts.primary},secondary:{id:family.parts.secondary}};
    assert(api.activeSets(p).has(family.id));
    const key=Object.keys(family.parts)[0];
    if(key==='primary'||key==='secondary')p[key].id=null;else p.modules[key]=null;
    assert(!api.activeSets(p).has(family.id));
}
for(let seed=0;seed<50;seed++){
    let prior=[];
    for(const r of [1,2,5,6,11,16,21,26,31,36,41]){
        const pool=api.FOUNDRY.filter(it=>it.round<=r);
        const roll=api.rollStock(pool,String(seed),r,0,prior);
        const {stock}=roll;
        assert.deepEqual(stock,api.rollStock(pool,String(seed),r,0,prior).stock);
        assert.equal(new Set(stock).size,Math.min(pool.length,r>1&&(r-1)%5===0?6:4));
        assert(stock.every(id=>pool.some(it=>it.id===id)));
        const minimum={16:'Divine',21:'Transcendent',41:'Relic'}[r]||'Exalted';
        const tiers=['Standard','Sanctified','Blessed','Exalted','Divine','Transcendent','Relic'];
        const rare=pool.filter(it=>tiers.indexOf(it.rarity)>=tiers.indexOf(minimum));
        if(roll.mega&&rare.length)assert(rare.some(it=>stock.includes(it.id)));
        if(pool.length>stock.length)assert(api.rollStock(pool,String(seed),r,1,stock).stock.some(id=>!stock.includes(id)));
        prior=stock;
    }
}
console.log('Verified set activation and 550 seeded stock rotations.');
assert.deepEqual(warnings,[]);
assert.equal(api.FOUNDRY.length,packs.flatMap(p=>p.items).length);
for(const it of api.FOUNDRY){
    if(it.short){
        const list=it.slot==='primary'?api.PRIMARY_WEAPONS:api.SECONDARY_WEAPONS;
        assert.equal(list[it.id],it);
        assert.equal(api.MILESTONES[it.id],api.MILESTONES[it.base]);
        assert.equal(!!api.ORB_WEAPONS[it.id],!!api.ORB_WEAPONS[it.base]);
    }else if(it.slot==='paint')assert(api.LIVERY.paints.includes(it));
    else assert(api.SHIP_MODULES[it.slot].includes(it));
}
const count=api.FOUNDRY.length;
const example={id:'test_mortar',name:'Test',short:'TEST',slot:'primary',base:'flak',color:'#ff8800',cost:22,desc:'Test barrel',baseCooldown:1,baseDamage:40};
api.registerVendor([{name:'test',items:[null,{...example,id:'gatling'},{...example,base:'unknown'},{...example,name:'<i>'},{...example,baseCooldown:0},example,example]}]);
assert.equal(api.FOUNDRY.length,count+1);
assert.equal(warnings.length,6);
assert.equal(api.ORB_WEAPONS.test_mortar.base,'flak');
console.log('Verified',count,'designs, fallback, duplicate and invalid item handling.');
