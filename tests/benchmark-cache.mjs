import assert from 'node:assert/strict';
import {mergeBenchmarkRows} from '../js/services/providers/benchmark.mjs';
const old=[['2020-01-01',100],['2025-01-01',200]],fresh=[['2025-01-01',201],['2025-01-02',202]];
assert.deepEqual(mergeBenchmarkRows(old,fresh,'2025-01-02'),[['2020-01-01',100],...fresh]);
assert.throws(()=>mergeBenchmarkRows(old,[['2025-01-01',0],['2025-01-02',202]],'2025-01-02'));
console.log('Benchmark cache merge passed');

const {readFile}=await import('node:fs/promises');
const {loadBenchmark}=await import('../js/services/providers/benchmark.mjs');
const archive=JSON.parse(await readFile(new URL('../data/smallcap250-tri-2018-2020.json',import.meta.url),'utf8'));
const overlap=['2020-11-23',6644.57],ending=['2026-12-11',23131.67];
const fetchBefore=globalThis.fetch;
try{
 globalThis.fetch=async url=>new Response(JSON.stringify(
  String(url).endsWith('smallcap250-tri-2018-2020.json')?archive:
  String(url).endsWith('latest.json')?{}:
  {id:'smallcap250',series:'TRI',source:archive.source,rows:[overlap,ending]}
 ));
 const history=await loadBenchmark('smallcap250',ending[0]);
 assert.deepEqual(history[0],['2018-09-21',6763.82]);
 assert.deepEqual(history.filter(([date])=>date===overlap[0]),[overlap]);
 assert.deepEqual(history.at(-1),ending);
}finally{globalThis.fetch=fetchBefore}
