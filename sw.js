const CACHE_NAME = 'my-portfolio-pwa-v380-fund-intelligence-ratios';
const APP_SHELL = [
  './data/smallcap250-tri-2018-2020.json',
  './js/vendor/pdf.min.js',
  './js/vendor/pdf.worker.min.js',
  './index.html',
  './css/app.css?v=182',
  './js/engines/portfolio.mjs',
  './js/engines/ledger.mjs',
  './js/engines/valuation.mjs',
  './js/engines/allocation.mjs',
  './js/engines/overlap.mjs',
  './js/services/providers/disclosures.mjs',
  './js/engines/planning.mjs',
  './js/engines/goals.mjs',
  './js/engines/wealth.mjs',
  './js/features/wealth-ui.mjs',
  './js/engines/attribution.mjs',
  './js/engines/performance.mjs',
  './js/engines/risk.mjs',
  './js/engines/benchmark.mjs',
  './js/engines/tax.mjs',
  './js/engines/sip.mjs',
  './js/engines/sip-optimization.mjs',
  './js/bootstrap.mjs',
  './js/appearance.js',
  './js/privacy.js',
  './js/features/recovery-ui.mjs',
  './js/features/app-health.mjs',
  './js/core/errors.mjs',
  './js/core/integrity.mjs',
  './js/services/http.mjs',
  './js/services/refresh.mjs',
  './js/features/financial.mjs',
  './js/features/allocation-ui.mjs',
  './js/core/state.mjs',
  './js/core/storage.mjs',
  './js/core/indexed-storage.mjs',
  './js/core/format.mjs',
  './js/services/cache.mjs',
  './js/services/providers/amfi.mjs',
  './js/services/providers/nav-identity.mjs',
  './js/services/providers/mfapi.mjs',
  './js/services/providers/benchmark.mjs',
  './js/services/providers/stocks.mjs',
  './js/services/market-data.mjs',
  './js/services/cache.js',
  './js/core.js',
  './js/analytics.js',
  './js/planning.js',
  './js/controller.js',
  './js/ui/views.mjs',
  './js/ui/events.js',
  './js/tax-prices.js',
  './js/fund-analysis.js',
  './js/market-data.js',
  './js/performance.js',
  './js/app.js',
  './js/register-sw.js',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

const prefix='my-portfolio-pwa-';
const MARKET_CACHE='portfolio-public-market-v1';
const scope=self.registration.scope;
const shell=new Set(APP_SHELL.map(p=>new URL(p,scope).href));
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  try{
   // Stage every required asset before allowing activation. Limit concurrency on mobile.
   for(let i=0;i<APP_SHELL.length;i+=4){
    const results=await Promise.allSettled(APP_SHELL.slice(i,i+4).map(async path=>{
     const url=new URL(path,scope);let last;
     for(let attempt=0;attempt<3;attempt++){
      try{
       const response=await fetch(new Request(url,{cache:'reload'}));
       if(!response.ok||response.type==='opaque')throw new Error('HTTP '+response.status);
       await cache.put(url.href,response);return;
      }catch(error){last=error;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));}
     }
     throw new Error('Required PWA asset '+path+': '+String(last));
    }));
    const failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;
   }
   // Wait for explicit activation or all old clients to close.
  }catch(error){
   console.error('PWA installation failed',error);
   for(const client of await self.clients.matchAll({includeUncontrolled:true}))client.postMessage({type:'PWA_INSTALL_ERROR',message:String(error)});
   await caches.delete(CACHE_NAME);throw error;
  }
 })());
});
self.addEventListener('message',event=>{
 if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
 if(event.data?.type==='GET_VERSION')event.ports[0]?.postMessage(CACHE_NAME);
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(req.mode==='navigate'&&url.pathname===new URL('./recovery.html',scope).pathname)return;
 if(shell.has(url.href)||(req.mode==='navigate'&&url.href.startsWith(scope))){
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>(await cache.match(req))||(req.mode==='navigate'?await cache.match(new URL('./index.html',scope).href):null)||Response.error()));
  return;
 }
 // Cache only explicitly public market endpoints; never arbitrary requests.
 const publicMarket=(url.origin===new URL(scope).origin&&['data/amfi-nav.txt','data/disclosures.json'].some(p=>url.href===new URL(p,scope).href))||(url.origin==='https://api.mfapi.in'&&/^\/mf(?:\/latest|\/\d+(?:\/latest)?)?$/.test(url.pathname))||(url.href==='https://portal.amfiindia.com/spages/NAVAll.txt');
 if(!publicMarket)return;
 if(req.cache==='no-store'||url.searchParams.has('fresh')){event.respondWith(fetch(req));return;}
 // Market data is independent of the versioned application shell.
 event.respondWith((async()=>{const cache=await caches.open(MARKET_CACHE);try{const res=await fetch(req);if(res.ok&&res.type!=='opaque'){try{await cache.put(req,res.clone())}catch{}}return res}catch(e){return (await cache.match(req))||Response.error()}})());
});
