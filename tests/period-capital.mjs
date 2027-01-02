import assert from 'node:assert/strict';
import {calculatePerformance} from '../js/engines/performance.mjs';
import {readFileSync} from 'node:fs';
import {fifoLedger} from '../js/engines/ledger.mjs';
import {summarizePeriodFlows} from '../js/engines/performance.mjs';
import {runInNewContext} from 'node:vm';
const start='2025-01-01',end='2025-01-11',dnum=d=>Date.parse(d)/864e5;
const trade=(name,date,side)=>({name,date,side,type:'stock',price:100,units:1});
const tx=[trade('A',start,'buy'),trade('B','2025-01-02','buy'),trade('B','2025-01-05','sell')];
const params={S:{tx},PWH:{A:[[start,100],[end,110]]},pxAt:(_,n,d)=>d===start?100:110,dnum};
const result=calculatePerformance(params,start,end);
assert.equal(result.rows.length,2);
assert.equal(result.cf,0);
assert.equal(result.gain,10);
assert.equal(result.est,false);
assert.ok(Math.abs(result.pct-1000/130)<1e-10);
params.PWH.A=[[start,100],['2025-01-20',110]];
assert.equal(calculatePerformance(params,start,end).est,true);
const src=readFileSync(new URL('../js/performance.js',import.meta.url),'utf8');
const daily=runInNewContext(src.slice(src.indexOf('function authoritativeDaily'),src.indexOf('function calendarDayPerformance'))+'authoritativeDaily',{
 sharedDailySession:()=>null,today:()=>end,dailyHoldingAggregate:()=>({changes:[{h:{},c:{}},{h:{},c:{}}],count:2,total:2,aligned:false}),dayAdd:()=>start,perfEnd:()=>end
});
assert.equal(daily({open:[]}).hist,false);
assert.equal(daily({open:[]}).mixed,true);

const renderOverview=runInNewContext(src.slice(src.indexOf('function overviewPerformance'),src.indexOf('function overviewDayChange'))+'overviewPerformance',{
 pf:{sel:'1D',mode:'gain'},pxSeries:()=>[],perfGet:()=>({hist:false,mixed:true,start,end,gain:1411.62,pct:0.02}),
 performanceToggle:()=>'',dayAdd:()=>start,perfEnd:()=>end,fd:x=>x,sg:String,pc:String,cls:()=>'',
});
const mixedMarkup=renderOverview({});
assert.match(mixedMarkup,/Latest available 1D change combines each holding/);
assert.match(mixedMarkup,/data-perf-breakdown/);
assert.match(mixedMarkup,/1411\.62/);
assert.match(mixedMarkup,/0\.02/);
assert.doesNotMatch(mixedMarkup,/>Unavailable</);
const renderMixedTile=runInNewContext(src.slice(src.indexOf('function overviewDayChange'),src.indexOf('function performanceReconciliation'))+'overviewDayChange',{
 authoritativeDaily:()=>({hist:false,mixed:true,gain:1411.62,pct:0.02,start:'2026-12-30',end:'2026-12-31',previousDatesDiffer:false}),
 holdingChangeAmount:v=>'₹'+v.toFixed(2),fd:String,pc:v=>v.toFixed(2)+'%',
});
const mixedTile=renderMixedTile({});
assert.match(mixedTile,/Latest available 1D change/);
assert.match(mixedTile,/₹1411\.62 \(0\.02%\)/);
assert.match(mixedTile,/NAV intervals vary by holding/);

const getShared=runInNewContext(src.slice(src.indexOf('function sharedDailySession'),src.indexOf('function authoritativeDaily'))+'sharedDailySession',{
 dnum,dayAdd:(date,offset)=>new Date(Date.parse(date)+offset*864e5).toISOString().slice(0,10),
 today:()=> '2026-12-14',S:{tx:[trade('A','2026-11-01','buy'),trade('B','2026-11-01','buy')]},
 PWH:{A:[['2026-12-10',100],['2026-12-11',110],['2026-12-14',140]],B:[['2026-12-10',100],['2026-12-11',95]]},
 navCovers:()=>true,financialFeatures:{performance:calculatePerformance},
 pxAt:(_,name,day,marketOnly,maxAge)=>{
  assert.equal(marketOnly,true);assert.equal(maxAge,0);
  return ({A:{'2026-12-10':100,'2026-12-11':110,'2026-12-14':140},B:{'2026-12-10':100,'2026-12-11':95}})[name][day]??null;
 },
});
const shared=getShared({open:[{valuation:{date:'2026-12-14'}},{valuation:{date:'2026-12-11'}}]});
assert.equal(shared.start,'2026-12-10');
assert.equal(shared.end,'2026-12-11');
assert.equal(shared.gain,5);
assert.equal(shared.pct,2.5);


const laterTradeTx=[
 {name:'FutureTradeFund',type:'stock',date:'2025-01-01',side:'buy',units:1,price:100},
 {name:'FutureTradeFund',type:'stock',date:'2025-01-12',side:'buy',units:1,price:120},
];
const asOfClose=fifoLedger(laterTradeTx,'2025-01-11')[0];
const asOfOpen=fifoLedger(laterTradeTx,'2025-01-01')[0];
assert.equal(asOfClose.units,1,'Later trades must be excluded from NAV-date closing units');
assert.equal(asOfOpen.units,1,'Opening units must be based on the previous NAV date');
assert.equal(asOfClose.units*110-asOfOpen.units*100,10,'NAV-date return must use units held on that date');
const analyticsSource=readFileSync(new URL('../js/analytics.js',import.meta.url),'utf8');
assert.doesNotMatch(analyticsSource,/tx\.some\(t=>t\.date>end\)/,'Future transactions must not invalidate historical NAV returns');
assert.match(analyticsSource,/v1=closing\.units\*h\.price/,'Daily closing value must use NAV-date FIFO units');

const observedDaily=runInNewContext(src.slice(src.indexOf('function authoritativeDaily'),src.indexOf('function calendarDayPerformance'))+'authoritativeDaily',{
 today:()=> '2026-12-14',dayAdd:(date,offset)=>new Date(Date.parse(date)+offset*864e5).toISOString().slice(0,10),
 sharedDailySession:()=>{throw Error('A common closing date should use the last published NAVs');},
 dailyHoldingAggregate:()=>({start:'2026-12-11',end:'2026-12-14',count:2,total:2,gain:-4.1692,capital:4610,
  changes:[
   {h:{name:'Liquid',units:1,price:4510.7552},c:{since:'2026-12-13',end:'2026-12-14',opening:4509.9244,net:0,abs:.8308,capital:4509.9244,moneyIn:0,moneyOut:0}},
   {h:{name:'Equity',units:1,price:95},c:{since:'2026-12-11',end:'2026-12-14',opening:100,net:0,abs:-5,capital:100,moneyIn:0,moneyOut:0}},
  ]}),
})({});
assert.equal(observedDaily.mixed,false);
assert.equal(observedDaily.previousDatesDiffer,true);

const ledgerIndependentDaily=runInNewContext(src.slice(src.indexOf('function authoritativeDaily'),src.indexOf('function calendarDayPerformance'))+'authoritativeDaily',{
 today:()=> '2026-12-14',
 dayAdd:(date,offset)=>new Date(Date.parse(date)+offset*864e5).toISOString().slice(0,10),
 sharedDailySession:()=>{throw Error('Validated per-holding NAVs must not be blocked by an unrelated historical ledger warning');},
 dailyHoldingAggregate:()=>({start:'2026-12-11',end:'2026-12-14',count:1,total:1,gain:25,capital:1000,
  changes:[{h:{name:'Fund',type:'mf',units:10,price:102.5},c:{since:'2026-12-11',end:'2026-12-14',opening:1000,net:0,abs:25,capital:1000,moneyIn:0,moneyOut:0}}]}),
})({ledgerValid:false,open:[]});
assert.equal(ledgerIndependentDaily.hist,false);
assert.equal(ledgerIndependentDaily.mixed,false);
assert.equal(ledgerIndependentDaily.gain,25);
assert.equal(ledgerIndependentDaily.pct,2.5);

assert.equal(observedDaily.rows[0].start,'2026-12-13');
assert.ok(Math.abs(observedDaily.gain-(4510.7552-4509.9244+95-100))<1e-9);

const dailyWithPendingPrices=runInNewContext(src.slice(src.indexOf('function authoritativeDaily'),src.indexOf('function calendarDayPerformance'))+'authoritativeDaily',{
 dailyHoldingAggregate:()=>({changes:[],count:0,total:2}),
 sharedDailySession:()=>shared,dayAdd:()=>'2026-12-13',perfCalc:()=>({hist:true}),
})({open:[{valuation:{date:'2026-12-14'}},{valuation:{date:'2026-12-11'}}]});
assert.equal(dailyWithPendingPrices.staleSession,true);
assert.equal(dailyWithPendingPrices.latestHoldingDate,'2026-12-14');
const renderDaily=runInNewContext(src.slice(src.indexOf('function overviewDayChange'),src.indexOf('function performanceReconciliation'))+'overviewDayChange',{
 authoritativeDaily:()=>dailyWithPendingPrices,holdingChangeAmount:String,fd:String,pc:String,
});
assert.match(renderDaily({}),/Last complete 1D change/);
assert.match(renderDaily({}),/2026-12-10 – 2026-12-11 · Awaiting NAVs for 2026-12-14/);

const getProvisional=runInNewContext(src.slice(src.indexOf('function authoritativeDaily'),src.indexOf('function calendarDayPerformance'))+'authoritativeDaily',{
 dailyHoldingAggregate:()=>({changes:[],count:0,total:2}),
 sharedDailySession:()=>shared,
 dayAdd:()=> '2026-12-13',
 perfCalc:(_,start,end)=>({start,end,hist:false,rows:[{}],gain:-33000}),
});
const provisional=getProvisional({open:[{valuation:{date:'2026-12-14'}},{valuation:{date:'2026-12-11'}}]});
assert.equal(provisional.end,'2026-12-14');
assert.equal(provisional.gain,-33000);
assert.equal(provisional.provisional,true);
