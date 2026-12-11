// M8-36 R2 · 55/B3-04 · planta vigente de C27.
// x de las aristas: oeste de SO a N (5), sur de E a SO (4).
const plaster = '#dedfdc';
const stone = '#938b7f';
const westOpenings = [
  {x:4.07,w:2.03,h:1.25,b:1.10,rect:true,noBars:true,frameColor:'#aaa59a',fillColor:'#68625a',
   verticalGrille:{positions:[-.34,-.14,.12,.35],width:.075,color:'#38332e'}},
  {x:7.91,w:1.82,h:2.10,b:.22,rect:true,noBars:true,frameColor:'#a8a398',fillColor:'#353532'},
  {x:11.20,w:1.82,h:1.00,b:1.53,rect:true,noBars:true,frameColor:'#b3aa9c',fillColor:'#514c41'}
];
const westStone = [
  {y:.30,h:.58,d:.075,color:stone},
  {x:1.21,w:2.40,y:.62,h:.45,d:.075,color:'#9c9182'},
  {x:5.75,w:2.50,y:.74,h:.58,d:.075,color:stone},
  {x:9.66,w:1.54,y:.69,h:.52,d:.075,color:'#a29a8a'},
  {x:12.42,w:1.94,y:.60,h:.42,d:.075,color:stone},
  // Remate claro saliente debajo del vano ancho observado en P01.
  {x:4.07,w:2.15,y:1.035,h:.13,d:.22,color:'#c3bbae'}
];
const southTreatments = [
  {x:21.75,w:2.59,y:.36,h:.68,d:.075,color:'#586988'},
  {x:21.85,w:.46,y:3.18,h:.36,d:.10,color:'#50504d'},
  ...[3.08,3.18,3.28].map(y=>({x:21.85,w:.35,y,h:.055,d:.18,color:'#a9aba7'}))
];
// Los perfiles se enumeran en el sentido de pared ya normalizado por el constructor,
// de norte/este de recorrido a la esquina elevada. Longitudes y alturas son estimadas.
const westCrest = [[.74,0],[.74,.26],[.91,.26],[.91,.50],[1,.50],[1,0]];
const southCrest = [[0,0],[0,.50],[.12,.50],[.12,.28],[.23,.28],[.23,0]];

export const C27_55 = {block:'C27',evidence:'M8-36/R2',buildings:[{
  id:'B3-04',height:4.25,uncertainty:3,color:plaster,roofColor:'#bbb7ad',liteLod:true,
  keepDetails:true,keepGrilles:true,
  surfaceMaterial:{metalness:0,roughness:.96},
  fabrica:{fecha:'2026-12-07',tipologia:'frente de una planta aparente con patio',fotoCalle:true},
  facades:[
    {edge:5,plain:true,reverseBands:true,bays:westOpenings,bands:westStone,crest:westCrest},
    {edge:4,plain:true,reverseBands:true,bays:[
      {x:14.50,w:1.35,h:1.05,b:1.24,rect:true,blind:true,noBars:true,frameColor:'#9d948a',fillColor:'#7b6554'}
    ],bands:southTreatments,crest:southCrest},
    ...[0,1,2,3].map(edge=>({edge,plain:true,ciega:true,bays:[]}))
  ],
  sources:['recorrido/TMvGKzSUcJSVhkTRRxjHIA.jpg','recorrido/77G-ooH2G6Dx2QbnJ20OAQ.jpg','cuadras/C27-inventario.jpg','evidence/B3-04/20261006-02-registro.json'],
  hypothesis:{id:'M8-36-R2-55',measured:false,generic:false,
    observed:'R-002/P01 y P02 respaldan tres vanos oeste, piezas verticales y alféizar saliente en el vano ancho, piedra expuesta discontinua, paño claro, pretil escalonado en SO, zócalo azul, un hueco opaco y una pequeña pieza rayada alta en el sur.',
    estimated:'Dimensiones y separaciones, composición del zócalo irregular, nivel principal de 4.25 m y remate de 0.50 m por proporción de fachada. La cota histórica 6.2 m tampoco es una medición. El ancho de las piezas verticales se discretiza para la rejilla de 5 cm del visor ligero.',
    pending:'Función de los vanos y de la pieza rayada alta (ventila o placa), parte sur ocluida por coche, caras norte y oriente, interiores y fecha de toma. No se asigna función a elementos de azotea.',
    decision:{by:'Criterio de Dirección documentado en AGENTS.md',text:'Modelar los rasgos atribuibles y mantener provisionales los paños ocultos.'},
    unchanged:'Perímetro de seis vértices y patio interior abierto. Suelo y bordes del modelo común.'},
  note:'Vanos y composición cotejados. Cotas estimadas. Dictamen pendiente.'
}]};
