// 6 / C1-11 / C07 · cinco cuerpos alrededor del patio de la cuadra 2.
// R-001 P01 y P02, orientados con el norte y la nivelación del visor: la esquina
// suroeste del cruce Obregón–Yáñez (noreste de C07) es la fachada salmón de faja
// clara con vanos altos acristalados y enrejados. Las fotos no tienen fecha verificada.
// El encuentro se reconoce desde ambos puntos. La orientación por sí sola no mide
// las fachadas. La nota W01 documenta dos niveles en la esquina de Pino Suárez.
// Fuera de lo visible, se conserva la planta y se estima la fachada por tipología.
// La aérea Esri sostiene las cinco cubiertas y el patio. Las alturas históricas y
// las posiciones de equipos sobre cubierta siguen siendo aproximaciones.
import {tinaco,ventila} from './fabrica-fachadas.js?v=3b7f2a768403';
const salmon='#dca690',crema='#eadfc8',blanco='#ebe6d9',vidrio='#2d3336';
const remate=h=>({y:+(h-.12).toFixed(2),h:.24,d:.2,color:crema});
const zoclo={y:.3,h:.6,d:.035,color:'#c48f78'};
// Franja continua por encima de las ventanas, claramente visible al doblar la esquina.
const faja={y:3.55,h:.25,d:.10,color:crema};
const rejaAlta=(x,w=1.12)=>({x,w,h:2.48,b:.41,rect:true,frontBars:true,frameColor:'#d0ba9e',frameWidth:.06,fillColor:'#837e71'});
// Remate segmental bajo visible en P01/P02. Cuatro franjas estrechas siguen el
// perfil de un segmento circular sobre el vano rectangular enrejado. Los 0.15 m
// de flecha se estiman de la foto; la fábrica sólo recorta rectángulo o medio punto.
const ventanasYanezNorte=[1.60,4.00,6.70,9.40,11.90],ventanasYanezSur=[.95,3.2,6.85,9.7];
const cabezalRebajado=x=>{
 const ancho=1.12,flecha=.15,radio=(ancho*ancho/4+flecha*flecha)/(2*flecha);
 return Array.from({length:4},(_,i)=>{
  const dy=(i+.5)*flecha/4;
  const w=2*Math.sqrt(radio*radio-(radio-flecha+dy)**2);
  return {x,y:2.90+dy,w,h:flecha/4+.001,d:.17,color:'#746b5e'};
 });
};
const acceso=(x,w,h=2.85)=>({x,w,h,b:.06,rect:true,frontBars:true,frameColor:'#c9b197',frameWidth:.07,fillColor:vidrio});
const ventana=x=>({x,w:1.1,h:1.6,b:4.9,rect:true,noBars:true,frameColor:crema,frameWidth:.08,fillColor:vidrio});
const seccion=(part,points,height,color,roofColor,facades=[],roofDetails=[])=>({part,points,height,color,roofColor,parapet:true,parapetColor:crema,facades,roofDetails});
// Patio central visto en la aérea (vegetación o sombra; mediana #414638): queda abierto.
const patio=[[-129.6,48.2],[-119.6,47.8],[-119.6,55.4],[-129.6,55.6]];
export const C07_06={block:'C07',evidence:'C07/20261110-modelado',buildings:[{
 id:'C1-11',height:5.0,color:salmon,roofColor:'#e6e2d6',uncertainty:.5,parapet:true,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,normalizeSections:true,facades:[],
 sources:['recorrido/G5UapkZfu_gIeRoydqjPBw.jpg','recorrido/XLuGJnj_XmtAuKd4eXeTDw.jpg','ajuste-visual/C07.jpg','calco/referencia.webp','evidence/C1-11/20261006-01-cierre.json','evidence/paramento-20261007/revision.json','evidence/C07/20261110-modelado/ficha.json'],
 // Aristas en el orden de cada sección tal como está escrita (normalizeSections); las de
 // calle salen de frentes-calle-lib.mjs contra la banqueta de C07.
 sections:[
  // Esquina con Pino Suárez: dos niveles según la nota W01; los vanos quedan estimados.
  seccion('6-noroeste',[[-129.8,37.3],[-122.8,36.8],[-122.8,47.6],[-129.8,48.0]],8.5,salmon,'#e6e2d6',
   [{edge:0,plain:true,bays:[1.2,3.5,5.8].flatMap(x=>[rejaAlta(x),ventana(x)]),bands:[remate(8.5),faja,zoclo]},
    {edge:3,tipo:'casa',sinPuerta:true}],
   [ventila(-127.3,41.4,1.4,.8)]),
  // Centro de Obregón, oblicuo y parcialmente oculto; paños y vanos estimados por continuidad.
  seccion('6-norte',[[-122.8,36.4],[-115.2,35.8],[-115.2,47.6],[-122.8,47.6]],5.0,salmon,'#d8dcd1',
   [{edge:0,plain:true,bays:[acceso(1.55,1.25),rejaAlta(4.0),rejaAlta(6.30)],bands:[remate(5.0),faja,zoclo]}],
   [ventila(-120.3,40.2,1.2,.9),ventila(-118.4,44.4,1.2,.9)]),
  // En la esquina se ven la franja que gira y los vanos del frente de Yáñez.
  // Las posiciones y el detalle del frente oblicuo sobre Obregón se estiman.
  seccion('6-noreste',[[-115.2,35.8],[-99.4,33.9],[-99.76,48.0],[-115.2,48.0]],5.0,salmon,'#e6e2d6',
   [{edge:0,plain:true,bays:[acceso(1.55,1.45),rejaAlta(4.55),acceso(7.4,1.7),rejaAlta(10.10),acceso(13.26,1.75)],
     bands:[remate(5.0),faja,zoclo]},
    {edge:1,plain:true,bays:ventanasYanezNorte.map(x=>rejaAlta(x)),reverseBands:true,bands:[remate(5.0),faja,zoclo,...ventanasYanezNorte.flatMap(cabezalRebajado)]}],
   [{x:-110.1,z:45.6,w:7.8,h:.3,d:4.0,color:'#8b9988'},ventila(-107.5,40.1,1.4,1.0),ventila(-100.7,39.9,1.0,.7)]),
  // La serie de Yáñez continúa al sur. Las bandas de color se limitan a esa fachada; la cara sur es tipológica.
  seccion('6-sureste',[[-115.2,48.0],[-99.76,48.0],[-100.2,60.2],[-117.2,66.9],[-123.1,55.6],[-119.4,55.6],[-119.4,48.0]],5.0,blanco,'#e6e2d6',
   [{edge:1,plain:true,bays:ventanasYanezSur.map(x=>rejaAlta(x)),reverseBands:true,bands:[
      {y:.20,h:.40,d:.025,color:salmon},{y:1.65,h:2.48,d:.025,color:salmon},{y:3.95,h:2.08,d:.025,color:salmon},
      remate(5.0),faja,zoclo,...ventanasYanezSur.flatMap(cabezalRebajado)]},
    {edge:2,tipo:'muro'}],
   [ventila(-116.8,55.7,.8,1.4),ventila(-112.8,58.6,1.4,.9),ventila(-110.5,53.0,.7,1.3),tinaco(-106.5,54.6),tinaco(-104.4,55.4),ventila(-103.3,56.6,1.0,.6)]),
  // Cuerpo suroeste, sin foto: casa de un nivel hacia la calle sur y hacia el jardín.
  seccion('6-suroeste',[[-130.9,55.8],[-123.1,55.6],[-117.2,66.9],[-127.3,70.1]],5.0,blanco,'#e6e2d6',
   [{edge:2,tipo:'casa',puertas:['centro']},{edge:3,tipo:'casa',sinPuerta:true}])
 ],
 yardSurface:{points:patio,color:'#414638'},
 fabrica:{fecha:'2026-11-10',tipologia:'casa',fotoCalle:true,secciones:5},
 hypothesis:{id:'H6-01',status:'modelado con foto de calle, aérea y formas estimadas',measured:false,photoreal:false,generic:false,
  observed:'Panoramas R-001/P01 y P02, orientados al suroeste del cruce: frente este de C07 en tono salmón y claro, faja horizontal que dobla la esquina, serie de vanos altos con vidrio, rejas y cabezal de arco rebajado sobre Yáñez y accesos en el frente oblicuo de Obregón. La aérea muestra cinco cuerpos, cubiertas y patio abierto. W01 registra dos niveles hacia Pino Suárez.',
  estimated:'Las posiciones y proporciones de los vanos, rejas, marcos y bandas son estimaciones visuales. La flecha del cabezal segmental se aproxima con franjas sobre el hueco, sin medición física. El contorno y las cinco cubiertas conservan el ajuste de la aérea; altura de 5.0 m aproximada y de 8.5 m al noroeste según la nota W01. Tramos ocultos de Obregón, fachadas sur y poniente y aberturas altas por tipología. La cámara no acredita medidas físicas, el interior ni rótulos legibles.',
  unchanged:'Planta de inventario conservada como registro; registro individual de C1-11; vecinos sin cambio.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Con al menos una foto, modelar el edificio con formas estimadas: lo observado donde se vio y su tipología por continuidad en el resto; más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'6/C1-11: esquina suroeste del cruce Obregón–Yáñez, en el noreste de la cuadra 02/C07. Los dos panoramas documentan el muro con banda clara y vanos altos. La ficha y el recorte de noviembre son antecedentes; la atribución de los cinco paños queda sustituida por las dos vistas orientadas. Se conservan los cinco cuerpos y el patio.'}]};
