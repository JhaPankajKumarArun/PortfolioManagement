import {chromium,webkit} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const url='https://jhapankajkumararun.github.io/PortfolioManagement/';
const expected=readFileSync('sw.js','utf8').match(/const CACHE_NAME = '([^']+)'/)[1];
let deployed=false;
for(let i=0;i<30;i++){try{const r=await fetch(url+'sw.js?verify='+Date.now(),{cache:'no-store'});if(r.ok&&(await r.text()).includes(expected)){deployed=true;break}}catch{}await new Promise(r=>setTimeout(r,10000))}
assert.ok(deployed,'Expected service worker not deployed: '+expected);
for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{if(!localStorage.getItem('portfolio-v1'))localStorage.setItem('portfolio-v1',JSON.stringify({tx:[{type:'stock',side:'buy',name:'QA Stock',date:'2024-01-01',units:10,price:100}],px:{'QA Stock':120},pxd:{'QA Stock':'2024-02-01'},goals:[]}))});
 await page.goto(url);await page.locator('.overview-hero').waitFor();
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
 await context.setOffline(true);
 try{await page.reload({waitUntil:'domcontentloaded',timeout:20000});await page.locator('.overview-hero').waitFor({timeout:20000});}
 catch(e){throw new Error(engine.name()+' offline navigation failed despite cached shell: '+e.message);}
 assert.ok(await page.locator('#app').innerText());
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx.length),1);
 assert.deepEqual(errors,[]);
 console.log('Live URL passed: '+engine.name()+' '+version);
 }finally{await browser.close()}
}
