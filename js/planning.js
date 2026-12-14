function realMoney(value,inflation,years){const factor=Math.pow(1+inflation/100,years);return Number.isFinite(value)&&Number.isFinite(inflation)&&Number.isFinite(years)&&years>=0&&Number.isFinite(factor)&&factor>0?cr(value/factor):'N/A'}
function realNote(value,inflation,years){return `<small class='mut' style='display:block;font-size:11px;font-weight:400;line-height:1.4'>${realMoney(value,inflation,years)} in today’s money</small>`}
const goalFields=[['target','Target in today’s rupees',1000000],['saved','Savings earmarked today',0],['monthly','Monthly contribution',0],['years','Years remaining',5],['rate','Expected annual return (%)',8],['inflation','Annual inflation (%)',6]];
function readGoals(){return withLegacyGoals(localStorage,S).goals||[]}
function goalPlanner(kind){return `<div class='card pad'><p id='goalStatus' role='status' class='mut'></p>${kind==='goal-create'?`<p class='mut'>Allocate savings and contributions separately to each goal. Assumptions are illustrative, before taxes and fees.</p><label>Goal name<input id='goalName' maxlength='100' placeholder='Home, education, retirement'></label>${goalFields.map(([k,l,v])=>`<label>${l}<input id='goal-${k}' type='number' step='any' value='${v}'></label>`).join('')}<button type='button' class='btn' id='goalAdd'>Save new goal</button>`:`<p class='mut'>Enter total assets available for these goals and the total monthly budget. Exclude emergency reserves and other commitments.</p><label>Available assets (₹)<input id='goalAvailable' type='number' min='0' value='0'></label><label>Monthly budget (₹)<input id='goalBudget' type='number' min='0' value='0'></label><button type='button' class='btn' id='goalFundingRun'>Check combined funding</button><div id='goalFundingResult' role='status'></div>`}</div>`}
document.addEventListener('click',async e=>{
 const edit=e.target.closest('[data-goal-edit]'),add=e.target.closest('#goalAdd'),del=e.target.closest('[data-goal-delete]');
 if(!edit&&!add&&!del)return;
 const status=document.getElementById('goalStatus');
 try{
  const goals=[...readGoals()];
  if(edit){
   const index=Number(edit.dataset.goalEdit),goal=goals[index];
   if(!goal)throw Error('Goal unavailable. Reopen Planning.');
   navigatePortfolio('goal-create');
   document.getElementById('ttl').textContent='Edit goal';
   const saveButton=document.getElementById('goalAdd');
   saveButton.dataset.index=String(index);
   saveButton.textContent='Save changes';
   const name=document.getElementById('goalName');
   name.value=goal.name??'';
   for(const [key] of goalFields)document.getElementById('goal-'+key).value=goal[key]??'';
   name.focus();
   return;
  }
  if(del){
   if(!confirm('Delete this financial goal?'))return;
   goals.splice(Number(del.dataset.goalDelete),1);
  }else{
   const index=add.dataset.index===undefined?goals.length:Number(add.dataset.index);
   const name=document.getElementById('goalName').value.trim();
   const g={...(goals[index]??{id:crypto.randomUUID()}),name};
   for(const [k] of goalFields){
    const v=document.getElementById('goal-'+k).value;
    g[k]=v.trim()===''?NaN:Number(v);
   }
   const {goalProjection}=await import('./engines/goals.mjs');
   if(!add.isConnected)return;
   if(!name||!goalProjection(g))throw Error('Enter a valid name and assumptions. Use 1 month–50 years, return −50% to 40%, inflation 0–30%, positive target and non-negative savings.');
   goals[index]=g;
  }
  const candidate={...S,goals};
  persistPortfolio(localStorage,candidate);
  S=candidate;
  if(add)navigatePortfolio('planning');
  else await updatePlanningDashboard();
 }catch(err){if(status)status.textContent=err.message||'Unable to save goal.';else alert(err.message||'Unable to save goal.')}
});
const SL=[['sip','Monthly SIP',0,200000,500],['step','Raise SIP every year by',0,25,1],['yrs','Years',1,40,1],['ret','Expected return a year',4,20,.5],['inf','Inflation a year',0,10,.5]],UL={sip:'',step:'%',yrs:' years',ret:'%',inf:'%'};
const lv=k=>k==='sip'?inr(pl[k]):pl[k]+UL[k],pcs=el=>(el.value-el.min)/(el.max-el.min)*100+'%';
function rangeFill(){document.querySelectorAll('input[type=range]').forEach(r=>r.style.setProperty('--p',pcs(r)))}
function proj(r,C){return financialFeatures.projection(r,C,pl)}
function lineChart(lines,xmax,ymax,main,xl,ymin,options={}){ymin=ymin||0;const W=320,H=172,L=56,R=8,T=10,B=26,X=x=>L+x/xmax*(W-L-R),Y=v=>T+(1-(Math.min(Math.max(v,ymin),ymax)-ymin)/(ymax-ymin))*(H-T-B),id='g'+Math.floor(Math.random()*1e9);
const grid=[0,.25,.5,.75,1].map(f=>{const y=T+(1-f)*(H-T-B),v=ymin+(ymax-ymin)*f;return `<line x1='${L}' x2='${W-R}' y1='${y.toFixed(1)}' y2='${y.toFixed(1)}' class='gr'></line><text x='${L-5}' y='${(y+3).toFixed(1)}' text-anchor='end'>${options.format?options.format(v):f===0&&ymin===0?'0':cr(v)}</text>`}).join('');
// Break the path and its shaded area at unavailable historical valuations.
const paths=(points,fill=false)=>{
 let path='',start=null,last=null;
 const close=()=>{
  if(fill&&start!==null)path+='L'+last+' '+Y(ymin).toFixed(1)+'L'+start+' '+Y(ymin).toFixed(1)+'Z';
  start=null;
 };
 for(const [x,v] of points){
  if(!Number.isFinite(v)){close();continue}
  last=X(x).toFixed(1);
  path+=(start===null?'M':'L')+last+' '+Y(v).toFixed(1);
  start??=last;
 }
 close();
 return path;
},m=lines[main];
return `<svg viewBox='0 0 ${W} ${H}' role='img' aria-label='Chart'><defs><linearGradient id='${id}' x1='0' y1='0' x2='0' y2='1'><stop offset='0' style='stop-color:${m.color};stop-opacity:.3'></stop><stop offset='1' style='stop-color:${m.color};stop-opacity:0'></stop></linearGradient></defs>${grid}${options.fill===false?'':`<path d='${paths(m.pts,true)}' fill='url(#${id})'></path>`}${lines.map(l=>`<path d='${paths(l.pts)}' fill='none' stroke='${l.color}' stroke-width='${l.w||2}' ${l.dash?`stroke-dasharray='4 4'`:''} stroke-linecap='round' stroke-linejoin='round'></path>`).join('')}<line id='fmk' x1='-10' x2='-10' y1='${T}' y2='${H-B}' class='mk'></line><text x='${L}' y='${H-8}'>${xl[0]}</text><text x='${W-R}' y='${H-8}' text-anchor='end'>${xl[1]}</text></svg>`}
function planRes(C){const n=pl.yrs,sc=[pl.ret-3,pl.ret,pl.ret+3].map(r=>proj(r,C)),ex=sc[1][n],real=ex[1]/Math.pow(1+pl.inf/100,n),mx=sc[2][n][1]*1.04,
lines=[{pts:sc[2].map(p=>[p[0],p[1]]),color:'var(--gain)'},{pts:sc[0].map(p=>[p[0],p[1]]),color:'var(--loss)'},{pts:sc[1].map(p=>[p[0],p[2]]),color:'var(--mut)',dash:1,w:1.5},{pts:sc[1].map(p=>[p[0],p[1]]),color:'var(--acc)',w:3}];
return `<section class='hero'><span class='lab'>Projected value in ${n} year${n>1?'s':''}</span><h1>${cr(ex[1])}</h1><p class='sub'>at ${pl.ret}% a year, from ${cr(C.tv)} today plus your SIP</p><div class='kp two'><div><small>You put in</small><strong>${cr(ex[2])}</strong></div><div><small>In today’s money</small><strong>${cr(real)}</strong></div></div></section>
<div class='card pad gap'>${lineChart(lines,n,mx,3,['Today',n+' years'])}<div class='key'><span><i style='background:var(--acc)'></i>Expected</span><span><i style='background:var(--gain)'></i>Optimistic</span><span><i style='background:var(--loss)'></i>Cautious</span><span><i class='dash'></i>Invested</span></div><div class='three'><div style='--k:var(--loss)'><small>Cautious ${pl.ret-3}%</small><b>${cr(sc[0][n][1])}</b>${realNote(sc[0][n][1],pl.inf,n)}</div><div style='--k:var(--acc)'><small>Expected ${pl.ret}%</small><b>${cr(ex[1])}</b>${realNote(ex[1],pl.inf,n)}</div><div style='--k:var(--gain)'><small>Optimistic ${pl.ret+3}%</small><b>${cr(sc[2][n][1])}</b>${realNote(sc[2][n][1],pl.inf,n)}</div></div></div>`}
const plan=C=>`<div id='res'>${planRes(C)}</div><h2>Your assumptions</h2><div class='card pad'>${SL.map(([k,l,a,b,s])=>`<label class='sl'><span><em>${l}</em><b>${lv(k)}</b></span><input type='range' min='${a}' max='${b}' step='${s}' value='${pl[k]}' data-p='${k}'></label>`).join('')}</div><p class='mut note'>The orange line starts from your current holdings plus your SIP. Markets never move in a straight line, so read the cautious and optimistic lines as a range, not a promise.</p><button class='btn' data-t='swp'>Plan withdrawals from this corpus</button>`;
let sw={link:true,corp:0,ret:10,inf:6,step:6,wd:null,yrs:25,start:0};
function swpVals(C){if(sw.link){const c=proj(pl.ret,C)[pl.yrs][1];return{corp:c,ret:pl.ret,inf:pl.inf,step:pl.inf,start:pl.yrs}}return{corp:sw.corp,ret:sw.ret,inf:sw.inf,step:sw.step,start:sw.start}}
const swW=V=>sw.wd==null?Math.max(0,Math.round(V.corp*.04/12/100)*100):sw.wd;
const durT=m=>{const y=Math.floor(m/12),r=Math.floor(m%12);return y+' yr'+(y===1?'':'s')+(r?' '+r+' mo':'')};
function swpRes(C){const V=swpVals(C),n=sw.yrs,w=swW(V),S3=[V.ret-3,V.ret,V.ret+3].map(r=>swpSim(V.corp,r,w,V.step,n)),ex=S3[1],safe=safeW(V.corp,V.ret,V.step,n),real=w/Math.pow(1+V.inf/100,V.start),
ym=Math.max(1,V.corp,...S3.map(s=>Math.max(...s.pts.map(p=>p[1]))))*1.05,
lines=[{pts:S3[2].pts,color:'var(--gain)'},{pts:S3[0].pts,color:'var(--loss)'},{pts:ex.pts,color:'var(--acc)',w:3}],
tri=(s,l,c)=>`<div style='--k:${c}'><small>${l}</small><b>${s.dep?durT(s.months):cr(s.end)}</b><small>${s.dep?'corpus lasts':'left at the end'}</small>${s.dep?'':realNote(s.end,V.inf,V.start+n)}</div>`,
rows=[];for(let y=1;y<=n;y+=y===1?4:5){const p=ex.pts.find(q=>q[0]===y);rows.push(`<div class='ur'><span>Year ${y}</span><span>${cr(w*Math.pow(1+V.step/100,y-1))} a month</span><div style='text-align:right'><b>${p?cr(p[1]):'₹0'}</b>${realNote(p?p[1]:0,V.inf,V.start+y)}</div></div>`)}
return `<section class='hero'><div class='hl'><span class='lab'>${ex.dep?'Your corpus lasts':'Left after '+n+' years'}</span><span class='pill ${ex.dep?'dn':'up'}'>${ex.dep?'Runs out early':'Sustainable'}</span></div><h1>${ex.dep?durT(ex.months):cr(ex.end)}</h1>${ex.dep?'':`<p class='sub'>${realMoney(ex.end,V.inf,V.start+n)} in today’s money</p>`}<p class='sub'>Withdrawing ${cr(w)} a month, worth ${cr(real)} in today’s money. It rises ${V.step}% a year, at ${V.ret}% returns.</p><div class='kp two'><div><small>Starting corpus</small><strong>${cr(V.corp)}</strong><small>${realMoney(V.corp,V.inf,V.start)} in today’s money</small></div><div><small>Total withdrawn</small><strong>${cr(ex.tw)}</strong></div></div></section>
<div class='ins gap'>At ${V.ret}% you could withdraw about <b>${cr(safe)}</b> (${realMoney(safe,V.inf,V.start)} in today’s money) a month for ${n} years.<br><button class='mini' data-a='swuse' data-v='${Math.floor(safe/100)*100}'>Use ${cr(Math.floor(safe/100)*100)}</button></div>
<div class='card pad'>${lineChart(lines,n,ym,2,['Start',n+' years'])}<div class='key'><span><i style='background:var(--acc)'></i>Expected</span><span><i style='background:var(--gain)'></i>Optimistic</span><span><i style='background:var(--loss)'></i>Cautious</span></div><div class='three'>${tri(S3[0],'Cautious '+(V.ret-3)+'%','var(--loss)')}${tri(ex,'Expected '+V.ret+'%','var(--acc)')}${tri(S3[2],'Optimistic '+(V.ret+3)+'%','var(--gain)')}</div></div>
<h2>Year by year (expected)</h2><div class='card'>${rows.join('')}</div>`}
function swpView(C){const V=swpVals(C),w=swW(V),f=(k,l,u,pre)=>`<label>${l}<div class='fld'>${pre?'<span>₹</span>':''}<input data-sw='${k}' type='number' inputmode='decimal' step='any' value='${sw[k]}'>${u?`<span>${u}</span>`:''}</div></label>`;
return `<div id='swr'>${swpRes(C)}</div><h2>Where the numbers come from</h2><label class='sw'><span><b>Link with Plan</b><small>${sw.link?'Using the corpus, return and inflation from your Plan tab':'Enter your own numbers below'}</small></span><input type='checkbox' id='swlink' ${sw.link?'checked':''}></label>`+
(sw.link?`<div class='card pad'><div class='ur'><span>Corpus after ${pl.yrs} years of SIP</span><div style='text-align:right'><b>${cr(V.corp)}</b>${realNote(V.corp,V.inf,V.start)}</div></div><div class='ur'><span>Expected return</span><b>${V.ret}% a year</b></div><div class='ur'><span>Inflation, also the yearly rise</span><b>${V.inf}%</b></div><div class='ur'><span>Withdrawals start in</span><b>${V.start} years</b></div><button class='btn ghost' data-t='plan'>Edit in Plan</button></div>`:`<div class='card pad'>${f('corp','Starting corpus',null,1)}<div class='two'>${f('ret','Return a year','%')}${f('inf','Inflation','%')}</div><div class='two'>${f('step','Withdrawal rise a year','%')}${f('start','Starts in','years')}</div></div>`)+
`<h2>Withdrawal</h2><div class='card pad'><label>Monthly withdrawal<div class='fld'><span>₹</span><input data-sw='wd' type='number' inputmode='decimal' step='any' value='${w}'></div></label><label class='sl'><span><em>For how long</em><b>${sw.yrs} years</b></span><input type='range' min='1' max='50' step='1' value='${sw.yrs}' data-sw='yrs'></label></div><p class='mut note'>Withdrawals are taken at the start of each month and rise every year by the percentage above. Returns are assumed steady, so read the cautious and optimistic cases as a range.</p>`}
const dnum=s=>Date.parse(s+'T00:00:00Z')/864e5,MSL=[[1e5,'₹1 L'],[5e5,'₹5 L'],[1e6,'₹10 L'],[2.5e6,'₹25 L'],[5e6,'₹50 L'],[1e7,'₹1 Cr']],mEnd=(y,m)=>new Date(Date.UTC(y,m+1,0)).toISOString().slice(0,10);
let tm={d:'',rate:7},tmc={k:'',ser:null,pts:null,first:''};
function pxSeries(C){const m=Object.create(null);
const rejected=new Set(fifoLedger(S.tx,today(),S.corporateActions??[]).flatMap(h=>[...(h.rejectedTransactions??[]),...(h.rejectedSales??[])]).map(row=>row.row));
S.tx.forEach((t,i)=>{if(t&&t.date<=today()&&t.price>0&&!rejected.has(i+1))(m[t.name]=m[t.name]||[]).push([t.date,t.price])});C.open.forEach(h=>{const d=S.pxd?.[h.name],p=S.px?.[h.name];if(d&&d<=today()&&p>0)(m[h.name]=m[h.name]||[]).push([d,p])});Object.values(m).forEach(a=>a.sort((x,y)=>x[0].localeCompare(y[0])));return m}
function pxAt(ser,n,d,marketOnly=false,maxAge=7){const types=new Set(S.tx.filter(t=>t?.name===n).map(t=>t.type));if(types.size>1)return null;const type=[...types][0],actions=S.corporateActions??[],basis=stockPriceBasis.get(n)??'unknown';const stockRows=(PWH?.[n]??[]).map(([date,price])=>[date,normalizeHistoricalPrice({price,date,name:n,type:'stock',basis,adjustedThrough:stockPriceCutoff.get(n),actions})]);const safeRows=rows=>(rows??[]).filter(([date])=>!actions.some(a=>a.name===n&&a.type===type&&a.date>date&&a.date<=d));const cachedDate=S.pxd?.[n],cachedPrice=S.px?.[n];
const quote=resolvePrice(d,[
 {rows:marketOnly?[]:safeRows(ser[n]),source:'transaction or dated cache',estimated:true},
 {rows:type==='stock'?safeRows(stockRows):[],source:'stock history'},
 {rows:type==='mf'?safeRows(NH?.[n]?.d):[],source:'NAV history'},
 {rows:marketOnly&&cachedDate?safeRows([[cachedDate,cachedPrice]]):[],source:'dated market cache'}
],maxAge);
return marketOnly&&quote.status!=='market'?null:quote.price}
function snapAt(d,ser,wx){const hs=fifoLedger(S.tx,d,S.corporateActions??[]).map(h=>({...h,u:h.units,fl:h.flows,L:h.lots})),fl=hs.flatMap(h=>h.fl);
const rows=hs.filter(h=>h.u>1e-9).map(h=>{h.price=pxAt(ser,h.name,d);h.value=Number.isFinite(h.price)&&h.price>0?h.u*h.price:null;h.xirr=wx&&h.value>0?xirr(h.fl.concat([[d,h.value]])):null;return h}),invalid=hs.some(h=>h.unmatched>1e-9||h.rejectedActions?.length||h.rejectedTransactions?.length),val=invalid||rows.some(h=>h.value===null)?null:rows.reduce((s,h)=>s+h.value,0),cost=rows.reduce((s,h)=>s+h.cost,0);
return{rows,val,cost,invalid,xirr:fl.length&&val>0?xirr(fl.concat([[d,val]])):null}}
function tmData(C){const k=JSON.stringify([S.tx,S.corporateActions??[],[...stockPriceBasis],[...stockPriceCutoff],S.px||{},S.pxd||{},Object.values(NH).map(h=>h.t),PWH,today()]);if(tmc.k===k)return tmc;const ser=pxSeries(C),first=S.tx.reduce((a,t)=>t.date<a?t.date:a,'9999-12-31'),td=today(),pts=[];
let s0=snapAt(first,ser);pts.push({d:first,val:s0.val,cost:s0.cost});let y=+first.slice(0,4),m=+first.slice(5,7)-1;
for(;;){let d=mEnd(y,m);if(d>=td)d=td;if(d>first){const s=snapAt(d,ser);pts.push({d,val:s.val,cost:s.cost})}if(d===td)break;m++;if(m>11){m=0;y++}}
tmc={k,ser,pts,first};return tmc}
function tmHero(C,T){const s=snapAt(tm.d,T.ser);if(s.val===null)return `<section class='hero'><p class='lab'>On ${fd(tm.d)}</p><h1>Unavailable</h1><p class='sub'>${s.invalid?'Resolve transaction or corporate action errors before viewing this snapshot.':'Historical prices are missing for one or more holdings.'}</p><p>Invested: ${cr(s.cost)}</p></section>`;const ratio=s.val>0?C.tv/s.val:0;
return `<section class='hero'><div class='hl'><span class='lab'>On ${fd(tm.d)}</span>${s.val>0?`<span class='pill ${ratio>=1?'up':'dn'}'>${ratio>=1?'▲':'▼'} ${ratio>=100?'100+':ratio.toFixed(ratio>=10?0:1)}× since</span>`:''}</div><h1>${s.val>0?cr(s.val):'₹0'}</h1><p class='sub'>${s.val>0?'Your portfolio then. Today it is '+cr(C.tv)+'.':'You had not started investing yet.'}</p><div class='kp'><div><small>Invested</small><strong>${cr(s.cost)}</strong></div><div><small>Gain</small><strong>${cr(s.val-s.cost)}</strong><small>${s.cost>0?pc((s.val-s.cost)/s.cost*100)+' ROI':''}</small></div><div><small>XIRR then</small><strong>${pc(s.xirr)}</strong></div></div></section>`}
function tmRes(C,T){const s=snapAt(tm.d,T.ser,true),td=today(),V=C.tv;let H=0;s.rows.forEach(h=>{const factor=(S.corporateActions??[]).filter(a=>a.name===h.name&&a.type===h.type&&a.date>tm.d&&a.date<=td&&Number.isFinite(a.ratio)&&a.ratio>0).reduce((f,a)=>f*(a.kind==='split'?a.ratio:a.kind==='bonus'?1+a.ratio:1),1);const p=pxAt(T.ser,h.name,td);h.now=Number.isFinite(p)&&p>0?h.u*factor*p:null;if(h.now!==null)H+=h.now});
if(s.val===null||s.rows.some(h=>h.now===null)||T.pts.some(p=>p.val===null))return `<div class='card pad' role='status'><b>Historical comparison unavailable</b><p class='mut'>Some snapshots have ledger errors or missing prices. Check transactions and price history.</p></div>`;
const net=-fifoLedger(S.tx,td,S.corporateActions??[]).flatMap(h=>h.flows).filter(([d])=>d>tm.d&&d<=td).reduce((a,[,v])=>a+v,0),g=V-H-net,x0=dnum(T.first),xm=dnum(tm.d)-x0,xmax=Math.max(1,dnum(td)-x0),ymax=Math.max(1,...T.pts.map(p=>p.val))*1.08,
lines=[{pts:T.pts.map(p=>[dnum(p.d)-x0,p.val]),color:'var(--acc)',w:3},{pts:T.pts.map(p=>[dnum(p.d)-x0,p.cost]),color:'var(--mut)',dash:1,w:1.5},{pts:[[xm,0],[xm,ymax]],color:'var(--ink)',w:1.5}],
tot=Math.max(1,H+Math.max(net,0)+Math.max(g,0)),seg=(v,c)=>`<i style='width:${(Math.max(v,0)/tot*100).toFixed(2)}%;background:${c}'></i>`,
dotr=(c,l,v)=>`<div class='ur'><span><i class='dt' style='background:${c}'></i>${l}</span><b>${cr(v)}</b></div>`,
later=[...new Set(S.tx.map(t=>t.name))].filter(n=>S.tx.filter(t=>t.name===n).reduce((a,t)=>t.date<a?t.date:a,'9999')>tm.d).length;
return `<div class='card pad gap'>${lineChart(lines,xmax,ymax,0,[T.first.slice(0,4),td.slice(0,4)])}<div class='key'><span><i style='background:var(--acc)'></i>Value</span><span><i class='dash'></i>Invested</span><span><i style='background:var(--ink)'></i>Your date</span></div></div>
<h2>How today’s value adds up</h2><div class='card pad'><div class='stk'>${seg(H,'var(--c1)')}${seg(net,'var(--acc)')}${seg(g,'var(--c2)')}</div>${dotr('var(--c1)','What you held then, worth today',H)}${dotr('var(--acc)','New money put in since',net)}${dotr('var(--c2)','Residual difference (including sales and price changes)',g)}<div class='ur'><span><b>Value today</b></span><b>${cr(V)}</b></div></div>
<h2>What you held then</h2><div class='list'>${s.rows.length?[...s.rows].sort((a,b)=>b.value-a.value).map(h=>`<button class='hc' data-h='${esc(h.name)}' data-holding-type='${esc(h.type)}'><div class='hct'>${av(h.name)}<div class='hm'><b>${esc(h.name)}</b><small>${(+h.u.toFixed(3)).toLocaleString('en-IN')} units at ${px(h.price)} then</small></div></div><div class='mg'><div><small>Invested</small><b>${cr(h.cost)}</b></div><div><small>Value</small><b>${cr(h.value)}</b></div><div><small>Gain</small><b class='${cls(h.value-h.cost)}'>${cr(h.value-h.cost)}</b></div><div><small>ROI</small><b class='${cls(h.value-h.cost)}'>${h.cost>0?pc((h.value-h.cost)/h.cost*100):'–'}</b></div><div><small>XIRR</small><b>${pc(h.xirr)}</b></div><div><small>Worth today</small><b>${cr(h.now)}</b></div></div></button>`).join(''):`<p class='mut'>Nothing yet on this date.</p>`}</div><p class='mut note'>${later?later+' of your funds had not been bought yet. ':''}Past values use the latest available price on or before each date. When market history is missing, older transaction prices may be carried forward; values are estimates.</p>`}
function tmWhat(C,T){const td=dnum(today()),r=tm.rate/100;let F=0;fifoLedger(S.tx,today(),S.corporateActions??[]).flatMap(h=>h.flows).forEach(([date,flow])=>{F-=flow*Math.pow(1+r,(td-dnum(date))/365.25)});F=Math.max(F,0);const V=C.tv,diff=V-F;
return `<div class='three' style='grid-template-columns:1fr 1fr'><div style='--k:var(--acc)'><small>Your portfolio</small><b>${cr(V)}</b></div><div style='--k:var(--c2)'><small>At ${tm.rate}% a year</small><b>${cr(F)}</b></div></div><p class='ins ${diff>=0?'':'w'}' style='margin:12px 0 0'>${diff>=0?'You are ahead by <b>'+cr(diff)+'</b>':'You are behind by <b>'+cr(-diff)+'</b>'}${F>0?' ('+(V/F).toFixed(2)+'× the alternative).':'.'}</p>`}
function timeView(C){if(C.ledgerValid===false)return `<div class='card pad'><b>Time Machine unavailable</b><p class='mut'>Resolve rejected transactions or corporate actions before calculating historical values.</p></div>`;if(!C.open.length)return empty();const T=tmData(C),td=today();if(!tm.d||tm.d<T.first||tm.d>td)tm.d=addM(td,-12)>T.first?addM(td,-12):T.first;
const i=Math.max(0,T.pts.findIndex(p=>p.d>=tm.d)),ch=[['first','First investment']].concat([[-12,'1 year ago'],[-36,'3 years ago'],[-60,'5 years ago']].filter(a=>addM(td,a[0])>T.first).map(a=>[String(a[0]),a[1]])),ms=MSL.map(([thr,l])=>{const p=T.pts.find(x=>x.val>=thr);return p?[p.d,'Crossed '+l]:null}).filter(Boolean);
return `<div id='tmh'>${tmHero(C,T)}</div><div class='card pad gap'><label class='sl'><span><em>Travel to</em><b id='tmd'>${fd(tm.d)}</b></span><input type='range' min='0' max='${T.pts.length-1}' step='1' value='${i}' data-tm='i'></label><div class='pl'><button class='mini' id='tmplay' data-tmp='play'>${tmp.on?'⏸ Pause':'▶ Play'}</button><div class='seg' id='tmsp'>${[0.5,1,2,4,8].map(v=>`<button data-tmsp='${v}' class='${tmp.sp===v?'on':''}'>${v}×</button>`).join('')}</div></div><p class='mut' id='tmeta' style='margin:0 0 10px'>${tmMeta(T)}</p><div class='chips' style='margin:0'>${ch.concat(ms).map(([v,l])=>`<button data-tmd='${v}'>${l}</button>`).join('')}</div><label style='margin:6px 0 0'>Or pick an exact date<input type='date' data-tm='date' value='${tm.d}' min='${T.first}' max='${td}'></label></div><div id='tmr'>${tmRes(C,T)}</div>
<h2>What if the money had earned less</h2><div class='card pad'><label>Return you could have earned instead<div class='fld'><input data-tm='rate' type='number' inputmode='decimal' step='any' value='${tm.rate}'><span>% a year</span></div></label><div class='chips' style='margin:0 0 6px;padding-bottom:10px'>${[[6,'Savings 6%'],[7,'FD 7%'],[10,'Debt fund 10%'],[12,'Equity 12%']].map(([r,l])=>`<button data-tmr='${r}'>${l}</button>`).join('')}</div><div id='tmw'>${tmWhat(C,T)}</div></div><p class='mut note'>This takes every purchase and redemption in your history and grows it at the rate you choose, to show what a plain deposit would have given you.</p>`}
function updateTm(){const C=calc(),T=tmData(C);$('#tmh').innerHTML=tmHero(C,T);$('#tmr').innerHTML=tmRes(C,T);const e=$('#tmd');if(e)e.textContent=fd(tm.d);const di=document.querySelector('[data-tm=date]');if(di)di.value=tm.d;const em=$('#tmeta');if(em)em.textContent=tmMeta(T)}
let tmp={on:false,sp:1,t:null};
const tmStep=()=>450/tmp.sp;
function tmMeta(T){const i=Math.max(0,T.pts.findIndex(p=>p.d>=tm.d)),left=Math.max(0,T.pts.length-1-i);return left?'About '+Math.max(1,Math.round(left*tmStep()/1000))+' seconds to reach today at '+tmp.sp+'×':'You are at today. Press play to replay from your first investment.'}
function stopPlay(){clearInterval(tmp.t);tmp.t=null;tmp.on=false;const b=$('#tmplay');if(b)b.textContent='▶ Play'}
function tmTick(){const sl=document.querySelector('[data-tm=i]');if(!sl){stopPlay();return}const T=tmData(calc()),i=Math.min(T.pts.length-1,Math.max(0,T.pts.findIndex(p=>p.d>=tm.d))+1);tm.d=T.pts[i].d;sl.value=i;sl.style.setProperty('--p',pcs(sl));updateTm();if(i>=T.pts.length-1)stopPlay()}
function startPlay(){const T=tmData(calc()),i=T.pts.findIndex(p=>p.d>=tm.d);if(i<0||i>=T.pts.length-1)tm.d=T.pts[0].d;clearInterval(tmp.t);tmp.on=true;tmp.t=setInterval(tmTick,tmStep());render()}

document.addEventListener('click',async e=>{
 if(!e.target.closest('#goalFundingRun'))return;
 const out=document.getElementById('goalFundingResult');
 try{
 const {fundingPlan}=await import('./engines/goals.mjs');
 const read=id=>{const v=document.getElementById(id).value;return v.trim()===''?NaN:Number(v)};
 const p=fundingPlan(readGoals(),read('goalAvailable'),read('goalBudget'));
 if(!p){out.textContent='Enter valid budgets and review saved goals.';return}
 out.innerHTML=[['Earmarked assets',p.saved],['Unallocated assets',p.unallocated],['Assets overallocated',p.overallocated],['Committed monthly SIP',p.committed],['Required monthly SIP (total)',p.required],['Additional monthly SIP',p.extra],['Monthly budget shortfall',p.budgetGap]].map(([k,v])=>`<div class='ur'><span>${k}</span><b>${cr(v)}</b></div>`).join('')+'<p class="mut">Independent goal projections, assuming flat month-end contributions. No automatic allocation, tax or probability estimates. Review whenever assumptions change.</p>';
 }catch{out.textContent='Unable to calculate combined funding.'}
});

async function updatePlanningDashboard(){
 const root=document.getElementById('planning-goals');if(!root)return;
 try{
 const goals=readGoals(),{rows,valid,extra,onTrack}=financialFeatures.goalOutlook(goals);
 root.innerHTML=(!goals.length?`<div class="card pad"><h3>No saved goals yet</h3><p class="mut">Set a target, time horizon and monthly contribution to track your progress.</p></div>`:`<section class="hub-hero"><span class="hub-kicker">GOAL FUNDING OUTLOOK</span><h1>${onTrack} of ${valid.length} on track</h1><p>Based on your saved assumptions, not guaranteed returns.</p><div class="hub-metrics"><div><small>Planned monthly contribution</small><strong>${cr(valid.reduce((s,x)=>s+x.g.monthly,0))}</strong></div><div><small>Additional monthly funding</small><strong>${cr(extra)}</strong></div></div></section>${rows.length!==valid.length?'<p role="alert" class="mut">Some saved goals are invalid and excluded from totals.</p>'+rows.filter(x=>!x.p).map(({g,index})=>`<div class='ur'><span>${esc(String(g?.name??'Invalid goal'))}</span><button type='button' data-goal-delete='${index}'>Delete</button></div>`).join(''):''}<h2>Your financial goals</h2>${valid.map(({g,p,index})=>`<section class="card pad planning-goal"><div class="overview-heading"><h3>${esc(String(g.name))}</h3><span class="${p.shortfall>0?'l':'g'}">${p.shortfall>0?'Projected gap':'On track'}</span></div><p class="mut">${p.months} months remaining in assumed horizon · ${g.rate}% assumed annual return</p><div class="goal-progress-label"><span>Saved vs today's target</span><b>${p.currentProgress.toFixed(2)}%</b></div><progress max="100" value="${Math.min(100,p.currentProgress)}" aria-label="Saved goal progress"></progress><div class="goal-progress-label"><span>Projected funding at horizon</span><b>${p.funded.toFixed(2)}%</b></div><progress max="100" value="${Math.min(100,p.funded)}" aria-label="Projected goal funding"></progress><div class="kv"><div><small>Future target</small><b>${cr(p.futureTarget)}</b>${realNote(p.futureTarget,g.inflation,p.months/12)}</div><div><small>Projected corpus</small><b>${cr(p.projected)}</b>${realNote(p.projected,g.inflation,p.months/12)}</div><div><small>Required monthly</small><b>${cr(p.requiredMonthly)}</b></div><div><small>Projected shortfall</small><b>${cr(p.shortfall)}</b>${realNote(p.shortfall,g.inflation,p.months/12)}</div></div><p class="mut">Saved ${cr(g.saved)} · Monthly ${cr(g.monthly)} · Inflation ${g.inflation}%</p><button type="button" class="btn ghost" data-goal-edit="${index}">Edit goal</button><button type="button" class="btn ghost" data-goal-delete="${index}">Delete goal</button></section>`).join('')}<p class="mut">Savings and contributions are manually allocated. Avoid counting the same assets twice. Projections exclude taxes and fees.</p>`);
 }catch{if(root.isConnected)root.textContent='Saved goals could not be read. Existing records have not been changed.'}
}
