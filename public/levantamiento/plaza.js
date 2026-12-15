import {cajete,mata} from './arriates.js'
// Parque Leona Vicario. S0046, S0050, S0970, S0973, S0029 y S0031.
// Ejes INEGI y cubiertas locales. Acabados, árboles, cotas y trazado estimados.
import {colorFollaje} from './follaje.js'
import {verde} from './urbano-verde.js'
export function plaza(emitir,brotes=emitir){
 const p=(x,z,y)=>[-171+.995*x-.123*z,y,-180-.098*x-.993*z]
 const cara=(a,b,c,d,k)=>{emitir(a,b,c,k);emitir(a,c,d,k)}
 const suelo=(x,z,X,Z,h,k)=>cara(p(x,z,h),p(X,z,h),p(X,Z,h),p(x,Z,h),k)
 const paño=(x,z,X,Z,y,h,k)=>cara(p(x,z,y),p(X,Z,y),p(X,Z,h),p(x,z,h),k)
 const piedra=0xe7ddc8,gris=0x948e82,negro=0x373c3c,blanco=0xf6f3e8,rojo=0xac4531
 function caja(x,z,X,Z,y,h,k){
  paño(x,z,X,z,y,h,k)
  paño(X,z,X,Z,y,h,k)
  paño(X,Z,x,Z,y,h,k)
  paño(x,Z,x,z,y,h,k)
  suelo(x,z,X,Z,h,k)
 }
 const poste=(x,z,h,k,r=.064)=>caja(x-r,z-r,x+r,z+r,.06,h,k)
 const loseta=0xb9aa94
 suelo(2,2,33,26,.06,loseta)
 suelo(31,26,33,60,.06,loseta)
 suelo(2,26,7.5,60,.06,loseta)
 suelo(7.5,57.5,31,60,.06,loseta)
 suelo(33,2,55,19,.06,0xb99877)
 suelo(33,19,55,42,.06,0xb7b4ad)
 suelo(33,42,55,60,.06,0xc9ae85)

 // Cerramientos. Dejar claros en los accesos a la plaza.
 function muro(x,z,X,Z,h){
  caja(x,z,X,Z,.06,h-.085,piedra)
  caja(x-.035,z-.035,X+.035,Z+.035,h-.085,h,gris)
 }
 function reja(x,z,X,Z,y){
  const m=Math.ceil(Math.hypot(X-x,Z-z)/.32)
  const tramo=(i,j,a,b)=>paño(x+(X-x)*i,z+(Z-z)*i,x+(X-x)*j,z+(Z-z)*j,a,b,negro)
  for(let i=0;i<m;i++)tramo(i/m,(i+(i%7?.104:.235))/m,y,y+1.45)
  const l=.01
  for(const a of [.17,1.28])paño(x+l,z+l,X+l,Z+l,y+a,y+a+.058,negro)
 }
 muro(54.5,4,54.84,22,.63)
 muro(54.5,22.11,54.84,39,1.08)
 // Aparejo esquemático en el tramo de piedra frente a Yáñez.
 for(let i=0;i<3;i++)for(let j=0;j<16;j++){
  const z=22.28+i*.19+j*1.01
  paño(54.855,z,54.855,z+.965,.074+.305*i,.354+.305*i,[0xe0d5c3,0xd9d1bf,0xe4daca][(i+j)%3])
 }
 muro(54.5,41,54.84,57,.61)
 muro(35,2.4,53,2.74,.42)
 muro(2.3,32,2.65,56,.78)
 muro(13,25.1,25.8,25.5,.71)
 reja(54.67,4,54.67,22,.63)
 reja(54.67,41,54.67,57,.61)
 reja(35,2.57,53,2.57,.42)
 reja(2.48,32,2.48,56,.78)

 // Módulo de acceso al oeste y cubiertas de sombra.
 const turquesa=0x29a6ad,naranja=0xda7436
 caja(2.8,21.5,7.3,26,.06,3.37,turquesa)
 for(let i=0;i<3;i++){
  const z=21.8+1.33*i,y=i===1?.08:.57
  paño(2.77,z,2.77,z+1.26,y,2.59,negro)
  paño(2.74,z+.063,2.74,z+1.20,y+.07,2.52,0x3a5a60)
  paño(2.71,z,2.71,z+1.26,2.07,2.14,blanco)
 }
 caja(2.74,21.48,7.32,26.02,2.89,3.12,0x197f87)
 function techo(x,z,X,Z,y,h,k){
  cara(p(x,z,y),p(X,z,y),p(X,Z,h),p(x,Z,h),k)
  paño(x,z,X,z,y-.14,y,k)
  paño(x,Z,X,Z,h-.14,h,k)
  for(const a of [x,X])cara(p(a,z,y-.14),p(a,Z,h-.14),p(a,Z,h),p(a,z,y),k)
 }
 techo(2.39,21.5,7.51,26.27,3.37,3.59,0x728282)
 for(const x of [2.8,7.3])emitir(p(x,21.5,3.37),p(x,26,3.37),p(x,26,3.577),turquesa)
 paño(2.8,26,7.3,26,3.37,3.577,turquesa)
 caja(2.67,23.28,2.72,23.35,1.12,1.44,blanco)
 techo(2.39,16.38,7.51,21.48,2.36,3.36,naranja)
 for(const x of [2.6,7.24])poste(x,16.62,2.407,naranja)
 for(const z of [27.1,29.4]){
  poste(3.86,z,2.24,negro)
  caja(3.18,z,3.83,z+.11,.06,.48,negro)
 }
 techo(2.74,26.83,4.09,29.75,2.24,2.24,negro)
 caja(3.14,26.98,3.78,29.58,.48,.58,0x937856)
 caja(3.65,26.98,3.76,29.58,.58,.97,0x937856)

 // Cancha exterior con dos tableros y grada techada.
 for(const z of [22,39])suelo(34,z,52,z+.105,.083,blanco)
 for(const x of [34,43,52])suelo(x,22.11,x+.1,38.99,.083,blanco)
 function aro(x,z,r,g,h,k){
  const a=(i,R)=>p(x+R*Math.sin(i*Math.PI/8),z+R*Math.cos(i*Math.PI/8),h)
  for(let i=0;i<16;i++)cara(a(i,r),a(i+1,r),a(i+1,r+g),a(i,r+g),k)
 }
 aro(43,30.5,1.36,.09,.094,blanco)
 for(const s of [-1,1]){
  const x=43+8*s,a=x+.62*s
  poste(a,30.5,3.58,negro,.09)
  caja(x-.044,29.56,x+.044,31.44,2.96,4.09,blanco)
  caja(x-.68,30.42,x+.68,30.58,3.21,3.34,gris)
  aro(x-.32*s,30.5,.21,.048,3.06,rojo)
  paño(x,30.44,x-.17*s,30.44,3.02,3.086,rojo)
  const curva=(i,r)=>p(x-s*r*Math.sin(i*Math.PI/14),30.5+r*Math.cos(i*Math.PI/14),.104)
  for(let i=0;i<14;i++)cara(curva(i,5.74),curva(i+1,5.74),curva(i+1,5.84),curva(i,5.84),blanco)
  for(const z of [28,33])suelo(s<0?34.12:47,z,s<0?39:51.99,z+.095,.083,blanco)
  suelo(43+4*s,28.1,43+4*s+.1,33,.083,blanco)
 }
 for(let i=0;i<3;i++)caja(30.54+i*.73,25.25,31.26+i*.73,35.75,.06,1.21-.35*i,rojo)
 for(const z of [25.5,30.5,35.5])poste(30.26,z,3.62,negro)
 techo(30.03,25,33.02,36,3.62,3.62,0x898c89)
 for(const x of [49,53])for(const z of [53.5,57])poste(x,z,2.91+.34*(z-53.3)/3.9,blanco)
 techo(48.6,53.3,53.4,57.2,2.91,3.25,blanco)

 // Juegos en el recinto norte. Los aparatos concretos son indicativos.
 const ocre=0xcf8443
 for(const x of [37,39.4])for(const z of [47,50.6])poste(x,z,2.09,ocre)
 for(const x of [37,39.4])caja(x-.061,46.95,x+.061,50.65,2.09,2.18,0x416a6a)
 for(let i=0;i<8;i++)paño(37,47+.49*i,39.4,47+.49*i,2.11,2.18,0x416a6a)
 for(let i=1;i<6;i++)paño(37,47,39.4,47,.31*i,.31*i+.059,0x416a6a)

 // Palmas y macizos bajos, sin cerrar la vista hacia la cancha.
 const radial=(x,z,t,r,h)=>p(x+Math.cos(t)*r,z+Math.sin(t)*r,h)
 for(const [x,z,h]of [[39.3,10.2,6.4],[47,48.1,7.2]]){
  for(let j=0;j<7;j++){
   const a=j*2*Math.PI/7,b=(j+1)*2*Math.PI/7
   cara(radial(x,z,a,.204,.06),radial(x,z,b,.204,.06),
        radial(x,z,b,.148,h),radial(x,z,a,.148,h),0x80694d)
  }
  for(let i=0;i<17;i++){
   const t=i*2.4,m=i%3,r=1.32-.17*m,y=h+.4+.35*m
   const a=radial(x,z,t-.34,r,y),b=radial(x,z,t+.34,r,y+.09)
   const base=p(x,z,h-.14),fin=radial(x,z,t+.10,1.83*r,y+m*.55-1.15)
   emitir(a,b,base,colorFollaje(3,.83+.14*m))
   emitir(b,a,fin,colorFollaje(2,.92+.11*m))
   emitir(radial(x,z,t-.085,r,y),radial(x,z,t+.085,r,y),base,0x656043)
   emitir(radial(x,z,t-.085,r,y),fin,radial(x,z,t+.085,r,y),0x67743b)
  }
 }
 // Brotes bajos que dejan entrever el suelo y la reja.
 for(const [x,z,r]of [[36.5,5.3,1.31],[43.2,6.7,.91],[50.3,8.4,1.32]]){
  for(const l of [-1,1])mata(brotes,p(x+.64*l*r,z-.51*r,.06),.48*r,.51*r,Math.floor(x)+l)
  for(let i=0;i<36;i++){
   const t=i*2.4,f=(i+.5)/36,u=r*(.96-.85*f)
   const y=.06+(.48+.74*f+.14*Math.cos(i*5))*r
   const a=radial(x,z,t-.58,u,y+.15*r),b=radial(x,z,t+.58,u+.28*r,y-.14*r)
   emitir(a,b,radial(x,z,t+1,.32*r,.07),colorFollaje(i%3?0:2,.72+.53*f))
  }
 }

 // Las copas aprovechadas del visor ligero llevan cajete propio.
 for(const [s,x,z,r,h]of [
  [1,5.3,10.8,2.2,1.65],[2,10.2,7.5,2.4,1.78],[3,10.7,18.4,2.7,2.04],
  [4,19.4,21.2,2.1,1.57],[5,19.4,13.7,2,1.48],[6,19.4,6.2,1.8,1.36],
  [7,28,20.7,1.4,1.21],[8,4.1,56,2,1.88],[9,5.1,33,1.7,1.6],
  [10,34.5,43,2.2,1.63],[12,21,58.4,1.14,1.23],[13,33.1,55.8,2,1.6],
  [15,41.6,55.9,2.3,1.4]
 ]){
  const t=s<8||s===9
  if(t){
   caja(x-1,z-1,x+1,z+1,.06,.44,piedra)
   caja(x-1.05,z-1.05,x+1.05,z+1.05,.44,.54,gris)
   suelo(x-.87,z-.87,x+.87,z+.87,.555,0x886e50)
   cajete(brotes,p(x,z,.555),s)
  }
  const mundo=([a,b,c])=>p(x+a*r,z+c*r,(t?.55:.06)+h*b)
  verde('arbol',s,(a,b,c,k)=>{
   if(Math.max(a[1],b[1],c[1])>.04)emitir(mundo(a),mundo(b),mundo(c),k)
  },true)
 }
}
