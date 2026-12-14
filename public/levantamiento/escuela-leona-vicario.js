import {accesoLeona} from './acceso-leona.js'
// Primaria Leona Vicario. Proporciones, distribución y paños interiores
// estimados. El pórtico de Yáñez reserva 1,12 m sobre la cubierta.
export function escuela({id,indice:i,ancho:w,alto:h,ligero,rect,quad,tri,caja},pts,emitir){
 const k=id==='AER-C42-A01'?9:id.startsWith('REV-C42-')?+id.slice(-2):0
 if(!k)return false
 const cal=0xf2e8d6,rojo=0xa04631,oscuro=0x783b2e,metal=0x292f30,vidrio=0x445452
 const oeste=k===3&&i===0,este=k===4&&i===2
 const patio=k===1&&i===3||k===2&&i===7||k===3&&i===2||k===4&&i===0
 const calle=k<=2&&!patio||oeste||este||k===9
 // La superficie del arco se recorta en el muro. Las jambas y el
 // intradós unen la moldura con el plano retranqueado del vano.
 let muro=0
 function arco(c,r,doble=false){
  const y=doble?3.04:3.13,R=r+.2,f=ligero?.065:.115,b=ligero?.035:-.34
  rect(muro,0,ligero?c+R:c-R,h,0,cal)
  muro=c+R
  rect(c-r,0,c+r,y,b,metal)
  for(const s of [-1,1]){
   const l=c+s*r,L=c+s*R
   rect(Math.min(l,L),0,Math.max(l,L),y,f,rojo)
   if(ligero)continue
   const jamba=(x,a,z)=>quad([x,0,a],[x,y,a],[x,y,z],[x,0,z],oscuro)
   jamba(l,s<0?b:f,s<0?f:b)
   jamba(L,s<0?f:0,s<0?0:f)
   caja(Math.min(l,L)-.052,y-.14,Math.max(l,L)+.052,y,0,.165,cal)
  }
  const n=ligero?6:12
  let a,A
  for(let j=0;j<=n;j++){
   const t=Math.PI*j/n
   const [u,v]=doble?[-Math.cos(t),Math.sin(t)]:[[-1,0],[-.96,.19],[-.82,.31],[-.61,.33],[-.54,.59],[-.31,.76],[0,.83],[.31,.76],[.54,.59],[.61,.33],[.82,.31],[.96,.19],[1,0]][j*12/n]
   const p=[c+r*u,y+r*v,f],P=[c+R*u,y+R*v+.2*v*(1-v),f]
   const d=([x,z],q)=>[x,z,q]
   if(j){
    tri([c,y,b],d(p,b),d(a,b),metal)
    quad(a,p,P,A,rojo)
    if(!ligero){
     quad(d(a,b),d(p,b),p,a,oscuro)
     quad(d(A,0),A,P,d(P,0),oscuro)
     quad(d(A,0),d(P,0),[P[0],h,0],[A[0],h,0],cal)
    }
   }
   a=p;A=P
  }
  rect(c-.04,0,c+.04,y,b+.03,0x655549)
  rect(c-r,y-.07,c+r,y,b+.04,0x655549)
 }
 function vanos(a,b,n,interior=false){
  const paso=(b-a)/n,y=interior?1.24:k===9?.85:1.13,t=k===9?2.75:4.21
  for(let j=0;j<n;j++){
   const c=a+(j+.5)*paso,r=Math.min(1,paso*.285),l=c-r,u=c+r
   if(ligero&&!interior)rect(l-.06,y-.06,u+.06,t+.17,.032,rojo)
   rect(l,y,u,t,.042,vidrio)
   if(interior||ligero)continue
   for(const X of [l,u])rect(X-.054,y,X+.054,t,.061,rojo)
   // Dintel de flecha pequeña y reja de hierro.
   const z=t+.105
   quad([l-.1,t,.07],[c,z,.07],[c,z+.17,.07],[l-.1,t+.17,.07],rojo)
   quad([c,z,.07],[u+.1,t,.07],[u+.1,t+.17,.07],[c,z+.17,.07],rojo)
   for(let v=1;v<=4;v++){
    const x=l+v*r*.4
    rect(x-.032,y,x+.032,t,.079,metal)
   }
   rect(l,t-.68,u,t-.62,.081,metal)
   rect(l,y-.12,u,y,.075,rojo)
  }
 }
 if(oeste){
  accesoLeona({quad,rect,caja,tri,ancho:w,ligero})
  const g=w/3
  for(const x of [g*1.25,g*1.75])arco(x,g/4-.24,true)
  vanos(0,g,3);vanos(g*2,w,3)
  // Barandal exento por encima de la azotea.
  caja(0,h-.05,w,h+.07,-.11,.1,rojo)
  for(const x of [0,g*2]){
   for(let j=0;j<14;j++){
    const c=x+g*(j+.5)/14
    rect(c-.076,h+.07,c+.076,h+.56,.035,cal)
    if(!ligero)rect(c-.126,h+.12,c+.126,h+.32,.044,cal)
   }
   caja(x,h+.56,x+g,h+.75,-.11,.095,rojo)
   rect(x,h+.56,x+g,h+.75,-.11,oscuro)
  }
  caja(g,h+.06,2*g,h+1,-.075,.09,cal)
  rect(g,h+.06,2*g,h+1,-.075,cal)
  caja(g,h+.94,2*g,h+1.12,-.12,.14,rojo)
  rect(g,h+.94,2*g,h+1.12,-.12,oscuro)
 }else if(este){
  arco(4.05,1.22)
  vanos(7.45,14.62,2)
 }else if(k===1&&i===2)arco(w*.5,1.03)
 else if(k<=2&&!patio){
  const m=w>40?5:1
  vanos(0,w,m*(w>5.5?3:1))
  for(let j=1;j<m;j++){
   const x=j*w/m
   caja(x-.15,0,x+.15,h-.41,0,.105,rojo)
  }
 }else if(patio){
  if(k===1)vanos(4.5,w-5,8,true)
  else if(k===2){vanos(5,15,3,true);vanos(21.2,w-4.5,3,true)}
  else {vanos(0,7,2,true);vanos(14,w,2,true)}
 }else if(k===9){
  if(i===1||i===3)vanos(0,w,1)
 }else if(k===5?i%2:k>5&&i%2!==+(k===8))vanos(0,w,1,true)
 rect(muro,0,w,h,0,cal)
 if(calle){
  rect(0,h-.44,w,h-.18,.047,rojo)
  if(!ligero)caja(0,h-.23,w,h-.11,0,.11,oscuro)
  if(muro===0)rect(0,0,w,.47,.024,0xd0bfa9)
 }
 return true
}
