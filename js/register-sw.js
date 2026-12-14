(()=>{
 if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
 const box=document.createElement('div');box.id='pwa-update-status';box.setAttribute('role','status');
 box.style.display='none';
 const label=document.createElement('span'),button=document.createElement('button');button.type='button';button.textContent='Update & reload';box.append(label,button);const header=document.getElementById('bar');if(header)header.after(box);else document.body.prepend(box);
 let activationTimer=null,requested=false,reloading=false,hadController=!!navigator.serviceWorker.controller;
 const show=(message,action=false)=>{label.textContent=message;button.hidden=!action;box.style.display='flex'};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(requested&&!reloading){clearTimeout(activationTimer);reloading=true;location.reload()}else if(!requested&&hadController){show('App version changed. Save your work, then reload.',true);}hadController=true});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='PWA_INSTALL_ERROR')show('Update failed: '+String(e.data.message));if(e.data?.type==='PWA_UPDATE_BLOCKED'&&requested){clearTimeout(activationTimer);requested=false;button.disabled=false;show('Close other PortfolioManagement windows, then retry the update.',true);}});
 let retryTimer, registering=false;
 const register=()=>{if(registering)return;registering=true;
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
 clearTimeout(retryTimer);
  const ready=()=>{button.disabled=false;if(reg.waiting&&navigator.serviceWorker.controller){show('New application version ready. Save your work before updating.',true);}};
  button.textContent='Update & reload';button.onclick=()=>{if(!reg.waiting){if(confirm('Reload now? Unsaved changes will be lost.'))location.reload();return;}if(!confirm('Reload now? Unsaved form changes will be lost. Saved portfolio data will remain.'))return;requested=true;button.disabled=true;show('Applying update…');activationTimer=setTimeout(()=>{requested=false;button.disabled=false;show('Update not confirmed. Save your work before retrying.',!!reg.waiting)},60000);try{reg.waiting.postMessage({type:'ACTIVATE_UPDATE'})}catch{clearTimeout(activationTimer);requested=false;button.disabled=false;show('Update request failed. Try again.',!!reg.waiting)}};
  reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(worker&&navigator.serviceWorker.controller)show('Downloading application update…');worker?.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg.waiting)show('Update installation did not complete. Current saved data is unchanged.');else ready()})});ready();
  let checking=null;const check=()=>{if(!checking)checking=reg.update().then(ready).catch(()=>{if(!reg.waiting)show('Update check failed. Will retry when online.');}).finally(()=>{checking=null});return checking};check();window.addEventListener('online',check);window.addEventListener('focus',check);setInterval(()=>{if(!document.hidden&&navigator.onLine!==false&&!requested)check()},60000);window.addEventListener('pageshow',e=>{if(e.persisted)check()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();else ready()});
 }).catch(error=>{console.error('PWA registration/setup failed',error);show('PWA registration/setup failed: '+(error?.name||'Error')+': '+(error?.message||String(error))+'. Saved portfolio storage is unchanged.',true);button.textContent='Retry update';button.onclick=register;retryTimer=setTimeout(register,60000);}).finally(()=>{registering=false});};register();
})();
