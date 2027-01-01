(() => {
const KEY='icarus-commanders-v1';
const names=['Veyr','Ione','Kharon','Syris','Oria','Voss','Eidra','Cassiel','Azra'];
const titles=['Wingbreaker','Ashen','Oathbound','Hollow','Sunless','Unburied','Silent','Severed','Deathless'];
const ranks=['Captain','Archon','Marshal','Exarch'];
const tags=['PIERCE','SOLAR','SCATTER','ARC','CRYO','BLAST','HOMING'];
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<1000000?x:0;
const tier=r=>Math.min(3,r.wins);
const resistance=r=>tier(r)*4;
const haste=r=>tier(r)*3;
const palette=['#ffb667','#80e3ff','#e7b9ff','#98f6ca','#ffdf78','#ff7f93','#bfa8ff','#98bcff','#ffac69'];

window.IcarusNemesis=class {
    constructor(defs,houses,storage){
        this.defs=defs;this.houses=houses;this.storage=storage;
        let data={};
        try{data=JSON.parse(storage?.getItem(KEY))||{}}catch{}
        this.roster=defs.map(({id,name},i)=>{
            const raw=data.roster?.find?.(r=>r?.id===id)||{};
            const fallen=count(raw.fallen),wins=count(raw.wins);
            const learned=Object.fromEntries(tags.map(t=>[t,Math.max(0,Math.min(1e9,Number(raw.learned?.[t])||0))]));
            return {id,i,ship:name,fallen,wins,learned,house:houses.byId(id),
                seals:Math.min(fallen,count(raw.seals)),best:count(raw.best),
                tag:wins&&tags.includes(raw.tag)?raw.tag:null};
        });
        this.equipped=this.roster.find(r=>r.seals&&r.id===data.equipped);
    }
    save(){
        try{
            this.storage?.setItem(KEY,JSON.stringify({equipped:this.equipped?.id,
                roster:this.roster.map(({id,wins,fallen,learned,seals,best,tag})=>({id,wins,fallen,learned,seals,best,tag}))}));
        }catch{this.storage=null}
    }
    name(r){
        return names[r.i]+' the '+titles[(r.i+r.fallen)%9]+(r.fallen>=9?' '+(1+Math.floor(r.fallen/9)):'');
    }
    leader(house){
        return this.roster.filter(r=>r.house===house&&r.wins).sort((a,b)=>b.wins-a.wins||a.i-b.i)[0];
    }
    label(r){
        return (this.leader(r.house)===r?'♛ ':'')+ranks[tier(r)]+' '+this.name(r);
    }
    intel(r){
        if(!r.wins)return 'First contact • '+r.house.name;
        return r.wins+' victories • '+(r.tag?r.tag+' guard '+resistance(r)+'% • ':'')+haste(r)+'% shorter recovery';
    }
    encounter(id){
        const r=this.roster.find(v=>v.id===id);
        return r?{r,damage:{},closed:false}:null;
    }
    hit(b,tag,raw){
        const n=b?.nemesis;
        if(!n||n.closed||b.group||!tags.includes(tag)||!(raw>0))return 1;
        n.damage[tag]=(n.damage[tag]||0)+raw;
        return n.r.tag===tag?1-resistance(n.r)/100:1;
    }
    finish(b,defeated){
        const n=b?.nemesis;
        if(!n||n.closed||b.group)return;
        n.closed=true;
        const r=n.r;
        let receipt;
        if(defeated){
            const bounty=r.wins?15*tier(r)+(this.leader(r.house)===r?10:0):0;
            receipt={name:this.name(r),bounty,seal:bounty?r.ship:''};
            if(bounty){r.seals++;this.equipped??=r}
            r.fallen++;r.best=Math.max(r.best,r.wins);
            r.wins=0;r.tag=null;r.learned={};
        }else{
            const former=this.leader(r.house);
            r.wins++;
            for(const t of tags)r.learned[t]=(r.learned[t]||0)*.5+(n.damage[t]||0);
            const top=tags.reduce((a,t)=>r.learned[t]>r.learned[a]?t:a);
            r.tag=r.learned[top]>0?top:null;
            const takeover=former!==r&&this.leader(r.house)===r;
            receipt=this.label(r)+' • '+(takeover?'Took command of '+r.house.name:this.intel(r));
        }
        this.save();
        return receipt;
    }
    recovery(b){
        return b.nemesis&&!b.group?1-haste(b.nemesis.r)/100:1;
    }
    // Distinctive pennants, rank studs and scars on the repaired hull.
    draw(c,b,detailed=false){
        if(!b.nemesis||b.group)return;
        const r=b.nemesis.r;
        c.save();
        if(!detailed)c.scale(b.radius/44,b.radius/44);
        c.lineJoin='round';c.strokeStyle=palette[r.i];c.fillStyle='#151026';c.lineWidth=1.3;
        for(const side of [-1,1]){
            c.save();c.scale(side,1);
            if(detailed){c.translate(20,-18);c.scale(.54,.54)}
            const length=7+(r.i%3)*4;
            c.beginPath();c.moveTo(21,-14);c.lineTo(28,-21);c.lineTo(35,-14);
            c.lineTo(33,length);c.lineTo(28,length-6);c.lineTo(23,length);c.closePath();c.fill();c.stroke();
            c.fillStyle=r.house.color;
            for(let j=0;j<=tier(r);j++)c.fillRect(26,-14+j*4,4,2);
            c.restore();
        }
        if(detailed){c.translate(-7,11);c.scale(.65,.65)}
        for(let j=0;j<tier(r);j++){
            const x=-19+13*j;
            c.beginPath();c.moveTo(x,4);c.lineTo(x+4,11);c.lineTo(x,12);c.lineTo(x+7,24);
            c.strokeStyle='#170e16';c.lineWidth=3.4;c.stroke();
            c.strokeStyle='#ff9255';c.lineWidth=1;c.stroke();
        }
        c.restore();
    }
    trophy(c){
        const r=this.equipped;if(!r)return;
        c.save();c.translate(0,22);c.strokeStyle=palette[r.i];c.lineWidth=1.5;
        for(const side of [-1,1]){
            c.save();c.scale(side,1);
            for(let i=0;i<=r.i%3;i++){
                c.beginPath();c.moveTo(8+i*4,0);c.lineTo(14+i*4,-4);c.lineTo(17+i*4,-10-Math.floor(r.i/3)*2);c.stroke();
            }
            c.restore();
        }
        c.restore();
    }
    bind(){
        const dialog=document.getElementById('nemesis-log');
        document.getElementById('nemesis-open').onclick=()=>{this.render(dialog);dialog.showModal()};
        dialog.querySelector('button').onclick=()=>dialog.close();
    }
    render(dialog){
        const list=dialog.querySelector('section');list.replaceChildren();
        const add=(parent,type,text)=>{
            const el=document.createElement(type);el.textContent=text;parent.append(el);return el;
        };
        const seals=this.roster.reduce((s,r)=>s+r.seals,0);
        add(list,'p',seals+' captured seals • '+(this.storage?'Saved in this browser':'Session only'));
        add(list,'p','♛ marks the faction leader. Defeat a returning commander to claim a wing ornament and campaign salvage. Switch damage types to bypass learned armor.');
        for(const h of new Set(this.roster.map(r=>r.house))){
            const head=add(list,'h3',h.name);head.style.color=h.color;
            for(const r of this.roster.filter(v=>v.house===h).sort((a,b)=>b.wins-a.wins)){
                const card=add(list,'article','');
                add(card,'strong',this.label(r)).style.color=palette[r.i];
                add(card,'div',r.ship+' · '+(r.wins?this.intel(r):'Unblooded'));
                add(card,'small',r.fallen+' defeated · '+Math.max(r.best,r.wins)+' best enemy streak · '+r.seals+' seals');
                if(r.seals){
                    const btn=add(card,'button',this.equipped===r?'Remove ornament':'Wear seal');
                    btn.onclick=()=>{this.equipped=this.equipped===r?null:r;this.save();this.render(dialog)};
                }
            }
        }
    }
};
})();
