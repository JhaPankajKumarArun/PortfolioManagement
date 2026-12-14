import {summarizePeriodFlows} from '../js/engines/performance.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {fifoLedger} from '../js/engines/ledger.mjs';
import {calculatePortfolio,xirr} from '../js/engines/portfolio.mjs';
import {resolvePrice,normalizeHistoricalPrice} from '../js/engines/valuation.mjs';
function section(file,from,to){
 const src=readFileSync(new URL('../js/'+file+'.js',import.meta.url),'utf8');
 const start=src.indexOf(from),end=src.indexOf(to,start);
 assert.ok(start>=0&&end>start);
 return src.slice(start,end)+'\n';
}
const end='2025-12-12',today=()=>end;
const buy={name:'QA',type:'stock',date:'2025-10-01',side:'buy',units:100,price:100};
const split={name:'QA',type:'stock',date:'2025-11-01',kind:'split',ratio:2};
const S={tx:[buy],px:{QA:50},pxd:{QA:end},corporateActions:[split]};
const calc=()=>calculatePortfolio(S,end);
const context={S,today,calc,fifoLedger,resolvePrice,normalizeHistoricalPrice,dnum:d=>Date.parse(d)/86400000,
 stockPriceBasis:new Map(),stockPriceCutoff:new Map(),PWH:{},NH:{}};
const points=runInNewContext(section('planning','function pxSeries','function snapAt')+
 section('fund-analysis','function fundPts','const fcRead')+'fundPts',context);
const point=()=>points('QA','MAX',[end])[0];
assert.equal(point().v,10000);
assert.equal(points('QA','MAX',['2025-11-02'])[0].v,null);
S.corporateActions=[{...split,kind:'bonus',ratio:1}];
assert.equal(point().v,10000);
assert.equal(point().c,10000);
S.corporateActions=[];
const mf={...buy,type:'mf',folio:'A'};
S.tx=[mf,{...mf,folio:'B',price:120,date:'2025-11-01'},{...mf,folio:'B',side:'sell',date:'2025-11-15'}];
assert.equal(point().c,10000);

const {dailyHoldingAggregate,holdingInvestorChange,dailyHoldingMarkup}=runInNewContext(
 section('analytics','function holdingPeriodChange','function holdingSummaryHero')+
 '({dailyHoldingAggregate,holdingInvestorChange,dailyHoldingMarkup})',{...context,financialFeatures:{summarizePeriodFlows},pc:x=>x+'%',fd:x=>x,holdingPeriods:['1D']});
S.tx=[buy,{...buy,name:'B'}];
S.pxd.B=end;
S.px={QA:55,B:120};
S.corporateActions=[split];
context.PWH.QA=[['2025-12-11',50],[end,55]];
context.PWH.B=[['2025-12-09',100],[end,120]];
assert.equal(holdingInvestorChange(calc().open[0],'1D').pct,10);
assert.equal(dailyHoldingAggregate(calc().open).gain,3000);
assert.match(dailyHoldingMarkup(calc().open),/Latest published changes/);
context.PWH.B[0][0]='2025-12-11';
assert.equal(dailyHoldingAggregate(calc().open).gain,3000);
S.corporateActions=[{...split,date:end}];
context.PWH.QA[0][1]=100;
context.stockPriceBasis.set('QA','raw');
assert.equal(holdingInvestorChange(calc().open[0],'1D').pct,10);
context.PWH.QA[0][1]=50;
context.stockPriceBasis.set('QA','split-adjusted');
context.stockPriceCutoff.set('QA',end);
assert.equal(holdingInvestorChange(calc().open[0],'1D').pct,10);

// A delayed NAV retains its own last published movement in the total.
S.corporateActions=[];
context.PWH.QA=[['2025-12-11',50],[end,55]];
S.pxd.B='2025-12-11';
context.PWH.B=[['2025-12-10',100],['2025-12-11',120]];
assert.equal(dailyHoldingAggregate(calc().open).gain,2500);
assert.equal(dailyHoldingAggregate(calc().open).carried,1);
context.PWH.B=[];
assert.equal(dailyHoldingAggregate(calc().open).gain,null);

// A rejected oversale cannot replace the historical trade price or produce a usable snapshot.
S.tx=[buy,{...buy,date:'2025-12-01',side:'sell',units:120,price:200}];
S.px={};S.pxd={};
const historical=runInNewContext(section('planning','function pxSeries','function tmData')+
 '({pxSeries,snapAt})',{...context,xirr});
const prices=historical.pxSeries({open:[]});
assert.equal(prices.QA.length,1);
assert.equal(prices.QA[0][1],100);
assert.equal(historical.snapAt(end,prices).val,null);
assert.equal(historical.snapAt(end,prices).invalid,true);
assert.equal(historical.snapAt(buy.date,prices).val,10000);

// Sunday 13 December selects 13 November as the opening date.
// The end still uses the last published NAV on Friday 11 December.
S.tx=[buy];S.px={QA:104.21};S.pxd={QA:'2026-12-11'};S.corporateActions=[];
const asOf='2026-12-13';
const weekendPoints=runInNewContext(section('planning','function pxSeries','function snapAt')+
 section('fund-analysis','function fundPts','const fcRead')+'fundPts',{
 ...context,today:()=>asOf,calc:()=>calculatePortfolio(S,asOf),
 addMD:(date,months)=>{assert.equal(date,asOf);assert.equal(months,-1);return '2026-11-13'}
});
const monthPoints=weekendPoints('QA','1M');
assert.equal(monthPoints[0].d,'2026-11-13');
assert.equal(monthPoints.at(-1).d,'2026-12-11');
assert.equal(weekendPoints('QA','MAX').at(-1).d,asOf);

// Chart estimates may use a prior trade, but return endpoints need recent market quotes.
S.tx=[{...buy,type:'mf'}];S.px={QA:104.2147};S.pxd={QA:'2026-12-11'};
const openDate='2026-11-13',closeDate='2026-12-11';
const stale=weekendPoints('QA','1M',[openDate,closeDate],true);
assert.equal(stale[0].v,null);
assert.equal(stale[1].v,100*104.2147);
context.NH.QA={d:[['2026-11-12',101.8116],[closeDate,104.2147]]};
const verified=weekendPoints('QA','1M',[openDate,closeDate],true);
assert.equal(((verified[1].v/verified[0].v-1)*100).toFixed(2),'2.36');
context.NH.QA.d[0][0]='2026-09-01';
assert.equal(weekendPoints('QA','1M',[openDate,closeDate],true)[0].v,null);

// A five-day gap that is identical across holdings still is not a daily return.
S.tx=[buy];
S.pxd={QA:end};
S.px={QA:55};
S.corporateActions=[];
context.PWH.QA=[['2025-12-07',50],[end,55]];
assert.doesNotMatch(dailyHoldingMarkup(calc().open),/day-change-label">1 day change/);
assert.match(dailyHoldingMarkup(calc().open),/Latest published changes/);
// Friday to Monday is one ordinary weekday session.
S.pxd.QA='2025-12-15';
context.PWH.QA=[['2025-12-12',50],['2025-12-15',55]];
assert.match(dailyHoldingMarkup(calculatePortfolio(S,S.pxd.QA).open),/day-change-label">1 day change/);
