import { bboxDeAnillo, CONTORNO_PAC } from './territorio.js'

const limitesPac = bboxDeAnillo(CONTORNO_PAC.anillo)
const origen = 'pac-inventario'
const capas = ['pac-edificios', 'pac-sitios']

// cameraForBounds calcula la planta. Al inclinarla la arista sur se acerca
// y puede salir por los costados, especialmente en pantallas verticales.
export function encuadrarPac(map, { pitch = 38, duration = 0, top = 60, bottom = 75, limites = limitesPac } = {}) {
  const { clientWidth: w, clientHeight: h } = map.getContainer()
  if (!w || !h) return
  // Proyectar los márgenes al plano del suelo. MapLibre usa una distancia
  // focal de 1.5 veces la altura del lienzo y teselas de 512 px.
  const angulo = pitch * Math.PI / 180
  const k = Math.sin(angulo) / (1.5 * h)
  const enSuelo = y => y / (Math.cos(angulo) + y * k)
  const norte = enSuelo(Math.min(top, h * .27) - h / 2)
  const sur = enSuelo(h / 2 - Math.min(bottom, h * .3))
  const medio = (norte + sur) / 2
  const ancho = w - 2 * Math.min(22, w * .035)
  // El PAC es más ancho que alto en Mercator. Si limita el ancho, el
  // borde cercano del polígono queda a menos de medio ancho de su centro.
  const anchoPlano = ancho * (1 - medio * k) / (1 + ancho * k / 2)
  const altoPlano = sur - norte
  const escala = Math.min(1, h / altoPlano, w / anchoPlano)
  const x = Math.max(0, (w - anchoPlano * escala) / 2)
  const y = Math.max(0, (h - altoPlano * escala) / 2)
  const cam = map.cameraForBounds(limites, {
    padding: { top: y, bottom: y, left: x, right: x },
    offset: [0, medio * escala],
  })
  if (cam) map.easeTo({ center: cam.center, zoom: cam.zoom - Math.log2(escala), bearing: 0, pitch, duration })
}

export function puntosConjuntoPac({ edificios, sitios, miradas }) {
  // Las referencias sin foto se dibujan primero para que nunca tapen una toma.
  const puntos = [...miradas, ...sitios.filter(p => !p.pano), ...sitios.filter(p => p.pano), ...edificios]
  return {
    type: 'FeatureCollection',
    features: puntos.map(p => ({
      type: 'Feature',
      properties: p,
      geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
    })),
  }
}

// Un gesto puede abarcar varias posiciones, sobre todo en el plano general.
// Resolver la más próxima en pantalla evita depender del orden de las teselas.
export function puntoCercanoPac(map, point, extra = []) {
  const layers = [...extra, ...capas].filter(id => map.getLayer(id))
  const { x, y } = point
  let elegido = null
  let distancia = 13
  const candidatos = map.queryRenderedFeatures([[x - 12, y - 12], [x + 12, y + 12]], { layers })
  for (const f of candidatos) {
    const p = f.properties
    const a = map.project(Number.isFinite(p.lng) ? [p.lng, p.lat] : f.geometry.coordinates)
    const d = Math.hypot(a.x - x, a.y - y)
    if (d < distancia) { distancia = d; elegido = p }
  }
  return elegido
}

// Una sola fuente para los dos mapas. No se crean marcadores DOM ni se
// descargan panorámicas al dibujar el conjunto. Las capas se registran antes
// de solicitar los datos para respetar filtros aplicados mientras llegan.
export async function montarConjuntoPac({ map, base, onSelect, signal, antesDe }) {
  map.addSource(origen, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  const radio = (a,b,c,d) => ['interpolate', ['linear'], ['zoom'], 14, a, 16, b, 18, c, 20, d]
  const comun = {
    'circle-pitch-scale': 'viewport',
    'circle-stroke-color': '#FFFCF5',
    'circle-stroke-width': radio(.45, .7, 1.2, 1.7),
  }
  map.addLayer({
    id: 'pac-sitios', type: 'circle', source: origen, filter: ['!', ['has', 'edificio']],
    paint: {
      ...comun,
      'circle-radius': radio(1.15, 2.25, 4.4, 7.5),
      'circle-color': ['case', ['get', 'pano'], '#006A6C', '#626869'],
      'circle-opacity': ['case', ['get', 'pano'], 1, .65],
    },
  }, antesDe)
  map.addLayer({
    id: 'pac-edificios', type: 'circle', source: origen, filter: ['has', 'edificio'],
    paint: {
      ...comun,
      'circle-radius': radio(1.8, 3, 5, 8),
      'circle-color': '#C44D1B',
    },
  }, antesDe)
  const res = await fetch(base + 'recorrido/indice-pac.json', { signal })
  if (!res.ok) throw Error('No se pudo cargar el índice del PAC')
  const datos = await res.json()
  if (signal?.aborted || !map.getSource(origen)) return
  map.getSource(origen).setData(puntosConjuntoPac(datos))
  for (const layer of capas) {
    map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = '' })
  }
  if (onSelect) map.on('click', ev => {
    const p = puntoCercanoPac(map, ev.point)
    if (p) onSelect(p, ev)
  })
  return datos
}

// La periferia del levantamiento está modelada por separado. Una respuesta
// inválida no debe ocultar las demás cuadras ni bloquear el mundo principal.
export async function montarExpansionPac({ map, base, signal }) {
  const source = 'expansion-pac'
  const volumen = ['in', ['get', 'tipo'], ['literal', ['edificio', 'hito']]]
  map.addSource(source, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  map.addLayer({
    id: 'expansion-pac-plazas', type: 'fill', source, filter: ['==', ['get', 'tipo'], 'plaza'],
    paint: { 'fill-color': ['coalesce', ['get', 'color'], '#8FB084'], 'fill-opacity': .72 },
  })
  map.addLayer({
    id: 'expansion-pac-3d', type: 'fill-extrusion', source, filter: volumen,
    paint: {
      'fill-extrusion-color': ['coalesce', ['get', 'color'], '#D7CBB8'],
      'fill-extrusion-height': ['coalesce', ['get', 'altura'], 6],
      'fill-extrusion-base': ['coalesce', ['get', 'base'], 0],
      'fill-extrusion-opacity': .94, 'fill-extrusion-vertical-gradient': true,
    },
  })
  map.addLayer({
    id: 'expansion-pac-borde', type: 'line', source, filter: volumen,
    paint: { 'line-color': '#5C5043', 'line-width': .8, 'line-opacity': .45 },
  })
  const archivos = ['ola-a-mercado.geojson', 'ola-a-norte.geojson', 'ola-b-oriente.geojson', 'ola-c-poniente.geojson',
    'cubiertas-estimadas.geojson', 'cubiertas-contexto.geojson', 'cubiertas-aereas.geojson']
  const lotes = await Promise.allSettled(archivos.map(async f => {
    const res = await fetch(base + 'expansion-pac/' + f, { signal })
    if (!res.ok) throw Error('No se pudo cargar ' + f)
    const datos = await res.json()
    if (!Array.isArray(datos.features) || !datos.features.length) throw Error('Sin datos en ' + f)
    return datos
  }))
  if (signal?.aborted || !map.getSource(source)) return
  // Si falla el ajuste, conservar los originales completos en el respaldo de MapLibre.
  const ajustes = lotes.at(-1)
  const retirar = new Set(ajustes.status === 'fulfilled' ? ajustes.value.retirar : [])
  // La terraza y las oficinas conservan su identificador al separarse
  // de la calle. Reutilizar en la vista de respaldo los dos recortes de C69.
  const recortes = ajustes.status === 'fulfilled' ? ajustes.value.recortes : null
  const features = lotes.flatMap(l => l.status === 'fulfilled' ? l.value.features : [])
    .filter(f => !retirar.has(f.properties.id))
    .map(f => {
      const contorno = recortes?.[f.properties.id]
      if (!Array.isArray(contorno) || contorno.length < 4) return f
      return { ...f, geometry: { type: 'Polygon', coordinates: [contorno] } }
    })
  map.getSource(source).setData({ type: 'FeatureCollection', features })
  return { total: features.length, faltantes: lotes.filter(l => l.status === 'rejected').length }
}
