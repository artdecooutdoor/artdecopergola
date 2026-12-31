const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
try{
const page=await b.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(30000);page.on('pageerror',e=>console.log('ERR',e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,90))});

const host='https://artdecopergola.com';

const db=new (require('node:sqlite').DatabaseSync)(':memory:');db.exec(fs.readFileSync('orders.sql','utf8'));
const env={RESEND_API_KEY:'mock',PAYMENT_HOSTS:'checkout.example.com',ORDERS:{prepare(q){const s=db.prepare(q);return {bind:(...a)=>({first:()=>s.get(...a),run:()=>({meta:s.run(...a)}),all:()=>({results:s.all(...a)})})}}}};
db.prepare("INSERT INTO kit_access VALUES('factory-default','tkn@example.com','supplier',253402300799)").run();
const {onRequest:factory}=await import('./functions/api/factory.js');
const notify=[];global.fetch=async (url,opt)=>{notify.push(JSON.parse(opt.body));return Response.json({id:'stub'})};
const {onRequest:admin}=await import('./functions/api/admin.js'),{onRequest:account}=await import('./functions/api/account.js'),{onRequestPost:order}=await import('./functions/api/order.js');
for(const kind of ['staff','session']){
 const v=kind==='staff'?'a':'b',token=v.repeat(72),digest=require('crypto').createHash('sha256').update(token).digest('hex');
 db.prepare('INSERT INTO kit_access VALUES(?,?,?,?)').run(digest,kind==='staff'?'artdeco.can@gmail.com':'test@example.com',kind,Math.floor(Date.now()/1000)+3600)
}
let ref;
await page.route('**/*',async r=>{
 const req=r.request(),u=new URL(req.url());
 if(u.origin!==host)return r.abort();
 if(u.pathname.startsWith('/api/')){
 const handler=({'/api/factory':factory,'/api/order':order,'/api/account':account,'/api/admin':admin})[u.pathname];if(!handler)return r.abort();
 if(u.pathname==='/api/factory'){
  const body=req.postDataBuffer();
  const res=await factory({request:new Request(req.url(),{method:req.method(),headers:{...req.headers(),origin:host,'content-length':String(body?.length||0)},body:body||undefined}),env});
  return r.fulfill({status:res.status,json:await res.json()})
 }
 const res=await handler({request:new Request(req.url(),{method:req.method(),headers:{origin:host,'content-type':'application/json',cookie:'__Host-adstaff='+'a'.repeat(72)+'; __Host-artdeco='+'b'.repeat(72)},body:req.postData()||undefined}),env,waitUntil:()=>{}});
 const data=await res.json();if(data.ref)ref=data.ref;
 if(!res.ok)console.log('api failed',u.pathname,res.status);
 return r.fulfill({status:res.status,json:data})
 }
 if(req.method()!=='GET')return r.abort();

 const path='dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');return fs.existsSync(path)?r.fulfill({path}):r.abort()
});
page.on('dialog',d=>d.accept());

 const market='en-us',mobile=false;await page.setViewportSize({width:mobile?390:1280,height:900});
 await page.goto(host+'/'+market+'/?utm_source=test#design',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>document.querySelector('#scene').width!==300||document.querySelector('#threeMode').disabled);
 await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';document.querySelector('#design').scrollIntoView()});
 await page.screenshot({path:require('os').tmpdir()+'/Studio-'+market+'.png'});
 assert.equal(await page.isDisabled('#threeMode'),false);
 const shot=async()=>page.locator('#scene').evaluate(c=>c.toDataURL());
 assert(await page.isDisabled('#advance'));
 await page.locator('[data-pin="A"]').click();
 assert(await page.locator('[name=height]').evaluate(el=>el===document.activeElement));
 let initial=await shot();
 await page.fill('[name=height]','9');
 assert.notEqual(await shot(),initial);
 await page.selectOption('[name=unit]','m');
 assert.equal(await page.inputValue('[name=height]'),'2.7432');
 await page.selectOption('[name=unit]','ft');
 assert.equal(await page.inputValue('[name=height]'),'9');
 await page.fill('[name=height]','0');assert(await page.isDisabled('#advance'));
 await page.click('[data-height="9"]');
 await page.check('[name=zip]');await page.check('[name=glass]');await page.check('[name=light]');
 await page.check('[name=color][value="1013"]');await page.fill('[name=width]','16');
 assert.notEqual(await shot(),initial);
 await page.click('#advance');await page.click('.cartControls button:nth-child(3)');await page.click('#more');
 await page.selectOption('[name=model]',{index:1});
 await page.selectOption('[name=postMode]','custom');
 assert(await page.isDisabled('#advance'));
 for(const [k,v] of Object.entries({B:'9.5',C:'8',D:'8.25'}))await page.fill('[name=post'+k+']',v);
 await page.click('#advance');
 await page.reload({waitUntil:'domcontentloaded'});await page.click('#basket');
 assert.equal(await page.locator('.bagLine').count(),2);
 assert((await page.locator('#lines details').last().textContent()).includes('D · Back right'));
 assert((await page.locator('#lines details').last().textContent()).includes('2,515 mm'));
 assert((await page.innerText('#lines')).includes('Clear height 9 ft'));
 await page.click('#toDetails');
 await page.fill('[name=name]','ArtDeco TEST');await page.fill('[name=town]','Washington DC');await page.fill('[name=street]','Test Street 1');await page.fill('[name=phone]','ABCDEFG');assert(await page.locator('[name=phone]').evaluate(el=>el.validity.patternMismatch));await page.fill('[name=phone]','+1 (202) 555-0147');await page.fill('[name=postal]',mobile?'M5V 2T6':'10001');await page.fill('[name=email]','test@example.com');
 await page.click('#deliveryFields button');await page.check('[name=consent]');await page.screenshot({path:require('os').tmpdir()+'/ArtDecoCheckout.png'});await page.click('#send');
 await page.waitForSelector('#done:not([hidden])');

assert(ref);console.log('order',ref);
const staffURL=host+'/orders-admin/?ref='+ref;
await page.goto(staffURL);
async function transition(step,extra={}){
 await page.selectOption('[name=step]',step);
 for(const [name,val] of Object.entries(extra))if(val===true)await page.check('[name='+name+']');else await page.fill('[name='+name+']',val);
 const result=page.waitForResponse(r=>r.url().includes('/api/admin')&&r.request().method()==='POST');
 await page.click('#edit button');assert.equal((await result).status(),200);await page.waitForSelector('#edit button:enabled');console.log(step)
}
await page.getByText('↓ Broker sorğusu',{exact:true}).waitFor();
assert.equal(await page.getByText('↓ TKN istehsal sənədi',{exact:true}).count(),0);
await transition('offer',{kit:'12000',freight:'1300',other:'700',pay:'https://checkout.example.com/r/test'});
await page.goto(host+'/en-us/account/');
await page.waitForSelector('a[href*="checkout.example.com"]');
assert((await page.innerText('#detail')).includes('7,000'));
await page.goto(staffURL);
await transition('paid',{receipt:'TEST1',confirm:true});
const openFactory=async()=>{
 const key=notify.filter(m=>m.to[0]==='tkn@example.com').at(-1).text.split('#key=')[1];
 await page.goto(host+'/factory/#key='+key);
 await page.locator('form').waitFor();
};
await openFactory();
await page.fill('[name=version]','V1');
await page.setInputFiles('input[type=file]',{name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\n%%EOF')});
await page.check('[name=confirm]');await page.click('form button');
await page.locator('form').waitFor({state:'detached'});
await page.goto(host+'/en-us/account/');
await page.locator('a[href*="api/factory"]').evaluate(a=>{a.addEventListener('click',e=>e.preventDefault());a.click()});
await page.getByText('Approve drawing',{exact:true}).click();
await page.locator('#detail h3').first().filter({hasText:'Plan approved|Drawing approved'.split('|')[1]}).waitFor();
await page.goto(staffURL);
const download=page.waitForEvent('download');
await page.getByText('↓ TKN istehsal sənədi',{exact:true}).click();
const documentText=fs.readFileSync(await (await download).path(),'utf8');
assert(documentText.includes('2743 / 2896 / 2438 / 2515')&&documentText.includes('2743 mm')&&documentText.includes(ref)&&documentText.includes('V1')&&documentText.includes('RAL 1013')&&!documentText.includes('test@example.com'));
await openFactory();
await page.fill('[name=workId]','W-123');await page.check('[name=confirm]');await page.click('form button');
await page.fill('[name=packing]','1 crate 720kg');await page.check('[name=confirm]');await page.click('form button');
await page.locator('form').waitFor({state:'detached'});
await page.goto(staffURL);await transition('balance');await transition('settled',{receipt:'TEST2',confirm:true});await transition('shipped',{carrier:'Example',tracking:'TEST'});await transition('delivered');
console.log('PASS end to end',notify.length);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})