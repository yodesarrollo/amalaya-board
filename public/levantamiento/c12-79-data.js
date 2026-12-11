// M8-44 · C12 · 79/D1-03. Llantera de la glorieta.
// La huella efectiva se toma de la escena después del ajuste visual.
 const blue='#3b6297',cream='#dedfd7',steel='#b5bdb7';
 const glazing=x=>[.72,1.52,2.32,3.12].map((b,row)=>({x,w:1.73,h:.72,b,rect:true,noBars:true,frameWidth:.045,frameColor:steel,fillColor:['#526e70','#46666c','#607f82','#789393'][row]}));
 // Retira el casco opaco dos pasos de la rejilla de 5 cm sólo en la exportación ligera.
 const liteWallSetback=.10;
 const bands=[{y:4.4,h:.16,d:.16,color:'#9a9f94'},{y:4.85,h:.18,d:.16,color:'#9a9f94'},{y:5.6,h:1.05,d:.08,color:blue}];
export const C12_79 = {block:'C12',evidence:'79-81-20261028',buildings:[{
  id:'D1-03',keepGrilles:true,liteLod:true,preserveWalkGeometry:true,roundCorners:{0:2.8,1:3.0,2:1.1},height:6.2,color:cream,roofColor:'#ddd9ca',uncertainty:3,keepDetails:true,
  sources:['ajuste-visual/C12.jpg','evidence/D1-03/79-norte-202503.jpg','evidence/D1-03/79-oeste-202503.jpg','evidence/D1-03/79-este-202503.jpg'],
  facades:[
   {edge:0,plain:true,liteWallSetback,bands,bays:[...glazing(13.4),...glazing(15.3),...glazing(17.2),...glazing(19.1),{x:11.5,w:1.05,h:2.8,b:.05,rect:true,noBars:true,door:true,fillColor:'#4b676d',frameColor:steel}]},
   {edge:1,plain:true,liteWallSetback,bands:[...bands.filter(b=>b.y<5),{y:5.6,h:1.05,d:.08,color:'#d6bd59'}],bays:[...glazing(1.15),...glazing(3.1),...glazing(5.1)]},
   {edge:2,plain:true,bays:[{x:6.8,w:10.2,h:2.9,b:.7,rect:true,noCrossBars:true,barColor:blue,recess:.65,revealColor:'#b8bcb3',fillColor:'#343e40'}]},
   {edge:3,ciega:true,plain:true,bays:[]},{edge:4,ciega:true,plain:true,bays:[]},{edge:5,ciega:true,plain:true,bands,bays:[]}
  ],
  fabrica:{fecha:'2026-12-09',tipologia:'exterior cotejado con tres fotografías de calle',fotoCalle:true,secciones:1},
  hypothesis:{
   id:'C12-79-M8-44', status:'cotejo del exterior y del ajuste aéreo de octubre',
   measured:false, photoreal:false, generic:false,
   observed:'Fotos de marzo de 2025. El vidrio y sus montantes recorren la esquina curva. El frente tiene bandas horizontales azules y amarillas, puerta vidriada y reja azul en un vano profundo al este. La aérea distingue la cubierta clara de la sombra sobre el pavimento.',
   estimated:'Altura nominal de 6.2 m, radios, proporciones del vidrio, conteo de paños, posición de barrotes y profundidad de jambas. El anillo ajustado sigue seis anclajes del calco sobre imagen, sin deslinde de campo.',
   interpretation:'La llantera se identifica por el frente y la rotulación de las fotos. El interior y la función de posibles objetos de azotea carecen de verificación.',
   unchanged:'Contorno efectivo del ajuste visual, redondeo hacia dentro, materiales, vanos y colisiones del recorrido auditado.',
   decision:{by:'Rey · asignación M8-44',date:'2026-12-09',text:'Conservar las firmas auditadas de 79–81 donde aplique.'}
  },
  note:'79/D1-03: llantera observada, esquina acristalada con perfilería, franjas azul/amarilla, lateral oriental enrejado y muro blanco. Se conservan seis anclajes de referencia y altura nominal6.2m; esquinas visuales redondeadas hacia dentro de la envolvente, con ventanería en cuatro franjas. Curvatura estimada, no medida. Sin inventar interiores ni publicidad textual.'
}]};
