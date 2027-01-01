// Moving parts around the hull. All measurements use the player's flight
// coordinates. These effects only read combat state and never advance it.
(()=>{
'use strict';
const tau=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x));
const ink='#100f19',brass='#ffc879',pearl='#fff5d8';
const shapes=new Map();
function trace(c,d,fill,edge,width=.26){
    let path=shapes.get(d);
    if(!path){path=new Path2D(d);shapes.set(d,path)}
    if(fill){c.fillStyle=fill;c.fill(path)}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(path)}
}
function ring(c,x,y,r,paint,w=.29,a=0,b=tau){
    c.strokeStyle=paint;c.lineWidth=w;
    c.beginPath();c.arc(x,y,r,a,b);c.stroke();
}
function metal(c,r){
    const grad=c.createLinearGradient(-r,0,r,0);
    [ink,'#caa369','#fff5d8','#795238','#292132','#e7bd79','#fffadf','#4c302a']
        .forEach((color,i)=>grad.addColorStop(i/7,color));
    return grad;
}
function jewel(c,x,y,r,tint){
    const glass=c.createRadialGradient(x-r*.27,y-r*.37,0,x,y,r);
    glass.addColorStop(0,'#ffffff');glass.addColorStop(.38,tint);glass.addColorStop(1,'#110d23');
    c.fillStyle=glass;c.beginPath();c.arc(x,y,r,0,tau);c.fill();ring(c,x,y,r,brass,.17);
}
function buffer(size){
    const el=document.createElement('canvas');el.width=el.height=size;
    return el.getContext('2d');
}
const lights=new Map();
function glow(c,x,y,w,h,color,strength){
    if(strength<=.005)return;
    let img=lights.get(color);
    if(!img){
        const b=buffer(64);
        const ramp=b.createRadialGradient(32,32,0,32,32,32);
        ramp.addColorStop(0,'white');ramp.addColorStop(.15,color);
        ramp.addColorStop(.5,color+'62');ramp.addColorStop(1,color+'00');
        b.fillStyle=ramp;b.fillRect(0,0,64,64);img=b.canvas;
        if(lights.size>=64)lights.delete(lights.keys().next().value);
        lights.set(color,img);
    }
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(strength);
    c.drawImage(img,x-w,y-h,w*2,h*2);c.restore();
}
const drives=[
    [[0,2.85]],                              // Ion
    [[-3.65,1.8],[3.65,1.8]],               // Verniers
    [[-4.45,1.12],[0,2.32],[4.45,1.12]],   // Stabilizer
    [[-2.55,2.32],[2.55,2.32]],             // Fusion
    [[-4.1,1.74],[0,1.94],[4.1,1.74]]      // Trinity
];
const sights=[
    'M-1 0L0 -1.9L1 0L0 2Z','M0 -2.4L1.5 1.8L0 .7L-1.2 1.8Z',
    'M0 -2Q2 0 0 2Q.9 0 0 -2Z','M-1 -1.2L0 -2L1 -1.2V1.2L0 2L-1 1.2Z',
    'M0 -2.5L.5 -.4L1.6 0L.5 .4L0 2.5L-.5 .4L-1.6 0L-.5 -.4Z',
    'M0 -1.7Q2.4 0 0 1.7Q-2.4 0 0 -1.7Z'
];
const glasswork={
    teardrop:'M0 -5.8Q5.1 .1 0 4Q-5.1 .1 0 -5.8Z',
    slit:'M-3.6 -.6Q0 -2.5 3.6 -.6L3 .8L0 1.6L-3 .8Z',
    twin:'M-2.9 1L-1.7 -3.4L-.45 -1.2V2.8H-2.6Z M2.9 1L1.7 -3.4L.45 -1.2V2.8H2.6Z',
    cathedral:'M0 -6L2.35 -1.75V2.3L0 3.6L-2.35 2.3V-1.75Z',
    lancet:'M0 -6.6Q3 -3 2 3H-2Q-3 -3 0 -6.6Z',
    fan:'M0 3L-3.7 -2L-2.9 -3.6L-1.2 -1.6L0 -6L1.2 -1.6L2.9 -3.6L3.7 -2Z',
    oculus:'M0 -3.15A3.15 3.15 0 1 1 0 3.15A3.15 3.15 0 1 1 0 -3.15Z'
};
const gunStyles={
    gatling:'rotary',pulse_laser:'pulse',large_beam:'lens',railgun:'rail',
    flak:'flak',shotgun:'scatter',swarm:'rack',missile_barrage:'salvo',crescent:'bow',
    cherub:'rose',mini_homing:'rack',cryo_laser:'rail',chain_lightning:'fork',
    micro_spread:'scatter',multi_stream:'twin'
};
const socketCount={rotary:3,pulse:2,rail:2,lens:1,flak:1,scatter:3,rack:2,salvo:3,bow:2,fork:2,twin:2,rose:1};
function styleFor(item){return gunStyles[item.base||item.id]||'twin'}
// Static precision work is shared by every instance of a weapon.
function forgeGun(b,type,tint,caseArt){
    const gold=metal(b,2.1),n=socketCount[type];
    const tube=type==='flak'||type==='scatter',rack=type==='rack'||type==='salvo';
    const bow=type==='bow'||type==='fork';
    const tubeLen=type==='rail'?14.2:tube?8.5:11;
    if(bow){
        for(const s of [-1,1]){
            b.save();b.scale(s,1);
            trace(b,type==='bow'?'M0 -2Q5 -5 3 -11Q2 -6 0 -5Z':'M0 -3L3 -8L2 -12L1.2 -7Z',gold,ink);
            trace(b,'M.65 -4Q2.9 -6.5 2.65 -9.5',null,tint,.52);
            b.restore();
        }
    }else if(rack){
        trace(b,'M-2.8 -6L-2 -8H2L2.8 -6V1H-2.8Z',gold,ink);
        b.fillStyle=ink;b.fillRect(-2.4,-6.7,4.8,6.2);
        for(let j=0;j<2;j++)for(let i=0;i<n;i++)jewel(b,((i+.5)/n-.5)*4.9,-5.25+j*3,n===2?1:.72,tint);
    }else if(type==='lens'||type==='rose'){
        trace(b,'M-2.5 -7L0 -10L2.5 -7L1 -1H-1Z',gold,ink);
        jewel(b,0,-6.2,1.82,tint);
        ring(b,0,-6.2,2.14,pearl,.26);
    }else{
        const spread=tube?4.1:3.2;
        for(let i=0;i<n;i++){
            const r=spread/n*.46,mid=spread*((i+.5)/n-.5);
            b.save();b.translate(mid,0);
            if(type==='scatter')b.rotate(mid*.068);
            const len=tubeLen+((type==='rotary'||type==='scatter')&&i===1?.86:0);
            b.fillStyle=ink;b.fillRect(-r-.14,-len-.2,2*r+.28,len);
            b.fillStyle=metal(b,r);b.fillRect(-r,-len,2*r,len);
            b.fillStyle='#151623';b.fillRect(-r*.64,-len,r*1.28,len-3);
            b.fillStyle=tint;b.fillRect(-r*.26,-len,r*.52,len-4);
            for(let j=1;j<=3;j++){
                b.fillStyle=metal(b,r);
                b.fillRect(-r,-len+1.2*j,2*r,.36);
            }
            b.fillStyle=pearl;b.fillRect(-r,-len,r*2,.44);
            b.restore();
        }
        if(type==='rotary'||tube||type==='pulse'){
            b.fillStyle=gold;
            for(let j=0;j<(type==='pulse'?4:2);j++)b.fillRect(-spread*.57,-tubeLen+1+j*1.32,spread*1.14,.72);
        }
        if(type==='rail')trace(b,'M0 -13V-3',null,tint,.41);
    }
    // Fit a ferrule, cooling ribs or paired focusing prongs to the actual bore.
    if(!bow&&!rack&&type!=='lens'&&type!=='rose'){
        const end=type==='rail'?-14.2:tube?-8.5:-11;
        b.save();b.translate(0,end);
        if(type==='rail'||type==='pulse'){
            for(const side of [-1,1]){
                b.save();b.scale(side,1);
                trace(b,'M.58 6L1.25 -.7L1.9 -1.3L2 3L1.48 6Z',gold,ink,.16);
                trace(b,'M1.34 4L1.58 .17',null,tint,.34);
                b.restore();
            }
        }else{
            b.fillStyle=ink;b.fillRect(-2.22,.65,4.44,1.7);
            b.fillStyle=gold;b.fillRect(-2.32,.79,4.64,.46);
            for(let i=0;i<n;i++){
                b.fillStyle=tint;b.fillRect(-1.78+3.7*i/n,1.55,2.6/n,.34);
            }
        }
        b.restore();
    }
    if(caseArt){
        b.drawImage(caseArt,-2.2,-3.9,4.4,10.45);
        glow(b,0,.2,.82,2.64,tint,.86);
        return;
    }
    trace(b,'M-1.8 -3.5L0 -4.4L1.8 -3.5L2.1 1.1L1 5L0 6.6L-1 5L-2.1 1.1Z',gold,ink,.38);
    trace(b,'M0 -3L1.2 -1.5L.8 2L0 4L-.8 2L-1.2 -1.5Z',ink,brass,.27);
    trace(b,'M0 -2.4L.6 -1L0 2.8L-.6 -1Z',tint,pearl,.11);
    b.fillStyle=pearl;for(let i=0;i<3;i++)b.fillRect(-1.35,i*.77,2.7,.18);
}
class Starfighter{
    constructor(){
        this.guns=new Map();
        this.hardware={};
        for(const key of ['turbine','carriage']){
            const art=new Image();
            art.onload=()=>{
                this.hardware[key]=art;
                if(key==='carriage')this.guns.clear();
            };
            art.src='engine/frames/'+key+'.webp';
        }
        this.fired=new WeakMap();
    }
    bindInspection(game){
        const dialog=this.dialog=document.getElementById('ship-view');
        const get=q=>dialog.querySelector(q);
        const canvas=get('canvas'),angle=get('input');
        const show={motion:!game.sky.reduced,shield:false,fire:false};
        const toggles=get('footer').querySelectorAll('button');
        const update=()=>{
            for(const btn of toggles)btn.setAttribute('aria-pressed',String(show[btn.dataset.toggle]));
        };
        let turn=0,origin=null,time=0,previous=0;
        const rotate=degrees=>{
            turn=((degrees+180)%360+360)%360-180;
            if(degrees===180)turn=180;
            angle.value=String(Math.round(turn));
        };
        for(const btn of toggles)btn.onclick=()=>{
            const key=btn.dataset.toggle;
            show[key]=!show[key];
            if(key==='fire'&&show.fire)show.motion=true;
            if(key==='motion'&&!show.motion)show.fire=false;
            update();
        };
        get('[data-close]').onclick=()=>dialog.close();
        get('[data-reset]').onclick=()=>rotate(0);
        angle.oninput=()=>rotate(Number(angle.value));
        canvas.onpointerdown=e=>{
            canvas.setPointerCapture(e.pointerId);origin={turn,x:e.clientX};
        };
        canvas.onpointermove=e=>{
            if(origin&&canvas.hasPointerCapture(e.pointerId))rotate(origin.turn+(e.clientX-origin.x)*360/canvas.clientWidth);
        };
        canvas.onlostpointercapture=()=>origin=null;
        canvas.ondblclick=()=>rotate(0);
        const launch=document.getElementById('inspect-frame');
        launch.onclick=()=>{
            if(!game.player||game.state!=='hangar')return;
            const p=game.player;
            const name=slot=>SHIP_MODULES[slot].find(m=>m.id===p.modules[slot]).name;
            get('h2').textContent=name('hull');
            get('[data-fit]').textContent=name('wings')+'  ·  '+name('thruster');
            get('[data-weapons]').textContent=PRIMARY_WEAPONS[p.primary.id].name+'  ·  '+SECONDARY_WEAPONS[p.secondary.id].name;
            time=0;previous=game.elapsed;rotate(0);show.fire=false;update();
            dialog.showModal();this.inspect();
        };
        // The inspection clock and firing demonstration are visual only.
        // Use the normal render loop to avoid running a second frame timer.
        this.inspect=()=>{
            if(!dialog.open)return;
            if(game.state!=='hangar'){dialog.close();return}
            if(show.motion)time+=Math.min(.08,Math.max(0,game.elapsed-previous));
            previous=game.elapsed;
            const c=canvas.getContext('2d'),p=game.player;
            c.clearRect(0,0,1080,1080);c.save();c.translate(540,540);
            for(const radius of [394,418,470])ring(c,0,0,radius,'#ffe2a22e',1.7);
            c.save();
            for(let j=0;j<96;j++){
                c.rotate(tau/96);c.fillStyle=j%8?'#a3c6f340':'#e5c48b88';
                c.fillRect(-1,448,2,j%8?8:22);
            }
            c.restore();c.rotate(turn*Math.PI/180);c.scale(10.8,10.8);
            const ghost={...p,x:0,y:0,shield:show.shield?p.maxShield:0,invulnTimer:0,vx:0,vy:0,
                displayTime:time,bank:.16*Math.sin(time*1.28),orbAngle:time*1.2,
                demonstrate:show.fire,solarJam:0,overpowerTimer:0};
            game.drawPlayer(c,ghost);c.restore();
        };
    }
    fire(mount,time,target,x,y){
        const aim=target?Math.atan2(target.x-x,y-target.y):0;
        this.fired.set(mount,{time,angle:Math.max(-.86,Math.min(.86,aim)),id:mount.weaponId||mount.id});
    }
    weapon(c,mount,item,t,small,offline,preview){
        const type=styleFor(item),color=offline?'#de5835':item.color;
        const key=type+color;
        let art=this.guns.get(key);
        if(!art){
            const b=buffer(240);
            b.translate(120,160);b.scale(10,10);b.lineJoin='round';
            forgeGun(b,type,color,this.hardware.carriage);
            art=b.canvas;
            if(this.guns.size>=48)this.guns.delete(this.guns.keys().next().value);
            this.guns.set(key,art);
        }
        const shot=t>0?this.fired.get(mount):null;
        const demoCycle=Math.min(1.7,Math.max(.23,item.baseCooldown||.8));
        const age=preview?(t+(small?.25:0))%demoCycle:shot?.id===item.id?t-shot.time:Infinity;
        const kick=offline||age<0?0:clamp(1-age/.16)**2;
        const heat=type==='pulse'?mount.heat||0:0;
        const muzzle=type==='rail'?-14:type==='lens'||type==='rose'?-7:type==='rack'||type==='salvo'?-6:-10;
        c.save();
        if(small)c.scale(.63,.54);
        c.translate(0,kick*(small?1:2.05));
        c.drawImage(art,-12,-16,24,24);
        if(type==='rotary'){
            // Travelling highlights on the spinning barrel cluster.
            c.save();c.translate(0,-8.35);
            for(let j=0;j<3;j++){
                const phase=j*tau/3+clamp(1-age/.26)*4;
                if(Math.cos(phase)<0)continue;
                c.fillStyle=kick?pearl:brass;c.fillRect(1.56*Math.sin(phase)-.13,0,.26,3.42);
            }
            c.restore();
        }
        if(heat)glow(c,0,-6,3,6,'#ff5528',heat*.9);
        if(preview&&age<.29){
            const travel=age/.29,spread=type==='scatter'||type==='rack'||type==='salvo';
            const id=item.base||item.id;
            if(this.ordnance&&(type==='lens'||id==='cryo_laser')){
                this.ordnance.beam(c,{x1:0,y1:muzzle,x2:0,y2:muzzle-24,width:2,color,life:1-travel,maxLife:1,cryo:id==='cryo_laser'});
            }else if(this.ordnance&&type==='fork'){
                this.ordnance.lightning(c,{x1:0,y1:muzzle,x2:1,y2:muzzle-21,color,life:(1-travel)*.18});
            }else for(let i=spread?-1:0;i<=(spread?1:0);i++){
                const y=muzzle-2-18*travel,x=i*(1.6+travel*4);
                if(this.ordnance){
                    c.save();c.globalAlpha*=clamp((1-travel)*3);
                    c.translate(x,y);c.rotate(i*.19);c.scale(.43,.43);
                    this.ordnance.plate(c,id==='missile_barrage'?'heavyMissile':id,color);
                    c.restore();
                }else glow(c,x,y,1.37,type==='rail'?7:3.1,color,1-travel);
            }
        }
        if(kick){
            const energy=type==='rail'||type==='lens'||type==='pulse';
            c.save();c.translate(0,muzzle);
            glow(c,0,0,energy?8:5,4,color,kick);
            glow(c,0,-3,1.4,energy?10:6,pearl,kick);
            if(energy)glow(c,0,0,11,.42,color,kick);
            else{
                c.globalAlpha*=kick;
                trace(c,'M0 -7L.8 -1L4 -3L1 0L0 1L-1 0L-4 -3L-.8 -1Z',pearl,color,.25);
            }
            c.restore();
        }
        c.restore();
    }
    orb(c,p,orb,item,angle,t,preview=false){
        const offline=p.solarJam>0||orb.solarJam>0;
        const color=offline?'#e35428':item.color;
        const shot=t>0&&p.displayTime===undefined?this.fired.get(orb):null;
        const aim=preview?.38*Math.sin(t*2+angle):(shot?.angle||0)*clamp(1-(t-(shot?.time||0))*.8);
        const petals=2+socketCount[styleFor(item)];
        c.save();
        c.rotate(aim);
        c.save();c.translate(0,-2.7);
        this.weapon(c,orb,item,t,true,offline,preview);c.restore();
        const gold=metal(c,6);
        c.fillStyle=ink;c.beginPath();c.arc(0,0,5.25,0,tau);c.fill();
        ring(c,0,0,5,gold,.86);
        c.save();c.rotate(angle*.5-t*.9);
        for(let i=0;i<petals;i++){
            c.rotate(tau/petals);
            trace(c,'M-2 4.5Q0 5.7 2 4.5L0 7.1Z',gold,ink,.3);
            ring(c,0,0,5.9,color,.5,-.31,.31);
        }
        c.restore();
        c.save();c.rotate(angle+t*.7);
        for(const polarity of [-1,1]){
            c.rotate(Math.PI);
            c.beginPath();c.ellipse(0,0,7.5,3.65,.25,-1.2,1.36);
            c.strokeStyle=polarity<0?pearl:brass;c.lineWidth=.5;c.stroke();
        }
        c.restore();
        jewel(c,0,0,3.75,color);
        if(!offline)glow(c,0,0,6,6,color,.35+.11*Math.sin(t*4+angle));
        else trace(c,'M-2 -2L2 2M-2 2L2 -2',null,pearl,.72);
        c.restore();
    }
    canopy(c,look,id,bank,t,frame,y){
        const pane=glasswork[id]||glasswork.teardrop;
        c.save();c.translate(0,y);
        if(id==='teardrop'&&frame){
            // Retain the original leaded glass and its sculpted housing.
            glow(c,bank*.55,0,2.6,4.2,look.cockpit,.21);
        }else{
            const g=c.createLinearGradient(-3+bank,-1,3+bank,1);
            ['#051122',look.cockpit,pearl,look.cockpit,'#10234c','#040912'].forEach((col,i)=>g.addColorStop(i/5,col));
            trace(c,pane,g,ink,.8);trace(c,pane,null,brass,.32);
            if(id==='lancet'||id==='cathedral')trace(c,'M0 -5.5V3M-2 -.2H2',null,'#765126',.38);
            if(id==='fan')trace(c,'M-1.45 -1.5L0 3L1.45 -1.5',null,brass,.31);
            c.save();c.clip(shapes.get(pane));
            c.translate(bank*1.1+.24*Math.sin(t),0);
            trace(c,'M-3.6 -.5L3 -4V-3L-3.6 .45Z','#ffffff80');
            c.restore();
        }
        c.restore();
    }
    reactor(c,p,look,t,socket){
        const m=p.computed,k=m.coreIndex;
        const r=k===3?2.06:2.22,col=m.coreColor;
        c.save();c.translate(0,socket);
        const bezel=metal(c,3);
        c.fillStyle=ink;c.beginPath();c.arc(0,0,r+.54,0,tau);c.fill();
        ring(c,0,0,r+.3,bezel,.63);
        c.save();c.rotate(t*(k===1?2.6:.47));
        const teeth=[8,3,6,6,2,5][k];
        for(let i=0;i<teeth;i++){
            c.rotate(tau/teeth);
            if(k===3)trace(c,'M0 .6V3.1M-.48 2L0 1.5L.48 2',null,col,.26);
            else if(k===5)trace(c,'M0 2Q-1.4 2.4 0 3.6Q1.4 2.4 0 2Z',col,brass,.17);
            else ring(c,0,0,r+.54,col,.34,.1,tau/teeth-.1);
        }
        c.restore();
        jewel(c,0,0,r-.24,col);
        if(k===4){ring(c,0,0,1.32,col,.32);c.fillStyle=ink;c.beginPath();c.arc(0,0,1,0,tau);c.fill()}
        if(!p.wreck)glow(c,0,0,4.5,4.5,col,(k===2?.44:.21)+.13*Math.sin(t*4));
        c.restore();
        for(const side of [-1,1]){
            const index=m.sightIndex;
            c.save();c.scale(side,1);c.translate(3.7+.21*index,socket-.8);
            c.rotate(-.09);c.scale(.66,.66);
            trace(c,sights[index],m.sightColor,ink,.72);
            trace(c,sights[index],null,look.trim,.25);
            if(index===5)jewel(c,0,0,.72,m.sightColor);
            else glow(c,0,0,1.9,2.45,m.sightColor,.46);
            c.restore();
        }
    }
    shield(c,p,t){
        const k=p.computed.wardIndex,color=p.computed.shieldColor;
        const q=clamp(p.shield/p.maxShield),r=p.radius+11;
        const n=[6,8,5,4,9,12][k],sector=tau/n;
        c.save();c.rotate(t*(k===2?-.56:.29));
        const haze=c.createRadialGradient(0,0,r*.76,0,0,r+1.5);
        haze.addColorStop(0,color+'00');haze.addColorStop(.84,color+'3a');haze.addColorStop(1,color+'00');
        c.fillStyle=haze;c.globalAlpha=.36+.46*q;
        c.beginPath();c.arc(0,0,r+1.5,0,tau);c.fill();
        for(let i=0;i<n;i++){
            const phase=t*2.5+i*sector;
            c.rotate(sector);
            c.globalAlpha=(.29+.54*q)*(.83+.17*Math.sin(phase));
            const length=(sector-.06)*clamp(q*n-i);
            ring(c,0,0,r,color,.37,.034,sector-.026);
            if(length>.012)ring(c,0,0,r,color,.86,.03,.03+length);
            if(k===1){
                const x=r*Math.cos(sector),y=r*Math.sin(sector);
                c.beginPath();c.moveTo(r,0);c.lineTo(x,y);c.lineTo(x*.94,y*.94);c.closePath();
                c.fillStyle=i%2?'#9ac6ff66':'#fff5e452';c.fill();
            }else if(k===2){
                const a=sector*((t*.99+i*.12)%1);
                glow(c,r*Math.cos(a),r*Math.sin(a),2.7,2.7,color,.95);
            }else if(k===3){
                ring(c,0,0,r-2-.65*Math.sin(phase),color,.68,.16,sector*.7);
            }else if(k===4){
                c.beginPath();c.moveTo(r,0);
                for(let j=1;j<=6;j++){
                    const d=j*sector/6,l=r+(j<6?Math.sin(i*6+j*25+t*6)*1.65:0);
                    c.lineTo(l*Math.cos(d),l*Math.sin(d));
                }
                c.strokeStyle='#ffd4ff';c.lineWidth=.43;c.stroke();
            }else if(k===5){
                c.beginPath();c.moveTo(r,0);c.quadraticCurveTo(r+1.8,7.6,r*Math.cos(sector),r*Math.sin(sector));
                c.lineWidth=.55;c.strokeStyle='#ffe8a2';c.stroke();
            }else ring(c,0,0,r-1.6,color,.54,.21,sector-.21);
            c.save();c.translate(r,0);
            trace(c,'M-1.5 0L0 -1.06L2.1 0L0 1.06Z',color,pearl,.23);
            c.restore();
        }
        c.restore();
    }
    damage(c,p,t){
        const integrity=clamp(p.hp/p.maxHp);
        if(integrity>=.64)return;
        // Small fixed seams expose progressively hotter metal on a damaged hull.
        for(const [limit,x,y,angle] of [[.64,-4,3,.42],[.38,4,8,-.8],[.2,1,-11,1.5]]){
            if(integrity>=limit)continue;
            c.save();c.translate(x,y);c.rotate(angle);
            c.globalAlpha=.4+.6*clamp((limit-integrity)*4);
            const burn=c.createRadialGradient(0,0,0,0,0,3.7);
            burn.addColorStop(0,'#1f0c09');burn.addColorStop(.42,'#2c1912dd');burn.addColorStop(1,'#0e070200');
            c.fillStyle=burn;c.fillRect(-4,-4,8,8);
            trace(c,'M-1.7 -2L-.4 -.1L-1 1.2L1.8 3M-.4 -.1L1 -.6L2.4 .5',null,'#ff8235',.44);
            glow(c,0,0,2.9,3.7,'#ff601d',.52+.24*Math.cos(t*9+x));
            c.restore();
        }
    }
    exhaust(c,p,look,t,warp){
        const id=p.livery.plume;
        const power=clamp(Math.hypot(p.vx||0,p.vy||0)/270);
        const length=14+8*power+Math.min(13,Math.max(0,warp-1)*3.6);
        const hot=p.overpowerTimer>0,flame=hot?'#ffdf63':look.flame;
        c.save();c.translate(0,15.35);
        c.transform(1,0,(p.bank||0)*.22,1,0,0);
        const jet=(x,r,len,veer=0)=>{
            c.save();c.translate(x,0);c.rotate(veer);
            const flutter=Math.sin(t*19+3*x)+.36*Math.sin(t*33-x);
            const L=len*(1+.065*flutter)*(p.hp/p.maxHp<.25?.86+.12*Math.sin(t*18):1);
            glow(c,0,L*.13,r*2.35,L*.86,flame,.62);
            c.globalCompositeOperation='lighter';
            const g=c.createLinearGradient(0,0,0,L);
            g.addColorStop(0,pearl);g.addColorStop(.2,flame);g.addColorStop(.68,flame+'86');g.addColorStop(1,flame+'00');
            c.fillStyle=g;c.beginPath();c.moveTo(-r,0);
            c.quadraticCurveTo(-r*.87,L*.43,.26*flutter,L);
            c.quadraticCurveTo(r*.88,L*.42,r,0);c.closePath();c.fill();
            glow(c,0,L*.19,r*.68,L*.55,'#fff9db',.96);
            c.restore();
        };
        if(id==='twin'){
            jet(-3.8,1.92,length);jet(3.8,1.92,length);
        }else if(id==='wide'||id==='choir'){
            for(let i=-2;i<=2;i++)jet(i*2.05,id==='wide'?2.2:1.13,
                length*(id==='wide'?.75:1.35)-Math.abs(i)*2.3,-i*(id==='wide'?.16:.044));
        }else if(id==='braid'||id==='diamonds'){
            const ramp=c.createLinearGradient(0,0,0,length*1.39);
            ramp.addColorStop(0,pearl);ramp.addColorStop(.28,flame);ramp.addColorStop(1,flame+'00');
            c.fillStyle=c.strokeStyle=ramp;c.lineWidth=.84;
            glow(c,0,6,5.3,length,flame,.5);
            if(id==='braid'){
                for(const sign of [-1,1]){
                    c.beginPath();
                    for(let i=0;i<=30;i++){
                        const f=i/30;
                        c.lineTo(sign*(1-f*.78)*4.26*Math.sin(f*9-t*5.9),f*length*1.39);
                    }
                    c.stroke();
                }
            }else{
                for(let i=0;i<5;i++){
                    const y=i*length*.26,w=(2.95-i*.53)*(1+.075*Math.sin(t*11-i));
                    c.beginPath();c.moveTo(0,y);c.lineTo(w,y+length*.115);
                    c.lineTo(0,y+length*.28);c.lineTo(-w,y+length*.115);c.closePath();c.fill();
                }
            }
        }else{
            jet(0,id==='halo'?2.1:3.15,length*(id==='halo'?.74:1.12));
            if(id==='halo')for(let i=0;i<3;i++){
                const f=(t*1.6+i/3)%1;
                c.globalAlpha=1-f;c.strokeStyle=flame;c.lineWidth=.91;
                c.beginPath();c.ellipse(0,2+f*length,4+f*5,1.75,0,0,tau);c.stroke();
            }
        }
        c.restore();
        // The drive hardware stays distinct beneath every cosmetic exhaust.
    }
    bridge(c,drive){
        if(drive!==0){
            // Bridge the lateral nozzles even on the narrowest interceptor.
            const rail=metal(c,6);
            for(const side of [-1,1]){
                c.save();c.scale(side,1);
                trace(c,'M.4 9L4.8 11.6L5.35 14H.4Z',rail,ink,.29);
                trace(c,'M1 10.5L4 12.1V13H1Z','#332632',brass,.23);
                c.restore();
            }
        }
    }
    engines(c,p,look){
        const drive=p.computed.driveIndex;
        const flame=p.overpowerTimer>0?'#ffdf63':look.flame;
        for(const [x,r] of drives[drive]){
            c.save();c.translate(x,14.9);
            c.rotate((p.bank||0)*(drive===1?.28:.085));
            c.scale(r/2,drive===3?1.12:.87);
            if(this.hardware.turbine){
                c.drawImage(this.hardware.turbine,-2.36,-4.3,4.72,5.63);
            }else{
                const bevel=metal(c,2);
                trace(c,'M-1.4 -3.8H1.4L2.16 .6Q0 2.2 -2.16 .6Z',bevel,ink,.3);
                for(let i=0;i<3;i++){
                    c.fillStyle='#211620aa';c.fillRect(-1.65,-2.8+i*.8,3.3,.28);
                }
            }
            if(!p.wreck){
                c.fillStyle=flame;c.beginPath();c.ellipse(0,.67,1.68,.48,0,0,tau);c.fill();
                glow(c,0,1,3.1,4.4,p.computed.thrusterColor,.69);
            }
            c.restore();
        }
    }
    wake(c,samples,id,rgb){
        if(samples.length<2)return;
        c.save();c.lineCap='round';c.globalCompositeOperation='lighter';
        c.strokeStyle=c.fillStyle='rgb('+rgb+')';
        for(const side of ['l','r']){
            const x=side+'x',delta=side+'y',dir=side==='l'?-1:1;
            for(let i=1;i<samples.length;i++){
                const a=samples[i-1],b=samples[i],f=clamp(b.life/b.maxLife);
                const y=b.y+(b[delta]||0);
                c.globalAlpha=f*f*.7;
                if(id==='ember'){
                    const px=b[x]+Math.sin(b.y*.67)*1.6;
                    c.beginPath();c.arc(px,y,.36+.72*f,0,tau);c.fill();
                    c.globalAlpha*=.22;c.beginPath();c.arc(px,y,1.6+f,0,tau);c.fill();
                }else if(id==='feather'){
                    if(i%2===0)continue;
                    c.beginPath();c.moveTo(b[x],y);
                    c.quadraticCurveTo(b[x]-dir*4,y+2,b[x]-dir*5,y+6);
                    c.quadraticCurveTo(b[x]-dir*.7,y+4,b[x],y);c.fill();
                }else{
                    c.beginPath();c.moveTo(a[x],a.y+(a[delta]||0));
                    c.lineTo(b[x],y);
                    c.lineWidth=id==='ribbon'?.8+f*2.25:.45+f*.59;c.stroke();
                    c.globalAlpha*=.17;c.lineWidth*=2.6;c.stroke();
                }
            }
        }
        c.restore();
    }
}
window.IcarusStarfighter=Starfighter;
})();
