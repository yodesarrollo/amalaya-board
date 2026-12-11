// 63 / A3-07 / C24 · cuadra 18 · LOCAL BANCARIO EN LA ESQUINA SERDÁN / ABASOLO (10-nov-2026).
// Criterio del propietario (10-nov-2026): «más que genérico, una versión aceptable a la realidad
// según las fotos». Fotos: panorámicas del recorrido sobre Serdán (R-000 y puntos «Serdán N m»),
// reproyectadas en una elevación rectificada del paramento (evidence/C24/20261110-modelado), y la
// aérea Esri z19 (calco/referencia.webp). Sustituye la entrada aproximada del 26-oct.
//
// R2 (R-000 punto 6 y «Serdán 94 m»): modela el faldón volado, dos grupos
// acristalados, pilares y zócalo distinguibles en Serdán. En Abasolo queda
// la tipología de R1 como hipótesis de una cara sin fotografía atribuible.
// Altura 7.0 m por lectura visual; el inventario histórico decía 6.2 m.
const muro='#d8cdb8';
const marco='#e9e5d8';
const vidrio=(x,w,b,h,fillColor,mullion=false)=>({x,w,b,h,rect:true,noBars:true,fillColor,
 frameColor:marco,frameWidth:.085,mullion,recess:.45,revealColor:'#d4cdbf'});

// Letras en relieve leídas en Qr8oDb. Los trazos se aproximan mediante
// segmentos rectangulares sin pegar una textura ni recrear el logotipo.
const nombre=[
 ['10000','10000','11110','10001','10001','10001','11110'],
 ['00000','00000','01110','10001','11111','10000','01111'],
 ['00000','00000','11110','10001','10001','10001','10001'],
 ['00000','00000','01110','00001','01111','10001','01111'],
 ['00000','00000','11010','10101','10101','10101','10101'],
 ['00010','00100','01110','10001','11111','10000','01111'],
 ['00000','00000','01111','10000','10000','10000','01111']
];
const relieve=[];
const letraAncho=.085,letraAlto=.073,centroRotulo=3.75;
for(const [letra,filas] of nombre.entries())for(const [fila,trazos] of filas.entries()){
 for(const tramo of trazos.matchAll(/1+/g)){
  const columna=letra*6+tramo.index+tramo[0].length/2;
  relieve.push({x:centroRotulo+(20.5-columna)*letraAncho,w:tramo[0].length*letraAncho,
   y:3.65+(3-fila)*letraAlto,h:letraAlto,d:.92,color:'#efebdf'});
 }
}
export const C24_63={block:'C24',evidence:'C24/20261110-modelado',buildings:[{
 id:'A3-07',height:7.0,color:muro,roofColor:'#f5f2e7',uncertainty:1.4,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true, preserveFacadeMeshes: true,keepDetails:true,
 sources:['recorrido/Qr8oDbAjuVbJnIJg-alGgQ.jpg','recorrido/TgahlLYkg_dqqZBDqpEYNQ.jpg','calco/referencia.webp','ajuste-visual/C24.jpg','evidence/C24/20261110-modelado/ficha.json'],
 // Aristas de la planta de inventario: 0 Serdán (x = s − 105.17), 1 Abasolo.
 facades:[{edge:0,plain:true,reverseBands:true,
  bays:[vidrio(2.20,1.18,.16,2.35,'#303f3f'),vidrio(3.75,1.60,.045,2.51,'#374241',true),
   vidrio(5.48,1.54,.12,2.42,'#3f4d49'),vidrio(7.10,.81,.34,1.87,'#303f3f'),
   vidrio(8.73,1.45,.045,2.51,'#374241',true),vidrio(10.55,1.18,.30,1.95,'#3f4d49')],
  bands:[
   {y:.23,h:.42,d:.13,color:'#a39884'},
   {x:6,w:11.77,y:4.04,h:2.54,d:.79,color:'#c5bdb0'},
   {x:6,w:11.77,y:2.76,h:.12,d:.84,color:'#bab2a4'},
   {x:6.31,w:.31,y:1.44,h:2.61,d:.26,color:'#d9d1c4'},
   {x:7.84,w:.34,y:1.42,h:2.57,d:.24,color:'#d9d1c4'},
   {x:9.83,w:2.10,y:3.71,h:.5,d:.85,color:'#82777a'},
   ...relieve
  ]},
  {edge:1,tipo:'comercio',evidenceLevel:'hipótesis sin foto atribuible'}],
 fabrica:{fecha:'2026-11-10',tipologia:'observada en foto de calle; comercio en Abasolo',fotoCalle:true},
 hypothesis:{id:'H63-01',status:'modelado con foto de calle y fábrica en la cara sin foto',measured:false,photoreal:false,generic:false,
  observed:'En Serdán se distinguen dos grupos de puertas y escaparates, el faldón volado continuo, zócalo pétreo, pilares y letras blancas de benaméc junto a otro rótulo.',
  estimated:'Altura 7.0 m por la foto (inventario 6.2 m), modulación, retranqueo, volado y cotas aproximadas. Color de cubierta tomado de la aérea, sin altura medida.',
  unverified:'Arista 1 de Abasolo ocluida, distante o escorzada en las tomas revisadas; los vanos de la tipología «comercio» son hipótesis. Función de equipos de azotea sin identificar.',
  unchanged:'Planta de inventario (4.7 m detrás de la línea de Serdán); vecinos sin cambio.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'63/A3-07, R2: faldón y accesos de Serdán modelados con fotos; Abasolo conserva tipología sin atribución fotográfica.'}]};
