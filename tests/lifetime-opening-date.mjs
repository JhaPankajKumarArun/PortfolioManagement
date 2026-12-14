import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { calculatePerformance } from '../js/engines/performance.mjs';

const transactions = [{ date: '2026-11-01', name: 'Example', type: 'mf', side: 'buy', units: 10, price: 100 }];
const dnum = date => Date.parse(date) / 864e5;
const source = readFileSync(new URL('../js/performance.js', import.meta.url), 'utf8');
const getPeriod = runInNewContext(
 source.slice(source.indexOf('const dayAdd'), source.indexOf("document.addEventListener('click'")) + '\nperfGet',
 {
  S: { tx: transactions }, dnum, today: () => '2026-11-02',
  perfEnd: () => '2026-11-02',
 },
);
const period = getPeriod({ tv: 1100, netInvested: 1000, lifetimeGain: 100, open: [], all: [] }, 'All');
const historical = calculatePerformance({
 S: { tx: transactions }, pxAt: (_, __, date) => date === '2026-11-01' ? 100 : 110,
 navCovers: () => true, dnum,
}, period.start, period.end);

assert.equal(period.start, '2026-10-31', 'Lifetime history opens immediately before the first cash flow');
assert.equal(historical.v0, 0);
assert.equal(historical.moneyIn, 1000);
assert.equal(historical.v1, 1100);
assert.equal(historical.gain, 100);
console.log('Lifetime opening date reconciles');
