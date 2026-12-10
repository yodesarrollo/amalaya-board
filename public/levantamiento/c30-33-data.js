// 33 / CH-YG-BIB / C30 · cuadra 8 · MODELADO CON FOTO DE REFERENCIA SOBRE SU HUELLA OSM (mayo 2025 · ajuste R2).
// Criterio del propietario (10-nov-2026): con foto se modela lo observado (vanos, rasgos,
// colores, altura); donde no hay foto se completa con la fábrica y se declara estimado.
//
// Fotos: Street View dic-2023 desde Serdán (evidence/c30-cierre-20261008/c30-serdan-biblioteca-20261008.jpg) muestra la
// biblioteca en obra (estructura de concreto y acero); la referencia de 2025 (El Colegio de Sonora,
// El Imparcial) muestra la fachada terminada con vidrio, panel rojizo y elementos oscuros, interpretada
// en el paquete C30 del 8-oct (huella OSM 1533334038, altura provisional 9.6 m). Se construye sobre su
// huella OSM y no sobre una planta del paramento: sin marca `fabrica`. La aérea Esri z19 es anterior a la
// terminación: la mitad oriente de la planta se ve blanca (#fbf9f0) y la poniente oscura (obra o sombra).
// El video institucional publicado en marzo de 2026 confirma la fachada terminada desde ambos lados.
// El tono de la cubierta es aproximado y sus equipos no están identificados.
export const C30_33={
 id:'CH-YG-BIB',ownerPrefix:'Huella OSM 1533334038',points:[[9.12708,-99.045067],[-3.68388,-96.704018],[3.33396,-59.313869],[17.53488,-65.105461]],height:9.6,color:'#bbbdb5',roofColor:'#e6e2d6',uncertainty:1.5,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,keepDetails:true,
 sources:['evidence/c30-cierre-20261008/c30-serdan-biblioteca-20261008.jpg','https://www.colson.edu.mx/nota.aspx?nx=7106','https://www.youtube.com/watch?v=R1pgtNMfx58&t=42s','https://www.elimparcial.com/son/hermosillo/2025/05/27/biblioteca-gerardo-cornejo-culmina-mayo-con-actividades-culturales-y-literarias/','calco/referencia.webp','ajuste-visual/C30.jpg','evidence/C30/20261110-modelado/ficha.json'],
 // Arista 0 = Serdán (13.0 m) de la huella OSM.
 facades:[{edge:0,plain:true,reverseBands:true,bays:[
  {x:10.62,w:2.0,h:2.39,b:.04,rect:true,noBars:true,fillColor:'#21282a',recess:1.26,revealColor:'#343838'},
  ...[1.94,2.84,3.74,4.64].map(x=>({x,w:.78,h:1.36,b:2.99,rect:true,noBars:true,frameWidth:.053,frameColor:'#2f3b42',fillColor:'#465f70'})),
  ...[1.94,2.84,3.74,4.64,5.54,6.44,7.34].flatMap(x=>[5.43,6.84,8.25].map(b=>({
   x,w:.78,h:1.32,b,rect:true,noBars:true,frameWidth:.05,frameColor:'#2e3940',fillColor:'#526a7d',
  }))).filter(b=>b.b>5.43||b.x<5.0),
 ],bands:[
  {x:4.84,w:9.60,y:1.15,h:2.29,d:.10,color:'#b8b7ac'},
  {x:3.16,w:4.08,y:2.61,h:.52,d:.19,color:'#d7dddf'},
  {x:3.17,w:4.15,y:4.88,h:.77,d:.19,color:'#d7dddf'},
  {x:8.13,w:5.38,y:4.22,h:3.31,d:1.17,color:'#985944'},
  {x:11.47,w:3.04,y:2.51,h:.105,d:.90,color:'#2e3739'},
  {x:10.72,w:4.44,y:5.96,h:7.26,d:.10,color:'#253035'},
  {x:12.37,w:1.15,y:1.23,h:2.38,d:.10,color:'#253035'},
  ...Array.from({length:12},(_,i)=>({x:8.62+i*.370,w:.068,y:7.76,h:3.56,d:.20,color:'#435052'})),
  ...Array.from({length:6},(_,i)=>({x:11.89+i*.180,w:.067,y:3.75,h:7.38,d:.215,color:'#435052'})),
 ]}],
 hypothesis:{id:'H33-01',status:'modelado con foto de referencia sobre su huella OSM',measured:false,photoreal:false,generic:false,
  observed:'Biblioteca en Serdán: en Street View dic-2023 en obra; en la foto editorial de mayo de 2025 (Serdán 127), paño bajo ciego, acceso oscuro a derecha con marquesina, modulación de vidrio a izquierda, panel ocre volado y aletas oscuras a derecha. Dos oblicuas del video de El Colegio de Sonora publicado el 25-mar-2026 (00:42 y 00:48) confirman el paño bajo, el acceso, el vuelo del panel y el remate oscuro. La ortofoto de enero de 2024 muestra blanca la mitad oriente de la planta y oscura la poniente.',
  estimated:'Altura 9.6 m provisional (tres niveles, ±1.5 m), cotas de los vidrios, vuelo del panel, aletas y retranqueo de entrada, color de la cubierta terminada; sin equipos individualizados. En 00:38 del video aparece una vista aérea oblicua sin escala ni identificación funcional.',
  hypothesis:'La composición material exacta de la pantalla oscura y la distribución de equipos de cubierta quedan por confirmar.',
  unchanged:'Huella OSM 1533334038 y altura exterior provisional del antecedente.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'33/CH-YG-BIB: biblioteca terminada interpretada de la referencia de 2025 (vidrio, panel rojizo y aletas oscuras) sobre su huella OSM; la aérea es de la obra. Sin dimensiones medidas.'
};

// Sección única, en el sentido de la huella OSM: los vidrios y el fondo de la entrada mantienen su profundidad
// en el binario ligero. Las aristas sin detalle mantienen el LOD plano.
C30_33.sections = [{
 part:'cuerpo único',
 points:C30_33.points,
 height:C30_33.height,
 color:C30_33.color,
 roofColor:C30_33.roofColor,
 facades:C30_33.facades.map(face=>({...face,clipBands:true})),
}];
