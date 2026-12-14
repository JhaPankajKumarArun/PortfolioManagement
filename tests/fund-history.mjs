import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {xirr} from '../js/engines/portfolio.mjs';
const src=readFileSync(new URL('../js/fund-analysis.js',import.meta.url),'utf8');
const {bmAt,pStats,addMD,strictBenchmarkReplay}=runInNewContext(
 src.slice(src.indexOf('function bmAt'),src.indexOf('function chartBenchmarkReplay'))+
 src.slice(src.indexOf('const catShort'),src.indexOf('async function mfJson'))+
 '({bmAt,pStats,addMD,strictBenchmarkReplay})',
 {xirr,RF:.065,officialBenchmark:()=>({verifiedAsOf:'2020-01-01'}),officialRows:()=>[['2024-01-01',100],['2025-03-01',130]]});
const rows=[['2024-01-01',100],['2025-03-01',130]];
assert.equal(bmAt(rows,'2024-01-08'),100);
assert.equal(bmAt(rows,'2024-01-09'),null);
assert.equal(strictBenchmarkReplay('A',{open:[{name:'A',type:'mf',flows:[['2025-01-01',-100]],valuation:{date:'2025-03-01'}}]}),null);
const monthly=Array.from({length:37},(_,i)=>[addMD('2025-02-28',i-36),100]);
assert.equal(pStats(monthly).r1,0);
assert.ok(Math.abs(pStats(monthly).s3)<1e-7);
monthly.splice(24,1);
assert.equal(pStats(monthly).r1,null);
assert.equal(pStats(monthly).s3,null);

const comparison = {open:[{name:'A',type:'mf',flows:[['2024-01-01',-9000]],valuation:{date:'2025-05-01'}}]};
const compare = runInNewContext(
 src.slice(src.indexOf('function bmAt'),src.indexOf('function refreshBm'))+'\n(n,C)=>[chartBenchmarkValue(n,C),factsheetIntelligence(n)]',
 {
  fp:'MAX',officialBenchmark:()=>({name:'NIFTY 500 TRI',verifiedAsOf:'2024-05-01'}),
  officialRows:()=>[['2024-05-01',100],['2025-05-01',120]],
  fundPts:()=>[{v:10000}],fd:d=>d,xirr,pc:n=>String(n),cr:n=>String(n),esc:s=>s,
  calc:()=>comparison,S:{sc:{A:'1'}},factsheetCatalog:{1:{verifiedAsOf:'2025-04-30'}},expenseCard:()=>''
 });
const [hero,facts]=compare('A',comparison);
assert.match(hero,/NIFTY 500 TRI/);
assert.match(hero,/>Partial</);
assert.match(hero,/<strong>12000<\/strong>/);
assert.doesNotMatch(hero,/2025-05-01/);
assert.match(hero,/XIRR/);
assert.doesNotMatch(facts,/Your benchmark comparison|Benchmark TRI value/);
assert.match(facts,/Official benchmark/);
comparison.open[0].flows=[['2024-05-01',-10000]];
assert.doesNotMatch(compare('A',comparison)[0],/partial/);
comparison.open[0].valuation.estimated=true;
assert.equal(compare('A',comparison)[0],'');

const fullReplay=runInNewContext(
 src.slice(src.indexOf('function bmAt'),src.indexOf('function chartBenchmarkReplay'))+'\nstrictBenchmarkReplay',
 {officialBenchmark:()=>({verifiedAsOf:'2026-11-30'}),
 officialRows:()=>[['2018-09-21',6763.82],['2026-12-11',23131.67]]});
const since2018={open:[{name:'A',type:'mf',flows:[['2018-09-21',-10000]],valuation:{date:'2026-12-11'}}]};
const replay=fullReplay('A',since2018);
assert.equal(replay.events[0][0],'2018-09-21');
assert.ok(Math.abs(replay.bv-10000*23131.67/6763.82)<1e-8);

const periodsStart=src.indexOf('function chartBenchmarkValue');
const periodsEnd=src.indexOf('function factsheetIntelligence',periodsStart);
const selectStart=src.indexOf("document.addEventListener('click',e=>{const el=e.target.closest('[data-s],[data-fp]')");
const nodes=Object.fromEntries(['#fchw','#fund-chart-return','#fund-hero-return','#tri-summary','#tri-hero'].map(id=>[id,{}]));
const holding={open:[{name:'A',type:'mf',xirr:8,flows:[]}]};
const periodContext={
 fp:'MAX',cur:'A',PERS:['1M','3M','MAX'],xirr,esc:s=>s,pc:n=>n.toFixed(2)+'%',
 fd:d=>d,cr:n=>String(n),$:id=>nodes[id],calc:()=>holding,fundChart:()=> 'chart',
 fundPts:(_,period)=>[{d:period==='1M'?'2025-02-01':'2024-12-01',v:period==='1M'?110:100},{d:'2025-03-01',v:112}],
 chartBenchmarkReplay:()=>({start:'2024-12-01',end:'2025-03-01',b:{name:'TRI'},bv:115,
  rows:[['2024-12-01',100],['2025-02-01',105],['2025-03-01',115]],path:[['2024-12-01',1]],events:[['2024-12-01',-100]]}),
 document:{addEventListener:(_,listener)=>{periodContext.click=listener}}
};
runInNewContext(src.slice(src.indexOf('function bmAt'),src.indexOf('function strictBenchmarkReplay'))+
 src.slice(periodsStart,periodsEnd)+src.slice(selectStart,src.indexOf('\n',selectStart)),periodContext);
const fixedBenchmark=runInNewContext('chartBenchmarkValue("A",calc())',periodContext);
nodes['#tri-hero'].innerHTML=fixedBenchmark;
const select=value=>periodContext.click({target:{closest:()=>({dataset:{fp:value}})}});
select('1M');
assert.match(nodes['#fund-chart-return'].innerHTML,/Your 1M return/);
assert.match(nodes['#tri-summary'].innerHTML,/TRI 1M return/);
assert.match(nodes['#fund-chart-return'].innerHTML,/<b>1\.82%<\/b>/);
assert.match(nodes['#tri-summary'].innerHTML,/<b>9\.52%<\/b>/);
assert.equal(nodes['#tri-hero'].innerHTML,fixedBenchmark);
assert.equal(runInNewContext('chartBenchmarkValue("A",calc())',periodContext),fixedBenchmark);
const first=nodes['#tri-summary'].innerHTML;
select('3M');
assert.equal(nodes['#tri-hero'].innerHTML,fixedBenchmark);
assert.notEqual(nodes['#tri-summary'].innerHTML.match(/<b>(.*?)<\/b>/)[1],first.match(/<b>(.*?)<\/b>/)[1]);
select('MAX');
assert.equal(nodes['#fund-chart-return'].innerHTML,'');
assert.equal(nodes['#tri-summary'].innerHTML,'');

const rebase=runInNewContext(
 src.slice(src.indexOf('function rebaseFundSeries'),src.indexOf('function performanceChart'))+'\nrebaseFundSeries');
const rebased=rebase([
 {d:'2025-01-01',fund:90,index:null},
 {d:'2025-01-02',fund:100,index:200},
 {d:'2025-01-03',fund:null,index:210},
 {d:'2025-01-04',fund:110,index:180}
]);
assert.equal(rebased[0].d,'2025-01-02');
assert.equal(rebased[0].fund,0);
assert.equal(rebased[0].index,0);
assert.equal(rebased[1].fund,null);
assert.equal(rebased[2].fund.toFixed(2),'10.00');
assert.equal(rebased[2].index.toFixed(2),'-10.00');
