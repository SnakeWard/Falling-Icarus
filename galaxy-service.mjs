import './engine/war-rules.js';
const R=globalThis.IcarusWarRules;

// This runs only in the dedicated galaxy instance of the existing SQLite-backed Hall.
export function galaxy(sql,action,data={},now=Date.now()){
    sql.exec(`CREATE TABLE IF NOT EXISTS galaxy(id INTEGER PRIMARY KEY, data TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sorties(token TEXT PRIMARY KEY, started INTEGER, season INTEGER,
            system INTEGER, amount INTEGER, credited INTEGER);`);
    const previous=sql.exec('SELECT data FROM galaxy WHERE id=1').toArray()[0]?.data;
    const board=R.advance(previous&&JSON.parse(previous),now);
    const result={board};
    if(action==='launch'){
        const {system,mission,tier,season}=data;
        const amount=R.reward(tier,mission);
        const s=Number.isInteger(system)&&R.systems[system];
        if(!s||!amount)
            return {error:'Unknown mission'};
        if(season!==board.season||!R.open(board,s))return {board,error:'Front changed. Choose a new destination.'};
        const token=crypto.randomUUID();
        sql.exec('DELETE FROM sorties WHERE started < ?',now-7200000);
        sql.exec('INSERT INTO sorties VALUES(?,?,?,?,?,NULL)',token,now,board.season,system,amount);
        sql.exec('UPDATE counters SET total=total+1 WHERE id=1');
        result.token=token;
    }else if(action==='victory'){
        if(typeof data.token!=='string'||data.token.length!==36)return {error:'Invalid flight'};
        const ticket=sql.exec('SELECT * FROM sorties WHERE token=?',data.token).toArray()[0];
        if(!ticket||now-ticket.started>7200000||ticket.season!==board.season)
            return {board,error:'Flight expired. Choose another front.'};
        // The client reports victory. The server owns eligibility, limits and one-use credit.
        if(now-ticket.started<45000)return {error:'Mission time too short'};
        if(ticket.credited===null){
            result.credited=R.apply(board,ticket.system,ticket.amount,now);
            sql.exec('UPDATE sorties SET credited=? WHERE token=?',result.credited,data.token);
        }else result.credited=ticket.credited;
    }else if(action!=='read')return {error:'Unknown action'};
    const encoded=JSON.stringify(board);
    if(previous!==encoded)sql.exec('INSERT OR REPLACE INTO galaxy VALUES(1,?)',encoded);
    return result;
}
