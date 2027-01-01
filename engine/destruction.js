// World-space wreckage. The simulation supplies events, positions and time.
// All variation is local to the renderer and leaves combat and drop RNG alone.
(()=>{
'use strict';
const tau=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
function random(seed){
    let n=(seed|0)||71;
    return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296};
}
function surface(w,h=w){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    return el.getContext('2d');
}
function stamp(c,img,x,y,w,h,alpha){
    if(alpha<=.002||w<=0||h<=0)return;
    const old=c.globalAlpha;
    c.globalAlpha=old*clamp(alpha);
    c.drawImage(img,x-w,y-h,2*w,2*h);
    c.globalAlpha=old;
}
// Bake several sizes of billow into a single painted cloud. Hot gas and soot
// use the same contour, so a cooling plume doesn't change shape abruptly.
function plume(){
    const rand=random(90816),table=Float32Array.from({length:4096},rand);
    function noise(x,y){
        const i=Math.floor(x),j=Math.floor(y);
        const u=smooth(x-i),v=smooth(y-j);
        const a=i&63,b=(i+1)&63,m=(j&63)*64,n=((j+1)&63)*64;
        return (1-v)*((1-u)*table[m+a]+u*table[m+b])+v*((1-u)*table[n+a]+u*table[n+b]);
    }
    const size=160,hot=surface(size),ash=surface(size),ice=surface(size);
    const pixels=hot.createImageData(size,size),smoke=ash.createImageData(size,size),frost=ice.createImageData(size,size);
    const p=pixels.data,s=smoke.data,f=frost.data;
    for(let i=0;i<p.length;i+=4){
        const x=((i/4)%size)/80-1,y=Math.floor(i/4/size)/80-1;
        const a=x+noise(x*3,y*3)*.31,b=y+noise(x*3+17,y*3+8)*.31;
        let cloud=0;
        for(let scale=4,w=.54;scale<=128;scale*=2,w*=.55)cloud+=noise(scale*a,scale*b)*w;
        const r=Math.sqrt(x*x+y*y),edge=clamp((1-r)*6);
        const level=clamp((cloud+.29-r*.78)*2.2-.15);
        const heat=clamp(level*.34+cloud*.92-r*.26);
        p[i]=255*clamp(heat*2.4);p[i+1]=229*heat**2.8;p[i+2]=167*heat**6;
        f[i]=210*heat**3;f[i+1]=255*heat;f[i+2]=255;
        p[i+3]=f[i+3]=255*level*edge;
        s[i]=14+cloud*80;s[i+1]=10+cloud*59;s[i+2]=14+cloud*55;
        s[i+3]=255*clamp(level*1.6)*edge;
    }
    hot.putImageData(pixels,0,0);ash.putImageData(smoke,0,0);ice.putImageData(frost,0,0);
    return {hot:hot.canvas,ash:ash.canvas,ice:ice.canvas};
}
// Bisect the plate along the boundaries between neighbouring fracture sites.
// All cells in a set share edges and are cached once per hull, never per frame.
function fracture(img,aspect,large){
    const w=large?320:96,h=Math.round(w*aspect);
    const sites=large?[[.5,.5],[.23,.28],[.77,.27],[.25,.69],[.72,.74],[.46,.13],[.55,.88],
        [.09,.44],[.9,.55],[.39,.39],[.61,.38],[.34,.56],[.63,.57],[.13,.72],[.86,.19],[.45,.68]]:
        [[.48,.4],[.2,.29],[.83,.37],[.31,.68],[.71,.72]];
    const pieces=[],cracks=surface(w,h);
    for(const [x,y] of sites){
        let poly=[[0,0],[1,0],[1,1],[0,1]];
        for(const [u,v] of sites){
            if(u===x&&v===y)continue;
            const d=(a,b)=>(a-(x+u)*.5)*(u-x)+(b-(y+v)*.5)*(v-y)*aspect*aspect;
            const next=[];
            for(let j=0;j<poly.length;j++){
                const a=poly[j],b=poly[(j+1)%poly.length],da=d(...a),db=d(...b);
                if(da<=0)next.push(a);
                if((da>0)!==(db>0)){
                    const t=da/(da-db);
                    next.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
                }
            }
            poly=next;
        }
        const path=new Path2D();
        // Sample the same distortion on both sides of every shared edge.
        for(let j=0;j<poly.length;j++){
            const [ax,ay]=poly[j],[bx,by]=poly[(j+1)%poly.length];
            const steps=large?Math.max(1,Math.round(Math.hypot((ax-bx)*w,(ay-by)*h)/4)):1;
            for(let k=0;k<steps;k++){
                const px=w*(ax+(bx-ax)*k/steps),py=h*(ay+(by-ay)*k/steps);
                const f=large?clamp(Math.min(px,w-px,py,h-py)/6):0;
                path.lineTo(px+f*(Math.sin(py*.84)+2*Math.sin(py*.17)),
                    py+f*(Math.cos(px*.61)+2.5*Math.sin(px*.14)));
            }
        }
        path.closePath();
        // Allocate just the bounding box of this piece plus the distorted edge.
        const xs=poly.map(v=>v[0]*w),ys=poly.map(v=>v[1]*h);
        const left=Math.floor(Math.min(...xs))-5,top=Math.floor(Math.min(...ys))-5;
        const tile=surface(Math.ceil(Math.max(...xs))-left+5,Math.ceil(Math.max(...ys))-top+5);
        tile.translate(-left,-top);tile.clip(path);tile.drawImage(img,0,0,w,h);
        tile.globalCompositeOperation='source-atop';
        tile.lineWidth=large?3:2;tile.strokeStyle='#ff934c';tile.stroke(path);
        if(large){
            cracks.shadowBlur=7;cracks.shadowColor='#ff540d';cracks.strokeStyle='#ff8a38';
            cracks.lineWidth=2.6;cracks.stroke(path);
            cracks.lineWidth=.9;cracks.strokeStyle='#fff9b2';cracks.stroke(path);
        }
        pieces.push({img:tile.canvas,x:x-.5,y:y-.5,ox:left/w-x,oy:top/h-y,
            width:tile.canvas.width/w,height:tile.canvas.height/h});
    }
    cracks.globalCompositeOperation='destination-in';cracks.drawImage(img,0,0,w,h);
    return {pieces,aspect,seams:cracks.canvas};
}
class Destruction{
    constructor(g){
        this.game=g;this.plumes=plume();this.plates=new WeakMap();this.lights=new Map();
        this.reset();
    }
    reset(){this.events=[];this.serial=0}
    glow(c,x,y,w,h,color,alpha){
        if(alpha<=.002)return;
        let tile=this.lights.get(color);
        if(!tile){
            const b=surface(80),grad=b.createRadialGradient(40,40,0,40,40,40);
            grad.addColorStop(0,'#fffef2');grad.addColorStop(.18,color);
            grad.addColorStop(1,'transparent');b.fillStyle=grad;b.fillRect(0,0,80,80);
            if(this.lights.size>=48)this.lights.delete(this.lights.keys().next().value);
            this.lights.set(color,tile=b.canvas);
        }
        stamp(c,tile,x,y,w,h,alpha);
    }
    plate(model,large){
        if(!model?.img)return null;
        let plate=this.plates.get(model.img);
        if(!plate){
            const aspect=large?model.plan.h/420:model.img.height/model.img.width;
            this.plates.set(model.img,plate=fracture(model.img,aspect,large));
        }
        return plate;
    }
    fighter(e){
        const model=this.game.fleet?.models.get(e.type);
        this.blast(e.x,e.y,Math.max(10,e.radius||12),e.color,'fighter',model,e.chillTimer>0,e.vx,e.vy);
    }
    capital(b,final=false){
        const model=this.game.flagships?.models.get(b.archetype.id);
        const span=(model?.plan?.span||94)*(b.visualScale||1);
        this.blast(b.x,b.y,span*(final?.71:.55),b.archetype.accent,final?'core':'capital',model);
    }
    blast(x,y,r,color,kind='hit',model=null,cold=false,vx=0,vy=0){
        if(!Number.isFinite(x+y+r)||r<=0)return;
        const core=kind==='core',large=core||kind==='capital',hit=kind==='hit';
        const still=this.game.sky?.reduced,lean=this.game.lighting?.lean;
        const list=this.events,limit=still?8:lean?16:28;
        if(still&&core)list.length=0;
        // Prioritize ship losses over short impact flashes in a crowded volley.
        if(hit&&list.some(e=>e.t<.05&&Math.abs(x-e.x)+Math.abs(y-e.y)<13))return;
        while(list.length>=limit){
            let i=list.findIndex(e=>e.hit);
            if(i<0&&hit)return;
            if(i<0)i=list.findIndex(e=>!e.large);
            if(i<0&&!large)return;
            list.splice(Math.max(0,i),1);
        }
        const rand=random(++this.serial*8179+x*37+y*127);
        const plate=still?null:this.plate(model,large);
        const span=large?r*(core?1.1:1.8):r*2.76;
        const duration=hit?.24:core?2.58:large?1.72:kind==='vent'?.79:1.04;
        const sparks=[],shards=[];
        const count=still?0:core?58:large?30:hit?4:lean?6:12;
        for(let i=0;i<count;i++){
            const a=rand()*tau,speed=(.86+rand()*2.4)*(hit?1.5:1);
            sparks.push({x:Math.cos(a)*speed,y:Math.sin(a)*speed,life:.35+rand()*.65,width:.4+rand()*.86});
        }
        if(plate)for(const part of plate.pieces){
            const a=Math.atan2(part.y,part.x)+(rand()-.5)*.92;
            const speed=r*(1.2+rand()*1.8);
            shards.push({part,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,
                spin:(rand()-.5)*12,roll:rand()*9+1,burn:.58+rand()*.42});
        }
        list.push({x,y,r,t:0,kind,hit,large,core,cold,span,plate,sparks,shards,
            color:cold?'#66ebff':color||'#ffbb6e',angle:rand()*tau,
            life:still?Math.min(.44,duration):duration,vx:Math.tanh(vx/200)*42,vy:Math.tanh(vy/200)*42});
    }
    tick(dt){
        const list=this.events;
        for(let i=list.length-1;i>=0;i--)if((list[i].t+=dt)>=list[i].life)list.splice(i,1);
    }
    // Draw in boss coordinates after the ship and before the flight HUD.
    breach(c,b,death){
        if(!death||death.finalBlast||b!==this.game.boss)return;
        const model=this.game.flagships?.models.get(b.archetype.id);
        if(!model)return;
        const still=this.game.sky.reduced;
        const t=death.timer,u=clamp(t/death.finalBlastAt);
        const plate=this.plate(model,true),w=model.plan.span||94,h=w*plate.aspect;
        c.save();c.globalCompositeOperation='lighter';
        c.globalAlpha=clamp((u-.16)*1.32)*(still?.28:.84);
        c.drawImage(plate.seams,-w/2,-h/2,w,h);
        c.globalAlpha=1;
        const p=clamp((t-death.collapseStart)/(death.finalBlastAt-death.collapseStart));
        if(p>0){
            this.glow(c,0,0,w*.46,h*.46,death.archetype.accent,p*.77);
            if(!still)for(let i=0;i<28;i++){
                const angle=i*2.4,dist=(1-((i*.318+p*1.5)%1))**2*w*.83;
                c.save();c.rotate(angle);
                this.glow(c,dist,0,3+dist*.13,.8,death.archetype.accent,p);
                c.restore();
            }
        }
        c.restore();
    }
    particles(c,list){
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        const still=this.game.sky.reduced;
        for(const p of list){
            const f=clamp(p.life/(p.maxLife||.6));
            const tail=(p.shape===1?.067:.023)*f;
            c.globalAlpha=f*(still?.37:.79);c.strokeStyle=p.color;c.lineWidth=Math.max(.38,p.size*(.15+f*.21));
            c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*tail,p.y-p.vy*tail);c.stroke();
            if(!still&&p.shape===2&&f>.33)this.glow(c,p.x,p.y,p.size*1.6,p.size,p.color,f*.81);
        }
        c.restore();
    }
    player(c,d){
        if(this.game.sky.reduced)return;
        const t=d.timer;
        c.save();c.globalCompositeOperation='lighter';
        for(const part of d.parts){
            const dt=t-part.at;
            if(dt<-.22||dt>.45||part.span!==40)continue;
            const f=clamp((dt+.22)/.26)*clamp(1-dt/.45);
            this.glow(c,part.x,part.y,7,5,'#ff870e',f*.72);
            this.glow(c,part.x,part.y,17,1,'#ffb549',f*.75);
        }
        const age=t-7.25;
        if(age>=0&&age<1.05){
            const r=12+32*Math.sqrt(age);
            stamp(c,this.plumes.hot,0,age*14,r,r*1.25,(1-age)**3*.8);
            this.glow(c,0,0,95,1.7,'#ffd180',clamp(1-age*3)**2);
        }
        c.restore();
    }
    draw(c){
        const still=this.game.sky.reduced;
        for(const e of this.events){
            const u=clamp(e.t/e.life),f=1-u,r=e.r;
            c.save();c.translate(e.x+e.vx*e.t*.32,e.y+e.vy*e.t*.32);
            if(!e.hit&&!still){
                // Slowly expanding opaque smoke belongs behind the hot gases.
                const size=r*(.66+1.42*Math.sqrt(u));
                c.save();c.rotate(e.angle+u*.36);
                stamp(c,this.plumes.ash,0,0,size,size,clamp(u*7)*f*(e.large?1:.68));
                c.restore();
                for(const q of e.shards){
                    const a=u/q.burn;
                    if(a>=1)continue;
                    const part=q.part,w=e.span,h=w*e.plate.aspect;
                    const travel=u*(1.5-.57*u),dx=q.dx*travel,dy=q.dy*travel;
                    const px=part.x*w+dx,py=part.y*h+dy+u*u*r*.45;
                    c.save();c.translate(px,py);
                    c.globalAlpha=clamp((1-a)*3);
                    if(!this.game.lighting?.lean||e.large){
                        c.save();c.rotate(Math.atan2(q.dy,q.dx));
                        const len=r*.62*(1-a);
                        if(e.large){
                            c.globalCompositeOperation='lighter';
                            stamp(c,e.cold?this.plumes.ice:this.plumes.hot,-len*.4,0,len*.76,len*.23,.68*(1-a));
                        }
                        this.glow(c,-len*.5,0,len,1+r*.04,e.cold?'#65cbff':'#ff7023',.78);
                        c.restore();
                    }
                    c.rotate(q.spin*u);
                    const scale=1-a*.54;
                    c.scale(scale*(.21+.79*Math.abs(Math.cos(q.roll*u))),scale);
                    c.drawImage(part.img,part.ox*w,part.oy*h,part.width*w,part.height*h);
                    c.restore();
                }
            }
            c.globalCompositeOperation='lighter';
            const color=e.color,hot=e.cold?this.plumes.ice:this.plumes.hot;
            if(still&&!e.hit){
                stamp(c,hot,0,0,r*1.16,r*1.16,.74*f);
                this.glow(c,0,0,r*1.72,2,color,.55*f);
            }else if(e.hit){
                this.glow(c,0,0,r*1.16,r*.8,color,still?.42*f:f*.91);
            }else{
                const size=r*(.54+1.09*Math.sqrt(clamp(u*2.6)));
                const flash=clamp(1-u*4.6)**2,fire=clamp(1-u*1.56);
                c.save();c.globalCompositeOperation='source-over';c.rotate(e.angle+u*.53);
                stamp(c,hot,0,0,size,size*.93,fire);
                if(e.large||!this.game.lighting?.lean){
                    const count=e.large?8:3;
                    for(let i=0;i<count;i++){
                        c.rotate(2.4);
                        const age=u-(i%4)*.046;
                        if(age<0)continue;
                        const k=clamp(1-age*2.18);
                        const d=(.27+age*1.24)*r,s=(.26+age*1.26)*r;
                        stamp(c,hot,d,0,s,s*.86,k*.69);
                    }
                }
                c.restore();
                this.glow(c,0,0,r*.83,r*.75,e.cold?'#72ceff':'#ff9c36',fire*fire*.63);
                this.glow(c,0,0,r*.45,r*.36,color,flash);
                this.glow(c,0,0,r*(e.large?5:2.9),r*.084+1,color,flash);
                this.glow(c,0,0,r*.27,r*.52,'#ffeed5',flash);
                if(e.large&&u<.6){
                    c.save();c.scale(1,.39);
                    c.strokeStyle=color;c.globalAlpha=.76*(1-u/.6)**2;c.lineWidth=1.4;
                    c.beginPath();c.arc(0,0,r*(.3+4.2*Math.sqrt(u)),0,tau);c.stroke();
                    c.restore();
                }
            }
            for(const q of e.sparks){
                const a=u/q.life;if(a>=1)continue;
                const d=r*a*(1.64-.67*a),tail=d*(.68+.32*a);
                c.globalAlpha=(1-a)**1.5;c.strokeStyle=a<.33?'#fff6ce':color;c.lineWidth=q.width;
                c.beginPath();c.moveTo(tail*q.x,tail*q.y);c.lineTo(d*q.x,d*q.y);c.stroke();
            }
            c.restore();
        }
    }
}
window.IcarusDestruction=Destruction;
})();
