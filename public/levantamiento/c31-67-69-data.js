// Fachadas tipológicas en Serdán y frente parcialmente atribuible en Garmendia.
const plaster = '#dedbd0';
const burgundy = '#904a46';
const louver = (x, w) => ({x, w, h: 2.54, b: 0.09, rect: true, noBars: true,
  fillColor: '#777b76', frameColor: '#c3bfb3', storefront: {kind: 'shutter', depth: 0.19}});
const canopy = (x, w) => ({x, w, y: 2.97, h: 0.16, d: 0.64, color: '#88857b'});
const streetTrim = [{y:3.30,h:0.23,d:0.16,color:'#beb9ad'}, {y:6.08,h:0.14,d:0.14,color:'#cfcbc0'}];
const streetFace = (edge, centers) => ({edge, plain:true, reverseBands:true,
  bays:centers.map((x,i)=>louver(x,3+i*0.12)), bands:[...streetTrim,...centers.map(x=>canopy(x,4.0))]});

export const C31_67_69 = {block:'C31',evidence:'M8-40-R2/67-69-continuidad',buildings:[
  {id:'A2-02',height:6.2,uncertainty:3,color:plaster,roofColor:'#e2ded3',keepDetails:false,liteLod:true,
    sources:['levantamiento/evidence/A2-02/20261006-01-cierre.json','recorrido/2MNg6Xk9_yV3lqEALqRg4Q.jpg',
      'recorrido/Kuwk3mZuIWZ2RDonhuaV9A.jpg','Street View exLMjQzk01G8y-cfp17Xbw y JvxmhVlSwGsc_l41xIPcQA, diciembre 2023'],
    facades:[{...streetFace(2,[6,12,19,27]),bands:[...streetFace(2,[6,12,19,27]).bands,
      {y:0.25,h:0.32,d:0.14,color:'#aa9d8c'},
      {x:20.0,w:12.5,y:3.74,h:0.27,d:0.31,color:'#9b443c'},
      ...[4.4,9.1,13.8,18.5,23.2,27.9,32.6].map(x=>({x,w:0.095,y:4.65,h:1.9,d:0.12,color:'#c0b7a8'})),
      ...[4.0,4.65,5.30].map(y=>({x:18.5,w:28.3,y,h:0.095,d:0.12,color:'#c0b7a8'}))]}],
    hypothesis:{observed:'Cubierta clara oblicua y paso lateral. El panorama de diciembre de 2023 muestra retícula alta, marquesinas, cortinas metálicas, franja roja y zócalo pétreo.',
      estimated:'Vanos, número, proporción, materiales y altura. Se conservan masa y paso lateral.',measured:false},
    note:'Frente cotejado desde Serdán. Tamaños, ritmos ocultos y cantidad total de módulos interpretados.'},
  {id:'A2-03',height:6.2,uncertainty:3,color:'#c9c5bb',roofColor:'#c8bda9',keepDetails:false,liteLod:true,
    sources:['levantamiento/evidence/A2-03/20261006-01-cierre.json','recorrido/2MNg6Xk9_yV3lqEALqRg4Q.jpg',
      'recorrido/0c9XB0mGl_CMcjUub6TyIA.jpg','Street View 4mBuuOlk5H2iTI0wntImOQ, diciembre 2023'],
    facades:[{...streetFace(4,[3.3,9.5,16.3]),bands:[...streetFace(4,[3.3,9.5,16.3]).bands,
      {y:0.27,h:0.35,d:0.14,color:'#9e9485'}]}],
    hypothesis:{observed:'Cubierta central y separación oriental. La toma reorientada de Serdán muestra cortinas, toldos y machones. Fondo de lote parcialmente oculto.',
      estimated:'Vanos y marquesinas tipológicos, con cotas estimadas. Se conserva planta y espacio separado.',measured:false},
    note:'Frente aproximado. Paño posterior oculto en parte por el estacionamiento en R-003 P01.'},
  {id:'A2-04',height:6.2,uncertainty:3,color:plaster,roofColor:'#cdbbb1',keepDetails:false,keepGrilles:false,liteLod:true,
    sources:['levantamiento/evidence/A2-04/20261006-01-cierre.json','recorrido/0c9XB0mGl_CMcjUub6TyIA.jpg',
      'recorrido/jq7F20HIPyBLBgfSjH6baQ.jpg','recorrido/ev61pl7bibNDOn39INM-4Q.jpg'],
    facades:[{edge:5,plain:true,reverseBands:true,
      bays:[louver(10.5,3.2),{x:15.1,w:2.05,h:2.48,b:0.10,rect:true,frontBars:true,
        fillColor:'#515b56',frameColor:'#beb9ad'},louver(19.3,2.8)],
      bands:[{x:14.3,w:16.6,y:3.54,h:0.72,d:0.24,color:burgundy},
        {x:14.3,w:16.6,y:4.38,h:0.09,d:0.18,color:'#dddcd3'},
        {x:14.3,w:16.6,y:5.06,h:0.09,d:0.18,color:'#dddcd3'},
        ...Array.from({length:27},(_,i)=>({x:6.35+i*0.61,w:0.075,y:4.72,h:0.70,d:0.12,color:'#dddcd3'})),
        {x:26.1,w:4.4,y:5.91,h:0.24,d:0.13,color:'#e6e2d6'},
        {x:23.9,w:0.75,y:5.65,h:0.30,d:0.13,color:'#d3d0c8'}]}],
    hypothesis:{observed:'Cubierta en L y vacío interior. Paño claro y transición a franja roja con barandal visibles en el contexto de Garmendia.',
      estimated:'Atribución de la franja roja y del barandal al tramo de 69, posiciones y número de vanos, separación de barrotes y cota de 6.2 m.',measured:false},
    note:'Atribución parcialmente respaldada en R-003 P01/P02; el estacionamiento oculta parte de la planta baja.'},
]};
