// Rebuild with node render-events.mjs. This atlas ships with the game, so no
// fractal noise, terrain shading or disk projection runs on the flight thread.
import {writeFileSync} from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';

const width=960,height=1632;
const pixels=new Uint8ClampedArray(width*height*4);
const {sin,cos,abs,sqrt,hypot,exp,atan2,min,max,floor,pow}=Math;
const clamp=x=>max(0,min(1,x));
const bell=x=>exp(-x*x), ease=x=>x*x*(3-2*x);
let seed=45185;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const field=Float32Array.from({length:65536},rand);
function noise(x,y){
    const i=floor(x),j=floor(y),u=ease(x-i),v=ease(y-j);
    const l=i&255,r=(i+1)&255,t=(j&255)*256,b=(j+1&255)*256;
    return (field[l+t]*(1-u)+field[r+t]*u)*(1-v)+(field[l+b]*(1-u)+field[r+b]*u)*v;
}
function fbm(x,y,n=6){
    let s=0,amp=.52;
    while(n-->0){
        s+=amp*noise(x,y);
        [x,y]=[x*1.63-y*1.23+18,y*1.63+x*1.23-31];amp*=.495;
    }
    return s;
}
function put(x,y,r,g,b,a){
    const k=4*(x+y*width);
    pixels[k]=r;pixels[k+1]=g;pixels[k+2]=b;pixels[k+3]=255*clamp(a);
}

// Project the granular photosphere onto a sphere. Near the limb the same
// cellular detail foreshortens into a bright, ragged layer of hot gas.
for(let j=0;j<320;j++)for(let i=0;i<width;i++){
    const x=i-480,y=j+248,r=hypot(x,y),a=atan2(x,y),k=r-475;
    const edge=k+(noise(a*315,k*.2)-.5)*3;
    if(edge>85)continue;
    const jets=pow(noise(a*665,k*.042),3);
    if(edge>=0){
        const c=exp(-edge/18)*(.72+fbm(a*45,k*.07)*.55)+jets*exp(-edge/7)*2;
        put(i,j,255,56+c*c*85,11+c**3*34,c*clamp((318-j)*.1));continue;
    }
    const z=sqrt(max(0,1-(r/475)**2));
    const u=a*8.5+15,v=8*z+36;
    const f=fbm(u,v),p=fbm(3*u+f*3,3*v+f*2);
    const q=fbm(10*u+p*3,10*v+f*4,5);
    const granules=fbm(33*u+2*q,33*v+p,4);
    const spots=bell((u-12+f)*1.2)*bell((v-41.4+p)*1.4)+bell((u-19+f)*1.5)*bell((v-40.8+p)*1.55);
    const dark=clamp((spots+.7*q-.86)*3.7);
    const network=bell((p-.57)*21)*(.1+.36*q);
    const light=(.16+.4*f+.85*p*p+1.2*q*q+.65*granules*granules+network+(rand()-.5)*.16)*(.54+.44*z);
    const limb=.55*exp(edge/18)+(.46+jets*.75)*exp(edge/4);
    const m=light*(1-.81*dark)+limb;
    put(i,j,54+290*m,12+158*m**1.94,10+50*m**3.25,1);
}

// The near face of the disk crosses the shadow. The far face is imaged
// above it and, more faintly, underneath it. Blue-shift the approaching side.
for(let j=0;j<480;j++)for(let i=0;i<width;i++){
    const x=(i-480)/96,y=(j-240)/96,r=hypot(x,y);
    const bend=exp(-.5*x*x);
    function gas(v,slope,side){
        const a=hypot(x,v/slope);
        if(a>5.1||a<.94)return 0;
        const t=atan2(v/slope,x),w=fbm(x*3,v*7,4);
        const stream=fbm(a*19+.9*w+1.2*sin(t),a*6+sin(t)*2+side*18,5);
        const striae=noise(a*91+1.7*w,cos(t)*3+sin(t)*2);
        const density=(.28+1.86*stream*stream+.42*striae)*clamp((a-.94)*4);
        return density*pow(1.18/a,1.8)*clamp((5.1-a)*.86)*(1-.14*x);
    }
    const front=gas(y,.177,1)*clamp((y+.06)*14);
    const upper=gas(y+.88*bend,.19,2)*clamp((-y-.73*bend)*18);
    const lower=gas(y-.81*bend,.106,3)*clamp((y-.72*bend)*22);
    const edge=abs(r-.962);
    const photon=1.3*exp(-edge*53)+.36*exp(-edge*12);
    const g=front+.25*bell(y*18)*bell((abs(x)-1.62)*.95)+clamp((r-.91)*19)*(upper+.55*lower)+photon;
    const haze=exp(-abs(y)*2.4-abs(x)*.55)*.32*clamp((r-.91)*7);
    const power=(g+haze)*clamp((5-abs(x))*2)*clamp((2.5-abs(y))*2);
    const warm=clamp(.4+.36*x);
    const shadow=clamp((.99-r)*54),a=max(shadow,clamp(power*5));
    if(a)put(i,j+320,(3*shadow+power*(155+120*warm)+power**2*57)/a,
        (1*shadow+power*(105+35*warm)+power**2*90)/a,
        (12*shadow+power*(385-190*warm))/a,a);
}

// Six cold and six incandescent fragments share a relief map. Keep an
// irregular silhouette and let craters interrupt the incandescent fissures.
for(let n=0;n<6;n++){
    const side=112,z=new Float32Array(side*side),o=rand()*180;
    const craters=Array.from({length:17},()=>[rand()*1.5-.75,rand()*1.5-.75,.04+.23*rand()**3]);
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
        const u=(x-56)/54,v=(y-56)/(47+rand()*.7);
        const radius=min(.97,.84+.49*(fbm(o+2.7*u,v*2.7)-.5));
        if(u*u+v*v>radius*radius)continue;
        let h=sqrt(radius*radius-u*u-v*v)*.82+.37*(fbm(4*u,o+v*4)-.5);
        for(const [cx,cy,r] of craters){
            const d=hypot(u-cx,v-cy)/r;
            if(d<1.4)h+=r*(.22*bell((d-1)*5)-.65*clamp(1-d*d));
        }
        z[x+y*side]=max(.015,h);
    }
    for(let y=1;y<111;y++)for(let x=1;x<111;x++){
        const idx=y*side+x,h=z[idx];if(!h)continue;
        const dx=(z[idx+1]-z[idx-1])*24,dy=(z[idx+112]-z[idx-112])*24;
        const light=clamp((.66*dx+.74*dy+.22)/hypot(1,dx,dy));
        let shade=1;
        for(let t=2;t<=min(x,y,24);t+=2)if(z[idx-113*t]>h+.006*t)shade=.21;
        const grain=fbm(x*.091+o,y*.091),detail=noise(x*.61,y*.61);
        const b=(.18+light*shade)*(.34+.7*grain+.28*detail);
        const rim=exp(-h*11),fissure=bell((grain+.14*detail-.57)*33);
        const fire=.27*detail*detail+1.5*rim+.92*fissure;
        put(n*112+x,y+800,15+b*185,14+b*168,17+b*147,1);
        put(n*112+x,y+912,17+b*173+252*fire,10+b*107+119*fire**1.7,13+b*74+42*fire**3,1);
    }
}

// Wispy density field for ablation, reactor dust and the magnetic wind.
for(let j=0;j<224;j++)for(let i=0;i<288;i++){
    const x=(i-144)/144,y=(j-112)/112;
    const f=fbm(x*2+60,y*2),m=fbm(x*6+f*3,y*7+f*2);
    const a=clamp((1-x*x-y*y)*1.2)*clamp((m+f*.42-.35)*2);
    put(672+i,800+j,255,152+92*f,99+103*m,a*a);
}


// Integrate fine magnetic strands once. Each bundle has two footpoints
// 220 units apart, centered on y=54. Two diffusion radii give an optically
// thin veil enclosing the denser, hotter magnetic flux tubes.
for(let sheet=0;sheet<4;sheet++){
    const w=480,h=304,light=new Float32Array(w*h);
    function deposit(x,y,radiance){
        const u=floor(x),v=floor(y),i=v*w+u;
        if(u<0||v<0||u>=w-1||v>=h-1)return;
        x-=u;y-=v;
        light[i]+=(1-x)*(1-y)*radiance;
        light[i+1]+=x*(1-y)*radiance;
        light[i+w]+=(1-x)*y*radiance;
        light[i+w+1]+=x*y*radiance;
    }
    for(let i=0;i<740;i++){
        const family=i%7,rot=family*1.45+sheet*.9,q=rand()-.5;
        const peak=149+26*sin(rot)+q*25,span=111+q*26+10*sin(rot*1.4);
        const heat=.013+.2*rand()**5,phase=q*.75+rot;
        const stop=i%6===0?rand():1;
        for(let k=0;k<=720*stop;k++){
            const u=k/720,arc=sin(Math.PI*u),twist=phase+15*u;
            const x=-span*cos(Math.PI*u)+arc*(13*sin(twist)+5*cos(2.4*twist)+q*24+27*sin(6*u+sheet));
            const y=arc*(peak+12*cos(twist)+5*sin(2.3*twist)+9*sin(7*u))+7*arc-13;
            const f=fbm(x*.03+sheet*19,y*.03+family*.031,4)-.5;
            const ripple=fbm(.12*x+f,.12*y+q*2,3)-.5;
            const value=heat*(.36+noise(phase+k*.026,rot+q)*1.2)*(1.12-.47*arc);
            deposit(240+x+f*31+ripple*13+rand()*1.3,54+y+f*15-ripple*16+rand()*1.3,value);
        }
    }
    function diffuse(src,d){
        const tmp=new Float32Array(src.length),out=new Float32Array(src.length);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const j=x+w*y;
            for(let k=max(-x,-d);k<=min(w-x-1,d);k++)tmp[j]+=src[j+k]/(2*d+1);
        }
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const j=x+w*y;
            for(let k=max(-y,-d);k<=min(h-y-1,d);k++)out[j]+=tmp[j+k*w]/(2*d+1);
        }
        return out;
    }
    const fine=diffuse(light,2),wide=diffuse(diffuse(fine,9),12);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const j=x+w*y,v=.64*light[j]+fine[j]*.48+wide[j]*.72;
        const a=1-exp(-v*.94),heat=light[j]+.21*wide[j];
        put(x+(sheet%2)*w,y+1024+floor(sheet/2)*h,255,39+heat*56,6+heat**2*5,
            a*clamp((y-18)/30)*clamp((h-y)/16));
    }
}

const num=v=>{const b=Buffer.alloc(4);b.writeUInt32BE(v);return b};
function chunk(type,data){
    const body=Buffer.concat([Buffer.from(type),data]);
    return Buffer.concat([num(data.length),body,num(crc32(body))]);
}
const raw=Buffer.alloc(height*(width*4+1));
for(let y=0;y<height;y++){
    const off=y*width*4;
    raw.set(pixels.subarray(off,off+width*4),off+y+1);
}
writeFileSync(new URL('./engine/event-light.png',import.meta.url),Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR',Buffer.concat([num(width),num(height),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))
]));
