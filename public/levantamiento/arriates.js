// Detalle de dibujo, en metros del modelo. Cada mata comparte el atlas de las
// copas. El par de puntas va primero para que la ramilla nazca en la raíz.
import {colorFollaje} from './follaje.js'
const giro=2.399963
const radial=([x,y,z],a,r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]

// Las hojas exteriores se abren y las centrales crecen hacia la luz.
// Se acota cada vértice al cilindro del ejemplar, incluido el lado en sombra.
export function mata(tri,p,r,h,s,n=14){
 const fase=s*giro,familia=(s>>>0)%4
 for(let i=0;i<n;i++){
  const t=(i+.5)/n,a=fase+i*giro,b=Math.sin(a*3.61)
  const u=r*(.92-.48*t+.075*b),v=h*(.42+.48*t+.09*Math.cos(5*a))
  const punta=l=>radial(p,a+l*(.69+.29*t),u,v+l*.085*h*b)
  tri(punta(-1),punta(1),radial(p,a+2.6,r*.18,0),
   colorFollaje(i%5?familia:2,.79+.44*t+.13*b))
 }
}

// Seis brotes solapados. Un anillo común une la horquilla al tronco.
// La envolvente respeta el radio y la altura aun con semillas negativas.
export function arbolBajo(tri,p,r,h,s,frondas=12){
 const eje=radial(p,s,.061*r,h*(.337+.039*Math.sin(s)))
 const aro=(q,i,d)=>radial(q,s+(i%5)*1.256637,d*h,0)
 const color=(s>>>0)%4
 for(let i=0;i<5;i++){
  const k=i%2?0x695442:0x706641
  const a=aro(eje,i,.017),b=aro(eje,i+1,.017)
  tri(aro(p,i,.033),a,b,k)
  tri(b,aro(p,i+1,.033),aro(p,i,.033),k)
 }
 for(let j=0;j<6;j++){
  const t=j*2.51+s*.67,d=j===5?.06:.39+.064*Math.sin(s+4*j)
  const alto=j===5?.79:.618+.082*Math.cos(t*2.9)
  const centro=radial(p,t,d*r,h*alto)
  const hombro=l=>radial(eje,t+l*1.57,.014*h,-.029*h)
  tri(hombro(1),hombro(-1),centro,0x695442)
  tri(eje,radial(eje,t,.007*h,-.057*h),centro,0x706641)
  for(let i=0;i<frondas;i++){
   const u=t+i*giro,w=.44+.092*Math.sin(i*4.577+t)
   const v=Math.sin(u*3.2+j),sesgo=.071*Math.cos(3*u)
   const punta=l=>radial(centro,u+l*.85,w*r,h*(v*.137+l*sesgo))
   const base=radial(centro,u+Math.PI,.154*r,-h*v*.101)
   tri(punta(-1),punta(1),base,colorFollaje(color,1.02+.21*v+.083*Math.sin(s+i)))
  }
 }
}

// Hojas lanceoladas con doblez central, de los tonos secos al verde grisáceo.
export function roseta(tri,p,r,h,s,n=11){
 const tintas=[0x667444,0x8b984d,0x445e45,0x6c8861,0x447263,0x78a08b]
 for(let i=0;i<n;i++){
  const a=(i+s)*giro,t=i/n,k=2*((s+i%2)%3)
  const fin=radial(p,a,r*(.94-.69*t),h*(.26+.73*t+.06*Math.cos(a*4)))
  const lado=l=>radial(p,a+l*.34,r*(.56-.32*t),h*(.23+.36*t))
  const centro=radial(p,a,r*(.53-.32*t),h*(.19+.33*t))
  for(const l of [-1,1]){
   const q=lado(l),c=tintas[k+(l>0?1:0)]
   tri(p,q,centro,c)
   tri(centro,q,fin,c)
  }
 }
}

// Tapizante rastrera en grupos, con unas pocas espigas cálidas.
export function mataFlor(tri,p,r,h,s,n=14){
 mata(tri,p,r,.85*h,s,n)
 const c=s%3===0?0xea9940:s%3===1?0xc74656:0xd87941
 for(let i=0;i<5;i++){
  const a=(i+s)*giro,q=radial(p,a,r*(.38+.18*Math.sin(i*5)),h*(.62+.28*Math.cos(a*4)))
  tri(p,radial(q,a-.91,r*.068,0),q,0x718343)
  tri(radial(q,a,r*.116,-h*.061),radial(q,a+2,r*.121,h*.064),radial(q,a+4,r*.126,h*.081),c)
 }
}

// Marco de piedra y grupos bajos en el antiguo cuadro de tierra de las palmas.
// La rotación es la de la pieza existente y no crece la huella del arriate.
export function piePalma(g,x,z,s){
 const p=(u,v,h)=>[x+.982004*u+.188859*v,h,z-.188859*u+.982004*v]
 const borde=(i,k,h)=>p((i<2?-1:1)*(.56-k),(i===1||i===2?1:-1)*(.51-k),h)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  g.quad(borde(i,0,.118),borde(j,0,.118),borde(j,0,.175),borde(i,0,.175),0x86796a)
  g.quad(borde(i,0,.175),borde(j,0,.175),borde(j,.055,.175),borde(i,.055,.175),0xcbbca4)
  g.quad(borde(i,.055,.175),borde(j,.055,.175),borde(j,.055,.118),borde(i,.055,.118),0x695444)
 }
 for(let i=0;i<4;i++){
  const a=i*1.571
  mata(g.tri,p(.398*Math.cos(a),.36*Math.sin(a),.12),.098,.136+.071*Math.cos(s+i),s+i,9)
 }
 const l=s%2?1:-1
 for(const a of [-1,1])for(const b of [-1,1]){
  const q=p(a*.341,b*.297,.12)
  if(a===l&&b===-1)roseta(g.tri,q,.167,.317,s,9)
  else if(a!==l&&b===1)mataFlor(g.tri,q,.162,.291,s+2)
  else mata(g.tri,q,.158,.235+.051*a,s+3+a,12)
 }
}

// Estratos de altura desigual alrededor del tronco. Radio exterior menor
// que los 87 cm de la boca de cada jardinera de la plaza.
export function cajete(tri,p,s){
 for(let i=0;i<7;i++){
  const a=s+i*.8976,r=.517+.042*Math.sin(s+i*8)
  const q=radial(p,a,r,0),h=.46+.17*Math.cos(3.8*i+s)
  if(i===2)roseta(tri,q,.29,.51,s,9)
  else if((s+i)%4===0)mataFlor(tri,q,.297,h,s+i,12)
  else mata(tri,q,.301,h,s+i,13)
 }
}

// Mantener la entrada entre los dos paños. La proyección se limita a
// la parte interior común de los extremos de cada trapecio del jardín.
export function jardinEscuela(tri,ancho){
 for(const [x,X] of [[.6,5.4],[13,ancho-.6]]){
  if(X<x)continue
  for(let i=0;i<9;i++){
   const q=[x+(X-x)*(i%5)/4,.056,i<5?9.8+.35*Math.cos(i*4):3.1+.84*Math.sin(i)]
   mata(tri,q,.52,.55+.27*Math.sin(i*1.47),Math.floor(X)+i,13)
  }
 }
}

// Jesús García. Brotes de porte bajo dentro del cantero, detrás de la
// guarnición. La parte del fondo queda abierta y el acceso norte libre.
export function cantero(tri,perfil){
 for(let i=1;i<perfil.length;i++){
  const [x,z]=perfil[i-1],[X,Z]=perfil[i]
  const n=Math.floor((z-Z)/1.21)
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,s=j*7+i
   const q=[x+t*(X-x)+.81+.21*Math.sin(s),.095,z+t*(Z-z)]
   mata(tri,q,.54,.39+.17*Math.cos(j*2.46+i),s,12)
  }
 }
}
