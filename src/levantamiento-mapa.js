// Adapter only: the original map owns camera, routes, pins, records and editing.
import { VERSION_LEVANTAMIENTO } from './levantamiento-version.js'
import { VERSION_CAMINATA } from './caminata-version.js'

const versionMapa = VERSION_LEVANTAMIENTO + '-' + VERSION_CAMINATA
const fallos = new Map()

// El navegador conserva también los errores de importación de módulos.
// Reintentar con URL distinta sólo tras un fallo real, reutilizando aciertos.
async function importar(url) {
  const n = fallos.get(url) || 0
  try {
    return await import(/* @vite-ignore */ n ? url + '&intento=' + n : url)
  } catch (error) {
    fallos.set(url, n + 1)
    throw error
  }
}

export async function importarMundoMapa(base, signal) {
  // En desarrollo se usan los mismos originales que se conservan en Pages.
  if (!import.meta.env?.DEV) {
    for (let i = 0; i < 2; i++) {
      try {
        return await importar(`${base}mapa-pac.js?v=${versionMapa}`)
      } catch (error) {
        if (signal?.aborted) throw error
      }
    }
  }
  return importar(`${base}world.js?v=${VERSION_LEVANTAMIENTO}`)
}

async function conRespaldo(base, signal, abrir) {
  try {
    return await abrir(base)
  } catch (error) {
    if (signal.aborted) throw error
    return abrir(base + 'visor/')
  }
}

export async function leerContextoMapa(api, base, signal) {
  if (api.contextoMapa) return api.contextoMapa()
  return conRespaldo(base, signal, async ruta => {
    const r = await fetch(ruta + 'data/osm-context.json', { signal })
    if (!r.ok) throw Error('No se pudo abrir el mapa de contexto.')
    return r.json()
  })
}

// Preparar las mallas antes del primer dibujo y de calcular las sombras.
export async function crearMundoMapa(api, base, signal) {
  const carga = api.montarDetalleMapa ? api :
    importar(`${base}detalle-mapa-pac.js?v=${versionMapa}`).catch(() => null)
  const crear = () => api.contextoMapa ? api.createWorld(base, signal) :
    conRespaldo(base, signal, ruta => api.createWorld(ruta, signal))
  const world = await crear()
  if (signal.aborted || !world.traverse) return world
  let detalle = api
  if (!api.montarDetalleMapa) {
    // Con el módulo antiguo la red del complemento puede caerse por separado.
    let terminar
    const limite = new Promise(resolve => { terminar = () => resolve(null) })
    const timer = setTimeout(terminar, 4000)
    signal.addEventListener('abort', terminar, { once: true })
    detalle = await Promise.race([carga, limite])
    clearTimeout(timer)
    signal.removeEventListener('abort', terminar)
  }
  if (!detalle || signal.aborted) return world
  try {
    detalle.montarDetalleMapa(world)
    return world
  } catch (error) {
    // Ante una incompatibilidad descartar la instancia a medio montar.
    console.warn('No se pudo añadir el detalle del recorrido al mapa.', error)
    if (world.userData?.groundReference) world.userData.groundReference.disposed = true
    api.disposeWorld(world)
    return crear()
  }
}

export function montarLevantamiento({ map, mercator, base, onReady, onError, load = importarMundoMapa }) {
  const abort = new AbortController()
  let active = true, api, world, layer, attached = false, scenario = 'actual'
  const events = typeof window === 'undefined' ? null : window
  const alCambiarEscenario = event => {
    const value = event.detail?.version
    if (value !== 'actual' && value !== 'amalaya') return
    scenario = value
    layer?.setScenario(scenario)
    map.triggerRepaint()
  }
  events?.addEventListener('amalaya:scenario', alCambiarEscenario)
  ;(async () => {
    try {
      api = await load(base, abort.signal)
      if (!active) return
      world = await crearMundoMapa(api, base, abort.signal)
      if (world.userData?.groundReference) world.userData.groundReference.mapOwnsGround = true
      if (!active) { if (world.userData?.groundReference) world.userData.groundReference.disposed = true; api.disposeWorld(world); return }
      layer = api.createMapLayer({ mercator, world })
      layer.setScenario(scenario)
      map.addLayer(layer, 'rutas-halo')
      attached = true
      const alzados = world.userData?.entornoPAC && world.children.filter(o => o.userData.alzadoPAC || o.userData.arquitecturaPAC === 'C41')
      onReady(alzados?.length ? visible => {
        for (const o of alzados) o.visible = visible
        map.triggerRepaint()
      } : null)
      map.triggerRepaint()
    } catch (error) {
      if (!attached && world && active) api.disposeWorld(world)
      if (active && error.name !== 'AbortError') onError(error)
    }
  })()
  return () => {
    active = false
    events?.removeEventListener('amalaya:scenario', alCambiarEscenario)
    abort.abort()
    if (world?.userData?.groundReference) world.userData.groundReference.disposed = true
    if (attached && map.getLayer('amalaya-levantamiento')) map.removeLayer('amalaya-levantamiento')
  }
}
