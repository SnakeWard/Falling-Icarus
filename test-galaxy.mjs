import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { galaxy } from './galaxy-service.mjs';

const R=globalThis.IcarusWarRules;
const day=86400000, t=Date.UTC(2025,0,6,12);
const s=R.systems;
const solo=R.fresh(t,true);
assert.deepEqual(s.filter(x=>R.open(solo,x)).map(x=>x.id),[0,6,12]);
assert.equal(R.apply(solo,5,100,t),0);
for(const x of s){
    if(x.k===4){
        assert.equal(R.supply(solo,s[x.id+1]),1);
        assert.ok(R.open(solo,s[x.id+1]));
    }
    if(x.capital)assert.equal(R.supply(solo,x),2);
    assert.equal(R.apply(solo,x.id,100,t),100);
    assert.equal(R.apply(solo,x.id,100,t),0);
}
assert.ok(R.complete(R.advance(solo,t+90*day)));
const db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE counters(id INTEGER PRIMARY KEY,total INTEGER);INSERT INTO counters VALUES(1,0);');
const sql={exec(q,...args){
    if(!args.length&&!q.trim().startsWith('SELECT'))return db.exec(q);
    const rows=db.prepare(q).all(...args);return {toArray:()=>rows};
}};
const read=now=>galaxy(sql,'read',{},now).board;
const base={mission:0,system:0,tier:'Guardian',season:read(t).season};
const launch=(fields={},now=t)=>galaxy(sql,'launch',{...base,...fields},now);
const win=(token,now=t+60000)=>galaxy(sql,'victory',{token},now);
for(const fields of [{mission:-1},{system:18},{system:'1'},{system:3},{system:5},{tier:'Easy'},{season:1}])
    assert.ok(launch(fields).error);
const first=launch().token, second=launch().token,late=launch().token;
assert.ok(win(first,t+100).error);
assert.equal(win(first).credited,100);
assert.equal(win(first).board.wins,1);
assert.equal(win(second).board.points[0],200);
assert.equal(win(late).credited,0);
assert.ok(launch().error);
assert.equal(win(launch({system:1,mission:1}).token).credited,120);
assert.equal(win(launch({system:2,mission:2}).token).credited,135);
assert.equal(win(launch({system:6,tier:'Mortal'}).token).credited,80);
assert.ok(win(launch({system:12}).token,t+7200001).error);
assert.equal(db.prepare('SELECT total FROM counters').get().total,7);
assert.deepEqual(read(t+day).points.slice(0,3),[200,120,115]);
assert.equal(read(t+day).points[2],115);
assert.equal(read(t+7*day).points[6],60);
const end=R.ends(read(t+7*day));
const old=launch({system:6},end-80000);
assert.ok(win(old.token,end+10).error);
assert.equal(read(end).season,1);
assert.equal(read(end).wins,0);
assert.ok(read(end).history[0].text.includes('1 of 18 systems liberated'));
const siege=R.fresh(t);
for(const id of [0,1,3])assert.equal(R.apply(siege,id,220,t),200);
assert.equal(R.apply(siege,5,330,t),330);
assert.equal(R.held(siege,s[5]),false);
assert.equal(R.apply(siege,5,200,t),170);
assert.equal(R.held(siege,s[5]),true);
db.close();
console.log('Galactic War passed • routes, sieges, counterattacks, seasons, play counts and one-use credit');
