// 32 / CH-YG-BBVA / C30 · cuadra 8 · MODELADO CON FOTO DE CALLE SOBRE SU HUELLA OSM (10-nov-2026).
// Criterio del propietario (10-nov-2026): con foto se modela lo observado (vanos, rasgos,
// colores, altura); donde no hay foto se completa con la fábrica y se declara estimado.
//
// Fotos de Serdán y Yáñez de diciembre de 2023 y panoramas independientes de Serdán de enero de 2026.
// Dos accesos distintos en el frente norte del banco, entre el estacionamiento a oriente y la esquina de Yáñez.
// Las posiciones y los tamaños se estiman sobre la huella OSM 499759374. Escalones y rampas se integran
// en el paquete común de la cuadra. La huella propia no lleva la marca de fábrica de los paramentos.
const volumenPequeno=(x,z)=>({x,z,w:.9,h:.8,d:.7,color:'#9c9b93'});
const equipo=(x,z,w=1.6,d=1.4)=>({x,z,w,h:1.2,d,color:'#6f716c'});  // equipo grande visto en la aérea (altura estimada)
// Arista norte registrada de oriente a poniente. Los números son estimaciones de fachada.
const vidrio='#4b5a60';
const acceso=(x,w,h,depth,panels)=>({
 x,w,h,b:.05,rect:true,noBars:true,walkInRecess:true,fillColor:vidrio,recess:depth,revealColor:'#c2c7c3',
 storefront:{kind:'glass',depth,panels,frame:'#a3aaa6',pierWidth:.09},
});
export const C30_32={
 id:'CH-YG-BBVA',ownerPrefix:'Huella OSM 499759374',points:[[-34.04916,-90.00264],[-75.495239,-82.424751],[-68.341316,-43.492401],[-26.895241,-51.070286]],height:6.2,color:'#e2e4df',roofColor:'#ad8774',uncertainty:1.2,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,keepDetails:true,
 sources:['evidence/c30-cierre-20261008/c30-yanez-banco-20261008.jpg','evidence/c30-cierre-20261008/c30-serdan-biblioteca-20261008.jpg',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=AtQw1JAPTFVkLJfGJX5VqQ&heading=195&pitch=2&fov=68',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=i8d4C3XtRPbQW66dqTNWiQ&heading=184&pitch=2&fov=68',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=qCLEmBqpiYU4dbM5gi76Sg&heading=180',
  'calco/referencia.webp','ajuste-visual/C30.jpg','evidence/C30/20261110-modelado/ficha.json'],
 // Aristas de la huella: 0 = Serdán (42.1 m), 1 = Yáñez (39.6 m). Los dos accesos usan la arista 0.
 facades:[
  {edge:0,plain:true,bays:[
   acceso(10.3,5.8,3.7,1.35,4),  // oriente, junto al estacionamiento
   acceso(32.3,4.9,3.6,1.15,3),  // poniente, hacia Yáñez
  ],bands:[
   {x:6.8,w:11.5,y:5.15,h:.80,d:.18,color:'#315678'},
   {x:36.7,w:9.2,y:5.15,h:.80,d:.18,color:'#315678'},
  ]},
  {edge:1,plain:true,bays:[4,9,14,19,24,29,34].map(x=>({
   x,w:3.55,h:2.88,b:.22,rect:true,noBars:true,fillColor:'#cfd2cc',recess:.35,revealColor:'#e2e4df',
  }))},
  {edge:3,plain:true,bays:[7,12,17,22,27,32].map(x=>({
   x,w:3.5,h:2.80,b:.24,rect:true,noBars:true,fillColor:'#d1d4ce',recess:.31,revealColor:'#e2e4df',
  }))},
 ],
 // Diez volúmenes sobre manchas de la aérea. Su función no es identificable.
 roofDetails:[...[-73,-71,-69,-67].map(z=>({x:-49,z,w:7.5,h:.22,d:.68,color:'#b8a695'})),equipo(-36.1,-87.5),volumenPequeno(-68.5,-82.3),volumenPequeno(-72.7,-81.5),volumenPequeno(-60.4,-80.7),volumenPequeno(-61.9,-80.3),volumenPequeno(-52.6,-72.1),volumenPequeno(-51.1,-69.9),volumenPequeno(-61.5,-56.4),equipo(-56.4,-50.3),equipo(-51.6,-49.2)],
 hypothesis:{id:'H32-01',status:'modelado con foto de calle sobre su huella OSM',measured:false,photoreal:false,generic:false,
  observed:'Banco en Serdán–Yáñez. Los panoramas de enero de 2026 muestran dos accesos retranqueados y acristalados con rótulos azules y un paño ciego entre ellos. Hacia Yáñez se ven tres peldaños oscuros y una rampa azul con pasamanos. Hacia el estacionamiento se ven otra entrada, escalones y una rampa longitudinal de pretil claro y barandal. En las dos caras laterales se distinguen paños repetidos. En la aérea, cubierta terracota con hileras claras alargadas y formas de azotea.',
  estimated:'Altura 6.2 m (cota visual ±1.2 m), posición y anchura de accesos y bandas sobre la huella, profundidad de jambas, despiece de vidrio, traza y cotas de rampas y escalones. Las fotos en perspectiva no miden pendientes. Tono de la cubierta y medidas de los volúmenes de azotea estimados.',
  hypothesis:'Las hileras claras podrían ser tragaluces; la función de las formas oscuras es indeterminada.',
  unchanged:'Huella OSM 499759374 (dueño propio) y altura exterior provisional del antecedente.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'32/CH-YG-BBVA: dos accesos acristalados y retranqueados sobre Serdán, frente central ciego, pasamanos y rampas en extremos distintos (Street View ene-2026). Ubicación y dimensiones estimadas, cubierta terracota con volúmenes estimados en la aérea. No se reproducen marcas ni anuncios.'
};

// Sección única, en el sentido de la huella OSM: los paneles laterales y la puerta mantienen su retranqueo
// en el binario ligero. Las aristas sin detalle mantienen el LOD plano.
C30_32.sections = [{
 part:'cuerpo único',
 points:C30_32.points,
 height:C30_32.height,
 color:C30_32.color,
 roofColor:C30_32.roofColor,
 facades:C30_32.facades.map(face=>({...face,clipBands:true})),
}];
