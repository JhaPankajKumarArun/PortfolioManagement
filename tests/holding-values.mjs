import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {fifoLedger} from '../js/engines/ledger.mjs';
import {calculatePortfolio} from '../js/engines/portfolio.mjs';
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
