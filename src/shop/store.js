import {markets,models,colors,estimate,fx} from './catalog.js';
const $=id=>document.getElementById(id), market=document.body.dataset.market, region=markets[market], fr=market==='fr-ca', t=(a,b)=>fr?b:a;
const form=$('order'), fields=form.elements, money=n=>new Intl.NumberFormat(region.lang,{style:'currency',currency:region.currency,currencyDisplay:'code',maximumFractionDigits:2,minimumFractionDigits:0}).format(n);
const demo=!['artdecopergola.com','www.artdecopergola.com'].includes(location.hostname);
$('demo').hidden=!demo;
if(demo)$('send').textContent=t('Test request · no order placed','Simuler sans commander');
let slide=0;
for(const key of ['prev','next'])$(key)?.addEventListener('click',()=>{
 slide=(slide+(key==='prev'?models.length-1:1))%models.length;
 const m=models[slide],img=document.querySelector('.lead');
 img.src='/images/products/'+m.photo+'.webp'; img.alt=m[t('en','fr')][0];
 $('caption').textContent=img.alt+' ↗';$('caption').href='/'+market+'/'+m.slug+'/';
});
const read=()=>({...Object.fromEntries(new FormData(form)),market,width:fields.width.valueAsNumber,depth:fields.depth.valueAsNumber,light:fields.light.checked,consent:fields.consent.checked});
let unit=fields.unit.value,id,locked=false;
function update(){
 if(locked)return;
 id=undefined;$('result').textContent='';
 const metric=fields.unit.value==='m';
 for(const el of [fields.width,fields.depth]){
 if(unit!==fields.unit.value&&el.value)el.value=Number((el.valueAsNumber*(metric?0.3048:1/0.3048)).toFixed(9));
 el.min=metric?'1.8288':'6';el.max=metric?'7.3152':'24';
 }
 unit=fields.unit.value;
 $('limits').textContent=t('Sample range: ','Plage indicative : ')+(metric?'1.8288 – 7.3152 m':'6 – 24 '+t('ft','pi'));
 const p=read(),cost=estimate(p),m=models.find(x=>x.slug===p.model),label=m[t('en','fr')][0];
 $('finish').textContent=colors[p.color][fr?2:1]+' · RAL '+p.color;
 const src='/images/products/'+m.render+'/RAL'+p.color+'.webp';
 if($('render').getAttribute('src')!==src)$('render').src=src;
 $('render').alt=label+' · '+$('finish').textContent;
 $('spec').textContent=label+' • '+(cost?p.width+' × '+p.depth+' '+unit:'—')+' • RAL '+p.color;
 $('total').textContent=cost?money(cost.total):'—';
 const bio=p.model===models[0].slug;
 $('priceLabel').textContent=bio?t('Estimated price','Estimation'):t('Sample price','Prix fictif');
 $('eta').hidden=!bio;
 $('terms').textContent=bio?t('Below 15 m²: USD 600/m². From 15 m²: USD 500/m².','Moins de 15 m² : 600 USD/m². Dès 15 m² : 500 USD/m².')+(p.light?t(' LED quoted separately.',' Éclairage sur devis.'):'')+(region.currency==='CAD'?t(' CAD estimate at ',' Conversion indicative à ')+fx+' CAD/USD · 2026-12-24.':''):t('Sample rates only.','Tarifs fictifs.');
 if(!cost)$('breakdown').textContent=t('Check your dimensions','Vérifiez les dimensions');
 else if(bio){
 const fmt=x=>x.toLocaleString(region.lang,{maximumFractionDigits:2});
 $('breakdown').textContent=Number(cost.area.toFixed(8))+' m² × '+cost.rate+' USD = '+fmt(cost.subtotal)+' USD'+(cost.extra?t(' + crating ',' + caisse ')+fmt(cost.crate)+' USD':t(' · Crating included',' · Caisse comprise'))+(region.currency==='CAD'?' · '+fmt(cost.usd)+' USD':'');
 }else $('breakdown').textContent=t('Kit ','Structure ')+money(cost.frame)+(p.light?' + LED '+money(cost.lighting):'');
 $('advance').disabled=$('send').disabled=!cost;
}
form.addEventListener('input',update);update();
function advance(){
 for(const el of [fields.width,fields.depth])if(!el.reportValidity())return;
 $('checkout').hidden=false;$('advance').hidden=true;fields.postal.focus();
}
$('advance').onclick=advance;$('print').onclick=()=>window.print();
form.addEventListener('submit',async e=>{
 e.preventDefault();if(locked)return;
 if($('checkout').hidden)return advance();
 const p=read();if(!estimate(p))return;
 id??=crypto.randomUUID(); p.id=id; locked=true;
 const controls=[...form.querySelectorAll('button,input,select')].filter(x=>x.id!=='print');
 controls.forEach(x=>x.disabled=true);
 $('result').textContent=t('Checking…','Vérification…');
 try{
 const r=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p),signal:AbortSignal.timeout(18000)});
 const data=await r.json();
 if(!r.ok||!data.ref||!!data.preview!==demo)throw Error();
 $('result').textContent=(demo?t('Test complete. No request sent. ','Simulation réussie. Aucun envoi. '):t('Request submitted for review. No payment taken. ','Demande transmise. Aucun paiement. '))+data.ref;
 $('send').hidden=true;
 const again=document.createElement('a');again.href=location.pathname+'#design';again.textContent=t('Start another design','Nouvelle configuration');again.className='quiet';again.onclick=e=>{e.preventDefault();location.reload()};form.append(again);
 }catch{
 locked=false;controls.forEach(x=>x.disabled=false);
 $('result').textContent=t('Submission not confirmed. Check your details or contact ArtDeco.','Envoi non confirmé. Vérifiez les informations ou contactez ArtDeco.');
 }
 $('result').focus();
});
