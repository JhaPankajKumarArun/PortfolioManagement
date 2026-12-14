render();pwHydrate().then(()=>{render();pwAuto()}).catch(()=>pwAuto());
const refreshVisible=()=>{pwAuto();navhEnsure();return liveRefresh()};
setTimeout(refreshVisible,400);refreshService.installRefreshTriggers({document,window,refresh:refreshVisible});

