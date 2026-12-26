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
 const ref='AD-'+p.id.slice(0,8).toUpperCase();
 if(!['artdecopergola.com','www.artdecopergola.com'].includes(url.hostname))return reply(200,{preview:true,ref,price});
 if(!env.RESEND_API_KEY)return reply(503,{error:'unavailable'});
 const text=['Non-binding order request '+ref,p.name,p.email,p.market+' / '+p.town+' / '+p.postal,'Quote Mersin and Istanbul to door separately, including unloading. Delivery: '+p.site+' / unloading equipment: '+p.unload,p.model,p.width+' × '+p.depth+' '+p.unit,'RAL '+p.color,'LED: '+p.light,(price.rate?'Estimate, delivery approx. 3 months; LED quoted separately: ':'Sample only: ')+price.currency+' '+price.total+(price.rate?' / '+price.area+' sqm, USD '+price.rate+'/sqm, crating '+(price.extra?'extra':'included')+' / USD '+price.usd:''),'Please verify drawings, destination, freight and actual pricing before approval. No payment taken.'].join('\n');
 try {
 const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'order-'+p.id},body:JSON.stringify({from:env.FROM_EMAIL||'onboarding@resend.dev',to:[env.ADMIN_EMAIL||'artdeco.can@gmail.com'],reply_to:p.email,subject:'ArtDeco | '+ref+' | '+p.market+' | '+p.model,text})});
 if(!res.ok||!(await res.json()).id) return reply(502,{error:'delivery'});
 return reply(200,{ref,price});
 }catch{return reply(502,{error:'delivery'})}
}

