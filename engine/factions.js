// Allegiance follows the flagship, including shuffled ladders and War rotations.
(() => {
const houses=[
    {name:'Solar Synod',color:'#ffcb68',rule:'Faster volleys on attack runs',
     ids:['aurelius','helios','seraph'],attack:{kind:'lanes',name:'SYNOD • GOLDEN LANCES'},
     crest:'M-13 -9L-6 -5L0 -14L6 -5L13 -9L7 1L0 -3L-7 1Z',
     wings:'M-18 -11L-13 4L-6 8L-10 -5ZM18 -11L13 4L6 8L10 -5Z'},
    {name:'Iron Sepulchre',color:'#ff7968',rule:'Armored heavy ships screen the fleet',
     ids:['talos','maw','mothership'],attack:{kind:'wall',name:'SEPULCHRE • IRON GATE'},
     crest:'M-11 -9L0 -13L11 -9L8 1L0 7L-8 1Z',
     wings:'M-16 -9L-9 -12L-8 8L-13 11L-17 2ZM16 -9L9 -12L8 8L13 11L17 2Z'},
    {name:'Veil Choir',color:'#c298ff',rule:'Alternating ranks accelerate their fire',
     ids:['daedalus','chimera','cathedral'],attack:{kind:'spiral',name:'CHOIR • VIOLET HELIX'},
     crest:'M-10 -12Q0 2 10 -12Q7 2 0 5Q-7 2 -10 -12Z',
     wings:'M-8 -13Q-24 -2 -10 13Q-17 0 -8 -13ZM8 -13Q24 -2 10 13Q17 0 8 -13Z'}
];
for(const h of houses){
    h.emblem=new Path2D(h.crest);h.fins=new Path2D(h.wings);
}
const byId=id=>houses.find(h=>h.ids.includes(id));
function fleet(g,rung){
    if(rung.galactic)return byId(rung.boss.id);
    const n=rung.round;
    const mega=g.war?(n%5===0?GAUNTLET_SEQUENCE[(n/5-1)%GAUNTLET_SEQUENCE.length]:null)
        :MEGA_ROUND_IDS[n]||EVOLVED_MEGA[n];
    return byId(mega||rung.boss.id);
}
function assign(g,cols){
    const house=g.house=fleet(g,g.currentRung);
    g.enemies.forEach((e,i)=>{
        e.house=house;e.rank=Math.floor(i/cols);
        if(house===houses[1]&&e.type==='heavy')e.plating=true;
    });
}
function tempo(e,time){
    if(e.house===houses[0])return e.slot?.attack?1.34:.91;
    if(e.house===houses[1])return .94;
    if(e.house===houses[2])return (Math.floor(time/2)+e.rank)%2?1.4:.6;
    return 1;
}
function incoming(g,e,dmg){
    if(!e.plating||e.solarJam>0||dmg<=0)return dmg;
    e.plating=false;
    g.spawnBurst(e.x,e.y,e.house.color,5);
    return dmg-Math.min(dmg*.5,e.maxHp*.2);
}
function rival(h,side){
    return houses[(houses.indexOf(h)+(side===1?1:2))%3];
}
function mark(c,h,size,capital=false,armored=false,detailed=false){
    if(!h)return;
    c.save();c.scale(size/14,size/14);
    c.lineJoin='round';c.strokeStyle=h.color;c.fillStyle='#151224';
    if(capital){
        c.lineWidth=.38;
        for(let i=0;i<8;i++){
            c.rotate(Math.PI/4);
            c.beginPath();c.moveTo(0,-14);c.lineTo(-1.2,-16);c.lineTo(0,-19);c.lineTo(1.2,-16);c.closePath();
            c.fill();c.stroke();
        }
        c.translate(0,-16);c.scale(.36,.36);
    }else{
        if(detailed){
            // Keep the movable shoulders and wings clear of the house livery.
            c.lineWidth=1.4;
            for(let side=-1;side<=1;side+=2){
                c.beginPath();c.moveTo(side*16,-6);c.lineTo(side*19,0);c.lineTo(side*16,6);c.stroke();
            }
        }else{
            c.lineWidth=1.2;c.fill(h.fins);c.stroke(h.fins);
        }
        if(armored){c.lineWidth=2;c.beginPath();c.arc(0,0,15,.4,Math.PI-.4);c.stroke()}
        if(detailed){c.translate(0,-11);c.scale(.42,.42)}
        else{c.translate(0,-7);c.scale(.54,.54)}
    }
    c.lineWidth=1.7;c.fill(h.emblem);c.stroke(h.emblem);
    c.fillStyle=h.color;c.fillRect(-1.5,-7,3,5);c.restore();
}
window.IcarusFactions={byId,fleet,assign,tempo,incoming,rival,mark};
})();
