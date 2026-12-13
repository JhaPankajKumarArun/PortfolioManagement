import {fetchWithTimeout} from '../http.mjs';
const names=Object.freeze({nifty50:'NIFTY 50',nifty500:'NIFTY 500',midcap150:'NIFTY MIDCAP 150',smallcap250:'NIFTY SMALLCAP 250'});
function validDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d}
export function validateRows(rows,asOf){if(!Array.isArray(rows)||rows.length<2||rows.some((x,i)=>!Array.isArray(x)||!validDate(x[0])||x[0]>asOf||typeof x[1]!=='number'||!Number.isFinite(x[1])||x[1]<=0||i&&x[0]<=rows[i-1][0]))throw Error('Invalid index history');return rows}
export function mergeBenchmarkRows(prior,next,asOf){const rows=new Map(prior||[]);for(const [d,v] of validateRows(next,asOf))rows.set(d,v);return validateRows([...rows].sort((a,b)=>a[0].localeCompare(b[0])),asOf)}
export async function loadBenchmark(id,asOf,cached){
 if(!names[id]||!validDate(asOf))throw Error('Unsupported official TRI index');
 const base='https://jhapankajkumararun.github.io/MutualFundDataHub/api/tri/';
 const get=async file=>{const r=await fetchWithTimeout(base+file,{cache:'no-cache',credentials:'omit'},15000);if(!r.ok)throw Error('DataHub HTTP '+r.status);return r.json()};
 const j=await get(id+'.json');if(j.id!==id||j.series!=='TRI'||j.source!=='NSE Indices gross TRI')throw Error('Unexpected benchmark series');
 let rows=mergeBenchmarkRows(cached?.data?.rows,j.rows,asOf);
 if(id==='smallcap250'){
  try{
   const response=await fetchWithTimeout('./data/smallcap250-tri-2018-2020.json',{},5000);
   if(!response.ok)throw Error('Historical TRI backfill unavailable');
   const archive=await response.json();
   if(archive.id!==id||archive.source!==j.source)throw Error('Unexpected historical TRI series');
   rows=mergeBenchmarkRows(validateRows(archive.rows,asOf),rows,asOf);
  }catch{/* The current series remains usable if the local archive cannot load. */}
 }
 let latestStatus='unverified';try{const latest=await get('latest.json');if(latest.series==='TRI'&&latest.source===j.source){const x=latest.indices?.find(x=>x.id===id&&x.name===names[id]&&x.status==='validated');if(x&&validDate(x.date)&&x.date<=asOf&&Number.isFinite(x.tri)&&x.tri>0){const m=new Map(rows);m.set(x.date,x.tri);latestStatus='validated';rows=validateRows([...m].sort((a,b)=>a[0].localeCompare(b[0])),asOf)}}}catch(e){latestStatus='unavailable';}
 Object.defineProperty(rows,'freshness',{value:{latestStatus,date:rows.at(-1)?.[0]??null,ageDays:(Date.parse(asOf)-Date.parse(rows.at(-1)?.[0]))/864e5},enumerable:false});
 return rows;
}
