const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 const host='https://artdecopergola.com',errors=[];
 p.setDefaultTimeout(18000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),file='dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');
  if(u.origin!==host)return r.abort();
  if(!fs.existsSync(file)){errors.push(file);return r.abort()}
  return r.fulfill({path:file});
 });
 for(const lang of ['en-us','en-ca','fr-ca']){
  await p.goto(host+'/'+lang+'/');
  await p.waitForSelector('#heightLabel:not(:empty)');
  assert.equal(await p.locator('.reading a:visible').count(),4);
  const initial=await p.locator('.lead').evaluate(img=>img.currentSrc);
  assert(initial.endsWith('-560.webp'),initial);
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/viewer.'))),false);
  await p.click('#next');
  await p.waitForFunction(()=>document.querySelector('.lead').currentSrc.includes('retractable-pergola-roofs-'));
  const links=await p.locator('.reading a').evaluateAll(nodes=>nodes.map(n=>n.href));
  for(const link of links){
   await p.goto(link);
   if(link.endsWith('/pergola-permits/')){
    const cities=lang==='en-us'?6:2;
    assert.equal(await p.locator('section a').count(),cities);
    assert.equal(await p.locator('.cities a').count(),cities);
    for(const a of await p.locator('.cities a').all()){
     const hash=await a.getAttribute('href');
     assert.equal(await p.locator(hash+' h2').innerText(),await a.innerText());
    }
    const numbers=await p.locator('a[href^="tel:"]').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
    assert.deepEqual(numbers,lang==='en-us'?['tel:+17863152000','tel:+12134733231']:['tel:+15148720311']);
    assert.equal(await p.locator('fieldset input').count(),5);
    await p.locator('fieldset input').first().check();
    await p.emulateMedia({media:'print'});
    assert(await p.locator('fieldset').isVisible());
    assert(await p.locator('button.btn').isHidden());
    await p.emulateMedia({media:'screen'});
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.equal(await p.locator('article section').count(),lang==='en-us'&&link.endsWith('/pergola-permits/')?8:4);
   assert(await p.locator('aside img').evaluate(img=>img.naturalWidth>0));
  }
  if(lang==='en-us'){
   const local=await p.locator('.local a').evaluateAll(as=>as.map(a=>a.href));
   assert.equal(new Set(local).size,24);
   assert.equal(await p.locator('.local h3').count(),12);
   for(const [term,count] of [['Texas',5],['san jose',1],['Las Vegas',1],['xyz',0],['',24]]){
    await p.fill('#city-query',term);
    assert.equal(await p.locator('.local a:visible').count(),count);
   }
   for(const url of local){
    await p.goto(url);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await p.locator('section').count(),3);
    const nearby=await p.locator('.local a').evaluateAll(as=>as.map(a=>a.href));
    assert(nearby.every(href=>href!==url&&local.includes(href)));
    if(/(tampa|irvine|plano)-pergola/.test(url))assert(nearby.length>=2);
    assert.equal(await p.locator('article .btn').getAttribute('href'),'/en-us/#design');
   }
  }
  await p.click('header .btn');
  await p.locator('[data-pin="A"]').waitFor();
  await p.click('#photoMode');
  await p.waitForFunction(()=>document.querySelector('#render').naturalWidth>0).catch(async e=>{console.log(errors,await p.locator('#render').evaluate(el=>[el.outerHTML,el.getBoundingClientRect(),getComputedStyle(el).display]),await p.locator('#photoMode').getAttribute('aria-pressed'));throw e});
  console.log('PASS',lang,'mobile guides, images, lazy 3D and finish');
 }
 for(const slug of ['','louvered-pergola/','retractable-pergola/']){
  await p.goto(host+'/en-us/'+slug);
  await p.waitForSelector('#heightLabel:not(:empty)');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const cards=p.locator('[data-example]');
  assert.equal(await cards.count(),3);
  for(const card of await cards.all()){
   const expected=await card.locator('strong').innerText();
   await card.click();
   const actual=await p.locator('#total').textContent();
   assert.equal(actual.replace(/USD|\s/g,''),expected.replace(/[$\s]/g,''));
   assert.equal(await p.locator('#order [name="model"]').inputValue(),await card.getAttribute('data-roof'));
   assert.equal(await p.locator('#order [name="depth"]').inputValue(),(await card.getAttribute('data-example')).split(',')[1]);
   assert.equal(await p.locator('[name="width"]').first().inputValue(),(await card.getAttribute('data-example')).split(',')[0]);
  }
  console.log('PASS US size and price',slug||'home');
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});