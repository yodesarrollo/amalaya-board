// 62 / A3-06 / C24 · cuadra 18 · SÚPER DEL NORTE EXPRESS SOBRE SERDÁN (10-nov-2026).
// Criterio del propietario (10-nov-2026): «más que genérico, una versión aceptable a la realidad
// según las fotos». Fotos: panorámicas del recorrido sobre Serdán (R-000 y puntos «Serdán N m»),
// reproyectadas en una elevación rectificada del paramento (evidence/C24/20261110-modelado), y la
// aérea Esri z19 (calco/referencia.webp). Sustituye la entrada aproximada del 26-oct.
//
// R2: el pórtico de Super del Norte tiene un vano retranqueado, carpintería,
// zócalo y una cartelera vertical al oriente. Las dos proyecciones del acceso
// de la elevación histórica son del mismo pórtico visto desde ángulos distintos.
// Las dimensiones y los colores son estimaciones obtenidas de las imágenes.
const muro='#cdbfa8';
const portal='#99826e',marco='#565044';
export const C24_62={block:'C24',evidence:'C24/20261110-modelado',buildings:[{
 id:'A3-06',height:7.0,color:muro,roofColor:'#f0ede1',uncertainty:1.2,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true, preserveFacadeMeshes: true,keepDetails:true,
 sources:['recorrido/Kuwk3mZuIWZ2RDonhuaV9A.jpg','recorrido/Cf-Fao4eemggYJRuetSx3w.jpg','recorrido/xKQNROLj9VMiBGpjotie5A.jpg','recorrido/tpv4y1ErCEndgDHFQBOV6w.jpg','recorrido/hLX5pkq4RdjBOs5Vqpw-Fw.jpg','recorrido/h7Ur5HsLG4Jz2V7_ePx7zQ.jpg','recorrido/dhZr59FbZyCQKcSB4CJb5w.jpg','recorrido/TgahlLYkg_dqqZBDqpEYNQ.jpg','recorrido/Qr8oDbAjuVbJnIJg-alGgQ.jpg','calco/referencia.webp','ajuste-visual/C24.jpg','evidence/C24/20261110-modelado/ficha.json'],
 // Arista 0 = frente a Serdán (x = s − 82.37).
 facades:[{edge:0,plain:true,reverseBands:true,liteLod:false,
  bays:[{x:8.2,w:3.85,h:2.65,b:.055,rect:true,noBars:true,
   fillColor:'#343d37',frameColor:marco,frameWidth:.10,recess:.76,
   revealColor:'#7c6857',storefront:{kind:'glass',depth:.76,glassHeight:2.27,panels:3,frame:marco,pierWidth:.13,pierColor:'#7c6857'}}],
  bands:[
   {y:.23,h:.42,d:.12,color:'#9b927f'},
   {x:8.2,w:5.8,y:4.55,h:4.65,d:.28,color:portal},
   {x:5.75,w:.72,y:1.35,h:2.60,d:.25,color:portal},
   {x:10.65,w:.72,y:1.35,h:2.60,d:.25,color:portal},
   {x:8.2,w:3.95,y:2.80,h:.15,d:.23,color:marco},
   {x:8.2,w:4.86,y:4.48,h:.78,d:.40,color:'#b72733'},
   {x:8.27,w:3.55,y:3.80,h:.42,d:.37,color:'#1e754b'},
   {x:11.86,w:1.85,y:3.57,h:3.25,d:.20,color:'#d1cfc1'},
   {x:11.86,w:1.62,y:3.66,h:1.17,d:.25,color:'#849079'},
   {x:11.86,w:1.59,y:2.61,h:.24,d:.25,color:'#615b51'},
   {x:8.18,w:5.90,y:6.93,h:.14,d:.25,color:'#a18b73'}
  ]}],
 fabrica:{fecha:'2026-11-10',tipologia:'observada en foto de calle',fotoCalle:true},
 hypothesis:{id:'H62-01',status:'modelado con fotos de calle sobre la planta de inventario',measured:false,photoreal:false,generic:false,
  observed:'Paño comercial beige con pórtico rectangular, dintel, jambas, carpintería acristalada, zócalo pétreo, rótulo rojo y verde y cartelera vertical. Los bolardos se ven en la banqueta, fuera de la fachada.',
  estimated:'Cotas, color y despiece de la carpintería aproximados. Altura 7.0 m del paquete del 26-oct. Color de cubierta tomado de la aérea sin altura medida.',
  unverified:'Laterales y equipo de azotea: la foto de calle no acredita aberturas ni función de equipos. El segundo acceso que sugiere la lámina rectificada se interpreta como paralaje del pórtico.',
  unchanged:'Planta de inventario (3.1 m detrás de la línea de fachada); vecinos sin cambio.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'62/A3-06, R2: pórtico con vanos y marcos, zócalo, rótulos y cartelera en la fachada a Serdán; dimensiones estimadas.'}]};
