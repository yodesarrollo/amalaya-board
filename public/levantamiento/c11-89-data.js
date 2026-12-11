// M8-47 R2 · 89/D1-12 · C11. La toma del 11 Bavispe (dic. 2023) mira al norte.
// La pose se ancla a la arista 5 efectiva, a 18.92 m de la esquina suroeste.
// Las cotas de fachada son estimaciones visuales sobre ese paño.
const yellow='#d6b04e',cream='#e9ddb4',niche='#b5933f',dark='#2d3336',iron='#262626';

const nicho=(x,b,w,fillColor=niche)=>({x,w,h:w,b,rect:true,noBars:true,recess:.19,fillColor});
const modulo=(x,nichos=[],barProjection)=>[
 {x,w:1.15,h:1.55,b:.95,rect:true,frontBars:true,barProjection,barColor:iron,frameColor:cream,frameWidth:.08,fillColor:dark},
 {x,w:.95,h:.85,b:3.75,rect:true,barColor:iron,fillColor:dark},
 ...nichos.map(d=>({...nicho(x+d,3.95,.4),recess:.12}))
];
const remate={y:6.03,h:.22,d:.16,color:cream};
const serie=(inicio,paso,n)=>Array.from({length:n},(_,i)=>+(inicio+i*paso).toFixed(3));

export const OBSERVADO_89={edge:5,x:18.92,ancho:7.1,pano:'wCAjZTaNz6Qt4POhDordqw',fecha:'2023-12'};
const xFoto=OBSERVADO_89.x;
const observado=[
 {x:xFoto,w:.91,h:1.14,b:.79,rect:true,frontBars:true,fillColor:'#3e4240',
  cage:{width:1.48,bottom:.08,top:2.11,depth:.24,barCount:21,railLevels:[.10,.82,1.46,2.11],
   color:'#1a1d1c',frame:{width:1.77,top:2.42,thickness:.17,color:'#685951'},
   plinth:{height:.08,depth:.28,color:'#79716a'}}},
 {x:xFoto,w:1.00,h:1.08,b:2.81,rect:true,recess:.20,fillColor:'#696c65',
  horizontalGrille:{rows:8,color:'#272923'}},
 nicho(xFoto-3.00,1.51,.34),
 nicho(xFoto+3.39,1.50,.31),
 nicho(xFoto+3.35,3.86,.14,'#77776c')
];
// Los módulos fuera de la foto siguen estimados. Los nichos del módulo contiguo
// quedan fuera del encuadre. Uno del módulo oriental pasa al orificio alto visto.
const sur=serie(xFoto-3*4.4,4.4,10).flatMap((x,i)=>{
 if(i===0)return modulo(x,[-1.45,1.45,2.05]);
 if(i===2)return modulo(13.25,[-.95]);
 if(i===3)return observado;
 if(i===4)return modulo(25.30,[1.45]);
 return modulo(x,[-1.45,1.45]);
});
const poniente=serie(3.854,5,7),norteOeste=serie(3.337,4.6,5),norteEste=serie(3.162,4.6,4);

// Anillos en X/Z del modelo. Se conserva el patio mayor. El menor sigue los
// quiebres de la abertura entre la cubierta gris y la pieza clara al oriente.
// Ver docs/C11-MODELADO.md para las anclas y el recorte Esri/Vantor.
const patios=[
 [[-111.087,198.021],[-101.962,200.621],[-100.398,214.923],[-114.215,218.564],[-118.647,199.581]],
 [[-92.9,196.8],[-85.9,196.4],[-85.6,198.8],[-84.9,199.2],[-84.7,201.4],[-92.5,202.1]]
];
export const C11_89={block:'C11',evidence:'D1-12/20261110-modelado',buildings:[{
 id:'D1-12',height:6.2,color:yellow,roofColor:'#cdc5b0',uncertainty:3,parapet:true,parapetColor:'#e3d7ad',
 holes:patios,
 surfaceMaterial:{metalness:0,roughness:.95},
 // Vista ligera del celular (D3, 10-nov-2026): muro y vanos como paneles planos;
 // el recorrido 3D conserva los vanos perforados reales.
 liteLod:true,
 sources:['ajuste-visual/C11.jpg','evidence/D1-12/20261029-ola1/paquete.json'],
 facades:[
  // Arista 0: colindancia oriente dentro de la manzana; sin vanos ni remate.
  {edge:0,plain:true,bays:[]},
  {edge:1,plain:true,bays:norteEste.flatMap(x=>modulo(x)),bands:[remate]},
  {edge:2,plain:true,bays:[],bands:[remate]},
  {edge:3,plain:true,bays:norteOeste.flatMap(x=>modulo(x)),bands:[remate]},
  {edge:4,plain:true,bays:poniente.flatMap(x=>modulo(x,[],.072)),bands:[{...remate,d:.12}]},
  {edge:5,plain:true,bays:sur,bands:[remate]}
 ],
 hypothesis:{
  id:'H89-01',status:'modelado con foto y formas estimadas',measured:false,photoreal:false,generic:false,
  observed:'11 Bavispe, Street View dic-2023: jaula baja con base y coronamiento, marco oscuro, reja superior horizontal con aros y dos nichos bajos junto al vano. La ortofoto muestra un hueco entre cubiertas junto al patio mayor.',
  estimated:'Ritmo fuera de la toma, frentes poniente y norte, cotas de vanos y herrajes, remate y pretil. Perímetro del patio menor interpretado de la ortofoto.',
  unchanged:'Contorno efectivo exterior, patio mayor, altura provisional de 6.2 m y colindancia oriente.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Lo genérico es sólo para lo que no tiene ni una foto; con foto se modela. Sin Chrome: usar la foto documentada y la aérea; el resto como estimado.'}
 },
 note:'89/D1-12 R2: paño observado de 11 Bavispe corregido con Street View de diciembre de 2023. Patio menor reanclado a la abertura de la ortofoto. Cotas y frentes fuera de la toma estimados. Altura provisional de 6.2 m.'
}]};
