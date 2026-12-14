// Doctor Noriega. Azotea con paneles al norte del paso de servicio.
// Módulos y separación orientativos, bajo el pretil de 21 cm.
function paneles({ancho:w,alto:h,quad,rect}){
 const a=.55,b=w-a,c=0x869296
 for(let i=0;i<4;i++){
  const d=-3.55-1.94*i,e=d-1.82
  const t=h-.15,u=h-.046
  const franja=(x,X,Y,H,k)=>quad([x,Y,d],[X,Y,d],[X,H,e],[x,H,e],k)
  franja(a,b,t,u,c)
  rect(a,h-.21,b,t,d,0x545d60)
  for(let j=0;j<12;j++){
   const ancho=(b-a)/12,x=a+j*ancho
   franja(x+.033,x+ancho-.033,t+.023,u+.023,(i+j)%3?0x364c60:0x3a5168)
  }
 }
}
// Lectura a pie de calle en enero de 2026. Cotas, vanos y detalles estimados.
export function guerrero(p,pts,emitir){
 const {id,indice:i,ancho:w,alto:h,ligero,tono,rect,caja}=p
 if(!id.startsWith('REV-C35-'))return false
 const n=+id.slice(-2),cal=0xf3efe6,oscuro=0x2f3536,azul=0x1d509a,rojo=0xaa3b34
 const faja=(a,b,k,l=0,r=w)=>rect(l,a,r,b,0,k)
 function metal(x,l,y,k){
  rect(x-l/2-.08,0,x+l/2+.08,y+.08,.024,oscuro)
  rect(x-l/2,.03,x+l/2,y,.048,k)
  if(ligero)return
  for(let j=1;j<8;j++){
   const s=x+l*(j/8-.5)
   rect(s-.012,.03,s+.012,y,.073,oscuro)
  }
  rect(x-l/2,.19,x+l/2,.26,.077,k)
 }
 function cristales(l,r,y,b=.26){
  const m=Math.max(3,Math.round((r-l)/1.58))
  rect(l,b,r,y,.024,oscuro)
  for(let j=0;j<m;j++){
   const a=l+(r-l)*j/m,d=a+(r-l)/m
   rect(a+.042,b+.046,d-.042,y-.055,.045,j%3?0x43585b:0x506669)
   if(!ligero)rect(a+.042,y-.53,d-.042,y-.47,.065,oscuro)
  }
 }
 if(n===6||n===2){
  if(i===3||n===2&&i===0){
   faja(0,.53,oscuro)
   faja(.53,.73,rojo)
   faja(.73,h,cal)
   if(n===6)metal(w*.754,1.12,2.33,0x346552)
   if(n===2&&i===0)metal(w*.5,1.94,2.49,rojo)
   if(n===2)caja(.035,h-.29,w-.035,h-.04,0,.26,cal)
  }else faja(0,h,tono)
  return true
 }
 if(n===1&&i===0){
  if(!ligero)paneles(p)
  faja(0,.24,oscuro)
  faja(.24,3.13,cal)
  faja(3.13,h-.18,azul)
  faja(h-.18,h,cal)
  cristales(.31,w-.31,3)
  caja(.05,3.02,w-.05,3.29,0,.53,cal)
  if(!ligero)caja(.12,h-.26,w-.12,h-.16,0,.092,cal)
  return true
 }
 if(n===3&&i===0){
  faja(0,.28,oscuro)
  faja(.28,3.57,0x448367)
  faja(3.57,h,tono)
  cristales(.62,w*.47,2.89)
  cristales(w*.53,w-.62,2.89)
  caja(.03,3.52,w-.03,3.7,0,.21,cal)
  for(const x of [w*.26,w*.74]){
   rect(x-1.18,4.41,x+1.18,6.71,.025,0xb46e51)
   rect(x-.96,4.52,x+.96,6.49,.055,0x455457)
   if(ligero)continue
   for(let a=-5;a<=5;a++)rect(x+a*.17-.019,4.52,x+a*.17+.019,6.49,.079,oscuro)
   for(const y of [4.8,6.18])rect(x-.96,y,x+.96,y+.044,.10,oscuro)
   caja(x-1.26,4.34,x+1.26,4.51,0,.155,cal)
  }
  return true
 }
 if(n===4&&i===3){
  const x=w*.86
  faja(0,.22,oscuro)
  faja(.22,2.88,cal)
  faja(2.88,h-.14,azul,0,x)
  faja(2.88,h-.14,0xe5ae35,x)
  faja(h-.14,h,cal)
  cristales(.32,x-.24,2.74)
  cristales(x+.24,w-.32,2.74)
  caja(.01,2.78,w-.01,2.94,0,.31,cal)
  return true
 }
 return false
}
