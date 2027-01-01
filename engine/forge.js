// Celestial Forge. Patterns are inherited by Foundry variants; decisions belong to mastery IDs.
(() => {
    const paths = {
        large_beam:[
            ['prism','Prism Array','#d7abff','Two angled side rays deal 22% damage each. The central beam loses 12%.'],
            ['column','Solar Pillar','#ffb062','A 55% wider beam sweeps a broader lane.']
        ],
        missile_barrage:[
            ['salvo','Ripple Launch','#8cffc8','Two more missiles per barrage. Individual hits lose 15% damage.'],
            ['quake','Seismic Charge','#ff9569','Widen the blast radius by 35% against clustered enemies.']
        ],
        multi_stream:[
            ['needle','Needle Drive','#89ecff','Darts fly 35% faster and pierce an additional target.'],
            ['burst','Starburst','#ffba6b','Darts burst on contact in a 20 px radius. Direct hits lose 15% damage.']
        ],
        micro_spread:[
            ['fan','Scatter Crown','#ffd76a','Two extra pellets in a wider fan. Each pellet loses 12% damage.'],
            ['choke','Coherent Fan','#99ccff','Halve the spread and accelerate pellets by 25%.']
        ],
        mini_homing:[
            ['pursuit','Pursuit Drive','#82ffc5','Faster launch and 35% higher top speed for agile targets.'],
            ['ice','Winter Bite','#a9dfff','Chill on impact and widen the blast to 39 px.']
        ],
        cryo_laser:[
            ['glacier','Glacier Wall','#84efff','Increase the main freezing beam width by 80%.'],
            ['mirror','Mirror Lance','#c5abff','A separate angled beam chills a second lane for 30% damage.']
        ],
        chain_lightning:[
            ['relay','Relay Crown','#96ffcc','Add two jumps to reach deeper into formations.'],
            ['bolt','Thunderhead','#ffc673','Hit two fewer targets for 32% higher damage. Always strike at least once.']
        ],
        gatling:[
            ['breach','Siege Rounds','#ff9158','Bigger blasts and one extra penetration per slug.'],
            ['belts','Twin Feed','#ffd666','Alternate linked belts. Every other reload takes just 0.24 seconds.']
        ],
        pulse_laser:[
            ['fork','Storm Relay','#be9fff','The first bolt in each volley arcs to two nearby targets.'],
            ['cool','Frost Coil','#86faff','Generate 20% less heat and vent 18% faster.']
        ],
        railgun:[
            ['well','Gravity Well','#cb93ff','First impact draws nearby fighters inward and crushes them.'],
            ['shards','Splinter Lance','#ffd27a','First impact ejects five forward-piercing fragments.']
        ],
        shotgun:[
            ['burn','Ember Rain','#ff8064','Pellets leave brief patches of fire on impact.'],
            ['focus','Magnetic Choke','#73edf9','The spread contracts in flight, focusing pellets along the firing axis.']
        ],
        swarm:[
            ['brood','Seraph Brood','#7cf6c0','Every second missile launches a pair of smaller seekers.'],
            ['heavy','Antimatter','#ff947a','Launch fewer missiles with heavier warheads and a blast radius.']
        ],
        crescent:[
            ['echo','Returning Tide','#81f5ef','Waves reverse after travelling half the field and can strike again at 40% damage.'],
            ['wide','Eclipse','#dcabff','Waves grow 70% wider in flight and pierce two more targets.']
        ],
        cherub:[
            ['carrier','Choir Carrier','#ffcb80','Each orb carries two additional seeker salvos.'],
            ['volatile','Martyr','#ff7993','Faster attack orbs deal heavier contact damage and explode in a wider radius.']
        ],
        flak:[
            ['cloud','Cinder Veil','#ffaf63','Expand the blast radius by 32% to cover a larger formation.'],
            ['linger','Afterglow','#89deff','Extend the damaging cloud by 45% to hold a lane.']
        ]
    };
    const threshold=3;
    class Forge {
        constructor(game,catalog){
            this.g=game;
            this.catalog=catalog;
            this.panel=document.getElementById('forge-panel');
            this.button=document.getElementById('forge-open');
            this.button.onclick=()=>this.open();
            this.panel.querySelector('[data-close]').onclick=()=>this.panel.close();
            this.panel.onclose=()=>{
                game.lastTime=performance.now();
                game.resetControlInput();
                if(game.rival?.live)game.syncMusicState();
                if(game.state==='hangar')game.refreshHangarUI();
            };
        }
        options(id){return paths[this.catalog[id]?.base||id];}
        choice(id,orb){
            const m=this.g.player.training[(orb?'orb:':'ship:')+id];
            return m?.level>=threshold&&m.forge?this.options(id)?.find(o=>o[0]===m.forge):null;
        }
        entries(){
            const p=this.g.player;
            return Object.entries(p.training).flatMap(([key,m])=>{
                const [mount,id]=key.split(':'),options=this.options(id);
                const equipped=mount==='orb'?p.orbs.some(o=>o.weaponId===id):[p.primary.id,p.secondary.id].includes(id);
                if(!options||(!equipped&&!m.xp))return [];
                const chosen=this.choice(id,mount==='orb');
                return [{key,m,options,chosen,ready:!chosen&&m.level>=threshold,
                    title:(mount==='orb'?'Orb · ':'Ship · ')+this.catalog[id].name}];
            }).sort((a,b)=>Number(b.ready)-Number(a.ready));
        }
        refresh(){
            const ready=this.entries().filter(e=>e.ready).length;
            this.button.hidden=false;
            this.button.textContent=ready?'✦ '+ready+' FORGE':'FORGE';
            this.button.classList.toggle('charged',!!ready);
        }
        open(){
            const g=this.g;
            if(!g.player||!['playing','hangar','paused'].includes(g.state)||g.bossDeath||this.panel.open)return;
            g.resetControlInput();
            this.render();
            document.getElementById('forge-duration').textContent=g.operation
                ?(g.operation.solo?'this solo campaign':'this Galactic War season'):'this run';
            this.panel.showModal();
            if(g.rival?.live)g.syncMusicState();
        }
        render(){
            const list=this.panel.querySelector('[data-list]');
            list.replaceChildren();
            const entries=this.entries();
            if(!entries.length)list.textContent='Equip a compatible weapon to preview its paths.';
            for(const {title,key,m,options,chosen,ready} of entries){
                const box=document.createElement('section');
                const header=document.createElement('h3');
                header.textContent=title+'  ·  LV '+m.level;
                const tag=document.createElement('small');
                tag.textContent=chosen?'FORGED':ready?'CHOOSE ONE':'UNLOCKS AT LV 3';
                header.appendChild(tag);box.appendChild(header);
                const row=document.createElement('div');
                for(const path of options){
                    const [id,name,color,summary]=path;
                    if(chosen&&chosen!==path)continue;
                    const btn=document.createElement('button');
                    btn.type='button';btn.disabled=!ready;btn.dataset.path=id;
                    btn.style.setProperty('--metal',color);
                    const label=document.createElement('strong');
                    label.textContent=(chosen?'✓ ':'✧ ')+name;
                    btn.append(label,summary);
                    btn.onclick=()=>{
                        if(!ready||m.forge||this.g.player.training[key]!==m)return;
                        m.forge=id;
                        if(this.g.operation)this.g.galaxy.flush(true);
                        this.g.sound.playPowerup(true);
                        this.refresh();this.render();
                        this.panel.querySelector('[data-close]').focus({preventScroll:true});
                    };
                    row.appendChild(btn);
                }
                box.appendChild(row);list.appendChild(box);
            }
        }
        // Short secondary timbres use the same mixer, mute state and event budget as the base weapon.
        sound(path){
            if(!path)return;
            const bright=['cool','focus','brood','echo','linger','fork','shards','carrier','prism','salvo','needle','choke','pursuit','mirror','relay'].includes(path[0]);
            this.g.sound.cue('forge-'+path[0],.18,0,.04,false,s=>{
                if(bright)s('sine',540,210,.16,.046,.016);
                else s('triangle',155,48,.23,.084,.012);
            });
        }
        impact(b,x,y,target){
            if(b.forgedHit||!b.path)return;
            b.forgedHit=true;
            const g=this.g;
            switch(b.path){
                case 'fork':
                    g.fireTeslaArc(b.dmg*.22,0,b.color,x,y,false,170,target);
                    break;
                case 'shards':
                    for(let i=-2;i<=2;i++){
                        const a=Math.atan2(b.vy,b.vx)+i*.29;
                        g.playerBullets.push({art:'multi_stream',dart:true,level:1,mini:true,age:0,life:.24,
                            x,y,vx:Math.cos(a)*1100,vy:Math.sin(a)*1100,color:b.color,radius:3,tag:b.tag,
                            dmg:b.dmg*.075,pierce:1,hit:new Set([...(b.hit||[]),target])});
                    }
                    break;
                case 'well':
                    g.spawnShockwave(x,y,b.color,95,.3);
                    for(const e of g.enemies){
                        const d=Math.hypot(e.x-x,e.y-y);
                        if(e.dead||d>95)continue;
                        if(!e.guard){e.x+=(x-e.x)*.32;e.y+=(y-e.y)*.32;}
                        g.damageEnemy(e,b.dmg*.18,b.cryo);
                    }
                    break;
                case 'burn':
                    g.playerBullets.push({art:'embers',age:0,life:.48,tick:0,x,y,vx:0,vy:0,
                        radius:16,dmg:b.dmg*.32,color:b.color,tag:b.tag,firePatch:true});
                    break;
            }
        }
    }
    window.IcarusForge=Forge;
})();
