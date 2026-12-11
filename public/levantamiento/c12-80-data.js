// M8-44 · C12 · 80/D1-04. Ala longitudinal del estacionamiento.
// La huella efectiva se toma de la escena después del ajuste visual.
export const C12_80 = {block:'C12',evidence:'79-81-20261028',buildings:[{
  id:'D1-04',keepGrilles:true,liteLod:true,preserveWalkGeometry:true,height:6.2,color:'#d9dad2',roofColor:'#d8d9d0',uncertainty:3,keepDetails:true,
  sources:['ajuste-visual/C12.jpg','evidence/D1-04/80-oeste-202601.jpg','evidence/D1-04/80-este-202312.jpg','evidence/D1-04/80-norte-202405.jpg'],
  facades:[
   {edge:0,plain:true,reverseFins:true,fins:[.12,5.50].map(x=>({x,b:.05,h:6.12,w:.20,d:.20,color:'#e4e2d9'})),bands:[{y:4.35,h:3.1,w:4.5,d:.12,color:'#387b9f'},{y:6.1,h:.16,d:.26,color:'#e3e2d6'},{y:2.6,h:.16,d:.23,color:'#c4c5b9'}],bays:[{x:2.8,w:4.3,h:2.3,b:.05,rect:true,noCrossBars:true,barColor:'#3a4142',recess:.45,revealColor:'#b8b9b0',frameColor:'#c7c8bd',frameWidth:.06,fillColor:'#444e4b'}]},
   {edge:1,plain:true,bands:[{y:3.5,h:.24,d:.18,color:'#bfbfb2'},{y:6.08,h:.2,d:.15,color:'#c7c9ba'}],bays:Array.from({length:9},(_,i)=>({x:2.4+i*3.9,w:2.8,h:1.8,b:3.85,rect:true,noBars:true,recess:.5,revealColor:'#aaa99b',frameColor:'#c8c8bd',frameWidth:.055,fillColor:i%3===0?'#46504b':'#555e53'}))},
   {edge:2,ciega:true,plain:true,bays:[]},
   {edge:3,ciega:true,plain:true,bands:[{y:.22,h:.4,d:.04,color:'#aeb0a5'},{y:2.1,h:.09,d:.13,color:'#b7b9ae'},{y:4.6,h:.09,d:.13,color:'#b7b9ae'},{y:6.12,h:.12,d:.16,color:'#cdcec3'}],bays:[]}
  ],
  fabrica:{fecha:'2026-12-09',tipologia:'exterior cotejado con tres fotografías de calle',fotoCalle:true,secciones:1},
  hypothesis:{
   id:'C12-80-M8-44', status:'cotejo del exterior y del ajuste aéreo de octubre',
   measured:false, photoreal:false, generic:false,
   observed:'Las vistas occidental de enero de 2026 y septentrional de mayo de 2024 muestran el muro ciego con juntas, el portón y el panel azul del testero. En la toma oriental de diciembre de 2023 aparecen vanos altos por encima de la barda. La aérea distingue el ala larga del estacionamiento abierto.',
   estimated:'Altura de 6.2 m, posición y tamaños de los vanos, profundidad de jambas y relieve de las bandas. Las cuatro esquinas del inventario son un ajuste sobre imagen.',
   interpretation:'Nueve vanos altos representan la continuidad del ritmo detrás del obstáculo. La planta baja oriental está oculta. El rótulo «Hotel Suites Kino» identifica la vista y no acredita propiedad.',
   unchanged:'Anclajes, portón, testeros, material y colisiones del recorrido auditado. El estacionamiento contiguo permanece abierto.',
   decision:{by:'Rey · asignación M8-44',date:'2026-12-09',text:'Conservar las firmas auditadas de 79–81 donde aplique.'}
  },
  note:'80/D1-04: ala del estacionamiento con muro occidental ciego, juntas horizontales, portón norte y panel azul; al este se observan vanos altos desde vía pública. Cuatro anclajes/altura nominal6.2m conservados. Marcos, jambas profundas y remates diferenciados; conteo y proporciones de módulos estimados, no confirmados por la toma oriental obstruida; planta baja oriental oculta conservada neutra. No se atribuye propiedad ni dirección desde el rótulo de cámara.'
}]};
