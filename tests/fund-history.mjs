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
 src.slice(src.indexOf('function bmAt'),src.indexOf('function refreshBm'))+'\n(n,C)=>bmCard(n,bmCompare(n,C))',
 {
  officialBenchmark:()=>({name:'NIFTY 500 TRI',verifiedAsOf:'2024-05-01'}),
  officialRows:()=>[['2024-05-01',100],['2025-05-01',120]],
  fundPts:()=>[{v:10000}],fd:d=>d,xirr,pc:n=>String(n),cr:n=>String(n),esc:s=>s,
  calc:()=>comparison,S:{sc:{A:'1'}},factsheetCatalog:{1:{verifiedAsOf:'2025-04-30'}},expenseCard:()=>''
 });
const card=compare('A',comparison);
assert.match(card,/Benchmark value \(partial\)<\/small><b>12000/);
assert.match(card,/2024-05-01 – 2025-05-01/);
assert.doesNotMatch(card,/Unavailable/);
comparison.open[0].flows=[['2024-05-01',-10000]];
assert.match(compare('A',comparison),/Benchmark value<\/small><b>12000/);
comparison.open[0].valuation.estimated=true;
assert.match(compare('A',comparison),/Benchmark value<\/small><b>Unavailable/);

comparison.open[0].valuation.estimated=false;
comparison.open[0].flows=[['2024-01-01',-9000]];
const showSummary=runInNewContext(
 src.slice(src.indexOf('function bmAt'),src.indexOf('function bmCard'))+'\nchartBenchmarkSummary',
 {officialBenchmark:()=>({name:'NIFTY 500 TRI',verifiedAsOf:'2024-05-01'}),
 officialRows:()=>[['2024-05-01',100],['2025-05-01',120]],
 fundPts:(_,period,[date])=>[{v:date==='2024-05-01'?10000:11500}],
 fd:d=>d,xirr,pc:n=>n.toFixed(2)+'%',esc:s=>s});
const summary=showSummary('A',comparison);
assert.match(summary,/Matched period · 2024-05-01 – 2025-05-01/);
assert.match(summary,/Your fund XIRR for this period<b>15.00%/);
assert.match(summary,/XIRR \(partial\)<b>20.00%/);
