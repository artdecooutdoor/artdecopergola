import {finishPreview,finishBadge} from '../config/finish-preview.js';
import {finishLabel} from '../config/ral.js';
import {markets,models} from './catalog.js';
const $=id=>document.getElementById(id),market=document.body.dataset.market,fr=market==='fr-ca',t=(a,b)=>fr?b:a;
const demo=!['artdecopergola.com','www.artdecopergola.com'].includes(location.hostname);
const labels={review:t('Request received','Demande reçue'),quoted:t('Quote ready','Devis prêt'),approved:t('Plan approved','Plan approuvé'),building:t('In production','En fabrication'),shipped:t('Shipped','Expédiée'),delivered:t('Delivered','Livrée'),cancelled:t('Cancelled','Annulée')};
const stages=Object.keys(labels).slice(0,6);
const date=timestamp=>new Date(timestamp*1000).toLocaleDateString(markets[market].lang,{year:'numeric',month:'short',day:'numeric'});
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x};
const title=d=>models.find(m=>m.slug===d.model)[fr?'fr':'en'][0];
const img=el('img'),preview=finishPreview(img);
img.style.objectFit='contain';
function render(order){
 const {ref,details:d,events,created}=order,root=$('detail');
 const history=[{stage:'review',created},...events],current=history.at(-1);
 img.alt=title(d)+' · '+finishLabel(d.color,market);
 preview('/images/products/'+models.find(m=>m.slug===d.model).render,d.color);
 const intro=el('div',null,'project-head'),copy=el('div');
 copy.append(el('div',ref,'tag'),el('h2',title(d)),el('p',d.width+' × '+d.depth+' '+d.unit+(d.light?' · LED':'')),finishBadge(d.color,market),el('div',d.town+' · '+d.postal));
 intro.append(img,copy);
 root.replaceChildren(intro,el('h3',labels[current.stage]));
 if(current.stage!=='cancelled'){
  const flow=el('ol',null,'progress');
  stages.forEach((stage,i)=>{
   const li=el('li',labels[stage],i<=stages.indexOf(current.stage)?'reached':'');
   if(stage===current.stage)li.setAttribute('aria-current','step');
   flow.append(li);
  });
  root.append(flow);
 }
 const facts=el('dl');
 const fact=(label,value)=>{if(value)facts.append(el('dt',label),el('dd',value))};
 fact(t('Kit estimate','Estimation du kit'),d.total?new Intl.NumberFormat(markets[market].lang,{style:'currency',currency:d.currency,currencyDisplay:'code'}).format(d.total):t('By quote','Sur devis'));
 fact(t('Payment preference','Préférence de paiement'),d.plan==='split'?'50% + 50%':d.plan==='full'?'100%':null);
 fact(t('Installation','Installation'),d.install==='self'?t('Self-install','Par mes soins'):d.install==='local'?t('Local contractor','Entrepreneur local'):null);
 const shipping=events.filter(e=>e.stage==='shipped');
 for(const [field,name] of [['carrier',t('Carrier','Transporteur')],['tracking',t('Tracking number','Numéro de suivi')],['eta',t('Estimated arrival','Arrivée prévue')]]){
  if(current.stage==='shipped'||(current.stage==='delivered'&&field!=='eta'))fact(name,shipping.findLast(e=>e[field])?.[field]);
 }
 root.append(facts,el('small',t('The kit estimate excludes delivery, duties, taxes and installation. Check the final quote by email.','Transport, douane, taxes et installation en sus. Consultez le devis final par courriel.')),el('h3',t('Order history','Historique')));
 for(const e of history.reverse()){
  const line=el('div',null,'event');
  line.append(el('small',date(e.created)),el('strong',labels[e.stage]));
  if(e.note)line.append(el('p',e.note));
  root.append(line);
 }
}
let snapshot,selected,refreshTimer,loading=false;
function scheduleRefresh(){
 clearTimeout(refreshTimer);
 if(!demo && snapshot && !document.hidden)refreshTimer=setTimeout(refresh,15000);
}
async function refresh(){
 if(!snapshot || document.hidden || loading)return;
 loading=true;
 try{
  const data=await api();
  if(JSON.stringify(data)!==snapshot)dashboard(data);
  $('status').textContent=data.email;
 }catch(err){
  if(err===401){
   snapshot=selected=null;
   $('workspace').hidden=$('logout').hidden=true;
   $('orders').replaceChildren();
   $('detail').replaceChildren();
   $('login').hidden=false;
   $('status').textContent=t('Session expired. Sign in again.','Session expirée. Reconnectez-vous.');
  }else $('status').textContent=t('Unable to refresh orders. Retrying…','Actualisation impossible. Nouvel essai…');
 }finally{loading=false;scheduleRefresh()}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)clearTimeout(refreshTimer);
 else refresh();
});
function dashboard({email,orders}){
 const focused=$('orders').contains(document.activeElement);
 let active;
 $('login').hidden=$('verify').hidden=true;
 $('workspace').hidden=false;$('logout').hidden=demo;
 $('status').textContent=demo?t('Preview · Sample data only. No order placed.','Aperçu · Données fictives. Aucune commande passée.'):email;
 $('orders').replaceChildren();
 for(const o of orders){
  const b=el('button');b.append(el('small',o.ref),el('strong',title(o.details)),el('span',labels[o.events.at(-1)?.stage||'review']));
  if(o.ref===selected)active=b;
  b.onclick=()=>{selected=o.ref;for(const x of $('orders').children)x.setAttribute('aria-pressed',String(x===b));render(o)};
  $('orders').append(b);
 }
 if(orders.length){
  active??=$('orders').firstElementChild;
  active.click();
  if(focused)active.focus({preventScroll:true});
 }
 else $('detail').textContent=t('No orders yet.','Aucune commande.');
 if(!demo){snapshot=JSON.stringify({email,orders});scheduleRefresh()}
}
async function api(data){
 const response=await fetch('/api/account',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw response.status;
 return response.json();
}
function fail(code){
 $('status').textContent=code===401?t('This link expired or was already used. Request a new one.','Lien expiré ou déjà utilisé. Demandez un nouveau lien.'):code===429?t('Please try again in 10 minutes.','Réessayez dans 10 minutes.'):t('Account access is unavailable. Please contact us.','Accès indisponible. Contactez-nous.');
}
$('signin').onsubmit=async e=>{
 e.preventDefault();const btn=e.target.querySelector('button');btn.disabled=true;
 try{await api({action:'login',email:e.target.elements.email.value.trim(),market});
 $('status').textContent=t('If an order matches, check your inbox and spam folder for a sign-in link.','Si une commande correspond, vérifiez vos courriels et vos indésirables.')}
 catch(err){fail(err)}finally{btn.disabled=false}
};
$('logout').onclick=async()=>{try{await api({action:'logout'});location.replace(location.pathname)}catch(err){fail(err)}};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
async function start(){
 const key=new URLSearchParams(location.hash.slice(1)).get('access');
 if(key)history.replaceState(null,'',location.pathname);
 if(demo){
  const now=Math.floor(Date.now()/1000),us=market==='en-us';
  const sample={ref:'AD-DEMO',created:now-50*86400,details:{model:'louvered-pergola',width:13,depth:13,unit:'ft',color:'7016',town:us?'Seattle':'Toronto',postal:us?'98101':'M5V 2T6',plan:'split',currency:markets[market].currency,total:us?6880:10392},events:stages.slice(1,5).map((stage,i)=>({stage,created:now-(40-i*12)*86400}))};
  Object.assign(sample.events.at(-1),{carrier:'Demo Freight',tracking:'DEMO-1048',eta:date(now+14*86400)});
  const orders=[sample];
  try{const saved=sessionStorage.getItem('kit-'+market);if(saved)orders.unshift(JSON.parse(saved))}catch{}
  dashboard({orders});return;
 }
 if(key){
  $('verify').hidden=false;
  $('verify').onclick=async()=>{ $('verify').disabled=true;try{await api({action:'verify',token:key});dashboard(await api())}catch(err){$('verify').hidden=true;$('login').hidden=false;fail(err)} };
  return;
 }
 try{dashboard(await api())}catch(err){$('login').hidden=false;if(err!==401)fail(err)}
}
start();
