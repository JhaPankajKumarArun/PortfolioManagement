import {test,expect} from '@playwright/test';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const base='http://127.0.0.1:8000/';
const nav=async(page,tab,title,parent=tab)=>{
 await page.locator('#tabs button[data-t="'+parent+'"]').click();
 if(tab!==parent)await page.locator('#app button[data-t="'+tab+'"]').first().click();
 await expect(page.locator('#ttl')).toHaveText(title);
 await expect(page.locator('#tabs button[data-t="'+parent+'"]')).toHaveAttribute('aria-current','page');
};
const fixture={tx:[{type:'stock',side:'buy',name:'QA Stock',date:'2024-01-01',units:10,price:100}],px:{'QA Stock':120},pxd:{'QA Stock':'2024-02-01'},goals:[]};
async function seed(page,origin=base,data=fixture){
 await page.addInitScript(p=>{if(!localStorage.getItem('portfolio-v1'))localStorage.setItem('portfolio-v1',JSON.stringify(p))},data);
 await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
}
test('startup, navigation, backup and offline reload',async({page,context})=>{
 // Isolated origin: stop the actual HTTP server instead of emulating offline in WebKit.
 const server=spawn('python3',['-u','-c','import http.server; s=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.SimpleHTTPRequestHandler); print(s.server_port,flush=True); s.serve_forever()'],{stdio:['ignore','pipe','ignore']});
 const exited=once(server,'exit');
 try {
 const [chunk]=await once(server.stdout,'data');
 const origin='http://127.0.0.1:'+String(chunk).trim()+'/';
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await seed(page,origin);await page.goto(origin);
 await expect(page.locator('.overview-hero')).toBeVisible();
 for(const [tab,title,parent] of [['list','Holdings','list'],['sips','SIP intelligence','planning'],['plan','Wealth projection','planning'],['swp','SWP & retirement','planning'],['time','Time Machine','home'],['attribution','Gain attribution','home'],['portfolio-risk','Portfolio risk','list'],['portfolio-allocation','Allocation & rebalancing','list'],['tax','Tax intelligence','more'],['data','Data management','more'],['home','Overview','home']])await nav(page,tab,title,parent);
 await nav(page,'data','Data management','more');
 await page.locator('#bk').fill(JSON.stringify({tx:[],px:{},goals:[]}));
 page.once('dialog',d=>d.accept());
 await page.locator('[data-a="restore"]').click();await expect(page.locator('#msg')).toContainText('Restored');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual([]);
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await page.unroute('**/*');
 // Confirm the shell is installed before disconnecting the origin.
 expect(await page.evaluate(async()=>!!(await caches.match(location.origin+'/index.html')))).toBe(true);
 server.kill();await exited;
 await expect(fetch(origin)).rejects.toThrow();
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(page.locator('#app')).not.toBeEmpty();
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual([]);
 expect(errors).toEqual([]);
 } finally {if(server.exitCode===null&&server.signalCode===null){server.kill();await exited;}}
});
for(const [width,height] of [[320,568],[390,844],[844,390],[1280,800]])for(const theme of ['light','dark']){
 test('premium layout '+width+'x'+height+' '+theme,async({page})=>{
  await page.setViewportSize({width,height});await page.emulateMedia({colorScheme:theme});await seed(page);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base);
  await expect(page.locator('.overview-hero')).toBeVisible();
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx);
  for(const [tab,title,selector] of [['home','Overview','.overview-hero'],['list','Holdings','.holdings-summary'],['planning','Planning','#planning-goals'],['more','More','.hub-list']]){
   await nav(page,tab,title);await expect(page.locator(selector)).toBeVisible();
   const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,elements:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(e).position!=='fixed').slice(0,15).map(e=>({tag:e.tagName,cls:String(e.className),right:e.getBoundingClientRect().right}))}));expect(overflow.scroll<=overflow.width+1,'Horizontal overflow on '+tab+' '+JSON.stringify(overflow)).toBe(true);
   const bounds=await page.locator('#tabs').boundingBox();expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
   await test.info().attach(tab,{body:await page.screenshot(),contentType:'image/png'});
  }
  await nav(page,'list','Holdings');await page.locator('[data-f="stock"]').click();await expect(page.locator('.hc')).toHaveCount(1);
  await page.locator('[data-f="mf"]').click();await expect(page.locator('.hc')).toHaveCount(0);
  await page.locator('[data-f="all"]').click();await expect(page.locator('.hc')).toHaveCount(1);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(before);
  expect(errors).toEqual([]);
 });
}

test('holdings preferences, search and portfolio tools',async({page})=>{
 await seed(page);await page.goto(base);await nav(page,'list','Holdings');
 await page.locator('#holdingSearch').fill('not present');await expect(page.locator('.hc:visible')).toHaveCount(0);
 await page.locator('#holdingSearch').fill('QA');await expect(page.locator('.hc:visible')).toHaveCount(1);await expect(page.locator('#holdingSearch')).toBeFocused();
 await page.locator('.ho-filter-menu summary').click();await page.locator('[data-holding-layout]').click();await expect(page.locator('.hc-compact')).toHaveCount(0);
 await page.locator('.ho-filter-menu summary').click();await page.locator('[data-holding-direction]').click();
 await page.reload();await nav(page,'list','Holdings');await expect(page.locator('.hc-compact')).toHaveCount(0);await page.locator('.ho-filter-menu summary').click();await expect(page.locator('[data-holding-direction]')).toContainText('↑');
 await expect(page.locator('#tabs button[data-t="insights"]')).toHaveCount(0);
 await nav(page,'portfolio-risk','Portfolio risk','list');
 await expect(page.getByRole('heading',{name:'Portfolio risk & rolling returns'})).toBeVisible();
 await nav(page,'tax','Tax intelligence','more');
 await page.getByText('Portfolio redemption and ELSS',{exact:true}).click();
 await expect(page.getByRole('heading',{name:'If you redeemed today'})).toBeVisible();
 await nav(page,'plan','Wealth projection','planning');await page.locator('nav[aria-label="Breadcrumb"] button').click();await expect(page.locator('#ttl')).toHaveText('Planning');
});

for(const missing of [false,true])test('explicit recovery '+(missing?'missing':'corrupt'),async({page})=>{
 await page.addInitScript(({fixture,missing})=>{if(sessionStorage.getItem('recovery-seeded'))return;sessionStorage.setItem('recovery-seeded','1');localStorage.setItem('portfolio-v1-recovery',JSON.stringify(fixture));if(missing)localStorage.removeItem('portfolio-v1');else localStorage.setItem('portfolio-v1','broken')},{fixture,missing});
 await page.goto(base);await expect(page.getByRole('heading',{name:'Portfolio recovery'})).toBeVisible();
 await page.getByRole('button',{name:'Last local backup'}).click();
 const restore=page.getByRole('button',{name:'Restore selected backup'});await expect(restore).toBeEnabled();
 page.once('dialog',d=>d.dismiss());await restore.click();
 expect(await page.evaluate(()=>localStorage.getItem('portfolio-v1'))).toBe(missing?null:'broken');
 page.once('dialog',d=>d.accept());await restore.click();await expect(page.locator('.overview-hero')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(fixture.tx);
 if(!missing)expect(await page.evaluate(()=>localStorage.getItem('portfolio-v1-damaged'))).toBe('broken');
});

test('application health and concurrent portfolio change',async({page})=>{
 await seed(page);await page.goto(base);await expect(page.locator('.overview-hero')).toBeVisible();
 await nav(page,'data','Data management','more');
 await page.locator('[data-group="application"] summary').click();
 await page.evaluate(()=>{globalThis.clearDiagnostics();globalThis.recordError('network')});
 await page.locator('#app-health-refresh').click();
 await expect(page.locator('#app-health-report')).toContainText('1 recent diagnostic events');
 await page.locator('#app-health-clear').click();
 await expect(page.locator('#app-health-report')).toContainText('0 recent diagnostic events');
 await page.evaluate(()=>{const key='portfolio-v1',oldValue=localStorage.getItem(key),p=JSON.parse(oldValue);p.goals=[];p.qaExternalChange=true;const newValue=JSON.stringify(p);localStorage.setItem(key,newValue);window.dispatchEvent(new StorageEvent('storage',{key,oldValue,newValue,storageArea:localStorage}))});
 await expect(page.locator('#portfolio-conflict')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).qaExternalChange)).toBe(true);
});

test('overview reports missing daily history independently of selected period',async({page})=>{
 await seed(page);await page.goto(base);
 const daily=page.locator('#overview-day-change');await expect(daily).toBeVisible();await expect(daily).toContainText('1D change · Awaiting matching prices');
 await page.locator('#pfw [data-pp="1M"]').click();await expect(daily).toContainText('1D change · Awaiting matching prices');
});

test('overview and holdings period controls preserve current valuation and local selection',async({page})=>{
 await seed(page);await page.goto(base);
 const hero=page.locator('.overview-hero h1'),initial=await hero.innerText();
 for(const period of ['1D','1W','1M','1Y','All']){
  await page.locator('#pfw [data-pp="'+period+'"]').click();
  await expect(hero).toHaveText(initial);
 }
 await nav(page,'list','Holdings');
 const holdingHero=page.locator('.holdings-summary h1'),holdingValue=await holdingHero.innerText();
 await page.locator('.ho-filter-menu summary').click();
 await page.locator('#holdingPeriod').selectOption('3M');
 await expect(holdingHero).toHaveText(holdingValue);
 await nav(page,'home','Overview');
 await expect(hero).toHaveText(initial);
 await expect(page.locator('#pfw [data-pp="All"]')).toHaveAttribute('aria-pressed','true');
 await nav(page,'list','Holdings');
 await page.locator('.ho-filter-menu summary').click();
 await expect(page.locator('#holdingPeriod')).toHaveValue('3M');
});

test('custom theme extreme colors preserve contrast and portfolio storage',async({page})=>{
 await seed(page);
 await page.addInitScript(()=>{if(!localStorage.getItem('portfolio-appearance-v1'))localStorage.setItem('portfolio-appearance-v1',JSON.stringify({base:'#FFFFFF',mode:'light'}))});
 await page.goto(base);
 const before=await page.evaluate(()=>localStorage.getItem('portfolio-v1'));
 await page.evaluate(()=>{const host=document.createElement('div');host.innerHTML=globalThis.appearanceCard();document.body.append(host)});
 for(const mode of ['light','dark']){
  await page.locator('#appearance-mode').selectOption(mode);
  for(const color of ['#ffffff','#000000','#ffff00','#000080','#ff0000']){
   await page.locator('#appearance-color').fill(color);
   const ratios=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement),v=k=>s.getPropertyValue('--'+k).trim(),lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0),ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);return [ratio(v('theme-primary'),'#ffffff'),ratio(v('theme-accent'),v('card')),ratio(v('theme-chart'),v('card')),ratio(v('mut'),v('card'))]});
   expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
  }
 }
 expect(await page.evaluate(()=>localStorage.getItem('portfolio-v1'))).toBe(before);
 await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
});

test('split-adjusted stock CSV requires verified cutoff and preserves transactions',async({page})=>{
 await seed(page);await page.goto(base);await nav(page,'data','Data management','more');
 await page.locator('[data-group="market"] summary').first().click();
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx);
 const csv={name:'prices.csv',mimeType:'text/csv',buffer:Buffer.from('Date,Close\n2024-02-01,60\n2024-02-02,61\n')};
 await page.locator('[data-stock-basis]').selectOption('split-adjusted');
 await page.locator('[data-india-stock]').setInputFiles(csv);
 await expect(page.locator('#toast')).toContainText('verified adjustment cutoff');
 await page.locator('[data-stock-cutoff]').fill('2024-02-02');
 await page.locator('[data-india-stock]').setInputFiles(csv);
 await expect(page.locator('#pwstatus')).toContainText('Imported 2 observations');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(before);
});

test('all supported holding periods preserve valuation and ledger',async({page})=>{
 await seed(page);await page.goto(base);await nav(page,'list','Holdings');
 const hero=page.locator('.holdings-summary h1'),value=await hero.innerText();
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx);
 const periods=['1D',...Array.from({length:4},(_,i)=>(i+1)+'W'),...Array.from({length:12},(_,i)=>(i+1)+'M'),...Array.from({length:15},(_,i)=>(i+1)+'Y')];
 for(const period of periods){
  const menu=page.locator('.ho-filter-menu');
  if(await menu.getAttribute('open')===null)await menu.locator('summary').click();
  await page.locator('#holdingPeriod').selectOption(period);
  await expect(hero).toHaveText(value);
  await expect(page.locator('.ho-filter-menu summary small')).toHaveText(period);
 }
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(before);
});

test('mobile overlap dialog closes and reopens without stale state',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const mf={tx:[{type:'mf',side:'buy',name:'QA Mutual Fund',date:'2024-01-01',units:10,price:100}],px:{'QA Mutual Fund':120},pxd:{'QA Mutual Fund':'2024-02-01'},goals:[]};
 mf.tx.push({...mf.tx[0],name:'QA Second Fund'});mf.px['QA Second Fund']=120;mf.pxd['QA Second Fund']='2024-02-01';
 await seed(page,base,mf);await page.goto(base);await nav(page,'list','Holdings');
 for(let i=0;i<2;i++){
  await page.locator('#hoStart').click();
  await page.locator('#hoSelectAll').click();
  await page.locator('#hoAnalyze').click();
  const dialog=page.locator('#holdingOverlap');
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toHaveClass(/ho-pair-mode/);
  await page.locator('#hoClose').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#hoStart')).toBeVisible();
 }
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(mf.tx);
});

test('restore honors split inventory and failed CSV imports stay out of memory',async({page})=>{
 await seed(page);await page.goto(base);
 await nav(page,'data','Data management','more');
 const split={...fixture,tx:[...fixture.tx,{...fixture.tx[0],side:'sell',units:15,date:'2024-03-01'}],
  corporateActions:[{name:'QA Stock',type:'stock',kind:'split',ratio:2,date:'2024-02-01'}]};
 await page.locator('#bk').fill(JSON.stringify(split));
 page.once('dialog',d=>d.accept());
 await page.locator('[data-a="restore"]').click();
 await expect(page.locator('#msg')).toContainText('Restored');
 await page.locator('#csvt').fill('scheme,date,type,units,nav,folio\nNew Fund,2025-01-01,buy,10,20,001');
 await page.locator('[data-a=imppv]').click();
 await expect(page.locator('#imp')).toContainText('Folio 001');
 await page.evaluate(()=>{
  const write=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k==='portfolio-v1'){Storage.prototype.setItem=write;throw new DOMException('Full','QuotaExceededError')}
   return write.call(this,k,v);
  };
 });
 await page.locator('[data-a=impgo]').click();
 await expect(page.locator('#imp')).toContainText('portfolio is unchanged');
 expect(await page.evaluate(()=>window.S.tx.length)).toBe(2);
 await page.locator('[data-a=impgo]').click();
 await expect(page.locator('.overview-hero')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx.map(t=>t.folio||''))).toEqual(['','','001']);
});

test('edit a goal without changing its identity or duplicating it',async({page})=>{
 const goal={id:'home',name:'Home',target:100000,saved:20000,monthly:500,years:5,rate:8,inflation:6};
 await seed(page,base,{...fixture,goals:[goal]});await page.goto(base);
 await nav(page,'planning','Planning');
 await page.locator('[data-goal-edit]').click();
 await expect(page.locator('#goalName')).toHaveValue('Home');
 await page.locator('#goal-monthly').fill('-1');
 await page.locator('#goalAdd').click();
 await expect(page.locator('#goalStatus')).toContainText('Enter a valid');
 await page.locator('#goal-monthly').fill('1500');
 await page.locator('#goalAdd').click();
 await expect(page.locator('.planning-goal')).toHaveCount(1);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).goals)).toEqual([{...goal,monthly:1500}]);
});

test('monthly backup reminder follows successful copies of current records',async({page})=>{
 await seed(page);await page.goto(base);
 const reminder=page.locator('[data-a=open-backup]');
 await reminder.click();
 await expect(page.locator('#bk')).toBeFocused();
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}}}));
 await page.locator('[data-a=copy]').click();
 await expect(page.locator('#msg')).toContainText('Backup copied');
 await nav(page,'home','Overview');
 await expect(reminder).toHaveCount(0);
 await page.evaluate(()=>localStorage.setItem('portfolio-last-copy-v1',String(Date.now()-31*86400000)));
 await page.reload();
 await expect(reminder).toBeVisible();
});

test('overview connects wealth, goal funding and price review without changing the portfolio',async({page})=>{
 const wealthProfile={property:10000,cash:5000,otherAssets:0,loans:3000,income:6000,expenses:4000,emi:500,emergency:1000};
 const goals=[{id:'trip',name:'Trip',target:120000,saved:0,monthly:8000,years:1,rate:0,inflation:0}];
 const data={...fixture,wealthProfile,goals};
 await page.setViewportSize({width:320,height:568});
 await seed(page,base,data);await page.goto(base);
 const panel=page.locator('.financial-overview');
 await expect(panel).toContainText('₹13,200');
 await expect(panel).toContainText('₹1,500');
 await expect(panel).toContainText('₹2,000 more per month');
 await expect(panel).toContainText('0 of 1 on track');
 await expect(panel.locator('[data-t=data]')).toContainText('1 of 1');
 await panel.locator('[data-t=planning]').click();
 await expect(page.locator('#planning-goals')).toContainText('0 of 1 on track');
 await nav(page,'home','Overview');
 await panel.locator('[data-t=wealth]').first().click();
 await expect(page.locator('#ttl')).toHaveText('Net worth & financial health');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(data.tx);
});

test('saved plans remain accessible without open holdings',async({page})=>{
 await seed(page,base,{tx:[],px:{},goals:[{id:'test',name:'Test',target:1000,saved:1000,monthly:0,years:1,rate:0,inflation:0}]});
 await page.goto(base);
 await expect(page.locator('.financial-overview')).toContainText('1 of 1 on track');
 await expect(page.locator('.empty')).toContainText('Import a statement');
});

test('redemption preview and holding chart use the same ledger as Overview',async({page})=>{
 const date=new Date().toISOString().slice(0,10);
 const earlier=days=>new Date(Date.parse(date)-days*86400000).toISOString().slice(0,10);
 const tx=[{type:'stock',name:'QA',side:'buy',date:earlier(60),units:100,price:100}];
 const corporateActions=[{type:'stock',name:'QA',date:earlier(30),kind:'split',ratio:2}];
 await seed(page,base,{tx,corporateActions,px:{QA:100},pxd:{QA:date}});
 await page.goto(base);
 await expect(page.locator('.overview-hero')).toBeVisible();
 const result=await page.evaluate(()=>{
  const preview=redeemSim(['QA']);
  const chart=fundChart('QA');
  return {tax:preview.tax,post:preview.post,value:fundPts('QA','MAX',[today()])[0].v,
   gap:chart.includes('Gaps indicate unavailable'),invalid:chart.includes('NaN')};
 });
 expect(result).toEqual({tax:2080,post:7920,value:20000,gap:true,invalid:false});
});

test('SIP totals and active status stay independent across folios',async({page})=>{
 const date=days=>new Date(Date.now()-days*86400000).toISOString().slice(0,10);
 const buy={name:'QA Fund',type:'mf',side:'buy',sip:true,units:10,price:100};
 const tx=[{...buy,folio:'001234',date:date(80)},{...buy,folio:'005678',date:date(5)}];
 await seed(page,base,{tx,px:{},goals:[]});await page.goto(base);
 await nav(page,'sips','SIP intelligence','planning');
 await expect(page.locator('#app .sipc')).toHaveCount(2);
 await expect(page.getByRole('heading',{name:'Active · 1',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Stopped · 1',exact:true})).toBeVisible();
 await expect(page.locator('.sip-overview')).toContainText('Monthly SIP commitment');
 await expect(page.locator('.sipc').first()).toContainText('5678');
 await expect(page.locator('.sipc').first().locator('.sip-active-badge')).toHaveText('Active');
 await expect(page.locator('.sipc').last().locator('.sip-active-badge')).toHaveCount(0);
 await expect(page.locator('.sipc').last()).toContainText('1234');
 await expect(page.locator('.sipc').first()).toContainText('No amount changes');
 await page.evaluate(()=>{
  const card=sipCard({name:'QA Flexi Cap Fund - Direct Growth',type:'mf',folio:'005678',active:true,
   amt:2000,n:2,total:3000,missed:1,first:'2026-01-01',last:'2026-03-01',ch:[['2026-01',1000],['2026-03',2000]]},true);
  document.querySelector('.sipc').outerHTML=card;
 });
 const amountHistory=page.locator('details.sip-amount-history');
 await expect(amountHistory.locator('ul')).toBeHidden();
 await amountHistory.locator('summary').click();
 await expect(amountHistory.locator('li')).toHaveCount(2);
 await expect(amountHistory.locator('ul')).toBeVisible();
 await expect(page.locator('#app .sip-overview h1')).toHaveText('₹1,000');
 await page.getByRole('button',{name:'Compare SIP scenarios'}).click();
 const consistency=page.locator('.sip-consistency');
 await expect(consistency.getByRole('heading',{name:'Active · 1'})).toBeVisible();
 await expect(consistency.getByRole('heading',{name:'Stopped · 1'})).toBeVisible();
 await expect(consistency.locator('.sip-plan').first()).toContainText('5678');
 await expect(consistency.locator('.sip-plan').first()).toContainText('100.00%');
 await expect(consistency.locator('.sip-plan').last()).toContainText('1234');
 await page.setViewportSize({width:320,height:750});
 const firstCard=consistency.locator('.sip-plan').first();
 await expect(firstCard.locator('header b')).toHaveCSS('white-space','nowrap');
 await expect(firstCard.locator('.sip-stats')).toHaveCSS('white-space','nowrap');
 await expect(firstCard.locator('.sip-stats')).toContainText('Months1/1');
 expect(await firstCard.locator('.sip-stats').evaluate(stats=>stats.scrollWidth<=stats.clientWidth)).toBe(true);
});

test('fund performance chart compares growth and switches to holding value on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const start='2026-01-01',end='2026-01-05',name='QA Growth Fund';
 await seed(page,base,{tx:[{type:'mf',name,side:'buy',date:start,units:10,price:100}],px:{[name]:110},pxd:{[name]:end}});
 await page.goto(base);
 await expect(page.locator('.overview-hero')).toBeVisible();
 await page.evaluate(({name,start,end})=>{
  S.sc={[name]:'999'};
  factsheetCatalog['999']={name:'NIFTY 500 TRI',verifiedAsOf:start,metrics:{aum:{value:42000,unit:'Cr'}}};
  S.pc={[name]:{cat:'Equity Scheme - Small Cap Fund',code:'999'}};
  PR['Equity Scheme - Small Cap Fund']={anchor:end,t:Date.now(),coverageVersion:7,coverage:{999:{n:name,sharpes:{1:.45}},998:{n:'QA Peer Fund',h:'QA Mutual Fund',periods:{1:.08},sharpes:{1:.62}}},list:{999:{n:name,r1:10,r3:12,r5:13,s3:11,s5:12,sd:15,md:9,sh:1.12}}};
  officialHistory.set('nifty500',{rows:[[start,200],[end,210]],t:Date.now()});
  NH[name]={d:[['2025-12-05',100],[start,100],[end,110]]};
  fundSheet(name);
 },{name,start,end});
 await expect(page.getByRole('button',{name:'Performance',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#fcr')).toContainText('Fund NAV');
 await expect(page.locator('#fcr')).toContainText('NIFTY 500 TRI');
 await expect(page.locator('#fcr')).toContainText('+5.00%');
 const holdingCard=page.locator('.detail-hero');
 const originalSummary=await holdingCard.textContent();
 await page.locator('#fchw [data-fp="1M"]').click();
 await expect(holdingCard).toHaveText(originalSummary);
 await expect(page.locator('#fund-chart-return')).toContainText('Your 1M return');
 const sections=await page.locator('#sheet h2').allTextContents();
 const holdingSections=['Holding details','If you redeemed today','Fund Intelligence','Historical fund performance','Peer comparison'];
 expect(sections.filter(title=>holdingSections.includes(title))).toEqual(holdingSections);
 const intelligence=page.getByRole('region',{name:'Fund Intelligence'});
 const transactions=page.locator('details.holding-activity').filter({has:page.locator('#hl')});
 await expect(transactions.locator('summary')).toHaveText('Transactions');
 expect(await intelligence.evaluate(el=>el.compareDocumentPosition(document.querySelector('details.holding-activity')) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
 await expect(transactions.locator('.hrow')).toBeHidden();
 await transactions.locator('summary').click();
 await expect(transactions.locator('.hrow')).toHaveCount(1);
 await expect(transactions.locator('.hrow')).toBeVisible();
 await expect(transactions.getByRole('button')).toHaveCount(0);
 await transactions.locator('.hrow').click();
 await expect(transactions.locator('.hrow')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Edit transaction'})).toHaveCount(0);
 await transactions.locator('summary').click();
 await expect(transactions.locator('.hrow')).toBeHidden();
 await expect(intelligence.getByRole('heading',{name:'Risk & Returns'})).toBeVisible();
 await expect(intelligence.locator('.fund-return-row')).toHaveCount(5);
 await expect(intelligence.getByText('3-year risk measures',{exact:true})).toBeVisible();
 await expect(intelligence.locator('.fund-aum')).toContainText('42,000.00 Cr');
 await expect(intelligence.getByRole('heading',{name:'Peer comparison'})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Peer comparison'})).toBeVisible();
 await expect(intelligence.getByText('Estimate your annual expenses')).toHaveCount(0);
 await expect(page.getByText('Category rankings by metric')).toHaveCount(0);
 await page.locator('[data-fund-compare-months="1"]').click();
 const peerCard=page.locator('.peer-fund-card').filter({hasText:'QA Peer Fund'});
 await expect(peerCard.locator('.peer-fund-sharpe')).toContainText('0.62');
 await expect(peerCard.locator('.peer-fund-ter')).toContainText('—');
 await expect(peerCard).toHaveCSS('display','grid');
 await expect(peerCard).not.toContainText('QA Mutual Fund');
 await expect(page.locator('.peer-comparison-header')).toContainText('1M return');
 await expect(peerCard).not.toContainText('1M return');
 await expect(peerCard).toContainText('+8.00%');
 await page.locator('[data-fund-compare-months="3"]').click();
 await expect(peerCard).toHaveCount(0);
 await page.getByRole('button',{name:'Holding value',exact:true}).click();
 await expect(page.getByRole('button',{name:'Holding value',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#fcr')).toContainText('Invested');
});

test('encrypted synthetic CAS parses locally and rejects a wrong password',async({page})=>{
 await seed(page);
 await page.goto(base);
 await expect(page.locator('.overview-hero')).toBeVisible();
 const parsed=await page.evaluate(async()=>{
  const fixture=await fetch('./tests/fixtures/synthetic-cas.pdf').then(r=>r.arrayBuffer());
  let rejected=false;
  try{await pdfText(fixture.slice(0),'wrong-password')}catch(error){rejected=error.name==='PasswordException'}
  const lines=await pdfText(fixture,'synthetic-test');
  const preview=casParse(lines);
  return {rejected,lines,fresh:preview.fresh,unresolved:preview.unresolved};
 });
 expect(parsed.rejected).toBe(true);
 expect(parsed.lines).toContain('01-Jan-2026 Purchase 1000 10 100 10');
 expect(parsed.unresolved).toEqual([]);
 expect(parsed.fresh).toMatchObject([{type:'mf',side:'buy',date:'2026-01-01',folio:'0001',units:10,price:100}]);
});

test('benchmark verification still imports local index observations',async({page})=>{
 await seed(page);
 await page.goto(base);
 await nav(page,'data','Data management','more');
 const audit=page.locator('[data-group="benchmark-verification"]');
 await audit.locator('summary').click();
 await audit.locator('[data-india-bm="nifty50"]').setInputFiles({
  name:'synthetic-tri.csv',mimeType:'text/csv',buffer:Buffer.from('Date,Close\n2025-01-02,100\n2025-01-03,110\n')
 });
 await expect(audit.locator('#benchmark-diagnostics')).toContainText('User-imported official CSV');
 await expect(audit.locator('#benchmark-diagnostics')).toContainText('110.0000');
});

test('holding details show ELSS controls only for applicable funds',async({page})=>{
 const names=['QA Aggressive Hybrid Fund','QA ELSS Fund'];
 const tx=names.map(name=>({name,type:'mf',side:'buy',date:'2026-01-05',units:10,price:100}));
 await seed(page,base,{tx});
 await page.goto(base);
 await expect(page.locator('.overview-hero')).toBeVisible();
 await page.evaluate(name=>fundSheet(name),names[0]);
 await expect(page.locator('#h-elss')).toHaveCount(0);
 await page.evaluate(name=>fundSheet(name),names[1]);
 await expect(page.locator('#h-elss')).toBeChecked();
 await expect(page.locator('#sheet')).toContainText('locked');
});

test('rejected SIP is cancelled locally without creating a redemption; fee confirmation is explicit',async({page})=>{
 await seed(page);await page.goto(base);await nav(page,'data','Data management','more');
 const lines=[
  'Folio No: 0001','QA Rejection Fund Direct Growth ISIN: INF000000001',
  '01-Jan-2026 Purchase 1000 10 100 10',
  '05-Jan-2026 Systematic Investment (1) 2499.50 125.125 19.976 135.125',
  '05-Jan-2026 Stamp Duty 0.50',
  '09-Jan-2026 Systematic Investment Rejection (1) (2499.50) (125.125) 19.976 10'
 ];
 await page.evaluate(lines=>{IM.res=casParse(lines);document.querySelector('#imp').innerHTML=impPrev()},lines);
 const review=page.locator('[data-a="cas-confirm-cancelled"]');
 await expect(review).toBeVisible();
 await expect(page.locator('[data-a="impgo"]')).toHaveCount(0);
 page.once('dialog',d=>d.dismiss());await review.click();
 await expect(review).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx)).toEqual(fixture.tx);
 page.once('dialog',d=>d.accept());await review.click();
 await expect(page.locator('#imp')).toContainText('Cancelled SIP');
 await expect(page.locator('[data-a="impgo"]')).toBeVisible();
 await page.locator('[data-a="impgo"]').click();
 await expect(page.locator('#ttl')).toHaveText('Overview');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('portfolio-v1')).tx);
 expect(saved).toHaveLength(2);
 expect(saved.filter(t=>t.type==='mf')).toMatchObject([{side:'buy',units:10,price:100,date:'2026-01-01'}]);
 expect(saved.some(t=>t.side==='sell')).toBe(false);
});
