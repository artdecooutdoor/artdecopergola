import {estimate,models} from './catalog.js';
export function kit(raw){
 const {model,width,depth,height,posts,unit,color,light,zip=false,glass=false,qty=1}=raw||{};
 return {model,width,depth,height,posts,unit,color,light,zip,glass,qty}
}
export function priceCart(items,market){
 if(!Array.isArray(items)||!items.length||items.length>12)return null;
 let cents=0,custom=false,extras=false,count=0;
 for(const raw of items){
  const item=kit(raw);
  if(typeof item.color!=='string'||typeof item.zip!=='boolean'||typeof item.glass!=='boolean'||!Number.isInteger(item.qty)||item.qty<1||item.qty>20)return null;
  const price=estimate({...item,market});if(!price)return null;
  count+=item.qty;
  if(price.rate)cents+=Math.round(price.total*100)*item.qty;
  else custom=true;
  extras||=item.zip||item.glass||item.light;
 }
 return {count,custom,extras,subtotal:cents/100};
}
export function describe(p,lang='en'){
 const fr=lang.startsWith('fr');
 return [p.qty+' × '+models.find(m=>m.slug===p.model)[fr?'fr':'en'][0],p.width+' × '+p.depth+' '+p.unit,p.posts?[p.height,...p.posts].map((v,i)=>'ABCD'[i]+' '+v+' '+p.unit).join(' / '):p.height?(fr?'Hauteur libre ':'Clear height ')+p.height+' '+p.unit:(fr?'Hauteur à confirmer':'Height to confirm'),'RAL '+p.color,p.light&&'LED',p.zip&&(fr?'Store ZIP avant':'Front ZIP screen'),p.glass&&(fr?'Vitrage des deux côtés':'Two glass sides')].filter(Boolean).join(' · ')
}
