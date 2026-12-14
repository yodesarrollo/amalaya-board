// R-001, cruce Yáñez–Obregón. Capa de presentación, sin geometría de colisión.
// Ninguna cota procede de medir la foto. Las repeticiones se apoyan en los
// ejes existentes del modelo y son una hipótesis de acabado, no de deslinde.
const rosa=0xd69982, sombra=0x9a6353, cal=0xf0e4cc, hierro=0x526064

function frente(g,[x,z],[X,Z]){
 const angulo=Math.atan2(Z-z,X-x),u=Math.cos(angulo),v=Math.sin(angulo)
 const p=(a,y,b)=>[x+a*u-b*v,y,z+a*v+b*u]
 const lamina=(a,b,y,Y,d,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,Y,d),p(a,Y,d),k)
 const caja=(a,b,y,Y,d,D,k)=>g.caja(p((a+b)/2,(y+Y)/2,(d+D)/2),b-a,Y-y,D-d,k,angulo)
 return {p,lamina,caja,angulo,L:Math.hypot(X-x,Z-z)}
}

// B1-07. Las tres casetas y la barda del fondo siguen siendo los únicos
// volúmenes. En el costado sólo hay tramos calados y sus montantes.
function portico(g,movil){
 const corto=frente(g,[-89.4,8.9],[-89.4,1.6])
 const linea=g.hilo||((a,b,w,k)=>{
  const v=([x,y,z])=>Math.abs(b[1]-a[1])>.1?[x,y,z+w]:[x,y+w,z]
  g.quad(a,b,v(b),v(a),k)
 })
 function reja(f,c,r,d){
  const p=(x,y)=>f.p(c+x,y,d)
  for(const j of [-1,0,1]){
   const x=j*r*.52
   linea(p(x,.17),p(x,2.55+Math.sqrt(r*r-x*x)),.034,cal)
  }
  for(let i=0;i<10;i++){
   const y=.24+i*.272
   linea(p(-r,y),p(r,y),.035,0xe6e2d0)
  }
 }
 // Realzar la cara clara de las rejas que ya tienen fondo gris.
 for(const c of [.61,1.72,3.08,4.46,5.93])reja(corto,c,.34,.16)

 // 09-caseta-café, esquina NE. El borde interior de C01 sigue la
 // dirección de VISUAL_FIT hasta la cota en planta de 09-barda-norte.
 // Mantener el retiro de la esquina y dejar libres el encuentro con la
 // barda y una interrupción entre los tramos, sin cubrir el patio.
 const dz=-22.01-1.6
 const f=frente(g,[-89.4,1.6],[-89.4+dz*1.969/44.597,-22.01])
 const modulo=f.L/17
 for(const [inicio,n] of [[0,8],[9,7]]){
  const a=inicio*modulo,b=a+modulo*n
  f.caja(a,b,3.04,3.90,-.055,.112,rosa)
  f.caja(a,b,3.90,4.05,-.075,.17,cal)
  f.lamina(a,b,3.80,3.88,.115,0xb57c67)
  for(let j=0;j<=n;j++){
   const x=a+j*modulo,r=.405
   const izq=j?x-modulo/2+r:x,der=j<n?x+modulo/2-r:x
   f.caja(izq,der,.09,3.04,-.055,.111,rosa)
   f.lamina(izq,der,.11,.25,.116,0xbb806b)
   if(j===n)continue
   const c=x+modulo/2
   reja(f,c,r,.064)
   // Intradós de los arcos. Cada enjuta termina en la trabe superior.
   const pasos=movil?6:10
   const curva=(i,d)=>f.p(c-r*Math.cos(Math.PI*i/pasos),2.55+r*Math.sin(Math.PI*i/pasos),d)
   const tope=i=>f.p(c-r*Math.cos(Math.PI*i/pasos),3.04,.111)
   for(let i=0;i<pasos;i++){
    const v=curva(i,.111),w=curva(i+1,.111)
    g.quad(v,w,tope(i+1),tope(i),rosa)
    g.quad(v,curva(i,-.055),curva(i+1,-.055),w,sombra)
   }
  }
 }

 // La trabe del acceso recorre la distancia entre las jambas existentes.
 // Un segundo canto y sus retornos dan espesor al dintel sin tender losa.
 const paso=frente(g,[-106.70,9.31],[-99.96,9.19])
 paso.caja(0,paso.L,3.03,3.18,-.69,.154,sombra)
 paso.caja(0,paso.L,3.17,3.87,-.69,-.355,0xb87960)
 paso.caja(0,paso.L,3.87,4.05,-.69,-.365,cal)
 paso.lamina(0,paso.L,3.13,3.23,.157,rosa)
 for(const f of [
  frente(g,[-106.6,11.3],[-106.7,8.6]),
  frente(g,[-100.2,2.9],[-100,9.2])
 ]){
  f.lamina(0,f.L,.1,3.04,.054,0xb77761)
  f.lamina(0,f.L,.1,.4,.057,sombra)
  f.caja(0,f.L,3.04,3.18,.055,.23,0xad6c58)
  f.lamina(0,f.L,3.18,3.87,.054,rosa)
 }
 // Borde del acceso remetido bajo la marquesina del cuerpo café.
 const sur=frente(g,[-97.4,9],[-89.4,8.9])
 sur.caja(0,4.98,3.02,3.86,.277,.60,rosa)
 sur.caja(0,4.98,2.97,3.06,.11,.61,sombra)
 sur.caja(0,4.98,3.86,4.05,.128,.64,cal)
 sur.lamina(.04,2.65,1.94,2.98,.133,0xb4715b)
 for(const [a,b] of [[.04,.75],[1.25,2.65]])sur.lamina(a,b,.11,1.94,.133,0xba7960)
 for(const a of [.75,1.18])sur.caja(a,a+.07,.1,1.93,.13,.224,sombra)
 sur.caja(.75,1.25,1.91,1.99,.13,.224,sombra)
 // El retorno se interna por el eje de la cara oriental de la caseta
 // poniente, sin atravesar la entrada. Termina antes del trasdós de la
 // caseta blanca. La profundidad visual se contrastó desde P01 y P01a.
 const retorno=frente(g,[-106.70,8.60],[-106.89,3.47])
 retorno.caja(0,retorno.L,.005,3.87,-.127,.054,0xd58b71)
 retorno.lamina(0,retorno.L,.08,.42,.058,0xb27663)
 retorno.caja(0,retorno.L,3.87,4.05,-.149,.113,cal)
 const fondo=frente(g,[-120.71,-13.56],[-92.51,-22.01])
 fondo.lamina(0,fondo.L,.1,2.35,.018,0xd4ad93)
 // Hilera junto a la caseta poniente, fuera del paso.
 const oeste=frente(g,[-111,11.6],[-106.6,11.3])
 for(let i=0;i<5;i++){
  const p=h=>oeste.p(.13+i*1.03,h,.72)
  g.tubo(p(.09),p(.86),.071,0x5b5651,movil?5:8)
 }
}

export function dibujar(g,movil){
 portico(g,movil)
 galeria(g,movil)
 cruce(g,movil)
 tendido(g,movil)
 vuelta(g,movil)
 const muro=estacionamiento(g,movil)
 cartel(g,muro,9.60,10.66,false)
 cartel(g,muro,21.15,9.4,true)
}

// OB-01. El extremo del murete, el poste de la hoja móvil y el primero
// del muro blanco son los de lote50-obregon. El retén en ángulo se apoya
// en la coronación existente del murete poniente del estacionamiento.
function estacionamiento(g,movil){
 const f=frente(g,[-85.22,33.51],[-53.67,30.11])
 const acero=0x98a3a0
 function tejido(p,largo,h,paso){
  for(let i=-h;i<largo;i+=paso){
   const a=Math.max(0,-i),b=Math.min(h,largo-i)
   if(b-a<.02)continue
   for(const s of [1,-1]){
    const v=(y,d=0)=>p(i+y,s===1?y+d:h-y+d)
    if(g.hilo)g.hilo(v(a),v(b),.009,0x818e8f)
    else g.quad(v(a),v(a,.012),v(b,.012),v(b),acero)
   }
  }
 }
 const esquina=frente(g,[-89.2,34.1],[-90.7,62.9])
 const largo=8.15
 esquina.caja(0,largo,2.08,2.13,-.026,.026,acero)
 for(let i=0;i<=3;i++){
  const u=largo*i/3
  esquina.caja(u-.034,u+.034,.485,2.17,-.034,.034,acero)
 }
 tejido((x,y)=>esquina.p(x,y+.5,0),largo,1.58,.196)
 // Tramo fijo sobre zócalo claro, después dos bastidores calados.
 f.caja(0,2.79,.21,.45,-.031,.185,0xd8d8cc)
 f.caja(0,2.79,2.09,2.145,.014,.086,acero)
 tejido((x,y)=>f.p(x+.06,y+.45,.053),2.73,1.64,.24)
 tejido((x,y)=>f.p(x+6.14,y+.27,.083),3.37,1.86,.36)
 for(const x of [2.79,6.14,9.51]){
  f.caja(x-.061,x+.061,2.16,2.29,-.001,.145,acero)
  for(const y of [.43,1.82])f.caja(x-.085,x+.085,y,y+.079,-.018,.15,acero)
 }
 // Pies contrastados y cartabones sobre el primer pórtico de la cubierta.
 // Se toman los ejes ya revisados por plan-review-refinement.js
 // en las dos bases del pórtico poniente, con su ligera oblicuidad.
 const soporte=frente(g,[-79.45,33.425],[-77.875,38.8])
 for(const d of [0,soporte.L]){
  soporte.caja(d-.104,d+.104,.155,.48,-.105,.105,0xe2ae3b)
  soporte.caja(d-.085,d+.085,.48,1.6,-.081,.081,0x40769b)
  const t=d===0?.19:.81
  g.viga(soporte.p(d,2.23,0),soporte.p(t*soporte.L,3.25+.23*t,0),.092,0xd8dbcf)
 }
 return f
}

function cruce(g,movil){
 const acera=movil?.10:.09,via=movil?.05:.025
 const p=(x,h,d=0)=>[x,h,29.877-.07278*(x+92.492)+d]
 // Remate del canto rojo hasta la vuelta y juntas en la base del fuste.
 for(const [x,X] of [[-92.492,-92.42],[-86.2,-85.42],[-85.42,-84.6]]){
  g.quad(p(x,via,-.019),p(X,via,-.019),p(X,acera+.007,-.019),p(x,acera+.007,-.019),0x8e5f55)
  g.quad(p(x,acera+.007,-.019),p(X,acera+.007,-.019),p(X,acera+.007,.114),p(x,acera+.007,.114),0xa7665a)
 }
 for(let x=-92.45;x<-85;x+=.79){
  const h=acera+.011
  g.quad(p(x,h,-.019),p(x+.022,h,-.019),p(x+.022,h,.15),p(x,h,.15),0x6c5247)
 }
 // En P01 el fuste se proyecta en la columna 229 de 574, en P01a
 // en la 375. Se conserva el eje y el tendido de ambas vistas.
 const poste=h=>[-88.53,h,30.62]
 g.tubo(poste(acera),poste(acera+.045),.253,0x746f65,10)
 for(const h of [.35,1.11,1.33,2.09,2.18])g.tubo(poste(h),poste(h+.027),h<1.4?.169:.157,0x4c4e4e,8)
 g.viga([-88.64,.16,30.507],[-88.64,2.2,30.513],.034,0x43484a)
 // Sobre la huella ya adoquinada: encuentro irregular con la mezcla
 // oscura, piezas desfasadas y el parche que rodea el registro existente.
 const q=(x,v,h=.011)=>[x,via+h,25.24-.073*(x+78)+v]
 const gris=0x656563
 const z=-3.52
 g.quad(q(-81.61,z),q(-76.34,z),q(-76.34,-.4),q(-81.61,.84),gris)
 for(let i=0;i<21;i++){
  const x=-81.6+i*.25,y=.91-i*.059
  g.quad(q(x,y-.26,.012),q(x+.25,y-.26,.012),q(x+.25,y+.145,.012),q(x,y+.145,.012),[0x676865,0x696966,0x676766,0x6b6967][i%4])
 }
 for(let i=0;i<22;i++){
  const x=-81.61+i*.239
  g.quad(q(x,3.44),q(x+.229,3.44),q(x+.229,3.72),q(x,3.72),i%3===0?0x73716b:0x656561)
 }
 const anillo=(i,r)=>[-80.018+r*Math.cos(i*Math.PI/8),via+.013,28.087+r*Math.sin(i*Math.PI/8)]
 for(let i=0;i<16;i++){
  const r=j=>.57+.075*Math.sin(j*Math.PI*3/4)
  g.quad(anillo(i,.422),anillo(i+1,.422),anillo(i+1,r(i+1)),anillo(i,r(i)),0x605f5c)
 }
}

// Rotulación original sobre los dos paños bajo el alero. El título es el
// dato legible. Dibujos y signos son propios, los trazos cortos expresan
// densidad y distribución del texto menor sin inventar frases ni teléfonos.
const trazos={
 E:'20000222 0111',L:'000222',I:'0010 0222 1012 1020',
 M:'0200112022',P:'0200202101',A:'02002022 0121',
 R:'0200202101 1122',C:'20000222'
}
function cartel(g,f,desde,ancho,este){
 const blanco=0xf7f7ef,azul=0x2173b6,mar=0x498db6,noche=0x203952,plata=0xd0dae0
 const tinta=0x2c3945,piel=0xd09978,ocre=0xe6ad49
 // x crece hacia la derecha del lector que mira al sur.
 const p=(x,y,i)=>f.p(desde+ancho-x,y,-.044-.0023*i)
 const panel=(x,X,y,Y,k,i)=>g.quad(p(x,y,i),p(X,y,i),p(X,Y,i),p(x,Y,i),k)
 function dibujo(k,i,...v){
  const a=j=>p(v[j],v[j+1],i)
  for(let j=2;j<v.length-2;j+=2)g.tri(a(0),a(j),a(j+2),k)
 }
 function trazo(x,y,X,Y,w,k,i){
  const t=.5*w/Math.hypot(X-x,Y-y),u=(Y-y)*t,v=(x-X)*t
  dibujo(k,i,x-u,y-v,x+u,y+v,X+u,Y+v,X-u,Y-v)
 }
 function disco(x,y,r,k,i,h=r){
  const a=j=>p(x+r*Math.cos(j*Math.PI/4),y+h*Math.sin(j*Math.PI/4),i)
  for(let j=1;j<7;j++)g.tri(a(0),a(j),a(j+1),k)
 }
 function titulo(x,y,w,h,k){
  const u=w/34
  for(const letra of 'EL IMPARCIAL'){
   if(letra===' '){x+=2*u;continue}
   for(const serie of trazos[letra].split(' ')){
    for(let j=0;j<serie.length-2;j+=2){
     const a=x+u*serie[j],b=y-h*serie[j+1]/2
     const A=x+u*serie[j+2],B=y-h*serie[j+3]/2
     const dx=.024*Math.sign(A-a),dy=.024*Math.sign(B-b)
     trazo(a-dx,b-dy,A+dx,B+dy,h*.23,k,2)
    }
   }
   x+=3*u
  }
 }
 function renglon(x,y,h,k,anchos){
  for(const w of anchos){
   panel(x,x+w,y,y+h,k,3)
   panel(x,x+w*.92,y-h*.44,y-h*.27,k,3)
   x+=w+.09
  }
 }
 panel(0,ancho,.185,1.99,blanco,0)
 // Perfil exterior y división de la junta blanca bajo el remate.
 panel(0,.026,.21,1.96,plata,1)
 panel(ancho-.03,ancho,.21,1.96,plata,1)
 if(!este){
  const x=ancho-4.22
  const tonos=[azul,0xd05d52,0xad5790,tinta,0x74a246,0x5bafca,0x9dbfd5]
  for(const [j,k] of tonos.entries()){
   const a=x+.38+j*.51
   disco(a,1.723,.118,k,1)
   if(j%2===0)disco(a,1.734,.047,blanco,2)
   else dibujo(blanco,2,a-.044,1.785,a-.044,1.674,a+.056,1.73)
  }
  titulo(x+.17,1.414,3.37,.239,azul)
  renglon(x,.881,.093,tinta,[.28,1.72,.85])
  renglon(x,.594,.093,noche,[.32,.26,1.26,.27,.99])
  renglon(x+.63,.315,.052,tinta,[.29,.43,.39,.93])
  // Composición digital. Deporte al fondo y figura leyendo en primer plano.
  panel(.59,4.96,.58,1.48,noche,1)
  panel(.72,4.85,.66,1.405,mar,2)
  dibujo(0x376981,3,.73,.67,.73,1.37,2.44,.95,3.25,.67)
  dibujo(0x7fadb6,3,2.1,.67,3.27,1.4,4.84,1.4,4.84,.67)
  panel(3.42,5.16,.71,1.66,azul,4)
  panel(3.52,5.07,.79,1.58,noche,5)
  disco(4.62,1.19,.201,mar,6)
  dibujo(blanco,7,4.565,1.30,4.565,1.08,4.75,1.186)
  dibujo(plata,4,1.01,.66,1.34,1.013,1.65,1.053,1.97,.66)
  disco(1.52,1.149,.127,piel,5,.15)
  dibujo(noche,6,1.32,1.205,1.45,1.36,1.59,1.35,1.84,1.224)
  trazo(1.73,.888,2.043,1.105,.12,piel,5)
  trazo(2.022,1.166,2.69,.84,.053,ocre,6)
  disco(2.27,1.248,.079,blanco,7)
  panel(.56,3.42,.317,.492,azul,4)
  for(let j=0;j<4;j++)panel(.68+j*.59,1.16+j*.59,.355,.436,plata,5)
  dibujo(0x2d303e,7,3.02,.212,3.1,.89,3.76,.884,3.91,.212)
  disco(3.45,1.536,.305,0x302838,8,.35)
  dibujo(0x302838,8,3.36,1.66,3.741,1.568,3.917,1.05,3.324,1.05)
  dibujo(0xdacbb0,9,3.05,.822,3.061,1.185,3.29,1.42,3.71,1.346,3.8,.825)
  dibujo(0xf4e5c9,10,3.084,1.051,3.19,1.277,3.645,1.229,3.75,.885)
  disco(3.335,1.55,.162,piel,11,.203)
  dibujo(0x3f3033,12,3.127,1.60,3.27,1.829,3.56,1.774,3.52,1.52)
  trazo(3.647,1.037,3.417,.938,.136,piel,11)
  trazo(3.417,.938,2.873,1.124,.128,piel,11)
  trazo(2.837,1.028,2.666,1.35,.112,noche,12)
  disco(2.84,1.11,.091,piel,13)
 }else{
  titulo(4.39,1.64,3.73,.254,azul)
  renglon(4.48,1.105,.069,0x9c5748,[1.15,.47,1.13])
  renglon(4.97,.887,.071,0x9c5748,[.70,.39,.929])
  renglon(4.038,.437,.052,tinta,[.87,.4,.22,1.14,.78])
  disco(7.848,1.035,.122,ocre,4)
  trazo(7.823,.95,7.93,.805,.033,0xbe7244,5)
  // Otra pauta para el paño oriental. Portada inclinada y dos dispositivos.
  dibujo(plata,1,.81,.44,1.01,1.72,2.62,1.665,2.46,.325)
  dibujo(blanco,2,.91,.503,1.09,1.66,2.50,1.608,2.38,.387)
  trazo(1.178,1.547,2.431,1.484,.127,0xa84942,3)
  dibujo(mar,3,1.113,1.03,1.155,1.401,2.02,1.373,1.993,.997)
  for(let j=0;j<4;j++)trazo(1.104,.922-.114*j,1.932,.88-.114*j,.034,tinta,4)
  dibujo(noche,4,2.701,.542,2.963,1.764,3.921,1.671,3.714,.468)
  dibujo(plata,5,2.803,.603,3.023,1.672,3.84,1.606,3.64,.553)
  trazo(3.079,1.478,3.712,1.409,.144,azul,6)
  for(let j=0;j<4;j++)trazo(3.087,1.232-.14*j,3.563,1.173-.14*j,.045,0x507386,6)
  dibujo(tinta,7,1.697,.53,1.821,1.392,3.435,1.201,3.268,.428)
  dibujo(blanco,8,1.79,.583,1.907,1.311,3.331,1.144,3.172,.498)
  trazo(1.945,1.173,3.23,1.052,.148,mar,9)
  dibujo(0x34597b,9,1.905,.655,1.98,1.022,2.534,.973,2.47,.611)
  for(let j=0;j<3;j++)trazo(2.66,.864-j*.104,3.13,.833-j*.104,.038,tinta,9)
  dibujo(0x8698a2,10,1.43,.379,1.697,.53,3.268,.428,2.988,.267)
 }
}

// En P01 (45°), P01a (10°) y P02 (355°) la esquina tras los dos
// troncos cae junto al borde interior de C30. El otro extremo enlaza
// con el primer arco grande del ISC-58. Perfil exento sin techo, detrás
// de la alineación de árboles. Las luces y el retorno son estimaciones.
function galeria(g,movil){
 const esquina=[-76.74,4.64]
 const f=frente(g,esquina,[-57.26,-.105])
 const v=frente(g,[-77.68,-8.44],esquina)
 for(const [e,n] of [[f,14],[v,9]]){
  const paso=e.L/n,r=.422
  e.caja(0,e.L,3.04,3.93,-.074,.074,rosa)
  e.caja(0,e.L,3.93,4.05,-.088,.112,cal)
  for(let j=0;j<=n;j++){
   const x=j*paso,a=Math.max(0,x-paso/2+r),b=Math.min(e.L,x+paso/2-r)
   e.lamina(a,b,.01,3.04,.074,rosa)
   for(const u of [a,b])g.quad(e.p(u,.01,.074),e.p(u,.01,-.074),e.p(u,3.04,-.074),e.p(u,3.04,.074),sombra)
   if(j===n)break
   const c=x+paso/2,t=movil?4:7
   e.lamina(c-r,c+r,.01,.86,.043,cal)
   const arco=i=>[c-r*Math.cos(i*Math.PI/t),2.55+r*Math.sin(i*Math.PI/t)]
   for(let k=0;k<t;k++){
    const [u,y]=arco(k),[U,Y]=arco(k+1)
    g.quad(e.p(u,y,.074),e.p(U,Y,.074),e.p(U,3.04,.074),e.p(u,3.04,.074),rosa)
    if(!movil)g.quad(e.p(u,y,.074),e.p(U,Y,.074),e.p(U,Y,-.074),e.p(u,y,-.074),sombra)
   }
   for(const y of [-1,0,1]){
    const d=c+y*.2
    if(g.hilo)g.hilo(e.p(d,.84,.04),e.p(d,2.91,.04),.03,cal)
    else e.lamina(d-.017,d+.017,.84,2.91,.04,cal)
   }
   for(let k=0;k<10;k++){
    const y=.935+k*.18
    if(g.hilo)g.hilo(e.p(c-r,y,.04),e.p(c+r,y,.04),.032,cal)
    else e.lamina(c-r,c+r,y,y+.033,.035,cal)
   }
  }
 }
}

// Se retiran sólo las diagonales del bastidor OB-01 (#188). Las tres
// líneas horizontales, el murete fijo y los postes quedan en su sitio.
// El nuevo tejido termina en los postes y deja un claro entre hojas.
function alambre([x,y,z]){
 const a=Math.atan2(-3.4,31.55),u=(x+85.22)*Math.cos(a)+(z-33.51)*Math.sin(a)
 const v=(z-33.51)*Math.cos(a)-(x+85.22)*Math.sin(a)
 return y>=.269&&y<=2.14&&u>=.059&&u<=9.512&&Math.abs(v-.077)<.00002
}
export function ajustar(faces,cara,hilos){
 if(!hilos)return
 for(let j=hilos.length-1;j>=0;j--){
  const [a,b,w,k]=hilos[j]
  if(k===0x657474&&w===.011&&alambre(a)&&alambre(b))hilos.splice(j,1)
 }
}
export function ajustarGL(scene){
 scene.traverse(o=>{
  if(!o.isMesh||o.userData?.lote50!=='estacionamiento'||o.geometry.index)return
  const p=o.geometry.attributes.position,idx=[]
  const hilo=j=>alambre([p.getX(j),p.getY(j),p.getZ(j)])
  for(let j=0;j<p.count;j+=3)if(!(hilo(j)&&hilo(j+1)&&hilo(j+2)))idx.push(j,j+1,j+2)
  if(idx.length&&idx.length<p.count)o.geometry.setIndex(idx)
 })
}

function tendido(g,movil){
 // Extremos dentro de C08. El cruce de las vistas de P01 y P01a
 // da el rumbo del segundo apoyo, su distancia queda estimada.
 const a=[-88.53,30.62],b=[-94.38,63.28]
 const sur=(h,d=0)=>[b[0]+d,h,b[1]]
 g.tubo(sur(.09),sur(8.85),.16,0x8e9290,6,.085)
 g.caja(sur(8.27,.35),2.17,.12,.11,hierro)
 function hilo(A,B,w){
  if(g.hilo)return g.hilo(A,B,w,0x424846)
  for(const e of [0,1]){
   const lado=p=>p.map((n,i)=>i===e?n+w:n)
   g.quad(A,B,lado(B),lado(A),0x45494a)
  }
 }
 for(const [d,h,flecha,w] of [[-.56,8.34,.82,.018],[.35,8.34,.91,.021],[1.26,8.34,.95,.019],[.10,6.91,1.2,.046],[.11,6.78,1.37,.023]]){
  const p=t=>[a[0]+d+t*(b[0]-a[0]),h-4*t*(1-t)*flecha,a[1]+t*(b[1]-a[1])]
  for(let j=0;j<9;j++)hilo(p(j/9),p((j+1)/9),w)
 }
 // Grapa y bucle visible en la acometida.
 const q=[[-88.53,4.59,30.62],[-88.81,4.58,30.37],[-89.07,4.65,30.20],[-89.33,5.23,29.89]]
 for(let i=1;i<q.length;i++)hilo(q[i-1],q[i],.033)
 hilo(q[3],[-88.53,6.77,30.62],.025)
}

function vuelta(g,movil){
 const h=(movil?.10:.09)+.015
 const a=(x,v)=>[x,h,29.877-.07278*(x+92.492)+v]
 // Transición de color en la acera existente, sin cambiar su rasante.
 const l=a(-92.492,-.028),r=a(-87.695,-.028)
 const pie=([x,y,z])=>[x,movil?.05:.025,z]
 g.quad(l,r,a(-87.695,.147),a(-92.492,.147),0xbfb49f)
 g.quad(l,r,pie(r),pie(l),0xb0aa9d)
 const p=(i,r,dy=0)=>[-87.695-r*Math.sin(Math.PI*i/12),h+.003+dy,30.665-r*Math.cos(Math.PI*i/12)]
 for(let i=0;i<6;i++){
  const H=i=>.058*Math.sin(Math.PI*i/9)
  const q=(j,r)=>p(j,r,H(j))
  g.quad(q(i,1.155),q(i+1,1.155),q(i+1,.986),q(i,.986),i%2?0x9b5f57:0x985d54)
  for(const d of [1.155,.986])g.quad(q(i,d),q(i+1,d),p(i+1,d,-.015),p(i,d,-.015),0x763f3c)
 }
 g.quad(p(6,1.155,.051),p(6,.986,.051),p(6,.986,-.015),p(6,1.155,-.015),0x8a4c47)
 const z=x=>25.24-.073*(x+78),y=(movil?.05:.025)+.007
 for(let j=0;j<5;j++){
  const x=-81.6-(j+1)*.25,v=1.23+j*.29
  const q=(u,d)=>[x+u,y,z(x+u)+d]
  g.quad(q(0,v),q(.239,v),q(.239,3.66),q(0,3.66),j%2?0x676666:0x6d6a66)
  for(let k=0;k<4;k++){
   const t=3.47-k*.25
   if(t<v)break
   if(g.hilo)g.hilo(q(0,t),q(.239,t),.011,0x504f4d)
  }
 }
}
