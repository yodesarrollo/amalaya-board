// 09 / B1-07 / C01 · cuadra 3 · MODELADO POR SECCIONES CON AÉREA (10-nov-2026).
// Criterio del propietario (10-nov-2026): con foto se modela una versión aceptable a la
// realidad según lo que la foto muestra; el genérico queda para lo que no tiene ninguna.
// Aérea Esri World Imagery z19 y panoramas R-001/P01–P02 desde Obregón.
// La cornisa de la caseta café se reconoce en ambas tomas por sus dos extremos.
//
// La planta de inventario de B1-07 («gran cubierta con entrantes», ±3 m) dibujaba como techo el
// estacionamiento de Yáñez–Obregón: la aérea muestra un piso claro con unos veinte autos a cielo
// abierto, una barda al norte y, en el borde sur, una caseta de dos cubiertas (blanca y café, con
// tinacos) junto a Yáñez y una caseta blanca pequeña más al poniente; entre ambas queda el acceso.
// Como EB-NE, el recinto queda abierto: se modelan la barda norte y las tres casetas como
// secciones (±1 m) y el piso del estacionamiento no lleva cubierta. La planta de inventario queda
// como registro. Al oriente y al poniente, entre los autos y la banqueta, la aérea muestra franjas
// oscuras con borde claro que pueden ser jardinera, arbolado o sombra de una barda: no se distingue
// (y la línea clara del oriente cae sobre la banqueta trazada), así que ahí no se modela barda.
// Al norte de la barda, fuera del inventario, hay otras cubiertas (ver docs/C01-MODELADO.md).
// Estimado: altura de las casetas 4.0 m por tipología; barda de 2.4 m; vanos por tipología casa de
// un nivel en las dos casetas blancas; alturas y tonos de material estimados.
// En esta aérea las bandas oscuras al poniente y al norte de los cuerpos y de la barda son
// sombra o arbolado: no se usan como medida y las alturas son tipológicas.
import {tinaco} from './fabrica-fachadas.js?v=3b7f2a768403';
const muro='#d6ccb4';
const salmon='#ce9f88',crema='#e9ddc5',sombra='#343636';
// Pinta sólo los tramos macizos de esta cara, incluso encima de los vanos más bajos.
const pintura=(limites,acabado={})=>limites.slice(1).map((alto,i)=>({
 y:(alto+limites[i])/2,h:alto-limites[i]-.002,d:.022,color:salmon,...acabado
}));
const cornisa={y:3.92,h:.16,d:.12,color:'#e3dac6'};
const ciego=(x,w,b,h,recess=.14)=>({x,w,b,h,recess,blind:true,noBars:true,archFrameColor:salmon,fillColor:recess>.22?'#d6c6af':crema});
const enrejado=x=>({x,w:.68,b:.12,h:2.72,archFrameColor:salmon,fillColor:'#c9c9b5',barColor:'#818981',fullBars:true,frontBars:true});
// Los puntos de la sección, altura y azotea conservan el trazo aéreo. Cada banda se
// recorta en los vanos de su propia cara. Las jambas y fondos se alojan detrás del muro.
const esteCaseta={
 edge:1,plain:true,bays:[.61,1.72,3.08,4.46,5.93].map(enrejado),
 bands:[...pintura([0,.12,2.84,4]),cornisa]
};
const surCaseta={
 edge:2,plain:true,reverseBands:true,
 bays:[
  ciego(1.46,.83,.06,2.84),ciego(2.52,.69,.06,2.84),
  ciego(3.36,.54,.88,1.84,.36),ciego(4.12,.54,.88,1.84,.36),ciego(5.02,.54,.88,1.84,.36),
  {x:4.23,w:2.38,b:.05,h:.70,rect:true,noBars:true,recess:.37,revealColor:salmon,fillColor:sombra},
  {x:7.00,w:.36,b:.06,h:1.74,rect:true,noBars:true,recess:.36,revealColor:salmon,fillColor:'#504139'}
 ],
 bands:[...pintura([0,.05,.06,.75,.88,1.80,2.72,2.90,4]),
  ...pintura([.01,.05,.06,.75,.88,1.80,2.72,2.99],{x:5.45,w:4.94,d:.034,color:'#b98a76'}),
  {x:5.50,w:4.96,y:3.42,h:.81,d:.18,color:salmon},cornisa]
};
const seccion=(part,points,roofColor,facades=[],roofDetails=[],o={})=>({part,points,height:o.height??4.0,color:o.color??muro,roofColor,parapet:o.parapet??true,parapetColor:'#ddd5c2',facades,roofDetails});
export const C01_09={block:'C01',evidence:'C01/20261110-modelado',buildings:[{
 id:'B1-07',height:4.0,color:muro,roofColor:'#e0ddca',uncertainty:.7,parapet:false,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,normalizeSections:true,facades:[],
 sources:['recorrido/G5UapkZfu_gIeRoydqjPBw.jpg','recorrido/XLuGJnj_XmtAuKd4eXeTDw.jpg','ajuste-visual/C01.jpg','calco/referencia.webp','evidence/B1-07/20261006-01-cierre.json','evidence/C01/20261110-modelado/ficha.json'],
 // Aristas en el orden de cada sección tal como está escrita (normalizeSections).
 sections:[
  seccion('09-barda-norte',[[-120.8,-13.85],[-92.6,-22.3],[-92.51,-22.01],[-120.71,-13.56]],'#e6e2d6',[],[],{height:2.4,parapet:false,color:'#ddd6c5'}),  // techo medido #edead6
  seccion('09-caseta-poniente',[[-111,8.9],[-106.7,8.6],[-106.6,11.3],[-111,11.6]],'#e6e2d6',[{edge:2,tipo:'casa',puertas:['centro']}],[]),  // techo medido #f3f3e8
  seccion('09-caseta-blanca',[[-100.2,2.9],[-97.5,2.6],[-97.4,9],[-100,9.2]],'#dfddcd',[{edge:2,tipo:'casa',sinPuerta:true}],[tinaco(-98.3,3.4),tinaco(-98,8.3)]),  // techo medido #e5e3d3
  seccion('09-caseta-cafe',[[-97.5,2.6],[-89.4,1.6],[-89.4,8.9],[-97.4,9]],'#87725b',[esteCaseta,surCaseta],[tinaco(-95.9,4.5)])  // techo medido #87725b
 ],
 fabrica:{fecha:'2026-11-10',tipologia:'comercio',fotoCalle:true,secciones:4},
 hypothesis:{id:'H09-01',status:'aérea y dos panoramas de la caseta café; otras casetas tipológicas',measured:false,photoreal:false,generic:false,
  observed:'Las panorámicas P01 y P02 de R-001 muestran dos paños crema altos al extremo de la cara sur de la caseta café, tres más cortos sobre un fondo bajo oscuro, cornisa clara y arcos con rejas en el tramo visible del costado este. Las fotos no tienen fecha de captura confirmada. Estacionamiento a cielo abierto de Yáñez–Obregón con unos veinte autos sobre piso claro: barda al norte, caseta de dos cubiertas (blanca y café, con tinacos) junto a Yáñez y caseta blanca pequeña más al poniente, todas sobre Obregón, con el acceso entre ambas; al oriente y al poniente, franjas oscuras con borde claro (jardinera, arbolado o sombra de barda; no se distingue).',
  estimated:'Altura 4.0 m por tipología en las casetas y barda de 2.4 m (±0.7 m), contornos a ±1 m, anchos, alturas, fondos, tonos y separación de los paños y rejas de la caseta café estimados desde dos vistas; vanos tipológicos en las casetas blancas.',
  unchanged:'Planta de inventario (±3 m, «gran cubierta») conservada como registro; el piso del estacionamiento queda sin cubierta; registro individual de B1-07; vecinos sin cambio.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'9/B1-07: estacionamiento abierto con barda norte y tres casetas. P01 y P02 documentan las caras sur y este de la caseta café; la aérea conserva las cubiertas, los accesos y el piso abierto.'}]};
