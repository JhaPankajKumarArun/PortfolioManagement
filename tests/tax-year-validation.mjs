import assert from 'node:assert/strict';
import {calculateTaxFY} from '../js/engines/tax.mjs';
const lot={fy:'2025-26',sell:'2025-05-01',bucket:'eqST',gain:10000};
assert.equal(calculateTaxFY([lot],lot.fy,30).tax,2080);
for(const fy of ['2025-99','2025-25','2025-27']){
 const result=calculateTaxFY([{...lot,fy}],fy,30);
 assert.equal(result.ready,false);assert.equal(result.tax,null);
}
for(const sell of ['2024-05-01','2025-02-30','2025-13-01','invalid',undefined]){
 const result=calculateTaxFY([{...lot,sell}],lot.fy,30);
 assert.equal(result.ready,false);assert.equal(result.tax,null);
}
assert.equal(calculateTaxFY([{...lot,sell:'2026-03-31'}],lot.fy,30).ready,true);
assert.equal(calculateTaxFY([{...lot,sell:'2025-04-01'}],lot.fy,30).ready,true);
