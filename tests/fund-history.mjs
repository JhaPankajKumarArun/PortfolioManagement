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
