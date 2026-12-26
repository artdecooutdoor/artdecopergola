import {markets,estimate} from '../../src/shop/catalog.js';
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const valid=(x,n)=>typeof x==='string'&&x.trim()!==''&&x.length<=n&&!/[\x00-\x1f\x7f]/.test(x);
export async function onRequestPost({request,env}) {
 const url=new URL(request.url);
 if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))return reply(403,{error:'origin'});
 if(Number(request.headers.get('content-length'))>5000)return reply(413,{error:'size'});
 const raw=await request.text();
 if(raw.length>5000)return reply(413,{error:'size'});
 let p;
 try{p=JSON.parse(raw)}catch{return reply(400,{error:'json'})}
 const price=p&&estimate(p);
 if(!price||!['home','business'].includes(p.site)||!['yes','no','unknown'].includes(p.unload)||!valid(p.town,85)||!valid(p.name,80)||!valid(p.email,160)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(p.email)||p.website||p.consent!==true||
 !valid(p.postal,10)||!(markets[p.market].region==='US'?/^\d{5}(-\d{4})?$/:/^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i).test(p.postal)||
 !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(p.id))return reply(422,{error:'details'});
 if(!['split','full',undefined].includes(p.plan)||!['unsure','self','local',undefined].includes(p.install))return reply(422,{error:'preferences'});
 const attribution=['utm_source','utm_medium','utm_campaign'].flatMap(k=>{
  const v=p.campaign?.[k];
  return typeof v==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)?[k+'='+v]:[];
 });
 const ref='AD-'+p.id.slice(0,13).toUpperCase();
 if(!['artdecopergola.com','www.artdecopergola.com'].includes(url.hostname))return reply(200,{preview:true,ref,price});
 if(!env.RESEND_API_KEY)return reply(503,{error:'unavailable'});
 if(env.ORDERS){
  const details={name:p.name,site:p.site,unload:p.unload,attribution,model:p.model,market:p.market,width:p.width,depth:p.depth,unit:p.unit,color:p.color,light:p.light,
   town:p.town,postal:p.postal,install:p.install,plan:p.plan,currency:price.currency,total:price.rate?price.total:null};
  const email=p.email.toLowerCase(), json=JSON.stringify(details);
  try {
   const record=await env.ORDERS.prepare('INSERT INTO kit_orders(id,ref,email,details) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET id=excluded.id WHERE email=excluded.email AND details=excluded.details RETURNING ref').bind(p.id,ref,email,json).first();
   if(!record)return reply(409,{error:'conflict'});
  }catch{return reply(503,{error:'storage'})}
 }
 const text=[
  'Non-binding quote request '+ref,p.name,p.email,p.market+' / '+p.town+' / '+p.postal,
  p.model,p.width+' × '+p.depth+' '+p.unit,'RAL '+p.color,'LED: '+p.light,
  price.rate?'Kit estimate including crating, excluding LED: '+price.currency+' '+price.total:'Custom quote required',
  'Installation: '+(p.install??'unsure'),
  'Payment preference only: '+(p.plan==='split'?'50% after approval / 50% before dispatch':p.plan==='full'?'Full after approval':'Unspecified'),
  'Delivery: '+p.site+' / unloading equipment: '+p.unload,
  'Check drawings and site loads, Mersin and Istanbul freight, duties, unloading, tax, timing and payment eligibility before quoting. No payment taken.',
  ...attribution
 ].join('\n');
 try {
 const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'order-'+p.id},body:JSON.stringify({from:env.FROM_EMAIL||'ArtDeco Outdoor <orders@artdecopergola.com>',to:[env.ADMIN_EMAIL||'artdeco.can@gmail.com'],reply_to:p.email,subject:'ArtDeco | '+ref+' | '+p.market+' | '+p.model,text})});
 if(!res.ok||!(await res.json()).id) return reply(502,{error:'delivery'});
 return reply(200,{ref,price,account:!!env.ORDERS});
 }catch{return reply(502,{error:'delivery'})}
}

