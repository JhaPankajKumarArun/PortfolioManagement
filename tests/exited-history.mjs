import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync('js/controller.js','utf8');
const start=src.indexOf('function histList()');
const rows=[
 [{name:'Shared',type:'stock',date:'2024-01-01',side:'sell',units:2,price:100},0],
 [{name:'Shared',type:'mf',date:'2024-01-01',side:'buy',units:3,price:100},1]
];
const html=runInNewContext(src.slice(start,src.indexOf('function histSheet',start))+'\nhistList()',{
 histRows:()=>rows,calc:()=>({open:[rows[1][0]]}),hn:'',hlim:40,esc:String,px:String,inr:String
});
assert.equal((html.match(/class='hrow hrow-exited'/g)||[]).length,1);
assert.match(html,/Exited position/);
