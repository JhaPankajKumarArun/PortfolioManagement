import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {riskHistPrice,calculateRiskStats} from '../js/engines/risk.mjs';
const name='QA',type='mf',date='2025-03-31',prior='2025-03-28';
const state={tx:[{name,type}],corporateActions:[{name,type,date:'2025-03-30',kind:'split',ratio:2}],px:{QA:100},pxd:{QA:prior}};
const price=d=>riskHistPrice(state,{}, {QA:{d}},date,null,name,type,date);
assert.equal(price([[prior,100]]),null);
assert.equal(price([[prior,100],[date,50]]),50);
state.pxd.QA=date;state.px.QA=51;assert.equal(price([[prior,100]]),51);
const points=Array.from({length:26},(_,i)=>({
 d:new Date(Date.UTC(2022,i+1,0)).toISOString().slice(0,10),
 index:i?150:100,r:i===0?null:i===1?.5:0
}));
const last=points.at(-1).d;
points.push({d:'2024-02-10',r:-.1,index:135});
const stats=calculateRiskStats({points,missing:[]});
assert.equal(stats.monthlyEnd,last);
assert.equal(stats.roll.length,14);
const src=readFileSync(new URL('../js/analytics.js',import.meta.url),'utf8');
const start=src.indexOf('function portfolioRiskTile()');
const tile=runInNewContext(src.slice(start,src.indexOf('\n}',start)+2)+'\nportfolioRiskTile()',
 {paStats:()=>stats,pc:x=>x+'%',fd:x=>x});
assert.match(tile,/Best in available rolling windows[^%]+>50%/);
assert.ok(tile.includes('through '+last));
