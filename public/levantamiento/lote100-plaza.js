// Plaza Hidalgo · R-001. Las cotas y los ejes pertenecen al modelo.
// Posiciones del mobiliario y secciones de la carpintería interpretadas
// con las estaciones contiguas. Sólo detalle visual de la escena actual.
import {colorFollaje} from './follaje.js'

const p=(x,v,h)=>[x,h,v-.08*x]
const forja=0x313638,cal=0xf3ead4,caoba=0x644838
function trazo(g,a,b,w,c){
 if(g.hilo)g.hilo(a,b,w,c)
 else g.viga(a,b,w,c)
}
function frente(g,[x,z],[X,Z]){
 const l=Math.hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l
 const q=(s,y,d)=>[x+u*s-v*d,y,z+v*s+u*d]
 function plano(a,b,h,H,d,c){
  g.quad(q(a,h,d),q(b,h,d),q(b,H,d),q(a,H,d),c)
 }
 function piso(a,b,h,d,D,c){
  g.quad(q(a,h,d),q(a,h,D),q(b,h,D),q(b,h,d),c)
 }
 function lado(a,h,H,d,D,c){
  g.quad(q(a,h,d),q(a,h,D),q(a,H,D),q(a,H,d),c)
 }
 return {l,q,plano,piso,lado}
}

// P03 a 0° y P03a a 330° permiten ver el dintel y la reja sobre
// la entrada, debajo del abanico central. El cierre no cambia de uso.
function instituto(g){
 const z=x=>-.166425-(x+56.9592)*7.89964/91.50408
 const tramo=(a,b)=>frente(g,[a,z(a)],[b,z(b)])
 const o=tramo(-56.9592,-25),u=o.l/2
 o.plano(u-1.7,u+1.7,.055,2.11,.162,0x211f1e)
 o.plano(u-1.68,u+1.68,1.97,2.38,.43,0x9b644c)
 o.piso(u-1.68,u+1.68,1.97,.16,.43,0x694333)
 o.plano(u-1.7,u+1.7,2.37,2.48,.445,0xd2a284)
 o.plano(u-.94,u+.94,.12,1.54,.182,0x3b3630)
 o.plano(u-.96,u+.96,1.53,1.59,.21,0x8c7359)
 o.plano(u-.05,u+.05,.1,1.54,.21,caoba)
 for(const s of [-1,1]){
  o.lado(u+s*1.39,.055,1.97,.162,.43,0x754c3d)
  o.plano(u+s*1.39,u+s*1.69,.055,1.97,.43,0xae7862)
 }
 // Portal de cinco arcos. Fondo del modelo a -2.45, luz entre
 // las columnas originales y el plano trasero. Sin avanzar la puerta.
 const m=tramo(-25,2),paso=(m.l-4)/5
 m.piso(.18,m.l-.18,.25,-2.44,.02,0x887765)
 m.plano(2,m.l-2,4.11,5.69,-2.404,0x675d50)
 for(let i=0;i<5;i++){
  const x=2+paso*(i+.5),r=i===2?1.05:.875
  for(const s of [-1,1]){
   m.lado(x+s*r,.57,3.44,-2.49,-2.29,0x725d45)
   m.plano(x+s*.46,x+s*.52,1.09,3.42,-2.39,0x846b4d)
  }
  for(const y of [1.15,2.18,2.77])m.plano(x-r,x+r,y,y+.075,-2.37,0x977954)
  m.plano(x-1.83,x+1.83,.06,.25,.025,0x9c8975)
  m.piso(x-1.83,x+1.83,.13,.03,.4,0xb9aa94)
  m.plano(x-1.83,x+1.83,.008,.13,.4,0x948471)
 }
 for(let i=0;i<=5;i++){
  const x=2+paso*i
  m.plano(x-.22,x+.22,.64,3.28,.37,0x67544b)
  for(const s of [-1,1])m.plano(x+s*.175,x+s*.213,.66,3.26,.39,0xa08c74)
  m.plano(x-.317,x+.317,3.12,3.26,.435,0x786659)
  m.plano(x-.34,x+.34,.58,.7,.477,0x604f44)
 }
 // Paño rojo junto al monumento. Rectángulos blancos con remate en
 // abanico y carpintería bajo el semicírculo de la ficha C30.
 const r=tramo(2,34.54488)
 for(let i=0;i<5;i++){
  const x=r.l*(i+.5)/5,w=i===2?1.9:1.575,h=i===2?3.69:2.93
  for(const s of [-1,1]){
   r.plano(x+s*w,x+s*(w+.22),.26,h+.76,.126,cal)
   r.plano(x+s*w*.62,x+s*w*.67,.27,h,.13,0x917456)
  }
  for(const y of [1.1,2.1,h])r.plano(x-w,x+w,y,y+.083,.134,0xa28a6b)
 }
}

// El marco del café conserva las cinco luces de ala-este y el
// retorno libre. La escena de P07a distingue el cancel del fondo del
// plano de arcos. Encajarlo antes de la primera abertura lateral (2.20).
function cafe(g,movil){
 const f=frente(g,[34.5,-8.07],[60,-10.27])
 const rojo=0xaa4e4d,ejes=[3,8.3,13.6,18.9,23]
 f.plano(.12,25.26,.054,5.21,-2.14,0xccbdab)
 f.piso(.15,25.2,.31,-2.13,-.02,0x88675a)
 f.plano(.15,25.2,.05,.31,-.02,0x825245)
 f.plano(.12,25.26,3.93,5.21,-2.09,0x9f917f)
 let a=.24
 for(const x of ejes){
  f.plano(a,x-1.425,.33,4.98,.10,rojo)
  f.plano(a,x-1.425,.05,.45,.124,0x957d71)
  const eje=(a+x-1.425)/2
  f.plano(eje-.2,eje+.2,.45,4.98,.15,cal)
  f.plano(eje-.27,eje+.27,.05,.53,.169,0x97877a)
  const N=movil?8:14
  const v=j=>[x-1.425*Math.cos(j*Math.PI/N),3.45+1.425*Math.sin(j*Math.PI/N)]
  for(let j=0;j<N;j++){
   const [u,h]=v(j),[U,H]=v(j+1)
   g.quad(f.q(u,h,.098),f.q(U,H,.098),f.q(U,4.98,.098),f.q(u,4.98,.098),rojo)
  }
  a=x+1.425
  const b=x<9?.64:.32
  f.plano(x-.95,x+.95,b,3.26,-2.056,0x3c302b)
  f.plano(x-.845,x+.845,b+.59,3.13,-2.038,0x30383d)
  for(const s of [-1,0,1])f.plano(x+s*.54-.038,x+s*.54+.038,b,3.17,-2.01,caoba)
  for(const y of [1.19,2.21,2.73])f.plano(x-.9,x+.9,y,y+.079,-1.98,0x7e5940)
  for(const s of [-1,1]){
   f.plano(x+s*1.04,x+s*.95,b,3.34,-1.96,0xe7d8bd)
   f.lado(x+s*.95,b,3.26,-2.06,-1.96,0x978267)
  }
  f.plano(x-1.04,x+1.04,3.26,3.37,-1.95,cal)
  f.piso(x-1.28,x+1.28,.17,.01,.31,0xb89f89)
  f.plano(x-1.28,x+1.28,.01,.17,.31,0x8d6c5b)
 }
 f.plano(a,f.l-.36,.44,4.98,.10,rojo)
 f.plano(.25,f.l-.3,5.28,5.88,.119,rojo)
 for(const x of [3,8.3]){
  // Una pareja de sillas por parasol. Espalda de varillas, mesa
  // existente en d=2.48. Protección de celosía baja hacia el paseo.
  for(const s of [-1,1]){
   const q=(u,h,d)=>f.q(x+s*(1+u),h,2.48+d)
   g.quad(q(-.25,.47,-.22),q(.22,.47,-.22),q(.22,.47,.22),q(-.25,.47,.22),0x663d2b)
   g.quad(q(.22,.69,-.225),q(.22,.69,.225),q(.26,.9,.225),q(.26,.9,-.225),0x7d4833)
   for(const d of [-.21,.21]){
    trazo(g,q(-.25,.01,d),q(-.2,.47,d),.045,forja)
    trazo(g,q(.19,.01,d),q(.25,.91,d),.046,forja)
   }
  }
  f.plano(x-1.62,x+1.62,.58,.658,3.95,0x77482e)
  for(let j=0;j<8;j++){
   const u=x-1.6+.4*j
   for(const s of [-1,1])trazo(g,f.q(u+.2-.2*s,.015,3.95),f.q(u+.2+.2*s,.6,3.95),.043,caoba)
  }
 }
}

// Copas adicionales en las horquillas de lote50-plaza. Falda irregular
// en dos tonos para los huecos entre las hileras (P01–04 y P05a–08).
function paseo(g,movil){
 const corteza=0x59483b
 let semilla=0
 function copa(x,v,h,r,alto,familia=0){
  const i=++semilla,n=movil?7:12
  const centro=p(x,v,h)
  for(let j=0;j<n;j++){
   const t=j*2*Math.PI/n+1.75*i,d=r*(1+.15*Math.sin(i+j*4.5))
   const punta=(a,y)=>p(x+d*Math.cos(t+a),v+.8*d*Math.sin(t+a),h+y*alto+.28*Math.cos(i*.8+j*5))
   const luz=1.15+.11*Math.sin(i+j*2.4)
   g.tri(punta(-.57,-.65),punta(.6,.89),centro,colorFollaje(familia,luz-.33))
   g.tri(punta(-.62,.94),punta(.53,-.53),centro,colorFollaje(familia,luz))
  }
 }
 function rama(a,b,r){
  g.tubo(p(...a),p(...b),r,corteza,movil?3:5,r*.56)
 }
 // Remate oriental de las dos hileras. La horquilla exterior se
 // distingue en los tres contracampos de P07 a P08. Mantener los dos
 // alcorques dentro de la plaza, antes de la acera alta de C30.
 for(const [x,v,s] of [[54.17,11.77,1],[49.06,3.04,-1]]){
  g.quad(p(x-.5,v-.5,.02),p(x-.5,v+.5,.02),p(x+.5,v+.5,.02),p(x+.5,v-.5,.02),0x746454)
  g.tubo(p(x,v,.009),p(x-.13*s,v,.99),.235,0x72604f,6,.208)
  g.tubo(p(x-.13*s,v,.95),p(x+.57*s,v-.25,2.31),.215,corteza,5,.164)
  for(const [i,[a,b]] of [[-2.2,.52],[1.7,-1],[.4,1.85],[-.47,-1.68]].entries()){
   const nudo=[x+.57*s,v-.25,2.23],fin=[x+a,v+b,4.04+i*.25]
   rama(nudo,fin,.142)
   copa(x+a*1.16,v+b,4.45+i*.39,2.85,1.66)
  }
  copa(x,v,6.07,3.76,1.69)
 }
 // Los puntos iniciales son las bifurcaciones de los árboles del lote
 // anterior. El brazo bajo oriental vuela hacia el paño rojo, no al portal.
 for(const [indice,x,v,h,X,V,H,r] of [
  [0,-75.91,2.8,1.57,-73.8,4.4,5.25,3.9],[1,-68.88,3.15,1.79,-68.6,5.65,5.77,4.27],
  [2,-63.33,3.3,1.96,-64,4.67,5.86,4.2],[3,-59.8,3.4,2.14,-57.4,5.6,5.57,4.25],
  [8,-48.2,11.9,1.62,-45.14,9.3,4.93,3.38],[9,-42.33,12.5,1.79,-39.27,11.98,4.72,3.55],
  [10,-32.52,12.1,1.93,-35.4,9.9,5.51,3.75],[11,-26.49,11.9,2.16,-24.6,12.91,5.42,3.5],
  [16,16.37,11.6,1.62,11.48,9.87,4.73,3.31],[16,16.37,11.6,1.69,14.23,6.04,5.71,3.43],
  [17,27.5,11.5,1.82,24.16,10.48,5.27,3.82],[18,32.86,11.7,1.98,35.61,9,5.65,3.31],
  [19,42.14,12.35,2.12,39.15,10.54,5,3.59],[20,44.74,12.7,1.61,47.81,12.06,4.85,3.33],
  [15,39.21,2.95,2.17,42.89,5.2,5.14,3.2],[-1,48.49,2.79,2.2,46.76,4.47,4.74,3.54]
 ]){
  // Índice original en lote50-plaza o -1 para el árbol nuevo.
  const z=indice<0?v:v+.25*Math.sin(indice*2.4)
  const c=[x+(X-x)*.42,z+(V-z)*.42,3.42]
  rama([x,z,h],c,.125)
  rama(c,[X,V,H],.092)
  copa(X,V,H,r,1.61,indice<0?0:[0,2,0,3,0,2][indice%6])
 }
 // Dos vuelos menores sobre la cornisa y la salida del paseo,
 // sin llevar las ramas al claro de la estatua.
 rama([11.48,9.87,4.73],[9.18,11.7,4.68],.09)
 copa(9.18,11.7,4.69,1.88,.97)
 rama([54.74,11.52,2.22],[56.9,11.98,4.58],.092)
 copa(56.9,11.98,4.68,2.9,1.54)
 // Bastidores de metal, mirando al eje. Hileras en v=4.38 y 10.8.
 for(const [x,v,s] of [[49.37,10.8,-1],[52.65,10.8,-1],[49.9,4.38,1],[55.2,4.38,1]]){
  const q=(u,h,d)=>p(x+u,v+s*d,h)
  g.quad(q(-1,.45,-.25),q(-1,.45,.25),q(1,.45,.25),q(1,.45,-.25),forja)
  for(let i=0;i<4;i++){
   const h=.49+.112*i,d=-.2-i*.021
   g.quad(q(-1,h,d),q(1,h,d),q(1,h+.076,d-.014),q(-1,h+.076,d-.014),forja)
  }
  for(const u of [-.89,.89]){
   trazo(g,q(u,.008,-.15),q(u,.92,-.27),.071,forja)
   trazo(g,q(u,.008,.20),q(u,.66,.16),.071,forja)
   trazo(g,q(u,.66,.16),q(u,.66,-.24),.058,forja)
  }
 }
 // Borde oriental de la explanada hasta el encuentro con las losas
 // claras de C30. No extender sobre los dos tramos de la banqueta.
 const paño=(a,b,c,d,h,k)=>g.quad(p(a,c,h),p(a,d,h),p(b,d,h),p(b,c,h),k)
 paño(53.4,62.1,-4.2,14.89,.007,0xb7afa0)
 for(const v of [1.1,5.1,10.2,13.9])paño(53.4,62.1,v,v+.24,.012,0x898982)
 // Aro bajo de aparcamiento al final de la plaza (P08).
 const asa=[0,.54,.69,.77,.77,.69,.54,0].map((y,j)=>p(57.4+[-.46,-.46,-.37,-.22,.22,.37,.46,.46][j],13.66,y+.007))
 for(let j=1;j<asa.length;j++)trazo(g,asa[j-1],asa[j],.06,0x535955)
}

// P04a y P05a. Mismos planos de acera y rodadura de lote50-vias.
// Juntas, colores y piezas de transición aproximados, sin tocar la rasante.
function calle(g,movil){
 const acera=movil?.10:.09,via=movil?.05:.025
 const losa=(eje,a,b,v,V,h,k)=>{
  const q=(x,w)=>[x,h,eje(x)+w]
  g.quad(q(a,v),q(a,V),q(b,V),q(b,v),k)
 }
 const salida=x=>24.517-.14393*(x+18.842)
 losa(salida,-18.84,-11.61,1.32,2.84,acera+.007,0xd0c9b8)
 for(let j=0;j<3;j++)losa(salida,-18.84,-11.61,1.37+j*.62,1.396+j*.62,acera+.01,0xaba491)
 for(let x=-18;x< -12;x++)losa(salida,x,x+.018,1.32,2.83,acera+.012,0xb4ac99)
 // Dos paños del cruce, alineados con la salida del andador.
 const eje=x=>19.16-.08*x
 for(const v of [-1.58,1.62]){
  losa(eje,-22.3,-10.9,v-.15,v+.11,via+.013,0x747573)
  for(let x=-22.2;x< -11;x+=.54)losa(eje,x,x+.02,v-.15,v+.11,via+.017,0x686963)
 }
 // C30, lado de la plaza. El eje queda dentro del anillo de la
 // banqueta. Remate con banda roja visible entre los vehículos en P04a.
 const norte=x=>9.900118-(x-63.437883)*10.558137/139.242985
 for(const x of [-20.51,-18.28,-16.05,-13.82,-11.59,-9.36]){
  const z=norte(x)+.42
  g.caja([x,acera+.395,z],.26,.79,.235,forja,-.076)
  g.quad([x-.054,acera+.125,z+.137],[x+.054,acera+.125,z+.13],
   [x+.054,acera+.69,z+.13],[x-.054,acera+.69,z+.137],0x99423c)
 }
 const este=x=>22.512-.08294*(x+.217)
 // Poste oscuro junto a la baranda azul, en la banqueta C08.
 // Cruce de las visuales a 136° de P04 y 309° de P04a.
 const asta=h=>[-18.96,h,26.98]
 g.tubo(asta(acera),asta(4.95),.074,0x42423f,movil?5:8,.057)
 // Piezas ocre en grupos desfasados. El gris que se acerca a la
 // pared en el remate fragmenta la franja continua de la primera versión.
 for(let j=0;j<27;j++){
  const x=3.29+j*.46,alto=j<8?1.315:j<12?.90:j<14?.49:.095
  if(j<14)losa(este,x,x+.46,.065,alto,acera+.014,0x89817a)
  const v=alto+.41*((j*5+2)%Math.max(1,Math.floor((1.76-alto)/.41)))
  losa(este,x+.021,x+.45,v+.012,v+.387,acera+.018,[0xb58e6b,0x97735d,0xa6836b,0xb48d78][j%4])
 }
 for(let j=0;j<16;j++){
  const x=11.4+j*.26,v=1.74+.235*(j*5%6)
  losa(eje,x+.022,x+.258,v+.02,v+.23,via+.015,j%2?0x80807c:0x5e605e)
 }
}
// Faroles de fundición. Bases a partir del cruce P03a–P04, P05a–P06
// y P06a–P07. Anclados en los paños de la plaza y fuera de los bancos.
function faroles(g,movil){
 const verde=0x315549
 for(const [x,v] of [[-22.95,-1.1],[10.51,-1.33],[38.47,11.82]]){
  const q=(u,h)=>p(x+u,v,h)
  g.tubo(q(0,.01),q(0,.71),.173,verde,movil?5:8,.12)
  g.tubo(q(0,.7),q(0,5.33),.085,verde,movil?5:8,.051)
  const puntos=[[0,5],[.34,5.28],[.72,5.18],[.87,4.87],[.87,4.65]]
  for(let i=1;i<puntos.length;i++){
   trazo(g,q(...puntos[i-1]),q(...puntos[i]),.06,verde)
  }
  g.tubo(q(.87,4.48),q(.87,4.71),.275,0x2c463f,movil?6:9,.074)
  g.tubo(q(.87,4.423),q(.87,4.483),.166,0xe4dbc0,movil?5:8,.25)
 }
}
export function dibujar(g,movil){
 faroles(g,movil)
 instituto(g)
 cafe(g,movil)
 paseo(g,movil)
 calle(g,movil)
}
