// Standalone chart surface. Only the controller can start flights or change progress.
(() => {
window.IcarusStarChart=function(ctrl,host){
const R=globalThis.IcarusWarRules;
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
*{box-sizing:border-box} #root{color-scheme:dark;--gold:#efcf91;--dim:#92a9bf;--line:#ffffff21;--blue:#84f0ed;--house:#ff8971}#root{margin:0;background:#040915;color:#e9eef5;font:14px/1.5 'Segoe UI',Arial,sans-serif}
button,select{color:inherit;background:none;font:inherit;border:0;cursor:pointer}button:hover,button:focus-visible,select:focus-visible{color:white;background-color:#ffffff0c}button:focus-visible,select:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
header,.row,nav,.key{display:flex;align-items:center;gap:12px}header{box-shadow:0 4px 15px #0004;height:76px;background:linear-gradient(140deg,#0d182b,#070d1a);border-bottom:1px solid #9c815258;padding:0 clamp(14px,2vw,40px);position:relative;z-index:1}
#crest{width:64px;color:var(--gold)}h1,h2,h3,p{margin:0}h1,h2,h3,.serif{font-family:Georgia,'Times New Roman',serif;font-weight:normal}h1{font-size:27px;letter-spacing:.05em;line-height:1.15}small,.micro,.key,dt,nav button,.loc{font:600 10px/1.4 'Segoe UI',sans-serif;letter-spacing:.17em;text-transform:uppercase}
small{color:var(--gold);letter-spacing:.29em;font-size:10px}.spacer{flex:1}.micro{color:var(--dim)}.summary{border-left:1px solid #a7906259;padding-left:22px;margin-left:16px}#front{font:19px Georgia;color:var(--gold)}.status{border:1px solid var(--line);border-radius:5px;display:flex;align-items:center;padding:8px 12px;gap:6px;font-size:12px} header .micro{letter-spacing:.14em}#front{font-family:'Segoe UI',sans-serif;font-variant-numeric:tabular-nums;font-size:17px}#controls button:disabled{opacity:.4;cursor:default} svg{display:block}button svg{height:16px;width:16px}
main{display:grid;grid-template-columns:minmax(0,1fr) clamp(340px,28vw,436px);height:calc(100dvh - 76px);min-height:590px}#map{position:relative;overflow:hidden;isolation:isolate;background:radial-gradient(ellipse at center,#09162d 15%,#030811 85%);touch-action:none;cursor:grab;user-select:none}#map.moving{cursor:grabbing}
#world{width:1000px;height:800px;position:absolute;transform-origin:0 0;will-change:transform}#sky{position:absolute;left:-220px;top:-180px;width:1440px;height:1160px;pointer-events:none;mask-image:radial-gradient(ellipse at center,#000 0%,#000 60%,transparent 83%)}#plot{position:absolute;inset:0;overflow:visible;width:100%;height:100%}
#map::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 55px #020511b0;pointer-events:none}
#controls{position:absolute;bottom:18px;left:20px;display:flex;gap:7px;z-index:2}#controls button,select{border:1px solid #48617a88;background:#0a1528e0;border-radius:5px;display:grid;place-items:center;width:35px;height:35px;line-height:1;font-size:21px;color:#d7e6f6}
#controls button:hover,select:hover{border-color:var(--gold);color:var(--gold)}
#mapHint{font-size:11px;color:#a0b2c7;position:absolute;right:19px;bottom:22px;pointer-events:none;z-index:1}.key{position:absolute;top:18px;left:21px;gap:17px;z-index:1;font-size:9px;color:#afc2d9;letter-spacing:.13em;pointer-events:none}.key span{display:flex;gap:6px;align-items:center}.key i{width:8px;height:8px;background:#fff3cd;transform:rotate(45deg);box-shadow:0 0 8px #ffe0a7}.key span:nth-child(2) i{background:transparent;border:1px solid #9fb2ca;box-shadow:none;border-radius:100%}.key span:nth-child(3) i{background:var(--blue);box-shadow:0 0 7px #76e5ff}select{position:absolute;top:12px;right:18px;width:150px;z-index:2;font-size:12px;padding:0 5px;background:#080f1dd9}select option{background:#080f1d}
#plot text{pointer-events:none;paint-order:stroke;stroke:#050916;stroke-linejoin:round;stroke-width:4;fill:#d6e2f2;text-anchor:middle;font:500 15px 'Segoe UI',Arial,sans-serif}.star{cursor:pointer;outline:none}.star:hover text,.star:focus-visible text,.star.sel text{fill:#fff7dc}.star:focus-visible .hover,.star:hover .hover{stroke:#ffffffb0;stroke-width:1.5}.star.sel text{font-weight:700;font-size:17px}.star .cap{letter-spacing:1.5px;font:600 16px Georgia;fill:#f7deaa}.house text{font:16px Georgia!important;letter-spacing:3px}.house .minor{font:10px 'Segoe UI',sans-serif!important;letter-spacing:2.5px}
.orbit{animation:roll 38s linear infinite;transform-box:fill-box;transform-origin:center}.flow{animation:flow 18s linear infinite}@keyframes roll{to{transform:rotate(360deg)}}@keyframes flow{to{stroke-dashoffset:-250}}@media(prefers-reduced-motion:reduce){.orbit,.flow{animation:none}}
aside{position:relative;overflow:auto;background:linear-gradient(165deg,#111e35,#080f1f 58%,#0b1423);border-left:1px solid #a48b565e;box-shadow:-10px 0 40px #02040f88;display:flex;flex-direction:column;scrollbar-width:thin;scrollbar-color:#324563 transparent}
#hero{isolation:isolate;position:relative;flex:none;height:clamp(160px,25dvh,262px);padding:22px 24px;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden}
#orb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
#hero:after{content:'';pointer-events:none;position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,#101b30 0%,#08112660 35%,transparent 75%)}
.loc{position:absolute;top:16px;left:23px;font-family:monospace;color:#e0e8f4;text-shadow:0 0 4px #000;letter-spacing:.14em}
#faction{color:var(--house);text-shadow:0 2px 4px black}.row svg{height:20px;width:22px}h2{font-size:clamp(34px,3vw,50px);color:#fff5db;line-height:1.18;text-shadow:0 2px 8px #000} #details{padding:0 24px 18px;flex:1}
#brief{font-size:14px;color:#d3dfec;min-height:3em}#state{color:var(--gold)}#progress{font:21px Georgia;color:var(--gold)}
#campaign{margin:18px 0 0;padding:13px 0 14px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
#track{height:6px;background:#26334a;margin:9px 0;overflow:hidden;border-radius:2px}#fill{height:100%;background:linear-gradient(90deg,#5d93b7,#8fe9eb);box-shadow:0 0 10px #93effc}
#figures{font:12px 'Segoe UI',sans-serif;color:#b6c8dd}dl{margin:18px 0 12px}dt{color:var(--dim)} dd{margin:2px 0 13px;font-size:15px;color:#f0f5ff;font-weight:500}dd span{display:block;color:#a6bbcf;font-size:13px;font-weight:400}
#paths{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}
#paths button{border:1px solid #7390ad55;border-radius:4px;padding:5px 9px;font-size:12px;display:flex;gap:7px;align-items:center;color:#d2e0f1}#paths b{color:var(--gold)}
#commit{padding:16px 24px 19px;background:#0c1627;border-top:1px solid #a38a5852}
#action{border:1px solid #ffe4a6;background:linear-gradient(135deg,#f6d48e,#d9ac68);border-radius:4px;color:#211708;width:100%;height:44px;font-weight:700;font-size:14px;display:flex;gap:10px;align-items:center;justify-content:center}#action:hover{filter:brightness(1.12)}#action:disabled{cursor:default}#action svg{width:18px}
#note{font-size:11px;color:#a3b2c9;text-align:center;margin-top:8px}#news{position:absolute;z-index:2;bottom:64px;left:50%;transform:translateX(-50%);background:#061926f5;border:1px solid #6aece599;color:#a9fffa;padding:9px 16px;border-radius:5px;text-align:center;max-width:85%;width:max-content;pointer-events:none;font-size:13px}
@media(max-height:820px) and (min-width:851px){header{height:62px}main{height:calc(100dvh - 62px)}#hero{height:145px;padding-bottom:12px}#campaign{margin-top:12px;padding:9px 0}#details{padding-bottom:10px}dl{margin:12px 0}dd{margin-bottom:9px}#commit{padding:12px 24px}#brief{font-size:13px}#note{margin-top:5px}#details dd{font-size:14px}}
@media(max-width:1000px){#mapHint{display:none}.summary{border:0;padding:0;margin:0}.key{gap:10px;font-size:8px}}
@media(max-width:850px){header{height:64px;gap:8px}h1{font-size:21px}#crest{width:45px}header small{font-size:8px}.summary,.desktop{display:none}#summaryMobile{display:block}main{display:block;height:auto}#map{height:clamp(420px,58dvh,635px);border-bottom:1px solid #b4996555}aside{overflow:visible;border-left:0}#hero{height:165px;padding:20px}#details{padding:0 20px 18px}#commit{padding:14px 20px}#controls{left:12px;bottom:10px}select{right:10px;width:137px;top:9px}.key{left:13px;top:21px;gap:10px}.status{padding:8px}#mapHint{display:block;bottom:18px;font-size:10px;right:14px}.loc{top:14px;left:19px}#news{bottom:52px}}
@media(max-width:480px){#plot text{font-size:17px}#plot .house text{font-size:17px!important}.key span:last-child{display:none}#mapHint{font-size:0}#mapHint:after{content:'Drag or pinch to explore';font-size:11px}header{padding:0 12px}#hero{height:150px}h2{font-size:32px}#plot .star.sel text{font-size:19px}}
@media(max-width:480px){.key{background:#070e1ce6;border:1px solid #40516b55;border-radius:3px;padding:7px;top:12px;gap:11px}#mapHint:after{content:'Pinch to zoom'}#mapHint{right:11px;background:#050c1ae6;border-radius:3px;padding:3px 5px}.loc{font-size:9px}#hero{padding-bottom:10px}#orb{object-position:50% 27%}#brief{padding-top:6px}#controls{gap:4px}#controls button{height:38px}}

:host{display:block;width:100%;height:100%;overflow:auto;background:#040915}
#root{min-height:100%;height:auto;isolation:isolate;text-align:left}
[hidden]{display:none!important}
#space{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#back{position:absolute;left:16px;top:13px;z-index:3;background:#0a1528eb;border-color:#a38455;color:#ffe5ae}
#network{max-width:260px;text-align:right;font-size:10px;color:#9ad8de}
#note{line-height:1.4}
#news{z-index:4}
#jump{display:block}
#plot .body-label{font:21px Georgia;letter-spacing:.06em;fill:#f5ebcf}
#plot .sub-label{font:600 13px 'Segoe UI',sans-serif;letter-spacing:.12em;fill:#b9cfe6}
#plot .station{transform-origin:0px 0px;animation:roll 48s linear infinite}
#paths button.active{border-color:#f0cf8b;color:#ffda8a}
#action:disabled{background:#1e3043;color:#b1c6de;border:1px solid #324965}
#chronicle{width:min(500px,94vw);max-height:83dvh;color:#dae4f4;background:#0a1425;border:1px solid #ac946a;border-radius:9px;padding:20px;font:14px/1.5 'Segoe UI',sans-serif}
#chronicle::backdrop{background:#010411da}
#chronicle h3{color:var(--gold);font-size:20px;margin:12px 0 6px}
#chronicle li{padding:5px 0;border-bottom:1px solid #32445c}
#chronicle ul{padding:0;list-style:none;font-size:13px}
#chronicle p{color:#bfd1e6}
#chronicle button{float:right}
#chronicle #renew{float:none;margin-top:12px}
#mastery-link{width:100%;padding:10px 0 0;text-align:left;color:var(--gold);font-size:13px}
#mastery-link:hover{color:#ffefa5}
#mastery-link span{display:block;font-size:12px;color:#b9cfe6}
#bank-link{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 8px;width:100%;border-top:1px solid #a790623b;margin-top:9px;padding-top:9px;font-size:13px;text-align:left;color:var(--gold)}
#bank-link:hover{color:#fff3bc}
#bank-link span{font-size:12px;color:#b9cfe6}
#chronicle #economy-text{font-size:13px;line-height:1.5}
#technology li{display:grid;grid-template-columns:37% 1fr;gap:8px;align-items:baseline}
#technology b{font-size:12px;color:#b9cfe6}
#technology .ready b{color:#88edce}
#chronicle #dismiss{position:sticky;top:0;background:#101c2f;z-index:1}
#ranks{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin:12px 0 8px}
#ranks span{border-top:3px solid #3d4967;color:#a1aec7;text-align:center;padding:4px 0;font-size:12px}
#ranks .available{border-color:#81e7d8;color:#a6f6ea}
#ranks .current{border-color:var(--gold);color:var(--gold);background:#ffd37d12}
#chronicle #mastery-text{font-size:13px;color:#cbdbe8;margin-bottom:8px}
#mastery-items li{display:grid;grid-template-columns:1fr auto;column-gap:8px;align-items:center}
#mastery-items b{color:var(--gold);font-size:12px}
#mastery-items span{font-size:12px;color:#98adc4}
#mastery-items progress{width:100%;height:7px;accent-color:#76e0d4}
#ribbons{color:#ffe0a1}
@media(prefers-reduced-motion:reduce){#plot .station{animation:none}}
@media(max-width:850px){#root{height:auto}header .status{font-size:11px;padding:7px}#back{left:10px}#mapHint{display:none}#hero{height:124px}#network{display:none}
#controls{gap:5px}#plot .body-label{font-size:31px;letter-spacing:0}#plot .sub-label{font-size:23px;letter-spacing:.03em}#plot text{stroke-width:5px}#commit{position:sticky;bottom:0;z-index:2}
#map{height:clamp(350px,53dvh,535px)}#details{padding-bottom:10px}#campaign{margin-top:10px}#commit{padding:10px 14px}#note{margin-top:4px}
}
@media(max-width:400px){#crest{width:32px}h1{font-size:18px}header{gap:5px;padding:0 8px}header small{letter-spacing:.17em}#plot .body-label{font-size:27px}}
</style>
<div id="root"><header>
<svg id="crest" viewBox="0 0 84 65" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="42" cy="12" rx="13" ry="4"/><path id="wing" d="M38 26 Q19 24 2 10 Q5 27 25 31 L9 25 Q16 36 29 37 L17 34 Q23 42 33 44 L27 43 L39 54Z" fill="#c19c5b36"/><use href="#wing" transform="translate(84) scale(-1 1)"/><path fill="#e9bf7b" d="M42 11L45 29L54 32L45 35L42 60L39 35L30 32L39 29Z"/></svg>
<div><small>Falling Icarus</small><h1>Galactic War</h1></div>
<div class="summary"><div class="micro">Systems liberated</div><div id="front">00 / 18</div></div>
<div class="spacer"></div><div id="network" class="micro desktop"></div>
<button class="status" id="journal">War log</button>
<button class="status" id="leave">Return</button>
</header>
<main>
<div id="map" aria-label="Interactive galaxy. Drag to pan, scroll or pinch to zoom. Choose any system for intelligence.">
<div id="world"><canvas id="sky" width="1872" height="1508"></canvas><canvas id="space" width="1600" height="1280"></canvas><svg id="plot" viewBox="0 0 1000 800" xmlns="http://www.w3.org/2000/svg"></svg></div>
<button id="back" class="status" hidden>← Galaxy</button><div class="key"><span><i></i>Front</span><span><i></i>Locked</span><span><i></i>Liberated</span></div>
<select id="jump" aria-label="Find a system"><option value="">Find system…</option></select>
<div id="controls">
<button id="plus" title="Zoom in" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out" title="Zoom out">−</button>
<button id="fit" title="Show entire galaxy" aria-label="Show entire galaxy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15"/><circle cx="12" cy="12" r="3"/></svg></button>
<button id="next" style="font-size:12px;width:auto;padding:0 12px">Next front</button>
</div><div id="mapHint">Drag to pan &nbsp; · &nbsp; Scroll to zoom</div>
<div hidden id="news" role="status"></div>
</div>
<aside>
<div id="hero"><canvas id="orb" width="800" height="470"></canvas><div class="loc" id="coord"></div><div id="faction" class="row micro"></div><h2 id="system"></h2></div>
<div id="details">
<p id="brief"></p>
<div id="campaign"><div class="row"><span id="state" class="micro"></span><div class="spacer"></div><span id="progress"></span></div><div id="track"><div id="fill"></div></div><div id="figures"></div>
<button type="button" id="mastery-link" aria-haspopup="dialog"><b id="mastery-title"></b><span id="mastery-next"></span></button>
<button type="button" id="bank-link" aria-haspopup="dialog"><b id="bank"></b><span id="bank-goal"></span></button></div>
<dl><dt>Battlefield</dt><dd id="scene"></dd><dt>Enemy command</dt><dd id="boss"></dd></dl>
<div id="routeLabel" class="micro">Jump routes</div><div id="paths"></div>
</div>
<div id="commit"><button id="action"></button><div id="note"></div></div>
</aside>
</main>
<dialog id="chronicle"><button class="status" id="dismiss">Close</button><h3>War chronicle</h3><p id="summary"></p><h3>Weapon mastery</h3>
<div id="ranks"></div><p id="mastery-text"></p><ul id="mastery-items"></ul>
<h3 id="bank-title">Solar Scrap</h3><p id="economy-text"></p><ul id="technology"></ul>
<h3>Service medals</h3><p id="ribbons"></p><h3>Recent dispatches</h3><ul id="history"></ul><button class="status" id="renew" hidden>Restart solo map · Reset gear, scrap & mastery</button></dialog></div>`;
let board,built=false,preloadId=0;
const $=id=>root.getElementById(id),TAU=Math.PI*2,cos=Math.cos,sin=Math.sin;
let seed=723;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const rnd=new Float32Array(256*256).map(()=>random());
function noise(x,y){
 let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
 let k=(j&255)*256,l=((j+1)&255)*256,u=i&255,v=(i+1)&255;
 return (rnd[k+u]*(1-a)+rnd[k+v]*a)*(1-b)+(rnd[l+u]*(1-a)+rnd[l+v]*a)*b;
}
function texture(x,y){
 return .42*noise(x,y)+.25*noise(x*2.1,y*2.1)+.16*noise(x*4,y*4)+.1*noise(x*9,y*9)+.05*noise(x*20,y*20)+.02*noise(x*47,y*47)
}
function glow(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function stars(c,w,h,n){
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){
 const x=random()*w,y=random()*h,r=Math.pow(random(),5)*1.4+.35;
 c.globalAlpha=.25+random()*.65;c.fillStyle=['#8992b6','#dacca7','#738cb3','#aabadd'][i%4];
 c.fillRect(x,y,r,r);
 if(i%97===0){
 glow(c,x,y,11,i%2?'#427ad9':'#f8c08a');c.fillStyle='white';c.fillRect(x-1,y-1,2,2);c.globalAlpha=.32;c.fillRect(x-5,y-.45,10,.9);c.fillRect(x-.45,y-5,.9,10);
 }}
 c.restore();
}
// The packaged sky is the full 1872 × 1508 render of this procedural field.
function loadSky(){
 const sky=new Image();
 sky.onload=()=>$('sky').getContext('2d').drawImage(sky,0,0);
 sky.onerror=galaxy;
 sky.src='engine/galaxy.webp';
}
function galaxy(){
 seed=723;
 for(let i=0;i<rnd.length;i++)random();
 const cv=$('sky'),c=cv.getContext('2d'),w=cv.width,h=cv.height,im=c.createImageData(w,h),p=im.data;
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
 const x=(i-w/2)/680,y=(j-h*.486)/680,u=x*.91-y*.414,v=(x*.414+y*.91)*1.33;
 const r=Math.hypot(u,v),theta=Math.atan2(v,u);
 const f=texture(15+6*u,9+6*v),t=texture(90+18*u+f,15+18*v+f),d=noise(u*84,v*84);
 const arm=cos(3*theta+11*Math.log(.17+r)+f*4+.5*t);
 const veil=Math.max(0,.4+arm*.31+(f-.5)*1.3+(t-.5)*1.45);
 const a=(.16+veil*veil)*Math.max(0,1.15-r)*(.34+.83*random()+.4*d)*(1+.55*sin(theta*6+29*r+t*8));
 const dust=60*a,core=175*Math.exp(-r*8)*(f+.62)+180*Math.exp(-r*33),hue=sin(2*theta+r*8);
 const glitter=random()<a*.029?random()*160:0;
 p[k++]=4+core+glitter+dust*(.72+.42*hue)+7*f;
 p[k++]=8+core*.78+glitter+dust*(.98-.32*hue)+9*f;
 p[k++]=18+core*.58+glitter+dust*1.6+19*f;
 p[k++]=255;
 }
 c.putImageData(im,0,0);stars(c,w,h,21000);
}
const colors=['#ffcb76','#ff8774','#c39aff'],names=['Solar Synod','Iron Sepulchre','Veil Choir'],cyan='#86fff2';
const signs=['M0 -14L4 -4L14 -9L8 5L0 10L-8 5L-14 -9L-4 -4Z M0 -3V6','M-12 -8L0 -13L12 -8L10 5L0 13L-10 5Z M-5 -6V1L0 6L5 1V-6','M-11 -12Q0 4 11 -12Q9 6 0 12Q-9 6 -11 -12Z M0 -11L2 -8L0 -5L-2 -8Z'];
const pos=[[343,306],[190,334],[411,183],[89,229],[295,98],[151,113],[657,306],[810,334],[589,183],[911,229],[705,98],[849,113],[500,511],[347,544],[653,544],[295,674],[705,674],[500,709]];
const systems=R.systems.map(s=>({...s,x:pos[s.id][0],y:pos[s.id][1],sky:ctrl.scene(s),rule:ctrl.rule(s),boss:ctrl.def(s).name}));
function portrait(s){
 seed=39+s.id*103;
 const cv=$('orb'),c=cv.getContext('2d'),w=cv.width,h=cv.height;
 const color=colors[s.h],tones=[[248,168,85],[222,96,67],[130,123,236]][s.h];
 c.fillStyle='#040917';c.fillRect(0,0,w,h);
 c.globalAlpha=.35;glow(c,630,270,510,color);c.globalAlpha=1;stars(c,w,h,1100);
 const x0=505+sin(s.id*3)*48,y0=255+cos(s.id*8)*32,r=184+16*sin(s.id);
 const ring=s.id===6||[1,4,13,17].includes(s.id);
 function rings(back){
 c.save();c.translate(x0,y0);c.rotate(-.33);c.scale(1,.18);
 for(let i=0;i<175;i++){
 c.globalAlpha=(.18+.5*random())*(i>60&&i<75||i>144&&i<152 ? .06 :1)*(.28+.72*Math.sin(i/28)**2);
 c.strokeStyle=i%2?color:'#fff0d3';c.lineWidth=1+random()*2;c.beginPath();c.arc(0,0,r*1.24+i*1.64,back?Math.PI:0,back?TAU:Math.PI);c.stroke();
 }
 c.restore()
 }
 c.globalAlpha=.72;glow(c,x0,y0,r*1.43,color);c.globalAlpha=1;
 if(ring)rings(true);
 const im=c.getImageData(0,0,w,h),p=im.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 const x=(i-x0)/r,y=(j-y0)/r,q=x*x+y*y;if(q>1)continue;
 const z=Math.sqrt(1-q),light=Math.max(0,-.72*x-.62*y+.12*z),a=8*x+1.7*z+s.id*7,b=9*y+1.8*x;
 const f=texture(a,b),m=texture(a*2+5*f,b*2+f),veins=(m-.5)*6;
 let biome=ring ? .6+.19*cos(46*y+11*x+f*11+m*6)+.15*sin(123*y+36*x+f*18):.14+.83*f+.23*(m>.53);
 const edge=Math.exp(-z*8),cloud=Math.max(0,veins)*.62;
 let k=4*(j*w+i);
 for(let l=0;l<3;l++){
 const rgb=tones[l]*(.8+.24*f)+cloud*182;
 p[k++]=[7,12,25][l]+light*(biome*rgb+(m-.5)*77+random()*13)+edge*(.13+light*2)*[196,183,156][l]+(s.id%2===0&&f>.67&&m>.61?tones[l]*.37:0);
 }
 }
 c.putImageData(im,0,0);
 if(ring)rings(false);
 const x=151+random()*60,y=100+random()*62;
 const moon=c.createRadialGradient(x-14,y-18,1,x,y,27);moon.addColorStop(0,color);moon.addColorStop(.37,'#756773');moon.addColorStop(.76,'#11182b');moon.addColorStop(1,'#060918');
 c.fillStyle=moon;c.beginPath();c.arc(x,y,25,0,TAU);c.fill();
 glow(c,250,30,110,'#ffd39235');
}

let id=6;const secured=new Set();
const isOpen=i=>i<0||secured.has(i);
const parents=s=>s.parents.length?s.parents:[-1];
const children=s=>systems.filter(n=>parents(n).includes(s.id));
const can=s=>R.open(board,s);
const home={x:500,y:384,id:-1},edges=systems.flatMap(s=>parents(s).map(a=>[a<0?home:systems[a],s]));
const numeral=i=>('0'+i).slice(-2);
const symbol=h=>'<path d="'+signs[h]+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>';
const circle=(r,stroke,width=1,fill='none',extra='')=>'<circle r="'+r+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="'+fill+'" '+extra+'/>';
const at=(x,y,inside,prop='')=>'<g transform="translate('+x+' '+y+')" '+prop+'>'+inside+'</g>';
const line=(path,col,width=1,extra='')=>'<path d="'+path+'" fill="none" stroke="'+col+'" stroke-width="'+width+'" '+extra+'/>';
const label=(text,y,style='',cl='')=>'<text class="'+cl+'" y="'+y+'" style="'+style+'">'+text+'</text>';
const diamond=(r,color,fill)=>'<path d="M0 -'+r+'L'+r+' 0L0 '+r+'L-'+r+' 0Z" stroke="'+color+'" stroke-width="1.5" fill="'+fill+'"/>';
function paint(){
 const s=systems[id];
 let v='<defs>';
 for(const [i,col] of [...colors,cyan,'#fff1cc'].entries())v+='<radialGradient id="halo'+i+'"><stop stop-color="'+col+'" stop-opacity=".85"/><stop offset=".3" stop-color="'+col+'" stop-opacity=".3"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></radialGradient>';
 v+='</defs>';
 const sectors=['M43 254L105 64L303 41L471 127L458 282L350 444L144 462L35 345Z','M957 254L895 64L697 41L529 127L542 282L650 444L856 462L965 345Z','M178 530L372 465L500 450L628 465L822 530L779 716L515 773L249 736Z'];
 for(let h=0;h<3;h++){
 const col=colors[h];
 v+='<path d="'+sectors[h]+'" fill="'+col+'0c" stroke="'+col+'49" stroke-width="1.1" stroke-dasharray="2 4"/>';
 }
 let grid=[84,177,282,392,493].map(r=>circle(r,'#dce8ff23',.9,'none',r===392?'':'stroke-dasharray="2 4"')).join('');
 for(let j=0;j<120;j++){
 const a=j*3;
 grid+=line('M0 -392v'+(j%10===0?14:j%5===0?9:4),'#d4e1f949',1,'transform="rotate('+a+')"');
 if(j%10===0)grid+=line('M0 -46V-570','#dce8ff1d',.8,'transform="rotate('+a+')"');
 }
 v+=at(500,384,grid);
 for(const [a,b] of edges){
 const open=isOpen(a.id),lib=secured.has(b.id),high=b.id===id||a.id===id;
 const path='M'+a.x+' '+a.y+'L'+b.x+' '+b.y;
 const col=lib?cyan:open?'#ffe5ac':colors[b.h];
 v+=line(path,'#02091983',5);
 v+=line(path,col+(high||open?'fb':'ab'),open?1.8:1.4,!open?'stroke-dasharray="5 6"':'');
 if(high||open)v+=line(path,open?'#fffdea':col,2.8,'class="flow" stroke-dasharray="4 28"');
 if(open){
 const head=at((a.x+b.x)/2,(a.y+b.y)/2,'<path d="M-6 -6L3 0L-6 6L7 0Z" fill="'+col+'" transform="rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')"/>');
 v+=head;
 }
 }
 const hpos=[[190,427],[810,427],[500,618]];
 for(let h=0;h<3;h++){
 const n=systems.filter(q=>q.h===h&&secured.has(q.id)).length,col=n===6?cyan:colors[h];
 v+=at(...hpos[h],at(0,-21,symbol(h))+label(names[h].toUpperCase(),10,'fill:'+col)+label(n+' / 6 LIBERATED',30,'fill:#c5cedf','minor'),'class="house" style="color:'+col+'"');
 }
 v+=at(500,384,circle(80,'none',0,'url(#halo4)')+circle(28,'#ffe1a3',1)+circle(35,'#ffe1a389',1,'none','stroke-dasharray="3 6"')+'<path fill="#fff8dd" d="M0 -43L5 -6L31 0L5 6L0 43L-5 6L-31 0L-5 -6Z"/>'+label('ICARUS PRIME',57,'font:600 12px Georgia;letter-spacing:2.4px;fill:#ffe9b5'));
 for(const n of systems){
 const sel=id===n.id,lib=secured.has(n.id),ready=can(n),cap=n.k===5;
 const col=lib?cyan:colors[n.h],r=cap?17:ready||lib?12:9;
 let t=circle(sel?58:cap?47:ready?38:26,'none',0,'url(#halo'+(lib?3:n.h)+')');
 if(ready&&board.points[n.id]){
    const pct=board.points[n.id]/R.threshold(board,n);
    t+=circle(r+12,cyan,2.4,'none','transform="rotate(-90)" pathLength="100" stroke-dasharray="'+(pct*100)+' 100"');
 }
 if(ready)t+=diamond(r+8,'#ffe8b7','none');
 if(cap)t+=circle(24,col,1,'none','stroke-dasharray="2 3"')+diamond(29,col,'none');
 if(lib)t+=circle(r+6,col);
 t+=circle(r,col,1.8,'#071327');
 if(cap)t+='<g style="color:'+col+'">'+symbol(n.h)+'</g>';
 else if(lib)t+=line('M-6 0L-1 5L6 -5',col,2.5);
 else t+=circle(ready?6:4,'none',0,col)+circle(ready?3:1.8,'none',0,'#fffae9');
 if(sel)t+='<g class="orbit">'+circle(r+16,'#fff0c6',2,'none','stroke-dasharray="22 '+(Math.PI*(r+16)/2-22)+'"')+'</g>'+circle(r+21,'#ffecc666');
 t+=label(n.name,sel?r+41:cap?50:ready||lib?38:30,sel?'fill:#fff2c8':'',cap?'cap':'');
 t+=circle(28,'transparent',1,'transparent','class="hover"')+'<rect x="-55" y="16" width="110" height="34" fill="transparent"/>';
 v+=at(n.x,n.y,t,'class="star '+(sel?'sel':'')+'" data-star="'+n.id+'" role="button" tabindex="0" aria-label="'+n.name+', '+(ready?'available':lib?'liberated':'locked')+'" aria-pressed="'+sel+'"');
 }
 $('plot').innerHTML=v;
 $('front').textContent=numeral(secured.size)+' / 18';
 $('jump').innerHTML='<option value="">Find system…</option>';
 names.forEach((name,h)=>{
 const group=document.createElement('optgroup');group.label=name;
 systems.filter(q=>q.h===h).forEach(q=>group.append(new Option((can(q)?'◇ ':secured.has(q.id)?'✓ ':'')+q.name,q.id)));
 $('jump').append(group)
 });
 $('next').disabled=secured.size===18;
}

// Render one high-resolution survey plate per destination. Orbits use the system seed.
const orbits=$('space').getContext('2d'),surfaces=new Map();
let detail=0,site=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function globe(s,i){
 const key=s.id*3+i;
 if(surfaces.has(key))return surfaces.get(key);
 if(surfaces.size>=6)surfaces.delete(surfaces.keys().next().value);
 const tile=document.createElement('canvas');tile.width=tile.height=600;
 const c=tile.getContext('2d'),im=c.createImageData(600,600),data=im.data;
 const colors=[[132,198,235],[216,131,78],[138,219,194],[202,168,236],[236,205,151],[232,107,82]];
 const tint=colors[(s.id+2*i)%6],bands=i===2,offset=52+key*4;
 for(let y=0,k=0;y<600;y++)for(let x=0;x<600;x++,k+=4){
    const a=(x-300)/299,b=(y-300)/299,q=1-a*a-b*b;
    if(q<=0)continue;
    const z=Math.sqrt(q),u=offset+(a+.22*b)*3-z*1.6,v=40+(b-.22*a)*4+z*1.8;
    const f=texture(u,v),m=texture(3*u+f,3*v-f),h=texture(2*u,4*v+f*2.4);
    const light=Math.max(0,-.81*a-.48*b+.27*z),rim=Math.exp(-z*8);
    const vapor=Math.max(0,h-.52)*3,land=f>.475&&f+.12*m>.53;
    const height=bands ? .58+.16*cos(24*v+f*14)+.2*sin(8*v+5*m)+.13*sin(86*v+9*f):
        (land ? .6:.20)+m*.49+(noise(x*.46,y*.46)-.5)*.12;
    const ice=clamp((Math.abs(b-.12*a)+.22*m-.88)*8,0,1);
    const lights=!bands&&land&&f<.52&&m>.56&&noise(x*.26,y*.3)>.7;
    for(let j=0;j<3;j++){
        const base=land||bands?tint[j]:[19,76,132][j];
        const surface=base*height+170*vapor+ice*105;
        data[k+j]=[5,10,19][j]+surface*(light+.025)+rim*(.21+1.4*light)*[140,208,255][j]+(lights?[246,159,77][j]*(1-light):0);
    }
    data[k+3]=255;
 }
 c.putImageData(im,0,0);surfaces.set(key,tile);return tile;
}
function planet(c,s,i,x,y,r){
 c.save();c.translate(x,y);
 glow(c,0,0,r*1.32,'#559add99');
 const rings=back=>{
    c.save();c.rotate(-.31);c.scale(1,.23);
    for(let q=0;q<100;q++){
        c.beginPath();c.arc(0,0,r*(1.25+q*.008),back?Math.PI:0,back?TAU:Math.PI);
        c.strokeStyle=q%2?'#dec293':'#e8f3ff';c.lineWidth=.011*r;
        c.globalAlpha=(q>58&&q<66 ? .025:.33+.21*sin(q*4))*(.72+.24*cos(q*.27));c.stroke();
    }
    c.restore();
 };
 if(i===2)rings(true);
 c.drawImage(globe(s,i),-r,-r,r*2,r*2);
 if(i===2)rings(false);
 c.restore()
}
function primary(c,h){
 const tint=colors[h];
 c.save();c.translate(500,393);
 c.globalCompositeOperation='lighter';
 glow(c,0,0,215,tint+'55');glow(c,0,0,114,tint+'c0');
 c.strokeStyle=tint;c.lineWidth=.7;
 for(let j=0;j<26;j++){
    c.rotate(2.4+random()*.3);
    const length=8+random()**3*30,arc=6+random()*15;
    c.globalAlpha=.12;
    for(let strand=0;strand<9;strand++){
        const crest=-50-length*(.8+random()*.37);
        c.beginPath();c.moveTo(-arc*.7,-48);
        c.bezierCurveTo(-arc,crest-5,arc+random()*7,crest+2,arc*.5,-47);c.stroke();
    }
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 const grad=c.createRadialGradient(-7,-4,1,0,0,54);
 grad.addColorStop(0,'#fffdf0');grad.addColorStop(.55,'#ffefc8');grad.addColorStop(.94,tint);grad.addColorStop(1,'#fffbdc');
 c.fillStyle=grad;c.beginPath();c.arc(0,0,52,0,TAU);c.fill();
 for(let y=-52;y<52;y+=.75)for(let x=-52;x<52;x+=.75){
    const q=1-(x*x+y*y)/2704;
    if(q<=0)continue;
    const z=12*Math.sqrt(q),n=texture(x*.14+z,y*.13);
    c.globalAlpha=clamp((n-.4)*1.4+random()*.24,0,.65);
    c.fillStyle=n>.58?tint:'#ffffef';c.fillRect(x,y,.86,.86);
 }
 c.globalCompositeOperation='lighter';c.globalAlpha=1;glow(c,0,0,96,tint+'5a');
 c.restore();
}
function sceneBase(s){
 const c=orbits;c.setTransform(1.6,0,0,1.6,0,0);c.clearRect(0,0,1000,800);
 seed=991+s.id*37;
 stars(c,1000,800,4600);
 glow(c,400,410,530,colors[s.h]+'27');
 if(detail===2){
    planet(c,s,site,500,391,226);
    const m=site===2?0:2;
    c.drawImage(globe(s,m),112,177,76,76);return;
 }
 c.save();c.translate(500,393);c.rotate(-.23);c.scale(1,.68);
 for(const r of [181,306,425]){
    c.strokeStyle='#b2d6f468';c.lineWidth=1.4;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
 }
 for(let j=0;j<1250;j++){
    const a=random()*TAU,r=237+(random()-.5)*36;
    c.fillStyle=j%2?'#bfa98b70':'#c2ecff66';c.fillRect(r*cos(a),r*sin(a),1+random()*2,2);
 }
 c.restore();primary(c,s.h)
}
function survey(s){
 const c=orbits;
 sceneBase(s);
 const sat=(x,y,angle)=>at(x,y,'<g transform="rotate('+angle+')">'+
    '<path d="M-21 -5H-7V5H-21ZM21 -5H7V5H21Z" fill="#425678" stroke="#b3e9fd"/>'+
    diamond(8,'#ffcd83','#344860')+line('M0 -12V12M-13 -5V5M13 -5V5','#ede4d6')+'</g>');
 const caption=detail===2?s.name+' '+['I','II','III'][site]:s.name+' system';
 let v=at(500,68,label(caption,0,'font:34px Georgia;fill:#ffe7b2')+label(detail===1?'CHOOSE AN ORBIT':'DEPLOYMENT SURVEY',35,'','sub-label'));

 if(detail===1){
    const turn=.08*sin(s.id*2);
    for(let i=0;i<3;i++){
        const angle=[-2.13,2.52,-.32][i]+turn;
        const r=[181,306,425][i],x=r*cos(angle),y=.68*r*sin(angle);
        const X=500+x*cos(.23)+y*sin(.23),Y=393+y*cos(.23)-x*sin(.23),size=[43,59,53][i];

        planet(c,s,i,X,Y,size);
        if(i!==0)c.drawImage(globe(s,(i+1)%3),X-size*1.6,Y-size*1.22,24,24);
        const selected=site===i;
        const dx=i===0?-168:i===2?Math.min(0,790-X):0,dy=i===0?-12:size+47;
        const stat=i===1?'VOLLEYS +20%':'HULL '+Math.round(100*R.missions[i].hp)+'%';
        v+=at(X,Y,circle(size+12,selected?'#ffde96':'#94afc18f',selected?2:1,'transparent','class="hover" stroke-dasharray="5 6"')+
          at(dx,dy,label(['I','II','III'][i]+' · '+R.missions[i].name,0,'','body-label')+
            label(stat,32,'','sub-label')+
            '<rect x="-122" y="-29" width="244" height="78" fill="transparent"/>'),
          'data-star="'+i+'" class="star" role="button" tabindex="0" aria-label="'+R.missions[i].name+'"');
    }
    // Rotate the satellites in the same inclined plane as the orbital tracks.
    const relay=(r,a,period)=>'<g transform="rotate('+a+')">'+
        (reduced?'':'<animateTransform attributeName="transform" type="rotate" from="'+a+'" to="'+(360+a)+'" dur="'+period+'s" repeatCount="indefinite"/>')+
        '<g transform="translate('+r+',0) scale(.84,1.15)">'+sat(0,0,12)+'</g></g>';
    v='<g pointer-events="none" transform="translate(500 393) rotate(-13.178) scale(1 .68)">'+relay(364,86,105)+relay(266,251,70)+'</g>'+v;
    v+=at(500,393,label('PRIMARY',93,'','sub-label'));
 }else{
    const theta=(s.id+site)*.28;
    const centerX=500+sin(theta)*75,centerY=355-60*cos(theta);
    v+=at(500,391,circle(258,'#a9daf456',1,'none','stroke-dasharray="3 7"')+circle(281,'#bde4ff38')+
        '<g class="station">'+sat(0,-258,8)+sat(0,258,8)+'</g>');
    v+=at(centerX,centerY,circle(22,'#93fff0',1.6,'#10373d66')+diamond(11,'#9afff4','#081929'));
    v+=line('M'+centerX+' '+centerY+'L710 223H896','#80f8de',1.4)+at(807,203,label('ENTRY VECTOR',0,'fill:#a1ffef','sub-label'));
    v+=line('M411 474L279 585H106','#ff9982',1.3)+at(411,474,diamond(10,'#ff9579','#371419'))+at(204,618,label('ENEMY FLEET',0,'fill:#ffb28a','sub-label'));
    v+=at(500,729,label(s.boss,0,'fill:#ffe4bb','body-label'));
 }
 $('plot').innerHTML=v;
}

function brief(){
 const s=systems[id],done=secured.has(id),ready=can(s),cap=s.capital,prev=s.parents,opened=prev.filter(isOpen);
 const routes=children(s),goal=R.threshold(board,s),amount=board.points[id],progress=Math.floor(100*amount/goal);
 const col=done?cyan:colors[s.h],m=R.missions[site];
 $('root').style.setProperty('--house',col);
 $('coord').textContent='SYS '+numeral(id+1)+'  /  '+(cap?'FACTION CAPITAL':s.k===0?'OUTER FRONT':s.k<3?'TRANSIT SYSTEM':'DEFENSE LINE');
 $('faction').innerHTML='<svg viewBox="-17 -17 34 34">'+symbol(s.h)+'</svg>'+names[s.h];
 $('system').textContent=s.name+(detail===2?' '+['I','II','III'][site]:'');
 $('brief').textContent=done?(secured.size===18?'All 18 systems are free. The coalition holds every route.':cap?'The flagship has fallen. Liberate the remaining outposts or join another front.':'The fleet holds this system. Follow a lit route to the next front.'):
 !ready?'Cut off from the fleet. Liberate '+prev.map(i=>systems[i].name).join(' or ')+' to open a jump route.':
 detail?m.name+' · '+m.desc+(board.solo||!site?'':' Earn '+Math.round((m.bonus-1)*100)+'% more '+(cap?'siege damage.':'influence.')):
 cap?(opened.length===2?'Both supply lines are severed. Strike the flagship without orbital reinforcements.':'The flagship still has reinforcements. Take '+systems[prev.find(i=>!isOpen(i))].name+' to cut its last supply line.'):
 s.k===0?'Break the blockade to open two routes into '+names[s.h]+' territory.':
 s.k<3?'Escort the fleet through '+s.name+' to establish a foothold at '+routes[0].name+'.':
 secured.has(routes[0].id)?'Dismantle the last relay to secure the remaining outpost.':'Destroy the relay and sever a supply line to '+routes[0].name+'.';
 $('state').textContent=done?'Liberated':!ready?'Route locked':board.solo?'Solo campaign':cap?'Shared siege':'Community offensive';
 $('state').style.color=done?cyan:!ready?'#a0b3ce':'#f8d591';
 $('progress').textContent=!ready&&!done?'—':progress+'%';
 $('fill').style.width=progress+'%';
 $('figures').textContent=done?'Friendly fleet in control':!ready?'Awaiting a connected supply route':board.solo?'Defeat the flagship to liberate this system.':
 cap?(goal-amount)+' / '+goal+' shared defenses left':amount+' / '+goal+' influence';
 if(detail&&ready&&!board.solo){
    const tier=document.querySelector('#difficulty-grid input:checked')?.value;
    const name=tier?tier[0].toUpperCase()+tier.slice(1):ctrl.g.difficulty.name;
    const award=R.reward(name,site);
    $('figures').textContent+=' · '+name+' victory +'+Math.min(award,goal-amount);
 }
 const local=ctrl.history?.(board,systems[id]);
 if(local&&ready&&!done)$('figures').textContent+=' · '+local;
 const limit=R.mastery(board);
 $('mastery-title').textContent='Weapon mastery  ·  Lv '+limit.cap+' cap  ›';
 $('bank').textContent=ctrl.balance(board).toLocaleString()+' scrap banked  ›';
 const next=ctrl.technologies(board).find(t=>!t.ready);
 $('bank-goal').textContent=next?'Next tech · '+next.goal:'All tech available';
 $('mastery-next').textContent=limit.hint;
 $('scene').textContent=s.sky;
 const rule=document.createElement('span');rule.textContent=s.rule;$('scene').append(rule);
 $('boss').innerHTML=s.boss+'<span>'+(done?'Garrison defeated':cap?['Two supply lines · Full escort','One supply line · Reduced escort','Supply cut · No reinforcements'][opened.length]:['Solar Synod · Fast attack runs','Iron Sepulchre · Armored heavy ships','Veil Choir · Alternating volleys'][s.h])+'</span>';
 $('routeLabel').textContent=detail?'Mission profiles':'Jump routes';
 $('paths').replaceChildren();
 if(detail){
    R.missions.forEach((m,i)=>{
        const b=document.createElement('button');b.textContent=m.name;b.className=site===i?'active':'';
        b.onclick=()=>orbitSelect(i);$('paths').append(b);
    });
 }else for(const r of [...prev.map(n=>systems[n]),...routes]){
    const b=document.createElement('button');b.innerHTML='<b>'+(secured.has(r.id)?'✓':can(r)?'◇':'○')+'</b>'+r.name;b.onclick=()=>choose(r.id,true);$('paths').append(b)
 }
 const dest=done?(routes.find(can)||nextFront()):ready?null:systems[prev.find(i=>can(systems[i]))??prev[0]];
 $('action').textContent=ready?(detail===0?'Explore system  →':detail===1?'Survey '+m.name+' orbit  →':'Prepare flight  →'):dest?'View '+dest.name+'   →':'Open war log';
 $('action').onclick=()=>{
    if(!ready){if(dest)choose(dest.id,true);else journal();return}
    if(detail===2){ctrl.prepare(s,site);return}
    detail++;showDetail();
 };
 $('action').disabled=ctrl.busy;
 $('note').textContent=ctrl.busy?'Receiving dispatch…':ctrl.notice||ctrl.status();
 $('note').setAttribute('role','status');
 $('network').textContent=ctrl.status();
 if($('orb').dataset.sid!==String(id)){portrait(s);$('orb').dataset.sid=id}
}
function nextFront(){return systems.slice(id+1).concat(systems.slice(0,id+1)).find(can)}
function enter(key){
 if(detail===1){if(site===key){detail=2;showDetail()}else orbitSelect(key)}
 else if(detail===0){if(id===key){detail=1;showDetail()}else choose(key)}
}
function orbitSelect(key){site=key;showDetail()}
function showDetail(){
 $('space').hidden=!detail;$('sky').style.opacity=detail?'.23':'1';
 $('back').hidden=!detail;$('back').textContent=detail===1?'← Galaxy':'← System';
 root.querySelector('.key').hidden=!!detail;
 if(detail){
    survey(systems[id]);fit();
 }else paint();
 brief();
 if(innerWidth>850)root.querySelector('aside').scrollTop=0;
 else host.scrollTo({top:0});
}
function warmPlanets(){
 // Use idle frames while a pilot is reading the briefing. Never queue stale destinations.
 const request=++preloadId;
 if(!window.requestIdleCallback)return;
 let slot=0;
 function warm(){
    if(preloadId!==request||!ctrl.dialog.open||detail)return;
    globe(systems[id],slot++);
    if(slot<3)requestIdleCallback(warm);
 }
 requestIdleCallback(warm);
}
function choose(next,focus=false){
 const prior=detail;
 id=next;detail=0;site=0;
 showDetail();
 if(prior)fit(true);
 if(focus)centerOn(systems[id]);
 warmPlanets();
 $('news').hidden=true;
}
function sync(current,select,keep=false){
 board=current;
 secured.clear();systems.forEach(s=>{if(R.held(board,s))secured.add(s.id)});
 if(keep){
    if(!detail)paint();
    brief();
    if($('chronicle').open)journal();
    return;
 }
 if(!built){loadSky();built=true}
 choose(select??id);fit(true);
}
$('back').onclick=()=>{detail--;showDetail();if(!detail)fit(true)};
$('leave').onclick=()=>ctrl.close();
function masteryLog(){
 const limit=R.mastery(board);
 const ranks=$('ranks');ranks.replaceChildren();
 for(const gate of R.gates){
    const item=document.createElement('span');
    item.textContent='Lv '+gate.cap;
    item.title=gate.total+' systems · '+gate.capitals+' capitals';
    item.className=gate.cap===limit.cap?'current':gate.cap<limit.cap?'available':'';
    ranks.appendChild(item);
 }
 const duration=board.solo?'until you restart this solo campaign':'until the season ends';
 $('mastery-text').textContent=limit.total+' / 18 systems · '+limit.capitals+' / 3 capitals. '+limit.hint+
    '. Keep XP and Forge paths even after defeat. '+(ctrl.store?'Saved in this browser '+duration:'Session only. Browser storage unavailable')+'.';
 const progress=$('mastery-items');progress.replaceChildren();
 for(const m of ctrl.masteryRows(board)){
    const li=document.createElement('li'),name=document.createElement('div'),rank=document.createElement('b');
    const bar=document.createElement('progress'),xp=document.createElement('span');
    name.textContent=m.name+(m.path?' · '+m.path:'');
    rank.textContent='Lv '+m.level;
    xp.textContent=m.remaining?m.remaining.toLocaleString()+' XP to next':'At cap';
    bar.title=Math.floor(m.xp).toLocaleString()+' total XP';
    bar.value=m.progress;bar.setAttribute('aria-label',m.name+' • '+bar.title);
    li.append(name,rank,bar,xp);progress.append(li);
 }
 if(!progress.children.length)progress.textContent='Fire at enemies to train your ship and orb weapons.';
}
function economyLog(){
 $('bank-title').textContent='Solar Scrap · '+ctrl.balance(board).toLocaleString()+' banked';
 $('economy-text').textContent='Keep all new scrap on victory and half on defeat. Your bank is safe. Liberate territory to buy gear in the hangar. '+
    (board.solo?'Restarting this map':'Each new season')+' resets gear and the bank to 60 scrap. Paint and medals stay with you.';
 const list=$('technology');
 list.replaceChildren();
 for(const tech of ctrl.technologies(board)){
    const row=document.createElement('li'),goal=document.createElement('b');
    goal.textContent=(tech.ready?'✓ ':'◇ ')+tech.goal;
    if(tech.ready)row.className='ready';
    row.append(goal,tech.name);list.append(row);
 }
}
$('bank-link').onclick=()=>{journal();$('bank-title').scrollIntoView({block:'start'})};
$('mastery-link').onclick=()=>{journal();$('ranks').scrollIntoView({block:'nearest'})};
function journal(){
 const d=$('chronicle'),fmt=ms=>new Date(ms).toLocaleDateString(undefined,{month:'short',day:'numeric'});
 $('summary').textContent=board.solo?'Solo map • Each victory secures a system. This campaign is separate from the hosted war.':
    'Season '+board.season+' ends '+fmt(R.ends(board))+'. '+names[R.weekly(Date.now())]+' is on the offensive. At midnight UTC, the most advanced unliberated front in its territory loses up to 20 progress. Captured systems stay secure this season.';
 masteryLog();
 economyLog();
 const earned=ctrl.medals();
 $('ribbons').replaceChildren();
 for(const [name,how] of [['First Light','Win a sortie'],['Starbreaker','Defeat a capital flagship'],['Trinity','Win on all three fronts']]){
    const row=document.createElement('div');
    row.textContent=(earned.includes(name)?'✦ ':'◇ ')+name+' · '+how;
    if(!earned.includes(name))row.style.color='#a3b2c9';
    $('ribbons').append(row);
 }
 const list=$('history');list.replaceChildren();
 for(const entry of board.history){
    const li=document.createElement('li');li.textContent=fmt(entry.at)+'  ·  '+entry.text;list.append(li);
 }
 if(!list.children.length)list.textContent='No battles recorded yet.';
 $('renew').hidden=!board.solo||!R.complete(board);
 $('renew').onclick=()=>{d.close();ctrl.renew()};
 if(!d.open)d.showModal();
}
$('journal').onclick=journal;
$('dismiss').onclick=()=>$('chronicle').close();

const map=$('map'),world=$('world');
let scale=1,ox=0,oy=0,base=1;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function apply(){
 const w=map.clientWidth,h=map.clientHeight;
 ox=clamp(ox,Math.min(w-1005*scale,w/2-500*scale),Math.max(5*scale,w/2-500*scale));
 oy=clamp(oy,Math.min(h-843*scale,h/2-400*scale),Math.max(53-40*scale,h/2-400*scale));
 world.style.transform='translate('+ox+'px,'+oy+'px) scale('+scale+')';
}
function centerOn(s){ox=map.clientWidth/2-scale*s.x;oy=map.clientHeight/2-scale*s.y;apply()}
function fit(start=false){
 if(!map.clientWidth||!map.clientHeight)return;
 base=Math.min((map.clientWidth-8)/1000,(map.clientHeight-64)/800);
 scale=!detail&&start&&map.clientWidth<660?Math.max(.83,base):base;
 centerOn(start&&scale>base?systems[id]:{x:500,y:400});
}
function zoom(f,x=map.clientWidth/2,y=map.clientHeight/2){
 const ns=clamp(scale*f,base,Math.max(base*2.6,1.55));
 ox=x-(x-ox)*ns/scale;oy=y-(y-oy)*ns/scale;scale=ns;apply()
}
$('plus').onclick=()=>zoom(1.25);$('minus').onclick=()=>zoom(.8);$('fit').onclick=()=>fit();
$('next').onclick=()=>{const n=nextFront();if(n)choose(n.id,true)};
$('jump').onchange=e=>{if(e.target.value!=='')choose(+e.target.value,true)};
map.addEventListener('wheel',e=>{
 if(e.target.closest('select,button'))return;e.preventDefault();const box=map.getBoundingClientRect();
 zoom(Math.exp(-e.deltaY*.0015),e.clientX-box.left,e.clientY-box.top);
},{passive:false});
const fingers=new Map();
let startX,startY,hit,drag=false;
const separation=()=>{let [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
map.onpointerdown=e=>{
 if(e.target.closest('button,select')||e.button!==0)return;
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(fingers.size===1){drag=false;startX=e.clientX;startY=e.clientY;hit=e.target.closest('[data-star]')?.dataset.star}
 else drag=true;
 map.setPointerCapture(e.pointerId);
};
map.onpointermove=e=>{
 const last=fingers.get(e.pointerId);if(!last)return;
 const dist=fingers.size===2?separation():0;
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(Math.hypot(e.clientX-startX,e.clientY-startY)>5)drag=true;
 if(!drag)return;map.classList.add('moving');
 if(dist>0){
 const [a,b]=[...fingers.values()],box=map.getBoundingClientRect();
 zoom(separation()/dist,(a.x+b.x)/2-box.left,(a.y+b.y)/2-box.top)
 }else{
 ox+=e.clientX-last.x;oy+=e.clientY-last.y;apply()
 }
};
map.onpointerup=e=>{
 if(!fingers.delete(e.pointerId))return;
 if(!drag&&hit!==undefined)enter(+hit);
 if(!fingers.size)map.classList.remove('moving')
};
map.onpointercancel=()=>{fingers.clear();drag=false;map.classList.remove('moving')};
map.onkeydown=e=>{
 const n=e.target.closest('[data-star]');
 if(n&&['Enter',' '].includes(e.key)){e.preventDefault();enter(+n.dataset.star);$('plot').querySelector('[data-star="'+(detail?site:id)+'"]')?.focus({preventScroll:true})}
};
map.onfocusin=e=>{const n=e.target.closest('[data-star]');if(n&&!detail&&!fingers.size&&scale>base)centerOn(systems[+n.dataset.star])};
let lastW=0,lastH=0;
new ResizeObserver(()=>{if(lastW!==map.clientWidth||lastH!==map.clientHeight){lastW=map.clientWidth;lastH=map.clientHeight;fit(true)}}).observe(map);
return {sync};
};
})();
