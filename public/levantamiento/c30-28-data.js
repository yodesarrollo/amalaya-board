// 28 / A2-05 / C30 · cuadra 8 · MODELADO CON FOTO DE CALLE SOBRE LA PLANTA REGISTRADA (10-nov-2026).
// Criterio del propietario (10-nov-2026): con foto se modela lo observado (vanos, rasgos,
// colores, altura); donde no hay foto se completa con la fábrica y se declara estimado.
//
// Foto: Street View dic-2023 desde Serdán (evidence/c30-cierre-20261008/c30-serdan-centro-20261008.jpg, cámara
// 29.07709,-110.9545626, rumbo 180): frente de dos niveles con planta baja de vanos amplios tras
// malla, faldón corrido y remate con letrero (no se reproduce el texto). La fachada, la altura de
// 7.2 m y la planta son las del paquete C30 del 8-oct. Aérea Esri z19 para la cubierta (mediana
// #fdfbf5) y el equipo de azotea.
const volumenPequeno=(x,z)=>({x,z,w:.9,h:.8,d:.7,color:'#9c9b93'});  // volumen observado en la aérea, función sin verificar
const chainLink={spacing:.38,width:.047,color:'#8b938c'}; // Trama abierta simplificada para la vista de calle móvil.
export const C30_28={
 id:'A2-05',height:7.2,color:'#ddd9cc',roofColor:'#e6e2d6',uncertainty:1.2,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:false,keepDetails:true,keepGrilles:true,
 sources:['evidence/c30-cierre-20261008/c30-serdan-centro-20261008.jpg','https://www.youtube.com/watch?v=R1pgtNMfx58&t=48s',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=5bnJw_LXAFKfubQ6TJ4P2A&heading=130&pitch=12&fov=90',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=gn5CxuD7jCsvgBIb_zxlLA&heading=235&pitch=12&fov=90','calco/referencia.webp','ajuste-visual/C30.jpg','evidence/C30/20261110-modelado/ficha.json'],
 // Arista 0 = Serdán (12.39 m) en el orden de la planta registrada.
 facades:[{edge:0,plain:true,bays:[
  {x:8.80,w:3.78,h:2.9,b:.08,rect:true,noBars:true,fillColor:'#343b36',recess:.48,frameColor:'#7a7b70',mullion:true,chainLink},
  {x:4.02,w:4.70,h:2.12,b:.82,rect:true,noBars:true,fillColor:'#50554d',recess:.43,frameColor:'#847f70',mullion:true,chainLink},
 ],bands:[
  {y:3.2,h:.18,d:.32,color:'#b3a992'},{y:3.87,h:.28,d:.38,color:'#c8c5b8'},
  {y:4.48,h:.19,d:.27,color:'#c4bba8'},{y:6.9,h:.18,d:.2,color:'#cfcec2'},
 ]}],
 roofDetails:[volumenPequeno(20.9,-85.7)],
 fabrica:{fecha:'2026-11-10',tipologia:'observada en foto de calle',fotoCalle:true},
 hypothesis:{id:'H28-01',status:'modelado con foto de calle sobre la planta registrada',measured:false,photoreal:false,generic:false,
  observed:'Frente de dos niveles sobre Serdán (Street View dic-2023): dos vanos tras malla romboidal abierta con bastidor y travesaño, antepecho en el vano poniente, faldones y remate con letrero. Dos estaciones independientes de enero de 2026 permiten ver el frente completo desde poniente y oriente entre la ferretería y la biblioteca: el acceso tras malla a la izquierda mirando de frente y el vano con antepecho a la derecha. El poste, el árbol y las cubiertas provisionales ocultan partes distintas de la malla en cada vista. En la aérea, cubierta blanca plana (mediana #fdfbf5) con una forma elevada cerca del centro.',
  estimated:'Ancho y alto de los vanos, separación y espesor representativo de las diagonales de malla, jambas, faldones y remate (paquete C30, cota visual; altura 7.2 m ±1.2 m); medidas del equipo de azotea.',
  hypothesis:'La forma elevada podría alojar un equipo; su función no se identifica en la aérea.',
  unchanged:'Planta registrada (±3 m), altura y fachada de Serdán del paquete C30 del 8-oct; caras laterales y posterior sin vanos (colindancias).',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'28/A2-05: frente en Serdán visible desde ambos lados (Street View dic-2023 y ene-2026), malla, antepecho y faldones; cubierta blanca con una forma elevada. Medidas visuales, no métricas.'
};
