// Emisión de caras en coordenadas del recorrido. Cada equipo aporta una función pura.
const vuelta=Math.PI*2
const cruz=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)}
export function recorrer(dibujar,tri,movil=false,hilo){
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k)}
 function solido(p,q,k,tapas=true){
  const n=p.length
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   quad(p[i],p[j],q[j],q[i],k)
   if(tapas&&i>0&&i+1<n){
    tri(p[0],p[j],p[i],k)
    tri(q[0],q[i],q[j],k)
   }
  }
 }
 function caja([x,y,z],w,h,d,k,r=0){
  const s=Math.sin(r),c=Math.cos(r)
  const t=([a,b])=>[x+(a*w*c-b*d*s)*.5,y-h*.5,z+(a*w*s+b*d*c)*.5]
  const p=[[-1,-1],[-1,1],[1,1],[1,-1]].map(t)
  solido(p,p.map(([x,y,z])=>[x,y+h,z]),k)
 }
 function tubo(a,b,radio,k,lados=6,radioFinal=radio,giro=0){
  const eje=unit(b.map((v,i)=>v-a[i]))
  const uno=unit(cruz(eje,Math.abs(eje[1])<.97?[0,1,0]:[1,0,0])),dos=cruz(eje,uno)
  const aro=(p,r)=>Array.from({length:lados},(_,j)=>{
   const t=j*vuelta/lados+giro
   return p.map((v,i)=>v+r*(Math.cos(t)*uno[i]+Math.sin(t)*dos[i]))
  })
  if(radio>0&&radioFinal>0)solido(aro(a,radio),aro(b,radioFinal),k)
  else{
   const p=radio>0?aro(a,radio):aro(b,radioFinal).reverse(),fin=radio>0?b:a
   for(let i=0;i<p.length;i++){
    tri(p[i],p[(i+1)%p.length],fin,k)
    if(i>0&&i+1<p.length)tri(p[0],p[i+1],p[i],k)
   }
  }
 }
 const viga=(a,b,g,k)=>tubo(a,b,g/Math.SQRT2,k,4,g/Math.SQRT2,Math.PI/4)
 function elipse([x,y,z],rx,ry,rz,k,lados=7,anillos=4){
  const base=[x,y-ry,z],cima=[x,y+ry,z]
  let previo
  for(let i=1;i<anillos;i++){
   const v=Math.PI*i/anillos
   const p=Array.from({length:lados},(_,j)=>{
    const u=-vuelta*j/lados
    return [x+rx*Math.sin(v)*Math.cos(u),y-ry*Math.cos(v),z+rz*Math.sin(v)*Math.sin(u)]
   })
   if(previo)solido(previo,p,k,false)
   else p.forEach((a,j)=>tri(base,p[(j+1)%lados],a,k))
   if(i===anillos-1)p.forEach((a,j)=>tri(cima,a,p[(j+1)%lados],k))
   previo=p
  }
 }
 dibujar({tri,quad,caja,tubo,viga,elipse,hilo},movil)
}
