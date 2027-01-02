import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const noop=()=>{},pending=new Map(),window={};
class Image {
    set src(path){
        const bytes=readFileSync(new URL(path,import.meta.url));
        assert.equal(bytes.toString('ascii',8,12),'WEBP');
        assert.equal(bytes.toString('ascii',12,16),'VP8X');
        assert.ok(bytes[20]&16,'preserve transparency in '+path);
        assert.equal(bytes.readUIntLE(24,3)+1,1536);
        assert.equal(bytes.readUIntLE(27,3)+1,1024);
        pending.set(path.split('/').pop(),this);
    }
}
let depth=0;
const ctx={
    globalAlpha:1,save(){depth++},restore(){assert.ok(depth>0);depth--},
    createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
    stroke:noop,beginPath:noop,arc:noop,closePath:noop,fill:noop,moveTo:noop,lineTo:noop,
    scale:noop,rotate:noop,translate:noop,setLineDash:noop,fillRect:noop,
    drawImage(img,...args){
        assert.ok(img);
        assert.ok(args.every(Number.isFinite));
        assert.ok(args.at(-2)>0&&args.at(-1)>0);
    }
};
const panel={querySelector:()=>({}),querySelectorAll:()=>[],classList:{toggle:noop}};
const document={createElement:()=>({getContext:()=>ctx}),getElementById:()=>panel};
for(const file of ['ace','rival']){
    runInNewContext(readFileSync(new URL('./engine/'+file+'.js',import.meta.url),'utf8'),{window,Image,document});
}
const {frames}=new window.IcarusRival({stage:panel});
const ready=[];
frames.onReady=(id,icon)=>{ready.push(id);assert.equal(icon.width,112)};
const load=name=>pending.get(name+'.webp').onload();
load('rebuilt');
load('systems');
assert.equal(frames.models.size,0);
load('hulls');
assert.deepEqual(ready,['eclipse','revenant','penumbra','aphelion']);
load('wings');
assert.deepEqual(ready.slice(4),['ashwing','thorn','wraith','herald']);
const models=[...frames.models.values()];
for(const [key,count] of Object.entries({hull:4,wing:8,gun:3,drive:3})){
    assert.equal(new Set(models.map(m=>m[key])).size,count);
}
for(const m of models){
    for(const parts of [0,.5,1])frames.preview(ctx,m,1.92,parts);
    frames.render(ctx,m,{jammed:true,bands:6,shield:true});
    frames.render(ctx,m,{still:true,departing:true,bands:9});
    assert.equal(Boolean(m.rings),m.spec.index>=4);
    assert.equal(depth,0,'balanced transforms for '+m.spec.title);
}
assert.equal(models.filter(m=>m.rings).length,1);
console.log('Rival Ace modules, independent sheet loading, viewer and flight poses passed.');
