// Garmendia · Serdán, P01–P03a. Estudio de fachadas, sin modificar plantas.
// Paños en el sentido de lectura de la calle. d positivo hacia la cámara.
import {colorFollaje} from './follaje.js'

const cal=0xece5d7,arena=0xc19a68,ocre=0x967147,tinta=0x292a2b,marfil=0xf6f3ec
function frente(g,x,z,X,Z,vuelo=()=>0){
 const l=Math.hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l
 const p=(t,h,d=0)=>[x+t*u-v*(d+vuelo(t)),h,z+t*v+u*(d+vuelo(t))]
 function f(a,b,h,H,d,c){
  if(g.hilo&&b-a<.066&&H-h>.25)return g.hilo(p((a+b)/2,h,d),p((a+b)/2,H,d),b-a,c)
  if(g.hilo&&H-h<.061&&b-a>.45)return g.hilo(p(a,(h+H)/2,d),p(b,(h+H)/2,d),H-h,c)
  g.quad(p(a,h,d),p(b,h,d),p(b,H,d),p(a,H,d),c)
 }
 const piso=(a,b,h,d,D,c)=>g.quad(p(a,h,d),p(a,h,D),p(b,h,D),p(b,h,d),c)
 const lado=(a,h,H,d,D,c)=>g.quad(p(a,h,d),p(a,h,D),p(a,H,D),p(a,H,d),c)
 function trazo(a,h,b,H,w,d,c){
  const n=.5*w/Math.hypot(b-a,H-h),i=(b-a)*n,j=(H-h)*n
  if(g.hilo&&w<.131)return g.hilo(p(a-.35*i,h-.35*j,d),p(b+.35*i,H+.35*j,d),w,c)
  g.quad(p(a-j-.4*i,h+i-.4*j,d),p(a+j-.4*i,h-i-.4*j,d),
         p(b+j+.4*i,H-i+.4*j,d),p(b-j+.4*i,H+i+.4*j,d),c)
 }
 function alero(a,b,h,H,d,D,c,s){
  f(a,b,h,H,D,c)
  piso(a,b,h,d,D,s)
  lado(a,h,H,d,D,c)
  lado(b,h,H,d,D,c)
  piso(a,b,H,d,D,c)
 }
 return {p,f,piso,lado,trazo,alero,l}
}
function perfil(g,a,b,w,c){
 if(g.hilo)g.hilo(a,b,w,c)
 else g.viga(a,b,w,c)
}
// Tipografía de trazo propia. Los rótulos identifican el frente visible
// en el archivo, sin reproducir marcas gráficas.
const letras={
 A:'041024/0222',B:'0400202202/222404',C:'20000424',D:'04001021231404',
 E:'20000424/0222',F:'040020/0222',G:'200004242212',I:'1014',J:'0020240403',L:'000424',
 M:'0400122024',N:'04002420',O:'0004242000',P:'0400202202',R:'0400202202/1224',
 2:'002022020424',4:'000323/2024',T:'0020/1014',U:'00042420',X:'0024/0420'
}
function texto(m,t,x,y,w,h,d,c){
 const a=w/t.length
 for(const [i,k] of [...t].entries()){
  if(k===' ')continue
  const punto=j=>[x+a*(i+.16+.34*j[0]),y+h*(.93-.215*j[1])]
  for(const s of letras[k].split('/')){
   for(let j=2;j<s.length;j+=2){
    const b=punto(s.slice(j-2,j)),e=punto(s.slice(j,j+2))
    if(k==='A'&&s==='0222'){
     b[0]+=.143*a
     e[0]-=.143*a
    }
    m.trazo(...b,...e,Math.min(.206*a,.18*h),d,c)
   }
  }
 }
}
function cortina(m,x,w,h,d,n){
 m.f(x-w,x+w,.12,h,d,tinta)
 m.f(x-w+.063,x+w-.063,.16,h-.132,d+.015,0x9fa3a3)
 for(let j=1;j<n;j++){
  const y=.16+(h-.29)*j/n
  m.f(x-w+.06,x+w-.06,y,y+.031,d+.032,0x383d42)
 }
 m.f(x-w,x+w,h-.157,h-.054,d+.057,0x777b79)
}
// C31/69 al norte y C31/70 al sur. Dejar libre el paso de acceso entre
// ambos testeros. Las piezas de ladrillo sólo modulan el zócalo.
function estacionamiento(g,movil){
 const borde=(x,z,X,Z)=>{
  const m=frente(g,x,z,X,Z),l=m.l
  m.f(.04,l-.04,.015,2.22,.064,0x95664f)
  m.f(.04,l-.04,2.22,2.35,.09,0x51433e)
  const n=movil?11:21
  for(let j=1;j<n;j++)m.f(.04,l-.04,2.21*j/n,2.21*j/n+.022,.081,0xb1947a)
  const a=Math.round(l/3.4)
  for(let j=0;j<a;j++){
   const u=j*l/a
   m.f(u,u+.15,.05,2.23,.106,0xada798)
  }
  return m
 }
 const norte=borde(6.15,-147.65,34.85,-154.4)
 const sur=borde(36.2,-141.95,26.1,-140.15)
 borde(26.1,-138.7,15.4,-136.05)
 borde(10.85,-132.3,11.4,-140.9)
 borde(11.4,-140.9,6.95,-146.1)
 borde(6.95,-146.1,6.15,-147.65)
 borde(26.1,-140.15,26.1,-138.7)
 sur.f(0,sur.l,4.58,4.87,.055,0x8a8478)
 for(const s of [.08,2.35,5.32,7.83,9.98])sur.f(s,s+.145,2.31,4.6,.06,0x908779)
 // Estructura de estacionamiento metálica, sin cerrar los laterales.
 norte.piso(1.9,28.73,2.75,.09,4.94,0x928b7c)
 norte.f(1.9,28.73,2.53,2.81,4.94,0x817a6e)
 norte.f(1.9,28.73,2.78,2.87,4.95,0x574336)
 norte.lado(28.73,2.56,2.82,.09,4.94,0x695548)
 norte.f(1.9,28.73,2.44,2.56,4.83,0xa9aa9d)
 for(const d of [.53,2.55,4.11])norte.f(1.92,28.71,2.64,2.76,d,0x5d5049)
 for(const s of [2.04,8.66,15.31,21.85,28.58]){
  g.caja(norte.p(s,1.33,4.77),.21,2.66,.21,0x9b9fa0,-.23)
  norte.lado(s,2.55,2.75,.09,4.83,0x5a4437)
  norte.f(s-.17,s+.17,.03,.54,4.89,0xccac57)
  for(const k of [-1,1])norte.lado(s+.17*k,.03,.54,4.61,4.89,0xc0a265)
  norte.trazo(s-.13,.16,s+.13,.43,.104,4.91,tinta)
 }
 const m=frente(g,34.85,-154.4,29.35,-182.75)
 m.f(.03,25,.08,2.86,.08,0xb9ad7d)
 m.f(.03,25,.09,.67,.11,0x335243)
 cortina(m,2.18,2.04,2.73,.14,movil?7:16)
 for(const [x,w,b] of [[5.51,.76,.15],[8.9,1.66,.7],[12.54,.69,.15],[15.5,1.66,.7],[18.83,.75,.15],[21.66,1.42,.66]]){
  m.f(x-w,x+w,b,2.68,.146,0x544f47)
  for(let j=-w;j<w;j+=.214)m.f(x+j,x+j+.047,b,2.68,.173,0xbbb8ad)
  m.f(x-w,x+w,1.09,1.15,.196,0xd7d2c6)
 }
 m.alero(.005,24.39,2.76,3.01,.02,1.06,0x9d3236,0x5a3533)
 m.alero(.025,24.36,3.01,4.28,.025,.42,0x982d38,0x623a3a)
 m.f(.04,24.34,4.28,5.14,.105,0x674a47)
 for(let j=.08;j<24.29;j+=movil?.41:.28)m.f(j,j+.05,4.26,5.15,.43,0xd3c6ad)
 m.f(.01,24.38,5.1,5.16,.443,0xe1d6c0)
 m.f(.01,24.38,5.17,6.2,.103,0x874943)
 // Retorno de la terraza sobre el estacionamiento.
 norte.f(23.23,norte.l-.05,4.59,5.95,.117,0x674745)
 norte.f(23.20,norte.l-.04,5.94,6.165,.191,0x934444)
 for(let j=0;j<12;j++)norte.f(24.01+j*.405,24.059+j*.405,4.61,5.92,.17,0xa3a09c)
}

// El terreno de la cámara exterior P01 queda fuera de las unidades del
// inventario hacia el NE. Sólo se sugiere el alzado que enlaza el vértice
// NO de #58, sin inferir un fondo, crear un techo ni ocupar el paso.
function boletin(g,movil){
 const azul=0x708eb2,gris=0x9fb5cc,ciego=0xe8ebed
 const m=frente(g,43.58,-170.10,47.74348,-149.5189,s=>1.57*Math.sin(s*Math.PI/21))
 const tramos=[0,3.43,6.8,10.3,13.73,17.32,m.l]
 for(let j=1;j<tramos.length;j++){
  const a=tramos[j-1],b=tramos[j]
  m.f(a,b,.03,2.49,0,azul)
  m.f(a,b,2.47,7.86,0,ciego)
  m.f(a,b,2.77,4.03,.14,0x8ca6bf)
  m.f(a,b,4.03,4.11,.23,0x788da3)
  m.f(a,b,5.15,6.49,.032,0x4c4e56)
  for(let i=0;i<=(movil?5:9);i++){
   const y=5.158+i*(movil?.247:.142)
   m.f(a,b,y,y+.073,.089,0x81828c)
  }
  m.f(a,b,7.66,7.81,.046,0x8094a8)
  m.piso(a,b,2.26,0,.91,0x506482)
  m.f(a,b,2.26,2.55,.91,azul)
  m.piso(a,b,2.55,0,.91,gris)
  m.f(a,a+.237,.035,2.3,.206,ciego)
  m.lado(a,.035,2.3,0,.206,0x8a9bb0)
  m.lado(a+.237,.035,2.3,0,.206,0x8a9bb0)
  const x=(a+b)/2+.103
  if(j===4){
   m.f(x-1.01,x+1.01,.04,2.27,.08,0x806234)
   m.f(x-.89,x+.89,.13,2.23,.11,0x373737)
   m.f(x-.04,x+.04,.13,2.22,.13,0xbabbaf)
   m.piso(x-1,x+1,.127,.05,.94,0xb6945f)
   m.f(x-1,x+1,.04,.127,.94,0x917046)
  }else{
   m.alero(x-1.135,x+1.135,.85,1.93,.015,.198,ciego,0x4a6176)
   m.f(x-1.018,x+1.018,.977,1.81,.217,0x394d5b)
   m.f(x-.99,x+.99,1.03,1.36,.238,0x748891)
   for(let i=0;i<4;i++){
    const z=x-.82+i*.432
    m.f(z,z+.25,1.02,1.19+.067*((i+j)%3),.26,[0xd2b355,0x8699a9,0xcac7bd,0x516263][i])
   }
  }
 }
 for(const s of [0,m.l-.31])m.f(s,s+.31,.04,7.86,.22,azul)
 // Retorno de la cornisa y pilastras en los extremos del alzado.
 m.alero(.08,.57,.034,7.87,.012,.352,azul,0x415a77)
 m.alero(m.l-.46,m.l,.034,7.87,.012,.352,azul,0x415a77)
 m.lado(m.l,2.26,2.55,0,.91,azul)
 m.lado(0,2.26,2.55,0,.91,azul)
 texto(m,'BOLETIN OFICIAL',6.64,3.058,9.12,.74,.252,0xb7382c)
 m.trazo(9.94,3.804,10.062,3.91,.053,.254,0xb7382c)
}
function casa(g,movil){
 // Distancias de C31_70, referidas a la esquina de Serdán. Los dos
 // costados tienen ejes de 4, 10 y 16 m medidos desde el extremo opuesto.
 const lateral=frente(g,40.55,-121.8,36.2,-141.95)
 const serdan=frente(g,19,-117.5,40.55,-121.8)
 for(const m of [lateral,serdan]){
  const l=m.l
  m.f(.09,l-.08,3.65,3.731,.234,ocre)
  m.f(.09,l-.08,4.182,4.273,.34,0xd5b582)
  for(const x of [l-4,l-10,l-16]){
   m.f(x-.94,x+.94,4.31,7,.142,arena)
   m.f(x-.773,x+.773,4.39,6.89,.164,0x49392e)
   m.f(x-.656,x+.656,4.45,6.65,.18,0x58626c)
   m.f(x-.036,x+.036,4.39,6.83,.202,0x49392e)
   m.f(x-.71,x+.71,5.89,5.97,.219,0x49392e)
   m.alero(x-1.061,x+1.061,6.89,7.034,.104,.282,arena,ocre)
   if(m===lateral){
    for(const k of [-1,1])m.trazo(x+k*1.02,7.04,x,7.58,.144,.236,ocre)
    g.tri(m.p(x-.68,7.07,.154),m.p(x+.68,7.07,.154),m.p(x,7.43,.154),0xd7bf99)
   }else{
    for(let j=0;j<7;j++){
     const arco=i=>[x+Math.cos(i*Math.PI/7),7.04+.48*Math.sin(i*Math.PI/7)]
     m.trazo(...arco(j),...arco(j+1),.13,.229,arena)
    }
   }
   m.alero(x-1.03,x+1.03,4.18,4.31,.06,.494,0xcbac80,ocre)
   for(let i=-4;i<=4;i++)m.f(x+i*.19-.022,x+i*.19+.022,4.3,5.36,.427,tinta)
   for(const h of [4.49,5.24,5.36])m.f(x-.814,x+.814,h,h+.05,.445,tinta)
   for(const s of [-1,1])m.lado(x+s*.79,5.36,5.42,.136,.444,tinta)
  }
  for(const u of [.34,m===lateral?l-12.92:l-6.88,l-.31]){
   m.f(u-.213,u+.213,.159,3.51,.224,arena)
   m.f(u-.27,u+.27,.12,.77,.274,0xb3a38a)
   m.f(u-.254,u+.254,3.44,3.61,.27,ocre)
   m.f(u-.32,u+.32,3.59,3.69,.3,arena)
  }
 }
 for(const [i,w] of [[18.56,1.325],[15.25,1.325]])cortina(lateral,lateral.l-i,w,2.76,.149,movil?16:28)
 // Señal de pintura parda en el paño bajo de P02.
 lateral.f(8.93,12.29,.93,1.24,.167,0xaf8e62)
 g.tri(lateral.p(12.22,.58,.173),lateral.p(12.22,1.57,.173),lateral.p(13.07,1.079,.173),0xaf8e62)
 // Letras caladas. El primer renglón se conserva como perfil cursivo sin
 // completar un nombre dudoso. El segundo se contrasta desde Serdán.
 for(const [d,c,k] of [[.367,0x342d29,.029],[.407,marfil,0]]){
  const trazo=(a,h,b,H,w)=>lateral.trazo(a+k,h-k,b+k,H-k,w+(k?.026:0),d,c)
  texto({trazo},'MEXICO',.77,2.86,2.43,.386,d,c)
  trazo(1.36,3.232,1.453,3.294,.047)
  const perfil=[[.79,3.45],[.92,3.595],[1.16,3.59],[1.23,3.49],[1.05,3.369],[1.02,3.485],[1.1,3.513],[1.24,3.33],[1.44,3.39],[1.54,3.55],[1.57,3.348],[1.82,3.43],[1.93,3.586],[2.01,3.562],[2,3.453],[1.88,3.342],[2.19,3.412],[2.32,3.565],[2.31,3.36],[2.52,3.402],[2.68,3.542],[2.84,3.543],[2.71,3.35],[2.91,3.403],[3.15,3.552]]
  for(let i=1;i<perfil.length;i++)trazo(...perfil[i-1],...perfil[i],.054)
 }
 for(const [x,w] of [[10.42,1.36],[16.41,1.5]])cortina(serdan,serdan.l-x,w,2.73,.124,movil?11:20)
 for(const [i,w,b,h] of [[3.45,.535,1.092,2.54],[5.99,.73,2.27,3.42],[9.4,.834,1.98,3.18],[16.84,.68,2.87,3.61]]){
  const x=lateral.l-i
  lateral.f(x-w-.181,x+w+.181,i===9.4?1.58:b-.16,h+.14,.236,arena)
  lateral.f(x-w,x+w,b,h,.254,0x4c3b30)
  lateral.f(x-w+.063,x+w-.063,b+.035,h-.06,.272,0x282726)
  for(let j=-3;j<=3;j++)lateral.f(x+j*w/4-.016,x+j*w/4+.016,b,h,.319,0x806a55)
  lateral.f(x-w,x+w,b+.31,b+.35,.331,0x8b755f)
 }
 const x=serdan.l-3.97
 for(let i=-8;i<=8;i++)serdan.f(x+i*.25-.017,x+i*.25+.017,.14,2.6,.116,0x655d52)
 for(const h of [.36,.98,1.63,2.29])serdan.f(x-2.08,x+2.08,h,h+.052,.126,0x5d5952)
 for(const i of [3.97,10.42,16.41]){
  for(let j=0;j<9;j++){
   const arco=k=>[serdan.l-i+1.11*Math.cos(k*Math.PI/9),2.69+.87*Math.sin(k*Math.PI/9)]
   serdan.trazo(...arco(j),...arco(j+1),.147,.249,arena)
  }
 }
}

// C30/29. El faldón dobla la esquina del volumen de 6.2 m y sigue los
// dos módulos acristalados de Garmendia. Las sombras de los estantes y
// reflejos se representan en capas opacas en ambos niveles de detalle.
function farmacia(g,movil){
 const garmendia=frente(g,46.312,-79.259,41.098,-106.043)
 const serdan=frente(g,41.098,-106.043,26.75,-104.2)
 const verde=0x59816e,bronce=0xc39779,ceniza=0x837a6f
 for(const m of [serdan,garmendia]){
  const oeste=m===garmendia
  const a=oeste?m.l-12.8:-.28,b=oeste?m.l+.33:11.56
  m.alero(a,b,3.23,5.92,.02,.41,bronce,0x835e4d)
  m.f(a,b,3.22,3.291,.43,0x956e56)
  m.f(b-.847,b-.24,3.71,4.42,.478,0xd0c0a5)
  m.f(b-.793,b-.28,3.784,4.358,.496,0x968472)
  texto(m,'24',b-.765,3.89,.46,.33,.523,marfil)
  texto(m,'FARMACIA GUADALAJARA',a+.91,3.734,b-a-1.94,.635,.478,marfil)
  for(let i=0;i<8;i++){
   const x=a+.63+i*(b-a-1.21)/7
   perfil(g,m.p(x,5.52,.38),m.p(x,5.79,1.34),.038,tinta)
   perfil(g,m.p(x-.089,5.76,1.33),m.p(x+.09,5.76,1.33),.094,tinta)
  }
  if(!oeste){
   m.f(.02,b,.074,3.22,.073,0xba937b)
   for(const x of [.48,3.61,7.32,10.75]){
    m.f(x-.334,x+.334,.075,3.24,.31,cal)
    for(const s of [-1,1])m.lado(x+s*.334,.075,3.23,.04,.31,ceniza)
   }
  }else{
   for(const x of [.29,3.86,7.25])m.f(m.l-x-.3,m.l-x+.3,.06,3.23,.353,marfil)
   m.f(a,m.l-7.51,.06,3.2,.118,0x6d534c)
   m.f(m.l-8.54,m.l-7.67,.16,1.05,.153,0xd1c4ad)
   for(const x of [m.l-8.49,m.l-8.08]){
    m.f(x,x+.356,.286,.347,.167,0x76685a)
    m.f(x,x+.356,.533,.72,.174,0xa4644b)
    m.f(x,x+.289,.781,.818,.177,0x947460)
   }
   m.f(a,m.l-7.51,2.66,2.72,.13,0x543c30)
  }
  const vidrios=oeste?[[m.l-2.1,1.43],[m.l-5.6,1.33]]:[[1.95,1.05],[5.8,.78],[9.16,.8]]
  for(const [idx,[x,r]] of vidrios.entries()){
   const iz=x-r,de=x+r
   const puerta=!oeste&&r>1
   m.f(iz,de,.124,3.24,.147,verde)
   m.f(iz+.03,de-.03,.238,2.61,.158,puerta?0x708378:0x606c58)
   m.f(iz+.04,de-.04,1.99,2.58,.165,0x8f9c84)
   // Relieve de perspectiva comprimida. La loseta baja desde el fondo del
   // escaparate hasta el umbral, sin cortar el volumen ni crear una planta.
   const losa=(u,t,z=0)=>m.p(x+u*(r-.032)*(1-.55*t),.243+.56*t,.299-.13*t+z)
   const suelo=(l,b,L,B)=>g.quad(losa(l,b),losa(L,b),losa(L,B),losa(l,B),0xb4a77c)
   suelo(-1,0,1,1)
   for(const k of [-1,1]){
    g.tri(losa(k,0),losa(k,1),m.p(x+k*(r-.032),.803,.169),0x988d66)
    if(oeste||puerta){
     if(k===1)for(const t of [.38,.73])g.quad(losa(-1,t,.006),losa(1,t,.006),losa(1,t+.036,.006),losa(-1,t+.036,.006),0x746b51)
     g.quad(losa(.43*k,0,.007),losa(.43*k+.022,0,.007),losa(.43*k+.022,1,.007),losa(.43*k,1,.007),0x6a6450)
    }
   }
   m.f(iz+.03,de-.03,2.56,2.665,.321,0xd2d5c6)
   if(!puerta){
    const a=iz+.049,b=x+r*(idx?.416:.154)
    const ancho=(b-a)/3
    m.f(a,b,.73,2.04,.184,0x364134)
    m.f(a,b,.652,.743,.231,0x312c24)
    for(let i=0;i<3;i++){
     const y=.762+.381*i
     m.f(a,b,y,y+.047,.239,0xd1c698)
     m.piso(a,b,y+.047,.182,.239,0x8f7b5b)
     for(let j=0;j<3;j++){
      const u=a+.047+ancho*j,v=u+ancho*.82,h=y+.244+.093*((i+j)%2)
      m.f(u,v,y+.047,h,.215,[0x905040,0x657b88,0xaeaa60,0x9e8971,0x43777c][(i*2+j+idx*3)%5])
      if(oeste){
       m.lado(v,y+.047,h,.184,.215,0x4a4c40)
       m.f(u,v,h-.105,h-.059,.22,0xbfb894)
      }
     }
    }
    // Canto en escorzo y expositor de primer término ante el pasillo.
    const q=(s,h)=>m.p(b+.177*s,h-.098*s,.186+.069*s)
    g.quad(q(0,.75),q(1,.75),q(1,1.998),q(0,1.998),0x424739)
    for(const y of [.79,1.17,1.55,1.93])g.quad(q(0,y),q(1,y),q(1,y+.055),q(0,y+.055),0xb9ae81)
    if(oeste){
     const z=de-.35
     m.f(z,de-.035,.528,1.768,.262,0x2f3b32)
     m.lado(z,.528,1.768,.181,.262,0x1e2119)
     for(let j=0;j<4;j++){
      const y=.59+j*.275
      m.f(z+.021,de-.047,y,y+.045,.27,0xaca477)
      m.f(z+.053,de-.083,y+.045,y+.212,.267,j%2?0x486781:0x793d39)
     }
    }
    m.f(x-.36,x+.12+idx*.175,1.84,2.24,.313,idx?0x8faab2:0xc3c2af)
    m.f(x-.297,x+.04,2.04,2.079,.319,0x607a74)
   }else{
    m.f(x-.78,x+.79,.8,1.86,.183,0x425645)
    m.f(x-.22,x+.56,.808,1.91,.198,0x677960)
    for(const h of [1.068,1.404,1.751]){
     m.f(x-.73,x-.205,h,h+.052,.215,0xaea983)
     m.f(x+.56,x+.838,h,h+.052,.215,0xbcac7e)
    }
    m.f(x-.63,x-.565,.226,2.565,.319,marfil)
    m.f(x+.565,x+.63,.226,2.565,.319,marfil)
    m.f(x-.63,x+.63,2.411,2.488,.321,marfil)
    m.f(x-.58,x+.58,1.157,1.21,.323,0xd8d7c9)
    for(const i of [-1,1])m.alero(x+i*.119-.022,x+i*.119+.022,1.05,1.547,.309,.365,marfil,0x676a61)
    m.piso(iz,de,.23,.17,.365,0xc5bea9)
   }
   // Brillos de cielo y de las jambas en el plano exterior del vidrio.
   for(const k of [-1,1]){
    const t=k<0?iz+.109:x+.073,u=t+r*(puerta?.46:.31),v=t+r*(puerta?.89:.8)
    g.quad(m.p(t,2.55,.297),m.p(u,2.55,.297),m.p(v,2.035,.297),m.p(v-u+t,2.035,.297),puerta?0xb1bda6:0x9ea991)
    g.tri(m.p(v-u+t,2.035,.297),m.p(v,2.035,.297),m.p(v,1.501,.297),puerta?0x859e86:0x79816c)
   }
   m.f(x-.021,x+.021,.13,2.62,.328,puerta?0xc2c8b4:0x526b5b)
   m.f(iz,de,.13,.243,.327,puerta?0xb1a78e:tinta)
  }
 }
}
function palma(g,movil,x,z,h){
 const centro=[x,h,z]
 g.tubo([x,.09,z],centro,.221,0x6c543e,movil?6:9,.19)
 g.tubo([x,h*.54,z],centro,.196,0x5c432d,movil?6:9,.332)
 for(let i=0;i<(movil?39:74);i++){
  const a=i*2.39,y=h*(.36+.56*i/(movil?39:74))
  const r=.208+.09*i/(movil?39:74)
  const bractea=(t,b,k)=>[x+(r+k)*Math.cos(a+t),y+b,z+(r+k)*Math.sin(a+t)]
  g.tri(bractea(-.64,0,-.052),bractea(.64,0,-.052),bractea(.16,.246,.077),i%3?0x745d40:0x8e6e46)
 }
 const n=movil?27:39
 for(let i=0;i<n;i++){
  const a=i*2.39,dx=Math.cos(a),dz=Math.sin(a)
  const p=(s,y,w=0)=>[x+dx*s-dz*w,h+y,z+dz*s+dx*w]
  const k=i%4,r=[.88,1.96,1.77,1.23][k],y=[-1.43,-.68,.32,1.23][k]+.36*Math.cos(i)
  const c=k?colorFollaje(2,.75+.16*k):0x615637
  const pie=p(.03,0),a1=p(r*.74,y*.62+.52,-.26),a2=p(r*.74,y*.66+.46,.31)
  g.tri(a1,a2,pie,c)
  for(let j=0;j<(movil?3:6);j++){
   const t=(j+.5)/(movil?3:6)
   const nodo=s=>a1.map((v,i)=>v+(a2[i]-v)*s)
   g.tri(nodo(t+.5/(movil?3:6)),p(r+.233*Math.sin(i+j),y,.99*(t-.5)),nodo(t-.5/(movil?3:6)),c)
  }
 }
}
function cruce(g,movil){
 // Aristas exteriores de acera #11327 y #11495. Los anclajes se retiran
 // del carril para no interrumpir las visuales del acceso y el chaflán.
 palma(g,movil,37.20,-118.71,5.69)
 palma(g,movil,52.65,-122.08,5.74)
 const verde=0x264538
 const poste=(x,z,h)=>g.tubo([x,.086,z],[x,h,z],.092,verde,movil?5:8,.061)
 // Farola de la farmacia y armario bajo en la acera opuesta.
 poste(40.19,-108.11,4.58)
 g.tubo([40.19,4.53,-108.11],[40.19,4.72,-108.11],.13,0xe6dfba,6,.261)
 g.tubo([40.19,4.72,-108.11],[40.19,4.79,-108.11],.31,verde,7,.25)
 g.caja([36.06,.698,-118.49],1.13,1.211,.63,verde,-.19)
 for(const [x,z] of [[35.26,-118.34],[36.87,-118.65]])
  perfil(g,[x,.09,z],[x,1.32,z],.113,0xc88539)
 poste(48.87,-126.42,3.35)
 const m=frente(g,48.87,-126.42,49.87,-125.42)
 m.alero(-.204,.204,2.38,3.18,-.12,.16,tinta,tinta)
 for(let i=0;i<2;i++)g.tubo(m.p(0,2.61+i*.37,.16),m.p(0,2.61+i*.37,.21),.136,i?0x582c26:0x3bf89d,8)
 poste(38.82,-119.53,4.51)
 const o=frente(g,38.82,-119.53,39.02,-120.51)
 for(const [a,b,h,H] of [[0,-.12,4.49,4.84],[-.12,-.38,4.84,4.97],[-.38,-3.43,4.97,4.97]])
  perfil(g,o.p(a,h),o.p(b,H),.105,verde)
 o.alero(-4.37,-3.21,4.74,5.22,-.11,.16,verde,tinta)
 for(let i=0;i<3;i++)g.tubo(o.p(-4.137+.353*i,4.983,.16),o.p(-4.137+.353*i,4.983,.214),.135,[0xf43932,0x63472d,0x22342b][i],7)
}
export function dibujar(g,movil){
 estacionamiento(g,movil)
 boletin(g,movil)
 casa(g,movil)
 farmacia(g,movil)
 cruce(g,movil)
}
