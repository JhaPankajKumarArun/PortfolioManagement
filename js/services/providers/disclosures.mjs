import {validateDisclosure} from '../../engines/overlap.mjs';
import {fetchJsonWithTimeout} from '../http.mjs';

const catalogURL='https://jhapankajkumararun.github.io/MutualFundDataHub/api/v1/holdings/catalog.json';
const schemeName=s=>String(s??'').trim().replace(/\s+/g,' ').toLowerCase();

export async function publicDisclosures(holdings,fetcher=fetch){
 const requested=holdings.map(holding=>typeof holding==='string'?{name:holding}:holding);
 const asOf=new Date().toISOString().slice(0,10);
 const available=new Map();
 let failures=0;
 const missing=()=>requested.filter(({name})=>!available.has(name)).map(({name})=>name);
 for(const url of [catalogURL,'./data/disclosures.json']){
  try{
   const options={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'};
   const catalog=fetcher===fetch?await fetchJsonWithTimeout(url,options,12000):await fetcher(url,options).then(r=>{
    if(!r.ok)throw Error('Disclosure HTTP '+r.status);
    return r.json();
   });
   if(!Array.isArray(catalog.rows)||(url===catalogURL&&catalog.schema!==1))throw Error('Invalid disclosure catalog');
   for(const {name,code} of requested){
    const candidates=catalog.rows.filter(row=>schemeName(row.scheme)===schemeName(name)&&
     (!row.providerScheme||schemeName(row.providerScheme)===schemeName(name))&&
     (!code||!row.code||String(row.code)===String(code))&&
     validateDisclosure(row,asOf));
    const latest=candidates.sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(latest&&(!available.has(name)||available.get(name).date<latest.date))available.set(name,{...latest,scheme:name});
   }
   if(!missing().length&&[...available.values()].every(row=>Date.now()-Date.parse(row.date)<=45*864e5))break;
  }catch{failures++}
 }
 return {rows:[...available.values()],failures,missing:missing()};
}
