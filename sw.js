const CACHE_NAME = 'my-portfolio-pwa-v420-daily-performance-panel';
const APP_SHELL = [
  './data/smallcap250-tri-2018-2020.json',
  './js/vendor/pdf.min.mjs',
  './js/vendor/pdf.worker.min.mjs',
  './index.html',
  './css/app.css?v=195',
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

const SHELL_SHA256 = {"./data/smallcap250-tri-2018-2020.json":"346fecbb909d8d79d8d404034ff2894acfa61284821d563c08a063758f6fe8b8","./js/vendor/pdf.min.mjs":"522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42","./js/vendor/pdf.worker.min.mjs":"b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31","./index.html":"a4116b4f9ec7ed83473fbc141cf40ee1bf848e871a71a1aa9dc85e5ce2a8fc27","./css/app.css?v=195":"1c5c952a3149b07805456ade289a5f34130d5901ca3d1a064a06dd6d6ebc3e55","./js/engines/portfolio.mjs":"ec370df05b6f5b4371c6358ea486fe8a51b9454542711a5e6035d95c2707940b","./js/engines/ledger.mjs":"24b8a8691bed561453aa6fb6776420e4e5f721667d9431fdec99ebcaa5c84556","./js/engines/valuation.mjs":"b551dc2374cc4e9013999bbbc380f7ac01ad0c4cc943408dae247ddd8d75d43c","./js/engines/allocation.mjs":"ed29f84fa20cbd28af30fd06429aa9788caafd3f135e8dc47460aebf45e7e8ac","./js/engines/overlap.mjs":"f0ee2a6655cc784c5dcca95e654b671ac56f55713c0e237b4bfde0970153175c","./js/services/providers/disclosures.mjs":"d0b3e49aeb411a2a5b4698e55ff3cdb7e4758cfad7cd8dd55a3a02756aee626f","./js/engines/planning.mjs":"01a1bc336c2cba6df57aa9f340d408d4da978f46eab4d3ed6daa2196937861ed","./js/engines/goals.mjs":"95ffd17aeae8005234edbba165be944fe43795e146030d649c3341412e0b1634","./js/engines/wealth.mjs":"988c99b9e3b093fde949e2533666795f41f763c939700229bbbcae176cf91268","./js/features/wealth-ui.mjs":"1c08f40963648784f3899d7ee94eeefc6d8842b75e5c30686067928b28a44635","./js/engines/attribution.mjs":"8e8b19b422076c1c9b987a43ce358b1316db9f5530302de1c4ba2e6bfd8535bf","./js/engines/performance.mjs":"8b1d13e9884bae22503dfe9d7df7b3742cdafbc54f0638ce460c28ace0d2e44b","./js/engines/risk.mjs":"c49ca9590fdc6f87b9859081d1e119de764b6a3c43cc226c6ef471f60760e268","./js/engines/benchmark.mjs":"2aba0cef992252e859f1f54ae72285977444769af45800aefc50da2a3c72f662","./js/engines/tax.mjs":"5657619c9b2fb7792fc7fc4a66b29b70ce6754871939a29f25cbdf39400f5fed","./js/engines/sip.mjs":"6cf9cf61f408883796c929d225f3209cca913dbaa0a8d3ede6a1d2b69ca5ec3b","./js/engines/sip-optimization.mjs":"bbf7192011185f7e5d2f199012ee5ce549f0270ea4f9f990ed081ec4d4e4aab3","./js/bootstrap.mjs":"81373a4e450683942c0326ffe89ebe93a9376283fbfd962cdb86d5dd5eac5c7f","./js/appearance.js":"0b950a8f6885bb4aef3b132e88c51f5393fff2b21212731fd8f0dee53068263c","./js/privacy.js":"c25d43f51d2a906d1c45edb92d484158f64b48fc78ac75794b0d374f99909d5c","./js/features/recovery-ui.mjs":"e729db4b47882e2ac77b9b7ebbb1c80d11d14770d0b9db110832160acb62d7e4","./js/features/app-health.mjs":"c7ad8156a7de09ae9ba6525d368300caf268b34ae93984a9ae27e285ee7eedfa","./js/core/errors.mjs":"f4a4cf64d36790d84f34b24ade495043a609b53a4341ec42b95ac1e5c6cddd45","./js/core/integrity.mjs":"4e04118ef86504ba1671bb9954121f26f4f6c8ff4e530192c33ae6eab298e3a9","./js/services/http.mjs":"aafc361cfa3a18ec6053b5fc84566128f9d32acb3e36088e71b0132f23dce167","./js/services/refresh.mjs":"9a94b1e726d9895b6df5b3b2379d011ed4ac5545dc35db61206c02ffb350fa18","./js/features/financial.mjs":"88dda9f8a55d2c1567031171404f01a15fee76418aa34a8f801725ec42f11c8f","./js/features/allocation-ui.mjs":"05b212a69a5086b1cda406e56fc55db5488238341905208e30d658b942e05f24","./js/core/state.mjs":"a805104aa6872a8abcfe7c209ed582b8be660c9f1fd70d0022497afd4c9151a8","./js/core/storage.mjs":"99bce87ba936ebe19f3cbddd4afa967652bbca33811e2be5ae765a3bbe04e7bf","./js/core/indexed-storage.mjs":"d218bc375aafe8a8677346f7cf4fafff2c002dfdbf5f9b982382194b66086b1a","./js/core/format.mjs":"4f67a874b76b0dfd632746360fe7a21f968015519f602bbb7cccdf781c3dae2d","./js/services/cache.mjs":"84ec9e4fdaa2269c157ebec611f76ac146c1add730590b7d1a591669b82f1fc6","./js/services/providers/amfi.mjs":"0f42e41ae8a0b545a15a8d2b486bf657c78dd406d2f70711c32dff845bc7bd45","./js/services/providers/nav-identity.mjs":"8490c1fbc571fb6a39d9be2a514021e9b05bcc5341ad06b479b6e56e7e99ee7c","./js/services/providers/mfapi.mjs":"b0b242e822792b3f20676fb617c5e20ea2e3d8e65c8b20a5724ca3c908f03a40","./js/services/providers/benchmark.mjs":"7547a9f2f6fd0cdf9276b45c0bcbe7ca9055a41c124ce22e9900a1bbdbfe14ab","./js/services/providers/stocks.mjs":"c142320d1a11eb24ce1eb3bcb2371b83976d2b8dc3412575dca8246101512759","./js/services/market-data.mjs":"ba85bd87c9a276bd448b5bd1788f0d2069820ffa04ec30db8b9a5abdf7f33caf","./js/services/cache.js":"96c811af20c4ffb5f6a8e8af4d13ea46fbed9a07cc25d439b37afe5a04c3b018","./js/core.js":"53570043befc59fb50226073e4c128d36d4b3ee8bd6ff68a8d0960abc2dc2b89","./js/analytics.js":"5c72fd7b3efe4a1798bed5fb3eac90ea4f302f9d7d521665e12a4e9f359abe7a","./js/planning.js":"5b9ece1ca074791c292128679fff5f072bf9ef4ad9d527e23c069fdd08f212f1","./js/controller.js":"89c6acbc3d3c757c67550ab498ae50b1c859421c6f7f9e238037016d5ebd5b27","./js/ui/views.mjs":"ad4e229fc68d3875b74d79b455eed291c96c90498388e675ab653465bc63963e","./js/ui/events.js":"12867756dad4cabc243ad2ea55acdf90e451a0d259b078e566234a854a531338","./js/tax-prices.js":"3e24d54df43000418988452fc548e799cd6de49f37b59399e01c00497062ab3f","./js/fund-analysis.js":"9d58616176fbb89c7851ecdfce37e52bf5a2ad0b14feafba304d19d4eab75d36","./js/market-data.js":"3acc3b0cdd1e16b1705812ec4ab0f6c4a68beb7dcf1680037df49a094264a88d","./js/performance.js":"43cc2c1a098c17f05fc5cc97ee33c8d4b928984c3df012a74adcea794672ce13","./js/app.js":"9c76cb120a3f273a8e899212c99ef956f017d2013bbac206b725a2a5acf52566","./js/register-sw.js":"7fa1430e45ab6c80fb16083eeb14434feea722542083fed573511a909a540c0a","./manifest.webmanifest":"e0ad12b007dc8cdd4ce3cf051f52a8fd7aab77fdc907dbff6a6688cb0e22d67a","./icon-180.png":"45c2c36a983e6035db8fe54cfaaeca4d333aa51e8f43657cc58892829d0f9d14","./icon-192.png":"0100eed3fd7b307ff960566161a6df1ccc95e5dde35a1ad54e18afb9a5c1cbe8","./icon-512.png":"19a278884781cf3d85a14392e195c14febb45790bef81175bf21f0a3b9f8dc23","./icon-512-maskable.png":"a8f45cda9b1b5f26a6132d2db137c31313edb904414e9ad7432465efbaa755d0"};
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
       const bytes=await response.clone().arrayBuffer();
       const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
       const hex=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
       if(hex!==SHELL_SHA256[path])throw Error('Release digest mismatch');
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
 if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil((async()=>{
  const requester=event.source;
  if(!requester?.id)return;
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(clients.some(client=>client.id!==requester.id&&client.url.startsWith(scope))){
   requester.postMessage({type:'PWA_UPDATE_BLOCKED'});
   return;
  }
  await self.skipWaiting();
 })());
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
