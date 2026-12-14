let txfy='',txlim=20;
const slabR=()=>S.slab==null?30:S.slab;
const clsOf=n=>financialFeatures.classification(n,S);
function realized(){return financialFeatures.realized(S,today())}
function taxFY(L,fy){return financialFeatures.tax(L,fy,slabR())}
function remLots(n){return financialFeatures.remainingLots(n,S)}
function unreal(){const td=today();return calc().open.map(h=>{const c=clsOf(h.name),el=isElss(h.name);let ltg=0,ltv=0,loss=0,equityLongTermGain=0;h.lots.forEach(l=>{if(h.type==='mf'&&el&&addM(l.d,36)>td)return;const g=l.u*(h.price-l.p),sale=financialFeatures.classifySale(S,h,{buy:l.d,sell:td,units:l.u,cost:l.u*l.p,proceeds:l.u*h.price});if(g<0)loss+=g;else if(sale.lt){ltg+=g;ltv+=l.u*h.price;if(sale.bucket==='eqLT')equityLongTermGain+=g}});return{name:h.name,c,ltg,ltv,loss,equityLongTermGain}})}
function harvest(G){
 const now=fyOf(today()),estimate=taxFY(G,now);
 if(!estimate.ready)return '';
 const holdings=unreal(),used=Math.min(estimate.lim,Math.max(0,estimate.net.eqLT));
 const head=Math.max(0,estimate.lim-used);
 const total=holdings.reduce((sum,h)=>sum+h.equityLongTermGain,0);
 const use=Math.min(head,total),loss=holdings.filter(h=>h.loss<0);
 let h='';
 if(total>0)h+=`<p class='ins'>Based on recorded sales and the estimated loss offsets, up to <b>${cr(use)}</b> of additional long-term equity gains could fit within the annual exemption. Estimated exemption used: ${cr(used)} of ${cr(estimate.lim)}. Positive gains on eligible open lots: ${cr(total)}.</p>`;
if(loss.length)h+=`<p class='ins w'>${loss.length} holding${loss.length>1?'s are':' is'} below cost by ${cr(-loss.reduce((s,r)=>s+r.loss,0))} in total (${loss.map(r=>esc(r.name)).join(', ')}). Booking losses can cut tax on other gains.</p>`;return h}
function taxView(C){const G=realized();if(G.ledgerValid===false)return `<section class='hero'><p class='lab'>Estimated tax</p><h1>Unavailable</h1></section><div class='card' role='alert' style='margin-top:12px;padding:16px'><b>Portfolio ledger requires correction</b><p class='mut'>One or more transactions or corporate actions could not be reconciled. Tax estimates, harvesting suggestions and capital gains exports are disabled until the ledger is corrected.</p><button class='btn ghost' data-t='data'>Review portfolio data</button></div>`;const now=fyOf(today()),fys=[...new Set([now,...G.map(g=>g.fy)])].sort().reverse();if(!fys.includes(txfy))txfy=now;
const L=G.filter(g=>g.fy===txfy).sort((a,b)=>a.sell<b.sell?1:a.sell>b.sell?-1:0),T=taxFY(L,txfy),tot=L.reduce((s,g)=>s+g.gain,0),names=[...new Set(S.tx.map(t=>t.name))].sort(),hv=txfy===now?harvest(G):'';
const row=(a,b,c)=>`<div class='ur'><span>${a}</span><span>${b}</span><b>${c}</b></div>`,gl=g=>`<div class='gl'><div><b>${esc(g.name)}</b><small>Bought ${fd(g.buy)}, sold ${fd(g.sell)}, ${+g.units.toFixed(3)} units${g.folio?' · Folio '+esc(g.folio):''}</small></div><div class='r'><b class='${cls(g.gain)}'>${cr(g.gain)}</b><small>${g.bucket==='slab'?'Slab rate':g.lt?'Long-term':'Short-term'}</small></div></div>`;
const rows=[['eqST','Equity short-term',T.net.eqST,T.tEqST],['eqLT','Equity long-term',T.net.eqLT,T.tEqLT],['slab','Debt and other short-term',T.net.slab,T.tSlab],['otLT','Other long-term',T.net.otLT,T.tOT]].filter(r=>T.raw[r[0]]!==0);
return `<div class='fys'>${fys.map(f=>`<button data-fy='${f}' class='${f===txfy?'on':''}'>FY ${f}</button>`).join('')}</div><section class='hero'><p class='lab'>Estimated tax for FY ${txfy}</p><h1>${cr(T.tax)}</h1><p class='sub ${cls(tot)}'>${cr(tot)} <span>realised from ${L.length} sale${L.length===1?'':'s'}</span></p></section>
${rows.length?`<div class='card' style='margin-top:12px'>${row('','Gain','Tax')}${rows.map(r=>row(r[1],cr(r[2]),cr(r[3]*1.04))).join('')}</div>`:`<p class='mut' style='margin-top:12px'>No gains or losses realised in this year.</p>`}
${T.mixedRateApproximation?`<p class='ins w' role='status'>This financial year includes gains before and from 23 July 2024. The estimate uses blended rates; statutory exemption and loss allocation may produce a different liability. Verify before filing.</p>`:''}<p class='mut note'>Includes 4% cess. ${T.review?'Review required for '+T.review+' matched sale lots (classification, historical cost or indexation). ':''} ${T.carry>0?'Subject to filing and eligibility, an unused loss of '+cr(T.carry)+' can be carried forward for 8 years. ':''}${isFinite(T.lim)?'Equity long-term gains up to '+cr(T.lim)+' a year are exempt.':'Equity long-term gains were exempt before April 2018.'}</p>
<label style='margin-top:12px'>Your income tax slab, used for debt funds<select id='slab'>${[0,5,10,15,20,25,30].map(v=>`<option value='${v}' ${v===slabR()?'selected':''}>${v}%</option>`).join('')}</select></label>
${hv?`<h2>Planning for this year</h2>${hv}`:''}${C.open.length?`<details class='card pad'><summary>Portfolio redemption and ELSS</summary><h2>If you redeemed today</h2>${redeemRows(redeemSim())}${elssCard()}${harvestPanel()}</details>`:''}<h2>Sales in FY ${txfy}</h2>${L.length?`<div class='card'>${L.slice(0,txlim).map(gl).join('')}</div>${L.length>txlim?`<button class='btn ghost' data-a='txmore'>Show more (${L.length-txlim} left)</button>`:''}<button class='btn ghost' data-a='taxcsv'>Export this year as CSV</button>`:`<p class='mut'>No sales recorded in this year.</p>`}
<div id='tax-basis-audit' role='status'></div>${historicalBasisPanel(L)}${taxProfilePanel(txfy)}<h2>How each holding is taxed</h2><div class='card'>${names.map(x=>`<div class='gl'><div><b>${esc(x)}</b></div><select data-cls='${esc(x)}'>${[['equity','Equity'],['debt','Specified debt fund (verify eligibility)'],['other','Other unlisted fund'],['listedOther','Listed non-equity ETF (verify eligibility)'],['listedDebt','Listed debt ETF (verify eligibility)']].map(([v,t])=>`<option value='${v}' ${clsOf(x)===v?'selected':''}>${t}</option>`).join('')}</select></div>`).join('')}</div>
<p class='mut note'>This is an estimate for planning, not tax advice. It leaves out surcharge, grandfathering for purchases before Feb 2018, indexation on older debt fund purchases and losses carried from earlier years. Gains are matched oldest units first. Scheme classifications are provisional; verify applicable debt-fund definition, STT eligibility and current tax-year law. Check with a chartered accountant before filing.</p>`}
function csvSheet(){const gains=realized();if(gains.ledgerValid===false){toast('Capital gains export unavailable: correct the portfolio ledger first.');return}const q=v=>DQ+String(v).split(DQ).join(DQ+DQ)+DQ,L=gains.filter(g=>g.fy===txfy).sort((a,b)=>a.sell<b.sell?-1:1);
sheet(`<h3>Capital gains, FY ${txfy}</h3><textarea id='csvo' rows='8' spellcheck='false'>${esc(['Fund,Folio,Treatment,Buy date,Sell date,Units,Cost,Sale value,Gain,Term'].concat(L.map(g=>[q(g.name),q(g.folio||''),g.cls,g.buy,g.sell,+g.units.toFixed(3),g.cost.toFixed(2),g.pro.toFixed(2),g.gain.toFixed(2),g.bucket==='slab'?'Slab':g.lt?'Long-term':'Short-term'].join(','))).join(NL))}</textarea><button class='btn' data-a='taxcopy'>Copy</button><p class='msg' id='cpm' role='status'></p>`)}
document.addEventListener('click',e=>{const el=e.target.closest('[data-fy],[data-a=txmore],[data-a=taxcsv],[data-a=taxcopy]');if(!el)return;const d=el.dataset;
if(d.fy){txfy=d.fy;txlim=20;render()}else if(d.a==='txmore'){txlim+=20;render()}else if(d.a==='taxcsv')csvSheet();
else if(d.a==='taxcopy'){const ta=$('#csvo');ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}$('#cpm').textContent=ok?'Copied.':'Select the text and copy it manually.'}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='slab'){S.slab=+t.value;save();render()}else if(t.dataset.cls){(S.cls=S.cls||{})[t.dataset.cls]=t.value;save();render()}});
const nrm=s=>String(s).toLowerCase().split('').filter(c=>(c>='a'&&c<='z')||(c>='0'&&c<='9')).join('');
function parsePx(txt){const out=[];txt.split(NL).forEach(raw=>{const l=raw.trim();if(!l)return;const f=l.split(';');
if(f.length>=5&&num(f[4])>0){out.push({amfi:true,isins:[f[1],f[2]].map(x=>x.trim().toUpperCase()),key:f[3].trim(),nav:num(f[4]),date:pd(f[5]||'')});return}
const i=Math.max(l.lastIndexOf(','),l.lastIndexOf(TB),l.lastIndexOf('='),l.lastIndexOf(';'),l.lastIndexOf(' '));if(i<1)return;const v=num(l.slice(i+1)),key=l.slice(0,i).trim().split(DQ).join('').replace(/[,=;]+$/,'').trim();if(v>0&&key)out.push({isins:[key.toUpperCase()],key,nav:v,date:null})});return out}
function matchPx(E){const names=[...new Set(calc().open.map(h=>h.name))],byI={},byN={};E.forEach(e=>{e.isins.forEach(i=>{if(i.length>=10)byI[i]=e});byN[nrm(e.key)]=e});const res=[],miss=[];
names.forEach(n=>{let e=(S.isin&&S.isin[n]&&byI[S.isin[n]])||byN[nrm(n)];if(!e){const k=nrm(n);if(k.length>6)e=E.find(x=>{if(x.amfi)return false;const y=nrm(x.key);return y.length>6&&(k.includes(y)||y.includes(k))})}if(e)res.push({name:n,nav:e.nav,date:e.date||today()});else miss.push(n)});return{res,miss}}
let PP=null;
const ppHtml=()=>{if(!PP)return '';const n=PP.res.length;return `<div class='card' style='margin-top:12px;padding:12px 16px'><p><b>${n} matched</b>${PP.miss.length?', '+PP.miss.length+' not found':''}.</p>${PP.res.map(r=>`<p class='mut'>${esc(r.name)}: ${px(r.nav)} as of ${fd(r.date)}</p>`).join('')}${PP.miss.map(m=>`<p class='mut l'>No price found for ${esc(m)}</p>`).join('')}${n?`<button class='btn' data-a='papply'>Apply ${n} price${n>1?'s':''}</button>`:''}</div>`};
function pricesSheet(){PP=null;const C=calc();sheet(`<h3>Update prices</h3><div class='card' style='padding:12px 16px;margin-bottom:12px'><b>Latest NAVs</b><p class='mut' style='margin:4px 0 8px'>Official AMFI and DataHub NAVs, with MFAPI fallback. Funds are matched by ISIN.</p><button class='btn' data-a='livego'>Refresh NAVs</button><p class='msg' id='lvm' role='status'>${liveMsg()}</p></div><label>Paste prices<textarea id='ppx' rows='4' spellcheck='false' placeholder='ISIN,NAV or fund name = NAV, one per line. AMFI NAV files work too.'></textarea></label><button class='btn ghost' data-a='ppreview'>Match pasted prices</button><div id='ppv'></div><h2 style='margin-top:18px'>Or edit each price</h2>${C.open.map(h=>`<div class='sipc'><b>${esc(h.name)}</b><div style='margin-top:8px'><label>Price <small>${S.pxd&&S.pxd[h.name]?'as of '+fd(S.pxd[h.name]):'no date'}</small><input data-pe='${esc(h.name)}' data-v='${+h.price.toFixed(4)}' type='number' inputmode='decimal' step='any' value='${+h.price.toFixed(4)}'></label></div></div>`).join('')}<button class='btn' data-a='psave'>Save prices</button>`)}
document.addEventListener('click',e=>{const el=e.target.closest('[data-a=prices],[data-a=ppreview],[data-a=papply],[data-a=psave]');if(!el)return;const a=el.dataset.a;
if(a==='prices')pricesSheet();else if(a==='ppreview'){PP=matchPx(parsePx($('#ppx').value));$('#ppv').innerHTML=ppHtml()}
else if(a==='papply'&&PP){PP.res.forEach(r=>{setPx(r.name,r.nav,r.date)});save();closeSheet();render()}
else if(a==='psave'){document.querySelectorAll('[data-pe]').forEach(i=>{const v=parseFloat(i.value);if(v>0&&Math.abs(v-parseFloat(i.dataset.v))>1e-9){setPx(i.dataset.pe,v,today())}});saveSc();closeSheet();render()}});
let LV={t:0,ok:0,err:[],net:false,busy:false};
const NETMSG2='NAV provider could not be reached. Saved valuations retained.';
const liveMsg=()=>{if(!LV.t)return LV.err.length?'NAV refresh could not complete. Saved values retained.':'';const dates=LV.dates||[],old=dates.filter(x=>!x.date||x.date<LV.expected),fresh=dates.length-old.length;return (LV.ch?'NAV refresh completed. ':'No newer NAVs received. ')+(dates.length?fresh+' of '+dates.length+' funds up to date.' : 'Saved values retained.')+(old.length===1?' Awaiting latest NAV: '+old[0].name+' ('+(old[0].date||'no NAV date')+').':old.length?' '+old.length+' awaiting latest NAV: '+old.slice(0,2).map(x=>x.name+' ('+(x.date||'no NAV date')+')').join('; ')+(old.length>2?' and '+(old.length-2)+' more':'')+'.':'');};
const liveNote=()=>LV.busy?' Checking NAV providers…':LV.t?' NAV checked '+new Date(LV.t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+(LV.dates?.some(x=>!x.date||x.date<LV.expected)?' · Older NAVs retained.':'.'):'';
function saveSc(){S.sc=S.sc||{};document.querySelectorAll('[data-sc]').forEach(i=>{const v=i.value.trim();if(v)S.sc[i.dataset.sc]=v;else delete S.sc[i.dataset.sc]});save()}
function toast(msg,act,lab){const o=$('#toast');if(o)o.remove();const t=document.createElement('div');t.id='toast';t.setAttribute('role','status');t.innerHTML=`<span>${esc(msg)}</span>${act?`<button ${act}>${esc(lab)}</button>`:''}`;document.body.appendChild(t);clearTimeout(window.__tt);window.__tt=setTimeout(()=>t.remove(),8000);const b=t.querySelector('button');if(b)b.addEventListener('click',()=>t.remove())}
document.addEventListener('click',e=>{if(!e.target.closest('[data-a=livego]'))return;if(!calc().open.some(h=>{const t=S.tx.find(x=>x.name===h.name);return t&&t.type==='mf'})){toast('There are no mutual funds to refresh. Stock prices are updated by hand under Holdings, Update prices.');return}const m0=$('#lvm');if(m0)m0.textContent='Fetching…';toast('Checking for the latest NAVs…');liveRefresh(true,e.target.closest('[data-refresh-scope]')?.dataset.refreshScope==='holdings'?calc().open.filter(h=>flt==='all'||h.type===flt).map(h=>h.name):null).then(()=>{const m=$('#lvm');if(m)m.textContent=liveMsg();const bad=!LV.ok;toast(liveMsg(),bad&&LV.net?"data-a='prices'":bad&&LV.nm?"data-t='data'":'',bad&&LV.net?'Update prices':'Import CAS')})});
async function liveRefresh(force,names=null){const H=calc().open.filter(h=>{if(names&&!names.includes(h.name))return false;const t=S.tx.find(x=>x.name===h.name);return t&&t.type==='mf'});if(!H.length||LV.busy||navigator.onLine===false)return;if(!force&&(S.sample||Date.now()-(S.lvt||0)<18e5))return;const owner=S;LV.busy=true;LV.bt=Date.now();
try{render();
let ok=0,net=false,ch=0,ldate='',nm=0;const err=[];
// Cross-check mapped funds too; prefer newer verified published dates.
const checks=await Promise.allSettled([
 fetchJsonWithTimeout('https://api.mfapi.in/mf/latest?fresh='+Date.now(),{cache:'no-store'},25000),
 amfiProvider.amfiLatest(pd)
]);if(S!==owner)return;
if(checks[0].status==='rejected')err.push('MFAPI catalog: '+String(checks[0].reason?.message||checks[0].reason));
if(checks[1].status==='rejected')err.push('Official AMFI unavailable: '+String(checks[1].reason?.message||checks[1].reason));
const catalog=checks.flatMap(x=>x.status==='fulfilled'&&Array.isArray(x.value)?x.value:[]);
for(const h of H){const resolved=amfiProvider.resolveNavIdentity(catalog,{name:h.name,code:S.sc?.[h.name],isin:S.isin?.[h.name]},pd,today());if(!resolved.row){err.push(h.name+': '+resolved.reason);continue;}const d=resolved.row.normalizedDate,p=Number(resolved.row.nav),official=!!resolved.row.official;(S.sc=S.sc||{})[h.name]=resolved.code;if(resolved.isin)(S.isin=S.isin||{})[h.name]=resolved.isin;if(d<(S.pxd?.[h.name]||''))err.push(h.name+': provider NAV older than saved NAV');ok++;if(d>(S.pxd?.[h.name]||'')||(official&&d===S.pxd?.[h.name]&&p!==S.px?.[h.name])){setPx(h.name,p,d);ch++;if(d>ldate)ldate=d;const m=new Map(NH[h.name]?.d||[]);m.set(d,p);NH[h.name]={...(NH[h.name]||{}),d:[...m].sort((a,b)=>a[0].localeCompare(b[0]))};}}
saveNH();
if(S!==owner)return;save();const expected=today();const dt=new Date(expected+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()-1);while([0,6].includes(dt.getUTCDay()))dt.setUTCDate(dt.getUTCDate()-1);const dates=H.map(h=>({name:h.name,date:S.pxd?.[h.name]||null}));const cutoff=dt.toISOString().slice(0,10);const stale=dates.filter(x=>!x.date||x.date<cutoff);for(const x of stale)err.push(x.name+': latest accepted NAV '+(x.date||'missing')+'; expected '+cutoff+' or newer');if(!names&&!stale.length&&!net){S.lvt=Date.now();save();}LV={t:Date.now(),ok,err,net,busy:false,ch,nd:dates.map(x=>x.date||'').sort().at(-1),nm,dates,expected:dt.toISOString().slice(0,10)};
}catch{recordError('promise');LV={t:0,ok:0,err:['Refresh could not complete. Check storage and retry.'],net:false,busy:false};}finally{try{if(S===owner&&force&&!names)await navhLoad(false)}catch(e){recordError('promise')}finally{LV.busy=false;render()}}}

function taxProfilePanel(fy){
 const holdings=[...new Map(S.tx.filter(t=>t.type==='mf'||t.type==='stock'&&/etf|bees/i.test(t.name)).map(t=>[JSON.stringify([t.type,t.name]),t])).values()];
 return `<h2>Annual fund tax evidence</h2><p class="mut">FY ${esc(fy)} · Enter only verified annual scheme evidence, not monthly holdings. No automatic verification is performed.</p>${holdings.map(t=>{const p=S.taxProfiles?.[t.type]?.[t.name]?.[fy]||{};return `<details class="card pad" data-tax-profile data-type="${esc(t.type)}" data-name="${esc(t.name)}" data-year="${esc(fy)}"><summary>${esc(t.name)} · ${p.verified?'User verified':'Unverified'}</summary><label>Evidence source<input data-field="source" value="${esc(p.source||'')}"></label>${[['domesticEquity','Domestic equity %'],['debtMoneyMarket','Debt and money market %'],['qualifyingDebtFundUnits','Qualifying debt fund units %']].map(([k,label])=>`<label>${label}<input type="number" min="0" max="100" step="any" data-field="${k}" value="${p[k]??''}"></label>`).join('')}<label><input type="checkbox" data-field="listed" ${p.listed?'checked':''}> Listed fund</label><label><input type="checkbox" data-field="equityOriented" ${p.equityOriented?'checked':''}> Statutorily equity-oriented</label><label><input type="checkbox" data-field="verified" ${p.verified?'checked':''}> I verified this annual evidence</label><button class="btn" data-save-tax-profile>Save profile</button><p role="status" data-profile-status></p></details>`}).join('')}`;
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-save-tax-profile]');if(!button)return;
 const box=button.closest('[data-tax-profile]'),get=k=>box.querySelector('[data-field="'+k+'"]'),status=box.querySelector('[data-profile-status]');
 const p={fy:box.dataset.year,source:get('source').value.trim(),listed:get('listed').checked,equityOriented:get('equityOriented').checked,verified:get('verified').checked};
 for(const k of ['domesticEquity','debtMoneyMarket','qualifyingDebtFundUnits'])p[k]=get(k).value.trim()===''?NaN:Number(get(k).value);
 const {verifiedFundTaxProfile}=await import('./engines/tax.mjs');
 if(!verifiedFundTaxProfile(p,p.fy.slice(0,4)+'-04-01')){status.textContent='Complete all percentages and verify the evidence before saving.';return}
 const {type,name,year}=box.dataset;
 S.taxProfiles={...S.taxProfiles,[type]:{...S.taxProfiles?.[type],[name]:{...S.taxProfiles?.[type]?.[name],[year]:p}}};
 save();render();
});

function historicalBasisPanel(lots){
 queueMicrotask(async()=>{const el=document.getElementById('tax-basis-audit');if(!el)return;const {auditTaxBasisAdjustments}=await import('./engines/tax.mjs');if(!el.isConnected)return;const issues=auditTaxBasisAdjustments(realized(),S.taxBasisAdjustments??[]);el.textContent=issues.length?issues.length+' historical tax adjustment(s) require review: '+issues.map(i=>i.reason).join(', ')+'. Unmatched evidence is retained, not applied.':'';});
 const eligible=lots.filter(l=>l.lt&&(l.cls==='equity'?l.buy<'2018-02-01'&&l.sell>='2018-04-01':l.bucket==='otLT'&&l.sell<'2024-07-23'));
 if(!eligible.length)return '';
 return '<h2>Historical tax cost evidence</h2><p class="mut">Use verified values for the entire matched sale lot, not per-unit values. Actual investment gain is unchanged.</p>'+eligible.map((l,i)=>{
 const key=JSON.stringify([l.type,l.name,l.buy,l.sell,l.units,l.cost,l.pro]),p=(S.taxBasisAdjustments??[]).find(a=>a.lotKey===key)||{},kind=l.cls==='equity'?'grandfathering':'indexation';
 return `<details class="card pad" data-basis-lot="${esc(key)}" data-kind="${kind}"><summary>${esc(l.name)} · ${esc(l.buy)} → ${esc(l.sell)}</summary><p>Units: ${l.units} · Actual gain: ${cr(l.gain)} · Taxable gain: ${cr(l.taxableGain??l.gain)}</p><label>Evidence source<input data-basis-field="source" value="${esc(p.source||'')}"></label>${(kind==='grandfathering'?[['fairMarketValue','Eligible total fair market value (₹)']]:[['buyCII','Acquisition year CII'],['sellCII','Sale year CII']]).map(([k,label])=>`<label>${label}<input type="number" min="0" step="any" data-basis-field="${k}" value="${esc(String(p[k]??''))}"></label>`).join('')}<label><input type="checkbox" data-basis-field="verified" ${p.verified?'checked':''}> I verified statutory eligibility and evidence</label><button class="btn" data-basis-save>Save adjustment</button><button class="btn ghost" data-basis-remove>Remove adjustment</button><p role="status" data-basis-status></p></details>`;
 }).join('');
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-basis-save],[data-basis-remove]');if(!b)return;
 const box=b.closest('[data-basis-lot]'),key=box.dataset.basisLot,status=box.querySelector('[data-basis-status]');
 const {taxLotKey,applyHistoricalTaxBasis}=await import('./engines/tax.mjs');
 const matches=realized().filter(l=>taxLotKey(l)===key);
 if(matches.length!==1){status.textContent='Sale lot is missing or ambiguous.';return}
 const old=S.taxBasisAdjustments??[],next=old.filter(a=>a.lotKey!==key);
 if(b.hasAttribute('data-basis-save')){
 const get=k=>box.querySelector('[data-basis-field="'+k+'"]'),p={lotKey:key,kind:box.dataset.kind,source:get('source').value.trim(),verified:get('verified').checked};
 for(const k of p.kind==='grandfathering'?['fairMarketValue']:['buyCII','sellCII'])p[k]=get(k).value.trim()===''?NaN:Number(get(k).value);
 if(!p.source||!p.verified||!Number.isFinite(applyHistoricalTaxBasis(matches[0],p).taxBasis)||!Object.keys(p).filter(k=>['fairMarketValue','buyCII','sellCII'].includes(k)).every(k=>Number.isFinite(p[k])&&p[k]>=0)){status.textContent='Enter valid verified historical values and evidence.';return}
 next.push(p);
 }
 S.taxBasisAdjustments=next;save();render();
});
