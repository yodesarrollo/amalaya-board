import {piePalma} from './arriates.js'
// Serdán, R-000/P04–P06. Parámetros en metros del modelo de referencia.
// Despieces, alturas de rótulos, mobiliario y fondos son estimaciones visuales.
// Cada eje toma el borde existente de SHEET_PLANS, de oeste a este.
import {colorFollaje} from './follaje.js'

const ejes={
 57:[90.822,-134.127,145.572,-143.489],
 60:[92.386,-118.265,108.55,-121.646],
 61:[112.722,-121.646,131.232,-125.026],
 62:[133.057,-125.286,153.914,-128.927],
 63:[155.739,-128.147,167.732,-128.667]
}
const cal=0xf4f1e9,ceniza=0xaaa092,bronce=0x483d35,metal=0x938e7f,oro=0xf3b738,
      verde=0x237262,teja=0xa55345,coral=0xdc4d45,acero=0x455153
const letras={
 A:'062046/1333',B:'060030414233034344453606',C:'401001051646',D:'06003041453606',
 E:'40000646/0333',F:'400006/0333',H:'0006/4046/0343',I:'2026',L:'000646',
 M:'0600234046',N:'06004640',O:'103041453616050110',P:'06003041423303',
 R:'06003041423303/2346',S:'40100102133344453606',T:'0040/2026',
 U:'000516364540',W:'0016233640',X:'0046/0640',Ñ:'06004640',Í:'2026',É:'40000646/0333',
 w:'0216243642',o:'123243453616050312',l:'2026',r:'0206/032242',t:'10152646/0242',h:'0006/0312324346'
}
function eje(g,n){
 const [x,z,X,Z]=Array.isArray(n)?n:ejes[n],ang=Math.atan2(Z-z,X-x),u=Math.cos(ang),v=Math.sin(ang),
      lado=n===57?1:-1,L=Math.hypot(X-x,Z-z)
 const p=(a,y,d=0)=>[x+a*u-v*d*lado,y,z+a*v+u*d*lado]
 function paño(a,b,y,Y,d,k){
  if(g.hilo){
   if(b-a<.061&&Y-y>.31)return g.hilo(p((a+b)/2,y,d),p((a+b)/2,Y,d),b-a,k)
   if(Y-y<.045&&b-a>.45)return g.hilo(p(a,(y+Y)/2,d),p(b,(y+Y)/2,d),Y-y,k)
  }
  g.quad(p(a,y,d),p(b,y,d),p(b,Y,d),p(a,Y,d),k)
 }
 const caja=(a,b,y,Y,d,D,k)=>g.caja(p((a+b)/2,(y+Y)/2,(d+D)/2),b-a,Y-y,D-d,k,ang)
 const plano=(a,b,y,Y,d,D,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,Y,D),p(a,Y,D),k)
 const canto=(a,y,Y,d,D,k)=>g.quad(p(a,y,d),p(a,y,D),p(a,Y,D),p(a,Y,d),k)
 function linea(a,y,b,Y,d,w,k){
  const t=w*.5/Math.hypot(a-b,y-Y),s=(Y-y)*t,r=(b-a)*t
  g.quad(p(a-s-r*.6,y+r-s*.6,d),p(a+s-r*.6,y-r-s*.6,d),
         p(b+s+r*.6,Y-r+s*.6,d),p(b-s+r*.6,Y+r+s*.6,d),k)
 }
 function texto(txt,a,b,y,Y,d,k,peso=.17){
  const l=(b-a)/txt.length,h=Y-y,w=Math.min(l*.235,h*peso)
  for(const [i,c] of [...txt].entries()){
   if(c===' ')continue
   const t=(lado>0?a:b)+lado*l*(i+.5),xx=j=>t+lado*(j-2)*l*.157
   for(const trazo of letras[c].split('/')){
    for(let j=2;j<trazo.length;j+=2)linea(xx(trazo[j-2]),Y-h*trazo[j-1]/6,xx(trazo[j]),Y-h*trazo[j+1]/6,d,w,k)
   }
   if(c==='Í'||c==='É')linea(xx(1),Y+h*.2,xx(3),Y+h*.38,d,w*.66,k)
   if(c==='Ñ')linea(xx(0),Y+h*.26,xx(4),Y+h*.19,d,w*.75,k)
  }
 }
 function toldo(a,b,y,Y,d,D,k,borde){
  plano(a,b,Y,y,d,D,k)
  paño(a,b,y-.155,y,D,borde)
  for(const u of [a,b])g.tri(p(u,y-.155,d),p(u,Y,d),p(u,y-.155,D),borde)
  plano(a,b,y-.155,y-.155,d,D,borde)
 }
 // Retornos, umbral y plafón independientes del cristal. Los reflejos
 // ocupan sólo partes del claro para que se lean ambos planos en escorzo.
 function nicho(a,b,y,Y,d,D,k){
  for(const u of [a,b])canto(u,y,Y,d,D,k)
  plano(a,b,y,y,d,D,ceniza)
  plano(a,b,Y,Y,d,D,k)
 }
 function vidrio(a,b,y,Y,d,k,n,marco=metal){
  const w=(b-a)/n,h=Y-y
  if(k!==null)paño(a,b,y,Y,d,k)
  paño(a,b,y+h*.7,Y,d+.01,0x778883)
  for(let j=0;j<n;j++){
   const l=a+j*w
   linea(l+.05,y+h*.76,l+w*.51,y+h*.98,d+.02,.05,0xb0bbb1)
   paño(l+.04,l+w*.14,y+.07,y+h*.69,d+.02,0x657471)
  }
  for(let j=0;j<=n;j++)paño(a+j*w-.028,a+j*w+.028,y,Y,d+.065,marco)
  for(const v of [y+.04,Y-.045,y+h*.7])paño(a,b,v-.033,v+.033,d+.07,marco)
 }
 function cartel(a,b,y,Y,d,k,c){
  paño(a,b,y,Y,d,k)
  const w=b-a,h=Y-y
  paño(a+w*.09,a+w*.91,y+h*.34,y+h*.69,d+.008,c)
  paño(a+w*.13,a+w*.78,y+h*.76,y+h*.82,d+.008,c)
  paño(a+w*.22,a+w*.85,y+h*.15,y+h*.19,d+.008,c)
 }
 return {p,paño,plano,canto,linea,texto,toldo,nicho,vidrio,caja,cartel,L}
}

// Sólo el bajo de C25/57. Los paños originales cierran el hueco de la
// rampa y atraviesan el acceso bajo. Mantener todo el alzado desde 3.55,
// salvo los toldos inclinados que se vuelven a colocar entre las jambas.
const [x0,z0,x1,z1]=ejes[57],l57=Math.hypot(x1-x0,z1-z0)
function inferior([x,y,z]){
 if(x<90.7||x>146||y<.049||y>4.11||z> -132||z< -145)return false
 const d=((z-z0)*(x1-x0)-(x-x0)*(z1-z0))/l57
 return d> -1.16&&d<1.47
}
export function ajustar(faces){
 let i=0
 for(const f of faces){
  if(!f.lote50&&!f.lote100&&!f.urbano&&inferior(f.a)&&inferior(f.b)&&inferior(f.d))continue
  faces[i++]=f
 }
 faces.length=i
}
export function ajustarGL(scene){
 scene.traverse(o=>{
  const id=o.userData?.c25FeatureId
  if(!o.isMesh||!id?.startsWith('57-')||o.geometry.index)return
  const p=o.geometry.attributes.position,idx=[]
  const tomar=j=>inferior([p.getX(j),p.getY(j),p.getZ(j)])
  for(let j=0;j<p.count;j+=3)if(!(tomar(j)&&tomar(j+1)&&tomar(j+2)))idx.push(j,j+1,j+2)
  if(!idx.length)o.visible=false
  else if(idx.length<p.count)o.geometry.setIndex(idx)
 })
}

function norte(g,movil){
 const {p,L,paño,canto,plano,caja,linea,texto,toldo,nicho,vidrio,cartel}=eje(g,57)
 // Puerta de servicio, cortina semibajada y descenso en el extremo poniente.
 paño(0,4.35,.05,3.55,0,cal)
 paño(4.35,10.48,3.38,3.55,0,cal)
 paño(1.18,3.72,.11,2.40,.025,0x574e42)
 cartel(1.48,2.86,.86,1.92,.05,0xd7caae,0x86837c)
 toldo(.84,3.97,2.61,3.09,0,1.14,teja,0x814941)
 caja(1.8,1.96,4.36,7.98,0,1.18,0xd4baa6)
 canto(1.97,4.49,7.84,.05,1.12,cal)
 for(let i=0;i<7;i++)canto(2,4.68+i*.432,4.94+i*.432,.36,.84,0xbc6451)
 nicho(4.35,10.48,.09,3.39,0,-4.22,0x655c4e)
 paño(4.35,10.48,.09,3.39,-4.22,0x161b1c)
 paño(4.35,10.48,1.98,3.39,-.08,0xbfb098)
 for(let j=0;j<14;j++)paño(4.35,10.48,2+j*.1,2.024+j*.1,-.06,0x998b76)
 plano(4.35,10.48,.195,.114,1.3,-.65,0x736c5d)
 for(const a of [4.37,10.25]){
  plano(a,a+.19,.54,.11,.01,-3.5,oro)
  for(const x of [a,a+.19])g.quad(p(x,.54),p(x,.115),p(x,.095,-3.5),p(x,.11,-3.5),0xc38f39)
  const x=a<5?4.36:10.47
  g.quad(p(x,1.57),p(x,.55),p(x,.11,-3.51),p(x,.79,-3.51),0xb2a58e)
 }
 // Módulo de letreros, dos paños de exhibición y el acceso con jambas profundas.
 for(const [a,b] of [[10.48,13.22],[28.89,30.72],[35.48,36.43],[45.14,46.35]])paño(a,b,.05,3.55,0,cal)
 for(const [a,b] of [[13.22,28.89],[36.43,45.14]]){
  paño(a,b,.05,.55,0,cal)
  paño(a,b,3.28,3.55,0,cal)
  nicho(a,b,.55,3.28,.04,-2.91,0xb8afa1)
  paño(a,b,.55,3.28,-2.91,0x415658)
  paño(a,b,2.54,3.28,-2.86,0x778883)
  for(const d of [-1.03,-2.22]){
   plano(a,b,3.21,3.21,d,d+.13,0xe0d4b3)
   paño(a,b,3.21,3.27,d+.13,0xd5c8b2)
  }
 }
 // Anuncios interpretados con campos de color y trazos de composición propia.
 cartel(13.31,18.34,.72,3.16,-.66,0x86604d,0xe2c499)
 texto('OTOÑO',13.91,17.8,1.71,2.20,-.62,0x452d22)
 paño(18.46,24.27,.72,3.16,-.66,0x277d9e)
 for(let i=0;i<4;i++){
  const a=18.69+i*.54
  paño(a,a+.47,1.6,2.54-.22*(i%2),-.618,i%2?0xe39139:0xf0cb6a)
 }
 paño(20.98,23.97,2.41,2.72,-.62,0xf3dcc1)
 paño(21,23.82,2.48,2.65,-.61,0xc93e33)
 paño(21.64,23.83,1.53,1.91,-.619,0xe6cb9f)
 paño(18.84,23.95,1.07,1.18,-.619,0xf0cc6f)
 // La parte libre del escaparate deja ver los cantos de repisas y
 // artículos detrás de los carteles de primer término.
 for(const h of [.98,1.43,1.89,2.35]){
  plano(24.08,28.89,h,h,-2.90,-1.62,0xb4a789)
  paño(24.08,28.89,h-.053,h,-1.62,0xcdbe99)
 }
 for(let j=0;j<7;j++){
  const x=24.27+j*.625,d=-2.26+j%2*.42
  paño(x,x+.49,1.46,1.72+j%3*.056,d,0x959055)
  paño(x,x+.36,1.91,2.15+j%2*.124,d,0x989d96)
 }
 plano(24.38,28.79,.98,.98,-1.29,-.56,0xd7c6a6)
 paño(24.38,28.79,.64,.98,-.56,0xae9d77)
 for(let j=0;j<4;j++)cartel(24.54+j*1.04,25.4+j*1.04,1.01,1.51+j%2*.33,-.53,0xbd5140,cal)
 paño(36.5,45,.61,2.75,-2.72,0xc9bb59)
 paño(36.57,44.98,.71,.98,-.49,0x6c654f)
 plano(36.57,44.98,.98,.98,-.49,-2.72,0xa39d72)
 paño(36.57,44.98,2.73,3.21,-2.68,0x8f8857)
 for(const x of [37.03,40.06,43.12,44.81]){
  canto(x,.98,2.73,-2.68,-1.92,0x8e8859)
  paño(x-.05,x+.05,.98,2.73,-1.91,0x68654c)
 }
 for(let j=0;j<6;j++){
  const x=37.39+j*1.26,h=2.39-.18*(j%2)
  const d=j%2?-1.46:-.86
  const k=[0x567a82,0x396077,0xd6dbc6,0x43767a,0xe7e6cf,0xded19c][j]
  paño(x-.27,x+.27,h-.74,h,d,k)
  paño(x-.47,x+.47,h-.26,h,d+.01,k)
  canto(x+.27,h-.74,h,d-.21,d,0x585b53)
  paño(x-.21,x+.21,.99,h-.74,d,j%2?0x4c4a38:0x716853)
  paño(x-.021,x+.021,h,2.88,d-.05,0x6a684c)
 }
 cartel(42.2,43.25,.7,1.88,-.39,cal,0xc44832)
 for(const x of [24.97,27.23,37.83,39.56,42.21,43.81]){
  linea(x,1.79,x+.51,2.46,-.14,.088,0x9da790)
  linea(x+.18,1.79,x+.49,2.21,-.14,.039,0xb0b39e)
 }
 for(const [a,b,t] of [[13.22,28.89,9],[36.43,45.14,5]]){
  for(let j=0;j<=t;j++){
   const m=a+j*(b-a)/t
   paño(m-.027,m+.027,.55,3.28,-.105,0x9dada8)
   if(j<t)linea(m+.08,2.65,m+.71,3.14,-.11,.068,0xc1d0c1)
  }
  paño(a,b,3.1,3.24,-.15,0x97a7a0)
 }
 // Las hojas sólo llevan perfiles y reflejos. Entre los montantes
 // se ve el vestíbulo con muros de retorno y mostradores al fondo.
 nicho(30.72,35.48,.09,3.55,.03,-4.12,0xa39789)
 paño(30.72,35.48,.09,3.55,-4.12,0x343d3b)
 for(const h of [.57,1.16,1.75,2.33]){
  plano(30.78,35.44,h,h,-4.07,-3.29,0xa39176)
  paño(30.78,35.44,h-.065,h,-3.29,0xb3a687)
 }
 for(let i=0;i<5;i++){
  const x=31.05+i*.86
  paño(x,x+.67,1.19,1.54,-3.51,i%2?0x97816a:0x675448)
 }
 for(const x of [31.12,34.84]){
  canto(x,.11,3.01,-3.22,-1.82,0x645948)
  paño(x-.09,x+.09,.11,3.01,-1.82,0x867a68)
 }
 vidrio(30.72,35.48,.12,3.55,-1.38,null,4,0xb9ac97)
 for(const i of [32.97,33.24])paño(i,i+.051,.98,1.6,-1.19,0xe2d8c5)
 for(const i of [31.98,33.22]){
  paño(i,i+1.03,1.38,1.48,-1.35,0x656551)
  linea(i+.43,1.53,i+.98,2.37,-1.34,.084,0x606a65)
 }
 cartel(31.01,31.73,1,1.96,-1.24,0xe3dfd6,0x8a473a)
 plano(30.72,35.48,.132,.132,.07,-1.36,0xb7ae9e)
 for(const [a,b] of [[10.56,18.05],[18.28,24.67],[24.93,30.42],[30.61,35.49],[35.75,45.43]]){
  toldo(a,b,3.47,4.48,-.02,1.49,teja,0x793b31)
 }
 // En el modelo detallado se conserva el texto de fachada de C25.
 if(movil)texto('Woolworth',7.39,36.71,5.02,6.97,.33,0xbc4036,.19)
 // Local contiguo al remate de 57 y la puerta de la plazoleta.
 paño(46.35,L,.05,4.86,.27,cal)
 paño(46.35,L,.05,.69,.28,ceniza)
 for(const i of [46.35,L])canto(i,.05,4.86,0,.27,cal)
 plano(46.35,L,4.86,4.86,0,.27,cal)
 paño(46.44,52.56,4.66,4.79,.28,0xd5c9ac)
 for(const a of [46.98,49.88]){
  caja(a,a+1.84,.12,2.38,.29,.35,a<49?0x424640:0xaaa297)
  if(a<49)for(let j=0;j<10;j++)paño(a+j*.195,a+j*.195+.037,.12,2.38,.365,0x232d2c)
  else for(let j=0;j<17;j++)paño(a,a+1.84,.15+j*.13,.17+j*.13,.365,0x716b63)
  toldo(a-.16,a+2,2.32,2.83,.28,1.02,0xaaa94f,0x84873e)
 }
 caja(47.78,51.03,3.15,4.26,.28,.54,0xe6e2c9)
 texto('MANBA',48,50.8,3.65,4.03,.59,0x428556)
 texto('HELADOS',48.14,50.69,3.34,3.5,.59,0x736742)
 cartel(52,52.89,1.12,2.32,.34,0x435153,0x739a93)
 // La cota de la calle y el lateral del edificio se conservan.
 // El pórtico se centra en el paso entre A3-01 y A3-02,
 // visible por el borde del encuadre P06 cuando se gira al este.
 const mid=59.33
 // El paño entre cartel y entrada continúa hasta el zócalo. La ruta
 // de la plaza pasa por el costado oriental, junto al toldo ocre.
 paño(L,mid-1.21,.10,3.19,.27,cal)
 paño(L,mid-1.21,.10,.69,.28,ceniza)
 paño(L+.1,L+.94,.84,2.38,.31,0x344348)
 cartel(L+.15,L+.89,.93,1.57,.34,0x54809a,0xb8c5ce)
 cartel(L+.15,L+.89,1.69,2.32,.34,0xc4bc77,0x67795f)
 caja(L,mid-1.21,3.19,4.86,-.04,.27,cal)
 caja(L+.24,mid-1.38,3.33,4.28,.27,.295,0x938577)
 cartel(L+.28,mid-1.42,3.36,4.24,.33,cal,0xdad2bc)
 for(const a of [mid-1.21,mid+.89])caja(a,a+.32,.095,4.86,-.68,.28,cal)
 caja(mid-.891,mid+.891,2.94,4.86,-.68,.28,cal)
 for(let j=0;j<10;j++){
  const v=(i,d=.28)=>p(mid-1.21*Math.cos(Math.PI*i/10),4.86+.81*Math.sin(Math.PI*i/10),d)
  g.tri(p(mid,4.86,.28),v(j),v(j+1),cal)
  g.quad(v(j),v(j+1),v(j+1,-.68),v(j,-.68),0xb2a88e)
 }
 nicho(mid-.89,mid+.89,.118,2.94,.29,-1.19,0xa78d76)
 paño(mid-.89,mid+.89,.118,2.94,-1.19,0x382e28)
 paño(mid-.84,mid+.84,.24,2.33,-1.16,0x403d35)
 paño(mid-.043,mid+.043,.12,2.39,-1.12,0x241f1b)
 paño(mid-.84,mid+.84,2.32,2.4,-1.12,0x221e1d)
 paño(mid+.19,mid+.24,1.01,1.45,-1.08,0xbf9974)
 canto(mid+1.21,.1,3.15,-1.19,-.68,cal)
 canto(mid+1.215,.11,.69,-1.19,.28,ceniza)
 paño(mid-.81,mid+.81,3.73,3.94,.31,0x936f50)
 g.tri(p(mid-.24,4.45,.31),p(mid,4.13,.31),p(mid+.24,4.45,.31),0x966446)
 toldo(mid-.94,mid+.94,2.61,3.07,.25,1.63,0xaf7752,0x966446)
}
// Un solo pórtico en A3-06. Las franjas de la versión ligera quedan
// detrás del paño taupe y del rótulo. Existen tres hojas en el modelo.
function supermercado(g,movil){
 const {p,paño,caja,nicho,texto,vidrio,cartel,linea}=eje(g,62)
 const taupe=0xb49a82
 caja(5.33,11.09,2.79,6.95,0,.47,taupe)
 for(const [a,b] of [[5.33,6.24],[10.16,11.09]])caja(a,b,.1,2.79,.04,.47,taupe)
 nicho(6.24,10.16,.15,2.79,.47,-.595,0x796049)
 paño(6.24,10.16,2.36,2.79,-.54,bronce)
 vidrio(6.38,10.02,.17,2.36,-.58,0x363d37,3,bronce)
 paño(6.43,9.97,.75,.87,-.496,0x53483d)
 cartel(9.13,9.9,.3,.72,-.48,0xc94734,0xf4cb9c)
 cartel(7.74,8.55,1.02,1.6,-.48,0xede6ce,0x84a59f)
 paño(6.47,7.43,1.26,1.77,-.52,0x7e7654)
 for(let i=0;i<5;i++)linea(6.51+i*.18,1.7,6.63+i*.18,1.32,-.49,.067,0xc69855)
 texto('SUPER',8.47,10.93,4.37,4.96,.55,coral)
 texto('DEL',7.83,8.46,4.32,4.52,.55,0x385949)
 texto('NORTE',5.49,7.83,4.37,4.96,.55,coral)
 caja(5.66,9.15,3.61,4.18,.48,.54,0x6a7652)
 texto('EXPRESS',5.79,9.02,3.74,4.05,.575,cal)
 for(const a of [6.25,6.76,7.25,9.19,9.7,10.21]){
  g.tubo(p(a,.09,.94),p(a,.94,.94),.055,oro,movil?5:9)
  if(!movil)g.tubo(p(a,.16,.94),p(a,.28,.94),.06,0x403d33)
 }
 // Cartelera de producto con bandas y surcos propios.
 paño(11.12,12.83,1.96,5.17,.28,0xefeae0)
 paño(11.17,12.77,3.04,4.35,.325,0x597359)
 paño(11.19,12.75,2.44,2.67,.33,bronce)
 for(let j=0;j<9;j++)linea(11.23+j*.18,3.1,11.55+j*.096,4.3,.35,.037,0xb3ca96)
 for(let j=0;j<4;j++)paño(11.2+j*.39,11.56+j*.39,3,3.28+j%2*.07,.37,0xddd2bb)
}

function locales(g,movil){
 const f=eje(g,60)
 f.caja(8.52,12.71,2.61,4.62,0,.37,0xdb3b34)
 f.texto('DOÑA MÍA',9.19,12.11,3.36,3.74,.43,cal)
 for(const [a,b] of [[8.86,9.83],[11.47,12.43]]){
  f.vidrio(a,b,.37,2.56,.03,0x535144,1,0x443129)
  f.cartel(a+.07,b-.07,.57,1.84,.105,a<10?0x993a32:0xd89e4a,0xffedc8)
 }
 f.vidrio(10.04,11.25,.11,2.58,.025,0x352c24,1,0x46312b)
 // Hoja entreabierta, un cartel a pie de fachada y marco de aluminio.
 f.plano(10.12,10.99,.13,.13,.045,.88,0xa8957d)
 g.quad(f.p(10.13,.16,.045),f.p(11,.16,.88),f.p(11,.28,.88),f.p(10.13,.28,.045),bronce)
 g.quad(f.p(10.13,2.35,.045),f.p(11,2.35,.88),f.p(11,2.45,.88),f.p(10.13,2.45,.045),bronce)
 f.caja(10.97,11.03,.16,2.45,.855,.905,bronce)
 f.cartel(8.87,9.62,.14,.76,.77,0xb02e33,0xf6d4b5)
 f.toldo(12.74,16.49,2.68,3.22,0,1.17,0x77574a,0x573a31)
 f.paño(13.03,16.26,3.26,4.12,.18,0xe6e4d7)
 f.paño(13.03,13.56,3.26,4.12,.2,0x70a59f)
 f.paño(15.76,16.26,3.26,4.12,.2,0x82aea6)
 for(let i=0;i<19;i++)f.paño(13.14,16.24,.23+i*.121,.248+i*.121,.15,0xb1a48f)
 const t=eje(g,61)
 // Remate entre el extremo de la cortina de A3-04 y el arranque de
 // A3-05. El paño comercial y el toldo siguen la cuerda entre ambos
 // extremos sin alterar las plantas. El pasaje queda al este del local.
 const junta=eje(g,[...ejes[60].slice(2),...ejes[61].slice(0,2)])
 const fin=junta.L
 junta.paño(0,.84,.09,4.4,0,0xe8e3d6)
 junta.paño(.84,fin,.09,4.28,0,0xe5814d)
 junta.paño(.84,fin,.09,.55,.01,0xb6a189)
 junta.paño(-.03,1.23,.12,2.67,.035,0xddd4c3)
 for(let i=0;i<19;i++)junta.paño(-.03,1.23,.23+i*.121,.25+i*.121,.05,0xb2a48f)
 junta.vidrio(1.24,3.05,.86,2.63,.06,0x503e32,2,0x362e29)
 for(let j=0;j<3;j++)junta.paño(1.24,3.05,1.07+j*.39,1.12+j*.39,.15,0x292625)
 junta.caja(3.06,3.49,.1,3.15,0,.48,0xd77341)
 junta.caja(3.04,3.51,.1,.69,.001,.5,0xb9a68c)
 junta.toldo(-.29,3.28,2.68,3.22,.01,1.17,0x77574a,0x573a31)
 junta.toldo(3.28,fin+.045,2.68,3.36,.01,1.63,0x784c39,0x57382c)
 // El cartel superior se distingue como placa con un emblema pequeño.
 // No se atribuye nombre al local naranja.
 t.toldo(-.03,6.07,2.68,3.36,.01,1.63,0x784c39,0x57382c)
 t.caja(.04,6.17,3.31,4.15,.09,.16,0xe3824e)
 t.caja(1.75,4.53,3.5,4.16,.17,.215,0xf0e5d4)
 t.paño(2.29,3.42,3.87,4.055,.258,0x95714a)
 t.linea(3.48,4.08,3.73,3.79,.258,.13,0x5d4631)
 for(const [a,b] of [[.51,2.2],[2.45,3.4],[4.07,5.76]]){
  const y=a<2.4?.56:a<4?.1:.56
  t.vidrio(a,b,y,2.58,.19,0x453a31,2,0x352c26)
  t.paño(a,b,1.2,1.54,.23,0x926549)
  if(a>4)t.paño(a,b,.09,.56,.18,0xde7944)
  for(let j=0;j<3;j++)t.paño(a,b,.91+j*.49,.969+j*.49,.28,0x302828)
 }
 t.cartel(2.72,3.26,1.22,1.72,.27,0x9e927a,0xf4d9b8)
 for(const a of [.1,5.77])t.caja(a,a+.32,.12,.74,0,.21,ceniza)
 // Pilastras y cornisa escalonada existentes en A3-05, sin cerrar el pasaje.
 for(const a of [10.08,12.43,15.74,18.48])t.caja(a,a+.295,3.21,7.28,.12,.39,cal)
 for(const [y,Y,d,k] of [[7.03,7.2,.43,ceniza],[7.2,7.36,.54,cal],[7.36,7.46,.61,0xdccdb8],[2.63,3.38,.46,cal]]){
  t.caja(9.99,18.79,y,Y,0,d,k)
 }
 // Frisos y dentículos bajo el vuelo de la cornisa de Crédito Sí.
 for(const [a,b] of [[10.38,12.43],[12.73,15.74],[16.04,18.48]]){
  for(let j=0;j<3;j++){
   const y=6.28+j*.117,d=.23+j*.061
   t.paño(a,b,y,y+.089,d,cal)
   t.plano(a,b,y,y,.029,d,0xada595)
  }
  for(let j=0;j<5;j++){
   const x=a+(j+.5)*(b-a)/5
   t.paño(x-.076,x+.076,6.85,7.06,.245,0xf5ecda)
   t.plano(x-.076,x+.076,6.85,6.85,.028,.245,0xa49b8c)
  }
 }
 t.texto('CRÉDITO',13.36,15.98,2.88,3.19,.505,verde)
 t.texto('SÍ',12.79,13.38,2.88,3.19,.508,coral)
 for(const [a,b] of [[10.59,12.37],[14.14,15.8],[16.64,18.09]]){
  // Carpintería al exterior y exhibición al fondo del claro.
  t.nicho(a,b,.49,2.6,.44,.11,0x9d907d)
  t.paño(a,b,.5,2.59,.115,0x3d433d)
  t.paño(a,b,2.13,2.57,.135,0x776a59)
  for(const h of [.72,1.12,1.54,1.92]){
   t.plano(a,b,h,h,.13,.28,0x968265)
   t.paño(a,b,h-.036,h,.29,0x988a71)
  }
  for(const x of [a,(a+b)/2,b])t.paño(x-.033,x+.033,.49,2.6,.405,0x433b36)
  for(let j=0;j<7;j++)t.paño(a,b,.62+j*.22,.649+j*.22,.42,0xa79b89)
  t.paño(a,b,1.99,2.06,.409,0x3c3630)
  t.linea(a+.27,2.18,a+.8,2.5,.403,.04,0xbab397)
 }
 t.cartel(10.64,11.52,.67,1.91,.297,verde,0xd4f4db)
 t.cartel(11.55,12.31,1,1.85,.297,0xba413a,cal)
 t.cartel(17.04,17.8,.76,1.48,.298,verde,0xd1eee6)
 for(let i=0;i<5;i++)t.paño(14.34+i*.23,14.45+i*.23,1.18,1.43,.232,0xa14235)
 t.nicho(12.71,13.65,.13,2.64,.46,.095,0x8c7b69)
 t.paño(12.71,13.65,.13,2.64,.105,0x282420)
 t.paño(12.83,13.34,.19,1.92,.146,0x403d37)
 t.paño(12.92,13.18,.9,1.25,.161,0x8b8774)
 t.paño(13.34,13.4,.13,2.1,.22,0x21201b)
 t.paño(12.71,13.65,2.02,2.64,.39,0xbeb096)
 for(let i=0;i<6;i++)t.paño(12.71,13.65,2.06+i*.089,2.084+i*.089,.409,0x847c73)
 // Entrada en sombra al este de la vitrina, bajo la última pilastra.
 t.nicho(18.1,18.67,.125,2.6,.466,.215,0x826e5e)
 t.paño(18.1,18.67,.125,2.6,.236,0x342c26)
 t.paño(18.14,18.63,.17,1.27,.251,0x544d42)
 t.paño(18.1,18.67,1.25,1.31,.28,0x211d19)
 t.paño(18.27,18.31,.79,1.01,.30,0xb19370)
 const h=eje(g,63)
 h.paño(7.6,10.84,3.15,4.17,.29,0xe8dfc9)
 h.paño(10.12,10.84,3.15,4.17,.3,0xc55e4d)
 h.paño(7.79,9.93,3.41,3.73,.3,0x735e50)
 h.paño(7.79,9.82,3.83,3.92,.3,0x655040)
 for(const [a,b,k,c] of [[1.64,2.75,0xe9dfcd,0xc14f44],[3,4.52,0xedead8,0x966c58],
                         [4.78,6.21,0xddddd4,0x759b9d],[8.03,9.43,0x476360,0xd3cfb2],
                         [10.01,11.07,0xe9dfcd,0xcfaa62]]){
  h.vidrio(a,b,.23,2.44,.19,0x455857,1,0xd4ccbb)
  h.cartel(a+.08,b-.08,a<3?.61:.83,a<5?1.92:1.78,.284,k,c)
 }
}
function calle(g,movil){
 // Esquina peatonal. Los arriates se sitúan en la acera de la malla,
 // a cada lado del paso norte. El árbol festivo es temporal.
 function palma(x,z,H,t){
  const pie=[x,.05,z],cima=[x+t,H,z],ramas=movil?16:22
  g.tubo(pie,cima,.218,0x80694d,movil?8:10,.148)
  g.tubo(pie,[x+.04,.58,z],.31,0x68503c,movil?5:9,.207)
  g.caja([x,.112,z],1.12,.014,1.02,0x76604a,-.19)
  piePalma(g,x,z,Math.floor(x))
  for(let i=0;i<ramas;i++){
   const ang=i*2.4+i*.049,u=Math.cos(ang),v=Math.sin(ang),
    a=.78+(i%4)*.11,r=i%2?1.6:1.13,h=i%2?.47:1.05
   const p=(d,y,b=0)=>[x+t+u*d*r*a-v*b,H+y,z+v*d*r*a+u*b]
   const k=[0x50763d,0x668541,0x446336,0x879448,0x697539][i%5]
   const punta=p(1,i%2?-.28:h*.93)
   const base=p(.03,-.08),izq=p(.65,h,.24),der=p(.65,h,-.24)
   g.tri(der,izq,base,colorFollaje(2,.88+.08*(i%5)))
   g.tri(der,punta,izq,colorFollaje(2,.93+.08*(i%5)))
   if(!movil)for(const signo of [-1,1]){
    for(const q of [.66,.76,.86])g.tri(p(q,h-(q-.65)*1.35),p(q+.08,h-(q-.6)*1.25),p(q+.09,h-(q-.51)*1.31,signo*.27),k)
   }
  }
 }
 palma(147.92,-140.51,5.94,.16)
 palma(161.17,-143.57,6.45,-.12)
 palma(156.4,-154.61,5.13,.04)
 // Pavimento del acceso entre A3-01 y A3-02, sólo por encima de la
 // franja peatonal, sin ocupar el tramo de asfalto hacia el cruce.
 const p=(x,z)=>[x,movil?.115:.105,z]
 g.quad(p(145.59,-143.5),p(150.8,-144.18),p(157.58,-145.48),p(163.99,-148.79),0xbc9d88)
 g.quad(p(145.59,-143.5),p(163.99,-148.79),p(161.62,-157),p(142.33,-151.89),0xb19583)
 // Bordes del paso y bandas sobre la calzada, altura independiente por LOD.
 const paso=(s,u)=>[153.21+s*.21+u,movil?.059:.035,-133.28-s+.199*(-u)]
 for(let j=0;j<8;j++){
  const v=.15+j*.896
  g.quad(paso(v,0),paso(v,2.05),paso(v+.49,2.05),paso(v+.49,0),0xb2afa5)
 }
 for(const [x,z,H] of [[101.91,-122.79,4.39],[130.39,-128.98,4.53],[155.21,-133.67,4.05]]){
  const punto=h=>[x,h,z]
  g.tubo(punto(.08),punto(H),.071,acero,movil?4:8,.044)
  g.tubo(punto(.08),punto(.48),.15,0x383d3c,movil?4:8,.086)
  g.tubo(punto(H-.35),punto(H-.06),.076,0xe4d4bb,movil?4:8,.218)
  g.tubo(punto(H-.07),punto(H+.035),.24,acero,movil?5:9,.12)
 }
}
export function dibujar(g,movil){
 norte(g,movil)
 supermercado(g,movil)
 locales(g,movil)
 calle(g,movil)
}
