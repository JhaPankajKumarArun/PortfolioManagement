import {test,expect} from '@playwright/test';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {once} from 'node:events';

test('verified release upgrade waits for the other tab and preserves saved transactions',async({page,context})=>{
 const html=readFileSync('index.html','utf8'),worker=readFileSync('sw.js','utf8');
 const nextHTML=html.replace('>v402</small>','>Upgrade fixture</small>');
 const digest=createHash('sha256').update(nextHTML).digest('hex');
 const nextWorker=worker.replace(/const CACHE_NAME = '[^']+'/,"const CACHE_NAME = 'my-portfolio-pwa-upgrade-fixture'")
  .replace(/("\.\/index\.html":")[a-f0-9]+/,(_,prefix)=>prefix+digest);
 let next=false;
 const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',png:'image/png',json:'application/json'};
 const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  try{
   const body=path==='sw.js'&&next?nextWorker:path==='index.html'&&next?nextHTML:readFileSync(path);
   res.writeHead(200,{'Content-Type':mime[path.split('.').at(-1)]||'application/octet-stream','Cache-Control':'no-store'});
   res.end(body);
  }catch{res.writeHead(404);res.end()}
 });
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const tx=[{name:'Local fixture',type:'stock',side:'buy',date:'2025-01-01',units:3,price:100}];
 await context.addInitScript(data=>{if(!localStorage.getItem('portfolio-v1'))localStorage.setItem('portfolio-v1',JSON.stringify(data))},{tx,px:{},goals:[]});
 let other;
 try{
  await page.goto(origin);
  await expect(page.locator('.overview-hero')).toBeVisible();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  other=await context.newPage();
  await other.goto(origin);
  await expect(other.locator('.overview-hero')).toBeVisible();
  next=true;
  await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
  await expect(page.locator('#pwa-update-status')).toContainText('New application version ready');
  const update=page.getByRole('button',{name:'Update & reload'});
  page.once('dialog',dialog=>dialog.accept());
  await update.click();
  await expect(page.locator('#pwa-update-status')).toContainText('Close other PortfolioManagement windows');
  await other.close();
  page.once('dialog',dialog=>dialog.accept());
  await update.click();
  await expect(page.getByLabel('Application build')).toHaveText('Upgrade fixture');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(tx);
 }finally{
  await other?.close().catch(()=>{});
  server.closeAllConnections();
  server.close();
 }
});
