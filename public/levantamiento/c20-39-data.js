// 39 / C2-08 / C20 · cuadra 9 · R6 FRENTE OBSERVADO EN SUFRAGIO (10-dic-2026).
// Criterio del propietario (10-nov-2026): con foto se modela lo observado; el genérico queda
// para lo que no tiene ninguna. Dos estaciones de enero de 2026 sobre Sufragio muestran un
// acceso oscuro desplazado hacia un extremo y un paño blanco largo con luminaria.
//
// Visto en la aérea: la fronda del patio de 38 cubre casi toda la planta (mediana verde
// #627556); sólo asoma azotea clara al sur. La cara sur queda a 3.1 m de la banqueta de
// Sufragio Efectivo, dentro de los 4 m del método: lleva fachada de fábrica.
export const C20_39={block:'C20',evidence:'C2-08',buildings:[{
 id:'C2-08',height:4.2,color:'#eeede8',roofColor:'#d9d5c8',uncertainty:1.5,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,
 sources:['calco/referencia.webp','ajuste-visual/C20.jpg','cuadras/C20-inventario.jpg','evidence/C2-08/20261006-01-cierre.json','panorama-independiente/enero-2026-sufragio'],
 // Arista 2 = cara sur hacia Sufragio Efectivo (10.75 m, a 3.1 m de la banqueta).
 facades:[{edge:2,plain:true,liteExact:true,
  // Arista medida E→O: acceso a 8.598 m (poniente) y luminaria a 5.298 m (oriente),
  // separados 3.300 m entre centros para conservar el paño blanco amplio de ambas tomas.
  // El generador invierte los bays al normalizar la planta, pero no los fins; por eso la
  // luminaria se declara a 10.748−5.298 = 5.450 m.
  bays:[{x:8.598,w:1.92,h:2.72,b:.05,rect:true,door:true,noBars:true,fillColor:'#242829',frameColor:'#e4e1d8',frameWidth:.10,
   panelGrid:{columns:[.10,.26,.42,.58,.74,.90],rows:[.34,.68],color:'#232627',width:.07}}],
  bands:[{y:.22,h:.44,d:.045,color:'#dedbd3',label:'zócalo claro observado'}],
  fins:[{x:5.45,b:2.28,h:.28,w:.46,d:.22,color:'#25292a',label:'luminaria observada'}]}],
 roofDetails:[],
 fabrica:{fecha:'2026-12-10',tipologia:'paño blanco observado en Sufragio',fotoCalle:true},
 hypothesis:{id:'H20-39',status:'modelado con frente observado y cubierta ocluida estimada',measured:false,photoreal:false,generic:false,
  observed:'Dos panoramas de enero-2026 sobre Sufragio: acceso oscuro desplazado hacia un extremo, paño blanco largo y luminaria negra. Aérea: planta casi cubierta por la fronda; azotea clara visible sólo al sur.',
  estimated:'Altura 4.2 m ±1.5 m, posición y dimensión del acceso y la luminaria por escala visual; color y profundidad de cubierta donde la fronda tapa la planta. Separación a banqueta procedente del inventario digital.',
  hypothesis:'Forma de la cubierta y límite con el paño vecino permanecen inciertos. El rótulo visible en la toma ayuda a reconocer la estación, pero no acredita propiedad ni debe trasladarse como identidad del modelo.',
  unchanged:'Planta registrada (forma nativa de la lámina, ±3 m); caras interiores sin vanos.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'39/C2-08: frente blanco observado hacia Sufragio, con acceso oscuro lateral y luminaria; cubierta y límite con el paño vecino estimados por oclusión de fronda. Sin rótulos ni propiedad inferida.'
}]};
