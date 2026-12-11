// M8-45 R2 · 82/C1-12; identificador histórico 81. Detalle norte de la foto de diciembre de 2023.
const q=[[-132.987,80.28],[-118.908,76.899],[-114.476,94.062],[-130.119,97.182]],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),at=(u,v)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v),rect=(v0,v1)=>[at(0,v0),at(0,v1),at(1,v1),at(1,v0)];
export const C06_82 = {block:'C06',evidence:'79-81-20261028',buildings:[{
  id:'C1-12',height:3.6,color:'#bdbeb5',roofColor:'#a6aaa6',uncertainty:3,keepDetails:true,keepGrillesOverview:true,facades:[],
  ticketNumber:82, boardNumber:81,
  walkEntry:{id:'C1-12',name:'Patio occidental · frente sur',lat:29.0751575,lon:-110.9559716,headingDegrees:0,captureDate:'diciembre de 2023'},
  hypothesis:{observed:'Patio de acceso sur, cubierta metálica, cerco romboidal y, al norte, ventana de dos paños, caja adosada y conducto.',estimated:'Cuerpo norte de 3.3 m, cubierta de 3.6 m, separación de apoyos y dimensiones de los detalles del norte.',unconfirmed:'La función de la caja y la configuración de las partes ocultas bajo la cubierta.',measured:false},
  sources:['ajuste-visual/C06.jpg','evidence/C1-12/81-oeste-202503.jpg','evidence/C1-12/81-sur-202312.jpg','evidence/C1-12/81-norte-202312.jpg'],
  sections:[
   {part:'81-cuerpo-callejon',points:rect(0,.28),height:3.3,color:'#bcbdb4',roofColor:'#a6aaa6',facades:[{
    edge:3,plain:true,
    bays:[
     {x:2.8,w:1.5,h:2.65,b:.05,rect:true,noBars:true,fillColor:'#404e58',frameColor:'#4c565b'},
     {x:6.2,w:1.05,h:.55,b:1.8,rect:true,frameColor:'#3c4549',
      mullion:{w:.09,d:.19,z:-.03,color:'#596367',feature:'C1-12/Parteluz norte'}},
    ],
    bands:[
     {y:3.22,h:.16,d:.17,color:'#555e60'},
     {x:10.2,y:1.49,w:.51,h:.54,d:.21,color:'#353b40',feature:'C1-12/Caja adosada norte'},
     {x:10.2,y:2.48,w:.075,h:1.47,d:.08,color:'#565d60',feature:'C1-12/Conducto norte'},
     {x:10.2,y:.64,w:.075,h:1.20,d:.08,color:'#565d60',feature:'C1-12/Conducto norte'},
    ],
   }]},
   {part:'81-cubierta-estacionamiento',points:rect(.28,.60),height:3.6,color:'#a4aaa4',roofColor:'#a4aaa4',openCanopy:true,detailedSteel:true,facades:[]}
  ],
  yardSurface:{points:rect(.28,1),color:'#b0aa99'},
  fences:[{a:at(0,.28),b:at(0,1),height:2.3,diamond:true},{a:at(0,1),b:at(.25,1),height:2.3,diamond:true},{a:at(.72,1),b:at(1,1),height:2.3,diamond:true}],
  note:'81/C1-12: se retira la caja sólida de6.2m; cuerpo bajo norte, cubierta metálica sobre apoyos y patio de estacionamiento con acceso sur observado. Fracciones internas y alturas3.3/3.6m estimadas, contorno registral conservado. Cerco romboidal con marcos, cerchas de dos cordones y diagonales, correas y nervaduras de lámina; sin autos ni concertina; no es validación de accesibilidad o uso público. Ventana con parteluz, caja adosada y conducto al norte según la foto de diciembre de 2023. Sus dimensiones son estimadas y la función de la caja queda por confirmar. Cubierta y fachadas con fuentes de 2023 y 2025. Fecha de la aérea desconocida.'
 }]};
