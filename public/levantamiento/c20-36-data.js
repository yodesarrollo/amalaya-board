// 36 / C2-05 / C20 · cuadra 9 · R6 GALERÍA OZUNA OBSERVADA (10-dic-2026).
// Criterio del propietario (10-nov-2026): con foto se modela lo observado; el genérico queda
// para lo que no tiene ninguna. Dos estaciones de marzo de 2025 identifican este tramo de
// Juan Álvarez por el rótulo Galería Ozuna: muro blanco, zócalo gris, carpintería oscura
// protegida con reja, jambas pétreas, peldaños rojizos y cornisa superior.
//
// Visto en la aérea: azotea blanca (mediana #fbf8f0) con dos manchas oscuras de función sin verificar. La
// franja oscura al poniente de la planta es calle y sombra (sol del este), no techo.
import {tinaco as cilindroEstimado} from './fabrica-fachadas.js?v=3b7f2a768403';
export const C20_36={block:'C20',evidence:'C2-05',buildings:[{
 id:'C2-05',height:4.4,color:'#e7e5de',roofColor:'#ece9df',uncertainty:1.0,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,
 sources:['calco/referencia.webp','ajuste-visual/C20.jpg','cuadras/C20-inventario.jpg','evidence/C2-05/20261006-01-cierre.json','panorama-independiente/marzo-2025-galeria-ozuna'],
 // Arista 3 = Juan Álvarez (10.41 m, a 0.12 m de la banqueta). Las caras norte y sur quedan a
 // más de 4 m de la banqueta (4.8 y 4.2 m): sin fachada de fábrica.
 facades:[{edge:3,plain:true,liteExact:true,
  bands:[{y:.48,h:.92,d:.06,color:'#8f8c84',label:'zócalo gris observado'},{y:4.24,h:.20,d:.18,color:'#807e77',label:'cornisa observada'}],
  // La toma muestra dos peldaños sucesivos en el acceso principal, no una caja a ras en
  // cada vano. El primero sobresale más; el segundo sube y se retranquea hacia la puerta.
  fins:[
   {x:5.18,b:0,h:.12,w:1.58,d:.44,color:'#a4563f',label:'peldaño rojizo inferior'},
   {x:5.18,b:.12,h:.12,w:1.32,d:.28,color:'#a4563f',label:'peldaño rojizo superior'}],
  bays:[
   {x:1.72,w:1.72,h:2.82,b:.18,rect:true,door:true,noBars:true,fillColor:'#382c26',frameColor:'#c5b28f',frameWidth:.23,panelGrid:{columns:[.12,.31,.5,.69,.88],rows:[.5],color:'#191b1c',width:.075}},
   {x:5.18,w:1.08,h:2.38,b:.16,rect:true,door:true,noBars:true,fillColor:'#3d322c',frameColor:'#c5b28f',frameWidth:.20,panelGrid:{columns:[.12,.31,.5,.69,.88],rows:[.5],color:'#191b1c',width:.075}},
   {x:8.45,w:1.72,h:2.82,b:.18,rect:true,door:true,noBars:true,fillColor:'#382c26',frameColor:'#c5b28f',frameWidth:.23,panelGrid:{columns:[.12,.31,.5,.69,.88],rows:[.5],color:'#191b1c',width:.075}}
  ]}],
 roofDetails:[cilindroEstimado(1.8,51.3),cilindroEstimado(1.3,57.1)],
 fabrica:{fecha:'2026-12-10',tipologia:'frente observado Galería Ozuna',fotoCalle:true},
 hypothesis:{id:'H20-36',status:'modelado con frente observado y dimensiones estimadas',measured:false,photoreal:false,generic:false,
  observed:'Dos panoramas de marzo-2025 sobre Juan Álvarez: muro blanco, zócalo gris, tres carpinterías oscuras protegidas con reja, jambas pétreas, peldaños rojizos y cornisa. El rótulo Galería Ozuna ancla la atribución. Aérea: azotea blanca con dos manchas oscuras.',
  estimated:'Altura 4.4 m ±1.0 m, posición, ancho y profundidad de vanos, peldaños y molduras por escala visual. Los dos volúmenes oscuros de cubierta conservan medida típica sin función asignada.',
  hypothesis:'Función de las formas oscuras de cubierta sin verificar. El rótulo ayuda a ubicar el paño, pero no acredita propiedad, uso vigente ni deslinde.',
  unchanged:'Planta registrada (forma nativa de la lámina, ±3 m); caras interiores sin vanos.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'36/C2-05: Galería Ozuna observada sobre Juan Álvarez; muro blanco, zócalo gris, carpinterías oscuras enrejadas, jambas pétreas, peldaños rojizos y cornisa. Dimensiones visuales, no métricas.'
}]};
