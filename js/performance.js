const perfEnd=()=>{const ds=[...Object.values(S.pxd||{}),...Object.values(NH).map(h=>h.d&&h.d.length?h.d[h.d.length-1][0]:null),...Object.values(PWH||{}).map(a=>a&&a.length?a[a.length-1][0]:null)].filter(d=>d&&d<=today()).sort();return ds.length?ds[ds.length-1]:today()};
const dayAdd=(s,n)=>new Date(dnum(s)*864e5+n*864e5).toISOString().slice(0,10);
function perfStart(k,end,first){const m={'1M':1,'3M':3,'6M':6,'1Y':12,'3Y':36,'5Y':60}[k];if(k==='1D')return dayAdd(end,-1);if(k==='1W')return dayAdd(end,-7);if(m)return addMD(end,-m);if(k==='YTD')return(+end.slice(0,4)-1)+'-12-31';if(k==='All')return first;return k}
const navCovers=(n,d)=>{const a=NH[n]&&NH[n].d;if(!a||!a.length)return false;let last='';for(const r of a){if(r[0]>d)break;last=r[0]}return !!last&&dnum(d)-dnum(last)<=7};
function perfCalc(C,start,end,ser=pxSeries(C)){return financialFeatures.performance({S,ser,PWH,pxAt,navCovers,dnum},start,end)}
const sg=v=>(v>=0?'+':'−')+cr(Math.abs(v)),PK2=['1D','1W','1M','3M','6M','YTD','1Y','3Y','5Y','All'];
function perfGet(C,k,ser){const end=perfEnd(),first=S.tx.reduce((a,t)=>t.date<=today()&&t.date<a?t.date:a,'9999-12-31'),start=perfStart(k,end,first);if(k==='All'){if(first==='9999-12-31')return null;const asOf=today();return {start:first,end:asOf,v0:0,v1:C.tv,cf:C.netInvested,gain:C.lifetimeGain,pct:C.xirr,vch:C.tv,vpct:null,rows:[],hist:C.ledgerValid===false,est:C.open.some(h=>h.valuation?.estimated||h.valuation?.status==='stale'),lifetime:true,realized:C.realized,unrealized:C.pl,difference:C.reconciliationDifference}}if(first==='9999-12-31'||end<first)return null;if(k==='1D'){const daily=dailyHoldingAggregate(C.open);if(!daily.count||daily.count!==daily.total)return {hist:true,start,end};if(!daily.aligned){
const rows=C.open.map(h=>{const c=holdingInvestorChange(h,'1D'),e=S.pxd[h.name];const cf=S.tx.filter(t=>t.name===h.name&&t.type===h.type&&t.date>c.since&&t.date<=e).reduce((sum,t)=>sum+(t.side==='buy'?1:-1)*t.units*t.price+(t.fee||0),0);const v1=h.units*h.price;return {n:h.name,type:h.type,start:c.since,end:e,v0:v1-cf-c.abs,v1,cf,gain:c.abs,den:c.capital};});
const sum=k=>rows.reduce((a,r)=>a+r[k],0),v0=sum('v0'),v1=sum('v1'),cf=sum('cf'),gain=sum('gain'),den=sum('den'),vch=v1-v0;
return {hist:false,mixed:true,start:rows.map(r=>r.start).sort()[0],end:rows.map(r=>r.end).sort().at(-1),v0,v1,cf,gain,pct:den>0?gain/den*100:null,vch,vpct:v0>0?vch/v0*100:null,rows,est:false};}const r=perfCalc(C,daily.start,daily.end,ser);if(r.hist)return r;return {...r,start:daily.start,end:daily.end,gain:daily.gain,pct:daily.capital>0?daily.gain/daily.capital*100:null};}if(start>=end)return null;const r=perfCalc(C,start,end,ser);if(!r.hist&&r.v0<=0&&k!=='All'&&r.cf===0)return null;return r}
function perfBody(C){if(!C.open.length)return '';const end=perfEnd(),first=S.tx.reduce((a,t)=>t.date<a?t.date:a,'9999-12-31'),g=pf.mode==='gain',R={};PK2.forEach(k=>{R[k]=perfGet(C,k)});
let cust=null;if(pf.from&&pf.from>=first&&pf.from<end)cust=perfCalc(C,pf.from,end);
const sel=pf.sel==='custom'&&cust&&!cust.hist?cust:(R[pf.sel]&&!R[pf.sel].hist?R[pf.sel]:null),amt=r=>g?r.gain:r.vch,pt=r=>g?r.pct:r.vpct,
cell=k=>{const r=R[k];if(r&&r.hist)return `<button class='pt dis' data-pp='${k}'><small>${k}</small><b class='mut'>–</b><span>needs history</span></button>`;if(!r)return `<button class='pt dis' data-pp='${k}'><small>${k}</small><b class='mut'>–</b><span>too early</span></button>`;return `<button class='pt ${pf.sel===k?'on':''}' data-pp='${k}'><small>${k}${r.est?' ≈':''}</small><b class='${amt(r)>=0?'g':'l'}'>${pc(pt(r))}${r.lifetime&&g?' XIRR':''}</b><span>${sg(amt(r))}</span></button>`},
mv=sel?[...sel.rows].filter(x=>x.den>1).sort((a,b)=>b.gain-a.gain):[],top=mv.filter(x=>x.gain>0).slice(0,3),low=[...mv].reverse().filter(x=>x.gain<0).slice(0,3),
row=x=>`<div class='ur'><span style='flex:1;text-align:left;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>${esc(x.n)}</span><b class='${x.gain>=0?'g':'l'}'>${sg(x.gain)}</b></div>`,
hn=mfHeld(C).filter(h=>!NH[h.name]).length;
return `<div class='seg'><button data-pm='gain' class='${g?'on':''}'>Market gain</button><button data-pm='value' class='${g?'':'on'}'>Value change</button></div><p class='mut' style='margin:-4px 2px 10px'>${g?'What the markets added or took away, leaving out money you put in or took out.':'How the total value moved, including money you put in or took out.'} As of ${fd(end)}.</p>
<div class='pg'>${PK2.map(cell).join('')}</div>
${sel?`<div class='pdet'><p class='sa ${amt(sel)>=0?'g':'l'}'>${amt(sel)>=0?'▲':'▼'} ${cr(Math.abs(amt(sel)))} <small>${pt(sel)==null?'':pc(pt(sel))} since ${sel.lifetime&&g?' annualized XIRR':' since '+fd(sel.start)}</small></p><div class='ur'><span>Value on ${fd(sel.start)}</span><b>${cr(sel.v0)}</b></div><div class='ur'><span>Value now</span><b>${cr(sel.v1)}</b></div><div class='ur'><span>Money put in or taken out</span><b>${sg(sel.cf)}</b></div><div class='ur'><span><b>Market gain</b></span><b class='${sel.gain>=0?'g':'l'}'>${sg(sel.gain)}</b></div>${top.length?`<p class='mut' style='margin:12px 0 2px'><b>Biggest gainers</b></p>${top.map(row).join('')}`:''}${low.length?`<p class='mut' style='margin:12px 0 2px'><b>Biggest losers</b></p>${low.map(row).join('')}`:''}<p class='mut' style='margin-top:10px'>${sel.lifetime?'All-period gain includes realized and unrealized profit, net of recorded transaction fees. Percentage is annualized XIRR; value change percentage is undefined from zero.':'Market gain % uses a cash-flow-weighted (Modified Dietz-style) estimate; it is not annualised XIRR. Value change % is measured against the starting portfolio value.'}</p>${sel.mixed?'<p class="mut">Mixed NAV dates: values and cash flows are summed across each holding’s latest NAV interval, not a common-date portfolio return.</p>':''}${sel.est?`<p class='mut' style='margin-top:8px'>≈ Some holdings lack verified market history for one or both dates. Transaction-price estimates or carried-forward values may be used; treat this result as an estimate.</p>`:''}</div>`:`<p class='mut' style='margin-top:12px'>${R[pf.sel]&&R[pf.sel].hist?'A required valuation price is missing. Load market history below.':'This period is unavailable or starts before you began investing.'}</p>`}
<label style='margin:14px 0 0'>Or pick your own start date<input type='date' data-pf='from' value='${esc(pf.from)}' min='${first}' max='${dayAdd(end,-1)}'></label>
${NHBUSY?`<p class='mut' style='margin-top:10px'>${esc(NHPROG)}</p>`:hn?`<p class='mut' style='margin-top:10px'>${NHMSG?esc(NHMSG)+' ':''}Historical accuracy depends on available NAV/price history. Fund NAV history loads automatically. Stock history is cached locally when a ticker symbol is mapped; see the data-quality note.</p><button class='btn ghost' data-a='navhgo'>Load NAV history</button>`:`<p class='mut' style='margin-top:10px'>Using real NAV history for every fund.${NHMSG?' '+esc(NHMSG):''}</p>`}`}
const perfTile=C=>C.open.length?`<h2>Performance</h2><div class='card pad' id='pfw'>${perfBody(C)}</div>`:'';
document.addEventListener('click',e=>{const el=e.target.closest('[data-pp],[data-pm],[data-a=navhgo]');if(!el)return;const d=el.dataset;if(d.pp){pf.sel=d.pp;updatePerfUi()}else if(d.pm){pf.mode=d.pm;updatePerfUi()}else{NHFAIL=0;navhLoad()}});
document.addEventListener('change',e=>{if(e.target.dataset.pf==='from'){pf.from=e.target.value;pf.sel=pf.from?'custom':'1M';updatePerfUi()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
document.addEventListener('click',e=>{const el=e.target.closest('[data-pbm],[data-a=pbmrefresh]');if(!el)return;if(el.dataset.pbm){PBMSEL=el.dataset.pbm;PBMMSG='';render();pbmLoad(PBMSEL);pbmRows(PBMSEL).then(()=>portfolioBenchmarkTile()).then(h=>{const w=document.getElementById('pbmw');if(w)w.innerHTML=h})}else pbmLoad(PBMSEL,true)});
async function updatePbmUi(){const w=document.getElementById('pbmw');if(w)w.innerHTML=await portfolioBenchmarkTile()}
document.addEventListener('change',e=>{const t=e.target;if(t.files&&t.files[0]){if(t.dataset.indiaBm)indiaImport('benchmark',t.dataset.indiaBm,t.files[0]);else if(t.dataset.indiaStock){const box=t.closest('label');indiaImport('stock',t.dataset.indiaStock,t.files[0],box?.querySelector('[data-stock-basis]')?.value,box?.querySelector('[data-stock-cutoff]')?.value);t.value=''}}});

function overviewPerformance(C){const chartSeries=pxSeries(C);
 const periods=['1D','1W','1M','3M','1Y','All'],k=periods.includes(pf.sel)?pf.sel:'1M',r=perfGet(C,k),gain=pf.mode==='gain',valid=r&&!r.hist;
 const amount=valid?(gain?r.gain:r.vch):null,pct=valid?(gain?r.pct:r.vpct):null;
 let chart='';
 if(valid&&!r.mixed){
  const span=dnum(r.end||perfEnd())-dnum(r.start),steps=Math.min(10,span),points=[];
  if(steps>0){points.push([0,r.v0]);for(let i=1;i<=steps;i++){const offset=Math.round(span*i/steps),p=i===steps?r:perfCalc(C,r.start,dayAdd(r.start,offset),chartSeries);points.push([offset,p&&!p.hist&&Number.isFinite(p.v1)?p.v1:null]);}
  const usable=points.filter(p=>Number.isFinite(p[1]));
  if(usable.length>=2){const max=Math.max(1,...usable.map(p=>p[1]));let path='',connected=false;for(const [x,y] of points){if(!Number.isFinite(y)){connected=false;continue}path+=(connected?' L':' M')+(8+304*x/span).toFixed(2)+' '+(100-88*y/max).toFixed(2);connected=true}
  chart=`<div class="overview-chart"><p class="mut">Portfolio value history (includes cash flows; may use estimated prices)</p><svg viewBox="0 0 320 108" role="img" aria-label="Historical portfolio value, sampled dates; gaps indicate missing valuations"><path d="M8 100H312" stroke="var(--line)" fill="none"/><path d="${path}" stroke="var(--c1)" stroke-width="2.5" fill="none" stroke-linejoin="round"/></svg><div class="overview-heading"><small>${fd(r.start)}</small><small>${fd(r.end||perfEnd())}</small></div>${usable.length<points.length?'<p class="mut">Some chart dates have missing valuations.</p>':''}</div>`;}
  }
 }
 return `<div class="seg"><button data-pm="gain" aria-pressed="${gain}" class="${gain?'on':''}">Market gain</button><button data-pm="value" aria-pressed="${!gain}" class="${gain?'':'on'}">Value change</button></div><div class="overview-periods">${periods.map(p=>`<button data-pp="${p}" aria-pressed="${p===k}" class="${p===k?'on':''}">${p}</button>`).join('')}</div><p class="mut">${gain?'Profit or loss excluding deposits and withdrawals.':'Change in portfolio value including deposits and withdrawals.'} Latest NAV: ${fd(r?.end||perfEnd())}.</p>${valid?`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><p class="overview-return ${cls(amount)}" style="margin:0">${sg(amount)} <small>${pct==null?'':pc(pct)+(r.lifetime&&gain?' annualized XIRR':'')}</small></p><button type="button" data-perf-breakdown data-perf-period="${k}" aria-haspopup="dialog" style="display:inline-flex;align-items:center;justify-content:center;gap:5px;width:auto;min-width:0;min-height:36px;height:36px;margin:0;padding:0 9px;border:1px solid var(--line);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:600;white-space:nowrap;box-shadow:none"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18M3 5v14h4M3 12h4M10 12h11M10 19h11"/></svg>Breakdown<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div><p class="mut">${fd(r.start)} – ${fd(r.end||perfEnd())}${r.mixed?' · Latest NAV change per holding; dates may differ':''}${r.est?' · Estimated valuation':''}</p>${r.lifetime&&gain?`<div class='ur'><span>Unrealized gain</span><b>${sg(r.unrealized)}</b></div><div class='ur'><span>Realized gain</span><b>${sg(r.realized)}</b></div><div class='ur'><span>Reconciliation difference</span><b>${Math.abs(r.difference)<0.01?'₹0.00':sg(r.difference)}</b></div><p class='mut'>Lifetime profit is net of recorded transaction charges; excludes unrecorded dividends and taxes.</p>`:''}${chart}`:`<p role="status" class="mut">${r?.hist?'Required historical prices are missing.':'Selected period is unavailable for this portfolio.'}</p>`}<button class="btn ghost" data-t="insights">Detailed performance & history ›</button>`;
}

function overviewDayChange(C,showDates=true){return dailyHoldingMarkup(C.open,showDates);}


function performanceBreakdown(C,r,gain,offset=0){
 const money=v=>Number.isFinite(v)?sg(v):'Unavailable', metric=x=>gain?x.gain:x.vch;
 const line=(label,v)=>'<div class="ur"><span>'+esc(label)+'</span><b>'+money(v)+'</b></div>';
 const rowMarkup=x=>'<div style="padding:8px 0;border-bottom:1px solid var(--line)"><strong>'+esc(x.n)+'</strong>'+line('Opening value',x.v0)+line('Closing value',x.v1)+line('Net investments',x.cf)+line('Market gain',x.gain)+line('Value change',Number.isFinite(x.v0)&&Number.isFinite(x.v1)?x.v1-x.v0:null)+'</div>';
 let html='<div class="card pad"><strong>Calculation breakdown</strong>'+line('Opening value',r.v0)+line('Net investments',r.cf)+line('Closing value',r.v1)+line('Market gain',r.gain)+line('Value change',r.vch);
 if(r.mixed){return html+'<p class="mut">Latest individual NAV intervals; dates differ.</p>'+r.rows.map(x=>'<details><summary>'+esc(x.n)+' · '+fd(x.start)+' – '+fd(x.end)+' · '+money(gain?x.gain:x.v1-x.v0)+'</summary>'+rowMarkup(x)+'</details>').join('')+'</div>';}
 if(r.lifetime)html+='<p class="mut">Lifetime ledger total may differ from historical daily estimates. First-day investments and fees may not be represented in the daily series.</p>';
 const span=dnum(r.end)-dnum(r.start),ser=pxSeries(C),limit=Math.min(span,offset+31);
 html+='<p class="mut">Daily '+(gain?'market gain':'value change')+' · newest first. Tap a date for holding contributions. Missing prices are not treated as zero.</p>';
 let total=0,missing=0;
 for(let i=offset;i<limit;i++){const end=dayAdd(r.end,-i),start=dayAdd(end,-1),p=perfCalc(C,start,end,ser);if(p.hist){missing++;html+='<div class="ur"><span>'+fd(end)+'</span><b>Unavailable</b></div>';continue;}const amount=metric(p);total+=amount;html+='<details style="padding:8px 0;border-bottom:1px solid var(--line)"><summary>'+fd(end)+' · <b class="'+cls(amount)+'">'+money(amount)+'</b>'+(p.est?' ≈':'')+'</summary>'+line('Opening value',p.v0)+line('Net investments',p.cf)+line('Closing value',p.v1)+p.rows.map(rowMarkup).join('')+'</details>';}
 html+=line('Displayed daily subtotal',total);
 if(missing)html+='<p class="mut">'+missing+' day(s) unavailable; subtotal incomplete.</p>';
 if(offset===0&&limit===span&&!missing)html+=line('Difference from period total',metric(r)-total);
 if(limit<span)html+='<button class="btn ghost" data-perf-page="'+limit+'">Older days ›</button>';
 if(offset>0)html+='<button class="btn ghost" data-perf-page="'+Math.max(0,offset-31)+'">‹ Newer days</button>';
 return html+'</div>';
}
let performanceDialogContext=null;
function closePerformanceDialog(){
 const dialog=document.getElementById('performance-breakdown-dialog');
 if(dialog?.open)dialog.close();
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-perf-breakdown],[data-perf-page],[data-perf-close]');if(!button)return;
 if(button.hasAttribute('data-perf-close')){closePerformanceDialog();return;}
 let dialog=document.getElementById('performance-breakdown-dialog');
 if(button.hasAttribute('data-perf-breakdown')){
  const C=calc(),k=button.dataset.perfPeriod,r=perfGet(C,k),gain=pf.mode==='gain';if(!r||r.hist)return;
  performanceDialogContext={C,k,r,gain,trigger:button};
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='performance-breakdown-dialog';dialog.setAttribute('aria-labelledby','performance-breakdown-title');
   dialog.style.cssText='position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100%;height:100dvh;max-height:none;box-sizing:border-box;border:0;background:var(--bg,Canvas);color:inherit;padding:0;overflow:auto;';
   dialog.innerHTML='<header style="position:sticky;top:0;z-index:1;background:var(--bg,Canvas);padding:calc(12px + env(safe-area-inset-top)) 16px 12px;border-bottom:1px solid var(--line)"><button type="button" class="btn ghost" data-perf-close style="width:auto;margin:0">‹ Back</button><h2 id="performance-breakdown-title" style="margin:8px 0 0">Performance breakdown</h2><p class="mut" data-perf-dialog-caption></p></header><main data-perf-dialog-content style="padding:12px 12px calc(16px + env(safe-area-inset-bottom))"></main>';
   dialog.addEventListener('close',()=>{performanceDialogContext?.trigger?.focus();performanceDialogContext=null;});
   document.body.append(dialog);
  }
  dialog.querySelector('[data-perf-dialog-caption]').textContent=k+' · '+(gain?'Market gain':'Value change')+' · '+fd(r.start)+' – '+fd(r.end);
  dialog.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(C,r,gain);
  dialog.showModal();dialog.scrollTop=0;return;
 }
 if(!dialog?.open||!performanceDialogContext)return;
 const {C,r,gain}=performanceDialogContext;
 dialog.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(C,r,gain,Number(button.dataset.perfPage||0));dialog.scrollTop=0;
});
