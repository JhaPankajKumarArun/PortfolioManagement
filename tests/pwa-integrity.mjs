import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync('sw.js','utf8');
const handlers={},messages=[];
const url='https://example.test/PortfolioManagement/';
let deleted=0,skipped=0,mismatch=true;
const sourceClient={id:'first',url,postMessage:m=>messages.push(m.type)};
let clients=[sourceClient,{id:'second',url,postMessage(){}}];
runInNewContext(source,{
 URL,Request,crypto,Uint8Array,console:{error(){}},
 setTimeout:resolve=>resolve(),
 caches:{open:async()=>({put:async()=>{}}),delete:async()=>{deleted++}},
 fetch:async request=>{
  const path=new URL(request.url).pathname.slice('/PortfolioManagement/'.length);
  return new Response(mismatch&&path==='index.html'?'other release':readFileSync(path));
 },
 self:{registration:{scope:url},addEventListener:(name,fn)=>{handlers[name]=fn},
  clients:{matchAll:async()=>clients},skipWaiting:async()=>{skipped++}}
});
function invoke(event,fields={}){
 let result;
 handlers[event]({...fields,waitUntil:task=>{result=task}});
 return result;
}
await assert.rejects(invoke('install'),/digest/i);
assert.equal(deleted,1);
mismatch=false;
await invoke('install');
await invoke('message',{data:{type:'ACTIVATE_UPDATE'},source:sourceClient});
assert.equal(skipped,0);
assert.ok(messages.includes('PWA_UPDATE_BLOCKED'));
clients=[sourceClient];
await invoke('message',{data:{type:'ACTIVATE_UPDATE'},source:sourceClient});
assert.equal(skipped,1);
