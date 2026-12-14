import assert from 'node:assert/strict';
import {calculatePerformance} from '../js/engines/performance.mjs';
import {readFileSync} from 'node:fs';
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
 dailyHoldingAggregate:()=>({changes:[{h:{},c:{}},{h:{},c:{}}],count:2,total:2,aligned:false}),dayAdd:()=>start,perfEnd:()=>end
});
assert.equal(daily({open:[]}).hist,false);
assert.equal(daily({open:[]}).mixed,true);

const renderOverview=runInNewContext(src.slice(src.indexOf('function overviewPerformance'),src.indexOf('function overviewDayChange'))+'overviewPerformance',{
 pf:{sel:'1D',mode:'gain'},pxSeries:()=>[],perfGet:()=>({hist:false,mixed:true,start,end,gain:1411.62,pct:0.02}),
 performanceToggle:()=>'',dayAdd:()=>start,perfEnd:()=>end,fd:x=>x,sg:String,pc:String,cls:()=>'',
});
const mixedMarkup=renderOverview({});
assert.match(mixedMarkup,/portfolio-wide 1D change is unavailable/);
assert.match(mixedMarkup,/data-perf-breakdown/);
assert.doesNotMatch(mixedMarkup,/1411\.62|0\.02/);
