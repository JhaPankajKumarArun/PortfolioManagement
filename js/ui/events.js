const portfolioScroll=new Map();
function navigatePortfolio(next){if(next===tab)return;portfolioScroll.set(tab,window.scrollY);tab=next;render();window.scrollTo(0,portfolioScroll.get(next)||0)}
document.addEventListener('click',e=>{if(e.target.id==='bd')return closeSheet();const el=e.target.closest('[data-t],[data-f],[data-h],[data-a]');if(!el)return;const d=el.dataset;
if(d.t){navigatePortfolio(d.t)}else if(d.f){flt=d.f;render()}else if(d.h)histSheet(d.h,false,d.holdingType);
else if(d.a==='delh'){
 const {holdingName:name,holdingType:type}=d;
 if(!name||!['mf','stock'].includes(type)||!twice(el,'del','Tap again to remove'))return;
 const matches=row=>row.name===name&&row.type===type;
 const tx=S.tx.filter(row=>!matches(row));
 if(tx.length===S.tx.length)return;
 const candidate={...S,tx};
 if(S.corporateActions)candidate.corporateActions=S.corporateActions.filter(row=>!matches(row));
 if(!tx.some(row=>row.name===name)){
  for(const key of ['px','pxd','isin','sc','nf','ppx','elss','cls','ter']){
   if(!S[key])continue;
   candidate[key]={...S[key]};
   delete candidate[key][name];
  }
 }
 try{persistReplacement(localStorage,candidate)}catch{
  alert('Holding could not be removed. Check available storage or reload if another tab changed the portfolio.');
  return;
 }
 S=candidate;closeSheet();render();
}
else if(d.a==='swuse'){sw.wd=+d.v;render()}else if(d.a==='pwrefresh'){PW_LAST=0;pwSyncStocks(true)}
else if(d.a==='sample'){if(S.sample||confirm('Replace the current portfolio with sample data? A local checkpoint will be retained.'))sample()}
else if(d.a==='clear'){if(confirm('Erase the active portfolio and goals? A local checkpoint will be retained.')){const candidate={tx:[],px:{},goals:[]};try{persistReplacement(localStorage,candidate);S=candidate;render()}catch{alert('Erase failed. Existing portfolio retained.')}}}
else if(d.a==='open-backup'){
 navigatePortfolio('data');
 document.getElementById('bk')?.focus();
}
else if(d.a==='copy'){const ta=$('#bk'),msg=$('#msg');if(!ta||!msg)return;const value=ta.value;
 const copied=()=>{
  if(msg.isConnected)msg.textContent='Backup copied. Paste it into a file and save it somewhere safe.';
  try{
   if(!S.sample&&value===JSON.stringify(withLegacyGoals(localStorage,S)))localStorage.setItem(backupCopyKey,String(Date.now()));
  }catch{}
 };
 const fallback=()=>{if(!ta.isConnected)return;ta.focus();ta.select();try{ta.setSelectionRange(0,value.length)}catch{}let ok=false;try{ok=document.execCommand('copy')}catch{}if(ok)copied();else msg.textContent='Touch and hold the selected text, then choose Copy.'};if(navigator.clipboard?.writeText){navigator.clipboard.writeText(value).then(copied,fallback)}else fallback()}
else if(d.a==='restore'){try{const o=JSON.parse($('#bk').value);if(!Array.isArray(o.tx)||!o.tx.every(t=>t&&t.name&&t.date&&t.units>0&&t.price>0&&['buy','sell'].includes(t.side)&&['mf','stock'].includes(t.type)))throw 0;
if(integrity.blockingIssues(integrity.auditTransactions(o.tx,today(),o.corporateActions??[])).length){$('#msg').textContent='Backup contains invalid transactions or excess redemptions. Existing data was not changed.';return}if(!confirm('Replace the current portfolio with '+o.tx.length+' transactions?'))return;
const previous=S;try{const candidate=Object.hasOwn(o,'goals')?withLegacyGoals(localStorage,o):{...o,goals:withLegacyGoals(localStorage,S).goals||[]};persistReplacement(localStorage,candidate);S=candidate}catch(error){S=previous;$('#msg').textContent='Restore could not be saved. Existing portfolio retained.';return}
$('#msg').textContent='Restored '+S.tx.length+' transactions.'}catch(x){$('#msg').textContent='That text isn’t a valid backup. Paste the full text you copied earlier.'}}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.p){pl[t.dataset.p]=+t.value;t.closest('label').querySelector('b').textContent=lv(t.dataset.p);t.style.setProperty('--p',pcs(t));$('#res').innerHTML=planRes(calc())}
else if(t.dataset.sw){const k=t.dataset.sw;sw[k]=t.value===''?(k==='wd'?null:0):+t.value;if(k==='yrs'){t.closest('label').querySelector('b').textContent=t.value+' years';t.style.setProperty('--p',pcs(t))}$('#swr').innerHTML=swpRes(calc())}});
document.addEventListener('change',e=>{if(e.target.dataset.sym){S.symbols=S.symbols||{};const v=e.target.value.trim().toUpperCase();if(v)S.symbols[e.target.dataset.sym]=v;else delete S.symbols[e.target.dataset.sym];save();PW_LAST=0;return}if(e.target.id==='swlink'){const on=e.target.checked;if(!on){const V=swpVals(calc());sw.corp=Math.round(V.corp);sw.ret=V.ret;sw.inf=V.inf;sw.step=V.step;sw.start=V.start}sw.link=on;render()}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.tm==='i'){stopPlay();const T=tmData(calc());tm.d=T.pts[+t.value].d;t.style.setProperty('--p',pcs(t));updateTm()}else if(t.dataset.tm==='rate'){tm.rate=+t.value||0;const C=calc();$('#tmw').innerHTML=tmWhat(C,tmData(C))}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.tm==='date'&&t.value){stopPlay();const T=tmData(calc());tm.d=t.value<T.first?T.first:t.value>today()?today():t.value;render()}});
document.addEventListener('click',e=>{const el=e.target.closest('[data-tmd],[data-tmr]');if(!el)return;const T=tmData(calc()),v=el.dataset.tmd;if(v!==undefined){stopPlay();tm.d=v==='first'?T.first:(/^-?[0-9]+$/.test(v)?addM(today(),+v):v);if(tm.d<T.first)tm.d=T.first;render()}else{tm.rate=+el.dataset.tmr;render()}});
document.addEventListener('click',e=>{const el=e.target.closest('[data-tmp],[data-tmsp]');if(!el)return;
if(el.dataset.tmp){tmp.on?(stopPlay(),updateTm()):startPlay()}
else{tmp.sp=+el.dataset.tmsp;document.querySelectorAll('#tmsp button').forEach(b=>b.classList.toggle('on',b===el));if(tmp.on){clearInterval(tmp.t);tmp.t=setInterval(tmTick,tmStep())}const em=$('#tmeta');if(em)em.textContent=tmMeta(tmData(calc()))}});