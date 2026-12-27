import {decode,encode} from '../../src/shop/workflow.js';
import {notify,invite} from './admin.js';
const live = new Set(['artdecopergola.com','www.artdecopergola.com']);
const cookie = '__Host-artdeco';
const reply = (status, body={}, extra={}) => Response.json(body,{status,headers:{'Cache-Control':'private, no-store',...extra}});
const token = () => crypto.randomUUID()+crypto.randomUUID();
async function digest(value) {
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}

export async function onRequest({request,env,waitUntil}) {
 const url=new URL(request.url);
 if(!live.has(url.hostname)) return reply(404,{preview:true});
 const db=env.ORDERS;
 if(!db)return reply(503,{error:'storage'});
 const sql=(s,...args)=>db.prepare(s).bind(...args);
 const now=Math.floor(Date.now()/1000);
 const session=await digest(request.headers.get('cookie')?.match(/(?:^|; *)__Host-artdeco=([a-f0-9-]{72})(?:;|$)/)?.[1]||'');
 const setCookie=(value,seconds)=>({'Set-Cookie':cookie+'='+value+'; Max-Age='+seconds+'; Path=/; Secure; HttpOnly; SameSite=Lax'});
 try {
  if(request.method==='GET'){
   const user=await sql("SELECT email FROM kit_access WHERE token=? AND kind='session' AND expires>?",session,now).first();
   if(!user)return reply(401,{});
   const {results}=await sql('SELECT ref,details,created FROM kit_orders WHERE email=? ORDER BY created DESC, rowid DESC',user.email).all();
   const events=await sql('SELECT e.seq,e.ref,e.stage,e.note,e.carrier,e.tracking,e.eta,e.created FROM kit_events e JOIN kit_orders o ON o.ref=e.ref WHERE o.email=? ORDER BY e.seq',user.email).all();
   return reply(200,{email:user.email,orders:results.map(row=>{
    const {attribution,...details}=JSON.parse(row.details);
    return {...row,details,events:events.results.filter(e=>e.ref===row.ref).map(e=>{const event=decode(e);if(event.job){
     for(const key of ['receipt','invoice','rate','workId','packing'])delete event.job[key];
     if(event.job.expires&&event.job.expires<=now)delete event.job.pay;
    }return event})};
   })});
  }
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))return reply(403,{});
  if(Number(request.headers.get('content-length'))>3000)return reply(413,{});
  const data=await request.json().catch(()=>null);
  if(data?.action==='drawing'){
   if(!['approve','revise'].includes(data.decision)||!Number.isSafeInteger(data.seq)||typeof data.ref!=='string')return reply(422);
   const prev=decode(await sql("SELECT e.* FROM kit_events e JOIN kit_orders o ON o.ref=e.ref JOIN kit_access a ON a.email=o.email WHERE a.token=? AND a.kind='session' AND a.expires>? AND e.ref=? ORDER BY e.seq DESC LIMIT 1",session,now,data.ref).first());
   if(!prev||prev.seq!==data.seq||prev.job?.step!=='drawing')return reply(409);
   const ok=data.decision==='approve';
   if(!ok&&(typeof data.note!=='string'||!data.note.trim()||data.note.length>400))return reply(422);
   const note=encode(ok?null:data.note.trim(),{...prev.job,step:ok?'approved':'revise'});
   const event=await sql('INSERT INTO kit_events(ref,stage,note) SELECT ref,?,? FROM kit_orders WHERE ref=? AND (SELECT MAX(seq) FROM kit_events WHERE ref=?)=? RETURNING seq',ok?'approved':'quoted',note,data.ref,data.ref,data.seq).first();
   if(!event)return reply(409);
   await notify(sql,env,event.seq).catch(()=>null);
   if(env.RESEND_API_KEY){
    const factory=await sql("SELECT email FROM kit_access WHERE kind=? AND expires>unixepoch() ORDER BY rowid DESC LIMIT 1",'factory:'+data.ref).first();
    const alerted=factory&&await invite(sql,env,data.ref,factory.email,event.seq,true).catch(()=>false);
    const message={from:env.FROM_EMAIL||'ArtDeco Outdoor <orders@artdecopergola.com>',to:[env.ORDER_ADMIN_EMAIL||env.ADMIN_EMAIL||'artdeco.can@gmail.com'],subject:'ArtDeco · '+data.ref+' · '+(ok?'Çertyoj təsdiqləndi':'Düzəliş istənildi'),text:(factory&&!alerted?'TKN notification failed. Please resend.\n':'')+'https://artdecopergola.com/orders-admin/?ref='+data.ref+'\n'+prev.job.version};
    waitUntil(fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'drawing-'+event.seq},body:JSON.stringify(message)}).catch(()=>{}))
   }
   return reply(200,{});
  }
  if(data?.action==='logout'){
   await sql("DELETE FROM kit_access WHERE token=? AND kind='session'",session).run();
   return reply(200,{},setCookie('',0));
  }
  if(data?.action==='verify'&&typeof data.token==='string'&&/^[a-f0-9-]{72}$/.test(data.token)){
   const user=await sql("DELETE FROM kit_access WHERE token=? AND kind='link' AND expires>? RETURNING email",await digest(data.token),now).first();
   if(!user)return reply(401,{});
   const secret=token();
   await sql("INSERT INTO kit_access VALUES(?,?,'session',?)",await digest(secret),user.email,now+86400).run();
   return reply(200,{},setCookie(secret,86400));
  }
  if(data?.action!=='login'||!['en-us','en-ca','fr-ca'].includes(data.market)||typeof data.email!=='string'||data.email.length>160||!/^\S+@[^\s@]+\.[^\s@]+$/.test(data.email))return reply(400,{});
  if(!env.RESEND_API_KEY)return reply(503,{});
  const email=data.email.toLowerCase();
  await sql('DELETE FROM kit_access WHERE expires<=?',now).run();
  const ip=await digest(request.headers.get('cf-connecting-ip')||'unknown');
  const guard=await sql("INSERT INTO kit_access SELECT ?,?,'limit',? WHERE (SELECT count(*) FROM kit_access WHERE email=? AND kind='limit')<10",token(),ip,now+600,ip).run();
  if(!guard.meta.changes)return reply(429,{});
  const accepted=await sql("INSERT OR IGNORE INTO kit_access VALUES(?,?,'limit',?)",await digest('limit:'+email),'',now+90).run();
  if(accepted.meta.changes){
   waitUntil((async()=>{
    if(!await sql('SELECT 1 FROM kit_orders WHERE email=? LIMIT 1',email).first())return;
    const key=token(),hash=await digest(key);
    await sql("INSERT INTO kit_access VALUES(?,?,'link',?)",hash,email,now+900).run();
    const fr=data.market==='fr-ca';
    const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({
     from:env.FROM_EMAIL||'ArtDeco Outdoor <orders@artdecopergola.com>',to:[email],subject:fr?'ArtDeco · Accès à mes commandes':'ArtDeco · Access your orders',
     text:(fr?'Lien personnel à usage unique valable 15 minutes. Ne le partagez pas. Si vous n’avez pas demandé ce lien, ignorez ce message.':'Use this private link once within 15 minutes. Do not share it. If you did not request this email, you can ignore it.')+'\n\n'+url.origin+'/'+data.market+'/account/#access='+key
    })});
    if(!res.ok){await sql('DELETE FROM kit_access WHERE token=?',hash).run();console.error('Account email failed',res.status)}
   })());
  }
  return reply(202,{});
 }catch{return reply(503,{})}
}
