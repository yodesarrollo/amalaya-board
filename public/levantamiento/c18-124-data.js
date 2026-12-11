// 124 / C3-09 / C18 · cuadra 33 · aérea y cotejo parcial de calle (10-dic-2026).
// Criterio del propietario (10-nov-2026): con foto se modela una versión aceptable a la
// realidad según lo que la foto muestra; el genérico queda para lo que no tiene ninguna.
// Aérea Esri z19 y panorama R-001/P14. El panorama alcanza el paño azul de
// Sufragio junto al callejón de Abasolo. El resto se estima por tipología.
// Terreno: franja al pie del cerro; el suelo sube hacia el cerro (pendiente no medida). Se
// deja sobre el nivel actual del suelo del mundo, sin terrazas ni taludes.
//
// Observado: R-001/P14: paño azul al norte sobre Sufragio, con dos ventanas oscuras y un acceso central con visera corta inclinada. La reja de la ventana oriental se distingue parcialmente. La aérea muestra dos patios abiertos y tres piezas en azoteas. La franja arbolada al poniente está descubierta.
// Estimado: Planta y dos patios trazados a ±1 m sobre la aérea. La altura de 4.0 m, la extensión de la pintura, las posiciones y dimensiones de vanos, barras y visera, el resto del frente y las caras hacia Abasolo se estiman. Se limita la atribución al paño azul visible desde P14.
import {tinaco} from './fabrica-fachadas.js?v=3b7f2a768403';
export const C18_124={block:'C18',evidence:'C18/20261110-modelado',buildings:[{
 id:'C3-09',height:4.0,color:'#dad0bb',roofColor:'#e8e5dc',uncertainty:.7,parapet:true,parapetColor:'#ddd5c2',
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,
 // Planta retrazada a ±1 m sobre la aérea (la de inventario, ±3 m, no coincidía con la cubierta);
 // la de inventario se conserva en su registro. Medidas visuales, no métricas.
 points:[[155.2,30.89],[166.73,27.69],[169,37.5],[169.3,47.4],[170,47.6],[170.6,62.8],[158,63],[158,58.2],[151.1,58.2],[151.1,52.6],[155.2,52.6]],
 // Patios vistos abiertos en la aérea.
 holes:[[[160.6,39],[165,39],[165,46],[160.6,46]],[[153.7,53.7],[157.3,53.7],[157.3,57.4],[153.7,57.4]]],
 sources:['../recorrido/ywXPe_aoOm7HUa9l5NTdfg.jpg','ajuste-visual/C18.jpg','calco/referencia.webp','evidence/C3-09/20261006-01-cierre.json','evidence/C18/20261110-modelado/ficha.json'],
 // Aristas en el orden original de la planta; las de calle salen de frentes-calle-lib.mjs
 // (banqueta abierta de C18) y las que quedan a menos de 4 m de la banqueta también se ven.
 facades:[{
  // Norte a Sufragio, oeste → este. La foto P14 fija el orden de los rasgos.
  // El poste y el remate de C22 impiden medir sus extremos. Ejes y cotas estimados.
  edge:0,plain:true,wallColor:'#327fb5',liteExact:true,liteLodShell:true,wideGrilles:true,
  bays:[
   {x:2.05,w:1.10,h:1.10,b:1.03,rect:true,noBars:true,fillColor:'#25353c'},
   {x:5.45,w:.94,h:2.14,b:.05,rect:true,noBars:true,fillColor:'#25292b'},
   {x:8.85,w:1.23,h:1.28,b:1.00,rect:true,fullBars:true,frontBars:true,fillColor:'#4b626c'}
  ],
  canopy:{x:5.45,width:1.43,y:2.35,depth:.34,color:'#80564c'}
 },{edge:1,tipo:'casa',sinPuerta:true},{edge:2,tipo:'casa',sinPuerta:true},{edge:4,tipo:'casa',puertas:['centro']}],
 roofDetails:[tinaco(163.2,32.7),tinaco(165.7,30.6),tinaco(163.3,51.8)],
 fabrica:{fecha:'2026-12-10',tipologia:'casa',fotoCalle:true},
 hypothesis:{id:'H124-01',status:'paño norte parcial cotejado en R-001/P14; otras caras estimadas',measured:false,photoreal:false,generic:false,
  observed:"R-001/P14: paño azul al norte sobre Sufragio, con dos ventanas oscuras y un acceso central con visera corta inclinada. La reja de la ventana oriental se distingue parcialmente. La aérea muestra dos patios abiertos y tres piezas en azoteas. La franja arbolada al poniente está descubierta.",
  estimated:"Planta y dos patios trazados a ±1 m sobre la aérea. La altura de 4.0 m, la extensión de la pintura, las posiciones y dimensiones de vanos, barras y visera, el resto del frente y las caras hacia Abasolo se estiman. Se limita la atribución al paño azul visible desde P14.",
  interpretation:"Tres posibles tinacos. La imagen aérea permite ubicar las piezas, pero no identificar su función.",
  unchanged:"Registro de inventario (evidence/C3-09/20261006-01-cierre.json, ±3 m) conservado como registro.",
  terrain:"Franja al pie del cerro: el terreno sube hacia el cerro y a lo largo de Felipe Salido; pendiente no medida (la aérea no da cotas). El edificio queda sobre el nivel actual del suelo del mundo, sin terrazas ni taludes.",
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según las fotos.'}},
 note:'124/C3-09: paño azul al norte cotejado en R-001/P14. Resto de fachadas estimado. Tipos de las tres piezas de azotea hipotéticos.'}]};
