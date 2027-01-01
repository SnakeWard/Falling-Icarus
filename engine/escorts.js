// Squadron artwork, motion and combat cues. This module only observes flight.
// Mounts are measured in a 32-unit square centred on each painted airframe.
(()=>{
'use strict';
const tau=2*Math.PI,clamp=x=>Math.min(1,Math.max(0,x));
const rigs={
    // [exhaust x, exhaust y, nozzle radius], damaged panel, roll response
    paladin:{ports:[[-7.2,14,1.8],[7.2,14,1.8]],scar:[8,-2],roll:.26},
    valkyrie:{ports:[[-2.85,8,1.37],[2.85,8,1.37]],scar:[-5.3,2.2],roll:.49},
    cherub:{ports:[[0,12,1.24]],scar:[7.4,-2],roll:.34},
    ophanim:{ports:[[0,14.65,1]],scar:[-2.45,-1.5],roll:.19},
    revenant:{ports:[[-6.8,15,1.18],[-3,15,.87],[0,15,1.28],[3,15,.87],[6.8,15,1.18]],scar:[-10,1],roll:.16}
};
const models=new Map(),lights=new Map();
function arc(c,x,y,r,color,w,start=0,end=tau){
    c.beginPath();c.arc(x,y,r,start,end);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function glow(c,x,y,rx,ry,color,power=1){
    if(power<=0)return;
    let img=lights.get(color);
    if(!img){
        img=document.createElement('canvas');img.width=img.height=64;
        const b=img.getContext('2d'),g=b.createRadialGradient(32,32,0,32,32,32);
        g.addColorStop(0,'white');g.addColorStop(.13,color);g.addColorStop(.39,color+'77');
        g.addColorStop(1,color+'00');b.fillStyle=g;b.fillRect(0,0,64,64);
        lights.set(color,img);
    }
    c.save();c.globalAlpha*=clamp(power);c.globalCompositeOperation='lighter';
    c.drawImage(img,x-rx,y-ry,rx*2,ry*2);c.restore();
}
function hull(c,p,t,fallback,kick=0){
    const art=models.get(p.id);
    if(!art){fallback(c,p,t);return}
    if(kick&&p.id==='revenant'){
        // Slide the exposed barrels into their sleeves, keeping the shoulders fixed.
        const y=art.height*.23;
        c.drawImage(art,0,y,art.width,art.height-y,-16,-8.64,32,24.64);
        c.drawImage(art,0,0,art.width,y, -16,-16+kick*2.2,32,7.38);
    }else c.drawImage(art,-16,-16,32,32);
    if(p.id==='ophanim'){
        // Two moving escapements on opposite tracks around the fixed crystal spindle.
        for(const side of [-1,1]){
            const r=side===1?15.58:8.52;
            c.save();c.rotate(t*side*(side===1?.53:.83));
            for(let j=0;j<4;j++){
                c.rotate(tau/4);
                arc(c,0,0,r,'#ffe2a5',.17,-.55,.29);
                arc(c,0,0,r,p.color,.32,-.23,.05);
                c.fillStyle='#fffce7';c.beginPath();
                c.moveTo(r-.47,0);c.lineTo(r,-.92);c.lineTo(r+.47,0);c.lineTo(r,.92);c.fill();
                glow(c,r,0,1.25,1.25,p.color,.96);
            }
            c.restore();
        }
        glow(c,0,0,3.9,3.9,p.color,.48+.16*Math.sin(t*3));
    }
}
function drives(c,p,t,thrust,bank,jam,lean){
    const color=jam?'#ff7847':p.color;
    c.save();c.globalCompositeOperation='lighter';
    for(const [x,y,r] of rigs[p.id].ports){
        const wave=Math.sin(t*31+x)*.07+Math.sin(t*17-x)*.06;
        const len=(4+thrust*10)*(1+wave)*(jam?.35:1);
        c.save();c.translate(x,y);c.rotate(bank*.24);
        const flame=c.createLinearGradient(0,0,0,len);
        flame.addColorStop(0,'#ffffff');flame.addColorStop(.23,color);
        flame.addColorStop(.65,color+'66');flame.addColorStop(1,color+'00');
        c.fillStyle=flame;c.beginPath();c.moveTo(-r,0);
        c.quadraticCurveTo(-r*.83,len*.42,0,len);
        c.quadraticCurveTo(r*.83,len*.42,r,0);c.fill();
        if(!lean)glow(c,0,len*.26,r*2,len*.81,color,.47);
        glow(c,0,0,r*1.8,r*1.3,color,.93);
        c.restore();
    }
    c.restore();
}
function damage(c,p,t,amount,still){
    if(amount<=0)return;
    const [x,y]=rigs[p.id].scar;
    c.save();c.translate(x,y);c.globalAlpha*=amount;
    const soot=c.createRadialGradient(0,0,.7,0,0,3.8);
    soot.addColorStop(0,'#150f13');soot.addColorStop(.42,'#201b1ee8');soot.addColorStop(1,'#241b2000');
    c.fillStyle=soot;c.fillRect(-4,-4,8,8);
    c.lineCap='round';
    for(let i=0;i<5;i++){
        c.rotate(1.31);
        c.beginPath();c.moveTo(0,0);c.lineTo(.9,.23);c.lineTo(1.3,-.25);c.lineTo(2.1+.6*Math.sin(i*4),.42);
        c.strokeStyle='#1e1117';c.lineWidth=.39;c.stroke();
        c.strokeStyle=i%2?'#ffbc6e':'#ff581b';c.lineWidth=.12;c.stroke();
    }
    c.rotate(-6.55);
    glow(c,0,0,2.6,2.2,'#ff5720',.85+.15*Math.sin(27*t));
    if(!still){
        for(let i=0;i<9;i++){
            const f=(t*1.7+i/9)%1,dx=Math.sin(i*43.7)*f*3;
            const r=.68+2.8*f;
            c.globalAlpha=amount*(1-f)*.34;
            c.fillStyle=i%2?'#59545a':'#a5988c';
            c.beginPath();c.arc(dx,12*f,r,0,tau);c.fill();
            c.globalAlpha=amount*(1-f);
            glow(c,dx*.68,8*f,.28,.62,'#ffa14d');
        }
    }
    c.restore();
}
// The effects below are also used by the inspection simulator, in flight units.
function intercept(c,a,x,y,f,still){
    const tint=a.pilot.color;
    c.save();c.translate(x,y);
    c.rotate(Math.atan2(a.y-y,a.x-x)-Math.PI/2);
    const span=still?14:8+11*(1-(1-f)**3);
    c.globalAlpha*=still?.75:1-f*f;
    const g=c.createLinearGradient(0,-span,0,.6*span);
    g.addColorStop(0,tint+'ab');g.addColorStop(1,tint+'00');
    c.beginPath();c.arc(0,0,span,-2.94,-.2);c.lineTo(0,4);c.closePath();
    c.fillStyle=g;c.fill();
    c.save();c.clip();
    // A fine cellular lattice trails the bright edge of the interception.
    c.lineWidth=.28;c.strokeStyle='#e2ffff88';c.beginPath();
    for(let row=-2;row<=0;row++)for(let col=-2;col<=2;col++){
        const px=(col+(row%2)*.5)*6.93,py=row*6-3;
        for(let j=0;j<=6;j++){
            const x=px+Math.sin(j*tau/6)*4,y=py+Math.cos(j*tau/6)*4;
            if(j)c.lineTo(x,y);else c.moveTo(x,y);
        }
    }
    c.stroke();c.restore();
    arc(c,0,0,span,'#c9faff',1.45,-2.94,-.2);
    arc(c,0,0,span*.79,tint,.75,-2.76,-.38);
    glow(c,0,-span,span*1.3,4,tint);
    glow(c,0,0,11,11,tint);
    c.restore();
    if(f<.52){
        c.save();c.strokeStyle=tint;c.globalAlpha*=.7*(1-f/.52);c.lineWidth=1.4;
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y);c.stroke();c.restore();
    }
}
function tether(c,a,target,f,still){
    const dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy),color=a.pilot.color;
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(dy,dx));
    c.globalAlpha*=Math.min(1,(1-f)*4);
    for(const s of [-1,1]){
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(d*.5,s*10,d,0);
        c.lineWidth=3.2;c.strokeStyle=color+'30';c.stroke();
        c.lineWidth=.55;c.strokeStyle=color;c.stroke();
        for(let i=0;i<4;i++){
            const u=((still?.1:f*2)+i/4)%1;
            glow(c,d*u,s*20*u*(1-u),3.4,1.5,color);
        }
    }
    glow(c,d,0,11,11,color,.36);
    arc(c,d,0,still?11:9+5*((f*2)%1),color+'bb',.52);
    c.restore();
}
function field(c,x,y,r,f,still,color){
    c.save();c.translate(x,y);c.globalAlpha*=.86*(1-f);
    for(let j=0;j<2;j++){
        const q=still?.8:clamp((f-j*.16)*1.42);
        if(!q)continue;
        const radius=r*(1-(1-q)**2);
        c.rotate((j?-1:1)*f*1.7);
        for(let i=0;i<8;i++){
            c.rotate(tau/8);
            arc(c,0,0,radius,j?'#f7deff':color,j?.64:1.3,0,.64);
            glow(c,radius,0,3,3,color,.96);
        }
    }
    glow(c,0,0,r*.5,r*.5,color,.34);
    c.restore();
}
function firing(c,p,age,still){
    const amount=clamp(1-age/.19);
    if(!amount)return;
    const heavy=p.id==='revenant';
    for(const sign of [-1,1]){
        const x=sign*(heavy?4.38:4.5),y=heavy?-15.5:-4.2;
        glow(c,x,y,heavy?6:3,heavy?5:3,p.color,amount);
        if(!still){
            glow(c,x,y-2,1.75,heavy?9:5,p.color,amount);
            if(heavy)glow(c,x,y,9,.65,p.color,amount);
        }
    }
}
function round(c,b){
    const heavy=b.escort==='revenant',color=b.color;
    c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);
    glow(c,0,3,heavy?7:4,heavy?15:12,color,.77);
    const tail=heavy?19:13,r=heavy?3.8:1.72;
    const gradient=c.createLinearGradient(0,-4,0,tail);
    gradient.addColorStop(0,'#fffdf0');gradient.addColorStop(.38,color);gradient.addColorStop(1,color+'00');
    c.fillStyle=gradient;c.beginPath();c.moveTo(0,-6);c.lineTo(r,-1);c.lineTo(0,tail);c.lineTo(-r,-1);c.fill();
    if(heavy){
        c.strokeStyle='#fffacb';c.lineWidth=1.05;
        c.beginPath();c.ellipse(0,1.8,4.25,2,0,0,tau);c.stroke();
        glow(c,0,-1,2.5,5,color);
    }
    c.restore();
}

// A bounded history gives turns a curved wake even when gravity pulls sideways.
function wake(c,a,m,angle){
    const {ports}=rigs[a.pilot.id];
    const size=.91,cs=Math.cos(angle)*size,sn=Math.sin(angle)*size;
    c.save();c.lineCap='round';c.globalCompositeOperation='lighter';c.strokeStyle=a.pilot.color;
    for(let j=0;j<ports.length;j++){
        if(ports.length>2&&j%2)continue;
        const [x,y,r]=ports[j];
        let px=a.x+x*cs-y*sn,py=a.y+y*cs+x*sn;
        for(let i=0;i<m.count;i++){
            const q=m.trail[(m.head-i+9)%9],age=m.time-q.t;
            if(age>.26)break;
            const fade=1-age/.26;
            const nx=q.x+x*q.cs-y*q.sn,ny=q.y+y*q.cs+x*q.sn+age*120;
            c.globalAlpha=.54*fade*fade;c.lineWidth=(.4+1.08*r)*fade;
            c.beginPath();c.moveTo(px,py);c.lineTo(nx,ny);c.stroke();
            px=nx;py=ny;
        }
    }
    c.restore();
}
class Escorts {
    constructor(pilots,fallback){
        this.models=models;this.fallback=fallback;this.pilots=pilots;
        if(typeof Image==='undefined')return;
        for(const {id} of pilots){
            const img=new Image();
            img.decoding='async';
            img.onload=()=>models.set(id,img);
            img.src='engine/escorts/'+id+'.webp';
        }
    }
    static flyby(c,p,t,fallback){
        drives(c,p,t,.4,0,false,true);
        hull(c,p,t,fallback);
    }
    hull(c,p,t){hull(c,p,t,this.fallback)}
    round(c,b){round(c,b)}
    move(a,dt,still){
        const m=a.visual??={x:a.x,y:a.y,bank:0,thrust:0,time:0,fire:-10,aim:0,angle:0,
            signals:[],trail:Array.from({length:9},()=>({})),head:0,count:0,next:0};
        m.time+=dt;
        const vx=(a.x-m.x)/Math.max(.001,dt),vy=(a.y-m.y)/Math.max(.001,dt);
        m.x=a.x;m.y=a.y;
        for(let j=m.signals.length-1;j>=0;j--){
            const s=m.signals[j];
            if(m.time-s.t>=s.life)m.signals.splice(j,1);
        }
        if(still){m.bank=m.thrust=m.count=m.angle=0;return}
        const rig=rigs[a.pilot.id],ease=1-Math.exp(-dt*11);
        m.bank+=(Math.tanh(vx/240)*rig.roll-m.bank)*ease;
        m.thrust+=(clamp(Math.hypot(vx,vy)/295)-m.thrust)*ease;
        const tracking=clamp(1-(m.time-m.fire)/.48);
        const aim=m.bank*(1-tracking)+m.aim*tracking;
        m.angle+= (aim-m.angle)*(1-Math.exp(-dt*21));
        if(m.time>=m.next){
            m.head=(m.head+1)%9;m.count=Math.min(m.count+1,9);
            const q=m.trail[m.head];q.t=m.time;q.x=a.x;q.y=a.y;
            q.cs=Math.cos(m.angle)*.91;q.sn=Math.sin(m.angle)*.91;
            m.next=m.time+1/36;
        }
    }
    signal(a,target,radius,angle){
        const m=a.visual,id=a.pilot.id;
        if(angle!==undefined){
            m.fire=m.time;
            m.aim=Math.max(-.92,Math.min(.92,Math.atan2(Math.cos(angle),-Math.sin(angle))));
            return;
        }
        const life=id==='cherub'?1.12:id==='paladin'?.39:.73;
        m.signals.push({x:target.x,y:target.y,t:m.time,life,radius:radius||40});
    }
    draw(c,a,g){
        const m=a.visual,p=a.pilot,lights=g.lighting;
        const still=g.sky?.reduced,lean=lights?.lean,offline=a.solarJam>0;
        const t=still?0:g.elapsed,age=m?m.time-m.fire:Infinity;
        const turn=still?0:m?.angle||0,bank=m?.bank||0;
        const damageLevel=Math.max(offline?1:0,clamp((.62-g.player.hp/g.player.maxHp)*2.65));
        if(m){
            if(!still&&!offline)wake(c,a,m,turn);
            for(const s of m.signals){
                const f=(m.time-s.t)/s.life;
                if(p.id==='paladin')intercept(c,a,s.x,s.y,f,still);
                if(p.id==='cherub')tether(c,a,g.player,f,still);
                if(p.id==='ophanim'){
                    field(c,s.x,s.y,s.radius,f,still,p.color);
                    if(f<.35){
                        c.save();c.globalAlpha=.55*(1-f/.35);c.strokeStyle=p.color;c.lineWidth=1.25;
                        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(s.x,s.y);c.stroke();c.restore();
                    }
                }
            }
        }
        c.save();c.translate(a.x,a.y);c.rotate(turn);
        c.scale(.91*Math.cos(bank*1.12),.91);
        const kick=still?0:clamp(1-age/.21)**2;
        c.translate(0,kick*(p.id==='revenant'?2.35:.65));
        const boost=p.id==='valkyrie'?clamp(1-age/.46):0;
        drives(c,p,t,still?.15:.24+(m?.thrust||0)*.58+boost,bank,offline,lean);
        const layer=lights?lights.start(96,40):c;
        hull(layer,p,t,this.fallback,kick);
        lights?.finish(c,layer,a,40,turn);
        damage(c,p,t,damageLevel,still);
        if(age<.19)firing(c,p,age,still);
        if(m?.signals.length)glow(c,0,0,9,9,p.color,.6);
        c.restore();
    }
    // Local clock and mock targets only. Never call choose(), tick() or any game weapon.
    preview(c,view,elapsed,reduced){
        const {pilot:p,damage:scar,ability,turn}=view,id=p.id,color=p.color;
        const t=reduced?0:elapsed;
        for(let i=0;i<104;i++){
            const x=Math.sin(i*525)*426,y=Math.cos(i*184)*377;
            const r=i%8?1.1:1.9;
            c.fillStyle=i%8?'#bad9ff44':'#fff5d599';c.fillRect(x,y,r,r);
        }
        c.save();
        arc(c,0,0,319,color+'28',1.3);
        arc(c,0,0,359,'#e5bc732e',1.5);
        for(let i=0;i<96;i++){
            c.rotate(tau/96);
            c.fillStyle=i%8?color+'55':'#e4bd82bb';
            c.fillRect(-1,337,2,i%8?6:18);
        }
        c.restore();
        c.rotate(turn);
        const size=ability?10.4:17.7-2.2*Math.abs(Math.sin(2*turn));
        c.scale(size,size);
        const y=ability?7.5:-1;
        const demo={x:0,y,pilot:p};
        const period=id==='valkyrie'?.83:2.25;
        const phase=reduced?.25:(t+.36)%period;
        const shot=ability&&(id==='valkyrie'||id==='revenant');
        const age=shot?(reduced?.085:phase):Infinity;
        if(ability){
            if(id==='cherub'){
                const patient={x:0,y:-20};
                c.save();c.translate(0,-20);c.scale(.52,.52);
                this.hull(c,this.pilots[0],t);c.restore();
                tether(c,demo,patient,reduced?.28:phase/period,reduced);
            }else if(id==='ophanim'){
                for(let i=0;i<3;i++){
                    const x=(i-1)*7,dy=i===1?-24:-17;
                    arc(c,x,dy,1.65,'#ffbd866b',.27);
                    glow(c,x,dy,2,2,'#ffa159');
                }
                field(c,0,-20,13,phase/period,reduced,color);
            }else if(id==='paladin'){
                if(phase<1.1)intercept(c,demo,0,-13,phase/1.1,reduced);
                else{
                    const pos=-33+20*(phase-1.1)/(period-1.1);
                    glow(c,0,pos,1.9,5,'#ff9057');glow(c,0,pos,1.3,1.3,'#ffc57d');
                }
            }else if(shot){
                const heavy=id==='revenant',flight=heavy?.58:.48;
                if(phase<flight){
                    c.save();c.translate(0,-6-18*phase/flight);
                    c.scale(.6,.6);round(c,{x:0,y:0,vx:0,vy:-1,escort:id,color});c.restore();
                }else if(heavy&&phase<1.24){
                    const f=(phase-flight)/(1.24-flight);
                    glow(c,0,-24,13,10,color,1-f);
                    arc(c,0,-24,1+9*f,color+'af',.78*(1-f));
                }
            }
        }
        const kick=reduced?0:clamp(1-age/.21)**2;
        const bank=ability&&id==='valkyrie'?.16*Math.sin(t*3):0;
        c.translate(0,y+kick*1.4);c.rotate(bank);
        drives(c,p,t,ability?(id==='valkyrie'?1:.47):.12,bank,false,false);
        hull(c,p,t,this.fallback,kick);
        if(scar)damage(c,p,t,1,reduced);
        if(shot)firing(c,p,age,reduced);
    }
}
window.IcarusEscorts=Escorts;
})();
