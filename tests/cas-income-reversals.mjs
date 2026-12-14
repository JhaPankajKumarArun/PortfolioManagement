import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../js/controller.js',import.meta.url),'utf8');
const parse=runInNewContext(source.slice(source.indexOf('function cleanName('),source.indexOf("document.addEventListener('click',e=>{if(!e.target.closest('[data-a=caspartial]')"))+'\ncasParse',{
 S:{tx:[]},num:s=>Number(s.replace(/,/g,'')),pd:s=>{const m=s.match(/^(\d+)-Jan-(\d{4})$/);return m?m[2]+'-01-'+m[1].padStart(2,'0'):null},
 today:()=> '2026-12-14',integrity:{blockingIssues:x=>x,auditTransactions:()=>[]}
});
const header=['Folio No: 0001','Synthetic Fund Direct Growth ISIN: INF000000001'];
const buy='01-Jan-2026 Purchase 1000 10 100 10';
const payout=parse([...header,buy,'02-Jan-2026 IDCW payout 50 0 100 10']);
assert.equal(payout.unresolved[0]?.code,'Unsupported cash distribution');
const ambiguous=parse([...header,buy,'02-Jan-2026 Purchase 1200 10 120 20','03-Jan-2026 Reversal (1000) (10) 100 10']);
assert.equal(ambiguous.unresolved[0]?.code,'CAS reversal needs review');
assert.deepEqual(Array.from(ambiguous.fresh,t=>t.price),[100,120]);
const reinvest=parse([...header,buy,'02-Jan-2026 IDCW reinvestment 50 1 50 11']);
assert.equal(reinvest.unresolved[0]?.code,'Unsupported reinvested distribution');

const idcwPurchase=parse([...header,'01-Jan-2026 Purchase - IDCW Option 1000 10 100 10']);
assert.equal(idcwPurchase.unresolved.length,0);
assert.equal(idcwPurchase.fresh[0].units,10);
const expandedPayout=parse([...header,buy,'02-Jan-2026 Income Distribution cum Capital Withdrawal Paid 50']);
assert.equal(expandedPayout.unresolved[0]?.code,'Unsupported cash distribution');
