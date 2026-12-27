import {finishLabel} from '../config/ral.js';
import {finishPreview} from '../config/finish-preview.js';
const showFinish=finishPreview(document.getElementById('render'));
import {markets,models,estimate} from './catalog.js';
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
const sizes=[...form.querySelectorAll('[data-size]')];
for(const button of sizes)button.onclick=()=>{
 const [w,d]=button.dataset.size.split(',');
 unit=fields.unit.value='ft';
 fields.width.value=w;fields.depth.value=d;
 update();
};
const params=new URLSearchParams(location.search);
const campaign=Object.fromEntries(['utm_source','utm_medium','utm_campaign'].flatMap(k=>{
 const v=params.get(k);
 return v&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)?[[k,v]]:[];
}));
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
 $('finish').textContent=finishLabel(p.color,market);
 showFinish('/images/products/'+m.render,p.color);
 $('render').alt=label+' · '+$('finish').textContent;
 $('spec').textContent=label+' • '+(cost?p.width+' × '+p.depth+' '+unit:'—')+' • '+finishLabel(p.color,market);
 $('total').textContent=cost?(cost.rate?money(cost.total):t('By quote','Sur devis')):'—';
 const bio=p.model===models[0].slug;
 $('priceLabel').textContent=t('Kit estimate','Estimation du kit');
 sizes.forEach(button=>{
  const [w,d]=button.dataset.size.split(',').map(Number),scale=metric?0.3048:1;
  button.setAttribute('aria-pressed',String(Math.abs(p.width-w*scale)<1e-7&&Math.abs(p.depth-d*scale)<1e-7));
 });
 $('summary').textContent=[$('spec').textContent,p.light?'LED':'',p.town.trim(),p.postal.trim(),region.country].filter(Boolean).join(' · ');
 $('schedule').textContent=cost?.rate?(t('Illustration for the kit only — ','Exemple pour le kit seul — ')+(p.plan==='split'?money(Math.round(cost.total*50)/100)+' + '+money(Math.round(cost.total*100-Math.round(cost.total*50))/100):money(cost.total))):'';
 $('eta').hidden=!bio;
 $('terms').textContent=bio?t('Motorized tilting roof. Crating included.','Toit motorisé à lames orientables. Emballage inclus.')+(p.light?t(' LED quoted separately.',' Éclairage sur devis.'):''):t('Sample rates only.','Tarifs fictifs.');

 if(!cost)$('breakdown').textContent=t('Check your dimensions','Vérifiez les dimensions');
 else if(bio){
 const fmt=x=>x.toLocaleString(region.lang,{maximumFractionDigits:2});
 $('breakdown').textContent=cost.area.toLocaleString(region.lang,{maximumFractionDigits:4})+' m² · ≈ '+money(cost.rate)+'/m²';
 }else {
 $('terms').textContent=t('We’ll price the fabric roof to your dimensions.','Le prix de la toile dépend des dimensions choisies.');
 $('breakdown').textContent='';
 }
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
 id??=crypto.randomUUID(); p.id=id; p.campaign=campaign; locked=true;
 const controls=[...form.querySelectorAll('button,input,select')].filter(x=>x.id!=='print');
 controls.forEach(x=>x.disabled=true);
 $('result').textContent=t('Checking…','Vérification…');
 try{
 const r=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p),signal:AbortSignal.timeout(18000)});
 const data=await r.json();
 if(!r.ok||!data.ref||!!data.preview!==demo)throw Error();
 if(!demo) window.dataLayer?.push?.({event:'quote_requested',market,model:p.model,currency:region.currency});
 $('result').textContent=(demo?t('Test complete. No request sent. ','Simulation réussie. Aucun envoi. '):t('Request submitted for review. No payment taken. ','Demande transmise. Aucun paiement. '))+data.ref;
 $('send').hidden=true;
 if(demo||data.account){
  if(demo)try{
   const {width,depth,unit,model,color,light,plan,install}=p;
   sessionStorage.setItem('kit-'+market,JSON.stringify({ref:data.ref,created:Math.floor(Date.now()/1000),events:[],details:{width,depth,unit,model,color,light,plan,install,town:region.country,postal:'',currency:region.currency,total:data.price.rate?data.price.total:null}}));
  }catch{}
  const track=document.createElement('a');track.href='/'+market+'/account/';track.className='btn';track.textContent=t('Track my request','Suivre ma demande')+' →';
  $('result').after(track);
 }
 const again=document.createElement('a');again.href=location.pathname+'#design';again.textContent=t('Start another design','Nouvelle configuration');again.className='quiet';again.onclick=e=>{e.preventDefault();location.reload()};form.append(again);
 }catch{
 locked=false;controls.forEach(x=>x.disabled=false);
 $('result').textContent=t('Submission not confirmed. Check your details or contact ArtDeco.','Envoi non confirmé. Vérifiez les informations ou contactez ArtDeco.');
 }
 $('result').focus();
});
