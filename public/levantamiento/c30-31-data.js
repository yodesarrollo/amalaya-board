// 31 / B2-02 / C30 · cuadra 8 · MODELADO CON FOTO DE CALLE SOBRE LA PLANTA REGISTRADA (10-nov-2026).
// Criterio del propietario (10-nov-2026): con foto se modela lo observado (vanos, rasgos,
// colores, altura); donde no hay foto se completa con la fábrica y se declara estimado.
//
// Foto: Street View dic-2023 desde Garmendia (evidence/c30-cierre-20261008/c30-garmendia-sur-20261008.jpg, rumbo 270):
// frente azul bajo con dos ventanas de reja decorativa naranja y puerta, mural (no se reproduce) y,
// al sur, reja con portón. Fachada, altura 3.6 m y planta de ocho vértices del paquete C30 del 8-oct.
// Aérea Esri z19: cubierta mixta, clara (#ebeadb) y oscura (vegetación o sombra), con un equipo grande
// y uno menor; el patio lateral no se rellena.
const volumenPequeno=(x,z)=>({x,z,w:.9,h:.8,d:.7,color:'#9c9b93'});  // volumen observado en la aérea, función sin verificar
const equipo=(x,z,w=1.6,d=1.4)=>({x,z,w,h:1.2,d,color:'#6f716c'});  // forma grande observada en la aérea (altura estimada)
const chevrons={color:'#d39a47'}; // Cuatro motivos anchos y diagonales más finas en cada ventana.
export const C30_31={
 id:'B2-02',height:3.6,color:'#62a8bf',roofColor:'#dddccf',uncertainty:.8,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,keepDetails:true,keepGrilles:true,
 sources:['evidence/c30-cierre-20261008/c30-garmendia-sur-20261008.jpg','recorrido/yiypNpljHNv3oHw3QCdiZA.jpg','calco/referencia.webp','ajuste-visual/C30.jpg','evidence/C30/20261110-modelado/ficha.json'],
 // Arista 3 = Garmendia (4.86 m) en el orden de la planta registrada.
 facades:[{edge:3,plain:true,bays:[
  {x:.8,w:1.06,h:1.28,b:.77,rect:true,noBars:true,frameColor:'#be823b',fillColor:'#272f2d',recess:.34,chevrons},
  {x:2.45,w:.86,h:2.22,b:.04,rect:true,noBars:true,frameColor:'#b57a32',fillColor:'#4b2539',chevrons:{...chevrons,door:true}},
  {x:4.05,w:1.10,h:1.28,b:.77,rect:true,noBars:true,frameColor:'#be823b',fillColor:'#272f2d',recess:.34,chevrons},
 ],bands:[{y:2.64,h:.105,d:.16,color:'#786a76'},{y:3.30,h:.12,d:.20,color:'#8d8081'}]}],
 roofDetails:[equipo(27.2,-43.5),volumenPequeno(32.1,-46.9)],
 fabrica:{fecha:'2026-11-10',tipologia:'observada en foto de calle',fotoCalle:true},
 hypothesis:{id:'H31-01',status:'modelado con foto de calle sobre la planta registrada',measured:false,photoreal:false,generic:false,
  observed:'Frente azul bajo en Garmendia (Street View dic-2023): dos rejas de ventana ámbar con cuatro chevrones anchos, diagonales finas y rombos en el centro. La hoja del acceso está entreabierta en P07 y lleva un rombo central sobre fondo vino. Mural y portón oscuro al sur. En la aérea, cubierta mixta clara y oscura con una forma grande y otra menor.',
  estimated:'Posición y medida de vanos (paquete C30, ±0.5 m), despiece, espesor y color de la herrería, representación simplificada de la hoja, color de la cubierta (tono claro escalado) y medidas de los equipos; las partes oscuras de la planta (vegetación o sombra) no se separan.',
  hypothesis:'Forma y posición de volúmenes de azotea observadas; función de ambos indeterminada. El patio lateral abierto visible en la aérea queda fuera de la cubierta.',
  unchanged:'Planta registrada de ocho vértices (±3 m), altura 3.6 m y fachada de Garmendia del paquete C30 del 8-oct; patio lateral sin rellenar.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'31/B2-02: frente azul bajo con dos ventanas y puerta (Street View dic-2023; el mural no se reproduce); cubierta mixta con dos formas elevadas. Medidas visuales, no métricas.'
};
