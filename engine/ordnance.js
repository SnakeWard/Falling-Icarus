// High resolution munitions. Local -Y is the nose, (0,0) is the hit centre.
// Cache repeated material work, then rotate each round into its velocity vector.
(()=>{
'use strict';
const tau=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
const white='#fffbea',ink='#100e23',gold='#ffda83',chrome='#daecff';
const paths=new Map();
function paint(c,d,fill,line,w=.45){
    let p=paths.get(d);
    if(!p){p=new Path2D(d);paths.set(d,p)}
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
}
function line(c,x,y,u,v,color,width){
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function ring(c,r,color,w,start=0,end=tau){
    c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,start,end);c.stroke();
}
function bloom(c,x,y,w,h,color,power=1){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,white);g.addColorStop(.18,color);g.addColorStop(1,'transparent');
    c.globalAlpha*=power;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function gradient(c,r,stops){
    const g=c.createLinearGradient(-r,0,r,0);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
    return g;
}
function ball(c,r,color){
    const g=c.createRadialGradient(-r*.27,-r*.26,0,0,0,r);
    g.addColorStop(0,white);g.addColorStop(.19,'white');g.addColorStop(.48,color);
    g.addColorStop(.85,ink);g.addColorStop(1,color);
    c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,tau);c.fill();ring(c,r,white,.62);
}
function jet(c,x,y,r,h,color){
    c.save();c.translate(x,y);c.scale(r,h);
    const g=c.createLinearGradient(0,0,0,1);
    g.addColorStop(0,white);g.addColorStop(.18,color);g.addColorStop(1,'transparent');
    paint(c,'M-1 0Q-.85 .25 0 1Q.8 .34 1 0Z',g);
    paint(c,'M-.45 0L0 .52L.45 0Z',white);
    c.restore();
}
function missile(c,color,type){
    const metal=gradient(c,2.15,[ink,'#74889a',white,'#c5995e',ink]);
    const heavy=type==='heavyMissile',swarm=type==='swarm';
    const accent=heavy?'#ff6543':color;
    c.save();
    if(heavy){
        c.scale(1.28,1.21);
        for(const s of [-1,1]){
            c.save();c.scale(s,1);
            jet(c,2.63,4,.78,9,'#ff8332');
            paint(c,'M2 -2L3 -4L3.7 -1V4H2Z',metal,ink,.52);
            line(c,2.6,-1,2.6,3,gold,.48);
            c.restore();
        }
    }
    if(swarm)c.scale(.85,.84);
    jet(c,0,5,1.65,heavy?19:14,'#ff771f');
    for(let i=-1;i<=1;i+=2){
        c.save();c.scale(i,1);
        paint(c,swarm?'M1 0L4 -3L3 5L1 4Z':'M1 -2L4.4 4L4.4 7L1 4Z',accent,chrome,.49);
        if(heavy)paint(c,'M.8 -4L3 -2L3 0L1 -1Z',gold,ink);
        c.restore();
    }
    paint(c,'M0 -10L2 -4V4L1.5 6H-1.5L-2 4V-4Z',metal,ink,.48);
    paint(c,'M0 -10L2 -4H-2Z',accent,white,.38);
    paint(c,'M0 -9L.1 -4H-1.36Z',metal);
    line(c,-1.83,-3.4,1.83,-3.4,ink,.68);
    line(c,-1.62,-2.87,1.62,-2.87,gold,.35);
    paint(c,'M0 -2.4L1.1 -.4L0 1.27L-1.1 -.4Z',accent,ink,.38);
    if(!heavy&&!swarm){
        ring(c,1.24,gold,.3);
        paint(c,'M0 -1.3L.45 -.14L0 .82L-.45 -.14Z',white);
    }
    line(c,-2,2,2,2,ink,1.3);line(c,-1.8,2,1.8,2,gold,.56);
    bloom(c,0,6,4.7,6,'#ff8c24',.93);
    c.restore();
}
function friendlyPlate(c,type,color){
    const metal=gradient(c,3,[ink,'#fbd37b',white,'#985c32',ink]);
    const glass=gradient(c,2.6,[ink,color,white,color,ink]);
    if(type==='swarm'||type==='mini_homing'||type==='heavyMissile'){
        missile(c,color,type);return;
    }
    if(type==='crescent'){
        c.save();
        for(let i=2;i>=0;i--){
            c.globalAlpha=i===0?1:.19/i;
            c.save();c.translate(0,i*4);
            paint(c,'M-20 8Q0 -15 20 8Q0 -4 -20 8Z',color,i?null:ink,.64);
            paint(c,'M-20 8Q0 -15 20 8Q0 -11 -20 8Z',white);
            paint(c,'M-14 6Q0 -7 14 6',null,white,.5);
            c.restore();
        }
        bloom(c,0,-1,10,5,color,.72);
        c.restore();return;
    }
    if(type==='cherub'){
        ball(c,6.6,color);
        for(const sign of [-1,1]){
            c.save();c.rotate(sign*.64);
            c.strokeStyle=sign===1?gold:white;c.lineWidth=.82;c.beginPath();
            c.ellipse(0,0,11,3.35,0,0,tau);c.stroke();c.restore();
        }
        ring(c,5.7,ink,.61);
        ring(c,5.3,gold,.46);
        paint(c,'M0 -7L1.7 -2L6 0L1.7 2L0 7L-1.7 2L-6 0L-1.7 -2Z',white,ink,.35);
        ball(c,1.91,color);
        return;
    }
    if(type==='flak'){
        jet(c,0,6,2.8,14,'#ff7619');
        paint(c,'M0 -8L3.6 -3V5L2 7H-2L-3.6 5V-3Z',metal,ink,.5);
        paint(c,'M0 -8L3.4 -3H-3.4Z',white);
        for(let i=-2;i<=4;i+=3){
            line(c,-3.6,i,3.6,i,ink,1.8);line(c,-3.1,i,3.1,i,color,.88);
        }
        paint(c,'M0 -4L1.48 0L0 4L-1.48 0Z',ink,gold,.32);
        line(c,0,-1.7,0,1.7,white,.52);
        bloom(c,0,-4,6,4,color,.61);return;
    }
    if(type==='shotgun'){
        jet(c,0,0,3.3,15,color);
        paint(c,'M0 -6L3.6 0L0 5L-3.6 0Z',metal,color,.72);
        paint(c,'M0 -5L1.35 .4L0 5L-1.35 .4Z',white);
        line(c,-3,0,3,0,color,.68);
        return;
    }
    if(type==='railgun'){
        jet(c,0,3,3.8,25,color);
        paint(c,'M0 -14L4.5 2L3.5 6H-3.5L-4.5 2Z',glass,white,.78);
        paint(c,'M0 -13L1.35 3L0 7L-1.35 3Z',white);
        for(const s of [-1,1]){
            c.save();c.scale(s,1);
            paint(c,'M2 -6L4.3 2L9 16L4.4 7L2.6 5Z',metal,color,.44);
            line(c,3.4,1,5.15,7,chrome,.46);
            c.restore();
        }
        line(c,-3.5,4,3.5,4,ink,1.6);
        line(c,-3.5,4,3.5,4,chrome,.68);
        bloom(c,0,6,9,2.1,color,.78);
        return;
    }
    if(type==='pulse_laser'||type==='large_beam'||type==='cryo_laser'){
        jet(c,0,-4,2.25,31,color);
        paint(c,'M0 -12Q4 -1 0 10Q-4 -1 0 -12Z',glass,color,.7);
        line(c,0,-9,0,13,white,.92);
        for(const s of [-1,1])line(c,s*2,-1,s*1.4,8,color,.6);
        bloom(c,0,-3,5,7,color,.61);
        return;
    }
    const solid=type==='gatling';
    jet(c,0,2,1.8,solid?22:17,solid?'#ff6523':color);
    paint(c,'M0 -10L2.3 0L1.8 5H-1.8L-2.3 0Z',solid?metal:glass,color,.44);
    paint(c,'M0 -10L1.35 0L0 7L-1.35 0Z',white);
    if(solid){
        line(c,-2,2.9,2,2.9,ink,1.25);line(c,-1.8,4.5,1.8,4.5,white,.85);
    }else if(type==='multi_stream'){
        paint(c,'M-3 1L0 4L3 1M-2.5 5L0 7.5L2.5 5',null,color,.73);
    }else paint(c,'M-3 -1L-2 5L0 2L2 5L3 -1L0 1Z',white);
}
// Hostiles have a high-contrast rim. Only destructible threats receive the
// four separated interception brackets, drawn at the true collision radius.
const forms={
    pulse:'M0 -6Q9 -2 0 10Q-9 -2 0 -6',
    fork:'M0 -6L5 6L0 2L-5 6Z',
    needle:'M0 -9L2.85 0L0 15L-2.85 0Z',
    ribbon:'M0 -7Q9 -5 3 5Q1 8 4 12Q-8 7 -4 1Q-2 0 0 -7',
    scythe:'M-8 3Q0 -6 8 3Q0 -15 -8 3',
    shard:'M0 -6L4 2L-3 6Z',
    dart:'M0 -9L4.6 6L0 3L-4.6 6Z',
    diamond:'M0 -7L4.9 0L0 7L-4.9 0Z',
    gate:'M0 -6L5 -3V3L0 6L-5 3V-3Z',
    shell:'M0 -8L6 -5V5L0 8L-6 5V-5Z',
    hound:'M0 -7L6 6L2 4L0 12L-2 4L-6 6Z',
    hornet:'M0 -8L3 -3L6 6L2 3L0 10L-2 3L-6 6L-3 -3Z',
    seed:'M0 -8L6 0L0 8L-6 0Z',
    mine:'M0 -9L3 -3L9 0L3 3L0 9L-3 3L-9 0L-3 -3Z',
    ionBolt:'M0 -10L6 0L0 12L-6 0Z',
    railShell:'M0 -16L7 -4V9L0 17L-7 9V-4Z',
    plasma:'M0 -6Q9 -4 5 5L2 2L-2 14Q-10 -2 0 -6',
    gatlingPulse:'M0 -7L2 1L0 15L-2 1Z'
};
const spin={mine:3,seed:4,vortex:5,scythe:8};
function hostilePlate(c,kind,color){
    if(kind==='pulseRing'||kind==='ring'){
        const r=kind==='ring'?5:7;
        ring(c,r,ink,4);ring(c,r,color,2.8);ring(c,r-.9,white,.86);
        for(let j=0;j<4;j++){c.rotate(tau/4);ring(c,r+.5,white,.95,0,.62)}
    }else if(kind==='vortex'){
        for(let j=0;j<3;j++){
            c.rotate(tau/3);
            paint(c,'M-1 0Q-8 -3 0 -9Q-4 -4 3 -2Z',color,white,.73);
        }
    }else if(forms[kind]){
        const shape=forms[kind];
        const glass=gradient(c,5,[ink,color,white,color,ink]);
        if(kind==='hornet'||kind==='hound')jet(c,0,5,2,13,'#ff822b');
        if(kind==='railShell')jet(c,0,7,3.2,37,color);
        paint(c,shape,glass,ink,2);
        paint(c,shape,null,white,.88);
        c.save();c.scale(.58,.64);paint(c,shape,color);c.restore();
        if(kind==='railShell'||kind==='shell'){
            for(let i=-1;i<=1;i++)line(c,-5,i*3,5,i*3,ink,1.5);
            line(c,0,-6,0,8,white,1.52);
        }else if(kind==='plasma'||kind==='gate')ball(c,3.2,color);
        else paint(c,'M0 -4L1.6 0L0 4L-1.6 0Z',white);
    }else{
        ball(c,5,color);
        if(kind==='heavy'){
            ring(c,6.3,color,1.5);ring(c,6.9,white,.62);
            for(let j=0;j<4;j++){c.rotate(tau/4);ring(c,5,ink,1.4,.32,1.15)}
        }
    }
}
class Ordnance{
    constructor(game){this.g=game;this.tiles=new Map()}
    plate(c,type,color,enemy=false){
        const key=(enemy?'h':'p')+type+color;
        let img=this.tiles.get(key);
        if(!img){
            img=document.createElement('canvas');
            img.width=192;img.height=256;
            const b=img.getContext('2d');
            b.scale(4,4);b.translate(24,19);
            b.lineCap='round';b.lineJoin='round';
            const r=type==='crescent'?20:type==='railShell'?13:enemy?10:7;
            bloom(b,0,0,r,type==='crescent'?6:r*1.28,color,enemy?.74:.51);
            if(enemy)hostilePlate(b,type,color);
            else friendlyPlate(b,type,color);
            if(this.tiles.size>=96)this.tiles.delete(this.tiles.keys().next().value);
            this.tiles.set(key,img);
        }
        c.drawImage(img,-24,-19,48,64);
    }
    trail(c,b,samples,color,width){
        if(!samples?.length||this.g.sky.reduced)return;
        c.save();c.lineCap='round';c.strokeStyle=color;
        let x=b.x,y=b.y;
        const step=this.g.lighting?.lean?2:1;
        for(let i=samples.length-1;i>=0;i-=step){
            const f=(i+1)/samples.length,q=samples[i];
            c.globalAlpha=.59*f*f;c.lineWidth=.45+width*f;
            c.beginPath();c.moveTo(x,y);c.lineTo(q.x,q.y);c.stroke();
            x=q.x;y=q.y;
        }
        c.restore();
    }
    friendly(c,b){
        if(!b.art&&!b.isMissile)return false;
        if(b.age<0)return true;
        const still=this.g.sky.reduced;
        const t=still?0:b.age??this.g.elapsed;
        const type=b.isMissile?(b.missileSize==='heavy'?'heavyMissile':'mini_homing'):b.art;
        let color=b.color;
        if(type==='railgun'){
            // Keep the existing expanding pressure rings and spent trail.
            this.g.drawRailSlug(c,b);
            if(b.spent)return true;
        }
        if(type==='embers'){
            this.field(c,b,t);return true;
        }
        if(type==='shotgun'&&!b.path)color=['#ff9444','#ffd365','#fff1b9'][b.row]||color;
        if(b.boost)color='#ffe165';
        else if(type==='railgun'&&b.cryo&&!b.path)color='#8cf9ff';
        if(b.trail)this.trail(c,b,b.trail,b.isMissile?'#dcd2c8':color,b.missileSize==='heavy'?3.1:1.65);
        c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);
        const level=b.level||1;
        if(b.dart){
            const k=(level-1)/(level+7),scale=(b.mini?.78:1)*(b.boost?1.18:1);
            c.scale(scale*(1+.38*k),scale*(1+k)*(type==='pulse_laser'?1.14:1));
        }else if(type==='shotgun'){
            const scale=(b.boost?1.17:1)*(1+.016*Math.min(level-1,12));
            c.scale(scale,scale);
            if(level>=6)line(c,-4.25,0,4.25,0,white,.72);
        }else if(type==='crescent'){
            c.scale(b.span/20,1);
            if(b.path==='echo')paint(c,'M-16 13Q0 -2 16 13',null,color,.78);
        }else if(type==='cherub'){
            c.rotate(t*2.1);
            if(b.mini)c.scale(.78,.78);
            if(b.path==='carrier')for(let i=0;i<3;i++){
                c.rotate(tau/3);c.save();c.translate(12,0);ball(c,1.62,color);c.restore();
            }
            if(b.path==='volatile')ring(c,13+Math.sin(t*12),color,.82);
        }else if(type==='swarm'){
            if(b.mini)c.scale(.68,.68);
            else if(b.path==='heavy')c.scale(1.55,1.22);
            if(b.brood)for(const s of [-1,1])line(c,4*s,1,4*s,6,gold,1.45);
        }
        this.plate(c,type,color);
        if(b.cryo&&!b.dart&&type!=='crescent')line(c,-1.9,1,1.9,1,'#96fcff',.8);
        c.restore();
        return true;
    }
    field(c,b,t){
        const r=b.radius,f=clamp(1-b.age/b.life),p=this.g.destruction?.plumes;
        c.save();c.translate(b.x,b.y);
        if(p){
            c.save();c.rotate(t*.32);c.globalAlpha=f*.28;
            c.drawImage(p.ash,-r,-r,2*r,2*r);
            c.globalCompositeOperation='lighter';c.globalAlpha=f*.53;
            c.rotate(-t*.65);c.drawImage(p.hot,-r,-r,2*r,2*r);c.restore();
        }
        c.globalAlpha=.73*f;
        ring(c,r,b.color,.9);
        const n=this.g.lighting?.lean?10:18;
        for(let i=0;i<n;i++){
            c.rotate(2.4);
            const dist=r*((t*.53+i*.382)%1);
            line(c,dist,0,dist+2.8,-.66,i%3?b.color:white,.96);
        }
        c.restore();
    }
    hostile(c,b){
        const still=this.g.sky.reduced,t=still?0:b.age||0;
        const type=b.kind||'orb',color=b.color||'#ff7744',r=b.radius;
        if(b.wake)this.trail(c,b,b.wake,color,2);
        c.save();c.translate(b.x,b.y);
        c.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2+t*(spin[type]||0));
        if(type==='ionBolt'){
            c.save();c.lineJoin='round';c.strokeStyle=color;c.lineWidth=1.35;
            c.beginPath();c.moveTo(0,3);
            for(let i=1;i<=9;i++)c.lineTo(Math.sin(i*4+t*21)*3.75,i*5.8);
            c.stroke();c.restore();
        }
        c.save();
        if(!b.alien){
            const size=r/(type==='heavy'?6.1:5.1);
            c.scale(size,size);
        }
        this.plate(c,type,color,true);
        c.restore();
        if(b.breakable){
            c.rotate(t*2);
            const warn=type==='mine'&&b.age>=2;
            for(let i=0;i<4;i++){
                c.rotate(tau/4);
                ring(c,r+3,ink,3.1,.18,1.39);
                ring(c,r+3,warn?'#ffca65':white,1.55,.18,1.39);
            }
            ring(c,2,ink,2.25);
            if(warn)ring(c,1.3,white,1);
        }
        c.restore();
    }
    beam(c,b){
        const r=clamp(b.life/b.maxLife),w=b.width*(.65+.35*r);
        const dx=b.x2-b.x1,dy=b.y2-b.y1,len=Math.hypot(dx,dy);
        const t=this.g.sky.reduced?0:1-r;
        c.save();c.translate(b.x1,b.y1);c.rotate(Math.atan2(dy,dx));
        c.globalCompositeOperation='lighter';c.globalAlpha=.36*r;
        c.fillStyle=gradientAcross(c,w*1.22,b.color);
        c.fillRect(0,-w*1.22,len,w*2.44);
        c.globalAlpha=.75*r;
        line(c,0,0,len,0,b.color,w*.72);
        line(c,0,0,len,0,'white',w*.27);
        for(const s of [-1,1]){
            c.globalAlpha=.71*r;c.strokeStyle=b.cryo?'#b4ffff':b.color;c.lineWidth=b.cryo?1.15:.83;
            c.beginPath();c.moveTo(0,0);
            for(let i=0;i<len;i+=12){
                const p=i*.071-t*7;
                c.lineTo(i,s*w*(.44+.26*Math.sin(p)));
                if(b.cryo&&i%48===0){
                    c.lineTo(i+4,s*w*.96);c.lineTo(i+8,s*w*.53);
                }
            }
            c.stroke();
        }
        bloom(c,0,0,30,17,b.color,r);
        c.restore();
    }
    lightning(c,b){
        const dx=b.x2-b.x1,dy=b.y2-b.y1,len=Math.hypot(dx,dy),n=Math.max(3,Math.ceil(len/13));
        const f=clamp(b.life/.18),t=this.g.sky.reduced?0:Math.floor(f*5);
        c.save();c.translate(b.x1,b.y1);c.rotate(Math.atan2(dy,dx));
        c.lineJoin='round';c.lineCap='round';c.globalCompositeOperation='lighter';
        c.beginPath();c.moveTo(0,0);
        for(let j=1;j<n;j++){
            const x=len*j/n,y=5.3*Math.sin(j*7.89+t*4)+3.1*Math.cos(j*3.3-t);
            c.lineTo(x,y);
            if(j%4===2&&j<n-1){
                c.lineTo(x+6,y*1.66);c.lineTo(x+9,y*1.6);c.lineTo(x+15,y*2.5);
                c.moveTo(x,y);
            }
        }
        c.lineTo(len,0);
        for(const width of [9,3.3,1.05]){
            c.globalAlpha=clamp(1.8*f/width);c.lineWidth=width;
            c.strokeStyle=width<2?white:b.color;c.stroke();
        }
        bloom(c,len,0,13,13,b.color,f);
        c.restore();
    }
    column(c,h){
        const w=h.width,t=this.g.sky.reduced?0:this.g.elapsed;
        c.save();c.translate(h.x,0);c.globalAlpha*=.53;
        c.lineWidth=1.1;c.strokeStyle=white;
        for(let j=0;j<4;j++){
            c.beginPath();
            for(let y=0;y<this.g.height;y+=9){
                const x=w*(.12+.044*j)*Math.sin(t*9+y*.033+j*1.57);
                c.lineTo(x,y);
            }
            c.stroke();
        }
        c.restore();
    }
}
function gradientAcross(c,r,color){
    const g=c.createLinearGradient(0,-r,0,r);
    g.addColorStop(0,'transparent');g.addColorStop(.5,color);g.addColorStop(1,'transparent');
    return g;
}
window.IcarusOrdnance=Ordnance;
})();
