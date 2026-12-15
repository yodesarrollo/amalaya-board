// Camellones del bulevar Miguel Hidalgo y Costilla, entre los ejes OSM
// 28788559 y 258733179. Límites de plazas en ola-c-poniente.geojson.
// Hileras estimadas por las copas de ground-reference.jpg. Los claros
// entre franjas y los remates se dejan libres para el paso.
import {arbolBajo,mata} from './arriates.js'

export function camellones(emitir,centro){
 const cerca=(x,z)=>!centro||Math.hypot(x-centro[0],z-centro[1])<208
 const caras=id=>(a,b,c,k)=>emitir(a,b,c,k,'C'+id+'-verde')
 const arbol=(tri,p,s)=>arbolBajo(tri,p,3.64+.42*Math.cos(3*s),6.85+1.29*Math.sin(5*s),s)

 // C59 y C60, Jardín Hidalgo. C61, tramo al oriente de Plaza #HMO.
 // La foto local se corta al poniente de X −432.77 m.
 for(const [id,x,z,n,paso] of [[59,-367,36,5,9],[59,-365,44.5,5,9],
  [60,-308,30,5,8.45],[60,-306,38,5,8.45]]){
  if(!cerca(x+(n-1)*paso/2,z-1.7))continue
  const tri=caras(id)
  const p=(u,v,y=.087)=>[x+u,y,z-.1*u+v]
  const orilla=(i,s)=>p((i-.5)*paso,s*1.95)
  const canto=(a,b)=>{
   const c=[b[0],-.025,b[2]],d=[a[0],-.025,a[2]]
   tri(a,b,c,0x938669)
   tri(a,c,d,0x938669)
  }
  for(const s of [-1,1])canto(orilla(0,s),orilla(n,s))
  for(const i of [0,n])canto(orilla(i,-1),orilla(i,1))
  for(let i=0;i<n;i++){
   const s=id*11-x+i,u=i*paso
   const a=orilla(i,-1),b=orilla(i,1),c=orilla(i+1,1),d=orilla(i+1,-1)
   tri(a,b,c,i%2?0x827d57:0x797653)
   tri(a,c,d,i%2?0x77744d:0x86805a)
   arbol(tri,p(u+.55*Math.sin(s),.32*Math.cos(s)),s)
   for(const l of [-1,1]){
    const v=Math.sin(s*3.6+l)
    mata(tri,p(u+l*(1.47+.54*v),.64*v),1.08+.18*v,.74+.27*v,s+l,14)
    mata(tri,p(u+l*3.19,-.73*v),.63+.19*v,.48-.18*v,s+7,9)
   }
  }
 }

 // Parque Lineal Hidalgo. Vista satelital del 14-dic-2026. Dos bandas
 // entre Galeana y Ocampo. Al este se interrumpen junto a los monumentos.
 // Ejes estimados sobre el polígono local. El andador y los cruces quedan libres.
 for(const [id,x,z,largo,lado,pies] of [
  [62,-518,54.55,38,-1,[12,19,24,29,34]],
  [62,-517,61.1,38,1,[5,17,22,27,32]],
  [61,-461,46.8,62,-1,[2,9,15,34,40,46,52,58]],
  [61,-460,54.3,62,1,[2,12,18,24,31,38,44,51,58]]
 ]){
  if(!cerca(x+largo/2,z-3))continue
  const tri=caras(id),p=(u,v,y=.085)=>[x+u,y,z-.108*u+v]
  const tramos=id===62?[[0,largo]]:lado<0?[[0,17],[25,largo]]:[[0,4],[9,largo]]
  for(const [a,b] of tramos){
   const r=id===62?1.66:1.42
   const borde=[p(a,-r+.55),p(a+.55,-r),p(b-.55,-r),p(b,-r+.55),
    p(b,r-.55),p(b-.55,r),p(a+.55,r),p(a,r-.55)]
   for(const [i,A] of borde.entries()){
    const B=borde[(i+1)%8],C=[A[0],-.02,A[2]],D=[B[0],-.02,B[2]]
    tri(A,B,p((a+b)/2,0),id===62?0x737649:0x848056)
    tri(A,C,B,0x938669)
    tri(C,D,B,0x938669)
   }
  }
  for(const [i,u] of pies.entries()){
   const semilla=5*x+i*11+lado,t=id===62&&u>16?1.13:.84+.13*Math.cos(semilla)
   arbolBajo(tri,p(u,.18*Math.sin(semilla)),3.2*t,Math.max(6.78,6.5*t),semilla,8)
   mata(tri,p(u+.84*lado,.38*Math.cos(i)),.69,.46+.13*Math.sin(i),semilla,9)
  }
 }
 // Alonso Vidal y Bicentenario conservan libres sus explanadas. En
 // Zaragoza las copas siguen los claros entre senderos OSM, sin tapar
 // el kiosco. No se extrapolan al atrio de Catedral fuera de la imagen.
 for(const [id,pies] of [
  [57,[[-355,5]]],
  [72,[[-342,229],[-346,260]]],
  [65,[[-429,97],[-429,83],[-413,80],[-412,95],[-404,106],[-394,97],
       [-392,123],[-409,135],[-426,134],[-428,151],[-409,149],[-398,149]]]
 ]){
  const tri=caras(id)
  // Suelo ajardinado entre los ejes peatonales de Zaragoza y bajo las
  // copas aisladas. El perímetro desciende hasta el terreno de referencia.
  const paños=id===65?[
   [-430,95,-430,101,-425,106,-426,95],[-426,77,-431,77,-431,88,-426,88],
   [-420,94,-418,105,-416,105,-407,92],[-421,76,-419,87,-403,85,-395,73],
   [-408,113,-402,112,-403,97,-411,110],[-387,111,-391,78,-398,90,-395,112],
   [-387,117,-394,119,-392,137,-383,145],[-415,129,-414,139,-403,138,-414,128],
   [-412,155,-387,152,-397,143,-413,145],[-424,129,-431,140,-421,139,-422,130],
   [-431,157,-419,155,-420,146,-431,147]
  ]:pies.map(([x,z])=>[x-2,z-2,x-2,z+2,x+2,z+1.7,x+2,z-2.3])
  for(const [i,q] of paños.entries()){
   const x=(q[0]+q[2]+q[4]+q[6])/4,z=(q[1]+q[3]+q[5]+q[7])/4
   if(!cerca(x,z))continue
   const fin=j=>[q[j],-.025,q[j+1]]
   for(let j=0;j<8;j+=2)tri(fin(j),fin((j+2)%8),[x,.071,z],
    [0x868553,0x737649,0x848056,0x787c50][(i+j/2)%4])
  }
  for(const [i,[x,z]] of pies.entries()){
   if(!cerca(x,z))continue
   const s=id*17+i
   arbol(tri,[x,-.025,z],s)
   mata(tri,[x+.76*Math.sin(s),0,z+.76*Math.cos(s)],1.31,.72+.19*Math.cos(s*2),s+1,14)
  }
 }
}
