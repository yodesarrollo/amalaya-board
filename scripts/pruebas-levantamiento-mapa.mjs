import assert from 'node:assert/strict'
import { resolveObjectURL } from 'node:buffer'
import { precalcular } from '../src/materiales-mapa.js'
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

// En la entrada compilada se puede salir mientras se arma el núcleo o
// después de que ya pertenezca a la capa. No reactivar la ortofoto al salir.
for (const salida of ['durante','pendiente','completo']) {
  const suelo = {}, borrados = []
  const puesto = {userData:{arquitecturaPAC:'C41'},geometry:{dispose(){}},material:{dispose(){}}}
  const plaza = {userData:{lote50:'plaza'}}
  const nucleo = {
    userData:{groundReference:suelo}, children:[puesto,plaza], traverse(){},
    remove(o){ this.children = this.children.filter(hijo => hijo !== o) }
  }
  const entorno = {
    userData:{entornoPAC:true},children:[{userData:{alzadoPAC:'C41'}}],
    add(o){ this.children.push(o) }
  }
  let inicio = false, detalle = false, parar
  const modular = {
    ...api, contextoMapa(){}, crearEntornoMapa:()=>entorno,
    async createWorld(base,signal,modo,{pausa}){
      assert(inicio)
      if (salida !== 'completo') parar()
      if (salida === 'durante') await pausa(nucleo)
      return nucleo
    },
    montarDetalleMapa(o,{sinAlzados}){assert.equal(o,nucleo);assert(sinAlzados);detalle = true},
  }
  const progresivo = {...map,on:(evento,fn)=>setImmediate(fn),off(){},getSource:()=>false}
  await new Promise((fin,fallo)=>{
    modular.disposeWorld = o => {borrados.push(o);fin()}
    parar = montarLevantamiento({
      map:progresivo, base:'/', load:async()=>modular, onError:fallo,
      onEntorno:activar=>{assert.equal(typeof activar,'function');inicio = true},
      onReady:()=>{parar();fin()}
    })
  })
  assert(inicio)
  assert(suelo.disposed)
  assert.equal(detalle,salida==='completo')
  if (detalle) {
    assert.equal(entorno.children[1],nucleo)
    assert.deepEqual(nucleo.children,[plaza])
    assert.equal(borrados.length,0)
  } else assert.deepEqual(borrados,[nucleo])
}
assert.equal(listeners.size,0)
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

// El primer canal recibido se conserva si el hilo se interrumpe. Salir
// antes de completar no debe crear trabajo adicional ni dejar recursos.
const workerOriginal = globalThis.Worker
try {
  for (const salida of ['normal', 'bloqueado', 'parcial', 'cancelado']) {
    const abort = new AbortController()
    const cache = new Map()
    const textura = data => ({image:{data}})
    let hilo, url, cierres = 0, respaldos = 0
    globalThis.Worker = class {
      constructor(ruta) {
        url = ruta
        if (salida === 'bloqueado') throw Error('Worker no permitido')
        hilo = this
      }
      postMessage(pedidos) { this.pedidos = pedidos }
      terminate() { cierres++ }
    }
    const sintetizar = (tipo, n) => {
      respaldos++
      const mapas = {albedo:textura(1), normal:textura(2), orm:textura(3)}
      cache.set(tipo + ':' + n, mapas)
      return mapas
    }
    const carga = precalcular('', cache, textura, sintetizar, abort.signal)
    const cantidad = carga.enCurso.size
    assert.equal(cantidad, 6)
    if (salida === 'cancelado') abort.abort()
    else if (hilo) {
      for (const [tipo, n] of hilo.pedidos) {
        hilo.onmessage({data:[tipo, n, {albedo:1, normal:2, orm:3}]})
        if (salida === 'parcial') { hilo.onerror(); break }
      }
    }
    await carga.completar()
    assert.equal(cierres, hilo ? 1 : 0)
    assert.equal(resolveObjectURL(url), undefined)
    assert.equal(respaldos, salida === 'bloqueado' ? cantidad : salida === 'parcial' ? cantidad - 1 : 0)
    assert.equal(cache.size, 0)
    if (!abort.signal.aborted) for (const mapas of carga.enCurso.values()) {
      assert.deepEqual(Object.values(mapas).map(m => m.image.data), [1,2,3])
    }
  }
} finally {
  if (workerOriginal) globalThis.Worker = workerOriginal
  else delete globalThis.Worker
}
console.log('Materiales del mapa · cierre, cancelación y respaldo sin retener texturas.')
