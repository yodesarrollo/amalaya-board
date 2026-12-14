// Bordes de INEGI y ejes OSM del proyecto. Anchuras gráficas estimadas.
// Sin colisiones, señales, desniveles de navegación o enlaces transitables.
export function suelo(emitir,centro){
 const cerca=(x,z)=>!centro||Math.hypot(x-centro[0],z-centro[1])<248
 let id
 const cantos=new Map()
 const punto=([x,z],h)=>[x,h,z]
 function cara(a,b,c,h,k){
  const t=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])
  if(Math.abs(t)<1e-6)return
  const p=punto(a,h),q=punto(b,h),r=punto(c,h)
  emitir(p,t>0?q:r,t>0?r:q,k,id)
 }
 // Cerrar sólo los bordes expuestos. Compartir las aristas interiores
 // evita caras coincidentes en el cruce y en los cambios de pendiente.
 function paño(a,b,c,d,acera=false){
  const h=acera?.10:.05,k=acera?0xc7bfaa:0x636665
  cara(a,b,c,h,k)
  cara(a,c,d,h,k)
  let p=d
  for(const q of [a,b,c,d]){
   if(p[0]!==q[0]||p[1]!==q[1]){
    const clave=p<q?[p,q].join():[q,p].join()
    const previo=cantos.get(clave)
    if(!previo)cantos.set(clave,[p,q,h,0,id])
    else if(previo[2]===h)cantos.delete(clave)
    else cantos.set(clave,[p,q,.10,.05,id])
   }
   p=q
  }
 }
 // Sección de borde a borde. Las aceras se interrumpen en las bocacalles.
 function corte([x,z,X,Z],l,r){
  const d=Math.hypot(X-x,Z-z)
  const u=(X-x)/d,v=(Z-z)/d
  return [[x,z],[x+l*u,z+l*v],[X-r*u,Z-r*v],[X,Z]]
 }
 function tramo(a,b,l=0,r=l,L=l,R=r){
  const A=corte(a,l,r),B=corte(b,L,R)
  if(l||L)paño(A[0],B[0],B[1],A[1],true)
  paño(A[1],B[1],B[2],A[2])
  if(r||R)paño(A[2],B[2],B[3],A[3],true)
 }
 function boca(a,b,l,r=l){
  const t=1.32/Math.hypot(a[0]-b[0],a[1]-b[1])
  const c=b.map((v,i)=>v+t*(a[i]-v))
  tramo(a,c,l,r)
  tramo(c,b,l,r,0,0)
 }
 if(cerca(130,-439)){
  id='C35-piso'
  // Guerrero entre C34–35 y C36–37. Noriega une ambos pares.
  const a=[117.62,-446.99,124.32,-448.27],b=[119.50,-438.48,126.05,-439.13]
  boca([110.95,-510.66,118.66,-510.97],a,1.13)
  tramo(a,b)
  boca([129.19,-350.12,135.36,-350.28],b,1.08)
  boca([93.82,-445.06,94,-436.37],[...a.slice(0,2),...b.slice(0,2)],1.28)
  boca([167.1,-451.88,167.32,-442.46],[...a.slice(2),...b.slice(2)],1.28)
 }
 if(cerca(555,-177)){
  id='C45-piso'
  // Manuel González y Serdán. Secciones del perímetro norte.
  const a=[490.55,-208.78,498.67,-210.51],b=[491.62,-200.4,499.8,-202.08]
  const c=[495.05,-175.57,503.44,-174.97],d=[495.6,-170.27,503.89,-170.17]
  const e=[594.18,-230.72,602.59,-232.43],f=[595.73,-222.36,604.07,-224.04]
  tramo(a,b,1.18,0)
  tramo(b,c,1.18)
  tramo(c,d,1.18,0)
  tramo(d,[497.57,-139.97,506.16,-140.56],1.18)
  tramo([...a.slice(2),...b.slice(2)],[...e.slice(0,2),...f.slice(0,2)],1.18)
  // Jesús García enlaza con las caras existentes de C47 en -159,70.
  tramo(e,f,0,1.18)
  const g=[605.17,-179.74,612.51,-179.74],h=[609.48,-161.03,616.09,-161.03]
  tramo(f,g,1.18)
  tramo(g,h,.84,.95)
  const j=[607.60,-159.7,616.4,-159.7]
  tramo(h,j)
  // El remate comparte las dos aristas del tramo de C47.
  const o=[606,-161.49,606,-156.65]
  paño(o.slice(0,2),h.slice(0,2),j.slice(0,2),[606,-159.7])
  paño([606,-159.7],j.slice(0,2),[608.36,-156.5],o.slice(2))
  if(centro){
   // El visor de calle ya dibuja la mayor parte de Arista.
   tramo([...c.slice(2),...d.slice(2)],[505.7,-173.5,505.2,-167.5])
   paño([599.84,-162.25],o.slice(0,2),o.slice(2),[599.91,-158.14])
   paño([599.84,-162.25],[599.91,-158.14],[599.3,-158.2],[599.3,-158.2])
  }else{
   // Ajustar la sección de Arista a la angostura C45–C47. Bajar la
   // guarnición junto al acceso de servicio OSM 676507740.
   const i=[519.92,-172.98,519.92,-168.08],m=[561.45,-167.45,561.45,-162.54]
   const n=[565.43,-166.9,565.43,-161.98]
   const w=[510.5,-174.26,510.5,-169.31]
   tramo([...c.slice(2),...d.slice(2)],w,.93,.4)
   tramo(w,i,.93,.4,.93,.88)
   tramo(i,m,.93,.88)
   tramo(m,n,.93,0)
   tramo(n,o,.93,.88,.67,.88)
  }
 }
 for(const [a,b,h,y,nombre]of cantos.values()){
  const p=punto(a,h),q=punto(b,h),r=punto(b,y),s=punto(a,y)
  const k=h===.1?0x9c937f:0x575954
  emitir(p,q,r,k,nombre)
  emitir(p,r,s,k,nombre)
 }
}
