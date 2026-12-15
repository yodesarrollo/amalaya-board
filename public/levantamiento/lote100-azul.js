import {mata} from './arriates.js'
// EB-SW, R-001 P07a–P11. Ejes de los huecos y rasantes de
// paramento-data.js. Los espesores y perfiles son interpretación visual.
// Las dos versiones usan el mismo trazado en planta.
const marfil=0xf1eee4, piedra=0xd4d1c9, sombra=0xa29f98, hierro=0x20242a
const bronce=0x877552, brillo=0xc2ab7d, oro=0xe3a128
const pt=x=>[x,5.901-(x-85.258)*.133417]
function frente(g,movil,[x,z],[X,Z]){
 const l=Math.hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l
 const p=(s,y,d=0)=>[x+u*s-v*d,y,z+v*s+u*d]
 function plano(a,b,y,h,d,c){
  g.quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),c)
 }
 function caja(a,b,y,h,d,k,c){
  g.caja(p((a+b)/2,(h+y)/2,(d+k)/2),b-a,h-y,k-d,c,Math.atan2(v,u))
 }
 // Barras y letras sobre un plano de fachada. La cinta en WebGL evita
 // una malla cilíndrica por cada trazo. En móvil se comprueba la oclusión.
 function trazo(a,b,A,B,w,d,c){
  if(movil&&g.hilo)return g.hilo(p(a,b,d),p(A,B,d),w,c)
  const t=.5*w/Math.hypot(A-a,B-b),dx=(B-b)*t,dy=(a-A)*t
  g.quad(p(a-dx,b-dy,d),p(A-dx,B-dy,d),p(A+dx,B+dy,d),p(a+dx,b+dy,d),c)
 }
 function linea(puntos,w,d,c){
  for(let i=1;i<puntos.length;i++)trazo(...puntos[i-1],...puntos[i],w,d,c)
 }
 return {p,plano,caja,trazo,linea,l,g,movil}
}

const letras={
 A:'002640 1232',B:'00063645443303 3342413000',C:'461605011040',D:'00062645412000',
 E:'46060040 0333',G:'4616050110404323',H:'0006 4046 0343',I:'0646 2620 0040',
 L:'060040',N:'00064046',O:'011030414536160501',R:'00063645443303 2340',U:'060110304146'
}
function texto(f,t,x,y,w,h,d,c){
 const paso=w/t.length
 for(const ch of t){
  if(ch!==' ')for(const seg of letras[ch].split(' ')){
   const ruta=[]
   for(let j=0;j<seg.length;j+=2)ruta.push([x+paso*(.10+.19*seg[j]),y+h*seg[j+1]/6])
   f.linea(ruta,paso*.144,d,c)
  }
  x+=paso
 }
}

// Hojas de dos batientes. El Colegio tiene cuatro columnas de casetones
// con un bisel de madera, las hojas de la ochava sólo dos.
function hojas(f,x,r,h,roble){
 const {plano,p,g}=f,n=roble?4:2,m=roble?6:3,claro=roble?0xa48567:0x564740
 plano(x-r,x+r,.16,h,-.014,roble?0x554232:0x211f22)
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const a=x-r+2*r*i/n+.043,b=x-r+2*r*(i+1)/n-.043
  const y=.26+(h-.30)*j/m,H=.2+(h-.30)*(j+1)/m
  plano(a,b,y,H,.005,claro)
  plano(a+.038,b-.038,y+.04,H-.04,.017,roble?(i+j)%2?0x382c25:0x433228:0x201c21)
  g.quad(p(a,H,.008),p(b,H,.008),p(b-.038,H-.04,.024),p(a+.038,H-.04,.024),0x241d1a)
 }
 plano(x-.029,x+.029,.16,h,.035,0x140f11)
 for(const s of [-1,1])plano(x+s*.066-.018,x+s*.066+.018,1.18,1.42,.04,brillo)
}

function volutas(f,x,h,c){
 // Motivo abstracto de dos roleos y clave, con la silueta que se distingue
 // a ambos lados del encuentro. El tercer arco de Obregón va liso.
 if(c===marfil){
  const punto=(j,s)=>f.p(x+s*.116*Math.cos(j*Math.PI/4),h+.20+.116*Math.sin(j*Math.PI/4),.139)
  for(let j=0;j<8;j++)f.g.tri(punto(j,1),punto(j+1,1),f.p(x,h+.20,.183),j%2?marfil:piedra)
 }
 for(const s of [-1,1]){
  const q=[[0,.15],[.21,.093],[.41,.142],[.56,.105],[.62,-.015],[.55,-.078],[.47,-.026],[.52,.035]]
  const rama=[[.59,-.033],[.75,-.119],[.78,-.25],[.88,-.30],[.89,-.225]]
  for(const ruta of [q,rama]){
   f.linea(ruta.map(([a,b])=>[x+s*a,h+b]),.085,.147,c)
   if(!f.movil&&c!==bronce&&ruta===q)f.linea(ruta.map(([a,b])=>[x+s*a,h+b+.023]),.019,.159,c===bronce?brillo:marfil)
  }
 }
 f.plano(x-.084,x+.084,h+.065,h+.212,.16,c)
}

function arco(f,x,w,b,alto,uso,adorno=0){
 const {g,movil,p,plano,trazo}=f,r=w/2,h=b+alto-r
 const puerta=['club','ochava','colegio'].includes(uso),ciego=uso==='ciego'
 const ventana=uso==='ventana',altoOcre=uso==='colegio',crema=uso==='azul'?0xe5e5da:marfil
 const t=puerta?.318:.294,n=movil?8:9
 // Arranque, jambas y basas. La moldura base WebGL tiene .095 de vuelo.
 // Se conserva el entrante del vano y se prolonga el perfil hasta el muro.
 for(const s of [-1,1]){
  const a=x+s*r,B=x+s*(r+t),u=Math.min(a,B),v=Math.max(a,B)
  plano(u,v,.105,h,.132,crema)
  for(const e of [a,B])g.quad(p(e,.105,.132),p(e,h,.132),p(e,h,-.035),p(e,.105,-.035),e===B?piedra:sombra)
  plano(u-.03,v+.03,h-.08,h+.046,.175,piedra)
  plano(u-.047,v+.047,h-.017,h+.048,.19,marfil)
  plano(u-.031,v+.031,.105,.38,.156,piedra)
  trazo(a+s*.042,.38,a+s*.042,h-.084,.024,.15,piedra)
 }
 const punto=(i,radio,d)=>p(x+radio*Math.cos(i*Math.PI/n),h+radio*Math.sin(i*Math.PI/n),d)
 for(let j=0;j<n;j++){
  const banda=(a,d,b,D,c)=>g.quad(punto(j,a,d),punto(j+1,a,d),punto(j+1,b,D),punto(j,b,D),c)
  banda(r,-.044,r,.132,sombra)
  banda(r,.132,r+t,.132,crema)
  banda(r+t,.132,r+t,.012,piedra)
  if(!movil&&puerta){
   banda(r+.058,.136,r+.084,.166,piedra)
   banda(r+.084,.166,r+.13,.136,marfil)
  }
  if(ventana||altoOcre||uso==='ochava'){
   const A=punto(j,r,-.018),B=punto(j+1,r,-.018)
   g.tri(p(x,h,-.018),A,B,ventana?0xb9883b:altoOcre?0x59636a:0x403136)
  }
 }
 const curva=dist=>Array.from({length:n+1},(_,i)=>[x+(r+dist)*Math.cos(i*Math.PI/n),h+(r+dist)*Math.sin(i*Math.PI/n)])
 f.linea(curva(.033),.032,.16,sombra)
 if(movil)f.linea(curva(.158),.031,.157,piedra)
 if(adorno)volutas(f,x,h+r+t,adorno)
 if(ciego)return
 if(!ventana){
  for(let j=1;j<8;j++){
   const a=Math.PI*j/8
   trazo(x,h,x+r*Math.cos(a),h+r*Math.sin(a),.027,.047,puerta?hierro:0x47515b)
  }
 }
 if(uso==='ochava'||altoOcre)hojas(f,x,r,h,altoOcre)
 else if(uso==='club'){
  plano(x-r,x+r,.15,h,-.013,0x20212a)
  plano(x-.026,x+.026,.15,h,.04,0x4a4950)
  for(const s of [-1,1])plano(x+.06*s-.022,x+.06*s+.022,1.1,1.24,.055,brillo)
 }else{
  const inicio=Math.max(.35,b+.12)
  plano(x-r,x+r,b,h,-.023,ventana?0x414650:0x374050)
  for(let i=1;i<8;i++){
   const u=x-r+i*w/8
   trazo(u,inicio,u,h,.036,.012,0x10151b)
  }
  for(let i=0;i<4;i++){
   const y=inicio+(h-inicio)*i/4
   trazo(x-r,y,x+r,y,.043,.035,0x171a20)
  }
  if(uso==='azul')plano(x-r,x+r,b,inicio,.019,0x12489d)
 }
 plano(x-r,x+r,h-.04,h+.027,.067,hierro)
}

// El remate se conserva en su eje y con la altura de c21-42-crown.js.
function barra(g,movil){
 const oeste=frente(g,movil,[69.8,-17.3],[72.8,5.45])
 const corte=frente(g,movil,[72.8,5.45],pt(74.8))
 const sur=frente(g,movil,pt(74.8),pt(85.258))
 for(const x of [3,6.8,10.6,14.4,18.2])arco(oeste,x,1.45,.20,3.85,'azul',bronce)
 for(const x of [4.6,6.7,8.8])arco(sur,x,1.35,.25,3.75,'azul',x<8?bronce:0)
 arco(corte,1.35,1.65,.05,4.35,'ochava')
 const {plano,caja}=corte
 caja(-.06,corte.l+.06,5.44,5.64,-.32,.184,piedra)
 caja(-.09,corte.l+.09,5.65,5.75,-.29,.23,marfil)
 plano(1.235,1.465,4.39,4.77,.205,bronce)
 for(const s of [-1,1]){
  const x=1.35+s*.97
  caja(x-.114,x+.114,5.72,6.94,-.22,-.05,piedra)
  plano(x-.17,x+.17,6.88,7.01,-.037,marfil)
  corte.linea([[1.35,6.22],[1.35+.38*s,6.46],[1.35+.5*s,6.84],[1.35+.3*s,7.12],[1.35,7.18]],.084,-.068,bronce)
  corte.linea([[1.35+.28*s,6.43],[1.35+.69*s,6.28],[1.35+.57*s,6.53],[1.35+.73*s,6.8],[1.35+.54*s,6.73]],.071,-.062,bronce)
 }
 volutas(corte,1.35,7.155,bronce)
 // Letrero sobre la cubierta a Hidalgo, con sus apoyos traseros.
 oeste.caja(12.85,19.46,5.72,6.83,-.39,-.28,0x23354a)
 texto(oeste,'LA BARRA HIDALGO',12.93,5.91,6.45,.71,-.26,marfil)
 for(const x of [12.98,19.34])g.viga(oeste.p(x,6.73,-.35),oeste.p(x,5.73,-1.17),.062,hierro)
 for(const f of [oeste,sur,corte]){
  f.plano(.003,f.l-.003,4.8,4.91,.129,sombra)
  f.plano(.003,f.l-.003,4.91,5.046,.135,marfil)
  if(f!==corte){
   for(const x of f===sur?[3.43,6.87,10.36]:[3.1,8.05,13,17.94,22.73]){
    f.plano(x-.133,x+.133,5.19,5.75,.15,marfil)
    f.plano(x-.181,x+.181,5.66,5.805,.153,piedra)
   }
  }
 }
}

function esquina(g,movil){
 const verde=0x27534a,oscuro=0x1e403b
 const base=[74.42,8.946],e=y=>[base[0],y,base[1]],n=movil?6:9
 const pieza=(y,h,r,R,c)=>g.tubo(e(y),e(h),r,c,n,R)
 pieza(.096,.26,.225,.19,oscuro)
 pieza(.253,.78,.159,.096,verde)
 pieza(.772,4.94,.083,.063,oscuro)
 pieza(4.91,5.06,.084,.24,verde)
 pieza(5.055,5.145,.28,.277,0x1f3531)
 for(const [x,z] of [[72.877,7.536],[73.015,8.391],[73.582,9.114]]){
  g.tubo([x,.092,z],[x,.83,z],.073,oro,movil?5:8)
 }
}

function antepecho(f,pilas){
 f.plano(.008,f.l-.008,4.884,5.123,.16,piedra)
 f.plano(.008,f.l-.008,5.01,5.156,.18,marfil)
 for(const x of pilas){
  f.plano(x-.144,x+.144,5.142,5.859,.177,marfil)
  f.plano(x-.193,x+.193,5.728,5.866,.192,piedra)
  const a=f.p(x,5.85,.141),b=f.p(x,6.06,.141)
  f.g.tubo(a,b,.114,0xaf9a72,5,.07)
 }
}

function club(g,movil){
 const f=frente(g,movil,pt(85.258),pt(92.194))
 antepecho(f,[.192,3.45,6.75])
 arco(f,1.85,1.8,.05,4.45,'club')
 arco(f,5.35,1.35,.15,3.9,'reja',marfil)
 f.plano(1.74,1.96,4.58,4.835,.177,marfil)
 texto(f,'CLUB',3.08,4.19,1.17,.397,.128,marfil)
 texto(f,'OBREGON',3.067,3.68,1.26,.349,.128,marfil)
 f.trazo(4.03,4.07,4.111,4.136,.033,.128,marfil)
 f.plano(3.196,3.533,3.09,3.49,.057,0x232632)
 f.plano(3.91,4.252,2.79,3.16,.057,0x294050)
 f.plano(.234,.596,1.22,3.992,.057,0xdacdb5)
 for(const y of [3.53,3.34,3.12,2.69,2.01,1.92,1.84])f.plano(.25,.532,y,y+.045,.064,0x746960)
 f.plano(6.77,f.l,.11,4.89,.117,marfil)
}

function colegio(g,movil){
 const alto=frente(g,movil,pt(92.194),pt(102.1))
 antepecho(alto,[3.3,6.63,9.776])
 arco(alto,2.2,1.45,.25,3.9,'ciego',marfil)
 // Farol sobre la franja peatonal que corre delante del paño tapiado.
 const poste=y=>alto.p(4.62,y,2.071)
 g.tubo(poste(.087),poste(.34),.173,0x1d4038,6,.136)
 g.tubo(poste(.332),poste(4.64),.077,0x264f44,6,.054)
 g.tubo(poste(4.61),poste(4.77),.065,0x21473e,6,.243)
 g.tubo(poste(4.76),poste(4.865),.245,0x1a302c,6,.22)
 const f=frente(g,movil,pt(102.1),pt(112.65))
 for(const x of [2,8.9])arco(f,x,1.45,.25,3.4,'ventana')
 arco(f,5.4,1.7,.05,3.95,'colegio')
 for(const e of [f,alto])for(const x of [.16,e.l-.16])e.plano(x-.159,x+.159,.09,e===f?4.63:4.87,.12,marfil)
 for(const x of [4.32,6.48])f.caja(x-.156,x+.156,.1,4.33,-.04,.185,marfil)
 f.plano(4.16,6.64,4.18,4.36,.194,marfil)
 f.plano(3.83,8.52,4.333,4.652,.138,piedra)
 for(let i=0;i<11;i++)f.plano(3.931+i*.422,4.069+i*.422,4.39,4.564,.153,sombra)
 f.caja(7.53,7.73,3.32,3.64,0,.198,hierro)
 f.plano(7.57,7.69,3.38,3.58,.2,0xebd9b6)
 texto(f,'EL COLEGIO',6.74,2.06,1.02,.153,.063,0x483326)
}

// Hueco entre El Colegio y 48-barda-block. La entrada se conserva
// despejada, tanto en el modelo ligero como en la visita. P10a a 354°
// permite ver a través del pórtico y P11 muestra la reja de perfil.
function pasaje(g,movil){
 const a=[116,2.24],b=[122.58,1.79],f=frente(g,movil,a,b)
 const {l,p,trazo}=f
 const h=2.75,n=movil?12:14,metal=0x292b30
 const lado=(v,d)=>p(v,h,d)
 const perfil=(i,d)=>{
  const t=Math.PI*i/n
  return p(l/2*(1-Math.cos(t)),h+2.065*Math.sin(t),d)
 }
 function varilla(a,b,w){
  if(movil&&g.hilo)return g.hilo(a,b,w,metal)
  // Dos cintas cruzadas dan espesor al perfil visto de lado.
  const [dx,dy,dz]=b.map((v,i)=>v-a[i])
  const longitud=Math.hypot(dx,dy,dz)
  const horizontal=Math.hypot(dx,dz)
  const u=horizontal?dz/horizontal:1,v=horizontal?-dx/horizontal:0
  for(const eje of [[u,0,v],[v*dy/longitud,horizontal/longitud,-u*dy/longitud]]){
   const borde=(a,t)=>a.map((x,i)=>x+.5*w*t*eje[i])
   g.quad(borde(a,-1),borde(b,-1),borde(b,1),borde(a,1),metal)
  }
 }
 for(const d of [0,-3.54]){
  for(const v of [0,l])g.viga(p(v,.043,d),lado(v,d),.102,metal)
  g.viga(lado(0,d),lado(l,d),.142,metal)
  for(let i=0;i<n;i++){
   const a=perfil(i,d),b=perfil(i+1,d)
   varilla(a,b,.077)
   if(i&&d===0)varilla(p(l/2,h+.05,d),a,.033)
  }
 }
 for(let i=0;i<n;i++){
  g.quad(perfil(i,0),perfil(i+1,0),perfil(i+1,-3.54),perfil(i,-3.54),i%2?0x918b81:0x9d988d)
  if(i%2===0)varilla(perfil(i,0),perfil(i,-3.54),.05)
 }
 for(const v of [0,l]){
  for(const y of [.26,2.52,2.72])varilla(p(v,y,0),p(v,y,-3.54),.062)
  for(let i=1;i<14;i++)varilla(p(v,.26,-3.54*i/14),p(v,2.52,-3.54*i/14),.024)
 }
 for(const y of [h+.31,h+.91]){
  const a=l/2*(1-Math.sqrt(1-((y-h)/2.065)**2))
  trazo(a,y,l-a,y,.044,.046,metal)
 }

 // Juntas de la barda ya registrada y pilastras en el retorno del acceso.
 const muro=frente(g,movil,[123.7,2.715],[127.4,2.458])
 muro.plano(.007,muro.l-.007,.061,3.45,.078,0x92847a)
 muro.plano(.171,muro.l-.171,.31,2.43,.084,0xa5998b)
 for(let i=0;i<=12;i++){
  const y=.157+i*.259
  muro.trazo(.012,y,muro.l-.012,y,.015,.093,0x615a58)
  for(let j=0;j<5;j++){
   const x=.108+(.5*(i%2)+j)*.764
   muro.trazo(x,y,x,Math.min(3.45,y+.259),.014,.094,0x716967)
  }
 }
 for(const x of [.179,muro.l-.179])muro.plano(x-.085,x+.085,.065,2.443,.114,0xae8a72)
 for(const y of [.22,2.409])muro.plano(.088,muro.l-.088,y,y+.132,.116,0xae8a72)
 // Barandal junto a la jardinera, entre el pórtico y la arcada.
 for(let i=0;i<=24;i++){
  const x=.053+i*.15
  muro.trazo(x,.134,x,i%4?1.057:1.152,i%4?.017:.032,.313,metal)
 }
 for(const h of [.236,.821,1.054])muro.trazo(.052,h,3.654,h,.029,.313,metal)
 const poste=muro.p(.374,.05,1.081)
 const eje=y=>[poste[0],y,poste[2]]
 g.tubo(poste,eje(7.62),.089,0x474446,7,.068)
 for(const h of [2.49,4.12,6.81,7.162])g.tubo(eje(h),eje(h+.071),.102,metal,6)
 for(let k=0;k<2;k++){
  // Acometidas a los dos extremos de la propia fachada.
  const fin=muro.p(k?3.64:.034,3.51,.108)
  const origen=eje(6.83+k*.36)
  for(let j=0;j<5;j++){
   const q=i=>origen.map((a,n)=>a+(fin[n]-a)*i/5-(n===1?.36*Math.sin(i*Math.PI/5):0))
   ;(g.hilo||g.viga)(q(j),q(j+1),.015,metal)
  }
 }
 const lateral=frente(g,movil,[123.704,2.702],[122.57,-7.76])
 lateral.plano(0,lateral.l,.05,3.45,-.011,0x827b76)
 lateral.plano(0,lateral.l,3.41,3.54,-.047,0x6f6863)
 for(let j=1;j<13;j++)lateral.trazo(0,j*.26,lateral.l,j*.26,.017,-.053,0x68615f)
 for(const x of [3.65,7.274]){
  lateral.plano(x-1.05,x+1.05,.18,2.78,-.063,0x333638)
  for(let j=-4;j<=4;j++)lateral.trazo(x+j*.213,.18,x+j*.213,2.78,.046,-.083,metal)
 }
 // Las hojas se inscriben en el lateral existente, sin perforar el paño.
 const e=frente(g,movil,pt(112.65),[109.75,-19.2])
 e.plano(.008,16,.092,.612,.046,piedra)
 e.plano(.008,16,4.223,4.64,.057,marfil)
 for(let i=0;i<28;i++)e.plano(.17+i*.562,.326+i*.562,4.36,4.53,.067,sombra)
 for(const u of [2,5.94,8.02]){
  e.plano(u-.868,u+.868,.099,3.72,.062,marfil)
  e.plano(u-.586,u+.586,.132,2.825,.079,0x232931)
  const at=i=>e.p(u+.586*Math.cos(Math.PI*i/8),2.825+.586*Math.sin(Math.PI*i/8),.079)
  for(let i=0;i<8;i++)g.tri(at(i),at(i+1),e.p(u,2.825,.079),hierro)
  for(let i=-2;i<=2;i++)e.trazo(u+.185*i,.132,u+.185*i,2.85,.031,.091,0x101519)
 }
 for(const u of [3.88,10.01]){
  e.caja(u-.86,u+.86,.49,.564,.36,.921,0x342d2c)
  e.plano(u-.86,u+.86,.56,1.061,.368,0x3e3330)
  for(const s of [-1,1])g.viga(e.p(u+.61*s,.063,.664),e.p(u+.61*s,.49,.664),.102,metal)
 }
 // Jardinera al pie de la barda, fuera del paso.
 const origen=[123.227,.38,2.699]
 g.tubo([origen[0],.096,origen[2]],origen,.582,0x986c4d,10)
 g.tubo([origen[0],.329,origen[2]],origen,.594,0xc38b63,10)
 g.tubo(origen,[origen[0],.391,origen[2]],.515,0x624b37,10)
 for(let i=0;i<7;i++){
  const t=i*.8976
  mata(g.tri,[origen[0]+.364*Math.sin(t),.39,origen[2]+.364*Math.cos(t)],.202,.25+.088*Math.sin(i*5),i,12)
 }
 for(let i=0;i<28;i++){
  const t=i*2.4,k=.17+.56*(i%8)/7,j=.38+1.3*(1-k),y=i<6?2.63:j
  const q=(s,d,Y)=>[origen[0]+s*Math.sin(t)+d*Math.cos(t),Y,origen[2]+s*Math.cos(t)-d*Math.sin(t)]
  const pie=q(0,.035,.39),punta=q(.052,k,y),m=q(0,k*.396,.38+(y-.38)*.57)
  for(const l of [-1,1]){
   const ala=q(l*.091,k*.46,m[1])
   const c=l>0?0x819556:0x435e3b
   g.tri(ala,pie,m,c)
   g.tri(m,punta,ala,c)
  }
 }
}

export function dibujar(g,movil){
 barra(g,movil)
 esquina(g,movil)
 club(g,movil)
 colegio(g,movil)
 pasaje(g,movil)
}
