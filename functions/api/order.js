import {notify} from './admin.js';
import {kit,priceCart,describe} from '../../src/shop/cart.js';
import {finishLabel,ral} from '../../src/config/ral.js';
import {markets,estimate,models} from '../../src/shop/catalog.js';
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
 let items,totals;
 if(p&&Object.hasOwn(p,'items')){
  totals=priceCart(p.items,p.market);
  if(!totals||p.items.some(i=>!Number.isFinite(i.height)))return reply(422,{error:'cart'});
  items=p.items.map(kit);
  p={...p,...items[0]};
 }
 const price=p&&estimate(p);
 if(price&&items){price.total=totals.custom?null:totals.subtotal;price.subtotal=totals.subtotal}
 if(!price||!['home','business'].includes(p.site)||!['yes','no','unknown'].includes(p.unload)||!valid(p.town,85)||!valid(p.name,80)||!valid(p.email,160)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(p.email)||p.website||p.consent!==true||
 !valid(p.postal,10)||!(markets[p.market].region==='US'?/^\d{5}(-\d{4})?$/:/^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i).test(p.postal)||
 !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(p.id))return reply(422,{error:'details'});
 if(!['split','full',undefined].includes(p.plan)||!['unsure','self','local',undefined].includes(p.install))return reply(422,{error:'preferences'});
 if((p.street&&!valid(p.street,145))||(p.phone&&(typeof p.phone!=='string'||!/^[0-9+ .()-]{7,30}$/.test(p.phone))))return reply(422,{error:'contact'});
 const attribution=['utm_source','utm_medium','utm_campaign'].flatMap(k=>{
  const v=p.campaign?.[k];
  return typeof v==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)?[k+'='+v]:[];
 });
 const ref='AD-'+p.id.slice(0,13).toUpperCase();
 if(!['artdecopergola.com','www.artdecopergola.com'].includes(url.hostname))return reply(200,{preview:true,ref,price});
 if(!env.RESEND_API_KEY)return reply(503,{error:'unavailable'});
 if(!env.ORDERS)return reply(503,{error:'storage'});
 {
  const details={...(items?{items,subtotal:totals.subtotal,height:p.height,phone:p.phone||'',street:p.street||''}:{}),name:p.name,site:p.site,unload:p.unload,attribution,model:p.model,market:p.market,width:p.width,depth:p.depth,unit:p.unit,color:p.color,light:p.light,
   town:p.town,postal:p.postal,install:p.install,plan:p.plan,currency:price.currency,total:items?price.total:price.rate?price.total:null};
  const email=p.email.toLowerCase(), json=JSON.stringify(details);
  try {
   const record=await env.ORDERS.prepare('INSERT INTO kit_orders(id,ref,email,details) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET id=excluded.id WHERE email=excluded.email AND details=excluded.details RETURNING ref').bind(p.id,ref,email,json).first();
   if(!record)return reply(409,{error:'conflict'});
  }catch{return reply(503,{error:'storage'})}
 }
 const link='https://artdecopergola.com/orders-admin/?ref='+ref;
 const model=models.find(x=>x.slug===p.model).en[0];
 const subject='ArtDeco · İş əmri '+ref+' · '+model+' · RAL '+p.color;
 const lines=[
  'Qiymət təklifi hazırla · '+ref,
  'Ödəniş alınmayıb. İstehsala başlamayın.',
  'Müştəri — '+p.name+' · '+p.email,
  'Çatdırılma — '+markets[p.market].country+' · '+p.town+' · '+p.postal+' · '+p.market,
  'Model — '+model+' · '+p.width+' × '+p.depth+' '+p.unit,
  'Profil — '+finishLabel(p.color,'az'),
  'LED — '+(p.light?'bəli, ayrıca hesabla':'xeyr'),
  items?('Dəstlərin ilkin cəmi · '+price.currency+' '+totals.subtotal+(totals.custom?' + ayrıca qiymətləndirilən parça dam':'')+(totals.extras?' + aksesuarlar':'')):price.rate?'Sandıq daxil ilkin qiymət — '+price.currency+' '+price.total:'Fərdi qiymət hesabla',
  'Montaj — '+({self:'müştəri',local:'yerli usta'}[p.install]||'dəqiqləşdirilməlidir'),
  'Ödəniş seçimi — '+(p.plan==='split'?'50% + 50%':p.plan==='full'?'100%':'dəqiqləşdirilməlidir'),
  'Ünvan növü — '+(p.site==='home'?'yaşayış':'kommersiya')+' · Boşaltma avadanlığı — '+({yes:'var',no:'yoxdur',unknown:'bilinmir'}[p.unload]),
  'Çertyoj, yük tələbləri, nəqliyyat, gömrük, boşaltma, vergi, müddət və ödəniş şərtlərini yoxlayın.',
  ...(items?items.map((x,i)=>(i+1)+'. '+describe(x)):[]),
  ...(p.phone?['Tel · '+p.phone]:[]),...(p.street?['Ünvan · '+p.street]:[]),
  ...attribution
 ];
 const text=[...lines,'Sifarişi aç',link].join('\n');
 const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const html='<div style="font:16px/1.5 Arial;color:#193127;max-width:600px"><h2>'+escape(lines[0])+'</h2><p>'+lines[1]+'</p><a style="display:inline-block;padding:12px 20px;border-radius:8px;background:#203e2a;color:white;text-decoration:none" href="'+link+'">Sifarişi aç →</a>'+lines.slice(2).map((line,i)=>'<p>'+(i===3?'<span style="display:inline-block;width:18px;height:18px;border-radius:50%;border:1px solid #bbb;vertical-align:middle;background-color:'+ral[p.color]+'"></span> ':'')+escape(line)+'</p>').join('')+'</div>';
 try {
 const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'order-'+p.id},body:JSON.stringify({from:env.FROM_EMAIL||'ArtDeco Outdoor <orders@artdecopergola.com>',to:[env.ADMIN_EMAIL||'artdeco.can@gmail.com'],reply_to:p.email,subject,text,html})});
 if(!res.ok||!(await res.json()).id) return reply(502,{error:'delivery'});
 // An order retry must never create a second receipt or reopen a progressed order.
 if(items){
  const sql=(query,...args)=>env.ORDERS.prepare(query).bind(...args);
  try{
   const event=await sql("INSERT INTO kit_events(ref,stage) SELECT ?,'review' WHERE NOT EXISTS(SELECT 1 FROM kit_events WHERE ref=?) RETURNING seq",ref,ref).first();
   if(event){
    const count=await sql("SELECT count(*) AS n FROM kit_orders WHERE email=? AND created>unixepoch()-3600",p.email.toLowerCase()).first();
    if(count.n<=5)await notify(sql,env,event.seq);
   }
  }catch{console.error('Receipt pending',ref)}
 }
 return reply(200,{ref,price,account:!!env.ORDERS});
 }catch{return reply(502,{error:'delivery'})}
}

