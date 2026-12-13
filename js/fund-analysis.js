let fp='MAX',FCH=null,fundChartMode='value';
const PERS=['1M','3M','6M','1Y','3Y','MAX'];
function fundPts(n,per,dates=null,marketOnly=false){const C=calc(),ser=pxSeries(C),tx=S.tx.filter(t=>t.name===n),td=per==='MAX'?today():C.open.find(h=>h.name===n)?.valuation?.date||today(),first=tx.reduce((d,t)=>t.date<d?t.date:d,td),months={'1M':1,'3M':3,'6M':6,'1Y':12,'3Y':36}[per];// The selected interval is measured from today, even when the latest NAV is from an earlier trading day.
let s=months?addMD(today(),-months):first;if(s<first)s=first;if(s>td)s=td;const N=40,x0=dnum(s),x1=dnum(td),pts=[];
for(const d of dates||Array.from({length:N+1},(_,i)=>i===N?td:new Date((x0+(x1-x0)*i/N)*864e5).toISOString().slice(0,10))){
 const ledger=fifoLedger(tx,d,(S.corporateActions??[]).filter(a=>a.name===n));
 const h=ledger[0],price=pxAt(ser,n,d,marketOnly);
 const invalid=ledger.length>1||h?.unmatched>1e-9||h?.rejectedActions?.length||h?.rejectedTransactions?.length;
 const value=invalid?null:!h||h.units<=1e-9?0:price>0?h.units*price:null;
 pts.push({d,v:value,c:invalid?null:h?.cost??0});
}
return pts}
const fcRead=p=>p.v===null?`<b>${fd(p.d)}</b><span>Value unavailable</span>`:`<b>${fd(p.d)}</b><span>Value ${cr(p.v)}</span><span>Invested ${cr(p.c)}</span><span class='${cls(p.v-p.c)}'>${p.c>0?cr(p.v-p.c)+' ('+pc((p.v-p.c)/p.c*100)+')':'–'}</span>${p.b!=null?`<span>Benchmark ${cr(p.b)}</span>`:''}`;
function chartModeControls(){
 return `<div class="per" aria-label="Chart view">
  <button type="button" data-fund-chart-mode="comparison" aria-pressed="${fundChartMode==='comparison'}" class="${fundChartMode==='comparison'?'on':''}">Performance</button>
  <button type="button" data-fund-chart-mode="value" aria-pressed="${fundChartMode==='value'}" class="${fundChartMode==='value'?'on':''}">Holding value</button>
 </div>`;
}
function rebaseFundSeries(quotes){
 const paired=quotes.some(q=>q.fund>0&&q.index>0);
 const opening=quotes.findIndex(q=>q.fund>0&&(!paired||q.index>0));
 if(opening<0)return [];
 const base=quotes[opening];
 const change=(value,start)=>value>0&&start>0?100*(value/start-1):null;
 return quotes.slice(opening).map(q=>({d:q.d,fund:change(q.fund,base.fund),index:change(q.index,base.index)}));
}
function performanceChart(n,C,P){
 const series=pxSeries(C),index=officialRows(n),benchmark=officialBenchmark(n);
 const end=C.open.find(h=>h.name===n&&h.type==='mf')?.valuation?.date;
 const dates=[...new Set([...P.map(p=>p.d).filter(date=>date<=end),end].filter(Boolean))].sort();
 const growth=rebaseFundSeries(dates.map(d=>({
  d,fund:pxAt(series,n,d,true),
  index:index?.length&&d<=index.at(-1)[0]?bmAt(index,d):null
 })));
 const periods=`<div class="per">${PERS.map(p=>`<button data-fp="${p}" class="${p===fp?'on':''}">${p}</button>`).join('')}</div>`;
 if(growth.length<2){
  FCH=null;
  return chartModeControls()+'<p class="mut">Market price history is unavailable for this period.</p>'+periods;
 }
 const showIndex=growth.filter(p=>Number.isFinite(p.index)).length>1;
 const read=p=>`<b>${fd(p.d)}</b><span>Fund NAV ${Number.isFinite(p.fund)?pc(p.fund):'Unavailable'}</span>${showIndex?`<span>${esc(benchmark?.name||'Benchmark')} ${Number.isFinite(p.index)?pc(p.index):'Unavailable'}</span>`:''}`;
 const first=growth[0].d,last=growth.at(-1).d,offset=d=>dnum(d)-dnum(first);
 const lines=[{pts:growth.map(p=>[offset(p.d),p.fund]),color:'var(--acc)',w:2.5}];
 if(showIndex)lines.push({pts:growth.map(p=>[offset(p.d),p.index]),color:'var(--c2)',w:2});
 const values=lines.flatMap(l=>l.pts.map(([,v])=>v)).filter(Number.isFinite);
 const min=Math.min(0,...values),max=Math.max(0,...values),padding=Math.max(.25,(max-min)*.08);
 FCH={P:growth,read};
 return `${chartModeControls()}<div class="rd" id="fcr">${read(growth.at(-1))}</div>
 <div class="fch">${lineChart(lines,Math.max(1,offset(last)),max+padding,0,[fd(first),fd(last)],min-padding,{format:pc,fill:false})}</div>
 ${periods}<div class="key"><span><i style="background:var(--acc)"></i>Fund NAV</span>${showIndex?`<span><i style="background:var(--c2)"></i>${esc(benchmark?.name||'Benchmark')}</span>`:''}</div>
 <p class="mut">Cumulative price change from ${fd(first)}. Contributions and withdrawals are excluded.${showIndex?'':' Benchmark history is unavailable for comparison.'}</p>`;
}
function fundChart(n){const C=calc(),P=fundPts(n,fp);if(fundChartMode==='comparison')return performanceChart(n,C,P);const r=chartBenchmarkReplay(n,C);if(r){const dates=[...new Set([...P.map(p=>p.d),r.start,r.end].filter(d=>d>=P[0].d&&d<=P.at(-1).d))].sort();P.splice(0,P.length,...fundPts(n,fp,dates))}const BS=r?P.map(p=>{if(p.d<r.start||p.d>r.end)return null;const u=r.path.filter(x=>x[0]<=p.d).at(-1)?.[1],v=bmAt(r.rows,p.d);return u!=null&&v>0?u*v:null}):null;P.forEach((p,i)=>{p.b=BS?BS[i]:null;p.deposit=(C.open.find(h=>h.name===n)?.flows||[]).filter(f=>f[0]<=p.d).reduce((sum,f)=>sum-f[1]*Math.pow(1.07,(dnum(p.d)-dnum(f[0]))/365.25),0)});const all=P.map(p=>p.v).filter(Number.isFinite).concat(P.map(p=>p.deposit).filter(x=>x>0),P.map(p=>p.b).filter(x=>x!=null)),mn=fp==='MAX'||!all.length?0:Math.min(...all)*.97,mx=Math.max(1,...all)*1.04,x0=dnum(P[0].d),xr=Math.max(1,dnum(P[P.length-1].d)-x0);FCH={P};
const lines=[{pts:P.map(p=>[dnum(p.d)-x0,p.v]),color:'var(--acc)',w:3},{pts:P.map(p=>[dnum(p.d)-x0,p.deposit]),color:'var(--mut)',dash:1,w:1.5}],bp=P.map(p=>[dnum(p.d)-x0,p.b]),showBenchmark=bp.some((q,i)=>i>0&&q[1]!=null&&bp[i-1][1]!=null);if(showBenchmark)lines.push({pts:bp,color:'var(--c2)',w:2});
return `${C.open.some(h=>h.name===n&&h.type==='mf')?chartModeControls():''}<div class='rd' id='fcr'>${fcRead(P[P.length-1])}</div>${P.some(p=>p.v===null)?'<p class="mut">Gaps indicate unavailable valuations.</p>':''}<div class='fch'>${lineChart(lines,xr,mx,0,[fd(P[0].d),fd(P[P.length-1].d)],mn)}</div><div class='per'>${PERS.map(p=>`<button data-fp='${p}' class='${p===fp?'on':''}'>${p}</button>`).join('')}</div>${showBenchmark?`<div class='key'><span><i style='background:var(--acc)'></i>Your value</span><span><i style='background:var(--c2)'></i>${esc(r.b.name)}</span><span><i class='dash'></i>7% deposit</span></div><p class='mut' style='font-size:11px'>${esc(r.note)}</p>`:C.open.some(h=>h.name===n&&h.type==='mf')?'':''}`}
function fundSheet(n,keep){if(!keep){fundCompareMonths=60;fundPeersExpanded=true;}hn=n;cur=n;if(!keep)hq='';hlim=40;fp='MAX';const C=calc(),h=C.open.find(x=>x.name===n);if(!keep)fundChartMode=h?.type==='mf'?'comparison':'value';
if(!h){sheet(`<div class='hh'>${av(n)}<h3>${esc(n)}</h3></div><p class='mut'>This fund is no longer held.</p><h2>Transactions</h2><div id='hl'>${histList()}</div>`);return}
const pg=chgOf(h),td=today(),first=S.tx.filter(t=>t.name===n).reduce((a,t)=>t.date<a?t.date:a,'9999-12-31'),mths=Math.max(0,Math.round((dnum(td)-dnum(first))/30.44)),held=Math.floor(mths/12)+' yr'+(Math.floor(mths/12)===1?'':'s')+(mths%12?' '+mths%12+' mo':''),R=redeemSim([n]),
F=h.flows.reduce((s,f)=>s-f[1]*Math.pow(1.07,(dnum(td)-dnum(f[0]))/365.25),0),plans=sips().filter(x=>x.name===n&&x.type===h.type),el=elssData().find(e=>e.name===n);
sheet(`<div class='hh'>${av(n)}<div class='hm'><h3>${esc(n)}</h3><small class='mut'>${h.type==='stock'?'Price':'NAV'} ${px(h.price)}${pg?', '+(pg.abs>=0?'▲ ':'▼ ')+cr(Math.abs(pg.abs))+' ('+ap(pg.pct)+') since '+fd(pg.since):''}</small></div></div>
<section class='hub-hero detail-hero'><span class='hub-kicker'>CURRENT HOLDING VALUE</span><h1>${cr(h.value)}</h1><p>${h.type==='stock'?'Stock':'Mutual fund'} · ${pc(h.plp)} unrealized return</p><div class='hub-metrics'><div><small>Invested capital</small><strong>${cr(h.cost)}</strong></div><div><small>Unrealized gain</small><strong class='${cls(h.pl)}'>${cr(h.pl)}</strong></div></div><div class='detail-xirr' style='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px'><div><div id='fund-hero-return'>${fundChartReturn(n,C,true)}</div></div><div id='tri-hero'>${chartBenchmarkValue(n,C)}</div></div></section>
<div class='lgd' id='fund-chart-return'>${fundChartReturn(n,C)}</div><div class='lgd' id='tri-summary'>${chartBenchmarkSummary(n,C)}</div><div class='lgd'><div><i style='background:var(--mut)'></i>Same money at 7% a year<b>7.0%</b></div></div>
<div class='card pad' id='fchw'>${fundChart(n)}</div><p class='ins ${h.value>=F?'':'w'}' style='margin-top:12px'>${h.value>=F?'Ahead of':'Behind'} a 7% deposit by <b>${cr(Math.abs(h.value-F))}</b>.</p>${h.type==='mf'?`<section aria-labelledby='fund-intelligence-heading'><h2 id='fund-intelligence-heading'>Fund Intelligence</h2><div id='bmw'>${factsheetIntelligence(n)}</div><div id='prw'>${peersBlock(n)}</div></section><div id='fund-period-comparison'>${fundPeriodComparison(n)}</div>`:''}
<h2>Holding details</h2><div class='card pad'><div class='kv'><div><small>Invested</small><b>${cr(h.cost)}</b></div><div><small>Current value</small><b>${cr(h.value)}</b></div><div><small>Invested since</small><b>${fd(first)}</b></div><div><small>Held for</small><b>${held}</b></div><div><small>Units</small><b>${(+h.units.toFixed(3)).toLocaleString('en-IN')}</b></div><div><small>Average cost per unit</small><b>${px(h.cost/h.units)}</b></div></div></div>
<h2>If you redeemed today</h2><div class='card pad'>${redeemRows(R)}</div>
${plans.length?`<h2>SIP</h2>${plans.map(sipCard).join('')}`:''}
${el?`<p class='ins' style='margin-top:12px'>ELSS: ${cr(el.free)} free to redeem, ${cr(el.locked)} locked${el.next?', next unlock '+fd(el.next):''}.</p>`:''}
<label class='sw' style='margin-top:12px'><span><b>Tax saver (ELSS)</b><small>Each purchase is locked for 3 years</small></span><input type='checkbox' id='h-elss' ${isElss(n)?'checked':''}></label>
<h2>Transactions</h2><div id='hl'>${histList()}</div><button class='btn danger' data-a='delh'>Remove this holding</button>`);bmEnsureAll();if(h.type==='mf')ensureFundPeers(n)}
function fcScrub(e){const c=e.target.closest&&e.target.closest('.fch');if(!c||!FCH)return;const sv=c.querySelector('svg'),r=sv.getBoundingClientRect(),W=320,L=56,R=8,f=Math.min(1,Math.max(0,((e.clientX-r.left)/r.width*W-L)/(W-L-R))),target=dnum(FCH.P[0].d)+f*(dnum(FCH.P.at(-1).d)-dnum(FCH.P[0].d)),p=FCH.P.reduce((best,q)=>Math.abs(dnum(q.d)-target)<Math.abs(dnum(best.d)-target)?q:best),mk=sv.querySelector('#fmk'),xx=L+f*(W-L-R);if(mk){mk.setAttribute('x1',xx);mk.setAttribute('x2',xx)}$('#fcr').innerHTML=(FCH.read||fcRead)(p)}
document.addEventListener('pointermove',fcScrub);document.addEventListener('pointerdown',fcScrub);
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-fund-chart-mode]');
 if(!button||!$('#fchw'))return;
 fundChartMode=button.dataset.fundChartMode;
 $('#fchw').innerHTML=fundChart(cur);
});
document.addEventListener('click',e=>{const el=e.target.closest('[data-s],[data-fp]');if(!el)return;if(el.dataset.s){lsort=el.dataset.s;render()}else{if(!PERS.includes(el.dataset.fp)||!$('#fchw'))return;fp=el.dataset.fp;refreshFundChart(cur,calc())}});
let BMFAIL=0,BMBUSY=false;
const NETMSG='Couldn’t reach mfapi.in. If this page is open inside Claude, use a copy hosted elsewhere.';
function bmAt(rows,d){let lo=0,hi=rows.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(rows[m][0]<=d){r=m;lo=m+1}else hi=m-1}if(r<0)return null;
 const [date,price]=rows[r],age=Date.parse(d)-Date.parse(date);
 return age>=0&&age<=7*864e5&&Number.isFinite(price)&&price>0?price:null;
}
function strictBenchmarkReplay(name,C){const b=officialBenchmark(name),rows=officialRows(name),h=C.open.find(x=>x.name===name&&x.type==='mf');if(!b||!rows||!h||!h.flows?.length||!h.valuation?.date||h.valuation.estimated||h.unmatched>1e-9||h.rejectedActions?.length||h.rejectedTransactions?.length)return null;const end=h.valuation.date,first=h.flows.map(f=>f[0]).sort()[0];if(rows[0][0]>first||rows.at(-1)[0]<end||!rows.some(r=>r[0]===end))return null;const events=h.flows.filter(f=>f[0]<=end).sort((a,b)=>a[0].localeCompare(b[0]));if(events.length!==h.flows.length)return null;let units=0;const path=[];for(const [d,v] of events){const p=bmAt(rows,d);if(!(p>0))return null;units-=v/p;if(units< -1e-8)return null;path.push([d,units])}return {b,rows,h,end,events,path,bv:units*bmAt(rows,end)}}
function chartBenchmarkReplay(name,C){
 const strict=strictBenchmarkReplay(name,C);if(strict)return {...strict,start:strict.events[0][0],note:'Current official TRI · same dated cash flows. Earlier benchmark assignments may differ.'};
 const b=officialBenchmark(name),rows=officialRows(name),h=C.open.find(x=>x.name===name&&x.type==='mf');
 if(!b||!rows?.length||!h?.flows?.length||h.valuation?.estimated||h.unmatched>1e-9||h.rejectedActions?.length||h.rejectedTransactions?.length)return null;
 const first=h.flows.map(f=>f[0]).sort()[0],end=rows.filter(x=>x[0]<=h.valuation?.date).at(-1)?.[0],start=rows.find(x=>x[0]>=first)?.[0];if(!start||!end||start>=end)return null;
 const opening=fundPts(name,'MAX',[start])[0]?.v;if(!(opening>0)||!Number.isFinite(opening))return null;
 let units=opening/bmAt(rows,start);const path=[[start,units]];
 for(const [d,v] of h.flows.filter(f=>f[0]>start&&f[0]<=end).sort((a,b)=>a[0].localeCompare(b[0]))){const p=bmAt(rows,d);if(!(p>0))return null;units-=v/p;if(units< -1e-8)return null;path.push([d,units])}
 return {b,rows,start,end,path,partial:true,events:[[start,-opening],...h.flows.filter(f=>f[0]>start&&f[0]<=end)],bv:units*bmAt(rows,end),note:'Historical comparison using current official benchmark '+fd(start)+' – '+fd(end)+': starts at your holding value on the first available TRI date; later cash flows matched. Earlier benchmark assignments are not verified.'};
}
function chartBenchmarkValue(name,C){
 const replay=chartBenchmarkReplay(name,C);
 if(!replay)return '';
 const {end,bv,partial}=replay,rate=chartBenchmarkRate(name,replay);
 const label=fp==='MAX'?'XIRR':fp+(fp.endsWith('M')?' return':' XIRR');
 return `<div class="holding-benchmark"><small class="holding-benchmark-name" title="${esc(replay.b.name)}">${esc(replay.b.name)}</small>
 <small style="display:block;opacity:.85">${fd(end)}${partial?' · Partial':''}</small>
 <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:baseline;column-gap:6px">
 <strong>${cr(bv)}</strong>${Number.isFinite(rate)?`<small style="white-space:nowrap">${pc(rate)} ${label}</small>`:''}</div></div>`;
}
function chartPeriodReturn(events,start,end,opening,closing,annualized){
 if(!(start<end)||!Number.isFinite(opening)||opening<0||!Number.isFinite(closing)||closing<0)return null;
 const flows=events.filter(([date,amount])=>date>start&&date<=end&&amount!==0);
 if(!annualized&&!flows.length)return opening>0?(closing/opening-1)*100:null;
 const x=xirr([[start,-opening],...flows,[end,closing]]);
 if(annualized||!Number.isFinite(x))return x;
 const years=(Date.parse(end)-Date.parse(start))/31536000000;
 return Math.expm1(Math.log1p(x/100)*years)*100;
}
function fundChartReturn(name,C,hero=false){
 const h=C.open.find(row=>row.name===name);
 let rate=h?.xirr;
 if(fp!=='MAX'){
  const points=fundPts(name,fp),first=points[0],last=points.at(-1);
  const [opening,closing]=fundPts(name,fp,[first.d,last.d],true);
  rate=C.ledgerValid===false?null:chartPeriodReturn(h?.flows??[],first.d,last.d,opening.v,closing.v,!fp.endsWith('M'));
 }
 const label=fp==='MAX'?(hero?'Annualized XIRR':'Your returns (XIRR)'):(hero?'':'Your ')+fp+(fp.endsWith('M')?' return':' annualized XIRR');
 const value=Number.isFinite(rate)?pc(rate):'Unavailable';
 return hero?`<small>${label}</small><strong style="display:block">${value}</strong>`:
  `<div><i style="background:var(--acc)"></i>${label}<b>${value}</b></div>`;
}
function chartBenchmarkRate(name,r){
 let rate;
 if(fp==='MAX'){
  rate=xirr(r.events.concat([[r.end,r.bv]]));
 }else{
  const points=fundPts(name,fp),start=points[0].d,end=points.at(-1).d;
  const valueAt=date=>{
   if(date<r.start||date>r.end)return null;
   const units=r.path.findLast(([day])=>day<=date)?.[1],price=bmAt(r.rows,date);
   return Number.isFinite(units)&&price>0?units*price:null;
  };
  rate=chartPeriodReturn(r.events,start,end,valueAt(start),valueAt(end),!fp.endsWith('M'));
 }
 return rate;
}
function chartBenchmarkSummary(name,C){
 const r=chartBenchmarkReplay(name,C);
 if(!r)return C.open.some(h=>h.name===name&&h.type==='mf')?'<small class="mut">Benchmark unavailable</small>':'';
 const rate=chartBenchmarkRate(name,r);
 const label=fp==='MAX'?'XIRR'+(r.partial?' (partial)':''):fp+(fp.endsWith('M')?' return':' annualized XIRR');
 return `<div><i style="background:var(--c2)"></i>${esc(r.b.name)} ${label}<b>${Number.isFinite(rate)?pc(rate):'–'}</b></div>`;
}
function refreshFundChart(name,C){
 $('#fchw').innerHTML=fundChart(name);
 $('#fund-chart-return').innerHTML=fundChartReturn(name,C);
 $('#fund-hero-return').innerHTML=fundChartReturn(name,C,true);
 $('#tri-summary').innerHTML=chartBenchmarkSummary(name,C);
 $('#tri-hero').innerHTML=chartBenchmarkValue(name,C);
}
function factsheetIntelligence(n){const d=factsheetCatalog[String(S.sc?.[n]||'')],isin=S.isin?.[n];if(!calc().open.some(h=>h.name===n&&h.type==='mf'))return '';if(!d||(isin&&!d.isins?.includes(isin)))return '<div class="card pad"><p class="mut">No validated DataHub factsheet available for this scheme yet.</p></div>';const expenses=expenseCard(d.expenseHistory);
const costs=expenses?'<section class="card pad">'+expenses+'</section>':'';
if(!d.verifiedAsOf)return ''+costs+'<div class="card pad"><p class="mut">AMC factsheet unavailable for this scheme.</p></div>';
const labels={directTER:'Direct total expense ratio',regularTER:'Regular total expense ratio',directBER:'Direct base expense ratio',regularBER:'Regular base expense ratio',aum:'AUM',averageAum:'Average AUM',equityTurnoverMultiple:'Equity turnover',grossTurnoverMultiple:'Gross exposure turnover',beta:'Beta',sharpe:'Sharpe ratio',sortino:'Sortino ratio',stddev:'Standard deviation',equityTurnover:'Equity turnover',totalTurnover:'Total turnover',riskFreeRate:'Risk-free rate',ytm:'Yield to maturity',modifiedDuration:'Modified duration',macaulayDuration:'Macaulay duration',largeCap:'Large cap',midCap:'Mid cap',smallCap:'Small cap'};const b=officialBenchmark(n);const metrics=d.metrics||{};
const rows=Object.entries(metrics).filter(([,v])=>Number.isFinite(v?.value));
const format=v=>v.value.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})+(v.unit?' '+esc(v.unit):'');
const renderMetrics=entries=>entries.map(([key,v])=>`<div><small>${esc(labels[key]||key.replace(/([a-z])([A-Z])/g,'$1 $2'))}</small><b>${format(v)}</b></div>`).join('');
const riskKeys=['beta','sharpe','sortino','stddev','riskFreeRate'];
const turnoverKeys=['equityTurnoverMultiple','grossTurnoverMultiple','equityTurnover','totalTurnover'];
const risk=rows.filter(([k])=>riskKeys.includes(k)),turnover=rows.filter(([k])=>turnoverKeys.includes(k));
const expenseKeys=['directTER','regularTER','directBER','regularBER'];
const other=rows.filter(([k])=>!['aum','averageAum',...riskKeys,...turnoverKeys,...expenseKeys].includes(k));
const baseExpenses=[['Direct',metrics.directBER],['Regular',metrics.regularBER]]
 .filter(([,v])=>v?.unit==='%'&&Number.isFinite(v.value)&&v.value>=0&&v.value<=10);
const expenseMax=Math.max(.01,...baseExpenses.map(([,v])=>v.value));
const expenseSection=baseExpenses.length?`<div class="fund-expenses fund-base-expenses">
 <h4 class="fund-metric-heading">Expense ratios</h4><small class="mut">Base expense ratio · AMC factsheet</small>
 ${baseExpenses.map(([name,v])=>`<div class="fund-expense-row"><span>${name}</span><div class="fund-range-track" aria-hidden="true"><i style="width:${100*v.value/expenseMax}%"></i></div><b>${v.value.toFixed(2)}%</b></div>`).join('')}
 ${expenseCard(d.expenseHistory,true)}</div>`:expenses;
const chips=[S.pc?.[n]?.cat?.replace(/^.*? - /,''),typeof metrics.schemeType==='string'&&/open[ -]+ended/i.test(metrics.schemeType)?'Open ended':null,typeof metrics.inceptionDate==='string'?'Since '+fd(metrics.inceptionDate):null].filter(x=>typeof x==='string'&&x.trim());
const aum=Number.isFinite(metrics.aum?.value)?metrics.aum:null;
const average=Number.isFinite(metrics.averageAum?.value)?metrics.averageAum:null;
const managers=Array.isArray(metrics.fundManagers)?metrics.fundManagers.map(x=>typeof x==='string'?x:x?.name).filter(Boolean).join(', '):'';
return `<section class="card pad fund-facts-card">
 <details class="fund-facts-info"><summary aria-label="Fund facts source and official benchmark"><h3>Fund facts <span aria-hidden="true">ⓘ</span></h3></summary>
 <p class="mut">AMC factsheet · ${esc(fd(d.verifiedAsOf))} · MutualFundDataHub</p>
 <p><small class="mut">Official benchmark</small><br><b>${esc(b?.name||'Unavailable')}</b></p>${typeof metrics.schemeType==='string'?'<p class="mut">'+esc(metrics.schemeType)+'</p>':''}</details>
 ${chips.length?`<div class="fund-fact-chips">${chips.map(chip=>`<span>${esc(chip)}</span>`).join('')}</div>`:''}
 ${aum||average?`<div class="fund-aum">${aum?`<small>Assets under management</small><strong>${aum.unit==='Cr'?'₹':''}${format(aum)}</strong>`:''}${average?`<small>Average AUM ${average.unit==='Cr'?'₹':''}${format(average)}</small>`:''}</div>`:''}
 ${expenseSection}
 ${risk.length?`<h4 class="fund-metric-heading">Factsheet risk measures</h4><div class="fund-risk-strip">${renderMetrics(risk)}</div>`:''}
 ${turnover.length?`<h4 class="fund-metric-heading">Turnover</h4><div class="kv fund-metric-boxes fund-turnover-boxes">${renderMetrics(turnover)}</div>`:''}
 ${other.length?`<div class="kv fund-metric-boxes">${renderMetrics(other)}</div>`:''}
 ${managers?`<p class="mut">Fund managers: ${esc(managers)}</p>`:''}
 ${d.verifiedAsOf<new Date(Date.now()-62*864e5).toISOString().slice(0,10)?'<small class="mut">Latest factsheet unavailable; showing an older reporting period.</small>':''}
 </section>`;
}
function refreshBm(){updateFundPeriodComparison();if(tab==='insights'&&!$('#fchw'))render();const w=$('#bmw');if(cur&&$('#fchw')){const C=calc();if(w)w.innerHTML=factsheetIntelligence(cur);refreshFundChart(cur,C)}}
const officialHistory=new Map(),officialHistoryErrors=new Map();
let factsheetCatalog={},mappingBusy=false,mappingCacheLoaded=false;
const mappingExpiry=new Map();
const benchmarkIds={'nifty 50 tri':'nifty50','nifty 500 tri':'nifty500','nifty midcap 150 tri':'midcap150','nifty smallcap 250 tri':'smallcap250','nifty liquid index a-i':'liquid-ai'};
function officialBenchmark(n){const code=String(S.sc?.[n]||''),isin=S.isin?.[n],d=factsheetCatalog[code];if(d&&typeof d.name==='string'&&d.name.trim()&&(!isin||d.isins?.includes(isin)))return {name:d.name,id:benchmarkIds[d.name.toLowerCase()]||null,verifiedAsOf:d.verifiedAsOf,source:d.source,provider:'AMC factsheet'};return null}
function expenseCard(history,compact=false){
 const date=Object.keys(history||{}).sort().at(-1);
 if(!date)return '';
 const labels={directTER:'Direct TER',regularTER:'Regular TER',directBER:'Direct BER',regularBER:'Regular BER'};
 const rows=Object.entries(history[date]?.metrics||{}).filter(([key,v])=>Object.hasOwn(labels,key)&&v?.unit==='%'&&Number.isFinite(v.value)&&v.value>=0&&v.value<=10);
 if(!rows.length)return '';
 if(compact)return `<small class="mut fund-amfi-note">AMFI · ${esc(date)} · ${rows.map(([key,v])=>labels[key]+' '+v.value.toFixed(2)+'%').join(' · ')}</small>`;
 const max=Math.max(.01,...rows.map(([,v])=>v.value));
 return `<div class="fund-expenses"><h4 class="fund-metric-heading">Expense ratios</h4><small class="mut">AMFI · ${esc(date)}</small>
 ${rows.map(([key,v])=>`<div class="fund-expense-row"><span>${labels[key]}</span><div class="fund-range-track" aria-hidden="true"><i style="width:${100*v.value/max}%"></i></div><b>${v.value.toFixed(2)}%</b></div>`).join('')}</div>`;

}
async function ensureBenchmarkMappings(){
 if(mappingBusy)return;
 const codes=[...new Set(calc().open.filter(h=>h.type==='mf').map(h=>String(S.sc?.[h.name]||'')).filter(code=>/^\d+$/.test(code)))];
 const pending=codes.filter(code=>Date.now()>=(mappingExpiry.get(code)||0));
 if(!pending.length)return;
 mappingBusy=true;
 try{
  if(!mappingCacheLoaded){
   const cached=await pwGet('amc-factsheet-catalog');
   if(cached?.data?.schemes)factsheetCatalog=cached.data.schemes;
   mappingCacheLoaded=true;
  }
  let changed=false;
  async function loadFund(code){
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),15000);
   try{
    const response=await fetch('https://jhapankajkumararun.github.io/MutualFundDataHub/api/v1/funds/'+code+'.json',
     {cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
    if(!response.ok)throw Error('Factsheet unavailable '+response.status);
    const fund=await response.json(),date=fund.latestReportingDate,latest=fund.snapshots?.[date];
    const expenseHistory=fund.expenseHistory;
    const hasExpenses=Object.keys(expenseHistory||{}).some(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&expenseHistory[d]?.metrics);
    const validFactsheet=/^\d{4}-\d{2}-\d{2}$/.test(date)&&latest?.metrics&&typeof latest.metrics==='object';
    if(fund.schema!==1||fund.amfiCode!==code||!Array.isArray(fund.isins)||(!validFactsheet&&!(date===null&&hasExpenses)))throw Error('Invalid fund factsheet');
    const old=factsheetCatalog[code];
    const sameFund=old&&old.isins?.some(id=>fund.isins.includes(id));
    const entry=sameFund?old:{};
    if(validFactsheet&&(!entry.verifiedAsOf||date>=entry.verifiedAsOf)){
     Object.assign(entry,{name:latest.benchmark||null,verifiedAsOf:date,source:latest.source,metrics:latest.metrics,history:fund.snapshots});
    }
    if(hasExpenses)entry.expenseHistory={...entry.expenseHistory,...expenseHistory};
    entry.isins=fund.isins;
    factsheetCatalog[code]=entry;
    changed=true;
    mappingExpiry.set(code,Date.now()+3600000);
   }catch(error){
    mappingExpiry.set(code,Date.now()+300000);
    console.warn('DataHub fund refresh failed',error);
   }finally{clearTimeout(timer)}
  }
  for(let i=0;i<pending.length;i+=4)await Promise.all(pending.slice(i,i+4).map(loadFund));
  if(changed){
   const schemes=Object.fromEntries(codes.filter(code=>factsheetCatalog[code]).map(code=>[code,factsheetCatalog[code]]));
   await pwPut('amc-factsheet-catalog','benchmark',{schema:1,schemes},'Public AMC factsheets');
  }
 }catch(error){console.warn('DataHub cache unavailable',error)}
 finally{mappingBusy=false}
}


function parseLocalTriCSV(text,id,asOf){
const names={nifty500:'NIFTY500',nifty50:'NIFTY50',midcap150:'NIFTYMIDCAP150',smallcap250:'NIFTYSMALLCAP250'};
const norm=x=>String(x).toUpperCase().replace(/[^A-Z0-9]/g,'');
const cells=line=>{const a=[];let v='',q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"'){v+='"';i++}else q=!q}else if(ch===','&&!q){a.push(v.trim());v=''}else v+=ch}if(q)throw Error('Invalid CSV quotes');a.push(v.trim());return a};
const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim()),header=cells(lines.shift()||'').map(norm),di=header.indexOf('DATE'),vi=header.indexOf('TOTALRETURNSINDEX'),ni=header.indexOf('INDEXNAME');
if(!names[id]||di<0||vi<0)throw Error('Select official Total returns Index Values CSV, not price index or net TRI.');
const months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],out=new Map();
for(const line of lines){const a=cells(line);if(ni>=0&&norm(a[ni])!==names[id])throw Error('Index identity mismatch');let d=a[di]||'',m=/^(\d{1,2})[- ]([A-Za-z]{3})[- ](\d{4})$/.exec(d);if(m)d=m[3]+'-'+String(months.indexOf(m[2].toUpperCase())+1).padStart(2,'0')+'-'+m[1].padStart(2,'0');const v=Number((a[vi]||'').replace(/,/g,''));if(out.has(d)&&out.get(d)!==v)throw Error('Conflicting duplicate date');out.set(d,v)}
return marketProviders.benchmark.validateRows([...out].sort((a,b)=>a[0].localeCompare(b[0])),asOf)
}
document.addEventListener('change',async e=>{const input=e.target;if(!input?.matches?.('[data-local-tri]')||!input.files?.[0])return;const id=input.dataset.localTri;try{const rows=parseLocalTriCSV(await input.files[0].text(),id,today());if(!confirm('Import '+rows.length+' gross TRI observations for '+id+'? Confirm the selected official index matches the CSV.'))return;const prior=officialHistory.get(id)?.rows|| (await pwGet('official-tri:'+id))?.data?.rows||[];const merged=new Map(prior);for(const [d,v] of rows)merged.set(d,v);const all=marketProviders.benchmark.validateRows([...merged].sort((a,b)=>a[0].localeCompare(b[0])),today());await pwPut('official-tri:'+id,'benchmark',{id,rows:all,source:'NSE Indices gross TRI'},'User-imported official TRI CSV');officialHistory.set(id,{rows:all,t:Date.now()});officialHistoryErrors.delete(id);refreshBm();updateFundPeriodComparison();alert('Imported '+rows.length+' TRI observations locally.')}catch(err){alert('TRI import failed: '+err.message)}finally{input.value=''}});
function officialRows(n){const b=officialBenchmark(n);return b?officialHistory.get(b.id)?.rows:null}
async function bmEnsureAll(){if(BMBUSY||mappingBusy)return;await ensureBenchmarkMappings();refreshBm();if(BMBUSY||Date.now()-BMFAIL<6e5)return;const ids=[...new Set(calc().open.filter(h=>h.type==='mf').map(h=>officialBenchmark(h.name)?.id).filter(Boolean))].filter(id=>!officialHistory.has(id)||Date.now()-officialHistory.get(id).t>864e5);if(!ids.length)return;BMBUSY=true;try{for(const id of ids){try{const key='official-tri:'+id;const cached=await pwGet(key);if(cached?.data?.source==='NSE Indices gross TRI'&&cached.data.id===id){try{const rows=marketProviders.benchmark.validateRows(cached.data.rows,today());officialHistory.set(id,{rows,t:0});refreshBm();updateFundPeriodComparison()}catch(e){/* invalid cache */}}const rows=await marketProviders.benchmark.loadBenchmark(id,today(),{data:officialHistory.get(id)});if(officialHistory.get(id)?.rows?.at(-1)?.[0]>rows.at(-1)[0])throw Error('Older official history');await pwPut(key,'benchmark',{id,rows,source:'NSE Indices gross TRI'},'NSE Indices gross TRI history');officialHistory.set(id,{rows,t:Date.now()});officialHistoryErrors.delete(id)}catch(e){BMFAIL=Date.now();void ensureBenchmarkProxy(id);officialHistoryErrors.set(id,officialHistory.has(id)?'Refresh unavailable; retained locally cached TRI history.':'Official index history unavailable. Import official TRI CSV.')}}}finally{BMBUSY=false;refreshBm()}}
const PRK='portfolio-peers-v4',RF=0.065,PM=[['r1','1Y return','%',1],['r3','3Y return','%',1],['r5','5Y return','%',1],['s3','3Y SIP XIRR','%',1],['s5','5Y SIP XIRR','%',1],['sh','Sharpe, 3Y','',1],['sd','Volatility, 3Y','%',-1],['md','Max drawdown, 3Y','%',-1]];
let peerLoad=null;
let PR={},PRBUSY=false,PRMSG='',PRPROG='',RK='r3',PK='r3';try{PR=JSON.parse(localStorage.getItem(PRK))||{}}catch(e){}
const savePR=()=>{try{localStorage.setItem(PRK,JSON.stringify(PR))}catch(e){}};
function peerCategory(category){
 return String(category??'').trim().replace(/\s+/g,' ').replace(/^(.+?) Schemes?\s*[-–]\s*/i,'$1 Scheme - ').toLowerCase();
}
const catShort=c=>String(c||'').replace(/^(Equity|Hybrid|Debt|Other) Schemes? - /i,''),mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
function addMD(s,m){const d=new Date(s+'T00:00:00Z'),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+m);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10)}
function pStats(rows){const n=rows.length;if(n<30)return null;const td=rows[n-1][0],last=rows[n-1][1],first=rows[0][0],o={};
for(const y of [1,3,5]){
 const start=addMD(td,-12*y),initial=bmAt(rows,start);
 o['r'+y]=initial?(Math.pow(last/initial,1/y)-1)*100:null;
 if(y===1)continue;
 const flows=[];
 let units=0;
 for(let month=12*y;month>0;month--){
  const date=addMD(td,-month),price=bmAt(rows,date);
  if(price===null)break;
  units+=10000/price;
  flows.push([date,-10000]);
 }
 o['s'+y]=flows.length===12*y?xirr([...flows,[td,units*last]]):null;
}
const b3=addMD(td,-36),rets=[],dts=[];if(b3>=first){for(let i=1;i<n;i++)if(rows[i][0]>b3){rets.push(rows[i][1]/rows[i-1][1]-1);dts.push(rows[i][0])}}
if(rets.length>200){const m=mean(rets),sd=Math.sqrt(rets.reduce((a,x)=>a+(x-m)*(x-m),0)/(rets.length-1)),rf=RF/252,dd=Math.sqrt(rets.reduce((a,x)=>a+Math.min(0,x-rf)*Math.min(0,x-rf),0)/rets.length);o.sd=sd*Math.sqrt(252)*100;o.sh=sd>0?(m*252-RF)/(sd*Math.sqrt(252)):null;o.so=dd>0?(m*252-RF)/(dd*Math.sqrt(252)):null;let pk=0,mdd=0;rows.forEach(r=>{if(r[0]>=b3){pk=Math.max(pk,r[1]);mdd=Math.max(mdd,(pk-r[1])/pk)}});o.md=mdd*100;o.rets=rets;o.dts=dts}
return o}
function betaAlpha(o,ref){if(!o.dts)return;const x=[],y=[];o.dts.forEach((d,i)=>{if(ref.has(d)){x.push(ref.get(d));y.push(o.rets[i])}});if(x.length<200)return;const mx=mean(x),my=mean(y);let cv=0,vx=0;for(let i=0;i<x.length;i++){cv+=(x[i]-mx)*(y[i]-my);vx+=(x[i]-mx)*(x[i]-mx)}if(!(vx>0))return;return{be:cv/vx,al:((my*252-RF)-(cv/vx)*(mx*252-RF))*100}}
async function mfJson(u,ms){return marketProviders.mfapi.mfJson(u,ms)}
const toRows=j=>marketProviders.mfapi.toRows(j,pd);
function updatePeersUi(){updateFundPeriodComparison();const w=$('#prw');if(w&&cur)w.innerHTML=peersBlock(cur)}
function categoryPeers(catalog,holding){
 const candidates=catalog.filter(fund=>peerCategory(fund.schemeCategory)===peerCategory(holding.schemeCategory)&&
  /direct/i.test(fund.schemeName)&&/growth/i.test(fund.schemeName)&&!/idcw|dividend|payout|bonus|segregated|regular/i.test(fund.schemeName));
 const nameKey=fund=>fund.schemeName.trim().replace(/\s+/g,' ').toLowerCase();
 const growthOnly=new Set(candidates.filter(fund=>fund.isinGrowth&&!fund.isinDivReinvestment).map(nameKey));
 const peers=candidates.filter(fund=>!fund.isinDivReinvestment||!growthOnly.has(nameKey(fund)));
 if(!peers.some(fund=>String(fund.schemeCode)===String(holding.schemeCode)))peers.push(holding);
 return peers;
}
async function loadPeerNav(code,start,anchor){
 const url='https://api.mfapi.in/mf/'+encodeURIComponent(code);
 let failure;
 for(const endpoint of [url+'?startDate='+encodeURIComponent(start),url]){
  try{
   const history=await mfJson(endpoint,15000);
   if(String(history?.meta?.scheme_code)!==String(code))throw Error('Unexpected NAV scheme');
   const rows=toRows(history).filter(([date])=>date>=start&&date<=anchor);
   if(!rows.length||Date.parse(anchor)-Date.parse(rows.at(-1)[0])>3*86400000)throw Error('Recent NAV unavailable');
   return rows;
  }catch(error){failure=error}
 }
 throw failure;
}
async function peersLoad(name){if(PRBUSY)return;const initialOwner=S,isin=S.isin?.[name],schemeCode=String(S.sc?.[name]||'');PRMSG='';if(!isin&&!schemeCode){PRMSG='This fund has no saved ISIN. Import your CAS again so it can be matched.';updatePeersUi();return}
PRBUSY=true;PRPROG='Finding the category…';updatePeersUi();
try{const all=await mfJson('https://api.mfapi.in/mf/latest'),me=all.find(x=>(!schemeCode||String(x.schemeCode)===schemeCode)&&(!isin||x.isinGrowth===isin||x.isinDivReinvestment===isin));if(!me||!me.schemeCategory)throw new Error('This fund was not found on mfapi.in');
const cat=me.schemeCategory,peers=categoryPeers(all,me);
const owner=initialOwner;if(S!==owner)throw Error('Portfolio changed');const anchor=NH[name]?.d?.at(-1)?.[0]||today(),start=addMD(anchor,-61),res={},q=peers.slice();let done=0;
let previous={};
 try{previous=JSON.parse(localStorage.getItem('portfolio-peers-v3'))??{}}catch{}
 const cached=[PR[cat],previous[cat]].filter(entry=>entry?.anchor===anchor);
 const coverage={};peerLoad={name,owner,cat,code:String(me.schemeCode),anchor,coverage,expected:peers.length};
const worker=async()=>{while(q.length){const p=q.shift(),v={n:p.schemeName,h:p.fundHouse||'',periods:{},reasons:{}};try{const rows=await loadPeerNav(p.schemeCode,start,anchor);v.first=rows[0]?.[0];v.last=rows.at(-1)?.[0];v.nav=rows.at(-1)?.[1];for(const m of [1,3,6,12,36,60]){const st=addMD(anchor,-m);v.periods[m]=peerPeriodReturn(rows,st,anchor);(v.sipPeriods||={})[m]=sipReplay(rows,anchor,m);if(v.periods[m]==null)v.reasons[m]=!rows.length?'NAV history unavailable':v.first>st?'Insufficient history':!rows.some(x=>x[0]<=anchor&&Date.parse(anchor)-Date.parse(x[0])<=3*86400000)?'Recent end-date NAV unavailable':'Starting NAV unavailable or invalid'}const o=pStats(rows);if(o)res[p.schemeCode]=Object.assign(o,{n:v.n,h:v.h,periods:v.periods})}catch(e){
 const fallback=cached.map(entry=>entry.coverage?.[p.schemeCode]).find(row=>row&&!row.error&&Object.values(row.periods??{}).some(Number.isFinite));
 if(fallback)Object.assign(v,fallback,{cached:true});
 else v.error='NAV retrieval failed';
 }coverage[p.schemeCode]=v;done++;PRPROG='Loaded '+done+' of '+peers.length+' funds…';updatePeersUi()}};
await Promise.all([1,2,3,4,5].map(worker));
const idx=new Map();Object.values(res).forEach(o=>{(o.dts||[]).forEach((d,i)=>{const a=idx.get(d)||[0,0];a[0]+=o.rets[i];a[1]++;idx.set(d,a)})});const ref=new Map();idx.forEach((a,d)=>{if(a[1]>=3)ref.set(d,a[0]/a[1])});
const bmk=null,bref=new Map();if(bmk)for(let i=1;i<bmk.d.length;i++)bref.set(bmk.d[i][0],bmk.d[i][1]/bmk.d[i-1][1]-1);
const list={};Object.entries(res).forEach(([c,o])=>{const b=betaAlpha(o,ref);if(b){o.be=b.be;o.al=b.al}if(+c===me.schemeCode&&bmk){const bb=betaAlpha(o,bref);if(bb){o.beB=bb.be;o.alB=bb.al}}delete o.rets;delete o.dts;list[c]=o});
if(S!==owner)throw Error('Portfolio changed; retry peer loading');PR[cat]={t:Date.now(),list,coverage,coverageVersion:6,anchor,expected:peers.length};(S.pc=S.pc||{})[name]={cat,code:String(me.schemeCode)};save();savePR();ensureTer(name)}catch(e){PRMSG=e instanceof TypeError?NETMSG:e.name==='TimeoutError'?'Timed out reaching mfapi.in. Try again.':e.message}
peerLoad=null;PRBUSY=false;updatePeersUi();if(cur&&cur!==name&&document.getElementById('fund-period-comparison'))ensureFundPeers(cur)}
const medOf=(L,k)=>{const v=L.map(x=>x[k]).filter(x=>x!=null).sort((a,b)=>a-b);return v.length?(v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2):null};
function rankOf(L,code,k,dir){const v=L.filter(x=>x[k]!=null).sort((a,b)=>dir>0?b[k]-a[k]:a[k]-b[k]),i=v.findIndex(x=>x.c===String(code));return i<0?null:{rank:i+1,total:v.length}}
const fm=(v,u)=>v==null?'–':(u==='%'?v.toFixed(2)+'%':v.toFixed(2));
function peersBlock(n){const pcx=S.pc&&S.pc[n],P=pcx&&PR[pcx.cat];
if(PRBUSY)return `<div class='card pad'><h3>Risk &amp; Returns</h3><p class='mut'>${esc(PRPROG)}</p></div>`;
if(!P||!P.list[pcx.code])return `<div class='card pad'><h3>Risk &amp; Returns</h3><p class='mut'>Load trailing returns and risk ratios from historical NAVs.</p>${PRMSG?`<p class='err'>${esc(PRMSG)}</p>`:''}<button class='btn' data-a='peersgo'>Load risk &amp; returns</button></div>`;
const m=P.list[pcx.code],L=Object.entries(P.list).map(([c,v])=>Object.assign({c},v)),dir=Object.fromEntries(PM.map(x=>[x[0],x[3]])),rk=rankOf(L,pcx.code,RK,dir[RK]),meta=PM.find(x=>x[0]===RK),
item=(l,k,u,x)=>`<div><small>${l}</small><b>${fm(m[k],u)}</b><small class='fund-metric-reference'>Median ${fm(medOf(L,k),u)}</small></div>`,age=Math.floor((Date.now()-P.t)/864e5),ter=S.ter&&S.ter[n],C=calc(),h=C.open.find(x=>x.name===n);
const returnRows=[['1 year','r1'],['3 years','r3'],['5 years','r5'],['3 years','s3'],['5 years','s5']].map(([label,key])=>({label,value:m[key],median:medOf(L,key)}));
const numbers=returnRows.flatMap(row=>[row.value,row.median]).filter(Number.isFinite);
const min=Math.min(0,...numbers),max=Math.max(1,...numbers),position=value=>100*(value-min)/(max-min);
const display=value=>Number.isFinite(value)?fm(value,'%'):'No data';
const renderReturns=rows=>rows.map(({label,value,median})=>`<div class="fund-return-row">
 <div class="fund-return-values"><span>${label}</span><strong>${display(value)}</strong></div>
 <div class="fund-range-track" aria-hidden="true">
 ${Number.isFinite(value)?`<i style="left:${position(Math.min(0,value))}%;width:${Math.abs(position(value)-position(0))}%"></i>`:''}
 ${Number.isFinite(median)?`<em style="left:${position(median)}%"></em>`:''}</div>
 <small class="mut">Median ${display(median)}</small></div>`).join('');
return `<div class='card pad fund-return-card'><div class='fund-return-heading'><h3>Risk &amp; Returns</h3>${P.anchor?`<small class='mut'>As of ${esc(fd(P.anchor))}</small>`:''}</div>
<div class="fund-return-key"><span>This fund</span><span>Category median</span></div>
<h4 class='fund-metric-heading'>Trailing returns</h4>${renderReturns(returnRows.slice(0,3))}
<h4 class='fund-metric-heading'>SIP XIRR</h4>${renderReturns(returnRows.slice(3))}
<details class='fund-risk-more'><summary>3-year risk measures</summary><div class='kv fund-metric-boxes'>${item('Volatility','sd','%')}${item('Max drawdown','md','%')}${item('Sharpe ratio','sh','')}${item('Sortino ratio','so','')}${item('Beta','be','')}${item('Alpha','al','%')}</div>
<p class='mut' style='margin-top:12px'>Category figures are medians. Sharpe and Sortino use a 6.5% risk-free rate. Beta and alpha compare with the category average${m.beB!=null?'; against your benchmark, beta is '+m.beB.toFixed(2)+' and alpha '+fm(m.alB,'%'):''}.</p></details>
<details class='fund-risk-more'><summary>Estimate your annual expenses</summary><label style='margin:14px 0 0'>Expense ratio, % a year (from the factsheet)<input data-ter type='number' step='0.01' inputmode='decimal' value='${ter==null?'':ter}' placeholder='e.g. 0.65'></label><p class='mut' id='terc' style='margin-top:6px'>${ter&&h?'Costs about '+cr(h.value*ter/100)+' a year at today’s value.':'Enter an annual expense ratio to estimate the cost on your holding.'}</p></details></div>
<div class='card pad'><h3>Category metrics · ${esc(catShort(pcx.cat))}</h3><p class='sa'>${rk?'#'+rk.rank+' of '+rk.total:'Not ranked'} <small>on ${esc(meta[1])}</small></p>${rk?`<div class='stk' style='margin:8px 0'><i style='width:${((rk.total-rk.rank+1)/rk.total*100).toFixed(2)}%;background:var(--gain)'></i><i style='flex:1;background:var(--line)'></i></div><p class='mut'>${m[RK]==null?'':'This fund: '+fm(m[RK],meta[2])+'. Category median: '+fm(medOf(L,RK),meta[2])+'. '}Top ${Math.ceil(rk.rank/rk.total*100)}% of Direct plans in the category.</p>`:`<p class='mut'>This fund has too little history for that measure.</p>`}<div class='chips' style='margin:10px 0 0'>${PM.map(x=>`<button data-rk='${x[0]}' class='${RK===x[0]?'sel':''}'>${x[1].replace(', 3Y',' 3Y')}</button>`).join('')}</div><button class='btn ghost' data-a='peerslist'>See all ${L.length} funds</button><p class='mut' style='margin-top:10px'>Data loaded ${age<1?'today':age+' day'+(age>1?'s':'')+' ago'}. <button class='mini' data-a='peersgo' style='margin:0 0 0 6px'>Refresh</button></p></div>`}
function peersSheet(n,key){PK=key||PK;const pcx=S.pc&&S.pc[n],P=pcx&&PR[pcx.cat];if(!P)return;const L=Object.entries(P.list).map(([c,v])=>Object.assign({c},v)),dir=Object.fromEntries(PM.map(x=>[x[0],x[3]])),meta=PM.find(x=>x[0]===PK),v=L.filter(x=>x[PK]!=null).sort((a,b)=>dir[PK]>0?b[PK]-a[PK]:a[PK]-b[PK]);
sheet(`<div class='hh'><div class='hm'><h3>${esc(catShort(pcx.cat))}</h3><small class='mut'>${L.length} Direct plans, sorted by ${esc(meta[1])}${v.length<L.length?' ('+(L.length-v.length)+' left out, too new for this measure)':''}</small></div></div><div class='chips'>${PM.map(x=>`<button data-pk='${x[0]}' class='${PK===x[0]?'sel':''}'>${x[1].replace(', 3Y',' 3Y')}</button>`).join('')}</div><div id='pl'>${peerRows(v,pcx.code,meta)}</div><button class='btn ghost' data-a='peerback'>Back to the fund</button>`)}
const peerRows=(v,code,meta)=>v.map((x,i)=>`<div class='pr ${x.c===String(code)?'me':''}'><span class='rk'>${i+1}</span><div><b>${esc(x.n.replace(/ ?-? ?Direct( Plan)?( ?-? ?Growth( Option)?)?/i,'').trim()||x.n)}</b><small>${esc(x.h)}${x.r3!=null?'. 3Y '+fm(x.r3,'%'):''}${x.sh!=null?', Sharpe '+fm(x.sh,''):''}</small></div><strong>${fm(x[meta[0]],meta[2])}</strong></div>`).join('')||`<p class='mut'>No funds have enough history for this measure.</p>`;
document.addEventListener('click',e=>{const el=e.target.closest('[data-a=peersgo],[data-a=peerslist],[data-a=peerback],[data-rk],[data-pk]');if(!el)return;const d=el.dataset;
if(d.a==='peersgo'){const name=cur;ensureTer(name,true);peersLoad(name);}else if(d.a==='peerslist')peersSheet(cur);else if(d.a==='peerback')fundSheet(cur,1);else if(d.rk){RK=d.rk;updatePeersUi()}else if(d.pk)peersSheet(cur,d.pk)});
document.addEventListener('input',e=>{if(e.target.dataset.ter!==undefined&&cur){const v=parseFloat(e.target.value);S.ter=S.ter||{};if(v>=0)S.ter[cur]=v;else delete S.ter[cur];save();const h=calc().open.find(x=>x.name===cur),t=$('#terc');if(t)t.textContent=v>0&&h?'Costs about '+cr(h.value*v/100)+' a year at today’s value.':'Enter an annual expense ratio to estimate the cost on your holding.'}});

let fundCompareMonths=60,fundPeersExpanded=true,fundInvestmentMode='lump',fundInvestmentAmounts={lump:100000,sip:10000};
function sipReplay(rows,end,m){if(!end||!Array.isArray(rows)||!rows.length)return null;const price=d=>{const x=rows.filter(r=>r[0]<=d).at(-1);return x&&x[1]>0&&Date.parse(d)-Date.parse(x[0])<=7*86400000?x[1]:null};const last=price(end);if(!last)return null;let units=0;for(let i=m;i>0;i--){const p=price(addMD(end,-i));if(!p)return null;units+=1/p}return units*last/m-1}

function peerPeriodReturn(rows,start,end){const a=rows.filter(x=>x[0]<=start).at(-1),z=rows.filter(x=>x[0]<=end).at(-1);if(!a||!z||!(a[1]>0&&z[1]>0)||Date.parse(start)-Date.parse(a[0])>7*86400000||Date.parse(end)-Date.parse(z[0])>3*86400000||z[0]<=a[0])return null;return z[1]/a[1]-1}
function periodReturn(rows,start,end){if(!Array.isArray(rows)||rows.length<2||rows[0][0]>start||rows.at(-1)[0]<end)return null;const a=rows.filter(r=>r[0]<=start).at(-1),b=rows.find(r=>r[0]===end);if(!a||!b||!(a[1]>0&&b[1]>0)||Date.parse(start)-Date.parse(a[0])>7*86400000)return null;return b[1]/a[1]-1}
// Use the same endpoint tolerance as peer NAVs for weekends and market holidays.
function historicalBenchmarkReturn(rows,start,end){
 return Array.isArray(rows)&&start&&end?peerPeriodReturn(rows,start,end):null;
}

const benchmarkProxies=new Map(),benchmarkProxyBusy=new Set();
const proxyIndexNames={nifty50:'nifty 50',nifty500:'nifty 500',midcap150:'nifty midcap 150',smallcap250:'nifty smallcap 250'};
async function ensureBenchmarkProxy(id){if(!proxyIndexNames[id]||benchmarkProxyBusy.has(id)||Date.now()-(benchmarkProxies.get(id)?.t||0)<864e5)return;benchmarkProxyBusy.add(id);try{const key='benchmark-proxy:'+id,cached=await pwGet(key);if(cached?.data?.id===id&&cached.data.source==='Index fund NAV proxy'){const v=cached.data;marketProviders.benchmark.validateRows(v.rows,today());benchmarkProxies.set(id,{...v,t:0});refreshBm()}const catalog=await mfJson('https://api.mfapi.in/mf',30000),pattern=new RegExp('\\b'+proxyIndexNames[id]+'\\s+index fund\\b','i'),matches=catalog.filter(x=>pattern.test(x.schemeName)&&/direct/i.test(x.schemeName)&&/growth/i.test(x.schemeName)&&!/idcw|dividend|fof|fund of fund/i.test(x.schemeName));let best=null;for(const x of matches.slice(0,12)){try{const j=await mfJson('https://api.mfapi.in/mf/'+Number(x.schemeCode),30000);if(!pattern.test(j.meta?.scheme_name||'')||!/direct/i.test(j.meta.scheme_name)||!/growth/i.test(j.meta.scheme_name))continue;const rows=marketProviders.benchmark.validateRows(toRows(j),today());if(!best||rows[0][0]<best.rows[0][0])best={id,name:j.meta.scheme_name,rows,source:'Index fund NAV proxy'}}catch(e){}}if(best){await pwPut(key,'benchmark',best,'Public mutual fund NAV proxy');benchmarkProxies.set(id,{...best,t:Date.now()})}}catch(e){}finally{benchmarkProxyBusy.delete(id);refreshBm()}}
function selectedPeriodRate(totalReturn,months){
 if(!Number.isFinite(totalReturn)||totalReturn<-1)return null;
 return 100*(months>=12?(1+totalReturn)**(12/months)-1:totalReturn);
}
function fundPeriodComparison(n){const rows=NH[n]?.d||[],end=rows.at(-1)?.[0],m=fundCompareMonths,start=end?addMD(end,-m):null,b=officialBenchmark(n),official=officialRows(n),proxy=b&&benchmarkProxies.get(b.id),officialReturn=historicalBenchmarkReturn(official,start,end),proxyReturn=historicalBenchmarkReturn(proxy?.rows,start,end),useProxy=officialReturn==null&&proxyReturn!=null,br=useProxy?proxy.rows:official,r=start?periodReturn(rows,start,end):null,rb=useProxy?proxyReturn:officialReturn,years=start?(Date.parse(end)-Date.parse(start))/31536000000:0,rate=v=>selectedPeriodRate(v,m),sip=fundInvestmentMode==='sip',amount=fundInvestmentAmounts[fundInvestmentMode],base=amount*(sip?m:1);
const peer=periodPeerData(n,end,m,r,rb,useProxy?proxy.name+' (NAV proxy)':null,rb==null?null:[br.findLast(row=>row[0]<=start)?.[0],br.findLast(row=>row[0]<=end)?.[0]]),p=S.pc?.[n],cache=p&&PR[p.cat],sr=sip?sipReplay(rows,end,m):r,sb=sip&&rb!=null?sipReplay(br,end,m):rb,sv=sip&&end?Array.from({length:m},(_,i)=>Math.pow(1.035,(Date.parse(end)-Date.parse(addMD(end,-i-1)))/31536000000)).reduce((a,b)=>a+b,0)/m-1:years?Math.pow(1.035,years)-1:null,peers=sip&&cache?.anchor===end?Object.entries(cache.coverage||{}).filter(([code])=>code!==String(p.code)).map(([,v])=>v.sipPeriods?.[m]).filter(Number.isFinite):[],avg=sip?(sr!=null&&peers.length? (peers.reduce((a,b)=>a+b,0)+sr)/(peers.length+1):null):peer.avg,displayRate=v=>sip?v*100:rate(v),items=[{name:'This fund',v:sr},{name:'Category avg',v:avg},{name:'Savings (illustrative)',v:end?sv:null},{name:useProxy?proxy.name+' (NAV proxy)':b?.name||'Official benchmark',v:sb}],max=Math.max(base,...items.filter(x=>x.v!=null).map(x=>base*(1+x.v)));
return `<h2>Historical fund performance</h2><div class='card pad'><p><b>What if you had invested?</b></p><div class='per'><button data-invest-mode='lump' class='${sip?'':'on'}'>Lump sum</button><button data-invest-mode='sip' class='${sip?'on':''}'>Monthly SIP</button></div><label>${sip?'Monthly SIP amount':'Investment amount'} (₹)<input type='number' min='1' max='100000000' step='1' inputmode='numeric' data-invest-amount value='${amount}'></label><div class='per'>${[1,3,6,12,36,60].map(x=>`<button data-fund-compare-months='${x}' class='${x===m?'on':''}'>${x<12?x+'M':x/12+'Y'}</button>`).join('')}</div><p class='mut'>${sip?'Monthly SIP · '+m+' instalments':'Lump sum'} · ${start?fd(start)+' – '+fd(end):'NAV history unavailable'}</p><h2 style='font-size:26px;margin:12px 0'>${cr(base)} → ${sr==null?'N/A':cr(base*(1+sr))}</h2><p class='${sr==null?'mut':cls(sr)}'>${sr==null?'':cr(base*sr)+' profit/loss · '+pc(sr*100)+' absolute return'}</p><div style='display:grid;gap:16px;margin:20px 0'>${items.map((x,i)=>`<div style='display:grid;grid-template-columns:minmax(75px,1fr) minmax(45px,1.3fr) 76px;gap:8px;align-items:center'><b style='font-size:12px;overflow-wrap:anywhere'>${esc(x.name)}</b><div style='height:22px;border-radius:6px;${x.v==null?'border:1px dashed var(--line)':''}'><div style='height:100%;border-radius:6px;width:${x.v==null?0:Math.max(0,base*(1+x.v)/max*100)}%;background:var(--acc);opacity:${i===0?1:i===1?.48:.28}'></div></div><div style='text-align:right'><b>${x.v==null?'N/A':cr(base*(1+x.v))}</b><br><small class='mut'>${x.v==null?'':pc(displayRate(x.v))}</small></div></div>`).join('')}</div><p class='mut'>${sip?'SIP: absolute return; monthly purchases use NAV on or before scheduled date. Peer ranking below remains lump-sum return.':m>=12?'Annualized CAGR':'Absolute return'} · Savings assumes 3.5% p.a. before tax. The current benchmark is used over the selected period. Earlier benchmark assignments may differ.  ${useProxy?'Index fund NAV proxy includes expenses and tracking differences; not official TRI.':'No proxy used.'}</p>${sr!=null&&sb!=null?`<p class='ins'>Relative return: ${pc(displayRate(sr)-displayRate(sb)).replace('%','')} percentage points</p>`:''}</div>${periodPeerTable(n,peer,rate,m)}`}
function updateFundPeriodComparison(){const w=document.getElementById('fund-period-comparison');if(w&&cur)w.innerHTML=fundPeriodComparison(cur)}
document.addEventListener('click',e=>{const el=e.target.closest('[data-fund-compare-months]');if(!el)return;const m=Number(el.dataset.fundCompareMonths);if([1,3,6,12,36,60].includes(m)){fundCompareMonths=m;updateFundPeriodComparison()}});

function periodPeerData(n,end,m,r,rb,proxyName,benchmarkDates){const loading=typeof peerLoad!=='undefined'&&peerLoad?.name===n&&peerLoad.owner===S&&peerLoad.anchor===end;const p=loading?peerLoad:S.pc?.[n],cache=loading?peerLoad:p&&PR[p.cat],valid=cache?.anchor===end&&!!end,rows=valid?Object.entries(cache.coverage||cache.list).filter(([code,v])=>code!==String(p.code)&&Number.isFinite(v.periods?.[m])).map(([code,v])=>({code,name:v.n,v:v.periods[m],ter:verifiedPeerTer(code,n)})):[];if(Number.isFinite(r))rows.push({code:'self',name:cache?.coverage?.[p?.code]?.n||n,v:r,ter:verifiedPeerTer(p?.code,n)});const avg=valid&&!loading&&rows.length>=2?rows.reduce((a,x)=>a+x.v,0)/rows.length:null,rank=Number.isFinite(r)&&valid&&!loading&&rows.length>1?1+rows.filter(x=>x.code!=='self'&&x.v>r).length:null,count=rows.length;if(Number.isFinite(rb))rows.push({code:'benchmark',name:proxyName||officialBenchmark(n)?.name||'Official benchmark',v:rb,ter:null,dates:benchmarkDates});rows.sort((a,b)=>(b.v??-Infinity)-(a.v??-Infinity));const failed=valid?Object.values(cache.coverage??{}).filter(row=>row.error).length:0;return {rows,avg,rank,count,valid,loading,failed,category:p?.cat,expected:cache?.expected,anchor:end,coverageReady:!!cache?.coverage}}
function periodPeerTable(n,p,rate,m){
 const funds=p.rows.filter(row=>row.code!=='benchmark');
 const visible=p.rows.filter((row)=>fundPeersExpanded||row.code==='self'||row.code==='benchmark'||funds.indexOf(row)<5);
 const period=m<12?m+'M':m/12+'Y';
 const held=p.rows.find(row=>row.code==='self'),benchmark=p.rows.find(row=>row.code==='benchmark');
 const difference=Number.isFinite(held?.v)&&Number.isFinite(benchmark?.v)?rate(held.v)-rate(benchmark.v):null;
 const dates=p.rows.map(row=>row.ter?.date).filter(Boolean).sort();
 const expense=row=>row.ter?row.ter.percent.toFixed(2)+'%':'—';
 return `<h2>Peer comparison</h2><div class="card pad">
  <div style="display:flex;align-items:start;justify-content:space-between;gap:8px">
   <div><b>${esc(p.category?catShort(p.category):'Fund category unavailable')}</b>
   <p class="mut">${p.loading?'Loading comparable funds':p.valid?p.count+' comparable funds':'Comparable peer returns unavailable'} · ${period}</p>
   ${difference===null?(benchmark?'':'<p class="mut">Benchmark return unavailable for this period.</p>'):`<p class="mut">Your fund vs benchmark: ${pc(difference).replace('%','')} percentage points</p>`}</div>
   <button type="button" class="btn ghost" data-a="peersgo" style="width:44px;min-width:44px;padding:0" aria-label="Refresh peer comparison" ${PRBUSY?'disabled':''}>↻</button>
  </div>
  ${PRBUSY?`<p class="mut" role="status">${esc(PRPROG)}</p>`:p.failed?`<p class="mut" role="status">Could not load ${p.failed} fund histories. Refresh to retry.</p>`:''}
  <table class="peer-comparison-table" aria-label="${period} peer comparison" style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px">
   <colgroup><col><col style="width:62px"><col style="width:62px"></colgroup>
   <thead><tr><th scope="col" style="text-align:left">Fund</th><th scope="col" style="text-align:right">Expense</th><th scope="col" style="text-align:right">${m>=12?'CAGR':'Return'}</th></tr></thead>
   <tbody>${visible.map(row=>{
    const isBenchmark=row.code==='benchmark',isHeld=row.code==='self',value=rate(row.v);
    const name=isBenchmark?row.name:row.name.replace(/\s*\(formerly known as .*/i,'')
     .replace(/\s*[-–]?\s*\b(?:direct(?: plan)?\s*[-–]?\s*(?:growth(?: option)?|growth plan)|growth(?: option)?\s*[-–]?\s*direct(?: plan)?)$/i,'').trim()||row.name;
    const fullLabel=row.name+(isHeld?' (your fund)':isBenchmark?' (benchmark)':'');
    const background=isHeld?'color-mix(in srgb,var(--acc) 13%,transparent)':isBenchmark?'color-mix(in srgb,#d5ab49 24%,transparent)':'transparent';
    return `<tr style="background:${background};border-top:1px solid var(--line)">
     <th scope="row" aria-label="${esc(fullLabel)}" title="${esc(fullLabel)}" style="padding:7px 4px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:${isHeld||isBenchmark?'700':'500'}">${esc(name)}</th>
     <td style="text-align:right;white-space:nowrap">${expense(row)}</td>
     <td style="text-align:right;white-space:nowrap">${Number.isFinite(value)?pc(value):'N/A'}</td>
    </tr>`;
   }).join('')}</tbody>
  </table>
  ${benchmark?.dates?.every(Boolean)?`<p class="mut" style="font-size:11px">Benchmark dates · ${esc(fd(benchmark.dates[0]))} – ${esc(fd(benchmark.dates[1]))}</p>`:''}
  ${funds.length>5?`<button type="button" class="btn ghost" data-fund-peer-toggle aria-expanded="${fundPeersExpanded}">${fundPeersExpanded?'Show fewer funds':'Show all '+p.count+' funds'}</button>`:''}
  ${p.coverageReady||PRBUSY?'':'<p class="mut">Refresh the comparison to load the category list.</p>'}
  <p class="mut" style="font-size:11px">Direct Growth peers from the same category. Only funds with a comparable return for the selected period are shown. The benchmark row uses today’s benchmark assignment and comparable historical prices. ${dates.length?'AMFI expense ratios dated '+esc(dates[0])+(dates.at(-1)!==dates[0]?' – '+esc(dates.at(-1)):'')+'.':esc(terMessage||'Official expense ratios unavailable.')}</p>
 </div>`;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-fund-peer-toggle]')){fundPeersExpanded=!fundPeersExpanded;updateFundPeriodComparison()}});

const peerAutoAttempts=new Map();
function ensureFundPeers(n){if(PRBUSY||!document.getElementById('fund-period-comparison'))return;const code=S.sc?.[n],isin=S.isin?.[n],end=NH[n]?.d?.at(-1)?.[0];if(!end||(!code&&!isin))return;const p=S.pc?.[n],cache=p&&PR[p.cat];if(cache?.anchor===end&&cache.coverageVersion===6&&cache.coverage?.[p.code]&&!Object.values(cache.coverage).some(row=>row.error)&&Date.now()-cache.t<864e5){ensureTer(n);return;}const key=JSON.stringify([code,isin,end]);if(Date.now()-(peerAutoAttempts.get(key)||0)<600000)return;peerAutoAttempts.set(key,Date.now());peersLoad(n).catch(()=>{})}


function terNorm(s){return String(s||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function terBase(s){return terNorm(s).replace(/\s+(?:direct plan (?:direct )?growth(?: option)?|direct growth(?: option)?|growth(?: option)? direct plan|direct plan growth plan)$/,'')}
function terMatch(rows,name,day){const base=terBase(name);if(base===terNorm(name))return null;const matches=rows.filter(x=>terNorm(x.name)===base&&x.date<=day&&Date.parse(day)-Date.parse(x.date)<=31*86400000);return matches.length===1?matches[0]:null}

const terCache=new Map(),terPending=new Map();let terDirectory=null,terBusy=false,terMessage='';
async function terJson(url){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);try{const r=await fetch(url,{signal:controller.signal,credentials:'omit',cache:'no-store'});if(!r.ok)throw Error('AMFI HTTP '+r.status);return await r.json()}finally{clearTimeout(timer)}}
async function terHouse(id,force=false){if(!force&&terCache.get(id)?.day===today())return;const result=await terJson('./data/ter/'+encodeURIComponent(id)+'.json');if(!Array.isArray(result.rows)||!result.day)throw Error('Invalid TER snapshot');terCache.set(id,result)}
function terId(h){const hits=(terDirectory||[]).filter(x=>terNorm(x.mfName)===terNorm(h));return hits.length===1?String(hits[0].mfId):null}
function verifiedPeerTer(code,n){const p=S.pc?.[n],v=p&&(PR[p.cat]?.coverage?.[code]||PR[p.cat]?.list?.[code]),id=v&&terId(v.h),r=id&&terMatch(terCache.get(id)?.rows||[],v.n,today());return r||null}
async function ensureTer(n,force=false){if(terBusy)return;const p=S.pc?.[n],list=p&&(PR[p.cat]?.coverage||PR[p.cat]?.list);if(!list)return;terBusy=true;terMessage='Loading official AMFI expenses…';updateFundPeriodComparison();try{if(!terDirectory||force){const d=await terJson('./data/ter/directory.json');if(!Array.isArray(d))throw Error('Invalid AMFI directory');terDirectory=d}const ids=[...new Set(Object.values(list).map(v=>terId(v.h)).filter(Boolean))];let failures=0;const q=ids.slice();await Promise.all([1,2,3].map(async()=>{while(q.length){try{await terHouse(q.shift(),force)}catch(e){failures++}}}));terMessage=failures?'AMFI expense data unavailable for '+failures+' fund houses; retry if needed.':'AMFI TER · exact scheme-name matches only.'}catch(e){terMessage='Official TER snapshot unavailable; daily data job may not have published yet.'}finally{terBusy=false;updateFundPeriodComparison()}}
document.addEventListener('click',e=>{if(e.target.closest('[data-ter-refresh]')&&cur)ensureTer(cur)});

document.addEventListener('click',e=>{const el=e.target.closest('[data-invest-mode]');if(el&&['lump','sip'].includes(el.dataset.investMode)){fundInvestmentMode=el.dataset.investMode;updateFundPeriodComparison()}});document.addEventListener('change',e=>{if(!e.target.matches('[data-invest-amount]'))return;const v=Number(e.target.value);if(Number.isFinite(v)&&v>=1&&v<=100000000)fundInvestmentAmounts[fundInvestmentMode]=v;updateFundPeriodComparison()});


