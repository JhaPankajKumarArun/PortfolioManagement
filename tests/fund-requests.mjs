import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('js/fund-analysis.js','utf8');
const start=source.indexOf('let factsheetCatalog=');
const end=source.indexOf('\n}',source.indexOf('async function ensureBenchmarkMappings'))+2;
const calls=[],open=['A','B','C','D','E'].map(name=>({name,type:'mf'}));
let saved;
const ctx={S:{sc:{A:'123',B:'124',C:'125',D:'123',E:'../bad'}},calc:()=>({open}),
 AbortController,setTimeout,clearTimeout,esc:String,console:{warn(){}},
 pwGet:async()=>({data:{schemes:{124:{verifiedAsOf:'2026-08-31'}}}}),
 pwPut:async(id,kind,data)=>{saved=data.schemes},
 fetch:async(url,opts)=>{
  calls.push(url);
  assert.equal(opts.credentials,'omit');
  if(url.endsWith('124.json'))return {ok:false,status:404};
  const code=url.match(/(\d+)\.json$/)[1];
  return {ok:true,json:async()=>({schema:1,amfiCode:code,isins:['INF123'],latestReportingDate:code==='125'?null:'2026-10-31',
   snapshots:{'2026-10-31':{benchmark:'NIFTY 500 TRI',benchmarkStatus:'conflicting',fieldQuality:{beta:'validated',aum:'conflicting',holdings:'not_applicable'},conflictingMetrics:['aum'],metricSources:{beta:'Fixture document'},metrics:{beta:{value:1},aum:{value:1234}}}},expenseHistory:{'2026-11-30':{metrics:{directTER:{unit:'%',value:0.42}}}}})};
 }};
vm.runInNewContext(source.slice(start,end),ctx);
await ctx.ensureBenchmarkMappings();
await ctx.ensureBenchmarkMappings();
assert.equal(calls.length,3);
assert.ok(calls.every(url=>url.includes('/api/v1/funds/')));
assert.equal(saved['123'].metrics.beta.value,1);
assert.equal(saved['124'].verifiedAsOf,'2026-08-31');
assert.match(ctx.expenseCard(saved['125'].expenseHistory),/0.42%/);
assert.equal(saved['125'].verifiedAsOf,undefined);

assert.equal(saved['123'].name,null);
assert.equal(saved['123'].benchmarkStatus,'conflicting');
assert.equal(saved['123'].metrics.aum,undefined);
assert.equal(saved['123'].fieldQuality.holdings,'not_applicable');
assert.equal(saved['123'].metricSources.beta,'Fixture document');
