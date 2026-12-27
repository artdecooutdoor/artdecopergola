import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {synchronize} from './src/shop/automation.js';
import {decode,encode} from './src/shop/workflow.js';
import {manifest,files} from './src/shop/dispatch.js';
import worker from './automation-worker.js';
const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync('orders.sql','utf8'));
const ref='AD-ABCDEF01-2345';
const details={currency:'USD',market:'en-us',plan:'split',name:'Example',street:'Test only',phone:'555',town:'Washington',postal:'20036',site:'home',unload:'no',
 items:[{model:'louvered-pergola',qty:1,width:13,depth:13,unit:'ft',color:'7016',light:true,zip:false,glass:false}]};
assert.equal(manifest(details)[0].approxBaseKg,628);
db.prepare('INSERT INTO kit_orders(id,ref,email,details) VALUES(?,?,?,?)').run('demo',ref,'example@example.com',JSON.stringify(details));
const actions=[],events=()=>db.prepare('select * from kit_events order by seq').all().map(decode),last=()=>events().at(-1);
let badCurrency=true,expired=true,duplicate=true;
const adapter={async fetch(url,options){
 const {id,action,invoice,currency,amount,version,tracking}=JSON.parse(options.body);
 assert.equal(id,options.headers['Idempotency-Key']);
 actions.push(action);
 const data={
  packing:{approved:true,retail:688000,crates:[{lengthMm:4100,widthMm:500,heightMm:550,grossKg:750}]},
  rate:{guaranteed:true,freight:125000,other:43000,reference:'demo',expires:expired?1:2100000000},
  checkout:{invoice:last()?'two':'one',expires:2000000000,url:'https://pay.example.com/test'},
  status:{invoice,status:'captured',receipt:duplicate?'dup':invoice},
  drawing:{version:'V1',reviewed:true,url:'https://drive.google.com/file/d/mock'},
  produce:{version,accepted:true,workId:'WK1'},ready:{ready:true,workId:'WK1'},
  dispatch:{rate:'demo',collected:true,tracking:'TR',carrier:'Demo'},track:{delivered:true,tracking}
 }[action];
 return Response.json({id,ref,currency:badCurrency&&action==='status'?'AZN':currency,amount,...data})
}};
const env={ORDERS:{prepare(q){return {bind:(...args)=>({first:()=>db.prepare(q).get(...args),all:()=>({results:db.prepare(q).all(...args)})})}}},AUTOMATION_FROM:'1',PAYMENT_HOSTS:'pay.example.com',FREIGHT_ADAPTER:adapter,PAYMENT_ADAPTER:adapter,TKN_ADAPTER:adapter};
const run=()=>synchronize(env,ref,async()=>{});
const docs=()=>files({details,ref,events:events()}).map(f=>f[1]);
assert.equal(await run(),false);assert.equal(actions.length,0);
env.AUTOMATION_ENABLED='yes';assert.equal(await run(),false);assert.equal(last(),undefined);
expired=false;assert(await run());assert.equal(last().job.due,428000);
assert.equal(await run(),false);assert.equal(last().job.step,'offer');
badCurrency=false;assert(await run());assert(await run());assert.equal(last().job.step,'drawing');
assert.deepEqual(docs(),['RFQ','TKN-design']);assert.equal(await run(),false);
db.prepare('INSERT INTO kit_events(ref,stage,note) VALUES(?,?,?)').run(ref,'approved',encode(null,{...last().job,step:'approved'}));
assert.deepEqual(docs(),['RFQ','TKN-production']);
assert.equal(await run(),false);
env.TKN_RELEASE='yes';assert(await run());assert(await run());assert.equal(last().job.step,'balance');
assert.equal(await run(),false);
duplicate=false;assert(await run());assert.equal(last().job.step,'settled');
assert.equal(await run(),false);env.FREIGHT_RELEASE='yes';assert(await run());
assert.equal(last().job.step,'shipped');assert(await run());assert.equal(last().job.step,'delivered');
assert.equal(await run(),false);
await worker.scheduled({scheduledTime:Date.now()},{...env,RESEND_API_KEY:'sample'});
assert.equal(actions.filter(a=>a==='produce').length,1);
console.log('PASS simulated partners, disabled by default, expired quote, currency, duplicate receipt, approval, TKN and transport gates, delivery');
