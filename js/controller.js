function navigationHub(kind){
 const planning=kind==='planning',C=calc();
 const items=planning?[['plan',uiViews.TT['plan'],'Explore future portfolio growth','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'],['sips',uiViews.TT['sips'],'Track recurring investments','<path d="M3 19h18M5 15l5-5 4 4 6-8M15 6h5v5"/>'],['swp',uiViews.TT['swp'],'Plan sustainable withdrawals','<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 9h18M15 14h3"/>'],['goal-create',uiViews.TT['goal-create'],'Set a financial target','<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'],['goal-funding',uiViews.TT['goal-funding'],'Check assets and monthly budget','<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h2M14 12h2M8 16h2M14 16h2"/>']]:[['wealth',uiViews.TT['wealth'],'Assets, liabilities and cash flow','<path d="M3 20h18M5 20V10h4v10M10 20V4h4v16M15 20v-7h4v7"/>'],['tax',uiViews.TT['tax'],'Capital gains and redemption estimates','<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>'],['data',uiViews.TT['data'],'Imports, diagnostics, backups and storage','<path d="M12 3l8 4v5c0 5-8 9-8 9s-8-4-8-9V7zM8 12l3 3 5-6"/>']];
 const hero=planning?`<div id="planning-goals" role="region" aria-label="Goal funding"><p class="mut">Loading saved goals…</p></div>`:`<p class="mut">Financial tools and local portfolio records.</p>`;
 return `<div class="hub">${hero}<h2>${planning?'Planning tools':'Manage your wealth'}</h2><div class="hub-list">${items.map(([key,title,description,path],i)=>`<button type="button" class="hub-link" data-t="${key}"><span class="hub-icon tone-${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg></span><span class="hub-copy"><strong>${title}</strong><small>${description}</small></span><span class="hub-chevron" aria-hidden="true">›</span></button>`).join('')}</div>${planning?'':globalThis.appearanceCard()}<p class="hub-foot">${planning?'Projections are illustrative, not guaranteed returns.':'Your portfolio records stay on this device.'}</p></div>`;
}
function sipOptimizationCard(total){return `<h2>SIP optimization</h2><div class='card pad'><p class='mut'>Recent recorded instalments are not confirmed mandates. Compare future contributions independently of existing holdings.</p><label>Monthly SIP (₹)<input id='so-monthly' type='number' min='0' value='${Number.isFinite(total)?Math.round(total):0}'></label><label>Years<input id='so-years' type='number' value='5' min='1' max='50'></label><label>Annual return (%)<input id='so-rate' type='number' value='8'></label><label>Annual SIP increase (%)<input id='so-step' type='number' value='10' min='0' max='30'></label><label>Annual inflation (%)<input id='so-inflation' type='number' min='0' max='30' step='0.5' value='${pl.inf}'></label><button type='button' class='btn' id='so-run'>Compare SIP scenarios</button><div id='so-result' role='status'></div><p class='mut'>Month-end contributions, annual step-up, constant assumed returns before taxes and fees. No automatic investment changes.</p></div>`}
document.addEventListener('click',async e=>{
 if(!e.target.closest('#so-run'))return;
 const out=document.getElementById('so-result');
 try{
 const {sipScenario,sipConsistency}=await import('./engines/sip-optimization.mjs');
 const read=k=>{const v=document.getElementById('so-'+k).value;return v.trim()===''?NaN:Number(v)};
 const inflation=read('inflation'),years=read('years');if(!Number.isFinite(inflation)||inflation<0||inflation>30){out.textContent='Enter inflation between 0% and 30%.';return;}
 const p=sipScenario({monthly:read('monthly'),years:read('years'),rate:read('rate'),step:read('step')});
 if(!p){out.textContent='Enter valid assumptions: 1–50 whole years, return −50% to 40%, step-up 0–30%, non-negative monthly SIP.';return}
 out.innerHTML=`<div class='ur'><span>Without step-up</span><div style='text-align:right'><b>${cr(p.flat)}</b>${realNote(p.flat,inflation,years)}</div></div><div class='ur'><span>With step-up</span><div style='text-align:right'><b>${cr(p.value)}</b>${realNote(p.value,inflation,years)}</div></div><div class='ur'><span>Additional projected corpus</span><div style='text-align:right'><b>${cr(p.extra)}</b>${realNote(p.extra,inflation,years)}</div></div><div class='ur'><span>Total contributions with step-up</span><b>${cr(p.invested)}</b></div><div class='ur'><span>Final-year monthly SIP</span><div style='text-align:right'><b>${cr(p.finalMonthly)}</b>${realNote(p.finalMonthly,inflation,years-1)}</div></div>`+sipConsistencyCards(sipConsistency(sips()));
 }catch{out.textContent='Unable to calculate SIP scenarios.'}
});
function historicalCoverageCard(){
 const q=integrity.historicalCoverage(S,NH,PWH,today()),pct=q.percent??0,missing=q.required-q.covered;
 const row=h=>`<details style='padding:10px 0;border-top:1px solid var(--line,#d6ddda)'><summary style='list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px'><span style='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px' title='${esc(h.name)}'>${esc(h.name)}</span><b style='font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums'>${h.percent===null?'N/A':h.percent.toFixed(1)+'%'}</b><span aria-hidden='true'>⌄</span></summary><div style='height:4px;border-radius:4px;background:rgba(128,128,128,.18);margin-top:7px;overflow:hidden'><div style='height:100%;width:${h.percent??0}%;background:var(--green,#16834b)'></div></div><p class='mut' style='font-size:12px;margin:6px 0 0'>${esc(h.name)} · ${h.covered}/${h.required} snapshots · ${h.latest?'Latest '+esc(h.latest)+(h.open&&h.age>7?' (stale)':''):'No cached history'}${h.missing.length?' · First missing '+esc(h.missing[0]):''}</p></details>`;
 const groups=[['Needs history',q.rows.filter(h=>h.percent!==null&&h.percent<100)],['Complete',q.rows.filter(h=>h.percent===100)],['Not applicable',q.rows.filter(h=>h.percent===null)]];
 return `<h2>Historical data coverage</h2><div class='card pad' id='history-quality'><div style='display:flex;align-items:baseline;justify-content:space-between;gap:8px'><b style='font-size:26px;font-variant-numeric:tabular-nums'>${q.percent===null?'N/A':pct.toFixed(2)+'%'}</b><span class='mut' style='font-size:12px'>${q.covered}/${q.required} snapshots</span></div><div role='progressbar' aria-label='Historical coverage' aria-valuenow='${pct}' aria-valuemin='0' aria-valuemax='100' style='height:7px;border-radius:6px;background:rgba(128,128,128,.18);overflow:hidden;margin:8px 0'><div style='height:100%;width:${pct}%;background:var(--green,#16834b)'></div></div><p class='mut' style='font-size:12px'>${missing} missing · Month-end and current holdings</p>${groups.filter(g=>g[1].length).map(([label,rows])=>`<details style='margin-top:12px'><summary style='font-weight:600;font-size:14px'>${label} (${rows.length})</summary><div style='margin-top:8px'>${rows.map(row).join('')}</div></details>`).join('')}<p class='mut' role='status'>${esc(NHBUSY?NHPROG:NHMSG)}</p><button class='btn ghost' data-a='navhgo' ${NHBUSY?'disabled':''}>Retry fund NAV history</button><details style='margin-top:10px'><summary class='mut' style='font-size:12px'>About coverage</summary><p class='mut'>Cached market history only. Checks month-end holdings and today using prices no more than seven calendar days old. This is not daily trading coverage or independent price verification. For missing stock history, use the stock CSV import below.</p></details></div>`;
}
function reconciliationCard(C){
 const exact=n=>typeof n==='number'&&Number.isFinite(n)?(n<0?'−':'')+'₹'+Math.abs(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}):'–';
 const d=today(),valid=!integrity.blockingIssues(integrity.auditTransactions(S.tx,d,S.corporateActions??[])).length;
 const q=integrity.reconcilePortfolio(S,C,d,valid?{realized:financialFeatures.realized({...S,tx:S.tx.filter(t=>t.date<=d)}),snapshot:snapAt(d,pxSeries(C))}:{});
 const labels={'missing-current-price':'Missing current price (transaction price fallback)','undated-price':'Price date unknown','future-price':'Price dated in the future','stale-price':'Price older than 7 calendar days','unit-mismatch':'Unit balance mismatch','portfolio-total-mismatch':'Portfolio totals mismatch','unexpected-holding':'Unexpected holding','asset-name-collision':'Asset name collision','invalid-transaction':'Invalid transaction','oversold':'Oversold holding','future-transaction':'Future transaction','fee-exceeds-proceeds':'Fee exceeds proceeds'};
 return `<details class='card pad'><summary>Financial reconciliation <span style='display:block;font-size:12px;font-weight:500;margin:6px 0 0 16px;color:${q.ready&&!q.issues.length&&(q.checks||[]).every(x=>x.passed)?"var(--green,#16834b)":"inherit"}'>${!q.ready?'Reconciliation failed':q.issues.length||(q.checks||[]).some(x=>!x.passed)?'Review required':'Balances reconciled · All checks passed'}</span></summary><p class='mut'>Read-only check of recorded cash flows, holding balances and price freshness. Includes tax sale and acquisition-cost checks and Time Machine cost reconciliation. Sale proceeds are money received after recorded selling fees, not profit. Realized gain is the profit or loss on sold investments. Does not verify prices against an exchange.</p><p><b>${q.ready?(q.issues.length?'Balances reconciled with warnings':'Balances reconciled'):'Reconciliation failed'}</b></p>${q.totals?[[ 'Purchase outflow',q.totals.bought],['Sale proceeds (capital + gain/loss)',q.totals.sold],['Current value',q.totals.value],['Remaining cost',q.totals.cost],['Realized gain',q.totals.realized],['Unrealized gain',q.totals.unrealized],['Total gain',q.totals.totalGain]].map(([k,v])=>`<div class='ur'><span>${k}</span><b>${exact(v)}</b></div>`).join(''):''}${(q.checks||[]).map(x=>`<div class='ur'><span>${esc(x.label)}</span><b>${x.passed?'Pass':'Mismatch'}</b></div>${x.passed?'':`<p class='mut'>Expected ${exact(x.expected)} · Actual ${exact(x.actual)}</p>`}`).join('')}${q.issues.map(x=>`<p class='mut'>${esc(labels[x.code]||x.code)}${x.name?' — '+esc(x.name):''}${x.row?' (row '+x.row+')':''}</p>`).join('')}</details>`;
}
const data=(C=calc())=>`<div class='data-sections'><p class='mut'>Portfolio records stay on this device. Keep an independent backup before replacing data.</p><details class='data-group' data-group='import' open><summary>Import transactions</summary>${impUI()}</details><details class='data-group' data-group='health' open><summary>Portfolio diagnostics</summary><h2>Data Health Center</h2>${reconciliationCard(C)}${historicalCoverageCard()}${overlapCard()}</details><details class='data-group' data-group='market'><summary>Market data & history</summary><h2>Market data cache</h2><div class='card pad'><p class='mut'>Historical market data is cached in IndexedDB on this device. Mutual-fund NAV history is matched using your saved ISIN. For stocks, import official NSE/BSE historical CSV files below. Use split-consistent prices.</p>${[...new Set(S.tx.filter(t=>t.type==='stock').map(t=>t.name))].map(n=>`<label style='display:block;margin:10px 0'>${esc(n)}<input data-sym='${esc(n)}' value='${esc(pwTicker(n))}' placeholder='e.g. RELIANCE.NS' autocapitalize='characters'><span>Historical price basis</span><select data-stock-basis><option value='unknown'>Unknown / not verified</option><option value='raw'>Raw trading close</option><option value='split-adjusted'>Split-adjusted close (splits only)</option></select><span>Verified adjustment cutoff (required for split-adjusted)</span><input type='date' data-stock-cutoff max='${today()}'><input type='file' accept='.csv,text/csv' data-india-stock='${esc(n)}'></label>`).join('')}<p class='mut' id='pwstatus'>${esc(PWSTATUS)}</p><button class='btn' data-a='pwrefresh' ${PWBUSY?'disabled':''}>Stock data import instructions</button></div></details><details class='data-group' data-group='backup' open><summary>Backup & restore</summary><h2>Backup</h2><div class='card pad'><p class='mut' style='margin-bottom:10px'>Your data lives in this browser only. Copy the backup text and keep it somewhere safe. Paste it back here to restore it on any device.</p><textarea id='bk' rows='6' spellcheck='false'>${esc(JSON.stringify(withLegacyGoals(localStorage,S)))}</textarea><div class='two'><button class='btn' data-a='copy'>Copy backup</button><button class='btn ghost' data-a='restore'>Restore from text</button></div><p class='msg' id='msg' role='status'></p></div></details><details class='data-group' data-group='application'><summary>Application health</summary><div class='card pad'><p class='mut'>Session-only diagnostic events. No transaction values, error messages, URLs or credentials are collected. A zero count does not guarantee correctness.</p><div id='app-health-report' role='status'></div><button type='button' class='btn ghost' id='app-health-refresh'>Refresh diagnostics</button><button type='button' class='btn ghost' id='app-health-clear'>Clear session diagnostics</button></div></details><details class='data-group' data-group='storage'><summary>Local storage health</summary><div class='card pad'><div id='storage-report' role='status'>Checking local storage…</div><button type='button' class='btn ghost' id='storage-check'>Refresh storage report</button><p class='mut'>Optional cleanup removes only duplicate provider NAV records in IndexedDB. It does not free localStorage directly or remove imported stock or index history.</p><button type='button' class='btn ghost' id='storage-clean-nav'>Remove cached provider NAV copies</button><p id='storage-clean-result' role='status'></p><p class='mut'>Browser storage can be cleared by device or browser settings. Keep an independent backup.</p></div></details><details class='data-group danger-zone' data-group='danger'><summary>Replace or erase portfolio</summary><p class='mut'>These actions replace your active portfolio. A local recovery checkpoint may remain; this is not secure deletion. Copy a backup first.</p><button class='btn ghost' data-a='sample'>Load sample data</button><button class='btn danger' data-a='clear'>Erase active portfolio</button></details></div>`;
function render(){const started=performance.now();try{armed='';const C=calc();const html=tab==='wealth'?wealthView(C,S):tab==='home'?home(C):tab==='attribution'?portfolioAttributionTile(C):tab==='portfolio-risk'?(C.open.length?portfolioRiskTile()+stressRiskTile(C):empty()):tab==='portfolio-allocation'?(C.open.length?assetClassCard()+allocationPlanner(C):empty()):tab==='planning'||tab==='more'?navigationHub(tab):tab==='list'?(C.open.length?list(C):empty()):(tab==='goal-create'||tab==='goal-funding')?goalPlanner(tab):tab==='plan'?plan(C):tab==='swp'?swpView(C):tab==='time'?timeView(C):tab==='sips'?sipView():tab==='tax'?taxView(C):data(C)+(tab==='data'?'<details class="data-group" data-group="benchmark-verification"><summary>Benchmark data verification</summary><div id="benchmark-diagnostics"></div></details>':'');
const issues=integrity.auditTransactions(S.tx,today(),S.corporateActions??[]);
uiViews.renderView({document,tab,html:(issues.length?'<p role="alert" class="err">'+integrity.integrityNotice(issues)+'</p>':'')+html,busy:LV.busy});rangeFill();if(tab==='list'){paintHoldingSelection();updateHoldingOverlap().catch(()=>{})}if(tab==='planning')updatePlanningDashboard();bmEnsureAll();navhEnsure();if(tab==='data'){refreshOverlap().catch(()=>{});updateStorageReport();updateAppHealth();benchmarkDiagnostics().catch(()=>{});}}finally{const elapsed=performance.now()-started;renderTiming.count++;renderTiming.last=elapsed;renderTiming.max=Math.max(renderTiming.max,elapsed)}}
const renderTiming={count:0,last:0,max:0};
function sheet(h){uiViews.showSheet(document,h)}
const closeSheet=()=>{uiViews.hideSheet(document);armed=''};
function sample(){const t=[];[['Parag Parikh Flexi Cap Fund',5000,52,.9],['UTI Nifty 50 Index Fund',4000,140,.7],['Motilal Oswal Midcap Fund',3000,85,1.2]].forEach(([n,a,p0,g])=>{for(let i=0;i<24;i++){const p=p0*(1+g/100*i+.01*Math.sin(i));t.push({type:'mf',side:'buy',name:n,date:new Date(Date.UTC(2024,i,5)).toISOString().slice(0,10),units:+(a/p).toFixed(3),price:+p.toFixed(2)})}});
[['Reliance Industries',10,2450],['HDFC Bank',25,1610],['Infosys',15,1520]].forEach(([n,u,p],i)=>t.push({type:'stock',side:'buy',name:n,date:`2024-0${i+3}-12`,units:u,price:p}));
const candidate={sample:true,goals:[],tx:t,px:{'Parag Parikh Flexi Cap Fund':78,'UTI Nifty 50 Index Fund':198,'Motilal Oswal Midcap Fund':128,'Reliance Industries':1280,'HDFC Bank':1000,'Infosys':1650}};try{persistReplacement(localStorage,candidate);S=candidate}catch{alert('Sample data could not be saved. Existing portfolio retained.');return}tab='home';render()}
const twice=(el,key,txt)=>{if(armed===key)return true;armed=key;el.textContent=txt;return false};
let IM={mode:'auto',res:null};
const AL={folio:['folio','folio_no','folio_number'],date:['date','trade_date','trade date','transaction date','order date','nav date','executed on'],name:['scheme name','scheme','fund name','fund','stock name','symbol','instrument','security','scrip','name'],side:['trade_type','trade type','transaction type','type','transaction','side','buy/sell','order type','action'],units:['units','quantity','qty','no. of units','shares'],price:['price','nav','rate','trade price','avg price','average price','purchase price'],amount:['amount','net amount','trade value','value'],fee:['fees','fee','charges','transaction charges','stamp duty','other charges']};
const NL=String.fromCharCode(10),CR=String.fromCharCode(13),TB=String.fromCharCode(9),DQ=String.fromCharCode(34);
function csv(t,dl){const r=[];let row=[],c='',q=false;const end=()=>{row.push(c);c='';if(row.some(x=>x.trim()))r.push(row);row=[]};for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch===DQ){if(t[i+1]===DQ){c+=DQ;i++}else q=false}else c+=ch}else if(ch===DQ)q=true;else if(ch===dl){row.push(c);c=''}else if(ch===NL||ch===CR){if(ch===CR&&t[i+1]===NL)i++;end()}else c+=ch}end();return r}
function pd(s){const p=String(s).trim().replace(/T[0-9].*$/,'').split(/[-/. ,]+/).slice(0,3);if(p.length<3)return null;let y,m,d;if(p[0].length===4){y=p[0];m=p[1];d=p[2]}else{d=p[0];m=p[1];y=p[2]}
if(isNaN(m)){const i='janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(String(m).slice(0,3).toLowerCase());if(i<0||i%3)return null;m=i/3+1}
y=+y;m=+m;d=+d;if(y<100)y+=2000;if(!(y>1990&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()))return null;return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
const num=s=>{let v=String(s==null?'':s).trim().replace(/[₹,\s]/g,'').replace(/−/g,'-');if(/^\(.*\)$/.test(v))v='-'+v.slice(1,-1);return parseFloat(v)};
const sd=s=>{s=String(s).toLowerCase();return /sell|redem|withdraw|switch.?out|sale/.test(s)?'sell':/buy|purchase|sip|switch.?in|invest|subscri|allot/.test(s)?'buy':null};
function impParse(txt){const L=txt.split(NL).find(l=>l.trim());if(!L)return{err:'Choose a file or paste some CSV text first.'};
const dl=[',',';',TB].map(d=>[d,L.split(d).length]).sort((a,b)=>b[1]-a[1])[0][0],R=csv(txt,dl),H=R[0].map(h=>{h=h.trim().toLowerCase();return h.charCodeAt(0)===65279?h.slice(1):h}),
ix=k=>{for(const a of AL[k]){const i=H.indexOf(a);if(i>=0)return i}for(const a of AL[k]){const i=H.findIndex(h=>h.startsWith(a));if(i>=0)return i}return -1},c={};for(const k in AL)c[k]=ix(k);
if(c.date<0||c.name<0||c.side<0||(c.units<0&&c.amount<0)||(c.price<0&&c.amount<0))return{err:'Couldn’t find the needed columns. Check the first row has headers like date, name, type, units and price.'};
const mfH=c.folio>=0||H.some(h=>/scheme|fund|nav|isin/.test(h)),fresh=[],skip=[],upd=[],matched=[];let dup=0;
const identity=t=>JSON.stringify([t.type,t.name,t.date,t.side,t.units,t.price]);
const folioOf=t=>t.type==='mf'?String(t.folio??'').replace(/\s*\/\s*/g,'/').trim():'';
const saved=new Map();
if(!S.sample)S.tx.forEach((t,i)=>{
 const key=identity(t);
 if(!saved.has(key))saved.set(key,new Map());
 const accounts=saved.get(key),folio=folioOf(t);
 if(!accounts.has(folio))accounts.set(folio,[]);
 accounts.get(folio).push(i);
});
R.slice(1).forEach((r,i)=>{const ln=i+2,name=(r[c.name]||'').trim(),date=pd(r[c.date]||''),side=sd(r[c.side]||'');let u=Math.abs(num(r[c.units])),p=num(r[c.price]);const a=Math.abs(num(r[c.amount]));
if(!(p>0)&&a>0&&u>0)p=a/u;if(!(u>0)&&a>0&&p>0)u=a/p;
if(!name||!date||!side||!(u>0)||!(p>0)){skip.push([ln,!name?'name is empty':!date?'date not recognised':!side?'not a buy or sell':'units or price missing']);return}
const knownTypes=new Set((S.sample?[]:S.tx).filter(t=>t.name===name).map(t=>t.type));
const hasFolio=!!r[c.folio]?.trim();
const type=IM.mode!=='auto'?IM.mode:hasFolio||mfH?'mf':knownTypes.size===1?[...knownTypes][0]:'stock';
if(hasFolio&&type!=='mf'){skip.push([ln,'A folio is present. Choose the mutual fund import mode.']);return}
if(IM.mode==='auto'&&!hasFolio&&knownTypes.size>1&&!mfH){skip.push([ln,'Asset type is ambiguous. Choose an import mode.']);return}
const feeText=(r[c.fee]??'').trim();
const feeValue=feeText.replace(/^₹\s*/,'').replace(/−/g,'-').replace(/^\((.+)\)$/,'-$1');
const fee=feeText?Math.abs(Number(feeValue.replaceAll(',',''))):0;
if(feeText&&(!/^[+-]?(?:\d+(?:\.\d*)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,2}(?:,\d{2})*,\d{3}(?:\.\d+)?|\.\d+)$/.test(feeValue)||!Number.isFinite(fee))){
 skip.push([ln,'Invalid transaction fee']);return;
}
const sip=side==='buy'&&/\bsip\b|systematic|\bsys\./i.test(r[c.side]||'');
const folio=folioOf({type,folio:r[c.folio]});
const trade={type,side,name,date,units:u,price:p,...(folio?{folio}:{}),...(fee?{fee}:{}),sip};
const accounts=saved.get(identity(trade)),matches=accounts?.get(folio);
if(matches?.length){
 const j=matches.shift();
 dup++;matched.push(ln);
 if(sip&&!S.tx[j].sip)upd.push(j);
 return;
}
if(accounts&&(folio?accounts.has(''):[...accounts.keys()].some(Boolean))){
 skip.push([ln,'Missing folio on an otherwise matching transaction. Reconcile before importing.']);
 return;
}
fresh.push(trade)});return{fresh,skip,dup,upd,matched}}
function importTradeRow(t){
 return `<p class='mut'>${esc(t.date)} ${t.side==='buy'?'Buy':'Sell'} ${esc(t.units)} ${esc(t.name)} at ₹${esc(Number.isFinite(t.price)?t.price.toFixed(4):t.price)}${t.folio?' · Folio '+esc(t.folio):''}${t.fee?' · Fees ₹'+esc(t.fee):''}</p>`;
}
function importIssueRow(x,opening){
 const t=x.t||{},units=Number.isFinite(t.units)?esc(t.units)+' units':'Units not recognized';
 const amount=Number.isFinite(t.amount)?' · Amount ₹'+esc(t.amount):'';
 const nav=Number.isFinite(t.nav)?' · NAV ₹'+esc(t.nav):'';
 const balance=Number.isFinite(t.balance)?' · Balance '+esc(t.balance)+' units':'';
 const details=x.description?' · '+esc(x.description):'';
 const source=x.line?' · Extracted row '+esc(x.line):'';
 const guidance=x.reason|| (x.code==='CAS reversal needs review'?'Review the original CAS entry; the app cannot safely account for this reversal or rejection.':
  x.code.startsWith('Unsupported')?'Review the original CAS distribution.':
  opening?.[t.name]>0?'CAS opening balance: '+opening[t.name].toFixed(3)+' units. Original purchase dates and costs are not in this statement.':
  'Review the affected transaction.');
 return `<p class='err'>${esc(x.code)}: ${esc(t.name||'Unknown holding')} · ${esc(t.date||'')} · ${units}${amount}${nav}${balance}${details}${source}. ${esc(guidance)}</p>${x.confirmNoNetCharge?`<div class='card pad'><p class='mut'>Matching SIP purchase: ${esc(x.confirmNoNetCharge.date)} · ₹${esc(x.confirmNoNetCharge.amount.toFixed(2))} · ${esc(x.confirmNoNetCharge.units)} units${x.confirmNoNetCharge.fee?' · Stamp duty/fees ₹'+esc(x.confirmNoNetCharge.fee.toFixed(2)):''}. Confirm only if your bank/statement verifies that the SIP was cancelled with no net debit or non-refundable charge.</p><button type='button' class='btn ghost' data-a='cas-confirm-cancelled' data-row='${esc(x.line)}'>Confirm failed SIP — no net charge</button></div>`:''}`;
}
function impPrev(){const r=IM.res;if(!r)return '';if(r.err)return `<p class='err'>${esc(r.err)}</p>`;
return `<div class='card' style='margin-top:12px;padding:14px 16px'>${r.partialWarning?`<p class='err'>${esc(r.partialWarning)}</p>`:''}<p><b>${r.fresh.length} new</b> transactions ready${r.dup?`, ${r.dup} already in your portfolio`:''}${r.skip.length?`, ${r.skip.length} rows skipped`:''}.</p>${r.fresh.slice(0,4).map(importTradeRow).join('')}
${r.fresh.length>4?`<details><summary>Review remaining ${r.fresh.length-4} transactions</summary>${r.fresh.slice(4).map(importTradeRow).join('')}</details>`:''}
${r.matched?.length?`<details><summary>Matching CSV rows</summary><p>${r.matched.join(', ')}</p></details>`:''}
${r.skip.map(([line,reason])=>`<p class='mut l'>Row ${esc(line)} · ${esc(reason)}</p>`).join('')}
${(r.unresolved||[]).map(x=>importIssueRow(x,r.opening)).join('')}${r.unresolved?.length?`<p class='mut'>Import blocked to protect existing balances. Review flagged distributions or reversals against the original statement. For missing opening balances, request a CAS from the first investment date or import the original purchase lots using CSV.</p>${r.unresolved.every(x=>x.code==='oversold'&&r.opening?.[x.t?.name]>0)?`<button class='btn ghost' data-a='caspartial'>Preview validated transactions only</button>`:''}`:r.fresh.length||(r.upd||[]).length||r.migration?.length||r.amountUpdates?.length||r.fupd?.length||Object.keys(r.px||{}).length?`<button class='btn' data-a='impgo'>${[r.amountUpdates?.length?'correct '+r.amountUpdates.length+' CAS amounts':'',r.migration?.length?'assign '+r.migration.length+' folios':'',r.fresh.length?'Import '+r.fresh.length+' new':'',(r.upd||[]).length?'tag '+new Set(r.upd).size+' as SIP':'',(r.fupd||[]).length?'add stamp duty to '+r.fupd.length:'',r.px&&Object.keys(r.px).length?'refresh '+Object.keys(r.px).length+' prices':''].filter(Boolean).join(', ').replace(/^./,c=>c.toUpperCase())}</button>`:''}</div>`}
function impUI(){return `<h2>CAS synchronization</h2><div class='card pad'><p class='mut'>Request a detailed statement including zero-balance folios and all transactions since your first investment. Complete authentication on the official provider website.</p><div class='two'><a class='btn ghost' href='https://www.camsonline.com/Investors/Statements/Consolidated-Account-Statement' target='_blank' rel='noopener noreferrer'>Request CAMS CAS</a><a class='btn ghost' href='https://mfs.kfintech.com/investor/General/ConsolidatedAccountStatement' target='_blank' rel='noopener noreferrer'>Request KFintech CAS</a></div><p><a href='https://www.mfcentral.com/' target='_blank' rel='noopener noreferrer'>Open MFCentral</a></p><p class='mut'>After receiving the PDF, select it below and review the import. Automatic email retrieval is not connected.</p></div><h2>Import a CAS statement</h2><div class='card pad'><p class='mut' style='margin-bottom:10px'>Upload the detailed CAS PDF (the one with transactions) from CAMS, KFintech or MFCentral. It is read inside your browser and the file is never uploaded anywhere. The password only opens the file and is not saved.</p><label>CAS PDF<input id='pdff' type='file' accept='.pdf,application/pdf'></label><label>PDF password<input id='pdfp' type='password' autocomplete='off' placeholder='The one you set when requesting it'></label><button class='btn' data-a='pdfgo'>Read statement</button><p class='msg' id='pdfm' role='status'></p></div><h2>Or import a CSV</h2><div class='card pad'><p class='mut' style='margin-bottom:10px'>Upload or paste a CSV from your broker or fund statement. Column names are matched automatically. It needs a date, name, buy or sell, quantity and price (or amount). Include the folio number for mutual funds to match transactions by account.</p><div class='seg'>${[['auto','Detect'],['mf','Mutual funds'],['stock','Stocks']].map(([k,t])=>`<button data-im='${k}' class='${IM.mode===k?'on':''}'>${t}</button>`).join('')}</div><label>CSV file<input id='csvf' type='file' accept='.csv,.txt,text/csv'></label><label>Or paste CSV text<textarea id='csvt' rows='4' spellcheck='false' placeholder='date,name,type,units,price'></textarea></label><button class='btn' data-a='imppv'>Preview import</button></div><div id='imp'>${impPrev()}</div>`}
function clearImportPreview(){
 IM.res=null;
 const panel=document.getElementById('imp');
 if(panel)panel.replaceChildren();
}
document.addEventListener('input',e=>{if(e.target.id==='csvt')clearImportPreview()});
document.addEventListener('click',e=>{const el=e.target.closest('[data-im],[data-a=imppv],[data-a=impgo]');if(!el)return;if(el.dataset.im){clearImportPreview();IM.mode=el.dataset.im;el.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===el))}else if(el.dataset.a==='imppv'){IM.res=impParse($('#csvt').value);$('#imp').innerHTML=impPrev()}else if(IM.res&&IM.res.fresh){if(IM.res.unresolved?.length)return;const migration=IM.res.migration||[],amountUpdates=IM.res.amountUpdates||[];if((migration.length||amountUpdates.length)&&!confirm('Reconcile '+migration.length+' folios and '+amountUpdates.length+' exact CAS amounts? A recovery backup will be retained.'))return;const combined=[...(S.sample?[]:S.tx).map((t,i)=>{const m=migration.find(x=>x[0]===i);const a=amountUpdates.find(x=>x[0]===i);return {...t,...(m?{folio:m[1]}:{}),...(a?{price:a[1],casNav:a[2]}:{})}}),...IM.res.fresh];const issues=integrity.blockingIssues(integrity.auditTransactions(combined,today(),S.corporateActions||[]));if(issues.length){const p=document.createElement('p');p.className='err';p.textContent='Import blocked: '+issues.map(x=>x.code+' ('+(combined[x.row-1]?.name||'unknown')+' · '+(combined[x.row-1]?.date||'')+' · '+(combined[x.row-1]?.units||0)+' units)').join(', ');$('#imp').appendChild(p);return}const next=S.sample?{tx:combined,px:{}}:{...S,tx:combined,px:{...S.px},pxd:{...S.pxd},ppx:{...S.ppx}};
for(const i of IM.res.upd||[])if(next.tx[i])next.tx[i].sip=true;
for(const [i,fee] of IM.res.fupd||[])if(next.tx[i]&&!next.tx[i].fee)next.tx[i].fee=fee;
for(const [name,price] of Object.entries(IM.res.px||{})){
 const date=IM.res.pxd?.[name]||today();
 setPx(name,price,date,next);
}
if(IM.res.isins)next.isin={...next.isin,...IM.res.isins};
try{
 const persist=migration.length||amountUpdates.length||S.sample?persistReplacement:persistPortfolio;
 persist(localStorage,next);
}catch(error){
 const p=document.createElement('p');
 p.className='err';p.setAttribute('role','alert');
 p.textContent=error.name==='PortfolioConflictError'?'Another tab changed your portfolio. Reload before importing.':'Import could not be saved. Your portfolio is unchanged. Check available storage and retry.';
 $('#imp').appendChild(p);return;
}
S=next;
IM.res=null;tab='home';render();scrollTo(0,0);setTimeout(()=>liveRefresh(true),300)}});
/* pdf.js is bundled inside this page (lazy-loaded on first use), so no network is needed */
let pdfLoading;
function loadPdf(){
 if(!pdfLoading)pdfLoading=(async()=>{
  const pdf=await import(new URL('./js/vendor/pdf.min.mjs',document.baseURI).href);
  pdf.GlobalWorkerOptions.workerSrc=new URL('./js/vendor/pdf.worker.min.mjs',document.baseURI).href;
  return pdf;
 })().catch(e=>{pdfLoading=null;throw e});
 return pdfLoading;
}
async function pdfText(buf,pw,progress=()=>{}){progress('Loading PDF reader…');const pdf=await loadPdf();const task=pdf.getDocument({data:new Uint8Array(buf),password:pw||undefined,isEvalSupported:false,enableXfa:false,useWasm:false,useWorkerFetch:false});try{const doc=await task.promise,out=[];progress('Reading 0 of '+doc.numPages+' pages…');
const read=async n=>{const page=await doc.getPage(n);const tc=await page.getTextContent(),out=[],it=tc.items.filter(i=>i.str.trim()).map(i=>[i.transform[5],i.transform[4],i.str.trim()]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);let ln=[],ly=0;const flush=()=>{if(ln.length)out.push(ln.sort((a,b)=>a[1]-b[1]).map(x=>x[2]).join(' '));ln=[]};
it.forEach(x=>{if(ln.length&&Math.abs(ly-x[0])>2.5)flush();if(!ln.length)ly=x[0];ln.push(x)});flush();page.cleanup();return out};
for(let n=1;n<=doc.numPages;n+=2){const pages=await Promise.all(Array.from({length:Math.min(2,doc.numPages-n+1)},(_,i)=>read(n+i)));for(const lines of pages)out.push(...lines);progress('Reading '+Math.min(n+1,doc.numPages)+' of '+doc.numPages+' pages…');await new Promise(resolve=>setTimeout(resolve,0));}return out}finally{await task.destroy()}}

function cleanName(n){n=n.replace(/^\s*(?:[A-Z0-9]+\s+)*[A-Z0-9]+\s*-\s*(?=[A-Za-z])/,'').replace(/\(\s*non\s*-?\s*demat\s*\)/ig,'').replace(/\s*-\s*/g,' - ').trim();n=n.replace(/^\s*(?:\d+\s+)?[A-Z0-9]{2,12}\s*-\s*(?=[A-Za-z])/,'').replace(/\(\s*(?:non\s*demat|demat)\s*\)/ig,'').trim();const lo=n.toLowerCase();let c=n.length;for(const m of ['(advisor','(non','(demat','(formerly']){const i=lo.indexOf(m);if(i>0&&i<c)c=i}n=n.slice(0,c).trim();while(n.endsWith('-')||n.endsWith(' '))n=n.slice(0,-1);const j=n.indexOf('-');if(j>=4&&j<=10&&/^[A-Z0-9]+$/.test(n.slice(0,j)))n=n.slice(j+1).trim();return n}
// CAS transaction rows conventionally end in amount, units, NAV, and running balance.
// Require all four numeric columns before concluding that a reversal is a no-op.
function casReviewFields(tokens){
 const tail=tokens.slice(-4);
 if(tokens.length<6||tail.some(s=>!(/^(?:\(\d+(?:,\d+)*(?:\.\d+)?\)|[-−]?\d+(?:,\d+)*(?:\.\d+)?)$/).test(s)))return null;
 const vals=tail.map(s=>{
  const v=s.replace(/,/g,'').replace(/−/g,'-');
  return Number(v.startsWith('(')?'-'+v.slice(1,-1):v);
 });
 if(!vals.every(Number.isFinite)||vals[2]<0||vals[3]<0)return null;
 return {amount:vals[0],units:vals[1],nav:vals[2],balance:vals[3]};
}
// A rejected SIP is a cancellation of the identified allotment, not a sale.
// Pair only explicit negative SIP rejections with a unique earlier positive SIP in
// the same named scheme and folio; verify every intervening reported unit balance.
function reconcileCasSipRejections(rows,facts,unhandled,skip,confirmedNoCharge){
 const nearUnits=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-6;
 const nearMoney=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-7;
 const sameAccount=(a,b)=>a.name===b.name&&String(a.folio??'')===String(b.folio??'');
 const isSip=s=>/\b(?:systematic\s+investment|sip)\b/i.test(s);
 const signedRejection=x=>x.code==='CAS reversal needs review'&&isSip(x.description)&&x.t.amount<0&&x.t.units<0&&x.t.nav>0;
 const cancelled=new Set();
 for(const issue of unhandled){
  if(!signedRejection(issue))continue;
  const t=issue.t;
  if(!t.folio){issue.reason='SIP rejection has no identified folio. Review the original statement.';continue}
  const accountRows=rows.filter(r=>sameAccount(r,t)&&facts.get(r)?.line<issue.line&&!cancelled.has(r));
  const candidates=accountRows.filter(r=>{
   const m=facts.get(r),f=m?.fields,days=(Date.parse(t.date)-Date.parse(r.date))/864e5;
   return r.side==='buy'&&r.sip&&isSip(m.label)&&f?.amount>0&&f.units>0&&
    days>=0&&days<=45&&nearUnits(f.units,-t.units)&&nearMoney(f.nav,t.nav);
  });
  if(candidates.length!==1){issue.reason=candidates.length?'More than one matching SIP purchase was found; cancellation is ambiguous.':'No matching positive SIP purchase (same folio, units and NAV) was found within the previous 45 days. Import the detailed CAS containing both entries.';continue}
  const purchase=candidates[0],meta=facts.get(purchase),f=meta.fields;
  const priorBalance=f.balance-f.units;
  let balance=f.balance;
  let verified=priorBalance>=-1e-6&&(meta.before===null||nearUnits(meta.before,priorBalance));
  const later=accountRows.filter(r=>facts.get(r).line>meta.line);
  // Do not remove a lot that may already have participated in another sale.
  for(const r of later){
   const m=facts.get(r),v=m.fields;
   if(r.side!=='buy'||!v||v.units<=0||v.amount<=0||r.date<purchase.date||r.date>t.date||(m.before!==null&&!nearUnits(m.before,balance))||!nearUnits(v.balance,balance+v.units)){verified=false;break}
   balance=v.balance;
  }
  if(unhandled.some(other=>other!==issue&&sameAccount(other.t||{},t)&&other.line>meta.line&&other.line<issue.line))verified=false;
  if(!verified||(issue.before!==null&&!nearUnits(issue.before,balance))||!nearUnits(t.balance,balance+t.units)){
   issue.reason='A matching SIP was found, but its running unit balances or intervening transactions cannot be reconciled safely.';continue
  }
  // Older app versions may already contain one or both legs. Never silently
  // delete/change saved transactions or import the other leg a second time.
  const stored=(S.sample?[]:S.tx).some(r=>r.type==='mf'&&r.name===t.name&&(!r.folio||r.folio===t.folio)&&
    ((r.side==='buy'&&r.date===purchase.date&&nearUnits(r.units,purchase.units))||
     (r.side==='sell'&&r.date===t.date&&nearUnits(r.units,-t.units))));
  if(stored){issue.reason='A matching purchase or reversal is already saved in your portfolio. Reconcile the existing history before cancelling it; no stored transaction was changed.';continue}
  if(issue.sameDayDuty&&later.length){issue.reason='A stamp-duty entry near the reversal may belong to an intervening purchase. Review the original statement before importing.';continue}
  const cashMismatch=!nearMoney(f.amount,-t.amount);
  const possibleCharge=(purchase.fee||0)>0||issue.sameDayDuty||cashMismatch;
  if(possibleCharge&&!confirmedNoCharge.includes(issue.line)){
   issue.reason='Matching SIP and unit balances verified. The cash amounts or possible stamp duty need a local no-net-charge confirmation.';
   issue.confirmNoNetCharge={date:purchase.date,amount:f.amount,units:f.units,fee:purchase.fee||0};
   continue
  }
  cancelled.add(purchase);issue.cancelled=true;
  skip.push([meta.line,'Cancelled SIP allotment matched to rejection at row '+issue.line+'; no investment or redemption recorded.']);
  skip.push([issue.line,'Cancelled SIP rejection matched to purchase at row '+meta.line+'.'+(possibleCharge?' No net debit or charge confirmed locally.':' No net amount or units.')]);
 }
 for(let i=rows.length-1;i>=0;i--)if(cancelled.has(rows[i]))rows.splice(i,1);
 for(let i=unhandled.length-1;i>=0;i--)if(unhandled[i].cancelled)unhandled.splice(i,1);
}
function casParse(L,confirmedNoCharge=[]){const rows=[],px={},isins={},pxd={},opening={},unhandled=[],skip=[],facts=new WeakMap();let cur='',prev='',folio='',reportedBalance=null;const nn=s=>num(String(s).split('(').join('').split(')').join(''));
L.forEach((l,i)=>{l=l.replace(/\s+/g,' ').trim().replace(/ISIN\s*:\s*/i,'ISIN: ').replace(/^(\d{1,2})\s*-\s*([A-Za-z]{3})\s*-\s*(\d{4})/,'$1-$2-$3').replace(/\(\s+([\d,.]+)\s*\)/g,'($1)').replace(/\(([\d,.]+)\s+\)/g,'($1)');const tk=l.split(' ').filter(Boolean),k=l.indexOf('ISIN:');
const fm=l.match(/\bFolio\s*(?:No\.?|Number)?\s*[:.]?\s*([0-9]+(?:\s*\/\s*[0-9]+)?)/i);if(fm){folio=fm[1].replace(/\s/g,'');cur='';reportedBalance=null;prev=l;return}
if(k>0){reportedBalance=null;let nm=l.slice(0,k).trim();if(nm.length<8)nm=(prev+' '+nm).trim();cur=cleanName(nm);let is=l.slice(k+5).trim().split('(')[0].trim().split(' ')[0];if(is.length<12&&L[i+1])is+=L[i+1].split('(')[0].trim().split(' ')[0];is=is.toUpperCase();if(/^INF[A-Z0-9]{9}$/.test(is)){const matches=Object.keys(S.isin||{}).filter(n=>String(S.isin[n]).toUpperCase()===is);if(matches.length===1)cur=matches[0];else if(!matches.length){const prior=Object.keys(isins).find(n=>isins[n]===is);if(prior)cur=prior;}isins[cur]=is;}const key=n=>cleanName(n).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/directplan/g,'direct').replace(/regularplan/g,'regular').replace(/growthoption/g,'growth');const candidates=[...new Set(S.tx.filter(t=>t.type==='mf').map(t=>t.name))].filter(n=>key(n)===key(cur)&&(!S.isin?.[n]||!isins[cur]||S.isin[n]===isins[cur]));if(candidates.length===1&&candidates[0]!==cur){const id=isins[cur];delete isins[cur];cur=candidates[0];if(id)isins[cur]=id;}prev=l;return}
const ob=l.match(/Opening\s+Unit\s+Balance\s*:\s*([\d,]+(?:\.\d+)?)/i);if(ob&&cur){reportedBalance=nn(ob[1]);opening[cur]=(opening[cur]||0)+reportedBalance;prev=l;return}
if(l.includes('NAV on')&&!/^\d{1,2}-[A-Za-z]{3}-\d{4}/.test(l)){const a=tk.indexOf('NAV'),b=tk.indexOf('INR',a);if(cur&&a>0&&b>0){const v=nn(tk[b+1]);if(v>0){px[cur]=v;const dd=pd(String(tk[a+2]).split(':').join(''));if(dd)pxd[cur]=dd}}prev=l;return}
const d=tk[0]?.split('-').length===3?pd(tk[0]):null;
if(d&&cur){
 const description=l.slice(tk[0].length);
 const distribution=/\b(?:IDCW|dividend|income distribution cum capital withdrawal)\b/i.test(description);
 const reinvestment=/\breinvest/i.test(description);
 const payment=/\b(?:pay[ -]?out|paid|payment)\b/i.test(description);
 const ordinaryTrade=/\b(?:purchase|redemption|switch|SIP|STP|SWP)\b/i.test(description);
 const code=/\b(?:reversal|reject(?:ed|ion)?)\b/i.test(description)?'CAS reversal needs review':
  distribution&&(reinvestment||payment||!ordinaryTrade)?(reinvestment?'Unsupported reinvested distribution':'Unsupported cash distribution'):null;
 if(code){
   const fields=casReviewFields(tk);
   const label=fields?tk.slice(1,-4).join(' ').trim():'';
   // Only explicit zero cash and zero units are innocuous. Do not infer zero
   // from missing PDF text, or ignore a potentially associated stamp duty.
   const next=(L.slice(i+1).find(line=>line.trim())||'').replace(/\s+/g,' ').trim().replace(/^(\d{1,2})\s*-\s*([A-Za-z]{3})\s*-\s*(\d{4})/,'$1-$2-$3');
   const nextDate=pd(next.split(' ')[0]);
   const sameDayDuty=/stamp duty/i.test(next)&&(!nextDate||nextDate===d);
   if(code==='CAS reversal needs review'&&fields&&/\b(?:reversal|reject(?:ed|ion)?)\b/i.test(label)&&fields.amount===0&&fields.units===0&&(reportedBalance===null||Math.abs(fields.balance-reportedBalance)<=1e-9)&&!sameDayDuty){
    skip.push([i+1,'Nonfinancial CAS reversal/rejection: explicit zero amount and zero units.']);
   }else{
    unhandled.push({code,t:{name:cur,date:d,folio,...(fields||{})},description:label||(/\breversal\b/i.test(description)?'Reversal':code==='CAS reversal needs review'?'Rejection':'Distribution'),line:i+1,before:reportedBalance,sameDayDuty});
   }
   reportedBalance=fields?.balance??null;prev=l;return
  }
}
if(d&&cur&&l.includes('Stamp Duty')){const f=nn(tk[tk.length-1]),r0=rows[rows.length-1];if(r0&&r0.name===cur&&(r0.folio??'')===folio&&r0.date===d&&f>0)r0.fee=(r0.fee||0)+f;prev=l;return}
if(d&&cur){const before=reportedBalance,fields=casReviewFields(tk);reportedBalance=fields?.balance??null;const t=tk.slice(-4);if(t.length===4&&t.every(s=>/^\(?[-−]?[\d,]+(?:\.\d+)?\)?$/.test(s)&&Number.isFinite(nn(s)))){const sell=t[0][0]==='('||t[1][0]==='('||t[1][0]==='-',u=Math.abs(nn(t[1])),a=Math.abs(nn(t[0]));let p=nn(t[2]);if(!(p>0)&&u>0)p=a/u;if(u>0&&p>0){const row={type:'mf',side:sell?'sell':'buy',name:cur,date:d,units:u,price:a>0?a/u:p,casNav:p,...(folio?{folio}:{}),sip:!sell&&/sip|systematic|sys[.]/i.test(l)};rows.push(row);facts.set(row,{fields,before,label:tk.slice(1,-4).join(' '),line:i+1})}}}
prev=l});
reconcileCasSipRejections(rows,facts,unhandled,skip,confirmedNoCharge);
if(!rows.length&&!unhandled.length&&!skip.length)return{err:'No fund transactions found. Make sure this is a detailed CAS (with transactions), not a summary, from CAMS, KFintech or MFCentral. Demat statements for stocks aren’t supported yet.'};
const identity=t=>JSON.stringify([t.type,t.name,t.date,t.side,+t.units.toFixed(3),+Number(t.casNav??t.price).toFixed(2),String(t.folio??'')]);const legacyIdentity=t=>identity({...t,folio:''});const have=new Map(),legacy=new Set(),conflicts=[],migration=[],amountUpdates=[];(S.sample?[]:S.tx).forEach((t,i)=>{const k=identity(t);if(!t.folio)legacy.add(legacyIdentity(t));(have.get(k)||have.set(k,[]).get(k)).push(i)});let dup=0;const upd=[],usedF=new Set(),fupd=[];
const fresh=rows.filter(r=>{const k=identity(r);if(r.folio&&legacy.has(legacyIdentity(r))&&!have.get(k)?.length){const candidates=have.get(legacyIdentity(r))||[];const matches=rows.filter(x=>legacyIdentity(x)===legacyIdentity(r));if(candidates.length===1&&matches.length===1&&!(S.taxBasisAdjustments||[]).length){const j=candidates.shift();migration.push([j,r.folio]);if(!(S.taxBasisAdjustments||[]).length)amountUpdates.push([j,r.price,r.casNav]);dup++;return false}conflicts.push({code:'legacy-folio-reconciliation-required',t:r});return false}if(have.get(k)?.length){dup++;const j=have.get(k).shift();if(S.tx[j].price!==r.price||S.tx[j].casNav!==r.casNav){if((S.taxBasisAdjustments||[]).length){conflicts.push({code:'CAS amount correction requires tax basis review',t:r});return false}amountUpdates.push([j,r.price,r.casNav])}if(r.sip&&!S.tx[j].sip)upd.push(j);if(r.fee&&!S.tx[j].fee&&!usedF.has(j)){usedF.add(j);fupd.push([j,r.fee])}return false}return true});const base=(S.sample?[]:S.tx).map((t,i)=>{const m=migration.find(x=>x[0]===i);return m?{...t,folio:m[1]}:t}),combined=[...base,...fresh],issues=integrity.blockingIssues(integrity.auditTransactions(combined,today(),S.corporateActions||[]));const unresolved=[...unhandled,...conflicts,...issues.map(x=>({code:x.code,t:combined[x.row-1]}))];return{fresh,skip,dup,px,upd,isins,pxd,fupd,unresolved,opening,migration,amountUpdates,...(unhandled.some(x=>x.confirmNoNetCharge)?{casReviewLines:L,confirmedNoCharge:[...confirmedNoCharge]}:{})}}
document.addEventListener('click',e=>{if(!e.target.closest('[data-a=caspartial]'))return;const r=IM.res;if(!r?.unresolved?.length)return;const excluded=new Set(r.unresolved.map(x=>x.t?.name));if(r.unresolved.some(x=>x.code!=='oversold'||!r.opening?.[x.t?.name]))return;const fresh=r.fresh.filter(t=>!excluded.has(t.name));const base=S.sample?[]:S.tx;const combined=[...base,...fresh];if(integrity.blockingIssues(integrity.auditTransactions(combined,today(),S.corporateActions||[])).length)return;const skipped=r.fresh.length-fresh.length;if(!confirm('Import only validated transactions? '+skipped+' transactions from incomplete schemes will be excluded. Lifetime gains, tax and XIRR will remain incomplete. Keep the original CAS for later reconciliation.'))return;const filter=o=>Object.fromEntries(Object.entries(o||{}).filter(([n])=>!excluded.has(n)));IM.res={...r,fresh,px:filter(r.px),pxd:filter(r.pxd),isins:filter(r.isins),upd:[],fupd:[],migration:[],amountUpdates:[],unresolved:[],partialWarning:skipped+' transactions excluded from '+[...excluded].join(', ')+'. Lifetime returns and tax history remain incomplete.'};$('#imp').innerHTML=impPrev();});
// The user may verify a fully matched failed SIP with a possible fee locally.
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a=cas-confirm-cancelled]');if(!el)return;
 const r=IM.res,id=Number(el.dataset.row);
 const issue=r?.unresolved?.find(x=>x.line===id&&x.confirmNoNetCharge);
 if(!issue||!Array.isArray(r.casReviewLines))return;
 if(!confirm('Confirm that the matching original SIP was fully cancelled, with no actual net bank debit, stamp duty or other charge. If any money was retained, do not confirm.'))return;
 IM.res=casParse(r.casReviewLines,[...new Set([...(r.confirmedNoCharge||[]),id])]);
 $('#imp').innerHTML=impPrev();
});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-a=pdfgo]');if(!el)return;const f=$('#pdff').files[0],m=$('#pdfm');if(!f){m.textContent='Choose your CAS PDF first.';return}
if(window.__pb)return;window.__pb=1;const owner=S,password=$('#pdfp').value;IM.res=null;if($('#imp'))$('#imp').innerHTML='';el.disabled=true;m.textContent='Reading the statement…';try{const L=await pdfText(await f.arrayBuffer(),password,status=>{if(m.isConnected)m.textContent=status});if(S!==owner||!m.isConnected)return;IM.res=casParse(L);m.textContent=IM.res.err?'PDF opened successfully; '+L.length+' text lines extracted. Transaction recognition failed.':'';$('#imp').innerHTML=impPrev();$('#imp').scrollIntoView({block:'center'})}catch(x){m.textContent=x&&x.name==='PasswordException'?($('#pdfp').value?'That password didn’t work. Use the one you set when requesting the statement.':'This statement is locked. Enter its password above, then tap Read statement.'):String(x&&x.message).indexOf('load')===0?'Couldn’t load the PDF reader. Check your connection and try again.':'Couldn’t read this PDF ('+(x&&(x.message||x.name)||'unknown error')+'). Try the detailed CAS from CAMS, KFintech or MFCentral.'}finally{window.__pb=0;el.disabled=false;if(m.isConnected&&$('#pdfp'))$('#pdfp').value=''}});
document.addEventListener('change',e=>{if(e.target.id==='pdff'&&e.target.files[0]){const m=$('#pdfm');if(m)m.textContent='PDF selected. Enter its password if required, then tap Read statement.';IM.res=null;if($('#imp'))$('#imp').innerHTML='';}if(e.target.id==='csvf'&&e.target.files[0]){if(/pdf/i.test(e.target.files[0].name+e.target.files[0].type)){IM.res={err:'That file is a PDF. Use the CAS PDF box above and tap Read statement.'};$('#imp').innerHTML=impPrev();return}const rd=new FileReader();rd.onload=()=>{$('#csvt').value=rd.result;IM.res=impParse(rd.result);$('#imp').innerHTML=impPrev()};rd.readAsText(e.target.files[0])}});
const px=n=>'₹'+(+n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
let hq='',hn='',hnType='',hlim=40;
function histRows(){const q=hq.trim().toLowerCase();return S.tx.map((t,i)=>[t,i]).filter(([t])=>(!hn||(t.name===hn&&(!hnType||t.type===hnType)))&&(!q||t.name.toLowerCase().includes(q)||t.date.includes(q))).sort((a,b)=>a[0].date<b[0].date?1:a[0].date>b[0].date?-1:b[1]-a[1])}
function histList(){const R=histRows();if(!R.length)return `<p class='mut'>No transactions match.</p>`;
const key=t=>JSON.stringify([t.type,t.name]),open=new Set(calc().open.map(key));
return R.slice(0,hlim).map(([t])=>{const exited=!open.has(key(t));return `<div class='hrow${exited?' hrow-exited':''}'><div><b>${esc(hn?t.date:t.name)}</b><small>${hn?'':esc(t.date)+', '}${t.side==='buy'?(t.sip?'SIP buy':'Bought'):'Sold'} ${+t.units.toFixed(3)} at ${px(t.price)}${exited?' · Exited position':''}</small></div><span class='${t.side==='sell'?'l':''}'>${t.side==='sell'?'−':''}${inr(t.side==='buy'?t.units*t.price+(t.fee||0):t.units*t.price-(t.fee||0))}</span></div>`}).join('')+(R.length>hlim?`<button class='btn ghost' data-a='hmore'>Show more (${R.length-hlim} left)</button>`:'')}
function histSheet(n,keep,type){if(n){fundSheet(n,keep,type);return}hn=n;hnType='';cur=n;if(!keep)hq='';hlim=40;const h=n?calc().open.find(x=>x.name===n):null;
sheet(`<div class='hh'>${n?av(n):''}<h3>${n?esc(n):'All transactions'}</h3></div>${h?`<div class='tiles'><div><small>Value</small><b>${cr(h.value)}</b></div><div><small>Invested</small><b>${cr(h.cost)}</b></div><div><small>Gain</small><b class='${cls(h.pl)}'>${cr(h.pl)}</b></div><div><small>XIRR</small><b>${pc(h.xirr)}</b></div></div>`:''}${n?'':`<label>Search by fund, stock or date<input id='hq' type='search' value='${esc(hq)}' placeholder='e.g. Parag or 2025-03' autocomplete='off'></label>`}<h2 style='margin-top:8px'>Transactions</h2><div id='hl'>${histList()}</div>${h?`<button class='btn danger' data-a='delh'>Remove this holding</button>`:''}`)}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-hist],[data-a=hmore]');
 if(!el)return;
 if(el.dataset.hist!==undefined)histSheet(el.dataset.hist,el.dataset.keep!==undefined);
 else{hlim+=40;$('#hl').innerHTML=histList()}
});
document.addEventListener('input',e=>{if(e.target.id==='hq'){hq=e.target.value;hlim=40;$('#hl').innerHTML=histList()}});
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],mlab=k=>MN[+k.slice(5,7)-1]+' '+k.slice(0,4);
function sips(){return financialFeatures.sips(S.tx,today())}
function sipAmountHistory(plan){
 const {ch:amounts,first,last,active,inferred}=plan;
 const since='Since '+mlab(first.slice(0,7));
 const notes=[active?'':'Last SIP in '+mlab(last.slice(0,7)),inferred?inferred+' inferred instalments':''].filter(Boolean);
 const changeCount=amounts.length-1;
 if(changeCount<=0)return `<div class='sip-amount-history'>${since} · <b>No amount changes</b>${notes.length?`<small>${notes.join(' · ')}</small>`:''}</div>`;
 const min=Math.min(...amounts.map(([,value])=>value)),max=Math.max(...amounts.map(([,value])=>value));
 const y=value=>20-(value-min)/Math.max(1,max-min)*16;
 const span=amounts.length-1;
 const path=amounts.map(([,value],i)=>i?`H${i/span*68+2}V${y(value)}`:`M2 ${y(value)}`).join(' ');
 const changes=amounts.slice(1).every(([,value],i)=>value>amounts[i][1])?'step-up':'change';
 return `<details class='sip-amount-history'><summary><span>${since} · <b>${changeCount} ${changes}${changeCount===1?'':'s'}</b><small>${cr(amounts[0][1])} → ${cr(amounts.at(-1)[1])}</small></span><svg viewBox='0 0 72 24' width='72' height='24' aria-hidden='true'><path d='${path}' fill='none' stroke='currentColor' stroke-width='1.5'/></svg><span class='sip-chevron' aria-hidden='true'>⌄</span></summary><ul>${amounts.map(([month,value])=>`<li><span>${mlab(month)}</span><b>${cr(value)}</b></li>`).join('')}</ul>${notes.length?`<small>${notes.join(' · ')}</small>`:''}</details>`;
}
function sipFundIdentity({name,type='mf',folio}){
 const title=name.replace(/\s*\(formerly[\s\S]*?\)/gi,'').replace(/\s*[-–]?\s*\b(?:direct|regular)\b.*$/i,'').replace(/\s+fund\s*$/i,'').trim()||name;
 const category=title.match(/\b(?:flexi cap|mid cap|small cap|large cap|multi cap|hybrid|elss)\b/i)?.[0];
 const planType=name.match(/\b(direct|regular)\b/i)?.[1];
 const option=name.match(/\b(idcw|growth)\s*(?:option)?\s*$/i)?.[1];
 const tag=[planType,option].filter(Boolean).join(' · ');
 const meta=`${type==='mf'&&category?`<span>${esc(category)}</span>`:''}${type==='mf'&&tag?`<span>${esc(tag)}</span>`:''}${folio?`<small>Folio ··${esc(folio.slice(-4))}</small>`:''}`;
 return {title:esc(title),meta};
}
function sipConsistencyCards(rows){
 const card=row=>{
  const {title,meta}=sipFundIdentity(row);
  const recorded=row.coverage===null?'N/A':row.coverage.toFixed(2)+'%';
  return `<article class='sipc sip-plan'><header><b title='${title}'>${title}</b><strong aria-label='${recorded} of months recorded'>${recorded}</strong></header>${meta?`<div class='sip-meta'>${meta}</div>`:''}<dl class='sip-stats'><div><dt>Months</dt><dd>${row.months}/${row.span}</dd></div><div><dt>Gaps</dt><dd class='${row.missed?'sip-skipped':''}'>${row.missed}</dd></div><div><dt>Inferred</dt><dd>${row.inferred||0}</dd></div></dl></article>`;
 };
 const group=(label,plans)=>plans.length?`<h4 class='sip-consistency-group'>${label} · ${plans.length}</h4>${plans.map(card).join('')}`:'';
 return `<section class='sip-consistency'><h3>Recorded contribution consistency</h3><p class='mut'>Gaps count missing months between recorded SIPs and may reflect pauses or incomplete imports.</p>${group('Active',rows.filter(x=>x.active).sort((a,b)=>b.monthly-a.monthly))}${group('Stopped',rows.filter(x=>!x.active))}</section>`;
}
function sipCard(plan, grouped=false){
 const {active,amt,n,total,missed}=plan;
 const {title,meta}=sipFundIdentity(plan);
 return `<article class='sipc sip-plan'><header><b>${title}</b><div><strong>${cr(amt)}</strong><small>per month</small></div></header><div class='sip-meta'>${meta}${active?`<span class='sip-active-badge'>Active</span>`:!grouped?`<small>Stopped</small>`:''}</div><dl class='sip-stats'><div><dt>Instalments</dt><dd>${n}</dd></div><div><dt>Invested</dt><dd>${cr(total)}</dd></div><div><dt>Skipped</dt><dd class='${missed?'sip-skipped':''}'>${missed?missed+' month'+(missed===1?'':'s'):'None'}</dd></div></dl>${sipAmountHistory(plan)}</article>`;
}
function sipBars(A){const nd=new Date(today()+'T00:00:00Z'),s=[];for(let i=23;i>=0;i--){const k=new Date(Date.UTC(nd.getUTCFullYear(),nd.getUTCMonth()-i,1)).toISOString().slice(0,7);s.push([k,A.reduce((a,x)=>a+(x.mo[k]||0),0)])}
const mx=Math.max(1,...s.map(x=>x[1])),w=320/24;return `<svg viewBox='0 0 320 120' role='img' aria-label='Total SIP amount for each of the last 24 months'>${s.map(([k,v],i)=>`<rect x='${(i*w+1).toFixed(1)}' y='${(100-v/mx*88).toFixed(1)}' width='${(w-2).toFixed(1)}' height='${(v/mx*88).toFixed(1)}' rx='2' fill='${i===23?'var(--acc)':'var(--mf)'}'></rect>`).join('')}<text x='0' y='116'>${mlab(s[0][0])}</text><text x='320' y='116' text-anchor='end'>${mlab(s[23][0])}</text><text x='320' y='9' text-anchor='end'>Peak ${cr(mx)}</text></svg>`}
function sipView(){const A=sips();if(!A.length)return `<div class='card' style='padding:16px'><p><b>No confirmed or probable SIPs found.</b></p><p class='mut' style='margin-top:6px'>Existing mutual fund purchases are checked for three consecutive monthly instalments of similar amount and date. If no pattern is found, import a detailed CAS with SIP descriptions.</p></div>`;
const act=A.filter(x=>x.active).sort((a,b)=>b.amt-a.amt),stp=A.filter(x=>!x.active).sort((a,b)=>a.last<b.last?1:-1),tot=act.reduce((s,x)=>s+x.amt,0);
const asOf=today(),next=act.map(plan=>{
 const expected=addM(plan.last,1);
 return expected<asOf?addM(plan.last,2):expected;
}).sort()[0];
return `<section class='sip-overview'><p>Monthly SIP commitment</p><h1>${cr(tot)}</h1><dl class='sip-stats'><div><dt>Active SIPs</dt><dd>${act.length}</dd></div><div><dt>Next debit (est.)</dt><dd>${next?fd(next).split(' ').slice(0,2).join(' '):'—'}</dd></div><div><dt>Invested so far</dt><dd>${cr(A.reduce((s,x)=>s+x.total,0))}</dd></div></dl></section>${act.length?`<h2>Active · ${act.length}</h2>${act.map(plan=>sipCard(plan,true)).join('')}`:''}${stp.length?`<h2>Stopped · ${stp.length}</h2>${stp.map(plan=>sipCard(plan,true)).join('')}`:''}<p class='mut note'>A SIP counts as active when its last instalment was within 40 days. Inferred instalments and debit dates are estimates.</p>${sipOptimizationCard(tot)}<h2>Monthly SIP outflow</h2><div class='card' style='padding:12px 16px'>${sipBars(A)}</div>`}

const isElssScheme=n=>/elss|tax sav|tax-sav|long term equity|tax plan|tax gain|taxgain|80c/i.test(n);
const isElss=n=>S.elss&&n in S.elss?S.elss[n]:isElssScheme(n);
const fd=s=>{const d=new Date(s+'T00:00:00Z');return d.getUTCDate()+' '+MN[d.getUTCMonth()]+' '+d.getUTCFullYear()};
function elssData(){
 const td=today();
 return calc().open.filter(h=>h.type==='mf'&&isElss(h.name)).map(h=>{
 const L=h.lots.filter(l=>l.u>1e-9).map(l=>({units:l.u,price:l.p,unlock:addM(l.d,36)}));
 let free=0,fcost=0,locked=0;
 const by={};
 for(const l of L){
  const v=l.units*h.price;
  if(l.unlock<=td){free+=v;fcost+=l.units*l.price}
  else{
   locked+=v;
   const k=l.unlock.slice(0,7),b=by[k]||(by[k]={v:0,n:0});
   b.v+=v;b.n++;
  }
 }
 const up=L.map(l=>l.unlock).filter(u=>u>td).sort();return{name:h.name,free,gain:free-fcost,locked,by,next:up[0]||null,lastUnlock:L.length?L.map(l=>l.unlock).sort().pop():null}})}
function elssCard(){const E=elssData();if(!E.length)return '';const f=E.reduce((s,e)=>s+e.free,0),l=E.reduce((s,e)=>s+e.locked,0),nx=E.map(e=>e.next).filter(Boolean).sort()[0];return `<h2>Tax saver (ELSS)</h2><button class='hold' data-a='elss'><span class='av' style='background:var(--gain)'>80C</span><div class='hm'><b>${cr(l)} still locked</b><small>${nx?'Next unlock '+fd(nx):'Nothing left to unlock'}</small></div><div class='r'><b>${cr(f)}</b><small>free to redeem</small></div></button>`}
const elssFund=e=>{const ks=Object.keys(e.by).sort();return `<div class='sipc'><b>${esc(e.name)}</b><p class='sa'>${cr(e.free)} <small>free to redeem${e.free>0?', gain '+cr(e.gain):''}</small></p><p class='mut'>${cr(e.locked)} still locked${e.next?', next unlock '+fd(e.next):''}</p>${ks.length?`<p class='mut' style='margin:10px 0 2px'><b>Upcoming unlocks</b></p>${ks.slice(0,6).map(k=>`<div class='ur'><span>${mlab(k)}</span><span>${e.by[k].n} instalment${e.by[k].n>1?'s':''}</span><b>${cr(e.by[k].v)}</b></div>`).join('')}<p class='mut'>${ks.length>6?(ks.length-6)+' more months. ':''}Fully unlocked by ${fd(e.lastUnlock)}.</p>`:`<p class='mut'>Every instalment has completed its 3 years.</p>`}</div>`};
function elssSheet(){const E=elssData(),f=E.reduce((s,e)=>s+e.free,0),l=E.reduce((s,e)=>s+e.locked,0);sheet(`<h3>ELSS lock-in</h3><p class='mut' style='margin-bottom:12px'>Each instalment is locked for 3 years from its purchase date. Redemptions use the oldest units first.</p><div class='two' style='margin-bottom:12px'><div class='card' style='padding:10px 14px'><small class='mut'>Free to redeem</small><p class='sa2 g'><b>${cr(f)}</b></p></div><div class='card' style='padding:10px 14px'><small class='mut'>Still locked</small><p class='sa2'><b>${cr(l)}</b></p></div></div>${E.map(elssFund).join('')||`<p class='mut'>No ELSS funds found. Open a holding and switch on Tax saver (ELSS) if one is missing.</p>`}`)}
document.addEventListener('click',e=>{if(e.target.closest('[data-a=elss]'))elssSheet()});
document.addEventListener('change',e=>{if(e.target.id==='h-elss'){(S.elss=S.elss||{})[cur]=e.target.checked;save();render()}});

async function updateStorageReport(){
 const root=document.getElementById('storage-report');if(!root)return;
 const fmt=n=>n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
 try{
 const {storageFootprint,quotaSummary}=await import('./core/storage.mjs');
 const rows=storageFootprint(localStorage),labels=['Active portfolio','Previous save','Damaged record','Before replacement','Legacy goals'];
 let q=null,persistent=null;
 try{q=quotaSummary(await navigator.storage?.estimate?.())}catch{}
 try{persistent=await navigator.storage?.persisted?.()}catch{}
 if(!root.isConnected)return;
 const mirror=globalThis.portfolioSnapshotStatus?.();
 root.innerHTML=rows.map((r,i)=>`<div class="ur"><span>${labels[i]}</span><b>${r.present?fmt(r.bytes):'Not present'}</b></div>`).join('')+`<p class="mut">UTF-8 serialized record sizes; actual localStorage limits differ.</p><h3>Browser origin storage</h3>${q?`<p>${fmt(q.usage)} used of estimated ${fmt(q.quota)} · ${q.percent.toFixed(2)}%</p><progress max="100" value="${Math.min(100,q.percent)}" aria-label="Estimated origin storage usage"></progress>${q.warning?'<p role="alert" class="err">Storage usage is high. Export an independent backup before making changes.</p>':''}`:'<p class="mut">Browser quota estimate unavailable.</p>'}<p class="mut">Origin estimate includes browser-managed storage and is not a guarantee of available localStorage capacity.</p><p>Persistent storage: ${persistent===true?'Granted':persistent===false?'Not granted':'Unknown'}</p><p>Local snapshot mirror: ${esc(mirror?.status||'Unknown')}</p>`;
 }catch{if(root.isConnected)root.textContent='Storage diagnostics unavailable. Keep an independent backup.'}
}
document.addEventListener('click',e=>{if(e.target.closest('#storage-check'))updateStorageReport()});

document.addEventListener('click',async e=>{
 const button=e.target.closest('#storage-clean-nav');if(!button)return;
 if(!confirm('Remove cached provider NAV copies from IndexedDB? Portfolio records, backups, local NAV history and imported CSV history will be retained.'))return;
 const out=document.getElementById('storage-clean-result');button.disabled=true;
 try{const {clearProviderNavCopies}=await import('./services/cache.mjs');const count=await clearProviderNavCopies();if(out.isConnected)out.textContent=count+' cached NAV copies removed. They may be recreated during market refresh.';updateStorageReport()}
 catch{if(out.isConnected)out.textContent='Cache cleanup failed. No successful cleanup was confirmed.'}
 finally{button.disabled=false}
});

const updateAppHealth=installAppHealth({document,getTiming:()=>renderTiming});
