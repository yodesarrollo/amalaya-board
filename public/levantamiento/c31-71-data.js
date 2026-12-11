// SER-SANT: la crujía porticada mira a Serdán, con el estacionamiento fuera de la huella.
const concrete = '#e7e2d6';
const glazing = '#425354';
const portal = x => ({x,w:5.0,h:3.6,b:0.18,rect:true,noBars:true,
  frameColor:concrete,fillColor:glazing,storefront:{kind:'glass',depth:1.55,panels:3,pierWidth:0.27}});
const clerestory = x => ({x,w:5.0,h:0.94,b:4.47,rect:true,noBars:true,fillColor:'#48504b',frameColor:'#d6d5cb'});
const pier = x => ({x,w:0.40,y:2.27,h:4.42,d:0.34,color:concrete});
const bays = [5.5,13,20.5,28,35].flatMap(x=>[portal(x),clerestory(x)]);

export const C31_71 = {block:'C31',evidence:'M8-40-R2/71-esquina-serdan-yanez',buildings:[{
  id:'SER-SANT',height:6.2,uncertainty:3,color:concrete,roofColor:'#e5e1d7',liteLod:true,keepDetails:false,
  sources:['levantamiento/evidence/SER-SANT/20261006-01-cierre.json',
    'Street View ZqkiYv5Wim4CeQfZl57caQ y 1cLfSvu8Ppmo1u0-_TjagA, diciembre 2023; OSM 499759073'],
  facades:[{edge:3,plain:true,reverseBands:true,bays,
    bands:[{y:4.26,h:0.23,d:0.54,color:'#e0ddd0'},{y:5.87,h:0.24,d:0.35,color:concrete},
      {x:3.9,w:6.9,y:3.68,h:0.31,d:0.24,color:'#a6413b'},
      ...[1.8,9.4,16.7,24.2,31.7,38.1].map(pier)]}],
  fences:[{a:[-57.5,-106.1],b:[-58.25,-108.55],height:0.9,depth:0.085,
    plinth:{height:0.04,depth:0.10,color:'#c0bdb2'},
    verticalBars:{spacing:0.48,width:0.065,rail:0.07,color:'#858680'}}],
  hypothesis:{observed:'Pórtico blanco, alero horizontal, banda alta acristalada oscura, franja roja parcial y tramo de pasamanos cerca del acceso. Árboles ocultan parte de la planta baja.',
    estimated:'Cantidad y separación de columnas, profundidad de 1.55 m, módulos de vidrio y altura de 6.2 m. Porche representado en el modelo, acceso transitable a confirmar por Sol.',measured:false},
  note:'Huella corregida de OSM 499759073 y estacionamiento abierto. La fachada es una aproximación con foto de Serdán/Yáñez.'},
]};
