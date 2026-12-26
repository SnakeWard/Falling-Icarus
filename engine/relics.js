(() => {
const key='icarus-reliquary-v1';
const items=[
 ['star','Heart of a Dying Star','One in eight kills releases a blast that damages nearby enemies.','#ff9b60','M0 -13L3 -4L12 -7L6 0L12 7L3 4L0 13L-3 4L-12 7L-6 0L-12 -7L-3 -4Z'],
 ['choir','Choir of Ash','One in ten kills summons a drone for eight seconds. Two can fight at once.','#bda2ff','M0 10L-12 -9L-3 -4L0 -12L3 -4L12 -9ZM0 10V-4'],
 ['halo','Broken Halo','Excess shield regeneration charges up to 15% extra weapon damage. Taking a hit drains the charge.','#ffd57d','M-3 -10A10 10 0 1 0 8 -6M-2 -5L3 -12L1 -4L6 -5L-2 5'],
 ['wings','Wings of the Fallen','Grazing a shot slows hostile ships and shots by 45% for 1.2 seconds. Eight-second cooldown.','#96dcff','M0 9L-8 3L-13 -9L-4 -5L0 2L4 -5L13 -9L8 3ZM-10 -2L0 6L10 -2'],
 ['eye','Eye of Providence','See a short projection of nearby incoming shots. Curving shots can change course.','#6cf3d4','M-13 0Q0 -16 13 0Q0 16 -13 0ZM-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0'],
 ['crown','Crown of Thorns','Return 35% of incoming damage in a lightning arc. One discharge per hit.','#ff8099','M-9 7L-12 -8L-5 0L0 -11L5 0L12 -8L9 7ZM-8 10H8'],
 ['core','Lazarus Core','Survive one lethal hit per run with 30% hull and 2.5 seconds of protection.','#a0ffc3','M0 -13L10 0L0 13L-10 0ZM0 -6V6M-4 0H4']
].map(([id,name,desc,color,path])=>({id,name,desc,color,path}));
const lookup=id=>items.find(i=>i.id===id);
const unique=a=>Array.isArray(a)?[...new Set(a.filter(lookup))]:[];
window.IcarusRelics=class {
    constructor(game,storage){
        this.g=game;this.storage=storage;
        let data;
        try{data=JSON.parse(storage?.getItem(key))}catch{}
        this.owned=unique(data?.owned);
        this.slots=unique(data?.slots).filter(id=>this.owned.includes(id)).slice(0,3);
        this.misses=[1,2,3].includes(data?.misses)?data.misses:0;
        this.reset();
    }
    reset(loot=Math.random,proc=Math.random){
        this.loot=loot;this.proc=proc;
        this.spent=false;this.last=null;this.clearBattle();
    }
    clearBattle(){
        this.slow=0;this.cool=0;this.charge=0;this.reflected=0;
        this.nova=null;this.drones=[];this.internal=false;
    }
    has(id){return this.slots.includes(id)}
    save(){
        const {owned,slots,misses}=this;
        try{this.storage?.setItem(key,JSON.stringify({owned,slots,misses}))}catch{this.storage=null}
    }
    toggle(id){
        if(this.g.state!=='hangar'||!this.owned.includes(id))return;
        if(this.has(id))this.slots=this.slots.filter(x=>x!==id);
        else if(this.slots.length<3)this.slots.push(id);
        else return;
        this.clearBattle();this.save();
    }
    drop(mega){
        const pool=items.filter(i=>!this.owned.includes(i.id));
        if(!pool.length)return;
        if(this.owned.length&&this.misses<3&&this.loot()>=(mega ? .45 : .2)){
            this.misses++;this.save();return;
        }
        const item=pool[Math.floor(this.loot()*pool.length)];
        this.owned.push(item.id);this.misses=0;this.last=item;
        this.save();return item;
    }
    kill(e){
        if(this.internal||this.g.state!=='playing')return;
        if(this.has('star')&&!this.nova&&this.proc()<.125)this.nova={x:e.x,y:e.y};
        if(this.has('choir')&&this.drones.length<2&&this.proc()<.1)
            this.drones.push({x:e.x,y:e.y,life:8,delay:.3});
    }
    hit(amount){
        this.charge=0;
        if(this.has('crown'))this.reflected+=Math.min(80,amount*.35);
    }
    revive(p){
        if(!this.has('core')||this.spent||this.g.state!=='playing')return false;
        this.spent=true;
        p.hp=Math.ceil(.3*p.maxHp);p.invulnTimer=2.5;p.burn=0;
        this.g.spawnShockwave(p.x,p.y,'#a0ffc3',135,.65);
        this.g.addFloatingText(p.x,p.y-40,'LAZARUS • RESTORED','#a0ffc3');
        return true;
    }
    graze(b,distance){
        if(!this.has('wings')||b.grazed||this.cool>0||this.g.player.invulnTimer>0||this.g.state!=='playing')return;
        const p=this.g.player;
        if(distance>10||(b.x-p.x)*b.vx+(b.y-p.y)*b.vy<0)return;
        b.grazed=true;this.cool=8;this.slow=1.2;
        this.g.spawnShockwave(p.x,p.y,'#96dcff',72,.35);
        this.g.addFloatingText(p.x,p.y-38,'TIME DILATION','#96dcff');
    }
    overflow(value){
        if(this.has('halo')&&value>0)this.charge=Math.min(.15,this.charge+value*.01);
    }
    tick(dt){
        const g=this.g,p=g.player;
        this.cool=Math.max(0,this.cool-dt);this.slow=Math.max(0,this.slow-dt);
        this.internal=true;
        try{
            // Resolve after the collision pass, so arcs cannot invalidate bullet iterators.
            if(this.reflected){
                const dmg=this.reflected;this.reflected=0;
                g.fireTeslaArc(dmg,-1,'#ff8099');
            }
            if(this.nova&&g.state==='playing'){
                const {x,y}=this.nova;this.nova=null;
                g.spawnShockwave(x,y,'#ff9b60',78,.36);g.spawnBurst(x,y,'#ffbc77',14);
                for(const e of g.enemies)if(!e.dead&&Math.hypot(e.x-x,e.y-y)<78+e.radius)
                    g.damageEnemy(e,16+p.primary.level*3);
            }
            this.drones=this.drones.filter(d=>(d.life-=dt)>0);
            this.drones.forEach((d,i)=>{
                const step=Math.min(1,dt*4);
                d.x+=step*(p.x+(i?1:-1)*42-d.x);
                d.y+=step*(p.y-38+5*Math.sin(d.life*4)-d.y);
                if((d.delay-=dt)<=0&&g.state==='playing'){
                    d.delay=.72;g.fireTeslaArc(6+2*p.primary.level,-1,'#bda2ff',d.x,d.y);
                }
            });
        }finally{this.internal=false}
    }
    draw(c){
        const g=this.g,p=g.player;
        if(!p||!this.slots.length||g.state!=='playing')return;
        c.save();
        if(this.has('eye')){
            c.setLineDash([4,5]);c.lineWidth=1.2;c.strokeStyle='#87ffdc88';
            for(const b of g.enemyBullets){
                const dx=p.x-b.x,dy=p.y-b.y;
                if(dx*dx+dy*dy>90000||dx*b.vx+dy*b.vy<=0)continue;
                const t=Math.min(.48,155/(Math.hypot(b.vx,b.vy)||1));
                c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x+t*b.vx,b.y+t*b.vy);c.stroke();
            }
            c.setLineDash([]);
        }
        for(const d of this.drones){
            c.save();c.translate(d.x,d.y);c.globalAlpha=Math.min(1,d.life*2);
            c.strokeStyle='#c6a6ff';c.fillStyle='#2b194d';c.lineWidth=1.5;
            const ship=new Path2D('M0 -10L4 -1L12 -6L6 7L0 4L-6 7L-12 -6L-4 -1Z');
            c.fill(ship);c.stroke(ship);c.fillStyle='#fff';c.fillRect(-1,-3,2,6);c.restore();
        }
        if(this.charge||this.slow){
            c.strokeStyle=this.slow?'#96dcff':'#ffd57d';c.lineWidth=2;
            c.beginPath();c.arc(p.x,p.y,31,-Math.PI/2,Math.PI*2*(this.slow?this.slow/1.2:this.charge/.15)-Math.PI/2);c.stroke();
        }
        c.restore();
    }
    bind(){
        const dlg=document.getElementById('reliquary');
        this.button=document.getElementById('relic-open');
        this.button.hidden=false;
        this.button.onclick=()=>{this.render(dlg);dlg.showModal()};
        dlg.querySelector('button').onclick=()=>dlg.close();
        this.refresh();
    }
    refresh(){
        this.button.textContent='Reliquary  '+this.slots.length+'/3'+(this.last?'  •  New':this.owned.length?'  ·  '+this.owned.length+'/7':'');
    }
    render(dlg){
        const body=dlg.querySelector('section');
        body.replaceChildren();
        const note=document.createElement('p');
        note.textContent=(this.last?'Recovered '+this.last.name+'. ':'')+this.slots.length+'/3 equipped • '+this.owned.length+'/7 found • '+(this.storage?'Saved locally':'Session only');
        body.append(note);
        const info=document.createElement('p');
        info.textContent=!this.owned.length?'Defeat your first boss to recover a relic.':this.owned.length===7?'Collection complete. Select an equipped relic to remove it.':'Boss drop chance 20% • Mega 45% • Guaranteed within '+(4-this.misses)+' victories.';
        body.append(info);
        for(const item of items){
            const {id,name,desc,color,path}=item;
            const owned=this.owned.includes(id),on=this.has(id);
            const b=document.createElement('button');
            b.type='button';b.disabled=!owned||(!on&&this.slots.length===3);
            b.setAttribute('aria-pressed',String(on));
            b.style.setProperty('--ink',owned?color:'#91a0bb');
            b.innerHTML='<svg viewBox="-16 -16 32 32" fill="none" stroke="currentColor" stroke-width="1.5"><path d="'+path+'"/></svg><span><strong>'+name+'</strong><small>'+desc+'</small></span><b>'+(!owned?'Locked':on?(id==='core'&&this.spent?'Spent':'Equipped'):b.disabled?'Full':'Equip')+'</b>';
            b.onclick=()=>{this.toggle(id);this.render(dlg)};
            body.append(b);
        }
        this.last=null;this.refresh();
    }
};
})();
