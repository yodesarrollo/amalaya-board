import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importarMundoMapa, crearMundoMapa, leerContextoMapa, montarLevantamiento } from '../src/levantamiento-mapa.js'
const tick=()=>new Promise(resolve=>setImmediate(resolve))
let ready=0,errors=0,disposed=0,added=0,removed=0
let escenarios=[],repintados=0
const listeners=new Map()
globalThis.window={
  addEventListener:(type,fn)=>listeners.set(type,fn),
  removeEventListener:(type,fn)=>{if(listeners.get(type)===fn)listeners.delete(type)},
  dispatchEvent:event=>{listeners.get(event.type)?.(event)},
}
const layer={id:'amalaya-levantamiento',setScenario:v=>escenarios.push(v)}
const api={createWorld:async()=>({}),disposeWorld:()=>disposed++,createMapLayer:()=>layer}
const map={addLayer:(l,before)=>{assert.equal(l,layer);assert.equal(before,'rutas-halo');added++},triggerRepaint(){repintados++},getLayer:()=>true,removeLayer:()=>removed++}
const stop=montarLevantamiento({map,base:'/levantamiento/',onReady:()=>ready++,onError:()=>errors++,load:async()=>api})
globalThis.window.dispatchEvent({type:'amalaya:scenario',detail:{version:'amalaya'}})
await tick();assert.equal(ready,1);assert.equal(added,1);assert.deepEqual(escenarios,['amalaya'])
globalThis.window.dispatchEvent({type:'amalaya:scenario',detail:{version:'actual'}})
assert.deepEqual(escenarios,['amalaya','actual']);assert.equal(repintados,3)
stop();assert.equal(removed,1);assert.equal(listeners.size,0)
const stopOffline=montarLevantamiento({map,base:'/',onReady:()=>ready++,onError:()=>errors++,load:async()=>{throw Error('offline')}})
await tick();assert.equal(errors,1);assert.equal(ready,1);stopOffline()
let resolve
const pending={...api,createWorld:()=>new Promise(r=>resolve=r)}
const cancel=montarLevantamiento({map,base:'/',onReady:()=>ready++,onError:()=>errors++,load:async()=>pending})
await tick();cancel();resolve({});await tick();assert.equal(disposed,1);assert.equal(added,1);assert.equal(ready,1)
delete globalThis.window
console.log('Maqueta: capa nueva bajo las rutas, fallo conserva respaldo y carga cancelada libera recursos.')

// En public/ no está el paquete de poscompilación. Si además falla la
// ruta principal de los JSON, el mapa sigue leyendo las copias del visor.
const base = new URL('../public/levantamiento/', import.meta.url).href
const signal = new AbortController().signal
const respaldo = await importarMundoMapa(base, signal)
const original = globalThis.fetch
const pedidos = []
try {
  globalThis.fetch = async url => {
    pedidos.push(url.slice(base.length))
    if (!url.startsWith(base+'visor/data/')) return {ok:false, status:404}
    return {ok:true, json:async () => JSON.parse(await readFile(new URL(url),'utf8'))}
  }
  const mundo = await crearMundoMapa(respaldo, base, signal)
  const contexto = await leerContextoMapa(respaldo, base, signal)
  assert(contexto.elements.length)
  assert(pedidos.includes('data/osm-plaza-hidalgo.json'))
  assert(pedidos.includes('visor/data/osm-plaza-hidalgo.json'))
  const grupos = [[], [], []]
  mundo.traverseVisible(o => {
    for (const [i,k] of ['lote50','lote100','lote253'].entries()) {
      if (o.userData[k]) grupos[i].push(o.userData[k])
    }
  })
  assert.deepEqual(grupos.map(g => g.length), [6,7,7])
  assert(grupos.every(g => new Set(g).size === g.length))
  respaldo.disposeWorld(mundo)
} finally {
  globalThis.fetch = original
}
console.log('Maqueta: reserva del mapa y los datos con 404, tres lotes de detalle sin duplicar.')
