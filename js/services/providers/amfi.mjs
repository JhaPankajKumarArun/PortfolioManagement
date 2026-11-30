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
async function amfiLatest(pd){
 try{
 const r=await fetchWithTimeout('https://jhapankajkumararun.github.io/MutualFundDataHub/api/nav/latest.json?fresh='+Date.now(),{cache:'no-store'},20000);
 if(!r.ok)throw Error('DataHub HTTP '+r.status);
 return parseDataHubNav(await r.json(),pd);
 }catch(e){return directAmfiLatest(pd);}
}
async function indiaLatest(pd){try{return (await refreshManager.run('amfi',()=>amfiLatest(pd),{ttl:300000}))||null}catch(e){return null}}
export {amfiLatest,indiaLatest};
