import {refreshManager} from '../refresh.mjs';
import {fetchWithTimeout} from '../http.mjs';
export function parseAmfiNav(body,pd){
 return body.split(/\r?\n/).flatMap(line=>{
 const c=line.split(';').map(v=>v.trim());if(!/^\d+$/.test(c[0])||![6,8].includes(c.length))return [];
 const nav=c.at(-2),date=c.at(-1);if(!Number.isFinite(Number(nav))||Number(nav)<=0||!pd(date))return [];
 return [{schemeCode:c[0],isinGrowth:c[1]==='-'?null:c[1],isinDivReinvestment:c[2]==='-'?null:c[2],schemeName:c.length===8?[c[3],c[4],c[5]].filter(Boolean).join(' - '):c[3],nav,date,official:true}];
 });
}
async function directAmfiLatest(pd){const r=await fetchWithTimeout('https://portal.amfiindia.com/spages/NAVAll.txt',{cache:'no-store'},20000);if(!r.ok)throw Error('AMFI HTTP '+r.status);const rows=parseAmfiNav(await r.text(),pd);if(!rows.length)throw Error('Invalid AMFI response');return rows}
export function parseDataHubNav(body,pd){
 if(body?.schema!==1||body.source!=='AMFI'||!Array.isArray(body.data)||body.data.length<1000)throw Error('Invalid DataHub NAV snapshot');
 const rows=body.data.filter(x=>/^\d+$/.test(String(x.schemeCode))&&Number.isFinite(Number(x.nav))&&Number(x.nav)>0&&pd(x.date)&&pd(x.date)<=new Date(Date.now()+19800000).toISOString().slice(0,10)).map(x=>({...x,official:true}));
 if(rows.length<1000)throw Error('Incomplete DataHub NAV snapshot');
 return rows;
}
export function mergeOfficialNav(direct,backup,pd){
 const rows=new Map();
 for(const x of [...direct,...backup]){
 const date=pd(x.date);
 if(!date||date>new Date(Date.now()+19800000).toISOString().slice(0,10))continue;
 const key=[String(x.schemeCode),x.isinGrowth||'',x.isinDivReinvestment||''].join('|');
 const old=rows.get(key);
 if(!old||date>pd(old.date))rows.set(key,x);
 }
 return [...rows.values()];
}
async function amfiLatest(pd){
 let direct=[],backup=[],directError,backupError;
 try{direct=await directAmfiLatest(pd);}catch(e){directError=e;}
 try{
 const r=await fetchWithTimeout('https://jhapankajkumararun.github.io/MutualFundDataHub/api/nav/latest.json?fresh='+Date.now(),{cache:'no-store'},20000);
 if(!r.ok)throw Error('DataHub HTTP '+r.status);
 backup=parseDataHubNav(await r.json(),pd);
 }catch(e){backupError=e;}
 let repository=[];
 try{
 const r=await fetchWithTimeout('https://raw.githubusercontent.com/JhaPankajKumarArun/MutualFundDataHub/main/data/nav/latest.json?fresh='+Date.now(),{cache:'no-store'},20000);
 if(!r.ok)throw Error('Snapshot HTTP '+r.status);
 repository=parseDataHubNav(await r.json(),pd);
 }catch(e){if(!backup.length)backupError=e;}
 const rows=mergeOfficialNav(direct,[...backup,...repository],pd);
 if(!rows.length)throw Error('Direct AMFI: '+(directError?.message||'no valid NAVs')+'; DataHub: '+(backupError?.message||'no valid NAVs'));
 return rows;
}
async function indiaLatest(pd){try{return (await refreshManager.run('amfi',()=>amfiLatest(pd),{ttl:300000}))||null}catch(e){return null}}
export {amfiLatest,indiaLatest};
