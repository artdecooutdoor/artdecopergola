import {manifest} from './dispatch.js';
import {decode,encode,transition} from './workflow.js';

// These are private adapters, never public callback URLs. No adapter is enabled by default.
export const connectors={factory:'TKN_ADAPTER',payment:'PAYMENT_ADAPTER',freight:'FREIGHT_ADAPTER'};
export function enabled(env,key){
 return env.AUTOMATION_ENABLED==='yes'&&typeof env[connectors[key]]?.fetch==='function'
}
async function ask(env,key,action,o,data){
 if(!enabled(env,key))return null;
 const id=[o.ref,o.seq,action].join('/');
 const res=await env[connectors[key]].fetch('https://internal/'+action,{
  method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':id},
  body:JSON.stringify({id,ref:o.ref,seq:o.seq,action,...data}),signal:AbortSignal.timeout(12000)
 });
 if(res.status!==200)return null;
 const result=await res.json();
 return result?.id===id&&result.ref===o.ref?result:null
}
const clean=v=>typeof v==='string'&&v.length<=90&&!!v.trim()&&!/[\x00-\x1f\x7f]/.test(v);
export async function synchronize(env,ref,notify){
 if(env.AUTOMATION_ENABLED!=='yes'||!env.ORDERS||!/^AD-[A-F0-9]{8}-[A-F0-9]{4}$/.test(ref))return false;
 const sql=(s,...a)=>env.ORDERS.prepare(s).bind(...a);
 const row=await sql('SELECT ref,details,created FROM kit_orders WHERE ref=?',ref).first();
 // Never release historical orders on initial activation.
 const cutoff=Number(env.AUTOMATION_FROM);
 if(!row||!Number.isSafeInteger(cutoff)||cutoff<=0||row.created<cutoff)return false;
 const d=JSON.parse(row.details);
 if(!d.items)return false;
 const last=decode(await sql('SELECT * FROM kit_events WHERE ref=? ORDER BY seq DESC LIMIT 1',ref).first());
 if(last&&!last.job&&last.stage!=='review')return false;
 const o={ref,seq:last?.seq||0},prev=last?.job,step=prev?.step||'start',currency=d.currency;
 const items=manifest(d);
 const dest={country:d.market==='en-us'?'US':'CA',town:d.town,postal:d.postal,site:d.site,unload:d.unload};
 const split=d.plan==='split';
 const getPay=async amount=>{
  const res=await ask(env,'payment','checkout',o,{currency,amount});
  if(res?.currency!==currency||res.amount!==amount||!clean(res.invoice)||!res.url)return null;
  return res
 };
 let p,invoice;
 if(step==='start'){
  if(!enabled(env,'freight')||!enabled(env,'payment')||!enabled(env,'factory'))return false;
  const spec=await ask(env,'factory','packing',o,{items,currency});
  if(!spec?.approved||spec.approved!==true||spec.currency!==currency||!Number.isSafeInteger(spec.retail)||spec.retail<=0||!Array.isArray(spec.crates)||!spec.crates.length||!spec.crates.every(c=>['lengthMm','widthMm','heightMm','grossKg'].every(k=>Number.isFinite(c?.[k])&&c[k]>0)))return false;
  const rate=await ask(env,'freight','rate',o,{items,dest,crates:spec.crates,kit:spec.retail,currency});
  if(rate?.guaranteed!==true||rate.currency!==currency||!clean(rate.reference)||!Number.isSafeInteger(rate.expires)||rate.expires<=Date.now()/1000)return false;
  p={step:'offer',kit:spec.retail,freight:rate.freight,other:rate.other};
  const quote=transition(d,null,p,env);
  if(!quote)return false;
  invoice=await getPay(quote.job.due);
  if(!invoice||!Number.isSafeInteger(invoice.expires)||invoice.expires>rate.expires||invoice.expires<=Date.now()/1000)return false;
  p.pay=invoice.url;p.rate=rate.reference;
 }else if(step==='offer'||step==='balance'){
  if(!prev.invoice)return false;
  const payment=await ask(env,'payment','status',o,{invoice:prev.invoice,currency,amount:prev.due});
  if(payment?.invoice!==prev.invoice||payment.status!=='captured'||payment.currency!==currency||payment.amount!==prev.due||!clean(payment.receipt))return false;
  p={step:step==='offer'?'paid':'settled',receipt:payment.receipt,confirm:true};
 }else if(step==='paid'||step==='revise'){
  const plan=await ask(env,'factory','drawing',o,{items,previous:prev.version,revision:step==='revise'?last.note:undefined});
  if(!plan||plan.reviewed!==true||!clean(plan.version))return false;
  p={step:'drawing',url:plan.url,version:plan.version};
 }else if(step==='approved'){
  if(!prev.version||!prev.url||prev.paid<(split?Math.ceil(prev.total/2):prev.total)||env.TKN_RELEASE!=='yes')return false;
  const job=await ask(env,'factory','produce',o,{items,version:prev.version,drawing:prev.url,approvedAt:last.created});
  if(job?.accepted!==true||job.version!==prev.version||!clean(job.workId))return false;
  p={step:'building',workId:job.workId};
 }else if(['building','ready'].includes(step)&&split){
  if(!prev.workId)return false;
  const ready=await ask(env,'factory','ready',o,{workId:prev.workId});
  if(ready?.ready!==true||ready.workId!==prev.workId)return false;
  invoice=await getPay(prev.total-prev.paid);if(!invoice||invoice.invoice===prev.invoice)return false;
  p={step:'balance',pay:invoice.url};
 }else if(step==='settled'||(['building','ready'].includes(step)&&!split)){
  if(prev.paid!==prev.total||!prev.workId||!prev.rate||!d.street||!d.phone||env.FREIGHT_RELEASE!=='yes')return false;
  const ready=await ask(env,'factory','ready',o,{workId:prev.workId});
  if(ready?.ready!==true||ready.workId!==prev.workId)return false;
  const shipment=await ask(env,'freight','dispatch',o,{workId:prev.workId,rate:prev.rate,dest:{...dest,street:d.street,name:d.name,phone:d.phone}});
  if(shipment?.collected!==true||shipment.rate!==prev.rate||!clean(shipment.carrier)||!clean(shipment.tracking))return false;
  p={step:'shipped',carrier:shipment.carrier,tracking:shipment.tracking};
 }else if(step==='shipped'){
  const proof=await ask(env,'freight','track',o,{tracking:last.tracking,carrier:last.carrier});
  if(proof?.delivered!==true||proof.tracking!==last.tracking)return false;
  p={step:'delivered'};
 }else return false;
 const change=transition(d,step==='building'?{...prev,step:'ready'}:prev,p,env);
 if(!change)return false;
 const {job,stage}=change;
 if(invoice){job.invoice=invoice.invoice;job.expires=invoice.expires}
 if(p.rate)job.rate=p.rate;
 if(p.workId)job.workId=p.workId;
 const event=await sql(`INSERT INTO kit_events(ref,stage,note,carrier,tracking)
 SELECT ref,?,?,?,? FROM kit_orders WHERE ref=? AND COALESCE((SELECT MAX(seq) FROM kit_events WHERE ref=?),0)=?
 AND (? IS NULL OR NOT EXISTS(SELECT 1 FROM kit_events WHERE
 CASE WHEN substr(note,1,9)='ARTDECO1:' AND json_valid(substr(note,10)) THEN json_extract(substr(note,10),'$.job.receipt') END=?)) RETURNING seq`,
 stage,encode(null,job),p.carrier||null,p.tracking||null,ref,ref,o.seq,p.receipt||null,p.receipt||null).first();
 if(!event)return false;
 await notify(sql,env,event.seq);
 return true;
}
