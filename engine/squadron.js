(() => {
const key='icarus-squadron-v1';
const pilots=[
    ['paladin','Paladin','Bastion','Intercepts breakable shots approaching your hull.','Double intercept','#71daff','M2 -7L10 -13L15 -6L12 9L6 13L3 6Z'],
    ['valkyrie','Valkyrie','Rook','Pursues divers, then vulnerable enemies. Boosts fire under pressure.','Piercing bolts','#ff9e76','M2 -6L6 -1L16 -9L10 8L3 12Z'],
    ['cherub','Cherub','Mercy','Repairs a damaged hull, then restores depleted shields.','Emergency repair boost','#76f5c2','M2 -7Q16 -16 14 -2Q14 5 5 10L3 4Z'],
    ['ophanim','Ophanim','Echo','Jams clusters of attackers. Disrupts hangar scheduling against bosses.','Wider disruption field','#c49bff','M2 -7Q10 -15 15 -1Q10 14 2 8L3 5Q15 1 3 -4Z'],
    ['revenant','Revenant','Vesper','Fires explosive shells at your priority system, armored targets or enemy groups.','Larger blast radius','#ffd074','M3 -5L6 -14L10 -14L11 -3L15 -5L14 9L5 11Z']
].map(([id,name,call,role,perk,color,path])=>({id,name,call,role,perk,color,wing:new Path2D(path)}));
const lookup=id=>pilots.find(p=>p.id===id);
const unique=v=>Array.isArray(v)?[...new Set(v.filter(lookup))]:[];
const milestones=[0,60,150,280,450];
const level=x=>milestones.filter(m=>x>=m).length;
const number=x=>Number.isFinite(x)?Math.max(0,x):0;
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const add=(el,tag,text)=>{const n=document.createElement(tag);n.textContent=text;el.append(n);return n};
function paint(c,p,t){
    c.lineWidth=1;c.strokeStyle=p.color;
    for(const side of [-1,1]){
        c.save();c.scale(side,1);
        c.fillStyle='#14243d';c.fill(p.wing);c.stroke(p.wing);
        c.fillStyle='#d6bb83';c.beginPath();c.moveTo(3,-5);c.lineTo(11,2);c.lineTo(4,6);c.fill();
        c.fillStyle=p.color;c.fillRect(5,6,2,4+Math.sin(t*15));c.restore();
    }
    c.beginPath();c.moveTo(0,-16);c.lineTo(5,5);c.lineTo(0,11);c.lineTo(-5,5);c.closePath();
    c.fillStyle='#e6e9ed';c.fill();c.strokeStyle='#a78953';c.stroke();
    c.fillStyle='#0c1c34';c.fillRect(-2,-5,4,10);c.fillStyle=p.color;c.fillRect(-1,-4,2,6);
    c.beginPath();c.ellipse(0,-9,6,2,0,0,Math.PI*2);c.stroke();
}
window.IcarusSquadron=class {
    constructor(game,store){
        this.g=game;this.store=store;
        let data;
        try{data=JSON.parse(store?.getItem(key))}catch{}
        this.service=number(data?.service);
        this.owned=unique(data?.owned);
        this.campaign=unique(data?.campaign).filter(id=>this.owned.includes(id)).slice(0,2);
        this.war=unique(data?.war).slice(0,2);
        this.xp=Object.fromEntries(pilots.map(p=>[p.id,number(data?.xp?.[p.id])]));
        this.reset();
    }
    save(){
        const {service,owned,campaign,war,xp}=this;
        try{this.store?.setItem(key,JSON.stringify({service,owned,campaign,war,xp}))}catch{this.store=null}
    }
    reset(){
        this.active=[];this.warXP={};this.stats=new Map();this.timer=0;this.pressure=0;
    }
    get slots(){return this.g.war?this.war:this.campaign}
    get credits(){return Math.max(0,Math.min(5,1+Math.floor(this.service/75))-this.owned.length)}
    experience(id){return (this.g.war?this.warXP:this.xp)[id]||0}
    choose(id){
        if(this.g.state!=='hangar'||!lookup(id))return;
        const list=this.slots;
        if(list.includes(id))list.splice(list.indexOf(id),1);
        else{
            if(list.length>=2)return;
            if(!this.g.war&&!this.owned.includes(id)){
                if(!this.credits)return;
                this.owned.push(id);
            }
            list.push(id);
        }
        this.save();
    }
    launch(){
        const p=this.g.player;
        this.active=this.slots.map((id,i)=>{
            if(!this.stats.has(id))this.stats.set(id,{time:0,actions:0,aid:0});
            return {pilot:lookup(id),side:i?1:-1,x:p.x,y:p.y,wait:.5+i*.3,stats:this.stats.get(id),rank:level(this.experience(id))};
        });
    }
    bind(){
        const modal=document.getElementById('squadron-panel');
        this.button=document.getElementById('squad-open');
        this.button.hidden=false;
        this.button.onclick=()=>{this.panel(modal);modal.showModal()};
        modal.querySelector('button').onclick=()=>modal.close();
        window.addEventListener('pagehide',()=>this.save());
    }
    refresh(){
        this.button.textContent='Squadron '+this.slots.length+'/2'+(!this.g.war&&this.credits?' ✦':'');
    }
    panel(modal){
        this.refresh();
        const body=modal.querySelector('section');body.replaceChildren();
        add(body,'p',this.g.war?'Forever War • All pilots available. Training resets each run.':
            this.owned.length===5?'Full roster • Select two pilots to deploy.':
            this.credits?this.credits+' recruitment credit(s) • Spend one to permanently recruit and deploy a pilot.':
            'Next recruitment credit in '+Math.ceil(75-this.service%75)+' combat seconds.');
        add(body,'p','Deploy up to two. Each combat second earns 1 XP. Levels improve response time. Specialization unlocks at level 3.');
        for(const pilot of pilots){
            const {id,name,call,role,perk,color}=pilot;
            const owned=this.g.war||this.owned.includes(id),on=this.slots.includes(id);
            const xp=this.experience(id),rank=level(xp);
            const row=add(body,'article','');row.style.setProperty('--pilot',color);
            row.classList.toggle('deployed',on);
            const canvas=add(row,'canvas','');canvas.width=canvas.height=112;
            const c=canvas.getContext('2d');c.translate(56,56);c.scale(3,3);paint(c,pilot,0);
            const text=add(row,'div','');add(text,'strong',name+' · '+call);
            add(text,'div',role);add(text,'small','Lv 3 · '+perk);
            if(owned){
                add(text,'div','Lv '+rank+'  ·  '+(rank===5?'Mastered':Math.floor(xp)+' / '+milestones[rank]+' XP'));
                const meter=add(text,'progress','');meter.max=1;meter.value=rank===5?1:(xp-milestones[rank-1])/(milestones[rank]-milestones[rank-1]);
            }
            const btn=add(row,'button',on?'Recall':owned?'Deploy':this.credits?'Recruit':'Locked');
            btn.type='button';btn.disabled=!on&&(this.slots.length>=2||!owned&&!this.credits);
            btn.setAttribute('aria-label',btn.textContent+' '+name);
            btn.onclick=()=>{this.choose(id);this.panel(modal)};
        }
        if(!this.store)add(body,'p','Session only • Pilot records will reset on reload.');
    }
    tick(dt){
        const g=this.g,p=g.player;
        if(!g.war)this.service=Math.min(300,this.service+dt);
        if((this.timer+=dt)>=15){this.save();this.timer=0}
        if(!this.active.length)return;
        const hostile=g.enemies.filter(e=>!e.dead&&!e.retreating&&e.y>0);
        const threats=g.enemyBullets.filter(b=>near(b,p)<190&&(p.x-b.x)*b.vx+(p.y-b.y)*b.vy>0);
        this.pressure+=(Math.min(1,threats.length/5+(1-p.hp/p.maxHp)*.7)-this.pressure)*dt*3;
        const boss=g.boss&&!g.boss.entering&&!g.bossDeath?g.boss:null;
        for(const a of this.active){
            const {id,color}=a.pilot;
            const xp=g.war?this.warXP:this.xp;
            xp[id]=Math.min(450,this.experience(id)+dt);
            a.stats.time+=dt;
            if(level(xp[id])>a.rank){
                a.rank++;g.addFloatingText(a.x,a.y-16,a.pilot.call+' LV '+a.rank,color);
                this.save();
            }
            const offset=id==='cherub'?49:id==='revenant'?84:66;
            const tx=Math.max(16,Math.min(g.width-16,p.x+a.side*offset*(1-.18*this.pressure)));
            // Fold the outside wing forward when the fighter hugs a boundary.
            const tuck=Math.max(0,1-Math.abs(tx-p.x)/48);
            const trail=id==='cherub'?-12:id==='paladin'?62:32;
            const ty=Math.max(28,Math.min(g.height-18,p.y-trail-(86-trail)*tuck-5*Math.sin(g.elapsed*2+a.side)));
            a.x+=(tx-a.x)*Math.min(1,dt*10);a.y+=(ty-a.y)*Math.min(1,dt*10);
            if(g.events?.field){
                g.events.drift(a,dt);
                a.x=Math.max(16,Math.min(g.width-16,a.x));
                a.y=Math.max(18,Math.min(g.height-18,a.y));
            }
            if(near(a,p)<36)a.y=Math.min(a.y,p.y-Math.sqrt(Math.max(0,1296-(a.x-p.x)**2)));
            if(a.solarJam>0)continue;
            a.wait-=dt*(1+.08*(a.rank-1));
            if(a.wait>0)continue;
            a.wait=.15;
            const arc=t=>g.lightningArcs.push({x1:a.x,y1:a.y,x2:t.x,y2:t.y,color,life:.18});
            if(id==='paladin'){
                const shots=threats.filter(b=>b.breakable&&g.enemyBullets.includes(b)).sort((x,y)=>near(x,p)-near(y,p));
                if(!shots.length)continue;
                for(const b of shots.slice(0,a.rank>=3?2:1)){arc(b);g.interceptShot(b);a.stats.aid++}
                a.wait=2.1-.45*this.pressure;
            }else if(id==='cherub'){
                const hurt=p.hp<p.maxHp;
                if(!hurt&&(p.shield>=p.maxShield||p.disrupted>0||p.solarJam>0))continue;
                const amount=(hurt?3:5)*(a.rank>=3&&p.hp<p.maxHp*.35?2:1);
                const gain=Math.min(amount,hurt?p.maxHp-p.hp:p.maxShield-p.shield);
                if(hurt)p.hp+=gain;else p.shield+=gain;
                a.stats.aid+=gain;arc(p);a.wait=g.war?10:7;
            }else if(id==='ophanim'){
                const radius=a.rank>=3?108:78;
                if(hostile.length){
                    let best=[],center;
                    for(const e of hostile){
                        const cluster=hostile.filter(t=>near(e,t)<radius);
                        if(cluster.length>best.length){best=cluster;center=e}
                    }
                    for(const e of best)e.chillTimer=Math.max(e.chillTimer||0,1.25);
                    arc(center);g.spawnShockwave(center.x,center.y,color,radius,.46);a.stats.aid+=best.length;
                }else if(boss){
                    for(const s of boss.group?boss.hardpoints:[boss])if(!s.dead&&s.bays){
                        s.bays.timer+=a.rank>=3?1.35:.9;arc(s);a.stats.aid++;
                    }
                }else continue;
                a.wait=5.8;
            }else{
                const heavy=id==='revenant';
                const lock=boss&&g.systems?.focus(boss,a.x,a.y);
                let target=heavy&&lock,best=-Infinity;
                if(!target)for(const e of hostile){
                    const score=heavy?(e.type==='heavy'?180:0)+40*hostile.filter(t=>near(t,e)<55).length-near(e,a)*.15:
                        (e.diver?500:0)-near(e,p)-e.hp*.35;
                    if(score>best){target=e;best=score}
                }
                if(!target&&boss)target=lock||g.nearestHostile(a.x,a.y);
                if(!target)continue;
                const speed=heavy?465:635;
                const lead=Math.min(.4,near(a,target)/speed)*(g.terrain?.lead??1)*(g.events?.lead??1);
                const angle=Math.atan2(target.y-a.y+(target.vy||0)*lead,target.x-a.x+(target.vx||0)*lead);
                const power=1+.12*(a.rank-1)+.065*Math.min(20,g.round-1);
                g.logbook?.volley('Wing',a.pilot);
                g.playerBullets.push({flight:g.logbook?.source,x:a.x,y:a.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
                    radius:heavy?5:3,dmg:(heavy?26:7)*power,color,tag:heavy?'BLAST':'PIERCE',isBeam:!heavy,
                    pierce:!heavy&&a.rank>=3?1:0,splashRadius:heavy?(a.rank>=3?55:38):0});
                if(g.logbook)g.logbook.source=null;
                a.wait=heavy?2.45:.58-.13*this.pressure;
            }
            g.lighting?.flash(a.x,a.y-12,color,72,.6,.14);
            a.stats.actions++;
        }
    }
    static flyby(c,x,y,i,t){
        c.save();c.translate(x,y);c.scale(.78,.78);
        paint(c,pilots[i?0:2],t);
        c.restore();
    }
    draw(c){
        if(this.g.state!=='playing')return;
        for(const a of this.active){
            c.save();c.translate(a.x,a.y);c.scale(.84,.84);
            const lights=this.g.lighting;
            const layer=lights?lights.start(72,48):c;
            paint(layer,a.pilot,this.g.elapsed);
            lights?.finish(c,layer,a,48);
            c.restore();
        }
    }
    report(el){
        if(!this.stats.size)return;
        add(el,'h3','Squadron service');
        for(const [id,s] of this.stats){
            const unit={paladin:' intercepted',cherub:' repaired',ophanim:' disruptions'}[id];
            add(el,'p',lookup(id).name+' · Lv '+level(this.experience(id))+' · '+Math.floor(s.time)+'s · '+(unit?Math.round(s.aid)+unit:s.actions+' volleys'));
        }
    }
};
})();
