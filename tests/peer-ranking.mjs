import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../js/fund-analysis.js',import.meta.url),'utf8');
const start=source.indexOf('function periodPeerData');
const end=source.indexOf('document.addEventListener',start);
const anchor='2025-01-31',cat='Equity Scheme - Small Cap Fund';
const coverage={A:{n:'First Fund',h:'Different Mutual Fund',periods:{60:.24,36:.16},sharpes:{60:.72,36:.50}},B:{n:'Held Fund'},C:{n:'Third Fund',periods:{60:.10}},D:{n:'New Fund',reasons:{60:'Insufficient history'}}};
const context={S:{pc:{Held:{cat,code:'B'}}},PR:{[cat]:{anchor,coverage,expected:4}},verifiedPeerTer:()=>null,
 officialBenchmark:()=>({name:'Small Cap TRI'}),fundPeersExpanded:true,catShort:s=>s.replace('Equity Scheme - ',''),
 esc:s=>s,pc:n=>n.toFixed(2)+'%',PRBUSY:false,terMessage:''};
const render=runInNewContext(source.slice(start,end)+'\n()=>periodPeerTable("Held",periodPeerData("Held","2025-01-31",60,.20,.15),v=>v===null?null:v*100,60)',context);
const html=render();
const renderThreeYears=runInNewContext(source.slice(start,end)+'\n()=>periodPeerTable("Held",periodPeerData("Held","2025-01-31",36,.14,.12),v=>v*100,36)',context);
assert.match(renderThreeYears(),/3Y CAGR[\s\S]*Sharpe <\/span>0.50[\s\S]*16.00%/);
assert.doesNotMatch(renderThreeYears(),/Sharpe <\/span>0.72/);
assert.match(html,/Small Cap Fund/);
assert.match(html,/5Y CAGR · 3 comparable funds/);
assert.doesNotMatch(html,/Refresh peer comparison|data-a="peersgo"/);
const getAverage=runInNewContext(source.slice(start,end)+'\n()=>periodPeerData("Held","2025-01-31",60,.20,.15).avg',context);
assert.ok(Math.abs(getAverage()-.18)<1e-10);
assert.doesNotMatch(html,/#\d|Different Mutual Fund/);
assert.doesNotMatch(html,/<small>5Y CAGR<\/small>/);
assert.match(html,/Sharpe <\/span>0.72/);
assert.equal((html.match(/class="pr peer-fund-card/g)||[]).length,4);
assert.match(html,/5.00 percentage points/);
assert.match(html,/peer-fund-card me[\s\S]*Your fund[\s\S]*20.00%/);
assert.doesNotMatch(html,/Category rankings by metric/);
assert.ok(html.indexOf('Held Fund')<html.indexOf('Small Cap TRI'));
assert.ok(html.indexOf('Small Cap TRI')<html.indexOf('Third Fund'));
assert.doesNotMatch(html,/New Fund|Insufficient history|without a 5Y return/);

const pricingStart=source.indexOf('function peerPeriodReturn');
const pricingEnd=source.indexOf('const proxyIndexNames',pricingStart);
const historicalReturn=runInNewContext(source.slice(pricingStart,pricingEnd)+'\nhistoricalBenchmarkReturn');
const quotes=[['2021-12-10',100],['2026-12-11',200]];
assert.equal(historicalReturn(quotes,'2021-12-13','2026-12-13'),1);
assert.equal(historicalReturn(quotes,'2021-12-13','2026-12-15'),null);

const categoryStart=source.indexOf('function peerCategory');
const categoryEnd=source.indexOf('const catShort',categoryStart);
const categoryKey=runInNewContext(source.slice(categoryStart,categoryEnd)+'\npeerCategory');
assert.equal(categoryKey('Equity Schemes - Small Cap Fund'),categoryKey('Equity Scheme - Small Cap Fund'));
assert.equal(categoryKey(' Equity   Scheme – Small Cap Fund '),categoryKey('Equity Scheme - Small Cap Fund'));
assert.notEqual(categoryKey('Equity Scheme - Small Cap Fund'),categoryKey('Equity Scheme - Mid Cap Fund'));

context.PR={};
context.PRBUSY=true;
context.PRPROG='Loaded 1 of 4 funds…';
context.peerLoad={name:'Held',owner:context.S,cat,code:'B',anchor,expected:4,coverage:{A:coverage.A}};
const loading=render();
assert.match(loading,/First Fund/);
assert.match(loading,/Loading funds/);
assert.doesNotMatch(loading,/Your fund · #|Refresh the comparison/);

const selectStart=source.indexOf('function categoryPeers');
const selectEnd=source.indexOf('async function peersLoad',selectStart);
const categoryPeers=runInNewContext(source.slice(selectStart,selectEnd)+'\ncategoryPeers',{peerCategory:categoryKey});
const fund={schemeName:'Sundaram Small Cap Fund - Direct Plan - Growth',schemeCategory:cat};
const mixed={...fund,schemeCode:119588,isinGrowth:'A',isinDivReinvestment:'B'};
const growth={...fund,schemeCode:119589,isinGrowth:'C',isinDivReinvestment:null};
const holding={...fund,schemeCode:1,schemeName:'Held Small Cap Fund - Direct Growth'};
assert.deepEqual(Array.from(categoryPeers([mixed,growth,holding],holding),f=>f.schemeCode),[119589,1]);

const historyStart=source.indexOf('async function loadPeerNav');
const historyEnd=source.indexOf('async function peersLoad',historyStart);
const requests=[];
const fetchPeer=runInNewContext(source.slice(historyStart,historyEnd)+'\nloadPeerNav',{
 mfJson:async url=>{
  requests.push(url);
  if(url.includes('?'))throw Error('Timed out');
  return {meta:{scheme_code:120828},data:[['2020-01-31',100],[anchor,200]]};
 },
 toRows:history=>history.data
});
assert.equal((await fetchPeer(120828,'2020-01-01',anchor)).length,2);
assert.equal(requests.length,2);
assert.match(requests[0],/startDate=/);
assert.match(requests[1],/\/120828$/);
context.peerLoad=null;
context.PRBUSY=false;
context.PR={[cat]:{anchor,coverage:{...coverage,E:{n:'Offline Fund',error:'NAV retrieval failed'}}}};
assert.match(render(),/3 comparable funds/);
assert.match(render(),/Could not load 1 fund history/);

const rateStart=source.indexOf('function selectedPeriodRate');
const rateEnd=source.indexOf('function fundPeriodComparison',rateStart);
const selectedPeriodRate=runInNewContext(source.slice(rateStart,rateEnd)+'\nselectedPeriodRate');
assert.equal(selectedPeriodRate(23131.67/12147.43-1,60).toFixed(2),'13.75');
assert.equal(selectedPeriodRate(1.1668**(1826/365)-1,60).toFixed(2),'16.69');
assert.equal(selectedPeriodRate(.08,6),8);
assert.equal(selectedPeriodRate(null,60),null);

assert.match(render(),/Retry failed funds/);
assert.doesNotMatch(html,/Retry failed funds/);
const renderSip=runInNewContext(source.slice(start,end)+'\n()=>periodPeerTable("Held",periodPeerData("Held","2025-01-31",60,.20,.15),v=>v*100,60,true)',context);
assert.match(renderSip(),/5Y CAGR · Lump-sum comparison/);

const retryStart=source.indexOf('async function peersLoad');
const retryEnd=source.indexOf('const medOf=',retryStart);
const successful=coverage.A;
const retryCalls=[];
const retryContext={
 S:{sc:{Held:'B'},pc:{Held:{cat,code:'B'}}},NH:{Held:{d:[[anchor,200]]}},
 PR:{[cat]:{anchor,coverage:{...coverage,E:{error:'NAV retrieval failed'}},list:{A:{r3:17}}}},
 PRBUSY:false,peerLoad:null,cur:'Held',updatePeersUi(){},save(){},savePR(){},ensureTer(){},
 mfJson:async()=>['A','B','C','D','E'].map(schemeCode=>({schemeCode,schemeCategory:cat,schemeName:schemeCode})),
 categoryPeers:all=>all,addMD:()=> '2020-01-01',
 loadPeerNav:async code=>{retryCalls.push(code);return [['2020-01-01',100],[anchor,200]]},
 peerPeriodReturn:()=>1,peerPeriodSharpe:()=>.5,sipReplay:()=>.4,pStats:()=>({r3:18})
};
await runInNewContext(source.slice(retryStart,retryEnd)+'\npeersLoad("Held",true)',retryContext);
assert.deepEqual(retryCalls,['E']);
assert.equal(retryContext.PR[cat].coverage.A,successful);
assert.equal(retryContext.PR[cat].coverage.E.periods[60],1);
assert.equal(retryContext.PR[cat].list.A.r3,17);
assert.equal(retryContext.PRBUSY,false);
