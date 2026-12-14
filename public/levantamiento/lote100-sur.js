// R-001, P10 a P12a. Relieve estimado sobre las aristas de OB-21, C3-02,
// C3-03 y B3-03. No sustituye las plantas ni añade áreas de circulación.
const hierro=0x222930, blanco=0xe9e7de
function frente(g,x,z,X,Z,lado=-1){
 const L=Math.hypot(X-x,Z-z),c=(X-x)/L,s=(Z-z)/L
 const p=(u,y,d=0)=>[x+c*u-lado*s*d,y,z+s*u+lado*c*d]
 function panel(a,b,y,t,d,k){
  g.quad(p(a,y,d),p(b,y,d),p(b,t,d),p(a,t,d),k)
 }
 // Perfil de tres caras, tapas laterales si los extremos quedan a la vista.
 function moldura(a,b,y,t,d,k,fondo=0,tapas=true){
  panel(a,b,y,t,d,k)
  if(tapas)for(const h of [y,t])g.quad(p(a,h,fondo),p(b,h,fondo),p(b,h,d),p(a,h,d),k)
  for(const u of [a,b])g.quad(p(u,y,fondo),p(u,t,fondo),p(u,t,d),p(u,y,d),k)
 }
 function trazo(a,y,b,t,w,d,k){
  const q=.5*w/Math.hypot(t-y,b-a),u=(t-y)*q,v=(a-b)*q
  g.quad(p(a-u,y-v,d),p(a+u,y+v,d),p(b+u,t+v,d),p(b-u,t-v,d),k)
 }
 function barra(a,y,b,t,w,d,k=hierro){
  if(g.hilo)g.hilo(p(a,y,d),p(b,t,d),w,k)
  else {
   trazo(a,y,b,t,w,d,k)
   g.quad(p(a,y,d-w*.5),p(b,t,d-w*.5),p(b,t,d+w*.5),p(a,y,d+w*.5),k)
  }
 }
 return {L,p,panel,moldura,trazo,barra,g}
}

function cuadricula(f,a,b,y,t,n,filas,d,color=hierro,w=.023){
 for(let i=0;i<=n;i++){
  const x=a+(b-a)*i/n
  f.barra(x,y,x,t,i===0||i===n?w*1.65:w,d,color)
 }
 for(const h of [y,...filas,t])f.barra(a,h,b,h,w*1.2,d+.009,color)
}

// No se calcan marcas. Texto legible del archivo en tipografía de trazos.
const letras={
 K:['0600','3003','0336'],A:['0610','1020','2036','0434'],M:['0600','0023','2340','4046'],
 Y:['0023','2340','2326'],S:['3000','0003','0333','3336','3606'],U:['0006','0636','3630'],
 H:['0006','0333','3036'],I:['1016'],O:['0006','0636','3630','3000'],E:['3000','0006','0636','0323'],
 2:['0030','3033','3303','0306','0636'],1:['0110','1016']
}
function rotulo(f,x,y,d,alto,texto,color){
 const ancho=l=>l===' '?3:l==='I'||l==='1'?3:l==='M'||l==='Y'?6:5
 let u=x+([...texto].reduce((s,l)=>s+ancho(l),0)-2)*alto/12
 for(const l of texto){
  for(const trazo of letras[l]||[]){
   const [a,b,c,e]=[...trazo].map(n=>n*alto/6)
   f.trazo(u-a,y-b,u-c,y-e,alto*.143,d,color)
  }
  u-=ancho(l)*alto/6
 }
}

function puerta21(g){
 // Línea de las molduras del frente anterior (extremos en el BIN móvil).
 // La lámina de la derecha termina en 107.60, 15.40.
 const f=frente(g,107.6,15.40,114.45,14.964)
 const {panel,moldura,L,p,barra}=f
 const azul=0x70a7dd,luz=0x9fc7ea,reja=0xedeff1
 const vano=(a,b,y,t)=>{
  // Vano retranqueado con laterales e intradós, sin abrir un paso ficticio.
  panel(a,b,y,t,.024,0x1a2634)
  for(const u of [a,b])g.quad(p(u,y,.024),p(u,t,.024),p(u,t,.23),p(u,y,.23),0x436280)
  g.quad(p(a,t,.024),p(b,t,.024),p(b,t,.23),p(a,t,.23),0x354f69)
  for(const u of [a-.14,b+.14])moldura(u-.14,u+.14,.12,3.42,.23,azul,.08,false)
  moldura(a-.34,b+.34,3.42,3.5,.28,0x5587ba,.07)
  moldura(a-.39,b+.39,3.50,3.57,.34,luz,.07)
 }
 // Incorporar el paño de remate y los retornos hasta el plano del edificio.
 const muro=0xd7d2c9
 for(const [a,b] of [[0,1],[2.95,4.2],[5.84,L]])moldura(a,b,.075,4.14,.135,muro,-.42)
 for(const [a,b,t] of [[1,2.95,3.16],[4.2,5.84,2.22]])moldura(a,b,t,4.14,.135,muro,-.25)
 moldura(1,2.95,.075,.83,.14,muro,-.24)
 moldura(0,L,4.14,4.32,.19,azul,-.42)
 moldura(0,L,4.32,4.45,.255,luz,-.42)
 vano(1,2.95,.83,3.16)
 vano(4.2,5.84,.125,2.22)
 moldura(1,2.95,.13,.83,.23,azul,.13)
 panel(1,2.95,.145,.65,.235,0x9d9d96)
 moldura(1,2.95,3.16,3.42,.23,azul,.13)
 moldura(4.2,5.84,2.22,3.42,.23,azul,.13)
 panel(4.2,5.84,2.26,3.1,.236,0x659cd3)
 rotulo(f,5.02,2.98,.249,.34,'21',0xf6d045)
 for(const y of [1.31,2.15,2.95])panel(1,2.95,y,y+.041,.036,0x34465a)
 for(let i=0;i<=16;i++){
  const x=1+1.95*i/16
  barra(x,.76,x,3.2,.021,.345,reja)
  barra(x,.76,x,.28,.021,.285,reja)
  g.tri(p(x-.027,3.2,.345),p(x+.027,3.2,.345),p(x,3.31,.345),reja)
  ;(g.hilo||g.viga)(p(x,.77,.345),p(x,.735,.285),.023,reja)
 }
 for(const h of [.28,.76,1.39,2.28,3.115])barra(.99,h,2.96,h,.026,h<.5?.285:.345,reja)
 cuadricula(f,4.2,5.84,.16,2.22,12,[.66,.72,1.22,1.68],.259,reja,.025)
 barra(5.02,.16,5.02,2.22,.072,.277,reja)
 moldura(5.55,5.84,1.15,1.6,.33,0xe9ecee,.256)
 panel(5.62,5.78,1.23,1.53,.338,0x364256)
 // Resguardo amarillo a la altura de los bolardos de la banqueta.
 for(const u of [4.05,6.53]){
  g.tubo(p(u,.065,.465),p(u,.9,.465),.052,hierro)
  g.tubo(p(u,.87,.465),p(u,.94,.465),.065,hierro)
 }
 for(const y of [.24,.84])g.viga(p(4.05,y,.465),p(6.53,y,.465),.05,0xd49e28)
 for(const u of [4.82,5.66])g.viga(p(u,.24,.465),p(u,.84,.465),.043,0xd49e28)
}

// Piezas de mampostería de proporciones desiguales, sin textura fotográfica.
function zocalo(f,a,b,t){
 const {p,g,panel}=f
 panel(a,b,.06,t,.084,0x706c66)
 const tonos=[0x928d84,0xa29f97,0x8f908e,0xaaa69d,0x777c7d,0xb7b1a2,0x8c847a]
 for(let j=0;j<2;j++){
  const borde=(u,l)=>l===0?.09:l===2?t-.02:(.5+.065*Math.sin(u*4.1))*t
  for(let u=a,i=0;u<b-.01;i++){
   let v=Math.min(b,u+(i===0&&j?.28:.56)+Math.sin(i*4+j)*.15)
   if(v>b-.2)v=b
   const k=tonos[(i+4*j)%tonos.length]
   g.quad(p(u,borde(u,j),.094),p(v-.014,borde(v,j),.094),p(v-.014,borde(v,j+1)-.018,.094),p(u,borde(u,j+1)-.018,.094),k)
   u=v
  }
 }
}

function casaCrema(g){
 const f=frente(g,114.5,15.735,125.5,15.107)
 const alta=frente(g,125.5,15.107,128.55,14.933)
 const {panel,moldura,barra,p}=f
 for(const [m,a,t] of [[f,0,3.9],[alta,0,4.5]]){
  m.moldura(a,m.L,t-.28,t-.17,.17,0x967258)
  m.moldura(a,m.L,t-.12,t,.245,0xa18771)
 }
 zocalo(f,.02,6.91,.95)
 zocalo(f,8.21,f.L,.95)
 zocalo(alta,0,alta.L,.95)
 for(const [m,x,w] of [[f,2.554,1.25],[alta,.75,.95]]){
  const a=x-w/2,b=x+w/2
  m.panel(a,b,1.02,2.54,-.097,0x151f2a)
  for(const h of [1.4,1.85,2.25])m.panel(a,b,h,h+.028,-.08,0x3a4246)
  cuadricula(m,a-.055,b+.055,.954,2.6,Math.round(w*6),[1.35,1.77,2.16],.158,0x343b40)
  for(const u of [a-.055,b+.055])for(const y of [.97,2.56])g.viga(m.p(u,y),m.p(u,y,.16),.03,hierro)
 }
 for(let i=0;i<6;i++){
  const a=6.99+i*.19
  panel(a,a+.179,.13,2.396,-.074,i%2?0x496fda:0x5179e5)
  panel(a+.179,a+.19,.13,2.396,-.073,0x223968)
 }
 for(const x of [7,8.12])barra(x,.15,x,2.37,.035,-.06)
 barra(7.01,1.5,8.11,1.5,.024,-.05,0x263c6d)
 moldura(6.98,7.06,.91,1.34,.021,0x253455,-.066)
 moldura(5.85,8.21,2.403,2.46,.128,0x644f42)
 // Cartel de dos cuerpos con la leyenda observada en P10a y P11.
 g.tubo(p(7.56,3.045,.007),p(7.56,3.045,.17),.578,0x172339,12)
 for(let i=0;i<12;i++){
  const v=j=>p(7.56+.536*Math.cos(j*Math.PI/6),3.045+.536*Math.sin(j*Math.PI/6),.186)
  g.tri(p(7.56,3.045,.186),v(i),v(i+1),0x33476b)
 }
 moldura(6.81,8.31,2.61,2.947,.21,0x1a2941)
 rotulo(f,7.56,3.33,.201,.29,'KAMY',0xe4aee5)
 rotulo(f,7.56,2.864,.22,.171,'SUSHI HOUSE',0xbde6ff)
}

function amarilla(g){
 const f=frente(g,128.55,14.933,140.2,14.018)
 const {panel,moldura,barra}=f
 zocalo(f,0,3.78,.85)
 zocalo(f,4.95,f.L,.85)
 moldura(0,f.L,2.69,2.85,.48,blanco)
 moldura(0,f.L,3.53,3.65,.14,blanco)
 for(const [x,w] of [[2.157,2.5],[7.573,3.4]]){
  const a=x-w/2,b=x+w/2
  panel(a,b,.904,2.448,-.10,0x7e8b94)
  for(let i=1;i<14;i++){
   const u=a+i*w/14
   panel(u,u+.043,.91,2.44,-.09,i%2===0?0x919fa3:0x697584)
  }
  for(let i=1;i<4;i++){
   const u=a+i*w/4
   panel(u-.026,u+.026,.9,2.45,-.066,0x404950)
  }
  moldura(a-.08,b+.08,.825,.906,.159,blanco)
  cuadricula(f,a-.085,b+.085,.915,2.53,Math.round(w/.197),[1.06,1.51,1.58,2.02,2.26],.177,0x202427,.024)
  for(const u of [a+.12,b-.12]){
   barra(u,1.05,u,2.26,.036,.19)
   for(const h of [1.065,2.26])g.viga(f.p(u,h,.177),f.p(u,h,-.075),.025,hierro)
  }
 }
 panel(3.85,4.88,.12,2.3,-.076,0x433735)
 cuadricula(f,3.85,4.88,.14,2.3,7,[.67,1.25,1.92],.05,0x161a1c,.027)
 moldura(3.74,4.98,.08,.17,.265,0xb2aba2)
 g.tubo(f.p(11.26,1.43,.015),f.p(11.26,1.43,.127),.119,0x7f8383,8)
}

// Local de block. La inscripción de la chapa es ilegible en P11a y P12.
// Se indican su posición, dos colores y desgaste sin inventar una leyenda.
function local(g){
 const f=frente(g,140.2,14.018,144.2,14.13)
 const {panel,moldura,barra,trazo}=f
 moldura(0,f.L,2.34,2.54,.32,0xa3a099)
 moldura(0,f.L,2.54,2.96,.24,0x767576)
 for(let i=0;i<11;i++){
  const y=.15+i*.20
  for(const [a,b] of [[0,1.298],[2.405,f.L]]){
   panel(a,b,y,y+.015,.043,0x9e9a92)
   for(let u=a+(i%2?.27:.53);u<b-.02;u+=.53)panel(u,u+.015,y,y+.2,.045,0xaaa79d)
  }
 }
 panel(1.334,2.37,.13,2.24,-.046,0xbcb9b0)
 panel(1.345,2.36,1.762,2.138,-.024,0x433f3a)
 cuadricula(f,1.34,2.36,1.762,2.14,11,[],.009,0x716966)
 for(const u of [1.315,2.388])moldura(u-.033,u+.033,.1,2.27,.11,0x777873,-.044)
 panel(1.365,2.334,.405,.958,-.023,0x7dafa9)
 for(let i=0;i<9;i++){
  const x=1.406+.099*i,h=1.226+.047*Math.sin(i*3)
  trazo(x,h,x-.043,1.48+.073*Math.sin(i),.026,-.01,0x9a574e)
  trazo(x,h,x+.05,h+.043,.023,-.009,0x99584e)
  if(i%3)trazo(x,.558,x+.04,.723+.062*Math.cos(2*i),.037,-.008,0x4f7069)
 }
 barra(1.425,1.08,2.28,1.08,.029,-.001,0x996052)
}

const arco=(f,x,y,r,ancho,d,k,n=14,retranqueo=null)=>{
 const punto=(i,R,D)=>f.p(x+R*Math.cos(Math.PI*i/n),y+R*Math.sin(Math.PI*i/n),D)
 for(let i=0;i<n;i++){
  const a=punto(i,r,d),b=punto(i+1,r,d)
  if(r===0)f.g.tri(a,punto(i,ancho,d),punto(i+1,ancho,d),k)
  else f.g.quad(a,b,punto(i+1,r+ancho,d),punto(i,r+ancho,d),k)
  if(retranqueo!==null)f.g.quad(a,b,punto(i+1,r,retranqueo),punto(i,r,retranqueo),k)
 }
}

function blanca(g){
 const f=frente(g,144.45,13.302,146.63,13.044)
 const puerta=frente(g,146.63,13.044,149.86,12.852)
 const azul=0x2768da,amarillo=0xf4c336
 f.moldura(0,f.L,.065,1.032,.117,azul)
 puerta.moldura(0,.61,.065,1.032,.092,azul)
 puerta.moldura(2.08,puerta.L,.065,1.032,.092,azul)
 for(const [m,t] of [[f,4],[puerta,4.5]])m.moldura(0,m.L,t-.17,t,.124,0xadaca4)
 // El arco es amarillo macizo sobre el vidrio rectangular. Su radio
 // exterior cubre la moldura de arco original en la malla detallada.
 arco(f,1.31,2.555,0,.758,.13,amarillo,16)
 for(const u of [.644,1.976])f.moldura(u-.092,u+.092,1.032,2.555,.13,amarillo)
 f.panel(.735,1.885,1.03,2.556,.075,0x616876)
 f.panel(1.284,1.336,1.03,2.556,.085,0x272934)
 cuadricula(f,.723,1.897,1.037,2.55,7,[1.38,1.75,2.11,2.4],.173,hierro,.025)
 for(const x of [1.01,1.6])for(const lado of [-1,1]){
  f.barra(x,1.41,x+lado*.209,1.79,.016,.179)
  f.barra(x+lado*.209,1.79,x,2.16,.016,.179)
 }
 for(const u of [.69,1.995])puerta.moldura(u-.109,u+.109,.115,2.478,.134,0xc4b9a2)
 puerta.moldura(.581,2.104,2.389,2.56,.134,0xb0a18b)
 puerta.panel(.8,1.884,.15,2.384,-.069,0x3e4652)
 cuadricula(puerta,.791,1.89,.13,2.39,9,[.65,1.23,1.82],.025,0x171d23,.034)
 // Motivo geométrico original de las dos esquinas.
 for(const [m,x,y,s] of [[f,.39,1.099,-1],[puerta,.51,2.637,-1]]){
  for(let i=0;i<4;i++){
   const a=i*.44,r=.212
   const centro=m.p(x,y,.043)
   const v=(l,k)=>m.p(x+s*Math.cos(a+k)*l,y+Math.sin(a+k)*l,.043)
   g.quad(centro,v(r,-.145),v(.31,0),v(r,.145),azul)
  }
 }
}

// B3-03: el enrejado se completa sin cerrar el acceso de luz al patio.
const ocre=0xb1896b,canto=0x94684b
function enrejado(f,x,r,y,base,existente=false,d=-.055){
 const {barra}=f
 const extremos=[x-r,x+r]
 for(const h of [y,y-.205,base+.175])barra(extremos[0],h,extremos[1],h,.034,d)
 for(const u of extremos)barra(u,base,u,y,.04,d)
 const n=16
 for(let i=0;i<n;i++){
  const a=Math.PI*i/n,b=Math.PI*(i+1)/n
  const x1=x+.18*Math.cos(a),y1=y+.18*Math.sin(a)
  barra(x1,y1,x+.18*Math.cos(b),y+.18*Math.sin(b),.027,d)
  if(i>0&&(!existente||i%2===1))barra(x1,y1,x+r*Math.cos(a),y+r*Math.sin(a),.023,d)
 }
 const celdas=Math.round(2*r/.233),paso=2*r/celdas
 for(let i=0;i<celdas;i++){
  const u=x-r+i*paso
  barra(u,y-.204,u+.5*paso,y-.015,.018,d)
  barra(u+.5*paso,y-.015,u+paso,y-.204,.018,d)
 }
}

function estacionamiento(g,movil){
 const portal=frente(g,127.4,2.458,132.4,2.11,1)
 const triple=frente(g,132.4,2.11,142.4,1.414,1)
 const este=frente(g,142.4,1.414,151.35,.791,1)
 for(const [m,h] of [[portal,5.4],[triple,5.4],[este,5.3]]){
  m.moldura(0,m.L,h-.18,h-.06,.245,canto)
  m.moldura(0,m.L,h-.06,h+.12,.31,ocre)
 }
 for(const [m,centros,h] of [[portal,[.75,4.4],4.97],[este,[.245,3.75,8.7],5.1]]){
  for(const x of centros){
   const w=m===portal?.404:.256
   m.moldura(Math.max(0,x-w),Math.min(m.L,x+w),.12,h,.174,ocre,0,false)
   m.moldura(Math.max(0,x-w-.08),Math.min(m.L,x+w+.08),h-.19,h,.23,canto)
  }
 }
 for(const [m,a,b] of [[portal,0,1.503],[portal,3.91,portal.L],[este,0,.4],[este,2.005,5.035],[este,7.6,este.L]])m.panel(a,b,.074,.662,.181,ocre)
 // Remate rebajado sobre el portón rectangular.
 // En el móvil se pierden barrotes al cuantizar sus dos cantos en la
 // misma coordenada. Se restituyen sobre el paso de 23 cm de B3-03.
 if(movil){
  for(const [m,a,b,y,t] of [[portal,1.507,3.907,.1,4.45],[este,.403,2.003,.1,2.85],[este,5.035,7.595,.3,3.3]]){
   for(let u=a+.13;u<b;u+=.23)m.barra(u,y,u,t,.025,-.079)
  }
 }
 const cupula=u=>4.347-.36*u*u
 for(let i=-6;i<6;i++){
  const u=1.2*i/6,v=u+.2
  g.quad(portal.p(2.707+u,cupula(u),.118),portal.p(2.707+v,cupula(v),.118),portal.p(2.707+v,4.49,.118),portal.p(2.707+u,4.49,.118),ocre)
 }
 for(const u of [1.443,3.971])portal.panel(u-.075,u+.075,.105,4.49,.138,ocre)
 for(const h of [.245,.445,3.16,3.36])portal.barra(1.505,h,3.91,h,.035,-.054)
 for(let i=0;i<10;i++){
  const u=1.51+i*.24
  portal.barra(u,3.16,u+.12,3.36,.023,-.044)
  portal.barra(u+.12,3.36,u+.24,3.16,.023,-.044)
 }
 for(const x of [1.504,5.012,8.521]){
  arco(triple,x,3.75,1.20,.192,.132,ocre,12,-.01)
  enrejado(triple,x,1.2,3.75,.11,true)
 }
 for(const x of [.175,3.258,6.766,9.85]){
  const w=x<1||x>9?.15:.305
  const pilastra=(a,b,r,d,k)=>triple.moldura(Math.max(x-r,0),Math.min(x+r,triple.L),a,b,d,k,0,a>.11)
  pilastra(.11,3.65,w,.17,0xf4e9db)
  pilastra(.11,.465,w+.084,.21,0xdcc6ac)
  pilastra(3.57,3.686,w+.07,.227,0xc3a483)
  pilastra(3.686,3.78,w+.165,.292,0xf5ead9)
 }
 for(const [x,r,y,base] of [[1.203,.80,2.85,.111],[6.315,1.28,3.3,.298]]){
  arco(este,x,y,r,.293,.129,ocre,14,-.012)
  for(const u of [x-r-.147,x+r+.147])este.moldura(u-.147,u+.147,.11,y,.129,ocre,0,false)
  enrejado(este,x,r,y,base)
 }
 // La cubierta ya existe en la ficha C23-48. Hacer legibles el fondo,
 // los pares y el canto interior por detrás de la reja. Conservar el patio.
 const cubierta=frente(g,132.433,-.298,149.233,-1.467,1)
 const {p,L}=cubierta
 const acero=0x424c52
 cubierta.moldura(0,L,2.643,2.819,.053,acero,-.089)
 cubierta.panel(0,L,2.785,2.862,.066,0xc2bfaa)
 for(let i=0;i<=6;i++){
  const u=.097+(L-.194)*i/6
  for(const d of [-.136,-3.45]){
   const k=d< -1?0x39474f:0x687577
   g.viga(p(u,.12,d),p(u,2.773,d),.08,k)
   const s=i===6?-1:1
   g.viga(p(u,2.196,d),p(u+.518*s,2.687,d),.048,k)
   if(i>0&&i<6)g.viga(p(u,2.196,d),p(u-.518,2.687,d),.048,k)
  }
  g.viga(p(u,2.637,-.035),p(u,2.637,-3.538),.103,acero)
  if(i<6){
   const b=u+(L-.194)/6
   g.quad(p(u,.083,-.23),p(b,.083,-.23),p(b,.083,-3.51),p(u,.083,-3.51),0x545559)
   g.quad(p(u,.091,-.18),p(u+.065,.091,-.18),p(u+.065,.091,-3.51),p(u,.091,-3.51),0xb9af8d)
  }
 }
 for(const h of [.248,.422,2.127,2.32])cubierta.barra(0,h,L,h,.045,-3.53,acero)
 // P12 mirando 37° deja ver una puerta más en el límite de EB-SE.
 // Se interpreta en relieve, sin perforar el almacén ni simular un paso.
 const ultima=frente(g,151.568,.776,180.9,-1.24,1)
 ultima.moldura(-.225,2.526,.095,5.122,.085,0xe9dccd,-.082)
 ultima.moldura(-.225,2.526,5.122,5.355,.243,ocre)
 ultima.moldura(2.18,2.526,.112,5.122,.161,ocre)
 ultima.panel(.315,1.795,.123,2.967,.103,0x584e45)
 arco(ultima,1.055,2.967,0,.74,.103,0x968778,12)
 arco(ultima,1.055,2.967,.74,.226,.245,ocre,12,.102)
 for(const u of [.202,1.908])ultima.moldura(u-.113,u+.113,.112,2.967,.245,ocre,.086)
 for(let i=0;i<8;i++){
  const x=.415+i*.18
  ultima.barra(x,.13,x,2.97,.029,.139)
 }
 enrejado(ultima,1.055,.74,2.967,.13,false,.139)
}

function farola(g,movil){
 // Rumbos aproximados P12 (39°) y P12a (306°), entre el último
 // ventanal y la puerta de borde. Pie dentro de la banqueta norte.
 const x=151.58,z=4.02,p=(h,u=0,v=0)=>[x+u,h>5?h-.965:h,z+v],k=0x26404a
 const tubo=(a,b,r,R,c=k)=>g.tubo(p(a),p(b),r,c,movil?6:10,R)
 tubo(.08,.219,.223,.219)
 tubo(.219,.331,.219,.103)
 tubo(.331,5.18,.076,.054)
 tubo(5.16,5.24,.091,.084)
 for(const [a,b] of [[.166,0],[-.166,0],[0,.166],[0,-.166]]){
  const c=p(5.384,a,b)
  g.viga(p(5.22),c,.03,k)
  g.viga(c,p(5.746,1.31*a,1.31*b),.028,k)
 }
 tubo(5.686,5.734,.122,.211,0xd3dace)
 tubo(5.734,5.803,.246,.295)
 tubo(5.803,5.879,.293,.124)
}
export function dibujar(g,movil){
 puerta21(g)
 casaCrema(g)
 amarilla(g)
 local(g)
 blanca(g)
 estacionamiento(g,movil)
 farola(g,movil)
}
