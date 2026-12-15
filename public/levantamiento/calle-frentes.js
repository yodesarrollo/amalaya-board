import {cantero} from './arriates.js'
// Acabados de calle. S0427, S0428, S1089, S0008–10 y ejes de sitios.json.
// Posiciones y dimensiones estimadas. No son parte de la red transitable.
import {emitirPatios} from './parqueo.js'
import {verde} from './urbano-verde.js'
import {mueble,tendido} from './urbano-muebles.js'

const asfalto=0x636665, acera=0xc7bfaa, borde=0xa9a18b
const norte=-Math.PI/2
const punto=(a,b,y)=>[a,y,b]
export function emitirFrentes(tri,centro,hilo){
 const cerca=(x,z)=>!centro||Math.hypot(x-centro[0],z-centro[1])<208
 let id
 const cara=(a,b,c,k)=>tri(a,b,c,k,id)
 const plano=(a,b,c,d,k)=>{cara(a,b,c,k);cara(a,c,d,k)}
 const franja=(A,B,y,k)=>{
  const a=punto(A[0],A[1],y),b=punto(B[0],B[1],y)
  const c=punto(B[2],B[3],y),d=punto(A[2],A[3],y)
  plano(a,b,c,d,k)
  return [a,b,c,d]
 }
 const suelo=(cortes,k=borde)=>{
  for(let i=1;i<cortes.length;i++){
   const [a,b,c,d]=franja(cortes[i-1],cortes[i],.10,acera)
   const bajo=p=>[p[0],.01,p[2]]
   if(i===cortes.length-1)plano(b,c,bajo(c),bajo(b),borde)
   if(i===1)plano(a,d,bajo(d),bajo(a),borde)
   plano(c,d,bajo(d),bajo(c),k)
   const labio=(u,v)=>u.map((x,j)=>j===1?.107:x+.06*(v[j]-x))
   plano(labio(c,c),labio(d,d),labio(d,a),labio(c,b),k)
  }
 }
 const objeto=(tipo,x,z,giro,semilla,ancho=1,alto=1)=>{
  const c=Math.cos(giro)*ancho,s=Math.sin(giro)*ancho
  const local=([u,y,v])=>[x+c*u-s*v,.10+alto*y,z+s*u+c*v]
  const dibujar=(a,b,c,k)=>cara(local(a),local(b),local(c),k)
  if(tipo==='arbol')verde(tipo,semilla,(a,b,c,k)=>{
   if(semilla>=584&&Math.max(a[1],b[1],c[1])<.07)return
   dibujar(a,b,c,k)
  },true)
  else mueble(tipo,semilla,dibujar,true)
  return [tipo,x,.1,z,giro,semilla]
 }
 emitirPatios(tri,centro)
 if(cerca(-87,91)){
  id='C08-calle'
  // Sufragio, c08-sw-foto.jpg. Portón cerrado sobre el primer paño ciego.
  // Se mantiene la esquina ortogonal. Relieve estimado, sin abrir el muro.
  const L=Math.hypot(57.8,15.8)
  const p=(s,y,d)=>[-88.8+(57.8*s+15.8*d)/L,y,91+(57.8*d-15.8*s)/L]
  const tramo=(x,d,X,D,b,h,k)=>plano(p(x,b,d),p(X,b,D),p(X,h,D),p(x,h,d),k)
  const marco=0xb9bdb3,sombra=0x797f7c
  for(const [b,h,d] of [[.11,1.6,.05],[1.6,4.4,0]]){
   tramo(.12,d,.12,.14,b,h,sombra)
   tramo(2.9,.14,2.9,d,b,h,sombra)
  }
  for(const [x,X] of [[.12,.39],[2.63,2.9]]){
   tramo(x,.14,X,.14,.11,1.6,0x919b98)
   tramo(x,.14,X,.14,1.6,4.4,marco)
  }
  const canto=(x,X,y,d,D)=>plano(p(x,y,D),p(x,y,d),p(X,y,d),p(X,y,D),sombra)
  canto(.12,2.9,4.4,.14,0)
  for(const [b,h,d] of [[.11,2.66,.09],[3.06,4.03,.06]]){
   tramo(.39,.14,.39,d,b,h,sombra)
   tramo(2.63,d,2.63,.14,b,h,sombra)
   canto(.39,2.63,h,d,.14)
  }
  tramo(.39,.14,2.63,.14,2.66,3.06,marco)
  tramo(.39,.14,2.63,.14,4.03,4.4,marco)
  tramo(.39,.06,2.63,.06,3.06,4.03,0xd4d6cb)
  canto(.39,2.63,3.06,.14,.06)
  for(let i=0;i<14;i++){
   const x=.39+.16*i
   tramo(x,.09,x+.035,.11,.11,2.66,0x656c68)
   tramo(x+.035,.11,x+.16,.09,.11,2.66,0x929992)
  }
 }
 if(cerca(190,-220)){
  id='C41-calle'
  // El eje sigue el segmento Guerrero–Matamoros. El borde interior se
  // ajusta a los dos extremos del paño sur y a los ochavos del mercado.
  const M=(u,v)=>[164.08+.99692*u+.07849*v,-223.34-.07849*u+.99692*v]
  const corte=(u,v,w)=>[...M(u,v),...M(u,w)]
  suelo([corte(-4,-3.56,1.6),corte(0,0,2.8),corte(52.36,0,2.8),corte(57,-4,1.5)])
  // Bajo la acera, hasta la calzada del mapa. En el visor sin
  // cartografía continuar hasta la otra orilla del eje.
  franja(corte(-11,1.4,centro?16:10.65),corte(64,1.4,centro?13:8.1),centro ? .05 : .037,asfalto)
  // Farol verde de cabeza circular y parquímetro. La sección gira en
  // torno al eje vertical, con último disco de cierre.
  const columna=(u,v,perfil)=>{
   const [x,z]=M(u,v)
   let ant
   for(const [y,r,k] of perfil){
    const aro=Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*r,y,z+Math.sin(i*Math.PI/4)*r])
    if(ant)aro.forEach((p,i)=>{const j=(i+1)%8;plano(ant[i],ant[j],aro[j],p,k)})
    ant=aro
   }
   for(let i=2;i<8;i++)cara(ant[0],ant[i-1],ant[i],perfil.at(-1)[2])
  }
  const verdeFuste=0x25674c
  columna(23.25,2.32,[[.1,.102],[.38,.098,verdeFuste],[4.68,.052,verdeFuste],
   [4.78,.115,verdeFuste],[4.96,.155,0xeae5cb],[4.99,.22,verdeFuste],[5.06,.19,verdeFuste],[5.12,.04,verdeFuste]])
  columna(29.6,2.4,[[.10,.032],[.95,.032,0x747776],[1.04,.084,0x707776],[1.28,.088,0x979c98],[1.33,.053,0x535955]])
 }
 if(!cerca(620,-124))return
 id='C47-calle'
 // Izquierda y derecha de la calle, desde la bifurcación hacia Arista.
 // Ajustar el borde oeste al pie de la guarnición ya existente.
 const calzada=[[617.8,-89,626,-89],[617.75,-90.15,626.06,-90.15],
  [617.55,-100,626.59,-100],[617.25,-105.5,626.29,-105.5],
  [616.94,-109.55,625.82,-109.55],[616.85,-110.15,625.75,-110.15],
  [616.54,-112.34,625.5,-112.34],[615.93,-116.5,624.74,-116.5],
  [614.76,-124.33,623.29,-124.33],[614.62,-124.93,623.18,-124.93],
  [611.55,-140.68,620.28,-140.68],[611.28,-142.02,620.03,-142.02],
  [611.25,-142.18,620,-142.18],[610.5,-146.01,619.21,-146.01],
  [608.95,-153.89,617.59,-153.89],[608.36,-156.5,617.05,-156.5],[607.6,-159.7,616.4,-159.7]]
 // El piso de Arista retoma el cruce en la última sección.
 for(let i=1;i<calzada.length;i++)franja(calzada[i-1],calzada[i],centro ? .05 : .037,asfalto)
 suelo([[616,-90.15,617.75,-90.15],[616,-100,617.55,-100],
  [616,-105.5,617.25,-105.5],[616,-109.55,616.94,-109.55]])
 // El firme desciende para dar continuidad al paso bajo el dintel.
 const ingreso=[[616,-109.55,616.94,-109.55,.10],[616,-110.15,616.85,-110.15,.058],
  [612,-116.5,615.93,-116.5,.058],[612.95,-124.33,614.76,-124.33,.058],
  [613.05,-124.93,614.62,-124.93,.10]]
 for(let i=1;i<ingreso.length;i++){
  const [x,z,u,v,h]=ingreso[i-1], [X,Z,U,V,H]=ingreso[i]
  plano([x,h,z],[u,h,v],[U,H,V],[X,H,Z],0xb4aea3)
  plano([u,h,v],[u,.02,v],[U,.02,V],[U,H,V],borde)
 }
 suelo([[613.05,-124.93,614.62,-124.93],[609.94,-140.68,611.55,-140.68],
  [609.65,-142.02,611.28,-142.02],[608.87,-146.01,610.5,-146.01],[607.32,-153.89,608.95,-153.89]])
 const postes=[
  objeto('poste',617.12,-102.85,norte-.11,13),
  objeto('poste',613.42,-129.45,norte-.19,20),
  objeto('poste',611.91,-137.04,norte-.19,22)
 ]
 for(let j=1;j<postes.length;j++){
  const p=postes[j-1],q=postes[j]
  // En el visor móvil se trazan conductores finos con cobertura de
  // píxel y oclusión. No proyectar sombras de trazo discontinuo.
  if(!hilo)tendido(p,q,cara,true)
  const bajos=[[5.15,.021],[5.40,.034],[5.53,.018],[5.9,.016]]
  if(hilo)bajos.push([8.17,.029,.72],[8.17,.029,-.72])
  const punto=(p,d)=>[p[1]-Math.sin(p[4])*d,p[3]+Math.cos(p[4])*d]
  for(const [y,r,d=0] of bajos){
   const [x,z]=punto(p,d),[X,Z]=punto(q,d)
   let a
   for(let i=0;i<=8;i++){
    const t=i/8,b=[x+(X-x)*t,y-.047*(z-Z)*t*(1-t),z+(Z-z)*t]
    if(a){
     if(hilo)hilo(a,b,r,0x393c3c)
     else plano(a,[a[0],a[1]+r,a[2]],[b[0],b[1]+r,b[2]],b,0x333535)
    }
    a=b
   }
  }
 }
 // El arbolado y la guarnición roja se ven en S0008. Se deja abierto el
 // paso peatonal del norte. La distribución interior es interpretativa.
 const parque=[[633,-101,629,-101],[629.6,-105,626.8,-105],
  [628,-112.34,625.4,-112.34],[622.5,-142.18,619.85,-142.18],
  [620.6,-152.2,617.9,-152.2]]
 suelo(parque,0xad4d40)
 cantero((a,b,c,k)=>tri(a,b,c,k,'C47-verde'),parque)
 for(let i=1;i<parque.length;i++){
  const perfil=([x,z])=>[x,z,x+24,z]
  franja(perfil(parque[i-1]),perfil(parque[i]),.095,0xa69772)
 }
 for(const [i,[x,z,r,h]] of [
  [632.8,-104,1.85,1.18],[629.7,-110.2,1.77,1.35],[628.7,-118.3,2.01,1.42],
  [628.6,-126,1.52,1.16],[626.1,-132.8,2.11,1.45],[623.6,-140,1.86,1.42],
  [622.4,-148.5,1.96,1.51],[637.8,-112.2,2.15,1.52],[637,-123,1.8,1.33],
  [635.55,-134.3,2.22,1.66],[632.25,-145,2.12,1.56],[642.4,-139,2.05,1.58]
 ].entries()){
  objeto('arbol',x,z,i*2.4,97+i,r,h)
  // Brotes laterales del mismo pie, con diferente inclinación y porte.
  if(i<7)objeto('arbol',x,z,i*2.4+2,584+i,r*.94,h*.87)
 }
 objeto('farola',626.28,-110.2,1.37,4)
 objeto('farola',620.25,-141.75,1.37,7)
 objeto('banca',627.65,-115.1,1.38,11)
 objeto('banca',623.15,-135,1.38,23)
}
