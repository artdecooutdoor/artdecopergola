import fs from 'node:fs';
const base=process.argv[2],site='https://artdecopergola.com',errors=[];
async function get(p){
 for(let attempt=0;attempt<3;attempt++)try{
 const r=await fetch(base+p,{signal:AbortSignal.timeout(15000)});
 if(r.status!==200)throw Error(String(r.status));
 return await r.text()
 }catch(e){if(attempt===2)throw Error(p+' '+e.message);await new Promise(r=>setTimeout(r,1200));}
}
const sitemap=await get('/sitemap.xml');
const paths=[...sitemap.matchAll(/<loc>https:\/\/artdecopergola.com([^<]+)/g)].map(x=>x[1]);
if(paths.length!==66)throw Error('sitemap count '+paths.length);
const queue=[...paths];let ok=0;
async function worker(){while(queue.length){
 const p=queue.shift();
 try{const h=await get(p);
 if(!h.includes('rel="canonical" href="'+site+p+'"')||h.includes('localhost:4321')||!h.includes('application/ld+json')||(h.match(/<h1\b/g)||[]).length!==1||(h.match(/hreflang=/g)||[]).length!==4)throw Error('SEO mismatch');
 if(base===site&&h.includes('name="robots" content="noindex'))throw Error('noindex');
 if(p.endsWith('/zip-screen/')&&!h.includes('arrowAD'))throw Error('drawing');
 ok++;}catch(e){errors.push(p+' '+e.message)}
}}
await Promise.all(Array.from({length:4},worker));
console.log(base,ok,'of',paths.length,'verified',errors.slice(0,8));
for(const path of ['/','/robots.txt','/api/projects','/images/hero/pergola-white.webp','/az/products/zip-screen','/az/contact/','/missing-page-seo-audit/']){
 const r=await fetch(base+path,{signal:AbortSignal.timeout(15000)});console.log(path,r.status,new URL(r.url).pathname,r.headers.get('content-type'),r.headers.get('x-robots-tag'));if((path.includes('missing-page')?r.status!==404:r.status!==200)&&path!='/api/projects')errors.push(path);
 await r.body?.cancel();
}
if(errors.length)process.exit(1)
