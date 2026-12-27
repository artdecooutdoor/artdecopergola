// Mean sRGB of central swatches in https://pulver.com.tr/wp-content/uploads/2021/01/Matt.pdf (9005: 09010.09005). Screen preview only.
export const ral = {
  '9016': '#CDD0D5', '1013': '#C7C4BF', '8014': '#4D3A35',
  '8019': '#38363B', '9005': '#222529', '7016': '#29333D'
};
export const ralColors = ['9016','1013','8014','8019','9005','7016'].map(code => ({
  code, hex: ral[code],
  text: ['9016','1013'].includes(code) ? '#24302D' : '#FFFFFF',
  border: ['9016','1013'].includes(code) ? '#0000001A' : '#FFFFFF26'
}));

const names = {
  '9016':['Traffic white','Blanc signalisation','Yol ağı','Транспортный белый'],
  '1013':['Oyster white','Blanc perlé','İstiridyə ağı','Жемчужно-белый'],
  '8014':['Sepia brown','Brun sépia','Sepiya qəhvəyisi','Сепия коричневый'],
  '8019':['Grey brown','Brun gris','Boz-qəhvəyi','Серо-коричневый'],
  '9005':['Jet black','Noir foncé','Dərin qara','Насыщенный чёрный'],
  '7016':['Anthracite grey','Gris anthracite','Antrasit boz','Антрацитово-серый']
};
export function finishName(code,language='en'){
  const index={en:0,fr:1,az:2,ru:3}[language.toLowerCase().split('-')[0]]??0;
  return Object.hasOwn(names,code)?names[code][index]:'';
}
export function finishLabel(code,language){
  const name=finishName(code,language);
  return name?'Pulver Matt · '+name+' · RAL '+code:'';
}
