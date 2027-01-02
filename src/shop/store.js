import {corners,measureList,dimension} from './measure.js';
import {ral} from '../config/ral.js';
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
 img.srcset=[560,960,1440].map(w=>'/images/kits/'+m.photo+'-'+w+'.webp '+(m===models[1]&&w===1440?1088:w)+'w').join(', ');
 img.src='/images/kits/'+m.photo+'-960.webp'; img.alt=m[t('en','fr')][0];
 $('caption').textContent=img.alt+' ↗';$('caption').href='/'+market+'/'+m.slug+'/';
});
const read=()=>({...Object.fromEntries(new FormData(form)),zip:fields.zip.checked,glass:fields.glass.checked,market,width:fields.width.valueAsNumber,depth:fields.depth.valueAsNumber,height:fields.height.valueAsNumber,posts:fields.postMode.value==='custom'?['B','C','D'].map(c=>fields['post'+c].valueAsNumber):undefined,light:fields.light.checked,});
let unit=fields.unit.value,id,locked=false;
const sizes=[...form.querySelectorAll('[data-size]')];
for(const button of sizes)button.onclick=()=>{
 const [w,d]=button.dataset.size.split(',');
 fields.unit.value='ft';if(unit!=='ft')update();
 fields.width.value=w;fields.depth.value=d;
 update();
};
for(const link of document.querySelectorAll('[data-example]')){
 link.addEventListener('click',()=>{
  if(locked)return;
  const button=sizes.find(b=>b.dataset.size===link.dataset.example);
  if(!button)return;
  fields.model.value=link.dataset.roof;
  button.click();
 });
}
const params=new URLSearchParams(location.search);
const campaign=Object.fromEntries(['utm_source','utm_medium','utm_campaign'].flatMap(k=>{
 const v=params.get(k);
 return v&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)?[[k,v]]:[];
}));
try{
 if(Object.keys(campaign).length)sessionStorage.setItem('artdeco-campaign',JSON.stringify(campaign));
 else Object.assign(campaign,JSON.parse(sessionStorage.getItem('artdeco-campaign')||'{}'));
}catch{}
function track(event){if(!demo&&Array.isArray(window.dataLayer??=[]))window.dataLayer.push({event,market,currency:region.currency,items:cart.map(i=>({item_id:i.model,item_variant:i.color,quantity:i.qty}))})}
const tags=[...document.querySelectorAll('[data-pin]')],keys=[...document.querySelectorAll('[data-corner]')];
for(const buttons of [tags,keys])buttons.forEach((b,i)=>b.onclick=()=>{
 const target=fields.postMode.value==='same'||!i?fields.height:fields['post'+'ABCD'[i]];
 target.scrollIntoView({block:'center',behavior:'instant'});target.focus({preventScroll:true});target.select()
});
const heights=[...form.querySelectorAll('[data-height]')];
for(const button of heights)button.onclick=()=>{
 fields.height.value=Number((+button.dataset.height*(unit==='m'?.3048:1)).toFixed(4));
 if(viewer)mode(true);
 update()
};
function update(){
 if(locked)return;
 $('cartMessage').textContent='';
 const metric=fields.unit.value==='m';
 for(const el of [fields.width,fields.depth]){
 if(unit!==fields.unit.value&&el.value)el.value=Number((el.valueAsNumber*(metric?0.3048:1/0.3048)).toFixed(9));
 el.min=metric?'1.8288':'6';el.max=metric?'7.3152':'24';
 }
 const custom=fields.postMode.value==='custom';
 $('corners').hidden=!custom;
 $('heightLabel').textContent=custom?t('A · Front left','A · Avant gauche'):t('Clear height','Hauteur libre');
 for(const code of ['B','C','D']){
  const input=fields['post'+code];
  input.disabled=!custom;input.required=custom;
  if(unit!==fields.unit.value&&input.value)input.value=Number((input.valueAsNumber*(metric?.3048:1/.3048)).toFixed(9));
  input.min=metric?'1.8288':'6';input.max=metric?'4.2672':'14';
  input.placeholder=metric?'m':t('ft','pi');input.parentElement.firstChild.textContent=input.parentElement.firstChild.textContent.split(' (')[0]+' ('+input.placeholder+')';
 }
 const h=fields.height;
 if(unit!==fields.unit.value&&h.value)h.value=Number((h.valueAsNumber*(metric?.3048:1/.3048)).toFixed(9));
 h.min=metric?'1.8288':'6';h.max=metric?'4.2672':'14';
 unit=fields.unit.value;
 $('heightUnit').textContent='('+(metric?'m':t('ft','pi'))+')';
 const metres=h.valueAsNumber*(metric?1:.3048),inches=Math.round(metres/.0254);
 $('heightRead').textContent=h.validity.valid?dimension(h.valueAsNumber,unit,market):t('Preview range ','Plage indicative ')+(metric?'1.8288 – 4.2672 m':'6 – 14 '+t('ft','pi'));
 for(const b of heights){
  const value=Number((+b.dataset.height*(metric?.3048:1)).toFixed(4));
  b.textContent=metric?value+' m':value+' '+t('ft','pi');
  b.setAttribute('aria-pressed',String(Math.abs(value-h.valueAsNumber)<1e-7))
 }
 $('limits').textContent=t('Sample range: ','Plage indicative : ')+(metric?'1.8288 – 7.3152 m':'6 – 24 '+t('ft','pi'));
 const p=read(),valid=estimate(p),cost=estimate({...p,height:undefined,posts:undefined}),m=models.find(x=>x.slug===p.model),label=m[t('en','fr')][0];
 $('postHint').textContent=!valid?t('Sample view · enter all dimensions to see your design.','Aperçu indicatif · saisissez toutes les dimensions.'):(custom?t('Select a corner to edit its clear height.','Choisissez un angle pour modifier sa hauteur libre.'):t('All posts share one height. Select any post to edit.','Hauteur commune. Choisissez un poteau pour la modifier.'));
 corners(p,market).forEach(({label,size},i)=>{
  keys[i].textContent=label+'\n'+size;
  tags[i].setAttribute('aria-label',label+' '+size);
  tags[i].title=label+' · '+size;
 });
 const heightsNow=[p.height,...(p.posts||[p.height,p.height,p.height])];
 $('postSummary').textContent=valid?heightsNow.map((v,i)=>'ABCD'[i]+' · '+Math.round(v*(metric?1000:304.8))+' mm').join('   ').replace(/   C /,'\nC '):t('Enter every required height to add this design.','Renseignez chaque hauteur requise pour ajouter ce modèle.');
 $('finish').textContent=finishLabel(p.color,market);
 if(!$('render').hidden)showFinish('/images/products/'+m.render,p.color);
 $('render').alt=label+' · '+$('finish').textContent;
 $('spec').textContent=label+' • '+(cost?p.width+' × '+p.depth+(valid?' × '+p.height:'')+' '+unit:'—')+' • '+finishLabel(p.color,market);
 $('total').textContent=cost?(cost.rate?money(cost.total):t('By quote','Sur devis')):'—';
 const bio=p.model===models[0].slug;
 $('priceLabel').textContent=t('Kit estimate','Estimation du kit');
 sizes.forEach(button=>{
  const [w,d]=button.dataset.size.split(',').map(Number),scale=metric?0.3048:1;
  button.setAttribute('aria-pressed',String(Math.abs(p.width-w*scale)<1e-7&&Math.abs(p.depth-d*scale)<1e-7));
 });
 if(cost)previewDesign(valid?p:{...p,height:metric?2.5908:8.5,posts:undefined});
 $('eta').hidden=!bio;
 $('terms').textContent=bio?t('Motorized tilting roof. Crating included.','Toit motorisé à lames orientables. Emballage inclus.')+(p.light?t(' LED quoted separately.',' Éclairage sur devis.'):''):t('Sample rates only.','Tarifs fictifs.');

 if(!cost)$('breakdown').textContent=t('Check your dimensions','Vérifiez les dimensions');
 else if(bio){

 $('breakdown').textContent=cost.area.toLocaleString(region.lang,{maximumFractionDigits:4})+' m² · ≈ '+money(cost.rate)+'/m²';
 }else {
 $('terms').textContent=t('We’ll price the fabric roof to your dimensions.','Le prix de la toile dépend des dimensions choisies.');
 $('breakdown').textContent='';
 }
 $('advance').disabled=!valid;
}
import {kit,describe,priceCart} from './cart.js';
const storageKey='artdeco-cart-v1-'+region.currency;
let cart=[],editing=-1,step=0,viewer,latest;
const buyer=$('buyer'),bag=$('bag');
try{const items=JSON.parse(localStorage.getItem(storageKey));if(priceCart(items,market))cart=items.map(kit)}catch{}
function persist(){
 $('basketCount').textContent=cart.reduce((a,x)=>a+x.qty,0);
 try{localStorage.setItem(storageKey,JSON.stringify(cart))}catch{}
}
persist();
function mode(show){
 $('postKey').hidden=$('stage3d').hidden=$('roofControl').hidden=!show;
 $('render').hidden=show;if(!show)update();
 $('threeMode').setAttribute('aria-pressed',show);
 $('photoMode').setAttribute('aria-pressed',!show);
}
$('photoMode').onclick=()=>mode(false);
function draw(){
 $('percent').textContent=$('opening').value+'%';
 if(viewer&&latest)viewer(latest,+$('opening').value/100);
}
$('opening').oninput=draw;
let started=false;function startViewer(){if(started)return;started=true;
import('./viewer.js').then(m=>{viewer=m.createViewer($('scene'));draw()}).catch(()=>{
 mode(false);$('threeMode').disabled=true;
 document.querySelector('.studio-toolbar span').textContent=t('3D unavailable · finish preview','Aperçu de finition uniquement')
});
}
if(location.hash==='#design'||!('IntersectionObserver' in window))startViewer();
else{
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observer.disconnect();startViewer()}
 },{rootMargin:'250px'});
 observer.observe($('stage3d'));
}
$('threeMode').onclick=()=>{mode(true);startViewer()};
function previewDesign(p){
 if(!estimate(p))return;
 latest=p;draw()
}
form.addEventListener('input',e=>{if(viewer&&['glass','zip','light','height','postMode','postB','postC','postD'].includes(e.target.name))mode(true);update()});
update();
function element(tag,txt,cls){
 const el=document.createElement(tag);el.textContent=txt||'';if(cls)el.className=cls;return el
}
function action(text,fn){const b=element('button',text);b.type='button';b.onclick=fn;return b}
const addLabel=$('advance').textContent;
function design(i=-1){
 editing=i;bag.close();
 if(i>=0){
  const item=cart[i];unit=item.unit;fields.height.value=item.height??'';fields.postMode.value=item.posts?'custom':'same';
  for(const [i,c] of [...'BCD'].entries())fields['post'+c].value=item.posts?.[i]??'';
  for(const k of ['unit','width','depth','color','model'])fields[k].value=item[k];
  for(const k of ['light','glass','zip'])fields[k].checked=item[k];
 }
 $('advance').textContent=i<0?addLabel:t('Save changes','Enregistrer');
 if(viewer)mode(true);update();$('design').scrollIntoView();
}
function list(){
 const root=$('lines');root.replaceChildren();
 if(!cart.length)root.append(element('p',t('Your cart is empty.','Votre panier est vide.')));
 cart.forEach((p,i)=>{
  const row=element('div','','bagLine'),info=element('div'),controls=element('div','','cartControls');
  const cost=estimate({...p,market});
  const dot=element('i');dot.style.background=ral[p.color];
  info.append(element('strong',describe(p,market)),element('small',finishLabel(p.color,market)));
  const measurements=measureList(p,market);
  measurements.open=step===2;
  info.append(measurements);
  if(step===0){
   const minus=action('−',()=>{p.qty--;persist();list()}),plus=action('+',()=>{p.qty++;persist();list()});
   minus.disabled=p.qty<=1;plus.disabled=p.qty>=20;
   minus.ariaLabel=t('Decrease quantity','Réduire');plus.ariaLabel=t('Increase quantity','Augmenter');
   controls.append(minus,element('b',p.qty),plus,action(t('Edit','Modifier'),()=>design(i)),action(t('Remove','Retirer'),()=>{cart.splice(i,1);editing=-1;$('advance').textContent=addLabel;persist();list()}));
   info.append(controls)
  }
  row.append(dot,info,element('b',cost.rate?money(cost.total*p.qty):t('By quote','Sur devis')));root.append(row)
 });
 const totals=priceCart(cart,market);
 const missing=cart.some(p=>p.height==null);$('toDetails').disabled=!totals||missing;
 $('subtotal').textContent=totals?.subtotal?t('Priced kits · ','Kits chiffrés · ')+money(totals.subtotal):'';
 $('extra').textContent=missing?t('Edit each saved design to add the missing height.','Modifiez chaque modèle pour ajouter la hauteur manquante.'):totals?[(totals.custom?t('Fabric roofs · by quote','Toiles · sur devis'):''),(totals.extras?t('Accessories · by quote','Accessoires · sur devis'):''),t('Freight, duties, taxes and installation excluded.','Transport, droits, taxes et installation en sus.')].filter(Boolean).join(' / '):'';
}
function payment(){
 const summary=priceCart(cart,market);
 $('schedule').textContent=summary?.subtotal&&!summary.custom&&buyer.elements.plan.value==='split'?t('Kit estimate only · ','Estimation du kit · ')+money(Math.round(summary.subtotal*50)/100)+' + '+money(Math.floor(summary.subtotal*50+.00001)/100):'';
}
function go(n){
 step=n;
 $('bagTitle').textContent=[t('Your cart','Votre panier'),t('Delivery','Livraison'),t('Review order','Votre commande'),t('Request received','Demande reçue')][n];
 $('cartActions').hidden=n!==0;buyer.hidden=n===0||n===3;
 $('cartBody').hidden=n===1||n===3;$('deliveryFields').hidden=n!==1;$('review').hidden=n!==2;
 buyer.elements.consent.required=n===2;$('backStep').hidden=n===0||n===3;
 $('done').hidden=n!==3;$('progress').hidden=n===3;
 [...$('progress').children].forEach((e,i)=>e.classList.toggle('current',i===n));
 $('result').textContent='';
 if(n!==3)list();
 if(n===2){
  const p=Object.fromEntries(new FormData(buyer));
  $('address').textContent=[p.name,p.email,p.phone,p.street,p.town,p.postal,region.country].filter(Boolean).join(' · ');payment()
 }
 if(!bag.open)bag.showModal();
 bag.scrollTop=0;
}
$('basket').onclick=()=>go(0);
$('dismiss').onclick=()=>bag.close();
$('more').onclick=()=>design();
$('toDetails').onclick=()=>{track('begin_checkout');go(1)};
$('backStep').onclick=()=>go(step-1);
$('print').onclick=()=>window.print();
buyer.elements.plan.onchange=payment;
bag.addEventListener('cancel',e=>{if(locked)e.preventDefault()});
form.onsubmit=e=>{
 e.preventDefault();
 const item=kit(read());if(!Number.isFinite(item.height)||!estimate({...item,market}))return;
 if(editing>=0&&cart[editing]){item.qty=cart[editing].qty;cart[editing]=item}
 else if(cart.length>=12){$('cartMessage').textContent=t('Cart full. Review your 12 designs.','Panier plein. Vérifiez vos 12 modèles.');go(0);return}
 else cart.push(item);
 editing=-1;$('advance').textContent=addLabel;persist();track('add_to_cart');go(0)
};
let lastBody='';
buyer.onsubmit=async e=>{
 e.preventDefault();if(locked||!cart.length)return;
 if(step===1){buyer.elements.consent.checked=false;go(2);return}
 if(step!==2)return;
 const data={...Object.fromEntries(new FormData(buyer)),consent:buyer.elements.consent.checked,market,items:cart,campaign};
 const body=JSON.stringify(data);
 if(lastBody!==body){id=crypto.randomUUID();lastBody=body}
 locked=true;
 const all=bag.querySelectorAll('button,input,select');all.forEach(x=>x.disabled=true);
 $('result').textContent=t('Submitting…','Envoi…');
 try{
  const res=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id}),signal:AbortSignal.timeout(22000)});
  const out=await res.json();
  if(!res.ok||!out.ref||!!out.preview!==demo)throw Error();
  if(demo)try{sessionStorage.setItem('kit-'+market,JSON.stringify({ref:out.ref,created:Math.floor(Date.now()/1000),events:[],details:{...cart[0],items:cart,market,town:region.country,postal:'',currency:region.currency,total:out.price.total}}))}catch{}
  else track('quote_requested');
  cart=[];persist();buyer.reset();lastBody='';go(3);
  $('result').textContent=out.ref+' · '+(demo?t('Test only. Nothing sent.','Simulation sans envoi.'):t('Request received. Keep this number and sign in to My orders with your email. We will email your quote. No payment taken.','Demande reçue. Gardez ce numéro et consultez Mes commandes avec votre adresse courriel. Devis par courriel. Aucun paiement effectué.'));
 }catch{
  $('result').textContent=t('Submission not confirmed. Retry without changing your details or contact us.','Envoi non confirmé. Réessayez sans modifier vos données ou contactez-nous.')
 }finally{locked=false;all.forEach(x=>x.disabled=false);$('result').focus()}
};
