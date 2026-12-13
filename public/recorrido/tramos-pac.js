// P04a queda al sur del eje P04–P05. Regresar al eje antes de continuar
// evita cortar una esquina sólida. Sólo guía 3D, nunca panorámica ni estación.
export function camino3D(r,i,j) {
  const a=r.puntos[i], b=r.puntos[j]
  const uno=Math.min(i,j)
  if(r.id==='R-001' && Math.abs(i-j)===1 && r.puntos[uno].clave==='P04a'){
    const p=r.puntos[uno-1], q=r.puntos[uno+1], c=r.puntos[uno]
    const lng=c.lng+(q.lng-c.lng)*.5
    return [a,{lng,lat:p.lat+(q.lat-p.lat)*(lng-p.lng)/(q.lng-p.lng)},b]
  }
  return [a,b]
}
export const distancia=(a,b)=>Math.hypot((b.lng-a.lng)*97200,(b.lat-a.lat)*110950)
export function rumbo(r,i) {
  const ps=r.puntos, a=ps[i===ps.length-1?i-1:i],b=ps[i===ps.length-1?i:i+1]
  return (360+Math.atan2((b.lng-a.lng)*97200,(b.lat-a.lat)*110950)*180/Math.PI)%360
}
export function posicion(trazo,t) {
  const largos=trazo.slice(1).map((p,i)=>distancia(p,trazo[i]))
  let s=t*largos.reduce((a,b)=>a+b,0),i=0
  while(i<largos.length-1 && s>largos[i])s-=largos[i++]
  const a=trazo[i],b=trazo[i+1],u=s/largos[i]
  return {lat:a.lat+(b.lat-a.lat)*u,lng:a.lng+(b.lng-a.lng)*u}
}
