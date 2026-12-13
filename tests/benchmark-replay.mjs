import assert from 'node:assert/strict';
import {calculateBenchmark} from '../js/engines/benchmark.mjs';
const dates=['2025-01-01','2025-01-02','2025-01-05','2025-01-11'];
const [a,b,c,d]=dates,quotes=dates.map(date=>[date,100]);
const trade=(date,side='buy',price=100,name='A')=>({date,side,name,price,type:'stock',units:1});
const portfolio={points:[{d:a},{d}]},day=d=>Date.parse(d)/864e5;
const replay=tx=>calculateBenchmark(quotes,portfolio,tx,day);
const sale=trade(b,'sell',200);
assert.equal(replay([trade(a),sale,trade(c,'buy',200,'B')]).ready,false);
for(const tx of [[trade(a),sale,trade(b,'buy',200,'B')],[trade(b,'buy',200,'B'),trade(a),sale]]){
 const result=replay(tx);
 assert.equal(result.ready,true);
 assert.equal(result.ret,0);
}
