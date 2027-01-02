import {cities} from './src/shop/us-cities.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8'),site='https://artdecopergola.com';
const urls=[...read('dist/sitemap.xml').matchAll(/<loc>([^<]+)/g)].map(x=>x[1]);
assert.equal(new Set(urls).size,78+cities.length);
assert.equal(urls.length,78+cities.length);
for(const c of cities)assert(urls.includes(site+'/en-us/guides/'+c.topic+'/'),c.name);
const titles=new Set(),descs=new Set(),errors=[];
for(const url of urls){
 const path=url.slice(site.length),html=read('dist'+path+'index.html');
 const check=(v,s)=>{if(!v)errors.push([path,s])};
 check(!html.includes('localhost:4321'),'localhost');
 check(html.includes('rel="canonical" href="'+url+'"'),'canonical');
 check((html.match(/<h1\b/gi)||[]).length===1,'H1 '+(html.match(/<h1\b/gi)||[]).length);
 const title=html.match(/<title>([^<]+)/)?.[1],desc=html.match(/name="description" content="([^"]+)/)?.[1];
 check(title&&!titles.has(title),'title');titles.add(title);
 check(desc&&!descs.has(desc),'description');descs.add(desc);
 if(cities.some(c=>path==="/en-us/guides/"+c.topic+"/"))check(!html.includes("hreflang="),"city-only page");else if(/^\/(en-us|en-ca|fr-ca)\//.test(path)){for(const l of ['en-US','en-CA','fr-CA','x-default'])check(html.includes('hreflang="'+l+'" href="'+site+'/'+(l==='x-default'?'en-us':l.toLowerCase())+path.slice(6)+'"'),'alternate '+l)}else for(const l of ['en','az','ru','x-default'])check(html.includes('hreflang="'+l+'" href="'+site+'/'+(l==='x-default'?'en':l)+path.slice(3)+'"'),'alternate '+l);
 const graph=html.match(/<script[^>]*application\/ld\+json[^>]*>(.*?)<\/script>/s)?.[1];
 check(graph&&JSON.parse(graph)['@graph'].length>=2,'schema');
 if(path.includes('/products/')&&!path.endsWith('/products/')){
  const home=path.slice(0,4),collection=home+'products/';
  const crumbs=JSON.parse(graph)['@graph'].find(x=>x['@type']==='BreadcrumbList')?.itemListElement;
  check(JSON.stringify(crumbs?.map(x=>x.item))===JSON.stringify([site+home,site+collection,url]),'product breadcrumbs');
  check(read('dist/_redirects').split(/\r?\n/).includes(path+'products/ '+collection+' 301'),'legacy breadcrumb redirect');
 }
 const image=html.match(/property="og:image" content="([^"]+)/)?.[1];
 check(image&&fs.existsSync('dist'+new URL(image).pathname),'image');
 if(path.includes('/products/'))check(html.includes('href="'+path.slice(0,3)+'/contact/'),'contact');
 if(path.endsWith('/products/'))for(const u of urls.filter(x=>x.startsWith(url)&&x!==url))check(html.includes(u.slice(site.length).replace(/\/$/,'')),'missing '+u);
}
console.log(urls.length,'pages',titles.size,'titles',descs.size,'descriptions',errors.length,'errors',errors.slice(0,10));if(errors.length)process.exit(1);

