(() => {
const R=globalThis.IcarusWarRules;
const soloKey='icarus-solo-map-v1',medalKey='icarus-war-medals-v1';
const byId=id=>document.getElementById(id);
const trainingSlot=solo=>'icarus-war-mastery-v1-'+(solo?'solo':'shared');
const weapon=(catalog,id)=>typeof id==='string'&&Object.hasOwn(catalog,id);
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
    // Personal training stays in the browser. Solo campaigns have their own reset counter.
    profile(slot){
        return this.read(slot)||this.profiles[slot];
    }
    masteryRows(board){
        const record=this.profile(trainingSlot(board.solo));
        if(record?.cycle!==(board.solo?(board.cycle||0):board.season))return [];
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
    flush(force=false){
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
        const record={cycle:op.cycle,training,loadout:op.loadout};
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
            limit:R.mastery(this.board),cycle:this.board.solo?(this.board.cycle||0):this.board.season,
            supply:R.supply(this.board,s),mega:getMegaBoss(s.bossId)});
    }
    rung(r){
        const op=this.g.operation;if(!op)return r;
        const boss=this.def(op.system),profile=R.missions[op.mission];
        const base=op.mega?boss.baseHp:Math.round(boss.baseHp*(1+(r.round-1)*.42));
        // Keep both capital approaches viable for a single-sortie loadout.
        const siege=op.system.capital?(op.supply===2 ? .65 : .8):1;
        return {...r,boss,galactic:true,bossHp:Math.round(base*profile.hp*siege),
            hpScale:r.hpScale*profile.hp,fireScale:r.fireScale*(op.mission===1?1.2:1)};
    }
    equip(p){
        p.unlockedPrimaries=new Set(Object.keys(PRIMARY_WEAPONS));
        p.unlockedSecondaries=new Set(Object.keys(SECONDARY_WEAPONS));
        const op=this.g.operation;
        op.slot=trainingSlot(op.solo);
        const saved=this.profile(op.slot);
        if(saved?.cycle===op.cycle){
            p.training=validTraining(saved.training,this.g.forge,op.limit.cap);
            op.loadout=saved.loadout;
        }
        if(weapon(PRIMARY_WEAPONS,op.loadout?.primary))p.primary.id=op.loadout.primary;
        if(weapon(SECONDARY_WEAPONS,op.loadout?.secondary))p.secondary.id=op.loadout.secondary;
        p.orbs=['multi_stream','flak','swarm'].map((fallback,i)=>{
            const id=op.loadout?.orbs?.[i];
            return {weaponId:weapon(ORB_WEAPONS,id)?id:fallback,cooldown:i*.18};
        });
    }
    launch(event){
        const g=this.g,op=g.operation;
        const p=g.player;
        op.loadout={primary:p.primary.id,secondary:p.secondary.id,orbs:p.orbs.map(o=>o.weaponId)};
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
        this.flush(true);
        const points=g.score.toLocaleString();
        let notice=s.name+' • '+points+' pts';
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
