import {describe} from '../../src/shop/cart.js';
import {decode,encode,transition,steps} from '../../src/shop/workflow.js';
import {finishLabel,ral} from '../../src/config/ral.js';
const stages=['review','quoted','approved','building','shipped','delivered','cancelled'];
const labels={
 en:['Request received','Quote ready','Plan approved','In production','Shipped','Delivered','Cancelled'],
 fr:['Demande reçue','Devis prêt','Plan approuvé','En fabrication','Expédiée','Livrée','Annulée']
};
const reply=(status,data={},headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',...headers}});
const key=()=>crypto.randomUUID()+crypto.randomUUID();
export async function hash(value){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
const cookie=(value,ttl)=>({'Set-Cookie':'__Host-adstaff='+value+'; Max-Age='+ttl+'; Path=/; HttpOnly; Secure; SameSite=Strict'});
const sender=env=>env.FROM_EMAIL||'ArtDeco Outdoor <orders@artdecopergola.com>';
export async function send(env,to,subject,text,id,html){
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify({from:sender(env),to:[to],subject,text,html}),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Email not accepted');
 const {id:providerId}=await response.json();
 if(!providerId)throw Error('Missing email ID');
 return providerId;
}
export async function invite(sql,env,ref,email,seq,renew=false){
 const token=crypto.randomUUID()+crypto.randomUUID(),digest=await hash(token);
 const kind='factory:'+ref;
 const record=await sql("INSERT INTO kit_access SELECT ?,?,?,unixepoch()+2592000 WHERE (SELECT MAX(seq) FROM kit_events WHERE ref=?)=? AND (?=0 OR EXISTS(SELECT 1 FROM kit_access WHERE kind=? AND email=? AND expires>unixepoch())) RETURNING token",digest,email,kind,ref,seq,+renew,kind,email).first();
 if(!record)return false;
 try{
  await send(env,email,'ArtDeco | Teknik dosya '+ref,'Sipariş dosyanız güncellendi. İşlem yapmadan önce portalda güncel durumu ve çizim sürümünü kontrol edin. Bu özel bağlantıyı paylaşmayın. 30 gün geçerlidir.\n\nhttps://artdecopergola.com/factory/#key='+token,'factory-'+digest);
 }catch{
  await sql('DELETE FROM kit_access WHERE token=?',digest).run();return false;
 }
 await sql("DELETE FROM kit_access WHERE kind=? AND rowid<(SELECT rowid FROM kit_access WHERE token=?)",kind,digest).run();
 return true;
}
export async function notify(sql,env,seq){
 const job=await sql("UPDATE kit_mail SET state='sending', attempts=attempts+1,updated=unixepoch() WHERE seq=? AND (state IN ('pending','failed') OR (state='sending' AND updated<unixepoch()-120)) RETURNING seq,attempts",seq).first();
 if(!job)return 'unchanged';
 const row=await sql('SELECT e.*,o.email,o.details FROM kit_events e JOIN kit_orders o ON o.ref=e.ref WHERE e.seq=?',seq).first();
 Object.assign(row,decode(row));
 const {market,color,items,currency}=JSON.parse(row.details),fr=market==='fr-ca',t=(en,f)=>fr?f:en;
 const stage=row.job?steps[row.job.step][fr?1:0]:labels[fr?'fr':'en'][stages.indexOf(row.stage)];
 const finish=items?items.map(x=>x.qty+' × '+finishLabel(x.color,market)).join(' · '):finishLabel(color,market);
 if(row.job?.step==='paid'&&job.attempts===1){
  const contact=await sql("SELECT email FROM kit_access WHERE token='factory-default' AND kind='supplier' AND expires>unixepoch()").first();
  if(contact&&!await sql("SELECT 1 FROM kit_access WHERE kind=?", 'factory:'+row.ref).first()){
   const sent=await invite(sql,env,row.ref,contact.email,seq).catch(()=>false);
   if(!sent)await send(env,env.ORDER_ADMIN_EMAIL||'artdeco.can@gmail.com','ArtDeco | TKN invitation failed '+row.ref,'https://artdecopergola.com/orders-admin/?ref='+row.ref,'factory-error-'+seq).catch(()=>{});
  }
 }
 const receipt=items&&row.stage==='review';
 const text=[receipt?t('Your ArtDeco quote request','Votre demande de devis ArtDeco')+' '+row.ref:t('Your ArtDeco order','Votre commande ArtDeco')+' '+row.ref,stage,
  receipt&&t('No payment has been taken. We will review your dimensions, options and delivery costs before emailing a quote. Production requires payment and your approval of the technical drawing.','Aucun paiement effectué. Nous vérifierons les dimensions, les options et les frais de livraison avant de vous envoyer un devis. La fabrication nécessite un paiement et votre validation du plan technique.'),
  receipt?items.map((item,i)=>(i+1)+'. '+describe(item,market)).join('\n'):finish,row.note,
  receipt&&t('Use this email address to sign in and review your measurements. If you did not request a quote, you can ignore this email.','Connectez-vous avec cette adresse courriel pour vérifier vos mesures. Si vous n’avez pas demandé de devis, ignorez ce message.'),
  row.job?.total&&t('Order total ','Total ')+currency+' '+(row.job.total/100).toFixed(2),
  row.job?.version&&t('Drawing version ','Version du plan ')+row.job.version,
  row.carrier&&t('Carrier: ','Transporteur : ')+row.carrier,
  row.tracking&&t('Tracking number: ','Numéro de suivi : ')+row.tracking,
  row.eta&&t('Estimated arrival: ','Arrivée prévue : ')+row.eta,
  t('View your order history','Voir votre historique'),
  'https://artdecopergola.com/'+market+'/account/','ArtDeco Outdoor'].filter(Boolean).join('\n\n');
 const safe=text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>');
 const html=finish?safe.replace(finish,'<span style="display:inline-block;width:18px;height:18px;vertical-align:middle;border-radius:50%;border:1px solid #bbb;background-color:'+ral[color]+'"></span> '+finish).replace('https://artdecopergola.com/'+market+'/account/','<a href="https://artdecopergola.com/'+market+'/account/">ArtDeco · '+row.ref+'</a>'):undefined;
 let id;
 try{id=await send(env,row.email,'ArtDeco · '+row.ref+' · '+stage,text,'status-'+row.ref+'-'+seq,html)}
 catch{
  await sql("UPDATE kit_mail SET state='failed',updated=unixepoch() WHERE seq=?",seq).run();
  return 'failed';
 }
 await sql("UPDATE kit_mail SET state='sent',provider_id=?,updated=unixepoch() WHERE seq=?",id,seq).run();
 return 'sent';
}
export async function onRequest({request,env}){
 const url=new URL(request.url);
 if(!['artdecopergola.com','www.artdecopergola.com'].includes(url.hostname))return reply(404);
 if(!env.ORDERS)return reply(503);
 const sql=(q,...args)=>env.ORDERS.prepare(q).bind(...args);
 const owner=(env.ORDER_ADMIN_EMAIL||'artdeco.can@gmail.com').trim().toLowerCase();
 const now=Math.floor(Date.now()/1000);
 try{
  let p={};
  if(request.method!=='GET'){
   if(request.method!=='POST'||request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))return reply(403);
   if(+request.headers.get('content-length')>4096)return reply(413);
   const raw=await request.text();
   if(raw.length>4096)return reply(413);
   p=JSON.parse(raw);
   if(!p||typeof p.action!=='string')return reply(400);
  }
  if(p.action==='login'){
   if(!env.RESEND_API_KEY)return reply(503);
   if(typeof p.email!=='string'||p.email.trim().toLowerCase()!==owner)return reply(202);
   await sql('DELETE FROM kit_access WHERE expires<=?',now).run();
   const guard=await sql("INSERT OR IGNORE INTO kit_access VALUES(?,?,'limit',?)",await hash('admin:'+owner),'',now+120).run();
   if(!guard.meta.changes)return reply(202);
   const secret=key(),digest=await hash(secret);
   await sql("INSERT INTO kit_access VALUES(?,?,'staff-link',?)",digest,owner,now+600).run();
   await send(env,owner,'ArtDeco · İdarəetmə panelinə giriş','Bu şəxsi keçid 10 dəqiqə ərzində bir dəfə işləyir. Keçidi paylaşmayın. Sorğunu siz göndərməmisinizsə, məktubu nəzərə almayın.\n\n'+url.origin+'/orders-admin/'+(typeof p.ref==='string'&&/^AD-[A-F0-9]{8}-[A-F0-9]{4}$/.test(p.ref)?'?ref='+p.ref:'')+'#access='+secret,'staff-'+digest);
   return reply(202);
  }
  if(p.action==='verify'){
   if(typeof p.token!=='string'||!/^[a-f0-9-]{72}$/.test(p.token))return reply(401);
   const token=key();
   // Redeem and create the session in one statement so a write failure cannot consume the link.
   const valid=await sql("UPDATE kit_access SET token=?,kind='staff',expires=? WHERE token=? AND email=? AND kind='staff-link' AND expires>? RETURNING email",await hash(token),now+14400,await hash(p.token),owner,now).first();
   if(!valid)return reply(401);
   return reply(200,{},cookie(token,14400));
  }
  const token=request.headers.get('cookie')?.match(/(?:^|; *)__Host-adstaff=([a-f0-9-]{72})(?:;|$)/)?.[1];
  if(!token)return reply(401);
  const session=await hash(token);
  if(!await sql("SELECT 1 FROM kit_access WHERE token=? AND email=? AND kind='staff' AND expires>?",session,owner,now).first())return reply(401);
  if(p.action==='logout'){
   await sql('DELETE FROM kit_access WHERE token=?',session).run();
   return reply(200,{},cookie('',0));
  }
  if(request.method==='GET'){
   const {results}=await sql("SELECT ref,email,created,details FROM kit_orders WHERE created<=? ORDER BY created DESC,rowid DESC",now).all();
   const events=await sql('SELECT e.*,m.state,m.updated FROM kit_events e LEFT JOIN kit_mail m ON e.seq=m.seq WHERE e.created<=? ORDER BY e.seq',now).all();
   const index=new Map(results.map(o=>[o.ref,{...o,details:JSON.parse(o.details),events:[]}]));
   for(const e of events.results)index.get(e.ref)?.events.push(decode(e));
   const grants=await sql("SELECT kind,email,expires FROM kit_access WHERE kind LIKE 'factory:%' AND expires>unixepoch() ORDER BY rowid").all();
   for(const g of grants.results){const o=index.get(g.kind.slice(8));if(o)o.factory={email:g.email,expires:g.expires}}
   const supplier=await sql("SELECT email FROM kit_access WHERE token='factory-default' AND kind='supplier' AND expires>unixepoch()").first();
   return reply(200,{supplier:supplier?.email||'',orders:[...index.values()],paymentEnabled:!!env.PAYMENT_HOSTS?.trim()});
  }
  if(p.action==='supplier'){
   if(p.email==='')await sql("DELETE FROM kit_access WHERE token='factory-default'").run();
   else{
    if(typeof p.email!=='string'||p.email.length>160||!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(p.email))return reply(422);
    await sql("INSERT OR REPLACE INTO kit_access VALUES('factory-default',?,'supplier',253402300799)",p.email).run();
   }
   return reply(200);
  }
  if(!Number.isSafeInteger(p.seq)||p.seq<0||typeof p.ref!=='string'||!/^AD-[A-F0-9]{8}-[A-F0-9]{4}$/.test(p.ref))return reply(422);
  if(p.action==='revoke'){
   await sql("DELETE FROM kit_access WHERE kind=?",'factory:'+p.ref).run();
   return reply(200);
  }
  if(p.action==='invite'){
   const event=decode(await sql('SELECT * FROM kit_events WHERE ref=? ORDER BY seq DESC LIMIT 1',p.ref).first());
   if(event?.seq!==p.seq||!event?.job?.paid||!['paid','drawing','revise','approved','building'].includes(event.job.step))return reply(409);
   if(typeof p.email!=='string'||p.email.length>160||!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(p.email))return reply(422);
   return reply(await invite(sql,env,p.ref,p.email,p.seq)?200:503);
  }
  if(p.action==='retry'){
   if(!await sql('SELECT 1 FROM kit_events WHERE seq=? AND ref=?',p.seq,p.ref).first())return reply(404);
   return reply(200,{state:await notify(sql,env,p.seq)});
  }
  if(p.action!=='update'||(!p.step&&!stages.includes(p.stage)))return reply(422);
  const fields=[p.note??'',p.carrier??'',p.tracking??'',p.eta??''];
  if(fields.some((x,i)=>typeof x!=='string'||x.length>[500,100,120,10][i]||/[\x00-\x1f\x7f]/.test(x)))return reply(422);
  let [note,carrier,tracking,eta]=fields.map(x=>x.trim()||null);
  if(eta&&(!/^\d{4}-\d{2}-\d{2}$/.test(eta)||!Number.isFinite(Date.parse(eta))||new Date(eta).toISOString().slice(0,10)!==eta))return reply(422);
  if(note?.startsWith('ARTDECO1:'))return reply(422);
  const prev=await sql('SELECT * FROM kit_events WHERE ref=? ORDER BY seq DESC LIMIT 1',p.ref).first();
  if((prev?.seq??0)!==p.seq)return reply(409);
  const order=await sql('SELECT details FROM kit_orders WHERE ref=?',p.ref).first();
  if(!order)return reply(404);
  const d=JSON.parse(order.details);
  if(d.items){
   const next=transition(d,decode(prev)?.job,p,env);
   if(!next)return reply(422);
   p.stage=next.stage;
   note=encode(note,next.job);
  }else if(p.step)return reply(422);
  if(p.stage!=='shipped'&&(carrier||tracking||eta))return reply(422);
  if((prev?.stage??'review')===p.stage&&(!prev||['note','carrier','tracking','eta'].every((k,i)=>(prev[k]||null)===[note,carrier,tracking,eta][i])))return reply(409);
  const receipt=['paid','settled'].includes(p.step)?p.receipt.trim():null;
  const next=await sql(`INSERT INTO kit_events(ref,stage,note,carrier,tracking,eta) SELECT ref,?,?,?,?,? FROM kit_orders WHERE ref=? AND COALESCE((SELECT MAX(seq) FROM kit_events WHERE ref=?),0)=? AND (? IS NULL OR NOT EXISTS(SELECT 1 FROM kit_events WHERE CASE WHEN substr(note,1,9)='ARTDECO1:' AND json_valid(substr(note,10)) THEN json_extract(substr(note,10),'$.job.receipt') END=?)) RETURNING seq`,p.stage,note,carrier,tracking,eta,p.ref,p.ref,p.seq,receipt,receipt).first();
  if(!next)return reply(409);
  return reply(200,{seq:next.seq,state:await notify(sql,env,next.seq)});
 }catch(error){return reply(error instanceof SyntaxError?400:503)}
}
