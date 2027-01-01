// World-space emitters and reusable, alpha-clipped lighting for ship sprites.
// The simulation owns positions and clocks. No rendering samples the game RNG.
(()=>{
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const skies=['#9adfff','#ff9a50','#ec9aff','#b4a7ff','#ffb355','#aeeaff','#88ffdc','#b796ff',
    '#f7b1eb','#ff943b','#a4c7ee','#94bcff','#ffeac6','#8bedff','#fde0a3','#ff9b58','#ffd680','#73ddff'];
function surface(size){
    const el=document.createElement('canvas');
    el.width=el.height=size;
    return el.getContext('2d');
}
class BattlefieldLighting {
    constructor(game){
        this.game=game;
        this.flashes=[];
        this.sources=[];
        this.ramps=new Map();
        this.buffers=new Map();
        this.reflections=new WeakMap();
        this.last=0;
        this.average=1/60;
    }
    flash(x,y,color,radius=95,power=.5,life=.16){
        if(!Number.isFinite(x+y)||!color||this.game.sky.reduced)return;
        const time=this.game.elapsed;
        const list=this.flashes;
        // Collapse near-identical pulses from burst weapons at their source.
        for(let i=list.length-1;i>=0;i--){
            const f=list[i];
            if(time-f.start>.045)break;
            if(f.color===color&&Math.abs(f.x-x)+Math.abs(f.y-y)<14&&f.power>=power)return;
        }
        if(list.length>=24)list.shift();
        list.push({x,y,color,radius,power,start:time,life});
    }
    impact(p,hit){
        const dx=(hit?.x??p.x)-p.x,dy=(hit?.y??p.y)-p.y;
        const angle=Math.hypot(dx,dy)>1?Math.atan2(dy,dx):Math.atan2(-(hit?.vy||1),-(hit?.vx||0));
        this.ripple={owner:p,angle,time:this.game.elapsed};
        const r=p.radius+11;
        this.flash(p.x+r*Math.cos(angle),p.y+r*Math.sin(angle),p.computed.shieldColor,118,.94,.42);
    }
    shield(c,p){
        const hit=this.ripple;
        if(!hit||p!==hit.owner)return;
        const t=(this.game.elapsed-hit.time)/.52;
        if(t<0||t>=1)return;
        const r=p.radius+11;
        c.save();c.rotate(hit.angle);c.lineCap='round';
        c.globalCompositeOperation='lighter';
        for(let i=0;i<(this.reduced?1:3);i++){
            const age=t-i*.125;
            if(age<0)break;
            const spread=.16+(this.reduced?.5:age*2.1);
            c.globalAlpha=.89*(1-t)**2;c.lineWidth=2.2-i*.55;
            c.strokeStyle=i===0?'#edfcff':p.computed.shieldColor;
            c.beginPath();c.arc(0,0,r+i*2, -spread,spread);c.stroke();
        }
        c.restore();
    }
    scene(s,weight){
        if(!weight||!s)return;
        const {width:w,height:h}=this.game,id=s.theme;
        const color=id===2&&s.palette?'rgb('+s.palette[2]+')':skies[id]||skies[0];
        let x=.23*w,y=-.08*h,power=.37;
        // The sky renderer records the actual positions of moving bodies.
        if(s.bodies?.length){
            for(const b of s.bodies)this.sources.push({...b,power:b.power*weight});
            power=.22;
        }
        if(id===9){
            ({x,y}=s.sunPosition(w,h));power=.93;
        }else if(id===1){
            ({x,y}=s.horizon(w,h));power=.63;
        }else if(id>=4&&id<=6){
            x=[.78,.21,.68][id-4]*w;y=(.46-.19*s.approach)*h;power=.64;
        }else if(id===2){
            x=w*(.5+.49*Math.sin(s.time*.26));y=h*.22;
            power=.43;
        }else if(id===15){
            const pos=s.corePosition(w,h);
            x=pos.x;y=pos.y;power=.67;
        }else if(id===7||id>=12){
            x=w*(.5+.12*Math.sin(s.travel*.04));y=.39*h;power=.52;
        }
        this.sources.push({x,y,color,radius:Math.hypot(w,h)*1.8,power:power*weight});
    }
    begin(){
        const g=this.game,t=g.elapsed,dt=t-this.last;
        if(dt<0||dt>1){this.flashes.length=0;this.ripple=null}
        this.last=t;
        if(dt>0&&dt<.15)this.average+=(dt-this.average)*.06;
        this.reduced=g.sky.reduced;
        this.lean=this.reduced||(g.graphics
            ? g.graphics.level==='low'||(g.graphics.level==='balanced'&&g.enemies.length>8)||
                (g.graphics.options.quality==='auto'&&g.enemies.length>16)
            : this.average>.021||g.enemies.length>16);
        this.sources.length=0;
        const blend=g.war?.next?clamp(g.war.blend||0):0;
        const mix=blend*blend*(3-2*blend);
        this.scene(g.sky,1-mix);
        this.scene(g.war?.next,mix);
        const ev=g.events;
        if(ev?.kind==='flare'){
            const power=clamp((ev.t+2)*.72)*clamp(7-ev.t);
            this.sources.push({x:g.width*ev.anchor,y:g.height*.14,radius:g.height*1.65,color:'#ff9433',power:power*1.06});
        }
        this.field=ev?.field;
        for(let i=this.flashes.length-1;i>=0;i--){
            const f=this.flashes[i],age=(t-f.start)/f.life;
            if(age<0||age>=1)this.flashes.splice(i,1);
            else if(!this.reduced){
                f.energy=f.power*(1-age)**1.65;
                this.sources.push(f);
            }
        }
    }
    sample(u){
        let first=null,second=null,high=0,low=0;
        for(const f of this.sources){
            const x=f.x-u.x,y=f.y-u.y,d2=x*x+y*y,r2=f.radius*f.radius;
            if(d2>=r2)continue;
            const value=(f.energy??f.power)*(1-d2/r2)**2;
            if(value>high){second=first;low=high;first=f;high=value}
            else if(value>low){second=f;low=value}
        }
        const angle=first?Math.atan2(first.y-u.y,first.x-u.x):0;
        return {first,second,high,low,angle};
    }
    ramp(color){
        if(!this.ramps.has(color)){
            const c=surface(96),g=c.createLinearGradient(0,0,96,0);
            g.addColorStop(0,'#020621ad');g.addColorStop(.42,'#02062100');
            g.addColorStop(.865,color);g.addColorStop(1,'#fff4cb');
            c.fillStyle=g;c.fillRect(0,0,96,96);
            if(this.ramps.size>=72)this.ramps.delete(this.ramps.keys().next().value);
            this.ramps.set(color,c.canvas);
        }
        return this.ramps.get(color);
    }
    shade(c,u,light=this.sample(u),rotation=0){
        const n=c.canvas.width;
        c.save();c.translate(n/2,n/2);
        c.globalCompositeOperation='source-atop';
        const lightAt=(angle,color,power)=>{
            c.save();c.rotate(angle-rotation);
            c.globalAlpha=clamp(power*.77);
            c.drawImage(this.ramp(color),-.5*n,-.74*n,n,1.48*n);
            c.restore();
        };
        if(light.second&&light.low>.07&&(!this.lean||u===this.game.player||u.archetype)){
            const f=light.second;
            lightAt(Math.atan2(f.y-u.y,f.x-u.x),f.color,light.low*.66);
        }
        if(light.first)lightAt(light.angle,light.first.color,light.high);
        const well=this.field;
        if(well){
            const dx=well.x-u.x,dy=well.y-u.y;
            const pull=clamp(well.power/70)*clamp(1-Math.hypot(dx,dy)/(well.core*5.5));
            if(pull>.02){
                c.rotate(Math.atan2(dy,dx)-rotation);
                const t=this.reduced?0:this.last;
                c.globalAlpha=pull*(.57+.16*Math.sin(t*7+u.x*.03));
                c.transform(1,0,well.spin*.28,1,0,0);
                c.drawImage(this.ramp('#bb91ff'),-.67*n,-n,1.16*n,n*2);
                c.globalAlpha*=.68;
                c.fillStyle='#dbedff';
                c.fillRect(-.33*n,(-.06+.17*Math.sin(t*3.7+u.y*.02))*n,n,.065*n);
            }
        }
        c.restore();
    }
    // Dense formations use a masked reflection over the fixed chest plate.
    // Cache twelve incident directions per color. The intensity, bank and
    // source selection are still calculated for each ship every frame.
    reflect(c,actor,body,height,roll){
        const key=this.sample(actor);
        let cache=this.reflections.get(body);
        if(!cache){cache=new Map();this.reflections.set(body,cache)}
        const pass=(angle,color,power,tide=false)=>{
            const turn=Math.round((angle-roll)*6/Math.PI);
            const id=color+':'+turn+(tide?'t':'');
            let mask=cache.get(id);
            if(!mask){
                mask=surface(body.width);
                const w=body.width,h=body.height;
                mask.save();mask.translate(w/2,h/2);mask.rotate(turn*Math.PI/6);
                if(tide){
                    mask.transform(1,0,.29,1,0,0);
                    mask.drawImage(this.ramp(color),-.65*w,-w,1.1*w,2*w);
                    mask.fillStyle='#c4e8ff99';mask.fillRect(-.31*w,0,w,.055*w);
                }else mask.drawImage(this.ramp(color),-.5*w,-w,w,2*w);
                mask.restore();mask.globalCompositeOperation='destination-in';
                mask.drawImage(body,0,0);
                if(cache.size>=32)cache.delete(cache.keys().next().value);
                cache.set(id,mask);
            }
            c.save();c.globalAlpha*=clamp(power*.65);
            c.drawImage(mask.canvas,0,0,body.width,body.height,0,0,420,height);c.restore();
        };
        if(key.first)pass(key.angle,key.first.color,key.high);
        const well=this.field;
        if(well){
            const dx=well.x-actor.x,dy=well.y-actor.y;
            const pull=clamp(well.power/70)*clamp(1-Math.hypot(dx,dy)/(well.core*5.5));
            const variation=this.reduced?0:.18*Math.sin(this.last*7+actor.x*.03);
            if(pull>.02)pass(Math.atan2(dy,dx),'#bb91ff',pull*(.68+variation),true);
        }
    }
    start(size,span){
        let c=this.buffers.get(size);
        if(!c){c=surface(size);this.buffers.set(size,c)}
        c.clearRect(0,0,size,size);
        c.save();c.translate(size/2,size/2);c.scale(size/span,size/span);
        return c;
    }
    finish(dst,c,u,span,rotation=0){
        c.restore();this.shade(c,u,undefined,rotation);
        dst.drawImage(c.canvas,-span/2,-span/2,span,span);
    }
}
window.IcarusLighting=BattlefieldLighting;
})();
