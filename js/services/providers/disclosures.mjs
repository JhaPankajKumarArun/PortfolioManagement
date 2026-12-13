import {validateDisclosure} from '../../engines/overlap.mjs';
const base='https://raw.githubusercontent.com/Garuda8887/aerie-data/main/';
const normalize=s=>String(s).toLowerCase().replace(/\b(direct|regular)\s+(plan|growth)\b/g,' ').replace(/\b(direct|regular|growth|plan|option)\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
export function matchDisclosure(name,index){const matches=index.filter(x=>normalize(x.name)===normalize(name));return matches.length===1?matches[0]:null}
export function normalizeDisclosure(raw,entry,name){
 if(raw.id!==entry.id||raw.name!==entry.name||raw.asOf!==entry.asOf||!Array.isArray(raw.holdings)||!raw.source?.file)return null;
 const map=new Map();
 for(const h of raw.holdings){if(h.kind!=='equity')continue;if(!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(h.isin)||!Number.isFinite(h.pct)||h.pct<0)return null;if(h.pct===0)continue;const p=map.get(h.isin);if(p)p.weight+=h.pct;else map.set(h.isin,{isin:h.isin,name:h.name,weight:h.pct})}
 return {scheme:name,date:raw.asOf,source:raw.source.file,holdings:[...map.values()]};
}
async function aerieDisclosures(names,fetcher=fetch){
 const get=path=>readCatalog(base+path,fetcher);
 const catalog=await get('data/index.json');const index=Array.isArray(catalog)?catalog:catalog?.schemes;if(!Array.isArray(index))throw Error('Unsupported catalog format');
 // Fetch the entire available catalog, independent of the personal portfolio.
 const records=new Map(),queue=[...index];let failures=0;
 await Promise.all(Array.from({length:3},async()=>{while(queue.length){const e=queue.shift();if(!/^(?:data\/)?[a-zA-Z0-9_./-]+\.json$/.test(e.path)||e.path.includes('..')){failures++;continue}try{records.set(e.id,await get(e.path.startsWith('data/')?e.path:'data/'+e.path))}catch{failures++}}}));
 return {rows:names.map(name=>{const e=matchDisclosure(name,index);return e&&records.has(e.id)?normalizeDisclosure(records.get(e.id),e,name):null}).filter(Boolean),failures};
}

export async function publicDisclosures(names,fetcher=fetch){
 let rows=[],failures=0,diagnostics=null;
 try{const p=await directCharlie(names,fetcher);rows=p.rows;failures+=p.failures;diagnostics=p.diagnostics;}catch(e){failures++;console.warn('Charlie catalog',e.message)}
 try{const d=await readCatalog('./data/disclosures.json',fetcher);if(!Array.isArray(d.rows))throw Error('Invalid catalog');
 for(const name of names){const exact=d.rows.filter(x=>x.scheme===name);const candidates=exact.length?exact:d.rows.filter(x=>normalize(x.scheme)===normalize(name));const latest=candidates.filter(x=>validateDisclosure({...x,scheme:name},new Date().toISOString().slice(0,10))).sort((a,b)=>b.date.localeCompare(a.date)||Number(!b.code)-Number(!a.code))[0];if(latest&&validateDisclosure({...latest,scheme:name},new Date().toISOString().slice(0,10))){if(!rows.some(x=>x.scheme===name&&x.date>=latest.date)){rows=rows.filter(x=>x.scheme!==name);rows.push({...latest,scheme:name})}}}
 }catch{failures++}
 if(rows.length===names.length&&rows.every(x=>Date.now()-Date.parse(x.date)<=45*864e5))return {rows,failures,diagnostics,missing:[]};
 try{const fallback=await aerieDisclosures(names,fetcher);failures+=fallback.failures;for(const d of fallback.rows){if(!validateDisclosure(d,new Date().toISOString().slice(0,10)))continue;if(!rows.some(x=>x.scheme===d.scheme&&x.date>=d.date)){rows=rows.filter(x=>x.scheme!==d.scheme);rows.push(d)}}}catch{failures++}
 return {rows,failures,diagnostics,missing:names.filter(n=>!rows.some(r=>r.scheme===n))};
}

async function readCatalog(url,fetcher){let last;for(let attempt=0;attempt<2;attempt++){const controller=new AbortController();let timer;try{return await Promise.race([ (async()=>{const r=await fetcher(url,{cache:'no-store',credentials:'omit',signal:controller.signal});if(!r.ok)throw Error('Disclosure HTTP '+r.status);return await r.json()})(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Disclosure timeout'))},12000)})])}catch(e){last=e;if(String(e.message).includes('HTTP 404'))break}finally{clearTimeout(timer)}}throw last}

export function normalizeCharlie(raw,code,scheme,asOf){
 if(String(raw?.amfi_code)!==String(code)||typeof raw.scheme_name!=='string'||!raw.scheme_name.trim()||!Array.isArray(raw.holdings)||raw.total_holdings!==raw.holdings.length)return null;
 const map=new Map();
 for(const h of raw.holdings){
 if(typeof h.holding_type!=='string')return null;
 if(!/^(equity|equity shares|common stock)$/i.test(h.holding_type))continue;
 if(typeof h.position_side!=='string')return null;
 if(/^short$/i.test(h.position_side))continue;
 if(!/^long$/i.test(h.position_side)||!Number.isFinite(h.holding_pct)||h.holding_pct<0)return null;
 if(!h.holding_pct)continue;
 const p=map.get(h.isin)||{isin:h.isin,name:h.name,weight:0};p.weight+=h.holding_pct;map.set(h.isin,p);
 }
 const physical=raw.asset_allocation?.physical?.equity_pct;const sum=[...map.values()].reduce((s,h)=>s+h.weight,0);if(!Number.isFinite(physical)||physical<0||physical>100||Math.abs(sum-physical)>0.6)return null;
 const d={code:String(code),scheme,date:raw.as_of,source:'https://api.charliealpha.in/v1/mf/holdings/'+code,provider:'charlie-alpha',providerScheme:raw.scheme_name,holdings:[...map.values()],...(physical===0&&map.size===0?{equityStatus:'verified-zero'}:{})};
 return validateDisclosure(d,asOf)?d:null;
}

const charlieBase='https://api.charliealpha.in/v1/mf/';
function openCharlieCache(){return new Promise((resolve,reject)=>{const q=indexedDB.open('public-charlie-holdings-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('catalog');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Cache blocked'))})}
function cacheOp(db,mode,key,value){return new Promise((resolve,reject)=>{const tx=db.transaction('catalog',mode),s=tx.objectStore('catalog'),q=mode==='readonly'?s.get(key):s.put(value,key);tx.oncomplete=()=>resolve(q.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
async function directCharlie(names,fetcher){
 const registry=await readCatalog('./data/amfi-registry.json',fetcher);
 if(!Array.isArray(registry.schemes))throw Error('Invalid AMFI registry');
 const db=await openCharlieCache(),rows=[],diagnostics={accepted:0,errors:{},unmatched:[]};let failures=0;
 try{
 const state=await cacheOp(db,'readonly','state')||{records:[]};
 const records=new Map(state.records.map(x=>[x.code,x]));
 const today=new Date().toISOString().slice(0,10);
 for(const name of [...new Set(names)]){
 const exact=registry.schemes.filter(s=>s.name.trim().toLowerCase()===name.trim().toLowerCase());
 const matches=exact.length?exact:registry.schemes.filter(s=>normalize(s.name)===normalize(name));
 // Prefer direct growth when explicitly requested; never guess between different normalized schemes.
 const preferred=matches.filter(s=>/direct/i.test(s.name)&&/growth/i.test(s.name));
 const candidates=preferred.length?preferred:matches;
 const cached=[...records.values()].filter(x=>normalize(x.providerScheme||x.scheme)===normalize(name)&&validateDisclosure(x,today)).sort((a,b)=>b.date.localeCompare(a.date));
 let found=cached[0];
 if(!found||Date.now()-Date.parse(found.date)>35*864e5){
 for(const s of candidates.slice(0,3)){
 try{const raw=await readCatalog(charlieBase+'holdings/'+s.code,fetcher);const d=normalizeCharlie(raw,s.code,s.name,today);if(!d)throw Error('Invalid disclosure');if(!found||d.date>=found.date)found=d;records.set(d.code,d);break}
 catch(e){failures++;diagnostics.errors[e.message]=(diagnostics.errors[e.message]||0)+1;if(/HTTP (403|429)/.test(e.message))break}
 finally{await new Promise(r=>setTimeout(r,350))}
 }
 }
 if(found){rows.push({...found,scheme:name});diagnostics.accepted++}else diagnostics.unmatched.push(name);
 }
 await cacheOp(db,'readwrite','state',{...state,records:[...records.values()]});
 return {rows,failures,diagnostics};
 }finally{db.close()}
}
