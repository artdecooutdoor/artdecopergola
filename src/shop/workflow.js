// Versioned order events keep commercial terms and drawing decisions on the same
// append-only sequence as shipping updates, without changing legacy records.
export function decode(e){
 if(!e?.note?.startsWith('ARTDECO1:'))return e;
 try{
  const {note,job}=JSON.parse(e.note.slice(9));
  if(job?.step)return {...e,note,job}
 }catch{}
 return e;
}
export const encode=(note,job)=>'ARTDECO1:'+JSON.stringify({note,job});
export const steps={
 offer:['Delivered quote','Devis livré','Çatdırılma daxil təklif'],
 paid:['Payment verified','Paiement vérifié','Ödəniş yoxlanıldı'],
 drawing:['Drawing ready','Plan disponible','Çertyoj hazırdır'],
 revise:['Revision requested','Modification demandée','Düzəliş istənildi'],
 approved:['Drawing approved','Plan validé','Çertyoj təsdiqləndi'],
 ready:['Packed and ready for pickup','Emballée et prête pour enlèvement','Qablaşdırılıb, təhvilə hazırdır'],
 building:['In production','En fabrication','İstehsalda'],
 balance:['Balance due','Solde à régler','Qalıq ödəniş'],
 settled:['Paid in full','Solde réglé','Tam ödənildi'],
 shipped:['Shipped','Expédiée','Göndərildi'],
 delivered:['Delivered','Livrée','Təhvil verildi'],
 cancelled:['Cancelled','Annulée','Ləğv edildi']
};
export function allowed(step,split){
 const next={start:['offer'],offer:['offer','paid'],paid:['drawing'],drawing:['drawing'],revise:['drawing'],approved:['building'],building:['ready'],ready:[split?'balance':'shipped'],balance:['settled'],settled:['shipped'],shipped:['shipped','delivered']}[step]||[];
 return next.length?[...next,'cancelled']:[];
}
function link(url,hosts){
 try{
  const u=new URL(url);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&url.length<=850&&hosts.includes(u.hostname)?u.href:null
 }catch{return null}
}
export function transition(d,prev,p,env){
 const step=p.step,split=d.plan==='split';
 if(!allowed(prev?.step||'start',split).includes(step))return null;
 const job={...prev,step};
 if(step==='offer'){
  delete job.invoice;delete job.expires;delete job.rate;
  for(const field of ['kit','freight','other']){
   const v=p[field];if(!Number.isSafeInteger(v)||v<0||v>100000000)return null;
   job[field]=v;
  }
  if(!job.kit||job.kit+job.freight+job.other<2)return null;
  job.total=job.kit+job.freight+job.other;
  job.due=split?Math.ceil(job.total/2):job.total;
 }
 if(step==='balance'){job.due=job.total-job.paid;delete job.invoice;delete job.expires}
 if(step==='offer'||step==='balance'){
  const hosts=(env.PAYMENT_HOSTS||'').split(',').map(v=>v.trim()).filter(Boolean);
  job.pay=p.pay?link(p.pay,hosts):null;
  if(p.pay&&!job.pay)return null;
 }
 if(step==='paid'||step==='settled'){
  if(p.receipt?.trim?.()===job.receipt&&step==='settled')return null;
  if(typeof p.receipt!=='string'||!p.receipt.trim()||p.receipt.length>90||p.confirm!==true)return null;
  job.receipt=p.receipt.trim();
  job.paid=(job.paid||0)+job.due;
  job.due=0;delete job.pay;
 }
 if(step==='drawing'){
  job.url=link(p.url,['drive.google.com','artdecopergola.com','www.artdecopergola.com']);
  if(!job.url||!/^[-_.a-zA-Z0-9]{1,32}$/.test(p.version)||typeof p.version!=='string'||p.version===prev?.version||job.url===prev?.url)return null;
  job.version=p.version;
 }
 if(step==='shipped'&&(!p.carrier?.trim()||!p.tracking?.trim()||job.paid!==job.total))return null;
 if(step==='cancelled'){delete job.pay;job.due=0}
 return {job,stage:({offer:'quoted',paid:'quoted',drawing:'quoted',ready:'building',balance:'building',settled:'building'})[step]||step}
}
