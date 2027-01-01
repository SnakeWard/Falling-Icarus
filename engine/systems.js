(() => {
const parts=[
    ['engine','Engines','#6adfff','Drive and orbit slowed','M-5 5L0 -6L5 5L0 2Z'],
    ['shield','Shield','#83ffbc','Ward disabled • Hull takes +15%','M-5 -4L0 -6L5 -4V0Q5 4 0 6Q-5 4 -5 0Z'],
    ['reactor','Reactor','#ff9a62','Main weapons deal 30% less damage','M0 -6L5 0L0 6L-5 0ZM-2 0H2'],
    ['comms','Comms','#d3a2ff','Hangars slowed • Fewer reinforcements','M0 6V-3M-3 6H3M-3 -4Q-6 -1 -3 2M3 -4Q6 -1 3 2']
].map(([id,name,color,effect,d])=>({id,name,color,effect,icon:new Path2D(d)}));
window.IcarusSystems=class {
    constructor(g){
        this.g=g;
        this.bar=document.getElementById('system-targets');
        this.buttons=parts.map((part,i)=>{
            const el=document.createElement('button');
            el.type='button';el.title=(i+1)+' · '+part.name+' — '+part.effect;
            el.style.setProperty('--part',part.color);
            el.onclick=()=>this.choose(i);
            this.bar.append(el);return el;
        });
        window.addEventListener('keydown',e=>{
            if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input,textarea,select'))return;
            if(/^Digit[1-4]$/.test(e.code)&&this.choose(+e.code.slice(-1)-1))e.preventDefault();
        });
    }
    attach(ship){
        if(!ship.mega)return;
        const hp=Math.ceil(ship.maxHp*(ship.capital ? .024 : .032));
        ship.disabledSystems={};
        ship.systems=parts.map((part,i)=>({
            part,isHardpoint:true,parent:this.g.boss,carrier:ship,index:i,
            x:ship.x,y:ship.y,vx:0,vy:0,radius:ship.capital?9:12,
            hp,maxHp:hp,dead:false,flash:0,age:0
        }));
        this.place(ship,0);
    }
    place(ship,dt){
        if(!ship.systems||ship.group)return;
        for(const node of ship.systems){
            const angle=(node.index-1.5)*.69;
            const distance=ship.radius+node.radius*.86;
            node.x=ship.x+Math.sin(angle)*distance;
            node.y=ship.y+Math.cos(angle)*distance;
            node.vx=ship.vx||0;node.vy=ship.vy||0;
            node.flash=Math.max(0,node.flash-dt);node.age+=dt;
            node.wardActive=!!(ship.capital&&ship.wardActive);
        }
    }
    available(b,i,includeDestroyed=false){
        if(!b?.mega)return [];
        return (b.group?b.hardpoints:[b]).filter(s=>!s.dead&&!(s.capital&&s.wardActive))
            .map(s=>s.systems?.[i]).filter(n=>n&&(includeDestroyed||!n.dead));
    }
    choose(i){
        const g=this.g,b=g.boss;
        if(g.state!=='playing'||g.bossDeath||!this.available(b,i).length)return false;
        b.priority=b.priority===i?null:i;
        g.showToast(b.priority==null?'AUTO TARGET':parts[i].name.toUpperCase()+' • '+parts[i].effect);
        this.hud(b);return true;
    }
    focus(b,x,y){
        if(b.priority==null)return null;
        const list=this.available(b,b.priority);
        return list.sort((a,d)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(d.x-x,d.y-y))[0];
    }
    hud(b){
        this.bar.hidden=!b.mega;
        if(!b.mega)return;
        if(b.priority!=null&&!this.available(b,b.priority).length)b.priority=null;
        this.buttons.forEach((el,i)=>{
            const nodes=this.available(b,i,true);
            const live=nodes.some(n=>!n.dead);
            const text=(i+1)+' '+parts[i].name+' '+(live?Math.ceil(100*nodes.reduce((a,n)=>a+n.hp,0)/nodes.reduce((a,n)=>a+n.maxHp,0))+'%':'OFF');
            if(el.textContent!==text)el.textContent=text;
            el.disabled=!live;
            el.setAttribute('aria-pressed',String(b.priority===i));
        });
    }
    hit(node,raw){
        const g=this.g,b=g.boss,s=node.carrier;
        if(node.dead||s.dead||!b||b!==node.parent||b.entering||g.bossDeath||s.transitionTimer>0||s.capital&&s.wardActive)return;
        const prior=node.hp;
        node.hp=Math.max(0,node.hp-raw*(g.difficulty.bossDamageTaken??1));
        g.logbook?.deal(prior,node.hp);
        node.flash=.09;
        if(node.hp>0)return;
        node.dead=true;
        const {id,name,color,effect}=node.part;
        s.disabledSystems[id]=true;
        if(id==='shield')s.wardActive=false;
        g.destruction?.blast(node.x,node.y,15,color,'vent');
        g.spawnBurst(node.x,node.y,color,23);
        g.spawnShockwave(node.x,node.y,color,44,.35);
        g.sound.playExplosion(node.x*2/g.width-1,1);
        g.addFloatingText(node.x,node.y,name.toUpperCase()+' OFFLINE',color);
        g.showToast(effect);
        this.hud(b);
    }
    draw(c,s){
        if(!s.systems||s.group||s.dead||s.capital&&s.wardActive||this.g.bossDeath)return;
        for(const n of s.systems){
            const {color,icon}=n.part,r=n.radius;
            c.save();c.translate(n.x,n.y);
            c.lineWidth=6;c.strokeStyle='#504759';c.beginPath();c.moveTo(0,0);
            c.lineTo((s.x-n.x)*.37,(s.y-n.y)*.37);c.stroke();
            c.fillStyle=n.dead?'#241b20':n.flash?'#fff':'#071322';
            c.strokeStyle=n.dead?'#80513e':color;c.lineWidth=1.5;
            c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();
            if(n.dead){
                c.fillStyle='#ff892d';
                for(let j=0;j<3;j++){
                    const t=(n.age*1.7+j/3)%1;
                    c.globalAlpha=(1-t)*.8;c.fillStyle=j?'#a1a6b3':'#ff9630';
                    c.beginPath();c.arc(Math.sin(j*2+n.age*6)*4,-t*27,2+t*4,0,Math.PI*2);c.fill();
                }
                if(!this.g.sky?.reduced){
                    c.fillStyle='#ffd184';
                    for(let j=0;j<4;j++){
                        const t=(n.age*2.3+.24*j)%1;
                        c.globalAlpha=1-t;
                        c.fillRect((j-1.5)*t*9,-t*18+t*t*7,1.4,2.8);
                    }
                }
                c.globalAlpha=1;c.strokeStyle='#ff8f48';c.beginPath();c.moveTo(-5,-5);c.lineTo(2,-1);c.lineTo(-2,2);c.lineTo(4,6);c.stroke();
            }else{
                c.stroke(icon);
                if(n.parent.priority===n.index){
                    c.strokeStyle='#fff';c.setLineDash([5,4]);c.beginPath();c.arc(0,0,r+4,0,Math.PI*2);c.stroke();c.setLineDash([]);
                }
                if(n.hp<n.maxHp){
                    c.fillStyle='#150e1a';c.fillRect(-r,r+2,r*2,3);
                    c.fillStyle=color;c.fillRect(-r,r+2,r*2*n.hp/n.maxHp,3);
                }
            }
            c.restore();
        }
    }
};
})();
