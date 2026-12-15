// node scripts/pruebas-pasajes-mapa.mjs [dist]
// Con el mundo original o el paquete compilado, siempre sin red.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { calles } from '../public/recorrido/obregon/tramos.js'
import { pergola, panelLibre } from '../public/recorrido/obregon/modulos-pg.js'
import { montarPropuestaMapa, ocupaPasaje } from '../src/propuesta-mapa.js'
import { importarMundoMapa, crearMundoMapa } from '../src/levantamiento-mapa.js'

const base = pathToFileURL(resolve(process.argv[2] || 'public','levantamiento')).href+'/'
const {signal} = new AbortController()
const api = await importarMundoMapa(base,signal)
const anterior = globalThis.fetch
let mundo
try {
  globalThis.fetch = async url=>{
    assert(url.startsWith(base))
    return {ok:true,json:async()=>JSON.parse(await readFile(new URL(url),'utf8'))}
  }
  mundo = await crearMundoMapa(api,base,signal)
} finally { globalThis.fetch=anterior }

const visibles = () => {
  const ids=[]
  mundo.traverseVisible(o=>{ if(o.isMesh) ids.push(o.uuid) })
  return ids
}
const actuales=visibles()
const grupo=montarPropuestaMapa(mundo)
assert.equal(grupo.children.length,17)
assert.equal(grupo.userData.calles,10)
assert.equal(new Set(grupo.children.map(m=>m.geometry.attributes.position)).size,1)
assert.equal(new Set(grupo.children.map(m=>m.material)).size,1)
const activas=visibles()
assert(activas.length>actuales.length)
for (const o of mundo.children) if(o.userData.propuestaUrbana) o.visible=false
assert.deepEqual(visibles(),actuales)
assert.equal(montarPropuestaMapa(mundo),grupo)
assert.deepEqual(visibles(),activas)
const paneles=[]
pergola(()=>{},(x,y,z,w,d,angulo)=>paneles.push({x,y,z,w,d,angulo}))
assert.equal(paneles.length,171)
const originales=grupo.children[0].geometry.attributes.position.count
mundo.updateMatrixWorld(true)
const zonas=[]
mundo.traverse(o=>{
  const u=o.userData
  if (o.isMesh && (u.lote50||u.lote100||u.lote253||u.propuestaUrbana)) zonas.push(o)
})
assert(zonas.length)
let claros=0
for (const c of calles) for (const t of c.tramos) {
  const pieza=grupo.children.find(o=>o.userData.calle===c.id && o.userData.tramo===t.id)
  assert(pieza,c.id+'/'+t.id)
  assert.deepEqual(pieza.position.toArray(),[t.centro[0],0,t.centro[1]])
  assert.deepEqual(pieza.scale.toArray(),[t.largo/76,1,t.ancho/10.6])
  assert.equal(pieza.rotation.y,t.giro)
  assert(ocupaPasaje(...t.centro))
  const activos=paneles.filter(p=>panelLibre(t,p.x,p.z))
  assert.equal(pieza.userData.paneles,activos.length)
  const n=paneles.length-activos.length
  assert.equal(pieza.geometry.index?.count??originales,originales-6*n)
  if(n) claros++

  // Muestreo de interferencias sobre la malla. Comprobar dónde cada arista
  // de los lotes de detalle atraviesa el plano inclinado de los vidrios.
  // No equivale a una prueba de colisión para construcción.
  const m=pieza.matrixWorld.clone().invert()
  const {y,z,angulo}=paneles[0], pend=Math.tan(angulo)
  for (const zona of zonas) {
    const pos=zona.geometry.attributes.position, a=m.clone().multiply(zona.matrixWorld).elements
    const indices=zona.geometry.index?.array
    const punto=i=>{
      const x=pos.getX(i),v=pos.getZ(i),u=x*a[0]+v*a[8]+a[12],w=x*a[2]+v*a[10]+a[14]
      return [u,w,pos.getY(i)-y+(w-z)*pend]
    }
    for(let i=0;i<(indices?.length??pos.count);i+=3) {
      const v0=indices?indices[i]:i, v1=indices?indices[i+1]:i+1, v2=indices?indices[i+2]:i+2
      const h=pos.getY(v0),j=pos.getY(v1),k=pos.getY(v2)
      if(Math.max(h,j,k)<4.48 || Math.min(h,j,k)>4.98)continue
      const vertices=[punto(v0),punto(v1),punto(v2)]
      for(let lado=0;lado<3;lado++){
        const [x0,z0,h0]=vertices[lado], [x1,z1,h1]=vertices[(lado+1)%3]
        if ((h0>0)===(h1>0)) continue
        const f=h0/(h0-h1), x=x0+(x1-x0)*f, z=z0+(z1-z0)*f
        if (x< -26 || x>48 || z< -3.7 || z>2.7) continue
        const corte=activos.some(p=>Math.abs(x-p.x)<p.w/2 && Math.abs(z-p.z)<p.d*Math.cos(angulo)/2)
        assert(!corte, pieza.name+' · '+zona.name+' · '+x+' / '+z)
      }
    }
  }
}
assert.equal(claros,3)
api.disposeWorld(mundo)
console.log('Pasajes · 10 calles y 17 tramos en una sola plantilla, claros sobre 3 tramos, restauración y segunda activación sin duplicados.')
