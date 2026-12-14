// Congreso de Sonora. Calco aéreo y observación de Pedro Moreno (enero de
// 2026). Perfil, apoyos, ubicación del relieve y cotas son aproximaciones.
export function cubiertaCongreso({id,pts,base,alto,tono},emitir){
 if(!/^REV-C76-0[3-6]$/.test(id))return false
 // Anillo en XZ desde el suroeste. El techo central tiene dos ochavos
 // al norte para liberar la vuelta. u crece al este y v hacia el sur.
 const [so,se,este,ne,no,oeste]=pts
 const doble=pts.length===6
 const mezclar=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
 const giro=.06
 function p(u,v,y){
  const sur=mezclar(so,se,u)
  const norte=mezclar(doble?no:ne,doble?ne:este,u)
  const paso=doble?mezclar(oeste,este,u):norte
  const [x,z]=!doble?mezclar(norte,sur,v):v<giro?mezclar(norte,paso,v/giro):mezclar(paso,sur,(v-giro)/(1-giro))
  return [x,y,z]
 }
 function cara(a,b,c,d,k){
  emitir(a,b,c,k)
  emitir(a,c,d,k)
 }
 // Cuatro cantos de un paño, con las dos caras en el mismo orden.
 function cantos(a,b,k){
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   cara(a[i],a[j],b[j],b[i],k)
  }
 }
 if(id==='REV-C76-06'){
  // Barda lisa. El recuadro y el goterón caben en el espesor de la planta.
  const f=(u,y)=>[p(0,0,y),p(0,1,y),p(u,1,y),p(u,0,y)]
  const altoMuro=alto-.075
  cantos(f(.71,0),f(.71,.17),0xd6d2c9)
  cantos(f(.71,.17),f(.71,altoMuro),tono)
  cantos(f(1,altoMuro),f(1,alto),0xe4e1d7)
  cara(...f(1,alto),tono)
  cara(p(.71,0,altoMuro),p(1,0,altoMuro),p(1,1,altoMuro),p(.71,1,altoMuro),0xb9b5aa)
  const placa=(u,d)=>[p(u,.54-d,.88+d),p(u,.46+d,.88+d),p(u,.46+d,1.72-d),p(u,.54-d,1.72-d)]
  cantos(placa(.71,0),placa(1,0),0xc9c4b8)
  cara(...placa(1,0),0xf9f7ef)
  return true
 }
 const n=doble?3:4
 const canto=.11,ocre=0xd8a448
 const caraInferior=v=>base+(alto-base-canto)*(1-Math.abs(2*(n*v%1)-1))
 // La triangulación sigue cada cumbrera, limahoya y cambio de contorno.
 const pasos=Array.from({length:2*n+1},(_,i)=>i/(2*n))
 if(doble)pasos.splice(1,0,giro)
 for(let j=1;j<pasos.length;j++){
  const a=pasos[j-1],b=pasos[j]
  const vert=(u,v,h=0)=>p(u,v,caraInferior(v)+h)
  const arista=(s,t)=>cara(vert(...s),vert(...t),vert(...t,canto),vert(...s,canto),ocre)
  cara(vert(0,a,canto),vert(0,b,canto),vert(1,b,canto),vert(1,a,canto),tono)
  cara(vert(0,a),vert(1,a),vert(1,b),vert(0,b),0x282f32)
  arista([0,a],[0,b])
  arista([1,b],[1,a])
  if(a===0)arista([1,0],[0,0])
  if(b===1)arista([0,1],[1,1])
 }
 // Retraer los postes del borde y llevar su extremo a la cara inferior.
 const du=doble?.012:.029
 for(let i=0;i<=n;i++){
  const v=i===n?.991:i/n+(i===0?.006:.001)
  for(const u of [.06,.94-du]){
   const puntos=[[u,v],[u,v+.003],[u+du,v+.003],[u+du,v]]
   const union=puntos.map(([x,z])=>p(x,z,base))
   cantos(puntos.map(([x,z])=>p(x,z,0)),union,ocre)
   cantos(union,puntos.map(([x,z])=>p(x,z,caraInferior(z))),0xb5843c)
  }
 }
 return true
}

// Allende, enero de 2026. Los dos frentes de poniente se recorren de
// norte a sur. Los demás lados conservan el alzado estimado del entorno.
export function anexosCongreso({id,indice,ancho:w,alto:h,tono,rect,caja,quad,ligero},pts){
 if((id!=='REV-C76-01'&&id!=='REV-C76-02')||indice!==pts.length-1)return false
 const negro=0x28292a,hierro=0x464b4b
 if(id==='REV-C76-01'){
  rect(0,0,w,h,0,0xd6a360)
  const tope=h-.47
  caja(0,0,.16,h,0,.17,tono)
  caja(w-.16,0,w,h,0,.17,tono)
  caja(.16,tope,w-.16,h,0,.17,tono)
  const n=ligero?34:64
  for(let i=0;i<n;i++){
   const x=.16+(w-.32)*(i+.5)/n
   const r=ligero?.046:i%16===0?.043:.023
   rect(x-r,0,x+r,tope,.163,hierro)
  }
  for(const y of [.1,1.08,tope-.14])caja(.16,y,w-.16,y+.07,.12,.174,negro)
  return true
 }
 const rojo=0x9d5944
 const l=.66*w,r=l+2.08
 const vanos=[[.44*w,.44*w+1.01,0,2.40],[l,r,1.02,2.28],[r+.62,r+3.78,0,2.79]]
 function muro(a,b){
  caja(a,0,b,.36,0,.068,rojo)
  caja(a,.36,b,h,0,.053,tono)
 }
 let borde=0
 for(const [a,b,y,t]of vanos){
  muro(borde,a)
  caja(a,t,b,h,0,.053,tono)
  rect(a,y,b,t,0,negro)
  if(y>0){
   caja(a,0,b,.36,0,.068,rojo)
   caja(a,.36,b,y,0,.053,tono)
   rect(a+.08,y+.06,b-.08,t-.07,.006,0x485759)
   rect(a+1,y,a+1.06,t,.012,hierro)
   caja(a-.08,y-.08,b+.08,y,.053,.14,0xd4c2a6)
   // Toldo con caída hacia Allende y faldón negro.
   quad([a-.14,t,.45],[b+.14,t,.45],[b+.14,t+.20,.053],[a-.14,t+.20,.053],0x363738)
   rect(a-.14,t-.14,b+.14,t,.45,negro)
  }else{
   const hojas=b-a>2?2:1
   for(let i=0;i<hojas;i++){
    const x=a+(b-a)*i/hojas
    rect(x+.055,.055,x+(b-a)/hojas-.055,t-.068,.008,0x343637)
   }
  }
  borde=b
 }
 muro(borde,w)
 return true
}
