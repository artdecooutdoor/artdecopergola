export const markets = {
 'en-us': { lang:'en-US', currency:'USD', country:'United States', region:'US', label:'US · USD' },
 'en-ca': { lang:'en-CA', currency:'CAD', country:'Canada', region:'CA', label:'CA · CAD' },
 'fr-ca': { lang:'fr-CA', currency:'CAD', country:'Canada', region:'CA', label:'CA · FR' }
};
export const models=[
 {slug:'louvered-pergola', photo:'retractable-louvered-roof', render:'retractable-louvered-roof', legacy:'retractable-louvered-roof',
 en:['Louvered pergola','Angle the aluminum blades for dappled light and airflow. A good match for a sunny dining terrace.','Check the space above the roof for moving blades and note where water can drain.'],
 fr:['Pergola à lames orientables','Orientez les lames en aluminium pour moduler la lumière et la circulation de l’air sur la terrasse.','Notez les obstacles au-dessus des lames et les points d’évacuation de l’eau.']},
 {slug:'retractable-pergola',photo:'retractable-pergola-roofs', render:'retractable-pergola-roof/soprano', legacy:'retractable-pergola-roof',
 en:['Retractable pergola','Draw the fabric roof back for open sky or extend it for afternoon shade. Ideal for a patio beside the house.','Measure the available wall height and mark doors, windows and roof overhangs on your sketch.'],
 fr:['Pergola rétractable','Repliez la toile pour profiter du ciel ou déployez-la pour créer de l’ombre sur une terrasse attenante.','Mesurez la hauteur disponible sur le mur et indiquez les portes, fenêtres et débords de toit.']}
];
import {ralColors,finishName} from '../config/ral.js';
export const colors=Object.fromEntries(ralColors.map(({code,hex})=>[code,[hex,finishName(code,'en'),finishName(code,'fr')]]));
// Bank of Canada FXUSDCAD 2026-12-24. Reference only; confirm CAD before accepting an order.
export const fx=1.4339;
export function estimate(p){
 const index=models.findIndex(x=>x.slug===p.model);
 if(!Object.hasOwn(markets,p.market)||index<0||!Object.hasOwn(colors,p.color)||!['ft','m'].includes(p.unit)||typeof p.light!=='boolean')return null;
 const metric=p.unit==='m';
 if(![p.width,p.depth].every(x=>Number.isFinite(x)&&x>=(metric?1.8288:6)&&x<=(metric?7.3152:24)))return null;
 if(p.height!==undefined&&(!Number.isFinite(p.height)||p.height<(metric?1.8288:6)||p.height>(metric?4.2672:14)))return null;
 if(p.posts!==undefined&&(!Array.isArray(p.posts)||p.posts.length!==3||p.posts.some(h=>!Number.isFinite(h)||h<(metric?1.8288:6)||h>(metric?4.2672:14))))return null;
 const currency=markets[p.market].currency;
 const area=Number((p.width*p.depth*(metric?1:0.3048**2)).toFixed(8));
 const round=n=>Math.round(n*100)/100;
 if(index===0){
  // Motorized tilting kit only. Scale from nominal 13 x 13 ft; freight excluded.
  const benchmark=currency==='CAD'?12990:8600;
  const unitPrice=benchmark*0.80/(13*13*0.3048**2);
  const total=round(area*unitPrice);
  return {currency,area,rate:round(unitPrice),total};
 }
 const ft=area/0.3048**2;
 const frame=currency==='CAD'?Math.round(1230+49*ft):Math.round(900+36*ft);
 const lighting=p.light?(currency==='CAD'?530:390):0;
 return {currency,frame,lighting,total:frame+lighting};
}
