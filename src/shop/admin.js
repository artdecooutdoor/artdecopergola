import {downloadFiles} from './dispatch.js';
import {finishPreview,finishBadge} from '../config/finish-preview.js';
import {models} from './catalog.js';
import {finishLabel} from '../config/ral.js';
const $=id=>document.getElementById(id);
const stages={review:'Sorğu alındı',quoted:'Təklif hazırdır',approved:'Plan təsdiqləndi',building:'İstehsalda',shipped:'Göndərildi',delivered:'Təhvil verildi',cancelled:'Ləğv edildi'};
const mail={sent:'Resend qəbul etdi',failed:'Göndəriş uğursuz oldu',pending:'Növbədə',sending:'Göndərilir',demo:'Sınaq'};
const demo=!['artdecopergola.com','www.artdecopergola.com'].includes(location.hostname);
const notice=text=>$('notice').textContent=text;
const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text??'';return node};
const stage=o=>o.events.at(-1)?.stage||'review';
const pending=e=>['pending','failed'].includes(e.state)||(e.state==='sending'&&e.updated*1000<Date.now()-120000);
const date=n=>new Date(n*1000).toLocaleString('az-AZ');
const form=$('edit'),fields=form.elements;
let orders=[],selected='',busy=false,paymentEnabled=false;
for(const [k,v] of Object.entries(stages)){
 fields.stage.add(new Option(v,k));$('filter').add(new Option(v,k));
}
const orderRef=new URLSearchParams(location.search).get('ref')||'';
let target=/^AD-[A-F0-9]{8}-[A-F0-9]{4}$/.test(orderRef)?orderRef:'';
let token=new URLSearchParams(location.hash.slice(1)).get('access');
if(token)history.replaceState(null,'',location.pathname+location.search);
window.addEventListener('hashchange',()=>{
 if(new URLSearchParams(location.hash.slice(1)).has('access'))location.reload();
});
async function api(data){
 const res=await fetch('/api/admin',{credentials:'same-origin',cache:'no-store',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 if(!res.ok)throw res.status;
 return res.json();
}
async function run(fn,unauthorized='Giriş vaxtı bitib. Yeni keçid istəyin.'){
 if(busy)return;
 busy=true;notice('');
 document.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{await fn()}catch(err){
  if(err===401){$('login').hidden=false;$('verify').hidden=$('app').hidden=$('logout').hidden=true;orders=[];selected='';$('facts').replaceChildren();$('list').replaceChildren();$('events').replaceChildren();form.reset()}
  notice(err===401?unauthorized:err===409?'Məlumat yenilənib və ya dəyişiklik yoxdur. Siyahını yeniləyin.':err===422?'Mərhələni, tarixi və qeyd mətnini yoxlayın.':'Əməliyyat təsdiqlənmədi. Yenidən cəhd etməzdən əvvəl siyahını yeniləyin.');
 }finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
function showList(){
 const q=$('query').value.toLowerCase().trim(),filter=$('filter').value;
 const matches=orders.filter(o=>(!filter||stage(o)===filter||(filter==='problem'&&o.events.some(pending)))&&[o.ref,o.email,o.details.name,o.details.town,o.details.postal].join(' ').toLowerCase().includes(q));
 if(!matches.some(o=>o.ref===selected))selected=matches[0]?.ref;
 $('list').replaceChildren();$('detail').hidden=!matches.length;
 if(!matches.length)$('list').textContent='Sifariş tapılmadı.';
 for(const o of matches){
  const b=el('button');
  b.append(el('small',o.ref+' · '+o.details.market.toUpperCase()),el('strong',o.details.name||o.email),el('span',(o.events.at(-1)?.job?steps[o.events.at(-1).job.step][2]:stages[stage(o)])+(o.events.some(pending)?' · Bildiriş gözləyir':'')));
  b.setAttribute('aria-current',String(selected===o.ref));
  b.onclick=()=>{if(busy)return;selected=o.ref;notice('');showList();if(innerWidth<760)$('detail').scrollIntoView()};
  $('list').append(b);
  if(selected===o.ref)details(o);
 }
}
const frame=el('img'),preview=finishPreview(frame);
frame.style.cssText='display:block;width:100%;height:165px;object-fit:contain';
import {steps,allowed} from './workflow.js';
import {describe} from './cart.js';
const jobBox=el('div');
form.prepend(jobBox);
function setupJob(o){
 const d=o.details,job=o.events.at(-1)?.job;
 fields.stage.parentElement.hidden=!!d.items;
 jobBox.replaceChildren();
 form.querySelector('button[type=submit],button.primary').disabled=false;
 if(!d.items)return;
 const list=el('div');list.style.gridColumn='1/-1';
 list.append(el('dt','Səbət · '+d.currency));
 if(d.street||d.phone)list.append(el('p',[d.street,d.phone].filter(Boolean).join(' · ')));
 for(const item of d.items)list.append(el('p',describe(item)));
 if(job?.total)list.append(el('p','Yekun '+job.total/100+' · Çatdırılma '+job.freight/100+' · Ödənilib '+(job.paid||0)/100+' '+d.currency));
 if(job?.url){const a=el('a','Çertyoj · '+job.version);a.href=job.url;a.target='_blank';a.rel='noreferrer';list.append(a)}
 downloadFiles(o,list);
 if(job?.workId)list.append(el('p','TKN · '+job.workId));
 if(job?.packing)list.append(el('p','Sandıqlar · '+job.packing));
 if(!demo){
  const action=(label,fn)=>{
   const b=el('button',label);b.type='button';b.style.cssText='margin:8px 8px 8px 0;padding:10px 16px;border:0;border-radius:8px;background:#21483d;color:white;cursor:pointer';
   b.onclick=fn;list.append(b);
  };
  const manage=(action,email)=>run(async()=>{
   await api({action,email,ref:o.ref,seq:o.events.at(-1).seq});
   await refresh();notice(action==='invite'?'TKN dəvətini poçt xidməti qəbul etdi.':'Giriş bağlandı.');
  });
  if(o.factory){
   list.append(el('p','TKN · '+o.factory.email+' · '+date(o.factory.expires)+' tarixinədək'));
   action('Girişi bağla',()=>{if(confirm('Bu sifariş üçün bütün TKN keçidləri bağlansın?'))manage('revoke')});
  }
  if(['paid','drawing','revise','approved','building'].includes(job?.step)){
   action(o.factory?'Dəvəti yenilə':'TKN portalına dəvət et',()=>{
    const email=prompt('TKN-nin təsdiqlənmiş iş e-poçtu',o.factory?.email||'')?.trim();
    if(email&&confirm(o.ref+' · '+email+'\n30 günlük giriş göndərilsin? Çertyoj qərarları bu ünvana avtomatik göndəriləcək. Təsdiqdən sonra zavod istehsalı qeyd edə bilər.'))manage('invite',email);
   })
  }
 }
 $('facts').append(list);
 const options=allowed(job?.step||'start',d.plan==='split');
 const choose=el('select');choose.name='step';choose.required=true;
 choose.add(new Option('Əməliyyatı seçin',''));
 for(const s of options)choose.add(new Option(steps[s][2],s));
 const label=el('label','Növbəti addım');label.append(choose);
 const group=el('div');jobBox.append(label,group);
 if(job?.step==='drawing')jobBox.prepend(el('p','Müştərinin çertyoj təsdiqi gözlənilir.'));
 function input(k,text,type='text',value=''){
  const l=el('label',text),i=el('input');i.name=k;i.type=type;i.required=k!=='pay';i.value=value;
  if(type==='number'){i.min=k==='kit'?'0.01':'0';i.step='.01';i.max='1000000'}
  if(type==='checkbox')i.style.width='auto';
  l.append(i);group.append(l);
 }
 choose.onchange=()=>{
  group.replaceChildren();
  const k=choose.value;
  $('ship').hidden=k!=='shipped';
  if(k==='offer'){
   input('kit','Dəstlər və aksesuarlar · '+d.currency,'number',d.total||'');
   input('freight','Qapıya çatdırılma','number');
   input('other','Gömrük, vergilər və digər razılaşdırılmış xərclər','number');
  }
  if(k==='offer'||k==='balance'){if(paymentEnabled)input('pay','Bankın ödəniş keçidi','url');else group.append(el('p','Onlayn bank qoşulmayıb. Ödəniş qaydasını müştəri ilə ayrıca razılaşdırın.'))}
  if(k==='paid'||k==='settled'){
   input('receipt','Bank əməliyyatının istinad nömrəsi');
   input('confirm','Bank hesabında '+job.due/100+' '+d.currency+' ödənişini yoxladım','checkbox');
  }
  if(k==='drawing'){
   input('version','Unikal versiya (məsələn V1)');
   input('url','Yalnız müştəri ilə paylaşılmış Google Drive və ya ArtDeco çertyoj keçidi','url');
  }
 };
 choose.onchange()
}
function jobPayload(p){
 p.step=fields.step.value;
 for(const k of ['kit','freight','other'])if(fields[k])p[k]=Math.round(fields[k].valueAsNumber*100);
 for(const k of ['pay','version','url','receipt'])if(fields[k])p[k]=fields[k].value.trim();
 if(fields.confirm)p.confirm=fields.confirm.checked;
 if(p.step==='shipped')for(const k of ['carrier','tracking','eta'])p[k]=fields[k].value.trim();
 return p
}

function details(o){
 const d=o.details;
 $('ref').textContent=o.ref;$('stage').textContent=o.events.at(-1)?.job?steps[o.events.at(-1).job.step][2]:stages[stage(o)];
 $('facts').replaceChildren();
 const model=models.find(m=>m.slug===d.model);
 if(model&&finishLabel(d.color,'az')){
  frame.alt=finishLabel(d.color,'az');
  preview('/images/products/'+model.render,d.color);
  const box=el('div');box.style.gridColumn='1/-1';box.style.textAlign='center';
  box.append(el('dt','Profilin rəngi'),el('dd'));
  box.lastChild.append(frame,finishBadge(d.color,'az'));
  $('facts').append(box);
 }
 for(const [k,v] of Object.entries({'Müştəri':d.name,'E-poçt':o.email,'Bazar':d.market,'Ünvan':[d.town,d.postal].join(' '),'Sistem':d.model,'Ölçü':d.width+' × '+d.depth+' '+d.unit,'LED işıqlandırma':d.light?'Bəli':'Xeyr','Dəstin təxmini qiyməti':d.total?d.total+' '+d.currency:'Sorğu ilə','Ödəniş seçimi':d.plan==='split'?'50% + 50%':d.plan==='full'?'100%':'—','Montaj':d.install,'Çatdırılma yeri':d.site,'Boşaltma avadanlığı':d.unload,'Kampaniya':d.attribution?.join(' · ')})){
  if(!v)continue;
  const item=el('div');item.append(el('dt',k),el('dd',v));$('facts').append(item);
 }
 form.reset();fields.stage.value=stage(o);
 for(const k of ['carrier','tracking','eta'])fields[k].value=o.events.findLast(e=>e.stage==='shipped'&&e[k])?.[k]||'';
 fields.stage.onchange();setupJob(o);
 $('language').textContent='Müştəriyə qeyd ('+(d.market==='fr-ca'?'fransızca':'ingiliscə')+')';
 $('events').replaceChildren();
 for(const e of [...o.events].reverse()){
  const line=el('div');line.className='event';
  line.append(el('strong',e.job?steps[e.job.step][2]:stages[e.stage]),el('small',date(e.created)+' · '+(mail[e.state]||'Əvvəlki qeyd')));
  line.append(el('p',[e.note,e.carrier,e.tracking,e.eta].filter(Boolean).join(' · ')));
  if(e.job?.receipt&&['paid','settled'].includes(e.job.step))line.append(el('small','Bank · '+e.job.receipt));
  if(pending(e)){
   const b=el('button','Bildirişi yenidən göndər');b.className='warn';
   b.onclick=()=>{if(confirm(o.email+' ünvanına bu status barədə məktub göndərilsin?'))run(()=>save(o,{action:'retry',ref:o.ref,seq:e.seq}))};
   line.append(b);
  }
  $('events').append(line);
 }
 if(o.events[0]?.stage!=='review')$('events').append(el('small','Sorğu alındı · '+date(o.created)));
}
fields.stage.onchange=()=>$('ship').hidden=fields.stage.value!=='shipped';
const supplier=el('button');
supplier.type='button';
supplier.style.cssText='display:block;padding:12px 16px;border-radius:8px;border:1px solid #aac0b6;background:white;color:#193d32;margin:14px 0;cursor:pointer;overflow-wrap:anywhere;max-width:100%';
if(!demo)$('stats').after(supplier);
function contact(email){
 supplier.textContent='TKN · '+(email||'Avtomatik dəvəti qur');
 supplier.onclick=()=>{
  const input=prompt('TKN-nin təsdiqlənmiş ünvanı. Avtomatik dəvəti dayandırmaq üçün boş saxlayın.',email);
  if(input===null)return;
  const address=input.trim();
  if(!confirm(address?address+' ünvanına bundan sonra hər yeni ödənişi təsdiqlənmiş sifariş üçün giriş və çertyoj qərarları göndərilsin?':'Yeni avtomatik dəvətlər dayandırılsın? Mövcud girişləri ayrıca bağlaya bilərsiniz.'))return;
  run(async()=>{await api({action:'supplier',email:address});await refresh();notice('TKN ayarları saxlandı.')})
 }
}
async function refresh(){
 if(!demo){const data=await api();orders=data.orders;contact(data.supplier);paymentEnabled=data.paymentEnabled}
 $('app').hidden=true;$('login').hidden=$('verify').hidden=true;
 $('logout').hidden=demo;$('app').hidden=false;$('stats').replaceChildren();
 for(const [name,value] of [['Cəmi',orders.length],['Yeni sorğu',orders.filter(o=>stage(o)==='review').length],['İstehsalda',orders.filter(o=>stage(o)==='building').length],['Yoldadır',orders.filter(o=>stage(o)==='shipped').length],['Gözləyən bildiriş',orders.flatMap(o=>o.events).filter(pending).length]]){
  const item=el('div',name);item.append(el('strong',value));$('stats').append(item);
 }
 if(target){
  selected=target;
  $('filter').value='';
  $('query').value=target;
  target='';
  history.replaceState(null,'',location.pathname);
 }
 showList();
}
async function save(o,p){
 let state='demo';
 if(demo)o.events.push({...p,seq:o.events.length+1,created:Math.floor(Date.now()/1000),state});
 else state=(await api(p)).state;
 $('filter').value='';selected=o.ref;await refresh();
 notice(state==='demo'?'Sınaq statusu dəyişdi. Məktub göndərilmədi.':state==='sent'?'Status saxlanıldı. Resend məktubu qəbul etdi.':state==='failed'?'Status saxlanıldı. Məktub göndərilmədi. Tarixçədən yenidən göndərin.':'Bildiriş vəziyyəti yeniləndi.');
}
form.onsubmit=e=>{
 e.preventDefault();
 const o=orders.find(x=>x.ref===selected);
 const p={action:'update',ref:selected,seq:o.events.at(-1)?.seq||0,stage:fields.stage.value,note:fields.note.value.trim().replace(/\s+/g,' ')};
 if(o.details.items){
  jobPayload(p);
  if(confirm(o.ref+' · '+steps[p.step][2]+' · '+o.email+'?'))run(()=>save(o,p));
  return;
 }
 if(p.stage==='shipped')for(const k of ['carrier','tracking','eta'])p[k]=fields[k].value.trim();
 if(stage(o)===p.stage&&(!o.events.length||['note','carrier','tracking','eta'].every(k=>(p[k]||'')===(o.events.at(-1)[k]||''))))return notice('Dəyişiklik yoxdur.');
 if(demo||confirm(o.ref+' · '+stages[p.stage]+'\n'+o.email+' ünvanına bildiriş göndərilsin?'))run(()=>save(o,p));
};
$('login').onsubmit=e=>{e.preventDefault();run(async()=>{await api({action:'login',ref:target,email:e.target.elements.email.value});notice('İcazəli ünvan üçün son məktubdakı keçidi açın. Keçid 10 dəqiqə ərzində bir dəfə işləyir. Yeni məktub üçün 2 dəqiqə gözləyin.')})};
const sync='BroadcastChannel' in window?new BroadcastChannel('artdeco-staff'):null;
if(sync)sync.onmessage=event=>{
 if(event.data==='logout')location.replace(location.pathname);
 if(event.data==='login'&&!busy&&$('app').hidden)run(refresh,'');
};
$('verify').onclick=()=>run(async()=>{
 let accepted=false;
 try{await api({action:'verify',token});accepted=true}
 catch(err){if(err!==401)throw err}
 token=null;
 // A second tab may already have redeemed the link. Only a valid server session grants access.
 try{await refresh()}
 catch(err){
  if(err!==401||!accepted)throw err;
  await new Promise(resolve=>setTimeout(resolve,450));
  try{await refresh()}catch(retry){
   if(retry!==401)throw retry;
   $('verify').hidden=true;$('login').hidden=false;
   notice('Keçid təsdiqləndi, amma sessiya açılmadı. Bu sayt üçün kukiləri yoxlayıb səhifəni yeniləyin.');
   return;
  }
 }
 sync?.postMessage('login');
},'Keçid artıq istifadə olunub və ya vaxtı bitib. Yeni keçid istəyin.');
$('logout').onclick=()=>run(async()=>{await api({action:'logout'});sync?.postMessage('logout');location.replace(location.pathname)});
$('query').oninput=$('filter').onchange=()=>{if(!busy)showList()};
$('refresh').onclick=()=>run(refresh);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(demo){
 $('demo').hidden=false;
 orders=['Toronto','Seattle','Montréal'].map((town,i)=>({ref:'AD-DEMO-00'+(i+1),email:'demo'+i+'@example.com',created:Math.floor(Date.now()/1000)-86400,details:{name:'Demo '+(i+1),market:['en-ca','en-us','fr-ca'][i],town,postal:'',model:'louvered-pergola',width:13,depth:13,unit:'ft',color:'7016',light:true,plan:'split'},events:i?[{seq:1,stage:i===1?'building':'shipped',created:Math.floor(Date.now()/1000),state:'demo'}]:[]}));
 refresh();
}else if(token)$('verify').hidden=false;
else run(refresh,'');
