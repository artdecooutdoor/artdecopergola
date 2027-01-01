import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {onRequest} from './functions/api/account.js';
import {onRequestPost} from './functions/api/order.js';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('orders.sql','utf8'));
const env={FROM_EMAIL:'team@example.com',RESEND_API_KEY:'mock',ORDERS:{prepare(q){
 const s=db.prepare(q);
 return {bind:(...args)=>({first:()=>s.get(...args),run:()=>({meta:s.run(...args)}),all:()=>({results:s.all(...args)})})}
}}};
let msg,task;
global.fetch=async(url,opt)=>{msg=JSON.parse(opt.body);return Response.json({id:'test'})};
const origin='https://artdecopergola.com';
const call=(data,cookie='',api=onRequest)=>api({env,request:new Request(origin+'/api/'+(api===onRequest?'account':'order'),{method:data?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},body:data?JSON.stringify(data):undefined}),waitUntil:p=>task=p});
const order={market:'en-us',postal:'10001',model:'louvered-pergola',width:13,depth:13,height:8.5,unit:'ft',color:'7016',light:true,town:'NYC',plan:'split',install:'self',site:'home',unload:'no',name:'Sample',email:'sample@example.com',consent:true,id:crypto.randomUUID()};
const first=await call(order,'',onRequestPost);
assert.equal(first.status,200);
const {ref}=await first.json();
assert.equal(msg.to[0],'artdeco.can@gmail.com');
assert.ok(msg.html.includes('href="https://artdecopergola.com/orders-admin/?ref='+ref+'"'));
assert.ok(msg.text.includes('RAL 7016'));
assert.equal((await call(order,'',onRequestPost)).status,200);
assert.equal((await call({...order,email:'other@example.com'},'',onRequestPost)).status,409);
assert.equal((await call({...order,email:'other@example.com',id:crypto.randomUUID()},'',onRequestPost)).status,200);
db.prepare('INSERT INTO kit_events(ref,stage,tracking) VALUES(?,?,?)').run(ref,'shipped','SHIP-TEST');
assert.equal((await call()).status,401);
assert.equal((await call({action:'login',market:order.market,email:order.email})).status,202);
await task;
const token=msg.text.split('#access=')[1];
const login=await call({action:'verify',token});
assert.equal(login.status,200);
assert.equal((await call({action:'verify',token})).status,401);
const cookie=login.headers.get('set-cookie').split(';')[0];
const view=await (await call(null,cookie)).json();
assert.equal(view.orders.length,1);
assert.equal(view.orders[0].events[0].tracking,'SHIP-TEST');
assert.equal((await call({action:'logout'},cookie)).status,200);
assert.equal((await call(null,cookie)).status,401);
console.log('PASS: order, duplicate, isolation, single-use link, shipment, logout');
import {onRequest as admin} from './functions/api/admin.js';
const staff=(p,c='')=>call(p,c,admin);
assert.equal((await staff(null,cookie)).status,401);
assert.equal((await staff({action:'login',ref,email:'artdeco.can@gmail.com'})).status,202);
assert.ok(msg.text.includes('/orders-admin/?ref='+ref+'#access='));
const loginData={action:'verify',token:msg.text.split('#access=')[1]};
assert.equal((await call(loginData)).status,401);
db.exec("CREATE TRIGGER reject_session BEFORE UPDATE OF kind ON kit_access WHEN NEW.kind='staff' BEGIN SELECT RAISE(ABORT,'test write failure'); END;");
assert.equal((await staff(loginData)).status,503);
db.exec('DROP TRIGGER reject_session');
const auth=await staff(loginData);
assert.equal(auth.status,200);
assert.match(auth.headers.get('set-cookie'),/Path=\/; HttpOnly; Secure; SameSite=Strict/);
assert.equal((await staff(loginData)).status,401);
const staffCookie=auth.headers.get('set-cookie').split(';')[0];
const list=async()=> (await (await staff(null,staffCookie)).json()).orders;
assert.equal((await list()).length,2);
const update={action:'update',ref,seq:1,stage:'delivered'};
const result=await staff(update,staffCookie);
assert.equal((await result.json()).state,'sent');
assert.equal(msg.to[0],order.email);
assert.ok(msg.text.includes('Delivered'));
assert.ok(msg.text.includes('Pulver Matt · Anthracite grey · RAL 7016')&&msg.html.includes('#29333D'));
assert.equal((await staff(update,staffCookie)).status,409);
const {ref:caRef}=await (await call({...order,market:'fr-ca',postal:'M5V 2T6',id:crypto.randomUUID()},'',onRequestPost)).json();
const originalFetch=global.fetch;
global.fetch=async()=>Response.json({},{status:500});
const ca=await (await staff({action:'update',ref:caRef,seq:0,stage:'quoted'},staffCookie)).json();
assert.equal(ca.state,'failed');
global.fetch=originalFetch;
const retry={action:'retry',seq:ca.seq,ref:caRef};
assert.equal((await (await staff(retry,staffCookie)).json()).state,'sent');
assert.ok(msg.text.includes('Devis'));
assert.ok(msg.text.includes('Gris anthracite'));
assert.equal((await (await staff(retry,staffCookie)).json()).state,'unchanged');
assert.equal((await list()).find(o=>o.ref===caRef).events.length,1);

// Multi-kit checkout and the approval gates use actual API handlers and SQLite.
const cartOrder={...order,id:crypto.randomUUID(),email:'cart@example.com',items:[{...order,qty:2,zip:true,glass:true},{...order,qty:1,color:'8014',model:'retractable-pergola'}]};
for(const height of [undefined,0,20,'8'])assert.equal((await call({...cartOrder,items:[{...order,height}]},'',onRequestPost)).status,422);
for(const posts of [[8,9],[8,9,99],null])assert.equal((await call({...cartOrder,items:[{...order,posts}]},'',onRequestPost)).status,422);
const placed=await call(cartOrder,'',onRequestPost);
assert.equal(placed.status,200);
const cartRef=(await placed.json()).ref;
assert.equal(msg.to[0],cartOrder.email);assert.ok(msg.text.includes('No payment has been taken')&&msg.text.includes('/en-us/account/')&&!msg.text.includes('orders-admin'));
assert.ok(msg.text.includes('Front ZIP')&&msg.text.includes('RAL 8014'));
assert.equal((await call({...cartOrder,items:[{...order,qty:0}]},'',onRequestPost)).status,422);
await call({action:'login',market:'en-us',email:cartOrder.email});await task;
const access=await call({action:'verify',token:msg.text.split('#access=')[1]});
const client=access.headers.get('set-cookie').split(';')[0];
let seq=db.prepare('SELECT seq FROM kit_events WHERE ref=?').get(cartRef).seq;
assert.equal((await call(cartOrder,'',onRequestPost)).status,200);
assert.equal(db.prepare('SELECT count(*) AS n FROM kit_events WHERE ref=?').get(cartRef).n,1);
const french={...cartOrder,id:crypto.randomUUID(),email:'fr@example.com',market:'fr-ca',postal:'M5V 2T6'};
const frRequest=await call(french,'',onRequestPost);
assert.equal(frRequest.status,200);
assert.ok(msg.text.includes('Aucun paiement')&&msg.text.includes('/fr-ca/account/'));
const mailer=global.fetch;
global.fetch=async(u,opt)=>JSON.parse(opt.body).to[0]==='failed@example.com'?new Response('',{status:503}):mailer(u,opt);
const failed=await call({...cartOrder,id:crypto.randomUUID(),email:'failed@example.com'},'',onRequestPost);
assert.equal(failed.status,200);
const failedRef=(await failed.json()).ref;
const pending=db.prepare('SELECT e.seq,m.state FROM kit_events e JOIN kit_mail m ON m.seq=e.seq WHERE ref=?').get(failedRef);
assert.equal(pending.state,'failed');global.fetch=mailer;
assert.equal((await (await staff({action:'retry',ref:failedRef,seq:pending.seq},staffCookie)).json()).state,'sent');
console.log('PASS customer receipt EN/FR, duplicate prevention, failed receipt retry');
async function advance(step,extra={},expected=200){
 const response=await staff({action:'update',ref:cartRef,seq,step,...extra},staffCookie);
 assert.equal(response.status,expected,step);
 if(expected===200)seq=(await response.json()).seq;
}
await advance('building',{},422);
await advance('offer',{kit:100000,freight:50000,other:500,pay:'https://untrusted.invalid'},422);
await advance('offer',{kit:100000,freight:50000,other:500});
await advance('drawing',{},422);
await advance('paid',{receipt:'BANK1',confirm:true});
await advance('drawing',{version:'V1',url:'https://drive.google.com/file/d/TEST'});
const decide=(decision,session=client)=>call({action:'drawing',ref:cartRef,decision,note:'Please revise',seq},session);
assert.equal((await decide('approve','')).status,409);
assert.equal((await decide('revise')).status,200);
assert.equal((await decide('approve')).status,409);
const latest=async()=> (await (await call(null,client)).json()).orders[0].events.at(-1);
seq=(await latest()).seq;
await advance('drawing',{version:'V2',url:'https://drive.google.com/file/d/TEST2'});
assert.equal((await decide('approve')).status,200);
seq=(await latest()).seq;
await advance('building');
await advance('shipped',{carrier:'Test',tracking:'T'},422);
await advance('ready');
await advance('balance');
await advance('settled',{receipt:'BANK2',confirm:true});
await advance('shipped',{carrier:'Test',tracking:'T'});
await advance('delivered');
assert.equal((await latest()).job.paid,150500);
assert.equal((await latest()).job.receipt,undefined);
console.log('PASS: cart, quote, payment, revision, drawing approval, production, balance, delivery');

import {onRequest as factory} from './functions/api/factory.js';
{
const newOrder={...cartOrder,id:crypto.randomUUID(),email:'factory-client@example.com',plan:'full'};
const fref=(await (await call(newOrder,'',onRequestPost)).json()).ref;
let fseq=db.prepare('SELECT seq FROM kit_events WHERE ref=?').get(fref).seq;
const manage=async(action,extra={})=>staff({ref:fref,action,seq:fseq,...extra},staffCookie);
const update=async(step,extra={})=>{
 const res=await manage('update',{step,...extra});
 assert.equal(res.status,200);fseq=(await res.json()).seq;
};
const recipient='tkn@example.com';
assert.equal((await manage('invite',{email:recipient})).status,409);
await update('offer',{kit:400000,freight:400,other:100});
assert.equal((await manage('update',{step:'paid',receipt:'BANK1',confirm:true})).status,409);
await update('paid',{receipt:'BANK3',confirm:true});
assert.equal((await manage('invite',{email:recipient})).status,200);
let bearer=msg.text.split('#key=')[1];
assert.ok(bearer);
const portal=async(data,key=bearer,path='/api/factory',cookie='')=>{
 let body;
 if(data){
  body=new FormData();
  for(const [k,v] of Object.entries({seq:fseq,confirm:'yes',...data}))body.set(k,v);
 }
 const request=new Request(new URL(path,origin),{method:body?'POST':'GET',body,headers:{origin,authorization:'Bearer '+key,cookie}});
 if(body)request.headers.set('content-length',String((await request.clone().arrayBuffer()).byteLength));
 return factory({request,env})
};
const readJob=async()=>{const r=await portal();assert.equal(r.status,200);const job=await r.json();fseq=job.seq;return job};
const spec=await readJob();
assert.equal(spec.items[0].widthMm,3962);assert.equal(spec.items[0].clearHeightMm,2591);
assert.ok(!('email' in spec)&&!('total' in spec));
assert.equal((await portal({step:'building',workId:'a'})).status,422);
const drawing={step:'drawing',version:'V1',pdf:new Blob(['%PDF-1.7\n%%EOF'])};
assert.equal((await portal({...drawing,pdf:new Blob(['bad'])})).status,422);
assert.equal((await portal(drawing)).status,200);
assert.equal((await portal(drawing)).status,409);
const uploaded=await readJob();
assert.equal((await portal(null,'',uploaded.url,client)).status,404);
assert.equal((await portal(null,'',uploaded.url,staffCookie)).status,200);
await call({action:'login',market:'en-us',email:newOrder.email});await task;
const fAuth=await call({action:'verify',token:msg.text.split('#access=')[1]});
const fc=fAuth.headers.get('set-cookie').split(';')[0];
assert.equal(await (await portal(null,'',uploaded.url,fc)).text(),'%PDF-1.7\n%%EOF');
const savedFetch=global.fetch;
let rotated;
global.fetch=async(u,opt)=>{const data=JSON.parse(opt.body);if(data.to[0]===recipient)rotated=data.text.split('#key=')[1];return savedFetch(u,opt)};
for(const decision of ['revise','approve']){
 assert.equal((await call({action:'drawing',ref:fref,decision,seq:fseq,note:'Height'},fc)).status,200);
 assert.equal((await portal()).status,401);
 bearer=rotated;const stage=await readJob();
 if(decision==='revise'){
  assert.equal(stage.revision,'Height');
  assert.equal((await portal(drawing)).status,422);
  assert.equal((await portal({...drawing,version:'V2'})).status,200);
  await readJob();
 }
}
assert.equal((await portal({step:'building',version:'V1',workId:'TKN-1'})).status,422);
assert.equal((await portal({step:'building',version:'V2',workId:'TKN-1'})).status,200);
await readJob();
assert.equal((await manage('update',{step:'shipped',carrier:'Test',tracking:'C'})).status,422);
assert.equal((await portal({step:'ready',packing:'1 x 4100 x 1200 x 700 mm, 720 kg'})).status,200);
assert.equal((await readJob()).step,'ready');
assert.equal((await manage('revoke')).status,200);
assert.equal((await portal()).status,401);
await update('shipped',{carrier:'Test',tracking:'C'});
await update('delivered');
global.fetch=savedFetch;
}
console.log('PASS factory invitations, scoped PDFs, revision, approval, production, packing, revocation and duplicate receipt');

assert.equal((await staff({action:'logout'},staffCookie)).status,200);
assert.equal((await staff(null,staffCookie)).status,401);
console.log('PASS: staff access, isolation, update, conflict, failure and retry, FR/EN, logout');

for(const color of ['1013','7016','8014','8019','9005','9016']){
 const res=await call({...order,id:crypto.randomUUID(),color,name:'A <test>'},'',onRequestPost);
 assert.equal(res.status,200);
 const data=await res.json();
 assert.equal(JSON.parse(db.prepare('SELECT details FROM kit_orders WHERE ref=?').get(data.ref).details).color,color);
 assert.ok(msg.html.includes('A &lt;test&gt;')&&msg.html.includes('RAL '+color)&&msg.text.includes('?ref='+data.ref));
}
console.log('PASS: six finishes, storage, work order email and staff link');
