import {jardines} from './jardines-pac.js'
import {camellones} from './camellones.js'
// C69 · Paliza y Allende. S0339, S0340, S1017 y S1018, enero de 2026.
// Ejes locales de INEGI, distancias estimadas. Acceso vehicular en chaflán.
import {plaza} from './plaza.js'
import {suelo} from './suelo.js'
import {verde} from './urbano-verde.js'
// Vista panorámica, mapa y calle comparten el mismo arbolado y la reja.
export function emitirPatios(tri,centro){
 const cerca=(x,z)=>!centro||Math.hypot(x-centro[0],z-centro[1])<208
 suelo(tri,centro)
 camellones(tri,centro)
 jardines(tri,centro)
 if(cerca(-147,-215))plaza((a,b,c,k)=>tri(a,b,c,k,'C44-calle'),(a,b,c,k)=>tri(a,b,c,k,'C44-verde'))
 // Plantaciones estimadas en los claros visibles de Paliza y Tehuantepec.
 function arbol(id,x,z,semilla,ancho,alto){
  const p=([a,h,b])=>[x+ancho*a,alto*h,z+ancho*b]
  verde('arbol',semilla,(a,b,c,k)=>tri(p(a),p(b),p(c),k,id),true)
 }
 if(cerca(-425,198))arbol('C70-calle',-425.15,198.22,70,2.45,1.36)
 if(cerca(-410,256)){
  arbol('C73-calle',-396.26,246.04,73,2.68,1.92)
  arbol('C73-calle',-424.58,266.79,74,1.92,1.26)
 }
 if(cerca(131,-473)){
  // Guerrero. Copa detrás de la barda, con el patio libre.
  arbol('C35-calle',131.35,-473.40,35,2.4,1.54)
 }
 if(cerca(-315,180))estacionamiento((a,b,c,k)=>tri(a,b,c,k,'C69-calle'),true)
}
function estacionamiento(emitir,ligero){
 const p=(s,t,y)=>[-311.03-.99107*s+.09774*t,y,161.987+.13333*s+.99521*t]
 const q=(a,b,c,d,k)=>{emitir(a,b,c,k);emitir(a,c,d,k)}
 const hierro=0x235449,blanco=0xf2eee0
 const A=[12.65,2.9],B=[6.15,2.9],C=[1.15,7.9],D=[1.15,20.65],E=[12.65,20.65]
 const suelo=v=>p(...v,.047)
 q(suelo(E),suelo(C),suelo(B),suelo(A),0xa69f91)
 emitir(suelo(E),suelo(D),suelo(C),0xa69f91)
 function poste(s,t,r,y,k){
  const a=[p(s-r,t-r,y),p(s+r,t-r,y),p(s+r,t+r,y),p(s-r,t+r,y)]
  for(let i=0;i<4;i++){
   const x=a[i],z=a[(i+1)%4]
   q([x[0],.046,x[2]],[z[0],.046,z[2]],z,x,k)
  }
  q(...a,k)
 }
 function reja([x,z],[X,Z]){
  const n=Math.ceil(Math.hypot(X-x,Z-z)/2.25)*(ligero?10:14)
  for(let i=0;i<=n;i++){
   const s=x+(X-x)*i/n,t=z+(Z-z)*i/n
   if(i%(ligero?10:14)===0&&i&&i<n)poste(s,t,.042,2.12,hierro)
   else if(i&&i<n){
    const u=x===X?0:ligero?.025:.017,v=u?0:ligero?-.025:-.017
    q(p(s-u,t-v,.15),p(s+u,t+v,.15),p(s+u,t+v,2.08),p(s-u,t-v,2.08),hierro)
   }
  }
  for(const y of [.19,1.81,2.025])
   q(p(x+.008,z+.008,y),p(X+.008,Z+.008,y),p(X+.008,Z+.008,y+.048),p(x+.008,z+.008,y+.048),hierro)
 }
 reja(B,A);reja(D,C)
 for(const v of [A,D])poste(...v,.049,2.12,hierro)
 for(const [x,z] of [B,C]){
  poste(x,z,.103,2.47,blanco)
  poste(x,z,.13,.23,0xaba99c)
 }
 // Dos copas dentro del predio. Preservar el acceso y la continuidad de la calle.
 for(const [s,t,i] of [[9.15,6.45,46],[4.55,15.3,69]]){
  const v=([x,y,z])=>p(s-1.53*x,t+1.56*z,.047+1.42*y)
  verde('arbol',i,(a,b,c,k)=>emitir(v(a),v(b),v(c),k),ligero)
 }
}

// Vistas S1019, S1020, S0622 y esquina de Allende y Hoeffer. Los anchos y relieves son estimaciones.
// El borde de cada frente se lee de izquierda a derecha desde la calle.
export function frenteAllende({id,indice,ancho:w,alto:h,ligero,rect,caja,quad}){
 const cafe=id==='REV-C69-01'&&indice===5
 const porton=id==='REV-C69-02'&&indice===3
 const casa=id==='REV-C69-03'&&indice===2
 const tienda=id==='ola_c-C69-osm-2-1'&&indice<2
 if(!cafe&&!porton&&!casa&&!tienda)return false
 const cal=0xf7f2e8,piedra=0x916953,negro=0x24272a
 let fondo=casa?0xf0c9c0:tienda?0xd59984:cal
 let zocalo=casa?0xc99284:tienda?0x957465:0x936e59
 const alturaZocalo=casa?.38:tienda?.89:.55
 const pieza=(l,b,r,t,e,k)=>ligero?rect(l,b,r,t,e,k):caja(l,b,r,t,0,e,k)
 let x=0
 function muro(l,r){
  rect(l,0,r,h,0,fondo)
  rect(l,0,r,alturaZocalo,.018,zocalo)
 }
 function vano(l,b,r,t,k,marco=false){
  muro(x,l)
  x=r
  rect(l,0,r,b,0,fondo)
  rect(l,t,r,h,0,fondo)
  if(b)rect(l,0,r,Math.min(b,alturaZocalo),.018,zocalo)
  const d=ligero?0:-.16
  rect(l,b,r,t,d,k)
  if(!ligero){
   quad([l,b,0],[l,b,d],[l,t,d],[l,t,0],0xa89684)
   quad([r,b,d],[r,b,0],[r,t,0],[r,t,d],0x928373)
   quad([l,t,0],[r,t,0],[r,t,d],[l,t,d],0x736963)
   quad([l,b,d],[r,b,d],[r,b,0],[l,b,0],cal)
   rect(l,t-.32,r,t,d+.008,0x729093)
  }
  if(marco){
   pieza(l-.19,b,l,t,.067,piedra)
   pieza(r,b,r+.19,t,.067,piedra)
   pieza(l-.19,t,r+.19,t+.22,.072,piedra)
   if(b>.15)pieza(l-.19,b-.14,r+.19,b,.085,piedra)
   if(!ligero){
    for(let y=b+.4;y<t;y+=.4)for(const a of [l-.19,r])rect(a,y,a+.19,y+.012,.073,0xcba68e)
    rect(l-.22,t+.18,r+.22,t+.22,.09,0xbb9177)
   }
  }
 }
 function reticula(l,b,r,t,n,m,k,d){
  if(ligero){n=Math.ceil(n*.56);m=Math.ceil(m*.56)}
  const grosor=ligero?.062:.04
  for(let j=0;j<=n;j++){
   const u=l+(r-l-grosor)*j/n
   rect(u,b,u+grosor,t,d,k)
  }
  for(let j=0;j<=m;j++){
   const y=b+(t-b-grosor)*j/m
   rect(l,y,r,y+grosor,d+.006,k)
  }
 }
 if(cafe){
  vano(.65,.05,2.13,2.96,0x304246,true)
  vano(2.95,.61,w-.71,2.96,0x435961,true)
  reticula(.65,.05,2.13,2.96,3,6,negro,.023)
  reticula(2.95,.61,w-.71,2.96,9,5,negro,.023)
  if(!ligero)rect(1.99,1.04,2.03,1.41,.04,cal)
 }
 if(porton){
  fondo=0xb6b5af
  zocalo=0x87847d
  vano(.3,.03,2.47,2.66,0x525753)
  reticula(.3,.03,2.47,2.66,13,3,negro,.046)
  muro(x,2.76)
  x=2.76
  fondo=cal
  zocalo=piedra
  vano(3.04,.04,w-.27,3.03,0x463637)
  reticula(3.04,.04,w-.27,3.03,8,8,0xa13c31,.041)
  const eje=(3.04+w-.27)*.5
  rect(eje-.043,.04,eje+.043,3.03,.055,0x842f2b)
 }
 if(casa){
  const porton=0x704431
  vano(.25,.03,2.75,3,porton)
  reticula(.25,.03,2.75,3,8,2,0x522f24,.03)
  vano(3.08,.03,4.20,3,0x564336)
  reticula(3.08,.03,4.20,3,7,4,negro,.06)
  const l=4.54,r=w-.26
  vano(l,.92,r,3,0x586567)
  pieza(l-.13,.8,r+.13,.92,.20,cal)
  for(const [a,b]of [[.25,2.75],[3.08,4.2],[l,r]])pieza(a-.13,3,b+.13,3.13,.20,cal)
  reticula(l,.92,r,3,14,3,negro,.17)
  if(!ligero)for(const u of [l,r])caja(u-.023,.92,u+.023,3,0,.185,negro)
 }
 if(tienda){
  // El comercio de Hoeffer colinda con la terraza de dos niveles.
  if(indice===0){
   vano(.52,.03,2.21,3.05,0x454d48)
   reticula(.52,.03,2.21,3.05,9,3,0xd7d6c1,.025)
   vano(2.85,.83,6.58,3.05,0x50696a)
   reticula(2.85,.83,6.58,3.05,3,1,negro,.025)
   pieza(.22,3.16,6.88,3.43,.42,0x784f3b)
   pieza(.22,3.43,6.88,3.94,.089,0x4e6958)
   muro(x,7.04)
   x=7.04
  }
  // El barandal y la lona clara doblan en la esquina.
  const l=x,n=indice===0?2:3,d=(w-l)/n
  fondo=cal
  zocalo=0x82807b
  for(let i=0;i<n;i++){
   const a=l+d*i+.39,b=a+d-.78
   vano(a,.04,b,2.43,0x44494b)
   reticula(a,.04,b,2.43,2,1,0x333738,.03)
  }
  pieza(l,2.57,w,2.79,.101,negro)
  rect(l,2.79,w,h-.33,.029,0x345059)
  const a=indice?l:w-d,b=indice?l+d:w
  for(let i=0;i<=2*n;i++){
   const u=l+(w-l-.076)*i/(2*n)
   pieza(u,2.79,u+.076,h-.33,.071,0x292d2c)
  }
  reticula(a,2.79,b,3.72,14,1,negro,.16)
  pieza(a,h-.58,b,h-.33,.187,0xe3d9bd)
 }
 muro(x,w)
 pieza(0,h-.32,w,h-.14,.122,cal)
 return true
}
