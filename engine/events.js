// Independent encounter deck. All paths are in viewport coordinates so resizing is safe.
(() => {
const deck = {
    flare: ['Solar flare', 'Dodge plasma • Weapons & shields at risk', '#ffb264'],
    hulk: ['Silent cathedral', 'Shelter behind the wreck from breakable shots', '#98d4ff'],
    meteor: ['Meteor shower', 'Avoid the amber tracks', '#ffae60'],
    rescue: ['Distress beacon', 'Hold near the pod to repair and score', '#76ffcf'],
    rivals: ['Rogue squadron', 'Raiders are engaging the formation', '#70eee0'],
    gravity: ['Stellar collapse', 'Thrust away from the singularity', '#bea1ff'],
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

// Visuals have their own stable noise. Looking at an event never consumes an encounter roll.
const {sin,cos,PI}=Math,frac=x=>x-Math.floor(x),jitter=i=>frac(sin(i*57.41+815)*43758.545);
const atlas=typeof Image==='function'?new Image():null;
if(atlas){
    atlas.src='engine/event-light.png';
    atlas.decode?.().catch(()=>{}); // Basic silhouettes and warnings work without the texture.
}
const ready=()=>atlas?.complete&&atlas.naturalWidth===960&&atlas.naturalHeight===1632;
function ramp(c,x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
}
function bloom(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fffbed');g.addColorStop(.07,col);g.addColorStop(.23,col+'7d');
    g.addColorStop(.57,col+'23');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function glint(c,x,y,w,col){
    c.save();c.translate(x,y);c.scale(1,.05);
    bloom(c,0,0,w,col);c.restore();
}
function cloud(c,x,y,r,angle,aspect=1){
    c.save();c.translate(x,y);c.rotate(angle);
    if(ready())c.drawImage(atlas,672,800,288,224,-r,-r*aspect,r*2,2*r*aspect);
    else glow(c,0,0,r,'#ffc689');
    c.restore();
}
function metal(c,y,h,gold=false){
    return gold?ramp(c,0,y,0,y+h,'#5a3729','#ffdfa1','#9c673c','#453132','#cb9458'):
        ramp(c,0,y,0,y+h,'#43566b','#dfedf0','#8b9ba5','#485871','#252e42','#0a0d19','#617187');
}
function spark(c,x,y,u,v,w,color){
    line(c,x,y,u,v,ramp(c,x,y,u,v,color+'00',color+'99','#fff4cf'),w);
}

const transit=2.42,jamDuration=1.3;
const advanceFront=u=>u*(.65+.35*u);
function solarGeometry(w,h){
    const diameter=Math.min(560,Math.max(310,w*.95),h*1.72);
    return {scale:diameter/960,limb:Math.min(diameter*.235,h*.188)};
}
// Field lines share moving footpoints. Plasma rises along separate strands,
// spreads near the apex, then drains toward the other end of the loop.
function flare(c,e,w,h,p){
    const fade=clamp((e.t+2)*.72)*clamp(7-e.t);
    if(!fade)return;
    const {scale,limb}=solarGeometry(w,h);
    const burst=Math.exp(-((p-.82)**2)*1.9)+.67*Math.exp(-((p-4.05)**2)*1.12);
    c.translate(w*e.anchor,limb);
    c.scale(scale*e.side,scale);
    c.globalAlpha=fade;
    glow(c,0,0,661,'#ff441a6b');
    c.globalAlpha=fade*.9;
    if(ready())c.drawImage(atlas,0,0,960,320,-480,-227,960,320);
    else{
        c.fillStyle=ramp(c,0,-227,0,0,'#ec3222','#fc8a17','#ffe5a3');
        c.beginPath();c.arc(0,-475,475,0,tau);c.fill();
    }
    c.globalCompositeOperation='lighter';
    const surface=x=>Math.sqrt(475*475-x*x)-475;
    for(let j=0;j<4;j++){
        const center=[-236,156,2,272][j],span=[67,102,122,48][j];
        const rise=[98,160,212,91][j]*(.84+.14*sin(1.6*p+j)+.32*burst);
        const shear=sin(.55*p+j*4)*56+(j-2)*18;
        // Tilt each field into the local tangent, keeping both ends
        // anchored even as the wind lifts and shears the corona.
        const footA=surface(center-span),footB=surface(center+span);
        c.save();c.translate(center,(footA+footB)/2);
        c.transform(span/110,(footB-footA)/220,shear/166,rise/166,0,0);
        if(ready()){
            c.globalAlpha=fade*(.71+.16*sin(p*1.6+j)+.11*burst);
            c.drawImage(atlas,j%2*480,1024+Math.floor(j/2)*304,480,304,-240,-54,480,304);
        }
        // Trace bright, moving knots on top of the optically thin field.
        for(let i=0;i<30;i++){
            const seed=i+71*j,u=frac(.3*p+jitter(seed));
            const arc=sin(PI*u),angle=15*u+i%7*1.45+j*.9;
            const x=-110*cos(PI*u)+arc*(13*sin(angle)+27*sin(6*u+j));
            const y=arc*(155+26*sin(i%7*1.45+j*.9)+10*cos(angle))-10;
            c.globalAlpha=fade*clamp(y/24)*(.28+.17*sin(angle));
            c.fillStyle='#ffbc67';c.fillRect(x,y,2,3);
            if(i%5===0){c.globalAlpha*=.48;cloud(c,x,y,21+11*arc,u*PI)}
        }
        c.restore();
        for(const s of [-1,1]){
            const x=center+s*span,y=surface(x);
            c.globalAlpha=fade*.66;bloom(c,x,y,89+burst*43,'#ff5f17');
        }
    }
    c.globalAlpha=fade*(.55+.38*burst);
    bloom(c,-68,-9,150+burst*124,'#ff6225');glint(c,-68,-9,230+burst*162,'#ffb24b');
    // Diffuse wind is harmless. Only the bright advancing fronts interrupt systems.
    const depth=h*.72/scale;
    for(let i=0;i<92;i++){
        const f=frac(p*(.2+jitter(i)*.19)+jitter(i+93));
        const x=(jitter(i+91)-.5)*660,dx=x*.7+43*sin(i*134+p);
        const u=x+dx*f,y=surface(x)+depth*f*f;
        c.globalAlpha=fade*(1-f)**2*(.32+burst*.48);
        if(i%6===0){c.globalAlpha*=.18;cloud(c,u,y,73+90*f,.2*cos(i+p),1.7)}
        else spark(c,u-dx*.015,y-7-28*f,u,y,1.2+2*jitter(i+12),'#ff8c34');
    }
}

// The diffuse tail has no collision. The bright bowed front is the live shell.
function ejection(c,e,a,phase,reduced){
    const age=e.t-a.at;
    if(age< -1.65||age>=transit)return;
    const u=clamp(age/transit),f=advanceFront(u);
    const {x,y,r,sag,band}=e.front(a,f);
    const end=e.front(a,1),spin=a.sign*e.side;
    const alpha=clamp((age+1.65)*3);
    c.save();
    // Flanks of the expanding bow trace straight lines to the exit.
    c.globalAlpha=alpha*clamp((1-u)*5);
    c.beginPath();c.moveTo(x-r,y-sag);c.lineTo(x+r,y-sag);
    c.lineTo(end.x+end.r,end.y-end.sag);c.lineTo(end.x-end.r,end.y-end.sag);
    c.closePath();c.fillStyle='#ff89320c';c.fill();
    c.setLineDash([4,9]);c.lineDashOffset=-phase*23;
    for(const s of [-1,1]){
        line(c,x+s*r,y-sag,end.x+s*end.r,end.y-end.sag,'#100c19aa',2.6);
        line(c,x+s*r,y-sag,end.x+s*end.r,end.y-end.sag,age<0?'#ffda97d9':'#ffb058ad',1);
    }
    c.setLineDash([]);
    if(age<0){
        c.globalCompositeOperation='lighter';
        bloom(c,x,y,42+46*clamp(1+age),'#ff6c13');
        glint(c,x,y,80,'#ffc261');
        c.restore();return;
    }
    c.translate(x,y);
    const tail=Math.min(166,r*1.85)*(reduced?.78:1);
    const bow=t=>-sag*t*t;
    const seed=a.sign*43;
    c.lineJoin=c.lineCap='round';
    const rim=()=>{
        c.beginPath();c.moveTo(-r,-sag);
        c.quadraticCurveTo(0,sag,r,-sag);
    };
    // Cooler, translucent interior behind the hotter compressed leading plasma.
    rim();c.lineTo(r,-tail);c.lineTo(-r,-tail);c.closePath();
    c.fillStyle=ramp(c,0,0,0,-tail,'#ff983473','#f3321525','#80245300');
    c.fill();
    c.globalCompositeOperation='lighter';
    for(let i=0;i<24;i++){
        const t=2*jitter(i+6)-1,travel=frac(.28*phase+jitter(i+47));
        const z=(1-travel)*tail*(.4+.6*jitter(i+62));
        const px=t*r*(.56+.46*travel)+spin*.14*z;
        c.globalAlpha=.23*travel;
        cloud(c,px,bow(t)-z,band*(1+jitter(i+8)*2),t+phase*.38,.76);
    }
    // Lift fragments of the parent star's flux tubes off the limb, with the
    // knots on the advancing edge and the cooler arches trailing behind.
    if(ready())for(let i=0;i<7;i++){
        const center=(i-3)*.226,roll=phase*2.9+seed+i*5.4;
        const span=r*(.24+.12*jitter(i+19)),height=tail*(.26+.49*jitter(i+14)+.1*sin(roll));
        c.save();c.translate(center*r,bow(center));
        c.transform(span/110,-.92*center*span/110,(r*.18*cos(roll)+center*r*.23)/166,-height/166,0,0);
        c.globalAlpha=.47+.2*cos(roll);
        c.drawImage(atlas,i%2*480,1024+Math.floor(i%4/2)*304,480,304,-240,-54,480,304);
        c.restore();
    }
    // Magnetic loops stretch out of the trailing cavity and fold into the rim.
    for(let i=0;i<42;i++){
        const t=jitter(seed+i)*1.84-.92,wave=sin(phase*2.7+i*4);
        const b=Math.max(-1,Math.min(1,t+spin*(.16+.24*jitter(27+i))));
        const depth=tail*(.12+.77*jitter(i+37))*(.89+.1*wave);
        c.globalAlpha=.04+.08*jitter(i+11);
        c.lineWidth=.44+1.55*jitter(i+61);
        c.strokeStyle=i%4?'#ff6324':'#ffcb55';
        c.beginPath();c.moveTo(r*t,bow(t));
        c.bezierCurveTo(r*(t+.12*wave),bow(t)-depth,r*(b+.19*spin),bow(b)-depth,r*b,bow(b));c.stroke();
    }
    c.globalAlpha=1;
    // Overlapping soft glows avoid solid outlines against dark space.
    for(let i=0;i<=34;i++){
        const t=i/17-1;
        c.globalAlpha=.4+.21*sin(i*3.2+phase*4);
        glow(c,r*t,bow(t),band*(2.3+.94*jitter(i)),'#ff430465');
    }
    c.globalAlpha=1;
    // Sheared, luminous strands ride the advancing contact surface.
    for(let j=0;j<14;j++){
        const offset=(jitter(j+5)-.5)*1.44;
        c.beginPath();
        for(let i=0;i<=42;i++){
            const t=i/21-1;
            const n=.12*sin(t*18+phase*3+j)+.09*sin(t*43-phase*6+j*.45)+.15*jitter(j*93+i);
            c.lineTo(t*r,bow(t)+band*(n+offset));
        }
        c.lineWidth=j%3?.72:1.38;
        c.strokeStyle=j%4?'#ff7927a0':'#fff3a9cf';c.stroke();
    }
    for(let i=0;i<48;i++){
        const t=2*jitter(i+seed+16)-1,age=frac(jitter(i+200)+phase*(.62+.51*jitter(i+36)));
        const depth=age*age*(band+tail*.57);
        const px=t*r+(spin*.32-t*.45)*depth,py=bow(t)-depth;
        c.globalAlpha=(1-age)*.88;
        line(c,px,py,px+.9*t,py+1+age*6,'#ffd688',.7+jitter(i)*1.15);
        if(i%6===0)bloom(c,t*r,bow(t),band*1.9,'#ffb435');
    }
    c.restore();
}
function staticArcs(c,u,r,time,reduced){
    if(!u||u.dead||!(u.solarJam>0))return;
    const f=u.solarJam/jamDuration,phase=reduced?0:time;
    c.save();c.translate(u.x,u.y);
    c.globalCompositeOperation='lighter';c.globalAlpha=clamp(f*4)*.92;
    for(let j=0;j<3;j++){
        const base=phase*2.4+j*tau/3;
        for(let i=0;i<=9;i++){
            const a=base+i*.14,d=r*(.84+.26*jitter(i+11*j+Math.floor(phase*14)*37));
            if(i===0){c.beginPath();c.moveTo(d*cos(a),d*sin(a))}
            else c.lineTo(d*cos(a),d*sin(a));
        }
        c.strokeStyle='#ff62085e';c.lineWidth=3.7;c.stroke();
        c.strokeStyle=j===1?'#99eaff':'#ffcf79';c.lineWidth=1.1;c.stroke();
        bloom(c,r*cos(base),r*sin(base),5,'#ff7823');
    }
    c.restore();
}

// Sample the sky only, before projectiles or hazards are painted. Radial
// magnification folds the moving star field around the photon ring.
let lens;
const collapseHeight=.32;
function collapse(c,e,w,h,p){
    const fade=clamp((e.t+2)*.82)*clamp(7-e.t);
    if(!fade)return;
    const strength=sin(PI*clamp(p/7)),x=w*e.anchor,y=h*collapseHeight;
    const r=Math.min(w*.093,h*.087,51)*(.84+.24*strength);
    const area=r*2.45,px=c.canvas.width/w,py=c.canvas.height/h;
    if(!e.g.sky?.reduced&&fade>0){
        if(!lens){
            lens=document.createElement('canvas');lens.width=lens.height=320;
        }
        const l=lens.getContext('2d');
        l.clearRect(0,0,320,320);
        l.drawImage(c.canvas,(x-area)*px,(y-area)*py,area*2*px,area*2*py,0,0,320,320);
        c.globalAlpha=fade;
        for(let i=8;i>=0;i--){
            const a=1.04+i*.1725,mag=1+.74*((2.45-a)/1.45)**2;
            c.save();c.beginPath();c.arc(x,y,r*a,0,tau);c.clip();
            c.translate(x,y);c.rotate((mag-1)*.56*e.side);
            c.drawImage(lens,-area*mag,-area*mag,2*area*mag,2*area*mag);c.restore();
        }
    }
    c.translate(x,y);c.rotate(e.side*(.31+.075*sin(.9*p)));c.scale(r,r);
    c.globalAlpha=fade;
    glow(c,0,0,4.52,'#883ed48f');
    if(ready())c.drawImage(atlas,0,320,960,480,-5,-2.5,10,5);
    else{
        c.fillStyle='#070510';c.beginPath();c.arc(0,0,.96,0,tau);c.fill();
        ring(c,0,0,.98,'#ebd8ff',.065);
    }
    c.globalCompositeOperation='lighter';
    // Stars on eccentric paths accelerate toward the center.
    for(let i=0;i<172;i++){
        const f=1-frac(p*(.14+jitter(i+80)*.14)+jitter(i));
        const d=1.04+f*f*4.28,a=i*2.39996+4.6/(d*.64)+p*.84;
        const yScale=i%3===0?.66:.196,offset=i%3===0?0:-Math.exp(-((d*cos(a))**2)*.5)*.84;
        const v=sin(a)*d*yScale+(sin(a)<0?offset:0);
        if(Math.hypot(d*cos(a),v)<1&&v<.035)continue;
        const len=.024+.23/d**2,b=a-len;
        c.globalAlpha=fade*(1-f)*(.34+.64*jitter(i+99));
        line(c,d*cos(b),v+(sin(b)-sin(a))*d*yScale,d*cos(a),v,i%3?'#c59dff':'#a7f0ff',.013+.022*jitter(i+8));
    }
    c.globalAlpha=fade*(.65+.21*sin(p*2));
    bloom(c,-1,.06,.77,'#83baff');glint(c,-1,.06,2.5,'#9ab3ff');
}


// Keep the bright nose inside the damage radius. Smoke and trailing sparks
// have no opaque edges that could be mistaken for another incoming rock.
function fragment(c,r,index,hot,rotation){
    c.save();c.rotate(rotation);
    if(ready()){
        c.drawImage(atlas,index%6*112,hot?912:800,112,112,-1.22*r,-1.22*r,2.44*r,2.44*r);
    }else{
        const points=[];
        for(let i=0;i<15;i++){
            const a=i*tau/15,l=r*(.77+.23*jitter(index+i));
            points.push([cos(a)*l,sin(a)*l]);
        }
        hull(c,points,ramp(c,-r,-r,r,r,'#fff1bf',hot?'#eb7826':'#736961','#151525'));
    }
    c.restore();
}
function trail(c,p,r,strength){
    c.save();
    const alpha=c.globalAlpha;
    for(let j=0;j<13;j++){
        const q=(j+frac(p*6))/13;
        c.globalAlpha=alpha*strength*(1-q)*.22;
        cloud(c,sin(p*5-j*.64)*8*q,-r*(.24+q*10),r*(.7+q*1.45),q+sin(j)*.22,1.6);
    }
    c.globalCompositeOperation='lighter';
    for(let i=0;i<24;i++){
        const f=frac(jitter(i+11)+p*(.48+jitter(i+22))),s=i%2?1:-1;
        const x=s*r*(.38+jitter(i)*.52+f*f*(jitter(44+i)*2-.65));
        const y=-f*r*(5+jitter(14+i)*7);
        c.globalAlpha=alpha*strength*(1-f)**1.3;
        spark(c,x+s*f*4,y-r*(.55+f),x,y,1.15,'#ff8024');
    }
    c.globalAlpha=alpha;
    for(let i=0;i<4;i++){
        const x=(i%2?1:-1)*r*.68;
        const len=r*(2.4+.96*sin(p*13+i*6)+i*1.3);
        c.fillStyle=ramp(c,0,0,0,-len,'#ffd279d9','#ff64154d','#cc2b0000');
        c.beginPath();c.moveTo(0,5);
        c.quadraticCurveTo(x*1.6,-r*.68,x*.58+sin(p*7+i)*4,-len);
        c.lineTo(x*.28,-r*.14);c.fill();
    }
    bloom(c,0,1,r*3.2,'#ff5317');c.restore();
}
function rock(c,r,index,hot,p){
    if(hot)trail(c,p,r,1);
    fragment(c,r,index,hot,index*3+p*1.47);
    c.save();c.globalCompositeOperation='lighter';
    if(hot){
        glow(c,0,r*.69,r*1.42,'#ff731ce6');
        c.beginPath();c.arc(0,0,r*.9,.2,PI-.2);
        c.lineWidth=1.55;c.strokeStyle='#ffb557ea';c.stroke();
        bloom(c,r*.18,r*.83,r*.79,'#ffae4b');
    }else{
        glow(c,-r*.63,-r*.48,r*.9,'#89d9f477');
        ring(c,0,0,r*1.04,'#a5dbfb98',.95,1.2);
    }
    c.restore();
}
function lane(c,x,shift,h,col,r,countdown){
    c.save();c.translate(x,0);
    c.transform(1,0,shift/h,1,0,0);
    // A dark keyline keeps the lane legible against a flare or dense red nebula.
    c.fillStyle=ramp(c,-r-4,0,r+4,0,'#0a070e00','#100b1a63','#110d183c','#100b1a63','#0a070e00');
    c.fillRect(-r-4,0,r*2+8,h);
    c.fillStyle=ramp(c,-r,0,r,0,col+'3c',col+'0d',col+'3c');
    c.fillRect(-r,0,2*r,h);
    for(const side of [-1,1]){
        line(c,r*side,0,r*side,h,'#03061477',3);
        line(c,r*side,0,r*side,h,col+'ab',1.1);
        for(let y=h*.22;y<h;y+=h/4)line(c,(r+4)*side,y,r*side,y+8,col+'d7',1.6);
    }
    c.setLineDash([5,10]);c.lineDashOffset=-countdown*45;
    line(c,0,0,0,h,'#1109148a',3);
    line(c,0,0,0,h,col+'ed',1.5);c.restore();
}
function meteor(c,e,w,h,p){
    e.paths.forEach((a,i)=>{
        const age=e.t-a.at;
        if(age< -1.45||age>2)return;
        if(age<1.5)lane(c,a.x*w,a.shift*w,h,'#ffb65c',14,clamp(1+age/1.45));
        if(age<0){
            const charge=clamp(1+age/1.45);
            c.save();c.translate(a.x*w,0);c.rotate(-Math.atan2(w*a.shift,h));
            bloom(c,0,0,19+charge*33,'#ff8b39');
            hull(c,[[-8,8],[0,18+charge*7],[8,8]],'#ffcf75');
            c.restore();return;
        }
        const [x,y]=e.point(a);
        c.save();c.translate(x,y);c.rotate(-Math.atan2(w*a.shift,h));
        rock(c,14,i,true,p+i);c.restore();
    });
}

// Twin articulated focusing vanes frame a plated, recessed emitter.
function cannon(c,age,duration,warning,x,h,col,r,p,mounted=false){
    if(age < -warning||age>duration)return;
    const charge=clamp(1+age/warning),fired=age>=0,fire=clamp(age/duration);
    if(!fired)lane(c,x,0,h,col,r,charge);
    c.save();c.translate(x,0);
    const y=(mounted?0:61+20*charge)-9*Math.exp(-fire*5)*sin(PI*fire);
    if(fired){
        const beam=ramp(c,-r,0,r,0,col+'c5',col,'#fff6dd',col,col+'c5');
        c.fillStyle=ramp(c,-r*3,0,3*r,0,col+'00',col+'66',col+'00');c.fillRect(-r*3,0,6*r,h);
        c.fillStyle=beam;c.fillRect(-r,0,r*2,h);
        c.fillStyle='#fffdf3';c.fillRect(-r*.32,0,r*.64,h);
        c.globalCompositeOperation='lighter';
        for(let i=0;i<24;i++){
            const f=frac(p*2+jitter(584+i)),s=i%2?1:-1;
            const u=s*(r+2+jitter(i)*10);
            spark(c,u,h*f-24,u-s*4,h*f,1.2,col);
        }
        c.globalCompositeOperation='source-over';
    }
    c.translate(0,y);
    if(mounted)c.scale(.67,.67);
    const brass=metal(c,-18,36,true),plate=metal(c,-24,47);
    for(const s of [-1,1]){
        c.save();c.scale(s,1);
        hull(c,[[2,-24],[37,-17],[29,1],[13,16],[2,20]],plate);
        for(let j=0;j<3;j++){
            const u=11+j*6;
            line(c,u,-16,u-9,10,'#111a2a',3);
            line(c,u,-16,u-9,10,j===0?col:'#dcc08a',1);
        }
        c.translate(4*charge,0);
        hull(c,[[14,-17],[26,-26],[23,5],[12,28],[11,8]],brass);
        hull(c,[[16,-7],[22,-18],[20,2],[14,18]],'#181c2b');
        line(c,14,17,18,-7,col,1.7);
        c.restore();
    }
    for(let i=0;i<3;i++)ring(c,0,0,16-i*3,i===1?brass:plate,3.1);
    c.fillStyle='#0a101c';c.beginPath();c.arc(0,0,9,0,tau);c.fill();
    for(let i=0;i<12;i++){
        const a=i*tau/12+p*.75;
        line(c,13*cos(a),13*sin(a),16*cos(a),16*sin(a),i<charge*12?col:'#282032',2);
    }
    ring(c,0,0,21,col,1.6,tau*charge);
    c.globalCompositeOperation='lighter';
    if(!fired)for(let i=0;i<22;i++){
        const k=frac(jitter(i)+p*.74),a=i*1.942+p*1.3;
        const d=8+46*(1-k)**2;
        c.globalAlpha=k;
        spark(c,cos(a)*(d+7),sin(a)*(d+7),cos(a)*d,sin(a)*d,1.3,col);
    }
    c.globalAlpha=1;
    bloom(c,0,2,14+charge*28,col);
    if(fired){
        bloom(c,0,13,49+8*sin(55*p),col);glint(c,0,16,85,col);
        ring(c,0,12,8+fire*64,col+'7e',1.3);
    }
    c.restore();
}

function pod(c,e,p){
    const [x,y]=e.pod,f=e.progress;
    c.translate(x,y);
    glow(c,0,0,71,'#3fe0c846');
    for(let i=0;i<2;i++){
        const q=frac(p*.67+i*.5);
        c.globalAlpha=1-q;ring(c,0,0,17+q*41,'#60fdda99',1.2);
    }
    c.globalAlpha=1;
    ring(c,0,0,58,'#061621a8',3);
    ring(c,0,0,58,'#88ffe1ce',1.3);
    for(let j=0;j<8;j++){
        c.rotate(PI/4);
        line(c,0,54,0,58,'#d6fff7',1.4);
        ring(c,0,0,58,'#b2ffef',2.4,.11);
    }
    ring(c,0,0,54,'#84ffe0',4,tau*f);
    c.rotate(sin(p*.96)*.16);
    const frame=ramp(c,-14,0,14,0,'#141e2e','#6c899b','#edf4e6','#7e919b','#13233a');
    for(const s of [-1,1]){
        c.save();c.scale(s,1);
        line(c,7,0,19,6,'#a67f51',3);
        line(c,13,-1,15,-17,'#a1c8d1',1);
        hull(c,[[10,-6],[17,-3],[19,12],[9,10]],metal(c,-6,18));
        line(c,15,1,16,8,'#142339',2.5);
        glow(c,15,-17,4+2*sin(p*5),'#c9ffee');c.restore();
    }
    hull(c,[[-7,-16],[7,-16],[12,-6],[13,9],[7,15],[-7,15],[-13,9],[-12,-6]],frame);
    hull(c,[[-6,-13],[6,-13],[9,-5],[6,6],[-6,6],[-9,-5]],'#092731');
    line(c,-5,-11,5,-11,'#7efcc7',1.5);
    c.fillStyle='#5bf3c7';c.fillRect(-1.5,-8,3,11);c.fillRect(-5,-4,10,3);
    c.fillStyle=metal(c,8,7,true);c.fillRect(-10,8,20,7);
    for(let i=-2;i<=2;i++)line(c,i*3,9,i*3,13,'#101923',1.5);
    c.globalCompositeOperation='lighter';
    bloom(c,0,-17,12+sin(p*4)*5,'#55ffda');glint(c,0,-17,27,'#71ffdf');
}


// A broken nave, split reactor and shattered engine. Cache the tiny windows,
// panel seams and missing plating once in local coordinates.
let ruin;
function cathedral(){
    if(ruin)return ruin;
    const cv=ruin=document.createElement('canvas');cv.width=720;cv.height=282;
    const c=cv.getContext('2d');c.scale(3,3);c.translate(120,60);
    const steel=metal(c,-14,28),trim=metal(c,-15,29,true);
    const bar=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    for(let i=0;i<7;i++){
        const x=i*24-81,ht=11+14*jitter(i)+22*(i===2);
        const roof=metal(c,-ht,ht);
        hull(c,[[x-12,-5],[x-6,-ht*.62],[x+6,-ht*.62],[x+11,-5]],roof);
        hull(c,[[x-6,-ht*.62],[x-2,-ht],[x+5,-ht*.62]],'#90806b');
        hull(c,[[x-2,-ht],[x+5,-ht*.62],[x,-ht*.62]],'#151b28');
        line(c,x-8,-6,x-6,-ht*.65,'#e0ca9f',1);
        for(let j=0;j<4;j++)bar(x-5+3*j,-ht*.57,1.8,ht*.42,'#0a1322');
        for(let j=0;j<3;j++)bar(x-6,-ht*.63+5*j,13,1,trim);
        if(i%3)line(c,x,-ht,x-1,-ht-6,'#9aa0a8',.7);
    }
    hull(c,[[-99,-12],[-70,-7],[-48,-14],[42,-12],[81,-6],[103,1],[62,10],[-71,13],[-96,9]],steel);
    for(let i=0;i<16;i++){
        const x=-86+i*10,top=-11+jitter(i)*3;
        bar(x,top,9,21,metal(c,top,21));
        bar(x,top,8,1,'#c2b394');bar(x,top+2,1,17,'#162237');
        bar(x,top+13,9,6,'#0c1121');
        for(let j=0;j<3;j++){
            const u=x+j*2.55+1.7;
            hull(c,[[u-1,3],[u-1,-3],[u,-6],[u+1,-3],[u+1,3]],'#09111c');
            if(jitter(u)>.64)bar(u-.46,-3,.8,4,'#ffad54');
        }
        if(i%2)hull(c,[[x,9],[x+9,8],[x+3,13+7*jitter(i+65)]],trim);
    }
    for(const y of [-11,4,9])bar(-90,y,162,1.6,trim);
    for(let i=0;i<3;i++){
        const y=i*9-10;
        bar(-100,y,19,8,metal(c,y,8));bar(-99,y+2,2,5,'#211424');
        bar(-96,y,2,8,'#6e5741');
    }
    c.save();c.translate(-24,-1);
    for(let i=0;i<4;i++)ring(c,0,0,17-i*2.8,i%2?trim:steel,3.4);
    for(let i=0;i<16;i++){
        c.rotate(PI/8);bar(-.65,5,1.3,10,'#151927');
        bar(-.42,13,.84,4,'#f3cb90');
    }
    c.restore();
    // A split in the keel with exposed cables and frayed structural ribs.
    c.globalCompositeOperation='destination-out';
    for(const x of [-74,17,46,72]){
        const top=x===17?4:-6;
        hull(c,[[x-8,-43],[x+8,-42],[x+5,-11],[x-1,top],[x-3,-7],[x-9,-3]],'#000');
        hull(c,[[x-12,22],[x-7,7],[x-5,10],[x-2,4],[x+6,20]],'#000');
    }
    c.globalCompositeOperation='source-atop';
    for(let i=0;i<6200;i++){
        const x=jitter(i*7)*208-103,y=jitter(2+i*3)*64-45;
        bar(x,y,.34+jitter(i+.6)*1.6,.31+jitter(i+13)*.73,i%3?'#0d0c1d54':'#dfc58755');
    }
    c.globalCompositeOperation='source-over';
    for(let j=0;j<17;j++){
        const x=150*jitter(j+37)-76;
        c.beginPath();c.moveTo(x,8);c.quadraticCurveTo(x+4,18+16*jitter(j),x+8+8*jitter(j+5),j%3?7:15);
        c.strokeStyle=j%3?'#303044':'#867569';c.lineWidth=.55;c.stroke();
    }
    return cv;
}
function hulk(c,e,p){
    const [x,y,r]=e.wreck;
    c.translate(x,y);c.scale(e.side*r/100,r/100);
    c.rotate(.023*sin(p));
    for(let i=0;i<45;i++){
        const f=frac(jitter(i)+p*(.036+jitter(i+9)*.064));
        const x=81-235*f,y=(jitter(i+304)-.5)*(35+46*f);
        c.globalAlpha=.76*sin(PI*f);
        line(c,x,y,x+cos(i+p)*4,y+2*sin(i-p),i%2?'#bbb194':'#90abc0',.5+jitter(i+602));
    }
    c.globalAlpha=1;
    c.drawImage(cathedral(),-120,-60,240,94);
    c.globalCompositeOperation='lighter';
    const pulse=e.g.sky?.reduced ? .3 : .14+.78*Math.exp(-((p-3.15)**2)*13)+.55*Math.exp(-((p-4.14)**2)*9);
    c.globalAlpha=.25+.75*pulse;
    bloom(c,-24,-1,14+19*pulse,'#ff661d');glint(c,-24,-1,67*pulse,'#ff9126');
    bloom(c,17,4,10+10*pulse,'#ff841a');
    bloom(c,78,-4,10,'#9ae8ff');
    c.globalAlpha=.54;glint(c,78,-4,26,'#52c5f9');
}
function raiders(c,e,w,h,p,col){
    const house=e.raiders?.name;
    const armored=house==='Iron Sepulchre',veil=house==='Veil Choir';
    for(let i=0;i<3;i++){
        const [x,y]=e.raider(i),d=e.duels[i],age=d?e.t-d.time:Infinity;
        if(d&&age<.32&&!d.target.dead){
            const u=d.target.x,v=d.target.y;
            c.save();c.globalCompositeOperation='lighter';
            if(age<.14){
                line(c,x,y,u,v,col+'45',6);line(c,x,y,u,v,col,2.5);
                line(c,x,y,u,v,'#fffdda',.85);bloom(c,x,y,14,col);
            }
            c.globalAlpha=clamp(1-age/.32);bloom(c,u,v,26,col);glint(c,u,v,32,col);
            for(let j=0;j<7;j++){
                const du=cos(j*.91)*age*99,dv=sin(j*.91)*age*118;
                spark(c,u+du*.38,v+dv*.38,u+du,v+dv,1.2,'#ff7229');
            }
            if(age>=.14){
                const f=(age-.14)/.18;
                bloom(c,u+(x-u)*f,v+(y-v)*f,13,'#ff8050');
            }
            c.restore();
        }
        if(d?.hits>=5&&age>=.32){
            if(age<.65){
                c.save();c.globalAlpha=(.65-age)*3;
                bloom(c,x,y,40,'#ff9651');glint(c,x,y,65,'#ffa351');c.restore();
            }
            continue;
        }
        c.save();c.translate(x,y);c.scale(e.side,1);
        const bank=e.g.sky?.reduced?0:h*.0936*cos(p*1.8+i);
        c.rotate(Math.atan2(bank,w*1.22/6.2)*.74);
        const steel=metal(c,-5,10),trim=metal(c,-6,12,true);
        for(const side of [-1,1]){
            c.save();c.scale(1,side);
            const exhaust=31+4*sin(p*25+i+side);
            hull(c,[[-12,4],[-exhaust-9,7],[-13,9]],ramp(c,-exhaust,0,-12,0,col+'00',col+'60','#e4ffff'));
            const tip=armored?-11:veil?-3:-19;
            hull(c,[[-11,1],[10,1],[tip+6,14],[tip,17],[-13,8]],metal(c,0,17));
            hull(c,[[-11,5],[6,2],[tip,16],[tip+1,11]],'#192c45');
            line(c,tip,16,5,3,col,1);
            if(veil)hull(c,[[-2,14],[15,7],[8,13],[-4,17]],trim);
            if(armored)hull(c,[[-15,9],[5,8],[12,11],[-14,14]],metal(c,8,6));
            hull(c,[[-14,4],[8,3],[13,6],[-14,8]],metal(c,3,5));
            line(c,-12,4,-4,4,'#f9dfb3',.7);bloom(c,-14,6,9,col);
            c.restore();
        }
        hull(c,[[-15,-2],[-4,-6],[22,0],[-4,6],[-15,2]],trim);
        hull(c,[[-12,-2],[-4,-4],[20,0],[-4,4],[-12,2]],steel);
        hull(c,[[1,-3],[13,0],[1,3],[-2,0]],ramp(c,0,-3,0,3,'#ffffff',col,'#13233c'));
        c.translate(-5,0);c.rotate(-PI/2);window.IcarusFactions?.mark(c,e.raiders,9);
        c.restore();
    }
}

// Cache the soft parts of the wake. Local +X always points along the force.
// Each filament narrows into the rotating flow rather than following ship velocity.
const wakes=[];
function gravityWake(index){
    const a=document.createElement('canvas');
    a.width=432;a.height=216;
    const c=a.getContext('2d');
    c.scale(3,3);c.translate(32,36);
    c.globalCompositeOperation='lighter';
    glow(c,5,0,31,'#7851ed70');
    const noise=i=>jitter(i+index*191);
    const bend=15+noise(20)*11;
    // There is one bright, stretched prominence, with finer threads peeling off
    // all along the leading edge. Fade it before it can look like a shot.
    for(let j=0;j<4;j++){
        const side=j%2?1:-1;
        const root=side*(j<2?11+noise(j+41)*3:noise(j+11)*7);
        const mid=root*(1+noise(j+8)*.52);
        const len=j===index%2?106:50+noise(j+32)*40;
        const end=(len/106)**2*bend;
        const x0=j>1?9:-11;
        const strand=(d,v)=>{
            c.beginPath();c.moveTo(x0,root*.55);
            c.bezierCurveTo(8,mid*1.34+d,24,mid*.82+d,len*.43,root*.8+v);
            c.bezierCurveTo(len*.66,root*.58+v,len*.84,root*.25+end*.36+d,len,end+d*1.2);
        };
        c.strokeStyle=ramp(c,x0,0,len,0,'#593dea00','#68bbff','#9860ec','#8051ec00');
        for(const [width,opacity] of [[16,.09],[8,.16],[3,.19]]){
            c.globalAlpha=opacity*(j<2?1:.74);
            c.lineWidth=width;strand(0,0);c.stroke();
        }
        c.strokeStyle=ramp(c,x0,0,len,0,'#6ea6ff00','#cdfaff','#a99bff','#9f68fd00');
        for(let i=0;i<10;i++){
            const k=i+20*j;
            c.globalAlpha=i===0?.7:.10+.22*noise(k+66);
            c.lineWidth=i===0?.85:.21+.6*noise(k+29);
            strand((noise(k+3)-.5)*11,(noise(k+83)-.5)*7);c.stroke();
        }
        if(j<2){
            c.globalAlpha=.82;
            bloom(c,8,mid,9,'#729fff');
            glint(c,8,mid,13,'#cee6ff');
        }
    }
    return a;
}
function drawTide(c,u,field,phase,reduced,focus=false){
    const v=u.tidal;
    if(!v||v.speed<1||u.dead||u.retreating||u.y<0)return;
    const power=clamp(v.speed/95),r=focus?22:Math.max(8,u.radius||11);
    const radius=Math.min(31,r);
    const seed=u.slot?.index??u.side??u.guard?.x??r;
    const pulse=reduced?0:sin(phase*4+seed);
    const intensity=clamp(Math.sqrt(power)*(focus?1.36:.87));
    const distance=Math.hypot(field.x-u.x,field.y-u.y);
    const length=Math.min(Math.max(0,distance-r)*.9,
        ((focus?70:23)+radius*(.64+2.24*power+.22*pulse))*(.86+.28*jitter(seed)));
    if(length<2)return;
    c.save();
    c.translate(u.x,u.y);c.rotate(Math.atan2(v.vy,v.vx));
    if(r>radius)c.translate(r-radius,0);
    if(field.spin<0)c.scale(1,-1);
    c.globalAlpha=intensity*(reduced?.7:1);
    const span=radius/16,tail=length*(reduced?.62:1);
    const index=Math.abs(Math.floor(seed))%5;
    const wake=wakes[index]??=gravityWake(index);
    // Keep the leading edge fixed. Stretch the tail in proportion to local strain.
    c.drawImage(wake,0,0,144,216,-32*span,-36*span,48*span,72*span);
    c.transform(1,.045*pulse,0,1,0,-.045*pulse*radius);
    c.drawImage(wake,144,0,288,216,16*span,-36*span,tail,72*span);
    if(!reduced){
        // Accelerating grains show the pull even when thrust holds a ship still.
        const count=focus?26:7;
        for(let i=0;i<count;i++){
            const a=frac(phase*(.55+.4*jitter(i+26))+seed*.41+i*.618);
            const t=a*(.45+.55*a),side=i%2?-1:1;
            const x=radius+t*tail;
            const root=side*(.25+1.12*jitter(i+9))*radius;
            const y=root*(1-t)+radius*t*t;
            const len=(.023+.074*t)*tail;
            c.globalAlpha=intensity*(.46+.54*jitter(i+4))*sin(a*PI);
            line(c,x-len,y-(2*radius*t-root)*len/tail,x,y,i%3?'#a9d9ff':'#fffaff',focus?1.25:.88);
        }
    }
    c.restore();
}

window.IcarusEvents=class Battlefield {
    constructor(game,random){
        this.g=game;this.rng=random;this.bag=[];this.jammed=new Set();this.cancel();
    }
    cancel(){
        for(const u of this.jammed)u.solarJam=0;
        this.jammed.clear();this.ejections=[];
        this.signature=null;this.field=null;this.kind=null;this.remaining=0;this.paths=[];this.duels=[];
    }
    plan(seconds){
        this.cancel();
        this.tier=this.g.difficulty.rows-3;
        this.remaining=seconds>=27?[1,2,2,3][this.tier]+Number(!!this.g.war):0;
        this.wait=6+this.rng()*3;
        if(seconds>40)this.signature=window.IcarusEncounters?.hazard(this.g.sky);
    }
    next(){
        // If this is the final card, hold it for the scheduled encounter.
        if(this.signature&&this.bag.length===1&&this.bag[0]===this.signature)this.bag.pop();
        if(!this.bag.length){
            this.bag=Object.keys(deck);
            for(let i=this.bag.length-1;i>0;i--){
                const j=Math.floor(this.rng()*(i+1));
                [this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];
            }
            if(this.bag.at(-1)===this.previous)this.bag.unshift(this.bag.pop());
        }
        if(this.signature&&this.bag.at(-1)===this.signature){
            const other=this.bag.findIndex(k=>k!==this.signature&&k!==this.previous);
            this.bag.push(this.bag.splice(Math.max(0,other),1)[0]);
        }
        return this.previous=this.bag.pop();
    }
    start(kind){
        this.kind=kind;this.t=-2;this.side=this.rng()<.5?-1:1;
        this.raiders=kind==='rivals'&&this.g.house?window.IcarusFactions?.rival(this.g.house,this.side):null;
        this.anchor=.22+.56*this.rng();this.progress=0;this.saved=false;
        this.paths=[];this.duels=[];
        this.ejections=kind==='flare'?[
            {at:.82,foot:-68,sign:-1,hit:new Set()},
            {at:4.05,foot:156,sign:1,hit:new Set()}
        ]:[];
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
    // The active front is a growing bow. Warning rails, collisions and AI use
    // the same screen-relative trajectory, independent of the pilot's position.
    front(a,f){
        const {width:w,height:h}=this.g;
        const {scale,limb}=solarGeometry(w,h);
        const x0=w*this.anchor+this.side*a.foot*scale;
        const y0=limb+(Math.sqrt(475**2-a.foot**2)-475)*scale;
        const edge=w*(.5+this.side*a.sign*.18+(this.anchor-.5)*.46);
        const reach=Math.min(129,w*(.155+.015*this.tier));
        const r=24*scale+(reach-24*scale)*f;
        return {x:x0+(edge-x0)*f,y:y0+(h+reach*.46+32-y0)*f,r,sag:r*.46,band:6+f*6};
    }
    flareLane(x){
        const p=this.g.player;
        let bias=0;
        for(const a of this.ejections){
            if(a.hit.has(p))continue;
            const age=this.t-a.at;
            if(age>transit)continue;
            const start=this.front(a,0),end=this.front(a,1);
            const f=clamp((p.y-start.y)/(end.y-start.y));
            const time=transit*(Math.sqrt(.65**2+1.4*f)-.65)/.7-age;
            if(time>1.3||time<-.45)continue;
            const front=this.front(a,f);
            const gap=front.r+front.band+(p.radius||17)+14-Math.abs(x-front.x);
            bias-=Math.max(0,gap)*6*clamp((1.3-time)*2);
        }
        return bias;
    }
    // Pilots on the solar limb see the same advance warning as the player.
    // Ease back onto the original route when a front passes or the event ends.
    avoidFlare(e,dt){
        const active=this.kind==='flare'&&this.g.sky?.theme===9;
        if(!active&&!e.solarDodge)return;
        let target=0;
        if(active&&e.slot.ready&&!e.solarJam){
            for(const a of this.ejections){
                if(a.hit.has(e))continue;
                const age=this.t-a.at;
                if(age< -1.3||age>transit)continue;
                const top=this.front(a,0),end=this.front(a,1);
                const f=clamp((e.y-top.y)/(end.y-top.y));
                const eta=transit*(Math.sqrt(.65**2+1.4*f)-.65)/.7-age;
                if(eta<-.25||eta>1.3)continue;
                const front=this.front(a,f),gap=e.x-front.x;
                const need=front.r+front.band+e.radius+5-Math.abs(gap);
                target=(Math.sign(gap)||a.sign)*Math.max(0,Math.min(58,need))*clamp((1.3-eta)*2);
            }
        }
        e.solarDodge=(e.solarDodge||0)+(target-(e.solarDodge||0))*(1-Math.exp(-dt*4.2));
        if(!target&&Math.abs(e.solarDodge)<.04)e.solarDodge=0;
        e.x+=e.solarDodge;
    }
    disrupt(a,u,x,y){
        const g=this.g;
        a.hit.add(u);
        u.solarJam=jamDuration;
        this.jammed.add(u);
        if(u.charging)u.charging=0; // A lancer must telegraph a new line after recovery.
        g.spawnBurst(x,y,'#ffa549',u===g.player?12:5);
        if(u===g.player){
            g.hudTimer=0;
            g.sound.playHit?.(true);
        }
    }
    eject(last){
        const g=this.g,p=g.player;
        for(const a of this.ejections){
            if(this.t<a.at||last>a.at+transit)continue;
            const begin=clamp((last-a.at)/transit),end=clamp((this.t-a.at)/transit);
            // Substep the leading shell so even low frame rates don't skip ships.
            const steps=Math.max(1,Math.ceil((end-begin)*g.height/6));
            for(let j=0;j<=steps;j++){
                const front=this.front(a,advanceFront(begin+(end-begin)*j/steps));
                const touch=(u,x=u.x,y=u.y,r=u.radius||11)=>{
                    if(a.hit.has(u)||u.dead||u.retreating)return;
                    const dx=x-front.x,k=Math.max(-1,Math.min(1,dx/front.r));
                    const dy=y-front.y+front.sag*k*k;
                    if(Math.hypot(dx-k*front.r,dy)<=r+front.band)this.disrupt(a,u,x,y);
                };
                touch(p);
                for(const e of g.enemies)touch(e);
                for(const wing of g.squadron?.active||[])touch(wing);
                for(let i=0;i<p.orbs?.length;i++){
                    const angle=p.orbAngle+tau*i/p.orbs.length;
                    touch(p.orbs[i],p.x+36*cos(angle),p.y+20*sin(angle),6);
                }
            }
        }
    }
    lane(x){
        if(!this.kind)return 0;
        if(this.kind==='flare')return this.flareLane(x);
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
    // A foreground collapse takes over smoothly from the more distant Event Horizon.
    // Sample before steering so thrust and gravity compete in the same simulation step.
    update(dt){
        for(const u of this.jammed){
            u.solarJam=Math.max(0,u.solarJam-dt);
            if(!u.solarJam||u.dead){
                if(u===this.g.player)this.g.hudTimer=0;
                this.jammed.delete(u);
            }
        }
        this.advance(dt);
        const g=this.g,p=g.player;
        if(g.state!=='playing')return;
        const next=g.war?.next,progress=next?clamp(g.war.blend||0):0;
        const blend=progress*progress*(3-2*progress);
        const disk=g.sky?.theme===1?g.sky:next?.theme===1?next:null;
        const weight=disk?.images?.length?(disk===next?blend:1-blend):0;
        const pulse=this.kind==='gravity'&&this.t>0?sin(PI*this.t/7):0;
        if(!pulse&&!weight){this.field=null;return}
        const tier=this.tier??g.difficulty.rows-3;
        const horizon=weight?disk.horizon(g.width,g.height):null;
        const far=weight*(1-pulse)*(26+4*tier)*(1+.16*sin((disk?.time||0)*1.13));
        const near=pulse*(82+14*tier),power=near+far;
        if(power<=.001){this.field=null;return}
        const mix=near/power;
        this.field={
            x:(horizon?.x||0)*(1-mix)+(this.anchor||0)*g.width*mix,
            y:(horizon?.y||0)*(1-mix)+g.height*collapseHeight*mix,
            spin:(1-mix)+(this.side||1)*mix,power,
            core:Math.max(45,Math.min(g.width,g.height)*.15)
        };
        const motion=this.flow(p);
        // Even a disrupted, heavily armored fighter can thrust out along either axis.
        const thrust=110*(p.computed?.speedMult||1)*(p.disrupted>0?.62:1);
        const scale=Math.min(1,thrust/(motion.speed||1));
        motion.vx*=scale;motion.vy*=scale;motion.speed*=scale;
        p.x=Math.max(22,Math.min(g.width-22,p.x+motion.vx*dt));
        p.y=Math.max(g.flightCeiling??g.height*.5,Math.min(g.height-36,p.y+motion.vy*dt));
    }
    // A soft core keeps ships from stacking at a point. A small tangential component
    // carries them along the rotating disk without ever reversing the inward force.
    flow(u){
        const f=this.field;
        const t=u.tidal??={dx:0,dy:0};
        const x=f.x-u.x,y=f.y-u.y;
        const d=Math.sqrt(x*x+y*y+f.core*f.core);
        const force=f.power/(d*(1+.56*d/this.g.height));
        const twist=f.spin*(.09+.17*f.core/d);
        t.vx=(x-y*twist)*force;
        t.vy=(y+x*twist)*force;
        t.speed=Math.hypot(t.vx,t.vy);
        return t;
    }
    // Route positions are analytic. Integrate displacement separately so the next
    // route sample cannot erase the pull or feed it back into the formation planner.
    offset(u,dt,resistance){
        if(!this.field&&!u.tidal)return null;
        const t=this.field?this.flow(u):u.tidal;
        if(!this.field)t.vx=t.vy=t.speed=0;
        const response=1-Math.exp(-dt*resistance);
        t.dx+=(t.vx/resistance-t.dx)*response;
        t.dy+=(t.vy/resistance-t.dy)*response;
        if(!this.field&&Math.abs(t.dx)+Math.abs(t.dy)<.02)return u.tidal=null;
        return t;
    }
    deflect(u,dt,resistance=2.65){
        const t=this.offset(u,dt,resistance);
        if(t){u.x+=t.dx;u.y+=t.dy}
    }
    // Homing craft already steer back to their targets every frame.
    drift(u,dt){
        if(!this.field)return;
        const t=this.flow(u);
        u.x+=t.vx*dt*.65;u.y+=t.vy*dt*.65;
    }
    advance(dt){
        const g=this.g,p=g.player,w=g.width,h=g.height;
        if(!g.formationActive||g.boss||g.bossDeath||g.formationTimeLeft<=10){
            if(this.kind||this.remaining||this.jammed.size)this.cancel();
            return;
        }
        if(!this.kind){
            // Spend an existing event slot on the local climax. Leave enough
            // time for the complete warning and both fronts before withdrawal.
            if(this.signature&&this.remaining&&(this.remaining===1||g.formationTimeLeft<=33)){
                if(g.formationTimeLeft<=24&&g.formationTimeLeft>19){
                    this.bag=this.bag.filter(kind=>kind!==this.signature);
                    this.remaining--;this.previous=this.signature;this.signature=null;
                    this.start(this.previous);
                }
                return;
            }
            if(this.remaining&&g.formationTimeLeft>19&&(this.wait-=dt)<=0){
                this.remaining--;this.start(this.next());
            }
            return;
        }
        const last=this.t,t=this.t+=dt;
        if(t<0)return;
        if(t>=7){this.kind=null;this.duels=[];this.paths=[];this.ejections=[];this.wait=11-this.tier+this.rng()*3;return}
        const alive=e=>!e.dead&&!e.retreating&&e.hp>0;
        switch(this.kind){
        case 'flare': this.eject(last);break;
        case 'gravity': {
            const pull=x=>Math.tanh((this.anchor*w-x)/85)*Math.sin(Math.PI*t/7)*(35+9*this.tier)*dt;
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
    // Static art hooks also cover the terrain-specific debris and gun.
    static terrainGun(c,g,gun){
        const t=gun.age-1.65,y=(gun.y||0)*g.height;
        c.save();c.translate(0,y);
        cannon(c,t,.26,1.65,gun.x*g.width,g.height-y,'#ffa34b',9,g.sky.reduced?0:t,!!gun.mount);
        c.restore();
    }
    static terrainRock(c,g,a){
        const x=a.x*g.width,y=a.y*g.height;
        c.save();c.globalAlpha=a.alpha;
        if(a.dangerous&&a.age<1.1){
            lane(c,x,0,g.height,'#ffab50',a.r,a.age/1.1);
            bloom(c,x,2,20+21*a.age,'#ff8028');
        }else{
            c.translate(x,y);
            rock(c,a.r,a.seed,a.dangerous,g.sky.reduced?0:a.age*.42);
        }
        c.restore();
    }
    draw(c){
        if(!this.kind)return;
        const {width:w,height:h}=this.g,phase=this.g.sky?.reduced?0:this.t;
        const color=this.raiders?.color||deck[this.kind][2];
        c.save();
        switch(this.kind){
        case 'flare':
            c.save();flare(c,this,w,h,phase);c.restore();
            for(const a of this.ejections)ejection(c,this,a,phase,this.g.sky?.reduced);
            break;
        case 'gravity': collapse(c,this,w,h,phase);break;
        case 'meteor': meteor(c,this,w,h,phase);break;
        case 'platform':
            for(const a of this.paths)cannon(c,this.t-a.at,.36,1.45,a.x*w,h,color,10,phase);
            break;
        case 'rescue': if(!this.saved)pod(c,this,phase);break;
        case 'hulk': hulk(c,this,phase);break;
        case 'rivals': raiders(c,this,w,h,phase,color);break;
        }
        c.restore();
    }
    drawGravity(c){
        const g=this.g,field=this.field;
        if(!field||g.state!=='playing')return;
        const reduced=g.sky?.reduced;
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        if(g.boss&&!g.boss.entering)drawTide(c,g.boss,field,g.elapsed,reduced);
        for(const e of g.enemies)drawTide(c,e,field,g.elapsed,reduced);
        for(const a of g.squadron?.active||[])drawTide(c,a,field,g.elapsed,reduced);
        drawTide(c,g.player,field,g.elapsed,reduced,true);
        c.restore();
    }
    drawDisruption(c){
        const g=this.g;
        if(!this.jammed.size||g.state!=='playing')return;
        for(const u of this.jammed){
            if(u.weaponId)continue; // Orbiting mounts have their own offline glow.
            staticArcs(c,u,u===g.player?28:(u.radius||10)+4,g.elapsed,g.sky?.reduced);
        }
    }
    hud(c){
        if(!this.kind)return;
        const [name,hint,color]=this.raiders?[this.raiders.name+' raid','Engaging the '+this.g.house.name,this.raiders.color]:deck[this.kind],w=Math.min(330,this.g.width-16);
        c.save();c.translate(this.g.width/2,8);
        const side=w/2;
        const panel=[[-side,0],[side,0],[side,28],[side-10,38],[-side+10,38],[-side,28]];
        hull(c,panel,ramp(c,0,0,0,38,'#121828f2','#050917e8'));
        c.lineWidth=1;c.strokeStyle=color+'57';c.stroke();
        for(const dir of [-1,1]){
            const x=dir*side;
            line(c,x,0,x-dir*23,0,color,1.5);
            line(c,x,0,x,9,color,1.5);
        }
        c.textAlign='center';c.fillStyle=color;c.font='bold 13px Georgia';
        c.fillText((this.t<0?'INCOMING  ·  ':'')+name.toUpperCase(),0,15,w-12);
        c.font='12px sans-serif';c.fillStyle='#edf4ff';
        const jam=this.g.player.solarJam;
        c.fillText(jam>0?'Weapons & shields offline · '+jam.toFixed(1)+'s':this.saved?'Survivors recovered':hint,0,31,w-12);
        const f=clamp(this.t<0?1+this.t/2:1-this.t/7);
        const x=(w-20)*(f-.5);
        line(c,10-side,38,x,38,color,1.8);
        glow(c,x,38,4,color);
        c.restore();
    }
};
})();
