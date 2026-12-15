// Adapter only: the original map owns camera, routes, pins, records and editing.
import { VERSION_LEVANTAMIENTO } from './levantamiento-version.js'
import { VERSION_CAMINATA } from './caminata-version.js'
import { ajustarSombrasEscena, homologarAzoteasCrema } from './homologar-maqueta3d.js'

const versionMapa = VERSION_LEVANTAMIENTO + '-' + VERSION_CAMINATA + '-calles-pg1'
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

// Descarga única en paralelo con el estilo remoto. Aplazar la entrega de
// un posible error hasta que el mapa esté montado y pueda mostrar respaldo.
export function precargarMundoMapa(base, signal) {
  const carga = importarMundoMapa(base, signal)
  carga.catch(() => {})
  return () => carga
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

function retirarSuelo(world) {
  if (world?.userData?.groundReference) world.userData.groundReference.disposed = true
}

// Preparar las mallas antes del primer dibujo y de calcular las sombras.
export async function crearMundoMapa(api, base, signal, { sinAlzados = false, pausa, texturas } = {}) {
  const carga = api.montarDetalleMapa ? api :
    importar(`${base}detalle-mapa-pac.js?v=${versionMapa}`).catch(() => null)
  const crear = () => api.contextoMapa ? api.createWorld(base, signal, 'pilot', { pausa, texturas }) :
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
    if (pausa) await pausa()
    detalle.montarDetalleMapa(world, { sinAlzados })
    return world
  } catch (error) {
    // Ante una incompatibilidad descartar la instancia a medio montar.
    retirarSuelo(world)
    api.disposeWorld(world)
    if (signal.aborted) throw error
    console.warn('No se pudo añadir el detalle del recorrido al mapa.', error)
    return crear()
  }
}

// Dejar pasar mensajes de las teselas y eventos táctiles entre los lotes
// pesados. No depender de requestAnimationFrame en pestañas ocultas.
async function cederTurno(signal) {
  await new Promise(resolve => setTimeout(resolve, 0))
  signal.throwIfAborted?.()
}

function primerDibujo(map, signal) {
  return new Promise(resolve => {
    const fin = () => {
      clearTimeout(t)
      map.off('render', comprobar)
      signal.removeEventListener('abort', fin)
      resolve()
    }
    const comprobar = () => {
      if (!map.getSource('pac-inventario') || map.isSourceLoaded('pac-inventario')) fin()
    }
    // Si se demora o falla el índice, el núcleo se prepara de todas formas.
    const t = setTimeout(fin, 350)
    signal.addEventListener('abort', fin, { once: true })
    map.on('render', comprobar)
    map.triggerRepaint()
  })
}

export function montarLevantamiento({ map, mercator, base, onReady, onEntorno, onError, onPropuesta, escenarioInicial = 'actual', load = importarMundoMapa }) {
  const abort = new AbortController()
  let active = true, api, world, layer, nucleo, attached = false, scenario = escenarioInicial
  const events = typeof window === 'undefined' ? null : window
  let preparada = false, preparando = false, soloEntorno = false
  // El entorno aparece antes que el núcleo. No construir ni duplicar los
  // pasajes hasta que la escena de calles y sus materiales estén disponibles.
  const escenario = () => {
    if (soloEntorno && !nucleo) return
    const grupo = nucleo || world
    const propuesta = scenario === 'amalaya'
    if (!grupo?.isGroup) { layer?.setScenario(scenario); return }
    if (!propuesta || preparada) {
      layer?.setScenario(scenario)
      for (const o of grupo.children) if (o.userData?.propuestaUrbana) o.visible = propuesta
      if (propuesta) onPropuesta?.('lista')
      return
    }
    if (preparando) return
    preparando = true
    onPropuesta?.('cargando')
    import('./propuesta-mapa.js').then(({ montarPropuestaMapa }) => {
      if (!active || scenario !== 'amalaya') return
      montarPropuestaMapa(grupo)
      homologarAzoteasCrema(grupo)
      preparada = true
      layer.setScenario('amalaya')
      layer.actualizarSombras?.()
      map.triggerRepaint()
      onPropuesta?.('lista')
    }).catch(error => {
      if (!active || scenario !== 'amalaya') return
      console.warn('No se pudo montar la propuesta de calles.', error)
      layer?.setScenario('actual')
      onPropuesta?.('error')
      map.triggerRepaint()
    }).finally(() => { preparando = false })
  }
  const alCambiarEscenario = event => {
    const value = event.detail?.version
    if (value !== 'actual' && value !== 'amalaya') return
    if (scenario === value) return
    scenario = value
    escenario()
    layer?.actualizarSombras?.()
    map.triggerRepaint()
  }
  events?.addEventListener('amalaya:scenario', alCambiarEscenario)
  const montar = () => {
    layer = api.createMapLayer({ mercator, world })
    homologarAzoteasCrema(world)
    ajustarSombrasEscena(world)
    escenario()
    layer?.actualizarSombras?.()
    map.addLayer(layer, 'rutas-halo')
    attached = true
    const alzados = world.userData?.entornoPAC && world.children.filter(o => o.userData.alzadoPAC || o.userData.arquitecturaPAC === 'C41')
    return alzados?.length ? visible => {
      for (const o of alzados) o.visible = visible
      map.triggerRepaint()
    } : null
  }
  ;(async () => {
    try {
      api = await load(base, abort.signal)
      if (!active) return
      const texturas = api.precargarMateriales?.(abort.signal)
      let activar
      // La expansión completa ya incluye las cubiertas de C26 y C27.
      // Dibujarla sin esperar las texturas y los paramentos del núcleo.
      if (onEntorno && api.crearEntornoMapa) {
        try { world = api.crearEntornoMapa() }
        catch (error) { console.warn('Se usará el montaje completo del mapa.', error) }
        if (world) {
          soloEntorno = true
          activar = montar()
          onEntorno(activar)
          if (!active) return
          await primerDibujo(map, abort.signal)
          if (!active) return
          await cederTurno(abort.signal)
        }
      }
      const resultado = await crearMundoMapa(api, base, abort.signal, {
        sinAlzados: attached, texturas,
        pausa: attached ? async parcial => {
          try { await cederTurno(abort.signal) }
          catch (error) {
            // El núcleo todavía no pertenece a la capa y no se libera al retirarla.
            if (parcial) { retirarSuelo(parcial); api.disposeWorld(parcial) }
            throw error
          }
        } : undefined,
      })
      if (resultado.userData?.groundReference) resultado.userData.groundReference.mapOwnsGround = true
      if (!active) { retirarSuelo(resultado); api.disposeWorld(resultado); return }
      if (attached) {
        // El primer pase contiene el Mercado completo. Descartar sólo
        // el volumen duplicado del núcleo antes de incorporarlo.
        nucleo = resultado
        const mercado = nucleo.children.find(o => o.userData.arquitecturaPAC === 'C41')
        if (mercado) {
          nucleo.remove(mercado)
          mercado.geometry.dispose()
          mercado.material.dispose()
        }
        world.add(nucleo)
        homologarAzoteasCrema(nucleo)
        ajustarSombrasEscena(world)
        escenario()
        layer?.actualizarSombras?.()
      } else {
        world = resultado
        activar = montar()
      }
      onReady(activar)
      map.triggerRepaint()
    } catch (error) {
      if (!attached && world && active) { retirarSuelo(world); api.disposeWorld(world) }
      if (active && error.name !== 'AbortError') onError(error)
    }
  })()
  return () => {
    active = false
    events?.removeEventListener('amalaya:scenario', alCambiarEscenario)
    abort.abort()
    retirarSuelo(nucleo)
    retirarSuelo(world)
    if (attached && map.getLayer('amalaya-levantamiento')) map.removeLayer('amalaya-levantamiento')
  }
}
