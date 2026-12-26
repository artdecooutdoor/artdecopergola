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
export const colors={'7016':['#41484c','Anthracite','Anthracite'],'9016':['#faf9f5','White','Blanc'],'9005':['#171916','Black','Noir'],'1013':['#ddd3bc','Oyster','Ivoire']};
// Illustrative rates only. Never use to bill, issue offers or collect payment.
const samples={USD:[[1200,48,460],[900,36,390]],CAD:[[1640,65,630],[1230,49,530]]};
export function estimate(p) {
 const index=models.findIndex(x=>x.slug===p.model);
 if(!Object.hasOwn(markets,p.market)||index<0||!Object.hasOwn(colors,p.color)||!['ft','m'].includes(p.unit)||typeof p.light!=='boolean')return null;
 const factor=p.unit==='m'?1/0.3048:1;
 if(![p.width,p.depth].every(x=>Number.isFinite(x)&&x*factor>=5.99&&x*factor<=24.01))return null;
 const currency=markets[p.market].currency;
 const [base,rate,led]=samples[currency][index];
 const area=p.width*p.depth*factor*factor;
 const frame=Math.round(base+rate*area);
 return {currency,frame,lighting:p.light?led:0,total:frame+(p.light?led:0)};
}

