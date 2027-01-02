// Original hull plates share a 420-unit frame. Registration points are in art
// coordinates, independent of the gameplay hit circles and flight controller.
(()=>{
'use strict';
const TAU=2*Math.PI;
const specs={
    drone:{
        title:'Drone',role:'Patrol fighter',color:'#54caff',height:420,span:2.83,
        weapon:'Pulse bolt',response:'Evade',
        cue:'The blue emitter flares just before it fires a single bolt.',
        counter:'Move sideways after the shot. The pulse holds its course and passes through gunfire.'
    },
    raider:{
        inspectionScale:1.14,title:'Raider',role:'Twin gunship',color:'#ff5167',height:420,span:2.8,
        weapon:'Forked volley',response:'Evade',
        cue:'Twin red cannons spread apart and fire two bolts at once.',
        counter:'Slip between the bolts as they separate, or dodge outside the pair at close range.'
    },
    heavy:{
        title:'Heavy',role:'Siege gunship',color:'#ffa344',height:384,span:2.68,
        weapon:'Accelerating shell',response:'Intercept',
        cue:'The shoulder plates slide apart and the siege gun extends.',
        counter:'Shoot the orange shell while it’s slow. It gains speed as it travels.'
    },
    seeker:{
        title:'Seeker',role:'Missile hunter',color:'#b7f64b',height:420,span:2.72,
        weapon:'Homing missile',response:'Intercept',
        cue:'The green launch cradle opens to release a tracking missile.',
        counter:'Shoot it down early. If it gets close, cut sideways as it loses tracking.'
    },
    weaver:{
        inspectionScale:1.27,title:'Weaver',role:'Ribbon skirmisher',color:'#f07bff',height:280,span:3.05,
        weapon:'Plasma ribbon',response:'Evade',
        cue:'Light ripples across four hinged wings before the ribbon launches.',
        counter:'Watch the whole lane. The ribbon swings left and right as it falls. Stay outside its sweep.'
    },
    lancer:{
        title:'Lancer',role:'Long-range sniper',color:'#ffdd4b',height:420,span:3.09,
        weapon:'Needle cannon',response:'Evade',
        cue:'The gold rails light in sequence along a marked firing line.',
        counter:'Move off the dotted line before the charge finishes. The needle fires straight down.'
    },
    oracle:{
        title:'Oracle',role:'Iris sentinel',color:'#ce9aff',height:408,span:2.62,
        weapon:'Splitting seed',response:'Intercept',
        cue:'The brass rings turn against one another as the violet eye narrows.',
        counter:'Destroy the seed early. Once it splits, dodge both shards.'
    },
    reaper:{
        title:'Reaper',role:'Blade interceptor',color:'#48ead8',height:420,span:2.85,
        weapon:'Ricochet scythe',response:'Evade',
        cue:'The blades swing wide and their plasma channels brighten.',
        counter:'Dodge the diagonal shot and watch for its return off the wall. Gunfire passes through it.'
    },
    warden:{
        title:'Warden',role:'Armored minelayer',color:'#ff9bc8',height:280,span:2.94,
        weapon:'Suspended mine',response:'Intercept',
        cue:'The cradle opens around a glowing pink mine.',
        counter:'Shoot the mine while it hangs still, or clear the lane before it plunges.'
    }
};
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>n*n*(3-2*n);
function disc(x,y,r){
    const p=new Path2D();
    p.arc(x,y,r,0,TAU);
    return p;
}
function canvas(width,height){
    const tile=document.createElement('canvas');
    tile.width=width;tile.height=height;
    return tile;
}
function flare(color){
    const tile=canvas(96,96),c=tile.getContext('2d');
    const light=c.createRadialGradient(48,48,0,48,48,48);
    light.addColorStop(0,'#fffde8');light.addColorStop(.16,color);
    light.addColorStop(.48,color+'66');light.addColorStop(1,color+'00');
    c.fillStyle=light;c.fillRect(0,0,96,96);
    return tile;
}
function glow(c,light,x,y,w,h,strength){
    if(!light||strength<=0)return;
    c.save();
    c.globalAlpha*=Math.min(1,strength);
    c.globalCompositeOperation='lighter';
    c.drawImage(light,x-w/2,y-h/2,w,h);
    c.restore();
}
// Recessed hardware revealed when a weapon feeds. Bake it into the fixed
// plate once, underneath the cutout, so no gradients are built during play.
function missileTrack(c){
    const rail=c.createLinearGradient(189,0,231,0);
    ['#070905','#876739','#201d13','#070905','#25231a','#927447','#070905']
        .forEach((color,i)=>rail.addColorStop(i/6,color));
    c.fillStyle=rail;
    c.fillRect(189,222,42,81);
    for(let i=0;i<10;i++){
        c.fillStyle='#403f32';c.fillRect(198,226+i*7,24,3);
        c.fillStyle='#95835c';c.fillRect(198,226+i*7,24,1);
    }
    for(const x of [195,222]){
        c.fillStyle='#e5cb96';c.fillRect(x,225,2,72);
        c.fillStyle='#b6e534';c.fillRect(x+1,243,1.6,25);
    }
    c.fillStyle='#271f10';c.fillRect(192,297,36,5);
    c.fillStyle='#b7a47c';c.fillRect(195,297,30,1);
}
function mineSocket(c){
    c.save();c.translate(210,213);
    const cone=c.createRadialGradient(0,0,3,0,0,41);
    ['#ffbfcf','#aa4571','#220f19','#090711','#433039','#976f57','#28181d']
        .forEach((color,i)=>cone.addColorStop(i/6,color));
    c.fillStyle=cone;c.fill(disc(0,0,41));
    c.lineWidth=1.4;
    for(let i=0;i<16;i++){
        c.rotate(TAU/16);
        c.strokeStyle='#60404a';
        c.beginPath();c.moveTo(12,0);c.lineTo(31,6);c.stroke();
        c.fillStyle=i%4?'#211b1c':'#ffa3ba';c.fillRect(32,-2,4,4);
    }
    c.strokeStyle='#c79071';c.stroke(disc(0,0,13));c.stroke(disc(0,0,31));
    c.restore();
}
// Pre-cut independent rigid moving pieces. Combat never needs the large
// inspection textures. No pixel reads, so this also works from file URLs.
function assemble(id,img,inspection){
    const {height,color}=specs[id];
    const width=inspection?756:96,scale=width/420;
    const layer=()=>{
        const tile=canvas(width,Math.ceil(height*scale));
        const c=tile.getContext('2d');
        c.scale(scale,scale);
        return c;
    };
    const hull=layer();
    hull.imageSmoothingQuality='high';
    if(!inspection)hull.filter='brightness(1.38) saturate(1.32)';
    // The Oracle's circular frame is centered 204 units below its top pole.
    hull.drawImage(img,0,0,420,id==='oracle'?420:height);
    hull.filter='none';
    const art={body:hull.canvas,light:flare(color)};
    function cut(from,path){
        const c=layer();
        c.save();c.clip(path);c.drawImage(from.canvas,0,0,420,height);c.restore();
        from.save();from.globalCompositeOperation='destination-out';from.fill(path);from.restore();
        return c;
    }
    function pair(path,left='left',right='right'){
        const mirror=new Path2D();
        mirror.addPath(path,new DOMMatrix([-1,0,0,1,420,0]));
        art[left]=cut(hull,path).canvas;
        art[right]=cut(hull,mirror).canvas;
    }
    // Cut along the existing hinges, bay doors and launch rails. The
    // station of each pivot is identical for the combat and hangar plates.
    if(id==='drone'){
        pair(new Path2D('M-2 -2 H116 V92 L128 115 V139 L113 149 V175 Q104 192 128 202 L149 310 H-2Z'));
        art.core=cut(hull,disc(210,184,27)).canvas;
    }else if(id==='raider'){
        pair(new Path2D('M-2 -2 H125 L113 89 99 91 115 126 129 136 129 159 109 164 117 201 122 207 100 246 110 423 H-2Z'));
    }else if(id==='seeker'){
        pair(new Path2D('M-2 -2 H114 L121 66 106 109 Q61 120 87 151 L110 163 130 221 181 386 188 422 H-2Z'));
        art.missile=cut(hull,new Path2D('M191 225 H229 V307 L235 326 226 366 210 396 192 368 185 327 191 307Z')).canvas;
    }else if(id==='weaver'){
        pair(new Path2D('M-2 -2 H168 L182 89 177 107 158 116 157 145 153 150 72 158 -2 151Z'));
        pair(new Path2D('M-2 151 L72 158 153 150 168 155 161 171 182 189 185 283 H-2Z'),'lowerL','lowerR');
    }else if(id==='lancer'){
        pair(new Path2D('M-2 -2 H151 L143 79 135 91 144 111 138 130 125 152 120 195 H-2Z'));
        art.rail=cut(hull,new Path2D('M202 161 H218 L218 362 230 369 220 423 H200 L190 369 202 362Z')).canvas;
    }else if(id==='warden'){
        pair(new Path2D('M139 221 L149 225 161 221 171 240 194 270 200 284 125 284 117 237Z'));
        art.mine=cut(hull,disc(210,213,39)).canvas;
    }else if(id==='heavy'){
        pair(new Path2D('M-2 -2 H72 L85 62 127 85 125 145 105 167 105 192 86 201 21 201 12 223 H-2Z'));
        art.barrel=cut(hull,new Path2D('M191 256 H229 V315 L234 337 V387 H186 V337 L191 315Z')).canvas;
    }else if(id==='reaper'){
        pair(new Path2D('M-2 -2 H128 V73 L119 82 Q99 70 90 94 Q86 111 106 118 L108 140 161 421 H-2Z'));
    }else{
        const inner=cut(hull,disc(210,204,96));
        art.eye=cut(inner,disc(210,204,60)).canvas;
        art.iris=inner.canvas;
    }
    if(id==='seeker'||id==='warden'){
        hull.save();hull.globalCompositeOperation='destination-over';
        // Composite the finished mechanical recess behind the hull.
        const base=layer();
        if(id==='seeker')missileTrack(base);
        else mineSocket(base);
        hull.drawImage(base.canvas,0,0,420,height);
        hull.restore();
    }
    if(!inspection){
        // A frozen wing (or a lit barrel) must follow the same pivots as
        // its armor. Bake tints per plate instead of flattening the pose.
        const frost={light:flare('#81eaff')},flash={};
        for(const [name,part] of Object.entries(art)){
            if(name==='light')continue;
            const cold=layer(),hot=layer();
            cold.drawImage(part,0,0,420,height);
            cold.globalCompositeOperation='source-atop';
            cold.fillStyle='rgba(103,232,249,.55)';cold.fillRect(0,0,420,height);
            hot.drawImage(part,0,0,420,height);
            hot.globalCompositeOperation='source-in';
            hot.fillStyle='#fff5cb';hot.fillRect(0,0,420,height);
            frost[name]=cold.canvas;flash[name]=hot.canvas;
        }
        art.frost=frost;art.flash=flash;
    }
    return art;
}
// Response time, bank angle and joint travel vary with airframe mass.
// Flight and fire act on the same hinges. Never move the gameplay origin.
const response={
    drone:[12,.31,1],raider:[9,.23,.82],heavy:[4.2,.125,.67],
    seeker:[8,.28,1],weaver:[11,.35,1.2],lancer:[8,.17,.77],
    oracle:[5,.09,.6],reaper:[10,.37,1.04],warden:[6,.19,.84]
};
const level={bank:0,thrust:0,brake:0,flex:0};
function pose(id,bank,speed,brake,time){
    const [,roll,range]=response[id];
    return {bank:bank*roll,thrust:speed,brake,
        flex:range*(.14*speed-.095*brake+.034*Math.sin(time*3.1))};
}
function heavy(c,a,t,p,k,flash,still,age,m){
    for(const x of [130,290]){
        glow(c,a.light,x,10,48,still?46:48+48*m.thrust+7*Math.sin(t*14),.82);
    }
    // The shutters expose recessed vents and slide rails as they open.
    const slide=15*p+9*m.brake;
    if(a.light){
        c.fillStyle='#120e12';
        for(const x of [56,304]){
            c.fillRect(x,91,60,76);
            c.fillStyle='#827265';
            for(let i=0;i<5;i++)c.fillRect(x,107+i*10,60,3);
            c.fillStyle='#120e12';
        }
        c.fillRect(194,249,32,83);
    }
    c.drawImage(a.body,0,0,420,384);
    c.drawImage(a.left,-slide,-5*p-4*k+39*m.bank,420,384);
    c.drawImage(a.right,slide,-5*p-4*k-39*m.bank,420,384);
    const travel=10*p-27*k;
    c.drawImage(a.barrel,0,travel,420,384);
    glow(c,a.light,210,145,135,154,.20+.46*p);
    glow(c,a.light,210,370+travel,80+60*flash,70+148*flash,p*.96+flash);
}
function reaper(c,a,t,p,k,flash,still,age,m){
    const breath=still?0:Math.sin(t*2.4)*.021-m.flex*.77;
    for(let side=-1;side<=1;side+=2){
        const x=210+side*101;
        const jet=still?50:58+9*Math.sin(t*18+side);
        glow(c,a.light,210+side*44,-4,32,jet+35*p+66*m.thrust,.86);
        c.save();c.translate(x,98);c.rotate(-side*(.105*p+breath-.055*k));c.translate(-x,-98);
        c.drawImage(side<0?a.left:a.right,0,0,420,420);
        glow(c,a.light,210+side*175,217,60,260,.14+.62*p);
        glow(c,a.light,210+side*88,374,72,108,flash);
        c.restore();
    }
    c.drawImage(a.body,0,0,420,420);
    glow(c,a.light,210,184,66,234,.18+.36*p);
    glow(c,a.light,210,370,80,148,flash);
}
function oracle(c,a,t,p,k,flash,still,age,m){
    c.translate(210,204);
    const spin=still?0:t*.17+m.bank*3.6;
    c.save();c.rotate(spin);c.drawImage(a.body,-210,-204,420,408);c.restore();
    c.save();c.rotate(-spin*2.4-p*.47+.14*k);c.drawImage(a.iris,-210,-204,420,408);c.restore();
    c.translate(-98*m.bank,5*m.thrust);c.drawImage(a.eye,-210,-204,420,408);
    if(!a.light)return;
    const r=18-13*p+6*k+(still?0:1.7*Math.sin(t*2));
    glow(c,a.light,0,0,180,180,.17+p*.66);
    c.fillStyle='#0b031b';c.strokeStyle='#d194ff';c.lineWidth=1.6;
    c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.stroke();
    c.strokeStyle='#fff0ff';c.lineWidth=1.8;
    c.beginPath();c.arc(0,0,r-1.5,3.7,4.66);c.stroke();
    glow(c,a.light,0,0,212,212,flash);
}
// Rigid pieces rotate about a pin on the plate. The charge comes from
// the ship's weapon timer, while recoil starts on the actual firing frame.
function joint(c,piece,height,x,y,angle,lift=0){
    c.save();
    c.translate(x,y);c.rotate(angle);
    c.drawImage(piece,-x,-y-lift,420,height);
    c.restore();
}
function drone(c,a,t,p,k,flash,still,age,m){
    const sweep=(still?0:.014*Math.sin(t*3))+.105*p-.038*k+m.flex;
    for(let s=-1;s<=1;s+=2){
        glow(c,a.light,210+s*57,6,60,58+34*p+62*m.thrust,.8);
        joint(c,s<0?a.left:a.right,420,210+s*83,185,-s*sweep+.21*m.bank);
    }
    c.drawImage(a.body,0,0,420,420);
    joint(c,a.core,420,210,184,still?0:t*.62+p*1.32);
    glow(c,a.light,210,184,142,142,.15+.79*p);
    glow(c,a.light,210,300,40,195,p*p*.72);
    glow(c,a.light,210,407,84,102+68*flash,p*.52+flash);
}
function raider(c,a,t,p,k,flash,still,age,m){
    c.drawImage(a.body,0,0,420,420);
    glow(c,a.light,210,141,128,154,.27+.66*p);
    for(let s=-1;s<=1;s+=2){
        const x=210+s*84;
        c.save();
        c.translate(x,146);
        c.rotate(-s*(.078*p-.033*k-.56*m.flex)+m.bank*.21);
        c.translate(-x,-146-13*k+48*s*m.bank);
        const muzzle=210+s*142;
        c.drawImage(s<0?a.left:a.right,0,0,420,420);
        glow(c,a.light,muzzle,267,58,232,.17+.65*p);
        glow(c,a.light,muzzle,385,94+48*flash,98+156*flash,.12+p*.6+flash);
        c.restore();
    }
}
// The transient projectile belongs to the game. Hand the visible round
// off at the lip of the bay, then feed the next round into the cradle.
function payload(c,tile,height,age,stroke){
    if(age>.11&&age<.42)return;
    c.save();
    const eject=age<=.11;
    const fraction=eject?age/.11:clamp((age-.42)/.36);
    c.globalAlpha*=eject?1-fraction:smooth(fraction);
    if(!eject&&fraction<1){
        c.beginPath();
        if(height===280)c.arc(210,213,40,0,TAU);
        else c.rect(0,225,420,height-225);
        c.clip();
    }
    c.drawImage(tile,0,stroke*(eject?fraction:fraction-1),420,height);
    c.restore();
}
function seeker(c,a,t,p,k,flash,still,age,m){
    const spread=.107*p+.042*k-m.flex*.71;
    c.drawImage(a.body,0,0,420,420);
    payload(c,a.missile,420,age,54);
    for(let s=-1;s<=1;s+=2){
        joint(c,s<0?a.left:a.right,420,210+s*116,136,-s*spread+.22*m.bank);
        glow(c,a.light,210+s*116,136,50,50,.2+p*.76);
    }
    glow(c,a.light,210,151,94,94,.25+p*.63);
    glow(c,a.light,210,339,89,168,p*.62+flash);
}
function weaver(c,a,t,p,k,flash,still,age,m){
    const pulse=still?0:Math.sin(t*3.4)*.046;
    for(let s=-1;s<=1;s+=2){
        // Separate banks open in opposite directions from the waist.
        const top=pulse+.113*p-.057*k+m.flex-s*m.bank*.21;
        const low=pulse*.75+.16*p-.095*k+m.flex*.8+s*m.bank*.19;
        joint(c,s<0?a.left:a.right,280,210+s*46,131,-s*top);
        joint(c,s<0?a.lowerL:a.lowerR,280,210+s*46,159,s*low);
        glow(c,a.light,210+s*122,86-86*top,152,109,.1+clamp(2*p)*.55);
        glow(c,a.light,210+s*98,189+54*low,108,80,.1+clamp(2*p-1)*.78);
    }
    c.drawImage(a.body,0,0,420,280);
    glow(c,a.light,210,144,51,202,.16+.48*p);
    glow(c,a.light,210,246,109,151,flash);
}
function lancer(c,a,t,p,k,flash,still,age,m){
    for(let s=-1;s<=1;s+=2){
        joint(c,s<0?a.left:a.right,420,210+s*84,88,-s*(p*.145-k*.08-m.flex));
    }
    if(a.light){
        c.fillStyle='#291f16';c.fillRect(203,157,14,217);
    }
    c.drawImage(a.body,0,0,420,420);
    c.drawImage(a.rail,0,5*p-24*k,420,420);
    if(p>0){
        for(let i=0;i<3;i++){
            const charge=clamp(3*p-i);
            if(!charge)break;
            glow(c,a.light,192,192+i*44,36,69,charge);
            glow(c,a.light,228,192+i*44,36,69,charge);
        }
        glow(c,a.light,210,272,62,321,.89*p);
    }
    glow(c,a.light,210,402-24*k,67+57*flash,126+157*flash,p*p*.83+flash);
}
function warden(c,a,t,p,k,flash,still,age,m){
    c.drawImage(a.body,0,0,420,280);
    payload(c,a.mine,280,age,62);
    for(let s=-1;s<=1;s+=2){
        joint(c,s<0?a.left:a.right,280,210+s*59,213,-s*(.45*p+.075*k+m.flex)+.29*m.bank);
        glow(c,a.light,210+s*179,112,43,155,.19+.52*p);
    }
    glow(c,a.light,210,213+28*k,143,142,.75*p+flash);
}
const paint={drone,raider,heavy,seeker,weaver,lancer,oracle,reaper,warden};
class IcarusFleet{
    constructor(game){
        this.game=game;
        this.models=new Map();
        this.shots=new WeakMap();
        this.flight=new WeakMap();
        this.hits=new WeakMap();
        this.panel=document.getElementById('fleet-intel');
        this.bind();
        for(const id of Object.keys(specs)){
            const img=new Image();
            img.onload=()=>{
                this.models.set(id,{img,combat:assemble(id,img,false)});
                this.available(id,img);
            };
            img.src='engine/'+id+'.webp';
        }
    }
    fire(e,now){
        if(this.models.has(e.type))this.shots.set(e,now);
    }
    impact(e,now){
        if(this.models.has(e.type))this.hits.set(e,now);
    }
    readiness(e){
        if(e.guard||e.retreating||e.solarJam>0)return 0;
        if(e.escort)return e.dive&&!e.dive.fired?clamp((e.dive.age-.35)/.54):0;
        if(e.slot ? !e.slot.ready : e.y<e.targetY)return 0;
        if(e.y>=this.game.height-135||!Number.isFinite(e.fireCooldown))return 0;
        // The Lancer waits for a second timer after its cooldown. Follow
        // the visible aim line unless an Evolve attack replaces the lance.
        if(e.type==='lancer'){
            if(e.charging>0)return clamp(1-e.charging/.66);
            if(!e.genes||!this.game.currentRung?.evolution||!this.game.mutationDue(e))return 0;
        }
        return clamp(1-e.fireCooldown/.65);
    }
    movement(e,now,still){
        if(still)return level;
        const [rate]=response[e.type];
        let q=this.flight.get(e);
        if(!q||now<q.t||now-q.t>.35){
            q={x:e.x,y:e.y,t:now,bank:0,speed:0,brake:0};
            this.flight.set(e,q);
        }
        const dt=now-q.t;
        if(dt>0){
            const dx=(e.x-q.x)/dt,dy=(e.y-q.y)/dt;
            const vx=Number.isFinite(dx)?dx:e.vx||0,vy=Number.isFinite(dy)?dy:e.vy||0;
            const speed=clamp(Math.hypot(vx,vy)/240);
            const alpha=1-Math.exp(-dt*rate);
            const turn=Math.tanh(vx/132);
            const brake=clamp((q.speed-speed)*2.1+Math.max(0,-vy)/270+Math.abs(turn-q.bank)*.36);
            q.brake+=(brake-q.brake)*alpha;
            q.speed+=(speed-q.speed)*alpha;
            q.bank+=(turn-q.bank)*alpha;
            q.x=e.x;q.y=e.y;q.t=now;
        }
        // During a Lancer lock the bore stays exactly over its telegraph.
        if(e.charging)return level;
        const hold=e.chillTimer>0?.42:1;
        return pose(e.type,-q.bank*hold,q.speed*hold,q.brake*hold,now+(e.phase||0));
    }
    draw(c,e,now,reduced){
        const model=this.models.get(e.type);
        if(!model)return false;
        const spec=specs[e.type],art=model.combat;
        const age=now-(this.shots.get(e)??-Infinity);
        const hit=now-(this.hits.get(e)??-Infinity);
        const scale=e.radius*spec.span/420;
        const motion=this.movement(e,now,reduced);
        const lights=this.game.lighting,dst=c;
        c.save();c.scale(scale,scale);
        if(lights&&!lights.lean)c=lights.start(112,620);
        const time=now+(e.phase||0)*.11,charge=this.readiness(e);
        this.render(c,e.type,e.chillTimer>0?art.frost:art,time,charge,age,reduced,motion,lights?.lean?e:null);
        if(hit<.11&&!reduced){
            c.globalAlpha*=.52*clamp(1-hit/.11);
            this.render(c,e.type,art.flash,time,charge,age,false,motion);
        }
        if(lights&&!lights.lean)lights.finish(dst,c,e,620);
        dst.restore();
        return true;
    }
    render(c,id,art,time,charge,age,still,motion=level,reflect=null){
        // Let the same plates settle after the actual shot, even when the
        // next cooldown is randomized, or the attacker is a diving escort.
        const power=Math.max(smooth(charge),1-smooth(clamp(age/.32)));
        const kick=clamp(age/.04)*clamp(1-(age-.04)/.23)**2;
        c.save();
        if(motion.bank){
            c.rotate(motion.bank);
            c.scale(1-.43*Math.abs(motion.bank),1);
        }
        c.translate(-210,-specs[id].height/2);
        if(motion.thrust>.04&&art.light&&id!=='oracle'){
            // Paired steering jets flare on the outside of a turn.
            for(const side of [-1,1]){
                const x=210+side*(id==='heavy'?80:id==='weaver'?67:48);
                const power=clamp(motion.thrust+side*motion.bank);
                glow(c,art.light,x,14-25*power,35+18*power,72+92*power,power*.88);
            }
        }
        if(reflect&&id==='oracle')c.save();
        paint[id](c,art,time,still?0:power,still?0:kick,still?0:clamp(1-age/.155),still,still?Infinity:age,motion);
        if(reflect){
            let roll=motion.bank;
            if(id==='oracle'){
                c.restore();
                const spin=still?0:time*.17+motion.bank*3.6;
                c.translate(210,204);c.rotate(spin);c.translate(-210,-204);
                roll+=spin%TAU;
            }
            this.game.lighting.reflect(c,reflect,art.body,specs[id].height,roll);
        }
        if(still)glow(c,art.light,210,specs[id].height/2,148,170,.66*power);
        c.restore();
    }
    bind(){
        if(!this.panel)return;
        const dialog=this.panel;
        this.open=document.getElementById('fleet-open');
        this.open.onclick=()=>{
            dialog.showModal();
            this.paused=this.game.sky.reduced;
            this.select(this.selected||dialog.querySelector('[data-model]:enabled').dataset.model);
        };
        const nav=dialog.querySelector('nav');
        this.commanders=this.game.flagships;
        this.aces=this.game.rival?.frames;
        this.groups={ships:{specs,models:this.models},bosses:this.commanders,aces:this.aces};
        this.parts=dialog.querySelector('[data-ace-parts]');
        this.parts.onclick=()=>{
            this.separated=!this.separated;
            this.parts.setAttribute('aria-pressed',this.separated);
            this.parts.textContent=this.separated?'Assemble ship':'Separate modules';
            this.animate();
        };
        this.categories=dialog.querySelector('[data-categories]');
        this.phaseButtons=dialog.querySelector('[data-phases]');
        this.buttons=new Map();
        this.lastChoice={};
        for(const [id,spec] of Object.entries({...specs,...this.commanders?.specs,...this.aces?.specs})){
            const button=document.createElement('button');
            button.type='button';
            button.dataset.model=id;
            button.textContent=spec.label||spec.title;
            button.disabled=true;
            button.hidden=!specs[id];
            button.onclick=()=>this.select(id);
            nav.append(button);
            this.buttons.set(id,button);
        }
        for(const source of [this.commanders,this.aces]){
            if(!source)continue;
            source.onReady=(id,img)=>this.available(id,img);
            for(const [id,model] of source.models)this.available(id,model.icon||model.img);
        }
        for(const tab of this.categories.children)tab.onclick=()=>{
            const group=tab.dataset.category,source=this.groups[group];
            const first=Object.keys(source.specs).find(id=>source.models.has(id));
            this.select(this.lastChoice[group]||first);
        };
        for(const button of this.phaseButtons.querySelectorAll('button')){
            button.onclick=()=>this.setPhase(Number(button.dataset.intelPhase));
        }
        this.screen=dialog.querySelector('.fleet-dial canvas').getContext('2d');
        this.play=dialog.querySelector('[data-fleet-play]');
        this.play.onclick=()=>{
            this.paused=!this.paused;
            this.animate();
        };
        dialog.querySelector('[data-dismiss]').onclick=()=>dialog.close();
        dialog.addEventListener('close',()=>{
            cancelAnimationFrame(this.frame);
            this.detail=null;
        });
    }
    groupFor(id){
        return specs[id]?'ships':this.aces?.specs[id]?'aces':'bosses';
    }
    available(id,img){
        if(!this.panel)return;
        const button=this.buttons.get(id);
        img.alt='';
        button.prepend(img);
        button.disabled=false;
        const category=this.groupFor(id);
        this.categories.querySelector('[data-category="'+category+'"]').disabled=false;
        if(category!=='ships')this.categories.hidden=false;
        this.open.hidden=false;
    }
    select(id){
        const group=this.groupFor(id),boss=group==='bosses',ace=group==='aces';
        const info=this.groups[group].specs[id];
        // Keep just the selected ship at inspection resolution.
        if(this.selected!==id||!this.detail){
            if(ace)this.detail=this.aces.models.get(id);
            else this.detail=boss?this.commanders.inspect(id):assemble(id,this.models.get(id).img,true);
        }
        this.selected=id;
        this.lastChoice[group]=id;
        this.panel.classList.toggle('inspecting-boss',boss);
        this.panel.classList.toggle('inspecting-ace',ace);
        this.parts.hidden=!ace;
        this.spread=this.separated?1:0;
        for(const tab of this.categories.children)tab.setAttribute('aria-pressed',tab.dataset.category===group);
        for(const [key,button] of this.buttons){
            button.hidden=group!==this.groupFor(key);
            button.setAttribute('aria-pressed',key===id);
        }
        this.panel.style.setProperty('--tint',info.color);
        for(const node of this.panel.querySelectorAll('[data-info]')){
            node.textContent=info[node.dataset.info];
        }
        this.phaseButtons.hidden=!boss;
        this.clock=0;
        this.setPhase(1);
    }
    setPhase(n){
        this.phase=n;
        for(const button of this.phaseButtons.querySelectorAll('button')){
            const phase=Number(button.dataset.intelPhase);
            button.hidden=phase>(this.commanders?.specs[this.selected]?.maxPhase||0);
            button.setAttribute('aria-pressed',phase===n);
        }
        this.animate();
    }
    animate(){
        cancelAnimationFrame(this.frame);
        this.play.textContent=this.paused?'Play animation':'Pause animation';
        const id=this.selected,art=this.detail;
        let previous=performance.now();
        const draw=now=>{
            if(!this.panel.open)return;
            const dt=Math.min(.1,(now-previous)/1000);
            this.clock+=dt;
            previous=now;
            const cycle=this.clock%3.4,age=cycle-1.9;
            const charge=age<0?clamp(1+age/.65):0;
            const c=this.screen;
            c.clearRect(0,0,800,800);
            if(specs[id]){
                const scale=specs[id].inspectionScale??1.42;
                c.save();c.translate(400,400);c.scale(scale,scale);
                const turn=Math.sin(this.clock*1.85),speed=.53+.42*Math.cos(this.clock*1.85);
                const motion=pose(id,turn*.74,speed,1-speed,this.clock);
                this.render(c,id,art,this.clock,charge,age<0?Infinity:age,false,motion);
                c.restore();
            }else if(this.aces?.specs[id]){
                const target=this.separated?1:0;
                this.spread=this.paused||this.game.sky.reduced?target:
                    this.separated?Math.min(1,this.spread+dt*2.5):Math.max(0,this.spread-dt*2.5);
                this.aces.preview(c,art,this.clock,this.spread**2*(3-2*this.spread));
            }else this.commanders.preview(c,art,id,this.phase,this.clock);
            if(!this.paused)this.frame=requestAnimationFrame(draw);
        };
        draw(previous);
    }
}
window.IcarusFleet=IcarusFleet;
})();
