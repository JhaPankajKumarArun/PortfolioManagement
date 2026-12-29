import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as integrity from '../js/core/integrity.mjs';
import {fifoLedger} from '../js/engines/ledger.mjs';
import {esc} from '../js/core/format.mjs';
const source=readFileSync(new URL('../js/controller.js',import.meta.url),'utf8');
const ctx={
 S:{tx:[]},IM:{res:null},esc,today:()=> '2026-12-29',integrity
};
const functions=source.slice(source.indexOf('function pd('),source.indexOf('const sd='))+'\n'+
 source.slice(source.indexOf('function importTradeRow('),source.indexOf('function impUI('))+'\n'+
 source.slice(source.indexOf('function cleanName('),source.indexOf("document.addEventListener('click',e=>{if(!e.target.closest('[data-a=caspartial]')"));
const {parse,preview}=runInNewContext(functions+'\n({parse:casParse,preview:impPrev})',ctx);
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

// A fully parsed zero-cash/zero-unit rejection has no financial impact.
const noImpact=parse([...header,buy,'02-Jan-2026 Purchase Rejected 0.00 0.000 100 10']);
assert.equal(noImpact.unresolved.length,0,'An explicitly zero-impact rejection must not block valid purchases');
assert.equal(noImpact.fresh.length,1);
assert.equal(noImpact.skip.length,1);
assert.equal(fifoLedger(noImpact.fresh)[0].units,10);
assert.equal(fifoLedger(noImpact.fresh)[0].cost,1000);
ctx.IM.res=noImpact;assert.match(preview(),/data-a='impgo'/);
assert.match(noImpact.skip[0][1],/zero amount and zero units/i);
const zeroReversal=parse([...header,buy,'02-Jan-2026 Reversal (0.00) (0.000) 100 10']);
assert.equal(zeroReversal.unresolved.length,0);
assert.equal(zeroReversal.fresh.length,1);

// A cash-only, unit-only, unknown, or actual financial reversal must still be reviewed.
for(const [row,amount,units] of [
 ['02-Jan-2026 Reversal (50) 0 100 10',-50,0],
 ['02-Jan-2026 Reversal 0 (1) 100 9',0,-1],
 ['02-Jan-2026 Reversal (1000) (10) 100 0',-1000,-10],
 ['02-Jan-2026 Reversal -50 0 100 10',-50,0],
 ['02-Jan-2026 Reversal −50 0 100 10',-50,0],
 ['02-Jan-2026 Reversal',undefined,undefined],
 ['02-Jan-2026 Reversal 0 0 100',undefined,undefined],
 ['02-Jan-2026 Reversal 0 0 INVALID 10',undefined,undefined],
 ['02-Jan-2026 Reversal , , 100 10',undefined,undefined]
]){
 const result=parse([...header,buy,row]);
 assert.equal(result.unresolved.length,1,row);
 const issue=result.unresolved[0];
 assert.equal(issue.code,'CAS reversal needs review');
 assert.equal(issue.t.amount,amount,row);
 assert.equal(issue.t.units,units,row);
 assert.ok(issue.description.includes('Reversal'));
 assert.equal(result.fresh.length,1);
 ctx.IM.res=result;assert.doesNotMatch(preview(),/data-a='impgo'/);
 if(units===undefined){assert.match(preview(),/Units not recognized/);assert.doesNotMatch(preview(),/· 0 units/)}
 else assert.ok(preview().includes(units+' units'));
}

// The zero-impact entry does not prevent hundreds of valid transactions from import.
const large=parse([...header,...Array.from({length:656},(_,i)=>'01-Jan-2026 Purchase 1000 10 100 '+(10*(i+1))),
 '02-Jan-2026 Rejection 0 0 100 6560']);
assert.equal(large.fresh.length,656);
assert.equal(large.unresolved.length,0);

// An adjacent stamp-duty row cannot be silently detached from a rejection.
const fee=parse([...header,buy,'02-Jan-2026 Rejection 0 0 100 10','02-Jan-2026 Stamp Duty 5']);
assert.equal(fee.unresolved.length,1);
assert.equal(fee.skip.length,0);
// Reimport the unchanged valid purchase; the no-op must not become a ledger entry.
ctx.S.tx=Array.from(noImpact.fresh);
const repeat=parse([...header,buy,'02-Jan-2026 Purchase Rejected 0.00 0.000 100 10']);
assert.equal(repeat.unresolved.length,0);
assert.equal(repeat.fresh.length,0);
assert.equal(repeat.dup,1);
ctx.S.tx=[];
// Escape statement-supplied description/holding fields before displaying them.
ctx.IM.res=parse([...header,buy,'02-Jan-2026 Reversal <img> 5 0 100 10']);
assert.match(preview(),/&lt;img&gt;/);
assert.doesNotMatch(preview(),/<img>/);

const onlyNoop=parse([...header,'01-Jan-2026 Rejection 0 0 0 0']);
assert.equal(onlyNoop.unresolved.length,0);
assert.equal(onlyNoop.fresh.length,0);
ctx.IM.res=onlyNoop;
assert.doesNotMatch(preview(),/data-a='impgo'/);

const inconsistent=parse([...header,buy,'02-Jan-2026 Reversal 0 0 100 9']);
assert.equal(inconsistent.unresolved.length,1,'A contradictory running balance needs review');
assert.equal(inconsistent.skip.length,0);
