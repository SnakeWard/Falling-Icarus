import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const bar={append(){}},window={addEventListener(){}};
const document={getElementById:()=>bar,createElement:()=>({style:{setProperty(){}},setAttribute(){}})};
runInNewContext(readFileSync('engine/systems.js','utf8'),{window,document,Path2D:class {}});
const ship=()=>({x:160,y:130,maxHp:10000,hp:10000,radius:42,mega:true});
const g={state:'playing',boss:ship(),difficulty:{bossDamageTaken:.5},width:320,
    showToast(){},spawnBurst(){},spawnShockwave(){},addFloatingText(){},sound:{playExplosion(){}}};
const systems=new window.IcarusSystems(g);
const b=g.boss;
systems.attach(b);
assert.equal(b.systems.length,4);
for(const n of b.systems){
    assert.ok(n.y>b.y);
    assert.ok(systems.choose(n.index));
    assert.equal(systems.focus(b,100,300),n);
    systems.hit(n,100);assert.equal(n.hp,n.maxHp-50);
    systems.hit(n,1e6);assert.ok(n.dead&&b.disabledSystems[n.part.id]);
    assert.equal(b.priority,null);
}
assert.equal(b.hp,b.maxHp);
const a=ship(),m=ship();
g.boss={group:true,mega:true,hardpoints:[a,m]};
a.capital=m.capital=true;m.wardActive=true;
systems.attach(a);systems.attach(m);
const shield=m.systems[1];
systems.hit(shield,1e6);assert.equal(shield.hp,shield.maxHp);
assert.deepEqual([...systems.available(g.boss,1)],[a.systems[1]]);
a.dead=true;m.wardActive=false;systems.place(m,.016);
assert.equal(systems.available(g.boss,1)[0],shield);
systems.hit(shield,1e6);assert.ok(shield.dead);
console.log('Target selection, damage isolation and guardian interlock verified.');
