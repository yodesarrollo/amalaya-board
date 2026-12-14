// C70. Ritmo, color, alturas y repeticiones estimados a partir de los frentes de Paliza y Hofer.
export function poniente({id,indice:i,ancho:w,alto:h,tono,rect:R,caja,tri,quad,ligero}) {
 // Comonfort, S0927 de marzo de 2025. El vano sur tiene marco
 // rojizo y el del café un toldo corto y listones frente al vidrio.
 if(id==='ola_c-C70-osm-2-1'&&i===3){
  const hierro=0x423b34,claro=0xe1d8c6
  R(0,0,w,h,0,claro)
  R(0,0,w,.4,.018,0x42342e)
  const franja=(a,b,y,t,n,k,vidrio)=>{
   R(a,y,b,t,.035,k)
   const d=(b-a)/n
   for(let j=0;j<n;j++)R(a+j*d+.045,y+.06,a+(j+1)*d-.045,t-.06,.055,vidrio)
   if(!ligero)R(a,t-.45,b,t-.39,.075,k)
  }
  franja(.12,w-.12,3.62,h-.28,6,0xf2eee2,0x627078)
  caja(.035,3.48,w-.035,3.62,0,.17,claro)
  franja(.24,.43*w,.41,2.84,4,0x9a5251,0x584448)
  franja(w*.45,w*.56,.04,2.84,1,hierro,0x394844)
  franja(.57*w,w-.24,.41,2.84,3,hierro,0x344449)
  caja(.56*w,2.9,w-.14,3.05,0,.55,hierro)
  for(let j=0;j<(ligero?3:6);j++){
   const y=.68+(ligero?.55:.305)*j
   R(.57*w,y,w-.24,y+.07,.12,0x9b7957)
  }
  return true
 }
 if(!/^REV-C70-(0[1-9]|10)$/.test(id))return false
 const k=+id.slice(-2),n=k*20+i,alto=[24,25,42,64,90].includes(n),sur=[120,122,140,160,201].includes(n)
 const crema=0xf1e4ca,acento=k===4?0x67967a:k===1||k===6?0xc29f74:0xe2cda7,metal=0x292825
 const lateral=[25,125,181,202].includes(n)
 const B=(l,b,r,t,d,c)=>ligero||lateral?R(l,b,r,t,d,c):caja(l,b,r,t,0,d,c)
 R(0,0,w,h,0,alto&&k===3||sur?0xf4f1e8:tono)
 if(!alto&&!sur&&!lateral){
  if(!ligero&&[21,40,62,81,104,164].includes(n))for(let x=2;x<w-1;x+=3.84)R(x-.57,1,x+.57,2.81,.02,0x5f6c64)
  return true
 }
 R(0,0,w,.42,.02,0xb6a993)
 const y=h-(alto?.89:.33)
 B(0,y,w,y+.18,.13,alto?crema:acento)
 if(alto){
  B(0,y-.21,w,y-.12,.102,acento)
  if(k===4&&!ligero)for(let x=.45;x<w-.11;x+=.4)R(x-.09,y-.47,x+.09,y-.29,.081,acento)
  if(k!==2&&k!==3){
   R(0,y+.2,w,h-.09,.04,0x928c79)
   B(0,h-.12,w,h,.12,crema)
   for(let x=.16;x<w-.14;x+=ligero?.96:lateral?.48:.36){
    R(x-.064,y+.18,x+.064,h-.11,.086,crema)
    if(!ligero)R(x-.106,y+.31,x+.106,y+.48,.096,crema)
   }
  }
 }
 const m=n===24||n===64||k===2?3:Math.max(2,Math.round(w/(lateral?4.8:alto?4:3.84))),paso=w/m
 for(let j=0;j<m;j++){
  const p=alto?n!==25&&j===1:n===122&&j===m-1||n===160&&j===m-1
  const c=paso*(j+.5),a=p?.95:.73,l=c-a,r=c+a,b=p?.05:.88,t=alto?p?3.15:3.47:n===160&&p?2.48:2.94
  const color=p?0x453227:0x4d5759
  if(alto&&(k===2||k===4))B(j*paso,.04,j*paso+.24,y,.075,crema)
  R(l,b,r,t,.041,color)
  if(!ligero||alto)for(const x of [l,r])B(x-.109,b,x+.109,t,.101,acento)
  if(alto&&(p||k===2)){
   const z=ligero?6:10
   const A=(o,r,d)=>[c-r*Math.cos(o*Math.PI/z),t+r*Math.sin(o*Math.PI/z),d]
   for(let q=0;q<z;q++){
    tri([c,t,.041],A(q+1,a,.041),A(q,a,.041),color)
    if(!ligero)quad(A(q,a,.041),A(q+1,a,.041),A(q+1,a,.101),A(q,a,.101),acento)
    quad(A(q,a,.101),A(q+1,a,.101),A(q+1,a+.19,.101),A(q,a+.19,.101),acento)
   }
   for(const x of [l,r]){
    B(x-.2,t-.14,x+.2,t+.03,.152,crema)
    if(k===3){
     const u=x+(x===l?-.44:.44)
     B(u-.14,2.56,u+.14,2.96,.183,metal)
     R(u-.083,2.63,u+.083,2.9,.19,0xe7c082)
    }
   }
  }else{
   B(l-.17,t,r+.17,t+.19,.125,acento)
   if(!lateral&&k===1&&!ligero)for(let x=l;x<r;x+=.2)R(x-.054,t-.067,x+.054,t+.078,.13,crema)
  }
  if(p)R(c-.042,b,c+.042,t,.065,0x8c6b4c)
  else B(l-.16,b-.12,r+.16,b,.17,acento)
  if(!p||k===1){
   const barras=ligero?3:lateral?7:10
   for(let q=0;q<=barras;q++){
    const x=l+2*a*q/barras
    R(x-.025,b,x+.025,t,.148,metal)
   }
   if(!ligero)for(const y of [b+.18,t-.22])R(l,y,r,y+.05,.162,metal)
  }
  if(k===6)R(c-.34,t+.44,c+.34,t+.58,.03,metal)
 }
 return true
}
