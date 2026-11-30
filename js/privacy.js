// Display-only privacy. Never modify portfolio records or calculation inputs.
const KEY='portfolio-display-privacy';
const modes=['visible','amounts','full'];
let mode='visible';
try{const saved=localStorage.getItem(KEY);if(modes.includes(saved))mode=saved}catch{}
const button=document.getElementById('privacy-toggle');
const money=/[+−-]?\s*(?:₹|Rs\.?\s*)\s*[+−-]?\d[\d,]*(?:\.\d+)?(?:\s*(?:Cr|Lakh|Lakhs|L|K|crore)\b)?/gi;
const percent=/[+−-]?\d[\d,]*(?:\.\d+)?\s*%/g;
const originals=new WeakMap();
const changed=new Set();
const attrs=new Map();
const roots=()=>document.querySelectorAll('#app,#sheet,dialog');
function mask(s){return s.replace(money,'₹ ••••••').replace(mode==='full'?percent:/(?!)/g,'•••%')}
function restore(){
 for(const node of changed){if(node.isConnected&&node.data===originals.get(node)?.masked)node.data=originals.get(node).raw}
 changed.clear();
 for(const [el,values] of attrs){for(const [key,v] of Object.entries(values)){if(el.isConnected&&el.getAttribute(key)===v.masked)el.setAttribute(key,v.raw)}}
 attrs.clear();
}
function apply(){
 observer.disconnect();
 try{
 if(mode==='visible'){restore();return}
 for(const node of changed)if(!node.isConnected)changed.delete(node);
 for(const el of attrs.keys())if(!el.isConnected)attrs.delete(el);
 for(const root of roots()){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
 const n=walker.currentNode;
 if(n.parentElement?.closest('script,style,textarea,option'))continue;
 const prev=originals.get(n);const raw=prev&&n.data===prev.masked?prev.raw:n.data;
 const masked=mask(raw);
 if(masked!==raw){originals.set(n,{raw,masked});changed.add(n);if(n.data!==masked)n.data=masked}
 }
 for(const el of root.querySelectorAll('[title],[aria-label]')){
 const values=attrs.get(el)||{};
 for(const key of ['title','aria-label']){
 const current=el.getAttribute(key);if(current===null)continue;
 const raw=values[key]&&current===values[key].masked?values[key].raw:current;
 const masked=mask(raw);if(raw!==masked){values[key]={raw,masked};if(current!==masked)el.setAttribute(key,masked)}
 }
 if(Object.keys(values).length)attrs.set(el,values);
 }
 }
 }finally{observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label']})}
}
const observer=new MutationObserver(apply);
function update(){
 document.documentElement.dataset.privacy=mode;
 const label=mode==='visible'?'Privacy off — show all values':mode==='amounts'?'Privacy on — amounts hidden':'Full privacy — amounts and percentages hidden';
 button.setAttribute('aria-label',label+'; tap to change');button.title=label;
 button.setAttribute('aria-pressed',String(mode!=='visible'));
 button.querySelector('[data-eye-slash]').style.display=mode==='visible'?'none':'';
 button.querySelector('[data-privacy-full]').style.display=mode==='full'?'':'none';
 apply();
}
button.addEventListener('click',()=>{observer.disconnect();restore();mode=modes[(modes.indexOf(mode)+1)%modes.length];try{localStorage.setItem(KEY,mode)}catch{}update()});
update();
