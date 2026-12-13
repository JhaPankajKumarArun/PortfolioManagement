import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {calculateTaxFY,fyOf} from '../js/engines/tax.mjs';
const source=readFileSync(new URL('../js/tax-prices.js',import.meta.url),'utf8');
const start=source.indexOf('function harvest(');
const render=runInNewContext(source.slice(start,source.indexOf('\nfunction ',start+1))+'\nharvest',{
 fyOf,today:()=> '2025-05-01',taxFY:(lots,fy)=>calculateTaxFY(lots,fy,30),
 unreal:()=>[{equityLongTermGain:100000,loss:0}],cr:n=>String(n)
});
const lot={fy:'2025-26',sell:'2025-04-10'};
const gains=[{...lot,bucket:'eqLT',gain:180000,taxableGain:100000},{...lot,bucket:'otLT',gain:-25000}];
const html=render(gains);
assert.match(html,/up to <b>50000<\/b>/);
assert.match(html,/75000 of 125000/);
assert.equal(render([{...gains[0],ledgerValid:false}]),'');
