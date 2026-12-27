import {decode,encode,transition} from '../../src/shop/workflow.js';
import {manifest} from '../../src/shop/dispatch.js';
import {notify,send,hash} from './admin.js';
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const stages=['paid','drawing','revise','approved','building','ready'];
export async function onRequest({request,env}){
 const u=new URL(request.url);
 if(!['artdecopergola.com','www.artdecopergola.com'].includes(u.hostname))return reply(404);
 const sql=(q,...a)=>env.ORDERS.prepare(q).bind(...a);
 try{
 const token=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9-]{72})$/)?.[1];
 const key=await hash(token||'');
 const grant=token&&await sql("SELECT kind,email FROM kit_access WHERE token=? AND kind LIKE 'factory:%' AND expires>unixepoch()",key).first();
 const ref=grant?.kind.slice(8);
 if(request.method==='GET'&&u.searchParams.has('file')){
  const file=u.searchParams.get('file');
  if(!/^[a-f0-9-]{36}$/.test(file))return reply(404);
  const cookie=request.headers.get('cookie')||'';
  const staff=await hash(cookie.match(/(?:^|; *)__Host-adstaff=([a-f0-9-]{72})(?:;|$)/)?.[1]||'');
  const client=await hash(cookie.match(/(?:^|; *)__Host-artdeco=([a-f0-9-]{72})(?:;|$)/)?.[1]||'');
  const row=await sql(`SELECT f.pdf FROM kit_pdf f JOIN kit_orders o ON f.ref=o.ref
   WHERE f.id=? AND (f.ref=? OR EXISTS(SELECT 1 FROM kit_access WHERE expires>unixepoch()
   AND ((token=? AND kind='staff' AND email=?) OR (token=? AND kind='session' AND email=o.email))))`,file,ref||'',staff,(env.ORDER_ADMIN_EMAIL||'artdeco.can@gmail.com').trim().toLowerCase(),client).first();
  if(!row)return reply(404);
  return new Response(new Uint8Array(row.pdf),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="ArtDeco-'+file+'.pdf"','Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"}})
 }
 if(!ref)return reply(401);
 const last=decode(await sql("SELECT e.*,o.details FROM kit_events e JOIN kit_orders o ON o.ref=e.ref WHERE e.ref=? ORDER BY seq DESC LIMIT 1",ref).first());
 const job=last?.job;
 if(!job?.paid||!stages.includes(job.step))return reply(409);
 const d=JSON.parse(last.details);
 if(request.method==='GET')return reply(200,{ref,seq:last.seq,items:manifest(d),step:job.step,version:job.version,url:job.url,workId:job.workId,revision:job.step==='revise'?last.note:null,packing:job.packing});
 if(request.method!=='POST'||request.headers.get('origin')!==u.origin)return reply(403);
 if(!Number(request.headers.get('content-length'))||+request.headers.get('content-length')>1810000)return reply(413);
 const form=await request.formData(),step=form.get('step');
 if(String(last.seq)!==form.get('seq')||form.get('confirm')!=='yes')return reply(409);
 const p={step};
 let fileId,bytes;
 if(step==='drawing'&&['paid','revise'].includes(job.step)){
  const pdf=form.get('pdf');
  if(!pdf?.size||pdf.size>1800000||await pdf.slice(0,5).text()!=='%PDF-'||!(await pdf.slice(-1024).text()).includes('%%EOF'))return reply(422);
  bytes=await pdf.arrayBuffer();fileId=crypto.randomUUID();
  p.url='https://'+u.hostname+'/api/factory?file='+fileId;
  p.version=form.get('version');
  if((await sql("SELECT note FROM kit_events WHERE ref=?",ref).all()).results.some(e=>decode(e).job?.version===p.version))return reply(422);
 }else if(step==='building'&&job.step==='approved'){
  if(form.get('version')!==job.version||!/^[-A-Za-z0-9._/]{1,60}$/.test(form.get('workId')||''))return reply(422);
 }else if(step==='ready'&&job.step==='building'){
  if(!form.get('packing')?.trim()||form.get('packing').length>600)return reply(422);
 }else return reply(422);
 const next=transition(d,job,p,env);
 if(!next)return reply(422);
 if(step==='building')next.job.workId=form.get('workId');
 if(step==='ready')next.job.packing=form.get('packing').trim();
 if(fileId){
  await sql("CREATE TABLE IF NOT EXISTS kit_pdf(id TEXT PRIMARY KEY,ref TEXT NOT NULL REFERENCES kit_orders(ref),pdf BLOB NOT NULL)").run();
  await sql("INSERT INTO kit_pdf VALUES(?,?,?)",fileId,ref,bytes).run();
 }
 const result=await sql(`INSERT INTO kit_events(ref,stage,note) SELECT ?,?,? WHERE (SELECT MAX(seq) FROM kit_events WHERE ref=?)=?
 AND EXISTS(SELECT 1 FROM kit_access WHERE token=? AND kind=? AND expires>unixepoch()) RETURNING seq`,ref,next.stage,encode(null,next.job),ref,last.seq,key,grant.kind).first();
 if(!result){
  if(fileId)await sql('DELETE FROM kit_pdf WHERE id=?',fileId).run();
  return reply(409);
 }
 await Promise.allSettled([notify(sql,env,result.seq),send(env,env.ORDER_ADMIN_EMAIL||'artdeco.can@gmail.com','TKN | '+ref+' | '+step,grant.email+'\nhttps://artdecopergola.com/orders-admin/?ref='+ref,'factory-status-'+result.seq)]);
 return reply(200);
 }catch{return reply(503)}
}
