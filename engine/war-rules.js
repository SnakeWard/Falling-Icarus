// Shared by the offline chart, the hosted client and the authoritative territory owner.
(() => {
    const day=86400000;
    const epoch=Date.UTC(2025,0,6);
    const systems=[
        ['Aurelia',0,'helios'],['Emberwatch',9,'aurelius'],['Castor',11,'helios'],
        ['Cinder Vale',4,'helios'],['Solenne',8,'aurelius'],['Crown of Dawn',14,'seraph'],
        ['Vesper IX',12,'talos'],['Golgotha',15,'maw'],['Ashen Nave',10,'talos'],
        ['Ferrum',3,'talos'],['Red Wake',13,'maw'],['Throne of Iron',1,'mothership'],
        ['Nacre',2,'chimera'],['Lucent Deep',5,'daedalus'],['Asterion',6,'chimera'],
        ['Silent Reach',17,'daedalus'],['Orison',16,'chimera'],['Choir Eternal',7,'cathedral']
    ].map(([name,theme,bossId],id)=>{
        const h=Math.floor(id/6),k=id%6;
        const parents=[[],[0],[0],[1],[2],[3,4]][k].map(n=>6*h+n);
        return {id,name,theme,bossId,h,k,parents,rank:[1,2,2,3,3,5][k],capital:k===5};
    });
    const missions=[
        {name:'Vanguard',desc:'Standard patrol. Break through the formation and destroy the flagship.',hp:1,bonus:1},
        {name:'Interceptor',desc:'The enemy fleet and flagship fire 20% faster.',hp:1,bonus:1.2},
        {name:'Siegebreaker',desc:'Armored fleet. Enemies and flagship gain 30% hull.',hp:1.30,bonus:1.35}
    ];
    function reward(tier,mission){
        const rank=['Mortal','Guardian','Archangel','Seraphim'].indexOf(tier);
        if(rank<0||!Number.isInteger(mission)||!missions[mission])return 0;
        return Math.round([80,100,125,155][rank]*missions[mission].bonus);
    }
    const index=now=>Math.floor((now-epoch)/day);
    const season=now=>Math.floor(index(now)/28);
    const weekly=now=>Math.floor(index(now)/7)%3;
    const threshold=(board,s)=>board.solo?100:s.capital?500:200;
    const held=(board,s)=>board.points[s.id]>=threshold(board,s);
    const supply=(board,s)=>s.parents.filter(id=>held(board,systems[id])).length;
    const open=(board,s)=>!held(board,s)&&(!s.parents.length||supply(board,s)>0);
    // Capitals count toward the system total. Keep the last rank playable before victory.
    const gates=[[0,0],[3,0],[6,0],[8,1],[10,1],[12,2],[15,2]]
        .map(([total,capitals],i)=>({cap:3+i,total,capitals}));
    function mastery(board){
        const captured=systems.filter(s=>held(board,s));
        const total=captured.length,capitals=captured.filter(s=>s.capital).length;
        const next=gates.find(g=>total<g.total||capitals<g.capitals);
        const cap=next?next.cap-1:gates.at(-1).cap;
        const goals=[];
        if(next){
            const left=next.total-total,needed=next.capitals-capitals;
            if(left>Math.max(0,needed))goals.push(left+' more system'+(left===1?'':'s'));
            if(needed>0)goals.push(needed+' more capital'+(needed===1?'':'s'));
        }
        return {cap,total,capitals,next,hint:next?'Lv '+next.cap+' needs '+goals.join(', including '):'All mastery ranks unlocked'};
    }
    const complete=board=>systems.every(s=>held(board,s));
    const valid=board=>board&&Array.isArray(board.points)&&board.points.length===systems.length&&
        board.points.every(n=>Number.isInteger(n)&&n>=0&&n<=500)&&Array.isArray(board.history);
    function fresh(now,solo=false){
        return {season:solo?0:season(now),day:index(now),solo,points:systems.map(()=>0),history:[],wins:0};
    }
    function record(board,text,at){
        board.history.unshift({text,at});
        board.history.length=Math.min(24,board.history.length);
    }
    // Advance on reads and writes, without a scheduler. Captured supply routes stay safe.
    function advance(board,now){
        if(!valid(board))return fresh(now);
        if(board.solo)return board;
        if(board.season!==season(now)){
            const last=board;
            board=fresh(now);
            record(board,'Season '+last.season+' ended with '+systems.filter(s=>held(last,s)).length+' of 18 systems liberated.',now);
        }
        while(board.day<index(now)){
            const at=epoch+(++board.day)*day;
            const targets=systems.filter(s=>s.h===weekly(at)&&open(board,s)&&board.points[s.id]>0)
                .sort((a,b)=>board.points[b.id]-board.points[a.id]||a.id-b.id);
            if(targets.length){
                const s=targets[0];
                board.points[s.id]=Math.max(0,board.points[s.id]-20);
                record(board,'Counterattack at '+s.name+' • '+(s.capital?'Flagship repaired':'Influence lost'),at);
            }
        }
        return board;
    }
    function apply(board,id,points,now){
        const s=systems[id];
        if(!s||!open(board,s)||!Number.isInteger(points)||points<=0)return 0;
        const added=Math.min(threshold(board,s)-board.points[id],points);
        board.points[id]+=added;board.wins++;
        record(board,s.name+(held(board,s)?' liberated':' • +'+added+(s.capital?' siege damage':' influence')),now);
        return added;
    }
    globalThis.IcarusWarRules={systems,missions,reward,weekly,threshold,supply,held,open,gates,mastery,valid,fresh,advance,apply,complete,
        ends:board=>epoch+28*(board.season+1)*day};
})();
