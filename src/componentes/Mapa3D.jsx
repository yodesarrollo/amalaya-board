import { acomodarTablero } from '../rotulos-mapa.js'
import { cargarRed } from '../red-recorrido.js'
import { montarConjuntoPac, encuadrarPac, puntoCercanoPac, montarExpansionPac } from '../mapa-conjunto-pac.js'
import { IDS_CUADRAS, encuadrarCuadra, enlaceEarth, limitesPasajes } from '../encuadres-cuadras.js'
import '../mapa-conjunto-pac.css'
import '../paneles-mapa.css'
import { useControlesMapa, escenarioDeEntrada } from '../controles-mapa.js'
import CallesDelPlano from './CallesDelPlano.jsx'
import { calles } from '../../public/recorrido/obregon/tramos.js'
import { useEffect, useRef, useState, useMemo } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Layers, Box, Map as MapIcon, Image as ImageIcon, Crosshair, Check, X, RotateCw, PersonStanding, ExternalLink, Footprints, Search, List, MoreHorizontal, Info, MapPin, Store, Building2, Briefcase, ClipboardList, Lock } from 'lucide-react'
import { PRESETS_MAPA_3D, CAPAS_MAPA_DEF, aplicarPresetMapa, leerCamaraGuardada, guardarCamara } from '../ux-p1.js'
import { LEYENDA_SEMANTICA, esEstadoPropuesta, estadoMetaDe, preferenciaEntradaAnimada, guardarEntradaAnimada, debeAnimarEntrada, fueGuiaVistaMemoria, marcarGuiaVistaMemoria } from '../ux-visual.js'
import { usarDatos } from '../datos.jsx'
import { puedeEditarRol } from '../roles.js'
import { BASE } from '../config.js'
import { leerRuta } from './Rutas.jsx'
import { NOMBRE_TIPO, GlifoEstado } from './Glifos.jsx'
import { rayitasHtml, nivelAvance, ETAPAS_DESARROLLO } from '../avance.js'
import { COLOR_TIPO, TIPOS, claveTipo } from '../tipos.js'
import { m2Construidos } from '../calc.js'
import { recuperarCartografia } from '../mapa-recuperacion.js'
import referenciaSuelo from '../../public/levantamiento/ground-reference.json'
import { montarLevantamiento, precargarMundoMapa } from '../levantamiento-mapa.js'
import { ZONAS, MODULOS, zonasDeEspacio, centroDeZonas, filasModelos, CONTORNO_PAC, CONTORNO_ZONA_NUCLEO, clasificarCuadraEnPac, puntoEnAnillo } from '../territorio.js'
import { TOTALES_PAC } from '../cuadras-pac.js'
import { pixelToGeo } from '../calco2d-model.js'
import { registrarContextoChinche, describirToqueMapa } from '../chinche-contexto.js'
import SitiosPAC from './SitiosPAC.jsx'
import {
  ETIQUETA_CONFIANZA_DIRECCION,
  ETIQUETA_VERIFICACION_NEGOCIO,
  CATEGORIAS_NEGOCIO,
  cargarUnidadesPac,
  normalizarTextoDireccion,
  resolverUnidadPorModeloId,
  unidadesAGeoJSON,
} from '../unidades-pac.js'

// ============================================================
// Mapa 3D — el corazón de Amalaya sobre la ciudad real.
//
// - Base: mapa vectorial de la ciudad (OpenFreeMap, sin llave) o
//   satélite (Esri World Imagery, sin llave). Cámara inclinada.
// - Los EDIFICIOS de la ciudad se extruyen con su altura real.
// - Los ESPACIOS del Sheet se vuelven volúmenes con el lenguaje de la
//   lámina "Zona Núcleo" (foro rosa, comercial naranja, mixto amarillo,
//   estacionamiento gris con azotea azul). La altura sale de los pisos.
// - Las RUTAS y PARADAS del Sheet se pintan sobre las calles.
// - Todo lo que el Sheet guarda en PORCENTAJES del plano se convierte a
//   coordenadas con la CALIBRACIÓN del plano (4 esquinas), que vive en
//   Config → clave `mapa_geo`. El admin la ajusta arrastrando esquinas.
//
// No cambia ningún dato: es otra manera de mirar el mismo Sheet. La
// edición fina (arrastrar zonas, trazar rutas) sigue en la vista Plano.
// ============================================================

const ESTILO_CIUDAD = 'https://tiles.openfreemap.org/styles/fiord'
const SATELITE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
const ESTUDIOS_MODELO = [
  { id: 'OB-01', nombre: 'Cubierta de estacionamiento', lat: 29.075844, lng: -110.9554315 },
  { id: 'OB-02', nombre: 'Fachada de arcos y rejas', lat: 29.0758655, lng: -110.955184 },
]

// Esquinas por defecto del plano (TL, TR, BR, BL) — centro histórico de
// Hermosillo, alrededor de Serdán / Garmendia / Chihuahua. Se afinan con
// "Calibrar plano" y quedan guardadas en el Sheet.
const GEO_DEF = [
  // Calibrado 12-sep-2026 por correlación de la red vial (OSM) contra la
  // foto: 421 × 346 m, norte arriba, coincidencia 0.67. Se afina en el board.
  [-110.957125, 29.07749],
  [-110.952798, 29.07749],
  [-110.952798, 29.074361],
  [-110.957125, 29.074361],
]

// Colores y nombres: catálogo único en src/tipos.js (chinche #17).
// Altura por tipo cuando el Sheet no trae pisos. Mínimo 9 m (3 niveles):
// por debajo de eso un volumen se lee como losa y desaparece junto a la ciudad.
const ALTURA_TIPO = { venue: 18, estacionamiento: 15, comercial: 11, mixto: 13, museo: 10, escuela: 9, estudio: 9, departamento: 10, restaurante: 9, otro: 9 }

const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d }

// Entrada animada por capas (una sola vez al cargar, ~4 s, se salta tocando):
// 0 satélite → 1 lámina de colores → 2 rutas trazándose → 3 puntos → 4 vuelo/fin.
// (El simulador la puede alentar con window.__amalayaEntradaX para capturar cada etapa.)
const ENTRADA_BASE = { lamina: 600, rutas: 1500, trazo: 1300, puntos: 2900, vuelo: 3400, vueloDur: 2400 }
const ENTRADA_MS = new Proxy(ENTRADA_BASE, { get: (o, k) => o[k] * ((typeof window !== 'undefined' && window.__amalayaEntradaX) || 1) })
const CLAVE_ENTRADA_VISTA = 'amalaya_entrada_vista_v1'
const VERSION_ENTRADA = 'pac-2'
// Centros de encuadre visuales. No mueven las cámaras de Street View.
const VISTAS_FACHADA = [
  { id: 'C39', sitio: 'S0464', nombre: 'El Parián', center: [-110.952965,29.07866], zoom: 19.7, bearing: 8 },
  { id: 'C67', sitio: 'S0582', nombre: 'Palacio de Gobierno', center: [-110.95854,29.07488], zoom: 19.5, bearing: 97 },
  { id: 'C34', nombre: 'Guerrero', center: [-110.953739,29.080355], zoom: 19.7, bearing: 108 },
  { id: 'C65', sitio: 'S0509', nombre: 'Catedral', center: [-110.959488,29.075049], zoom: 18.9, bearing: -87 },
  { id: 'C41', sitio: 'S1089', nombre: 'Mercado Municipal', center: [-110.952764,29.078243], zoom: 19.24, bearing: 8 },
  { id: 'C47', sitio: 'S0008', nombre: 'Jesús García', center: [-110.948373,29.077153], zoom: 19.45, bearing: -98 },
  { id: 'C64', sitio: 'S0594', nombre: 'Palacio Municipal', center: [-110.95830,29.07549], zoom: 19.28, bearing: 174 },
  { id: 'C08', nombre: 'Andador Juan Álvarez', center: [-110.954818,29.075682], zoom: 19.5, bearing: 0 },
  { id: 'C46', sitio: 'S1143', nombre: 'Cuadra 46', center: [-110.95031,29.077045], zoom: 18.95, bearing: -16 },
  { id: 'C26', sitio: 'S1085', nombre: 'Cuadra 26', center: [-110.952736,29.077954], zoom: 19.28, bearing: 167 },
  { id: 'C27', sitio: 'S1146', nombre: 'Cuadra 27', center: [-110.95125,29.077555], zoom: 19.23, bearing: 168 },
]
const GUIA_LLAVE = 'amalaya_guia_mapa_v1'
const GUIA = [
  'Gira la maqueta: arrastra con clic derecho (o con dos dedos) o usa ↺ ↻.',
  'Acerca y aleja con la rueda, pellizcando o con + y −.',
  'Toca los puntos verdes para ver la calle en 360° o los naranjas para ver un edificio. Encuadrar PAC recupera el conjunto.',
]
const leerGuiaVista = () => {
  if (fueGuiaVistaMemoria()) return true
  try {
    const vista = localStorage.getItem(GUIA_LLAVE) === 'si'
    if (vista) marcarGuiaVistaMemoria()
    return vista
  } catch {
    return false
  }
}
const marcarGuiaVista = () => {
  marcarGuiaVistaMemoria()
  try { localStorage.setItem(GUIA_LLAVE, 'si') } catch { /* modo privado */ }
}

export function leerGeo(config) {
  const fila = (config || []).find((c) => String(c.clave) === 'mapa_geo')
  try {
    const j = JSON.parse(fila?.valor || '')
    if (Array.isArray(j) && j.length === 4 && j.every((p) => Array.isArray(p) && p.length === 2)) return j
  } catch { /* sin calibrar */ }
  return GEO_DEF
}

// Porcentaje del plano → [lng, lat] con las 4 esquinas (afín: soporta giro).
export function pctAGeo(geo, x, y) {
  const [tl, tr, , bl] = geo
  const u = x / 100, v = y / 100
  return [
    tl[0] + u * (tr[0] - tl[0]) + v * (bl[0] - tl[0]),
    tl[1] + u * (tr[1] - tl[1]) + v * (bl[1] - tl[1]),
  ]
}

// [lng, lat] → porcentaje del plano (inversa de pctAGeo).
export function geoAPct(geo, lng, lat) {
  const [tl, tr, , bl] = geo
  const a = tr[0] - tl[0], b = bl[0] - tl[0], c = tr[1] - tl[1], d = bl[1] - tl[1]
  const det = a * d - b * c || 1e-12
  const dx = lng - tl[0], dy = lat - tl[1]
  const u = (dx * d - b * dy) / det, v = (a * dy - c * dx) / det
  return [Number((u * 100).toFixed(2)), Number((v * 100).toFixed(2))]
}

// Caja que envuelve las 4 esquinas del plano, para encuadrar siempre el polígono.
const ENCUADRE = { top: 70, bottom: 96, left: 120, right: 120 }
export function bboxDe(geo) {
  const xs = geo.map((p) => p[0]); const ys = geo.map((p) => p[1])
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]]
}

function centroGeo(geo) {
  return [(geo[0][0] + geo[2][0]) / 2, (geo[0][1] + geo[2][1]) / 2]
}

function alturaEspacio(e, factores) {
  const propios = (factores || []).filter((f) => String(f.espacio_id) === String(e.id))
  const pisos = propios.find((f) => /piso/i.test(f.etiqueta || ''))
  const n = pisos ? num(pisos.valor, 0) : 0
  if (n > 0) return Math.max(n * 3.6, 9)
  return ALTURA_TIPO[String(e.tipo).toLowerCase()] || 9
}

const FILTRO_ESTADO_DEFINIDO = ['in', ['get', 'estado_norm'], ['literal', ['proyecto', 'obra', 'operando']]]
const FILTRO_ESTADO_PROPUESTA = ['!', FILTRO_ESTADO_DEFINIDO]

function geojsonEspacios(espacios, factores, geo) {
  return {
    type: 'FeatureCollection',
    features: espacios.flatMap((e) => {
      const zonas = zonasDeEspacio(e)
      const tipoZ = claveTipo(e.tipo)
      const metaEstado = estadoMetaDe(e.estado_desarrollo)
      const propsEstado = { estado_norm: metaEstado.clave, propuesta: Boolean(metaEstado.propuesta) }
      if (zonas.length) {
        // La lámina puesta en su sitio: cada zona es su contorno real. Donde hay
        // modelo 3D, el volumen es solo una plataforma baja y el GLB va encima.
        return zonas.map((z) => ({
          type: 'Feature',
          properties: {
            id: e.id, nombre: e.nombre, tipo: tipoZ, zona: z,
            color: COLOR_TIPO[tipoZ] || COLOR_TIPO.otro,
            altura: MODULOS.some((mo) => mo.zona === z) ? 0.6 : alturaEspacio(e, factores),
            techo: COLOR_TIPO[tipoZ] || COLOR_TIPO.otro,
            ...propsEstado,
          },
          geometry: { type: 'Polygon', coordinates: [ZONAS[z].anillo] },
        }))
      }
      const x = num(e.pos_x, 40), y = num(e.pos_y, 40)
      const w = Math.max(num(e.ancho, 18), 3), h = Math.max(num(e.alto, 12), 3)
      const anillo = [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(([px, py]) => pctAGeo(geo, px, py))
      const tipo = claveTipo(e.tipo)
      return {
        type: 'Feature',
        id: e.id,
        properties: {
          id: e.id,
          nombre: e.nombre,
          tipo,
          color: COLOR_TIPO[tipo] || COLOR_TIPO.otro,
          altura: alturaEspacio(e, factores),
          techo: tipo === 'estacionamiento' ? '#3D6FB5' : COLOR_TIPO[tipo] || COLOR_TIPO.otro,
          ...propsEstado,
        },
        geometry: { type: 'Polygon', coordinates: [anillo] },
      }
    }),
  }
}

function geojsonRutas(rutas, geo) {
  return {
    type: 'FeatureCollection',
    features: rutas.map((r) => {
      const { puntos, grosor, opacidad } = leerRuta(r)
      return {
        type: 'Feature',
        properties: { id: r.id, nombre: r.nombre, color: r.color || '#C9A45C', grosor: grosor * 2.2, opacidad },
        geometry: { type: 'LineString', coordinates: puntos.map(([px, py]) => pctAGeo(geo, px, py)) },
      }
    }).filter((f) => f.geometry.coordinates.length >= 2),
  }
}

function geojsonParadas(paradas, geo) {
  return {
    type: 'FeatureCollection',
    features: paradas.map((p) => ({
      type: 'Feature',
      properties: { id: p.id, nombre: p.nombre },
      geometry: { type: 'Point', coordinates: pctAGeo(geo, num(p.pos_x, 50), num(p.pos_y, 50)) },
    })),
  }
}

function geojsonContorno(c) {
  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: { nombre: c.nombre },
      geometry: { type: 'Polygon', coordinates: [c.anillo] },
    }],
  }
}

// Dos vestidos para la misma cartografía. «Lámina» copia el carácter del
// dibujo "Zona Núcleo" de la presentación: papel blanco, calles como
// dibujo de línea, ciudad en gris claro y los espacios en colores planos.
export const TEMAS = {
  lamina: {
    fondo: '#EDE6D8', tierra: '#F2ECE0', verde: '#E5EAE0', agua: '#D5E1E8',
    calle: '#F9F6F0', calleBorde: '#756E65', calleAncho: 1.1, texto: '#2B2B2B', halo: '#F9F6F0',
    ciudad: '#E8E2D7', ciudadOp: 1, borde: '#3A342D', espacioOp: 0.96,
    luz: '#FFF8EC', luzInt: 0.42, bruma: '#E8DFCF',
  },
  noche: {
    fondo: '#151110', tierra: '#1C1613', verde: '#1B1A13', agua: '#10141A',
    calle: '#4A3D30', calleBorde: '#4A3D30', calleAncho: 1, texto: '#B7A890', halo: '#141010',
    ciudad: '#2C231C', ciudadOp: 0.85, borde: '#F2EAD9', espacioOp: 0.92,
    luz: '#F2E3C6', luzInt: 0.45, bruma: '#1E1814',
  },
}

function vestir(m, t) {
  for (const capa of m.getStyle().layers) {
    if (/^(pac|nucleo|auditoria-pac|expansion-pac|catalogo-pac|unidades-pac)-/.test(capa.id)) continue
    try {
      if (capa.type === 'background') m.setPaintProperty(capa.id, 'background-color', t.fondo)
      else if (capa.type === 'fill') m.setPaintProperty(capa.id, 'fill-color', /water|ocean|river|lake/i.test(capa.id) ? t.agua : (/park|grass|wood|green|garden/i.test(capa.id) ? t.verde : t.tierra))
      else if (capa.type === 'line') {
        const esCasing = /casing|outline/i.test(capa.id)
        const esCalle = /road|highway|street|motorway|trunk|primary|secondary|tertiary|minor|service|path|bridge|tunnel/i.test(capa.id)
        if (esCalle) m.setPaintProperty(capa.id, 'line-color', esCasing ? t.calleBorde : t.calle)
        else m.setPaintProperty(capa.id, 'line-color', /water|river/i.test(capa.id) ? t.agua : t.calleBorde)
      } else if (capa.type === 'symbol') {
        m.setPaintProperty(capa.id, 'text-color', t.texto)
        m.setPaintProperty(capa.id, 'text-halo-color', t.halo)
        m.setPaintProperty(capa.id, 'text-halo-width', 1.2)
      }
    } catch { /* alguna capa no admite la propiedad: se deja como viene */ }
  }
  if (m.getLayer('ciudad-3d')) {
    m.setPaintProperty('ciudad-3d', 'fill-color', t.ciudad)
    m.setPaintProperty('ciudad-3d', 'fill-opacity', t.ciudadOp * 0.6)
  }
  if (m.getLayer('ciudad-borde')) m.setPaintProperty('ciudad-borde', 'line-color', t.borde)
  if (m.getLayer('espacios-borde')) m.setPaintProperty('espacios-borde', 'line-color', t.borde)
  if (m.getLayer('espacios-borde-propuesta')) m.setPaintProperty('espacios-borde-propuesta', 'line-color', t.borde)
  if (m.getLayer('espacios-seleccion-halo')) m.setPaintProperty('espacios-seleccion-halo', 'line-color', t.halo)
  if (m.getLayer('espacios-seleccion-doble')) m.setPaintProperty('espacios-seleccion-doble', 'line-color', t.borde)
  if (m.getLayer('espacios-3d')) m.setPaintProperty('espacios-3d', 'fill-extrusion-opacity', t.espacioOp)
  if (m.getLayer('paradas')) { m.setPaintProperty('paradas', 'circle-color', t.halo); m.setPaintProperty('paradas', 'circle-stroke-color', t.borde) }
  if (m.getLayer('nucleo-halo')) m.setPaintProperty('nucleo-halo', 'line-color', t.fondo === '#151110' ? '#1F1812' : '#FFFDF8')
  if (m.getLayer('pac-relleno')) m.setPaintProperty('pac-relleno', 'fill-opacity', t.fondo === '#151110' ? 0.11 : 0.09)
  if (m.getLayer('nucleo-relleno')) m.setPaintProperty('nucleo-relleno', 'fill-opacity', t.fondo === '#151110' ? 0.15 : 0.13)
  if (m.getLayer('expansion-pac-hitos')) {
    const oscuro = t.fondo === '#151110'
    m.setPaintProperty('expansion-pac-hitos', 'text-color', oscuro ? '#F5EFE4' : '#2C231C')
    m.setPaintProperty('expansion-pac-hitos', 'text-halo-color', oscuro ? '#1C1613' : '#FFFDF8')
  }
  if (m.getLayer('unidades-pac-etiquetas')) {
    const oscuro = t.fondo === '#151110'
    m.setPaintProperty('unidades-pac-etiquetas', 'text-color', oscuro ? '#F6EFE2' : '#1E1A16')
    m.setPaintProperty('unidades-pac-etiquetas', 'text-halo-color', oscuro ? 'rgba(20,16,16,0.92)' : 'rgba(255,253,248,0.95)')
  }
  if (m.getLayer('expansion-pac-borde')) {
    m.setPaintProperty('expansion-pac-borde', 'line-color', t.fondo === '#151110' ? '#A8947A' : '#5C5043')
  }
  // 24-sep (chinche «que se vea de primer nivel»): luz de maqueta. Una sola fuente cálida y baja,
  // fija al mapa (no a la cámara), para que cada volumen tenga cara iluminada y cara en sombra
  // al girar — la diferencia entre «bloques de color» y una maqueta de despacho.
  try { m.setLight({ anchor: 'map', position: [1.4, 210, 38], color: t.luz || '#F2E3C6', intensity: t.luzInt ?? 0.42 }) } catch { /* motor sin setLight */ }
  // Horizonte al inclinar: bruma del mismo tono del fondo (no un degradado de color), para que el
  // borde del mundo no corte en seco. Sin «sky» en navegadores que no lo tengan.
  try {
    if (m.setSky) m.setSky({ 'sky-color': t.fondo === '#151110' ? t.fondo : '#E6DDD0', 'horizon-color': t.bruma || t.fondo, 'fog-color': t.bruma || t.fondo,
      'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.88, 'fog-ground-blend': 0.78, 'atmosphere-blend': 0 })
  } catch { /* versión sin cielo */ }
}

// --- Cartela técnica (25-sep, chinche #10: «que se vea de primer nivel… que lo vea un profesional
// y entienda»). Tres convenciones de todo plano de despacho que la maqueta no traía: escala gráfica,
// norte y cartela con los datos del polígono. Todo sale del Sheet y de la calibración; nada inventado.
const R_TIERRA = 6371008.8
function distanciaM(a, b) {
  const rad = Math.PI / 180, dLat = (b[1] - a[1]) * rad, dLng = (b[0] - a[0]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R_TIERRA * Math.asin(Math.sqrt(h))
}
// Barra de escala «redonda» (10, 20, 50, 100… m) que quepa en ~96 px al zoom y latitud actuales.
function escalaDe(m) {
  const lat = m.getCenter().lat, mpp = 40075016.686 * Math.cos(lat * Math.PI / 180) / (512 * 2 ** m.getZoom())
  const maxM = mpp * 96
  const pasos = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000]
  const metros = pasos.filter((x) => x <= maxM).pop() || 5
  return { px: Math.round(metros / mpp), etiqueta: metros >= 1000 ? `${metros / 1000} km` : `${metros} m` }
}
const NOMBRE_ETAPA = { idea: 'idea', negociacion: 'negociación', proyecto: 'proyecto', obra: 'obra', operando: 'operando' }

const CAPAS_DEF = CAPAS_MAPA_DEF
const CAPAS_VISIBLES = [
    ['pac', 'Contorno PAC Amalaya (36.6 ha · Puebla Arq.)'],
    ['nucleo', 'Zona Núcleo Amalaya (6.45 ha)'],
    ['expansionPac', 'Entorno 3D · fachadas estimadas'],
    ['catalogoPac', 'Catálogo C34+ (manzanas por ola)'],
    ['auditoriaPac', 'Auditoría: 33 cuadras 3D vs PAC'],
    ['modelos', 'Modelo 3D y edificios'],
    ['espacios', 'Espacios de Amalaya'],
    ['ciudad', 'Edificios de la ciudad'],
    ['rutas', 'Rutas peatonales'],
    ['recorrido', 'Rutas y puntos 360° del PAC'],
    ['satelite', 'Satélite'],
    ['calco', 'Calco del plano'],
    ['lamina', 'Lámina «Zona Núcleo» · referencia, sin escala'],
]
const nombresCortos = {
  pac: 'Polígono de Amalaya',
  nucleo: 'Zona núcleo',
  expansionPac: 'Fachadas del entorno',
  recorrido: 'Recorrido y puntos 360°',
  modelos: 'Edificios 3D',
  espacios: 'Espacios y recintos',
  catalogoPac: 'Catálogo de manzanas C34+',
  auditoriaPac: 'Revisión de las 33 cuadras',
}
const AVANZADAS = new Set(['catalogoPac', 'auditoriaPac', 'calco', 'lamina', 'expansionPac', 'ciudad'])

const CUADRA_POR_ZONA_ESPACIO = Object.freeze({
  Z01: 'C21',
  Z03: 'C08',
  Z07: 'C19',
  Z08: 'C23',
  Z10: 'C24',
})

function estaEnAnilloSeguro(pt, anillo) {
  if (!Array.isArray(anillo) || anillo.length < 3) return false
  if (typeof puntoEnAnillo === 'function') return puntoEnAnillo(pt, anillo)
  const [x, y] = pt
  let dentro = false
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i]
    const [xj, yj] = anillo[j]
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) dentro = !dentro
  }
  return dentro
}

export function buscarEspacioVinculadoUnidad(unidad, espacios = []) {
  if (!unidad || !Array.isArray(espacios) || espacios.length === 0) return null
  const unidadCuadra = String(unidad.cuadra_id || '').trim().toUpperCase()
  const unidadId = String(unidad.unidad_id || '').trim().toUpperCase()
  const modeloIds = new Set(
    (Array.isArray(unidad.modelo_ids) ? unidad.modelo_ids : [])
      .map((m) => String(m || '').trim().toUpperCase())
      .filter(Boolean),
  )
  const tieneCoords = Number.isFinite(unidad.lng) && Number.isFinite(unidad.lat)

  // 1) Coincidencia explícita por edificio_id / modelo_id
  for (const e of espacios) {
    if (!e || typeof e !== 'object') continue
    const edifEsp = String(e.edificio_id || e.edificioId || e.inmueble_id || e.inmuebleId || '').trim().toUpperCase()
    if (edifEsp && (edifEsp === unidadId || modeloIds.has(edifEsp))) return e
  }

  // 2) Coincidencia explícita por cuadra_id en la fila de Espacios
  if (unidadCuadra) {
    for (const e of espacios) {
      if (!e || typeof e !== 'object') continue
      const edifEsp = String(e.edificio_id || e.edificioId || e.inmueble_id || e.inmuebleId || '').trim()
      if (edifEsp) continue
      const cuadraEsp = String(e.cuadra_id || e.cuadraId || e.cuadra || '').trim().toUpperCase()
      if (cuadraEsp && cuadraEsp === unidadCuadra) return e
    }
  }

  // 3) Coincidencia territorial por zonas de la lámina (solo si no fija otro cuadra_id/edificio_id)
  for (const e of espacios) {
    if (!e || typeof e !== 'object') continue
    const edifEsp = String(e.edificio_id || e.edificioId || e.inmueble_id || e.inmuebleId || '').trim()
    const cuadraEsp = String(e.cuadra_id || e.cuadraId || e.cuadra || '').trim()
    if (edifEsp || cuadraEsp) continue
    const zonas = typeof zonasDeEspacio === 'function' ? zonasDeEspacio(e) : []
    if (!zonas.length) continue
    if (tieneCoords && zonas.some((z) => ZONAS?.[z]?.anillo && estaEnAnilloSeguro([unidad.lng, unidad.lat], ZONAS[z].anillo))) {
      return e
    }
    if (unidadCuadra && zonas.some((z) => CUADRA_POR_ZONA_ESPACIO[z] === unidadCuadra)) {
      return e
    }
  }

  return null
}


export default function Mapa3D({ espacios, rutas, paradas, onAbrir, onRecorrer, onNuevo, onFalla, edicion = {}, enfocado = null, onIrPredioConUnidad = null }) {
  // edicion: { modoEdicion, editandoPuntos, rutaSel, onMoverEspacio(id, pctCentroX, pctCentroY), onAgregarPunto(pctX, pctY) }
  const edRef = useRef(edicion)
  useEffect(() => { edRef.current = edicion }, [edicion])
  const { datos, sesion, modo, editarFila, crearFila } = usarDatos()
  const puedeEditar = modo !== 'demo' && puedeEditarRol(sesion?.rol)
  const geoSheet = useMemo(() => leerGeo(datos?.Config), [datos?.Config])
  const puedeCalibrar = modo !== 'demo' && sesion?.rol === 'admin'

  const controles = useControlesMapa()
  const baseCalles = useRef(null)
  const estudios = useRef([])
  const [rotulosActual, setRotulosActual] = useState(true)
  const [rotulosPropuesta, setRotulosPropuesta] = useState(false)
  const mostrarNombres = useRef(true)
  const cont = useRef(null)
  const mapa = useRef(null)
  // Los rótulos son elementos de pantalla: sin esto crecen contra el mapa y se encinan.
  const acomodarPines = () => {
    const m = mapa.current
    if (!m) return
    const z = m.getZoom()
    if (controles) {
      acomodarTablero(m, marcadores.current, estudios.current, baseCalles.current, mostrarNombres.current)
      return
    }
    const esc = Math.max(0.74, Math.min(1.1, 0.74 + (z - 14.4) * 0.1))
    const min = z < 15.3
    cont.current?.classList.toggle('pac-panorama', z < 16)
    const puestos = []
    const lista = marcadores.current
      .map((mk) => ({ mk, p: m.project(mk.getLngLat()) }))
      .sort((a, b) => b.p.y - a.p.y) // los de adelante mandan
    for (const { mk, p } of lista) {
      const el = mk.getElement()
      el.style.setProperty('--esc', esc)
      el.classList.toggle('pin3d-min', min)
      // UX-02: al mover espacios ningún pin se esconde (si no, no se podría tomar).
      if (min || el.classList.contains('pin3d-editable')) { el.classList.remove('pin3d-tapado'); continue }
      const aire = 8 // aire entre rótulos: sin esto dos cercanos se ven pegados
      const w = (el.offsetWidth * esc || 140) + aire; const h = (el.offsetHeight * esc || 34) + aire
      const caja = { x1: p.x - w / 2, x2: p.x + w / 2, y1: p.y - h, y2: p.y + aire }
      const choca = puestos.some((q) => !(caja.x2 < q.x1 || caja.x1 > q.x2 || caja.y2 < q.y1 || caja.y1 > q.y2))
      el.classList.toggle('pin3d-tapado', choca)
      if (!choca) puestos.push(caja)
    }
  }
  const onRecorrerRef = useRef(onRecorrer)
  useEffect(() => { onRecorrerRef.current = onRecorrer }, [onRecorrer])
  const marcadores = useRef([])
  const esquinas = useRef([])
  const [listo, setListo] = useState(false)
  const [identificarCuadras, setIdentificarCuadras] = useState(false)
  const [indicePac, setIndicePac] = useState(null)
  const [respaldoMapa, setRespaldoMapa] = useState(false)

  const [unidadesPac, setUnidadesPac] = useState([])
  const [unidadActiva, setUnidadActiva] = useState(null)
  const unidadesPacRef = useRef([])
  useEffect(() => { unidadesPacRef.current = unidadesPac }, [unidadesPac])
  const espacioVinculado = useMemo(
    () => buscarEspacioVinculadoUnidad(unidadActiva, espacios),
    [unidadActiva, espacios],
  )
  const tareasAbiertasEspacio = useMemo(() => {
    if (!espacioVinculado || !Array.isArray(datos?.Tareas)) return null
    return datos.Tareas.filter(
      (t) =>
        String(t?.espacio_id || '') === String(espacioVinculado.id) &&
        !['si', 'sí', 'true', '1'].includes(String(t?.hecho ?? '').trim().toLowerCase()),
    ).length
  }, [espacioVinculado, datos?.Tareas])
  // Entrada por capas: 0 satélite · 1 lámina · 2 rutas · 3 puntos · 4 fin
  const reducido = useMemo(() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }, [])
  const entradaPrevia = useMemo(() => { try { return sessionStorage.getItem('amalaya_entrada') === VERSION_ENTRADA } catch { return false } }, [])
  // La cámara anterior al PAC completo sólo abarcaba el núcleo. El enlace
  // público permite volver al conjunto sin interferir con una ficha compartida.
  const abrirTodo = useMemo(() => {
    const params = new URLSearchParams(window.location?.search)
    return !enfocado && !params.has('espacio') && params.get('pac') === 'todo'
  }, [])
  const [entrada] = useState(escenarioDeEntrada)
  const fachadaInicial = useMemo(() => {
    if (!abrirTodo) return null
    const id = new URLSearchParams(window.location?.search).get('fachada')
    return VISTAS_FACHADA.find(v => v.id === id)
  }, [abrirTodo])
  const [frenteComparado, setFrenteComparado] = useState(fachadaInicial)
  const cuadraInicial = useMemo(() => {
    const params = new URLSearchParams(window.location?.search)
    if (fachadaInicial || enfocado || params.has('espacio')) return ''
    const id = params.get('cuadra')?.toUpperCase()
    return IDS_CUADRAS.includes(id) ? id : ''
  }, [abrirTodo, fachadaInicial])
  const [cuadraElegida, setCuadraElegida] = useState(cuadraInicial)
  const tomaDeCuadra = {
    C08: 'S0427', C35: 'G35-3', C42: 'S0031', C44: 'S0973', C45: 'S0078',
    C68: 'S0914', C69: 'S0340', C70: 'S0232', C73: 'S0840', C74: 'S0293', C76: 'S0859',
  }[cuadraElegida]
  const guardadoEntradaInicial = useMemo(() => preferenciaEntradaAnimada(), [])
  const entradaVistaPreviaLocal = useMemo(() => { try { return localStorage.getItem(CLAVE_ENTRADA_VISTA) === 'si' } catch { return false } }, [])
  const [entradaAnimadaPref, setEntradaAnimadaPref] = useState(() =>
    debeAnimarEntrada({ reducido: false, guardado: guardadoEntradaInicial, primeraVez: !controles && !entradaVistaPreviaLocal }),
  )
  const entradaDirigida = abrirTodo || cuadraInicial || entrada === 'amalaya'
  const camGuardadaRef = useRef(entradaPrevia && !entradaDirigida ? leerCamaraGuardada() : null)
  const enfocadoRef = useRef(enfocado)
  useEffect(() => { enfocadoRef.current = enfocado }, [enfocado])
  // Recuperar el vuelo de entrada al abrir el mapa; respetar movimiento reducido, preferencia y regreso de sección.
  const animarEntradaInicial = !entradaDirigida && !entradaPrevia && debeAnimarEntrada({
    reducido,
    guardado: guardadoEntradaInicial,
    primeraVez: !controles && !entradaVistaPreviaLocal,
  })
  const [etapa, setEtapa] = useState(animarEntradaInicial ? 0 : 4)
  useEffect(() => {
    if (etapa >= 4) {
      try { sessionStorage.setItem('amalaya_entrada', VERSION_ENTRADA) } catch { /* sin almacenamiento */ }
      try { localStorage.setItem(CLAVE_ENTRADA_VISTA, 'si') } catch { /* sin almacenamiento */ }
    }
  }, [etapa])
  const etapaRef = useRef(etapa)
  useEffect(() => { etapaRef.current = etapa }, [etapa])
  const relojesEntrada = useRef([])
  const trazo = useRef(null)
  const rutasGeoRef = useRef(null)
  const [guia, setGuia] = useState(-1) // índice del globo, -1 = sin guía
  // En el tablero hay un solo panel activo para las cuatro herramientas.
  // El mapa independiente conserva su navegación local.
  const controlesRef = useRef(controles)
  useEffect(() => { controlesRef.current = controles }, [controles])
  const [listaLocal, setListaLocal] = useState(false)
  const lista = controles ? controles.panel === 'buscar' : listaLocal
  const setLista = visible => {
    if (!controles) return setListaLocal(visible)
    if (visible) controles.abrir('buscar')
    else controles.cerrar()
  }
  const [busca, setBusca] = useState('')
  // El enlace de inventario completo y el mapa autónomo conservan su vista.
  const iniciarConDatos = !controles || abrirTodo
  const [capas, setCapas] = useState(() => iniciarConDatos ? CAPAS_DEF : { ...CAPAS_DEF, rutas: false, recorrido: false })
  const [verEdificios, setVerEdificios] = useState(iniciarConDatos)
  const [verDirecciones, setVerDirecciones] = useState(iniciarConDatos)
  const [verNegocios, setVerNegocios] = useState(iniciarConDatos)
  const [unidadPedida, pedirUnidad] = useState(() => window.__amalayaUnidadPendiente || null)
  const [errorPadron, setErrorPadron] = useState(false)
  const necesitaPadron = Boolean(lista || verDirecciones || verNegocios || identificarCuadras || unidadPedida)
  useEffect(() => {
    const enfocar = ev => pedirUnidad(ev.detail)
    window.addEventListener('amalaya:enfocar-unidad', enfocar)
    return () => window.removeEventListener('amalaya:enfocar-unidad', enfocar)
  }, [])
  useEffect(() => {
    if (!necesitaPadron || unidadesPac.length || typeof cargarUnidadesPac !== 'function') return
    let vigente = true
    setErrorPadron(false)
    cargarUnidadesPac(BASE).then(d => {
      if (!vigente) return
      if (d?.unidades?.length) setUnidadesPac(d.unidades)
      else setErrorPadron(true)
    }).catch(() => { if (vigente) setErrorPadron(true) })
    return () => { vigente = false }
  }, [necesitaPadron, unidadesPac.length])
  const [presetActivo, setPresetActivo] = useState('proyecto')
  const [masAbierto, setMasAbierto] = useState(false)
  const [pantallaMediana, setPantallaMediana] = useState(() => {
    try { return window.matchMedia('(max-width: 1440px)').matches } catch { return false }
  })
  useEffect(() => {
    try {
      const mq = window.matchMedia('(max-width: 1440px)')
      const sync = () => setPantallaMediana(mq.matches)
      sync()
      mq.addEventListener?.('change', sync)
      return () => mq.removeEventListener?.('change', sync)
    } catch {
      return undefined
    }
  }, [])
  const colapsarSecundarias = Boolean(enfocado) || pantallaMediana
  useEffect(() => { setMasAbierto(false) }, [enfocado, colapsarSecundarias])
  const [cartelaAbierta, setCartelaAbierta] = useState(() => { try { return localStorage.getItem('amalaya_cartela') === '1' } catch { return false } })
  const alzadosPac = useRef(null)
  const [entornoListo, setEntornoListo] = useState(false)
  const [modelosListos, setModelosListos] = useState(false)
  const [errorModelo, setErrorModelo] = useState(false)
  const [expansionIncompleta, setExpansionIncompleta] = useState(false)
  // Leyenda clicable (chinche #17): tipos apagados y cuántos hay de cada uno.
  const [tiposOcultos, setTiposOcultos] = useState([])
  const conteoTipos = useMemo(() => {
    const c = {}
    for (const e of espacios) { const k = claveTipo(e.tipo); c[k] = (c[k] || 0) + 1 }
    return c
  }, [espacios])
  const [tema, setTema] = useState('lamina')
  const [escenario, setEscenario] = useState(entrada)
  // Recordar la preferencia por escenario sin tapar los paneles al comparar.
  const rotulos = escenario === 'amalaya' ? rotulosPropuesta : rotulosActual
  const setRotulos = escenario === 'amalaya' ? setRotulosPropuesta : setRotulosActual
  const [estadoPropuesta, setEstadoPropuesta] = useState('cargando')
  const escenarioRef = useRef(escenario)
  escenarioRef.current = escenario
  const temaRef = useRef('lamina')
  useEffect(() => { temaRef.current = tema; if (mapa.current && listo) vestir(mapa.current, TEMAS[tema]) }, [tema, listo])
  const [opacidadCalco, setOpacidadCalco] = useState(0.55)
  const [inclinado, setInclinado] = useState(true)
  const [panelLocal, setPanelLocal] = useState(false)
  const panel = controles ? controles.panel === 'capas' : panelLocal
  const [opacidadPanel, setOpacidadPanel] = useState(95)
  const setPanel = visible => {
    const barra = controlesRef.current
    if (!barra) return setPanelLocal(visible)
    if (visible) barra.abrir('capas')
    else if (barra.panel) barra.cerrar()
  }
  const [leyendaAbierta, setLeyendaAbierta] = useState(false)
  const [escala, setEscala] = useState(null)
  const [rumbo, setRumbo] = useState(0)
  const [calibrando, setCalibrando] = useState(false)
  const [geoTemp, setGeoTemp] = useState(null)
  const geo = geoTemp || geoSheet
  const geoRef = useRef(geo)
  const cartela = useMemo(() => {
    const [tl, tr, , bl] = geo
    const ancho = distanciaM(tl, tr), fondo = distanciaM(tl, bl)
    const conteo = Object.fromEntries(ETAPAS_DESARROLLO.map((k) => [k, 0]))
    conteo.por_confirmar = 0
    let m2c = 0
    for (const e of espacios || []) {
      conteo[ETAPAS_DESARROLLO[nivelAvance(e.estado_desarrollo) - 1] || 'por_confirmar']++
      try { m2c += m2Construidos(e, datos?.Factores || []).m2c || 0 } catch { /* espacio sin datos suficientes */ }
    }
    return { ancho, fondo, ha: (ancho * fondo) / 10000, n: (espacios || []).length, m2c, conteo }
  }, [geo, espacios, datos?.Factores])
  useEffect(() => { geoRef.current = geo }, [geo])
  useEffect(() => {
    if (escenario === 'amalaya') setCapas(c => c.modelos ? c : { ...c, modelos: true })
    window.dispatchEvent(new CustomEvent('amalaya:scenario', { detail: { version: escenario } }))
  }, [escenario])
  useEffect(() => {
    const sync = event => { if (event.detail?.version === 'actual' || event.detail?.version === 'amalaya') setEscenario(event.detail.version) }
    window.addEventListener('amalaya:scenario', sync)
    return () => window.removeEventListener('amalaya:scenario', sync)
  }, [])
  const omitirGuardadoCamaraRef = useRef(false)
  const omitirCamaraTimerRef = useRef(null)
  const marcarOmitirGuardadoCamara = (msTimeout = 1500) => {
    omitirGuardadoCamaraRef.current = true
    clearTimeout(omitirCamaraTimerRef.current)
    omitirCamaraTimerRef.current = setTimeout(() => {
      omitirGuardadoCamaraRef.current = false
    }, msTimeout)
    omitirCamaraTimerRef.current?.unref?.()
  }
  const aplicarPresetEnVista = (presetId) => {
    const aplicado = aplicarPresetMapa(presetId)
    setPresetActivo(aplicado.id)
    setCapas(aplicado.capas)
    if (controles) setVerEdificios(aplicado.capas.modelos)
    setTema(aplicado.tema)
    setEscenario(aplicado.escenario)
  }
  useEffect(() => {
    const alAplicarVistaPersonal = (event) => {
      const detail = event?.detail || {}
      // Solo omitir guardado si hay espacioId definido que disparará vuelo/enfoque; cambiar preset/capas no mueve cámara.
      const espacioId = detail.espacioId
      const tieneEspacio = espacioId != null && espacioId !== false && String(espacioId).trim() !== ''
      if (tieneEspacio) marcarOmitirGuardadoCamara()
      if (!detail.preset) return
      if (controles && detail.origen === 'favorito') {
        setCapas(c => c.espacios ? c : { ...c, espacios:true })
        return
      }
      aplicarPresetEnVista(detail.preset)
    }
    window.addEventListener('amalaya:aplicar-vista-personal', alAplicarVistaPersonal)
    return () => {
      window.removeEventListener('amalaya:aplicar-vista-personal', alAplicarVistaPersonal)
      clearTimeout(omitirCamaraTimerRef.current)
    }
  }, [])
  // El monito: soltarlo en una calle abre el Street View de ese punto.
  const [monito, setMonito] = useState(false)          // esperando el clic
  const [punto, setPunto] = useState(null)              // {lng, lat, heading, etiqueta?}
  const monitoRef = useRef(null)
  const monitoActivo = useRef(false)
  useEffect(() => { monitoActivo.current = monito }, [monito])

  function abrirVista360Unidad(u, panoForzado = null) {
    const panoId = panoForzado || u?.pano_id
    if (panoId) {
      window.dispatchEvent(new CustomEvent('amalaya:abrir-pac', { detail: { id: panoId, vista: '360' } }))
      return
    }
    if (u?.street_view && Number.isFinite(u.street_view.lat) && Number.isFinite(u.street_view.lng)) {
      setMonito(false)
      setPunto({
        lat: u.street_view.lat,
        lng: u.street_view.lng,
        heading: u.street_view.heading || 0,
        etiqueta: u.etiqueta_corta || u.unidad_id,
      })
    }
  }

  // UX-07: si falla el 3D (sin WebGL o sin cartografía) se sigue trabajando
  // con la lista, las fichas, la lámina y las descargas.
  const [falla3d, setFalla3d] = useState(null)
  useEffect(() => {
    onFalla?.(Boolean(falla3d))
  }, [falla3d, onFalla])

  const cargaMapa = useRef(null)
  // --- crear el mapa una sola vez ------------------------------
  useEffect(() => {
    if (falla3d || !cont.current || mapa.current) return
    const centro = centroGeo(geoSheet)
    let m
    let desmontarLevantamiento = null
    let aPie = false
    // Los dos visores no necesitan mantener simultáneamente las texturas,
    // edificios y sombras del distrito. MapLibre conserva posición y capas.
    const actualizarMaqueta = () => {
      if (!arrancado || carga.signal.aborted) return
      if (aPie) {
        if (!desmontarLevantamiento) return
        desmontarLevantamiento()
        desmontarLevantamiento = null
        alzadosPac.current = null
        setEntornoListo(false)
        setModelosListos(false)
        return
      }
      if (desmontarLevantamiento) return
      setErrorModelo(false)
      setEstadoPropuesta('cargando')
      desmontarLevantamiento = montarLevantamiento({
        map: m, mercator: maplibregl.MercatorCoordinate, base: `${BASE}levantamiento/`, load: cargarMundo,
        escenarioInicial: escenarioRef.current, onPropuesta: setEstadoPropuesta,
        onEntorno: activar => { alzadosPac.current = activar; setEntornoListo(true) },
        onReady: activar => { alzadosPac.current = activar; setModelosListos(true) },
        onError: err => {
          setErrorModelo(true)
          console.warn('Levantamiento 3D: se conserva la maqueta de respaldo.', err)
        },
      })
    }
    let pinesModelo = []
    const carga = new AbortController()
    cargaMapa.current = carga
    const alCambiarVistaMapa = (event) => {
      const view = event.detail?.view
      if (!m || (view !== 'planta' && view !== 'modelo')) return
      if (event.detail.encuadrarPropuesta) {
        verPropuesta(m, reducido ? 0 : 520)
        return
      }
      const inclinada = view === 'modelo'
      const rumboElegido = inclinada && Number.isFinite(event.detail?.heading) ? event.detail.heading : 0
      setInclinado(inclinada)
      if (inclinada && Number.isFinite(event.detail?.heading)) setCara(Math.round(rumboElegido / 90) % 4)
      const center = Number.isFinite(event.detail?.lng) && Number.isFinite(event.detail?.lat)
        ? [event.detail.lng, event.detail.lat]
        : undefined
      m.easeTo({ ...(center ? { center, zoom: 18.55 } : {}), pitch: inclinada ? 58 : 0, bearing: rumboElegido, duration: 700 })
    }
    const alEnfocarCoordenada = (event) => {
      const { lat, lng, heading, view } = event.detail || {}
      if (!m || !Number.isFinite(lat) || !Number.isFinite(lng)) return
      const inclinada = view === 'planta' ? false : view === 'modelo' ? true : m.getPitch() > 25
      const rumboElegido = inclinada && Number.isFinite(heading) ? heading : (inclinada ? m.getBearing() : 0)
      setInclinado(inclinada)
      if (inclinada && Number.isFinite(heading)) setCara(Math.round(rumboElegido / 90) % 4)
      m.easeTo({ center: [lng, lat], zoom: 18.55, pitch: inclinada ? 58 : 0, bearing: rumboElegido, duration: 750 })
    }
    const alCambiarModoRecorrido = event => {
      setPunto(null)
      setMonito(false)
      const siguiente = event.detail?.mode === 'caminar'
      if (aPie === siguiente) return
      aPie = siguiente
      if (aPie) m?.stop?.()
      actualizarMaqueta()
    }
    const alEnfocarModelo = (event) => {
      const estudio = ESTUDIOS_MODELO.find((item) => item.id === event.detail?.id)
      if (!estudio || !m) return
      setInclinado(true)
      m.easeTo({ center: [estudio.lng, estudio.lat], zoom: 19.45, pitch: 56, bearing: 185, duration: 1050 })
    }
    window.addEventListener('amalaya:map-view', alCambiarVistaMapa)
    window.addEventListener('amalaya:focus-coordinate', alEnfocarCoordenada)
    window.addEventListener('amalaya:recorrido-mode', alCambiarModoRecorrido)
    window.addEventListener('amalaya:focus-study', alEnfocarModelo)
    try { m = new maplibregl.Map({
      container: cont.current,
      style: ESTILO_CIUDAD,
      center: centro,
      zoom: 15.6,
      pitch: 0,
      maxPitch: 56,
      bearing: 0,
      antialias: true,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      attributionControl: false,
      clickTolerance: 5,          // un micro-arrastre ya no se come el clic
    }) } catch (err) {
      console.warn('Mapa 3D no disponible; se abrirá el modelo ligero.')
      window.removeEventListener('amalaya:map-view', alCambiarVistaMapa)
      window.removeEventListener('amalaya:focus-coordinate', alEnfocarCoordenada)
      window.removeEventListener('amalaya:recorrido-mode', alCambiarModoRecorrido)
      window.removeEventListener('amalaya:focus-study', alEnfocarModelo)
      setFalla3d('El mapa 3D no arrancó en este equipo.')
      return
    }
    const cargarMundo = precargarMundoMapa?.(`${BASE}levantamiento/`, carga.signal)
    const recuperacion = recuperarCartografia(m, {
      onFallback: () => setRespaldoMapa(true),
      onFailure: () => setFalla3d('No fue posible iniciar la cartografía de respaldo.'),
    })
    m.once('remove', () => recuperacion.dispose())
    m.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Esri World Imagery' }), 'bottom-left')
    window.__amalayaMapa = m
    m.on('error', (e) => console.warn('mapa3d', e?.error?.message || e))
    // Si el navegador tiene la pestaña dormida, MapLibre no emite ni 'load'
    // ni 'styledata': por eso además se reintenta con reloj hasta que el
    // estilo esté de pie. Así el tablero abierto en segundo plano no se queda
    // colgado en el velo de carga.
    let arrancado = false
    let reloj = null
    const ejecutarArranque = () => {
      if (arrancado) return
      if (!m.isStyleLoaded()) { clearTimeout(reloj); reloj = setTimeout(arrancar, 400); return }
      clearTimeout(reloj)
      arrancado = true
      // El estilo ya está listo: cargar el nuevo modelo no es un fallo de cartografía.
      recuperacion.ready()
      console.info('mapa3d load', m.getStyle().layers.length, Object.keys(m.getStyle().sources))
      vestir(m, TEMAS[temaRef.current])
      // En el PAC, Esri puede devolver el aviso de falta de cobertura como imagen
      // por encima de z19. MapLibre amplía la última foto sin limitar la cámara 3D.
      m.addSource('satelite', { type: 'raster', tiles: [SATELITE], tileSize: 256, maxzoom: 19, attribution: 'Esri World Imagery' })
      const primeraEtiqueta = m.getStyle().layers.find((l) => l.type === 'symbol')?.id
      m.addLayer({ id: 'satelite', type: 'raster', source: 'satelite', layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.72, 'raster-saturation': -0.48, 'raster-brightness-min': 0.14, 'raster-brightness-max': 0.9, 'raster-contrast': -0.06 } }, primeraEtiqueta)

      // Edificios de la ciudad: PLANOS. El 3D es solo para los espacios del
      // proyecto (plan UX v2): así la maqueta se lee sin competir con la ciudad.
      if (m.getSource('openmaptiles')) {
      m.addLayer({
        id: 'ciudad-3d', type: 'fill', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14,
        paint: { 'fill-color': '#2C231C', 'fill-opacity': 0.5 },
      }, primeraEtiqueta)
      // Contorno de los edificios de la ciudad a nivel de piso (el "dibujo de línea")
      m.addLayer({ id: 'ciudad-borde', type: 'line', source: 'openmaptiles', 'source-layer': 'building', minzoom: 15, paint: { 'line-color': '#1F1F1F', 'line-width': 0.6, 'line-opacity': 0.55 } }, primeraEtiqueta)

      }
      const [west, south, east, north] = referenciaSuelo.bounds
      m.addSource('suelo-respaldo', { type:'image', url:`${BASE}levantamiento/${referenciaSuelo.image}?v=${referenciaSuelo.imageSha256.slice(0,12)}`, coordinates:[[west,north],[east,north],[east,south],[west,south]] })
      m.addLayer({id:'suelo-respaldo',type:'raster',source:'suelo-respaldo',layout:{visibility:'none'},paint:{'raster-opacity':1,'raster-fade-duration':0}},primeraEtiqueta)

      // Calco del plano (la imagen del tablero, georreferenciada)
      m.addSource('calco', { type: 'image', url: `${BASE}mapa-poligono.jpg`, coordinates: geoSheet })
      m.addLayer({ id: 'calco', type: 'raster', source: 'calco', layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.55, 'raster-fade-duration': 0 } }, primeraEtiqueta)

      // Contornos PAC Amalaya (36.6 ha) y Zona Núcleo (6.45 ha) — lámina 3 Puebla Arquitectos
      m.addSource('pac-contorno', { type: 'geojson', data: geojsonContorno(CONTORNO_PAC) })
      m.addSource('nucleo-contorno', { type: 'geojson', data: geojsonContorno(CONTORNO_ZONA_NUCLEO) })
      m.addSource('auditoria-pac', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addSource('catalogo-pac', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({ id: 'pac-relleno', type: 'fill', source: 'pac-contorno', paint: { 'fill-color': '#E2B24A', 'fill-opacity': 0.08 } })
      m.addLayer({ id: 'nucleo-relleno', type: 'fill', source: 'nucleo-contorno', paint: { 'fill-color': '#D44D2A', 'fill-opacity': 0.11 } })
      m.addLayer({ id: 'catalogo-pac-relleno', type: 'fill', source: 'catalogo-pac', filter: ['!=', '$type', 'Point'], layout: { visibility: 'none' }, paint: { 'fill-color': ['match', ['get', 'ola'], 'ola_a', '#10B981', 'ola_b', '#0EA5E9', '#A855F7'], 'fill-opacity': 0.28 } })
      m.addLayer({ id: 'catalogo-pac-borde', type: 'line', source: 'catalogo-pac', filter: ['!=', '$type', 'Point'], layout: { visibility: 'none' }, paint: { 'line-color': ['match', ['get', 'ola'], 'ola_a', '#047857', 'ola_b', '#0369A1', '#7E22CE'], 'line-width': 1.8, 'line-opacity': 0.9 } })
      montarExpansionPac({ map: m, base: BASE, signal: carga.signal })
        .then(res => { if (res?.faltantes && !carga.signal.aborted) setExpansionIncompleta(true) })
        .catch(() => { if (!carga.signal.aborted) setExpansionIncompleta(true) })
      m.addLayer({ id: 'auditoria-pac-relleno', type: 'fill', source: 'auditoria-pac', filter: ['!=', '$type', 'Point'], layout: { visibility: 'none' }, paint: { 'fill-color': ['match', ['get', 'estado'], 'dentro_nucleo', '#22A85A', 'parcial_nucleo', '#EAB308', 'dentro_pac', '#3B82F6', 'parcial_pac', '#F97316', '#E11D48'], 'fill-opacity': 0.34 } })
      m.addLayer({ id: 'auditoria-pac-borde', type: 'line', source: 'auditoria-pac', filter: ['!=', '$type', 'Point'], layout: { visibility: 'none' }, paint: { 'line-color': ['match', ['get', 'estado'], 'dentro_nucleo', '#15803D', 'parcial_nucleo', '#B45309', 'dentro_pac', '#1D4ED8', 'parcial_pac', '#C2410C', '#BE123C'], 'line-width': 2, 'line-opacity': 0.9 } })

      // Espacios como volúmenes
      m.addSource('espacios', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({
        id: 'espacios-3d', type: 'fill-extrusion', source: 'espacios',
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'altura'],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 1,
          'fill-extrusion-vertical-gradient': true,
        },
      })
      // Contexto de la lámina que no es un espacio del proyecto (Plaza Hidalgo, conjunto al fondo)
      m.addSource('contexto', { type: 'geojson', data: { type: 'FeatureCollection', features: Object.entries(ZONAS).filter(([, z]) => !z.espacio).map(([k, z]) => ({ type: 'Feature', properties: { zona: k, nombre: z.nombre, color: z.color }, geometry: { type: 'Polygon', coordinates: [z.anillo] } })) } })
      m.addLayer({ id: 'contexto-piso', type: 'fill', source: 'contexto', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.35 } })
      m.addLayer({ id: 'contexto-borde', type: 'line', source: 'contexto', paint: { 'line-color': ['get', 'color'], 'line-width': 1.2, 'line-dasharray': [2, 2] } })
      m.addLayer({ id: 'espacios-borde', type: 'line', source: 'espacios', filter: FILTRO_ESTADO_DEFINIDO, layout: { 'line-join': 'round' }, paint: { 'line-color': '#1F1F1F', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 14, 0.8, 16, 1.6, 18.5, 2.6], 'line-opacity': 0.9 } })
      m.addLayer({ id: 'espacios-borde-propuesta', type: 'line', source: 'espacios', filter: FILTRO_ESTADO_PROPUESTA, layout: { 'line-join': 'round' }, paint: { 'line-color': '#1F1F1F', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 14, 1.4, 16, 2.2, 18.5, 3.2], 'line-dasharray': [2.2, 1.8], 'line-opacity': 0.95 } })
      m.addLayer({ id: 'espacios-seleccion-halo', type: 'line', source: 'espacios', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': '#F9F6F0', 'line-width': 7, 'line-opacity': 0.9 } })
      m.addLayer({ id: 'espacios-seleccion-doble', type: 'line', source: 'espacios', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': '#1F1F1F', 'line-width': 3, 'line-opacity': 1 } })

      // Rutas peatonales
      m.addSource('rutas', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({ id: 'rutas-halo', type: 'line', source: 'rutas', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#141010', 'line-width': ['+', ['get', 'grosor'], 4], 'line-opacity': 0.5 } })
      m.addLayer({ id: 'rutas', type: 'line', source: 'rutas', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'grosor'], 'line-opacity': ['get', 'opacidad'] } })
      m.addLayer({ id: 'pac-halo', type: 'line', source: 'pac-contorno', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#1F1812', 'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 4.5, 16, 6.5, 18, 8], 'line-opacity': 0.62 } })
      m.addLayer({ id: 'pac-linea', type: 'line', source: 'pac-contorno', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#F2C14E', 'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 2.2, 16, 3.2, 18, 4.2], 'line-opacity': 0.96 } })
      m.addLayer({ id: 'nucleo-halo', type: 'line', source: 'nucleo-contorno', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#FFFDF8', 'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 4, 16, 5.2, 18, 6.4], 'line-opacity': 0.8 } })
      m.addLayer({ id: 'nucleo-linea', type: 'line', source: 'nucleo-contorno', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#D6482A', 'line-width': ['interpolate', ['linear'], ['zoom'], 13.5, 2, 16, 2.8, 18, 3.6], 'line-dasharray': [3.5, 1.8], 'line-opacity': 0.95 } })
      // El estilo local de emergencia funciona sin servidor de tipografías.
      if (m.getStyle().glyphs) {
        const fuenteTxt = m.getStyle().layers.find((l) => l.layout?.['text-font'])?.layout['text-font'] || ['Noto Sans Regular']
        m.addLayer({ id: 'expansion-pac-hitos', type: 'symbol', source: 'expansion-pac', filter: ['==', ['get', 'tipo'], 'etiqueta_hito'], minzoom: 14.5, layout: { 'text-field': ['get', 'nombre'], 'text-font': fuenteTxt, 'text-size': 11, 'text-allow-overlap': false }, paint: { 'text-color': '#2C231C', 'text-halo-color': '#FFFDF8', 'text-halo-width': 1.8 } })
        m.addLayer({ id: 'catalogo-pac-etiqueta', type: 'symbol', source: 'catalogo-pac', filter: ['==', '$type', 'Point'], layout: { visibility: 'none', 'text-field': ['get', 'etiqueta'], 'text-font': fuenteTxt, 'text-size': 10.5, 'text-allow-overlap': true }, paint: { 'text-color': '#FFFFFF', 'text-halo-color': '#1F1812', 'text-halo-width': 1.5 } })
        m.addLayer({ id: 'auditoria-pac-etiqueta', type: 'symbol', source: 'auditoria-pac', filter: ['==', '$type', 'Point'], layout: { visibility: 'none', 'text-field': ['get', 'etiqueta'], 'text-font': fuenteTxt, 'text-size': 11, 'text-allow-overlap': true }, paint: { 'text-color': '#FFFFFF', 'text-halo-color': '#1F1812', 'text-halo-width': 1.6 } })
      }
      m.addSource('unidades-pac', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({
        id: 'unidades-pac-puntos',
        type: 'circle',
        source: 'unidades-pac',
        minzoom: 15.2,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 15.2, 2.2, 17, 3.6, 19, 5],
          'circle-color': ['coalesce', ['get', 'color_confianza'], '#6B7275'],
          'circle-stroke-color': '#FFFDF8',
          'circle-stroke-width': 1.1,
          'circle-opacity': ['case', ['get', 'tiene_numero'], 0.9, 0.55],
        },
      })
      m.addLayer({
        id: 'unidades-pac-negocios',
        type: 'circle',
        source: 'unidades-pac',
        filter: ['==', ['get', 'tiene_negocio'], true],
        minzoom: 14.9,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 14.9, 3, 17, 5, 19, 6.8],
          'circle-color': ['case', ['get', 'tiene_negocio_foto'], '#0E7C66', '#C8781C'],
          'circle-stroke-color': '#FFFDF8',
          'circle-stroke-width': 1.4,
          'circle-opacity': 0.94,
        },
      })
      m.addLayer({
        id: 'unidades-pac-activa',
        type: 'circle',
        source: 'unidades-pac',
        filter: ['==', ['get', 'unidad_id'], ''],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 7, 17, 11, 19, 14],
          'circle-color': '#FFB84D',
          'circle-opacity': 0.32,
          'circle-stroke-color': '#C9A45C',
          'circle-stroke-width': 2.5,
        },
      })
      if (m.getStyle().glyphs) {
        const fuenteTxtU = m.getStyle().layers.find((l) => l.layout?.['text-font'])?.layout['text-font'] || ['Noto Sans Regular']
        m.addLayer({
          id: 'unidades-pac-etiquetas',
          type: 'symbol',
          source: 'unidades-pac',
          minzoom: 15.9,
          layout: {
            'text-field': [
              'case',
              ['get', 'tiene_negocio_foto'],
              ['concat', ['get', 'etiqueta_numero'], '\n', ['get', 'etiqueta_negocio']],
              ['get', 'etiqueta_numero'],
            ],
            'text-font': fuenteTxtU,
            'text-size': ['interpolate', ['linear'], ['zoom'], 15.9, 9.5, 17.5, 11.2, 19, 12.5],
            'text-line-height': 1.12,
            'text-offset': [0, -0.85],
            'text-anchor': 'bottom',
            'text-max-width': 11,
            'text-allow-overlap': false,
            'text-padding': 3,
          },
          paint: {
            'text-color': '#1E1A16',
            'text-halo-color': 'rgba(255,253,248,0.95)',
            'text-halo-width': 1.8,
          },
        })
      }
      m.addSource('paradas', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({ id: 'paradas', type: 'circle', source: 'paradas', paint: { 'circle-radius': 5, 'circle-color': '#141010', 'circle-stroke-color': '#C9A45C', 'circle-stroke-width': 2 } })

      // Estaciones e intermedios documentados. Cada cruce se dibuja una sola vez.
      m.addSource('recorrido', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({ id: 'recorrido-linea', type: 'line', source: 'recorrido', filter: ['==', '$type', 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['coalesce', ['get', 'color'], '#FFB84D'], 'line-width': 3, 'line-opacity': 0.55, 'line-dasharray': [1, 1.5] } })
      // El aro invisible es el que recibe el dedo (44 px de objetivo); el círculo pintado es discreto.
      m.addLayer({ id: 'recorrido-toque', type: 'circle', source: 'recorrido', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 16, 'circle-color': '#000000', 'circle-opacity': 0 } })
      m.addLayer({ id: 'recorrido-puntos', type: 'circle', source: 'recorrido', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 2.5, 17, 4.5, 19, 7], 'circle-color': ['coalesce', ['get', 'color'], '#FFB84D'], 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 1, 'circle-opacity': 0.9 } })
      m.addSource('recorrido-activo', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({ id: 'recorrido-activo', type: 'circle', source: 'recorrido-activo', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 4, 18, 11], 'circle-color': '#FFB84D', 'circle-opacity': 0.35, 'circle-stroke-color': '#FFB84D', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 14, 1.5, 18, 3] } })
      // Las estaciones y los puntos de calle se superponen en algunos tramos.
      // Un solo receptor elige el más próximo y conserva el acceso a las fichas.
      // Un toque sobre una dirección no debe abrir también el recinto de debajo.
      const atendidos = new WeakSet()
      const prioridadDePunto = ev => atendidos.has(ev.originalEvent || ev) || puntoCercanoPac(m, ev.point, ['recorrido-puntos'])
      m.on('click', ev => {
        if (monitoActivo.current || edRef.current.modoEdicion || edRef.current.editandoPuntos || etapaRef.current < 3) return
        if (m.queryRenderedFeatures(ev.point, { layers: ['paradas'] }).length) return
        const capasUnidad = ['unidades-pac-etiquetas', 'unidades-pac-negocios', 'unidades-pac-puntos'].filter((id) => m.getLayer?.(id))
        const hitUnidad = capasUnidad.length ? m.queryRenderedFeatures?.(ev.point, { layers: capasUnidad })?.[0] : null
        if (hitUnidad?.properties?.unidad_id) {
          const u = unidadesPacRef.current.find((x) => x.unidad_id === hitUnidad.properties.unidad_id)
          if (u) {
            atendidos.add(ev.originalEvent || ev)
            setPanel(false)
            setLeyendaAbierta(false)
            setUnidadActiva(u)
            return
          }
        }
        const p = puntoCercanoPac(m, ev.point, ['recorrido-puntos'])
        if (!p) return
        if (p.ruta) {
          window.dispatchEvent(new CustomEvent('amalaya:recorrido-abrir', { detail: { ruta: p.ruta, punto: p.id } }))
        } else if (p.edificio) {
          setIdentificarCuadras(p)
        } else {
          window.dispatchEvent(new CustomEvent('amalaya:abrir-pac', { detail: { id: p.id, vista: p.pano ? '360' : 'mapa' } }))
        }
      })
      for (const capaHover of ['unidades-pac-puntos', 'unidades-pac-negocios', 'unidades-pac-etiquetas']) {
        m.on('mouseenter', capaHover, () => { if (!monitoActivo.current) m.getCanvas().style.cursor = 'pointer' })
        m.on('mouseleave', capaHover, () => { m.getCanvas().style.cursor = '' })
      }
      m.on('mouseenter', 'recorrido-toque', () => { m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', 'recorrido-toque', () => { m.getCanvas().style.cursor = '' })

      m.on('click', (ev) => {
        setPanel(false) // chinche #15: tocar el mapa cierra el panel de Capas
        setLeyendaAbierta(false)
        setMasAbierto(false)
        const ed = edRef.current
        if (ed.editandoPuntos && ed.rutaSel && ed.onAgregarPunto) { const [px, py] = geoAPct(geoRef.current, ev.lngLat.lng, ev.lngLat.lat); ed.onAgregarPunto(px, py); return }
        if (!monitoActivo.current) return
        const { lng, lat } = ev.lngLat
        setPunto({ lng: Number(lng.toFixed(6)), lat: Number(lat.toFixed(6)), heading: Math.round(m.getBearing()) })
        setMonito(false)
      })
      m.on('click', 'paradas', (ev) => {
        if (monitoActivo.current) return
        const id = ev.features?.[0]?.properties?.id
        if (id) onRecorrerRef.current?.(id)
      })
      m.on('mouseenter', 'paradas', () => { m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', 'paradas', () => { m.getCanvas().style.cursor = '' })
      m.on('click', 'espacios-3d', (ev) => {
        if (monitoActivo.current || edRef.current.modoEdicion || edRef.current.editandoPuntos || prioridadDePunto(ev)) return
        const id = ev.features?.[0]?.properties?.id
        if (id) onAbrir?.(id)
      })
      m.addLayer({ id: 'espacios-toque', type: 'fill', source: 'espacios', layout: { visibility: 'none' }, paint: { 'fill-color': '#000000', 'fill-opacity': 0 } }, 'rutas-halo')
      m.on('click', 'espacios-toque', ev => {
        if (monitoActivo.current || edRef.current.modoEdicion || edRef.current.editandoPuntos) return
        if (prioridadDePunto(ev) || m.queryRenderedFeatures(ev.point, { layers: ['paradas'] }).length) return
        const id = ev.features?.[0]?.properties?.id
        if (id) onAbrir?.(id)
      })
      m.on('mouseenter', 'espacios-toque', () => { if (!monitoActivo.current) m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', 'espacios-toque', () => { m.getCanvas().style.cursor = '' })
      m.on('mouseenter', 'espacios-3d', () => { m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', 'espacios-3d', () => { m.getCanvas().style.cursor = '' })

      vestir(m, TEMAS[temaRef.current])
      acomodarPines()
      m.on('move', acomodarPines)
      let rafEsc = 0
      const medir = () => {
        cancelAnimationFrame(rafEsc)
        rafEsc = requestAnimationFrame(() => {
          const nueva = escalaDe(m)
          setEscala(prev => prev && nueva && prev.px === nueva.px && prev.etiqueta === nueva.etiqueta ? prev : nueva)
          setRumbo(m.getBearing())
        })
      }
      m.on('move', medir); medir()
      m.on('idle', acomodarPines)
      m.on('moveend', () => {
        if (omitirGuardadoCamaraRef.current) {
          omitirGuardadoCamaraRef.current = false
          clearTimeout(omitirCamaraTimerRef.current)
          return
        }
        if (etapaRef.current < 4) return
        const c = m.getCenter()
        guardarCamara({
          center: [c.lng, c.lat],
          zoom: m.getZoom(),
          pitch: m.getPitch(),
          bearing: m.getBearing(),
        })
      })
      m.setPaintProperty('espacios-3d', 'fill-extrusion-opacity-transition', { duration: 900, delay: 0 })
      m.setPaintProperty('recorrido-puntos', 'circle-opacity-transition', { duration: 600, delay: 0 })
      m.setPaintProperty('recorrido-puntos', 'circle-stroke-opacity-transition', { duration: 600, delay: 0 })
      pinesModelo = ESTUDIOS_MODELO.map((estudio) => {
        const pin = document.createElement('button')
        pin.type = 'button'
        pin.className = 'pin-estudio-3d'
        pin.setAttribute('aria-label', `${estudio.id}: ${estudio.nombre}. Enfocar en el mapa`)
        pin.innerHTML = `<b>${estudio.id.replace('OB-', '')}</b><span>${estudio.id}</span>`
        pin.addEventListener('click', (event) => {
          event.preventDefault(); event.stopPropagation()
          m.easeTo({ center: [estudio.lng, estudio.lat], zoom: 19.45, pitch: 56, bearing: 185, duration: 1050 })
          setInclinado(true)
          window.dispatchEvent(new CustomEvent('amalaya:map-view-changed', { detail: { view: 'modelo' } }))
          window.dispatchEvent(new CustomEvent('amalaya:study-focused', { detail: { id: estudio.id } }))
        })
        pin.addEventListener('pointerdown', event => event.stopPropagation())
        return new maplibregl.Marker({ element: pin, anchor: 'bottom', offset: [0, -4] })
          .setLngLat([estudio.lng, estudio.lat]).addTo(m)
      })
      estudios.current = pinesModelo
      // Misma maqueta y controles: sustituir únicamente la representación 3D.
      actualizarMaqueta()
      setListo(true)
      // Primera visita de conjunto, cámara personal al volver de otra sección.
      if (etapaRef.current >= 4) {
        const cam = camGuardadaRef.current
        if (cam) {
          m.jumpTo({ center: cam.center, zoom: cam.zoom, pitch: cam.pitch, bearing: cam.bearing })
          setInclinado(cam.pitch > 25)
          setCara(((Math.round(cam.bearing / 90) % 4) + 4) % 4)
          return
        }
        if (fachadaInicial) verFachada(m, fachadaInicial, 0)
        else if (cuadraInicial) encuadrarCuadra(m, cuadraInicial, 0, false)
        else if (entrada === 'amalaya') verPropuesta(m, 0)
        else volar(m, 0)
        return
      }
      encuadrarPac(m, { pitch: 0, ...margenesMapa(m) })
      const r = relojesEntrada.current
      r.push(setTimeout(() => setEtapa(1), ENTRADA_MS.lamina))
      r.push(setTimeout(() => { setEtapa(2); trazarRutas(m) }, ENTRADA_MS.rutas))
      r.push(setTimeout(() => setEtapa(3), ENTRADA_MS.puntos))
      r.push(setTimeout(() => { setEtapa(4); if (!enfocadoRef.current) volar(m, ENTRADA_MS.vueloDur) }, ENTRADA_MS.vuelo))
    }
    const arrancar = () => {
      try { ejecutarArranque() } catch (error) {
        clearTimeout(reloj)
        recuperacion.dispose()
        console.error('No se pudo montar el mapa', error)
        setFalla3d('No se pudo completar el montaje. Puedes reintentar el 3D.')
      }
    }
    const contextoPerdido = event => {
      event.preventDefault()
      setFalla3d('El navegador interrumpió el dibujo 3D. Reintenta para recuperarlo.')
    }
    m.getCanvas().addEventListener('webglcontextlost', contextoPerdido)
    m.on('load', arrancar)
    m.on('styledata', arrancar)
    reloj = setTimeout(arrancar, 600)
    mapa.current = m
    // MapLibre no observa cambios de tamaño del panel ni las barras de Safari.
    const ajustar = () => { if (cont.current?.clientWidth && cont.current?.clientHeight) m.resize() }
    const observador = new ResizeObserver(ajustar)
    observador.observe(cont.current)
    window.visualViewport?.addEventListener('resize', ajustar)
    ajustar()
    return () => {
      carga.abort()
      recuperacion.dispose()
      m.off('load', arrancar)
      m.off('styledata', arrancar)
      window.removeEventListener('amalaya:map-view', alCambiarVistaMapa)
      window.removeEventListener('amalaya:focus-coordinate', alEnfocarCoordenada)
      window.removeEventListener('amalaya:recorrido-mode', alCambiarModoRecorrido)
      window.removeEventListener('amalaya:focus-study', alEnfocarModelo)
      m.getCanvas().removeEventListener('webglcontextlost', contextoPerdido)
      observador.disconnect()
      window.visualViewport?.removeEventListener('resize', ajustar)
      pinesModelo.forEach(pin => pin.remove()); estudios.current = []; pinesModelo = []; clearTimeout(reloj)
      relojesEntrada.current.forEach(clearTimeout); cancelAnimationFrame(trazo.current); desmontarLevantamiento?.(); alzadosPac.current = null; m.remove(); mapa.current = null
    }
  }, [falla3d]) // eslint-disable-line react-hooks/exhaustive-deps

  // --- entrada por capas ------------------------------------------
  // Vuelo de dron: la cámara se inclina y gira hacia el 3D.
  function margenesMapa(m) {
    if (controles) return { top: 76, bottom: 44 }
    return { top: m.getContainer().clientWidth < 900 ? 146 : 112, bottom: 125 }
  }
  function verPropuesta(m, duration) {
    setCuadraElegida('')
    setCapas(c => c.modelos ? c : { ...c, modelos: true })
    encuadrarPac(m, { limites: limitesPasajes(calles), pitch: 40, duration, ...margenesMapa(m) })
    setInclinado(true)
    setCara(0)
  }
  function volar(m, duracion) {
    encuadrarPac(m, { duration: duracion, ...margenesMapa(m) })
    setInclinado(true)
    setCara(0)
  }
  // Las rutas se trazan de principio a fin cortando sus coordenadas.
  function trazarRutas(m) {
    const completo = rutasGeoRef.current
    if (!completo) return
    const t0 = performance.now()
    const paso = (ahora) => {
      const f = Math.max(0, Math.min(1, (ahora - t0) / ENTRADA_MS.trazo))
      const parcial = {
        type: 'FeatureCollection',
        features: completo.features.map((ft) => {
          const c = ft.geometry.coordinates
          const pos = (c.length - 1) * f
          const i = Math.floor(pos)
          const resto = pos - i
          const sub = c.slice(0, i + 1)
          if (i < c.length - 1) sub.push([c[i][0] + (c[i + 1][0] - c[i][0]) * resto, c[i][1] + (c[i + 1][1] - c[i][1]) * resto])
          if (sub.length < 2) sub.push(sub[0])
          return { ...ft, geometry: { ...ft.geometry, coordinates: sub } }
        }),
      }
      m.getSource('rutas')?.setData(parcial)
      if (f < 1 && etapaRef.current < 4) trazo.current = requestAnimationFrame(paso)
      else m.getSource('rutas')?.setData(rutasGeoRef.current)
    }
    trazo.current = requestAnimationFrame(paso)
  }
  // Tocar durante la entrada la salta: todo a su estado final.
  function saltarEntrada() {
    const m = mapa.current
    if (etapaRef.current >= 4 || !m) return
    relojesEntrada.current.forEach(clearTimeout)
    relojesEntrada.current = []
    cancelAnimationFrame(trazo.current)
    m.getSource('rutas')?.setData(rutasGeoRef.current || { type: 'FeatureCollection', features: [] })
    m.stop()
    setEtapa(4)
    volar(m, 0)
  }
  // La guía del tablero se consulta bajo demanda en las opciones del mapa.
  useEffect(() => {
    if (controles && controles.panel !== 'buscar') setBusca('')
    if (!controles?.panel) return
    if (listo && etapaRef.current < 4) saltarEntrada()
    setGuia(-1)
    setUnidadActiva(null)
    setMonito(false)
    setIdentificarCuadras(false)
  }, [controles?.panel, listo])
  const guiaAutoMostradaRef = useRef(fueGuiaVistaMemoria())
  useEffect(() => {
    if (!controles && etapa >= 4 && listo && !guiaAutoMostradaRef.current && !leerGuiaVista()) {
      guiaAutoMostradaRef.current = true
      marcarGuiaVista()
      setGuia(0)
    }
  }, [etapa, listo])
  function siguienteGlobo() {
    if (guia >= GUIA.length - 1) { setGuia(-1); marcarGuiaVista() } else setGuia(guia + 1)
  }

  // Al abrir una ficha, el espacio se lleva a la parte visible (el panel tapa la derecha).
  useEffect(() => {
    const m = mapa.current
    if (!m || !listo || !enfocado) return
    const e = espacios.find((x) => x.id === enfocado)
    if (!e) return
    const zonas = zonasDeEspacio(e)
    const centro = zonas.length ? centroDeZonas(zonas) : pctAGeo(geoRef.current, num(e.pos_x, 40) + num(e.ancho, 18) / 2, num(e.pos_y, 40) + num(e.alto, 12) / 2)
    const ancho = m.getContainer().clientWidth
    const derecha = ancho >= 640 ? Math.min(460, ancho * 0.45) : 0
    const abajo = ancho < 640 ? m.getContainer().clientHeight * 0.45 : 0
    const easeSinGuardar = (opts) => {
      marcarOmitirGuardadoCamara()
      m.easeTo(opts)
      if (typeof m.isMoving === 'function' && m.isMoving()) marcarOmitirGuardadoCamara()
    }
    easeSinGuardar({ center: centro, padding: { top: 40, left: 40, right: derecha, bottom: abajo }, duration: 700 })
    return () => { if (mapa.current === m) easeSinGuardar({ padding: { top: 0, left: 0, right: 0, bottom: 0 }, duration: 500 }) }
  }, [enfocado, listo]) // eslint-disable-line react-hooks/exhaustive-deps

  // --- datos → capas ----------------------------------------------
  useEffect(() => {
    const m = mapa.current
    if (!m || !listo) return
    m.getSource('espacios')?.setData(geojsonEspacios(espacios, datos?.Factores, geo))
    rutasGeoRef.current = geojsonRutas(rutas, geo)
    // Durante la entrada el trazo manda; antes de él las rutas no se ven.
    if (etapaRef.current !== 2) m.getSource('rutas')?.setData(rutasGeoRef.current)
    m.getSource('paradas')?.setData(geojsonParadas(paradas, geo))
    m.getSource('calco')?.setCoordinates(geo)

    // Pines con nombre (marcadores DOM, tocables)
    marcadores.current.forEach((mk) => mk.remove())
    marcadores.current = espacios.map((e) => {
      const x = num(e.pos_x, 40) + Math.max(num(e.ancho, 18), 3) / 2
      const y = num(e.pos_y, 40) + Math.max(num(e.alto, 12), 3) / 2
      const zonasE = zonasDeEspacio(e)
      const fijo = zonasE.length > 0 // ubicado por la lámina: no se arrastra
      const lugar = fijo ? centroDeZonas(zonasE) : pctAGeo(geo, x, y)
      const el = document.createElement('button')
      const tipo = NOMBRE_TIPO[String(e.tipo).toLowerCase()] || ''
      const esPropuesta = esEstadoPropuesta(e.estado_desarrollo)
      const metaEstado = estadoMetaDe(e.estado_desarrollo)
      el.className = `pin3d${esPropuesta ? ' pin3d-propuesta' : ''}${String(e.id) === String(enfocado || '') ? ' pin3d-seleccionado' : ''}`
      el.dataset.espacioId = String(e.id)
      if (/foro musical amalaya/i.test(e.nombre)) el.dataset.hito = 'foro'
      el.style.setProperty('--c', COLOR_TIPO[claveTipo(e.tipo)] || COLOR_TIPO.otro)
      el.innerHTML = `<span class="pin3d-estado-icono" aria-hidden="true">${escapar(metaEstado.simbolo)}</span><span class="pin3d-nombre">${escapar(e.nombre || '')}</span>${tipo ? `<span class="pin3d-tipo">${escapar(tipo)}</span>` : ''}${rayitasHtml(e.estado_desarrollo)}`
      el.addEventListener('click', (ev) => { ev.stopPropagation(); if (!edicion.modoEdicion) onAbrir?.(e.id) })
      if (edicion.modoEdicion && !fijo) el.classList.add('pin3d-editable')
      el.title = fijo ? (e.nombre || '') + ' · Ubicado según la lámina «Zona Núcleo» (hipótesis por validar)' : (e.nombre || '')
      const mk = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -6], draggable: !!edicion.modoEdicion && !fijo }).setLngLat(lugar).addTo(m)
      if (edicion.modoEdicion && !fijo) {
        // «dragend» de MapLibre no siempre llega con un botón como marcador;
        // al soltar se lee la posición y solo se propone si de verdad cambió.
        let ultimo = mk.getLngLat()
        const soltar = () => {
          const ll = mk.getLngLat()
          if (ll.lng === ultimo.lng && ll.lat === ultimo.lat) return
          ultimo = ll
          const [px, py] = geoAPct(geo, ll.lng, ll.lat)
          edicion.onMoverEspacio?.(e.id, px, py)
        }
        mk.on('dragend', soltar)
        el.addEventListener('pointerup', () => setTimeout(soltar, 0))
      }
      return mk
    })
    acomodarPines()
  }, [listo, espacios, rutas, paradas, datos?.Factores, geo, onAbrir, edicion.modoEdicion])

  // --- el monito en el mapa ----------------------------------------
  useEffect(() => {
    const m = mapa.current
    monitoRef.current?.remove(); monitoRef.current = null
    if (!m || !listo || !punto) return
    const el = document.createElement('div')
    el.className = 'monito3d'
    el.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2.5"></circle><path d="M12 7v6l-3 7"></path><path d="M12 13l3 7"></path><path d="M7 10l5-2 5 2"></path></svg>'
    const mk = new maplibregl.Marker({ element: el, anchor: 'bottom', draggable: true }).setLngLat([punto.lng, punto.lat]).addTo(m)
    mk.on('dragend', () => { const { lng, lat } = mk.getLngLat(); setPunto((p) => ({ ...p, lng: Number(lng.toFixed(6)), lat: Number(lat.toFixed(6)) })) })
    monitoRef.current = mk
    return () => { mk.remove() }
  }, [listo, punto?.lng, punto?.lat]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = mapa.current
    if (!m) return
    m.getCanvas().style.cursor = (monito || edicion.editandoPuntos) ? 'crosshair' : ''
  }, [monito, edicion.editandoPuntos])

  async function guardarParada(rutaId, nombre) {
    const [px, py] = geoAPct(geo, punto.lng, punto.lat)
    const enRuta = paradas.filter((p) => String(p.ruta_id) === String(rutaId))
    const fila = await crearFila('Paradas', {
      ruta_id: rutaId, nombre, foto_actual_id: '', foto_vision_id: '', elementos: '[]',
      notas: `Street View: ${urlStreetView(punto)}`, orden: String(enRuta.length + 1), pos_x: String(px), pos_y: String(py),
    })
    setPunto(null)
    onRecorrer?.(fila.id)
  }

  // --- la Chinche sobre el mapa: qué había bajo el toque y su foto --------
  useEffect(() => registrarContextoChinche(({ el, x, y }) => {
    const m = mapa.current
    if (!m || el !== m.getCanvas()) return null
    const caja = el.getBoundingClientRect()
    const pt = [x - caja.left, y - caja.top]
    const { lng, lat } = m.unproject(pt)
    const capasToque = ['recorrido-toque', 'paradas', 'espacios-toque', 'espacios-3d'].filter((id) => m.getLayer(id))
    const vistos = m.queryRenderedFeatures(pt, { layers: capasToque })
    const de = (...capas) => vistos.find((f) => capas.includes(f.layer.id))?.properties
    const escala = el.width / (caja.width || 1)
    m.redraw() // un lienzo WebGL solo conserva sus píxeles en el cuadro en que se pinta
    return {
      ...describirToqueMapa({
        vista: m.getPitch() > 25 ? '3D' : 'Planta', lat, lng, zoom: m.getZoom(), rumbo: m.getBearing(),
        espacio: de('espacios-toque', 'espacios-3d'), parada: de('paradas'), punto: de('recorrido-toque'),
      }),
      foto: { canvas: el, x: pt[0] * escala, y: pt[1] * escala },
    }
  }), [])

  // --- el punto elegido del recorrido se marca entre los círculos del mapa ---
  const puntoRecorrido = useRef(null)
  useEffect(() => {
    const marcar = () => {
      const p = puntoRecorrido.current
      mapa.current?.getSource('recorrido-activo')?.setData({ type: 'FeatureCollection', features: p ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } }] : [] })
    }
    const alElegir = (ev) => {
      const { lat, lng } = ev.detail || {}
      puntoRecorrido.current = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
      marcar()
    }
    marcar() // el recorrido pudo elegir su punto antes de que el mapa cargara
    window.addEventListener('amalaya:recorrido-punto', alElegir)
    return () => window.removeEventListener('amalaya:recorrido-punto', alElegir)
  }, [listo])

  const auditoriaCargada = useRef(false)
  useEffect(() => {
    const m = mapa.current
    if (!m || !listo || !capas.auditoriaPac || auditoriaCargada.current) return
    auditoriaCargada.current = true
    fetch(`${BASE}levantamiento/cuadras.json`).then((r) => r.json()).then((d) => {
      const features = []
      for (const b of d.blocks || []) {
        const anillos = (b.mapRings || []).map((ring) => {
          const pts = ring.map((pt) => pixelToGeo(pt, referenciaSuelo))
          if (pts.length && (pts[0][0] !== pts[pts.length - 1][0] || pts[0][1] !== pts[pts.length - 1][1])) pts.push(pts[0])
          return pts
        }).filter((r) => r.length >= 4)
        if (!anillos.length) continue
        const { estado, pctNucleo, pctPac } = clasificarCuadraEnPac(anillos)
        const etiqueta = `#${String(b.displayNumber).padStart(2, '0')} ${b.id}`
        features.push({
          type: 'Feature',
          properties: { id: b.id, etiqueta, estado, pctNucleo, pctPac },
          geometry: anillos.length === 1 ? { type: 'Polygon', coordinates: anillos } : { type: 'MultiPolygon', coordinates: anillos.map((a) => [a]) },
        })
        if (Array.isArray(b.mapLabel) && b.mapLabel.length === 2) {
          features.push({
            type: 'Feature',
            properties: { id: b.id, etiqueta, estado },
            geometry: { type: 'Point', coordinates: pixelToGeo(b.mapLabel, referenciaSuelo) },
          })
        }
      }
      m.getSource('auditoria-pac')?.setData({ type: 'FeatureCollection', features })
    }).catch(() => { auditoriaCargada.current = false })
  }, [listo, capas.auditoriaPac])

  const catalogoCargado = useRef(false)
  useEffect(() => {
    const m = mapa.current
    if (!m || !listo || !capas.catalogoPac || catalogoCargado.current) return
    catalogoCargado.current = true
    fetch(`${BASE}expansion-pac/manzanas-inegi-pac.geojson`).then((r) => r.json()).then((d) => {
      const features = [...(d?.features || [])]
      for (const f of d?.features || []) {
        const p = f.properties || {}
        if (Number.isFinite(p.cx) && Number.isFinite(p.cy)) {
          const olaNom = p.ola === 'ola_a' ? 'A' : p.ola === 'ola_b' ? 'B' : 'C'
          features.push({
            type: 'Feature',
            properties: { id: p.id, ola: p.ola, etiqueta: `${p.id} · ${olaNom}` },
            geometry: { type: 'Point', coordinates: [p.cx, p.cy] },
          })
        }
      }
      m.getSource('catalogo-pac')?.setData({ type: 'FeatureCollection', features })
    }).catch(() => { catalogoCargado.current = false })
  }, [listo, capas.catalogoPac])

  // Las capas de consulta se incorporan a este mapa solo cuando se usan.
  // El mismo AbortController del mapa cubre una carga en curso al salir.
  const inventarioActivo = verEdificios || capas.recorrido
  useEffect(() => {
    const m = mapa.current, carga = cargaMapa.current
    if (!m || !listo || !inventarioActivo || !carga || m.getSource('pac-inventario')) return
    montarConjuntoPac({ map: m, base: BASE, signal: carga.signal, antesDe: 'recorrido-puntos' })
        .then(indice => {
          if (carga.signal.aborted) return
          setIndicePac({ edificios: indice.edificios.length, fotos: indice.sitios.filter(p => p.pano).length })
        })
        .catch(() => { if (!carga.signal.aborted) setIndicePac({ error: true }) })
  }, [listo, inventarioActivo])
  const redMontada = useRef(null)
  useEffect(() => {
    const m = mapa.current, carga = cargaMapa.current
    if (!m || !listo || !capas.recorrido || !carga || redMontada.current === m) return
    redMontada.current = m
    cargarRed(BASE, carga.signal).then((d) => {
        const feats = []
        const marcados = new Set()
        for (const R of d.rutas || []) {
          const pts = R.puntos || []
          feats.push({ type: 'Feature', properties: { ruta: R.id, color: R.color }, geometry: { type: 'LineString', coordinates: pts.map((q) => [q.lng, q.lat]) } })
          for (const q of pts) {
            if (marcados.has(q.id)) continue
            marcados.add(q.id)
            feats.push({ type: 'Feature', properties: { id: q.id, ruta: R.id, color: R.color, nombre: q.nombre, orden: q.orden }, geometry: { type: 'Point', coordinates: [q.lng, q.lat] } })
          }
        }
        m.getSource('recorrido')?.setData({ type: 'FeatureCollection', features: feats })
      }).catch(() => { if (!carga.signal.aborted) redMontada.current = null })
  }, [listo, capas.recorrido])

  // Conservar las referencias territoriales, atenuadas sobre la propuesta.
  useEffect(() => {
    const m = mapa.current
    if (!listo || !m || !controles) return
    const factor = escenario === 'amalaya' ? .30 : 1
    for (const [id, opacidad] of [['pac-halo',.62],['pac-linea',.96],['nucleo-halo',.8],['nucleo-linea',.95]]) {
      if (m.getLayer(id)) m.setPaintProperty(id, 'line-opacity', opacidad * factor)
    }
  }, [listo, escenario])

  // --- visibilidad de capas ---------------------------------------
  useEffect(() => {
    const m = mapa.current
    if (!m || !listo) return
    const vis = (id, on) => {
      if (!m.getLayer(id)) return
      const estado = on ? 'visible' : 'none'
      if (m.getLayoutProperty?.(id, 'visibility') !== estado) m.setLayoutProperty(id, 'visibility', estado)
    }
    // La entrada por capas va encendiendo lo que el usuario tiene prendido.
    vis('pac-relleno', capas.pac); vis('pac-halo', capas.pac); vis('pac-linea', capas.pac)
    vis('nucleo-relleno', capas.nucleo); vis('nucleo-halo', capas.nucleo); vis('nucleo-linea', capas.nucleo)
    vis('expansion-pac-plazas', capas.expansionPac && etapa >= 1)
    // Los prismas de MapLibre sirven de respaldo mientras carga la geometría.
    // Dibujarlos al mismo tiempo taparía los vanos retranqueados.
    const conAlzados = (entornoListo || modelosListos) && capas.modelos && !!alzadosPac.current
    alzadosPac.current?.(capas.expansionPac && etapa >= 1)
    vis('expansion-pac-3d', capas.expansionPac && etapa >= 1 && !conAlzados)
    vis('expansion-pac-borde', capas.expansionPac && etapa >= 1 && !conAlzados)
    vis('expansion-pac-hitos', capas.expansionPac && etapa >= 1)
    vis('catalogo-pac-relleno', capas.catalogoPac); vis('catalogo-pac-borde', capas.catalogoPac); vis('catalogo-pac-etiqueta', capas.catalogoPac)
    vis('auditoria-pac-relleno', capas.auditoriaPac); vis('auditoria-pac-borde', capas.auditoriaPac); vis('auditoria-pac-etiqueta', capas.auditoriaPac)
    vis('satelite', capas.satelite && !respaldoMapa)
    vis('suelo-respaldo', respaldoMapa)
    vis('amalaya-levantamiento', capas.modelos && etapa >= 1)
    vis('pac-edificios', verEdificios && (Boolean(controles) || capas.modelos) && etapa >= 1)
    vis('pac-sitios', capas.recorrido && etapa >= 3)
    vis('ciudad-3d', capas.ciudad && etapa >= 1); vis('ciudad-borde', capas.ciudad && etapa >= 1)
    vis('espacios-3d', capas.espacios && !modelosListos); vis('espacios-toque', capas.espacios && modelosListos && etapa >= 1); vis('espacios-borde', capas.espacios && etapa >= 1)
    vis('espacios-borde-propuesta', capas.espacios && etapa >= 1)
    vis('espacios-seleccion-halo', capas.espacios && etapa >= 1 && Boolean(enfocado))
    vis('espacios-seleccion-doble', capas.espacios && etapa >= 1 && Boolean(enfocado))
    if (m.getLayer('espacios-3d')) m.setPaintProperty('espacios-3d', 'fill-extrusion-opacity', etapa >= 1 ? TEMAS[tema].espacioOp : 0)
    const verRutas = capas.rutas || edicion.enRutas || edicion.editandoPuntos
    vis('rutas', verRutas && etapa >= 2); vis('rutas-halo', verRutas && etapa >= 2); vis('paradas', verRutas && etapa >= 3)
    vis('recorrido-puntos', capas.recorrido); vis('recorrido-linea', capas.recorrido && etapa >= 3); vis('recorrido-toque', capas.recorrido && etapa >= 3); vis('recorrido-activo', capas.recorrido && etapa >= 3)
    if (m.getLayer('recorrido-puntos')) {
      m.setPaintProperty('recorrido-puntos', 'circle-opacity', etapa >= 3 ? 0.9 : 0)
      m.setPaintProperty('recorrido-puntos', 'circle-stroke-opacity', etapa >= 3 ? 1 : 0)
    }
    vis('calco', capas.calco || calibrando)
    vis('unidades-pac-puntos', verDirecciones && etapa >= 2)
    vis('unidades-pac-etiquetas', (verDirecciones || verNegocios) && etapa >= 2)
    if (m.getLayer('unidades-pac-etiquetas') && (verDirecciones || verNegocios)) {
      const numero = ['get', 'etiqueta_numero']
      const negocio = ['get', 'etiqueta_negocio']
      const ambos = ['case', ['get', 'tiene_negocio_foto'], ['concat', numero, '\n', negocio], numero]
      m.setLayoutProperty('unidades-pac-etiquetas', 'text-field',
        verDirecciones ? (verNegocios ? ambos : numero) : ['case', ['get','tiene_negocio_foto'], negocio, ''])
    }
    vis('unidades-pac-negocios', verNegocios && etapa >= 2)
    vis('unidades-pac-activa', Boolean(unidadActiva))
    const filtro = tiposOcultos.length ? ['!', ['in', ['get', 'tipo'], ['literal', tiposOcultos]]] : null
    const filtroDef = filtro ? ['all', FILTRO_ESTADO_DEFINIDO, filtro] : FILTRO_ESTADO_DEFINIDO
    const filtroProp = filtro ? ['all', FILTRO_ESTADO_PROPUESTA, filtro] : FILTRO_ESTADO_PROPUESTA
    const filtroSel = ['==', ['get', 'id'], enfocado || '']
    if (m.getLayer('espacios-3d')) m.setFilter('espacios-3d', filtro)
    if (m.getLayer('espacios-borde')) m.setFilter('espacios-borde', filtroDef)
    if (m.getLayer('espacios-borde-propuesta')) m.setFilter('espacios-borde-propuesta', filtroProp)
    if (m.getLayer('espacios-seleccion-halo')) m.setFilter('espacios-seleccion-halo', filtroSel)
    if (m.getLayer('espacios-seleccion-doble')) m.setFilter('espacios-seleccion-doble', filtroSel)
    if (m.getLayer('espacios-toque')) m.setFilter('espacios-toque', filtro)
    marcadores.current.forEach((mk, i) => {
      const oculto = tiposOcultos.includes(claveTipo(espacios[i]?.tipo))
      const el = mk.getElement()
      el.style.display = (edicion.modoEdicion || (capas.espacios && !oculto)) && etapa >= 4 ? '' : 'none'
      el.classList.toggle('pin3d-seleccionado', Boolean(enfocado) && el.dataset.espacioId === String(enfocado))
    })
    if (m.getLayer('calco')) m.setPaintProperty('calco', 'raster-opacity', calibrando ? 0.7 : opacidadCalco)
  }, [listo, capas, opacidadCalco, calibrando, etapa, tema, espacios, tiposOcultos, modelosListos, entornoListo, respaldoMapa, enfocado, verDirecciones, verNegocios, verEdificios, unidadActiva, edicion.modoEdicion, edicion.editandoPuntos, edicion.enRutas])
  useEffect(() => {
    if (!controles || !listo) return
    mostrarNombres.current = rotulos && !controles.panel && !edicion.enRutas && !unidadActiva && !monito && !enfocado
    acomodarPines()
  }, [listo, rotulos, controles?.panel, enfocado, edicion.modoEdicion, edicion.editandoPuntos, edicion.enRutas,
    unidadActiva, monito, punto, calibrando, identificarCuadras, etapa, capas, espacios, tiposOcultos])

  useEffect(() => {
    const m = mapa.current
    if (!m || !listo || !unidadesPac.length || typeof unidadesAGeoJSON !== 'function') return
    try { m.getSource('unidades-pac')?.setData(unidadesAGeoJSON(unidadesPac)) } catch { /* fuente no lista */ }
  }, [listo, unidadesPac])

  useEffect(() => {
    const m = mapa.current
    if (!m || !listo || !m.getLayer?.('unidades-pac-activa')) return
    try { m.setFilter('unidades-pac-activa', ['==', ['get', 'unidad_id'], unidadActiva?.unidad_id || '']) } catch { /* capa no lista */ }
  }, [listo, unidadActiva])

  useEffect(() => {
    if (!listo || !unidadesPac.length) return undefined
    const enfocarUnidad = (detalle) => {
      const uid = typeof detalle === 'string' ? detalle : (detalle?.unidad_id || detalle?.unidad_key || '')
      if (!uid) return
      const u = unidadesPac.find((x) => x.unidad_id === uid || x.unidad_key === uid) || (typeof resolverUnidadPorModeloId === 'function' ? resolverUnidadPorModeloId(unidadesPac, uid) : null)
      if (!u) return
      if (!controles) {
        setVerDirecciones(true)
        if (u.negocios?.length) setVerNegocios(true)
      }
      setPanel(false)
      setLeyendaAbierta(false)
      setUnidadActiva(u)
      mapa.current?.flyTo({ center: [u.lng, u.lat], zoom: 18.2, pitch: 45, duration: reducido ? 0 : 800 })
      if (window.__amalayaUnidadPendiente) window.__amalayaUnidadPendiente = null
    }
    if (unidadPedida) {
      enfocarUnidad(unidadPedida)
      pedirUnidad(null)
    }
  }, [listo, unidadesPac, reducido, unidadPedida])

  // --- inclinación -------------------------------------------------
  // Una sola maqueta, cuatro caras: el mapa gira 90° por clic y se mira en
  // isométrica; «Planta» lo pone de arriba. Los volúmenes muestran sus 4 lados.
  const [cara, setCara] = useState(0) // 0 N · 1 E · 2 S · 3 O
  function girar(delta) {
    const m = mapa.current
    if (!m) return
    const c = (cara + delta + 4) % 4
    setCara(c); setInclinado(true)
    controles?.cerrar()
    window.dispatchEvent(new CustomEvent('amalaya:map-view-changed', { detail: { view: 'modelo' } }))
    m.easeTo({ bearing: c * 90, pitch: 58, duration: 700, easing: (t) => 1 - Math.pow(1 - t, 3) })
  }
  function alternarInclinacion() {
    const m = mapa.current
    if (!m) return
    const a = !inclinado
    setInclinado(a)
    window.dispatchEvent(new CustomEvent('amalaya:map-view-changed', { detail: { view: a ? 'modelo' : 'planta' } }))
    m.easeTo({ pitch: a ? 58 : 0, bearing: a ? cara * 90 : 0, duration: 800 })
  }
  // La mira acerca el núcleo. Encuadrar PAC repone las capas de visita y el PAC completo.
  function centrar() {
    const m = mapa.current
    if (!m) return
    setCuadraElegida('')
    const bearing = inclinado ? cara * 90 : 0
    const lateral = Math.min(ENCUADRE.left, m.getContainer().clientWidth * .09)
    const cam = m.cameraForBounds(bboxDe(geo), { padding: { ...ENCUADRE, left: lateral, right: lateral }, bearing }) || {}
    m.easeTo({ center: cam.center || centroGeo(geo), zoom: cam.zoom ?? 16.4, pitch: inclinado ? 58 : 0, bearing, duration: reducido ? 0 : 800 })
  }
  function verFachada(m, vista, duracion) {
    if (!m) return
    const { center, zoom, bearing } = vista
    setCuadraElegida('')
    setFrenteComparado(vista)
    if (controles) controles.cerrar()
    const ancho = m.getContainer().clientWidth
    setCapas(c => ({ ...c, modelos: true, expansionPac: true }))
    setLeyendaAbierta(false)
    setInclinado(true)
    setCara((Math.round(bearing / 90) + 4) % 4)
    m.easeTo({ center, zoom: zoom + Math.min(0, Math.log2(ancho / 700)), bearing, pitch: 56, duration: duracion })
  }
  function verCuadra(id) {
    const m = mapa.current
    if (!m || !listo || etapa < 4) return
    setCuadraElegida(id)
    setFrenteComparado(null)
    const conservarLeyenda = Boolean(id) && m.getContainer().clientWidth >= 1100
    if (!conservarLeyenda) {
      setLeyendaAbierta(false)
      controles?.cerrar()
    }
    const duracion = reducido ? 0 : 550
    if (id) {
      setInclinado(true)
      setCara(0)
      encuadrarCuadra(m, id, duracion, conservarLeyenda)
    } else volar(m, duracion)
    window.dispatchEvent(new CustomEvent('amalaya:map-view-changed', { detail: { view: 'modelo' } }))
  }
  function avanzarCuadra(paso) {
    const n = IDS_CUADRAS.length
    const i = cuadraElegida ? IDS_CUADRAS.indexOf(cuadraElegida) : (paso > 0 ? -1 : 0)
    verCuadra(IDS_CUADRAS[(i + paso + n) % n])
  }
  function verPacCompleto() {
    setCuadraElegida('')
    setFrenteComparado(null)
    const m = mapa.current
    if (!m) return
    if (etapa < 4) saltarEntrada()
    setCapas(c => ({ ...c, modelos: true, recorrido: controles ? c.recorrido : true, pac: true, expansionPac: true }))
    setCara(0)
    setPanel(false)
    setLeyendaAbierta(false)
    setMasAbierto(false)
    encuadrarPac(m, { pitch: inclinado ? 38 : 0, duration: reducido ? 0 : 650, ...margenesMapa(m) })
  }
  const centrarRef = useRef(centrar)
  centrarRef.current = centrar
  const habiaVisor = useRef(false)
  useEffect(() => {
    const hay = !!punto
    if (habiaVisor.current && !hay) centrarRef.current()
    habiaVisor.current = hay
  }, [punto])

  // --- calibración del plano (solo admin) ---------------------------
  useEffect(() => {
    const m = mapa.current
    esquinas.current.forEach((mk) => mk.remove())
    esquinas.current = []
    if (!m || !listo || !calibrando) return
    const actual = (geoTemp || geoSheet).map((p) => [...p])
    esquinas.current = actual.map((p, i) => {
      const el = document.createElement('div')
      el.className = 'esquina3d'
      el.textContent = ['1', '2', '3', '4'][i]
      const mk = new maplibregl.Marker({ element: el, draggable: true }).setLngLat(p).addTo(m)
      mk.on('drag', () => {
        const { lng, lat } = mk.getLngLat()
        actual[i] = [Number(lng.toFixed(6)), Number(lat.toFixed(6))]
        m.getSource('calco')?.setCoordinates(actual)
      })
      mk.on('dragend', () => setGeoTemp(actual.map((q) => [...q])))
      return mk
    })
    return () => { esquinas.current.forEach((mk) => mk.remove()); esquinas.current = [] }
  }, [listo, calibrando]) // eslint-disable-line react-hooks/exhaustive-deps

  async function guardarCalibracion() {
    const valor = JSON.stringify(geoTemp || geoSheet)
    const existe = (datos?.Config || []).some((c) => String(c.clave) === 'mapa_geo')
    if (existe) editarFila('Config', 'mapa_geo', { valor })
    else await crearFila('Config', { clave: 'mapa_geo', valor, notas: 'esquinas del plano [TL,TR,BR,BL] en [lng,lat] — se ajusta con "Calibrar plano"' })
    setCalibrando(false)
    setGeoTemp(null)
  }

  const ancla = identificarCuadras.edificio ? identificarCuadras : null
  const unidadDeAncla = ancla && typeof resolverUnidadPorModeloId === 'function' ? resolverUnidadPorModeloId(unidadesPac, ancla.edificio) : null
  const visorEdificio = ancla?.fachada
    ? `${BASE}recorrido/comparar.html?grupo=edificios&id=${encodeURIComponent(ancla.id)}&vista=modelo&version=calle`
    : `${BASE}modelo-completo.html?embed=1&vista=volumen&host=1&identificar=1${ancla ? '&' + new URLSearchParams({ cuadra: ancla.cuadra, edificio: ancla.edificio }) : ''}`

  const falloMundo = errorModelo && capas.modelos
  const avisoPropuesta = escenario === 'amalaya' && !falloMundo && estadoPropuesta !== 'lista'
  const falloExpansion = expansionIncompleta && capas.expansionPac
  const datosMapa = [capas.recorrido, capas.rutas, verEdificios, verDirecciones, verNegocios]
  const nivelDatos = !datosMapa.some(Boolean) ? 'esencial' : datosMapa.every(Boolean) ? 'completo' : 'personalizado'
  function cambiarDetalle(activo) {
    // Solo cambian las anotaciones. Se conservan cámara, tema, escenario,
    // satélite, capas de arquitectura y el punto elegido.
    setCapas(c => ({ ...c, recorrido: activo, rutas: activo }))
    setVerEdificios(activo)
    setVerDirecciones(activo)
    setVerNegocios(activo)
  }
  const interruptorExtra = (titulo, activo, cambiar) => (
    <button type="button" role="switch" aria-checked={activo} className="fila-capa" onClick={() => cambiar(v => !v)}>
      <span className="sw" data-on={activo}><i /></span>
      <span className="txt">{titulo}</span>
    </button>
  )
  const interruptorCapa = ([k, titulo]) => (
    <button key={k} type="button" role="switch" aria-checked={!!capas[k]} className="fila-capa" onClick={() => {
      if (k === 'modelos' && capas.modelos) setEscenario('actual')
      setCapas({ ...capas, [k]: !capas[k] })
    }}>
      <span className="sw" data-on={!!capas[k]}><i /></span>
      <span className="txt">{controles ? nombresCortos[k] || titulo : titulo}</span>
    </button>
  )
  const notas = panel && (
    <>
      {capas.catalogoPac && (
        <p className="panel-nota">
          Verde: Ola A Norte · Azul: Ola B Oriente · Violeta: Ola C Poniente.
        </p>
      )}
      {capas.auditoriaPac && (
        <p className="panel-nota">
          Verde: Núcleo · Azul: PAC · Ámbar: borde · Rojo: contexto. Sólo interior PAC: {TOTALES_PAC.enPac} de {TOTALES_PAC.totalEdificios} edificios ({TOTALES_PAC.enNucleo} Núcleo · {TOTALES_PAC.enPacFueraNucleo} PAC) · {TOTALES_PAC.fueraPac} contexto urbano.
        </p>
      )}
      {capas.calco && (
        <div className="px-1 pt-1">
          <label className="panel-nota" htmlFor="op-calco">Transparencia del calco · {Math.round((1 - opacidadCalco) * 100)}%</label>
          <input id="op-calco" type="range" min="0.1" max="1" step="0.05" value={opacidadCalco} onChange={(e) => setOpacidadCalco(parseFloat(e.target.value))} className="w-full accent-[#C9A45C]" aria-label="Opacidad del calco" />
        </div>
      )}
    </>
  )
  const norte = (
    <button
      type="button"
      className="cartela-norte"
      title="Norte · toca para orientar el plano al norte"
      aria-label="Orientar al norte"
      onClick={() => { setCara(0); mapa.current?.easeTo({ bearing: 0, duration: reducido ? 0 : 600 }) }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" style={{ transform: `rotate(${-rumbo}deg)` }} aria-hidden="true">
        <path d="M12 2 L17 20 L12 16 L7 20 Z" fill="currentColor" />
        <text x="12" y="13.5" textAnchor="middle" fontSize="6" fontWeight="700" fill="var(--cartela-fondo, #141010)">N</text>
      </svg>
    </button>
  )
  const opcionesCamara = (
    <>
      <div className="grupo-ctrl">
        <button onClick={() => girar(-1)} title="Girar a la izquierda" aria-label="Girar a la izquierda">↺</button>
        <span className="cara">{['Norte', 'Este', 'Sur', 'Oeste'][cara]}</span>
        <button onClick={() => girar(1)} title="Girar a la derecha" aria-label="Girar a la derecha">↻</button>
      </div>
      <div className="grupo-ctrl">
        <button type="button" className="btn-pac" onClick={verPacCompleto} title="Encuadrar todo el PAC Amalaya (36.6 ha)" aria-label="Encuadrar todo el PAC Amalaya">Encuadrar PAC</button>
        <button onClick={() => { centrar(); controles?.cerrar() }} title="Acercar al núcleo" aria-label="Acercar al núcleo"><Crosshair size={14} /></button>
      </div>
    </>
  )
  const cartelaPlano = (!controles || panel) && (
    <div className={`${controles ? "" : "absolute left-4 bottom-12 z-10 "}cartela-mapa ${cartelaAbierta ? '' : 'plegada'}`} aria-label="Cartela del plano">
      <button type="button" className="cartela-cab" aria-expanded={cartelaAbierta} onClick={() => { setCartelaAbierta(!cartelaAbierta); try { localStorage.setItem('amalaya_cartela', cartelaAbierta ? '0' : '1') } catch { /* sin almacenamiento */ } }}>
        <span className="cartela-tit">Amalaya <span className="cartela-flecha">{cartelaAbierta ? '▾' : '▸'}</span></span>
        {cartelaAbierta && <span className="cartela-sub">Polígono de actuación concertada · Hermosillo</span>}
      </button>
      {cartelaAbierta && <>
      <div className="cartela-cifras">
        <span><b>{Math.round(cartela.ancho)} × {Math.round(cartela.fondo)} m</b>plano</span>
        <span><b>{cartela.ha.toLocaleString('es-MX', { maximumFractionDigits: 1 })} ha</b>superficie</span>
        <span><b>{cartela.n}</b>espacios</span>
        {cartela.m2c > 0 && <span><b>{Math.round(cartela.m2c).toLocaleString('es-MX')} m²</b>construidos</span>}
      </div>
      <p className="mt-1.5 text-[10px] leading-snug" data-ux="aviso-calibracion-cartela">
        Escala de referencia cartográfica · medición CAD/KML pendiente de calibración
      </p>
      <div className="cartela-avance" title="Las rayitas sobre cada volumen: cuántas etapas lleva ese espacio">
        <span className="avance5 cartela-muestra" data-nivel="3"><i className="lleno" /><i className="lleno" /><i className="lleno" /><i /><i /></span>
        <span className="cartela-etapas">
          {ETAPAS_DESARROLLO.map((k, i) => (
            <span key={k} className={cartela.conteo[k] ? '' : 'cero'}>{i + 1} {NOMBRE_ETAPA[k]} <b>{cartela.conteo[k]}</b></span>
          ))}
          {cartela.conteo.por_confirmar > 0 && <span>Por confirmar <b>{cartela.conteo.por_confirmar}</b></span>}
        </span>
      </div>
      </>}
      <div className="cartela-ley" aria-label="Leyenda: toca un tipo para prenderlo o apagarlo">
        {TIPOS.filter((t) => conteoTipos[t.clave]).map((t) => (
          <button
            key={t.clave}
            type="button"
            className={`ley-tipo ${tiposOcultos.includes(t.clave) ? 'apagado' : ''}`}
            aria-pressed={!tiposOcultos.includes(t.clave)}
            title={tiposOcultos.includes(t.clave) ? 'Mostrar' : 'Ocultar'}
            onClick={() => setTiposOcultos((o) => (o.includes(t.clave) ? o.filter((x) => x !== t.clave) : [...o, t.clave]))}
          >
            <i style={{ background: t.color }} />{t.nombre} <b>{conteoTipos[t.clave]}</b>
          </button>
        ))}
        <span><i className="linea" />ruta</span>
        <button
          type="button"
          className={`ley-tipo ${capas.pac ? '' : 'apagado'}`}
          aria-pressed={!!capas.pac}
          title={capas.pac ? 'Ocultar contorno PAC Amalaya' : 'Mostrar contorno PAC Amalaya'}
          onClick={() => setCapas({ ...capas, pac: !capas.pac })}
        >
          <i className="linea-pac" />PAC (36.6 ha)
        </button>
        <button
          type="button"
          className={`ley-tipo ${capas.nucleo ? '' : 'apagado'}`}
          aria-pressed={!!capas.nucleo}
          title={capas.nucleo ? 'Ocultar Zona Núcleo' : 'Mostrar Zona Núcleo'}
          onClick={() => setCapas({ ...capas, nucleo: !capas.nucleo })}
        >
          <i className="linea-nucleo" />Núcleo (6.45 ha)
        </button>
      </div>
      <div className="cartela-pie">
        {escala && (
          <span className="cartela-escala" aria-label={`Escala ${escala.etiqueta}`} title="Escala de referencia cartográfica · medición CAD/KML pendiente de calibración">
            <span className="barra" style={{ width: escala.px }}><i /><i /></span>
            <span>{escala.etiqueta}</span>
          </span>
        )}
        {!controles && norte}
      </div>
    </div>
  )
  const leyenda = (leyendaAbierta || (controles && panel)) && (
    <section className="leyenda-semantica pointer-events-auto space-y-2.5" aria-label="Leyenda semántica del mapa">
      {!controles && <div className="flex items-center justify-between gap-2 border-b border-linea/60 pb-1.5">
        <strong className="etiqueta-legible font-semibold">Leyenda del mapa</strong>
        <button type="button" className="p-1 opacity-80 hover:opacity-100" onClick={() => setLeyendaAbierta(false)} aria-label="Cerrar leyenda">
          <X size={14} />
        </button>
      </div>}
      <fieldset className="pac-cuadras" disabled={!listo || etapa < 4}>
        <legend className="etiqueta-legible font-semibold">Recorrer por cuadra</legend>
        <div>
          <button type="button" onClick={() => avanzarCuadra(-1)}>Anterior</button>
          <select aria-label="Cuadra del mapa" value={cuadraElegida} onChange={e => verCuadra(e.target.value)}>
            <option value="">Todas</option>
            {IDS_CUADRAS.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
          <button type="button" onClick={() => avanzarCuadra(1)}>Siguiente</button>
        </div>
        {cuadraElegida && (
          <a className="pac-cotejar" href={enlaceEarth(cuadraElegida)} target="_blank" rel="noopener noreferrer">
            Ver {cuadraElegida} desde arriba en Google Earth ↗
          </a>
        )}
        {tomaDeCuadra && (
          <a className="pac-cotejar" href={`${BASE}recorrido/comparar.html?grupo=cuadras&id=${tomaDeCuadra}&vista=doble&fuente=google`} target="_blank" rel="noopener noreferrer">
            Comparar {cuadraElegida} con Street View ↗
          </a>
        )}
      </fieldset>
      {indicePac && !indicePac.error && (
        <div className="pac-leyenda">
          <span><i style={{background:'#C44D1B'}} />{indicePac.edificios} edificios 3D</span>
          <span><i style={{background:'#006A6C'}} />{indicePac.fotos} sitios con 360°</span>
          <span><i style={{background:'#626869'}} />Sitios y miradas sin foto</span>
          <span>Fachadas estimadas del entorno</span>
          <div className="pac-fachadas">
            {VISTAS_FACHADA.map(v => <button type="button" key={v.id}
              onClick={() => verFachada(mapa.current, v, reducido ? 0 : 700)}>{v.nombre}</button>)}
          </div>
          <a className="pac-cotejar" href={BASE + 'recorrido/comparar.html?grupo=fachadas&id=' + (frenteComparado?.sitio || 'S1089') + '&vista=doble&fuente=google'} target="_blank" rel="noopener noreferrer">
            Comparar {frenteComparado?.sitio ? frenteComparado.nombre : 'fachadas'} con Street View ↗
          </a>
          <span>Activa Amalaya para ver los pasajes, paneles y jardines de la propuesta.</span>
          <span>Los puntos de colores siguen las rutas del archivo.</span>
        </div>
      )}
      <div className="space-y-1 border-t border-linea/60 pt-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="etiqueta-legible font-semibold">Direcciones y negocios (80 cuadras)</span>
          {unidadesPac.length > 0 && (
            <span className="text-[11px] opacity-75">
              {unidadesPac.filter((u) => Boolean(u.numero_exterior)).length}/{unidadesPac.length} con núm.
            </span>
          )}
        </div>
        <div className="pac-leyenda">
          <span><i style={{background:'#1D7A5F'}} />Dirección confirmada (multifuente / Catastro)</span>
          <span><i style={{background:'#C9822B'}} />Referencia de 1 fuente (Maps / DENUE)</span>
          <span><i style={{background:'#6B7275'}} />Esquina o frente sin número visible</span>
          <span><i style={{background:'#0E7C66'}} />Negocio comprobado con foto</span>
          <span><i style={{background:'#C8781C'}} />Negocio registrado DENUE / consolidado</span>
        </div>
      </div>
      {LEYENDA_SEMANTICA.map((bloque) => (
        <div key={bloque.clave} className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="etiqueta-legible font-semibold">{bloque.titulo}</span>
            <span className="text-[11px] opacity-75">{bloque.canal}</span>
          </div>
          {bloque.clave === 'uso' && (
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {bloque.items.map((it) => (
                <span key={it.clave} className="inline-flex items-center gap-1.5 text-xs">
                  <i className="w-2.5 h-2.5 rounded-sm inline-block shrink-0" style={{ background: it.color }} />
                  <span>{it.etiqueta}</span>
                </span>
              ))}
            </div>
          )}
          {bloque.clave === 'estado' && (
            <div className="flex flex-wrap gap-1.5">
              {bloque.items.map((it) => (
                <GlifoEstado key={it.clave} estado={it.clave} />
              ))}
            </div>
          )}
          {bloque.clave === 'trama' && (
            <div className="space-y-1">
              {bloque.items.map((it) => (
                <div key={it.clave} className="flex items-center gap-2 text-xs">
                  <span aria-hidden="true" className={`w-6 h-3 rounded-sm shrink-0 ${it.claseCss}`} />
                  <span>{it.etiqueta}</span>
                </div>
              ))}
            </div>
          )}
          {bloque.clave === 'seleccion' && (
            <div className="space-y-1">
              {bloque.items.map((it) => (
                <div key={it.clave} className="flex items-center gap-2 text-xs">
                  <span aria-hidden="true" className={`w-6 h-3 rounded-sm shrink-0 bg-superficie ${it.claseCss}`} />
                  <span>{it.etiqueta} (visible en escala de grises)</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </section>
  )
  const opciones = panel && (
    <>
      <div className="px-2.5 pt-2 pb-1.5 border-b border-linea/60" role="region" aria-label="Vistas rápidas del mapa">
        <div className="flex items-center justify-between gap-2">
          <p className="panel-titulo !m-0">Vistas rápidas</p>
          <button
            type="button"
            className="text-[11px] underline opacity-85 hover:opacity-100"
            onClick={() => aplicarPresetEnVista('proyecto')}
          >
            Restablecer Proyecto
          </button>
        </div>
        <div className="seg !grid !grid-cols-2 !mx-0 !my-1.5">
          {PRESETS_MAPA_3D.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={presetActivo === p.id}
              className={presetActivo === p.id ? 'on' : ''}
              onClick={() => aplicarPresetEnVista(p.id)}
            >
              {p.nombre}
            </button>
          ))}
        </div>
        {(() => {
          const activo = PRESETS_MAPA_3D.find((p) => p.id === presetActivo) || PRESETS_MAPA_3D[0]
          return (
            <>
              <p className="panel-nota">{activo.descripcion}</p>
              {activo.id === 'comparar' && activo.nota && (
                <p className="panel-nota" role="note">{activo.nota}</p>
              )}
            </>
          )
        })()}
      </div>
      <p className="panel-titulo">Fondo del mapa</p>
      <div className="seg">
        {[['lamina', 'Lámina'], ['noche', 'Noche']].map(([k, n]) => (
          <button key={k} className={tema === k ? 'on' : ''} onClick={() => setTema(k)}>{n}</button>
        ))}
      </div>
      {!controles && <>
      <p className="panel-titulo mt-3">Escenario del levantamiento</p>
      <div className="seg">
        {[['actual', 'Actual'], ['amalaya', 'Visión Amalaya']].map(([id, title]) => (
          <button key={id} type="button" aria-pressed={escenario === id} className={escenario === id ? 'on' : ''} onClick={() => setEscenario(id)}>{title}</button>
        ))}
      </div>
      {escenario === 'amalaya' && <p className="panel-nota">Propuesta conceptual de PG · 17 tramos en 10 calles.</p>}
      </>}
    </>
  )
  const piePanel = panel && (
    <div className="panel-pie">
      <button
        type="button"
        role="switch"
        aria-checked={entradaAnimadaPref && !reducido}
        disabled={reducido}
        className="fila-capa"
        title={reducido ? 'Desactivada por movimiento reducido del sistema' : 'Activa o apaga la entrada animada al abrir el mapa 3D'}
        onClick={() => {
          const siguiente = !entradaAnimadaPref
          setEntradaAnimadaPref(siguiente)
          guardarEntradaAnimada(siguiente)
          if (!siguiente && etapa < 4) saltarEntrada()
        }}
      >
        <span className="sw" data-on={entradaAnimadaPref && !reducido}><i /></span>
        <span className="txt">Entrada 3D animada</span>
      </button>
      <button
        type="button"
        className="ctrl-mapa w-full justify-center"
        onClick={() => { marcarGuiaVista(); setPanel(false); setLeyendaAbierta(false); setGuia(0) }}
      >
        Reabrir guía
      </button>
      <a className="ctrl-mapa w-full justify-center" href={`${BASE}modelo/serdan-garmendia.html`} target="_blank" rel="noreferrer">
        <Footprints size={13} /> Modelo 3D de la esquina <em className="badge" title="Volumen conceptual: alturas y norte sin validar">conceptual · por validar</em>
      </a>
      {puedeCalibrar && (!controles || controles.trabajo) && !calibrando && (<>
        <p className="panel-titulo">Herramientas · admin</p>
        <button className="ctrl-mapa w-full justify-center" onClick={() => { setCalibrando(true); setGeoTemp(null); controles?.cerrar() }}>Calibrar plano</button>
      </>)}
    </div>
  )

  if (falla3d) {
    return (
      <div className="relative w-full h-full mapa-plan-b" role="region" aria-label="Modelo de respaldo de Amalaya">
        <div ref={cont} className="hidden" />
        <div className="mapa-plan-b__aviso" role="status">
          <span>Vista ligera</span>
          <button type="button" onClick={() => window.location.reload()}>Reintentar 3D</button>
          <button type="button" aria-pressed={Boolean(identificarCuadras)} onClick={() => setIdentificarCuadras(value => !value)}>{identificarCuadras ? 'Ocultar cuadras' : 'Ver cuadras'}</button>
        </div>
        <iframe className="mapa-plan-b__visor" title="Modelo ligero de Amalaya" src={`${BASE}modelo-completo.html?embed=1&vista=volumen${identificarCuadras ? '&identificar=1' : ''}`} />
        <div className="mapa-plan-b__recorrido">
          <SitiosPAC ruta="R-001" punto="Apyr0uKeZr_XWmfLfLeBjQ" className="ctrl-mapa" />
          <span>Edificios y puntos 360°</span>
        </div>
        <details className="mapa-plan-b__detalles">
          <summary>Recorridos, fichas y descargas</summary>
          <div className="mapa-plan-b__acciones">
            <a className="ctrl-mapa" href={`${BASE}levantamiento/visor/?embed=1&character=sonora&route=R-001&waypoint=3&view=street&movement=walk&clean=1&heading=185`}>Caminar por Amalaya</a>
            <a className="ctrl-mapa" href={`${BASE}recorrido/?embed=1&portal=1&r=R-001&p=Apyr0uKeZr_XWmfLfLeBjQ`}>Street View 360</a>
            <a className="ctrl-mapa" href={`${BASE}modelo-completo.html?embed=1&vista=volumen`}>Ampliar modelo ligero</a>
            <a className="ctrl-mapa" href={`${BASE}lamina-zona-nucleo.jpg`} target="_blank" rel="noreferrer" download>Lámina «Zona Núcleo» (JPG)</a>
            <a className="ctrl-mapa" href={`${BASE}mapa-poligono.jpg`} target="_blank" rel="noreferrer" download>Plano del polígono (JPG)</a>
          </div>
          <div className="lista-plan-b">
            <ListaEspacios espacios={espacios} busca={busca} setBusca={setBusca} onElegir={(e) => onAbrir?.(e.id)} onCerrar={() => setBusca('')} onNuevo={onNuevo} />
          </div>
        </details>
      </div>
    )
  }

  return (
    <div className={`relative w-full h-full mapa3d tema-${tema}`} data-entrada={listo ? etapa : ''}>
      <div ref={cont} className="mapa-canvas" onPointerDownCapture={controles?.panel ? () => controles.cerrar() : undefined} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: listo ? 1 : 0, transition: 'opacity 320ms ease' }} />

      {identificarCuadras && (
        <section className="mapa-identificar" aria-label="Identificación de cuadras y edificios">
          <div className={`mapa-identificar__barra${ancla ? ' pac-edificio' : ''}`}>
            <span>{ancla ? (unidadDeAncla ? `${unidadDeAncla.etiqueta_corta} · Edificio ${ancla.numero} (${ancla.edificio})` : `Edificio ${ancla.numero} · ${ancla.edificio}`) : 'Cuadras y edificios'}</span>
            {ancla && (
              <button type="button" className="pac-fachada" onClick={() => setIdentificarCuadras({ ...ancla, fachada: !ancla.fachada })}>
                {ancla.fachada ? 'Vista aérea' : 'Fachada 3D'}
              </button>
            )}
            <button type="button" onClick={() => setIdentificarCuadras(false)} aria-label="Cerrar identificación de cuadras">Volver al mapa</button>
          </div>
          <iframe title={ancla?.fachada ? 'Fachada 3D' : 'Identificación de cuadras y edificios'} src={visorEdificio} />
        </section>
      )}

      {/* Tocar en cualquier parte durante la entrada la salta */}
      {listo && etapa < 4 && (
        <button
          type="button"
          className="absolute inset-0 z-30 flex items-end justify-center pb-6 cursor-pointer"
          onClick={saltarEntrada}
          aria-label="Saltar la entrada"
        >
          <span className="ctrl-mapa pointer-events-none">
            {['Satélite', 'Espacios', 'Rutas', 'Recorrido', ''][etapa]} · toca para saltar
          </span>
        </button>
      )}

      {/* Guía de primera vez */}
      {guia >= 0 && (
        <div className="absolute inset-x-0 bottom-6 z-30 flex justify-center px-4 pointer-events-none">
          <div className="globo-guia pointer-events-auto" role="dialog" aria-label="Guía del mapa">
            <p className="text-sm leading-relaxed">{GUIA[guia]}</p>
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs opacity-70">{guia + 1} de {GUIA.length}</span>
              <div className="flex-1" />
              <button className="text-xs underline opacity-80" onClick={() => { setGuia(-1); marcarGuiaVista() }}>Saltar guía</button>
              <button className="ctrl-mapa ctrl-on" onClick={siguienteGlobo}>{guia >= GUIA.length - 1 ? 'Entendido' : 'Siguiente'}</button>
            </div>
          </div>
        </div>
      )}

      {!listo && (
        <div className="absolute inset-0 grid place-items-center z-30 pointer-events-none" style={{ background: 'var(--amalaya-cream, #F4F0E6)' }}>
          <div className="flex flex-col items-center gap-3">
            <span className="w-8 h-8 rounded-full border-2 border-linea border-t-oro animate-spin" />
            <span className="font-cartel uppercase tracking-[0.2em] text-xs text-arena">Levantando la maqueta…</span>
          </div>
        </div>
      )}

      {(falloMundo || falloExpansion || indicePac?.error || avisoPropuesta) && (
        <div role="status" className="mapa-pac-aviso">
          {avisoPropuesta && (estadoPropuesta === 'error'
            ? <button type="button" onClick={() => setEscenario('actual')}>No se cargó la propuesta · <u>Volver a Actual</u></button>
            : <span>Preparando los pasajes de Amalaya…</span>)}
          {falloMundo && <button type="button" onClick={() => setIdentificarCuadras(true)}>No cargó el modelo detallado · <u>Abrir 3D ligero</u></button>}
          {falloExpansion && <span>Faltan sectores de la ampliación.</span>}
          {indicePac?.error && <a href={`${BASE}recorrido/sitios.html?mapa=todo`}>No cargaron los puntos · <u>Abrir el plano</u></a>}
        </div>
      )}
      {respaldoMapa && <div role="status" className="pac-credito-local">Base local · sin fecha confirmada</div>}
      {controles && listo && rotulos && !edicion.enRutas && !controles.panel && !edicion.modoEdicion && !edicion.editandoPuntos &&
        !enfocado && !calibrando && !identificarCuadras && !monito && !punto && !unidadActiva &&
        !capas.lamina && !capas.calco && !capas.catalogoPac && !capas.auditoriaPac && (
          <CallesDelPlano base={baseCalles} comparar={controles.comparar} />
        )}
      {controles && monito && (
        <button type="button" className="mapa-cancelar-monito" onClick={() => setMonito(false)}>
          Toca una calle para ver el 360° · Cancelar
        </button>
      )}
      {/* ── Carril superior izquierdo: capas y leyenda ─────────── */}
      <div className={controles ? 'mapa-paneles' : 'mapa-layer-tools absolute left-4 top-4 bottom-4 z-20 flex flex-col gap-2 items-start pointer-events-none'} style={{ zIndex: (panel || leyendaAbierta) ? 45 : 20 }}>
        {!controles && <div className="flex items-center gap-2 pointer-events-auto">
          <button className={`ctrl-mapa ${panel ? 'ctrl-on' : ''}`} aria-expanded={panel} onClick={() => { setPanel(!panel); setLeyendaAbierta(false) }}>
            <Layers size={15} /> Capas
          </button>
          <button
            type="button"
            className={`ctrl-mapa ctrl-leyenda ${leyendaAbierta ? 'ctrl-on' : ''}`}
            aria-expanded={leyendaAbierta}
            onClick={() => { setLeyendaAbierta(!leyendaAbierta); setPanel(false) }}
          >
            <Info size={15} /> Leyenda
          </button>
        </div>}
        {!controles && leyenda}
        {panel && (
          <div className="panel-mapa pointer-events-auto" style={controles ? { '--fondo-panel': opacidadPanel / 100 } : undefined}>
            {controles ? (
              <div className="mapa-paneles__encabezado">
                <h3>Capas del mapa</h3>
                <button type="button" aria-label="Cerrar capas" onClick={controles.cerrar}><X size={18} /></button>
              </div>
            ) : opciones}
            <div className="mapa-paneles__contenido">
              {controles && interruptorExtra('Amalaya en 3D', escenario === 'amalaya',
                () => setEscenario(escenario === 'amalaya' ? 'actual' : 'amalaya'))}
              {controles && <div role="group" aria-label="Detalle del mapa" className="detalle-mapa">
                <button type="button" aria-pressed={nivelDatos === 'esencial'} onClick={() => cambiarDetalle(false)}>Esencial</button>
                <button type="button" aria-pressed={nivelDatos === 'completo'} onClick={() => cambiarDetalle(true)}>Completo</button>
              </div>}
              <div className="panel-lista">
                {controles && interruptorExtra('Rótulos de calles y recintos', rotulos, setRotulos)}
                {CAPAS_VISIBLES.filter(([k]) => !controles || k === 'recorrido' || k === 'rutas').map(interruptorCapa)}
                {controles && interruptorExtra('Puntos de edificios', verEdificios, setVerEdificios)}
                <button type="button" role="switch" aria-checked={verDirecciones} className="fila-capa" onClick={() => setVerDirecciones((v) => !v)}>
                  <span className="sw" data-on={verDirecciones}><i /></span>
                  <span className="txt">{controles ? 'Direcciones' : 'Números y direcciones en techos (80 cuadras)'}</span>
                </button>
                <button type="button" role="switch" aria-checked={verNegocios} className="fila-capa" onClick={() => setVerNegocios((v) => !v)}>
                  <span className="sw" data-on={verNegocios}><i /></span>
                  <span className="txt">{controles ? 'Negocios' : 'Negocios y locales consolidados'}</span>
                </button>
                {!controles && notas}
              </div>
              {controles && <>
                {errorPadron && (verDirecciones || verNegocios) && <p role="alert">No se cargaron las direcciones. Vuelve a activar la capa.</p>}
                <details className="mapa-paneles__grupo">
                  <summary>Base y edificios</summary>
                  <div className="panel-lista">
                    {CAPAS_VISIBLES.filter(([k]) => !AVANZADAS.has(k) && !['rutas','recorrido'].includes(k)).map(interruptorCapa)}
                  </div>
                </details>
                <details className="mapa-paneles__grupo">
                  <summary>Leyenda</summary>
                  {cartelaPlano}
                  {leyenda}
                </details>
                <details className="mapa-paneles__grupo">
                  <summary>Opciones del mapa</summary>
                  <div className="mapa-paneles__camara">{opcionesCamara}</div>
                  <div className="mapa-paneles__extras">
                    <button type="button" onClick={() => { setIdentificarCuadras(true); controles.cerrar() }}>Identificar cuadras</button>
                    <button type="button" onClick={() => { setMonito(true); controles.cerrar() }}>Elegir punto 360°</button>
                  </div>
                  {opciones}
                  <div className="panel-lista">
                    {CAPAS_VISIBLES.filter(([k]) => AVANZADAS.has(k)).map(interruptorCapa)}
                    {notas}
                  </div>
                  {piePanel}
                </details>
              <label className="mapa-paneles__fondo">
                Fondo del panel
                <input type="range" aria-label="Opacidad del fondo de capas" min="0" max="100" step="5"
                  value={opacidadPanel} aria-valuetext={opacidadPanel + '%'} onChange={e => setOpacidadPanel(+e.target.value)} />
              </label>
              </>}
            </div>
            {!controles && piePanel}
          </div>
        )}
      </div>

      {/* ── Carril superior derecho: espacios y herramientas secundarias ── */}
      {!controles && <div className={`mapa-space-tools absolute right-4 top-4 z-20 flex gap-2 items-start ${enfocado ? 'md:!right-[29rem]' : ''}`}>
        <button className={`ctrl-mapa ${lista ? 'ctrl-on' : ''}`} onClick={() => setLista(!lista)} title="Lista y buscador de espacios">
          <List size={15} /> Espacios
        </button>
        {!colapsarSecundarias ? (
          <>
            <button type="button" className="ctrl-mapa" aria-pressed={Boolean(identificarCuadras)} onClick={() => setIdentificarCuadras((v) => !v)}>
              Cuadras
            </button>
            <button
              className={`ctrl-mapa ${monito ? 'ctrl-on' : ''}`}
              onClick={() => { setMonito(!monito); if (monito) setPunto(null) }}
              title="Suelta al monito en una calle para ver el Street View"
            >
              <PersonStanding size={15} /> {monito ? 'Toca una calle…' : 'Monito'}
            </button>
          </>
        ) : (
          <div className="relative">
            <button
              type="button"
              className={`ctrl-mapa ${(masAbierto || monito || identificarCuadras) ? 'ctrl-on' : ''}`}
              aria-expanded={masAbierto}
              aria-haspopup="menu"
              onClick={() => setMasAbierto((v) => !v)}
              title="Más herramientas del mapa"
            >
              <MoreHorizontal size={15} /> Más
            </button>
            {masAbierto && (
              <div className="absolute right-0 top-full mt-1.5 panel-mapa p-1.5 !w-48 z-30 flex flex-col gap-1" role="menu" aria-label="Herramientas secundarias del mapa">
                <button
                  type="button"
                  role="menuitemcheckbox"
                  className="fila-capa !py-2"
                  aria-checked={Boolean(identificarCuadras)}
                  onClick={() => { setIdentificarCuadras((v) => !v); setMasAbierto(false) }}
                >
                  <span className="txt">Cuadras</span>
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  className="fila-capa !py-2"
                  aria-checked={monito}
                  onClick={() => { setMonito(!monito); if (monito) setPunto(null); setMasAbierto(false) }}
                >
                  <PersonStanding size={14} className="shrink-0 opacity-80" />
                  <span className="txt">{monito ? 'Toca una calle… (cancelar)' : 'Monito (Street View)'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>}

      {lista && (
        <ListaEspacios
          controles={controles}
          puedeEditar={puedeEditar}
          unidades={unidadesPac} errorPadron={errorPadron}
          onUnidad={unidad => {
            setLista(false)
            window.dispatchEvent(new CustomEvent('amalaya:enfocar-unidad', { detail: unidad }))
          }}
          espacios={espacios}
          busca={busca}
          setBusca={setBusca}
          onElegir={(e) => {
            const x = num(e.pos_x, 40) + Math.max(num(e.ancho, 18), 3) / 2
            const y = num(e.pos_y, 40) + Math.max(num(e.alto, 12), 3) / 2
            mapa.current?.flyTo({ center: pctAGeo(geo, x, y), zoom: 17.2, duration: reducido ? 0 : 900 })
            setLista(false)
            onAbrir?.(e.id)
          }}
          onCerrar={() => setLista(false)}
          onNuevo={onNuevo ? () => { setLista(false); onNuevo() } : undefined}
        />
      )}

      {punto && (
        <PanelStreetView
          punto={punto}
          setPunto={setPunto}
          rutas={rutas}
          puedeEditar={puedeEditar}
          onGuardar={guardarParada}
          onCerrar={() => setPunto(null)}
        />
      )}

      {/* ── Carril inferior derecho: cámara ──────────────────────── */}
      <div className={`mapa-camera-tools ${controles ? 'camara-compacta' : ''} absolute right-4 bottom-12 z-20 flex flex-col items-end gap-2 ${enfocado ? 'md:!right-[29rem]' : ''}`}>
        <div className="grupo-ctrl">
          <button onClick={() => mapa.current?.zoomIn({ duration: 300 })} title="Acercar" aria-label="Acercar">+</button>
          <button onClick={() => mapa.current?.zoomOut({ duration: 300 })} title="Alejar" aria-label="Alejar">−</button>
        </div>
        {controles ? <div className="grupo-ctrl">{norte}</div> : opcionesCamara}
      </div>

      {/* ── Carril inferior izquierdo: cartela técnica (cede el sitio al panel) ── */}
      {!controles && !panel && !leyendaAbierta && cartelaPlano}

      {/* Ficha de unidad, dirección y negocios consolidados */}
      {unidadActiva && !calibrando && !identificarCuadras && (
        <aside
          aria-label="Ficha de dirección y negocios del inmueble"
          className="absolute bottom-16 left-4 right-4 sm:right-auto sm:top-16 sm:bottom-auto sm:w-[22.5rem] max-h-[68dvh] overflow-y-auto z-30 bg-elevada border border-oro/70 rounded-xl shadow-2xl p-3.5 text-marfil space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2 border-b border-linea pb-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-oro">
                <span className="cifra font-semibold">{unidadActiva.cuadra_id}</span>
                <span>·</span>
                <span className="cifra opacity-85">{unidadActiva.unidad_id}</span>
                {unidadActiva.numero_provisional ? <span>· Edif. {unidadActiva.numero_provisional}</span> : null}
              </div>
              <h3 className="font-titulo text-base text-marfil leading-snug mt-0.5 flex items-center gap-1.5">
                <MapPin size={15} className="text-oro shrink-0" />
                <span>{unidadActiva.etiqueta_corta}</span>
              </h3>
              <p className="text-xs text-arena mt-0.5">{unidadActiva.direccion_completa}</p>
            </div>
            <button
              type="button"
              className="text-arena hover:text-marfil p-1 rounded-lg shrink-0"
              onClick={() => setUnidadActiva(null)}
              aria-label="Cerrar ficha de inmueble"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded-md px-2 py-0.5 border border-linea bg-noche/60 text-marfil">
              {(ETIQUETA_CONFIANZA_DIRECCION || {})[unidadActiva.confianza] || unidadActiva.confianza}
            </span>
            <span className="rounded-md px-2 py-0.5 border border-linea bg-noche/60 text-arena">
              {unidadActiva.catastro?.claves_catastrales?.length
                ? `Catastro: ${unidadActiva.catastro.claves_catastrales.join(', ')}`
                : 'Catastro: pendiente (Fase 2)'}
            </span>
          </div>

          {Array.isArray(unidadActiva.numeros_locales) && unidadActiva.numeros_locales.length > 1 && (
            <p className="text-[11px] text-arena">
              Locales detectados en frente: <span className="cifra text-marfil">{unidadActiva.numeros_locales.join(', ')}</span>
            </p>
          )}

          {Array.isArray(unidadActiva.discrepancias_fuentes) && unidadActiva.discrepancias_fuentes.length > 0 && (
            <details className="text-[11px] bg-noche/50 border border-linea rounded-lg px-2.5 py-1.5">
              <summary className="cursor-pointer text-oro">
                Notas de fuentes / paridad ({unidadActiva.discrepancias_fuentes.length})
              </summary>
              <ul className="mt-1 space-y-0.5 text-arena">
                {unidadActiva.discrepancias_fuentes.slice(0, 5).map((d, i) => (
                  <li key={i}>• {d}</li>
                ))}
              </ul>
            </details>
          )}

          {Array.isArray(unidadActiva.catastro?.alias_anteriores) && unidadActiva.catastro.alias_anteriores.length > 0 && (
            <p className="text-[11px] text-terciario">
              Alias anteriores: {unidadActiva.catastro.alias_anteriores.join(' · ')}
            </p>
          )}

          {Array.isArray(unidadActiva.negocios) && unidadActiva.negocios.length > 0 && (() => {
            const renderNegocio = (n, idx) => {
              const panoNeg = n.pano_id || unidadActiva.pano_id
              return (
                <li key={`${n.nombre}-${idx}`} className="bg-noche/50 border border-linea/80 rounded-lg p-2 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-marfil leading-snug">{n.nombre}</span>
                    <span
                      className={`text-[10px] shrink-0 rounded px-1.5 py-0.5 border ${
                        n.verificacion_foto === 'comprobado_foto'
                          ? 'border-salvia/70 text-salvia bg-noche/60 font-medium'
                          : n.verificacion_foto === 'consolidado_multifuente'
                            ? 'border-oro/70 text-oro bg-noche/60 font-medium'
                            : 'border-linea text-arena bg-noche/60'
                      }`}
                    >
                      {(ETIQUETA_VERIFICACION_NEGOCIO || {})[n.verificacion_foto] || n.verificacion_foto}
                    </span>
                  </div>
                  <div className="text-[11px] text-arena flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>
                      {(CATEGORIAS_NEGOCIO || {})[n.categoria] || n.categoria || 'Comercio'}
                      {n.nota_visual ? ` · ${n.nota_visual}` : ''}
                    </span>
                    {n.verificacion_foto === 'comprobado_foto' && !n.foto_evidencia && (
                      (panoNeg || unidadActiva.street_view) ? (
                        <button
                          type="button"
                          className="text-oro hover:underline inline-flex items-center gap-1"
                          onClick={() => abrirVista360Unidad(unidadActiva, panoNeg)}
                        >
                          <PersonStanding size={11} /> Ver 360°
                        </button>
                      ) : (
                        <a
                          className="text-oro hover:underline inline-flex items-center gap-1"
                          href={`https://www.google.com/maps/search/?api=1&query=${unidadActiva.lat},${unidadActiva.lng}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Google Maps <ExternalLink size={10} />
                        </a>
                      )
                    )}
                  </div>
                  {n.foto_evidencia && (
                    <img
                      src={`${BASE}${n.foto_evidencia}`}
                      alt={n.nombre}
                      loading="lazy"
                      className="w-full h-28 object-cover rounded-lg border border-linea mt-1"
                    />
                  )}
                </li>
              )
            }
            const visibles = unidadActiva.negocios.slice(0, 8)
            const restantes = unidadActiva.negocios.slice(8)
            return (
              <div className="space-y-2 border-t border-linea pt-2">
                <div className="text-[11px] uppercase tracking-wide text-oro flex items-center gap-1.5">
                  <Store size={12} /> Negocios y locales en este inmueble ({unidadActiva.negocios.length})
                </div>
                <ul className="space-y-2">
                  {visibles.map((n, idx) => renderNegocio(n, idx))}
                </ul>
                {restantes.length > 0 && (
                  <details className="bg-noche/50 border border-linea/80 rounded-lg px-2.5 py-1.5 text-xs">
                    <summary className="cursor-pointer text-oro font-medium">
                      Ver los {restantes.length} negocios restantes
                    </summary>
                    <ul className="space-y-2 mt-2">
                      {restantes.map((n, idx) => renderNegocio(n, idx + 8))}
                    </ul>
                  </details>
                )}
              </div>
            )
          })()}

          <div className="space-y-2 border-t border-linea pt-2" data-gabinete="domicilio">
            <div className="text-[11px] uppercase tracking-wide text-oro flex items-center gap-1.5">
              <Briefcase size={12} /> Gabinete del domicilio · 1 clave ≈ 1 decisor
            </div>
            {espacioVinculado ? (
              <div className="rounded-lg bg-noche/60 border border-oro/40 p-2.5 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-marfil leading-snug">{espacioVinculado.nombre}</div>
                    <div className="text-[11px] text-arena">
                      {[
                        NOMBRE_TIPO[String(espacioVinculado.tipo || '').toLowerCase()] || espacioVinculado.tipo,
                        espacioVinculado.estado_desarrollo,
                        espacioVinculado.m2 ? `${Number(espacioVinculado.m2).toLocaleString('es-MX')} m²` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                  {tareasAbiertasEspacio !== null && (
                    <span className="shrink-0 rounded-full border border-linea bg-elevada px-2 py-0.5 text-[10px] cifra text-oro">
                      {tareasAbiertasEspacio} {tareasAbiertasEspacio === 1 ? 'tarea abierta' : 'tareas abiertas'}
                    </span>
                  )}
                </div>
                {espacioVinculado.descripcion && (
                  <p className="text-[11px] text-arena leading-snug line-clamp-3">
                    {espacioVinculado.descripcion}
                  </p>
                )}
                {typeof onAbrir === 'function' && (
                  <button
                    type="button"
                    className="boton-primario w-full !py-1.5 !px-2.5 text-xs inline-flex items-center justify-center gap-1.5"
                    onClick={() => onAbrir?.(espacioVinculado.id)}
                  >
                    <ClipboardList size={13} /> Abrir ficha de negocio y tareas
                  </button>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-arena bg-noche/50 border border-linea rounded-lg px-2.5 py-2 leading-snug">
                Domicilio sin recinto estratégico vinculado en este polígono. Operación bajo regla 1 clave catastral ≈ 1 decisor (correo oficial + minutas grabadas).
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-t border-linea pt-2" data-gabinete="patrimonial">
            <div className="text-[11px] uppercase tracking-wide text-terciario">
              Expediente patrimonial y negociación
            </div>
            {modo !== 'demo' && ['admin', 'master'].includes(sesion?.rol) && typeof onIrPredioConUnidad === 'function' ? (
              <button
                type="button"
                className="boton-primario w-full !py-2 !px-3 text-xs inline-flex items-center justify-center gap-1.5"
                onClick={() => onIrPredioConUnidad(unidadActiva)}
              >
                Abrir expediente en Predios (avalúo, decisor y minutas)
              </button>
            ) : (
              <div
                className="rounded-lg bg-noche/60 border border-linea px-2.5 py-2 text-[11px] text-arena flex items-start gap-2"
                role="note"
              >
                <Lock size={13} className="text-oro shrink-0 mt-0.5" />
                <span>
                  Avalúo de suelo, renta de zona, negociación, directorio de decisores, votaciones, correo oficial y minutas grabadas visibles solo con usuario y rol autorizados.
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-linea">
            {unidadActiva.zona === 'zona_nucleo' && unidadActiva.modelo_ids?.[0] && (
              <button
                type="button"
                className="boton-secundario !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1"
                onClick={() =>
                  setIdentificarCuadras({
                    edificio: unidadActiva.modelo_ids[0],
                    cuadra: unidadActiva.cuadra_id,
                    numero: unidadActiva.numero_provisional || unidadActiva.unidad_id,
                    id: unidadActiva.unidad_id,
                  })
                }
              >
                <Building2 size={13} /> Ver en 3D
              </button>
            )}
            {(unidadActiva.pano_id || unidadActiva.street_view) && (
              <button
                type="button"
                className="boton-secundario !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1"
                onClick={() => abrirVista360Unidad(unidadActiva)}
              >
                <PersonStanding size={13} /> Fachada 360°
              </button>
            )}
            <a
              className="boton-secundario !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1"
              href={`https://www.google.com/maps/search/?api=1&query=${unidadActiva.lat},${unidadActiva.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              Google Maps <ExternalLink size={12} />
            </a>
          </div>
        </aside>
      )}

      {/* Calibración */}
      {calibrando && (
        <div className="absolute inset-x-3 top-3 sm:left-auto sm:right-14 sm:w-80 bg-elevada border border-oro rounded-xl p-3 text-sm shadow-2xl">
          <p className="text-marfil font-medium">Calibrar el plano</p>
          <p className="text-terciario text-xs mt-1">Arrastra las esquinas 1-2-3-4 hasta que el calco coincida con las calles. Al guardar, espacios y rutas se recolocan solos.</p>
          <div className="flex gap-2 mt-3">
            <button className="boton-secundario flex-1 !py-1.5" onClick={() => { setCalibrando(false); setGeoTemp(null); mapa.current?.getSource('calco')?.setCoordinates(geoSheet) }}><span className="flex items-center justify-center gap-1"><X size={14} /> Cancelar</span></button>
            <button className="boton-primario flex-1 !py-1.5" onClick={guardarCalibracion}><span className="flex items-center justify-center gap-1"><Check size={14} /> Guardar</span></button>
          </div>
        </div>
      )}

      {/* Lámina de la presentación */}
      {capas.lamina && (
        <div className="absolute inset-3 sm:inset-auto sm:right-3 sm:top-14 sm:w-[34rem] bg-elevada border border-linea rounded-xl overflow-hidden shadow-2xl">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-linea">
            <span className="font-cartel uppercase tracking-wide text-sm">Zona Núcleo · lámina de la presentación</span>
            <span className="flex-1" />
            <button className="text-arena hover:text-marfil" onClick={() => setCapas({ ...capas, lamina: false })} aria-label="Cerrar"><X size={16} /></button>
          </div>
          <img src={`${BASE}lamina-zona-nucleo.jpg`} alt="Zona Núcleo — lámina de la presentación Foro Amalaya" className="w-full h-auto block" />
        </div>
      )}
    </div>
  )
}

// Street View de Google embebido sin llave (salida clásica "svembed") y la
// liga oficial para abrirlo a pantalla completa en Google Maps.
export function urlStreetView(p) {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.lat},${p.lng}&heading=${p.heading || 0}&pitch=0&fov=80`
}
function urlEmbed(p) {
  return `https://maps.google.com/maps?layer=c&cbll=${p.lat},${p.lng}&cbp=12,${p.heading || 0},0,0,0&output=svembed&hl=es`
}

function PanelStreetView({ punto, setPunto, rutas, puedeEditar, onGuardar, onCerrar }) {
  const [rutaId, setRutaId] = useState(rutas[0]?.id || '')
  const [nombre, setNombre] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const girar = (d) => setPunto({ ...punto, heading: ((punto.heading || 0) + d + 360) % 360 })

  async function guardar(ev) {
    ev.preventDefault()
    if (!rutaId || !nombre.trim()) return
    setOcupado(true); setError(null)
    try { await onGuardar(rutaId, nombre.trim()) } catch (e) { setError(e.message); setOcupado(false) }
  }

  return (
    <div className="absolute inset-x-3 bottom-16 sm:inset-x-auto sm:right-3 sm:top-14 sm:bottom-auto sm:w-[30rem] bg-elevada border border-oro rounded-xl overflow-hidden shadow-2xl z-40">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-linea">
        <PersonStanding size={15} className="text-oro" />
        <span className="font-cartel uppercase tracking-wide text-sm">
          {punto.etiqueta ? `Street View · ${punto.etiqueta}` : 'Street View · la calle hoy'}
        </span>
        <span className="flex-1" />
        <button className="text-arena hover:text-marfil" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
      </div>
      <div className="relative bg-noche" style={{ aspectRatio: '16 / 9' }}>
        <iframe
          key={`${punto.lat},${punto.lng},${punto.heading}`}
          title="Street View"
          src={urlEmbed(punto)}
          className="absolute inset-0 w-full h-full"
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="flex items-center gap-2 px-3 py-2 border-b border-linea text-xs text-terciario">
        <button className="boton-secundario !px-2 !py-1" onClick={() => girar(-45)} title="Girar a la izquierda">↺ 45°</button>
        <button className="boton-secundario !px-2 !py-1" onClick={() => girar(45)} title="Girar a la derecha">↻ 45°</button>
        <span className="cifra">{Number(punto.lat).toFixed(5)}, {Number(punto.lng).toFixed(5)} · {punto.heading || 0}°</span>
        <span className="flex-1" />
        <a className="inline-flex items-center gap-1 text-oro hover:text-ambar" href={urlStreetView(punto)} target="_blank" rel="noreferrer">
          Abrir en Google Maps <ExternalLink size={12} />
        </a>
      </div>
      {puedeEditar ? (
        <form className="p-3 flex flex-col gap-2" onSubmit={guardar}>
          <p className="text-xs text-arena">Guarda esta esquina como parada: su foto de hoy y el render de la visión se suben en el recorrido.</p>
          <div className="flex gap-2">
            <select className="campo !py-2 text-sm flex-1" value={rutaId} onChange={(e) => setRutaId(e.target.value)} disabled={ocupado}>
              {rutas.length === 0 && <option value="">Primero crea una ruta</option>}
              {rutas.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
            </select>
            <input className="campo !py-2 text-sm flex-1" placeholder="Nombre de la parada" value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={ocupado} />
          </div>
          {error && <p className="text-ladrillo text-xs" role="alert">{error}</p>}
          <button type="submit" className="boton-primario !py-2 text-sm" disabled={ocupado || !rutaId || !nombre.trim()}>
            <span className="flex items-center justify-center gap-1.5"><Footprints size={15} /> {ocupado ? 'Guardando…' : 'Guardar como parada · antes / después'}</span>
          </button>
        </form>
      ) : (
        <p className="p-3 text-xs text-terciario">Un editor puede guardar esta esquina como parada de una ruta.</p>
      )}
    </div>
  )
}

function escapar(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// Lista y buscador de espacios: panel al costado (en teléfono, hoja de abajo).
function ListaEspacios({ espacios, busca, setBusca, onElegir, onCerrar, onNuevo, controles, unidades = [], onUnidad, puedeEditar, errorPadron }) {
  const q = normalizarTextoDireccion(busca)
  const vias = controles ? calles.filter(c => normalizarTextoDireccion(c.nombre).includes(q.replace(/^(calle|avenida|andador) /, ''))) : []
  const enTablero = Boolean(controles)
  const edificios = useMemo(() => {
    if (!enTablero || !q) return []
    const tokens = q.replace(/^edif(?:icio)? /, '').split(' ')
    // Acotar la búsqueda a los campos del catálogo público que se ven en el mapa.
    return unidades.filter(u => {
      const campos = [
        u.unidad_id, u.unidad_key, u.cuadra_id, u.nombre_lugar, u.etiqueta_corta, u.calle, u.numero_exterior,
        u.numero_provisional, ...(u.modelo_ids || []), ...(u.negocios || []).map(n => n.nombre),
      ]
      const datos = normalizarTextoDireccion(campos.join(' '))
      return tokens.every(t => /^\d+$/.test(t) ? datos.split(/[- ]/).includes(t) : datos.includes(t))
    })
  }, [unidades, q, enTablero])
  const [limite, setLimite] = useState(12)
  const nombreTipo = (e) => NOMBRE_TIPO[String(e.tipo || 'otro').toLowerCase()] || e.tipo || 'Otro'
  const filtrados = espacios.filter(e => !q || normalizarTextoDireccion([e.nombre, e.tipo, nombreTipo(e), e.estado_desarrollo].join(' ')).includes(q))
  // Chinche #16: sin texto se ven TODOS, agrupados por tipo (color, m² y estado).
  const grupos = {}
  for (const e of filtrados) (grupos[nombreTipo(e)] ||= []).push(e)
  return (
    <div className={`lista-espacios z-30${controles ? ' buscar-en-mapa' : ''}`} role="dialog" aria-label={controles ? 'Buscar en el mapa' : 'Espacios'}>
      <div className="flex items-center gap-2 mb-2">
        <Search size={14} className="opacity-70" />
        <input
          className="campo !py-1.5 text-sm flex-1"
          type="search"
          placeholder={controles ? 'Calle, edificio o recinto' : 'Buscar espacio…'}
          aria-label={controles ? 'Calle, edificio o recinto' : 'Buscar espacio'}
          value={busca}
          onChange={ev => { setBusca(ev.target.value); setLimite(12) }}
          autoFocus
        />
        <button className="p-1.5 opacity-80 hover:opacity-100" onClick={onCerrar} aria-label="Cerrar lista"><X size={16} /></button>
      </div>
      <ul key={q} className="space-y-1 overflow-y-auto max-h-[50vh] sm:max-h-[60vh]">
        {vias.length > 0 && (
          <li>
            <p className="buscar-en-mapa__grupo">Comparar una calle</p>
            <ul className="buscar-en-mapa__vias">
              {vias.map(c => (
                <li key={c.id}>
                  <button type="button" onClick={() => controles.comparar({calle:c.id, tramo:c.tramos[0].id})}>
                    {c.nombre}
                  </button>
                </li>
              ))}
            </ul>
          </li>
        )}
        {Object.keys(grupos).sort().map((g) => (
          <li key={g}>
            <p className="text-[11px] uppercase tracking-wide text-terciario px-2 pt-2 pb-1">{g} · {grupos[g].length}</p>
            <ul className="space-y-1">
              {grupos[g].map((e) => (
                <li key={e.id}>
                  <button className={`fila-espacio ${esEstadoPropuesta(e.estado_desarrollo) ? 'leyenda-trama-propuesta' : ''}`} onClick={() => onElegir(e)}>
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLOR_TIPO[String(e.tipo || 'otro').toLowerCase()] || COLOR_TIPO.otro }} />
                    <span className="flex-1 min-w-0 text-left">
                      <span className="block truncate text-sm">{e.nombre}</span>
                      <span className="flex items-center gap-1.5 text-[11px] opacity-80">
                        {(!controles || (controles.trabajo && puedeEditar)) && num(e.m2, 0) > 0 ? <span className="cifra">{Math.round(num(e.m2, 0)).toLocaleString('es-MX')} m² ·</span> : null}
                        <GlifoEstado estado={e.estado_desarrollo} />
                      </span>
                    </span>
                    <span dangerouslySetInnerHTML={{ __html: rayitasHtml(e.estado_desarrollo) }} />
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
        {edificios.length > 0 && (
          <li>
            <p className="buscar-en-mapa__grupo">Edificios y negocios · {edificios.length}</p>
            <ul>
              {edificios.slice(0, limite).map(u => (
                <li key={u.unidad_id}>
                  <button type="button" className="fila-espacio" onClick={() => onUnidad(u)}>
                    <Building2 size={16} aria-hidden="true" className="shrink-0" />
                    <span>
                      <b>{u.etiqueta_corta || u.calle}</b>
                      <small>{[u.cuadra_id, u.numero_provisional && 'Edificio ' + u.numero_provisional, u.nombre_lugar || u.negocios?.[0]?.nombre].filter(Boolean).join(' · ')}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {edificios.length > limite && <button type="button" className="ctrl-mapa" onClick={() => setLimite(v => v + 12)}>Mostrar más resultados</button>}
          </li>
        )}
        {controles && !unidades.length && q && <li role="status" className="text-sm px-2 py-3">
          {errorPadron ? 'No se cargaron los inmuebles. Vuelve a abrir la búsqueda.' : 'Buscando inmuebles…'}
        </li>}
        {controles && unidades.length > 0 && !vias.length && !edificios.length && !filtrados.length && (
          <li className="text-sm px-2 py-3">Sin resultados. Prueba con una calle, un número o un recinto.</li>
        )}
        {controles?.trabajo && onNuevo && !espacios.length && <li><button className="ctrl-mapa" onClick={onNuevo}>Crear espacio</button></li>}
        {!controles && espacios.length === 0 && (
          <li className="text-sm px-2 py-3 space-y-2">
            <p>Aún no hay espacios capturados.{onNuevo ? ' Crea el primero:' : ''}</p>
            {onNuevo && <button className="boton-primario !py-1.5 text-sm" onClick={onNuevo}>+ Espacio</button>}
            <p className="text-[11px] text-terciario">Los lotes de colores del mapa son el calco del plano «Zona Núcleo», no espacios capturados.</p>
          </li>
        )}
        {!controles && espacios.length > 0 && filtrados.length === 0 && <li className="text-sm opacity-70 px-2 py-3">Ningún espacio coincide con «{busca}».</li>}
      </ul>
    </div>
  )
}

// UX-07: ¿este navegador puede dibujar WebGL?
function hayWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return false }
}
