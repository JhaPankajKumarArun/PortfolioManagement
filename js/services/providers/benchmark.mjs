import {fetchWithTimeout} from '../http.mjs';
const names=Object.freeze({nifty50:'NIFTY 50',nifty500:'NIFTY 500',midcap150:'NIFTY MIDCAP 150',smallcap250:'NIFTY SMALLCAP 250'});
const endpoints=['https://www.niftyindices.com/BackPage/getTotalReturnIndexString','https://www.niftyindices.com/Backpage.aspx/getTotalReturnIndexString'];
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function iso(d){const m=/^(\d{2})[ -]([A-Za-z]{3})[ -](\d{4})$/.exec(d);if(!m)return null;const i=months.findIndex(x=>x.toLowerCase()===m[2].toLowerCase());if(i<0)return null;const v=m[3]+'-'+String(i+1).padStart(2,'0')+'-'+m[1];return validDate(v)?v:null}
function validDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d}
function wire(d){return d.slice(8)+'-'+months[Number(d.slice(5,7))-1]+'-'+d.slice(0,4)}
export function validateRows(rows,asOf){if(!Array.isArray(rows)||rows.length<2||rows.some((x,i)=>!Array.isArray(x)||!validDate(x[0])||x[0]>asOf||typeof x[1]!=='number'||!Number.isFinite(x[1])||x[1]<=0||i&&x[0]<=rows[i-1][0]))throw Error('Invalid index history');return rows}
export function parseOfficialTri(payload,id,asOf){const name=names[id];if(!name)throw Error('Unsupported official index');const raw=Array.isArray(payload)?payload:typeof payload.d==='string'?JSON.parse(payload.d):payload.d;if(!Array.isArray(raw))throw Error('Unexpected NSE response');const rows=raw.map(r=>{if(String(r['Index Name']).trim().toUpperCase()!==name)throw Error('Index identity mismatch');const v=r.TotalReturnsIndex;if(typeof v!=='string'&&typeof v!=='number'||String(v).trim()==='')throw Error('Missing gross TRI');return [iso(r.Date),Number(v)]}).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));return validateRows(rows,asOf)}
export async function loadOfficialBenchmark(id,asOf){if(!names[id]||!validDate(asOf))throw Error('Official series not supported');const name=names[id],start='1995-01-01';const body=JSON.stringify({cinfo:"{'name':'"+name+"','startDate':'"+wire(start)+"','endDate':'"+wire(asOf)+"','indexName':'"+name+"'}"});let error;for(const endpoint of endpoints){try{const r=await fetchWithTimeout(endpoint,{method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body,cache:'no-store'},30000);if(!r.ok){if([401,403,429].includes(r.status))throw Object.assign(Error('Official endpoint HTTP '+r.status),{stop:true});throw Error('Official endpoint HTTP '+r.status)}return parseOfficialTri(await r.json(),id,asOf)}catch(e){if(e.stop)throw e;error=e}}throw error}
export function mergeBenchmarkRows(prior,next,asOf){const rows=new Map(prior||[]);for(const [d,v] of validateRows(next,asOf))rows.set(d,v);return validateRows([...rows].sort((a,b)=>a[0].localeCompare(b[0])),asOf)}
export async function loadBenchmark(id,asOf,cached){
 if(!names[id]||!validDate(asOf))throw Error('Unsupported official TRI index');
 const base='https://jhapankajkumararun.github.io/MutualFundDataHub/api/tri/';
 const get=async file=>{const r=await fetchWithTimeout(base+file,{cache:'no-cache',credentials:'omit'},15000);if(!r.ok)throw Error('DataHub HTTP '+r.status);return r.json()};
 const j=await get(id+'.json');if(j.id!==id||j.series!=='TRI'||j.source!=='NSE Indices gross TRI')throw Error('Unexpected benchmark series');
 let rows=mergeBenchmarkRows(cached?.data?.rows,j.rows,asOf);
 let latestStatus='unverified';try{const latest=await get('latest.json');if(latest.series==='TRI'&&latest.source===j.source){const x=latest.indices?.find(x=>x.id===id&&x.name===names[id]&&x.status==='validated');if(x&&validDate(x.date)&&x.date<=asOf&&Number.isFinite(x.tri)&&x.tri>0){const m=new Map(rows);m.set(x.date,x.tri);latestStatus='validated';rows=validateRows([...m].sort((a,b)=>a[0].localeCompare(b[0])),asOf)}}}catch(e){latestStatus='unavailable';}
 Object.defineProperty(rows,'freshness',{value:{latestStatus,date:rows.at(-1)?.[0]??null,ageDays:(Date.parse(asOf)-Date.parse(rows.at(-1)?.[0]))/864e5},enumerable:false});
 return rows;
}
