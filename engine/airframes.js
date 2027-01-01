// Player silhouettes use individual transparent plates with a shared mount.
// Namespaced module IDs remain distinct from paints, relics and set names.
(()=>{
'use strict';
const hulls=[
    ['argent','Argent Lance','icarus_mk1',0,'#b2ecff',
        'A silver duelist. 105 hull, 65 shield, +8% agility and 4% slower fire.',
        {maxHp:105,maxShield:65,speedMult:1.08,fireRateMult:.96}],
    ['nocturne','Nocturne','zephyr_dart',50,'#bd98ff',
        'Split prow interceptor. 85 hull, 45 shield, +17% agility and +16% fire rate.',
        {maxHp:85,maxShield:45,speedMult:1.17,fireRateMult:1.16}],
    ['bastion','Ruby Bastion','aegis_bulwark',65,'#ff7272',
        'Siege hull. 160 hull, 65 shield, +12% damage, −10% agility and −6% fire rate.',
        {maxHp:160,maxShield:65,dmgMult:1.12,speedMult:.9,fireRateMult:.94}],
    ['reliquary','Verdant Reliquary','basilica',70,'#69efbd',
        'Cathedral keel. 115 hull, 95 shield, repairs 1 hull/s at the cost of 8% damage.',
        {maxHp:115,maxShield:95,hpRegen:1,dmgMult:.92}]
];
const wings=[
    ['pinion','Dawn Pinions','solar_feathers',0,'#ffe29b',
        'Layered ivory feathers. +10% agility and +5 shield.',{speedMult:.1,maxShield:5}],
    ['vespers','Vesper Scythes','swept_blades',45,'#bc8aff',
        'Obsidian blades. +16% agility, +8% fire rate and −10 shield.',{speedMult:.16,fireRateMult:.08,maxShield:-10}],
    ['citadel','Citadel Vanes','hardpoint_pylons',55,'#ff7764',
        'Armored nacelles. +14% damage, +18 shield and −8% agility.',{dmgMult:.14,maxShield:18,speedMult:-.08}],
    ['prism','Prism Arches','solar_sails',60,'#6feaff',
        'Crystal sails. +18% scrap, +1.2 shield/s and 25% longer buffs.',{scrapMult:.18,shieldRegen:1.2,buffDurMult:.25}]
];
const paints=[
    ['alba','First Light',0,'#e6eefc','#fbd391','#fff4dc','#aecbff','#ffe7bb','255,218,154','Cool pearl over pale champagne.'],
    ['onyx','Black Sun',24,'#201c35','#4c526d','#ffe183','#ffc666','#ffad46','255,171,67','Black steel, gold edges and a furnace glow.'],
    ['porcelain','Cobalt Porcelain',18,'#253895','#f1f4ff','#bbdefd','#8befff','#68b6ff','87,174,255','Cobalt spine and white ceramic wings.'],
    ['garnet','Rose Votive',20,'#9b244e','#ffb9ab','#ffdfad','#fff4c1','#ff728d','255,117,151','Garnet enamel under rose gold.'],
    ['tide','Tidal Glass',24,'#0bc0ae','#3537a3','#cdfcff','#eaffff','#67ffde','84,251,231','Sea glass on the left, midnight blue on the right.',true],
    ['equinox','Equinox',30,'#eb692f','#6690ff','#fff2d8','#ffeeba','#d3acff','165,139,250','Solar orange and lunar blue split across the keel.',true]
];
const crowns=[
    {id:'rose',name:'Rose Window',cost:0,color:'#f3c67a',desc:'The original rotating reactor crown.'},
    {id:'bare',name:'Silent Sky',cost:0,color:'#b3bfd5',desc:'Remove the crown for a clear silhouette.'},
    {id:'eclipse',name:'Twin Moons',cost:0,color:'#a3e6ff',desc:'Two crescents orbit a fine ring of light.'},
    {id:'solstice',name:'Solstice',cost:14,color:'#ffe29a',desc:'A gilded sunburst with long alternating rays.'},
    {id:'trinity',name:'Trinity',cost:18,color:'#c69aff',desc:'Three intersecting orbits trace a celestial rose.'}
];
// Registration in flight units. The last two hull coordinates locate the
// reactor and cockpit. Wing coordinates end at the trailing edge emitter.
const keels={
    icarus_mk1:[25,42,-6.1,-14.1],
    aegis_bulwark:[22,39,-2.6,-11.8],
    zephyr_dart:[24,45,-6,-14],
    valkyrie_gunship:[25,42,-2.7,-11.7],
    phoenix_frame:[23,42,2.35,-13.8],
    basilica:[25,44,-2.6,-10.8],
    argent:[25,43,-2.8,-11.5],nocturne:[24,45,-5.5,-14],
    bastion:[23,39,-4.1,-11.5],reliquary:[24,43,-5.4,-14]
};
const vanes={
    solar_feathers:[29,23,-10,-.06,22,12],
    swept_blades:[29,26,-16,-.06,24,-9],
    broad_gliders:[30,23,-10,.04,23,8],
    hardpoint_pylons:[28,24,-11,.02,21,9],
    solar_sails:[31,24,-10,.01,18,4],
    sixfold:[30,28,-14,0,23,12],
    pinion:[30,21,-9,-.06,19,7],vespers:[31,22,-11,-.12,21,6],
    citadel:[29,21,-7,.028,16,10],prism:[31,23,-7,.065,20,9]
};
function pitch(rest,side,bank,time){
    return rest+side*bank*.15+.044*Math.sin(time*2.35);
}
class Airframes{
    static register(modules,livery,slots){
        for(const [slot,items] of [['hull',hulls],['wings',wings]]){
            for(const item of modules[slot]){
                if(Object.hasOwn(slot==='hull'?keels:vanes,item.id))item.plate=item.id;
            }
            for(const [plate,name,base,cost,color,desc,overrides] of items){
                const stats={...modules[slot][0].stats};
                if(slot==='wings')stats.speedMult=stats.fireRateMult=0;
                modules[slot].push({id:'seraph_'+plate,plate,slot,name,base,cost,color,desc,stats:{...stats,...overrides}});
            }
        }
        for(const [id,name,cost,hull,wing,trim,cockpit,flame,trail,desc,split] of paints){
            livery.paints.push({id,name,cost,color:wing,hull,wing,trim,cockpit,flame,trail,desc,split});
        }
        slots.crown='crowns';
        livery.crowns=crowns;
        livery.plumes.push(
            {id:'braid',name:'Helix Drive',cost:16,color:'#bda3ff',desc:'Two twisting ribbons of ion exhaust.'},
            {id:'diamonds',name:'Shock Diamonds',cost:12,color:'#a3efff',desc:'A line of bright compression cells in the exhaust.'}
        );
        livery.canopies.push(
            {id:'fan',name:'Seraph Fan',cost:12,color:'#ffdc7e',desc:'Three faceted panes in a gilded fan.'},
            {id:'oculus',name:'Oculus',cost:10,color:'#8dc9ff',desc:'A round crystal bubble with a raised rim.'}
        );
    }
    constructor(){
        this.plates=new Map();
        this.enamels=new Map();
        for(const id of [...Object.keys(keels),...Object.keys(vanes)]){
            const img=new Image();
            img.onload=()=>this.plates.set(id,img);
            img.src='engine/frames/'+id+'.webp';
        }
    }
    mount(p){return keels[p.computed.hullPlate]}
    trail(p,time){
        const bank=p.bank||0,tilt=bank*.24;
        const result={y:p.y,life:.24,maxLife:.24};
        const [,,,rest,u,v]=vanes[p.computed.wingPlate]||vanes.solar_feathers;
        for(const side of [-1,1]){
            const a=pitch(rest,side,bank,time),half=side<0?'l':'r';
            const scale=side*(side*bank>0?1-Math.abs(bank)*.36:1+Math.abs(bank)*.08);
            const x=(2.5+u*Math.cos(a)-v*Math.sin(a))*scale;
            const y=-1+u*Math.sin(a)+v*Math.cos(a);
            result[half+'x']=p.x+x*Math.cos(tilt)-y*Math.sin(tilt);
            result[half+'y']=Math.sin(time*5.2)*2.2+x*Math.sin(tilt)+y*Math.cos(tilt);
        }
        return result;
    }
    enamel(id,color){
        const art=this.plates.get(id);
        if(!art||!color)return art;
        const key=id+color;
        if(this.enamels.has(key))return this.enamels.get(key);
        // Recolor only the raised metal. Preserve highlights and the alpha
        // edge of every feather, even when running from a local file URL.
        const canvas=document.createElement('canvas');
        const scale=Math.min(1,440/Math.max(art.width,art.height));
        const w=canvas.width=Math.round(art.width*scale),h=canvas.height=Math.round(art.height*scale);
        const c=canvas.getContext('2d');
        c.drawImage(art,0,0,w,h);
        c.globalCompositeOperation='color';c.globalAlpha=.94;
        c.fillStyle=color;c.fillRect(0,0,w,h);
        c.globalCompositeOperation='multiply';c.globalAlpha=.46;c.fillRect(0,0,w,h);
        c.globalCompositeOperation='screen';c.globalAlpha=.15;c.fillRect(0,0,w,h);
        c.globalCompositeOperation='destination-in';c.globalAlpha=1;c.drawImage(art,0,0,w,h);
        if(this.enamels.size>=12)this.enamels.delete(this.enamels.keys().next().value);
        this.enamels.set(key,canvas);
        return canvas;
    }
    wing(c,p,side,enamel,flash,time){
        const id=p.computed.wingPlate;
        const art=this.enamel(id,flash?'#ffffff':p.livery.paint==='module'?p.computed.wingEnamel:enamel);
        if(!art)return false;
        const [w,h,y,rest]=vanes[id];
        c.save();c.translate(2.5,-1);
        c.rotate(pitch(rest,side,p.bank||0,time));
        c.scale(-1,1);
        c.drawImage(art,-w,y,w,h);
        if(id==='citadel'&&!p.wreck){
            c.globalCompositeOperation='lighter';
            for(const x of [-16,-8.6]){
                const f=c.createLinearGradient(x,10,x,18);
                f.addColorStop(0,'#ffecd9');f.addColorStop(.35,p.computed.thrusterColor);f.addColorStop(1,'#ff8a0000');
                c.fillStyle=f;c.beginPath();c.ellipse(x,14,1.48,4+.6*Math.sin(time*17),0,0,Math.PI*2);c.fill();
            }
        }
        c.restore();return true;
    }
    hull(c,p,look,flash){
        const id=p.computed.hullPlate;
        const art=this.enamel(id,flash?'#ffffff':p.livery.paint==='module'?p.computed.hullEnamel:look.hull);
        if(!art)return false;
        const [w,h]=keels[id];
        c.drawImage(art,-w/2,16-h,w,h);
        return true;
    }
    crown(c,id,time,look,core,coreIndex=0){
        if(id==='bare')return true;
        c.save();c.translate(0,-10.5);c.rotate(time*.37);
        const gold=c.createLinearGradient(-12,-10,12,10);
        ['#946331','#ffefb6','#bf8c3e','#ffdd9c','#946331'].forEach((col,i)=>gold.addColorStop(i/4,col));
        c.lineWidth=.52;c.strokeStyle=gold;
        const tau=2*Math.PI;
        if(!id||id==='rose'){
            const n=5+coreIndex;
            for(const rad of [9.5,11.2]){
                c.beginPath();c.arc(0,0,rad,0,tau);c.stroke();
            }
            for(let i=0;i<n;i++){
                c.rotate(tau/n);
                c.beginPath();c.moveTo(-1.3,-9.5);c.quadraticCurveTo(-2.2,-12,0,-14);
                c.quadraticCurveTo(2.2,-12,1.3,-9.5);c.closePath();
                c.fillStyle='#332336';c.fill();c.stroke();
                c.beginPath();c.arc(0,-11.5,.79,0,tau);c.fillStyle=core;c.fill();
                c.strokeStyle=look.trim;c.lineWidth=.16;c.stroke();
                c.strokeStyle=gold;c.lineWidth=.42;
            }
        }else if(id==='eclipse'){
            c.beginPath();c.arc(0,0,12.4,0,tau);c.stroke();
            for(let i=0;i<2;i++){
                c.rotate(Math.PI);
                c.beginPath();c.arc(0,0,14.1,-.99,.99);
                c.quadraticCurveTo(16,0,14.1*Math.cos(.99),-14.1*Math.sin(.99));
                c.fillStyle=gold;c.fill();c.stroke();
                c.fillStyle=core;c.beginPath();c.arc(13,0,.74,0,tau);c.fill();
            }
        }else if(id==='solstice'){
            c.beginPath();c.arc(0,0,9,0,tau);c.stroke();
            for(let i=0;i<16;i++){
                c.rotate(tau/16);c.beginPath();c.moveTo(-.9,-10);
                c.lineTo(0,i%2?-13:-17);c.lineTo(.9,-10);c.closePath();
                c.fillStyle=i%2?core:gold;c.fill();c.stroke();
            }
        }else{
            for(let i=0;i<3;i++){
                c.rotate(tau/3);
                c.strokeStyle=i===0?core:gold;
                c.beginPath();c.ellipse(0,-3,7.8,12,.2,0,tau);c.stroke();
                c.fillStyle=look.cockpit;c.beginPath();c.arc(1.9,-14.65,1.25,0,tau);c.fill();
            }
        }
        c.restore();return true;
    }
}
window.IcarusAirframes=Airframes;
})();
