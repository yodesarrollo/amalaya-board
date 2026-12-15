import {mata} from './arriates.js'
// Plaza Hidalgo, estado de las tomas de R-001. Las estaciones son anclas
// de proyecto. Ni la pose de la cámara ni las dimensiones están medidas.
// u = este del modelo, v = z + .08x. El borde norte de la acera está en
// v ≈ 14.7. Los dos macizos dejan libre el centro frente al monumento.
import {colorFollaje} from './follaje.js'

const p=(u,v,h)=>[u,h,v-.08*u]

// u, v, desplazamiento de la horquilla, radio de copa y altura estimados.
// Cruce de visuales en las panorámicas contiguas, ajustado al eje de la plaza.
// Ejemplos en imágenes de 2048 px, norte en 1024: en P02a/P03 la horquilla
// del árbol grande nace cerca de las columnas 1235/862; en P03a/P04 la
// inclinada al cierre del paseo en 1271/902. En P06/P06a, 1289/932.
const arboles=[
 // Poniente, hilera interior. Se distinguen los troncos detrás de las bancas.
 [-75.45,2.8,-.46,3.55,6.4],[-69.8,3.15,.92,3.35,6.1],
 [-63.85,3.3,.52,3.1,6.45],[-59.45,3.4,-.35,3.25,6.85],
 [-55.2,3,.38,3.35,6.9],[-50.7,2.4,.84,3.05,6.5],
 // Orilla de la calle, P02–P04. El cuarto tronco es más fino y ralo.
 [-64.65,13,-.35,4.15,7.4],[-59,12.2,.63,4.35,7.6],
 [-48.85,11.9,.65,5.4,8.65],[-42.85,12.5,.52,3.25,7.15],
 [-32.7,12.1,.18,3.8,7.3],[-27.55,11.9,1.06,4.75,7.85],
 // Oriente, frente de los comercios y borde de la plaza, P05–P07.
 [19.55,2.85,.27,3.35,6.3],[22.9,2.7,-.54,3.05,6.75],
 [31.6,3.25,.35,3.2,6.4],[39.65,2.95,-.44,3.35,6.3],
 [17.55,11.6,-1.18,5.45,7.75],[28.05,11.5,-.55,4.15,7.6],
 [33.25,11.7,-.39,5,8.35],[41.5,12.35,.64,3.45,7.4],
 [44.6,12.7,.14,4.15,8]
]

// Paños y franjas observados. Ritmo, tonos y profundidad son de presentación.
// La rasante se apoya sobre el plano de fondo de ambos visores.
function piso(g){
 const losa=(a,b,c,d,h,k)=>g.quad(p(a,c,h),p(a,d,h),p(b,d,h),p(b,c,h),k)
 losa(-76.7,53.4,-4.2,15.4,.007,0xb7afa0)
 for(const v of [1.1,5.1,10.2,13.9])losa(-76.7,53.4,v,v+.24,.012,0x898982)
 for(const x of [-70.6,-61,-51.5,-42.1,-32.6,-23,-13.5,-4,5.5,15,24.5,34,43.5,53]){
  losa(x,x+.26,-4.2,15.4,.015,0x8c8b82)
 }
}

// Volúmenes ramificados de silueta irregular. Se conservan el arranque y
// el vuelo en los dos niveles de detalle, con huecos entre los extremos.
function arbol(g,movil,[x,v,incl,r,h],i){
 const giro=i*2.4,n=movil?4:6
 const y=1.64+.18*(i%4),z=v+.25*Math.sin(giro)
 const horquilla=p(x+incl,z,y)
 const anillo=(u,w,b,d)=>Array.from({length:n},(_,j)=>{
  const a=giro+j*Math.PI*2/n
  return p(u+d*Math.cos(a),w+d*Math.sin(a),b)
 })
 const base=.053*r
 const a=anillo(x,v,.008,base*1.22),b=anillo(x+incl*.34,z,.85,base)
 const c=anillo(x+incl,z,y+.12,base*.9)
 for(let j=0;j<n;j++){
  const k=(j+1)%n,color=[0x57493e,0x635549,0x6d5b4c][(i+j)%3]
  g.quad(a[j],a[k],b[k],b[j],color)
  g.quad(b[j],b[k],c[k],c[j],color)
 }
 for(let k=1;k+1<n;k++)g.tri(c[0],c[k+1],c[k],0x55483b)
 // El alcorque se funde con la base del tronco y se lee sobre el piso.
 g.quad(p(x-.5,v-.5,.02),p(x-.5,v+.5,.02),p(x+.5,v+.5,.02),p(x+.5,v-.5,.02),0x746454)
 // Alcorques existentes de 1 m. Dejar a la vista tierra entre brotes.
 for(const l of [-1,1])for(const d of [-1,1]){
  const s=12+i*5+l+d*2
  mata(g.tri,p(x+l*.336,v+d*.324,.02),.151,.191+.057*Math.cos(s),s,9)
 }
 const brazos=movil?3:4
 const raiz=anillo(x+incl,z,y-.18,base*.82)
 for(let j=0;j<brazos;j++){
  const ang=giro+j*2*Math.PI/brazos,ux=Math.cos(ang),uz=Math.sin(ang)
  const u=x+incl*1.45+ux*r*.47,w=z+uz*r*.43
  const altura=h*(.61+.046*((j+i)%4)),espesor=h*(j===0?.26:.205)
  const radio=r*(j===0?.73:.66)
  // Cada pie conserva un tono base. Oscurecer el envés.
  const familia=[0,2,0,3,0,2][i%6],sol=1.18+.06*Math.sin(i+j*4)
  const copa=colorFollaje(familia,sol),sombra=colorFollaje(familia,sol-.37)
  const fin=p(u,w,altura)
  const borde=[raiz[j],raiz[(j+n/2-1)%n],raiz[(j+n/2+1)%n]]
  for(let k=0;k<3;k++)g.tri(borde[k],borde[(k+1)%3],fin,0x54483e)
  // Racimos solapados en dos niveles. Los tallos parten del interior
  // del lóbulo y las puntas quedan libres en todo el borde de la copa.
  const m=movil?4:7
  const bajo=p(u-.17*ux,w-.17*uz,altura-espesor*.44)
  const alto=p(u+.18*ux,w+.18*uz,altura+espesor*.36)
  const falda=s=>Array.from({length:m},(_,k)=>{
   const alfa=ang+(k+s*.25)*2*Math.PI/m
   const d=radio*(.97+.19*Math.sin(5*k+i+3*j+s))
   return p(u+d*Math.cos(alfa),w+.93*d*Math.sin(alfa),altura+s*espesor*.8+.38*Math.cos(4*k+j+i))
  })
  const inf=falda(-1),sup=falda(1)
  for(let k=0;k<m;k++){
   const l=(k+1)%m
   g.tri(inf[k],inf[l],alto,sombra)
   g.tri(sup[l],sup[k],bajo,copa)
   g.tri(inf[k],sup[k],bajo,colorFollaje(familia,sol-.22+.09*Math.sin(k+i)))
   g.tri(sup[k],inf[l],alto,colorFollaje(familia,sol-.1+.08*Math.cos(k+j)))
  }
  if(!movil)g.tubo(horquilla,p(u+uz*.93,w-ux*.93,altura-.06),.095,0x594c40,3,0)
 }
}

// Respaldos abiertos, listones horizontales y pares de patas de fundición.
// Cada fila mira al paso central. Se usa una sola cara de doble lado por
// listón y por apoyo fino para conservar el hueco incluso en móvil.
function banca(g,movil,x,v,frente){
 const q=(u,d,h)=>p(x+u,v+d*frente,h+.01)
 const negro=0x292d2e
 const tira=(a,b,c,d,k)=>g.quad(q(-1,a,b),q(1,a,b),q(1,c,d),q(-1,c,d),k)
 for(let j=0;j<4;j++){
  const h=.5+j*.112,d=-.2-j*.021
  tira(d,h,d-.016,h+.08,j%2?negro:0x333737)
 }
 tira(-.24,.45,.29,.45,0x373a39)
 tira(.29,.45,.29,.39,negro)
 for(const u of [-.89,.89]){
  const banda=(a,b,c,d,w)=>g.quad(q(u-.025,a,b),q(u-.025,c,d),q(u+.025,c+w,d),q(u+.025,a+w,b),negro)
  banda(-.265,0,-.17,.45,.052)
  banda(.22,0,.13,.45,.052)
  banda(-.19,.4,-.285,.93,.044)
  banda(.14,.42,.21,.63,.046)
  banda(.21,.63,-.21,.67,.05)
  if(!movil){
   g.quad(q(u-.024,-.24,0),q(u+.024,-.24,0),q(u+.024,-.16,.45),q(u-.024,-.16,.45),negro)
   g.quad(q(u-.024,.25,0),q(u+.024,.25,0),q(u+.024,.17,.45),q(u-.024,.17,.45),negro)
   g.quad(q(u-.022,.22,.63),q(u+.022,.22,.63),q(u+.022,-.21,.67),q(u-.022,-.21,.67),negro)
  }
 }
}

// Silueta calada del aro en P01/P01a/P02 (columnas 1301, 1167 y 888).
// Se conserva el espacio negativo sin reproducir gráfica ni inscripciones.
function aro(g,movil){
 const q=(u,h)=>p(-71+.76*u,7.86+.65*u,h)
 const anillo=(r,a)=>q(r*Math.cos(a),1.83+r*Math.sin(a))
 const n=movil?14:20
 for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n
  g.quad(anillo(.98,a),anillo(1.06,a),anillo(1.06,b),anillo(.98,b),0xacbec2)
  if(i%2===0){
   const k=[0xd3ab47,0x637c90,0xb86947,0x5f8c7d][i/2%4]
   g.quad(anillo(.13,a),anillo(.99,a),anillo(.99,a+.55*(b-a)),anillo(.13,b),k)
  }
 }
 for(const u of [-.72,.72])g.quad(q(u,.01),q(u+.09,.01),q(u+.09,1.21),q(u,1.21),0x9bacae)
 g.caja(p(-72.35,4.78,.57),1.36,1.13,.94,0xdedcd3,-.08)
}

export function dibujar(g,movil){
 aro(g,movil)
 piso(g)
 arboles.forEach((a,i)=>arbol(g,movil,a,i))
 for(const x of [-65.15,-60.25,-54.6,-51.1,-43.2,-39.8,-31,17.8,22.4,27.9,32.05,42.5]){
  banca(g,movil,x,4.38,1)
 }
 for(const x of [-63.65,-59.4,-54.2,-49.2,-42.65,-30,19.1,24.1,27.95,33.05,38.8,43.9]){
  banca(g,movil,x,10.8,-1)
 }
}
