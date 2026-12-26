// Independent encounter deck. All paths are in viewport coordinates so resizing is safe.
(() => {
const deck = {
    flare: ['Solar flare', 'Target prediction weakened', '#ffb264'],
    hulk: ['Silent cathedral', 'Shelter behind the wreck from breakable shots', '#98d4ff'],
    meteor: ['Meteor shower', 'Avoid the amber tracks', '#ffae60'],
    rescue: ['Distress beacon', 'Hold near the pod to repair and score', '#76ffcf'],
    rivals: ['Rogue squadron', 'Raiders are engaging the formation', '#70eee0'],
    gravity: ['Stellar collapse', 'Counter the lateral pull', '#bea1ff'],
    platform: ['Ancient battery', 'Leave the marked firing lanes', '#ff819e']
};
const tau=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x));
function glow(c,x,y,r,color){
    const a=c.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);
}
function ring(c,x,y,r,color,width=1,end=tau){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,-Math.PI/2,end-Math.PI/2);c.stroke();
}
function line(c,x,y,u,v,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function hull(c,points,color){
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=color;c.fill();
}
window.IcarusEvents=class Battlefield {
    constructor(game,random){
        this.g=game;this.rng=random;this.bag=[];this.cancel();
    }
    cancel(){this.kind=null;this.remaining=0;this.paths=[];this.duels=[]}
    plan(seconds){
        this.cancel();
        this.tier=this.g.difficulty.rows-3;
        this.remaining=seconds>=27?[1,2,2,3][this.tier]+Number(!!this.g.war):0;
        this.wait=6+this.rng()*3;
    }
    next(){
        if(!this.bag.length){
            this.bag=Object.keys(deck);
            for(let i=this.bag.length-1;i>0;i--){
                const j=Math.floor(this.rng()*(i+1));
                [this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];
            }
            if(this.bag.at(-1)===this.previous)this.bag.unshift(this.bag.pop());
        }
        return this.previous=this.bag.pop();
    }
    start(kind){
        this.kind=kind;this.t=-2;this.side=this.rng()<.5?-1:1;
        this.raiders=kind==='rivals'&&this.g.house?window.IcarusFactions?.rival(this.g.house,this.side):null;
        this.anchor=.22+.56*this.rng();this.progress=0;this.saved=false;
        this.paths=[];this.duels=[];
        const count=kind==='meteor'?5+this.tier:kind==='platform'?3:0;
        for(let i=0;i<count;i++){
            const x=(.12+.76*((i*.382+this.anchor)%1));
            this.paths.push({x,shift:kind==='meteor'?.22*(.5-x):0,
                at:i*(kind==='meteor'?4.6/(count-1):2.35),hit:new Set()});
        }
    }
    get lead(){return this.kind==='flare'&&this.t>=0 ? .18 : 1}
    get pod(){return [this.g.width*this.anchor,this.g.height-60]}
    get wreck(){return [this.g.width*(.5+this.side*(this.t/7-.5)*1.35),this.g.height*.46,Math.min(118,this.g.width*.23)]}
    wound(e){
        e.hp=Math.max(Math.min(e.hp,1),e.hp-12-3*this.tier);
        e.chillTimer=Math.max(e.chillTimer||0,.85);
        this.g.spawnBurst(e.x,e.y,'#ffc890',5);
    }
    lane(x){
        if(!this.kind)return 0;
        if(this.kind==='rescue'&&!this.saved)return 100-Math.abs(this.pod[0]-x)*.6;
        let score=0;
        for(const a of this.paths){
            const age=this.t-a.at;
            if(age<-.95||age>(this.kind==='meteor'?2:.36))continue;
            const dist=Math.abs(x-(a.x+a.shift*this.g.player.y/this.g.height)*this.g.width);
            score-=Math.max(0,70-dist)*6;
        }
        return score;
    }
    update(dt){
        const g=this.g,p=g.player,w=g.width,h=g.height;
        if(!g.formationActive||g.boss||g.bossDeath||g.formationTimeLeft<=10){
            if(this.kind||this.remaining)this.cancel();
            return;
        }
        if(!this.kind){
            if(this.remaining&&g.formationTimeLeft>19&&(this.wait-=dt)<=0){
                this.remaining--;this.start(this.next());
            }
            return;
        }
        const last=this.t,t=this.t+=dt;
        if(t<0)return;
        if(t>=7){this.kind=null;this.duels=[];this.paths=[];this.wait=11-this.tier+this.rng()*3;return}
        const alive=e=>!e.dead&&!e.retreating&&e.hp>0;
        switch(this.kind){
        case 'gravity': {
            const pull=x=>Math.tanh((this.anchor*w-x)/85)*Math.sin(Math.PI*t/7)*(35+9*this.tier)*dt;
            p.x=Math.max(22,Math.min(w-22,p.x+pull(p.x)));
            for(const b of g.enemyBullets)if(b.breakable)b.x+=pull(b.x)*.65;
            break;
        }
        case 'hulk': {
            const [x,y,r]=this.wreck;
            g.clearShots((u,v,s)=>Math.abs(x-u)<r+s&&Math.abs(y-v)<12+s);
            break;
        }
        case 'rescue': {
            if(this.saved)break;
            const [x,y]=this.pod;
            this.progress=clamp(this.progress+(Math.hypot(x-p.x,y-p.y)<58?dt:-dt*.45));
            if(this.progress>=1){
                this.saved=true;
                const pts=g.awardScore(300);
                g.score+=pts;p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.1));
                g.spawnShockwave(x,y,'#76ffcf',85,.45);g.sound.playPowerup(false);
                g.addFloatingText(x,y,'RESCUED +'+pts,'#76ffcf');
            }
            break;
        }
        case 'rivals': {
            for(let i=0;i<3;i++){
                if(this.duels[i]?.hits>=5)continue;
                const [x,y]=this.raider(i);
                if(Math.floor((last+i*.25)/.9)===Math.floor((t+i*.25)/.9)||x<0||x>w)continue;
                let target=null,best=240;
                for(const e of g.enemies)if(alive(e)){
                    const d=Math.hypot(e.x-x,e.y-y);
                    if(d<best){target=e;best=d}
                }
                if(target){
                    this.wound(target);
                    if(!target.charging)target.fireCooldown=Math.max(target.fireCooldown||0,.55);
                    const prior=this.duels[i];
                    const hits=(prior?.hits||0)+1;
                    this.duels[i]={target,time:t,hits};
                }
            }
            break;
        }
        case 'meteor': case 'platform':
            for(const a of this.paths){
                const age=t-a.at,rock=this.kind==='meteor';
                if(age<0||age>(rock?2:.36))continue;
                const [x,y]=this.point(a);
                const touches=u=>!a.hit.has(u)&&Math.hypot(x-u.x,rock?y-u.y:0)<(u.radius||12)+(rock?14:10);
                for(const e of g.enemies)if(alive(e)&&touches(e)){a.hit.add(e);this.wound(e)}
                if(touches(p)){a.hit.add(p);g.damagePlayer(rock?8:10,rock?'Meteor':'Ancient battery');if(g.state!=='playing')return}
            }
        }
    }
    point(a){
        const f=(this.t-a.at)*.56-.06;
        return [(a.x+a.shift*f)*this.g.width,f*this.g.height];
    }
    raider(i){
        return [this.g.width*(.5+this.side*((this.t-.39*i)/6.2-.5)*1.22),
            this.g.height*(.17+.1*i+.052*Math.sin(this.t*1.8+i))];
    }
    draw(c){
        if(!this.kind)return;
        const {width:w,height:h}=this.g,t=this.t,color=this.raiders?.color||deck[this.kind][2];
        c.save();
        const phase=this.g.sky?.reduced?0:t;
        if(this.kind==='meteor'||this.kind==='platform'){
            const rock=this.kind==='meteor';
            for(const a of this.paths){
                const age=t-a.at,x=a.x*w;
                if(age< -1.45||age>(rock?2:.36))continue;
                if(age<(rock?1.5:0)){
                    c.setLineDash([6,9]);
                    line(c,x,0,x+w*a.shift,h,color+'aa',1.5);
                    c.setLineDash([]);
                    line(c,x,0,x+w*a.shift,h,color+'13',rock?28:20);
                }
                if(!rock){
                    glow(c,x,42,49,color);
                    hull(c,[[x-27,23],[x,30],[x+27,23],[x,63]],'#201627');
                    ring(c,x,40,15,color,2);ring(c,x,40,20,color,2,tau*clamp(1+age/1.45));
                    if(age>=0){
                        line(c,x,40,x,h,color+'44',37);line(c,x,40,x,h,color,20);line(c,x,40,x,h,'#fff8dc',6);
                    }
                }else if(age>=0){
                    const [u,v]=this.point(a);
                    c.save();c.translate(u,v);c.rotate(-Math.atan2(w*a.shift,h));
                    const fire=c.createLinearGradient(0,0,0,-110);
                    fire.addColorStop(0,'#ffce78');fire.addColorStop(1,'#f4621900');
                    hull(c,[[-14,0],[-7,-55],[0,-112],[14,0]],fire);
                    glow(c,0,0,33,color);c.rotate(phase*3);
                    hull(c,[[-14,-6],[-4,-15],[10,-11],[15,3],[6,14],[-9,11]],'#422f2a');
                    hull(c,[[-14,-6],[-4,-15],[10,-11],[3,-4],[-9,11]],'#b27850');
                    hull(c,[[10,-11],[15,3],[6,14],[3,-4]],'#eea552');
                    c.restore();
                }
            }
        }else if(this.kind==='rescue'&&!this.saved){
            const [x,y]=this.pod;
            glow(c,x,y,54,color+'55');ring(c,x,y,57,color+'80');ring(c,x,y,54,color,4,tau*this.progress);
            hull(c,[[x-11,y+8],[x-7,y-14],[x+7,y-14],[x+11,y+8],[x,y+15]],'#244953');
            line(c,x-6,y,x+6,y,color,3);line(c,x,y-6,x,y+6,color,3);
        }else if(this.kind==='hulk'){
            const [x,y,r]=this.wreck;
            c.translate(x,y);c.scale(this.side*r/100,r/100);
            const steel=c.createLinearGradient(0,-17,0,17);
            ['#b5c1c8','#536378','#252639','#090f1a'].forEach((v,i)=>steel.addColorStop(i/3,v));
            hull(c,[[-98,-18],[-66,-11],[-46,-20],[50,-10],[105,1],[56,13],[-75,17],[-100,9]],steel);
            for(let i=-4;i<5;i++){
                const u=i*19;
                hull(c,[[u-8,8],[u-2,-19-21*Math.cos(i)**4],[u+6,14]],steel);
                line(c,u,-9,u+3,10,'#c7ac78');
                if(i%3)glow(c,u+6,1,6,'#ff874a');
            }
            ring(c,-24,0,15,'#d5ae74',2);glow(c,-24,0,13,'#ff672a');
        }else if(this.kind==='rivals'){
            for(let i=0;i<3;i++){
                const [x,y]=this.raider(i),d=this.duels[i];
                if(d&&t-d.time<.32&&!d.target.dead){
                    const age=t-d.time;
                    if(age<.14)line(c,x,y,d.target.x,d.target.y,color,2);
                    else{
                        const f=(age-.14)/.18;
                        glow(c,d.target.x*(1-f)+x*f,d.target.y*(1-f)+y*f,11,'#ff8050');
                    }
                }
                if(d?.hits>=5&&t-d.time>=.32){
                    if(t-d.time<.65)glow(c,x,y,38*(.65-t+d.time)*3,'#ff9651');
                    continue;
                }
                c.save();c.translate(x,y);c.scale(this.side,1);
                for(const side of [-1,1]){
                    c.save();c.scale(1,side);
                    line(c,-34,6,-9,6,'#60e6ff88',2);
                    glow(c,-10,6,8,color);
                    hull(c,[[-18,15],[-6,3],[14,0],[2,7]],'#b9d1cb');
                    hull(c,[[-14,12],[-4,3],[8,1],[1,6]],'#28425a');
                    line(c,-14,11,3,5,color);
                    c.restore();
                }
                hull(c,[[-13,0],[-3,-5],[20,0],[-3,5]],'#cda86d');
                hull(c,[[-11,0],[-3,-4],[16,0],[-3,4]],'#112637');
                glow(c,0,0,6,color);line(c,-3,0,7,0,'#d5fffe',2);
                c.rotate(-Math.PI/2);window.IcarusFactions?.mark(c,this.raiders,11);c.restore();
            }
        }else{
            const solar=this.kind==='flare',r=Math.min(100,w*.18);
            c.globalAlpha=.75*clamp((t+2)/2)*clamp(7-t);
            c.translate(w*this.anchor,solar?-r*.62:h*.27);
            glow(c,0,0,r*2.7,color);
            c.fillStyle=solar?'#fff4bb':'#080517';c.beginPath();c.arc(0,0,r*.72,0,tau);c.fill();
            for(let i=0;i<36;i++){
                c.rotate(tau/36);
                if(solar)line(c,r*.76,0,r*(1.5+.55*Math.sin(i*25+phase)),0,'#ffd88777',3);
                else{
                    c.save();c.rotate(phase*.65);
                    ring(c,0,0,r*(.74+(i%9)*.095),i%3?color+'66':'#fff1cf',1.4,.65);
                    c.restore();
                }
            }
        }
        c.restore();
    }
    hud(c){
        if(!this.kind)return;
        const [name,hint,color]=this.raiders?[this.raiders.name+' raid','Engaging the '+this.g.house.name,this.raiders.color]:deck[this.kind],w=Math.min(330,this.g.width-16);
        c.save();c.translate(this.g.width/2,8);
        c.fillStyle='#050917dc';c.fillRect(-w/2,0,w,38);
        c.textAlign='center';c.fillStyle=color;c.font='bold 13px Georgia';
        c.fillText((this.t<0?'INCOMING  ·  ':'')+name.toUpperCase(),0,15,w-12);
        c.font='12px sans-serif';c.fillStyle='#edf4ff';
        c.fillText(this.saved?'Survivors recovered':hint,0,31,w-12);
        line(c,-w/2,38,w*((this.t<0?1+this.t/2:1-this.t/7)-.5),38,color,2);
        c.restore();
    }
};
})();
