import assert from 'node:assert/strict';
import {calculatePortfolio} from '../js/engines/portfolio.mjs';
import {redemptionEstimate} from '../js/engines/tax.mjs';
const date='2025-12-12';
const buy={name:'QA',type:'stock',date:'2025-10-01',side:'buy',units:100,price:100};
const S={tx:[buy],px:{QA:200},pxd:{QA:date}};
const preview=()=>redemptionEstimate(S,calculatePortfolio(S,date),date,30,()=>true);
assert.equal(preview().tax,2080);
assert.equal(preview().post,7920);
S.tx[0]={...buy,type:'mf'};
assert.equal(preview().lock,20000);
assert.equal(preview().tax,0);
S.tx[0]={...buy,date:'2022-01-01'};
assert.equal(preview().lt,10000);
assert.equal(preview().tax,0);
S.tx.push({...buy,name:'Sold',date:'2022-01-01'},{...buy,name:'Sold',side:'sell',price:1350});
assert.equal(preview().tax,1300);
S.tx.push({...buy,side:'sell',units:101});
assert.equal(preview().ready,false);

const transitionDate='2024-08-01';
const transitionBuy={...buy,date:'2024-06-01'};
const transition={
 tx:[transitionBuy,{...transitionBuy,name:'Booked'},{...transitionBuy,name:'Booked',side:'sell',date:'2024-07-22',price:200}],
 px:{QA:200},pxd:{QA:transitionDate}
};
const transitionEstimate=redemptionEstimate(transition,calculatePortfolio(transition,transitionDate),transitionDate,30,()=>false);
assert.equal(transitionEstimate.tax,2080);
assert.equal(transitionEstimate.mixedRateApproximation,true);
assert.equal(transitionEstimate.fy,'2024-25');
assert.equal(transitionEstimate.exemption,125000);
const currentDate='2026-12-14';
const current={tx:[buy],px:{QA:200},pxd:{QA:currentDate}};
assert.equal(redemptionEstimate(current,calculatePortfolio(current,currentDate),currentDate,30,()=>false).rulesReview,true);
