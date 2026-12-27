(() => {
const rules=[
    'Atmosphere slows breakable shots',
    'Gravity pulls ships and bends shots',
    'Dense clouds weaken targeting lead',
    'Rock cover stops breakable shots',
    'Volcanic heat • Faster Pulse heating',
    'Ocean mist • Faster shield recharge',
    'Glacial air • Faster Pulse cooling',
    'Fold currents twist shots and pull your ship',
    'Ion clouds amplify shield regeneration',
    'Corona • Pulse heats faster and vents slower',
    'Dormant guns • Evade marked lanes',
    'Alternating tides carry ship and shots',
    'Ring debris stops breakable shots',
    'Shock fronts pulse projectile speed',
    'Gate surges accelerate outgoing fire',
    'Break amber debris for salvage',
    'Galactic shear curves projectile paths',
    'Deep freeze • Slower shots and faster cooling'
];
const clamp=x=>Math.min(1,Math.max(0,x));
// Collision radii and silhouettes share the same local scale.
function drawCover(c,g,a){
    c.save();c.translate(g.width*a.x,g.height*a.y);
    c.rotate(a.seed+(g.sky.reduced?0:a.age*.22));c.scale(a.r,a.r);
    c.globalAlpha=a.alpha;
    const shape=(color,...points)=>{
        c.beginPath();
        for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
        c.closePath();c.fillStyle=color;c.fill();
    };
    if(a.material==='ice'){
        const sides=7;
        for(let j=0;j<sides;j++){
            const theta=i=>i*2*Math.PI/sides;
            const reach=i=>.91+.14*Math.sin(theta(i)*3+a.seed);
            const x=i=>reach(i)*Math.cos(theta(i)),y=i=>reach(i)*Math.sin(theta(i));
            const edge=c.createLinearGradient(x(j),y(j),-.23,.12);
            edge.addColorStop(0,j%2?'#94e4fb':'#438aab');edge.addColorStop(.45,j%3?'#28608b':'#438db7');edge.addColorStop(1,'#112541');
            shape(edge,x(j),y(j),x(j+1),y(j+1),-.23,.12);
            shape('#abeafe99',x(j),y(j),.8*x(j)+.15*x(j+1),.8*y(j)+.15*y(j+1),-.23,.12);
            shape('#ecffff9c',x(j),y(j),x(j+1),y(j+1),.4*x(j)+.48*x(j+1),.4*y(j)+.48*y(j+1));
        }
    }else{
        const ring=(r,color,width)=>{
            c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
        };
        const steel=c.createLinearGradient(-1,-1,1,1);
        for(const [k,col] of [[0,'#efe6c1'],[.3,'#616e89'],[.54,'#202437'],[.77,'#433e48'],[1,'#11131e']])steel.addColorStop(k,col);
        ring(.66,'#0e1320',.52);ring(.8,steel,.22);ring(.61,'#c7a06e',.036);
        for(let j=0;j<8;j++){
            c.rotate(Math.PI/4);
            shape(steel,-.11,-.99,.13,-.99,.22,-.67,.09,-.24,-.1,-.24,-.21,-.68);
            shape('#090f22',-.07,-.86,.08,-.86,0,-.49);
            c.fillStyle=j%3?'#c89f65':'#94e5fa';c.fillRect(-.058,-.88,.116,.07);
        }
        ring(.33,steel,.15);ring(.23,'#af8655',.05);
        const light=c.createRadialGradient(0,0,0,0,0,.21);
        light.addColorStop(0,'#f1ffea');light.addColorStop(.25,'#64c9db');light.addColorStop(1,'#0c2236');
        c.fillStyle=light;c.beginPath();c.arc(0,0,.21,0,Math.PI*2);c.fill();
    }
    c.restore();
}
window.IcarusTerrain=class {
    constructor(g){
        this.g=g;this.weights=new Float32Array(rules.length);
        this.badge=document.getElementById('sector-rule');
        this.reset();
    }
    reset(){
        this.weights.fill(0);this.key=null;this.time=0;
        this.rocks=[];this.gun=null;this.surge=this.out=this.incoming=1;this.fold=this.tide=0;this.center=0;this.heat=this.cool=this.lead=this.regen=1;
        this.badge.hidden=true;
    }
    describe(sky){return rules[sky.theme]||''}
    tick(dt){
        const g=this.g,s=g.sky,w=this.weights,p=g.player;
        if(s.theme===undefined)return;
        if(s.key!==this.key){
            this.key=s.key;this.time=0;this.rocks=[];this.gun=null;
            this.spawn=1.4;this.sequence=0;this.fire=5;
        }
        this.time+=dt;
        const next=g.war?.next,blend=next?clamp(g.war.blend||0):0;
        w.fill(0);w[s.theme]=1-blend;
        if(next)w[next.theme]+=blend;
        const t=g.elapsed;
        this.heat=1+.16*w[4]+.26*w[9];
        this.cool=1+.35*w[6]+.26*w[17]-.18*w[9];
        this.regen=1+.25*w[5]+.15*w[8];
        this.lead=1-w[2]*(.38+.26*Math.sin(t*.72));
        this.tide=w[11]*Math.sin(t*1.23);
        this.fold=w[7]*(1+.09*((g.boss?.phase||1)-1));
        this.out=1+w[14]*(.13+.12*Math.cos(t*1.8));
        this.incoming=1-w[0]*.09;
        this.flux=g.events?.kind==='flare'?w[9]*Math.sin(Math.PI*clamp(g.events.t/7)):0;
        this.distortion=!!(this.flux||w[1]||w[7]||w[11]||w[13]||w[16]||w[17]);
        this.surge=1+w[13]*.16*Math.sin(t*2.3)-w[17]*.13;
        const disk=s.theme===1?s:next;
        this.center=disk?.horizon?.(g.width,g.height).x??g.width*.48;
        const wind=28*this.tide+this.fold*19*Math.sin(t*1.6);
        if(wind)p.x=Math.max(22,Math.min(g.width-22,p.x+wind*dt));
        const active=blend>.5?next:s;
        const info=active.name+'  ·  '+this.describe(active)+(Math.abs(wind)>5?(wind>0?'  →':'  ←'):'');
        if(this.badge.textContent!==info)this.badge.textContent=info;
        this.badge.hidden=false;
        this.obstacles(dt,blend);
    }
    // Fixed warnings, rail shells and boss patterns retain their advertised lines.
    step(b,dt,hostile=false){
        if(hostile&&!b.breakable)return dt;
        if(!this.distortion)return dt*(hostile?this.incoming:this.out);
        const w=this.weights;
        const turn=100*w[1]*Math.tanh((this.center-b.x)/95)+74*this.tide
            +this.fold*104*Math.sin(this.g.elapsed*2+b.y*.012)
            +w[16]*82*Math.sin(b.y*.01+this.g.elapsed)
            +this.flux*138*Math.sin(b.y*.014+this.g.elapsed*1.7);
        if(turn&&Math.abs(b.vx)<720)b.vx+=turn*dt;
        const warp=this.fold*.18*Math.cos(this.g.elapsed*2+b.y*.012);
        return dt*(this.surge+warp)*(hostile?this.incoming:this.out);
    }
    obstacles(dt,blend){
        const g=this.g,id=g.sky.theme;
        const busy=!!g.events?.kind;
        const clear=!busy&&!blend&&!g.boss&&g.formationActive&&g.formationTimeLeft>12;
        if(id===10){
            if(!clear){this.gun=null;this.fire=Math.max(this.fire,3)}
            if(clear&&!this.gun&&(this.fire-=dt)<=0){
                const seq=this.sequence++;
                this.gun=g.director?.encounter?.battery?.(seq)??{x:[.26,.72,.47,.83][seq%4],age:0};
                this.fire=9;
            }
            const gun=this.gun;
            if(gun){
                gun.age+=dt;
                if(gun.age>=1.65&&!gun.fired){
                    gun.fired=true;
                    const x=gun.x*g.width,y=(gun.y||0)*g.height;
                    if(gun.mount)g.sound?.cue?.('procession-gun',.45,gun.x*2-1,.04,true,s=>{
                        s('lowpass',4800,160,.56,.48);s('sine',142,48,.36,.16);
                        s('bandpass',3300,700,.34,.21,.03);
                    });
                    for(const e of g.enemies)if(!e.dead&&(!gun.mount||e.y+e.radius>=y)&&Math.abs(e.x-x)<e.radius+9){
                        e.chillTimer=1.4;g.spawnBurst(e.x,e.y,'#ffbf72',6);
                    }
                    if(g.player.y+g.player.radius>=y&&Math.abs(g.player.x-x)<g.player.radius+9)g.damagePlayer(9,'Cathedral battery');
                }
                if(gun.age>1.91)this.gun=null;
            }
        }
        const belt=[3,12,15].includes(id);
        if(!belt&&!this.rocks.length)return;
        const dangerous=id===15;
        if(belt&&!blend&&(!dangerous||clear)&&(this.spawn-=dt)<=0){
            const i=this.sequence++,r=dangerous?15:id===12?13:21;
            const side=i%2?1:-1;
            const x=dangerous ? .16+.68*((i*.382+.29)%1):side<0?1.08:-.08;
            this.rocks.push({x,y:dangerous?-.05:.37+.06*Math.sin(i*4),r,side,
                age:0,hp:dangerous?22:id===12?32:65,seed:i,alpha:1,dangerous});
            this.spawn=dangerous?5:id===12?5.2:3.6;
        }
        for(const a of this.rocks){
            a.age+=dt;
            a.alpha=1-blend;
            if(a.corridor)continue;
            if(a.dangerous){
                if(!clear){a.hp=0;continue}
                if(a.age>1.1)a.y+=dt*.26;
                if(Math.hypot((a.x*g.width)-g.player.x,a.y*g.height-g.player.y)<a.r+g.player.radius){
                    a.hp=0;g.damagePlayer(8,'World fragment');
                }
            }else a.x+=a.side*dt*.14;
        }
        this.rocks=this.rocks.filter(a=>a.hp>0&&(a.corridor||a.age<10)&&a.alpha>.15&&a.y<1.08);
    }
    // Segment collision also catches hypervelocity projectiles.
    block(b,x,y,hostile){
        const g=this.g;
        for(const a of this.rocks){
            if(a.hp<=0||a.age<.15||a.dangerous&&(hostile||a.age<1.1))continue;
            const u=a.x*g.width,v=a.y*g.height,dx=b.x-x,dy=b.y-y;
            const f=clamp(((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy||1));
            if(Math.hypot(x+f*dx-u,y+f*dy-v)>a.r+b.radius)continue;
            if(!hostile)g.logbook?.connect();
            a.hp-=Math.max(1,b.dmg||5);
            g.spawnBurst(u,v,'#f5cea2',a.hp<=0?11:3);
            if(a.hp<=0&&a.dangerous){
                let pickup='+3 SCRAP';
                if(g.war){
                    const gained=Math.min(4,Math.max(0,g.player.maxShield-g.player.shield));
                    g.player.shield+=gained;
                    pickup=gained?'AEGIS +'+Math.round(gained):'AEGIS FULL';
                }else g.scrap+=3;
                g.addFloatingText(u,v,pickup,'#ffd679');
            }
            return true;
        }
        return false;
    }
    lane(x){
        const w=this.g.width;
        if(this.gun&&Math.abs(this.gun.x*w-x)<48)return -340;
        for(const a of this.rocks)if(a.dangerous&&Math.abs(x-a.x*w)<42&&a.y*this.g.height>this.g.player.y-160&&a.y*this.g.height<this.g.player.y+30)return -250;
        return 0;
    }
    draw(c){
        const g=this.g;
        if(g.state!=='playing')return;
        c.save();
        const art=window.IcarusEvents;
        if(art?.terrainGun&&art.terrainRock){
            if(this.gun)art.terrainGun(c,g,this.gun);
            for(const a of this.rocks)if(a.hp>0){
                if(a.corridor&&a.material!=='stone')drawCover(c,g,a);
                else art.terrainRock(c,g,a);
            }
            c.restore();return;
        }
        const lane=(x,color,size)=>{
            c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,0);c.lineTo(x,g.height);c.stroke();
        };
        if(this.gun){
            const x=this.gun.x*g.width;
            lane(x,'#ff94412b',20);
            if(!this.gun.fired)c.setLineDash([8,7]);
            lane(x,this.gun.fired?'#fff4bc':'#ff9365',this.gun.fired?18:2);
            c.setLineDash([]);c.fillStyle='#ffcba3';
            c.beginPath();c.moveTo(x-10,18);c.lineTo(x+10,18);c.lineTo(x,36);c.fill();
        }
        for(const a of this.rocks){
            if(a.hp<=0)continue;
            const x=a.x*g.width,y=a.y*g.height;
            if(a.dangerous&&a.age<1.1){
                lane(x,'#ff934529',30);c.setLineDash([7,6]);lane(x,'#ffb168',2);c.setLineDash([]);continue;
            }
            c.save();c.globalAlpha=a.alpha;c.translate(x,y);c.rotate(a.seed+a.age*.55);
            const r=a.r;
            const grad=c.createLinearGradient(-r,-r,r,r);
            grad.addColorStop(0,'#fff2ce');grad.addColorStop(.42,a.dangerous?'#b45d2b':'#776965');grad.addColorStop(1,'#171322');
            c.fillStyle=grad;c.strokeStyle=a.dangerous?'#ff9f44':'#9ecbd6';c.lineWidth=1.6;
            c.beginPath();
            for(let j=0;j<10;j++){
                const angle=j*Math.PI/5,d=r*(.91+.12*Math.sin(j*15+a.seed));
                c.lineTo(d*Math.cos(angle),d*Math.sin(angle));
            }
            c.closePath();c.fill();c.stroke();
            c.fillStyle='#15132099';c.beginPath();c.moveTo(-r*.65,0);c.lineTo(0,-r*.6);c.lineTo(r*.72,r*.36);c.lineTo(-2,r*.68);c.fill();
            c.strokeStyle=a.dangerous?'#ffb851':'#e6d1b581';c.beginPath();c.moveTo(-r*.68,0);c.lineTo(0,-3);c.lineTo(r*.55,6);c.stroke();
            c.restore();
        }
        c.restore();
    }
};
})();
