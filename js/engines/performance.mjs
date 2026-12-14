import {fifoLedger} from './ledger.mjs';
export function summarizePeriodFlows(flows,start,end,dnum){
 const span=Math.max(1,dnum(end)-dnum(start));
 let net=0,weighted=0,moneyIn=0,moneyOut=0,hasFlow=false;
 for(const [date,cash] of flows){
  if(date<=start||date>end)continue;
  hasFlow=true;
  if(cash<0)moneyIn-=cash;
  else moneyOut+=cash;
  net-=cash;
  weighted-=cash*(dnum(end)-dnum(date))/span;
 }
 return {net,weighted,moneyIn,moneyOut,hasFlow};
}
function calculatePerformance({S,ser,PWH,pxAt,navCovers,dnum},start,end){const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;if(!validDate(start)||!validDate(end)||start>end)return {hist:true,missing:['Invalid performance period'],v0:null,v1:null,cf:null,gain:null,pct:null,vch:null,vpct:null,rows:[],est:true,start,end};const rows=[];let v0=0,v1=0,cf=0,den=0,est=false,moneyIn=0,moneyOut=0;const missing=[];
const groups=new Map(),types=new Map();
for(const t of S.tx){if(!t){missing.push('Invalid transaction');continue;}const key=JSON.stringify([t.type,t.name]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t);if(!types.has(t.name))types.set(t.name,new Set());types.get(t.name).add(t.type);}
groups.forEach(tx=>{const {name:n,type}=tx[0],ambiguous=types.get(n).size>1;const actions=(S.corporateActions??[]).filter(a=>a.name===n&&a.type===type);
const opening=fifoLedger(tx,start,actions)[0],closing=fifoLedger(tx,end,actions)[0];
const u0=opening?.units??0,u1=closing?.units??0;
const {net:c,weighted:d,moneyIn:incoming,moneyOut:outgoing,hasFlow}=summarizePeriodFlows(closing?.flows??[],start,end,dnum);
moneyIn+=incoming;moneyOut+=outgoing;
const invalid=!!(closing&&(closing.unmatched>1e-9||closing.rejectedActions?.length||closing.rejectedTransactions?.length));
if(invalid)missing.push(n);
const sp=u0>1e-9?(ambiguous?null:pxAt(ser,n,start)):null,ep=u1>1e-9?(ambiguous?null:pxAt(ser,n,end)):null;if(u0>1e-9&&!(Number.isFinite(sp)&&sp>0)||u1>1e-9&&!(Number.isFinite(ep)&&ep>0))missing.push(n);const a0=u0>1e-9?(Number.isFinite(sp)&&sp>0?u0*sp:null):0,a1=u1>1e-9?(Number.isFinite(ep)&&ep>0?u1*ep:null):0;if(u0>1e-9||hasFlow||u1>1e-9){rows.push({n,type,v0:a0,v1:a1,cf:c,gain:invalid||a0===null||a1===null?null:a1-a0-c,den:a0===null?null:a0+d});v0+=a0;v1+=a1;cf+=c;den+=a0+d;
// Only open endpoints need a quote. A wide date range can still contain gaps.
const covered=date=>type==='mf'?navCovers(n,date):(PWH?.[n]??[]).some(([day,price])=>
 day<=date&&dnum(date)-dnum(day)<=7&&Number.isFinite(price)&&price>0&&
 !actions.some(a=>a.date>day&&a.date<=date));
if((u0>1e-9&&!covered(start))||(u1>1e-9&&!covered(end)))est=true;
}});
if(missing.length)return {hist:true,missing,v0:null,v1:null,cf,gain:null,pct:null,vch:null,vpct:null,rows,est:true,start,end,moneyIn,moneyOut};
const gain=v1-v0-cf;return{hist:missing.length>0,missing,v0,v1,cf,gain,pct:den>0&&Number.isFinite(gain/den*100)?gain/den*100:null,vch:v1-v0,vpct:v0>0&&Number.isFinite((v1-v0)/v0*100)?(v1-v0)/v0*100:null,rows,est,start,end,moneyIn,moneyOut}}

export { calculatePerformance };
