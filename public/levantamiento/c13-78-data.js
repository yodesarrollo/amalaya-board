// M8-43 · 78 en la tarjeta / 76 en el visor de 0835523. Dueño estable D1-05.
const trim = '#74715a';
const white = '#e7e5dc';
const bands = [
  {y:.23, h:.46, d:.10, color:trim},
  {y:4.65, h:.13, d:.20, color:trim},
  {y:4.98, h:.24, d:.30, color:trim},
];
const window = x => ({
  x, w:2.05, h:2.9, b:.3, rect:true, frameColor:trim, fillColor:'#55594e',
});

const northWindow = x => ({
  ...window(x), lintel:true, lintelProfile:true, grilleCrest:{pairs:4},
});
// Contorno aproximado del paño visible en la ortofoto, dentro de la huella nativa.
const rearRoof = {
  points:[[-224.7,171.2],[-205.5,169.95],[-204.3,175.4],[-223.6,176.85]],
  offset:-.10, color:'#768d85',
};

export const C13_78 = {
  block:'C13', evidence:'D1-05/20261028-seis-pasos', buildings:[{
    id:'D1-05', height:5.15, color:white, roofColor:'#e5e2d5', uncertainty:3, keepDetails:false,
    surfaceMaterial:{metalness:0, roughness:.95}, roofPanels:[rearRoof],
    sources:[
      'evidence/D1-05/d105-norte-202312.jpg', 'evidence/D1-05/d105-esquina-noroeste-202312.jpg',
      'evidence/D1-05/d105-oeste-202312.jpg', 'evidence/D1-05/d105-este-202601.jpg',
      'evidence/D1-05/d105-oeste-norte-202312.jpg', 'ajuste-visual/C13.jpg', 'calco/referencia.webp',
    ],
    facades:[
      {edge:0, plain:true, trimColor:trim, pilasters:[0,.2,.4,.6,.8,1], balustrade:{trim,color:white}, bands,
        bays:[northWindow(3.2),
          {x:9,w:2.35,h:3.55,b:.05,rect:true,door:true,wood:true,noBars:true,panels:true,lintel:true,frameColor:trim},
          ...[15.7,22.2,28.3].map(northWindow),
        ]},
      {edge:1, plain:true, bands:bands.slice(1), bays:[window(6),window(17.8)]},
      {edge:4, plain:true, bands:bands.slice(1), bays:[window(5.5),window(16.7)]},
    ],
    hypothesis:{
      id:'M8-43-D1-05', measured:false, generic:false, photoreal:false,
      observed:'Frente norte claro con cuatro ventanas, una puerta de madera, rejas con remate de roleos, pilastras, cornisa y balaustrada. La ortofoto distingue un paño verdoso posterior.',
      estimated:'Cuerpo de 5.15 m y remate nominal de 6.20 m. Cota y borde del paño verdoso, perfil de dinteles y despiece de rejas estimados. Incertidumbre de planta heredada de ±3 m.',
      hypothesis:'El material del paño verdoso y la parte oculta del reverso siguen sin identificación.',
      unchanged:'Huella nativa de cinco vértices y detalle de octubre. El jardín y su cerco quedan fuera del dueño.',
    },
    note:'D1-05 · Cuerpo blanco de esquina. Cuatro rejas con roleos al norte y paño posterior verdoso en la ortofoto. Cota, borde y material de la cubierta estimados.',
  }],
};
