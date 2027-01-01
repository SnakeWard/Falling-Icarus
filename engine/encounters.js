// Authored encounters share the level director's clock. Keep presentation and
// launch queues local to the flight. Terrain and combat still resolve all hits.
(() => {
const sat=n=>Math.min(1,Math.max(0,n));
const smooth=(lo,hi,x)=>{const u=sat((x-lo)/(hi-lo));return u*u*(3-2*u)};
const mix=(a,b,t)=>a+(b-a)*t;
const tau=2*Math.PI;
const glow=(c,x,y,r,color,power)=>{
    if(power<=0||r<=0)return;
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'#fff8d7');light.addColorStop(.09,color);light.addColorStop(.34,color+'6a');light.addColorStop(1,color+'00');
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=sat(power);
    c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
};
// Positions on the original carrier plate, including the torn seam in the rose.
const width=1774,height=887,heart=[856,392];
const bays=[[485,587],[1238,580]];
const mounts=[[467,683],[1065,638],[655,663],[1250,647],[882,647]];
const fault=[[823,211],[851,242],[884,261],[882,278],[897,307],[886,354],[871,373],
    [855,405],[853,435],[844,460],[828,496],[828,520],[812,533],[812,560],[787,600],
    [776,629],[758,647],[752,674],[726,704],[715,741],[714,797]];
let hull;
function loadHull(){
    if(hull)return;
    hull=new Image();
    hull.decoding='async';
    hull.src='engine/procession.png';
}
function trace(c){
    c.moveTo(...fault[0]);
    for(let i=1;i<fault.length;i++)c.lineTo(...fault[i]);
}
function halves(c,side){
    const edge=side<0?0:width;
    c.beginPath();trace(c);
    c.lineTo(714,height);c.lineTo(edge,height);c.lineTo(edge,0);c.lineTo(823,0);c.closePath();c.clip();
}
class Encounter {
    constructor(d,sky){
        this.director=d;this.g=d.g;this.sky=sky;this.boss=null;this.after=0;
    }
    get weight(){
        const {sky,war}=this.g;
        const amount=war?.next?smooth(0,1,war.blend||0):0;
        return this.sky===sky?1-amount:this.sky===war?.next?amount:0;
    }
    arrival(b){
        if(!this.ready||this.sky!==this.g.sky||this.weight<.98||b.group)return;
        this.boss=b;this.initialY=b.y;this.after=0;
    }
    get entry(){
        const b=this.boss;
        return !b?0:b.entering?sat((b.y-this.initialY)/Math.max(1,b.targetY-this.initialY)):1;
    }
}
class Procession extends Encounter {
    static title='The Last Procession';
    static load=loadHull;
    constructor(d,sky){
        super(d,sky);loadHull();
        this.queue=[];this.jets=[];this.clock=0;this.shattered=false;
        this.flank=d.side;
        this.successor=sky===d.g.sky&&!!d.g.war?.kills;
        // Struts and incandescent fragments have repeatable independent motion.
        let state=d.seed^0x357a61;
        const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
        this.debris=Array.from({length:128},(_,i)=>{
            const side=i%2?1:-1,angle=(random()-.5)*2.53,speed=.044+.27*random();
            return {delay:random()**2*.87,dx:side*speed*Math.cos(angle),dy:speed*Math.sin(angle),
                y:random()*.16-.06,spin:(random()-.5)*9,r:random()**4*6+1,life:1.7+3*random()};
        });
    }
    get ready(){return !!hull?.naturalWidth}
    get pending(){return this.queue.length>0}
    // A single transform drives the artwork, launch positions and battery anchors.
    pose(){
        const {width:w,height:h}=this.g,f=this.director.progress;
        const still=this.sky.reduced,align=smooth(.65,.98,f);
        const dive=smooth(0,.79,f),t=still?0:this.clock;
        const side=this.flank;
        const offset=still?0:side*(.08-.14*dive+.024*Math.sin(t*.16))*(1-align);
        const angle=still?-.055:mix(side*(.22-.38*dive)+.036*Math.cos(t*.15),-.067,align);
        const span=still?.99:.84+.26*dive+.26*align;
        const scale=Math.min(w,h*.97)*span/width;
        const y=mix(h*(still?.2:.148+.08*dive+.014*Math.sin(t*.13)),Math.max(148,Math.min(h*.335,239)),align);
        return {x:w*(.5+offset),y,scale,angle};
    }
    project([u,v]){
        const {x,y,angle,scale}=this.pose();
        const dx=(u-heart[0])*scale,dy=(v-heart[1])*scale;
        return {x:x+dx*Math.cos(angle)-dy*Math.sin(angle),y:y+dx*Math.sin(angle)+dy*Math.cos(angle)};
    }
    // Withhold a handful of assigned slots, never duplicate enemies or their loot.
    wave(){
        const g=this.g,d=this.director;
        if(this.sky!==g.sky||d.progress>.77||g.formationTimeLeft<5||this.boss)return;
        const count=Math.min(6,g.difficulty.rows+(d.route==='inner'?1:0));
        const assigned=g.enemies.filter(e=>e.slot);
        const launches=Math.min(count,Math.floor(assigned.length/3));
        for(let i=0;i<launches;i++){
            const e=assigned[Math.floor((i+.5)*assigned.length/launches)];
            this.queue.push({e,bay:(i+g.waveIndex+(this.flank>0?1:0))%2,
                at:this.clock+.74+i*.36,formation:g.attackFormation});
        }
        if(this.pending)g.enemies=g.enemies.filter(e=>!this.queue.some(s=>s.e===e));
    }
    launch(s){
        const g=this.g,e=s.e;
        if(s.formation!==g.attackFormation||e.dead||g.boss)return;
        if(this.ready&&this.weight>.9){
            const origin=this.project(bays[s.bay]);
            const limit=Math.max(28,Math.min(g.height-108,g.player.y-56));
            e.x=e.slot.x=origin.x;e.y=e.slot.y=Math.min(limit,origin.y);
            e.vx=e.vy=0;
            e.slot.age=e.slot.delay=s.formation.age;
            this.jets.push({bay:s.bay,t:this.clock});
        }
        g.enemies.push(e);
    }
    battery(sequence){
        if(!this.ready||this.boss||this.weight<.99)return;
        const g=this.g,d=this.director;
        const mount=mounts[(sequence+d.seed%mounts.length)%mounts.length];
        const p=this.project(mount);
        // The sight is fixed at ignition. The carrier can drift past it.
        return {x:Math.max(.1,Math.min(.9,p.x/g.width)),y:Math.min(.39,p.y/g.height),age:0,mount};
    }
    withdraw(){this.queue.length=0}
    arrival(b){
        this.queue.length=0;this.jets.length=0;
        super.arrival(b);
    }
    tick(dt){
        const g=this.g;
        if(this.boss){
            if(g.boss!==this.boss)return;
            if(!this.boss.entering)this.after+=dt;
            if(!this.shattered&&this.entry>=.23){
                this.shattered=true;
                g.sound?.cue?.('procession-break',3,0,.025,true,s=>{
                    s('lowpass',1900,80,1.64,.64,0,.025);
                    s('sine',93,29,1.35,.23,0,.015);
                    s('bandpass',670,116,1.1,.34,.06,.14);
                    for(let i=0;i<5;i++)s('highpass',550+i*360,4900,.31,.071,i*.093);
                });
            }
            return;
        }
        this.clock+=dt;
        if(g.formationBreakPending||g.boss)this.queue.length=0;
        while(this.pending&&this.queue[0].at<=this.clock)this.launch(this.queue.shift());
        while(this.jets.length&&this.clock-this.jets[0].t>.67)this.jets.shift();
    }
    // Residual power runs along the window tracery and dies out between launches.
    lights(c,charge){
        const t=this.clock,opacity=c.globalAlpha;
        c.save();c.globalCompositeOperation='lighter';
        for(let i=0;i<10;i++){
            const x=[359,431,557,579,621,683,1017,1119,1205,1404][i];
            const cycle=(t+1.13*i)%8.7;
            const current=this.sky.reduced?.06:Math.max(0,1-cycle*5,.5-Math.abs(cycle-.38)*7);
            const k=sat(.73*charge+.62*current);
            if(k<.02)continue;
            c.globalAlpha=k*opacity;c.fillStyle=i%3?'#ffc578':'#98dfff';
            for(let j=0;j<3;j++)c.fillRect(x+5*j,397+(i%2)*10,2.2,43);
        }
        c.restore();
        for(let i=0;i<2;i++){
            let power=.09;
            for(const s of this.queue)if(s.bay===i)power=Math.max(power,smooth(0,.66,.66-(s.at-t)));
            for(const s of this.jets)if(s.bay===i)power=Math.max(power,1-smooth(0,.54,t-s.t));
            if(power<.1)continue;
            const [x,y]=bays[i];
            glow(c,x,y,151,'#41bfff',power*.94);
            c.save();c.globalAlpha*=power;c.fillStyle='#acf6ff';
            for(let j=-3;j<4;j++)c.fillRect(x+j*23,y+25,9,3);
            c.restore();
        }
        if(charge<=0)return;
        c.save();c.globalCompositeOperation='lighter';
        c.globalAlpha*=charge;
        c.beginPath();trace(c);c.lineJoin='bevel';
        for(const [line,color] of [[36,'#fa491a30'],[14,'#f972194d'],[4,'#ffdc8c']]){
            c.strokeStyle=color;c.lineWidth=line;c.stroke();
        }
        c.restore();
        glow(c,...heart,258,'#ff932b',charge);
    }
    // Draw structurally separate sections about their own centers of mass.
    carrier(c,phase){
        const pose=this.pose(),f=this.director.progress;
        const still=this.sky.reduced;
        const split=smooth(.21,.94,phase),coast=this.after;
        const charge=smooth(.83,1,f)*.52+phase*1.65;
        const flare=smooth(.09,.25,phase)*(1-smooth(.28,.58,phase));
        c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle);c.scale(pose.scale,pose.scale);
        c.translate(-heart[0],-heart[1]);
        if(split===0){
            c.save();c.globalAlpha*=.78+.18*smooth(.73,.95,f);c.drawImage(hull,0,0);c.restore();
            this.lights(c,Math.min(charge,.92));
        }else{
            const fade=1-smooth(0,still?2.2:5.6,coast);
            for(const side of [-1,1]){
                const pivot=heart[0]+side*380;
                const slide=split*(still?220:498)+coast*(still?0:152);
                c.save();c.globalAlpha*=fade;
                c.translate(pivot+side*slide,heart[1]+side*(still?0:split*118+coast*45));
                if(!still)c.rotate(side*(split*.31+coast*.083));
                c.translate(-pivot,-heart[1]);halves(c,side);
                c.drawImage(hull,0,0);
                this.lights(c,Math.max(0,1-.12*coast-.29*split));
                c.restore();
            }
        }
        if(flare>0&&!still){
            glow(c,...heart,553,'#ff852e',flare*.87);
            c.save();c.translate(...heart);c.scale(1,.044);
            glow(c,0,0,1000,'#ffe18a',flare);c.restore();
        }
        c.restore();
        if(split>0&&!still)this.shrapnel(c,pose,Math.max(0,(phase-.21)*3.85+coast));
    }
    shrapnel(c,pose,t){
        const size=Math.min(this.g.width,this.g.height);
        c.save();c.translate(pose.x,pose.y);
        for(const shard of this.debris){
            const age=t-shard.delay;
            if(age<=0||age>=shard.life)continue;
            const u=age/shard.life,s=shard.r*size/530;
            const dx=shard.dx*size,dy=shard.dy*size;
            c.save();c.translate(dx*age,shard.y*size+dy*age);
            c.globalAlpha*=1-smooth(.44,1,u);
            if(shard.r<2){
                c.beginPath();c.moveTo(0,0);c.lineTo(-dx*.078,-dy*.078);
                c.lineWidth=s;c.strokeStyle=u<.23?'#ffe6ac':'#ff8846';c.stroke();
            }else{
                c.rotate(age*shard.spin);glow(c,0,0,s*3,'#f2641f',.78*(1-u));
                c.fillStyle='#302732';c.fillRect(-s,-s*.48,s*2,s*.96);
                c.fillStyle=u<.36?'#ffb45d':'#93876d';c.fillRect(-s,-s*.48,s*2,.9);
            }
            c.restore();
        }
        c.restore();
    }
    backdrop(c){
        const g=this.g,alpha=this.weight*(this.successor?smooth(0,.72,this.clock):1);
        if(!alpha||!this.ready||this.after>5.6||(this.boss&&g.boss!==this.boss))return;
        const w=g.width,h=g.height,t=this.sky.reduced?0:this.clock;
        c.save();c.globalAlpha*=alpha;
        // Layer distant sister ships behind the broken cathedral. Dust and stars
        // remain visible through the empty arches and the missing sections.
        const mist=c.createLinearGradient(0,0,0,h*.7);
        mist.addColorStop(0,'#05122699');mist.addColorStop(.6,'#11182d85');mist.addColorStop(1,'#06091500');
        c.fillStyle=mist;c.fillRect(0,0,w,h*.7);
        for(let i=0;i<2;i++){
            const s=i?1:-1,span=w*(i?.78:.58);
            c.save();
            c.translate(w*(.5+s*(.48-.22*Math.sin(t*.039+i))),h*(.38+.19*i+.14*Math.sin(t*.052+i)));
            c.rotate(s*.43+t*.008);c.scale(s,1);
            c.globalAlpha*=.26*(1-smooth(.1,3,this.after));
            c.drawImage(hull,-span/2,-span/4,span,span/2);c.restore();
        }
        if(!this.boss?.entering)this.carrier(c,this.entry);
        c.restore();
    }
    // During invulnerable insertion the real flagship rises from behind the
    // window. It rejoins world space before the first active combat frame.
    drawEntrance(c,b,cinema){
        if(!b.entering||b!==this.boss||!this.ready)return false;
        const p=this.entry,pose=this.pose(),u=smooth(.63,1,p);
        if(cinema)cinema.drawShip(c,b,pose);
        else if(p>.1){
            const scale=this.sky.reduced?1:mix(.34,1,smooth(.13,.87,p));
            c.save();c.globalAlpha*=smooth(.1,.37,p);
            c.translate(mix(pose.x,b.x,u),mix(pose.y,b.targetY,u));
            c.scale(scale,scale);c.translate(-b.x,-b.y);
            this.g.drawBoss(c,b);
            c.restore();
        }
        this.carrier(c,p);
        return true;
    }
}
// The same registration and boss handoff work with the procedural skies.
// Anchors come from the sky geometry, so particles stay on the limb on resize.
class Celestial extends Encounter {
    constructor(d,sky){
        super(d,sky);
        this.fired=false;
    }
    get ready(){return !!this.sky.images?.length}
    tick(dt){
        if(!this.boss)return;
        if(!this.boss.entering)this.after+=dt;
        if(!this.fired&&this.entry>.19){
            this.fired=true;
            const low=this.sky.theme===1;
            this.g.sound?.cue?.('arrival-surge',3,0,.025,true,s=>{
                s('lowpass',low?1500:3000,120,1.36,.38,0,.09);
                s('sine',low?60:112,28,1.24,.19);
                s('bandpass',low?1700:690,low?180:3800,1.6,.22,.08,.23);
            });
        }
    }
    backdrop(c){
        if(!this.ready||!this.weight||this.after>4||(this.boss&&this.boss!==this.g.boss))return;
        const rise=smooth(.6,.98,this.director.progress);
        const power=rise*(1-smooth(.36,3.9,this.after));
        c.save();c.globalAlpha*=this.weight*(1-smooth(2.5,4,this.after));
        this.paint(c,this.focus(),power,this.entry);
        c.restore();
    }
    drawEntrance(c,b,cinema){
        if(!b.entering||b!==this.boss)return false;
        const p=this.entry,anchor=this.focus(),u=smooth(.38,.96,p);
        if(cinema){cinema.drawShip(c,b,anchor);return true}
        if(p<.08)return true;
        const scale=this.sky.reduced?1:mix(.14,1,smooth(.08,.82,p));
        c.save();
        c.translate(mix(anchor.x,b.x,u),mix(anchor.y,b.targetY,u));
        c.globalAlpha*=smooth(.08,.37,p);
        c.scale(scale,scale);c.translate(-b.x,-b.y);
        this.g.drawBoss(c,b);c.restore();
        return true;
    }
}
class Collapse extends Celestial {
    static title='Planetary Collapse';
    constructor(d,sky){
        super(d,sky);
        this.residual=d.g.war?.kills?sky.rupture||0:0;
        sky.rupture=this.residual;
    }
    tick(dt){
        super.tick(dt);
        this.sky.rupture=this.residual*(1-smooth(0,4,this.director.time))+smooth(.18,.93,this.entry)*(this.sky.reduced?.21:1);
    }
    focus(){return this.sky.corePosition(this.g.width,this.g.height)}
    paint(c,{x,y,r},power,p){
        const sky=this.sky,t=sky.travel;
        if(!power)return;
        c.save();c.translate(x,y);
        const pulse=smooth(.09,.25,p)*(1-smooth(.28,.86,p));
        const motion=!sky.reduced;
        const age=(p-.18)*4+this.after;
        // Streams of hot ejecta cling to the fault until the pressure wave.
        c.globalCompositeOperation='lighter';
        for(let i=0;i<48;i++){
            const d=sky.dust[290+i],u=(d.x+t*(.17+.17*d.y))%1;
            const a=i*2.4+.25*Math.sin(i+t*.24),span=r*(.16+.18*power)*(.52+.87*d.light)*u;
            c.save();c.globalAlpha*=power*(1-p*.82)*Math.sin(Math.PI*u)*.64;
            c.rotate(a);c.lineWidth=.55+d.size;
            const tail=c.createLinearGradient(0,0,span,0);
            tail.addColorStop(0,'#ff471200');tail.addColorStop(.73,'#ff650e80');tail.addColorStop(1,i%4?'#ff8923':'#ffe4ae');
            c.strokeStyle=tail;
            c.beginPath();c.moveTo(span,-span*u*.5);
            c.quadraticCurveTo(span*.74,-span*(.65*u-d.light),span*.36,-span*.19*u);c.stroke();
            c.restore();
        }
        c.restore();
        glow(c,x,y,r*(.46+.83*pulse), '#ff6421',power*(.27+.64*pulse));
        if(!motion||age<=0)return;
        c.save();c.translate(x,y);
        // Tapering, uneven shell with detached rocky splinters.
        const front=r*(.19+age*1.39),alpha=power*(1-smooth(.2,1.25,age));
        if(alpha>0){
            const wave=c.createRadialGradient(0,0,0,0,0,front);
            wave.addColorStop(0,'#ff6c1500');wave.addColorStop(.69,'#fb451211');
            wave.addColorStop(.94,'#f9813848');wave.addColorStop(.97,'#ffcf81a0');wave.addColorStop(1,'#ff530800');
            c.save();c.globalAlpha*=alpha;c.fillStyle=wave;c.fillRect(-front,-front,front*2,front*2);c.restore();
        }
        for(let i=0;i<69;i++){
            const d=sky.dust[i+80],a=i*2.39996,dist=r*(.22+age*(.28+d.x*1.2));
            const size=(3+19*d.y**3)*(1+age*.22);
            c.save();c.globalAlpha*=power*(1-smooth(.83,2.1,age));
            c.rotate(a);c.translate(dist,0);
            const fire=c.createLinearGradient(-size*3,0,0,0);
            fire.addColorStop(0,'#ff531500');fire.addColorStop(1,'#feb049d0');
            c.fillStyle=fire;c.fillRect(-size*3,-size*.21,size*3,size*.42);
            c.rotate(age*(d.y-.5)*6);
            c.drawImage(sky.images[6+i%14],-size,-size,2*size,2*size);
            c.restore();
        }
        c.restore();
    }
}
class Dawn extends Celestial {
    static title='The Final Dawn';
    static hazard='flare';
    focus(){
        const {width:w,height:h}=this.g,{x,y,r}=this.sky.sunPosition(w,h);
        const cx=w*.5;
        return {x:cx,y:y-Math.sqrt(Math.max(0,r*r-(cx-x)**2)),r,tilt:Math.asin(sat((cx-x)/r))};
    }
    paint(c,{x,y,r,tilt},power,p){
        const sky=this.sky;
        if(!power||!sky.plasma)return;
        c.save();c.translate(x,y);c.rotate(tilt);
        // Pin each footpoint on the actual circle and occlude the bases below the limb.
        c.beginPath();c.rect(-r*2,-r*2,4*r,5*r);c.moveTo(r,r);c.arc(0,r,r,0,tau);
        c.clip('evenodd');
        c.globalCompositeOperation='lighter';
        for(let i=0;i<5;i++){
            const span=r*(.42+.068*i);
            const rise=r*(.23+.07*Math.sin(sky.travel*.8+i)+.19*Math.sin(p*Math.PI))*power;
            c.save();c.globalAlpha*=power*.66;
            c.translate(0,r);c.rotate((i-2)*.22);c.translate(0,-r);
            c.drawImage(sky.plasma[i],-span/2,-rise,span,rise*8/7);c.restore();
        }
        c.restore();
        const sunburst=power*(.29+.55*Math.sin(p*Math.PI));
        glow(c,x,y,r*.43,'#ffad32',sunburst);
        c.save();c.translate(x,y);c.scale(1,.036);
        glow(c,0,0,r*.65,'#ffe093',sunburst);c.restore();
    }
}
class Horizon extends Celestial {
    static title='The Point of No Return';
    static hazard='gravity';
    focus(){
        const {width:w,height:h}=this.g;
        const {x,y}=this.sky.horizon(w,h);
        return {x,y,r:Math.min(w,h*.83)*(.103+.106*this.sky.approach)};
    }
    paint(c,{x,y,r},power,p){
        const sky=this.sky,t=sky.distance;
        // The accelerating dust stretches into arcs tangent to the photon ring.
        const strength=.22+.43*this.director.progress+.35*power;
        c.save();c.translate(x,y);
        for(let i=0;i<76;i++){
            const d=sky.dust[i+90],u=(d.x+t*(sky.reduced?.004:.018+.014*d.y))%1;
            const angle=i*2.4+u*(1.2+u*u*3.6);
            const dist=r*(1.07+3.4*(1-u)**2),span=.015+.32*u**3*strength;
            c.save();c.globalAlpha*=strength*Math.min(1,u*8,(1-u)*6);
            c.strokeStyle=i%3?'#eba564':'#f1e9c7';c.lineWidth=.42+d.size*.55;
            c.beginPath();c.arc(0,0,dist,angle-span,angle);c.stroke();
            if(i%5===0){
                c.rotate(angle);c.translate(dist,0);c.rotate(.45*(1-u)*Math.sin(i+t*.9));
                const length=(6+17*d.light+dist*span*.94),breadth=.6+3.2*d.y;
                c.scale(breadth,length);c.translate(0,-.46);
                const skin=c.createLinearGradient(-1,0,1,0);
                skin.addColorStop(0,'#fce1a9');skin.addColorStop(.21,'#8c624c');
                skin.addColorStop(.35,'#342736');skin.addColorStop(1,'#100d18');
                c.fillStyle=skin;c.beginPath();c.moveTo(-.87,.39);c.lineTo(-.17,0);c.lineTo(.19,.23);
                c.lineTo(.94,.11);c.lineTo(.58,.81);c.lineTo(.16,1);c.lineTo(-.32,.73);
                c.lineTo(-.89,.85);c.closePath();c.fill();
                c.fillStyle='#ffc988a0';c.fillRect(-.66,.43,1.23,.038);c.fillRect(-.6,.59,.88,.031);
            }
            c.restore();
        }
        if(power){
            const flux=Math.sin(Math.PI*p);
            c.globalCompositeOperation='lighter';
            // Differential rotation winds the distorted trails onto the inner ring.
            c.save();c.globalAlpha*=power*flux;
            for(let j=0;j<26;j++){
                const offset=sky.dust[j+390].x*tau;
                c.beginPath();
                for(let k=0;k<=30;k++){
                    const u=k/30,z=1-.77*u**1.4;
                    const a=offset+t*.13+u*u*(1.77+.29*Math.sin(j))+flux*u;
                    c.lineTo(r*z*Math.cos(a),r*z*Math.sin(a));
                }
                c.strokeStyle=j%4?'#85e7ff36':'#ffda9c7a';c.lineWidth=.55+sky.dust[j].light;c.stroke();
            }
            c.restore();
            for(let i=0;i<19;i++){
                const a=sky.dust[i].x*tau+t*.22;
                c.lineWidth=.4+i*.07;c.strokeStyle=i%3?'#ffa669':'#d0eaff';
                c.save();c.globalAlpha*=power*(.24+.42*flux);
                c.beginPath();c.arc(0,0,r*(.98+.017*i)*(1-.72*flux),a,a+.66);c.stroke();c.restore();
            }
            glow(c,0,0,r*1.6,'#84caef',flux*.55);
        }
        c.restore();
    }
}
const scenes=new Map([[1,Horizon],[9,Dawn],[10,Procession],[15,Collapse]]);
window.IcarusEncounters={
    preview(sky){
        const scene=scenes.get(sky.theme);
        scene?.load?.();
        return scene?.title;
    },
    hazard(sky){return scenes.get(sky?.theme)?.hazard},
    select(d,sky){
        const Scene=scenes.get(sky?.theme);
        if(!Scene)return null;
        if(d.encounter?.sky===sky)return d.encounter;
        if(d.incoming?.sky===sky)return d.incoming;
        return new Scene(d,sky);
    }
};
})();
