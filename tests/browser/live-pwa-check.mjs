import {chromium,webkit} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import {once} from 'node:events';
async function networkGate(){
 let blocked=false;const sockets=new Set();
 const track=s=>{sockets.add(s);s.on('close',()=>sockets.delete(s));s.on('error',()=>s.destroy());};
 const server=http.createServer((req,res)=>{res.writeHead(502);res.end();});
 server.on('connection',track);
 server.on('connect',(req,client,head)=>{
  if(blocked){client.destroy();return;}
  const target=new URL('https://'+req.url);
  const upstream=net.connect(Number(target.port||443),target.hostname);track(upstream);
  upstream.once('connect',()=>{if(blocked){upstream.destroy();client.destroy();return;}client.write('HTTP/1.1 200 Connection Established\r\n\r\n');if(head.length)upstream.write(head);client.pipe(upstream);upstream.pipe(client);});
  upstream.on('close',()=>client.destroy());client.on('close',()=>upstream.destroy());
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 return {url:'http://127.0.0.1:'+server.address().port,block(){blocked=true;for(const s of sockets)s.destroy()},close(){for(const s of sockets)s.destroy();server.close()}};
}
const url='https://jhapankajkumararun.github.io/PortfolioManagement/';
const expected=readFileSync('sw.js','utf8').match(/const CACHE_NAME = '([^']+)'/)[1];
let deployed=false;
for(let i=0;i<30;i++){try{const r=await fetch(url+'sw.js?verify='+Date.now(),{cache:'no-store'});if(r.ok&&(await r.text()).includes(expected)){deployed=true;break}}catch{}await new Promise(r=>setTimeout(r,10000))}
assert.ok(deployed,'Expected service worker not deployed: '+expected);
for(const engine of [chromium,webkit]){
 const gate=await networkGate();
 const browser=await engine.launch({proxy:{server:gate.url}});
 try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.stack||e.message)});
 page.on('requestfailed',r=>console.error('REQUEST FAILED',r.url(),r.failure()?.errorText));
 page.on('response',r=>{if(r.status()>=400)console.error('HTTP ERROR',r.status(),r.url())});
 page.on('console',m=>{if(m.type()==='error')console.error('BROWSER ERROR',m.text())});
 await page.addInitScript(()=>{if(!localStorage.getItem('portfolio-v1'))localStorage.setItem('portfolio-v1',JSON.stringify({tx:[{type:'stock',side:'buy',name:'QA Stock',date:'2024-01-01',units:10,price:100}],px:{'QA Stock':120},pxd:{'QA Stock':'2024-02-01'},goals:[]}))});
 try{await page.goto(url);await page.locator('.overview-hero').waitFor();}catch(e){console.error('STARTUP DIAGNOSTICS',engine.name(),page.url(),await page.title(),await page.locator('body').innerText().catch(()=>''),errors);throw e;}
 for(const tab of ['home','list','insights','planning','more']){
 await page.locator('#tabs button[data-t="'+tab+'"]').click();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Live horizontal overflow: '+tab);
 }
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const version=await page.evaluate(()=>new Promise(resolve=>{const channel=new MessageChannel();channel.port1.onmessage=e=>resolve(e.data);navigator.serviceWorker.controller.postMessage({type:'GET_VERSION'},[channel.port2])}));
 assert.equal(version,expected);
 // WebKit's network-offline emulation can abort navigation before the service worker runs.
 // Verify the deployed shell independently, then test actual offline reload.
 const cached=await page.evaluate(async version=>{const c=await caches.open(version);return !!(await c.match(new URL('index.html',location.href)))},version);
 assert.ok(cached,'Deployed offline shell missing');
 gate.block();
 const probe=await context.request.get(url+'?offline-probe='+Date.now(),{timeout:5000}).then(()=>false,()=>true);
 assert.ok(probe,'Network gate did not block origin');
 try{await page.reload({waitUntil:'domcontentloaded',timeout:20000});await page.locator('.overview-hero').waitFor({timeout:20000});}
 catch(e){throw new Error(engine.name()+' offline navigation failed despite cached shell: '+e.message);}
 assert.ok(await page.locator('#app').innerText());
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx.length),1);
 assert.deepEqual(errors,[]);
 console.log('Live URL passed: '+engine.name()+' '+version);
 }finally{await browser.close();gate.close()}
}
