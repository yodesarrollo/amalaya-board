// 41 / EB-NW / C21 · cuadra 10 · esquina verde de Garmendia y Chihuahua · M8-31 R2.
// El anillo exterior y los vanos conservan el modelo de octubre. El patio se
// traza en la aérea Esri z19 con la corrección de relieve de la revisión C21.
// La pilastra blanqueada visible en R-002 P07 envuelve la esquina noroeste.
import {tinaco} from './fabrica-fachadas.js?v=3b7f2a768403';
const verde='#789465',marco='#ece9dd',remate={y:4.23,h:.18,d:.20,color:'#eeeae0'},oscuro='#3a3c3d';
const planta=[[65.48577,-36.82626],[80.48021,-37.82364],[82.88317,-22.9738],[67.88873,-21.97642]];
const patio=[[76.8,-32.0],[80.45,-32.6],[80.80,-28.9],[80.50,-24.0],[77.50,-23.5]];
const pilastra={w:.66,y:1.85,h:3.7,d:.16,color:'#e3e0d4'};
const costadoGarmendia=Math.hypot(planta[3][0]-planta[0][0],planta[3][1]-planta[0][1]);
const pieza=(x,z,w,d)=>({x,z,w,h:.9,d,color:oscuro});
export const C21_41={block:'C21',evidence:'C21/20261110-modelado',buildings:[{
 id:'EB-NW',ownerPrefix:'ESQUINA NOROESTE',points:planta,holes:[patio],height:4.4,color:verde,uncertainty:2.0,
 roofColor:'#e6e2d6',
 sources:['recorrido/cjTHuFQqgbHlqPDeYtUDaQ.jpg','recorrido/kwpqUP9tZmmjDfiFDIJbsg.jpg','calco/referencia.webp','ajuste-visual/C21.jpg','evidence/C21/20261110-modelado/ficha.json'],
 facades:[{edge:0,plain:true,liteExact:true,reverseBands:true,bays:[3,8,12].map(x=>({x,w:1.35,h:2.15,b:.55,rect:true,frameColor:marco,barColor:oscuro})),bands:[remate,{...pilastra,x:pilastra.w/2}]},
  {edge:3,plain:true,liteExact:true,reverseBands:true,bays:[3.5,8.5,12.5].map(x=>({x,w:1.2,h:2.1,b:.55,rect:true,frameColor:marco,barColor:oscuro})),bands:[remate,{...pilastra,x:costadoGarmendia-pilastra.w/2}]}],
 roofDetails:[pieza(72.6,-34.6,.8,1.6),pieza(75.0,-34.6,.8,1.6),tinaco(73.0,-28.7),pieza(69.8,-27.8,.8,.8),pieza(73.6,-25.0,.8,1.6)],
 hypothesis:{id:'H41-01',status:'patio a cielo abierto y pilastra de esquina corregidos en M8-31 R2',measured:false,photoreal:false,generic:false,
  observed:'R-002 P07 (cjTH): esquina verde de un nivel con pilastra clara que abraza las dos caras, rejas y remate claro. Aérea: cubierta clara recorta una zona interior arbolada; hay cinco piezas oscuras en la cubierta.',
  estimated:'Patio trazado sobre la aérea Esri z19 con corrección de relieve de 1.3 m. Margen local conservador de 1.8 m por selección de borde y registro, sin precisión de levantamiento. Dimensiones de pilastra, altura 4.4 m y anchuras de vanos son estimaciones visuales. Posición y tipo de equipos sin confirmar.',
  unchanged:'Anillo exterior, altura, ritmo de vanos, cinco equipos y dueño del modelo ESQUINA NOROESTE. La geometría del patio de 41 abre su cubierta y su volumen de colisión interior. La continuidad frontal que P08 hace visible entre 41 y 42 no autoriza al Peón a cerrar los 4.146 m de la malla ni a inventar un deslinde: queda como excepción atribuible a la decisión bilateral de Sol, junto con el borde oriental y el enlace con B3-01.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'41/EB-NW: esquina verde con pilastra clara, marcos claros y rejas visibles en Garmendia y Chihuahua; patio abierto según la aérea. La continuidad óptica con 42 observada en P08 queda documentada como excepción de malla para resolución bilateral de Sol, sin afirmar deslinde.'}]};
