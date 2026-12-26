(() => {
const fmt=n=>Math.round(n).toLocaleString();
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'—';
const ordered=map=>Array.from(map).sort((a,b)=>b[1]-a[1]);
const pretty=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const add=(el,tag,text)=>{const node=document.createElement(tag);node.textContent=text;el.append(node);return node};

window.IcarusBlackBox=class {
    constructor(g,storage){
        this.g=g;this.storage=storage;
        this.dialog=document.getElementById('flight-log');
        this.paper=this.dialog.querySelector('section');
        this.canvas=this.dialog.querySelector('canvas');
        this.slider=this.dialog.querySelector('input');
        this.play=this.dialog.querySelector('[data-play]');
        this.clock=this.dialog.querySelector('output');
        const open=document.getElementById('flight-open');
        open.hidden=false;
        open.onclick=()=>{this.dialog.showModal();this.dialog.scrollTop=0;this.seek(0);this.playback()};
        this.dialog.querySelector('[data-exit]').onclick=()=>this.dialog.close();
        this.dialog.onclose=()=>this.stop();
        this.slider.oninput=()=>{this.stop();this.seek(+this.slider.value)};
        this.play.onclick=()=>this.running?this.stop():this.playback();
        this.reset();
    }
    reset(){
        this.stop();
        this.rows=new Map();this.kills=new Map();this.sources=new Map();
        this.hull=0;this.shield=0;this.grazes=0;this.intercepts=0;this.bosses=0;
        this.time=0;this.next=0;this.source=null;this.last='Unknown';this.done=false;
        for(const frame of this.frames||[])frame.canvas.width=0;
        this.frames=[];this.head=0;
    }
    row(name){
        if(!this.rows.has(name))this.rows.set(name,{name,fired:0,connected:0,damage:0,kills:0});
        return this.rows.get(name);
    }
    volley(slot,cfg){
        const row=this.row(slot+' · '+(cfg.name||cfg.short||cfg.id));
        row.fired++;
        this.source={row,hit:false};
    }
    connect(){
        if(this.source&&!this.source.hit){this.source.hit=true;this.source.row.connected++}
    }
    deal(hpBefore,hpAfter,victim){
        const dealt=Math.max(0,hpBefore-Math.max(0,hpAfter));
        if(!dealt||this.done)return;
        this.connect();
        const row=this.source?.row||this.row(this.g.relics?.internal?'Relics':'Ship systems');
        row.damage+=dealt;
        if(victim&&hpAfter<=0){
            const team=victim.house||victim.guard?.anchor?.archetype&&window.IcarusFactions?.byId(victim.guard.anchor.archetype.id)
                ||window.IcarusFactions?.byId(this.g.boss?.archetype.id)||this.g.house;
            const name=team?.name||'Unaffiliated';
            this.kills.set(name,(this.kills.get(name)||0)+1);row.kills++;
        }
    }
    receive(source,shield,hull){
        if(this.done||shield+hull<=0)return;
        this.shield+=shield;this.hull+=hull;this.last=pretty(source);
        this.sources.set(this.last,(this.sources.get(this.last)||0)+shield+hull);
    }
    near(b,clearance){
        const p=this.g.player;
        if(clearance>10||b.loggedPass||p.invulnTimer>0||(b.x-p.x)*b.vx+(b.y-p.y)*b.vy<0)return;
        b.loggedPass=true;this.grazes++;
    }
    // Store only downsampled render frames. No input recording or simulation playback.
    capture(){
        const g=this.g;
        if(this.done||g.state!=='playing'||this.time+1e-7<this.next||!g.width||!g.height)return;
        this.next=(Math.floor(this.time*10+1e-6)+1)/10;
        const slot=this.head++%100;
        const f=this.frames[slot]??={canvas:document.createElement('canvas')};
        const scale=Math.min(1,Math.sqrt(90000/(g.width*g.height)));
        const w=Math.max(1,Math.round(g.width*scale)),h=Math.max(1,Math.round(g.height*scale));
        if(f.canvas.width!==w||f.canvas.height!==h){f.canvas.width=w;f.canvas.height=h}
        f.canvas.getContext('2d',{alpha:false}).drawImage(g.ctx.canvas,0,0,w,h);
        f.time=this.time;f.hp=Math.ceil(g.player.hp);f.shield=Math.ceil(g.player.shield);
    }
    stop(){
        cancelAnimationFrame(this.raf);this.running=false;this.play.textContent='Play';
    }
    seek(t){
        if(!this.frames.length)return;
        const f=this.frames.findLast(frame=>frame.time<=this.start+t)||this.frames[0];
        const c=this.canvas;
        if(c.width!==f.canvas.width||c.height!==f.canvas.height){c.width=f.canvas.width;c.height=f.canvas.height}
        c.getContext('2d').drawImage(f.canvas,0,0);
        this.slider.value=t;
        this.clock.textContent=t>=this.duration?'Final hit · '+this.last:'−'+Math.max(0,this.duration-t).toFixed(1)+'s  ·  Hull '+f.hp+'  ·  Aegis '+f.shield;
    }
    playback(){
        if(!this.frames.length)return;
        const offset=+this.slider.value>=this.duration-.01?0:+this.slider.value;
        const start=performance.now()-offset*1000;
        this.running=true;this.play.textContent='Pause';
        const tick=now=>{
            if(!this.running)return;
            const t=Math.min(this.duration,Math.max(0,(now-start)/1000));
            this.seek(t);
            if(t>=this.duration)this.stop();else this.raf=requestAnimationFrame(tick);
        };
        this.raf=requestAnimationFrame(tick);
    }
    finish(){
        if(this.done)return;
        this.done=true;
        const g=this.g,box=this.paper;
        this.frames=this.frames.filter(f=>f.time>=this.time-10.001).sort((a,b)=>a.time-b.time);
        this.start=this.frames[0]?.time??this.time;
        this.duration=Math.max(0,this.time-this.start);
        this.slider.max=this.duration;
        this.dialog.querySelector('aside').hidden=!this.frames.length;
        box.replaceChildren();
        const rows=[...this.rows.values()].sort((a,b)=>b.damage-a.damage);
        const total=key=>rows.reduce((n,r)=>n+r[key],0);
        const mode=g.operation?'Galactic War':g.war?'Forever War':g.hall?.run?.evolve?'Evolve':'Campaign';
        const key='icarus-flight-v1:'+mode+':'+g.difficulty.name;
        let old={};
        try{old=JSON.parse(this.storage?.getItem(key))||{}}catch{}
        const best={score:Math.max(+old.score||0,g.score),kills:Math.max(+old.kills||0,total('kills')),near:Math.max(+old.near||0,this.grazes)};
        try{this.storage?.setItem(key,JSON.stringify(best))}catch{this.storage=null}
        add(box,'h3',mode+'  /  '+g.difficulty.name);
        add(box,'p',fmt(g.score)+' points · '+Math.floor(this.time/60)+'m '+Math.floor(this.time%60)+'s combat · '+this.bosses+' boss encounters cleared');
        add(box,'p','Final hit · '+this.last);
        const grid=add(box,'div','');grid.className='flight-grid';
        for(const [name,v] of [['Damage dealt',fmt(total('damage'))],['Volley accuracy',pct(total('connected'),total('fired'))],['Enemies destroyed',total('kills')],['Near misses',this.grazes],['Shots intercepted',this.intercepts],['Hull lost',fmt(this.hull)]]){
            const cell=add(grid,'div','');add(cell,'strong',v);add(cell,'small',name);
        }
        add(box,'h3','Weapon performance');
        const table=add(box,'table',''),head=add(table,'tr','');
        for(const label of ['Weapon','Damage','Hits / fired','DMG / volley','Kills'])add(head,'th',label);
        for(const row of rows){
            const tr=add(table,'tr','');
            for(const value of [row.name,fmt(row.damage),row.fired?row.connected+' / '+row.fired:'—',row.fired?fmt(row.damage/row.fired):'—',row.kills])add(tr,'td',value);
        }
        add(box,'small','One hit per volley if any projectile damages a target or intercepts a shot. Damage excludes overkill.');
        const bars=(title,map)=>{
            add(box,'h3',title);
            const sorted=ordered(map);
            if(!sorted.length)add(box,'p','None recorded');
            for(const [name,v] of sorted){
                const el=add(box,'div','');el.className='flight-bar';el.style.setProperty('--v',100*v/sorted[0][1]+'%');
                add(el,'span',name);add(el,'b',fmt(v));
            }
        };
        bars('Incoming damage · '+fmt(this.shield)+' shield + '+fmt(this.hull)+' hull',this.sources);
        bars('Enemy kills by faction',this.kills);
        g.squadron?.report(box);
        const main=ordered(this.sources)[0]?.[0]||'';
        const low=rows.filter(r=>r.fired>=10&&!r.name.startsWith('Wing · ')).sort((a,b)=>a.connected/a.fired-b.connected/b.fired)[0];
        add(box,'h3','Refit advice');
        add(box,'p',/collision|diver|impact/i.test(main)?main+' caused the most damage. Try a scatter weapon to clear close attackers.':
            /beam|blast|ray|meteor|battery/i.test(main)?main+' caused the most damage. Favor a faster engine to escape marked lanes.':
            low&&low.connected/low.fired<.45?low.name+' connected on '+pct(low.connected,low.fired)+' of volleys. Try homing missiles against moving targets.':
            main?main+' caused the most damage. Consider a regenerating shield to recover between hits.':'Complete a longer engagement for a damage breakdown.');
        add(box,'h3',this.storage?'Personal bests · this browser':'Session results');
        add(box,'p',fmt(best.score)+' points · '+best.kills+' kills · '+best.near+' near misses');
    }
};
})();
