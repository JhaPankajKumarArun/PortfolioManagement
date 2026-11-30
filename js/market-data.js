const NHK='portfolio-navh-v1';let NH={},NHBUSY=false,NHMSG='',NHFAIL=0,NHPROG='',pf={mode:'gain',sel:'1M',from:''};try{NH=JSON.parse(localStorage.getItem(NHK))||{}}catch(e){}
const saveNH=()=>{try{localStorage.setItem(NHK,JSON.stringify(NH))}catch(e){NHMSG='Couldn’t save NAV history on this device.'}};
const mfHeld=C=>C.open.filter(h=>{const t=S.tx.find(x=>x.name===h.name);return t&&t.type==='mf'&&S.isin&&S.isin[h.name]});
function updatePerfUi(){const card=$('#history-quality');if(card){const status=card.querySelector('[role=status]'),button=card.querySelector('[data-a=navhgo]');if(status)status.textContent=NHBUSY?NHPROG:NHMSG;if(button){button.disabled=NHBUSY;button.textContent=NHBUSY?'Downloading NAV history…':'Retry fund NAV history'}}const w=$('#pfw'),daily=$('#overview-day-change');if(!w&&!daily)return;const C=calc();if(w)w.innerHTML=tab==='home'?overviewPerformance(C):perfBody(C);if(daily)daily.innerHTML=overviewDayChange(C)}
// Recover missing history per fund; successful downloads survive other failures.
const historyTargets=()=>[...new Set(S.tx.filter(t=>t.type==='mf'&&t.date<=today()).map(t=>t.name))].map(name=>({name}));
const historyGap=h=>{const rows=NH[h.name]?.d||[],end=S.pxd?.[h.name];return !rows.length||!!end&&(!rows.some(([d])=>d===end)||!rows.some(([d])=>d<end&&Date.parse(end)-Date.parse(d)<=7*86400000))};
const historyDue=h=>historyGap(h)||Date.now()-(NH[h.name]?.t||0)>432e5;
async function navhLoad(force=true){
 if(NHBUSY){updatePerfUi();return}if(navigator.onLine===false){NHMSG='You are offline. Connect to the internet and retry.';updatePerfUi();return}
 const H=historyTargets().filter(h=>force||historyDue(h));if(!H.length){NHMSG='No fund history requires refresh.';updatePerfUi();return}
 NHBUSY=true;NHMSG='';NHPROG='Finding your funds…';updatePerfUi();
 const owner=S,failed=[];let done=0;
 try{
 const need=H.filter(h=>!S.sc?.[h.name]);
 if(need.length){
 const sources=await Promise.allSettled([indiaLatest(),mfJson('https://api.mfapi.in/mf/latest')]);
 const all=sources.flatMap(x=>x.status==='fulfilled'&&Array.isArray(x.value)?x.value:[]);
 const normId=x=>String(x||'').trim().toUpperCase();
 const normName=x=>String(x||'').toLowerCase().replace(/\(\s*formerly[^)]*\)/gi,'').replace(/\b(?:plan|option)\b/g,'').replace(/\bgrowth\s+growth\b/g,'growth').replace(/[^a-z0-9]/g,'');
 if(S!==owner)return;
 for(const h of need){
 const id=normId(S.isin?.[h.name]),key=normName(h.name);
 const exact=all.filter(x=>id&&[x.isinGrowth,x.isinDivReinvestment,x.isin_growth,x.isin_div_reinvestment].some(v=>normId(v)===id));
 const canonical=x=>normName(x).replace(/midcapopportunitiesfund/g,'midcapfund').replace(/midcapfund/g,'midcapfund').replace(/growth$/,'');
 const nameMatches=all.filter(x=>{const n=x.schemeName||x.scheme_name||'';return key&&canonical(n)===canonical(h.name)&&/\bgrowth\b/i.test(n)&&!/\bidcw\b|dividend/i.test(n)&&(!id||[x.isinGrowth,x.isinDivReinvestment,x.isin_growth,x.isin_div_reinvestment].some(v=>normId(v)===id))});
 const matches=exact.length?exact:nameMatches;
 const codes=[...new Set(matches.map(x=>String(x.schemeCode??x.scheme_code??'')).filter(x=>/^\d+$/.test(x)))];
 if(codes.length===1){(S.sc=S.sc||{})[h.name]=codes[0];if(!id){const ids=[...new Set(matches.map(x=>normId(x.isinGrowth||x.isin_growth)).filter(x=>/^INF[A-Z0-9]{9}$/.test(x)))];if(ids.length===1)(S.isin=S.isin||{})[h.name]=ids[0]}}
 }
 }
 // Verified public scheme identities: NSE HSBC SSD and NCCL April 2026 circular.
 const verified=[['hsbcsmallcapfunddirectgrowth','151130','INF917K01QA1'],['pgimindiamidcapfunddirectgrowth','125307','INF663L01DV3'],['pgimindiamidcapopportunitiesfunddirectgrowth','125307','INF663L01DV3']];
 for(const h of H){if(S.sc?.[h.name])continue;const key=h.name.toLowerCase().replace(/\(\s*formerly[^)]*\)/gi,'').replace(/\b(?:plan|option)\b/g,'').replace(/[^a-z0-9]/g,'');const v=verified.find(x=>x[0]===key);if(!v)continue;const id=String(S.isin?.[h.name]||'').trim().toUpperCase();if(id&&id!==v[2])continue;(S.sc=S.sc||{})[h.name]=v[1];(S.isin=S.isin||{})[h.name]=v[2];}
 const q=H.slice();
 const worker=async()=>{while(q.length&&S===owner){const h=q.shift(),c=S.sc?.[h.name];try{
 if(!c)throw Error('No verified AMFI code / ISIN mapping');
 await refreshService.refreshManager.run('nav-history:'+c+':'+h.name,async()=>{
 const payload=await mfJson('https://api.mfapi.in/mf/'+encodeURIComponent(c)+'?startDate=1991-01-01',45000);
 const isin=String(S.isin?.[h.name]||'').trim().toUpperCase(),meta=payload.meta||{},ids=[meta.isin_growth,meta.isin_div_reinvestment].filter(Boolean).map(x=>String(x).trim().toUpperCase());
 if(String(meta.scheme_code)!==String(c)|| (isin&&!ids.includes(isin)))throw Error('NAV history scheme identity mismatch');
 const rows=toRows(payload).filter(r=>r[0]<=today()&&Number.isFinite(r[1])&&r[1]>0);
 if(!rows.length)throw Error('Empty history');
 if(S!==owner)return;
 const merged=new Map(NH[h.name]?.d||[]);for(const [d,p] of rows)merged.set(d,p);
 // AMC scheme summary 2022-23: 129220 and 151130 share INF917K01QA1.
 if(String(c)==='151130'&&isin==='INF917K01QA1'){
 try{const legacy=await mfJson('https://api.mfapi.in/mf/129220',45000),lm=legacy.meta||{},li=String(lm.isin_growth||'').trim().toUpperCase();
 if(String(lm.scheme_code)!=='129220'||(li&&li!==isin)||!/emerging businesses/i.test(lm.scheme_name||'')||!/direct/i.test(lm.scheme_name||'')||!/growth/i.test(lm.scheme_name||''))throw Error('Legacy scheme identity mismatch');
 const old=toRows(legacy).filter(([d,p])=>d<'2022-11-28'&&Number.isFinite(p)&&p>0);if(!old.length)throw Error('Empty legacy history');if(S!==owner)return;for(const [d,p] of old)if(!merged.has(d))merged.set(d,p);
 }catch(e){failed.push(h.name+' (legacy NAV: '+String(e?.message||e)+')')}
 }const currentDate=S.pxd?.[h.name],currentPrice=S.px?.[h.name];if(currentDate&&Number.isFinite(currentPrice)&&currentPrice>0)merged.set(currentDate,currentPrice);
 NH[h.name]={t:Date.now(),d:[...merged].sort((a,b)=>a[0].localeCompare(b[0]))};saveNH();
 const last=rows[rows.length-1];if(last&&(!S.pxd?.[h.name]||last[0]>S.pxd[h.name]))setPx(h.name,last[1],last[0]);
 },{force:force||historyGap(h),ttl:432e5,baseDelay:60000,maxDelay:600000});
 if(historyDue(h))failed.push(h.name);
 }catch(e){failed.push(h.name+' ('+String(e?.message||e)+')')}finally{done++;NHPROG='Checked '+done+' of '+H.length+' funds…';updatePerfUi()}}};
 await Promise.all([worker(),worker(),worker()]);
 if(S===owner){save();const coverage=integrity.historicalCoverage(S,NH,PWH,today());NHMSG=failed.length?'History still needs attention for '+failed.length+' fund(s): '+failed.join(', '):coverage.required>coverage.covered?(coverage.required-coverage.covered)+' historical snapshots still missing.':'Fund history checked successfully.';NHFAIL=failed.length?Date.now():0}
 }finally{NHBUSY=false;updatePerfUi();if(S===owner&&($('#history-quality')||tab==='home'||tab==='data'||tab==='time'||tab==='list'))render()}
}

/* Personal Wealth Analytics: local market-data cache and provider adapter. */
function pwTicker(name){const m=S.symbols||S.tickers||S.sym||{};let x=m[name];if(!x&&S.stockSymbols)x=S.stockSymbols[name];return typeof x==='string'?x.trim().toUpperCase():''}
function indiaCSV(text){return marketProviders.stocks.indiaCSV(text,pd,today())}
// Price basis is local cache metadata; legacy rows remain explicitly unknown.
const stockPriceBasis=new Map();
const stockPriceCutoff=new Map();
function readStockPriceBasis(data){const b=data?.priceBasis;return b==='raw'||b==='split-adjusted'?b:'unknown'}
async function indiaImport(kind,name,file,priceBasis='unknown',adjustedThrough=''){try{const owner=S,rows=indiaCSV(await file.text()),id=kind+':'+name;if(S!==owner)throw Error('Portfolio changed; retry import');if(kind==='stock'&&priceBasis==='split-adjusted'&&(!/^\d{4}-\d{2}-\d{2}$/.test(adjustedThrough)||!Number.isFinite(Date.parse(adjustedThrough))||new Date(adjustedThrough).toISOString().slice(0,10)!==adjustedThrough||adjustedThrough<rows.at(-1)[0]||adjustedThrough>today()))throw Error('Enter a verified adjustment cutoff on or after the last CSV date, no later than today');const data=kind==='stock'?{rows,priceBasis:readStockPriceBasis({priceBasis}),adjustedThrough:priceBasis==='split-adjusted'?adjustedThrough:null}:{rows};await pwPut(id,kind,data,'User-imported official CSV');if(S!==owner)throw Error('Portfolio changed; cached history retained, retry import');if(kind==='stock'){stockPriceBasis.set(name,data.priceBasis);stockPriceCutoff.set(name,data.adjustedThrough);PWH[name]=rows;const last=rows[rows.length-1];if(!S.pxd?.[name]||last[0]>=S.pxd[name]){const p=normalizeHistoricalPrice({price:last[1],date:last[0],name,type:'stock',basis:data.priceBasis,adjustedThrough:data.adjustedThrough,actions:S.corporateActions??[]});if(p!=null)setPx(name,p,last[0]);}save();PWSTATUS='Imported '+rows.length+' observations for '+name}else PBMMSG='Imported '+rows.length+' observations; latest '+rows[rows.length-1][0];render();updatePbmUi()}catch(e){toast('Import failed: '+e.message)}}
async function pwSyncStocks(force=false){PW_LAST=Date.now();if(force){PWSTATUS='Import exchange historical CSV for each stock below. Automatic exchange refresh is unavailable in this browser-only version.';render()}}
async function indiaLatest(){return amfiProvider.indiaLatest(pd)}
async function pwHydrate(){const a=await pwAll('stock');for(const x of a){const n=x.id.slice(6);if(x.data&&x.data.rows&&x.data.rows.length){stockPriceBasis.set(n,readStockPriceBasis(x.data));stockPriceCutoff.set(n,x.data.adjustedThrough??null);PWH[n]=x.data.rows}}}
async function pwCacheNav(){if(PWBUSY)return;PWBUSY=true;try{for(const n of Object.keys(NH||{})){const h=NH[n];if(h&&h.d&&h.d.length)try{await pwPut('nav:'+n,'nav',h,'MFAPI.in')}catch(e){recordError('cache')}}}finally{PWBUSY=false}}
function pwAuto(){if(document.visibilityState==='hidden'||Date.now()-PW_LAST<6*60*60*1000)return;pwSyncStocks(false);pwCacheNav()}


function navhEnsure(){if(NHBUSY||Date.now()-NHFAIL<6e5)return;const H=historyTargets();if(H.some(historyDue))navhLoad(false).catch(()=>recordError('promise'))}
