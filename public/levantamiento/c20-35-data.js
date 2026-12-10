// 35 / C2-04 / C20 · cuadra 9 · R6 CON ESQUINA OBSERVADA (10-dic-2026).
// Criterio del propietario (10-nov-2026): con foto se modela lo observado (vanos, rasgos,
// colores, altura); donde no hay foto se completa con la fábrica y se declara estimado.
//
// Fotos: panoramas del recorrido R-001 sobre Obregón, P05 (133OIriRrcYkbV0Y2VCPng, a 6 m del
// frente) y P04/P06 de contraste. Se ve la cara a Obregón completa: edificio clásico de un
// nivel alto, muro gris claro con pilastras, entablamento y cornisa blancos, pretil; dos
// ventanas altas con reja, marco blanco y frontón, y un portón de arco con hojas verdes y
// abanico de vidrio junto al encuentro con 37 (C2-06). En P05 la nivelación de roll.json
// inclina 13.6° la vista al sur: las verticales salen rectas SIN esa corrección y así se
// midió. Altura por razón de ángulos (pretil 2.9 veces la altura de cámara; cámara 2.8 m,
// calibrada con un peatón de 1.7 m y la distancia al frente): pretil ±0.8 m.
// Dos panoramas independientes de marzo de 2025 sí muestran la cara a Juan Álvarez:
// cuerpo rojo/ocre de dos niveles, franja horizontal, celosías altas y accesos enrejados.
// Aérea Esri z19 (calco/referencia.webp) para cubierta y equipos.
import {tinaco as cilindroEstimado,ventila as volumenEstimado} from './fabrica-fachadas.js?v=3b7f2a768403';
const muro='#d3d0c2',blanco='#ebe8df',zoclo='#bdb8a8',verde='#4f6656',vidrio='#2f3436',hierro='#1d2124';
const rojo='#a64639',ocre='#d8bd8f',rojoOscuro='#743b34';
// Entablamento y pretil observados (alturas sobre la banqueta, P05 sin roll).
const bandas=[{y:.32,h:.64,d:.07,color:zoclo,label:'zócalo'},{y:5.45,h:.2,d:.12,color:blanco,label:'entablamento'},
 {y:6.5,h:.24,d:.3,color:blanco,label:'cornisa'},{y:6.82,h:.2,d:.42,color:blanco,label:'cornisa'},
 {y:7.7,h:.16,d:.24,color:blanco,label:'remate de pretil'}];
const pilastra=(x,w=.7)=>[
 {x,b:0,h:5.55,w,d:.16,color:blanco,label:'pilastra'},
 {x,b:.05,h:.68,w:w+.14,d:.23,color:blanco,label:'basa de pilastra'},
 {x,b:5.23,h:.34,w:w+.14,d:.23,color:blanco,label:'capitel de pilastra'}
];
const fronton=(x,w=2)=>({x,b:3.46,h:.75,w,d:.23,color:blanco});
const ventana=(x,w=1.45)=>({x,w,h:2.4,b:.45,rect:true,frameColor:blanco,frameWidth:.24,fillColor:vidrio,lintel:true,frontBars:true,barColor:hierro});
const franja=(L)=>({x:L/2,w:L,y:4.05,h:.24,d:.12,color:ocre,label:'franja horizontal lateral'});
const rejaLateral={noBars:true,panelGrid:{columns:[.12,.31,.5,.69,.88],rows:[.5],color:hierro,width:.075}};
const celosia=(x,w)=>({x,w,h:1.72,b:5.35,rect:true,noBars:true,fillColor:rojoOscuro,
 panelGrid:{columns:[.12,.31,.5,.69,.88],rows:[.33,.66],color:ocre,width:.13}});
export const C20_35={block:'C20',evidence:'C2-04',buildings:[{
 id:'C2-04',height:7.8,color:rojo,roofColor:'#e7e7dc',uncertainty:.8,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,
 sources:['recorrido/133OIriRrcYkbV0Y2VCPng.jpg','recorrido/h45BeWMtTog-TgjPTSYn6g.jpg','recorrido/rgjklAAPPcOxEB4RX95K1w.jpg','calco/referencia.webp','ajuste-visual/C20.jpg','evidence/C2-04/20261006-01-cierre.json'],
 // Aristas en el orden original de la planta registrada (fittedPlan con JOIN_REVIEWS): 2 =
 // Obregón (12.14 m, del encuentro con 37 a la esquina), 3/4/5/6/7 = Juan Álvarez. La planta
 // no se invierte al construir; reverseFins/reverseBands quedan por consistencia.
 facades:[
  // Obregón (P05): portón de arco verde, pilastra, dos ventanas con frontón y pilastra de
  // esquina. El portón se vio ~1.4 m más al oriente, sobre el vértice de inventario con 37;
  // se conserva el vértice y el portón se corre dentro de esta arista.
  {edge:2,plain:true,liteExact:true,liteLodShell:true,reverseFins:true,reverseBands:true,
   // El cuerpo base es rojo para que clipBands no revele beige en toda la proyección vertical
   // de los vanos laterales. Aquí se repone sólo el paño clásico realmente observado (0–7.55 m)
   // con piezas que rodean el portón y sus dos ventanas. El tramo 7.55–12.14 m se deslinda como
   // Nº59: dos pisos, franja y escaparate, sin frontón ni orden clásico. El límite es aproximado.
   bands:[
    {x:.325,w:.65,y:3.9,h:7.8,d:.035,color:muro,label:'paño clásico observado'},
    {x:3.2375,w:.775,y:3.9,h:7.8,d:.035,color:muro,label:'paño clásico observado'},
    {x:5.4,w:.65,y:3.9,h:7.8,d:.035,color:muro,label:'paño clásico observado'},
    {x:7.3625,w:.375,y:3.9,h:7.8,d:.035,color:muro,label:'paño clásico observado'},
    {x:1.75,w:2.2,y:6.15,h:3.3,d:.035,color:muro,label:'paño clásico observado'},
    {x:4.35,w:1.45,y:.225,h:.45,d:.035,color:muro,label:'paño clásico observado'},
    {x:4.35,w:1.45,y:5.325,h:4.95,d:.035,color:muro,label:'paño clásico observado'},
    {x:6.45,w:1.45,y:.225,h:.45,d:.035,color:muro,label:'paño clásico observado'},
    {x:6.45,w:1.45,y:5.325,h:4.95,d:.035,color:muro,label:'paño clásico observado'},
    // Nº59 se despieza alrededor de sus huecos; así no vuelve a ser un rectángulo ciego.
    {x:7.822,w:.544,y:3.9,h:7.8,d:.035,color:ocre,label:'Nº59 · jamba poniente'},
    {x:11.866,w:.544,y:3.9,h:7.8,d:.035,color:ocre,label:'Nº59 · jamba oriente'},
    {x:9.844,w:3.5,y:.05,h:.1,d:.035,color:ocre,label:'Nº59 · antepecho bajo'},
    {x:9.844,w:3.5,y:3.65,h:1.1,d:.035,color:ocre,label:'Nº59 · franja entre niveles'},
    {x:9.844,w:3.5,y:7.1,h:1.4,d:.035,color:ocre,label:'Nº59 · remate superior'},
    {x:9.844,w:3.5,y:3.65,h:.25,d:.12,color:rojoOscuro,label:'Nº59 · franja observada'},
    ...bandas.map(b=>({...b,x:3.775,w:7.55}))],
   fins:[...pilastra(.41,.6),...pilastra(3.25,.5)],
   pediments:[fronton(4.35),fronton(6.45)],
   bays:[
    {x:1.75,w:2.2,h:4.5,b:0,door:true,fillColor:verde,archFrameColor:blanco,barColor:hierro,fanlight:{glass:'#3b5158',frame:verde},panelGrid:{columns:[.5],rows:[.28,.55],color:'#364c40',width:.078}},
    ventana(4.35),ventana(6.45),
    {x:9.844,w:3.5,h:3,b:.1,rect:true,noBars:true,fillColor:'#343638',frameColor:ocre,frameWidth:.10},
    {x:9.844,w:3.5,h:2.2,b:4.2,rect:true,noBars:true,fillColor:'#647073',frameColor:ocre,frameWidth:.10}
   ]},
  // Juan Álvarez (panoramas marzo-2025): el orden clásico termina en la esquina. Los cinco
  // segmentos siguientes pertenecen al cuerpo rojo/ocre de dos niveles. Las juntas de la
  // huella son aproximadas, por eso la composición se reparte sin afirmar deslindes métricos.
  {edge:3,plain:true,liteExact:true,reverseBands:true,bands:[franja(2.852)],
   bays:[{x:1.43,w:2.1,h:3.15,b:.05,rect:true,noBars:true,shutter:true,fillColor:rojoOscuro,frameColor:ocre,frameWidth:.08}]},
  {edge:4,plain:true,liteExact:true,reverseBands:true,bands:[franja(5.842)],
   bays:[{x:1.48,w:1.05,h:2.45,b:.18,rect:true,fillColor:'#34383a',frameColor:ocre,frameWidth:.09,...rejaLateral},
    {x:4.12,w:1.22,h:2.55,b:.12,rect:true,door:true,fillColor:'#3b3632',frameColor:ocre,frameWidth:.09,...rejaLateral},celosia(2.92,4.65)]},
  {edge:5,plain:true,liteExact:true,reverseBands:true,bands:[franja(5.839)],
   bays:[{x:1.05,w:1.3,h:2.45,b:.15,rect:true,fillColor:'#34383a',frameColor:ocre,frameWidth:.09,...rejaLateral},
    {x:3.65,w:1.15,h:2.55,b:.10,rect:true,door:true,fillColor:'#3b3632',frameColor:ocre,frameWidth:.09,...rejaLateral},celosia(2.92,4.7)]},
  {edge:6,plain:true,ciega:true,reverseBands:true,bays:[],bands:[franja(.822)]},
  {edge:7,plain:true,ciega:true,reverseBands:true,bays:[],bands:[franja(1.6)]}
 ],
 // Equipos de azotea: manchas oscuras con contraste local en la aérea (sombra y posición aproximadas,
 // dimensiones y función por confirmar). La franja oscura de 2 m al poniente es sombra sobre Juan Álvarez.
 roofDetails:[cilindroEstimado(.3,39.1),cilindroEstimado(1.3,30.6),volumenEstimado(2.0,32.7,.6,.6),volumenEstimado(1.3,26.4,.8,.6),volumenEstimado(-5.6,31.4),volumenEstimado(-4.7,39.4,.6,.6),volumenEstimado(-2.9,41.0,.6,.6)],
 fabrica:{fecha:'2026-12-10',tipologia:'observada en Obregón y Juan Álvarez; juntas estimadas',fotoCalle:true},
 hypothesis:{id:'H20-35',status:'modelado con frentes observados y límites ópticos estimados',measured:false,photoreal:false,generic:false,
  observed:'Obregón: orden clásico, portón de arco verde y dos ventanas altas con reja y frontón, pilastras, cornisa y pretil; el paño de dos niveles del Nº59 se separa con franja y escaparate y no hereda los frontones. Juan Álvarez, panoramas marzo-2025: cuerpo rojo/ocre de dos niveles, franja horizontal, celosías altas, accesos y paños enrejados; el orden clásico no continúa por ese lateral.',
  estimated:'Posición y medida de vanos (±0.5 m), frontones, abanico y reparto del cuerpo lateral sobre las aristas de inventario. Pretil de 7.8 m ±0.8. Colores corregidos por sombra; límites ópticos entre paños y equipos con medidas típicas.',
  hypothesis:'Posible función de los equipos de azotea como depósito o ventilación, sin foto que la identifique. Los panoramas no acreditan la propiedad ni el deslinde del cuerpo lateral.',
  unchanged:'Planta registrada (fittedPlan con JOIN_REVIEWS, ±3 m) y vértices de inventario; caras interiores sin vanos. Sustituye al paquete del corredor de Obregón del 26-oct (5.3 m), que queda como registro.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'35/C2-04: frente clásico observado en Obregón y cuerpo lateral rojo/ocre de dos niveles observado en Juan Álvarez, con franja, celosías y accesos enrejados. Medidas, juntas y límites ópticos aproximados; no acredita deslinde.'
}]};
