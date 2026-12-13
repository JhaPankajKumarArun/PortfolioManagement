let overlapView='fund',overlapFocus=null;
let overlapSelection=null,overlapRevision=0,overlapSection='overview',overlapPairSelection=null;
function holdingOverlap(C){
 const funds=C.open.filter(h=>h.type==='mf');if(!funds.length)return '';
 return `<div class='chips ho-launch' id='hoSelectBar'></div><p class='mut note' id='hoHint'>Long-press a mutual fund to select it for overlap analysis.</p>`;
}
function openHoldingOverlap(){
 if(document.getElementById('holdingOverlap'))return;
 const funds=calc().open.filter(h=>h.type==='mf');if(overlapSelection===null)overlapSelection=new Set(funds.map(h=>h.name));
 overlapPairSelection=null;const root=document.createElement('dialog');root.id='holdingOverlap';root.className='ho-dialog';
 root.innerHTML=`<div class='ho-head'><button type='button' id='hoClose' aria-label='Back to holdings'>‹</button><strong>Overlap intelligence</strong></div><div class='ho-body'><div id='hoResult' role='status'></div><p class='mut note'>Selection is a simulation; disclosures are cached locally.</p></div><div class='ho-bottom'><div class='seg ho-tabs'>${['overview','overlap','exposure'].map(k=>`<button type='button' data-ho-tab='${k}' class='${overlapSection===k?'on':''}'>${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div><div class='ho-bottom-actions'><details class='ho-picker'><summary>Select funds · <span id='hoCount' style='color:white!important'></span></summary><div class='ho-picker-sheet'><div class='chips'><button type='button' id='hoAll'>Select all</button><button type='button' id='hoNone'>Clear all</button></div>${funds.map((h,i)=>`<label class='ho-fund'><input type='checkbox' data-ho-index='${i}' ${overlapSelection.has(h.name)?'checked':''}><span>${esc(h.name)}</span><b>${cr(h.value)}</b></label>`).join('')}<button type='button' class='btn' id='hoApply'>Done</button></div></details><button type='button' id='hoRefresh' aria-label='Refresh disclosures'>↻</button></div><details class='ho-sync-details'><summary>Refresh status</summary><p id='hoSync' class='mut' role='status'></p></details></div>`;
 document.body.append(root);root.addEventListener('cancel',e=>{if(root.classList.contains('ho-pair-mode')){e.preventDefault();root.querySelector('[data-ho-back-matrix]')?.click()}});root.addEventListener('close',()=>{overlapRevision++;overlapPairSelection=null;root.remove();document.getElementById('hoOpen')?.focus()},{once:true});root.showModal();root.scrollTop=0;root.querySelector('.ho-body').scrollTop=0;root.querySelector('#hoClose').focus({preventScroll:true});updateHoldingOverlap();refreshOverlap().catch(()=>{});
}
function overlapMetricHelp(label,value,description){
 return '<span style="display:flex;align-items:flex-start;justify-content:space-between;gap:5px"><span>'+esc(label)+'</span><button type="button" data-ho-help aria-label="About '+esc(label)+'" aria-expanded="false" style="flex:none;width:28px;height:28px;min-height:28px;padding:0;margin:0;border:0;background:transparent;color:inherit;box-shadow:none;font-size:18px;line-height:1">ⓘ</button></span><span data-ho-help-text hidden style="display:none;font-size:12px;line-height:1.5;font-weight:400;white-space:normal;margin:5px 0">'+esc(description)+' <strong style="font-size:inherit">Current: '+esc(String(value))+'</strong></span>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ho-help]');if(!b)return;const panel=b.parentElement.nextElementSibling;if(!panel?.matches('[data-ho-help-text]'))return;const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));panel.hidden=!open;panel.style.display=open?'block':'none';});
async function updateHoldingOverlap(){
 const root=document.getElementById('holdingOverlap'),out=document.getElementById('hoResult');if(!root||!out||!root.open)return;
 const revision=++overlapRevision;
 try{
 const {overlapAnalysis}=await import('./engines/overlap.mjs');if(revision!==overlapRevision||!out.isConnected||!root.open)return;
 const funds=calc().open.filter(h=>h.type==='mf'&&overlapSelection.has(h.name)),rows=JSON.parse(localStorage.getItem(overlapKey)||'[]'),p=overlapAnalysis(funds,rows,today());
 const pair=(a,b)=>p.pairs.find(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a));
 root.querySelector('#hoCount').textContent=funds.length+' selected';
 const possible=funds.length*(funds.length-1)/2,avg=p.pairs.length?p.pairs.reduce((s,x)=>s+x.weight,0)/p.pairs.length:null;
 const equity=p.exposure.reduce((s,x)=>s+x.value,0),top=p.exposure.slice(0,10).reduce((s,x)=>s+x.weight,0),hhi=equity?p.exposure.reduce((s,x)=>s+(x.value/equity)**2,0):0;
 if(!p.exposure.length){overlapPairSelection=null;root.classList.remove('ho-pair-mode');delete root.dataset.pairScroll;for(const el of root.querySelectorAll('.ho-bottom,.ho-body>.note'))el.style.removeProperty('display');out.onclick=null;out.innerHTML=`<div class='card pad ho-kpis'><div><small>Selected value</small><strong>${cr(p.total)}</strong></div><div><small>Comparable pairs</small><strong>0 / ${possible}</strong></div></div><div class='card pad ho-empty'><h3>${funds.length?'Disclosures unavailable':'Select funds to begin'}</h3><p class='mut'>${funds.length?'No usable cached equity disclosures for the selected funds. Overlap and exposure cannot be calculated.':'Choose mutual funds using Select funds below.'}</p></div>`;return}
 out.innerHTML=`<section class='ho-summary'><small>${funds.length} funds selected</small><strong>${cr(p.total)}</strong><div class='ho-summary-metrics'><div><small>${overlapMetricHelp('Disclosure coverage',p.total?(100*p.covered/p.total).toFixed(2)+'%':'N/A','Covered fund value divided by selected fund value. Disclosures must pass validation and be no more than 45 days old. This does not measure completeness of every security.')}</small><b>${p.total?(100*p.covered/p.total).toFixed(2)+'%':'N/A'}</b></div><div><small>${overlapMetricHelp('Fund pairs analysed',p.pairs.length+'/'+possible,'Comparable pairs require valid disclosures with identical reporting dates. Total possible pairs = number of funds × (number of funds − 1) ÷ 2.')}</small><b>${p.pairs.length}/${possible}</b></div></div></section><details class='ho-quality ho-disclosure ${p.missing.length?'ho-warning':'ho-complete'}'><summary><span>${p.missing.length?'⚠':'✓'} ${p.missing.length} missing/stale disclosures</span><b>View details ›</b></summary><p class='mut'>${p.missing.map(esc).join(', ')||'None'} · Dates: ${p.dates.map(esc).join(', ')||'None'}</p></details>`+(funds.length<2?'<p>Select at least two funds for pairwise comparison.</p>':`<h3 class='ho-view-marker'>Weighted overlap matrix</h3>${overlapViews(funds,p,pair)}<div class='ho-matrix-panel' ${overlapView==='matrix'?'':'hidden'}><p class='mut'>Tap a percentage for common holdings. N/A means no comparable disclosure.</p><div class='ho-matrix-scroll' tabindex='0' aria-label='Scrollable overlap matrix'><table class='ho-matrix' aria-label='Weighted fund overlap percentages'><thead><tr><th scope='col'>Fund</th>${funds.map((_,i)=>`<th scope='col'>F${i+1}</th>`).join('')}</tr></thead><tbody>${funds.map((a,i)=>`<tr><th scope='row'>F${i+1}</th>${funds.map((b,j)=>{const x=pair(a.name,b.name);return `<td>${i===j?'<span class="ho-na">—</span>':x?`<button type='button' data-ho-pair='${p.pairs.indexOf(x)}' class='ho-cell ${x.weight>=40?'ho-high':x.weight>=20?'ho-mid':'ho-low'}' aria-label='F${i+1} and F${j+1}: ${x.weight.toFixed(2)} percent overlap'>${x.weight.toFixed(2)}%</button>`:'<span class="ho-na">N/A</span>'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div><div class='ho-legend'><span class='ho-low'>0–&lt;20% Low</span><span class='ho-mid'>20–&lt;40% Moderate</span><span class='ho-high'>40%+ High</span><span class='ho-na'>N/A Missing</span></div></div><details class='ho-quality'><summary>Fund key (${funds.length})</summary><div class='ho-fund-key'>${funds.map((h,i)=>`<div><b>F${i+1}</b><span>${esc(h.name)}</span></div>`).join('')}</div></details><div id='hoPair' tabindex='-1' aria-live='polite'></div>`)+`<h3>Selected fund analytics</h3><div class='ho-analytics-grid'><div class='ur'><span>${overlapMetricHelp('Average fund overlap',avg===null?'N/A':avg.toFixed(2)+'%','For each comparable pair, sum the smaller NAV weight of each shared security. Average those pair percentages equally. Lower overlap means less duplicated exposure, not necessarily lower risk.')}</span><b>${avg===null?'N/A':avg.toFixed(2)+'%'}</b></div><div class='ur'><span>${overlapMetricHelp('Unique securities',p.exposure.length||'N/A','Count distinct disclosed equity security ISINs across available funds. Repeated holdings count once. Missing disclosures can reduce the count.')}</span><b>${p.exposure.length||'N/A'}</b></div><div class='ur'><span>${overlapMetricHelp('Top 10 concentration',equity?top.toFixed(2)+'%':'N/A','Combined estimated exposure to the ten largest disclosed securities divided by total selected fund value. '+(equity?'Estimated top 10 value: '+cr(p.total*top/100)+'. ':'')+'Higher concentration means more exposure to a small number of securities.')}</span><b>${equity?top.toFixed(2)+'%':'N/A'}</b></div><div class='ur'><span>${overlapMetricHelp('Effective diversification',hhi?(1/hhi).toFixed(1):'N/A','Inverse concentration index: 1 divided by the sum of squared security weights within disclosed equity exposure. Equivalent number of equally weighted securities. Higher means more dispersed equity exposure, not necessarily lower market risk.')}</span><b>${hhi?(1/hhi).toFixed(1):'N/A'}</b></div></div><p class='mut'>Effective count uses disclosed equity exposure only; mixed dates and incomplete disclosures can distort comparisons.</p><h3 class='ho-exp-section-marker'>Combined underlying exposure</h3>${exposureDashboard(p,funds.length)}`;
 root.classList.remove('ho-pair-mode');for(const el of root.querySelectorAll('.ho-bottom,.ho-body>.note'))el.style.removeProperty('display');let section='overview';for(const el of [...out.children]){if(el.tagName==='H3'){if(el.textContent==='Weighted overlap matrix')section='overlap';else if(el.textContent==='Selected fund analytics')section='overview';else if(el.textContent==='Combined underlying exposure')section='exposure'}el.hidden=section!==overlapSection||(el.classList.contains('ho-matrix-panel')&&overlapView!=='matrix')} 
 const showPair=(x,scroll=false)=>{const detail=out.querySelector('#hoPair');if(!detail||!x)return;detail.innerHTML=`<section class='card pad' style='display:grid;gap:14px'><button type='button' data-ho-back-matrix style='justify-self:start'>‹ Back to comparisons</button>${overlapPairSummary(x)}<div style='display:grid;gap:8px;font-size:13px'><div><b style='color:#4385d1'>A</b> · ${esc(x.a)}</div><div><b style='color:#a47ad8'>B</b> · ${esc(x.b)}</div></div>${overlapPairCharts(x)}</section>`;const body=root.querySelector('.ho-body');if(scroll)root.dataset.pairScroll=String(body.scrollTop);root.classList.add('ho-pair-mode');for(const el of out.children){if(el===detail)continue;el.dataset.pairDisplay=el.style.display;el.style.setProperty('display','none','important')}for(const el of root.querySelectorAll('.ho-bottom,.ho-body>.note')){el.style.setProperty('display','none','important')}detail.hidden=false;detail.style.setProperty('display','block','important');if(scroll){body.scrollTop=0;detail.focus({preventScroll:true})}};
 if(overlapPairSelection){const selected=p.pairs.find(x=>x.a===overlapPairSelection.a&&x.b===overlapPairSelection.b||x.a===overlapPairSelection.b&&x.b===overlapPairSelection.a);if(selected)showPair(selected);else overlapPairSelection=null}
 out.onclick=e=>{const v=e.target.closest('[data-ho-view]'),f=e.target.closest('[data-ho-focus]');if(v||f){if(v)overlapView=v.dataset.hoView;if(f)overlapFocus=funds[Number(f.dataset.hoFocus)]?.name;overlapPairSelection=null;if(v)root.querySelector('.ho-body').scrollTop=0;updateHoldingOverlap();return}if(e.target.closest('[data-ho-back-matrix]')){overlapPairSelection=null;root.classList.remove('ho-pair-mode');for(const el of out.children){if(el.dataset.pairDisplay!==undefined){el.style.display=el.dataset.pairDisplay;delete el.dataset.pairDisplay}}for(const el of root.querySelectorAll('.ho-bottom,.ho-body>.note'))el.style.removeProperty('display');const detail=out.querySelector('#hoPair');if(detail){detail.innerHTML='';detail.hidden=true;detail.style.removeProperty('display')}root.querySelector('.ho-body').scrollTop=Number(root.dataset.pairScroll||0);return}const b=e.target.closest('[data-ho-pair]');if(!b)return;const x=p.pairs[Number(b.dataset.hoPair)];if(!x)return;overlapPairSelection={a:x.a,b:x.b};showPair(x,true)};
 }catch(e){out.textContent='Unable to analyze saved disclosures: '+e.message}
}
document.addEventListener('change',e=>{if(!e.target.matches('[data-ho-index]'))return;const h=calc().open.filter(h=>h.type==='mf')[Number(e.target.dataset.hoIndex)];if(!h)return;if(e.target.checked)overlapSelection.add(h.name);else overlapSelection.delete(h.name);updateHoldingOverlap()});
document.addEventListener('click',e=>{if(e.target.closest('#hoOpen')){openHoldingOverlap();return}const root=document.getElementById('holdingOverlap');if(!root)return;if(e.target.closest('#hoRefresh')){refreshOverlap(true).catch(()=>{});return}if(e.target.closest('#hoClose')){if(root.classList.contains('ho-pair-mode')){root.querySelector('[data-ho-back-matrix]')?.click();return}root.close();return}if(e.target.closest('#hoApply')){root.querySelector('.ho-picker').open=false;return}const t=e.target.closest('[data-ho-tab]');if(t){overlapPairSelection=null;overlapSection=t.dataset.hoTab;root.querySelectorAll('[data-ho-tab]').forEach(x=>{x.classList.toggle('on',x===t);x.setAttribute('aria-pressed',String(x===t))});root.querySelector('.ho-body').scrollTop=0;updateHoldingOverlap();return}const b=e.target.closest('#hoAll,#hoNone');if(!b)return;const all=b.id==='hoAll';overlapSelection=new Set(all?calc().open.filter(h=>h.type==='mf').map(h=>h.name):[]);document.querySelectorAll('[data-ho-index]').forEach(x=>x.checked=all);updateHoldingOverlap()});
let overlapBusy=false,overlapAttempt=0,overlapMessage='';
async function refreshOverlap(force=false){
 if(!document.getElementById('overlapOutput')&&!document.getElementById('holdingOverlap'))return;
 await showOverlap();
 const status=()=>{for(const id of ['overlapSyncStatus','hoSync']){const e=document.getElementById(id);if(e)e.textContent=overlapMessage}};
 status();if(overlapBusy)return;
 if(!force&&(Date.now()-overlapAttempt<3600000||Date.now()-Number(localStorage.getItem('overlap-refresh-at')||0)<86400000))return;
 overlapBusy=true;overlapAttempt=Date.now();overlapMessage='Refreshing public holdings catalog…';status();
 try{
 const {publicDisclosures}=await import('./services/providers/disclosures.mjs');
 const {validateDisclosure,overlapAnalysis}=await import('./engines/overlap.mjs');
 const names=calc().open.filter(h=>h.type==='mf').map(h=>h.name);
 if(!names.length)return;
 const p=await publicDisclosures(names);
 let rows=JSON.parse(localStorage.getItem(overlapKey)||'[]'),count=0;
 for(const d of p.rows){if(!validateDisclosure(d,today())||!calc().open.some(h=>h.type==='mf'&&h.name===d.scheme)||rows.some(x=>x.scheme===d.scheme&&x.date>d.date))continue;rows=rows.filter(x=>x.scheme!==d.scheme).concat(d);count++}
 localStorage.setItem(overlapKey,JSON.stringify(rows));if(!p.failures&&count===names.length&&names.every(n=>rows.some(x=>x.scheme===n&&Date.now()-Date.parse(x.date)<=45*864e5)))localStorage.setItem('overlap-refresh-at',String(Date.now()));
 const coverage=overlapAnalysis(calc().open.filter(h=>h.type==='mf'),rows,today());overlapMessage='Updated '+count+' of '+names.length+' funds. '+(coverage.missing.length?'Missing or stale: '+coverage.missing.join(' · ')+'. ':'All funds covered. ')+(p.failures?'Some provider requests failed. ':'')+'Saved disclosures retained.';
 }catch(e){overlapMessage='Public holdings refresh unavailable; saved disclosures retained. '+e.message}
 finally{overlapBusy=false;status();await showOverlap();await updateHoldingOverlap()}
}
document.addEventListener('click',e=>{if(e.target.closest('#overlapRefresh'))refreshOverlap(true)});

function overlapCard(){return `<details class='card pad'><summary>Advanced mutual fund disclosure management</summary><p class='mut'>Import official AMC equity disclosures as normalized JSON. Weights are percentages of entire scheme NAV.</p><a href='https://www.amfiindia.com/' target='_blank' rel='noopener noreferrer'>AMFI disclosures</a><button type='button' class='btn' id='overlapRefresh'>Refresh public holdings</button><p id='overlapSyncStatus' role='status'></p><label>Manual disclosure JSON<input type='file' id='overlapFile' accept='.json,application/json'></label><div id='overlapOutput' role='status'></div><p class='mut'>For overlap analysis, open Holdings and long-press funds.</p></details>`}
const overlapKey='portfolio-overlap-v1';
async function showOverlap(file){
 const out=document.getElementById('overlapOutput');if(!out)return;
 try{
 const {validateDisclosure,overlapAnalysis}=await import('./engines/overlap.mjs');
 let rows=JSON.parse(localStorage.getItem(overlapKey)||'[]');
 if(file){if(file.size>5000000)throw Error('Disclosure file too large');const d=JSON.parse(await file.text());if(!validateDisclosure(d,today())||!calc().open.some(h=>h.type==='mf'&&h.name===d.scheme))throw Error('Invalid disclosure or scheme name does not exactly match an open mutual fund.');if(rows.some(x=>x.scheme===d.scheme&&x.date>d.date))throw Error('A newer disclosure is already saved.');rows=rows.filter(x=>x.scheme!==d.scheme).concat(d);localStorage.setItem(overlapKey,JSON.stringify(rows))}
 const p=overlapAnalysis(calc().open,rows,today());
 out.textContent='Disclosure coverage: '+(p.total?(100*p.covered/p.total).toFixed(1):'0')+'% of mutual fund value. Missing or stale: '+(p.missing.join(', ')||'None');

 }catch(e){out.textContent=e.message||'Unable to read disclosures.'}
}
document.addEventListener('change',e=>{if(e.target.id==='overlapFile'&&e.target.files[0])showOverlap(e.target.files[0])});
document.addEventListener('click',e=>{if(e.target.closest('#overlapShow'))showOverlap()});
function stressRiskTile(C){
 const a=financialFeatures.stressRisk(C.open);if(!a)return '';
 return `<h2>Portfolio stress testing</h2><div class='card pad'><div class='ur'><span>Largest holding</span><b>${esc(a.largest)} · ${a.largestWeight.toFixed(2)}%</b></div><div class='ur'><span>Top five weight</span><b>${a.top5.toFixed(2)}%</b></div><div class='ur'><span>Effective number of holdings</span><b>${a.effective.toFixed(1)}</b></div>${a.scenarios.map(x=>`<div class='ur'><span>${esc(x.label)}<small class='mut'> · remaining ${cr(x.remaining)}</small></span><b class='l'>−${cr(x.loss)}</b></div>`).join('')}<p class='mut note'>Hypothetical instantaneous shocks to recorded holding values, which may include stale or estimated prices. No probability, correlation, fund overlap, tax or recovery assumptions. Not a forecast.</p></div>`;
}
// Phase 2: cash-flow-adjusted portfolio risk analytics. All portfolio calculations run locally.
function paBuild(){return financialFeatures.riskSeries(S,perfEnd(),dnum,PWH,NH,today(),new Map([...stockPriceBasis].map(([name,basis])=>[name,{basis,adjustedThrough:stockPriceCutoff.get(name)}])))}
function paStats(){return financialFeatures.riskStats(paBuild())}
function portfolioRiskTile(){const a=paStats(),months=a.months;
 if(!a.ready)return `<h2>Portfolio risk & rolling returns</h2><div class='card pad'><p class='mut'>Not enough complete monthly history yet. At least 4 complete monthly return periods are needed to show preliminary risk statistics. Annualised metrics become more meaningful with 12 or more periods.</p>${a.missing.length?`<p class='mut'>Missing or stale history: ${a.missing.slice(0,5).map(esc).join(', ')}${a.missing.length>5?' and '+(a.missing.length-5)+' more':''}. Load NAV history and import stock history to build a reliable series.</p>`:''}</div>`;
 const roll=a.roll,maxroll=roll.length?Math.max(...roll.map(x=>x.r)):null,minroll=roll.length?Math.min(...roll.map(x=>x.r)):null;
 const metric=(l,v)=>`<div><small>${l}</small><b>${v}</b></div>`;
 const dd=a.dd.slice(-36),lo=Math.min(0,...dd.map(x=>x.dd)),hi=Math.max(0,...dd.map(x=>x.dd));
 const chart=dd.length>1?`<div class='ur'><span>Maximum drawdown at sampled valuations</span><b class='l'>${pc(a.mdd)}</b></div><div class='stk' style='height:12px;background:var(--line);overflow:hidden'><i style='width:${Math.min(100,Math.abs(a.mdd))}%;background:var(--loss)'></i></div><div class='ur'><small>Current drawdown</small><b class='${dd[dd.length-1].dd<0?'l':'g'}'>${pc(dd[dd.length-1].dd*100)}</b></div>`:'';
 return `<h2>Portfolio risk & rolling returns</h2><div class='card pad'><div class='kv c3'>${metric('Annualised volatility',pc(a.vol))}${metric('Sharpe ratio',a.sh==null?'–':a.sh.toFixed(2))}${metric('Sortino ratio',a.so==null?'–':a.so.toFixed(2))}${metric('Maximum drawdown',pc(a.mdd))}${metric('Best month',pc(a.best))}${metric('Worst month',pc(a.worst))}${metric('Downside deviation (annualised)',pc(a.downsideVol))}${metric('Negative months',a.negativeMonths+' / '+months)}</div><p class='mut' style='margin-top:12px'>${months<12?'Preliminary estimates: fewer than 12 complete months. ':''}Based on ${months} complete monthly portfolio return periods through ${fd(a.monthlyEnd)}. Returns are cash-flow-adjusted using a monthly Modified Dietz approximation, then geometrically linked. Risk-free rate assumption: ${a.rf.toFixed(2)}% a year.</p>${chart}${a.roll.length?`<h3 style='margin:16px 0 6px'>Rolling 1-year returns</h3><div class='ur'><span>Best in available rolling windows</span><b class='g'>${pc(maxroll)}</b></div><div class='ur'><span>Worst in available rolling windows</span><b class='${minroll<0?'l':'g'}'>${pc(minroll)}</b></div><div class='ur'><span>Latest rolling 1-year</span><b class='${a.roll[a.roll.length-1].r<0?'l':'g'}'>${pc(a.roll[a.roll.length-1].r)}</b></div>`:`<p class='mut'>Rolling 1-year returns need at least 13 complete monthly valuation points.</p>`}<p class='mut note'>These are portfolio-level estimates, not a daily time-weighted return. Missing/stale prices are excluded rather than fabricated. Benchmark comparison is not included until a compatible benchmark history can be aligned to the same dates.</p></div>`;
}


// Phase 3: local performance attribution and concentration analysis.
// Realised profit uses the app's existing FIFO/fee-aware tax-lot engine.
function paAttribution(C){return financialFeatures.attribution(C,realized())}
function portfolioAttributionTile(C){
 const a=paAttribution(C),fmt=n=>cr(n),row=x=>`<div class='ur' style='gap:8px'><span style='flex:1;min-width:0;text-align:left;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>${esc(x.name)} <small class='mut'>${x.value>0?x.weight.toFixed(2)+'% of portfolio':'closed'}</small></span><b class='${x.total>=0?'g':'l'}'>${x.total>=0?'+':''}${fmt(x.total)}</b></div>`;
 const leaders=a.rows.slice(0,4),laggards=[...a.rows].reverse().filter(x=>x.total<0).slice(0,3);
 return `<h2>Performance attribution & concentration</h2><div class='card pad'><div class='kv c3'><div><small>Realised gains</small><b class='${a.totalReal>=0?'g':'l'}'>${fmt(a.totalReal)}</b></div><div><small>Unrealised gains</small><b class='${a.totalUnreal>=0?'g':'l'}'>${fmt(a.totalUnreal)}</b></div><div><small>Combined gain</small><b class='${a.net>=0?'g':'l'}'>${fmt(a.net)}</b></div></div>
 ${leaders.length?`<h3 style='margin:16px 0 6px'>Holding contribution (realised + unrealised)</h3>${leaders.map(row).join('')}`:'<p class="mut">No holding-level gain data is available yet.</p>'}
 ${laggards.length?`<h3 style='margin:16px 0 6px'>Largest negative contributors</h3>${laggards.map(row).join('')}`:''}
 <h3 style='margin:16px 0 6px'>Concentration</h3><div class='ur'><span>Top 3 holdings</span><b>${a.top3.toFixed(2)}%</b></div><div class='ur'><span>Largest holding</span><b>${a.largest?esc(a.largest.name)+' · '+a.largest.weight.toFixed(2)+'%':'–'}</b></div><div class='ur'><span>Concentration index (HHI)</span><b>${a.hhi.toFixed(0)} / 10,000</b></div>
 <p class='mut note'>Attribution combines FIFO realised gains (including recorded transaction fees) with current unrealised gains on open positions. Closed holdings remain included. Concentration uses current market value only. This is profit attribution, not a formal Brinson sector attribution.</p></div>`;
}


// Phase 4: whole-portfolio benchmark intelligence. Benchmark histories are cached locally.
const PBMS=[{id:'nifty50',name:'Nifty 50',symbol:'^NSEI'},{id:'nifty500',name:'Nifty 500',symbol:'^CRSLDX'},{id:'midcap150',name:'Nifty Midcap 150',symbol:'^NSEMDCP150'},{id:'smallcap250',name:'Nifty Smallcap 250',symbol:'^NSESMCP250'},{id:'sensex',name:'Sensex',symbol:'^BSESN'}];
let PBMSEL='nifty50',PBMMSG='',PBMBUSY=false;
const PBM_ATTEMPTS={};
async function pbmLoad(id,force=false){PBMMSG='Import official TRI CSV in Data tab.';updatePbmUi();}
async function pbmRows(id){const x=await pwGet('benchmark:'+id);return x&&x.data&&x.data.rows||[]}
function pbmCalc(id,portfolio){return pbmRows(id).then(rows=>financialFeatures.benchmark(rows,portfolio,S.tx,dnum,S.corporateActions??[]))}
async function portfolioBenchmarkTile(){const a=paBuild(),b=PBMS.find(x=>x.id===PBMSEL),cache=await pbmRows(PBMSEL);let c=null;if(cache.length)c=await pbmCalc(PBMSEL,a);const p=a.points||[],portRet=p.length>1?(p[p.length-1].index/p[0].index-1)*100:null;return `<h2>Whole-portfolio benchmark intelligence</h2><div class='card pad'><p class='mut'>Compare your complete portfolio with a market index using the same dated investment and redemption cash flows. Download official TRI history and import it locally.</p><div class='chips'>${PBMS.map(x=>`<button data-pbm='${x.id}' class='${PBMSEL===x.id?'on':''}'>${x.name}</button>`).join('')}</div>${PBMBUSY?`<p class='mut'>${esc(PBMMSG)}</p>`:c&&c.ready&&!c.missing&&c.points.length===p.length&&c.points.every((q,i)=>q.d===p[i].d)&&Number.isFinite(portRet)&&Number.isFinite(c.ret)?`<div class='kv c3' style='margin-top:12px'><div><small>Portfolio return</small><b class='${portRet>=0?'g':'l'}'>${pc(portRet)}</b></div><div><small>${esc(b.name)} return</small><b class='${c.ret>=0?'g':'l'}'>${pc(c.ret)}</b></div><div><small>Relative difference</small><b class='${portRet-c.ret>=0?'g':'l'}'>${portRet-c.ret>=0?'+':''}${(portRet-c.ret).toFixed(2)} pp</b></div></div><p class='mut'>Aligned period: ${fd(p[0].d)} to ${fd(p[p.length-1].d)}. ${c.missing?c.missing+' benchmark dates were skipped due to missing/stale prices. ':''}Returns use monthly Modified Dietz cash-flow adjustment and are indicative, not a daily time-weighted index.</p>`:`<p class='mut' style='margin-top:12px'>${esc((cache.length?(c?.reason||'Benchmark and portfolio history do not cover identical dates. Relative return is unavailable.'):PBMMSG||'No benchmark history cached yet. Load it to calculate a comparable return.'))}</p>`}<p class='mut'>${esc(PBMMSG)} ${cache.length?'Latest cached date: '+cache[cache.length-1][0]:''}</p><a href='https://www.niftyindices.com/reports/historical-data' target='_blank' rel='noopener noreferrer'>Official NSE Indices downloads</a><label>Import CSV for ${esc(b.name)}<input type='file' accept='.csv,text/csv' data-india-bm='${b.id}'></label><p class='mut note'>Use one index and one series type per CSV; importing replaces previous history. Verify the selected index before importing. Price-index returns exclude dividends; TRI includes reinvested dividends. Index returns exclude fund expense ratios, tracking error and investor taxes; the comparison is not an investable product return. Missing prices are not invented. Debt benchmark comparison is not included because a suitable verified debt-index series is not configured.</p></div>`}

function valuationSummary(holdings){const dates=holdings.map(h=>h.valuation?.date).filter(Boolean).sort();const estimated=holdings.filter(h=>!h.valuation||h.valuation.estimated||!h.valuation.date||h.valuation.status==='missing').length;const stale=holdings.filter(h=>h.valuation?.status==='stale').length;return (dates.length?'Valuation dates: '+fd(dates[0])+(dates[0]!==dates[dates.length-1]?' – '+fd(dates[dates.length-1]):''):'Valuation dates unavailable')+(estimated?' · '+estimated+' estimated/undated':'')+(stale?' · '+stale+' stale':'')}
const backupCopyKey='portfolio-last-copy-v1';
function backupReminder(){
 if(S.sample)return '';
 let copied=0;
 try{copied=Number(localStorage.getItem(backupCopyKey))}catch{}
 const age=Date.now()-copied;
 if(copied>0&&age>=0&&age<30*86400000)return '';
 return `<button type="button" class="btn ghost" data-a="open-backup">Back up your portfolio · Save a copy outside this browser</button>`;
}
function financialOverview(C){
 const wealth=S.sample?null:financialFeatures.wealthSummary(C.tv,S.wealthProfile);
 let goals;
 try{goals=financialFeatures.goalOutlook(readGoals())}catch{goals=null}
 const review=C.open.filter(h=>h.valuation?.status==='stale'||h.valuation?.estimated||!h.valuation?.date);
 const row=(tab,label,value,note)=>`<button type="button" data-t="${tab}">
  <span><b>${label}</b><small>${note}</small></span><strong>${value}</strong><span aria-hidden="true">›</span>
 </button>`;
 let items='';
 if(wealth){
  items+=row('wealth','Net worth',cr(wealth.netWorth),'Portfolio and other assets less debts');
  items+=row('wealth','Monthly cash flow',cr(wealth.surplus),wealth.surplus<0?'Expenses and EMIs exceed income':'Income less expenses and EMIs');
 }else if(!S.sample){
  items+=row('wealth','Net worth and cash flow',S.wealthProfile?'Review':'Set up','Add assets, debts, income and expenses');
 }
 if(!goals||goals.valid.length!==goals.rows.length){
  items+=row('planning','Financial goals','Review','Some goals could not be included');
 }else if(goals.valid.length){
  const note=goals.extra>0?cr(goals.extra)+' more per month needed':'Projected to meet all targets';
  items+=row('planning','Financial goals',goals.onTrack+' of '+goals.valid.length+' on track',note);
 }else{
  items+=row('goal-create','Financial goals','Add goal','Plan for a future expense');
 }
 if(review.length)items+=row('data','Review valuation quality',String(review.length)+' of '+C.open.length,'Holdings with stale, estimated or undated prices');
 return `<section class="card pad financial-overview" aria-labelledby="financial-heading">
  <h2 id="financial-heading">Financial overview</h2>${items}${backupReminder()}
 </section>`;
}
function home(C){
 if(!C.open.length){
  let hasPlan=!!S.wealthProfile;
  try{hasPlan||=readGoals().length>0}catch{hasPlan=true}
  return (hasPlan?financialOverview(C):'')+empty();
 }
 const mf=C.open.filter(h=>h.type==='mf'),stocks=C.open.filter(h=>h.type==='stock'),mfValue=mf.reduce((s,h)=>s+h.value,0),stockValue=stocks.reduce((s,h)=>s+h.value,0),share=C.tv>0?Math.max(0,Math.min(100,100*mfValue/C.tv)):0;
return(S.sample?`<div class='warn'>You’re viewing sample data.<button data-a='clear'>Clear it and start with your own</button></div>`:'')+`<div class='overview'><section class='hero overview-hero'><div class='hl'><span class='lab'>PORTFOLIO VALUE</span><button type='button' class='overview-refresh ${LV.busy?'spin':''}' data-a='livego' aria-label='Refresh mutual fund NAVs' ${LV.busy?'disabled aria-busy="true"':''}>${IC.refresh}</button></div><h1 class='portfolio-full-value'>${holdingChangeAmount(C.tv).replace(/^\+/,'')}</h1><div id='overview-day-change' class='overview-day-change'>${dailyHoldingMarkup(C.open,false)}</div><p class='sub'>${valuationSummary(C.open)}</p><p class='overview-refresh-status' role='status'>${esc(liveNote().trim())}</p><div class='overview-kpis overview-kpis-compact'><div><small>Invested</small><strong>${cr(C.tc)}</strong></div><div><small class='overview-gain-label'>Gain <span class='${cls(C.pl)}'>(${pc(C.plp)})</span></small><strong class='${cls(C.pl)}'>${cr(C.pl)}</strong></div><div><small>XIRR (p.a.)</small><strong class='${Number.isFinite(C.xirr)?cls(C.xirr):""}'>${Number.isFinite(C.xirr)?pc(C.xirr):'N/A'}</strong></div></div></section>
<section class='card pad'><h2>Portfolio performance</h2><div id='pfw'>${overviewPerformance(C)}</div></section>${financialOverview(C)}
<section class='card pad overview-mix'><div class='overview-heading'><h2>Investment mix</h2><span>${C.open.length} holdings</span></div><div class='mix-track' role='img' aria-label='Mutual funds ${share.toFixed(2)} percent of portfolio'><span style='width:${share}%'></span></div><div class='mix-legend'><div><small><i></i> Mutual funds · ${mf.length}</small><strong>${cr(mfValue)}</strong></div><div><small><i></i> Stocks · ${stocks.length}</small><strong>${cr(stockValue)}</strong></div></div><p class='mut'>By holding type, not underlying asset exposure.</p></section>
<div class='overview-heading'><h2>Top holdings</h2><button type='button' data-t='list'>View all ›</button></div><div class='list'>${[...C.open].sort((a,b)=>b.value-a.value).slice(0,5).map(h=>bar(h,C.tv)).join('')}</div></div>`}
let insightView='performance';
let insightLoaded='';
function insightsView(C){if(C&&!C.open.length)return empty();
 const safe=(label,fn)=>{try{return fn()}catch(e){console.error('Insights '+label,e);return `<div class='card pad' role='alert'><p>${esc(label)} could not be displayed.</p><p class='mut'>${esc(String(e?.message||e))}</p></div>`}};
 const lazy=(id,label,fn)=>insightLoaded===id?safe(label,fn):`<div class='card pad'><button type='button' class='btn ghost' data-insight-load='${id}'>Load ${label}</button></div>`;
 const section=(id,num,title,desc,body)=>`<section class="insight-section" id="insight-${id}"><header class="insight-heading"><span class="insight-number" aria-hidden="true">${num}</span><div><h2>${title}</h2><p>${desc}</p></div></header>${body}</section>`;
 return `<div class="insight-dashboard"><section class="hub-hero insight-hero"><span class="hub-kicker">PORTFOLIO INTELLIGENCE</span><h1>Understand your wealth.</h1><p>Performance, exposure and risk in one place.</p><div class="hub-metrics"><div><small>Annualized XIRR</small><strong>${C?pc(C.xirr):'–'}</strong></div><div><small>Unrealized gain</small><strong class="${C?cls(C.pl):''}">${C?cr(C.pl):'–'}</strong></div></div></section><nav class="insight-jumps" aria-label="Insights sections">${[['performance','Performance'],['risk','Risk'],['allocation','Allocation'],['tax','Tax']].map(([id,label])=>`<button type="button" data-insight-jump="${id}" aria-pressed="${insightView===id}" class="${insightView===id?'on':''}">${label}</button>`).join('')}</nav>
 ${insightView==='performance'?section('performance','01','Performance','Track returns and sources of gains',lazy('performance','performance analysis',()=>perfTile(C)+portfolioAttributionTile(C))+`<button class="btn ghost" data-t="time">Explore Portfolio Time Machine ›</button>`) : ''}
 ${insightView==='risk'?section('risk','02','Risk intelligence','Understand volatility, drawdowns and stress scenarios',`<details class="card pad insight-detail"><summary>Explore risk and stress analysis</summary>${lazy('risk','risk analysis',()=>portfolioRiskTile()+stressRiskTile(C))}</details>`) : ''}
 ${insightView==='allocation'?section('allocation','03','Diversification','Review concentration and asset allocation',lazy('allocation','allocation analysis',()=>alloc(C)+assetClassCard()+allocationPlanner(C))+`<details class="card pad insight-detail"><summary>Asset classes and rebalancing</summary></details><button class="btn ghost" data-t="list">Analyze mutual fund overlap in Holdings ›</button>`) : ''}
 ${insightView==='tax'?section('tax','04','Tax & redemption','Review estimated proceeds and lock-in periods',`<h2>If you redeemed today</h2><div class="card pad">${lazy('tax','tax analysis',()=>redeemRows(redeemSim())+elssCard()+harvestPanel())}</div>`) : ''}
 <section class="insight-section"><h2>Worth a look</h2>${lazy('observations','portfolio observations',()=>insights(C).map(([k,t])=>`<p class="ins ${k}">${t}</p>`).join(''))}</section></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-insight-jump]');if(!b)return;insightView=b.dataset.insightJump;insightLoaded='';render();document.querySelector('[data-insight-jump="'+insightView+'"]')?.focus({preventScroll:true});});
document.addEventListener('click',e=>{const b=e.target.closest('[data-insight-load]');if(!b)return;const id=b.dataset.insightLoad;b.disabled=true;b.textContent='Calculating…';setTimeout(()=>{if(tab!=='insights'||!b.isConnected)return;insightLoaded=id;render();},50)});
let holdingPeriod='1D';
const holdingPeriods=['1D',...Array.from({length:4},(_,i)=>(i+1)+'W'),...Array.from({length:12},(_,i)=>(i+1)+'M'),...Array.from({length:15},(_,i)=>(i+1)+'Y')];
let lsort='value',holdingQuery='',holdingAscending=false,holdingCompact=true;
try{const p=JSON.parse(localStorage.getItem('portfolio-ui-preferences-v1')||'{}');if(['value','ret','gain','xirr','dayAmount','dayPercent','periodAmount','periodPercent'].includes(p.sort))lsort=p.sort;if(typeof p.ascending==='boolean')holdingAscending=p.ascending;if(typeof p.compact==='boolean')holdingCompact=p.compact}catch{}
function saveHoldingPreferences(){try{localStorage.setItem('portfolio-ui-preferences-v1',JSON.stringify({sort:lsort,ascending:holdingAscending,compact:holdingCompact}))}catch{}}

function list(C){const activeSips=new Set(sips().filter(x=>x.active&&x.type==='mf').map(x=>x.name));const daily=new Map();const day=h=>{if(!daily.has(h.name))daily.set(h.name,holdingInvestorChange(h,'1D'));return daily.get(h.name)};const key={value:h=>h.value,ret:h=>h.plp,gain:h=>h.pl,xirr:h=>h.xirr,dayAmount:h=>day(h)?.abs,dayPercent:h=>day(h)?.pct,periodAmount:h=>holdingInvestorChange(h,h.type==='mf'?holdingPeriod:'1D')?.abs,periodPercent:h=>holdingInvestorChange(h,h.type==='mf'?holdingPeriod:'1D')?.pct}[lsort],L=C.open.filter(h=>flt==='all'||h.type===flt).sort((a,b)=>{const x=key(a),y=key(b);if(!Number.isFinite(x))return !Number.isFinite(y)?0:1;if(!Number.isFinite(y))return -1;return holdingAscending?x-y:y-x}),tot=L.reduce((s,h)=>s+h.value,0),cost=L.reduce((s,h)=>s+h.cost,0),gain=L.reduce((s,h)=>s+h.pl,0);
const visible=L.filter(h=>holdingMatches(h.name,holdingQuery));return `${holdingSummaryHero(C,L,tot,cost,gain)}<div class='seg holdings-filter'>${[['all','All '+C.open.length],['mf','Mutual funds'],['stock','Stocks']].map(([k,t])=>`<button class='${flt===k?'on':''}' aria-pressed='${flt===k}' data-f='${k}'>${t}</button>`).join('')}</div><div class='ho-quick-tools'><div class='ho-quick-sort'>${[[holdingPeriod==='1D'||flt==='stock'?'dayAmount':'periodAmount', (flt==='stock'?'1D':holdingPeriod)+' ₹'],['value','Value'],['ret','Gain %'],['xirr','XIRR']].map(([k,t])=>`<button type='button' data-ho-quick='${k}' aria-pressed='${lsort===k}' class='${lsort===k?'on':''}'>${t}${lsort===k?(holdingAscending?' ↑':' ↓'):''}</button>`).join('')}</div><details class='ho-filter-menu'><summary aria-label='Holding filters'><svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><path d='M3 6h18M3 12h18M3 18h18'/><circle cx='8' cy='6' r='2' fill='currentColor'/><circle cx='16' cy='12' r='2' fill='currentColor'/><circle cx='10' cy='18' r='2' fill='currentColor'/></svg><small>${flt==='stock'?'1D':holdingPeriod}</small></summary><div class='ho-filter-body'>${flt!=='stock'?holdingPeriodFilter():''}<label for='holdingSort'>Sort by</label><select id='holdingSort'>${[['value','Value'],['ret','Return %'],['gain','Gain'],['xirr','XIRR'],['dayAmount','1D Change ₹'],['dayPercent','1D Change %'],['periodAmount','Selected period ₹ (stocks 1D)'],['periodPercent','Selected period % (stocks 1D)']].map(([k,t])=>`<option value='${k}' ${lsort===k?'selected':''}>${t}</option>`).join('')}</select><button type='button' data-holding-direction>Direction ${holdingAscending?'↑':'↓'}</button><button type='button' data-holding-layout>${holdingCompact?'Detailed':'Compact'}</button></div></details></div><label class='holding-search-label' for='holdingSearch'>Search holdings</label><input id='holdingSearch' type='search' placeholder='Search holdings' value='${esc(holdingQuery)}'><p class='mut ho-count-hidden' id='holding-count' aria-live='polite' style='margin:0 2px 4px'>${visible.length} of ${L.length} holdings · sorted by ${({value:'value',ret:'return',gain:'gain',xirr:'XIRR',dayAmount:'1D Change ₹',dayPercent:'1D Change %',periodAmount:'Period Change ₹',periodPercent:'Period Change %'})[lsort]}</p><div class='list' id='holding-results'>`+(L.map(h=>{const c=chgOf(h),weight=C.tv>0?Math.max(0,Math.min(100,100*h.value/C.tv)):0;if(h.type==='mf')return mutualFundHoldingRow(h,c,weight,activeSips.has(h.name));return `<button ${holdingMatches(h.name,holdingQuery)?'':'hidden'} class='hc ${holdingCompact?'hc-compact':''}' ${h.type==='mf'?`data-ho-fund='${esc(h.name)}'`:''} data-h='${esc(h.name)}'>${h.type==='mf'?`<span class='ho-check' aria-hidden='true'></span>`:''}<div class='hct'>${av(h.name)}<div class='hm'><b>${esc(h.name)}</b><small>${(+h.units.toFixed(3)).toLocaleString('en-IN')+' '+(h.type==='mf'?'units':'shares')+' at '+px(h.price)}</small></div>${pill(h.pl,ap(h.plp))}</div>${holdingCompact?`<div class='holding-compact-value'><strong>${cr(h.value)}</strong><small class='${cls(h.pl)}'>${cr(h.pl)} gain</small><small>XIRR ${pc(h.xirr)} · ${weight.toFixed(2)}% wt.</small></div>`:`<div class='holding-value'><div><small>Current value</small><strong>${cr(h.value)}</strong></div><div><small>Unrealized gain</small><strong class='${cls(h.pl)}'>${cr(h.pl)}</strong></div></div><div class='holding-meta'><span>Invested <b>${cr(h.cost)}</b></span><span>XIRR <b>${pc(h.xirr)}</b></span></div><div class='holding-weight'><span class='holding-track'><i style='width:${weight}%'></i></span><small>${weight.toFixed(2)}% of portfolio</small></div>`}</button>`}).join(''))+`<p id='holding-no-results' class='mut' ${visible.length?'hidden':''}>No investments in this category.</p></div><p class='mut note'>Tap a holding for details. Use Overlap to compare mutual fund holdings.</p>`}


document.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b&&['value','ret','gain','xirr','dayAmount','dayPercent','periodAmount','periodPercent'].includes(b.dataset.s)){lsort=b.dataset.s;saveHoldingPreferences()}});
function holdingMatches(name,query){return String(name).toLowerCase().includes(String(query).trim().toLowerCase())}
document.addEventListener('input',e=>{if(e.target.id!=='holdingSearch')return;holdingQuery=e.target.value;const rows=document.querySelectorAll('#holding-results .hc');let count=0;for(const row of rows){row.hidden=!holdingMatches(row.dataset.h,holdingQuery);if(row.classList.contains('mf-holding-row'))row.style.display=row.hidden?'none':'block';if(!row.hidden)count++}const label=document.getElementById('holding-count');if(label)label.textContent=count+' of '+rows.length+' holdings · sorted by '+({value:'value',ret:'return',gain:'gain',xirr:'XIRR',dayAmount:'1D Change ₹',dayPercent:'1D Change %',periodAmount:'Period Change ₹',periodPercent:'Period Change %'})[lsort];const empty=document.getElementById('holding-no-results');if(empty)empty.hidden=count!==0;});
document.addEventListener('click',e=>{if(e.target.closest('[data-holding-direction]')){holdingAscending=!holdingAscending;saveHoldingPreferences();render()}else if(e.target.closest('[data-holding-layout]')){holdingCompact=!holdingCompact;saveHoldingPreferences();render()}});
let hoMode=false,hoPress=null,hoSuppressUntil=0;
function paintHoldingSelection(){
 const bar=document.getElementById('hoSelectBar');if(!bar)return;
 const dock=document.getElementById('ho-selection-dock'),actions=document.querySelector('.ho-integrated-actions');
 if(dock&&actions){if(hoMode){dock.appendChild(bar);actions.classList.add('ho-selection-active')}else{actions.appendChild(bar);actions.classList.remove('ho-selection-active')}}
 const funds=calc().open.filter(h=>h.type==='mf');
 if(hoMode)overlapSelection=new Set(funds.filter(h=>overlapSelection.has(h.name)).map(h=>h.name));
 const n=hoMode?overlapSelection.size:0;
 bar.innerHTML=hoMode?`<span class='ho-selected-count' role='status'>${n} selected</span><button type='button' id='hoSelectAll'>Select all</button><button type='button' id='hoCancel'>Cancel</button><button type='button' id='hoAnalyze' ${n<2?'disabled':''}>Analyze (${n})</button>`:"<button type='button' id='hoStart'>Overlap</button>";
 document.querySelectorAll('[data-ho-fund]').forEach(b=>{const on=hoMode&&overlapSelection.has(b.dataset.hoFund);b.classList.toggle('ho-selected',on);b.classList.toggle('ho-selectable',hoMode);if(hoMode)b.setAttribute('aria-pressed',String(on));else b.removeAttribute('aria-pressed')});
 const hint=document.getElementById('hoHint');if(hint)hint.hidden=hoMode;
}
function stopHoPress(){if(hoPress){clearTimeout(hoPress.timer);hoPress=null}}
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-ho-fund]');if(!b||hoMode||!e.isPrimary||e.button!==0)return;stopHoPress();const p={x:e.clientX,y:e.clientY,id:e.pointerId};hoPress=p;p.timer=setTimeout(()=>{if(hoPress!==p||!b.isConnected)return;hoMode=true;overlapSelection=new Set([b.dataset.hoFund]);hoSuppressUntil=Date.now()+1200;paintHoldingSelection();stopHoPress()},500)});
document.addEventListener('pointermove',e=>{if(hoPress&&e.pointerId===hoPress.id&&Math.hypot(e.clientX-hoPress.x,e.clientY-hoPress.y)>10)stopHoPress()});
for(const type of ['pointerup','pointercancel','scroll'])document.addEventListener(type,stopHoPress,true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('[data-ho-fund]'))e.preventDefault()});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ho-fund]');if(b&&(hoMode||Date.now()<hoSuppressUntil)){e.preventDefault();e.stopImmediatePropagation();if(Date.now()<hoSuppressUntil){hoSuppressUntil=0;return}const n=b.dataset.hoFund;if(overlapSelection.has(n))overlapSelection.delete(n);else overlapSelection.add(n);paintHoldingSelection();return}
 const action=e.target.closest('#hoStart,#hoSelectAll,#hoCancel,#hoAnalyze');if(action){e.preventDefault();if(action.id==='hoStart'){hoMode=true;overlapSelection=new Set()}else if(action.id==='hoSelectAll'){overlapSelection=new Set(calc().open.filter(h=>h.type==='mf').map(h=>h.name))}else if(action.id==='hoCancel'){hoMode=false;overlapSelection=null}else if(action.id==='hoAnalyze'&&overlapSelection.size>=2){hoMode=false;openHoldingOverlap()}paintHoldingSelection();return}
 if(e.target.closest('[data-t],[data-f]')){hoMode=false;overlapSelection=null;stopHoPress()}
},true);

document.addEventListener('change',e=>{if(e.target.id==='holdingSort'&&['value','ret','gain','xirr','dayAmount','dayPercent','periodAmount','periodPercent'].includes(e.target.value)){lsort=e.target.value;saveHoldingPreferences();render()}});

function overlapPairCharts(x){
 const rows=[...x.details].sort((a,b)=>b.weight-a.weight),max=Math.max(1,...rows.flatMap(h=>[h.a,h.b]));
 return `<section style='display:grid;gap:12px'><h3 style='margin:0'>Common underlying stocks · ${rows.length}</h3><small class='mut'>Weights as % of each fund NAV. Shared = lower of A and B. All bars use the same scale: 0–${max.toFixed(2)}%.</small>${rows.length?rows.map((h,i)=>`<div style='display:grid;gap:7px;border-top:1px solid rgba(127,127,127,.22);padding-top:12px'><div style='display:flex;align-items:baseline;gap:8px'><small class='mut'>${i+1}</small><b style='flex:1;min-width:0;font-size:14px;overflow-wrap:anywhere'>${esc(h.name)}</b><b style='white-space:nowrap;font-size:14px'>${h.weight.toFixed(2)}%</b></div>${[['A',h.a,'#4385d1'],['B',h.b,'#a47ad8']].map(([label,v,color])=>`<div style='display:grid;grid-template-columns:14px minmax(0,1fr) 54px;align-items:center;gap:6px;font-size:12px'><span>${label}</span><div style='height:9px;background:rgba(127,127,127,.12);border-radius:4px'><div style='height:100%;width:${100*v/max}%;background:${color};border-radius:4px'></div></div><b style='text-align:right'>${v.toFixed(2)}%</b></div>`).join('')}</div>`).join(''):'<p class="mut">No common disclosed equity holdings.</p>'}</section>`;
}

function overlapPairSummary(x){
 const pct=Math.max(0,Math.min(100,x.weight)),arc=2*Math.PI*46;
 return `<div style='padding:14px;border-radius:12px;background:rgba(127,127,127,.09);display:grid;gap:10px'><h3 style='margin:0'>Weighted overlap</h3><div style='display:flex;align-items:center;gap:12px;flex-wrap:wrap'><svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120' width='120' height='120' style='display:block;width:120px;height:120px;flex:none' role='img' aria-label='${pct.toFixed(2)} percent overlap'><circle cx='60' cy='60' r='46' fill='none' stroke='currentColor' opacity='.15' stroke-width='14'/><circle cx='60' cy='60' r='46' fill='none' stroke='#4385d1' stroke-width='14' stroke-dasharray='${arc*pct/100} ${arc}' transform='rotate(-90 60 60)'/><text x='60' y='65' text-anchor='middle' fill='currentColor' font-size='17' font-weight='700'>${pct.toFixed(2)}%</text></svg><div style='flex:1;min-width:110px'><strong style='font-size:24px'>${pct.toFixed(2)}%</strong><div style='font-size:12px'>Shared equity weight</div><div style='font-size:12px;margin-top:8px'>${(100-pct).toFixed(2)}% remaining NAV weight</div></div></div><small class='mut'>${x.common} common stocks · ${esc(x.date)} · Remaining NAV may include debt and cash.</small></div>`;
}

function mutualFundHoldingRow(h,c,weight,activeSip=false){
 const full=v=>'₹'+Math.round(Math.abs(v)).toLocaleString('en-IN');
 const end=S.pxd?.[h.name],history=(typeof NH!=='undefined'?NH[h.name]?.d:[])||[];c=holdingInvestorChange(h,holdingPeriod);const start=c?.since,days=(Date.parse(end)-Date.parse(start))/86400000;
 const valid=c&&Number.isFinite(c.abs)&&days>0;
 const reason=!end?'NAV date missing':!history.length?'NAV history unavailable':'Comparable NAV unavailable';
 const move=valid?`<span class='mut' title='Cash-flow-adjusted gain and Modified Dietz return · ${fd(start)} – ${fd(end)}'>${holdingPeriod}</span> <b class='${cls(c.abs)}' style='white-space:nowrap'>${holdingChangeAmount(c.abs)} · ${Number.isFinite(c.pct)?(c.pct>0?'▲':c.pct<0?'▼':'—')+Math.abs(c.pct).toFixed(2)+'%':'N/A'}</b>`:`<span class='mut' title='${reason}'>${holdingPeriod} · ${NHBUSY?'Loading…':'N/A'}</span>`;
 return `<button type='button' ${holdingMatches(h.name,holdingQuery)?'':'hidden'} class='hc mf-holding-row' data-ho-fund='${esc(h.name)}' data-h='${esc(h.name)}' style='${holdingMatches(h.name,holdingQuery)?'display:block;':'display:none;'}text-align:left;width:100%;padding:12px 10px'><div class='mf-holding-head' style='display:flex;align-items:center;gap:8px'><span class='ho-check' aria-hidden='true'></span><span style='display:flex;flex:none;width:36px;height:36px;border-radius:50%;overflow:hidden;align-items:center;justify-content:center'>${av(h.name)}</span><div style='flex:1;min-width:0'><b class='mf-holding-name' title='${esc(h.name)}' style='display:block;font-size:14px;line-height:1.25'>${esc(h.name)}</b><div style='display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;line-height:1.5;margin-top:2px'><span style='min-width:0'>${move}</span>${activeSip?`<span aria-label='Recent active SIP activity' title='SIP instalment detected within the last 40 days; mandate not verified' style='flex:none;white-space:nowrap;font-size:10px;font-weight:600;color:#16834b;background:rgba(22,163,106,.12);border-radius:10px;padding:1px 6px'>● SIP</span>`:''}</div></div></div><div class='mf-holding-values' style='display:grid;font-variant-numeric:tabular-nums'><div style='min-width:0'><small class='mut' style='font-size:11px'>Invested</small><strong style='display:block;margin-top:3px'>${full(h.cost)}</strong></div><div style='min-width:0;text-align:center'><small class='mut' style='font-size:11px'>Current</small><strong style='display:block;margin-top:3px'>${full(h.value)}</strong></div><div style='min-width:0;text-align:right'><small style='font-size:11px'>Gain <b class='${cls(h.pl)}' style='white-space:nowrap'>(${h.pl>0?'▲':h.pl<0?'▼':'—'}${Math.abs(h.plp).toFixed(2)}%)</b></small><strong class='${cls(h.pl)}' style='display:block;margin-top:3px'>${h.pl>0?'+':h.pl<0?'−':''}${full(h.pl)}</strong></div></div>${holdingCompact?'':`<div style='display:flex;justify-content:space-between;margin-top:7px;font-size:10px' class='mut'><span>XIRR ${pc(h.xirr)}</span><span>${weight.toFixed(2)}% of portfolio</span></div>`}</button>`;
}

function holdingPeriodFilter(){return "<div style='display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 2px;padding:4px 0'><label for='holdingPeriod' class='mut' style='font-size:12px;white-space:nowrap;flex:1;min-width:0'>MF investment return period</label><select id='holdingPeriod' style='width:88px;max-width:88px;min-width:0;flex:0 0 88px;font-size:13px;min-height:34px;height:34px;padding:4px 8px;margin:0'>"+holdingPeriods.map(p=>"<option "+(p===holdingPeriod?"selected":"")+">"+p+"</option>").join("")+"</select></div>"}
document.addEventListener('change',e=>{if(e.target.id==='holdingPeriod'&&holdingPeriods.includes(e.target.value)){holdingPeriod=e.target.value;render()}});
function holdingPeriodChange(history,end,price,units,period){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(end||'')||!Number.isFinite(price)||price<=0||!Number.isFinite(units)||!holdingPeriods.includes(period))return null;
 const rows=history.filter(([d,p])=>d<=end&&Number.isFinite(p)&&p>0).sort((a,b)=>b[0].localeCompare(a[0]));
 const same=rows.find(([d])=>d===end);
 if(same&&Math.abs(same[1]-price)>0.000051)return null;
 let prior;
 if(period==='1D'){prior=rows.find(([d])=>d<end);if(prior&&Date.parse(end)-Date.parse(prior[0])>7*86400000)return null;}
 else{
 const target=new Date(end+'T00:00:00Z'),n=parseInt(period),unit=period.slice(-1);
 if(unit==='W')target.setUTCDate(target.getUTCDate()-7*n);
 else{const day=target.getUTCDate();target.setUTCDate(1);target.setUTCMonth(target.getUTCMonth()-n*(unit==='Y'?12:1));target.setUTCDate(Math.min(day,new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate()))}
 const date=target.toISOString().slice(0,10);prior=rows.find(([d])=>d<=date);
 if(prior&&Date.parse(date)-Date.parse(prior[0])>7*86400000)return null;
 }
 return prior?{abs:(price-prior[1])*units,pct:(price/prior[1]-1)*100,since:prior[0]}:null;
}

function holdingInvestorChange(h,period){
 const end=h.valuation?.date;if(end!==S.pxd?.[h.name]||h.valuation?.estimated)return null;let history=h.type==='mf'?(NH[h.name]?.d||[]):(PWH[h.name]||[]);
 if(period==='1D'&&h.type==='mf'){const prior=S.ppx?.[h.name];if(Array.isArray(prior)&&prior[1]<end&&Number.isFinite(prior[0])&&prior[0]>0&&!history.some(r=>r[0]===prior[1]))history=[...history,[prior[1],prior[0]]].sort((a,b)=>a[0].localeCompare(b[0]));}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(end||'')||!Number.isFinite(h.price)||h.price<=0||!Number.isFinite(h.units)||!holdingPeriods.includes(period))return null;
 const tx=S.tx.filter(t=>t.name===h.name&&t.type===h.type).sort((a,b)=>a.date.localeCompare(b.date));
 if(!tx.length||tx.some(t=>t.date>end))return null;
 const actions=(S.corporateActions??[]).filter(a=>a.name===h.name&&a.type===h.type);
 if(h.type==='stock'&&actions.length){
  const basis=stockPriceBasis.get(h.name)??'unknown',adjustedThrough=stockPriceCutoff.get(h.name);
  history=history.map(([date,price])=>[date,normalizeHistoricalPrice({date,price,type:h.type,name:h.name,basis,adjustedThrough,actions})]);
 }
 const nav=holdingPeriodChange(history,end,h.price,h.units,period);
 const target=new Date(end+'T00:00:00Z'),n=parseInt(period),unit=period.slice(-1);
 if(period==='1D')target.setUTCDate(target.getUTCDate()-1);
 else if(unit==='W')target.setUTCDate(target.getUTCDate()-7*n);
 else{const d=target.getUTCDate();target.setUTCDate(1);target.setUTCMonth(target.getUTCMonth()-n*(unit==='Y'?12:1));target.setUTCDate(Math.min(d,new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate()))}
 const since=nav?.since||target.toISOString().slice(0,10);
 if(!nav&&tx[0].date<=since)return null;
 const days=(Date.parse(end)-Date.parse(since))/86400000;if(days<=0)return null;
 const startLot=fifoLedger(tx,since,actions)[0],closing=fifoLedger(tx,end,actions)[0];
 if(!closing||closing.unmatched>1e-9||closing.rejectedActions?.length||closing.rejectedTransactions?.length)return null;
 if(Math.abs(closing.units-h.units)>Math.max(1e-6,Math.abs(h.units)*1e-8))return null;
 const openingUnits=startLot?.units??0;
 let net=0,weighted=0,moneyIn=0,moneyOut=0;
 for(const [date,cash] of closing.flows){
  if(date<=since)continue;
  const flow=-cash;
  net+=flow;
  if(flow>=0)moneyIn+=flow;else moneyOut-=flow;
  weighted+=flow*(Date.parse(end)-Date.parse(date))/86400000/days;
 }
 const openingPrice=history.find(([d,p])=>d===since&&Number.isFinite(p)&&p>0)?.[1];
 if(openingUnits>1e-8&&(!nav||!openingPrice))return null;
 const opening=openingUnits*(openingPrice||0),abs=h.units*h.price-opening-net,capital=opening+weighted;
 return {abs,pct:capital>0?abs/capital*100:null,since,capital,opening,net,moneyIn,moneyOut,end};
}
function holdingChangeAmount(v){return (v<0?'−':v>0?'+':'')+'₹'+Math.abs(v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}
function dailyHoldingAggregate(targets){
 const end=targets.map(h=>h.valuation?.date).filter(Boolean).sort().at(-1);
 const changes=targets.map(h=>{const c=holdingInvestorChange(h,'1D');return {h,c:c?{...c,carried:c.end!==end}:null}});
 const valid=changes.filter(x=>x.c&&Number.isFinite(x.c.abs)&&Number.isFinite(x.c.capital));
 const aligned=valid.length>0&&new Set(valid.map(x=>x.c.since)).size===1&&new Set(valid.map(x=>x.c.end)).size===1;
 const complete=valid.length===targets.length;
 return {changes:valid,gain:complete?valid.reduce((sum,x)=>sum+x.c.abs,0):null,capital:complete?valid.reduce((sum,x)=>sum+x.c.capital,0):null,count:valid.length,total:targets.length,aligned,carried:valid.filter(x=>x.c.carried).length,start:valid.map(x=>x.c.since).sort()[0],end:valid.map(x=>x.c.end).sort().at(-1)};
}
function dailyHoldingMarkup(targets,showDates=false){
 const r=dailyHoldingAggregate(targets);
 if(!r.count)return '<span>1 day change · History unavailable</span>';
 if(r.count!==r.total)return '<span>1 day change · Unavailable</span><small>'+(r.count!==r.total?'Incomplete price history':'Mixed valuation dates')+'</small>';
 const direction=r.gain>0?'up':r.gain<0?'down':'flat';
 return `<span class="day-change-label">1 day change</span><strong class="day-change-${direction}">${r.gain>0?'▲ ':r.gain<0?'▼ ':''}${holdingChangeAmount(r.gain)}${r.capital>0?' ('+pc(r.gain/r.capital*100)+')':' (N/A)'}</strong>${!r.aligned?`<small>Latest published changes · ${r.carried} holdings with earlier NAVs. Dates differ by holding.</small>`:showDates?`<small>${fd(r.start)} – ${fd(r.end)}</small>`:''}`;
}
function holdingSummaryHero(C,L,tot,cost,gain){
 const all=flt==='all',label=all?'PORTFOLIO VALUE':flt==='mf'?'MUTUAL FUNDS':'STOCKS';
 const daily=dailyHoldingMarkup(L,false);
 const rate=all?C.xirr:C.xirrByType?.[flt]??null;
 const warning=L.some(h=>!h.valuation||h.valuation.estimated||!h.valuation.date||['missing','stale'].includes(h.valuation.status));
 return `<section class='hero overview-hero holdings-summary ho-redesign'><div class='ho-hero-label'><span class='lab'>${label}</span><small>${L.length} holdings</small>${flt!=='stock'&&L.some(h=>h.type==='mf')?`<button type='button' class='overview-refresh ${LV.busy?'spin':''}' data-a='livego' data-refresh-scope='holdings' aria-label='Refresh mutual funds in this card' ${LV.busy?'disabled':''}>${IC.refresh}</button>`:''}</div><h1 class='portfolio-full-value'>${holdingChangeAmount(tot).replace(/^\+/,'')}</h1><div class='overview-day-change'>${daily}</div>${warning?`<p class='sub'>⚠ Valuation data warning</p>`:''}<div class='overview-kpis overview-kpis-compact'><div><small>Invested</small><strong>${cr(cost)}</strong></div><div><small class='overview-gain-label'>Gain <span class='${cls(gain)}'>(${pc(cost>0?gain/cost*100:null)})</span></small><strong class='${cls(gain)}'>${cr(gain)}</strong></div><div><small>XIRR (p.a.)</small><strong class='${Number.isFinite(rate)?cls(rate):""}'>${Number.isFinite(rate)?pc(rate):'N/A'}</strong></div></div><div class='chips holdings-actions ho-integrated-actions'><button data-hist=''><span aria-hidden='true'>⇅</span>Transactions</button>${elssData().length?`<button data-a='elss'><span aria-hidden='true'>♙</span>ELSS lock-in</button>`:''}${flt!=='stock'?holdingOverlap(C):''}</div></section><div id='ho-selection-dock' class='ho-selection-dock'></div>`;

}

function exposureDashboard(p,count){
 const concentration=n=>p.exposure.slice(0,n).reduce((sum,x)=>sum+x.weight,0);
 const max=p.exposure[0]?.weight||1,scale=concentration(20)||1;
 return `<section class='ho-exposure'><div class='card pad ho-exp-summary'><div class='ho-exp-heading'><strong>Combined underlying exposure</strong><span>${count} funds</span></div><small class='mut'>% of total selected fund value</small><div class='ho-exp-concentration'>${[5,10,20].map(n=>`<div><span>Top ${n}</span><div class='ho-exp-track'><i style='width:${Math.min(100,100*concentration(n)/scale)}%'></i></div><b>${concentration(n).toFixed(2)}%</b></div>`).join('')}</div><div class='ho-exp-quality'><span class='mut'>${p.missing.length?'⚠':'✓'} ${p.total?(100*p.covered/p.total).toFixed(1):'0'}% coverage · ${p.missing.length} missing/stale · ${p.dates.map(esc).join(', ')||'No dates'}</span><details><summary aria-label='Exposure methodology'>i</summary><p>Exposure percentages use total selected fund value. Concentration bars are relative to Top 20; stock bars are relative to the largest disclosed exposure. Mixed disclosure dates may affect comparisons.</p></details></div></div><div class='ho-exp-controls ho-inline-v141' style='display:flex!important;align-items:center;gap:6px;flex-wrap:nowrap!important;margin:10px 0'><label class='ho-exp-searchbox' style='display:flex!important;flex:1.25 1 0;min-width:0;margin:0;align-items:center'><svg aria-hidden='true' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><circle cx='10.5' cy='10.5' r='6.5'/><path d='m16 16 5 5'/></svg><input type='search' placeholder='Search stocks' aria-label='Search stocks' data-exp-search style='width:0!important;flex:1;min-width:0'></label><label class='ho-exp-selectbox'><select aria-label='Filter stocks' data-exp-filter><option value='all'>All stocks</option><option value='shared'>Overlapping</option><option value='unique'>Single fund</option></select><svg aria-hidden='true' viewBox='0 0 16 16' width='12' height='12' fill='currentColor'><path d='M3 6h10l-5 5z'/></svg></label><label class='ho-exp-selectbox'><select aria-label='Sort exposure' data-exp-sort><option value='weight'>Exposure %</option><option value='value'>Exposure amount</option><option value='funds'>Fund count</option></select><svg aria-hidden='true' viewBox='0 0 16 16' width='12' height='12' fill='currentColor'><path d='M3 6h10l-5 5z'/></svg></label></div><div class='ho-exp-list'>${p.exposure.map(x=>`<details class='ho-exp-row' data-exp-name='${esc(x.name.toLowerCase())}' data-exp-funds='${x.funds}' data-exp-value='${x.value}' data-exp-weight='${x.weight}'><summary><div class='ho-exp-main'><div><strong>${esc(x.name)}</strong><small class='${x.funds>1?'g':'mut'}'>${x.funds} ${x.funds===1?'fund':'funds · Overlapping'}</small></div><div class='ho-exp-number'><b>${cr(x.value)}</b><small>${x.weight.toFixed(2)}%</small></div></div><div class='ho-exp-track'><i style='width:${Math.min(100,100*x.weight/max)}%'></i></div></summary><div class='ho-exp-details'><small class='mut'>Estimated fund-wise exposure</small>${x.contributions.map(c=>`<div><span>${esc(c.name)}<small class='mut'>${c.weight.toFixed(2)}% of fund NAV · ${esc(c.date)}</small></span><b>${cr(c.value)}</b></div>`).join('')}</div></details>`).join('')}</div><p class='mut' data-exp-empty hidden>No matching stocks.</p></section>`;
}
function filterExposure(root){
 const q=root.querySelector('[data-exp-search]').value.trim().toLowerCase(),f=root.querySelector('[data-exp-filter]').value,k=root.querySelector('[data-exp-sort]').value,list=root.querySelector('.ho-exp-list');
 const rows=[...list.children].sort((a,b)=>Number(b.dataset['exp'+k[0].toUpperCase()+k.slice(1)])-Number(a.dataset['exp'+k[0].toUpperCase()+k.slice(1)]));let count=0;
 for(const row of rows){const n=Number(row.dataset.expFunds);row.hidden=!(row.dataset.expName.includes(q)&&(f==='all'||(f==='shared'?n>1:n===1)));if(!row.hidden)count++;list.append(row)}
 root.querySelector('[data-exp-empty]').hidden=count!==0;
}
document.addEventListener('input',e=>{if(e.target.matches('[data-exp-search]'))filterExposure(e.target.closest('.ho-exposure'))});
document.addEventListener('change',e=>{if(e.target.matches('[data-exp-filter],[data-exp-sort]'))filterExposure(e.target.closest('.ho-exposure'))});

document.addEventListener('click',e=>{const b=e.target.closest('[data-ho-quick]');if(!b)return;const k=b.dataset.hoQuick;if(lsort===k)holdingAscending=!holdingAscending;else{lsort=k;holdingAscending=false}saveHoldingPreferences();render()});

document.addEventListener('click',e=>{const menu=document.querySelector('.ho-filter-menu[open]');if(menu&&!menu.contains(e.target))menu.open=false;});

function overlapViews(funds,p,pair){
 if(!funds.some(h=>h.name===overlapFocus))overlapFocus=funds[0]?.name;
 const idx=n=>funds.findIndex(h=>h.name===n),code=n=>'F'+(idx(n)+1),tone=v=>v>=40?'ho-high':v>=20?'ho-mid':'ho-low';
 const row=(label,x,description)=>`<button type='button' class='ho-compare-row' ${x?'data-ho-pair="'+p.pairs.indexOf(x)+'"':'disabled'} aria-label='${esc(description)}: ${x?x.weight.toFixed(2)+'% overlap':'unavailable'}'><b>${label}</b><span class='ho-compare-track'><i class='${x?tone(x.weight):''}' style='width:${x?Math.max(0,Math.min(100,x.weight)):0}%'></i></span><strong class='${x?tone(x.weight):'ho-na'}'>${x?x.weight.toFixed(2)+'%':'N/A'}</strong></button>`;
 const comparisons=funds.filter(h=>h.name!==overlapFocus).map(h=>({h,x:pair(overlapFocus,h.name)})).sort((a,b)=>(b.x?.weight??-1)-(a.x?.weight??-1));const best=comparisons[0];
 return `<div class='ho-view-tabs'>${[['pairs','Pairs'],['fund','By fund'],['matrix','Matrix']].map(([k,l])=>`<button type='button' data-ho-view='${k}' aria-pressed='${overlapView===k}' class='${overlapView===k?'on':''}'>${l}</button>`).join('')}</div>`+(overlapView==='matrix'?'':overlapView==='fund'?`<div class='ho-focus-chips'>${funds.map((h,i)=>`<button type='button' data-ho-focus='${i}' title='${esc(h.name)}' aria-label='${esc(h.name)}' aria-pressed='${h.name===overlapFocus}' class='${h.name===overlapFocus?'on':''}'>F${i+1}</button>`).join('')}</div><div class='ho-best'><small>${esc(overlapFocus)} overlaps most with</small><strong>${best?.x?code(best.h.name)+' · '+best.x.weight.toFixed(2)+'%':'N/A'}</strong>${best?.x?`<small>${esc(best.h.name)}</small>`:''}</div><div class='ho-compare-list'>${comparisons.map(({h,x})=>row(code(h.name),x,h.name)).join('')}</div><p class='mut'>Tap a bar for common holdings. Bars use a 0–100% scale.</p>`:`<div class='ho-compare-list'>${[...p.pairs].sort((a,b)=>b.weight-a.weight).map(x=>row(code(x.a)+' ↔ '+code(x.b),x,x.a+' and '+x.b)).join('')||'<p>No comparable pairs.</p>'}</div><p class='mut'>Comparable pairs only, highest overlap first. See fund key for names.</p>`);
}

function harvestPanel(){
 return `<h2>Tax harvesting opportunities</h2><div class="card pad"><p class="mut">Independent redemption scenarios, not sell recommendations. Uses dated local quotes only.</p><label>Marginal tax rate (%) <input id="harvestSlab" type="number" min="0" max="100" step="0.1" placeholder="Enter rate"></label><label>Estimated redemption charges (%) <input id="harvestFee" type="number" min="0" max="100" step="0.01" placeholder="Enter charges"></label><button type="button" class="btn" data-harvest-scan>Find opportunities</button><div id="harvestResults" role="status" aria-live="polite"></div></div>`;
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-harvest-scan]');if(!b)return;
 const out=document.getElementById('harvestResults'),slab=document.getElementById('harvestSlab'),fee=document.getElementById('harvestFee');
 if(!out||!slab||!fee)return;
 if(!slab.value.trim()||!fee.value.trim()||!slab.checkValidity()||!fee.checkValidity()){out.textContent='Enter valid tax rate and redemption charges.';return}
 b.disabled=true;out.textContent='Calculating…';
 try{
 const {discoverTaxHarvest}=await import('./engines/tax.mjs');
 const holdings=calc().open,quotes=holdings.filter(h=>new Set(S.tx.filter(t=>t.name===h.name).map(t=>t.type)).size===1).map(h=>({name:h.name,type:h.type,price:S.px?.[h.name],date:S.pxd?.[h.name]}));
 const rows=discoverTaxHarvest(S,{date:today(),slab:Number(slab.value),feeRate:Number(fee.value)/100,quotes});
 if(!out.isConnected)return;
 out.innerHTML=rows.length?rows.map(r=>`<details class="card pad"><summary>${esc(r.name)} · ${cr(r.netTaxBenefit)} estimated benefit</summary><div class="ur"><span>Redemption units</span><b>${r.units.toLocaleString('en-IN',{maximumFractionDigits:8})}</b></div><div class="ur"><span>Quote date</span><b>${esc(r.quoteDate)}</b></div><div class="ur"><span>Tax before</span><b>${cr(r.before.tax)}</b></div><div class="ur"><span>Tax after</span><b>${cr(r.after.tax)}</b></div><div class="ur"><span>Net proceeds</span><b>${cr(r.netProceeds)}</b></div><p class="mut">Estimate only. Review tax eligibility, actual exit charges and repurchase costs. Do not add savings across scenarios.</p></details>`).join(''):'<p class="mut">No positive estimated opportunity using eligible recent cached prices. Missing prices or uncertain tax rules may limit results.</p>';
 }catch(err){if(out.isConnected)out.textContent='Unable to calculate opportunities.'}finally{b.disabled=false}
});

async function benchmarkDiagnostics(){const el=document.getElementById('benchmark-diagnostics');if(!el)return;const results=await Promise.all(PBMS.map(async b=>{try{const cache=await pwGet('benchmark:'+b.id),rows=cache?.data?.rows||[],last=rows.at(-1),prev=rows.at(-2);return '<div class="card pad"><b>'+esc(b.name)+'</b><p class="mut">'+esc(cache?.source||'No cached data')+'</p><p>'+ (last?esc(last[0])+' · '+last[1].toFixed(4):'No observations')+'</p><p class="mut">'+(prev?'Previous '+esc(prev[0])+' · '+prev[1].toFixed(4)+' · '+((last[1]/prev[1]-1)*100).toFixed(2)+'% · '+rows.length+' rows':'')+'</p><p class="mut">'+(rows.length?'Coverage '+esc(rows[0][0])+' to '+esc(last[0]):'')+'</p><a href="https://www.niftyindices.com/reports/historical-data" target="_blank" rel="noopener noreferrer">Download official TRI CSV</a><label>Upload CSV<input type="file" accept=".csv,text/csv" data-india-bm="'+b.id+'"></label></div>'}catch(e){return '<p>'+esc(b.name+': '+e.message)+'</p>'}}));if(el.isConnected)el.innerHTML=results.join('')}
