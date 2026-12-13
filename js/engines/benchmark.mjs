import {fifoLedger} from './ledger.mjs';
function pbmPrice(rows,d,dnum=x=>Date.parse(x)/86400000){if(!rows||!rows.length)return null;let hit=null;for(const x of rows){if(!x||x[0]>d||!Number.isFinite(dnum(x[0]))||!Number.isFinite(x[1])||x[1]<=0)continue;if(!hit||x[0]>=hit[0])hit=x}return hit&&dnum(d)-dnum(hit[0])<=7?hit[1]:null}
function calculateBenchmark(rows,portfolio,transactions,dnum,actions=[]){const p=portfolio.points||[];if(p.some((q,i)=>!Number.isFinite(dnum(q.d))||(i>0&&q.d<=p[i-1].d)))return {ready:false,reason:'Invalid benchmark comparison dates'};const ledger=fifoLedger(transactions,p.at(-1)?.d??'9999-12-31',actions);if(ledger.some(h=>h.unmatched>1e-9||h.rejectedActions?.length||h.rejectedTransactions?.length))return {ready:false,reason:'Invalid portfolio ledger'};
 if(rows.length<2||p.length<2)return {ready:false,reason:'Not enough aligned portfolio and benchmark history.'};
 // Quotes are daily. Net same-date trades across holdings before checking solvency.
 const days=new Map();
 for(const h of ledger)for(const [date,flow] of h.flows)days.set(date,(days.get(date)??0)-flow);
 const tx=[...days].filter(([,amt])=>amt!==0).sort(([a],[b])=>a.localeCompare(b)).map(([date,amt])=>({date,amt}));
 let prev=null,index=100,points=[],missing=0,units=0,cursor=0;
 for(const q of p){
  const flows=[];
  while(cursor<tx.length&&tx[cursor].date<=q.d){
   const flow=tx[cursor++],at=pbmPrice(rows,flow.date,dnum);
   if(at==null)return {ready:false,reason:'Benchmark price unavailable for a cash flow.'};
   units+=flow.amt/at;
   if(units< -1e-9||!Number.isFinite(units))return {ready:false,reason:'Benchmark redemption exceeds simulated index balance'};
   flows.push(flow);
  }
  const price=pbmPrice(rows,q.d,dnum);
  if(price==null){missing++;prev=null;points=[];index=100;continue}
  const value=Math.max(0,units)*price;if(prev){const net=flows.reduce((a,x)=>a+x.amt,0),span=Math.max(1,dnum(q.d)-dnum(prev.d)),weighted=flows.reduce((a,x)=>a+x.amt*(dnum(q.d)-dnum(x.date))/span,0),den=prev.value+weighted,r=den>0?(value-prev.value-net)/den:null;if(r!=null&&Number.isFinite(r)&&r>-1){index*=1+r;points.push({d:q.d,index,value,r})}else{points=[];index=100;if(value>0)points.push({d:q.d,index,value,r:null})}}else if(value>0)points.push({d:q.d,index:100,value,r:null});prev={d:q.d,value}}
const last=points[points.length-1],base=points[0];return points.length>=2?{ready:true,points,ret:(last.index/base.index-1)*100,missing}: {ready:false,reason:'Benchmark history does not cover enough of the portfolio dates.'}}

export { pbmPrice, calculateBenchmark };
