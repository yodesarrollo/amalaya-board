// Obregón. Detalles estimados sobre los ejes del modelo de #188.
// La pátina, la forja y la cerámica se resuelven con trazos propios.
import {frente} from './lote50-comercios.js'

function linea(g,f){
 return (a,y,b,h,w,d,k)=>g.hilo?g.hilo(f.p(a,y,d),f.p(b,h,d),w,k):f.trazo(a,y,b,h,w,d,k)
}
function piedra(g){
 const f=frente(g,[-53.66963973,30.08612304],[-37.15808945,28.30637145],-1)
 const {L,panel}=f,tr=linea(g,f)
 const anchos=[.95,1.9,.95,2.65,.95,1.9,.95],claro=(L-anchos.reduce((s,x)=>s+x,0))/7
 let u=0
 for(const w of anchos){
  const a=u+claro/2,b=a+w,r=w/2
  if(w<2){
   const n=Math.floor(w/.17)
   for(let j=0;j<n;j++){
    const x=a+w*(j+.5)/n
    tr(x,.35,x,2.56+Math.sqrt(r*r-(x-a-r)**2),.019,.096,0x525462)
    // Abanicos de forja y bandas de eslabones al pie de la carpintería.
    for(const y of [.58,2.33]){
     tr(x-w/(2*n),y,x,y+.106,.016,.107,0x77818b)
     tr(x,y+.106,x+w/(2*n),y,.016,.107,0x77818b)
    }
   }
   for(const y of [.58,.77,1.68,2.33,2.55])tr(a,y,b,y,.021,.104,0x7f8288)
   for(let j=0;j<6;j++){
    const t=j*Math.PI/6,v=t+Math.PI/6
    tr(a+r+Math.cos(t)*r*.68,2.56+Math.sin(t)*r*.68,a+r+Math.cos(v)*r*.68,2.56+Math.sin(v)*r*.68,.022,.114,0x676573)
   }
  }
  for(const s of [-1,1])for(const y of [.17,.42,.68,.97,1.19,1.46,1.73,2,2.27,2.58]){
   const x=s<0?a:b
   panel(x+s*.126,x+s*(claro/2-.026),y,y+.016,.188,0x8b7964)
  }
  u+=claro+w
 }
}
function frontones(g){
 const f=frente(g,[1.5995,24.632],[21.544,22.551],-1)
 const {panel,p}=f,tr=linea(g,f)
 for(const x of [5.4,14.15]){
  // Sombra interior y marcos detrás del enrejado. La versión anterior
  // conserva los barrotes gruesos de la simplificación binaria.
  panel(x-1.02,x+1.02,.608,3.26,.202,0x858888)
  panel(x-.83,x+.83,.68,3.09,.206,0x503b35)
  for(const s of [-1,1]){
   const u=x+s*.404
   panel(u-.335,u+.335,.79,2.86,.209,0x212c33)
   panel(u-.335,u+.335,2.86,3.015,.211,0x3a494f)
   panel(u-.335,u+.335,.92,1.02,.211,0x42302a)
   panel(u-.335,u+.335,2.5,2.54,.211,0x6a5044)
   for(let i=0;i<3;i++){
    const w=1.445-i*.133,h=4.498-i*.104,d=.331-i*.025
    f.trazo(x+s*w,3.714,x,h,.048,d,0xfffdf3,d-.068)
    tr(x+s*w,3.68,x,h-.034,.019,d,0x9b9990)
   }
   g.quad(p(x+s*1.018,.616,.192),p(x+s*1.018,3.235,.192),p(x+s*1.018,3.235,.29),p(x+s*1.018,.616,.29),0xe1e0d6)
  }
  for(let j=-8;j<=8;j++){
   const a=x+j*.116
   tr(a,.628,a,3.178,.018,.307,0x111218)
   tr(a,3.178,a,3.24,.032,.313,0x1f1f25)
  }
  for(const y of [.768,1.12,2.23,3.161])tr(x-.972,y,x+.972,y,.025,.309,0x343533)
  for(const y of [.441,3.312,3.517,3.591]){
   const w=y===.441?1.25:1.38
   panel(x-w,x+w,y,y+.025,.327,0xd0cfc4)
   panel(x-w,x+w,y+.025,y+.055,.328,0xfffef7)
  }
 }
}
function tienda(g){
 const f=frente(g,[-10.4257512332,26.2818641861],[-7.630818901,40.5437308151])
 const {p,panel}=f,tr=linea(g,f)
 for(const [a,b,y] of [[.09,1.76,.81],[1.87,2.78,.33]]){
  panel(a,b,y,2.66,.157,0x282322)
  panel(a+.16,b-.12,1.04,2.34,.161,0x4a3831)
  for(const u of [a,b]){
   const v=u===a?a+.17:b-.13
   g.quad(p(u,y,.222),p(u,2.66,.222),p(v,2.37,.164),p(v,1.02,.164),u===a?0x817365:0x5d544e)
  }
  g.quad(p(a,y,.222),p(b,y,.222),p(b-.13,1.02,.164),p(a+.17,1.02,.164),0x897a68)
  g.quad(p(a,2.66,.222),p(b,2.66,.222),p(b-.13,2.37,.164),p(a+.17,2.37,.164),0x948570)
  for(const h of [1.03,1.58,2.11])panel(a+.17,b-.12,h,h+.036,.172,0x998d7c)
  for(let j=0;j<5;j++){
   const x=a+.19+(b-a-.34)*j/5,h=(j%2?.085:.17)
   panel(x,x+.087,1.62,1.62+h,.174,j%2?0x745344:0x8b897d)
  }
  for(let i=0;i<3;i++){
   const x=a+.06+i*.094
   tr(x,y+.06,x+.288,2.546,.019,.224,0x999f9a)
  }
 }
 panel(.26,.67,1.87,2.27,.225,0x326554)
 panel(1.03,1.51,1.26,1.96,.225,0xbcb7a6)
 panel(1.12,1.42,1.67,1.78,.228,0x873f35)
 for(const x of [.036,1.816,2.845])panel(x-.016,x+.016,.205,3.11,.264,0x764e3d)
 for(const y of [.142,.298,2.745])panel(.014,2.856,y,y+.047,.278,0x846859)
 for(const u of [.04,2.82])g.viga(p(u,2.64,.17),p(u,3.076,.97),.036,0x796456)
}
function instituto(g){
 const z=-.166425+(2+56.9592)*(-8.066065+.166425)/(34.54488+56.9592)
 const {L,panel,caja}=frente(g,[2,z],[34.54488,-8.066065])
 for(let i=0;i<5;i++){
  const x=(i+.5)*L/5,R=i===2?2.25:1.977,H=i===2?5.643:4.93
  for(const s of [-1,1]){
   panel(x+s*R,x+s*(L/10-.292),.25,H,.254,0x953339)
   caja(x+s*R-.048,x+s*R+.048,.28,H,.229,.284,0xefe7d6)
   const u=x+s*(L/10-.296)
   panel(u-.067,u+.067,.464,5.862,.326,0xece6d9)
   panel(u-.121,u+.121,5.78,5.863,.331,0xcfc1ad)
  }
  panel(x-L/10+.303,x+L/10-.303,H,6.043,.264,0x9d393c)
  caja(x-L/10+.25,x+L/10-.25,6.036,6.163,.213,.326,0xe5ddce)
 }
}
function ojiva(g,f){
 const {p,panel}=f,tr=linea(g,f),x=10.83,y=2.685
 // Dos ramas de círculo, con centros a ambos lados del eje de simetría.
 // La luz permanece en el mismo vano. El tímpano cubre el fondo y la junta.
 const radio=.94,desfase=.283,cal=0xfff9ec
 panel(x-radio,x+radio,2.416,y+.035,.246,0xdbc8ae)
 for(const s of [-1,1]){
  const u=x+s*radio
  for(let j=0;j<9;j++){
   function arco(i,r,d){
    const R=r+desfase,t=i/9*Math.acos(desfase/R)
    return p(x+s*(R*Math.cos(t)-desfase),y+R*Math.sin(t),d)
   }
   const punta=(i,d)=>arco(i,radio,d)
   g.tri(p(x,y,.247),punta(j,.247),punta(j+1,.247),0xdbc8ae)
   g.quad(punta(j,.248),punta(j+1,.248),punta(j+1,.335),punta(j,.335),0xd2c8ba)
   g.quad(punta(j,.335),punta(j+1,.335),arco(j+1,1.197,.335),arco(j,1.197,.335),cal)
   g.quad(arco(j,1.197,.335),arco(j+1,1.197,.335),arco(j+1,1.227,.251),arco(j,1.227,.251),0xe4d9cb)
  }
  panel(u,u+s*.259,.117,y,.335,cal)
  for(const [a,w] of [[2.53,.34],[2.612,.43],[2.67,.42]]){
   const c=u+s*.13
   panel(c-w*.5,c+w*.5,a,a+.052,.369,0xe9e1d4)
   panel(c-w*.5,c+w*.5,a+.052,a+.062,.372,0xfffdf4)
  }
 }
 panel(x-radio,x+radio,.12,2.437,.212,0x1d191d)
 for(let i=-7;i<=7;i++){
  const u=x+i*.121
  tr(u,.232,u,2.392,.022,.263,0x494444)
  tr(u-.06,1.252,u,1.36,.014,.273,0x79695f)
  tr(u,1.36,u+.06,1.252,.014,.273,0x79695f)
 }
 for(const h of [.228,.49,1.241,1.471,2.29,2.377])tr(x-radio,h,x+radio,h,.032,.271,0x42393b)
}
const tipos={
 A:['002440','1131'],C:['44040040'],D:['00043443413000'],E:['44040040','0242'],
 I:['0444','2420','0040'],L:['040040'],O:['0004444000'],P:['0004444202'],
 R:['0004444202','2240'],S:['440402424000'],Z:['04440040'],T:['0444','2420'],
 M:['0004224440'],X:['0044','0440'],N:['00044044'],Y:['042244','2220']
}
function rotulo(tr,texto,x,y,h,w,d,k){
 const paso=w/texto.length
 for(const letra of texto){
  for(const s of tipos[letra]||[])for(let i=0;i<s.length-2;i+=2){
   const X=n=>x-s[n]*paso*.174,Y=n=>y+s[n]*h*.25
   tr(X(i),Y(i+1),X(i+2),Y(i+3),h*.132,d,k)
  }
  x-=paso
 }
}
function cartelas(g,f){
 const {panel,caja}=f,tr=linea(g,f)
 const gris=0x283d49
 // Sólo los fragmentos legibles. Las otras líneas se representan por masas
 // tipográficas discontinuas, sin publicar números ni nombres supuestos.
 panel(.034,.797,2.217,4.45,.184,0xe9e5dc)
 panel(.053,.778,4.075,4.335,.189,0xe1bb48)
 panel(.053,.778,4.335,4.424,.19,0x803939)
 panel(.126,.7,3.568,3.979,.188,0xcedeeb)
 panel(.369,.498,3.718,4.004,.199,0x498eb1)
 panel(.253,.614,3.804,3.91,.2,0x498eb1)
 for(const y of [2.741,2.975,3.284,3.462,4.14]){
  for(let i=0;i<11;i++){
   if((i+Math.round(y*10))%6===0)continue
   const x=.089+i*.06
   tr(x,y,x,y+.071+.013*(i%3),.034,.199,gris)
  }
 }
 caja(.235,.887,2.16,2.637,.188,.222,0xfff4df)
 rotulo(tr,'ORTESIS',.854,2.31,.146,.582,.226,gris)
 panel(.806,4.33,3.77,4.564,.173,0xebece7)
 panel(.806,4.33,4.574,4.687,.176,0x984f48)
 rotulo(tr,'CALZADO PARA PIE',4.243,4.096,.184,2.24,.197,gris)
 rotulo(tr,'Y ORTESIS',1.853,4.066,.137,.947,.197,gris)
 tr(2.013,4.318,1.88,4.53,.046,.193,0x659bb8)
 tr(1.88,4.53,1.725,4.318,.07,.193,0x659bb8)
 for(let i=0;i<22;i++)tr(4.232-i*.106,4.008,4.159-i*.106,4.008,.029,.19,0x66686d)
}
function ceramica(g,f){
 const {p,panel}=f,tr=linea(g,f)
 const azul=0x204687,tiza=0xe2e1d8,barro=0xc78067,carbon=0x36252a
 panel(17.85,22.39,3.81,5.713,.161,barro)
 rotulo(tr,'LA',22.018,4.893,.416,.933,.188,carbon)
 rotulo(tr,'CASA',22.069,4.337,.422,1.912,.189,carbon)
 rotulo(tr,'MEXICANOS',20.372,3.977,.194,1.79,.187,0x533a32)
 for(let i=0;i<15;i++){
  const x=21.88-i*.091
  tr(x,3.987,x,4.108+.023*(i%3),.035,.182,0x6e4c41)
 }
 // Emblema de dos piezas en azul sobre esmalte. Motivo gráfico propio.
 function esmalte(a,y,b,h){
  f.trazo(a,y,b,h,.247,.219,tiza)
  f.trazo(a,y,b,h,.154,.221,azul)
  tr(a,y,b,h,.036,.224,0x81a4bc)
 }
 esmalte(20.423,4.819,20.001,5.311)
 esmalte(20.001,5.33,20.001,4.555)
 esmalte(20.467,4.84,19.716,4.84)
 esmalte(19.51,5.274,18.767,5.274)
 esmalte(19.436,5.316,19.511,4.881)
 for(let i=0;i<9;i++){
  const x=i=>19.13+Math.cos(i*Math.PI/7-.91)*.396
  const y=i=>4.78-Math.sin(i*Math.PI/7-.91)*.351
  esmalte(x(i),y(i),x(i+1),y(i+1))
 }
 for(const x of [17.53,22.88]){
  for(const i of [1,2,4,5,7,8]){
   const y=.62+i*.554
   panel(x-.19,x+.19,y-.263,y+.263,.227,tiza)
   for(let j=0;j<6;j++){
    const r=j*Math.PI/3+.112*i
    const u=x+.126*Math.cos(r),v=y+.186*Math.sin(r)
    tr(x,y,u,v,.064,.231,j%2?azul:0x5677ac)
   }
   g.quad(p(x-.07,y,.238),p(x,y+.115,.238),p(x+.07,y,.238),p(x,y-.115,.238),i%2?0xd18234:0x313f70)
  }
  for(const y of [1.554,4.161])tr(x-.202,y,x+.202,y,.052,.235,0x825b38)
 }
}
export function dibujar(g){
 piedra(g)
 frontones(g)
 tienda(g)
 instituto(g)
 const f=frente(g,[21.544,22.551],[45.008,20.731],-1)
 ojiva(g,f)
 cartelas(g,f)
 ceramica(g,f)
}
