import { galaxy } from './galaxy-service.mjs';
import { DurableObject } from "cloudflare:workers";

const tiers = ["Mortal","Guardian","Archangel","Seraphim"];
const json = (data,status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const error = (message,status=400) => json({error:message},status);

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if(url.pathname==="/api/plays" && request.method==="GET"){
      const counts=await Promise.all(["global-v1","forever-war-v1","galactic-war-v1"].map(key=>env.HALL.getByName(key).plays()));
      return json({plays:counts[0]+counts[1]+counts[2]});
    }
    const start=url.pathname==="/api/runs";
    const map=url.pathname==="/api/galaxy";
    if(!map && !start && url.pathname!=="/api/scores")return error("Unknown endpoint",404);
    if(map&&request.method==="GET")return json(await env.HALL.getByName("galactic-war-v1").territory("read"));
    const mode=url.searchParams.get("mode")||"campaign";
    if(!["campaign","war"].includes(mode))return error("Invalid flight mode");
    const war=mode==="war";
    // Independent tickets, receipts and top 100 per difficulty in each board.
    const board=env.HALL.getByName(war?"forever-war-v1":"global-v1");
    if(request.method==="GET" && !start){
      const tier=url.searchParams.get("tier") || "";
      if(!tiers.includes(tier))return error("Invalid difficulty");
      return json(await board.read(tier));
    }
    if(request.method!=="POST")return error("Method not allowed",405);
    if(request.headers.get("Origin")!==url.origin)return error("Use the game site to post.",403);
    if(!request.headers.get("Content-Type")?.startsWith("application/json") ||
        !(Number(request.headers.get("Content-Length") ?? Infinity)<=512))return error("Invalid request");
    const ip=request.headers.get("CF-Connecting-IP");
    if(ip && !(await env.WRITES.limit({key:ip})).success)return error("Too many attempts. Try again in a minute.",429);
    const data=await request.json().catch(()=>null);
    if(map){
      if(!data||!["launch","victory"].includes(data.action))return error("Invalid mission");
      if(/bot|crawler|spider|headless/i.test(request.headers.get("User-Agent")||""))return error("Solo flights only",403);
      const result=await env.HALL.getByName("galactic-war-v1").territory(data.action,data);
      return json(result,result.error?409:200);
    }
    if(!data || !tiers.includes(data.tier))return error("Invalid difficulty");
    if(start)return json(await board.begin(data.tier,!war&&data.evolve===true,data.countPlay===true && !/bot|crawler|spider|headless/i.test(request.headers.get("User-Agent")||"")));
    const {token,name,score,round}=data;
    if(typeof token!=="string" || token.length!==36 || typeof name!=="string" ||
       !/^[A-Z0-9 -]{1,10}$/.test(name) || !/[A-Z0-9]/.test(name) ||
       !Number.isSafeInteger(score) || score<=0 || !Number.isSafeInteger(round) || round<1)
      return error("Check your callsign and score.");
    const result=await board.submit(token,name.trim(),score,round,data.tier,war);
    return json(result,result.error?409:200);
  }
};

// One serialized SQLite owner for the global board. No account or IP stored.
export class Hall extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.sql=ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS runs(
      token TEXT PRIMARY KEY, started INTEGER, tier TEXT, evolve INTEGER, receipt TEXT);
      CREATE INDEX IF NOT EXISTS expiration ON runs(started);
      CREATE TABLE IF NOT EXISTS counters(id INTEGER PRIMARY KEY, total INTEGER NOT NULL);
      INSERT OR IGNORE INTO counters VALUES(1,0);
      CREATE TABLE IF NOT EXISTS scores(
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, score INTEGER,
      round INTEGER, tier TEXT, evolve INTEGER);
      CREATE INDEX IF NOT EXISTS ranked ON scores(tier,score DESC,id);`);
  }
  territory(action,data={}){
    return this.ctx.storage.transactionSync(()=>galaxy(this.sql,action,data));
  }
  plays(){
    return this.sql.exec("SELECT total FROM counters WHERE id=?",1).toArray()[0].total;
  }
  begin(tier,evolve,countPlay=false){
    const token=crypto.randomUUID(),now=Date.now();
    this.sql.exec("DELETE FROM runs WHERE started < ?",now-86400000);
    this.sql.exec("INSERT INTO runs VALUES(?,?,?,?,NULL)",token,now,tier,Number(evolve));
    if(countPlay)this.sql.exec("UPDATE counters SET total=total+1 WHERE id=1");
    return {token};
  }
  read(tier){
    return this.sql.exec("SELECT * FROM scores WHERE tier=? ORDER BY score DESC,id LIMIT 100",tier).toArray();
  }
  submit(token,name,score,round,tier,war=false){
    return this.ctx.storage.transactionSync(()=>{
      const [run]=this.sql.exec("SELECT * FROM runs WHERE token=?",token).toArray();
      if(!run || run.tier!==tier || Date.now()-run.started>86400000)
        return {error:"Run expired. Start a new flight."};
      if(run.receipt)return JSON.parse(run.receipt);
      // Sanity checks only. Scoring still runs in the browser.
      const seconds=(Date.now()-run.started)/1000, first=run.evolve?21:1;
      // The war board stores whole seconds of active flight in the progress column.
      const maxProgress=war?Math.ceil(seconds)+5:first+Math.floor(seconds/10);
      if(round<first || round>maxProgress || score>50000*(seconds+1)*round)
        return {error:"Score or round outside the flight limits."};
      const [entry]=this.sql.exec("INSERT INTO scores(name,score,round,tier,evolve) VALUES(?,?,?,?,?) RETURNING id",
        name,score,round,tier,run.evolve).toArray();
      const tierRank=this.read(tier).findIndex(row=>row.id===entry.id)+1;
      this.sql.exec("DELETE FROM scores WHERE tier=? AND id NOT IN (SELECT id FROM scores WHERE tier=? ORDER BY score DESC,id LIMIT 100)",tier,tier);
      const result={id:entry.id,tierRank};
      this.sql.exec("UPDATE runs SET receipt=? WHERE token=?",JSON.stringify(result),token);
      return result;
    });
  }
}