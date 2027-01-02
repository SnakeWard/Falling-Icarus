// Azrael's interchangeable hardpoints. Local units match the 90 x 90 flight tile.
// The simulation supplies all timing, including the wing gun jam and phase shield.
(()=>{
'use strict';
const tau=Math.PI*2;
const hulls=[
    ['Needle',80,0,226,1024],['Paladin',420,0,312,1000],
    ['Twin Spire',817,0,286,1024],['Rose Window',1200,0,288,1024]
];
const systems=[
    ['Lance',17,16,204,980],['Organ',250,16,214,980],['Amethyst',505,4,206,992],
    ['Bell',753,69,236,900],['Reliquary',1006,35,280,932],['Vortex',1304,30,232,962]
];
// The wing pin is on the right edge of each left wing, measured from the top.
const wings=[
    ['Raven',.25],['Briar',.29],['Executioner',.29],['Vesper',.28],
    ['Mended Talon',.49],['Seraph',.41],['Night Glass',.51],['Belfry',.60]
];
const builds=[
    {hull:0,gun:0,drive:3,span:38,sweep:.13,mount:14,reach:19,
        cue:'Red enamel shows between overlapping black feathers. The outer blades fold back when Azrael banks.',
        counter:'Move off the centerline during the first dive. Let him pass, then reverse onto his tail.'},
    {hull:1,gun:1,drive:4,span:37,sweep:-.16,mount:16,reach:18,
        cue:'Serrated gun decks flank a silver visor. Watch the twin brass barrels as the targeting line brightens.',
        counter:'Wait for his targeting line to settle before dodging. A double tap in the same direction rolls clear.'},
    {hull:2,gun:2,drive:5,span:40,sweep:.24,mount:13,reach:22,
        cue:'Amethyst glass hangs beneath thin scythe wings. Look for the ruby between the twin prow blades.',
        counter:'Track the solid ruby through the afterimages. Hold your fire until the phase shield drops.'},
    {hull:3,gun:1,drive:3,span:39,sweep:.02,mount:17,reach:21,
        cue:'A cathedral of scorched brass and blood glass. A rose window marks the spine between the hanging blades.',
        counter:'Keep firing during your reversal window. Sustained hits can jam both wing guns until the next phase.'},
    {hull:0,gun:0,drive:5,span:39,sweep:.23,mount:15,reach:23,
        cue:'Gold seams bind the fractured wing edges. A pair of broken halos turns behind the rebuilt frame.',
        counter:'Watch for the extra sideways feint. Change your dodge direction between passes.'},
    {hull:1,gun:0,drive:3,span:39,sweep:-.27,mount:17,reach:18,
        cue:'Cold cyan light leaks between tarnished silver vanes. A gold repair crosses the starboard engine.',
        counter:'If he is on your six, engage afterburner and hold the brake to force him past you.'},
    {hull:2,gun:2,drive:4,span:38,sweep:-.08,mount:16,reach:23,
        cue:'Violet tracery fills a pair of hooked wings. The crystal guns slide forward as the sights close.',
        counter:'Expect more frequent spreads. Alternate reversals to stop him anticipating your escape.'},
    {hull:3,gun:1,drive:5,span:40,sweep:.13,mount:20,reach:23,
        cue:'Six furnace spires burn along the wings. Twin rotary guns sit outboard of the rose window.',
        counter:'His full volley has five shots. Roll across the outer bracket or jam his wing guns with sustained fire.'}
];
function tile(width,height=width){
    const el=document.createElement('canvas');
    el.width=width;el.height=height;
    return el;
}
function cut(img,x,y,w,h,height){
    const el=tile(Math.round(height*w/h),height),c=el.getContext('2d');
    c.imageSmoothingQuality='high';
    c.drawImage(img,x,y,w,h,0,0,el.width,height);
    return el;
}
function light(color){
    const el=tile(96),c=el.getContext('2d');
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fff6da');g.addColorStop(.13,color);
    g.addColorStop(.46,color+'57');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(0,0,96,96);
    return el;
}
function shine(c,img,x,y,w,h,power){
    if(power<=0)return;
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,power);
    c.drawImage(img,x-w,y-h,w*2,h*2);c.restore();
}
function arc(c,r,a,b,color,width){
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.arc(0,0,r,a,b);c.stroke();
}
// Broken metal rings are drawn once per generation. Each has a different
// number of intact bays, short illuminated rails and an outward-facing thorn.
function ring(spec,outer){
    const el=tile(640),c=el.getContext('2d');
    c.translate(320,320);c.scale(8,8);
    const r=outer?32:26,n=(outer?3:4)+(spec.index-4),step=tau/n;
    const gold=c.createLinearGradient(r-3,0,r+4,0);
    ['#231d26','#dfb578','#473032','#ffe2ab'].forEach((v,i)=>gold.addColorStop(i/3,v));
    for(let i=0;i<n;i++){
        c.rotate(step);
        arc(c,r,.06,step*.82,'#17101e',2.2);
        arc(c,r+.8,.06,step*.82,'#dbb685',.24);
        arc(c,r-.83,.06,step*.82,'#906f50',.32);
        arc(c,r,.12,step*.64,spec.color,.42);
        arc(c,r+1.65,.2,step*.78,spec.trim,.13);
        c.fillStyle=gold;c.strokeStyle='#e3c08b';c.lineWidth=.14;
        c.beginPath();c.moveTo(r-2,0);c.lineTo(r,1.35);c.lineTo(r+(outer?5:3),0);
        c.lineTo(r,-1.35);c.closePath();c.fill();c.stroke();
        arc(c,r,0,.025,spec.color,.95);
    }
    return el;
}
function shaft(c,img,x,y,length,width){
    c.save();c.globalCompositeOperation='lighter';
    c.drawImage(img,x-width,y-length*.22,width*2,length*1.22);
    c.drawImage(img,x-width*.45,y-length*.11,width*.9,length*.57);
    c.restore();
}
function seam(c,img,x,y,power){
    c.save();c.translate(x,y);
    c.beginPath();c.moveTo(-3.5,-2);c.lineTo(-1,-1.5);c.lineTo(-.4,-.5);
    c.lineTo(1.7,-.65);c.lineTo(.65,.2);c.lineTo(3,2);
    c.lineWidth=.98;c.strokeStyle='#261418';c.stroke();
    c.lineWidth=.42;c.strokeStyle='#c97839';c.stroke();
    c.lineWidth=.16;c.strokeStyle='#fff39d';c.stroke();
    shine(c,img,0,0,4,3,power);c.restore();
}
function assemble(c,m,state={}){
    const {spec:s,glow,heat}=m;
    const {time=0,still=false,bank=0,charge=0,shot=Infinity,fan=false,jammed=false,
        shield=false,bands=0,departing=false,parts=0,plate=false}=state;
    const t=still?0:time,flex=still?0:Math.sin(t*2.7+s.index)*.042;
    const pulse=still?.5:.5+.5*Math.cos(t*5);
    const flash=still?0:Math.max(0,1-shot/.16);
    const kick=fan&&!jammed?flash:0;
    const connected=1-parts;
    const width=[17,23,21,21][s.hull],height=[72,66,73,72][s.hull];
    const y=-height*.53;
    if(m.rings&&!plate&&!departing&&connected>0){
        for(let i=0;i<2;i++){
            c.save();c.rotate((i?-.91:.54)*t+i*1.37);
            c.globalAlpha*=connected*(shield?1:.7);
            c.drawImage(m.rings[i],-40,-40,80,80);c.restore();
        }
    }
    for(const side of [-1,1]){
        c.save();c.scale(-side,1);
        const roll=side*bank;
        const x=-10-10*parts,nozzle=19+12*parts;
        const gunX=-s.mount-(30-s.mount)*parts;
        const muzzle=-s.reach+connected*(jammed?8:3.4*kick-2*charge)-18*parts;
        if(parts>0){
            c.save();c.globalAlpha*=parts*.75;c.setLineDash([.9,.9]);c.lineWidth=.23;c.strokeStyle=s.trim;
            c.beginPath();c.moveTo(-4,-5);c.lineTo(-34,-5);
            c.moveTo(-8,-5);c.lineTo(gunX,muzzle+14);
            c.moveTo(-5,9);c.lineTo(x,nozzle-9);c.stroke();c.restore();
        }
        c.save();c.translate(-4-26*parts,-4+7*parts);
        c.rotate((s.sweep+flex+.13*roll-(shield?.17:0)-(departing?.15:0))*connected);
        const w=s.span*(1-.1*Math.max(0,roll)*connected),h=s.span*.69;
        c.drawImage(m.wing,-w,-h*wings[s.index][1],w,h);
        c.restore();

        if(!plate&&connected>0){
            const sputter=departing&&side>0;
            const len=still?20:(sputter?36:shield?57:26)+Math.sin(t*31+side)*(sputter?16:2.5)+roll*4;
            shaft(c,sputter?heat:glow,x,nozzle-2,len*connected,4.3);
        }
        const gunWidth=s.gun===1?6.7:6.1;
        c.save();
        if(jammed)c.globalAlpha*=.48;
        c.drawImage(m.gun,gunX-gunWidth/2,muzzle,gunWidth,29);
        c.restore();
        if(jammed){
            seam(c,heat,gunX,muzzle+12,.48);
        }else if(!plate){
            shine(c,glow,gunX,muzzle+2,4,8,.85*charge+kick);
            if(kick)shine(c,glow,gunX,muzzle-3,3,13,kick);
        }
        const driveWidth=s.drive===4?10:8.6;
        c.drawImage(m.drive,x-driveWidth/2,nozzle-29,driveWidth,29);
        if(s.index>=4&&side===1)seam(c,heat,x,nozzle-14,.22);
        if(bands>=4&&side===-1)seam(c,heat,x,nozzle-10,.25+bands*.06);
        if(!plate){
            shine(c,glow,x,nozzle-1,5,2.7,connected*(.66+.23*pulse));
            if(departing||bands>=7)shine(c,heat,x,nozzle-11,6,10,side===1?.7:.33);
        }
        c.restore();
    }
    c.drawImage(m.hull,-width/2,y,width,height);
    const eye=y+height*[.436,.48,.46,.47][s.hull];
    shine(c,glow,0,eye,6,8,shield?.86:.25+pulse*.14+charge*.49);
    if(!plate){
        shine(c,glow,0,y+2,3.2,9,charge*.87+flash);
        if(flash)shine(c,glow,0,y-2,3,12,flash);
    }
}
class IcarusAce{
    constructor(variants){
        this.specs={};this.models=new Map();
        builds.forEach((build,index)=>{
            const [title,,,color,trim]=variants[index];
            this.specs[title.toLowerCase()]={...build,index,title,color,trim,
                role:'Azrael  ·  Level '+(index+1)*5+(index>3?'  ·  Rebuilt':''),
                weapon:hulls[build.hull][0]+' hull  /  '+wings[index][0]+' wings',
                response:systems[build.gun][0]+' guns  /  '+systems[build.drive][0]+' engines'};
        });
        this.heat=light('#ff761f');
        // A slow or missing wing sheet must not block the other four forms.
        for(const key of ['hulls','systems','wings','rebuilt']){
            const img=new Image();
            img.decoding='async';img.fetchPriority='low';
            img.onload=()=>{
                if(key==='hulls'||key==='systems'){
                    const parts=key==='hulls'?hulls:systems;
                    this[key]=parts.map(([,x,y,w,h])=>cut(img,x,y,w,h,key==='hulls'?760:320));
                }else{
                    this[key]=Array.from({length:4},(_,i)=>cut(img,(i%2)*768,i>1?512:0,768,512,300));
                }
                this.build();
            };
            img.src='engine/ace/'+key+'.webp';
        }
    }
    build(){
        if(!this.hulls||!this.systems)return;
        for(const [id,spec] of Object.entries(this.specs)){
            const sheet=spec.index<4?this.wings:this.rebuilt;
            if(!sheet||this.models.has(id))continue;
            const m={spec,hull:this.hulls[spec.hull],wing:sheet[spec.index%4],
                gun:this.systems[spec.gun],drive:this.systems[spec.drive],
                glow:light(spec.color),heat:this.heat,plate:tile(360)};
            const c=m.plate.getContext('2d');
            c.translate(180,180);c.scale(4,4);
            assemble(c,m,{plate:true,still:true});
            const icon=tile(112);
            icon.getContext('2d').drawImage(m.plate,0,0,112,112);
            m.icon=icon;
            this.models.set(id,m);
            this.onReady?.(id,icon);
        }
    }
    render(c,m,state){
        // Keep only the active pair of full-resolution halos.
        if(m.spec.index>=4&&!m.rings){
            if(this.rebuiltModel)this.rebuiltModel.rings=null;
            this.rebuiltModel=m;
            m.rings=[ring(m.spec,false),ring(m.spec,true)];
        }
        assemble(c,m,state);
    }
    preview(c,m,time,parts){
        const age=time%3.4-1.9,connected=1-parts;
        c.save();c.translate(400,400);
        const scale=8.35-3*parts;
        c.scale(scale,scale);
        this.render(c,m,{time,parts,bank:.64*Math.sin(time*1.91)*connected,
            charge:age<0?Math.max(0,1+age/.65)*connected:0,
            shot:parts||age<0?Infinity:age,fan:true});
        c.restore();
    }
}
window.IcarusAce=IcarusAce;
})();
