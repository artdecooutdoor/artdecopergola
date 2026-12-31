const names={
 en:['Front left','Front right','Back left','Back right'],
 fr:['Avant gauche','Avant droit','Arrière gauche','Arrière droit']
};
export function dimension(value,unit,market){
 if(!Number.isFinite(value))return '—';
 const mm=value*(unit==='ft'?304.8:1000);
 const hundredths=Math.round(mm/25.4*100);
 const fr=market==='fr-ca',fmt=n=>n.toLocaleString(fr?'fr-CA':'en-US',{maximumFractionDigits:2});
 return Math.floor(hundredths/1200)+'′ '+fmt(hundredths%1200/100)+'″ · '+fmt(Math.round(mm))+' mm';
}
export function corners(p,market){
 const labels=names[market==='fr-ca'?'fr':'en'];
 return [p.height,...(p.posts||Array(3).fill(p.height))].map((v,i)=>({
  label:'ABCD'[i]+' · '+labels[i],size:dimension(v,p.unit,market)
 }))
}
export function measureList(p,market){
 const fr=market==='fr-ca',box=document.createElement('details');
 const title=document.createElement('summary');
 title.textContent=fr?'Vérifier les dimensions':'Check measurements';
 box.style.cssText='margin:10px 0;font-size:14px;color:#244735';
 title.style.cssText='cursor:pointer;font-weight:600';
 box.append(title);
 const rows=[{label:fr?'Largeur':'Width',size:dimension(p.width,p.unit,market)},{label:fr?'Profondeur':'Projection',size:dimension(p.depth,p.unit,market)},...corners(p,market)];
 for(const {label,size} of rows){
  const row=document.createElement('div'),a=document.createElement('span'),b=document.createElement('span');
  row.style.cssText='display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 12px;border-bottom:1px solid #dce5dd;padding:7px 0;font-variant-numeric:tabular-nums';
  a.textContent=label;b.textContent=size;row.append(a,b);box.append(row);
 }
 const note=document.createElement('p');
 note.textContent=fr?'Face à la pergola, mesurez du sol fini au dessous de la poutre. Dimensions converties arrondies.':'Face the pergola from the front. Heights run from finished floor to beam underside. Conversions are rounded.';
 note.style.cssText='font-size:12px;line-height:1.5';
 box.append(note);return box
}
