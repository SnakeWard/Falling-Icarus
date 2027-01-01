// Flagship art uses local coordinates in a 420-unit-wide plan view. All
// movement here is visual. Combat owns the clocks, targets and damage.
(()=>{
'use strict';
const TAU=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function circle(x,y,r){
    const p=new Path2D();p.arc(x,y,r,0,TAU);return p;
}
function surface(w,h=w){
    const tile=document.createElement('canvas');
    tile.width=Math.ceil(w);tile.height=Math.ceil(h);
    return tile.getContext('2d');
}
function light(color){
    const c=surface(128);
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fffbea');g.addColorStop(.14,color);
    g.addColorStop(.42,color+'85');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
    return c.canvas;
}
function flare(c,tile,x,y,r,alpha,h=r){
    if(alpha<=0)return;
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(alpha);
    c.drawImage(tile,x-r,y-h,2*r,2*h);c.restore();
}
// Repeating shutter segments are painted once, with beveled edges, a
// recessed channel and a brass rivet. The clear aperture grows by phase.
function shutter(){
    const c=surface(160,100);
    const g=c.createLinearGradient(35,2,50,93);
    ['#211c21','#ab9780','#47444a','#171924','#5d5041','#181621'].forEach((v,i)=>g.addColorStop(i/5,v));
    c.lineJoin='round';c.lineWidth=2.8;
    const panel=new Path2D('M7 34L41 8L125 7L154 48L130 89L38 85L7 61Z');
    c.fillStyle=g;c.strokeStyle='#180e13';c.fill(panel);c.stroke(panel);
    c.strokeStyle='#fbd793';c.lineWidth=2;
    c.stroke(new Path2D('M10 60L10 36L43 11L126 11M19 64L46 80L124 82'));
    c.fillStyle='#120f18';c.fill(new Path2D('M34 46L53 32L122 31L96 45L55 50Z'));
    c.fillStyle='#d9b374';c.fill(circle(79,64,6));
    c.fillStyle='#40362e';c.fill(circle(79,64,3));
    return c.canvas;
}
function scorch(index){
    const c=surface(160);
    const burn=c.createRadialGradient(80,80,1,80,80,78);
    burn.addColorStop(0,'#070409');burn.addColorStop(.45,'#10090cee');
    burn.addColorStop(.74,'#21100a9f');burn.addColorStop(1,'#200b0000');
    c.fillStyle=burn;c.fillRect(0,0,160,160);
    const main=new Path2D([
        'M8 26L44 53L47 69L80 75L75 94L99 103L104 119L144 139M80 75L92 62L120 63L138 46M76 91L59 99L41 96L26 116',
        'M42 6L62 34L55 53L80 80L108 86L108 104L128 117M78 79L100 60L104 45L145 31M77 84L72 100L53 116L55 149',
        'M8 114L44 111L57 91L77 83L89 68L112 66L131 44M69 86L60 59L36 50L27 30M83 78L101 108L130 120',
        'M2 89L29 83L52 91L73 74L95 80L124 64L146 73M74 76L80 54L97 33L93 18M93 77L107 111L90 142'
    ][index]);
    c.lineJoin='bevel';
    for(const [color,width] of [['#684438',11],['#080812',8],['#da3c08',3.2],['#ffd697',1.3]]){
        c.strokeStyle=color;c.lineWidth=width;c.stroke(main);
    }
    return c.canvas;
}
function lens(c,a,state){
    const {open,hot,phase,clock,still,down}=state;
    const {x,y,r}=a.plan;
    c.save();c.translate(x,y);
    const aperture=clamp(.06+open*.75+hot*.26);
    c.save();
    c.clip(circle(0,0,r*1.06));
    c.rotate((still?0:.095*clock)+aperture*.44);
    for(let i=0;i<12;i++){
        c.rotate(TAU/12);
        c.drawImage(a.shutter,r*(.37+.48*aperture),-r*.32,r*.81,r*.64);
    }
    c.restore();
    const tint=down?'#dda785':a.plan.color;
    c.lineWidth=Math.max(1.5,.042*r);c.strokeStyle='#ac8954';c.stroke(circle(0,0,r*1.065));
    c.save();c.rotate(-aperture*.8-(still?0:.18*clock));
    c.strokeStyle=tint;c.lineWidth=Math.max(1.7,r*.053);
    c.setLineDash([r*.34,r*.24]);c.stroke(circle(0,0,r*1.11));c.restore();
    const pulse=still?0:Math.sin(clock*(3+phase))*.055;
    const size=r*(1.24+aperture*.69);
    flare(c,down?a.fire:a.light,0,0,size,(down?.12:.23)+hot*.61+open*.18+pulse);
    if(!down)flare(c,a.light,0,0,2.25*r,hot*.7,r*.18);
    c.restore();
}
// Scars stay on the specific armor plate that was breached, including
// while its hinge rotates or its carriage recoils. No gameplay RNG used.
const breachAt=[.16,.4,.64,.8];
function breach(c,a,state,index){
    const mark=a.wounds[index];
    if(!mark)return;
    const {x,y}=mark;
    const {loss,still,clock}=state;
    const amount=ease((loss-breachAt[index])/.14);
    if(!amount)return;
    const t=clock+index*4.81;
    c.save();c.translate(x,y);
    const r=31;
    c.globalAlpha*=amount;
    c.drawImage(mark.tile,-r,-r,r*2,r*2);
    flare(c,a.fire,0,0,r,still?.48:.4+.2*Math.sin(t*7));
    if(!still){
        for(let i=0;i<5;i++){
            const f=(t*.73+i*.2)%1;
            c.fillStyle='#29202a';c.globalAlpha=.48*amount*(1-f);
            c.beginPath();c.arc(Math.sin(i+clock)*8*f,-51*f,5+14*f,0,TAU);c.fill();
        }
        c.globalCompositeOperation='lighter';
        for(let i=0;i<6;i++){
            const f=(t*1.53+i*.371)%1;
            c.globalAlpha=amount*(1-f);c.fillStyle=i%2?'#ffc565':'#ff651f';
            c.fillRect(Math.sin(i*8.3)*f*36,-f*(32+7*i),2.4,5);
        }
    }
    c.restore();
}
const plans={
    aurelius:{
        deck:[83,142,294],h:420,x:210,y:209,r:32,color:'#ffbd28',scars:[[332,136],[174,323]],
        panels:[{shape:'M63 180L158 142 145 169 148 292 139 299 79 258 61 210Z',
            pin:[107,205],piston:[145,215,24],slide:24,angle:.12,lift:5,kick:6,lit:[103,219,41],scar:[108,227]}]
    },
    daedalus:{
        h:420,x:210,y:199,r:33,color:'#46ceff',scars:[[211,65],[209,327]],
        rings:[[102,74,.17,[125,198]],[72,42,-.29,[245,240]]]
    },
    talos:{
        deck:[95,62,285],h:420,x:210,y:185,r:35,color:'#ff842f',span:91,scars:[[245,319],[192,105]],
        panels:[{shape:'M-1 69L123 74 133 114 129 272 101 299 87 385 43 381 29 321 -2 278Z',
            pin:[79,171],slide:14,lift:-8,kick:29,piston:[125,174,31],lit:[69,358,45],scar:[77,133]}]
    },
    chimera:{
        deck:[85,95,189],h:420,x:210,y:165,r:32,color:'#fa56dc',span:96,scars:[[222,262],[164,118]],
        panels:[{shape:'M-3 30L135 18 100 91 123 100 114 121 128 169 119 218 139 330 -3 333Z',
            pin:[89,156],piston:[112,148,21],slide:14,angle:.15,breathe:.028,kick:7,lit:[89,156,47],scar:[57,107]}]
    },
    cathedral:{
        deck:[65,102,224],h:420,x:210,y:182,r:34,color:'#bb79ff',span:96,scars:[[205,291],[246,114]],
        panels:[{shape:'M-2 8H99L103 105 116 123 103 137 109 183 101 240 91 360 -2 355Z',
            pin:[71,147],slide:17,lift:22,kick:9,piston:[104,161,29],lit:[71,234,62],scar:[64,194]}]
    },
    mothership:{
        deck:[70,85,290],h:420,x:210,y:173,r:36,color:'#ffb68a',scars:[[211,98],[211,287]],
        panels:[{shape:'M89 315Q93 268 171 229L166 271 151 284 165 376 193 421 92 421Z',
            pin:[132,313],angle:.31,slide:7,kick:9,breathe:.016,lit:[140,298,48],scar:[151,331]},
            {shape:'M-2 130Q39 75 138 72L121 98 158 110 143 200 103 246 68 294 -2 268Z',
            pin:[80,182],slide:15,lift:8,kick:5,piston:[136,180,29],lit:[87,163,33]}]
    },
    seraph:{
        deck:[107,107,272],h:420,x:210,y:186,r:26,color:'#39e8ff',span:97,zoom:1.13,scars:[[211,272],[195,110]],
        panels:[
            {shape:'M0 -2H99L151 119 150 157 104 162 21 136Z',pin:[132,122],angle:.107,breathe:.036,lit:[85,86,62],scar:[85,107]},
            {shape:'M-2 133L109 163 144 165 145 214 90 226 -2 221Z',pin:[147,190],slide:11,breathe:.035,kick:5,lit:[53,181,51]},
            {shape:'M-2 233L108 224 137 225 145 270 62 389 -2 391Z',pin:[135,251],angle:-.16,breathe:.046,lit:[70,283,55]}
        ]
    },
    helios:{
        h:420,x:210,y:199,r:35,color:'#ff354c',span:98,scars:[[260,200],[170,230]],
        rings:[[310,118,.108,[133,99]],[116,66,-.194,[285,221]]]
    },
    maw:{
        deck:[46,170,233],h:420,x:210,y:159,r:29,color:'#ff3937',zoom:1.26,scars:[[259,107],[137,93]],
        panels:[{shape:'M15 278L34 223 144 177 163 271 177 422 23 422Z',
            pin:[67,235],angle:.26,breathe:.018,kick:7,lit:[66,236,44],scar:[62,284]}]
    }
};

// Masks are defined in art coordinates. A mirrored pair shares one
// hinge description. Clockwork hulls instead use independent annuli.
function assemble(img,plan,large,effects){
    const width=large?728:300,scale=width/420;
    const h=plan.h;
    const layer=()=>{
        const c=surface(width,h*scale);
        c.scale(scale,scale);return c;
    };
    const base=layer();
    base.imageSmoothingQuality='high';
    base.drawImage(img,0,0,420,h);
    const a={...effects,plan,light:light(plan.color),body:base.canvas,parts:[]};
    function detach(path){
        const part=layer();
        part.save();part.clip(path);part.drawImage(base.canvas,0,0,420,h);part.restore();
        base.save();base.globalCompositeOperation='destination-out';base.fill(path);base.restore();
        return part.canvas;
    }
    if(plan.rings){
        for(const [outer,inner,speed,scar] of plan.rings){
            const mask=circle(plan.x,plan.y,outer);
            mask.moveTo(plan.x+inner,plan.y);
            mask.arc(plan.x,plan.y,inner,0,TAU,true);
            a.parts.push({image:detach(mask),speed,scar});
        }
    }else{
        const mirror=new DOMMatrix([-1,0,0,1,420,0]);
        for(const joint of plan.panels){
            const path=new Path2D(joint.shape),right=new Path2D();
            right.addPath(path,mirror);
            a.parts.push({image:detach(path),joint,side:-1});
            a.parts.push({image:detach(right),joint,side:1});
        }
    }
    if(!large){
        for(const part of a.parts){
            if(!part.joint)continue;
            const shadow=layer();
            shadow.drawImage(part.image,0,0,420,h);
            shadow.globalCompositeOperation='source-in';
            shadow.fillStyle='#050413';shadow.fillRect(0,0,420,h);
            part.shadow=shadow.canvas;
        }
    }
    // Pre-mask burn patterns to the surviving metal on each individual
    // plate. This also keeps the glowing fractures out of empty space.
    a.wounds=[];
    function mark(tile,x,y,i){
        const c=surface(128);
        c.drawImage(effects.scars[i],0,0,128,128);
        c.globalCompositeOperation='destination-in';
        c.drawImage(tile,(x-31)*scale,(y-31)*scale,62*scale,62*scale,0,0,128,128);
        a.wounds[i]={tile:c.canvas,x,y};
    }
    for(let i=0;i<2;i++){
        const p=a.parts[i];
        const [x,y]=p.scar||p.joint.scar;
        mark(p.image,p.side>0?420-x:x,y,i);
        mark(a.body,...plan.scars[i],i+2);
    }
    if(plan.deck){
        const deck=layer();
        const [inset,y,bottom]=plan.deck;
        deck.beginPath();deck.rect(inset,y,420-2*inset,bottom-y);deck.clip();
        deck.drawImage(img,0,0,420,h);
        deck.globalCompositeOperation='source-atop';
        deck.fillStyle='#0d0a11a9';deck.fillRect(0,0,420,h);
        for(let i=y;i<bottom;i+=7){
            deck.fillStyle='#0101057a';deck.fillRect(0,i,420,3);
            deck.fillStyle='#db994839';deck.fillRect(0,i+3,420,1);
        }
        a.deck=deck.canvas;
    }
    return a;
}
function bearings(c,a){
    // Telescoping rods are tucked behind the armor. Only the extension
    // between the chassis and the moving panel is visible.
    if(a.deck)c.drawImage(a.deck,0,0,420,a.plan.h);
    for(const piece of a.parts){
        const j=piece.joint;
        if(!j||!j.piston)continue;
        const [x,y,length]=j.piston;
        c.save();
        if(piece.side>0){c.translate(420,0);c.scale(-1,1)}
        c.translate(x,y);
        c.fillStyle='#151319';c.fillRect(-length,-13,2*length,26);
        for(let i=-1;i<=1;i+=2){
            c.fillStyle='#584338';c.fillRect(-length,i*7-4,2*length,8);
            c.fillStyle='#beb192';c.fillRect(-length,i*7-2,2*length,3);
            c.fillStyle='#241f21';
            for(let k=-length+6;k<length;k+=7)c.fillRect(k,i*7-4,2,8);
        }
        c.restore();
    }
}
function paint(c,a,state){
    const {plan}=a;
    const {clock,phase,open,hot,kick,still,down}=state;
    const h=plan.h;
    c.save();c.translate(-210,-h/2);
    bearings(c,a);
    c.drawImage(a.body,0,0,420,h);
    for(let i=0;i<a.parts.length;i++){
        const {joint:j,side,image,speed}=a.parts[i];
        c.save();
        if(j){
            const [x,y]=j.pin;
            const swing=j.breathe&&!still?j.breathe*Math.sin(clock*1.6+i-i%2):0;
            const travel=open*.67+hot*.33;
            const tilt=(j.angle||0)*travel+swing;
            const dx=(j.slide||0)*travel,dy=(j.lift||0)*travel+(j.kick||0)*kick;
            const px=side<0?x:420-x;
            c.translate(px+side*dx,y-dy);c.rotate(-side*tilt);c.translate(-px,-y);
        }else{
            c.translate(plan.x,plan.y);
            c.rotate(speed*((still?0:clock)+open*2.7+hot*.7));
            c.translate(-plan.x,-plan.y);
        }
        if(state.key&&a.parts[i].shadow){
            const length=6+open*9+kick*4;
            c.save();c.globalCompositeOperation='source-atop';
            c.globalAlpha=.33+state.key.high*.34;
            c.drawImage(a.parts[i].shadow,-length*Math.cos(state.key.angle),-length*Math.sin(state.key.angle),420,h);
            c.restore();
        }
        c.drawImage(image,0,0,420,h);
        if(j?.lit){
            if(side>0){c.save();c.translate(420,0);c.scale(-1,1)}
            const [x,y,r]=j.lit;
            flare(c,a.light,x,y,r,down?.04:.075+hot*.6+kick*.6);
            if(side>0)c.restore();
        }
        if(i<2)breach(c,a,state,i);
        c.restore();
    }
    lens(c,a,state);
    breach(c,a,state,2);
    breach(c,a,state,3);
    c.restore();
}
const warnings={
    aurelius:'Sidestep the ion trail. A hit disrupts shields, engines and weapons.',
    daedalus:'Four pulse rings follow a single bearing. Cross their path after the last ring.',
    talos:'Five corkscrewing missiles spread from each launcher. Shoot them down early.',
    chimera:'Move across the marked path to clear the whole line of flak bursts.',
    helios:'Keep moving as the stream turns toward you. Strike while the gun cools.',
    maw:'The firing arm brakes before the shot. Clear the line before the shield-breaking slug launches.',
    cathedral:'Watch the gaps in the plasma fan. The center bolts travel fastest.',
    seraph:'The orb alternates straight and diagonal beams. Change lanes between flashes.',
    mothership:'Keep moving until the column locks, then clear the beam before it erupts.'
};
const labels={aurelius:'Aurelius',daedalus:'Daedalus',talos:'Talos',chimera:'Chimera',helios:'Helios',maw:'Vorax',cathedral:'Eidolon',seraph:'Seraph',mothership:'Omega'};
// A chain pod has a fixed bearing, weapon barrels and two independently
// retracting doors. Its center uses the same metal and glass as its parent.
function bayArt(img,plan,id){
    const center=surface(144),door=surface(144),gun=surface(144);
    const {x,y,r,color}=plan;
    for(const c of [center,door,gun]){
        c.translate(72,72);c.scale(4,4);
        c.lineWidth=.75;c.lineJoin='round';
    }
    const steel=(c,x,w)=>{
        const g=c.createLinearGradient(x,0,x+w,0);
        ['#060711','#4d4343','#efdbad','#54443f','#171520','#908484','#191520'].forEach((v,i)=>g.addColorStop(i/6,v));
        return g;
    };
    center.fillStyle='#080717';center.strokeStyle='#d5b070';
    center.fill(circle(0,0,11.8));center.stroke(circle(0,0,11.6));
    center.clip(circle(0,0,10.5));
    const d=r*1.85;
    center.drawImage(img,(x-d)*img.width/420,(y-d)*img.height/plan.h,2*d*img.width/420,2*d*img.height/plan.h,-10.5,-10.5,21,21);
    const shield=new Path2D('M4 -10L10 -8L12 -4L10 7L6 11L5 6L8 -2Z');
    door.fillStyle=steel(door,4,9);door.fill(shield);
    door.strokeStyle='#e3be84';door.stroke(shield);
    door.fillStyle=color;door.fill(new Path2D('M7 -8L10 -5L9 0Z M8 3L9 4L7 8Z'));
    const guns={aurelius:1,daedalus:2,talos:3,chimera:2,helios:3,maw:1,cathedral:3,seraph:1,mothership:2};
    const count=guns[id];
    for(let i=0;i<count;i++){
        const x=(i-(count-1)/2)*(count===2?5.5:3.9);
        const w=count===1?6:count===2?4:3.1;
        const end=id==='maw'?17:14-Math.abs(x)*.43;
        gun.fillStyle=steel(gun,x-w/2,w);gun.fillRect(x-w/2,5,w,end-5);
        gun.fillStyle='#17131c';gun.fillRect(x-w/2,end-3,w,1);
        gun.fillStyle=color;gun.fillRect(x-w*.38,end-1,w*.76,1);
    }
    return {base:center.canvas,door:door.canvas,gun:gun.canvas};
}
class Flagships{
    static firingState(b,age,clock,still){
        const max=b.maxPhase||3,phase=b.phase;
        const loss=clamp(1-b.hp/b.maxHp);
        const progress=(phase-1)/(max-1);
        const step=!still&&b.transitionTimer>0?1-ease(1-b.transitionTimer/1.55):0;
        const open=clamp(progress-step/(max-1));
        const charge=b.pendingAttack?clamp(1-b.pendingAttack.timer/b.pendingAttack.duration)
            :b.warning>0?clamp(1-b.warning/.76):0;
        const kick=still?0:clamp(age/.04)*(1-ease((age-.04)/.32));
        const hot=Math.max(ease(charge),1-ease(age/.29),.46*(b.corePulse||0));
        return {open,phase,loss,hot,kick,clock,still,down:!!b.disabledSystems?.reactor};
    }
    constructor(defs,weapons){
        this.effects={shutter:shutter(),scars:[0,1,2,3].map(scorch),fire:light('#ff7434')};
        this.models=new Map();
        this.shots=new WeakMap();
        this.stages=new WeakMap();
        this.specs={};
        for(const def of defs){
            const {id,name,weak,maxPhase=3}=def;
            const plan=plans[id];
            this.specs[id]={
                title:name.toLowerCase().replace(/\b\w/g,v=>v.toUpperCase()).replace('-Ix','-IX'),
                label:labels[id],role:maxPhase>3?'Mega boss':'Flagship',maxPhase,
                weapon:weapons[id],cue:warnings[id],response:'Weak against',
                counter:weak.join(' · '),color:plan.color
            };
            const img=new Image();
            img.fetchPriority='low';
            img.onload=()=>{
                this.models.set(id,{img,plan});
                this.onReady?.(id,img);
            };
            img.src='engine/bosses/'+id+'.webp';
        }
    }
    fire(b,time){this.shots.set(b,time)}
    drawBay(c,b,h,open,time,still,angle=0){
        const id=b.archetype.id,m=this.models.get(id);
        if(!m)return false;
        const pod=m.bay??=bayArt(m.img,m.plan,id);
        const launch=h.charge&&h.launch;
        const age=time-(this.shots.get(h)??-Infinity);
        const recoil=still?0:clamp(1-age/.18);
        const dst=c;
        if(this.lighting)c=this.lighting.start(72,54);
        c.drawImage(pod.base,-18,-18,36,36);
        if(!launch)c.drawImage(pod.gun,-18,-18+2*open-4*recoil,36,36);
        for(let s=-1;s<=1;s+=2){
            c.save();c.scale(s,1);
            c.drawImage(pod.door,-18+open*(launch?4:2),-18,36,36);c.restore();
        }
        if(h.hitFlash||open||recoil||h.vent){
            const tint=h.vent?this.effects.fire:m.combat?.light||this.effects.fire;
            flare(c,tint,0,0,13,h.hitFlash?1:.9*open+.5*(h.vent||0));
            flare(c,tint,0,13,10,recoil);
        }
        this.lighting?.finish(dst,c,h,54,angle);
        return true;
    }
    portrait(id){
        const m=this.models.get(id);
        if(!m)return null;
        if(!m.portrait){
            const c=surface(320),w=250,h=w*m.plan.h/420;
            c.drawImage(m.img,(320-w)/2,(320-h)/2,w,h);
            m.portrait=c.canvas;
        }
        return m.portrait;
    }
    inspect(id){
        const m=this.models.get(id);
        return assemble(m.img,m.plan,true,this.effects);
    }
    preview(c,art,id,phase,time){
        const max=this.specs[id].maxPhase;
        const age=time%3.4-1.9;
        const b={phase,maxPhase:max,hp:phase===1?1:1-(phase-.42)/max,maxHp:1,
            pendingAttack:age<0?{timer:-age,duration:.9}:null};
        const s=Flagships.firingState(b,age<0?Infinity:age,time,false);
        const scale=art.plan.zoom||1.36;
        c.save();c.translate(400,400);c.scale(scale,scale);paint(c,art,s);c.restore();
    }
    draw(c,b,time,still){
        const m=this.models.get(b.archetype.id);
        if(!m)return false;
        const a=m.combat??=assemble(m.img,m.plan,false,this.effects);
        const age=time-(this.shots.get(b)??-Infinity);
        const s=Flagships.firingState(b,age,time,still);
        // Ascendancy ships change independently, without the usual
        // transition timer. Ease each ship from its last visible pose.
        if(b.capital&&!still){
            let move=this.stages.get(b);
            if(!move||move.phase!==b.phase){
                move={phase:b.phase,from:move?.open??s.open,start:time};
                this.stages.set(b,move);
            }
            move.open=move.from+(s.open-move.from)*ease((time-move.start)/.75);
            s.open=move.open;
        }
        // Composite at a fixed resolution, isolating frost and impact
        // lighting from the backdrop, escorts, targeting marks and chains.
        const buffer=this.buffer??=surface(400);
        buffer.clearRect(0,0,400,400);
        buffer.save();buffer.translate(200,200);buffer.scale(.71,.71);
        s.key=this.lighting?.sample(b);
        paint(buffer,a,s);buffer.restore();
        this.lighting?.shade(buffer,b,s.key);
        buffer.save();buffer.globalCompositeOperation='source-atop';
        if(b.chillTimer>0){
            buffer.fillStyle='rgba(93,220,255,.44)';buffer.fillRect(0,0,400,400);
        }
        if(!still&&b.hitFlash>0){
            buffer.globalAlpha=.39*clamp(b.hitFlash/.08);
            buffer.fillStyle='#fff8ed';buffer.fillRect(0,0,400,400);
        }
        buffer.restore();
        const span=(m.plan.span||94)*400/(420*.71);
        c.drawImage(buffer.canvas,-span/2,-span/2,span,span);
        return true;
    }
}
window.IcarusFlagships=Flagships;
})();
