import {describe} from './cart.js';
export function manifest(d){
 return d.items.map((item,i)=>{
  const factor=item.unit==='ft'?304.8:1000;
  const widthMm=Math.round(item.width*factor),depthMm=Math.round(item.depth*factor);
  const postHeightsMm=item.height?[item.height,...(item.posts||Array(3).fill(item.height))].map(v=>Math.round(v*factor)):null;
  const row={postHeightsMm,line:i+1,model:item.model,qty:item.qty,widthMm,depthMm,clearHeightMm:item.height?Math.round(item.height*factor):null,ral:item.color,led:item.light,frontZip:item.zip,sideGlass:item.glass};
  if(item.model==='louvered-pergola')row.approxBaseKg=Math.round(item.width*item.depth*(factor/1000)**2*40*item.qty);
  return row
 })
}
export function files(o){
 const d=o.details,last=o.events.at(-1),job=last?.job;
 if(!d.items)return [];
 const lines=manifest(d).map((x,i)=>[
  (i+1)+'. '+describe(d.items[i]),
  '   '+x.widthMm+' × '+x.depthMm+' mm / Front clear height (net yükseklik) '+(x.clearHeightMm?x.clearHeightMm+' mm':'TBC')+' / Pulver Matt RAL '+x.ral,
  x.postHeightsMm&&'   A/B front L/R, C/D back L/R · clear heights (mm) '+x.postHeightsMm.join(' / '),
  x.approxBaseKg?'   Estimated base kits only: '+x.approxBaseKg+' kg':''
 ].filter(Boolean).join('\n'));
 const freight=['ARTDECO OUTDOOR · RFQ · '+o.ref,
  'Rate request only. No booking authorization.',
  'Pickup: TKN Group, Adana, Türkiye. Compare Mersin and Istanbul departures.',
  'Destination: '+[d.town,d.postal,d.market.endsWith('ca')?'Canada':'USA'].join(', '),
  'Delivery site: '+d.site+'. Unloading equipment: '+d.unload+'.',
  ...lines,
  job?.packing&&job.packing,
  'Weight estimates use 40 kg/m² for base louvered kits. Excludes packaging and options.',
  'Confirm crate count, gross weights, longest crate and stackability with the factory.',
  'Quote in '+d.currency+': pickup, ocean, destination, broker, duties, taxes, final mile and unloading separately.',
  'Specify exclusions, importer responsibilities, validity and transit time.'
 ].filter(Boolean).join('\n\n');
 const result=[['Broker sorğusu','RFQ',freight]];
 if(!job||job.step==='cancelled')return result;
 const released=['approved','building','ready','balance','settled','shipped','delivered'].includes(job.step)&&job.paid>0&&job.version&&job.url;
 if(!released&&!['paid','revise','drawing'].includes(job.step))return result;
 const approval=o.events.find(e=>e.job?.step==='approved'&&e.job.version===job.version);
 const ready=released&&approval;
 const text=['ARTDECO OUTDOOR · '+o.ref+' · TKN GROUP',
  ready?'ONAYLI ÜRETİM FORMU · '+o.ref+' / '+job.version:'TEKNİK ÇİZİM TALEBİ · ÜRETİME BAŞLAMAYIN',
  ...lines,
  'Ölçüler ön bilgilendirme içindir. Üretimde onaylı teknik çizim esas alınır.',
  job.version&&'Çizim: '+job.version+' · '+job.url,
  ready&&'Müşteri onayı (UTC): '+new Date(approval.created*1000).toISOString(),
  job.step==='revise'&&'Revizyon talebi: '+last.note,
  'Paketleme listesi, sandık ölçüleri ve brüt ağırlıkları iletiniz.'
 ].filter(Boolean).join('\n\n');
 result.push([ready?'TKN istehsal sənədi':'TKN çertyoj sorğusu',ready?'TKN-production':'TKN-design',text]);
 return result;
}
export function downloadFiles(o,container){
 for(const [name,kind,text] of files(o)){
  const btn=document.createElement('button');btn.type='button';btn.textContent='↓ '+name;
  btn.style.cssText='margin:6px 8px 4px 0;padding:10px 14px;border-radius:6px;border:1px solid #a9c6b4;background:#fff;color:#193e34;cursor:pointer';
  btn.onclick=()=>{
   const a=document.createElement('a');
   a.download=o.ref+'-'+kind+'.txt';
   a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  };
  container.append(btn)
 }
}
