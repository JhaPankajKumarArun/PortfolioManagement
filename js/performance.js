const perfEnd=()=>{const ds=[...Object.values(S.pxd||{}),...Object.values(NH).map(h=>h.d&&h.d.length?h.d[h.d.length-1][0]:null),...Object.values(PWH||{}).map(a=>a&&a.length?a[a.length-1][0]:null)].filter(d=>d&&d<=today()).sort();return ds.length?ds[ds.length-1]:today()};
const dayAdd=(s,n)=>new Date(dnum(s)*864e5+n*864e5).toISOString().slice(0,10);
function perfStart(k,end,first){const m={'1M':1,'3M':3,'6M':6,'1Y':12,'2Y':24,'3Y':36,'4Y':48,'5Y':60,'6Y':72}[k];if(k==='1D')return dayAdd(end,-1);if(k==='1W')return dayAdd(end,-7);if(m)return addMD(end,-m);if(k==='YTD')return(+end.slice(0,4)-1)+'-12-31';if(k==='All')return first;return k}
const navCovers=(n,d)=>{const a=NH[n]&&NH[n].d;if(!a||!a.length)return false;let last='';for(const r of a){if(r[0]>d)break;last=r[0]}return !!last&&dnum(d)-dnum(last)<=7};
function perfCalc(C,start,end,ser=pxSeries(C)){return financialFeatures.performance({S,ser,PWH,pxAt,navCovers,dnum},start,end)}
const sg=v=>(v>=0?'+':'−')+cr(Math.abs(v));
function sharedDailySession(C){
 if(!C.open.length)return null;
 const latest=C.open.map(h=>h.valuation?.date).filter(Boolean).sort().at(-1);
 if(!latest||dnum(today())-dnum(latest)>7)return null;
 for(let offset=0;offset<=7&&dnum(today())-dnum(latest)+offset<=7;offset++){
  const end=dayAdd(latest,-offset);
  const weekday=new Date(end+'T00:00:00Z').getUTCDay();
  if(weekday===0||weekday===6)continue;
  const start=dayAdd(end,weekday===1?-3:-1);
  const result=financialFeatures.performance({
   S,ser:{},PWH,navCovers,dnum,pxAt:(series,name,date)=>pxAt(series,name,date,true,0),
  },start,end);
  if(!result.hist&&result.rows.length)return {...result,est:false,sharedSession:true};
 }
 return null;
}
function authoritativeDaily(C){
 const daily=dailyHoldingAggregate(C.open),rows=[];let moneyIn=0,moneyOut=0;
 for(const {h,c} of daily.changes){
 moneyIn+=c.moneyIn;moneyOut+=c.moneyOut;
 const v1=Number.isFinite(c.v1)?c.v1:h.units*h.price;rows.push({n:h.name,type:h.type,start:c.since,end:c.end,v0:c.opening,v1,cf:c.net,gain:c.abs,den:c.capital});}
 const complete=rows.length>0&&daily.count===daily.total;
 const weekday=new Date(daily.end+'T00:00:00Z').getUTCDay();
 const validClose=complete&&daily.end>=dayAdd(today(),-7)&&rows.every(r=>
  r.end===daily.end&&r.start>=dayAdd(daily.end,weekday===1?-3:weekday===0?-2:-1));
 const closedInWindow=validClose&&C.all?.some(h=>h.units<=1e-9&&h.flows.some(([date])=>date>daily.start&&date<=daily.end));
 const observed=validClose&&!closedInWindow;
 if(!observed){
  const shared=sharedDailySession(C);
  if(shared){
   const latest=C.open.map(h=>h.valuation?.date).filter(Boolean).sort().at(-1);
   if(shared.end<latest){
    const provisional=perfCalc(C,dayAdd(latest,-1),latest);
    if(!provisional.hist&&provisional.rows.length)return {...provisional,est:true,provisional:true};
   }
   return {...shared,staleSession:shared.end<latest,latestHoldingDate:latest};
  }
 }
 if(!complete)return {hist:true,mixed:rows.length>0,start:dayAdd(perfEnd(),-1),end:perfEnd(),rows:[],reason:'Daily return requires complete price history'};
 const sum=k=>rows.reduce((a,r)=>a+r[k],0),v0=sum('v0'),v1=sum('v1'),cf=sum('cf'),vch=v1-v0;
 return {hist:false,mixed:!observed,partial:daily.count!==daily.total,start:rows.map(r=>r.start).sort()[0],end:rows.map(r=>r.end).sort().at(-1),v0,v1,cf,gain:daily.gain,pct:daily.capital>0?daily.gain/daily.capital*100:null,vch,vpct:v0>0?vch/v0*100:null,rows,est:!observed,previousDatesDiffer:observed&&new Set(rows.map(r=>r.start)).size>1,moneyIn,moneyOut};
}
function calendarDayPerformance(C,start,end,ser,standalone=false){
 if(standalone&&end===perfEnd()&&start===dayAdd(end,-1)){const daily=authoritativeDaily(C);if(!daily.hist&&!daily.mixed&&end===daily.end)return {...daily,latestHoldingIntervals:true};}
 return perfCalc(C,start,end,ser);
}
function perfGet(C,k,ser){const end=perfEnd(),first=S.tx.reduce((a,t)=>t.date<=today()&&t.date<a?t.date:a,'9999-12-31'),start=k==='custom'?pf.from:perfStart(k,end,first);if(k==='custom'&&(!start||start<first))return null;if(k==='All'){if(first==='9999-12-31')return null;const asOf=today();return {start:first,end:asOf,v0:0,v1:C.tv,cf:C.netInvested,gain:C.lifetimeGain,pct:C.xirr,vch:C.tv,vpct:null,rows:(C.all||[]).map(h=>{const moneyIn=h.flows.reduce((s,f)=>s+Math.max(0,-f[1]),0),moneyOut=h.flows.reduce((s,f)=>s+Math.max(0,f[1]),0),cf=moneyIn-moneyOut,realized=h.sales.reduce((s,t)=>s+t.proceeds-t.cost,0);return {n:h.name,type:h.type,v0:0,v1:h.value,cf,gain:h.value-cf,lifetime:true,realized,unrealized:h.pl,moneyIn,moneyOut,xirr:h.xirr,closed:h.units<=1e-9};}),hist:C.ledgerValid===false,est:C.open.some(h=>h.valuation?.estimated||h.valuation?.status==='stale'),lifetime:true,realized:C.realized,unrealized:C.pl,difference:C.reconciliationDifference}}if(first==='9999-12-31'||end<first)return null;if(k==='1D')return authoritativeDaily(C);if(start>=end)return null;const r=perfCalc(C,start,end,ser);if(!r.hist&&r.v0<=0&&k!=='All'&&r.cf===0&&!r.rows.length)return null;return r}
document.addEventListener('click',e=>{const el=e.target.closest('[data-pp],[data-pm],[data-a=navhgo]');if(!el)return;const d=el.dataset;if(d.pp){pf.sel=d.pp;updatePerfUi()}else if(d.pm){pf.mode=d.pm;updatePerfUi()}else{NHFAIL=0;navhLoad()}});
document.addEventListener('change',e=>{if(e.target.dataset.pf==='from'){pf.from=e.target.value;pf.sel=pf.from?'custom':'1M';updatePerfUi()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
document.addEventListener('change',e=>{const t=e.target;if(t.files&&t.files[0]){if(t.dataset.indiaBm)indiaImport('benchmark',t.dataset.indiaBm,t.files[0]);else if(t.dataset.indiaStock){const box=t.closest('label');indiaImport('stock',t.dataset.indiaStock,t.files[0],box?.querySelector('[data-stock-basis]')?.value,box?.querySelector('[data-stock-cutoff]')?.value);t.value=''}}});

function calendarCashFlows(p,short){
 if(!p)return '';
 return [[p.moneyIn,'↓','#1769b0','Invested'],[p.moneyOut,'↑','#b65b12','Withdrawn']].filter(([v])=>Number.isFinite(v)&&v>0).map(([v,arrow,color,label])=>'<small title="'+label+' '+cr(v)+'" style="font-size:10px;line-height:1.15;white-space:nowrap;color:'+color+';font-weight:600">'+arrow+short(v).replace(/^\+/,'')+'</small>').join('');
}
let dailyView='calendar';
let dailyGraphType='line';
function performanceToggle(attr,left,right,active,leftLabel,rightLabel,extra=''){
 const on=active===right;
 return '<div class="performance-toggle '+extra+'" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:4px 0;font-size:12px;min-height:44px"><span style="font-weight:600">'+(attr==='data-pm'?'Metric':extra?'Chart type':'View')+'</span><div style="display:flex;align-items:center;gap:7px"><span style="font-weight:'+(on?'400':'650')+'">'+leftLabel+'</span><button type="button" role="switch" aria-label="'+rightLabel+' view" aria-checked="'+on+'" '+attr+'="'+(on?left:right)+'" style="position:relative;flex:none;width:44px;height:44px;min-height:44px;margin:0;padding:0;border:0;background:transparent;box-shadow:none"><span style="position:absolute;top:9px;left:0;width:44px;height:26px;border-radius:20px;background:'+(on?'var(--c1,#24543d)':'var(--line)')+';pointer-events:none"><span style="position:absolute;top:3px;left:'+(on?21:3)+'px;width:20px;height:20px;border-radius:50%;background:white;box-shadow:0 1px 3px #0003"></span></span></button><span style="font-weight:'+(on?'650':'400')+'">'+rightLabel+'</span></div></div>';
}
function dailyViewToggle(){return performanceToggle('data-daily-view','calendar','graph',dailyView,'Calendar','Graph')}
let graphWindow=null,graphContext=null;
function graphPeriodDays(C,r,gain,ser,key){
 const id=r.start+'|'+r.end+'|'+gain+'|'+key;
 if(graphWindow?.id!==id)graphWindow={id,start:r.start,end:r.end};
 graphContext={r,key};
 r={...r,start:graphWindow.start,end:graphWindow.end};
 const days=[],total=Math.round((Date.parse(r.end)-Date.parse(r.start))/86400000),stride=Math.max(1,Math.ceil(total/90));
 for(let start=r.start;start<r.end;){const next=dayAdd(start,stride),end=next>r.end?r.end:next,p=calendarDayPerformance(C,start,end,ser,r.end===dayAdd(r.start,1));days.push({start,end,i:end.slice(5),p,[key]:p.hist?null:gain?p.gain:p.vch});start=end;}
 return days;
}
function dailyBars(days,key,attrs,selected){
 const toggle='<p class="mut" style="font-size:11px">'+(days.some(x=>x.start&&dayAdd(x.start,1)!==x.end)?'Grouped interval changes · tap for interval end date':'Daily changes')+'</p>'+performanceToggle('data-daily-graph','line','bar',dailyGraphType,'Line chart','Bar chart','daily-chart-selector');
 const valid=days.filter(x=>Number.isFinite(x[key]));return '<div style="display:flex;justify-content:flex-end;gap:5px;margin:4px 0">'+[['prev','‹'],['in','＋'],['out','−'],['next','›'],['reset','Reset']].map(([a,t])=>'<button type="button" data-graph-zoom="'+a+'" aria-label="'+({prev:'Pan earlier',next:'Pan later',in:'Zoom in',out:'Zoom out',reset:'Reset zoom'}[a])+'" style="width:auto;min-width:36px;min-height:36px;margin:0;padding:4px 8px;font-size:12px;border:1px solid var(--line);background:transparent;color:inherit;box-shadow:none">'+t+'</button>').join('')+'</div><p class="mut" style="font-size:11px">'+valid.length+' / '+days.length+' intervals available'+(valid.length<days.length?' · Missing historical prices are not plotted':'')+'</p><p class="mut" style="font-size:11px">'+(days.length?fd(days[0].start||days[0].end)+' – '+fd(days.at(-1).end):'No data')+'</p>'+toggle+(dailyGraphType==='line'?dailyLine(days,key,attrs,selected):dailyBarPlot(days,key,attrs,selected));
}
function graphAxisDates(days){
 const n=days.length;if(!n)return '';const multiYear=(Date.parse(days.at(-1).end)-Date.parse(days[0].start||days[0].end))/86400000>365;
 const indexes=[...new Set(Array.from({length:Math.min(5,n)},(_,i)=>Math.round(i*(n-1)/Math.max(1,Math.min(5,n)-1))))];
 return '<div style="position:absolute;left:12.5%;right:0;bottom:0;height:20px;display:flex;justify-content:space-between;align-items:center;gap:2px">'+indexes.map(i=>'<span style="font-size:10px;white-space:nowrap;line-height:1.2">'+new Date(days[i].end+'T00:00:00Z').toLocaleDateString('en-GB',{...(multiYear?{month:'short',year:'2-digit'}:{day:'numeric',month:'short'}),timeZone:'UTC'})+'</span>').join('')+'</div>';
}
function dailyLine(days,key,attrs,selected){
 const vals=days.map(x=>x[key]).filter(Number.isFinite),lo=Math.min(0,...vals),hi=Math.max(0,...vals),span=hi-lo||1,w=320,step=(w-40)/Math.max(1,days.length),y=v=>12+(hi-v)/span*112;
 let path='',prev=false;
 days.forEach((x,i)=>{const v=x[key];if(!Number.isFinite(v)){prev=false;return}path+=(prev?' L':' M')+(40+(i+.5)*step)+' '+y(v);prev=true});
 return '<div data-graph-gesture style="touch-action:pan-y;overflow:hidden"><div style="position:relative;width:100%;height:166px"><svg aria-hidden="true" viewBox="0 0 320 140" preserveAspectRatio="none" width="100%" height="140" style="position:absolute;inset:0;pointer-events:none">'+[hi,lo,0].filter((v,i,a)=>a.indexOf(v)===i).map(v=>'<line x1="40" x2="320" y1="'+y(v)+'" y2="'+y(v)+'" stroke="currentColor" opacity="'+(v===0?.3:.1)+'"/><text x="36" y="'+(y(v)+3)+'" text-anchor="end" font-size="9" fill="currentColor" opacity=".65">'+(document.documentElement.dataset.privacy&&document.documentElement.dataset.privacy!=='visible'?'•••':sg(v))+'</text>').join('')+'<path d="'+path+'" fill="none" stroke="#16a36a" stroke-width="2" stroke-linejoin="round"/>'+days.map((x,i)=>Number.isFinite(x[key])?'<circle cx="'+(40+(i+.5)*step)+'" cy="'+y(x[key])+'" r="2.5" fill="'+(x[key]<0?'#dc4545':'#16a36a')+'"/>':'').join('')+'</svg><div style="position:absolute;inset:0 0 26px 12.5%;display:flex">'+days.map((x,i)=>'<button type="button" '+(x.out?'disabled':attrs(x))+' aria-label="'+fd(x.end)+' '+(Number.isFinite(x[key])?sg(x[key]):'Unavailable')+'" aria-pressed="'+(selected===x.end)+'" style="flex:1;min-width:0;width:auto;margin:0;padding:0 0 4px;border:0;background:transparent;color:inherit;box-shadow:none;display:flex;align-items:flex-end;justify-content:center"></button>').join('')+'</div>'+graphAxisDates(days)+'</div></div><p class="mut" style="font-size:11px">Swipe to pan when zoomed · tap for details</p>';
}
function dailyBarPlot(days,key,attrs,selected){
 const vals=days.map(x=>x[key]).filter(Number.isFinite),lo=Math.min(0,...vals),hi=Math.max(0,...vals),span=hi-lo||1,step=280/Math.max(1,days.length),y=v=>12+(hi-v)/span*112,zero=y(0);
 const ticks=[hi,lo,0].filter((v,i,a)=>a.indexOf(v)===i);
 return '<div data-daily-bars data-graph-gesture style="touch-action:pan-y;overflow:hidden;position:relative;width:100%;height:166px"><svg aria-hidden="true" viewBox="0 0 320 140" preserveAspectRatio="none" width="100%" height="140" style="position:absolute;inset:0;pointer-events:none">'+ticks.map(v=>'<line x1="40" x2="320" y1="'+y(v)+'" y2="'+y(v)+'" stroke="currentColor" opacity="'+(v===0?.3:.1)+'"/><text x="36" y="'+(y(v)+3)+'" text-anchor="end" font-size="9" fill="currentColor" opacity=".65">'+sg(v)+'</text>').join('')+days.map((x,i)=>{const v=x[key];if(!Number.isFinite(v))return '';return '<rect x="'+(40+i*step+step*.18)+'" y="'+Math.min(zero,y(v))+'" width="'+(step*.64)+'" height="'+Math.max(1,Math.abs(zero-y(v)))+'" rx="1" fill="'+(v<0?'#dc4545':v>0?'#16a36a':'#888')+'"/>'}).join('')+'</svg><div style="position:absolute;inset:0 0 26px 12.5%;display:flex">'+days.map((x,i)=>'<button type="button" '+(x.out?'disabled':attrs(x))+' aria-label="'+fd(x.end)+' '+(Number.isFinite(x[key])?sg(x[key]):'Unavailable')+'" aria-pressed="'+(selected===x.end)+'" style="flex:1;min-width:0;width:auto;margin:0;padding:0 0 4px;border:0;background:transparent;color:inherit;box-shadow:none;display:flex;align-items:flex-end;justify-content:center"></button>').join('')+'</div>'+graphAxisDates(days)+'</div><p class="mut" style="font-size:11px">Swipe to pan when zoomed · tap for details</p>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-daily-view],[data-daily-graph],[data-graph-zoom]');if(!b)return;
 if(b.dataset.graphZoom){
  if(!graphWindow||!graphContext)return;
  const {r}=graphContext,span=Math.round((Date.parse(graphWindow.end)-Date.parse(graphWindow.start))/86400000),total=Math.round((Date.parse(r.end)-Date.parse(r.start))/86400000),offset=Math.round((Date.parse(graphWindow.start)-Date.parse(r.start))/86400000),action=b.dataset.graphZoom;
  let size=span,pos=offset;
  if(action==='in'){size=Math.max(1,Math.ceil(span/2));pos=offset+Math.floor((span-size)/2)}
  if(action==='out'){size=Math.min(total,span*2);pos=offset-Math.floor((size-span)/2)}
  if(action==='prev')pos-=Math.max(1,Math.floor(span/2));
  if(action==='next')pos+=Math.max(1,Math.floor(span/2));
  if(action==='reset'){size=total;pos=0}
  pos=Math.max(0,Math.min(total-size,pos));graphWindow.start=dayAdd(r.start,pos);graphWindow.end=dayAdd(r.start,pos+size);
 }else if(b.dataset.dailyGraph)dailyGraphType=b.dataset.dailyGraph;else dailyView=b.dataset.dailyView;
 const ctx=performanceDialogContext,d=document.getElementById('performance-breakdown-dialog');
 if(d?.open&&ctx){d.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(ctx.C,ctx.r,ctx.gain);return}
 const section=b.closest('[data-overview-calendar]'),C=calc(),k=section?.dataset.period,r=perfGet(C,k);
 if(section&&r&&!r.hist&&!r.mixed)section.outerHTML=overviewGainCalendar(C,r,k,pf.mode==='gain',pxSeries(C),section.dataset.month);
});
let graphPinch=null,graphSuppressClick=0;
function graphTouchDistance(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
document.addEventListener('touchstart',e=>{
 const el=e.target.closest('[data-graph-gesture]');
 if(!el||e.touches.length!==2||!graphWindow||!graphContext)return;
 const rect=el.getBoundingClientRect(),dist=graphTouchDistance(e.touches);
 if(dist<1)return;
 graphPinch={el,svg:el.querySelector('svg'),frame:0,dist,ratio:1,anchor:Math.max(0,Math.min(1,((e.touches[0].clientX+e.touches[1].clientX)/2-rect.left-rect.width*.125)/(rect.width*.875))),window:{...graphWindow},r:graphContext.r};
 if(e.cancelable)e.preventDefault();
},{passive:false});
document.addEventListener('touchmove',e=>{
 if(!graphPinch||e.touches.length!==2)return;
 if(e.cancelable)e.preventDefault();
 const p=graphPinch;p.ratio=graphTouchDistance(e.touches)/p.dist;
 if(!p.frame)p.frame=requestAnimationFrame(()=>{p.frame=0;if(graphPinch!==p||!p.svg)return;p.svg.style.transformOrigin=(12.5+p.anchor*87.5)+'% 50%';p.svg.style.transform='scaleX('+Math.max(.5,Math.min(4,p.ratio))+')';});
},{passive:false});
document.addEventListener('touchend',e=>{
 if(!graphPinch||e.touches.length>=2)return;
 const p=graphPinch;graphPinch=null;if(p.frame)cancelAnimationFrame(p.frame);if(p.svg)p.svg.style.transform='';graphSuppressClick=Date.now()+450;
 if(e.cancelable)e.preventDefault();
 if(Math.abs(p.ratio-1)<.05||graphWindow?.id!==p.window.id)return;
 const span=Math.round((Date.parse(p.window.end)-Date.parse(p.window.start))/86400000),total=Math.round((Date.parse(p.r.end)-Date.parse(p.r.start))/86400000),offset=Math.round((Date.parse(p.window.start)-Date.parse(p.r.start))/86400000);
 const size=Math.max(1,Math.min(total,Math.round(span/Math.max(.1,p.ratio)))),pos=Math.max(0,Math.min(total-size,Math.round(offset+(span-size)*p.anchor)));
 graphWindow.start=dayAdd(p.r.start,pos);graphWindow.end=dayAdd(p.r.start,pos+size);
 const root=p.el.closest('[data-overview-calendar]')||p.el.closest('[data-perf-dialog-content]');
 const refresh=root?.querySelector('[data-graph-zoom]');if(refresh){const old=refresh.dataset.graphZoom;refresh.dataset.graphZoom='refresh';refresh.dispatchEvent(new MouseEvent('click',{bubbles:true}));refresh.dataset.graphZoom=old;}
},{passive:false});
document.addEventListener('touchcancel',()=>{const p=graphPinch;graphPinch=null;if(p?.frame)cancelAnimationFrame(p.frame);if(p?.svg)p.svg.style.transform=''},{passive:true});
document.addEventListener('click',e=>{if(e.isTrusted&&Date.now()<graphSuppressClick&&e.target.closest('[data-graph-gesture]')){e.preventDefault();e.stopImmediatePropagation()}},true);
let graphDrag=null;
function clearGraphDrag(){const p=graphDrag;graphDrag=null;if(p?.frame)cancelAnimationFrame(p.frame);if(p?.svg)p.svg.style.transform='';return p}
document.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){clearGraphDrag();return}
 const el=e.target.closest('[data-graph-gesture]');
 if(!el||!graphWindow||!graphContext||graphPinch)return;
 const r=graphContext.r,span=(Date.parse(graphWindow.end)-Date.parse(graphWindow.start))/86400000,total=(Date.parse(r.end)-Date.parse(r.start))/86400000;
 if(span>=total)return;
 graphDrag={el,svg:el.querySelector('svg'),x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,frame:0,active:false,width:el.getBoundingClientRect().width*.875,span,total,r,window:{...graphWindow}};
},{passive:true});
document.addEventListener('touchmove',e=>{
 const p=graphDrag;if(!p||graphPinch||e.touches.length!==1)return;
 const dx=e.touches[0].clientX-p.x,dy=e.touches[0].clientY-p.y;
 if(!p.active){if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)){clearGraphDrag();return}if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.3)return;p.active=true}
 if(e.cancelable)e.preventDefault();
 const offset=(Date.parse(p.window.start)-Date.parse(p.r.start))/86400000;
 p.dx=Math.max(-(p.total-p.span-offset)*p.width/p.span,Math.min(offset*p.width/p.span,dx));
 if(!p.frame)p.frame=requestAnimationFrame(()=>{p.frame=0;if(graphDrag===p&&p.svg)p.svg.style.transform='translateX('+p.dx+'px)'});
},{passive:false});
document.addEventListener('touchend',e=>{
 const p=clearGraphDrag();if(!p?.active)return;
 graphSuppressClick=Date.now()+450;if(e.cancelable)e.preventDefault();
 if(graphWindow?.id!==p.window.id)return;
 const offset=(Date.parse(p.window.start)-Date.parse(p.r.start))/86400000,pos=Math.max(0,Math.min(p.total-p.span,Math.round(offset-p.dx/p.width*p.span)));
 if(pos===offset)return;
 graphWindow.start=dayAdd(p.r.start,pos);graphWindow.end=dayAdd(p.r.start,pos+p.span);
 const root=p.el.closest('[data-overview-calendar]')||p.el.closest('[data-perf-dialog-content]'),refresh=root?.querySelector('[data-graph-zoom]');
 if(refresh){const old=refresh.dataset.graphZoom;refresh.dataset.graphZoom='refresh';refresh.dispatchEvent(new MouseEvent('click',{bubbles:true}));refresh.dataset.graphZoom=old}
},{passive:false});
document.addEventListener('touchcancel',clearGraphDrag,{passive:true});
let calendarPlayback=null;
let calendarResume=null;
function stopCalendarPlayback(resume=false){if(calendarPlayback){calendarResume=resume?{dir:calendarPlayback.dir,root:calendarPlayback.root}:null;clearInterval(calendarPlayback.timer);calendarPlayback=null;}document.querySelectorAll('[data-calendar-play]').forEach(b=>{const dir=Number(b.dataset.calendarPlay);b.textContent=dir===1?'▶':'◀';b.setAttribute('aria-label',dir===1?'Play forwards from selected month':'Play backwards from selected month');b.setAttribute('aria-pressed','false');});}
function calendarPlayButton(dir){const active=calendarPlayback?.dir===dir;return '<button type="button" class="btn ghost" data-calendar-play="'+dir+'" aria-label="'+(active?'Pause playback':dir===1?'Play forwards from selected month':'Play backwards from selected month')+'" aria-pressed="'+active+'" style="width:34px;min-height:34px;margin:0;padding:0;border-radius:50%;background:var(--acc);color:white;border:0;flex-shrink:0">'+(active?'Ⅱ':dir===1?'▶':'◀')+'</button>';}
function overviewGainCalendar(C,r,k,gain,ser,requestedMonth){
 const month=requestedMonth||r.end.slice(0,7),date=new Date(month+'-01T00:00:00Z'),y=date.getUTCFullYear(),m=date.getUTCMonth(),count=new Date(Date.UTC(y,m+1,0)).getUTCDate(),days=[];
 const shift=n=>new Date(Date.UTC(y,m+n,1)).toISOString().slice(0,7);
 for(let i=1;i<=count;i++){const end=month+'-'+String(i).padStart(2,'0'),out=end<=r.start||end>r.end,p=out?null:calendarDayPerformance(C,dayAdd(end,-1),end,ser,r.end===dayAdd(r.start,1)),v=p&&!p.hist?(gain?p.gain:p.vch):null;days.push({i,end,out,p,v,baseline:end===r.start});}
 const max=Math.max(1,...days.map(x=>Math.abs(x.v||0))),short=v=>(v<0?'−':v>0?'+':'')+(Math.abs(v)>=100000?(Math.abs(v)/100000).toFixed(1)+'L':Math.abs(v)>=1000?(Math.abs(v)/1000).toFixed(Math.abs(v)>=10000?0:1)+'k':Math.round(Math.abs(v)));
 return '<section data-overview-calendar data-period="'+k+'" data-month="'+month+'" style="margin:16px 0">'+dailyViewToggle()+'<div style="display:'+(dailyView==='graph'?'none':'flex')+';justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px"><button type="button" class="btn ghost" data-overview-month="'+shift(-1)+'" data-overview-period="'+k+'" style="width:auto;margin:0;padding:5px 10px" '+(shift(-1)<r.start.slice(0,7)?'disabled':'')+'>‹</button>'+calendarPlayButton(-1)+'<label style="position:relative;flex:1;min-width:0;text-align:center;margin:0"><strong style="font-size:15px">'+date.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})+' ▾</strong><input type="month" data-calendar-month-picker aria-label="Choose calendar month and year" min="'+r.start.slice(0,7)+'" max="'+r.end.slice(0,7)+'" value="'+month+'" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer"></label>'+calendarPlayButton(1)+'<button type="button" class="btn ghost" data-overview-month="'+shift(1)+'" data-overview-period="'+k+'" style="width:auto;margin:0;padding:5px 10px" '+(shift(1)>r.end.slice(0,7)?'disabled':'')+'>›</button></div><div class="mut" style="font-size:12px;margin-bottom:8px">'+(k==='All'&&pf.sel!=='All'?'Full history · ':'')+'Daily '+(gain?'market gain':'value change')+' · <span style="color:#16a36a">■</span> Gain <span style="color:#dc4545">■</span> Loss · <span style="color:#1769b0">↓ Invested</span> · <span style="color:#b65b12">↑ Withdrawn</span></div>'+(dailyView==='graph'?dailyBars(graphPeriodDays(C,r,gain,ser,'v'),'v',x=>'data-perf-breakdown data-perf-period="'+k+'" data-perf-selected-day="'+x.end+'"'):'<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">'+['S','M','T','W','T','F','S'].map(x=>'<small class="mut" style="text-align:center">'+x+'</small>').join('')+'<span></span>'.repeat(date.getUTCDay())+days.map(x=>{const known=Number.isFinite(x.v),alpha=known?.12+.46*Math.abs(x.v)/max:0,bg=known&&x.v!==0?'rgba('+(x.v>0?'22,163,106,':'220,69,69,')+alpha+')':known?'var(--line)':'transparent';return '<button type="button" '+(x.out?'disabled':'data-perf-breakdown data-perf-period="'+k+'" data-perf-selected-day="'+x.end+'"')+' aria-label="'+fd(x.end)+(known?' '+sg(x.v):x.baseline?' opening valuation baseline':x.out?' outside period':' unavailable')+'" style="width:100%;min-width:0;min-height:44px;min-height:68px;margin:0;padding:3px 1px;border:1px solid var(--line);border-radius:8px;background:'+bg+';color:inherit;box-shadow:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:13px;'+(x.out?'opacity:.4':'')+'">'+x.i+'<small style="font-size:10px;white-space:nowrap">'+(known?short(x.v)+(x.p.est?'≈':''):x.baseline?'Baseline':x.out?'':'—')+'</small>'+calendarCashFlows(x.p,short)+'</button>';}).join('')+'</div><p class="mut" style="font-size:11px;margin-top:8px">Tap a date for holding details · Baseline = opening valuation · Multi-day periods use consistent calendar valuations · — unavailable · ≈ estimated</p>')+'</section>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-overview-month]');if(!b||b.disabled)return;stopCalendarPlayback();const C=calc(),k=b.dataset.overviewPeriod,r=perfGet(C,k);if(!r||r.hist||r.mixed)return;b.closest('[data-overview-calendar]').outerHTML=overviewGainCalendar(C,r,k,pf.mode==='gain',pxSeries(C),b.dataset.overviewMonth);});
function overviewPerformance(C){const chartSeries=pxSeries(C);
 const periods=['1D','1W','1M','3M','6M','YTD','1Y','2Y','3Y','4Y','5Y','6Y','All'],k=pf.sel==='custom'||periods.includes(pf.sel)?pf.sel:'1M',r=perfGet(C,k),gain=pf.mode==='gain',valid=r&&!r.hist;
 const mixedDaily=k==='1D'&&valid&&r.mixed;
 const amount=valid?(gain?r.gain:r.vch):null,pct=valid?(gain?r.pct:r.vpct):null;
 const chart=valid&&!r.mixed&&!r.sharedSession&&!r.previousDatesDiffer?overviewGainCalendar(C,r,k,gain,chartSeries):valid&&r.mixed?'<p class="mut">Latest published changes · Open Breakdown for each holding’s dates.</p>':'';
 return `${performanceToggle('data-pm','gain','value',gain?'gain':'value','Market gain','Value change')}<div class="overview-periods">${periods.map(p=>`<button data-pp="${p}" aria-pressed="${p===k}" class="${p===k?'on':''}">${p}</button>`).join('')}</div><label>Custom start date<input type="date" data-pf="from" value="${k==='custom'?esc(pf.from):''}" max="${dayAdd(perfEnd(),-1)}"></label><p class="mut">${gain?'Profit or loss excluding deposits and withdrawals.':'Change in portfolio value including deposits and withdrawals.'} ${mixedDaily?'A portfolio-wide 1D change is unavailable until holdings have prices for the same session.':r?.provisional?'Provisional. Uses the last available price for holdings awaiting NAVs.':r?.staleSession?'Latest complete session ends '+fd(r.end)+'. Awaiting matching NAVs for '+fd(r.latestHoldingDate)+'.':r?.sharedSession?'Latest shared trading session ends '+fd(r.end)+'.':'Latest valuation: '+fd(r?.end||perfEnd())+'.'}</p>${valid?`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:nowrap"><p class="overview-return ${cls(amount)}" style="margin:0;flex:1;min-width:0">${mixedDaily?'Unavailable':sg(amount)} <small style="${r.lifetime&&gain?'display:block;font-size:12px;line-height:1.4;margin-top:3px':''}">${mixedDaily||pct==null?'':pc(pct)+(r.lifetime&&gain?' annualized XIRR':'')}</small></p><button type="button" data-perf-breakdown data-perf-period="${k}" aria-haspopup="dialog" style="flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;width:auto;min-width:0;min-height:36px;height:36px;margin:0;padding:0 9px;border:1px solid var(--line);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:600;white-space:nowrap;box-shadow:none"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18M3 5v14h4M3 12h4M10 12h11M10 19h11"/></svg>Breakdown<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div><p class="mut">${fd(r.start)} – ${fd(r.end||perfEnd())}${r.previousDatesDiffer?' · Previous NAV dates vary by holding':r.mixed?' · Latest NAV change per holding; dates may differ':''}${r.est?' · Estimated valuation':''}</p>${r.lifetime&&gain?`<div class='ur'><span>Unrealized gain</span><b>${sg(r.unrealized)}</b></div><div class='ur'><span>Realized gain</span><b>${sg(r.realized)}</b></div><div class='ur'><span>Reconciliation difference</span><b>${Math.abs(r.difference)<0.01?'₹0.00':sg(r.difference)}</b></div><p class='mut'>Lifetime profit is net of recorded transaction charges; excludes unrecorded dividends and taxes.</p>`:''}${chart}`:`<p role="status" class="mut">${r?.reason|| (r?.hist?'Required historical prices are missing.':'Selected period is unavailable for this portfolio.')}</p>`}`;
}

function overviewDayChange(C){
 const r=authoritativeDaily(C);
 // Mixed NAV intervals are still valid per-holding daily changes. Show their
 // aggregate, but label it clearly so it is not mistaken for one shared session.
 if(r.hist||!Number.isFinite(r.gain))return '<span>1D change · Awaiting matching prices</span>';
 const direction=r.gain>0?'up':r.gain<0?'down':'flat';
 const label=r.provisional?'Provisional 1D change':r.staleSession?'Last complete 1D change':r.mixed?'Latest available 1D change':'1D change';
 const dates=r.previousDatesDiffer?'As of '+fd(r.end)+' · Previous NAV dates vary':fd(r.start)+' – '+fd(r.end);
 return `<span class="day-change-label">${label}</span><strong class="day-change-${direction}">${holdingChangeAmount(r.gain)}${r.pct===null?'':' ('+pc(r.pct)+')'}</strong><small>${dates}${r.mixed&&!r.previousDatesDiffer?' · NAV intervals vary by holding':''}${r.provisional?' · Some NAVs pending':r.staleSession?' · Awaiting NAVs for '+fd(r.latestHoldingDate):''}</small>`;
}


function performanceReconciliation(r){
 const {v0,v1,cf,gain}=r,vch=Number.isFinite(r.vch)?r.vch:v1-v0;
 if(![v0,v1,cf,gain,vch].every(Number.isFinite))return '<p class="mut">Reconciliation unavailable</p>';
 const money=v=>v===0?'₹0':sg(v),max=Math.max(1,Math.abs(cf),Math.abs(gain),Math.abs(vch));
 const tile=(label,v,note)=>'<div style="flex:1;min-width:0;border:1px solid var(--line);border-radius:12px;padding:10px"><small class="mut">'+label+'</small><div class="'+cls(v)+'" style="font-size:19px;font-weight:700;margin:4px 0">'+money(v)+'</div><small class="mut">'+note+'</small></div>';
 const bar=(label,v,color)=>'<div style="margin:14px 0"><div style="display:flex;justify-content:space-between;gap:8px"><span>'+label+'</span><b style="color:'+color+'">'+money(v)+'</b></div><div style="position:relative;height:16px;background:var(--line);border-radius:5px;margin-top:6px"><i style="position:absolute;left:50%;height:100%;border-left:1px solid currentColor;opacity:.45"></i><i style="position:absolute;'+(v<0?'right':'left')+':50%;width:'+(Math.abs(v)/max*48)+'%;height:100%;border-radius:4px;background:'+color+'"></i></div></div>';
 return '<section style="border:1px solid var(--line);border-radius:14px;padding:12px;margin:12px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:12px"><span><b>'+cr(v0)+'</b> <small class="mut">opening</small></span><span class="mut">→</span><span style="text-align:right"><b>'+cr(v1)+'</b> <small class="mut">closing</small></span></div><div style="display:flex;gap:8px">'+tile('Market gain',gain,'Excludes money in or out.')+tile('Value change',vch,'Includes money in or out.')+'</div>'+bar('Net investments · '+(cf<0?'Money withdrawn':cf>0?'Money invested':'No net flow'),cf,'#898b80')+bar('Market gain',gain,gain<0?'#dc4545':'#16a36a')+bar('Value change',vch,'#3786d5')+'<div style="background:var(--line);border-radius:10px;padding:10px"><small>Value change = market gain + net investments</small><div style="margin-top:5px;font-weight:600">'+money(vch)+' ≈ '+money(gain)+(cf<0?' − ':' + ')+cr(Math.abs(cf))+'</div></div>'+(Math.abs(vch-gain-cf)>.01?'<p class="mut">Reconciliation difference: '+money(vch-gain-cf)+'</p>':'')+'</section>';
}
function performanceHoldingList(rows,gain,mixed=false,expanded=false){
 const metric=x=>gain?x.gain:x.v1-x.v0,rate=x=>{if(x.lifetime)return gain?x.xirr:null;const base=gain?x.den:x.v0;return Number.isFinite(base)&&base>0&&Number.isFinite(metric(x))?metric(x)/base*100:null;};
 const max=Math.max(1,...rows.map(x=>Math.abs(metric(x)||0))),money=v=>Number.isFinite(v)?Math.abs(v)<.005?'₹0':sg(v):'Unavailable';
 const short=n=>n.replace(/\s*[-–]?\s*direct\s*(?:(?:plan|growth)\s*[-–]?\s*)*growth(?:\s*option)?\s*$/i,'').replace(/\s*[-–]?\s*direct\s*plan\s*$/i,'').replace(/\s+fund$/i,'');
 const ordered=[...rows].sort((a,b)=>Math.abs(metric(b)||0)-Math.abs(metric(a)||0));
 return '<section style="border:1px solid var(--line);border-radius:16px;padding:14px 12px;margin:14px 0"><details '+(expanded?'open':'')+'><summary style="font-weight:650;padding:8px 0;cursor:pointer">Holding-wise reconciliation · '+rows.length+'</summary>'+(mixed?'<p class="mut" style="font-size:12px;margin:8px 0">Latest NAV intervals differ by holding. Tap a holding to see its dates.</p>':'')+'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:10px 0"><small class="mut">'+(gain?'Market gain':'Value change')+' contribution</small><select data-perf-holding-sort aria-label="Sort holdings" style="width:auto;max-width:50%;font-size:13px"><option value="impact">Largest impact</option><option value="gain">Highest gain</option><option value="loss">Largest loss</option><option value="return">Return %</option><option value="value">Holding value</option></select></div><div data-perf-holding-list>'+ordered.map(x=>{const a=metric(x),pct=rate(x),color=a<0?'#dc4545':'#16a36a';return '<details data-perf-holding data-impact="'+Math.abs(a||0)+'" data-gain="'+(Number.isFinite(a)?a:'')+'" data-return="'+(pct??'')+'" data-value="'+(x.v1??'')+'" style="border-top:1px solid var(--line);padding:13px 0;"><summary style="cursor:pointer;list-style:none;display:grid;grid-template-columns:minmax(0,1fr) auto 12px;gap:8px;align-items:center"><span style="min-width:0;font-size:14px;font-weight:500"><span style="display:flex;align-items:baseline;gap:4px;min-width:0;'+(x.closed?'opacity:.65;':'')+'"><span title="'+esc(x.n)+'" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(short(x.n))+'</span>'+(x.closed?'<span aria-label="Completely withdrawn" style="flex-shrink:0;white-space:nowrap;font-size:10px;font-weight:500">· Exited</span>':'')+'</span><span style="display:block;height:6px;background:var(--line);border-radius:4px;margin-top:8px"><span style="display:block;height:100%;border-radius:4px;background:'+color+';'+(x.closed?'opacity:.45;':'')+'width:'+Math.abs(a||0)/max*100+'%"></span></span></span><span style="display:flex;flex-direction:row;align-items:baseline;justify-content:flex-end;gap:3px;white-space:nowrap;'+(x.closed?'opacity:.65;':'')+'"><b class="'+(a===0?'mut':cls(a))+'">'+money(a)+'</b><small style="display:inline!important;font-size:10px;font-weight:500;white-space:nowrap;flex-shrink:0" class="'+(pct===null||pct===0?'mut':cls(pct))+'">'+(pct===null?'(—)':'('+pc(pct)+')')+'</small></span><span class="mut">›</span></summary><div style="padding-top:8px"><small class="mut">'+esc(x.n)+(x.start&&x.end?' · '+fd(x.start)+' – '+fd(x.end):'')+'</small>'+(x.lifetime?'<div class="ur"><span>Total invested</span><b>'+cr(x.moneyIn)+'</b></div><div class="ur"><span>Total withdrawn</span><b>'+cr(x.moneyOut)+'</b></div><div class="ur"><span>Realized profit/loss</span><b>'+money(x.realized)+'</b></div><div class="ur"><span>Unrealized profit/loss</span><b>'+money(x.unrealized)+'</b></div><div class="ur"><span>Annualized XIRR</span><b>'+(Number.isFinite(x.xirr)?pc(x.xirr):'Unavailable')+'</b></div>':'')+performanceReconciliation(x)+'</div></details>';}).join('')+'</div><small class="mut">Bars compare absolute contributions; percentages use '+(rows.some(x=>x.lifetime)?'annualized XIRR for lifetime market gain':gain?'cash-flow-adjusted capital':'opening value')+'.</small></details></section>';
}
document.addEventListener('change',e=>{const s=e.target.closest('[data-perf-holding-sort]');if(!s)return;const list=s.closest('section')?.querySelector('[data-perf-holding-list]');if(!list)return;const key=s.value==='loss'?'gain':s.value,read=x=>x.dataset[key]===''?null:Number(x.dataset[key]);[...list.children].sort((a,b)=>{const x=read(a),y=read(b);return x===null?y===null?0:1:y===null?-1:s.value==='loss'?x-y:y-x;}).forEach(x=>list.append(x));});
document.addEventListener('toggle',e=>{const x=e.target;if(!x.matches?.('[data-perf-holding]')||!x.open)return;for(const sibling of x.parentElement.children)if(sibling!==x&&sibling.matches('[data-perf-holding]'))sibling.open=false;},true);
function performanceBreakdown(C,r,gain,offset=0){
 const money=v=>Number.isFinite(v)?sg(v):'Unavailable',metric=x=>gain?x.gain:x.vch;
 const line=(label,v)=>'<div class="ur"><span>'+esc(label)+'</span><b>'+money(v)+'</b></div>';
 const tile=(label,value,style='')=>'<div style="flex:1;min-width:0;padding:12px;border-radius:12px;background:var(--line);'+style+'"><small>'+esc(label)+'</small><div style="font-weight:700;font-size:18px">'+value+'</div></div>';
 const rowMarkup=x=>'<div style="padding:8px 0;border-bottom:1px solid var(--line)"><strong>'+esc(x.n)+'</strong>'+line('Opening value',x.v0)+line('Closing value',x.v1)+line('Net investments',x.cf)+line('Market gain',x.gain)+line('Value change',Number.isFinite(x.v0)&&Number.isFinite(x.v1)?x.v1-x.v0:null)+'</div>';
 const k=performanceDialogContext?.k||'1M',pct=gain?r.pct:r.vpct;
 let html='<div class="overview-periods">'+['1D','1W','1M','3M','6M','1Y','2Y','3Y','4Y','5Y','6Y','All'].map(p=>'<button data-perf-switch="'+p+'" class="'+(p===k?'on':'')+'" aria-pressed="'+(p===k)+'">'+p+'</button>').join('')+'</div>';
 html+='<p class="mut">'+(gain?'Market gain':'Value change')+' · '+fd(r.start)+' – '+fd(r.end)+'</p><div class="overview-return '+cls(metric(r))+'">'+money(metric(r))+' <small>'+(Number.isFinite(pct)?pc(pct)+(r.lifetime&&gain?' XIRR':''):'')+'</small></div>';
 const view=performanceDialogContext?.view||'reconciliation';
 html+='<div role="group" aria-label="Breakdown view" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;background:var(--line);padding:3px;border-radius:11px;margin:12px 0">'+[['reconciliation','Reconciliation'],['holdings','Holdings'],['history','History']].map(([v,label])=>'<button type="button" data-perf-view="'+v+'" aria-pressed="'+(view===v)+'" style="appearance:none;width:100%;min-width:0;min-height:38px;margin:0;padding:7px 2px;border:0;border-radius:8px;font-size:12px;white-space:nowrap;color:inherit;background:'+(view===v?'var(--bg,Canvas)':'transparent')+';font-weight:'+(view===v?'650':'500')+';box-shadow:'+(view===v?'0 1px 4px #0002':'none')+'">'+label+'</button>').join('')+'</div>';
 if(view==='reconciliation')return html+performanceReconciliation(r);
 if(view==='holdings')return html+((r.rows||[]).length?performanceHoldingList(r.rows,gain,r.mixed||r.previousDatesDiffer,true):'<p class="mut">Holding-wise reconciliation is unavailable for this period.</p>');
 if(r.mixed)return html+'<p class="mut">Daily history is unavailable for these price intervals. See Holdings for individual valuation dates.</p>';
 if(r.lifetime)html+='<p class="mut">Lifetime ledger total may differ from historical daily estimates.</p>';
 const ctx=performanceDialogContext,month=ctx?.month||r.end.slice(0,7),first=month+'-01',date=new Date(first+'T00:00:00Z'),year=date.getUTCFullYear(),m=date.getUTCMonth(),count=new Date(Date.UTC(year,m+1,0)).getUTCDate(),ser=pxSeries(C),days=[];
 for(let i=1;i<=count;i++){const end=month+'-'+String(i).padStart(2,'0');if(end<=r.start||end>r.end){days.push({end,i,out:true,baseline:end===r.start});continue;}const p=calendarDayPerformance(C,dayAdd(end,-1),end,ser,r.end===dayAdd(r.start,1));days.push({end,i,p,a:p.hist?null:metric(p)});}
 const valid=days.filter(x=>Number.isFinite(x.a)),max=Math.max(1,...valid.map(x=>Math.abs(x.a))),selected=days.find(x=>x.end===ctx?.day&&!x.out)||valid.at(-1)||days.find(x=>!x.out);
 const shift=n=>new Date(Date.UTC(year,m+n,1)).toISOString().slice(0,7),short=v=>{const a=Math.abs(v);return (v<0?'−':v>0?'+':'')+(a>=100000?(a/100000).toFixed(1)+'L':a>=1000?(a/1000).toFixed(a>=10000?0:1)+'k':Math.round(a));};
 html+='<div style="display:'+(dailyView==='graph'?'none':'flex')+';align-items:center;justify-content:space-between;gap:6px;margin:16px 0 8px"><button class="btn ghost" style="width:auto;margin:0;padding:6px 10px" data-perf-month="'+shift(-1)+'" '+(shift(-1)<r.start.slice(0,7)?'disabled':'')+'>‹</button><strong>'+date.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})+'</strong><button class="btn ghost" style="width:auto;margin:0;padding:6px 10px" data-perf-month="'+shift(1)+'" '+(shift(1)>r.end.slice(0,7)?'disabled':'')+'>›</button></div><p class="mut" style="text-align:right;font-size:12px"><span style="color:#dc4545">■</span> loss &nbsp; <span style="color:#16a36a">■</span> gain · <span style="color:#1769b0">↓ Invested</span> · <span style="color:#b65b12">↑ Withdrawn</span></p>';
 html+=dailyViewToggle();if(dailyView==='graph')html+=dailyBars(graphPeriodDays(C,r,gain,ser,'a'),'a',x=>'data-perf-day="'+x.end+'"',selected?.end);else{html+='<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px">'+['S','M','T','W','T','F','S'].map(x=>'<small class="mut" style="text-align:center">'+x+'</small>').join('')+'<span></span>'.repeat(date.getUTCDay());
 for(const x of days){const a=x.a,known=Number.isFinite(a),alpha=known&&a!==0?.12+.46*Math.abs(a)/max:0,bg=known&&a!==0?'rgba('+(a>0?'22,163,106,':'220,69,69,')+alpha+')':known?'var(--line)':'transparent';html+='<button type="button" '+(x.out?'disabled':'data-perf-day="'+x.end+'"')+' aria-label="'+fd(x.end)+(known?' '+money(a):x.baseline?' opening valuation baseline':x.out?' outside period':' unavailable')+'" aria-pressed="'+(selected?.end===x.end)+'" style="width:100%;min-width:0;min-height:46px;min-height:68px;margin:0;padding:3px 1px;border:1px solid var(--line);border-radius:8px;background:'+bg+';color:inherit;box-shadow:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:13px;'+(selected?.end===x.end?'outline:2px solid currentColor;outline-offset:-2px;':'')+(x.out?'opacity:.4;':'')+'">'+x.i+'<small style="font-size:10px;white-space:nowrap">'+(known?short(a)+(x.p.est?'≈':''):x.baseline?'Baseline':x.out?'':'—')+'</small>'+calendarCashFlows(x.p,short)+'</button>';}
 html+='</div><p class="mut" style="font-size:11px">— unavailable · ≈ estimated · Baseline = opening valuation · blank outside selected period</p>';}
 if(selected){const {p,a,end}=selected,rate=p&&!p.hist?(gain?p.pct:p.vpct):null;html+='<div style="border:1px solid var(--line);border-radius:16px;margin-top:18px;padding:14px 12px;background:var(--bg,Canvas)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:18px"><strong style="font-size:17px">'+fd(end)+'</strong><b class="'+(Number.isFinite(a)?cls(a):'')+'">'+money(a)+(Number.isFinite(rate)?' <small style="font-size:13px;font-weight:500;white-space:nowrap">('+pc(rate)+')</small>':'')+'</b></div>';
 if(p&&Number.isFinite(p.moneyIn)&&Number.isFinite(p.moneyOut)&&(p.moneyIn>0||p.moneyOut>0))html+='<div class="ur"><span>Money invested</span><b style="color:#1769b0">'+cr(p.moneyIn)+'</b></div><div class="ur"><span>Money withdrawn</span><b style="color:#b65b12">'+cr(p.moneyOut)+'</b></div>'; if(p&&!p.hist){const rate=gain?p.pct:p.vpct,rows=[...p.rows].sort((a,b)=>Math.abs(gain?b.gain:b.v1-b.v0)-Math.abs(gain?a.gain:a.v1-a.v0)),con=x=>gain?x.gain:x.v1-x.v0,holdingRate=x=>{const base=gain?x.den:x.v0;return Number.isFinite(base)&&base>0&&Number.isFinite(con(x)/base*100)?con(x)/base*100:null;};html+='<div class="mut" style="font-size:12px;padding:12px 0 6px;display:grid;grid-template-columns:minmax(0,1fr) 64px 118px;gap:8px;font-variant-numeric:tabular-nums"><span>Holding</span><span style="text-align:right">Value</span><span style="text-align:right">'+(gain?'Gain':'Change')+'</span></div>';const row=x=>{const pct=holdingRate(x);return '<details><summary style="cursor:pointer;list-style:none;display:grid;grid-template-columns:minmax(0,1fr) 64px 118px;gap:8px;font-variant-numeric:tabular-nums;padding:13px 0;min-height:48px;box-sizing:border-box;align-items:center;font-size:13px;line-height:1.4;border-bottom:1px solid var(--line)"><span title="'+esc(x.n)+'" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500">'+'› '+esc(x.n.replace(/\s*[-–]?\s*direct\s*(?:(?:plan|growth)\s*[-–]?\s*)*growth(?:\s*option)?\s*$/i,"").replace(/\s*[-–]?\s*direct\s*plan\s*$/i,"").replace(/\s+fund$/i,""))+'</span><span style="text-align:right;white-space:nowrap;font-size:12px">'+cr(x.v1)+'</span><b class="'+(Math.abs(con(x))<.005?'mut':cls(con(x)))+'" style="display:flex;flex-direction:row;align-items:baseline;justify-content:flex-end;gap:3px;white-space:nowrap;font-size:12px;letter-spacing:-.2px">'+(Math.abs(con(x))<.005?'₹0':money(con(x)))+' <small style="display:inline!important;font-size:10px;font-weight:500;white-space:nowrap;flex-shrink:0" class="'+(pct===null||pct===0?'mut':cls(pct))+'">'+(pct===null?'(—)':'('+pc(pct)+')')+'</small></b></summary><div style="padding:4px 0"><small class="mut">'+esc(x.n)+(x.start&&x.end?' · '+fd(x.start)+' – '+fd(x.end):'')+'</small>'+performanceReconciliation(x)+'</div></details>';};const active=rows.filter(x=>Math.abs(con(x))>=.005),flat=rows.filter(x=>Math.abs(con(x))<.005);html+=active.map(row).join('');if(flat.length)html+='<details style="margin:12px 0"><summary class="mut" style="padding:10px 0;font-size:14px">'+flat.length+' holdings · No value movement</summary>'+flat.map(row).join('')+'</details>';html+='<p class="mut" style="margin:14px 0 2px;font-size:13px">'+(Math.abs(p.cf)<.005?'No net investments this day':'Net investments: '+money(p.cf))+'</p>';}html+='</div>';}

 return html;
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
  performanceDialogContext={C,k,r,gain,trigger:button,view:button.dataset.perfSelectedDay?'history':'reconciliation',day:button.dataset.perfSelectedDay||null,month:button.dataset.perfSelectedDay?.slice(0,7)||null};
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='performance-breakdown-dialog';dialog.setAttribute('aria-labelledby','performance-breakdown-title');
   dialog.style.cssText='position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100%;height:100dvh;max-height:none;box-sizing:border-box;border:0;background:var(--bg,Canvas);color:inherit;padding:0;overflow:auto;';
   dialog.innerHTML='<header style="position:sticky;top:0;z-index:1;isolation:isolate;background:var(--bg,Canvas);padding:calc(4px + env(safe-area-inset-top)) 12px 6px;border-bottom:1px solid var(--line)"><button type="button" class="btn ghost" data-perf-close style="width:auto;margin:0;padding:5px 10px;min-height:32px;font-size:13px;border:1.5px solid var(--line);box-shadow:none;text-shadow:none;filter:none;transform:none">‹ Back</button><h2 id="performance-breakdown-title" tabindex="-1" autofocus style="outline:none;margin:4px 0 0;font-size:13px">Performance breakdown</h2><p class="mut" data-perf-dialog-caption></p></header><main data-perf-dialog-content style="padding:12px 12px calc(16px + env(safe-area-inset-bottom))"></main>';
   dialog.addEventListener('close',()=>{performanceDialogContext?.trigger?.focus();performanceDialogContext=null;});
   document.body.append(dialog);
  }
  dialog.querySelector('[data-perf-dialog-caption]').textContent=(r.mixed?'Latest published changes':k)+' · '+(gain?'Market gain':'Value change')+' · '+fd(r.start)+' – '+fd(r.end);
  dialog.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(C,r,gain);
  dialog.showModal();dialog.scrollTop=0;if(button.dataset.perfSelectedDay)dialog.querySelector('[data-perf-day="'+button.dataset.perfSelectedDay+'"]')?.scrollIntoView({block:'center'});return;
 }
 if(!dialog?.open||!performanceDialogContext)return;
 const {C,r,gain}=performanceDialogContext;
 dialog.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(C,r,gain,Number(button.dataset.perfPage||0));dialog.scrollTop=0;
});

document.addEventListener('change',e=>{if(e.target.matches('[data-perf-hide-zero]'))document.querySelectorAll('#performance-breakdown-dialog [data-perf-zero]').forEach(x=>x.hidden=e.target.checked);});
document.addEventListener('click',e=>{const b=e.target.closest('[data-perf-switch]');if(!b||!performanceDialogContext)return;const d=document.getElementById('performance-breakdown-dialog'),ctx=performanceDialogContext,k=b.dataset.perfSwitch,r=perfGet(ctx.C,k);if(!r||r.hist){d.querySelector('[data-perf-dialog-caption]').textContent=k+' · Historical data unavailable; previous selection retained';return;}Object.assign(ctx,{k,r,month:null,day:null});d.querySelector('[data-perf-dialog-caption]').textContent=(r.mixed?'Latest published changes':k)+' · '+(ctx.gain?'Market gain':'Value change');d.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(ctx.C,r,ctx.gain);d.scrollTop=0;});

document.addEventListener('click',e=>{const b=e.target.closest('[data-perf-month],[data-perf-day]'),ctx=performanceDialogContext;if(!b||!ctx||b.disabled)return;const d=document.getElementById('performance-breakdown-dialog');if(b.dataset.perfMonth){ctx.month=b.dataset.perfMonth;ctx.day=null;}else {ctx.day=b.dataset.perfDay;ctx.month=ctx.day.slice(0,7);}d.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(ctx.C,ctx.r,ctx.gain);});

document.addEventListener('click',e=>{const b=e.target.closest('[data-perf-view]'),ctx=performanceDialogContext;if(!b||!ctx)return;ctx.view=b.dataset.perfView;const d=document.getElementById('performance-breakdown-dialog');if(d?.open)d.querySelector('[data-perf-dialog-content]').innerHTML=performanceBreakdown(ctx.C,ctx.r,ctx.gain);});

 document.addEventListener('click',e=>{const b=e.target.closest('[data-calendar-play]');if(!b||b.disabled)return;const dir=Number(b.dataset.calendarPlay);if(calendarPlayback?.dir===dir){stopCalendarPlayback(true);return;}if(calendarPlayback)stopCalendarPlayback();let root=b.closest('[data-overview-calendar]');if(!root)return;calendarResume=null;const C=calc(),r=perfGet(C,'All');if(!r||r.hist||r.mixed)return;const month=root.dataset.month;const parent=root.parentElement;const state={root,timer:null,dir};calendarPlayback=state;root.outerHTML=overviewGainCalendar(C,r,'All',pf.mode==='gain',pxSeries(C),month);state.root=parent.querySelector('[data-overview-calendar]');const nav=()=>state.root?.querySelectorAll('[data-overview-month]')[dir===1?1:0];if(!nav()||nav().disabled){stopCalendarPlayback();return;}state.timer=setInterval(()=>{if(!state.root?.isConnected||dailyView!=='calendar'||document.hidden){stopCalendarPlayback();return;}const next=nav();if(!next||next.disabled){stopCalendarPlayback();return;}const C=calc(),r=perfGet(C,'All');if(!r||r.hist||r.mixed){stopCalendarPlayback();return;}const parent=state.root.parentElement;state.root.outerHTML=overviewGainCalendar(C,r,'All',pf.mode==='gain',pxSeries(C),next.dataset.overviewMonth);state.root=parent.querySelector('[data-overview-calendar]');if(!nav()||nav().disabled)stopCalendarPlayback();},1500);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCalendarPlayback();});
 document.addEventListener('click',e=>{if(!e.target.closest('[data-calendar-play]')){calendarResume=null;if(calendarPlayback)stopCalendarPlayback();}},true);

document.addEventListener('change',e=>{const b=e.target.closest('[data-calendar-month-picker]');if(!b)return;const root=b.closest('[data-overview-calendar]'),selected=b.value;if(!root)return;stopCalendarPlayback();const C=calc(),k=root.dataset.period,r=perfGet(C,k),month=selected||r?.end?.slice(0,7);if(!r||r.hist||r.mixed||!/^\d{4}-\d{2}$/.test(month||'')||month<r.start.slice(0,7)||month>r.end.slice(0,7)){b.value=root.dataset.month;return;}root.outerHTML=overviewGainCalendar(C,r,k,pf.mode==='gain',pxSeries(C),month);});
