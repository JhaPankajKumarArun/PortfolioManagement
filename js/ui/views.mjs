export const TT={'goal-create':'Add new goal','goal-funding':'Combined funding plan',wealth:'Net worth & financial health',attribution:'Gain attribution','portfolio-risk':'Portfolio risk','portfolio-allocation':'Allocation & rebalancing',planning:'Planning',more:'More',home:'Overview',list:'Holdings',sips:'SIP intelligence',plan:'Wealth projection',swp:'SWP & retirement',time:'Time Machine',tax:'Tax intelligence',data:'Data management'};
export function renderView({document,tab,html,busy}){
 document.querySelector('#app').innerHTML=html;
 document.querySelector('#ttl').textContent=TT[tab]||'Portfolio';
 const parent={'goal-create':'planning','goal-funding':'planning',wealth:'more',time:'home',attribution:'home','portfolio-risk':'list','portfolio-allocation':'list',plan:'planning',sips:'planning',swp:'planning',tax:'more',data:'more'}[tab]||tab;
 if(parent!==tab){const nav=document.createElement('nav');nav.setAttribute('aria-label','Breadcrumb');nav.style.cssText='display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 0 12px;font-size:13px;line-height:1.4';const back=document.createElement('button');back.type='button';back.dataset.t=parent;back.textContent=TT[parent]||parent;back.style.cssText='border:0;background:transparent;color:var(--ink);font:inherit;font-weight:600;padding:10px 0;min-height:44px;cursor:pointer;text-decoration:underline;text-underline-offset:3px';const sep=document.createElement('span');sep.textContent='›';sep.setAttribute('aria-hidden','true');const current=document.createElement('span');current.textContent=TT[tab]||tab;current.className='mut';current.setAttribute('aria-current','page');nav.append(back,sep,current);document.querySelector('#app').prepend(nav);}
 document.querySelectorAll('#tabs button').forEach(b=>{const active=b.dataset.t===parent;b.classList.toggle('on',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 document.querySelector('#rfb').classList.toggle('spin',!!busy);
}
const sheetState=new WeakMap();
export function showSheet(document,h){
 const root=document.querySelector('#sheet');if(!sheetState.has(document)){
 const previous=document.activeElement;
 const key=e=>{const dialog=root.querySelector('[role=dialog]');if(!dialog)return;if(e.key==='Escape'){e.preventDefault();hideSheet(document);return}if(e.key!=='Tab')return;const items=[...dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]')].filter(x=>x.getClientRects().length);if(!items.length){e.preventDefault();dialog.focus();return}const first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||!items.includes(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!items.includes(document.activeElement))){e.preventDefault();first.focus()}};
 sheetState.set(document,{previous,key});document.addEventListener('keydown',key);
 }
 root.innerHTML=`<div id="bd"><div class="sh" role="dialog" aria-modal="true" aria-label="Portfolio details" tabindex="-1">${h}</div></div>`;
 root.querySelector('[role=dialog]').focus({preventScroll:true});
}
export function hideSheet(document){document.querySelector('#sheet').innerHTML='';const state=sheetState.get(document);if(state){document.removeEventListener('keydown',state.key);sheetState.delete(document);if(state.previous?.isConnected)state.previous.focus({preventScroll:true})}}
