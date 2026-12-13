import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {CONTORNO_PAC,puntoEnAnillo} from '../src/territorio.js'
import {camino3D, distancia, posicion, rumbo} from '../public/recorrido/tramos-pac.js'
import {createWorld} from '../public/levantamiento/world.js'
import {blocked, createCollisionIndex, moveSafely} from '../public/levantamiento/walk-navigation.js'
import {urlFuente} from '../src/red-recorrido.js'
const json=async path=>JSON.parse(await readFile('public/'+path))
const {rutas}=await json('recorrido/red.json')
const {sitios,miradas,fuera,vias}=await json('recorrido/sitios.json')
const ps=rutas.flatMap(r=>r.puntos)
const entradas=await json('recorrido/entradas-360.json')
const exactas=new Set(), cercanas=new Set()
for(const r of rutas)for(const [i,p] of r.puntos.entries()){
  const entrada=entradas[r.id+'/'+p.id]
  assert(entrada,r.id+' · '+p.clave)
  const url=new URL(entrada.url)
  assert.equal(url.origin,'https://www.google.com')
  assert.equal(url.pathname,'/maps/embed')
  const pb=url.searchParams.get('pb')
  assert(pb.includes('!1s'+(entrada.idCercano||p.id)+'!'))
  const angulo=Number(pb.split('!3f')[1].split('!')[0])
  const dif=Math.abs((angulo-rumbo(r,i)+540)%360-180)
  assert(dif<=3,r.id+' · '+p.clave+' · '+dif+' grados')
  if(entrada.idCercano) {
    assert(entrada.idCercano!==p.id && entrada.metros>0 && entrada.metros<=12)
    cercanas.add(p.id)
  }else exactas.add(p.id)
}
assert.equal(exactas.size,62)
assert.deepEqual([...cercanas],['mxEvNEtgLgOSxKsRFwCiHg'])
assert.equal(ps.length,66)
assert.equal(new Set(ps.map(p=>p.id)).size,63)
assert.equal(fuera.length,2)
assert.equal(miradas.length,127)
for(const [lon,lat,h,v] of sitios) {
  assert(puntoEnAnillo([lon,lat],CONTORNO_PAC.anillo))
  assert(vias[v].osm && h>=0 && h<360)
}
for (const p of ps) {
  assert.equal(new URL(urlFuente(p,0)).searchParams.get('pano'),p.id)
  assert.equal(puntoEnAnillo([p.lng,p.lat],CONTORNO_PAC.anillo),!fuera.includes(p.id))
}
const old=globalThis.fetch
let world
try {
 globalThis.fetch=async url=>({ok:true,json:()=>json('levantamiento/'+url.split('?')[0])})
 world=await createWorld('',undefined,'pilot',{overview:true})
}finally{globalThis.fetch=old}
const idx=createCollisionIndex(world.userData.navigationColliders)
const local=p=>({x:(p.lng+110.9547151)*97200,z:(29.076115-p.lat)*110950,y:.09})
let legs=0,max=0
for(const r of rutas)for(let i=1;i<r.puntos.length;i++)for(const [a,b] of [[i-1,i],[i,i-1]]){
 const path=camino3D(r,a,b)
 let start=local(path[0])
 assert(!blocked(idx,start))
 const n=Math.ceil(path.slice(1).reduce((s,p,i)=>s+distancia(p,path[i]),0)/.15)
 for(let k=1;k<=n;k++){
   const t=local(posicion(path,k/n)), point=moveSafely(idx,start,t.x-start.x,t.z-start.z)
   const error=Math.hypot(t.x-point.x,t.z-point.z)
   max=Math.max(max,error)
   assert(error<.01 && !blocked(idx,t),r.id+' · '+a+' a '+b+' · '+error)
   start=point
 }
 legs++
}
console.log({tramosIdaVuelta:legs,max,sitios:sitios.length})
