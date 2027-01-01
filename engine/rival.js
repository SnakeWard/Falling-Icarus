// Azrael runs inside the fixed combat step, with one live target. The normal
// shot, armor, training, damage and death paths remain authoritative.
(()=>{
'use strict';
const tau=Math.PI*2,clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const mix=(a,b,t)=>a+(b-a)*t;
function ease(t){t=clamp(t);return t*t*(3-2*t)}
const variants=[
    ['Ashwing','nocturne','vespers','#ff455c','#ffbd89'],
    ['Thorn','bastion','citadel','#ff713c','#ffe8a3'],
    ['Wraith','argent','prism','#bb72ff','#a6ffff'],
    ['Herald','reliquary','sixfold','#eb3b86','#ffe08e'],
    ['Eclipse','phoenix_frame','solar_feathers','#ff3047','#e2f5ff']
];
const keyMap={KeyA:'A',ArrowLeft:'A',KeyD:'D',ArrowRight:'D',KeyW:'W',ArrowUp:'W',KeyS:'S',ArrowDown:'S'};
const stepNames={dodge:'Dodge',roll:'Barrel roll',split:'Split S',loop:'Full loop',brake:'Airbrake',scissors:'Scissors'};
const phaseNames={inbound:'Head-on pass',pass:'Head-on pass',tail:'On your six',edge:'Guns on target',break:'Breaking away',retreat:'Azrael retreats'};
const pilotLevel=g=>Math.max(1,g.player.primary.level,g.player.secondary.level,
    ...g.player.orbs.map(o=>g.mastery(o.weaponId,true).level));
const timeLeft=(v,dt)=>v<=dt+1e-8?0:v-dt;
class Rival {
    constructor(g){
        this.g=g;
        this.panel=document.getElementById('ace-flight');
        this.buttons=[...this.panel.querySelectorAll('[data-flight]')];
        this.panel.querySelector('.ace-kit').onclick=()=>document.getElementById('war-toggle').click();
        this.held=new Set();
        this.views={};
        for(const el of this.panel.querySelectorAll('[data-read]'))this.views[el.dataset.read]=el;
        for(const b of this.buttons){
            const k=b.dataset.flight;
            b.addEventListener('pointerdown',e=>{
                e.preventDefault();
                if(!this.live||g.state!=='playing')return;
                b.setPointerCapture(e.pointerId);
                this.press(k);
            });
            for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>this.release(k));
            b.addEventListener('click',e=>{
                if(!e.pointerType&&e.detail===0){this.press(k);this.release(k)}
            });
        }
        this.reset();
    }
    eligible(d){
        const g=this.g;
        return ['Archangel','Seraphim'].includes(g.difficulty.name)&&d.clearedRound>0&&
            d.clearedRound%5===0&&(d.gauntletStage==null||d.gauntletFinal);
    }
    reset(){
        this.stop();this.visits=0;this.bias=0;this.habit={};
    }
    stop(){
        this.live=false;this.pending=null;this.ship=null;
        this.padReset();this.sync();
    }
    padReset(){
        this.held.clear();this.lastKey='';this.lastW=-5;this.sHold=0;
        for(const b of this.buttons)b.classList.remove('down');
    }
    sync(){
        const g=this.g,on=this.live&&g.state==='playing';
        this.panel.hidden=!on;
        g.stage.classList.toggle('ace-duel',this.live);
        document.getElementById('ace-guide').hidden=!this.live;
        if(!on){this.padReset();return}
        this.panel.classList.toggle('gunner',g.getControlMode(true).manualFiring);
    }
    start(d){
        if(!this.eligible(d))return false;
        const g=this.g,p=g.player;
        this.pending=d;this.live=true;this.visits++;
        this.veteran=g.difficulty.name==='Seraphim';
        this.level=pilotLevel(g);this.phaseTime=1.5+.5*(this.visits-1);
        this.skin=variants[(this.visits-1)%variants.length];
        this.bands=0;this.immune=0;this.clock=0;this.lap=0;this.flash=0;
        this.boost=this.charge=this.sHold=this.evade=this.human=0;
        this.roll=this.pitch=this.lift=this.yaw=0;
        this.combo=this.move=this.lock=null;this.history=[];this.track=[];this.lastDash=this.lastRoll=-1;this.sampleAt=0;
        this.note='';this.messageTime=0;this.lastHud=0;this.volley=0;
        this.side=this.visits%2?1:-1;
        const hp=Math.round((285+95*this.level+32*(this.visits-1))*(this.veteran?1.18:1));
        const e=this.ship={ace:true,type:'ace',x:g.width*.5,y:-60,vx:0,vy:0,hp,maxHp:hp,
            radius:23,color:this.skin[3],chillTimer:0,angle:Math.PI,dead:false};
        g.enemies=[e];g.wavePending=false;g.formationActive=g.formationBreakPending=g.holdingLine=false;
        g.events?.cancel();g.terrain?.reset();
        // Preserve optional objective credit for Galactic War settlement.
        if(g.director)g.director.active=false;
        g.particles=[];g.wingTrails=[];g.beamFlashes=[];g.lightningArcs=[];g.floatingTexts=[];
        p.vx=p.vy=p.bank=0;
        g.resetControlInput();
        g.state='playing';g.syncManualControls();
        this.enter('inbound');
        this.updateHud();g.updateHUD();
        g.sound.playWarning();
        return true;
    }
    get pace(){
        return 1+this.bands*.073+Math.min(.35,(this.level-1)*.019+(this.visits-1)*.029)+(this.veteran?.1:0);
    }
    get behind(){return this.phase==='tail'&&this.ship.y>this.g.player.y+12}
    get warp(){
        if(this.move?.kind==='brake')return .24;
        if(this.boost>0||this.move?.kind==='loop')return 24;
        if(this.phase==='pass'||this.phase==='retreat')return 13;
        return this.immune>0?9:4.8;
    }
    enter(phase){
        this.phase=phase;this.time=this.travel=0;this.lock=null;
        const e=this.ship;
        this.fromX=e.x;this.fromY=e.y;this.fromAngle=e.angle;
        if(phase==='pass'){
            this.lap++;
            this.aim=clamp(this.g.player.x+this.bias*28,36,this.g.width-36);
            this.shotAt=.12;this.passes=0;
        }
        if(phase==='tail'){
            // Frequent loops draw earlier fire. Braking repeatedly draws a wider salvo.
            this.shotAt=.78-Math.min(.29,(this.habit.loop||0)*.078);
            this.aiAt=.93+(.21*(this.lap%3));
        }
        if(phase==='break'||phase==='retreat'){
            this.side*=-1;this.combo=null;this.move=null;this.boost=0;
            this.roll=this.pitch=this.lift=this.yaw=0;
        }
    }
    message(s,duration=.75){this.note=s;this.messageTime=duration}
    hit(amount){
        if(!this.live||this.immune>0||this.phase==='retreat'||this.phase==='inbound'||!(amount>0))return;
        const g=this.g,e=this.ship,before=e.hp;
        // Lock at the next tenth even on a railgun critical or a swarm
        // landing in one simulation step. Never drop into normal enemy death.
        const floor=e.maxHp*(9-this.bands)/10;
        e.hp=Math.max(floor,before-amount);
        g.logbook?.deal(before,e.hp,e);
        this.flash=.1;
        if(e.hp>floor)return;
        this.bands++;this.immune=this.phaseTime;
        g.spawnShockwave(e.x,e.y,e.color,62,.24);
        g.sound.cue('ace-phase',.25,0,.01,true,s=>{
            s('bandpass',400,3400,.33,.19);s('sine',90,44,.42,.15);
        });
        if(this.bands===9){
            this.enter('retreat');
            this.evade=2;this.messageTime=0;
        }
    }
    keyboard(e,down){
        const k=keyMap[e.code];
        if(!k||!this.live||this.g.state!=='playing'||e.ctrlKey||e.altKey||e.metaKey)return false;
        e.preventDefault();
        if(!down)this.release(k);
        else if(!e.repeat)this.press(k);
        return true;
    }
    release(k){
        this.held.delete(k);
        if(k==='S')this.sHold=0;
        for(const el of this.buttons)if(el.dataset.flight===k)el.classList.remove('down');
    }
    press(k){
        if(this.held.has(k)||!this.live||this.g.state!=='playing'||this.phase==='retreat')return;
        this.held.add(k);
        for(const el of this.buttons)if(el.dataset.flight===k)el.classList.add('down');
        if(k==='fire')return;
        this.human=3;
        this.tap(k);
    }
    tap(k){
        const now=this.clock;
        if(k==='W'){
            if(now-this.lastW>.34){this.lastW=now;return}
            this.lastW=-5;
            if(this.combo||this.special)return;
            if(this.boost>0){
                if(this.behind)this.reverse('loop',1.14);
                else this.message('Loop needs a pursuer');
            }else if(!this.charge){
                this.boost=2.8;this.charge=5.2;
                this.g.sound.cue('ace-thrust',.55,0,.015,true,s=>{
                    s('lowpass',235,3500,1.3,.28,0,.13);s('sine',47,117,.64,.12);
                });
            }else this.message('Boost cooling');
            return;
        }
        if(k!=='A'&&k!=='D')return;
        if(this.combo){
            const r=this.combo;
            if(k!==r.key||Math.abs(now-r.next)>r.window){
                this.combo=null;this.message('Rhythm missed  ·  dodge again',.8);return;
            }
            this.g.sound.cue('ace-click',.08,0,0,false,s=>s('bandpass',2600,900,.1,.14));
            if(++r.count>=4){this.reverse('scissors',.72);return}
            r.key=k==='A'?'D':'A';r.next+=r.interval;
            return;
        }
        if(this.special)return;
        const side=k==='A'?-1:1;
        if(this.lastKey&&now-this.lastTap<=.32){
            const repeat=this.lastKey===k;
            this.lastKey='';
            if(repeat&&now-this.lastRoll>=.89){
                this.lastRoll=now;
                this.maneuver('roll',.83,side,.65);
                return;
            }
            if(!repeat&&this.behind){
                const interval=this.veteran?.39:.45;
                this.maneuver('split',.94,-side,.67);
                this.combo={key:k==='A'?'D':'A',count:0,next:now+interval,interval,window:this.veteran?.14:.17};
                return;
            }
        }
        this.lastTap=now;this.lastKey=k;
        if(now-this.lastDash>=.24){
            this.lastDash=now;
            this.bias=clamp(this.bias*.74+side*.26,-1,1);
            this.maneuver('dodge',.33,side,.185);
        }
    }
    get special(){return this.move&&this.move.kind!=='dodge'}
    maneuver(kind,duration,side,safe){
        const p=this.g.player;
        this.move={kind,duration,side,age:0,x:p.x,y:p.y};
        this.evade=Math.max(this.evade,safe);
        this.g.sound.cue('ace-whoosh',.16,side*.48,.035,false,s=>{
            s('bandpass',300,2200,.24,.11);s('lowpass',1640,190,duration,.17,.05);
        });
    }
    reverse(kind,duration){
        const e=this.ship;
        this.combo=null;this.boost=0;this.lastKey='';this.lastW=-5;this.lock=null;
        this.maneuver(kind,duration,this.side,duration+.2);
        Object.assign(this.move,{ex:e.x,ey:e.y,reversal:true});
        this.habit[kind]=(this.habit[kind]||0)+1;
        this.shotAt=Infinity;
    }
    gainTail(kind){
        this.enter('edge');
        this.window=kind==='scissors'?6.2:kind==='loop'?4.5:3.8;
        this.message(stepNames[kind]+'  ·  You have his six',1.18);
        this.g.sound.cue('ace-lock',.5,0,0,true,s=>s('bandpass',1060,3100,.22,.16));
    }
    helpPilot(){
        if(this.g.getControlMode(true).manualSteering||this.human>0||this.special||this.combo)return;
        if(this.phase==='pass'&&this.time>.28&&this.lastDash<this.clock-this.time-.001)this.tap(this.side>0?'A':'D');
        if(!this.behind||this.time<this.aiAt)return;
        if(this.boost>0){this.tap('W');this.tap('W')}
        else if(!this.charge){this.tap('W');this.tap('W');this.aiAt=this.time+.41}
        else this.aiAt=this.time+.22;
    }
    // Update the pilot and the chase camera in screen-space. Roll follows a
    // helix, pitch follows the vertical loop and depth modulates apparent size.
    fly(dt,mode){
        const g=this.g,p=g.player,e=this.ship,w=g.width,h=g.height;
        const oldX=p.x,oldY=p.y;
        const ctrl=(this.held.has('D')?1:0)-(this.held.has('A')?1:0);
        const manual=mode.manualSteering||this.human>0;
        const input=g.input,stick=manual?ctrl||input.joystickX:0;
        const targetX=manual?input.pointerTarget?.x??p.x:clamp(e.x-e.vx*.06,45,w-45);
        const speed=245*p.computed.speedMult*(this.boost?1.36:1);
        // Reserve space for the rhythm meter and flight keys on short screens.
        const following=this.phase==='tail'?Math.min(.50,Math.max(.395,1-206/h)):this.phase==='edge'?.705:.62;
        let x=p.x+(stick?stick*speed:clamp((targetX-p.x)*4,-speed,speed))*dt;
        let y=mix(p.y,h*(following-(this.boost?.07:0)),1-Math.exp(-dt*5));
        this.roll=this.pitch=this.yaw=this.lift=0;
        const m=this.move;
        if(m){
            const u=clamp(m.age/m.duration),a=tau*u,side=m.side;
            const arch=Math.sin(Math.PI*u);
            if(m.kind==='dodge'){
                x=m.x+side*Math.min(68,w*.16)*ease(u);
                this.roll=side*.75*arch;
            }else if(m.kind==='roll'){
                this.roll=side*a;
                x=m.x+side*(Math.min(64,w*.15)*Math.sin(a)+34*ease(u));
                y=m.y-(1-Math.cos(a))*h*.06;this.lift=(1-Math.cos(a))*.46;
            }else if(m.kind==='split'){
                this.roll=side*Math.PI*ease(u*2.5);
                this.pitch=Math.PI*ease((u-.28)/.72);
                this.yaw=side*Math.PI*ease((u-.5)*2);
                this.lift=-arch*.75;
                x=m.x+side*w*.145*Math.sin(a);y=m.y+arch*h*.102;
            }else if(m.kind==='loop'){
                this.pitch=a;this.lift=(1-Math.cos(a))*.61;
                y=mix(m.y,h*.705,ease(u))-Math.sin(a)*h*.162;
                x=mix(m.x,w*.5,ease(u))+side*w*.095*arch;
            }else if(m.kind==='brake'){
                x=mix(m.x,w*.5,ease(u))+side*w*.106*arch;
                y=mix(m.y,h*.715,ease(u*1.45));this.pitch=-.88*arch;
                this.lift=.49*arch;
            }else{
                x=mix(m.x,w*.5,ease(u))+side*w*.207*Math.sin(a);
                y=mix(m.y,h*.705,ease(u));this.roll=side*1.24*Math.sin(a);
            }
        }else if(this.combo){
            const f=clamp((this.combo.next-this.clock)/this.combo.interval);
            const side=this.combo.key==='A'?1:-1;
            x=mix(p.x,w*(.5+side*.235*Math.sin(f*Math.PI)),1-Math.exp(-dt*16));
            this.yaw=side*.36*Math.cos(f*Math.PI);
        }
        p.x=clamp(x,32,w-32);p.y=clamp(y,Math.max(h*.27,97),h-109);
        p.vx=(p.x-oldX)/dt;p.vy=(p.y-oldY)/dt;
        p.bank=m?0:mix(p.bank,clamp(p.vx/260,-1,1),Math.min(1,dt*10));
        const canFire=(this.phase==='pass'||this.phase==='edge')&&e.y<p.y-16&&e.y>28&&
            !this.immune&&!m?.reversal;
        p.aiState=this.behind?'PURSUED':this.phase==='edge'?'TAIL LOCK':'DUEL';
        p.lockedTarget=canFire?e:null;p.predictedAim=null;
        g.advanceVulcan(p,dt);g.ventPulse(p.primary,dt);
        for(const orb of p.orbs)g.ventPulse(orb,dt);
        if(canFire&&(!mode.manualFiring||this.held.has('fire')||input.keyboardFire||input.touchFire||input.firePointers.size))g.updateWeaponSystems(dt,e);
    }
    volleyAt(x,y,fan=false){
        const g=this.g,e=this.ship,aim=Math.atan2(y-e.y,x-e.x);
        const speed=(this.veteran?360:308)*Math.sqrt(this.pace);
        const power=(this.veteran?8:7)+Math.min(11,this.level*.5+this.visits*.4);
        for(const delta of fan?[-.21,0,.21]:[0]){
            const a=aim+delta;
            g.spawnEnemyBullet({x:e.x,y:e.y,vx:speed*Math.cos(a),vy:speed*Math.sin(a),
                dmg:power,radius:4.6,kind:delta?'pulse':'dart',color:delta?this.skin[4]:e.color});
        }
        this.g.sound.cue('ace-guns',.07,e.x/g.width-.5,.03,false,s=>{
            s('triangle',500,105,.14,.11);s('highpass',1100,250,.11,.075);
        });
    }
    route(dt){
        const g=this.g,e=this.ship,p=g.player,t=this.time,w=g.width,h=g.height,pace=this.pace;
        const oldX=e.x,oldY=e.y,side=this.side;
        // Integrate speed so a new shadow band never jumps to a different point on the route.
        this.travel+=dt*pace;
        if(this.phase==='inbound'){
            e.x=w*.5;e.y=mix(-65,Math.max(103,h*.215),ease(t/.85));
            if(t>=1.28)this.enter('pass');
        }else if(this.phase==='pass'){
            const u=clamp(this.travel/1.26);
            e.x=mix(this.fromX,this.aim,ease(u*2))+side*w*.115*Math.sin(u*Math.PI);
            e.y=mix(this.fromY,h+43,u**1.23);
            e.angle=Math.PI+.29*side*Math.cos(Math.PI*u);
            if(u>=this.shotAt&&u<.73){
                this.volleyAt(p.x,p.y,this.passes++===0&&this.veteran);
                this.shotAt+=.17;
            }
            if(u===1){e.angle=0;this.enter('tail')}
        }else if(this.phase==='tail'){
            const m=this.move;
            if(m?.reversal){
                const u=clamp(m.age/m.duration);
                e.x=mix(m.ex,w*.5,ease(u))-m.side*w*.164*Math.sin(Math.PI*u*(m.kind==='scissors'?2:1));
                e.y=mix(m.ey,Math.max(112,h*.26),ease(u));e.angle=-m.side*.29*Math.sin(tau*u);
            }else{
                const sweep=1.8*this.travel;
                const lead=clamp(this.bias*(22+this.level*1.6),-45,45);
                let lane=p.x+lead+side*w*.12*Math.cos(sweep);
                if(this.combo)lane=w-p.x;
                e.x=mix(e.x,clamp(lane,34,w-34),1-Math.exp(-dt*(this.combo?13:4)*pace));
                e.y=mix(this.fromY,Math.min(h*.789,h-135),ease(t/.47))+Math.sin(sweep)*h*.021;
                e.angle=clamp((p.x-e.x)/135,-.52,.52);
                if(t>=this.shotAt&&!this.lock){
                    const paceBonus=Math.min(.09,.018*(this.visits-1));
                    const wait=(this.veteran?.47:.6)-paceBonus;
                    this.lock={x:clamp(p.x+lead,23,w-23),y:p.y,at:t+wait,wait};
                }
                if(this.lock&&t>=this.lock.at){
                    const interval=(this.habit.brake||0)>=2?2:3;
                    this.volleyAt(this.lock.x,this.lock.y,(++this.volley+this.visits)%interval===0);
                    this.lock=null;this.shotAt=t+.64/pace;
                }
                if(t>=7.1&&!this.combo&&!m)this.enter('break');
            }
        }else if(this.phase==='edge'){
            // Counter familiar escapes by cutting harder across the pilot's line.
            const cut=Math.min(.29,.18+(this.habit.scissors||0)*.023);
            const r=ease(t/.6);
            e.x=mix(this.fromX,w*(.5+side*cut*Math.sin(this.travel*1.65)),r);
            e.y=mix(this.fromY,Math.max(112,h*.255)+h*Math.sin(this.travel*2.07)*.039,r);
            e.angle=side*.34*Math.cos(this.travel*1.65)*r;
            // Long phase shields never consume the opportunity the pilot earned.
            if(!this.immune)this.window-=dt;
            if(this.window<=0||t>Math.max(8.2,this.phaseTime+4.5))this.enter('break');
        }else{
            const fleeing=this.phase==='retreat';
            const u=clamp(t/(fleeing?1.42:1.05/Math.sqrt(pace)));
            e.x=mix(this.fromX,w*(.5+.26*side),ease(u));
            e.y=mix(this.fromY,-75,u*u);e.angle=this.fromAngle*(1-u)+side*.47*Math.sin(tau*u);
            if(!fleeing&&u===1){e.angle=Math.PI;this.enter('pass')}
        }
        e.vx=(e.x-oldX)/dt;e.vy=(e.y-oldY)/dt;
    }
    tick(dt){
        const g=this.g,p=g.player;
        this.time+=dt;this.clock+=dt;
        this.level=Math.max(this.level,pilotLevel(g));
        for(const k of ['evade','immune','flash','boost','charge','human','messageTime'])this[k]=timeLeft(this[k],dt);
        if(this.move){
            const m=this.move;m.age+=dt;
            if(m.age>=m.duration){
                this.move=null;
                if(m.reversal)this.gainTail(m.kind);
            }
        }
        if(this.combo&&this.clock>this.combo.next+this.combo.window){
            this.combo=null;this.message('Split S  ·  rhythm missed',.9);
        }
        if(this.held.has('S')&&this.boost>0&&this.behind&&!this.special&&!this.combo){
            this.sHold+=dt;
            if(this.sHold>=.3)this.reverse('brake',.68);
        }else this.sHold=0;
        this.helpPilot();
        this.route(dt);
        if(this.phase==='retreat'&&this.time>=1.44){
            const pending=this.pending;
            this.stop();
            g.enemies=[];g.playerBullets=[];g.enemyBullets=[];g.missileQueue=[];
            g.lightningArcs=[];g.beamFlashes=[];g.wingTrails=[];g.shockwaves=[];
            p.vx=p.vy=p.bank=0;p.lockedTarget=p.predictedAim=null;
            p.x=clamp(p.x,30,g.width-30);p.y=g.height-56;
            g.resetControlInput();g.syncManualControls();
            g.afterBoss(pending);return;
        }
        if(this.phase==='retreat'){g.enemyBullets=[];g.missileQueue=[]}
        g.updatePlayerAI(dt);
        if(!this.live)return;
        g.updateMissileQueue(dt);g.updateProjectilesAndEffects(dt);
        if(!this.live)return;
        this.trace(dt);this.updateHud();
        this.lastHud-=dt;
        if(this.lastHud<=0){this.lastHud=.1;g.updateHUD()}
    }
    updateHud(){
        const r=this.combo,ship=this.ship,v=this.views;
        const put=(el,s)=>{if(el.textContent!==s)el.textContent=s};
        put(v.name,'AZRAEL  /  '+this.skin[0].toUpperCase());
        put(v.level,'LV '+this.level+'  ·  '+Math.ceil(ship.hp/ship.maxHp*100-1e-7)+'%');
        const shield=this.immune>0&&this.phase!=='retreat';
        v.bar.style.transform='scaleX('+ship.hp/ship.maxHp+')';
        this.panel.classList.toggle('shadow',shield);
        put(v.phase,shield?'PHASE '+this.immune.toFixed(1)+'s':phaseNames[this.phase].toUpperCase());
        put(v.speed,'×'+this.pace.toFixed(2));
        let prompt=this.behind?'A D or D A  ·  Split S':this.phase==='edge'?'On his six  ·  '+(this.g.getControlMode(true).manualFiring?'Hold fire':'Guns locked'):'A or D  ·  Dodge     AA or DD  ·  Roll';
        if(this.phase==='inbound')prompt='Rival Ace   /   Azrael   ·   Contact '+this.visits;
        if(this.phase==='retreat')prompt='Disengaging  ·  Contact lost';
        else if(this.messageTime>0)prompt=this.note;
        else if(this.move)prompt=stepNames[this.move.kind];
        else if(this.boost&&this.behind)prompt='WW  ·  Loop    /    Hold S  ·  Airbrake';
        if(r){
            const t=r.next-this.clock;
            prompt='Scissors  '+(r.count+1)+'/4   ·   '+r.key+(Math.abs(t)<=r.window?'   NOW':'   on the beat');
            v.beat.style.setProperty('--beat',clamp(1-t/r.interval)*.8*100+'%');
            v.beat.style.setProperty('--gate',r.window/r.interval*.8*100+'%');
        }
        v.beat.hidden=!r;
        this.panel.classList.toggle('on-beat',!!r&&Math.abs(r.next-this.clock)<=r.window);
        put(v.prompt,prompt);
        put(v.fuel,this.boost?'Burn '+this.boost.toFixed(1):this.charge?'Cool '+this.charge.toFixed(1):'W W  Burn');
        for(const b of this.buttons)b.classList.toggle('next',!!r&&r.key===b.dataset.flight);
    }
    trace(dt){
        const g=this.g,p=g.player,e=this.ship;
        if(g.sky.reduced){this.track.length=this.history.length=0;return}
        for(const l of [this.track,this.history]){
            for(const q of l){q.life-=dt;q.y+=dt*(l===this.track?112:42)}
            while(l[0]?.life<=0)l.shift();
        }
        if(this.clock<(this.sampleAt||0))return;
        this.sampleAt=this.clock+.026;
        this.track.push({x:p.x,y:p.y,life:.65,bank:Math.cos(this.roll),lift:this.lift});
        this.history.push({x:e.x,y:e.y,life:.49,angle:e.angle});
    }
    slipstream(c){
        const g=this.g,w=g.width,h=g.height;
        if(g.sky.reduced)return;
        const brake=this.move?.kind==='brake';
        const thrust=clamp(g.warpMult/22);
        c.save();c.globalCompositeOperation='lighter';
        if(this.boost||brake||this.phase==='pass'||g.warpMult>11){
            const cx=g.player.x,cy=h*.29;
            const count=g.graphics?.level==='low'?36:92;
            for(let i=0;i<count;i++){
                const s=(i*.618+(g.sky.distance||0)*.086)%1,dx=(i%2?1:-1)*w*(.06+.39*((i*1.325)%1));
                const x=cx+dx*(.19+s*s*1.16),y=cy+(s*s-.12)*h;
                const len=(.022+.28*thrust)*s*(brake?-.85:1);
                c.globalAlpha=(.1+.56*thrust)*Math.sin(s*Math.PI);
                c.strokeStyle=brake?'#ffc487':i%4?'#72dbff':'#fff8d6';
                c.lineWidth=.48+s*1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*len,y+len*h);c.stroke();
            }
        }
        if(this.combo||this.move?.reversal||this.immune){
            for(let i=1;i<this.history.length;i++){
                const a=this.history[i-1],b=this.history[i],f=b.life/.49;
                c.globalAlpha=f*.92;c.lineWidth=1+f*2.1;c.strokeStyle=this.skin[3];
                c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
            }
        }
        for(const side of [-1,1]){
            for(let i=1;i<this.track.length;i++){
                const a=this.track[i-1],b=this.track[i];
                const f=b.life/.65;
                c.lineWidth=f*(this.boost?4:2);
                c.globalAlpha=f*(this.move||this.combo||this.boost?.86:.26);
                c.strokeStyle=side===1?'#89ebff':'#ffdb91';
                c.beginPath();c.moveTo(a.x+side*16*a.bank,a.y+9+side*a.lift*7);
                c.lineTo(b.x+side*16*b.bank,b.y+9+side*b.lift*7);c.stroke();
            }
        }
        c.restore();
    }
    pilotTransform(c){
        const p=this.g.player;
        if(this.g.sky.reduced)return;
        const size=1+this.lift*.36;
        c.translate(p.x,p.y);c.rotate(this.yaw);c.scale(size,size);
        if(this.boost||this.move?.kind==='loop'){
            c.save();c.globalCompositeOperation='lighter';
            for(const side of [-1,1])jet(c,side*7,9,6,61+7*Math.sin(this.clock*37),'#48cfff');
            c.restore();
        }
        if(this.move){
            // Project the banked wings and pitched nose separately. The
            // thick keel remains visible as either axis passes edge-on.
            const x=Math.cos(this.roll),y=Math.cos(this.pitch);
            if(Math.abs(x)<.38||Math.abs(y)<.38){
                c.save();c.fillStyle='#394661';c.strokeStyle='#c0e8ff';c.lineWidth=1.1;
                c.beginPath();c.ellipse(0,0,Math.max(4,Math.abs(x)*26),Math.max(4,Math.abs(y)*20),0,0,tau);c.fill();c.stroke();c.restore();
            }
            c.transform(x,.19*Math.sin(this.roll),.12*Math.sin(this.pitch),y,0,0);
        }
        c.translate(-p.x,-p.y);
    }
    draw(c){
        const g=this.g,e=this.ship,t=this.clock;
        if(!e)return;
        const [name,hull,wing,color,trim]=this.skin,still=g.sky.reduced;
        if(this.lock){
            const d=this.lock,progress=clamp(1-(d.at-this.time)/d.wait);
            c.save();c.strokeStyle=progress>.7?'#ffae7d':'#ff596e';
            c.lineWidth=1+progress;c.globalAlpha=.5+progress*.46;
            c.setLineDash([6,5]);c.beginPath();c.moveTo(e.x,e.y);c.lineTo(d.x,d.y);c.stroke();
            c.setLineDash([]);circle(c,d.x,d.y,12+16*(1-progress));c.restore();
        }
        // Cache a detailed hull for the phase echoes. The material and
        // silhouette change on every return, while the pilot's crest stays.
        const art=g.airframes;
        const ready=!!(art?.plates.has(hull)&&art.plates.has(wing));
        if(this.artKey!==name+ready){
            this.artKey=name+ready;
            this.art=craft(ready?art:null,this.skin);
        }
        if(!still&&this.immune>0){
            c.save();c.globalCompositeOperation='lighter';
            for(let i=0;i<this.history.length;i+=g.graphics?.level==='low'?4:2){
                const q=this.history[i],age=1-q.life/.49;
                c.save();c.globalAlpha=(1-age)*.49;
                c.translate(q.x+age*13*Math.sin(t*8-age*4),q.y+age*49);
                c.rotate(q.angle);c.drawImage(this.art,-45,-45,90,90);c.restore();
            }
            c.restore();
        }
        c.save();c.translate(e.x,e.y);c.rotate(e.angle);
        if(this.phase==='inbound'&&!still){
            const zoom=1+1.05*Math.sin(Math.PI*clamp((this.time-.43)/.85));
            c.scale(zoom,zoom);
        }
        const length=still?20:(this.immune?62:32)+4*Math.cos(t*41);
        for(const side of [-1,1])jet(c,side*9,8,4,length,color);
        c.drawImage(this.art,-45,-45,90,90);
        if(this.immune>0){
            c.strokeStyle='#ffd9e9';c.lineWidth=1.35;c.shadowBlur=9;c.shadowColor=color;
            for(let i=0;i<3;i++){
                const a=(still?0:t*4)+i*tau/3;
                c.beginPath();c.arc(0,0,35,a,a+1.55);c.stroke();
            }
        }
        if(this.flash>0&&!still){c.fillStyle='#ffeaac';c.globalAlpha=this.flash*6;disk(c,0,0,13)}
        c.restore();
    }
}
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,tau);c.stroke()}
function disk(c,x,y,r){c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function jet(c,x,y,width,len,tint){
    const flare=c.createLinearGradient(x,y,x,y+len);
    flare.addColorStop(0,'#fff4c7');flare.addColorStop(.2,tint);flare.addColorStop(1,tint+'00');
    c.save();c.globalCompositeOperation='lighter';c.fillStyle=flare;
    c.beginPath();c.moveTo(x-width,y);c.quadraticCurveTo(x-width,y+len*.4,x,y+len);
    c.quadraticCurveTo(x+width,y+len*.4,x+width,y);c.fill();c.restore();
}
function craft(art,skin){
    const tile=document.createElement('canvas');tile.width=tile.height=450;
    const c=tile.getContext('2d'),[name,hull,wing,tint,trim]=skin;
    c.translate(225,225);c.scale(5,5);
    const index=variants.indexOf(skin);
    const mock={bank:0,livery:{},computed:{hullPlate:hull,wingPlate:wing,thrusterColor:tint}};
    const metal=c.createLinearGradient(5,0,34,8);
    ['#1e1427',trim,'#262038','#812539','#0d0d1e',trim].forEach((s,i)=>metal.addColorStop(i/5,s));
    const stroke=(d,fill,edge,l=.5)=>{
        const path=new Path2D(d);c.fillStyle=fill;c.fill(path);
        c.strokeStyle=edge;c.lineWidth=l;c.stroke(path);
    };
    c.lineJoin='round';
    for(const side of [-1,1]){
        c.save();c.scale(side,1);
        stroke('M1 -10 L18 -3 37 -17 31 9 40 20 12 12 3 19Z',metal,trim);
        stroke('M9 4 L33 -9 27 8 34 15 16 9Z','#090e1e',tint,.86);
        art?.wing(c,mock,side,tint,false,0);
        stroke('M5 -9L15 -24 14 -7 17 5 11 16 6 14Z',metal,trim);
        stroke('M9 -6L14 -21 11 -1Z',tint,'#fff4c2',.4);
        for(let j=0;j<=index;j++){
            c.save();c.translate(17+4*j,2-j*2);
            stroke('M-1 1L0 -6 2 0 1 8Z',tint,trim);c.restore();
        }
        c.restore();
    }
    if(!art?.hull(c,mock,{hull:'#4e405a'},false))
        stroke('M0 -31L9 -6 5 14 0 21 -5 14 -9 -6Z','#211629',trim);
    c.strokeStyle=trim;c.lineWidth=.75;circle(c,0,-4,8.5);circle(c,0,-4,10.3);
    stroke('M0 -33L4 -4 0 15 -4 -4Z','#161126',trim);
    c.shadowColor=tint;c.shadowBlur=14;
    stroke('M0 -16L3 -3 0 3 -3 -3Z',tint,'#ffedd4');
    c.fillStyle='#fff4dd';disk(c,0,-4,1.5);
    return tile;
}
window.IcarusRival=Rival;
})();
