// Products Configuration
export interface Product {
  id: string;
  slug: string;
  nameKey: string;
}

export const products: Product[] = [
  {
    id: '1',
    slug: 'retractable-louvered-roof',
    nameKey: 'products.retractableLouveredRoof.title',
  },
  {
    id: '2',
    slug: 'retractable-pergola-roof',
    nameKey: 'products.retractablePergolaRoof.title',
  },
  {
    id: '3',
    slug: 'sun-room-systems',
    nameKey: 'products.sunRoomSystems.title',
  },
  {
    id: '4',
    slug: 'lift-sliding-doors',
    nameKey: 'products.liftSlidingDoors.title',
  },
  {
    id: '5',
    slug: 'vertiglass-window',
    nameKey: 'products.vertiglassWindow.title',
  },
  {
    id: '6',
    slug: 'sliding-glass-doors',
    nameKey: 'products.slidingGlassDoors.title',
  },
  {id:'7',slug:'rolling-roof',nameKey:'products.rolling-roof.title'},
  {id:'8',slug:'aluminium-sliding-systems',nameKey:'products.aluminium-sliding-systems.title'},
  {id:'9',slug:'sliding-windows',nameKey:'products.sliding-windows.title'},
  {id:'10',slug:'glass-roof',nameKey:'products.glass-roof.title'},
  {id:'11',slug:'zip-screen',nameKey:'products.zip-screen.title'},
  {id:'12',slug:'terrace-veranda',nameKey:'products.terrace-veranda.title'},
];
