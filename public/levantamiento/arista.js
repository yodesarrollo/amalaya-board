// Arista y Serdán. Encuadres S0075, S0077–79, S0082 y S0085.
// Medidas, continuidad, despiece y partes ocultas estimadas.
export function arista({id,indice:i,ancho:w,alto:h,rect,quad,caja},pts,emitir){
 if(!id.startsWith('REV-C45-'))return false
 const k=+id.slice(-2),frente=i===pts.length-1
 const blanco=0xf2ede3,ocre=0xe6c37d,cafe=0x573930,negro=0x2c2c29
 function barda(color){
  rect(0,0,w,h,0,color)
  rect(0,0,w,.29,.022,color===blanco?0xd7cdbd:0xb88754)
  rect(0,h-.18,w,h-.07,.04,color===blanco?0xe4dfd6:0xc38d52)
 }
 function reja(a,b,y,Y,d,k,paso){
  const n=Math.ceil((b-a)/paso)
  for(let j=0;j<=n;j++){
   const s=a+(b-a)*j/n,r=j%6?.021:.043
   rect(s-r,y,s+r,Y,d,k)
  }
  for(const z of [y+.02,y+(Y-y)*.48,Y-.07])rect(a,z,b,z+.052,d+.009,k)
 }
 function vano(s,y,r=1.04){
  rect(s-r-.1,y-.1,s+r+.1,y+1.92,.018,0xc1b7a4)
  rect(s-r,y,s+r,y+1.82,.043,0x4d5756)
  reja(s-r,s+r,y,y+1.82,.07,negro,.17)
 }
 if(k===3)barda(blanco)
 else if(k===2&&i===0){
  barda(blanco)
  for(const x of [w*.26,w*.74])vano(x,4.14,.92)
  rect(.43,.04,w-.43,3,.04,0x646261)
  reja(.43,w-.43,.05,3,.19,negro,.15)
  caja(.08,3.15,w-.08,3.37,0,.29,blanco)
  const l=w+.11,a=w+6.02,b=a+6.17
  // El cerramiento de la casa sigue hacia el este sin cubrir el patio.
  const muro=(x,X,y,d)=>{
   caja(x,0,X,y,-d,0,blanco)
   rect(x,0,X,y,-d,blanco)
  }
  muro(l,a-.38,1.2,.24)
  reja(l,a-.38,1.2,2.93,-.10,negro,.17)
  muro(a-.37,a,3.23,.37)
  reja(a,b,.04,3.01,-.10,negro,.15)
  for(const s of [a+.06,(a+b)/2,b-.06])
   caja(s-.05,0,s+.05,3.06,-.24,-.09,negro)
  rect(a,.05,b,.34,-.085,negro)
  muro(b,b+.29,3.23,13.7)
  muro(b+.30,b+.98,3.23,.29)
 }else if(k===4&&frente){
  barda(blanco)
  vano(2.53,.91)
  vano(8.51,.91)
  const s=5.53
  rect(s-.82,.03,s+.82,2.81,.02,0xcac3b9)
  rect(s-.71,.04,s+.71,2.69,.04,0x4a4740)
  for(let j=0;j<3;j++){
   const y=.53+j*.84
   for(const u of [-.64,.64])for(const v of [-.4,.4])
    quad([s-.045,y+v,.06],[s+.045,y+v,.06],[s+u+.045,y,.06],[s+u-.045,y,.06],0xd2c5a5)
  }
 }else if(k===2||k===4)barda(blanco)
 else if(k===6&&frente){
  const m=w*.57
  barda(blanco)
  rect(m,0,w,h,.052,ocre)
  rect(m,0,w,.29,.072,0xb88754)
  vano(w*.445,.87,.9)
  const c=(m+w)/2
  rect(c-2.22,.02,c+2.22,2.92,.08,cafe)
  for(let j=-6;j<=6;j++)rect(c+j*.34-.027,.08,c+j*.34+.027,2.85,.112,0x805844)
  caja(c-2.39,2.92,c+2.39,3.1,0,.18,ocre)
 }else if(k===7&&i===2){
  // El ochavo es el plano de herrería. El portal queda en retranqueo.
  const a=.31,b=w-.31,t=2.91,f=-.94
  rect(0,0,a,h,0,ocre);rect(b,0,w,h,0,ocre)
  rect(a,t,b,h,0,ocre)
  rect(a,0,b,t,f,0xbd9659)
  rect(a+.61,0,a+1.81,2.38,f+.015,cafe)
  for(const s of [a,b])quad([s,0,0],[s,t,0],[s,t,f],[s,0,f],0xb0854b)
  quad([a,t,0],[b,t,0],[b,t,f],[a,t,f],0x986544)
  quad([a,.03,0],[b,.03,0],[b,.03,f],[a,.03,f],0xceb395)
  reja(a,b,.035,t,.035,cafe,.16)
  quad([0,3.12,0],[0,2.93,.55],[w,2.93,.55],[w,3.12,0],0xb35935)
  rect(0,2.82,w,2.93,.55,0x7b422e)
  for(let j=0;j<22;j++){
   const x=w*(j+.5)/22
   quad([x-.026,3.141,0],[x-.026,2.949,.55],[x+.026,2.949,.55],[x+.026,3.141,0],0xd97f51)
  }
 }else if(k===7||k===6)barda(k===7?ocre:blanco)
 else return false
 return true
}
