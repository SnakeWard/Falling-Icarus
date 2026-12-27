// A passage is scoped to one flight between hangars (or one Forever War track).
// The director reads the combat clock. It never advances waves, music or boss timers.
(() => {
const phases=['Approach','Incursion','Engagement','Escalation','Confrontation'];
const edges=[0,.15,.35,.65,.90,1];
const charts=[
    ['High orbit','Moonrise','Satellite belt','Cloud tops','Terminator'],
    ['Outer halo','Dust stream','Tidal shear','Accretion disk','Photon ring'],
    ['Veil edge','Mist banks','Ion front','Lightning shelf','Storm eye'],
    ['Dust belt','Outer rocks','Mining lanes','Crushing field','Iron heart'],
    ['Ash layer','Basalt shelves','Lava channels','Eruption front','Caldera'],
    ['Stratosphere','Reef chain','Glass sea','Cyclone wall','Blue abyss'],
    ['Polar orbit','Auroral veil','Ice shelf','Rift valley','Frozen crown'],
    ['Fold entrance','Space shear','Gravity seam','Spiral throat','Far side'],
    ['Molecular veil','Stellar dust','Ignition front','Newborn suns','First light'],
    ['Heliopause','Solar wind','Corona','Prominence arc','Photosphere'],
    ['Silent beacons','Wreck perimeter','Fallen fleet','Broken spires','High altar'],
    ['Twin light','Donor star','Plasma bridge','Siphon stream','White dwarf'],
    ['Outer moon','Dust bands','Ring crossing','Shepherd gap','Inner orbit'],
    ['Afterglow','Gas shell','Shock front','Stellar ashes','Pulsar'],
    ['Pilgrim road','Outer seals','Sentinel ring','Turning locks','Gateway'],
    ['High orbit','Debris perimeter','Continental rift','Exposed mantle','Planetary core'],
    ['Spiral arm','Star lanes','Dust bar','Central bulge','Galactic nucleus'],
    ['Pale orbit','Frost line','Crystal drift','Glacial chasm','Absolute zero']
];
const routes={
    patrol:['High orbit','Blockade'],spiral:['Outer halo','Inner spiral'],
    mine:['Perimeter','Mining lane'],wreck:['Quiet nave','Wreck passage'],
    thermal:['Solar wind','Heat front'],veil:['Veil edge','Storm core'],
    salvage:['Outer orbit','Inner belt']
};
const missions=[
    ['Break relays','Boss fire −10%'],
    ['Sink tenders','−1 spare arm'],
    ['Rescue scouts','Boss hull −8%']
];
const clamp=x=>Math.min(1,Math.max(0,x));
const ramp=(a,b,x)=>clamp((x-a)/(b-a));
const ease=x=>x*x*(3-2*x);
const gold='#ffda87',ice='#92e4fa',teal='#75f1cf',red='#ff946f';
const tau=Math.PI*2;
const style=['patrol','spiral','veil','mine','thermal','patrol','veil','spiral','veil','thermal','wreck','thermal','mine','spiral','patrol','salvage','spiral','mine'];
// Separate stream keeps a new chart from changing loot, training and weapon rolls.
function seedOf(key){
    let n=2166136261;
    for(const ch of key)n=Math.imul(n^ch.charCodeAt(0),16777619);
    return n>>>0;
}
function flare(c,x,y,r,color){
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);grad.addColorStop(.22,color+'70');grad.addColorStop(1,color+'00');
    c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
}
window.IcarusDirector=class {
    constructor(g){this.g=g;this.reset()}
    reset(){
        this.incoming=this.encounter=null;this.active=false;this.previous=null;this.progress=0;this.stage=0;
        this.cover=[];this.pods=[];this.foes=[];this.field=null;this.task=null;
    }
    brief(){
        const g=this.g;
        const [start,,,,end]=charts[g.sky.theme];
        const route=!g.war&&[20,40].includes(g.round)?'Gauntlet · Clear all waves':
            'Steer left for less fire or right for '+(g.war?'bonus score':'extra scrap')+'. Complete an optional objective to weaken the boss.';
        const title=window.IcarusEncounters?.preview(g.sky);
        return (title?title+' · ':'')+start+' → '+end+' · '+route;
    }
    plan(seconds,foes){
        const g=this.g,op=g.operation;
        this.active=true;this.arrived=false;this.duration=seconds;this.foes=foes;
        this.seed=seedOf([g.ladder.seedStr,g.modeSelect.value,g.round,g.difficulty.rows,op?.system.id,op?.cycle,op?.mission].join('|'));
        this.theme=g.sky.theme;this.style=style[this.theme];
        this.progress=this.stage=this.time=0;this.route=null;this.fork=false;
        this.origin=g.war?.kills?g.sky.passage||0:0;
        this.originBank=this.origin?g.sky.bank:0;
        this.side=(this.seed&1)?1:-1;
        this.field=op?g.galaxy.battlefield(op):null;
        this.shadows=[];
        this.cover=[];this.pods=[];this.launched=0;this.launchedCover=false;this.routeTime=-Infinity;this.passed=false;
        const type=this.seed%3;
        this.paths=routes[this.style];
        this.task={type,need:(type===2?2:2+Number(g.difficulty.rows>=5))-Number(!!this.field?.breach),count:0,done:false,live:false};
        this.scout=!!op?.supply;
        this.incoming=this.encounter=null;
        this.encounter=window.IcarusEncounters?.select(this,g.sky);
        this.updateSky();
    }
    updateSky(){
        const g=this.g,p=this.progress;
        // Ease out of the previous boss view while retaining the current sky.
        const pull=this.origin*(1-ease(ramp(0,.28,p)));
        const zoom=ease(ramp(0,.98,p));
        const swell=ease(ramp(.55,.94,p));
        for(const s of [g.sky,g.war?.next]){
            if(!s)continue;
            s.passage=Math.min(1,pull+zoom);
            s.swell=pull+swell;
            s.bank=this.originBank*pull+(this.route==='inner'?1:-1)*this.side*ease(ramp(.24,.58,p));
        }
    }
    get place(){
        const war=this.g.war;
        const sky=war?.next&&war.blend>.5?war.next:this.g.sky;
        return charts[sky.theme][this.stage];
    }
    tick(dt){
        const g=this.g;
        if(!this.active||g.bossDeath)return;
        if(g.war&&!this.arrived){
            this.encounter=window.IcarusEncounters?.select(this,g.sky);
            this.incoming=window.IcarusEncounters?.select(this,g.war.next);
        }
        this.encounter?.tick(dt);
        if(this.arrived||g.boss)return;
        this.time+=dt;
        const fraction=this.duration?1-g.formationTimeLeft/this.duration:
            (g.waveIndex-1+Math.min(.98,(g.attackFormation?.age||0)/9))/Math.max(1,g.currentRung.waveCount);
        this.progress=Math.max(this.progress,clamp(fraction));
        while(this.stage<4&&this.progress>=edges[this.stage+1])this.stage++;
        if(this.duration){
            this.branch();this.mission(dt);this.corridor(dt);
        }
        this.updateSky();
    }
    branch(){
        const g=this.g,p=g.player,f=this.progress;
        this.fork=f>=.12&&f<.24;
        if(this.route||f<.24)return;
        this.route=p.x>g.width*.5?'inner':'outer';
        this.previous=this.route;
        this.routeTime=this.time;
    }
    // Autopilot scores candidate lanes together with all existing projectile threats.
    lane(x){
        const g=this.g,p=g.player;
        if(!this.active||this.arrived||g.boss)return 0;
        if(this.fork){
            const risk=p.hp/p.maxHp>.74&&p.shield>=p.maxShield*.38&&
                (this.previous!=='inner'||p.hp>=p.maxHp*.95);
            return (risk?1:-1)*Math.tanh((x/g.width-.5)*8)*48;
        }
        for(const a of this.cover)if(!g.events?.kind&&!g.terrain?.gun&&a.hp>0&&a.y*g.height>p.y-105&&a.y*g.height<p.y+32&&
            Math.abs(x-a.x*g.width)<a.r+p.radius+4)return -116;
        for(const pod of this.pods)if(pod.y*g.height>p.y-170)
            return 72*clamp(1-Math.abs(x-g.width*pod.x)/96);
        return 0;
    }
    wave(){
        const g=this.g;
        if(!this.active||this.arrived||!g.attackFormation)return;
        const entry=this.style,side=(g.waveIndex%2?1:-1)*this.side;
        for(const e of g.enemies){
            const slot=e.slot;
            if(!slot)continue;
            const i=slot.index,j=i%g.attackFormation.cols;
            const wing=(i%2?1:-1)*side;
            const set=(x,y,lag)=>{slot.x=e.x=x*g.width;slot.y=e.y=y;slot.delay+=lag};
            // Each habitat has a different launch vector and rendezvous. Only the
            // approach changes; the formation planner still owns slots and clearance.
            switch(entry){
                case 'mine': set(wing<0?-.09:1.09,g.height*(.09+.07*(i%4)),.12*(i%5));break;
                case 'wreck': set(wing<0?.18:.82,-28-i*2,.18*(i%6));break;
                case 'salvage': set(.5+side*(.38-.036*j),-24-9*j,.1*j);break;
                case 'thermal': set(.5+wing*(.55+.03*j),g.height*(.11+.2*j/g.attackFormation.cols),.06*j);break;
                case 'spiral': set(.5+.34*Math.cos(i*2.4),-48-36*Math.sin(i*2.4),.08*(i%7));break;
                case 'veil': set((.08+.84*((i*.618+this.seed%17)%1)),-24-16*(i%4),.24*(i%5));break;
                default: set(.5+wing*(.07+.04*j),-35-10*j,.055*j);
            }
            e.patrolWing=wing;
        }
        this.encounter?.wave?.();
    }
    steer(e){
        const t=e.slot.age,wing=e.patrolWing;
        if(!wing||e.charging||!e.slot.ready)return;
        const amp=wing*ease(clamp((t-this.g.attackFormation.entry-e.slot.delay)/1.5))*(.66+.34*this.progress);
        const a=t*1.4+e.slot.index*.32;
        switch(this.style){
            case 'spiral': e.x+=amp*15*Math.cos(a);e.y+=amp*11*Math.sin(a);break;
            case 'thermal': e.y-=amp*17*Math.sin(a);e.x+=amp*8*Math.sin(a*2);break;
            case 'salvage': e.x+=amp*16*Math.sin(t*.9);break;
            case 'wreck': e.y+=amp*12*Math.sin(a*.67);break;
            case 'veil': e.x+=amp*14*Math.sin(a*.73);break;
            case 'mine':
                e.y-=amp*11*Math.cos(t*.89);
                // A patrol on the forward arc tucks in behind passing cover.
                for(const a of this.g.terrain?.rocks||[]){
                    const dx=a.x*this.g.width-e.x,dy=a.y*this.g.height-e.y;
                    if(a.hp>0&&!a.dangerous&&dy>0&&dy<120&&Math.abs(dx)<60){
                        e.x+=dx*.58*(1-Math.abs(dx)/60)*Math.sin(Math.PI*dy/120);break;
                    }
                }
                break;
            default:e.x+=amp*7*Math.sin(a);
        }
    }
    tempo(e){
        if(!this.active||this.arrived||!e.slot)return 1;
        let bonus=this.stage===0?-.13:this.stage>=3?.07:0;
        if(this.route)bonus+=this.route==='inner'?.06:-.06;
        if(this.field?.losses)bonus+=Math.min(.05,this.field.losses*.02);
        if(this.scout&&this.progress<.15)bonus-=.1;
        if(this.style==='thermal'&&Math.sin(e.slot.age*1.4+e.slot.index*.32)>.7)bonus+=.09;
        if(this.style==='wreck'&&e.slot.age<3)bonus-=.24;
        if(this.progress>.65&&this.progress<.90&&e.slot.index%7===this.seed%7)bonus+=.08;
        if(this.style==='veil'&&e.slot.age<3)bonus+=.09;
        return 1+bonus;
    }
    mission(dt){
        const g=this.g,q=this.task,f=this.progress;
        q.live=!q.done&&f>=.35&&f<.75;
        if(!q.live){this.pods.length=0;return}
        if(q.type===2){
            // Four flybys, only two required. Sweep the full player flight band.
            if(this.launched<4&&f>=.35+.088*this.launched){
                const x=[.32,.66,.45,.72][this.launched++];
                this.pods.push({x:this.side>0?x:1-x,y:-.06});
            }
            this.pods=this.pods.filter(pod=>{
                pod.y+=dt*.215;
                if(!q.done&&Math.hypot(pod.x*g.width-g.player.x,pod.y*g.height-g.player.y)<g.player.radius+24){
                    g.spawnBurst(pod.x*g.width,pod.y*g.height,teal,7);
                    this.credit();return false;
                }
                return pod.y<1.06;
            });
            return;
        }
        // Keep assignments stable until a marked vessel dies or departs.
        const candidates=g.enemies.filter(e=>!e.dead&&!e.retreating&&e.slot);
        let wanted=q.need-q.count-candidates.filter(e=>e.beacon).length;
        for(let i=0;i<candidates.length&&wanted>0;i++){
            const e=candidates[(i+this.seed)%candidates.length];
            if(!e.beacon){e.beacon=true;wanted--}
        }
    }
    kill(e){
        if(this.active&&this.task.live&&e.beacon){e.beacon=false;this.credit()}
    }
    credit(){
        const q=this.task;
        if(q.done||++q.count<q.need)return;
        q.done=true;q.live=false;this.successAt=this.time;
    }
    reward(){
        const g=this.g,type=this.task.type;
        return type===1&&g.difficulty.rows===3?'Turret armor −15%':missions[type][1];
    }
    arrival(b){
        if(!this.active||this.arrived)return;
        this.progress=1;this.stage=4;this.arrived=true;this.task.live=false;this.shadows=[];
        this.fork=false;this.pods.length=0;this.clearCover();this.updateSky();
        this.encounter?.arrival(b);
        if(!this.task.done)return;
        switch(this.task.type){
            case 0:b.relayFactor=.9;break;
            case 1:
                if(b.bays.spares)b.bays.spares--;
                else for(const h of b.hardpoints)h.hp=h.maxHp=Math.max(1,Math.round(h.maxHp*.85));
                break;
            case 2:b.hp=b.maxHp=Math.max(1,Math.round(b.maxHp*.92));
        }
    }
    clearCover(){
        for(const a of this.cover)a.hp=0;
        this.cover.length=0;
    }
    corridor(dt){
        const g=this.g,t=g.terrain,p=g.player,f=this.progress;
        if(!t)return;
        if(!this.launchedCover&&f>=.56&&f<.65){
            // Two staggered banks around a broad central passage. Direction is
            // fixed at launch and the debris is independent of the player's path.
            this.launchedCover=true;
            const dense=this.route==='inner',rows=dense?3:2,r=Math.min(32,g.width*(dense?.073:.058));
            const material=[6,17].includes(this.theme)?'ice':[5,8,9,10,11,14].includes(this.theme)?'armor':'stone';
            for(let i=0;i<rows;i++)for(const side of [-1,1]){
                const x=.5+side*(dense?.336:.407)+.039*Math.sin(i*2+this.side);
                const rock={x,y:-.08-i*.21,r,side,age:0,hp:dense?32:20,seed:(this.seed%111)+i+side,
                    alpha:1,corridor:true,home:x,material};
                this.cover.push(rock);t.rocks.push(rock);
            }
        }
        if(f>=.87)this.clearCover();
        for(const a of this.cover){
            if(a.hp<=0)continue;
            a.x=a.home+.034*Math.sin(a.age*.83)*this.side;
            a.y+=dt*.165;
            // Slide along the banks. Disable the nudge during hazard warnings
            // so that a moving wall cannot force the pilot into a marked lane.
            if(g.events?.kind||t.gun||a.age<.15)continue;
            const dx=p.x-a.x*g.width,dy=p.y-a.y*g.height;
            const reach=a.r+p.radius;
            if(dx*dx+dy*dy<reach*reach){
                const dir=Math.sign(dx)||-a.side;
                p.x=Math.max(22,Math.min(g.width-22,p.x+dir*dt*115));
            }
        }
        if(!this.passed&&f>=.82&&this.route==='inner'){
            this.passed=true;
            const gain=g.war?g.awardScore(175*g.round):9;
            if(g.war)g.score+=gain;else g.scrap+=gain;
            g.addFloatingText(p.x,p.y-26,'+'+gain+(g.war?' SCORE':' SCRAP'),gold);
        }
    }
    // Far-plane art. The oncoming hull uses the actual boss plate, with no
    // weapons or collisions until the normal encounter creates the boss.
    backdrop(c){
        const g=this.g;
        if(g.state==='playing'&&this.active&&!g.bossDeath){
            this.encounter?.backdrop(c);
            this.incoming?.backdrop(c);
        }
        if(g.state!=='playing'||!this.active||this.arrived||g.boss||g.bossDeath)return;
        const w=g.width,h=g.height,f=this.progress,reduced=g.sky.reduced;
        if(this.field?.sorties){
            c.save();
            const ship=this.foes[0];
            const art=g.fleetPlate(ship.id,'#74624c','#74869c');
            for(let i=0;i<Math.min(4,this.field.sorties);i++){
                const x=[.82,.15,.64,.28][i],size=w*(.21+i*.045);
                c.save();c.translate(w*x,h*(.18+((i*.33+(reduced?0:f*.58))%1)*.65));c.rotate(.84+i*3.7);
                c.globalAlpha=.31*(1-f);
                c.drawImage(art,0,0,art.width*.47,art.height,-size*.24,-size*.5,size*.47,size);
                c.rotate(-.21);c.drawImage(art,art.width*.56,0,art.width*.44,art.height,4,-size*.46,size*.44,size);
                c.restore();
            }
            c.restore();
        }
        if(this.scout&&f<.15){
            const a=clamp(f/.15);
            c.save();c.globalAlpha=.7*Math.sin(Math.PI*a);
            for(let i=-1;i<=1;i++){
                const x=w*(.5+.11*i),y=h*((reduced?.35:.8-.9*a)+.08*Math.abs(i));
                flare(c,x,y+9,13,teal);
                window.IcarusSquadron?.flyby(c,x,y,i,this.time);
            }
            c.restore();
        }
        const reveal=1-(this.encounter?.ready?this.encounter.weight:0)-(this.incoming?.ready?this.incoming.weight:0);
        if(f<.84||reveal<=0)return;
        const a=ramp(.84,1,f),u=reduced?.45:ease(a),multiple=this.foes.length>1;
        for(const [i,b] of this.foes.entries()){
            const size=w*(multiple?.65:1.08)*(.14+u);
            const x=w*(multiple?.27+.46*i:.5+.13*this.side*(1-u)),y=h*(.24+.17*u);
            c.save();c.translate(x,y);
            c.globalAlpha=Math.sin(Math.PI*a)*.62*reveal;
            flare(c,0,0,size*.64,b.color);
            c.rotate(.16*(1-u)*this.side);
            if(!this.shadows[i]){
                const plate=g.fleetPlate(b.id,'#2d354c','#939298');
                const tile=document.createElement('canvas');tile.width=plate.width;tile.height=plate.height;
                const ink=tile.getContext('2d');ink.drawImage(plate,0,0);
                ink.globalCompositeOperation='source-atop';
                const shade=ink.createLinearGradient(0,0,0,tile.height);
                shade.addColorStop(0,'#030611f9');shade.addColorStop(.57,'#080d22c4');shade.addColorStop(1,'#0507164d');
                ink.fillStyle=shade;ink.fillRect(0,0,tile.width,tile.height);
                this.shadows[i]=tile;
            }
            c.drawImage(this.shadows[i],-size/2,-size/2,size,size);
            c.globalCompositeOperation='lighter';
            flare(c,0,0,size*.09,b.accent);
            c.restore();
        }
    }
    draw(c){
        const g=this.g;
        if(!this.active||this.arrived||g.state!=='playing'||g.boss||g.bossDeath)return;
        const w=g.width,h=g.height;
        c.save();
        for(const a of this.cover){
            if(a.hp<=0)continue;
            c.strokeStyle='#f9cb867d';c.lineWidth=1;
            c.beginPath();c.arc(w*a.x,h*a.y,a.r+3,-1.22+(a.side>0?Math.PI:0),1.22+(a.side>0?Math.PI:0));c.stroke();
        }
        if(this.task.live){
            for(const e of g.enemies)if(e.beacon&&!e.dead&&!e.retreating){
                c.save();c.translate(e.x,e.y);
                const r=e.radius+6;
                c.strokeStyle=gold;c.lineWidth=1.55;
                for(let i=0;i<4;i++){
                    c.rotate(Math.PI/2);c.beginPath();c.arc(0,0,r,.43,1.13);c.stroke();
                }
                c.fillStyle=gold;c.beginPath();c.moveTo(-4,-r-5);c.lineTo(4,-r-5);c.lineTo(0,-r);c.fill();
                c.restore();
            }
            for(const pod of this.pods){
                c.save();c.translate(pod.x*w,pod.y*h);
                flare(c,0,0,29,teal);
                c.strokeStyle=teal;c.lineWidth=1.3;
                c.beginPath();c.arc(0,0,16,0,tau);c.stroke();
                c.fillStyle='#0d282a';c.fillRect(-7,-10,14,20);c.strokeRect(-7,-10,14,20);
                c.fillStyle='#e0fff9';c.fillRect(-5,-1.5,10,3);c.fillRect(-1.5,-5,3,10);
                c.restore();
            }
        }
        if(this.fork){
            const x=w/2;
            c.strokeStyle='#c3e8ff55';c.setLineDash([3,7]);c.beginPath();
            c.moveTo(x,h*.56);c.lineTo(x,h-18);c.stroke();c.setLineDash([]);
            for(const side of [-1,1]){
                const left=side<0,selected=(g.player.x>x)!==left;
                const color=left?teal:gold;
                c.save();c.translate(x+side*(x-12),h*.76);c.scale(side,1);
                c.globalAlpha=selected?.9:.31;
                c.strokeStyle=color;c.lineWidth=2;
                for(let i=0;i<2;i++){
                    c.beginPath();c.moveTo(-9,-11);c.lineTo(0,0);c.lineTo(-9,11);c.stroke();
                    c.translate(-8,0);
                }
                c.restore();
            }
        }
        c.restore();
    }
    hud(c){
        const g=this.g;
        if(!this.active||this.arrived||g.state!=='playing'||g.boss||g.bossDeath)return;
        const f=this.progress,q=this.task;
        let title=phases[this.stage].toUpperCase()+'   /   '+this.place.toUpperCase(),color=ice;
        if(this.fork){
            title=(g.getControlMode(true).manualSteering?'STEER LEFT OR RIGHT':'AUTOPILOT ROUTING')+'   ·   '+Math.ceil((.24-f)*this.duration)+'s';
            color=g.player.x>g.width*.5?gold:teal;
        }else if(this.time-this.routeTime<2.3){
            title=this.route==='outer'?this.paths[0].toUpperCase()+'   /   REDUCED FIRE':
                this.paths[1].toUpperCase()+(g.war?'   /   SCORE RUN':'   /   SALVAGE RUN');color=gold;
        }else if(q.live){
            title=missions[q.type][0]+'  '+q.count+'/'+q.need+'   ·   '+this.reward()+'   ·   '+Math.ceil((.75-f)*this.duration)+'s';color=q.type===2?teal:gold;
        }else if(q.done&&this.time-this.successAt<3){
            title='OBJECTIVE CLEARED   /   '+this.reward();color=teal;
        }else if(this.stage===4){
            title='INBOUND   /   '+this.foes.map(b=>b.name).join(' + ');color=red;
        }else if(this.stage===0&&this.scout){
            title=this.place.toUpperCase()+'   /   ALLIED PATROL';color=teal;
        }else if(this.stage===0&&this.encounter){
            title=this.encounter.constructor.title.toUpperCase()+'   /   '+this.place.toUpperCase();color=gold;
        }
        c.save();
        const w=Math.min(g.width-18,318),x=g.width/2;
        c.translate(x,g.events?.kind?52:8);
        const back=c.createLinearGradient(-w*.5,0,w*.5,0);
        back.addColorStop(0,'#060b1900');back.addColorStop(.09,'#060b19d9');back.addColorStop(.91,'#060b19d9');back.addColorStop(1,'#060b1900');
        c.fillStyle=back;c.fillRect(-w/2,0,w,23);
        c.fillStyle=color;c.textAlign='center';c.font='600 11px sans-serif';
        c.fillText(title,0,14,w-40);
        if(this.fork){
            // Keep the choice readable above moving ships and away from the flight stick.
            for(const side of [-1,1]){
                const left=side<0,selected=(g.player.x>x)!==left;
                const tint=left?teal:gold,half=w*.244;
                c.save();c.translate(side*w*.25,39);
                c.fillStyle=selected?'#081426ed':'#060e1acc';
                c.fillRect(-half,-16,half*2,34);
                c.fillStyle=selected?tint:'#bed0df';
                c.font='bold 11px sans-serif';
                c.fillText(left?'‹  '+this.paths[0].toUpperCase():this.paths[1].toUpperCase()+'  ›',0,-2,2*half-6);
                c.fillRect(-half,16,half*2,selected?2:.5);
                c.font='11px sans-serif';c.fillStyle='#e6eef8';
                c.fillText(left?'Less enemy fire':g.war?'Heavy fire · Score':'Heavy fire · +9 scrap',0,11,half*2-6);
                c.restore();
            }
        }
        const width=w*.84;
        for(let i=0;i<5;i++){
            const x=(edges[i]-.5)*width,size=(edges[i+1]-edges[i])*width-3;
            c.fillStyle='#8299b36b';c.fillRect(x,20,size,2);
            c.fillStyle=color;c.fillRect(x,20,size*ramp(edges[i],edges[i+1],f),2);
        }
        c.restore();
    }
};
})();
