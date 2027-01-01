// The simulation owns the approach clock. Render everything, including the
// nameplate, from that clock so pausing and slow frames cannot skip the handoff.
(()=>{
'use strict';
const TAU=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const profiles={
    aurelius:  {ink:'#ffb446',edge:'#ffe592',spin:.47,bank:.14,depth:1.6},
    daedalus:  {ink:'#43caff',edge:'#a2ffff',spin:-1.65,bank:-.54,depth:1.1},
    talos:     {ink:'#ff702d',edge:'#ffcc8a',spin:.29,bank:0,depth:2.1},
    chimera:   {ink:'#d360ff',edge:'#ffbcff',spin:-.76,bank:.32,depth:1.22},
    helios:    {ink:'#ff392e',edge:'#ffc378',spin:.37,bank:-.16,depth:1.45},
    maw:       {ink:'#f4362c',edge:'#ff9872',spin:-.94,bank:.22,depth:2},
    cathedral: {ink:'#a372ff',edge:'#eed1ff',spin:.25,bank:0,depth:1.48},
    seraph:    {ink:'#57d8ff',edge:'#ffe192',spin:0,bank:-.09,depth:1.32},
    mothership:{ink:'#ed2a59',edge:'#ffce83',spin:-.62,bank:0,depth:2.25}
};
function ring(c,r,tint,width=1,a=0,b=TAU){
    c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=tint;c.lineWidth=width;c.stroke();
}
function bloom(c,x,y,w,h,color,power){
    if(w<=0||h<=0||power<=0)return;
    c.save();c.globalCompositeOperation='lighter';c.translate(x,y);c.scale(w,h);
    const l=c.createRadialGradient(0,0,0,0,0,1);
    l.addColorStop(0,'#fff6e4');l.addColorStop(.17,color+'c4');l.addColorStop(.49,color+'42');l.addColorStop(1,color+'00');
    c.globalAlpha*=clamp(power);c.fillStyle=l;c.fillRect(-1,-1,2,2);c.restore();
}
// One transparent plate for the current boss. Fine tracery is rasterized
// once, then moves independently of the moving ship and the stardust.
function plate(id,{ink,edge}){
    const image=document.createElement('canvas');
    image.width=image.height=850;
    const c=image.getContext('2d');
    c.translate(425,425);c.scale(2,2);
    const path=(d,fill,line,width=.75)=>{
        const p=new Path2D(d);c.fillStyle=fill;c.fill(p);
        c.strokeStyle=line;c.lineWidth=width;c.stroke(p);
    };
    const repeat=(count,fn)=>{
        c.save();
        for(let i=0;i<count;i++){fn(i);c.rotate(TAU/count)}
        c.restore();
    };
    const g=c.createRadialGradient(0,0,9,0,0,182);
    g.addColorStop(0,'#060211');g.addColorStop(.48,'#0e091fe0');g.addColorStop(.59,ink+'91');
    g.addColorStop(.64,ink+'30');g.addColorStop(1,ink+'00');
    c.fillStyle=g;c.fillRect(-185,-185,370,370);
    c.shadowColor=ink;c.shadowBlur=9;
    if(id==='aurelius'){
        repeat(36,i=>{
            const r=i%3?139:184;
            path('M-6 -107 L0 -'+r+' L6 -107 0 -119Z',ink+'70',edge+'ef');
            if(i%3===0)path('M-3 -151L0 -169 3 -151 0 -144Z',edge,'#fffbec');
        });
        ring(c,124,edge);ring(c,128,ink);
    }else if(id==='daedalus'){
        for(let i=0;i<5;i++){
            c.rotate(.23);const r=113+13*i;
            repeat(6,()=>{
                ring(c,r,edge,1,0,.82);ring(c,r+3,ink+'ae',3,0,.67);
                c.fillStyle=edge;c.fillRect(r-1,0,2,11);
                c.fillRect(r-2,-5,4,4);
            });
        }
    }else if(id==='talos'){
        repeat(16,i=>{
            path('M-18 -115L-19 -145 -13 -154 13 -154 19 -145 18 -115Z','#472729',edge+'ad',1.2);
            path('M-11 -121L-12 -146 12 -146 11 -121Z','#110e19',ink);
            for(let j=0;j<4;j++){c.fillStyle=j===3?edge:ink+'8e';c.fillRect(-8,-126-j*5,16,2)}
            if(i%4===0)path('M-7 -159L0 -182 7 -159Z',ink,edge);
        });
        ring(c,158,ink,2);ring(c,162,edge+'bb');
    }else if(id==='chimera'){
        repeat(3,()=>{
            c.save();c.translate(0,-52);
            ring(c,108,edge);ring(c,114,ink,2);
            for(let i=0;i<15;i++){c.rotate(TAU/15);bloom(c,0,-114,3,7,edge,.86)}
            c.restore();
        });
    }else if(id==='helios'){
        c.fillStyle='#05030d';c.beginPath();c.arc(0,0,119,0,TAU);c.fill();
        ring(c,119,ink,5);ring(c,117,'#fff7cc',1.25);
        repeat(42,i=>{
            const r=126+39*Math.sin(3.7*i)**6;
            path('M-5 -120 Q12 -'+r+' 27 -'+r+' Q13 -'+(r-5)+' 6 -119',ink+'40',edge+'9c');
        });
        bloom(c,80,-90,72,18,edge,1);
    }else if(id==='maw'){
        repeat(18,i=>{
            path('M-21 -136 Q-19 -98 13 -87 Q-2 -111 17 -148 L4 -158Z','#360d1f',ink,1.6);
            path('M-18 -134Q-11 -103 12 -88 L-3 -117Z',edge+'ba',edge);
            if(!(i%3))bloom(c,0,-146,6,26,edge,1);
        });
        ring(c,159,ink);
    }else if(id==='cathedral'){
        repeat(12,()=>{
            path('M0 -104Q-50 -148 0 -186Q50 -148 0 -104Z','#4520829e',edge,1.3);
            path('M0 -112Q-32 -146 0 -178Q32 -146 0 -112ZM0 -113V-178',ink+'73',edge);
            path('M-14 -144L0 -163 14 -144 0 -126Z','#ffe7ba61',edge);
            bloom(c,0,-144,8,18,'#ffde90',.9);
        });
        ring(c,167,'#fcd09d');ring(c,170,edge+'a0');
    }else if(id==='seraph'){
        for(const side of [-1,1]){
            c.save();c.scale(side,1);
            for(let j=0;j<13;j++){
                c.save();c.rotate(j*.102);
                path('M23 -53Q83 -150 165 -121Q122 -114 61 -48Z','#1d4761cd',edge,1);
                path('M55 -69 Q92 -119 155 -121 Q100 -106 57 -64Z',ink+'84','#cff5ffce');
                c.restore();
            }
            c.restore();
        }
        ring(c,116,edge,1.6);ring(c,124,ink);
    }else{
        ring(c,114,ink,3);ring(c,118,edge);
        repeat(8,()=>{
            path('M-36 -115Q0 -184 36 -115L0 -152Z',ink+'c9',edge);
            path('M-9 -144L0 -198 9 -144 0 -164Z','#380e22',edge);
            bloom(c,0,-148,9,26,ink,1);
        });
        ring(c,149,edge+'90');ring(c,153,ink+'98');
    }
    c.shadowBlur=0;
    ring(c,104,edge+'a8');ring(c,109,edge+'c6',1.25);
    repeat(120,i=>{
        c.fillStyle=i%5?ink:edge;
        c.fillRect(-.45,-108,1,i%5?3:10);
    });
    return image;
}
function lettering(c,txt,y,size,font,color,width,tracking){
    c.font=font.replace('@',size+'px');
    c.letterSpacing=tracking+'px';
    const n=c.measureText(txt).width;
    if(n>width){
        const scale=width/n;
        c.font=font.replace('@',size*scale+'px');c.letterSpacing=tracking*scale+'px';
    }
    c.fillStyle=color;c.fillText(txt,0,y,width);
}
// Leave room for the touch joystick on short phone displays.
const titleLine=h=>Math.min(.645,Math.max(.549,1-162/h));
function caption(c,f,w,h,progress,a){
    const fade=smooth(.12,.26,progress)*(1-smooth(.57,.69,progress));
    if(fade<=0)return;
    const size=Math.min(w/400,h/560,1.52);
    c.save();c.translate(w/2,h*titleLine(h)+9*size*(1-smooth(.12,.36,progress)));
    c.globalAlpha*=fade;
    const dark=c.createLinearGradient(0,-62*size,0,62*size);
    dark.addColorStop(0,'#02051300');dark.addColorStop(.28,'#020514c7');dark.addColorStop(.55,'#030511ef');
    dark.addColorStop(.78,'#030511bb');dark.addColorStop(1,'#03051100');
    c.fillStyle=dark;c.fillRect(-w/2,-62*size,w,124*size);
    c.textAlign='center';c.textBaseline='middle';
    const title=Math.min(32*size,w*.082),measure=w*.91;
    const kicker=f.kicker.replace(/•/g,'  /  ');
    lettering(c,kicker,-31*size,Math.max(10,10.2*size),'bold @ Arial, sans-serif',a.edge,measure,2*size);
    c.shadowColor=a.ink;c.shadowBlur=10;
    lettering(c,f.title,0,title,'normal @ Georgia, serif','#ffefd1',measure,1.25*size);
    c.shadowBlur=0;
    c.strokeStyle=a.edge;c.lineWidth=.7;
    for(const s of [-1,1]){
        c.save();c.scale(s*size,size);
        const l=c.createLinearGradient(0,0,164,0);
        l.addColorStop(0,a.edge);l.addColorStop(1,a.ink+'00');
        c.fillStyle=l;c.fillRect(7,21,157,1);
        c.beginPath();c.moveTo(0,17);c.lineTo(4,21);c.lineTo(0,25);c.stroke();c.restore();
    }
    lettering(c,f.subtitle,39*size,Math.max(10,10*size),'bold @ Arial, sans-serif','#e1eaff',measure,1.22*size);
    c.restore();
}
class Entrances{
    constructor(g){this.g=g;this.veiled=false}
    get enabled(){return !this.g.sky.reduced&&this.g.graphics?.options.entrances!==false}
    veil(hide){
        if(hide===this.veiled)return;
        this.veiled=hide;
        this.g.stage.classList.toggle('revealing-boss',hide);
        if(hide)this.g.dom.bossHud.style.visibility='hidden';
        else this.g.dom.bossHud.style.removeProperty('visibility');
    }
    start(b,kicker,title,subtitle){
        this.arrival={b,kicker,title,subtitle,y:b.y};
        this.veil(this.enabled);
        return this.enabled;
    }
    // The group receives its own start after the first capital is constructed.
    progress(b){
        const y=this.arrival.y;
        return clamp((b.y-y)/Math.max(1,b.targetY-y));
    }
    prepare(c){
        const g=this.g,b=g.boss,f=this.arrival;
        this.active=!!(b?.entering&&f?.b===b&&!g.bossDeath&&!g.playerDeath&&this.enabled);
        if(!this.active){
            this.veil(false);
            if(f&&(!b?.entering||b!==f.b)){this.arrival=null;this.tile=null}
            return;
        }
        const p=this.progress(b);
        this.veil(p<.69);
        const id=b.archetype.id,a=profiles[id]||profiles.aurelius;
        if(this.tile?.id!==id)this.tile={id,image:plate(id,a)};
        const w=g.width,h=g.height;
        const fade=smooth(0,.16,p)*(1-smooth(.63,.97,p));
        c.save();c.globalAlpha*=fade;
        const shade=c.createRadialGradient(w/2,h*.33,0,w/2,h*.33,h*.7);
        shade.addColorStop(0,'#01051815');shade.addColorStop(.65,'#02031091');shade.addColorStop(1,'#020410cb');
        c.fillStyle=shade;c.fillRect(0,0,w,h);
        const bar=h*.043*fade;
        c.fillStyle='#01030c';c.fillRect(0,0,w,bar);c.fillRect(0,h-bar,w,bar);
        c.fillStyle=a.edge+'73';c.fillRect(0,bar,w,.65);c.fillRect(0,h-bar,w,.65);
        c.restore();
        caption(c,f,w,h,p,a);
    }
    tick(b){
        if(!this.enabled||!b.entering||this.arrival?.b!==b)return;
        const f=this.arrival,p=this.progress(b);
        const depth=profiles[b.archetype.id]?.depth||1;
        if(!f.rise&&p>.055){
            f.rise=true;
            // Celestial encounters have a synchronized environmental boom.
            if(!b.group&&this.g.director?.encounter?.boss===b)return;
            this.g.sound.cue('flagship-rise',1.5,0,.01,true,s=>{
                s('lowpass',260,1700,1.53,.23,0,.45);
                s('sine',128/depth,32,1.5,.16,0,.19);
                s('bandpass',3300,270,1.15,.09,.24,.11);
            });
        }
        if(!f.lock&&p>.7){
            f.lock=true;
            this.g.sound.cue('hangar-lock',.8,0,.02,true,s=>{
                s('lowpass',2100,140,.6,.31,0,.013);
                s('bandpass',3200,730,.35,.14,.12);
                s('sine',90,34,.68,.14,.11);
            });
        }
    }
    draw(c,b){
        if(!this.active||this.arrival?.b!==b)return false;
        if(!b.group&&this.g.director?.encounter?.drawEntrance(c,b,this))return true;
        this.drawShip(c,b);
        return true;
    }
    drawShip(c,b,anchor){
        const g=this.g,w=g.width,h=g.height,p=this.progress(b);
        const id=b.archetype.id,a=profiles[id]||profiles.aurelius;
        const deploy=smooth(.59,.94,p);
        const depth=smooth(.06,.47,p);
        const shift=titleLine(h)-.645;
        const center=h*(.30+shift*.71),span=Math.min(w*.45,h*(.26+shift*.5),278);
        // Leave the landmark before the corona reaches full width. Its
        // projected center can be as low as the title on short screens.
        const rise=smooth(.045,.337,p);
        const x=mix(mix(anchor?.x??w*.5,w*.5,rise),b.x,deploy);
        const y=mix(mix(anchor?.y??center,center,rise),b.targetY,deploy);
        const unfold=smooth(.015,.34,p);
        const light=smooth(0,.1,p)*(1-smooth(.52,.89,p));
        const size=span*(.24+.85*unfold)*(1-.33*deploy);
        if(light>0){
            c.save();c.translate(x,y);
            c.globalAlpha*=light;
            c.save();c.rotate((p-.44)*a.spin);
            c.drawImage(this.tile.image,-size,-size,size*2,size*2);c.restore();
            c.globalCompositeOperation='lighter';
            const count=g.graphics?.level==='low'?26:76;
            for(let i=0;i<count;i++){
                const u=(i*.618+p*(1.3+(i%5)*.2))%1;
                const angle=i*2.39996+(1-u)*a.spin*.35;
                const d=size*(.32+1.2*u*u);
                const X=Math.cos(angle),Y=Math.sin(angle);
                const l=(1+u*u*12)*a.depth;
                c.strokeStyle=i%3?a.ink:a.edge;c.lineWidth=i%4?.7:1.45;
                c.globalAlpha=light*Math.sin(u*Math.PI)*.87;
                c.beginPath();c.moveTo(X*d,Y*d);c.lineTo(X*(d+l),Y*(d+l));c.stroke();
            }
            c.restore();
        }
        const sizeAtRest=94*(b.visualScale||1);
        const close=b.group?Math.min(1.14,w/(2*(b.orbitRadius||100)+200)):span*1.05/sizeAtRest;
        const scale=mix(mix(.035,close,depth),1,deploy);
        if(p>.035){
            c.save();c.translate(x,y);
            c.rotate(a.bank*(1-smooth(.05,.70,p)));
            c.scale(scale,scale);c.translate(-b.x,-b.y);
            if(b.group)g.drawCapitalGroup(c,b,deploy);
            else g.drawBoss(c,b,deploy);
            c.restore();
        }
        const burst=Math.exp(-((p-.19)**2)*390);
        if(burst>.003){
            bloom(c,x,y,span*.74,span*.56,a.ink,burst*.85);
            bloom(c,x,y,w*.81,span*.026,a.edge,burst);
        }
    }
}
window.IcarusEntrances=Entrances;
})();
