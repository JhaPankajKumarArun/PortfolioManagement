// Public scheme identity only. Never infer a different plan from a similar name.
const cleanId=x=>String(x??'').trim().toUpperCase();
const validId=x=>/^INF[A-Z0-9]{9}$/.test(x);
const codeOf=x=>String(x.schemeCode??x.scheme_code??'');
const idsOf=x=>[x.isinGrowth,x.isinDivReinvestment,x.isin_growth,x.isin_div_reinvestment].map(cleanId).filter(validId);
export function planName(name){
 return String(name??'').normalize('NFKC').toLowerCase().replace(/\(\s*formerly[^)]*\)/g,' ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\b(?:plan|option)\b/g,' ').replace(/\s+/g,' ').trim().replace(/\b(growth)(?:\s+growth)+$/,'$1');
}
// Explicit verified exceptions for catalog names that omit plan/option.
const exceptions=new Map([
 ['hsbc small cap fund direct growth',['151130','INF917K01QA1']],
 ['mirae asset aggressive hybrid fund direct',['134813','INF769K01DH9']],
 ['uti nifty next 50 index fund direct',['143341','INF789FC12T1']]
]);
export function resolveNavIdentity(catalog,{name,code,isin},pd,asOf){
 const id=cleanId(isin),key=planName(name),cached=String(code??'');
 const rows=catalog.filter(x=>/^\d+$/.test(codeOf(x))&&pd(x.date)&&pd(x.date)<=asOf&&Number.isFinite(Number(x.nav))&&Number(x.nav)>0);
 let matches=[],method='';
 if(validId(id)){matches=rows.filter(x=>idsOf(x).includes(id));method='isin';if(!matches.length)return {reason:'Valid ISIN absent from catalog'};}
 else {
  const alias=exceptions.get(key);
  if(alias){matches=rows.filter(x=>codeOf(x)===alias[0]&&idsOf(x).includes(alias[1]));method='verified alias';}
  if(!matches.length){matches=rows.filter(x=>planName(x.schemeName??x.scheme_name)===key&&key);method='exact plan name';}
  if(!matches.length)return {reason:'No verified plan identity'};
 }
 const latest=matches.map(x=>({...x,normalizedDate:pd(x.date)})).sort((a,b)=>b.normalizedDate.localeCompare(a.normalizedDate)||Number(!!b.official)-Number(!!a.official));
 const date=latest[0].normalizedDate;
 const current=latest.filter(x=>x.normalizedDate===date);
 const official=current.filter(x=>x.official);
 const preferred=official.length?official:current;
 const codes=[...new Set(preferred.map(codeOf))];
 if(codes.length!==1)return {reason:'Ambiguous current scheme codes'};
 if(new Set(preferred.map(x=>Number(x.nav))).size!==1)return {reason:'Conflicting NAVs for same date'};
 const row=preferred[0],ids=[...new Set(preferred.flatMap(idsOf))];
 return {row,code:codes[0],isin:validId(id)?id:ids.length===1?ids[0]:null,method,recovered:cached!==codes[0]};
}
