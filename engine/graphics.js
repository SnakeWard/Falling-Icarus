// Presentation policy. Simulation, targeting and replay clocks stay at 60 Hz.
(()=>{
'use strict';
const key='falling-icarus-graphics-v1';
const tiers={
    low:      {name:'Low',     pixels:1,   sky:.8, hz:20, particles:180},
    balanced: {name:'Balanced',pixels:1.5, sky:1,  hz:30, particles:340},
    high:     {name:'High',    pixels:2,   sky:2,  hz:0,  particles:520}
};
const levels=Object.keys(tiers);
const defaults={quality:'auto',rate:60,motion:'system',entrances:true,shake:true,meter:false};
function validated(input){
    const o={...defaults};
    if(!input)return o;
    if(input.quality==='auto'||levels.includes(input.quality))o.quality=input.quality;
    if([0,30,60].includes(input.rate))o.rate=input.rate;
    if(['system','full','reduced'].includes(input.motion))o.motion=input.motion;
    for(const k of ['entrances','shake','meter'])if(typeof input[k]==='boolean')o[k]=input[k];
    return o;
}
class Graphics{
    constructor(g){
        this.g=g;
        this.pref=window.matchMedia('(prefers-reduced-motion: reduce)');
        let loaded;
        try{loaded=JSON.parse(localStorage.getItem(key))}catch{}
        this.options=validated(loaded);
        this.auto=2;
        this.panel=document.getElementById('graphics-panel');
        this.meter=document.getElementById('graphics-meter');
        this.pref.addEventListener?.('change',()=>this.apply());
        this.bind();
        this.apply();
    }
    bind(){
        const dialog=this.panel;
        for(const b of document.querySelectorAll('[data-graphics]')){
            b.addEventListener('click',()=>{this.sync();dialog.showModal()});
        }
        dialog.addEventListener('change',e=>{
            const el=e.target;
            this.set({[el.name]:el.type==='checkbox'?el.checked:el.name==='rate'?Number(el.value):el.value});
        });
        dialog.querySelector('[data-reset]').onclick=()=>{this.auto=2;this.set(defaults)};
        dialog.querySelector('[data-done]').onclick=()=>dialog.close();
    }
    set(change){
        this.options=validated({...this.options,...change});
        try{localStorage.setItem(key,JSON.stringify(this.options))}catch{}
        this.apply();
    }
    apply(){
        const o=this.options,g=this.g;
        this.level=o.quality==='auto'?levels[this.auto]:o.quality;
        this.tier=tiers[this.level];
        this.reduced=o.motion==='system'?this.pref.matches:o.motion==='reduced';
        g.sky.reduced=this.reduced;
        if(g.war?.next)g.war.next.reduced=this.reduced;
        g.maxParticles=this.tier.particles;
        this.picture=null;
        g.sizeSurface(this.tier.pixels);
        this.resizePending=false;
        this.next=undefined;
        this.resetWindow();
        this.slow=this.fast=0;
        document.documentElement.classList.toggle('calm-flight',this.reduced);
        this.sync();
    }
    sync(){
        const d=this.panel,o=this.options;
        for(const el of d.querySelectorAll('[name]')){
            if(el.type==='radio')el.checked=el.value===o.quality;
            else if(el.type==='checkbox')el.checked=o[el.name]&&!(this.reduced&&el.name!=='meter');
            else el.value=o[el.name];
        }
        const tips={
            auto:'Adjusts resolution, lighting and background detail during flight.',
            low:'Fewer particles, simplified lighting and scenery up to 20 FPS.',
            balanced:'Lighter lighting and scenery up to 30 FPS. Combat keeps its own frame limit.',
            high:'Full lighting, detailed debris and scenery on every frame.'
        };
        d.querySelector('[data-description]').textContent=tips[o.quality];
        d.querySelector('[data-current]').textContent=this.tier.name+'  ·  '+this.g.canvas.width+' × '+this.g.canvas.height;
        for(const name of ['shake','entrances'])d.querySelector('[name='+name+']').disabled=this.reduced;
        d.querySelector('[data-quiet]').hidden=!this.reduced;
        this.showMeter();
    }
    showMeter(){
        const g=this.g;
        const visible=this.options.meter&&g.state==='playing';
        if(this.meter.hidden===visible)this.meter.hidden=!visible;
        if(visible){
            const text=(g.fps||'–')+' FPS · '+this.tier.name;
            if(this.meter.textContent!==text)this.meter.textContent=text;
        }
    }
    resetWindow(){
        this.first=undefined;this.count=0;this.cost=0;
    }
    // Keep a phase-aligned deadline on 90, 120 and 144 Hz displays.
    // Cap unattended menus separately. The hangar still animates its test bench.
    due(now){
        const g=this.g;
        // A canvas resize clears its pixels. Apply a tier change immediately
        // before painting the next frame, never on a frame already presented.
        if(this.resizePending)this.apply();
        const active=g.state==='playing'||g.state==='cinematic';
        const rate=active&&!g.forge?.panel.open?this.options.rate:g.state==='hangar'?30:15;
        if(this.state!==g.state||rate!==this.rate||this.hidden!==document.hidden){
            this.rate=rate;this.state=g.state;this.hidden=document.hidden;
            this.slow=this.fast=0;
            this.resetWindow();this.next=undefined;
            this.showMeter();
        }
        if(document.hidden)return false;
        if(!rate)return true;
        const dt=1000/rate;
        if(this.next!==undefined&&now+.5<this.next)return false;
        this.next=this.next===undefined||now-this.next>=dt?now+dt:this.next+dt;
        return true;
    }
    sample(now,ms){
        if(this.g.state!=='playing'||this.g.forge?.panel.open||document.hidden)return;
        if(this.first===undefined||now-this.previous>400){
            this.first=this.previous=now;this.count=0;this.cost=0;return;
        }
        this.previous=now;
        this.count++;this.cost+=ms;
        const span=now-this.first;
        if(span<1000)return;
        const fps=this.g.fps=Math.round(1000*this.count/span);
        const cost=this.cost/this.count;
        this.first=now;this.count=0;this.cost=0;
        this.showMeter();
        if(this.options.quality!=='auto')return;
        const goal=this.options.rate||60;
        // Two bad windows to step down, eight healthy ones to step up.
        this.slow=fps<goal*.8||cost>960/goal?this.slow+1:0;
        this.fast=fps>=goal*.95&&cost<580/goal?this.fast+1:0;
        if(this.slow>=2&&this.auto>0){this.auto--;this.resizePending=true}
        else if(this.fast>=8&&this.auto<2){this.auto++;this.resizePending=true}
    }
    backdrop(c){
        const g=this.g,w=g.width,h=g.height;
        if(g.sky.theme===undefined){c.fillStyle='#030615';c.fillRect(0,0,w,h);return}
        const paint=(ctx,scale)=>{
            g.sky.draw(ctx,w,h,g.stars,g.warpMult);
            g.war?.overlay(ctx,scale);
        };
        if(!this.tier.hz){paint(c,g.dpr);return}
        // Cache only the two blended skies. Hazards, telegraphs, terrain,
        // actors and projectiles are always composed on the main surface.
        const p=this.picture??={canvas:document.createElement('canvas')};
        const scale=Math.min(this.tier.sky,g.dpr);
        if(p.sky!==g.sky||p.job!==g.sky.job||p.width!==w||p.height!==h||
            p.incoming!==g.war?.next||p.images!==g.sky.images||p.at>g.elapsed||
            g.elapsed-p.at+1e-6>=1/this.tier.hz){
            const a=p.canvas,W=Math.ceil(w*scale),H=Math.ceil(h*scale);
            if(a.width!==W||a.height!==H){a.width=W;a.height=H}
            const layer=a.getContext('2d',{alpha:false});
            layer.setTransform(scale,0,0,scale,0,0);
            paint(layer,scale);
            Object.assign(p,{sky:g.sky,job:g.sky.job,width:w,height:h,at:g.elapsed,
                incoming:g.war?.next,images:g.sky.images});
        }
        c.drawImage(p.canvas,0,0,w*scale,h*scale,0,0,w,h);
    }
}
window.IcarusGraphics=Graphics;
})();
