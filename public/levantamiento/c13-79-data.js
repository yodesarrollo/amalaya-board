// M8-43 · 79 en la tarjeta / 77 en el visor de 0835523. Dueño estable D1-06.
const steel = '#a9b2ae';
const brick = '#b96d59';
const length = 35.795;
const bands = [
  {y:.25, h:.42, d:.08, color:'#b2a18a'},
  {y:3.02, h:.20, d:.24, color:steel},
  {y:6.10, h:.20, d:.28, color:steel},
];
const northWindows = [2.6,7.7,12.8,17.9,23,28.1,33.2].flatMap(x =>
  [.82,3.85].map(b=>({x,w:4.25,h:1.65,b,rect:true,frameColor:steel,fillColor:'#53675d'}))
);

// Posiciones sobre Rosales, de norte a sur; proporciones y retranqueos estimados.
const lowerBay = (x,w,fillColor,recess,panelGrid) => ({
  x,w,b:.28,h:2.48,rect:true,noBars:true,fillColor,recess,panelGrid,revealColor:'#887a73',
});
const streetFence = {
  a:[-199.04,180.02], b:[-196.57,188.14], height:1.93, depth:.18,
  plinth:{height:.44,depth:.18,color:'#aa605a'},
  verticalBars:{spacing:.20,width:.042,rail:.054,color:'#695e55'},
  piers:{positions:[.015,.235,.54,.98],width:.27,depth:.22,color:'#b7b8ad'},
};

export const C13_79 = {
  block:'C13', evidence:'D1-06/20261028-seis-pasos', buildings:[{
    id:'D1-06', height:6.2, color:brick, roofColor:'#b47768', uncertainty:3, keepDetails:false,
    surfaceMaterial:{metalness:0, roughness:.95}, fences:[streetFence],
    sources:[
      'evidence/D1-06/d106-este-202601.jpg','evidence/D1-06/d106-oeste-202312.jpg',
      'evidence/D1-06/d106-norte-202312.jpg','ajuste-visual/C13.jpg','calco/referencia.webp',
    ],
    facades:[
      {edge:0, plain:true, bays:northWindows, bands:[...bands,{y:3.3,h:.52,d:.12,color:'#d8d8cc'}],
        fins:[.12,length/2,length-.12].map(x=>({x,b:.3,h:5.8,w:.18,d:.16,color:steel}))},
      {edge:1, plain:true, reverseFins:true, bands:bands.slice(1),
        bays:[
          {x:4.484,w:8.4,h:2.75,b:3.22,rect:true,noBars:true,frameColor:steel,fillColor:'#414943',screen:{cols:32,rows:6,color:'#cc7b60'}},
          lowerBay(1.51,2.33,'#714a42',.52,{columns:[.46],color:'#9b7a68'}),
          lowerBay(4.31,2.60,'#573d38',.60),
          lowerBay(7.18,2.64,'#4d5551',.72,{columns:[.30,.72],color:'#787d73'}),
        ],
        fins:[
          ...[.12,.897,6.726,8.848].map(x=>({x,b:3.16,h:2.94,w:.16,d:.16,color:steel})),
          ...[.14,2.92,5.72,8.70].map(x=>({x,b:.15,h:2.82,w:.22,d:.14,color:'#a1a298',label:'apoyo bajo celosía'})),
        ]},
      {edge:3, plain:true, bands, bays:[],
        fins:[.12,9.346].map(x=>({x,b:.3,h:5.8,w:.18,d:.16,color:steel}))},
    ],
    hypothesis:{
      id:'M8-43-D1-06', measured:false, generic:false, photoreal:false,
      observed:'Dos niveles. Celosía rojiza enmarcada al este, paños contrastantes vistos detrás del cerco de Rosales, testero con bandas al oeste y ventanas al norte.',
      estimated:'Altura nominal de 6.20 m. Anchos y retranqueos de los paños bajos, apoyos, ritmo de celdas de la celosía y traza del cerco estimados visualmente. Incertidumbre de planta heredada de ±3 m.',
      hypothesis:'La continuidad tras la reja, el paño sur y el material de la cubierta permanecen indeterminados.',
      unchanged:'Cuatro anclajes, celosía perforada, montantes y bandas de la revisión de octubre.',
    },
    note:'D1-06 · Celosía oriental sobre paños con retranqueos estimados. El murete, pilastras y reja de Rosales son una línea exterior diferenciada.',
  }],
};
