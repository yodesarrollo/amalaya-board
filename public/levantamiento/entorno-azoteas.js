// Acabados de cubierta estimados. Cada franja se recorta de la losa en su
// propio plano para que no haya dobles superficies ni parpadeos al girar.
function dividir(poligono,distancia){
 const cerca=[],lejos=[]
 let a=poligono.at(-1),da=distancia(a)
 for(const b of poligono){
  const db=distancia(b)
  if(da*db<0){
   const k=da/(da-db)
   const p=[a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]
   cerca.push(p);lejos.push(p)
  }
  if(db<=0)cerca.push(b)
  if(db>=0)lejos.push(b)
  a=b;da=db
 }
 return [cerca,lejos]
}

export function matiz(tono,factor){
 return [16,8,0].reduce((color,k)=>color|Math.min(255,Math.round(((tono>>k)&255)*factor))<<k,0)
}

export function detalleAzotea({pts,techo,semilla,tono,y,alto,ligero,emitir}){
 if(!techo?.length||y>alto)return false
 // El generador ordena la planta en sentido horario en XZ. Proyectar el
 // pretil de 21 cm según la misma luz oblicua de la caminata (-73,68,55).
 const lados=pts.map(([x,z],i)=>{
  const [X,Z]=pts[(i+1)%pts.length],l=Math.hypot(X-x,Z-z)
  const u=(X-x)/l,v=(Z-z)/l
  const fondo=([a,b])=>(a-x)*v-(b-z)*u
  const sol=Math.max(0,(73*v+55*u)/68)
  return {l,sol,fondo,apoyo:pts.every(p=>fondo(p)>=-1e-7)}
 })
 const convexa=lados.every(e=>e.apoyo)
 const bordes=lados.filter(e=>e.apoyo&&e.l>1)
 bordes.sort((a,b)=>b.l*(.14+b.sol)-a.l*(.14+a.sol))
 if(!bordes.length)return false
 const pintar=(p,color)=>{
  for(let i=2;i<p.length;i++){
   const [x,z]=p[0],[a,b]=p[i-1],[c,d]=p[i]
   const area=(a-x)*(d-z)-(b-z)*(c-x)
   if(Math.abs(area)<1e-6)continue
   const A=[x,y,z],B=[a,y,b],C=[c,y,d]
   if(area<0)emitir(A,B,C,color)
   else emitir(A,C,B,color)
  }
 }
 // Una concavidad puede separar dos alas. Conservar en ese caso la
 // triangulación original e intersectar cada pieza por separado.
 const piezas=[]
 if(convexa)piezas.push(pts)
 else for(let i=0;i<techo.length;i+=3)piezas.push([pts[techo[i]],pts[techo[i+1]],pts[techo[i+2]]])
 const cal=matiz(tono,[.87,.93,.97,1.02,1.06][semilla%5])
 const sombras=bordes.slice(0,ligero?1:convexa?4:2)
 const eje=bordes[0].fondo,ancho=Math.max(...pts.map(eje))
 const junta=ancho*(.36+.065*((semilla>>>6)%5))
 for(let interior of piezas){
  for(const {fondo,sol} of sombras){
   if(interior.length<3)break
   const [banda,resto]=dividir(interior,p=>fondo(p)-(.16+.21*sol))
   pintar(banda,matiz(cal,.82-.14*sol))
   interior=resto
  }
  if(interior.length<3)continue
  if(ligero?convexa&&ancho>14:ancho>5){
   // Cambio suave de tono entre paños. La junta solo se ve de cerca.
   const [campo,resto]=dividir(interior,p=>eje(p)-junta)
   pintar(campo,matiz(cal,.942))
   interior=resto
   if(!ligero&&resto.length>=3){
    const [linea,fin]=dividir(resto,p=>eje(p)-junta-.065)
    pintar(linea,matiz(cal,.77))
    interior=fin
   }
  }
  pintar(interior,cal)
 }
 return true
}
