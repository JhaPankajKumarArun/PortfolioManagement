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

// Rejected SIP allotments are cancelled, never FIFO redemptions. Synthetic amounts.
const sipBuy='05-Jan-2026 Systematic Investment (1) 2499.50 125.125 19.976 135.125';
const sipReject='09-Jan-2026 Systematic Investment Rejection (1) (2499.50) (125.125) 19.976 10';
const cancellation=parse([...header,buy,sipBuy,sipReject]);
assert.equal(cancellation.unresolved.length,0,'A fully matched failed SIP must not block CAS import');
assert.equal(cancellation.fresh.length,1);
const ledger=fifoLedger(cancellation.fresh)[0];
assert.equal(ledger.units,10);
assert.equal(ledger.cost,1000);
assert.equal(ledger.sales.length,0);
assert.equal(ledger.flows.length,1);
assert.equal(cancellation.skip.length,2);
ctx.IM.res=cancellation;
assert.match(preview(),/data-a='impgo'/);
assert.match(preview(),/Cancelled SIP/i);

// Reject insufficient evidence even when the label says rejected SIP.
for(const rows of [
 [buy,sipReject], // purchase is missing
 [buy,sipBuy,sipReject.replace('19.976 10','20.000 10')], // different NAV
 [buy,sipBuy,sipReject.replace('19.976 10','19.976 11')], // wrong reported balance
 [buy,sipBuy,'06-Jan-2026 Redemption (100) (5) 20 130.125',sipReject.replace('19.976 10','19.976 5')], // intervening sale
 [buy,sipBuy,'06-Jan-2026 Systematic Investment (2) 2499.50 125.125 19.976 260.250',sipReject.replace('19.976 10','19.976 135.125')], // ambiguous duplicate SIP
 [buy,sipBuy,'Folio No: 0002',header[1],sipReject], // wrong folio
]){
 const result=parse([...header,...rows]);
 assert.ok(result.unresolved.length>0,rows.join('\n'));
 assert.ok(result.unresolved.some(x=>x.code==='CAS reversal needs review'));
 assert.equal(result.skip.length,0);
 ctx.IM.res=result;
 assert.doesNotMatch(preview(),/data-a='impgo'/);
}
const otherPurchase='07-Jan-2026 Purchase 200 10 20 145.125';
const laterBuy=parse([...header,buy,sipBuy,otherPurchase,sipReject.replace('19.976 10','19.976 20')]);
assert.equal(laterBuy.unresolved.length,0);
assert.equal(laterBuy.fresh.length,2);
assert.equal(fifoLedger(laterBuy.fresh)[0].units,20);
assert.equal(fifoLedger(laterBuy.fresh)[0].cost,1200);

// If original trade carries a possible fee, do not discard it automatically.
const feeLines=[...header,buy,sipBuy,'05-Jan-2026 Stamp Duty 0.50',sipReject];
const feeReview=parse(feeLines);
assert.equal(feeReview.unresolved.length,1);
assert.equal(feeReview.unresolved[0].confirmNoNetCharge.fee,0.50);
assert.equal(feeReview.fresh.length,2);
ctx.IM.res=feeReview;
assert.match(preview(),/Confirm failed SIP/);
assert.doesNotMatch(preview(),/data-a='impgo'/);
const feeConfirmed=parse(feeLines,[feeReview.unresolved[0].line]);
assert.equal(feeConfirmed.unresolved.length,0);
assert.equal(feeConfirmed.fresh.length,1);
assert.equal(fifoLedger(feeConfirmed.fresh)[0].cost,1000);
assert.equal(feeConfirmed.casReviewLines,undefined);
const amountReview=parse([...header,buy,sipBuy,sipReject.replace('2499.50','2499.00')]);
assert.equal(amountReview.unresolved.length,1);
assert.ok(amountReview.unresolved[0].confirmNoNetCharge);
assert.equal(parse([...header,buy,sipBuy,sipReject.replace('2499.50','2499.00')],[amountReview.unresolved[0].line]).unresolved.length,0);

// Reimporting a corrected statement is idempotent. A previously persisted
// provisional purchase cannot be silently removed by a CAS preview.
ctx.S.tx=Array.from(cancellation.fresh);
const repeatedCancellation=parse([...header,buy,sipBuy,sipReject]);
assert.equal(repeatedCancellation.unresolved.length,0);
assert.equal(repeatedCancellation.fresh.length,0);
assert.equal(repeatedCancellation.dup,1);
ctx.S.tx=[];
ctx.S.tx=Array.from(parse([...header,buy,sipBuy]).fresh);
const storedPurchase=parse([...header,buy,sipBuy,sipReject]);
assert.equal(storedPurchase.unresolved.length,1);
assert.match(storedPurchase.unresolved[0].reason,/already saved/);
assert.equal(storedPurchase.unresolved[0].confirmNoNetCharge,undefined);
assert.equal(ctx.S.tx.length,2);
ctx.S.tx=[];

// 656 parsed purchases, one cancelled provisional SIP: 655 genuine investments.
const history=Array.from({length:655},(_,i)=>'01-Jan-2026 Purchase 1000 10 100 '+(10*(i+1)));
const largeRejection=parse([...header,...history,
 sipBuy.replace('135.125','6675.125'),
 sipReject.replace('19.976 10','19.976 6550')]);
assert.equal(largeRejection.fresh.length,655);
assert.equal(largeRejection.unresolved.length,0);
assert.equal(largeRejection.skip.length,2);
assert.equal(fifoLedger(largeRejection.fresh)[0].units,6550);
assert.equal(fifoLedger(largeRejection.fresh)[0].cost,655000);

// A repeated scheme heading at a PDF page break must not defeat an otherwise exact match.
const pageBreak=parse([...header,buy,sipBuy,header[1],sipReject]);
assert.equal(pageBreak.unresolved.length,0);
assert.equal(pageBreak.fresh.length,1);
