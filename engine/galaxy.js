(() => {
const R=globalThis.IcarusWarRules;
const soloKey='icarus-solo-map-v1',medalKey='icarus-war-medals-v1';
const byId=id=>document.getElementById(id);
const trainingSlot=solo=>'icarus-war-mastery-v1-'+(solo?'solo':'shared');
const weapon=(catalog,id)=>typeof id==='string'&&Object.hasOwn(catalog,id);
const cycleOf=board=>board.solo?(board.cycle||0):board.season;
const startingScrap=60;
const starterOrbs=['multi_stream','micro_spread','mini_homing'];
// The same item ID buys the ship and orb mounts. Their XP still advances independently.
const isWeapon=id=>weapon(PRIMARY_WEAPONS,id)||weapon(SECONDARY_WEAPONS,id);
function bankFor(record){
    const bank=record?.economy;
    const balance=Number.isSafeInteger(bank?.balance)&&bank.balance>=0?bank.balance:startingScrap;
    const ids=new Set(Array.isArray(bank?.owned)?bank.owned.filter(id=>typeof id==='string'):[]);
    if(record&&!bank){
        // Pilots who flew before the economy keep their trained weapons and deployed kit.
        const kit=record.loadout;
        for(const id of [kit?.primary,kit?.secondary,...(Array.isArray(kit?.orbs)?kit.orbs:[])]){
            if(isWeapon(id))ids.add(id);
        }
        for(const [key,m] of Object.entries(record.training||{})){
            const [mount,id,extra]=key.split(':');
            if(extra!==undefined||!Number.isFinite(m?.xp)||m.xp<=0)continue;
            if(mount==='ship'?isWeapon(id):mount==='orb'&&weapon(ORB_WEAPONS,id))ids.add(id);
        }
    }
    return {balance,owned:[...ids]};
}
// Technology opens for purchase as the fleet advances. Capital spoils follow their own front.
const gates=[
    {total:3,name:'Advanced drives & targeting',ids:['grav_stab','solar_pulse_jet','comet','magnet_scav','weakpoint_ai','ophanim']},
    {total:6,name:'Armor, shields & Archangel Swarm',ids:['swarm','valkyrie_gunship','phoenix_frame','basilica','phase_capacitor','reflector_grid','nimbus','hardpoint_pylons','solar_sails','sixfold']},
    {total:10,name:'Reactors & exotic weapons',ids:['cryo_conduit','singularity_cell','choir','crescent','cherub']},
    {capitals:2,name:'Divine & Relic designs'},
    {total:15,name:'Experimental Redshift Drive'},
    {capital:5,name:'Vesper Arc & Vesper Pinions',ids:['vesper_arc','vesper_plumes']},
    {capital:11,name:'Reaper Cannon & Cathedral Hull',ids:['reaper','cathedral_hull']},
    {capital:17,name:'Abyssal Reactor & Choir Resonator',ids:['abyssal','choir_engine']}
];
function gateFor(item){
    const specific=gates.find(g=>g.ids?.includes(item.id));
    if(specific)return specific;
    if(item.rarity==='Transcendent')return gates.find(g=>g.total===15);
    if(['Divine','Relic'].includes(item.rarity))return gates.find(g=>g.capitals===2);
    if(!item.rarity||item.round<=1)return;
    const total=item.slot==='ai'||item.slot==='thruster'?3:item.slot==='core'?10:6;
    return gates.find(g=>g.total===total);
}
function gateLabel(gate){
    return gate.capital?R.systems[gate.capital].name:gate.capitals?gate.capitals+' capitals':gate.total+' systems';
}
function available(gate,board,limit){
    return gate.capital?R.held(board,R.systems[gate.capital]):
        gate.capitals?limit.capitals>=gate.capitals:limit.total>=gate.total;
}
function validTraining(raw,forge,cap){
    const training={};
    for(const [key,value] of Object.entries(raw||{})){
        const [mount,id]=key.split(':');
        if(key!==mount+':'+id||!Number.isFinite(value?.xp)||value.xp<=0)continue;
        if(mount!=='ship'&&mount!=='orb')continue;
        if(!weapon(mount==='orb'?ORB_WEAPONS:MILESTONES,id))continue;
        const xp=Math.min(value.xp,rankXP(cap));
        // Derive the rank from XP and the current territory instead of trusting saved levels.
        let level=1;
        while(level<cap&&xp>=rankXP(level+1))level++;
        const entry=training[key]={xp,level};
        if(xp>=rankXP(3)&&forge?.options(id)?.some(path=>path[0]===value.forge))entry.forge=value.forge;
    }
    return training;
}
window.IcarusGalaxy=class {
    constructor(game){
        this.g=game;
        this.dialog=byId('galactic-map');
        this.dialog.oncancel=e=>{e.preventDefault();this.close()};
        this.testing=navigator.webdriver||['test','aiTest','playtest'].some(k=>new URLSearchParams(location.search).has(k));
        this.local=location.protocol==='file:'||this.testing;
        if(!this.testing)try{this.store=localStorage}catch{}
        this.profiles={};
        window.addEventListener('pagehide',()=>this.flush());
        document.addEventListener('visibilitychange',()=>{if(document.hidden)this.flush()});
        const board=this.read(soloKey);
        this.solo=board?.solo&&R.valid(board)?board:R.fresh(Date.now(),true);
        const record=this.read(medalKey);
        this.record={mask:Number(record?.mask)||0,capital:!!record?.capital};
        this.board=this.solo;this.notice='';this.busy=false;this.selected=6;
        byId('open-galaxy').onclick=()=>this.open();
        this.visit=0;
        this.dialog.onclose=()=>{if(!this.dialog.open)clearInterval(this.poll)};
    }
    read(key){try{return JSON.parse(this.store?.getItem(key))}catch{return null}}
    save(key,data){try{this.store?.setItem(key,JSON.stringify(data))}catch{this.store=null}}
    // Personal gear, scrap and training share a season. Solo maps have a separate reset counter.
    profile(slot){
        return this.read(slot)||this.profiles[slot];
    }
    // Personal battlefield history follows the same lifetime as the pilot's
    // training profile. Territory and shared victory credit stay server-owned.
    battlefield(op){
        const record=this.profile(op.slot);
        const site=record?.cycle===op.cycle?record.fields?.[op.system.id]:null;
        const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,9999):0;
        return {sorties:count(site?.sorties),losses:count(site?.losses),breach:site?.breach===true};
    }
    history(board,system){
        const site=this.battlefield({slot:trainingSlot(board.solo),cycle:cycleOf(board),system});
        const list=[];
        if(site.sorties)list.push(site.sorties+' prior '+(site.sorties===1?'sortie':'sorties'));
        if(site.losses)list.push('Fortified patrols');
        if(site.breach)list.push('Supply network damaged');
        if(R.supply(board,system))list.push('Allied escort');
        return list.join(' · ');
    }
    masteryRows(board){
        const record=this.profile(trainingSlot(board.solo));
        if(record?.cycle!==cycleOf(board))return [];
        const {cap}=R.mastery(board);
        const trained=validTraining(record.training,this.g.forge,cap);
        return Object.entries(trained).map(([key,m])=>{
            const [mount,id]=key.split(':');
            const cfg=mount==='orb'?ORB_WEAPONS[id]:PRIMARY_WEAPONS[id]||SECONDARY_WEAPONS[id];
            const path=this.g.forge?.options(id)?.find(path=>path[0]===m.forge);
            const rank=rankXP(m.level),cost=rankXP(m.level+1)-rank;
            return {name:(mount==='orb'?'Orb':'Ship')+' · '+cfg.name,level:m.level,
                path:path?.[1],xp:m.xp,progress:m.level===cap?1:(m.xp-rank)/cost,
                remaining:m.level===cap?0:Math.ceil(rank+cost-m.xp)};
        }).sort((a,b)=>b.xp-a.xp);
    }
    balance(board){
        const record=this.profile(trainingSlot(board.solo));
        return bankFor(record?.cycle===cycleOf(board)?record:null).balance;
    }
    technologies(board){
        const limit=R.mastery(board);
        return gates.map(gate=>({name:gate.name,goal:gateLabel(gate),ready:available(gate,board,limit)}));
    }
    lock(item){
        if(!item?.cost)return '';
        const gate=gateFor(item);
        if(!gate)return '';
        const {operation:op,player:p}=this.g;
        const owned=item.slot==='paint'?p.unlockedLivery.paint.has(item.id):op.economy.owned.includes(item.id);
        return owned||op.technology.has(gate)?'':gateLabel(gate).toUpperCase();
    }
    flush(force=false,economy=null){
        const {operation:op,player:p}=this.g;
        if(!op||!op.slot||!p||(!force&&!op.dirty))return;
        const previous=this.profile(op.slot);
        if(previous?.cycle>op.cycle)return; // A later season or solo campaign is already active.
        const current=previous?.cycle===op.cycle?previous:null;
        // Merge from storage to preserve the best progress and the first Forge choice across tabs.
        const training={};
        const prior=validTraining(current?.training,this.g.forge,R.gates.at(-1).cap);
        for(const [key,m] of Object.entries(prior))training[key]={xp:m.xp,forge:m.forge};
        for(const [key,m] of Object.entries(p.training)){
            if(m.xp>0)training[key]={xp:Math.max(m.xp,prior[key]?.xp||0),forge:prior[key]?.forge||m.forge};
        }
        const fields={...current?.fields};
        if(op.fieldResult)fields[op.system.id]=op.fieldResult;
        const record={cycle:op.cycle,training,loadout:op.loadout,economy:economy||current?.economy||op.economy,fields};
        this.profiles[op.slot]=record;
        this.save(op.slot,record);
        op.dirty=false;op.lastSave=this.g.elapsed;
    }
    train(promoted){
        const op=this.g.operation;
        op.dirty=true;
        if(promoted||this.g.elapsed-op.lastSave>=4)this.flush();
    }
    medals(){
        return [this.record.mask&&'First Light',this.record.capital&&'Starbreaker',this.record.mask===7&&'Trinity'].filter(Boolean);
    }
    status(){
        return this.board.solo?(this.store?'Solo map • Saved on this device':'Solo map • Session only'):
            'Season '+this.board.season+' • '+['Solar Synod','Iron Sepulchre','Veil Choir'][R.weekly(Date.now())]+' offensive';
    }
    scene(s){return sector(1,s.theme).name}
    rule(s){return this.g.terrain.describe(s)}
    def(s){return getMegaBoss(s.bossId)||BOSS_ARCHETYPES.find(b=>b.id===s.bossId)}
    async request(body){
        const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);
        try{
            const res=await fetch('/api/galaxy',{signal:ctrl.signal,cache:'no-store',
                ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
            const value=await res.json();
            if(!res.ok||!R.valid(value.board)||value.board.solo){
                const err=Error(value.error||'War service offline');
                err.status=res.status;throw err;
            }
            return value;
        }finally{clearTimeout(timer)}
    }
    close(){
        clearInterval(this.poll);
        this.visit++;
        this.dialog.close();
    }
    async refresh(){
        if(this.busy||this.local||!this.dialog.open)return;
        const before=this.board,visit=this.visit;
        try{
            const {board}=await this.request();
            if(!this.dialog.open||this.busy||this.board!==before||visit!==this.visit)return;
            if(this.notice.startsWith('Connection interrupted'))this.notice='';
            this.board=board;
            this.chart.sync(board,null,true);
        }catch{
            if(this.dialog.open&&!this.busy&&visit===this.visit){
                this.notice='Connection interrupted • Waiting for an update';
                this.chart.sync(this.board,null,true);
            }
        }
    }
    async open(message=''){
        if(this.dialog.open)return;
        this.flush();
        this.chart??=new window.IcarusStarChart(this,byId('stellar-root'));
        this.notice=message;this.busy=!this.local;
        this.dialog.showModal();
        this.chart.sync(this.board,this.selected);
        if(this.local)return;
        const visit=++this.visit;
        let online=true;
        try{
            const {board}=await this.request();
            if(visit!==this.visit||!this.dialog.open)return;
            this.board=board;
        }catch{
            if(visit!==this.visit||!this.dialog.open)return;
            this.board=this.solo;online=false;
            this.notice='Offline • Separate solo campaign. Return and reopen to reconnect.';
        }
        this.busy=false;
        this.chart.sync(this.board,null,true);
        if(online)this.poll=setInterval(()=>this.refresh(),25000);
    }
    renew(){
        if(this.board.solo&&R.complete(this.board)){
            const cycle=(this.solo.cycle||0)+1;
            this.board=this.solo={...R.fresh(Date.now(),true),cycle};
            this.save(soloKey,this.solo);
            const slot=trainingSlot(true);
            this.profiles[slot]={cycle,training:{}};
            this.save(slot,this.profiles[slot]);
            this.notice='';this.selected=6;this.chart.sync(this.board,6);
        }
    }
    prepare(s,mission){
        if(this.busy||!R.open(this.board,s))return;
        this.selected=s.id;
        this.close();
        this.g.startNewRun({system:s,mission,solo:this.board.solo,season:this.board.season,
            limit:R.mastery(this.board),cycle:cycleOf(this.board),
            supply:R.supply(this.board,s),mega:getMegaBoss(s.bossId)});
    }
    rung(r){
        const op=this.g.operation;if(!op)return r;
        const boss=this.def(op.system),profile=R.missions[op.mission];
        const base=op.mega?boss.baseHp:Math.round(boss.baseHp*(1+(r.round-1)*.42));
        // Severing both supply lines weakens a capital's hull.
        const siege=op.system.capital?(op.supply===2 ? .65 : .8):1;
        return {...r,boss,galactic:true,bossHp:Math.round(base*profile.hp*siege),
            hpScale:r.hpScale*profile.hp,fireScale:r.fireScale*(op.mission===1?1.2:1)};
    }
    equip(p){
        const op=this.g.operation;
        op.slot=trainingSlot(op.solo);
        const previous=this.profile(op.slot);
        const saved=previous?.cycle===op.cycle?previous:null;
        p.training=validTraining(saved?.training,this.g.forge,op.limit.cap);
        op.loadout=saved?.loadout;
        // Keep the briefing's front and season even if a later map visit falls back to solo.
        op.technology=new Set(gates.filter(gate=>available(gate,this.board,op.limit)));
        op.economy=bankFor(saved);
        this.g.scrap=op.economy.balance;
        const owned=new Set(op.economy.owned);
        const inventory=items=>new Set(items.filter(it=>!it.cost||owned.has(it.id)).map(it=>it.id));
        p.unlockedPrimaries=inventory(Object.values(PRIMARY_WEAPONS));
        p.unlockedSecondaries=inventory(Object.values(SECONDARY_WEAPONS));
        p.unlockedModules={};
        for(const [slot,items] of Object.entries(SHIP_MODULES)){
            const set=p.unlockedModules[slot]=inventory(items);
            const id=op.loadout?.modules?.[slot];
            if(set.has(id))p.modules[slot]=id;
        }
        if(p.unlockedPrimaries.has(op.loadout?.primary))p.primary.id=op.loadout.primary;
        if(p.unlockedSecondaries.has(op.loadout?.secondary))p.secondary.id=op.loadout.secondary;
        p.orbs=starterOrbs.map((fallback,i)=>{
            const id=op.loadout?.orbs?.[i];
            const unlocked=p.unlockedPrimaries.has(id)||p.unlockedSecondaries.has(id);
            return {weaponId:unlocked&&weapon(ORB_WEAPONS,id)?id:fallback,cooldown:i*.18};
        });
        if(!saved?.economy)this.flush(true);
    }
    // Read the latest balance before every transaction, including purchases in a second tab.
    currentBank(){
        const op=this.g.operation,record=this.profile(op.slot);
        if(record?.cycle>op.cycle)return null;
        return record?.cycle===op.cycle?bankFor(record):op.economy;
    }
    spend(cost,item){
        const g=this.g,op=g.operation;
        if(g.state!=='hangar'||this.lock(item))return false;
        const bank=this.currentBank();
        if(!bank){g.showToast('War ended. Reopen the map.');return false}
        // Cosmetics have their own permanent inventory. Repairs have no inventory entry.
        const id=item?.id;
        if(!id||!bank.owned.includes(id)){
            if(bank.balance<cost){
                g.scrap=bank.balance;
                g.showToast('Need '+cost+' Solar Scrap.');
                return false;
            }
            bank.balance-=cost;
            if(id)bank.owned.push(id);
        }
        op.economy=bank;
        g.scrap=bank.balance;
        this.flush(true,bank);
        return true;
    }
    salvage(){
        const g=this.g,op=g.operation;
        if(op?.receipt)return op.receipt.earned;
        return op?.launchBalance==null?0:Math.max(0,Math.floor(g.scrap-op.launchBalance));
    }
    settle(won){
        const g=this.g,op=g.operation;
        if(!op||op.launchBalance==null)return;
        if(op.receipt)return op.receipt;
        const bank=this.currentBank(),earned=this.salvage();
        const kept=bank?(won?earned:Math.floor(earned/2)):0;
        op.receipt={earned,kept};
        const prior=this.battlefield(op);
        op.fieldResult={sorties:prior.sorties+1,losses:won?0:prior.losses+1,
            breach:prior.breach||!!g.director?.task?.done};
        if(bank){
            bank.balance+=kept;
            g.scrap=bank.balance;
            op.economy=bank;
            this.flush(true,bank);
            delete op.fieldResult;
        }
        return op.receipt;
    }
    launch(event){
        const g=this.g,op=g.operation;
        const p=g.player;
        op.launchBalance=g.scrap;
        op.loadout={primary:p.primary.id,secondary:p.secondary.id,orbs:p.orbs.map(o=>o.weaponId),modules:{...p.modules}};
        this.flush(true);
        if(op.solo)return;
        if(!event.isTrusted){op.flight=Promise.resolve(null);return}
        op.flight=this.request({action:'launch',system:op.system.id,mission:op.mission,
            tier:g.difficulty.name,season:op.season}).then(({token,board})=>{
                // Other pilots may have liberated a new sector while this hangar was open.
                if(g.operation===op&&board.season===op.season){
                    const limit=R.mastery(board);
                    if(limit.cap>op.limit.cap)g.showToast('Weapon mastery • Level '+limit.cap+' unlocked');
                    op.limit=limit;
                }
                return token;
            }).catch(()=>{
                if(g.operation===op)g.showToast('No shared ticket • Local practice flight');
                return null;
            });
    }
    async victory(){
        const g=this.g,op=g.operation,s=op.system;
        const {kept}=this.settle(true);
        const points=g.score.toLocaleString();
        let notice=s.name+' • '+points+' pts • +'+kept+' scrap banked';
        this.record.mask|=1<<s.h;
        if(s.capital)this.record.capital=true;
        this.save(medalKey,this.record);
        if(op.solo){
            R.apply(this.solo,s.id,100,Date.now());this.save(soloKey,this.solo);
            this.board=this.solo;
            // Keep an offline flight on its own chart even if the server has returned.
            const cap=R.mastery(this.board).cap;
            this.notice=notice+' • System liberated'+(cap>op.limit.cap?' • Lv '+cap+' unlocked':'');
            this.busy=false;
            this.dialog.showModal();
            this.chart.sync(this.board,s.id);
            return;
        }
        const visit=++this.visit;
        this.busy=true;
        this.dialog.showModal();
        this.chart.sync(this.board,s.id);
        const token=await op.flight;
        let receipt;
        // A lost response may already have been committed. Retry the same receipt once.
        if(token){
            for(let i=0;i<2;i++){
                try{
                    receipt=await this.request({action:'victory',token});
                    break;
                }catch(err){
                    if(err.status<500)break;
                }
            }
            if(receipt){
                const n=receipt.credited;
                notice+=n?' • +'+n+(s.capital?' siege damage':' influence'):' • Fleet already secured this front';
            }else notice+=' • Shared credit unconfirmed';
        }else notice+=' • Practice only';
        g.hall.refreshPlays();
        if(visit!==this.visit||g.operation!==op||!this.dialog.open)return;
        if(receipt){
            this.board=receipt.board;
            const cap=R.mastery(this.board).cap;
            if(cap>op.limit.cap)notice+=' • Lv '+cap+' unlocked';
        }
        this.notice=notice;
        this.busy=false;
        this.chart.sync(this.board,null,true);
        this.poll=setInterval(()=>this.refresh(),25000);
        if(!receipt)this.refresh();
    }
};
})();
