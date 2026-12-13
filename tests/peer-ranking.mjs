import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../js/fund-analysis.js',import.meta.url),'utf8');
const start=source.indexOf('function periodPeerData');
const end=source.indexOf('document.addEventListener',start);
const anchor='2025-01-31',cat='Equity Scheme - Small Cap Fund';
const coverage={A:{n:'First Fund',periods:{60:.24}},B:{n:'Held Fund'},C:{n:'Third Fund',periods:{60:.10}},D:{n:'New Fund',reasons:{60:'Insufficient history'}}};
const context={S:{pc:{Held:{cat,code:'B'}}},PR:{[cat]:{anchor,coverage,expected:4}},verifiedPeerTer:()=>null,
 officialBenchmark:()=>({name:'Small Cap TRI'}),fundPeersExpanded:true,catShort:s=>s.replace('Equity Scheme - ',''),
 esc:s=>s,pc:n=>n.toFixed(2)+'%',PRBUSY:false,terMessage:''};
const render=runInNewContext(source.slice(start,end)+'\n()=>periodPeerTable("Held",periodPeerData("Held","2025-01-31",60,.20,.15),v=>v===null?null:v*100,60)',context);
const html=render();
assert.match(html,/Small Cap Fund/);
assert.match(html,/Your fund ranks #2 of 3/);
assert.match(html,/5.00 percentage points/);
assert.ok(html.indexOf('Held Fund')<html.indexOf('Small Cap TRI'));
assert.ok(html.indexOf('Small Cap TRI')<html.indexOf('Third Fund'));
assert.match(html,/Same category · 1 without a 5Y return/);
assert.match(html,/Insufficient history/);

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
assert.match(loading,/Ranking pending/);
assert.doesNotMatch(loading,/Your fund · #|Refresh the comparison/);
