import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { cuerpos as CUERPOS_ENTORNO } from '../public/levantamiento/entorno-datos.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const TMP_FUENTES = '/tmp/pac-fuentes'

function leerJson(ruta) {
  return JSON.parse(fs.readFileSync(ruta, 'utf8'))
}

function normalizarTxt(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const CATALOGO_CALLES = [
  [/\bsu(?:r)?fragio(?:\s+efectivo)?\b/, 'Calle Sufragio Efectivo', 'Sufragio Efectivo'],
  [/\b(?:blvd\.?\s+|bulevar\s+|av\.?\s+|avenida\s+|calle\s+)?(?:miguel\s+)?hidalgo(?:\s+y\s+costilla)?\b/, 'Blvd. Miguel Hidalgo y Costilla', 'Blvd. Hidalgo'],
  [/\b(?:alvaro\s+)?obregon\b/, 'Avenida Álvaro Obregón', 'Obregón'],
  [/\baquiles\s+serdan\b|\bserdan\b/, 'Avenida Aquiles Serdán', 'Aquiles Serdán'],
  [/\b(?:jose\s+maria\s+)?pino\s+suarez\b/, 'Calle José María Pino Suárez', 'Pino Suárez'],
  [/\b(?:plutarco\s+)?elias\s+calles\b|\bp\.?\s+elias\s+calles\b/, 'Avenida Plutarco Elías Calles', 'Elías Calles'],
  [/\b(?:vicente\s+)?guerrero\b/, 'Calle Vicente Guerrero', 'Guerrero'],
  [/\b(?:mariano\s+)?matamoros\b/, 'Calle Mariano Matamoros', 'Matamoros'],
  [/\b(?:dr\.?\s+|doctor\s+)?(?:alberto\s+)?noriega\b/, 'Avenida Dr. Alberto Noriega', 'Dr. Noriega'],
  [/\b(?:prof(?:esor)?\.?\s+|jesus\s+)?garmendia\b/, 'Calle Garmendia', 'Garmendia'],
  [/\b(?:antonio\s+)?rosales\b/, 'Calle Rosales', 'Rosales'],
  [/\b(?:ignacio\s+|gral\.?\s+)?yanez\b/, 'Calle Yáñez', 'Yáñez'],
  [/\b(?:dr\.?\s+|doctor\s+)?h(?:o|oe)f+er\b/, 'Calle Dr. Hoeffer', 'Dr. Hoeffer'],
  [/\b(?:dr\.?\s+|doctor\s+)?paliza\b/, 'Avenida Dr. Paliza', 'Dr. Paliza'],
  [/\b(?:ignacio\s+)?allende\b/, 'Calle Ignacio Allende', 'Allende'],
  [/\b(?:ignacio\s+)?comonfort\b/, 'Calle Comonfort', 'Comonfort'],
  [/\bpedro\s+moreno\b/, 'Calle Pedro Moreno', 'Pedro Moreno'],
  [/\b(?:juan\s+)?alvarez\b/, 'Andador Juan Álvarez', 'Juan Álvarez'],
  [/\bchihuahua\b/, 'Avenida Chihuahua', 'Chihuahua'],
  [/\b(?:mariano\s+|ignacio\s+)?abasolo\b/, 'Calle Abasolo', 'Abasolo'],
  [/\bmonterrey\b/, 'Avenida Monterrey', 'Monterrey'],
  [/\bmorelia\b/, 'Avenida Morelia', 'Morelia'],
  [/\btehuantepec\b/, 'Avenida Tehuantepec', 'Tehuantepec'],
  [/\b(?:angel\s+|gral\.?\s+)?garcia\s+morales\b/, 'Calle García Morales', 'García Morales'],
  [/\bsonora\b/, 'Avenida Sonora', 'Sonora'],
  [/\bsinaloa\b/, 'Calle Sinaloa', 'Sinaloa'],
  [/\bcucurpe\b/, 'Calle Cucurpe', 'Cucurpe'],
  [/\barizpe\b/, 'Calle Arizpe', 'Arizpe'],
  [/\bures\b/, 'Calle Ures', 'Ures'],
  [/\bbavispe\b/, 'Calle Bavispe', 'Bavispe'],
  [/\bsahuaripa\b/, 'Calle Sahuaripa', 'Sahuaripa'],
  [/\boposura\b/, 'Calle Oposura', 'Oposura'],
  [/\bvelaz?co\b/, 'Callejón Velazco', 'Velazco'],
  [/\b(?:de\s+)?ayon\b/, 'Callejón De Ayón', 'De Ayón'],
  [/\bmanuel\s+gonzalez\b/, 'Calle Manuel González', 'Manuel González'],
  [/\bpedro\s+villegas\b/, 'Calle Pedro Villegas', 'Pedro Villegas'],
  [/\bnicolas\s+bravo\b/, 'Calle Nicolás Bravo', 'Nicolás Bravo'],
  [/\balfonso\s+aguayo\b/, 'Calle Alfonso Aguayo', 'Alfonso Aguayo'],
  [/\b(?:luis\s+donaldo\s+)?colosio(?:\s+murrieta)?\b/, 'Blvd. Luis Donaldo Colosio', 'Colosio'],
  [/\bmiguel\s+negrete\b|\bnegrete\b/, 'Calle Negrete', 'Negrete'],
  [/\bzacatecas\b/, 'Avenida Zacatecas', 'Zacatecas'],
  [/\bcultura\b/, 'Avenida Cultura', 'Cultura'],
  [/\bgaleana\b/, 'Calle Galeana', 'Galeana'],
  [/\bmier\s+y\s+teran\b/, 'Calle Mier y Terán', 'Mier y Terán'],
  [/\bserna\b/, 'Calle Serna', 'Serna'],
  [/\bno\s+reeleccion\b/, 'Calle No Reelección', 'No Reelección'],
  [/\bjesus\s+garcia(?:\s+corona)?\b/, 'Calle Jesús García Corona', 'Jesús García'],
  [/\bfelipe\s+salido\b/, 'Calle Felipe Salido', 'Felipe Salido'],
  [/\bbenito\s+juarez(?:\s+garcia)?\b/, 'Calle Benito Juárez', 'Benito Juárez'],
  [/\bmiguel\s+angel\s+figueroa(?:\s+salcido)?\b/, 'Calle Miguel Ángel Figueroa', 'M. Á. Figueroa'],
  [/\b(?:dr\.?\s+|doctor\s+)?(?:fernando\s+)?aguilar(?:\s+aguilar)?\b/, 'Avenida Dr. Fernando Aguilar', 'Dr. Aguilar'],
  [/\b(?:dr\.?\s+|doctor\s+)?(?:ignacio\s+)?pesqueira\b/, 'Avenida Dr. Ignacio Pesqueira', 'Dr. Pesqueira'],
  [/\bmelchor\s+ocampo\b/, 'Calle Melchor Ocampo', 'Melchor Ocampo'],
  [/\bfrancisco\s+javier\s+mina\b/, 'Calle Francisco Javier Mina', 'Javier Mina'],
  [/\b(?:mariano\s+)?arista\b/, 'Calle Arista', 'Arista'],
  [/\bcampeche\b/, 'Avenida Campeche', 'Campeche'],
  [/\bveracruz\b/, 'Avenida Veracruz', 'Veracruz'],
]

function normalizarCalleInfo(raw) {
  const txt = String(raw || '').trim()
  if (!txt) return { key: '', calle: '', corta: '' }
  const clean = normalizarTxt(txt)
    .replace(/\b(?:calle|avenida|av|blvd|bulevar|callejon|andador|privada|cerrada|prolongacion|pte|ote|nte|sur|norte|poniente|oriente|general|gral|doctor|dr|profesor|prof)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean || /^(?:ningun[oa]|hermosillo(?:\s+centro)?|centro|sin\s+nombre|no\s+especificado|na|sn)$/.test(clean)) {
    return { key: '', calle: '', corta: '' }
  }
  const ambos = `${normalizarTxt(txt)} ${clean}`
  for (const [rx, oficial, corta] of CATALOGO_CALLES) {
    if (rx.test(ambos)) {
      return { key: normalizarTxt(corta), calle: oficial, corta }
    }
  }
  const base = txt.replace(/\s+/g, ' ').trim()
  const titulada = base === base.toUpperCase()
    ? base.toLowerCase().replace(/(^|\s)([a-záéíóúñ])/g, (_, sp, ch) => sp + ch.toUpperCase())
    : base
  const corta = titulada.replace(/^(?:Calle|Avenida|Av\.?|Blvd\.?|Bulevar|Andador|Callejón)\s+/i, '').trim() || titulada
  return { key: normalizarTxt(corta), calle: titulada, corta }
}

function limpiarNumeroExterior(raw) {
  if (raw === null || raw === undefined) return ''
  let s = String(raw).trim().toUpperCase().replace(/\s+/g, '')
  s = s.replace(/^#|^NO\.?|^NUM\.?/, '')
  if (!s || /^(0+|SN|S\/N|S-N|NA|N\/A|NINGUNO|DESCONOCIDO|SINNUMERO)$/.test(s)) return ''
  if (!/^\d+[A-Z]?(?:-[A-Z0-9]+)?$/.test(s)) return ''
  const n = parseInt(s, 10)
  if (!Number.isFinite(n) || n <= 0 || n >= 10000) return ''
  return s
}

function extraerNumBase(numStr) {
  const m = String(numStr || '').match(/^(\d+)/)
  return m ? parseInt(m[1], 10) : null
}

function esParidadConsistente(a, b) {
  const na = extraerNumBase(a)
  const nb = extraerNumBase(b)
  if (na === null || nb === null) return true
  return (na % 2) === (nb % 2)
}

function distanciaM(lng1, lat1, lng2, lat2, mx, mz) {
  return Math.hypot((lng1 - lng2) * mx, (lat1 - lat2) * mz)
}

function puntoEnPoligono(lng, lat, ring) {
  if (!ring || ring.length < 3) return false
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    const intersect = (yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-18) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function distanciaAPoligono(lng, lat, ring, mx, mz) {
  if (!ring || ring.length < 3) return Infinity
  if (puntoEnPoligono(lng, lat, ring)) return 0
  let mejor = Infinity
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % ring.length]
    const px = (lng - x1) * mx
    const py = (lat - y1) * mz
    const dx = (x2 - x1) * mx
    const dy = (y2 - y1) * mz
    const l2 = dx * dx + dy * dy
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / l2))
    const d = Math.hypot(px - t * dx, py - t * dy)
    if (d < mejor) mejor = d
  }
  return mejor
}

function distanciaASegmentosPolyline(lng, lat, coords, mx, mz) {
  if (!coords || coords.length < 2) return Infinity
  let mejor = Infinity
  for (let i = 0; i < coords.length - 1; i++) {
    const [x1, y1] = coords[i]
    const [x2, y2] = coords[i + 1]
    const px = (lng - x1) * mx
    const py = (lat - y1) * mz
    const dx = (x2 - x1) * mx
    const dy = (y2 - y1) * mz
    const l2 = dx * dx + dy * dy
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / l2))
    const d = Math.hypot(px - t * dx, py - t * dy)
    if (d < mejor) mejor = d
  }
  return mejor
}

function nombreHitoOComercioGenerico(raw) {
  const n = normalizarTxt(raw)
  if (!n) return true
  return (
    /\bsin\s+nombre\b|\bsin\s+razon\s+social\b/.test(n) ||
    /^(?:no especificado|desconocido|comercio ambulante|puesto semifijo|estacionamiento|local comercial|sanitario publico|edificio c\d|techumbre abierta|techo de contexto|cubierta c\d|barda|lote|predio)/.test(n) ||
    n.length < 3
  )
}

function categoriaDeTexto(actRaw, tags = {}) {
  if (tags.tourism === 'hotel' || tags.tourism === 'guest_house' || /hotel|hospedaje/i.test(actRaw)) return 'hotel'
  if (tags.amenity === 'restaurant' || tags.amenity === 'cafe' || tags.amenity === 'bar' || tags.amenity === 'fast_food' || /restauran|cafeter|alimentos|bebidas|taquer|burr|mariscos|panader|never|cervecer|bar\b/i.test(actRaw)) return 'alimentos'
  if (tags.amenity === 'bank' || tags.amenity === 'atm' || /banca|banco|financier|casa de cambio|credito|seguro/i.test(actRaw)) return 'financiero'
  if (tags.amenity === 'school' || tags.amenity === 'university' || tags.amenity === 'library' || /escuela|educaci|colegio|bibliotec|capacitaci/i.test(actRaw)) return 'educacion'
  if (tags.amenity === 'pharmacy' || tags.healthcare || /farmacia|medic|clinica|hospital|dental|optica|salud/i.test(actRaw)) return 'salud'
  if (/gobierno|administracion publica|iglesia|culto|asociacion|cultura|museo|auditorio|teatro|palacio|congreso|tribunal/i.test(actRaw)) return 'cultura_institucion'
  if (tags.shop || /comercio al por|tienda|boutique|zapater|ferreter|papeler|muebler|joyer|farmacia|super|abarrote|moda|ropa|telas|minisuper/i.test(actRaw)) return 'comercio'
  return 'servicios'
}

function parsearDireccionTexto(raw) {
  const s = String(raw || '').trim()
  if (!s) return null
  const partePrincipal = s.split(',')[0].split('·')[0].trim()
  const limpio = partePrincipal
    .replace(/\b(?:esquina(?:\s+con)?|entre|al\s+(?:sur|norte|este|oeste)\s+de|frente\s+a|junto\s+a)\b.*$/i, '')
    .replace(/^(?:Acera\s+(?:norte|sur|este|oeste|poniente|oriente)\s+d(?:e|el)\s+)/i, '')
    .trim()
  const m = limpio.match(/^(.+?)\s+(\d+[A-Za-z]?(?:-[A-Za-z0-9]+)?)$/)
  if (m) {
    const info = normalizarCalleInfo(m[1])
    const num = limpiarNumeroExterior(m[2])
    if (info.key && num) return { calle: info.calle, corta: info.corta, calleKey: info.key, numero: num }
  }
  const info = normalizarCalleInfo(limpio)
  if (info.key) return { calle: info.calle, corta: info.corta, calleKey: info.key, numero: '' }
  return null
}

// Mapa de agrupacion de cuerpos de entorno en hitos logicos (exactamente los 9 hitos de PAC)
const GRUPO_HITO_POR_CUERPO = new Map()
for (let i = 1; i <= 10; i++) {
  GRUPO_HITO_POR_CUERPO.set(`OLA-A-C39-H${String(i).padStart(2, '0')}`, {
    key: 'GRP-C39-EL-PARIAN',
    cuadra: 'C39',
    nombre: 'Edificio El Parián',
  })
}
for (const cid of ['OLA-A-C41-H01', 'OLA-A-C41-H02']) {
  GRUPO_HITO_POR_CUERPO.set(cid, {
    key: 'GRP-C41-MERCADO',
    cuadra: 'C41',
    nombre: 'Mercado Municipal No. 1 José María Pino Suárez',
  })
}
for (let i = 1; i <= 8; i++) {
  GRUPO_HITO_POR_CUERPO.set(`REV-C42-0${i}`, {
    key: 'GRP-C42-ESCUELA',
    cuadra: 'C42',
    nombre: 'Escuela Primaria Leona Vicario',
  })
}
GRUPO_HITO_POR_CUERPO.set('AER-C44-M01', {
  key: 'GRP-C44-PARQUE',
  cuadra: 'C44',
  nombre: 'Parque Leona Vicario',
})
GRUPO_HITO_POR_CUERPO.set('ola_c-C64-palacio-mun-1', {
  key: 'GRP-C64-PALACIO-MUN',
  cuadra: 'C64',
  nombre: 'Palacio Municipal de Hermosillo',
})
for (const cid of [
  'ola_c-C65-catedral-nave-1',
  'ola_c-C65-catedral-cupula-1',
  'ola_c-C65-catedral-torre-n-1',
  'ola_c-C65-catedral-torre-s-1',
]) {
  GRUPO_HITO_POR_CUERPO.set(cid, {
    key: 'GRP-C65-CATEDRAL',
    cuadra: 'C65',
    nombre: 'Catedral Metropolitana de Hermosillo',
  })
}
GRUPO_HITO_POR_CUERPO.set('ola_c-C65-kiosco', {
  key: 'GRP-C65-KIOSCO',
  cuadra: 'C65',
  nombre: 'Kiosco · Plaza Zaragoza',
})
for (let i = 1; i <= 4; i++) {
  GRUPO_HITO_POR_CUERPO.set(`ola_c-C67-palacio-gob-${i}-1`, {
    key: 'GRP-C67-PALACIO-GOB',
    cuadra: 'C67',
    nombre: 'Palacio de Gobierno del Estado de Sonora',
  })
}
GRUPO_HITO_POR_CUERPO.set('ola_c-C76-osm-1-1', {
  key: 'GRP-C76-CONGRESO',
  cuadra: 'C76',
  nombre: 'H. Congreso del Estado de Sonora',
})
for (let i = 1; i <= 6; i++) {
  GRUPO_HITO_POR_CUERPO.set(`REV-C76-0${i}`, {
    key: 'GRP-C76-CONGRESO',
    cuadra: 'C76',
    nombre: 'H. Congreso del Estado de Sonora',
  })
}

const gref = leerJson(path.join(ROOT, 'public/levantamiento/ground-reference.json'))
const cuadrasData = leerJson(path.join(ROOT, 'public/levantamiento/cuadras.json'))
const idProv = leerJson(path.join(ROOT, 'public/levantamiento/identificadores-provisionales.json'))
const dirRef = leerJson(path.join(ROOT, 'public/levantamiento/direcciones-referencias.json'))
const mzaGeo = leerJson(path.join(ROOT, 'public/expansion-pac/manzanas-inegi-pac.geojson'))
const indicePac = leerJson(path.join(ROOT, 'public/recorrido/indice-pac.json'))
const gmapVerif = leerJson(path.join(ROOT, 'datos-fuente/verificacion-google-maps-pac.json'))
const negComprobados = leerJson(path.join(ROOT, 'datos-fuente/negocios-comprobados-pac.json'))

const denueRows = leerJson(path.join(TMP_FUENTES, 'denue_pac.json'))
const inegiFm = leerJson(path.join(TMP_FUENTES, 'inegi_fm_pac.json'))
const osmPac = leerJson(path.join(TMP_FUENTES, 'osm_pac.json'))
const nucleoPolys = leerJson(path.join(TMP_FUENTES, 'nucleo_polys.json'))
const arcgisPointAddr = leerJson(path.join(TMP_FUENTES, 'arcgis_pac.json'))
const arcgisPoi = leerJson(path.join(TMP_FUENTES, 'arcgis_poi_pac.json'))

const ox = gref.origin.lon
const oz = gref.origin.lat
const mx = gref.metersPerDegree.x
const mz = gref.metersPerDegree.z
const localAGeo = ([x, z]) => [ox + x / mx, oz - z / mz]

// 1. Construir poligonos y calles oficiales de las 80 cuadras
const cuadras = new Map()
for (const b of cuadrasData.blocks || []) {
  const bl = b.boundaryLocal
  const ringLocal = bl.type === 'MultiPolygon' ? bl.coordinates[0][0] : bl.coordinates[0]
  const ring = ringLocal.map(localAGeo)
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length
  const cy = ring.reduce((s, p) => s + p[1], 0) / ring.length
  cuadras.set(b.id, {
    cuadra_id: b.id,
    cvegeo: b.cvegeo || null,
    zona: 'zona_nucleo',
    ola: 'nucleo',
    nombre: b.name || `Cuadra ${b.id}`,
    numero_tablero: b.displayNumber || null,
    ring,
    cx: Number(cx.toFixed(6)),
    cy: Number(cy.toFixed(6)),
    calles_frente_raw: [...(b.nearbyStreets || [])],
  })
}
for (const feat of mzaGeo.features || []) {
  const p = feat.properties || {}
  const g = feat.geometry || {}
  const ring = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]
  const cx = p.cx ?? ring.reduce((s, pt) => s + pt[0], 0) / ring.length
  const cy = p.cy ?? ring.reduce((s, pt) => s + pt[1], 0) / ring.length
  cuadras.set(p.id, {
    cuadra_id: p.id,
    cvegeo: p.cvegeo || null,
    zona: 'entorno_pac',
    ola: p.ola || 'ola_a',
    nombre: p.nombre || `Manzana ${p.id}`,
    numero_tablero: null,
    area_pac_m2: p.areaPacM2 ?? null,
    pct_en_pac: p.pctEnPac ?? null,
    ring,
    cx: Number(cx.toFixed(6)),
    cy: Number(cy.toFixed(6)),
    calles_frente_raw: [...(p.calles || [])],
  })
}

for (const fm of inegiFm.fm_rows || []) {
  const bid = fm._cuadra
  const blk = cuadras.get(bid)
  if (!blk) continue
  const vial = [fm.TIPOVIAL, fm.NOMVIAL].filter(Boolean).join(' ').trim()
  if (vial) blk.calles_frente_raw.push(vial)
}

for (const blk of cuadras.values()) {
  const vista = new Map()
  for (const r of blk.calles_frente_raw) {
    const info = normalizarCalleInfo(r)
    if (info.key && !vista.has(info.key)) vista.set(info.key, info)
  }
  blk.calles_frente = [...vista.values()].map((x) => x.calle)
  blk.calles_frente_info = [...vista.values()]
}

function encontrarCuadraDePunto(lng, lat, preferenciaBid = null, maxDistM = 15) {
  if (preferenciaBid && cuadras.has(preferenciaBid)) {
    const blk = cuadras.get(preferenciaBid)
    const d = distanciaAPoligono(lng, lat, blk.ring, mx, mz)
    if (d <= maxDistM) return { cuadra_id: preferenciaBid, dist_m: d }
  }
  let mejor = { cuadra_id: null, dist_m: Infinity }
  for (const blk of cuadras.values()) {
    const d = distanciaAPoligono(lng, lat, blk.ring, mx, mz)
    if (d < mejor.dist_m) mejor = { cuadra_id: blk.cuadra_id, dist_m: d }
  }
  return mejor.dist_m <= maxDistM ? mejor : null
}

// 2. Construir mapa de 497 unidades logicas (139 Nucleo + 358 Entorno agrupado = 387 cuerpos)
const unidadesMap = new Map()

for (const e of indicePac.edificios || []) {
  const key = `N:${e.edificio}`
  const poly = Array.isArray(nucleoPolys[e.edificio]) && nucleoPolys[e.edificio].length >= 3
    ? nucleoPolys[e.edificio]
    : null
  const numProv = e.numero ?? idProv.numbers?.[e.edificio] ?? null
  unidadesMap.set(key, {
    unidad_key: key,
    cuadra_id: e.cuadra,
    zona: 'zona_nucleo',
    ola: 'nucleo',
    modelo_ids: [e.edificio],
    numero_provisional: numProv,
    polys: poly ? [poly] : [],
    centros_cuerpos: [[e.lng, e.lat]],
    lng: Number(Number(e.lng).toFixed(6)),
    lat: Number(Number(e.lat).toFixed(6)),
    nombres_modelo: [],
    addr_candidates: [],
    neg_signals: [],
    neg_comprobados: [],
    discrepancias_fuentes: [],
  })
}

for (const cuerpo of CUERPOS_ENTORNO) {
  const [id, nombre, , , , xyCm] = cuerpo
  const ring = []
  let sx = 0
  let sy = 0
  const nPts = Math.floor((xyCm || []).length / 2)
  for (let i = 0; i < (xyCm || []).length; i += 2) {
    const pt = localAGeo([xyCm[i] / 100, xyCm[i + 1] / 100])
    ring.push(pt)
    sx += pt[0]
    sy += pt[1]
  }
  const cx = nPts ? sx / nPts : 0
  const cy = nPts ? sy / nPts : 0
  const grp = GRUPO_HITO_POR_CUERPO.get(id)
  const hintMatch = String(id).match(/(C\d\d)/)
  const hintCuadra = grp?.cuadra || (hintMatch && cuadras.has(hintMatch[1]) ? hintMatch[1] : null)
  const matchedBlk = encontrarCuadraDePunto(cx, cy, hintCuadra, 22)
  const cuadraId = grp?.cuadra || matchedBlk?.cuadra_id || hintCuadra
  if (!cuadraId) {
    throw new Error(`No se pudo asignar cuadra a cuerpo de entorno ${id}`)
  }
  const key = grp ? `E:${grp.key}` : `E:${id}`
  if (!unidadesMap.has(key)) {
    const blk = cuadras.get(cuadraId)
    unidadesMap.set(key, {
      unidad_key: key,
      cuadra_id: cuadraId,
      zona: 'entorno_pac',
      ola: blk?.ola || 'ola_a',
      modelo_ids: [],
      numero_provisional: null,
      polys: [],
      centros_cuerpos: [],
      lng: cx,
      lat: cy,
      nombres_modelo: [],
      nombre_hito: grp?.nombre || null,
      addr_candidates: [],
      neg_signals: [],
      neg_comprobados: [],
      discrepancias_fuentes: [],
    })
  }
  const u = unidadesMap.get(key)
  u.modelo_ids.push(id)
  if (ring.length >= 3) u.polys.push(ring)
  if (cx && cy) u.centros_cuerpos.push([cx, cy])
  if (nombre && !nombreHitoOComercioGenerico(nombre)) u.nombres_modelo.push(nombre)
}

// Recalcular centroide de unidades agrupadas y asignar unidad_id estable ordenado por cuadra + key
const unidades = [...unidadesMap.values()].sort((a, b) =>
  a.cuadra_id !== b.cuadra_id
    ? a.cuadra_id.localeCompare(b.cuadra_id)
    : a.unidad_key.localeCompare(b.unidad_key),
)
const contadorPorCuadra = new Map()
for (const u of unidades) {
  if (u.zona === 'entorno_pac' && u.centros_cuerpos.length > 0) {
    const n = u.centros_cuerpos.length
    u.lng = Number((u.centros_cuerpos.reduce((s, p) => s + p[0], 0) / n).toFixed(6))
    u.lat = Number((u.centros_cuerpos.reduce((s, p) => s + p[1], 0) / n).toFixed(6))
  }
  const nextIdx = (contadorPorCuadra.get(u.cuadra_id) || 0) + 1
  contadorPorCuadra.set(u.cuadra_id, nextIdx)
  u.unidad_id = `PAC-${u.cuadra_id}-${String(nextIdx).padStart(2, '0')}`
}

const unidadesPorCuadra = new Map()
const unidadPorKey = new Map()
const unidadPorModeloId = new Map()
for (const u of unidades) {
  unidadPorKey.set(u.unidad_key, u)
  for (const mid of u.modelo_ids) unidadPorModeloId.set(mid, u)
  if (!unidadesPorCuadra.has(u.cuadra_id)) unidadesPorCuadra.set(u.cuadra_id, [])
  unidadesPorCuadra.get(u.cuadra_id).push(u)
}

function distUnidadM(u, lng, lat) {
  if (u.polys.length > 0) {
    let best = Infinity
    for (const ring of u.polys) {
      const d = distanciaAPoligono(lng, lat, ring, mx, mz)
      if (d < best) best = d
    }
    return best
  }
  return distanciaM(u.lng, u.lat, lng, lat, mx, mz)
}

function mejorUnidadEnCuadra(bid, lng, lat, maxDist = 14) {
  const lista = unidadesPorCuadra.get(bid) || []
  let bestU = null
  let bestD = Infinity
  for (const u of lista) {
    const dPoly = distUnidadM(u, lng, lat)
    const dCent = distanciaM(u.lng, u.lat, lng, lat, mx, mz)
    const d = dPoly === 0 ? dCent * 0.001 : dPoly
    if (dPoly <= maxDist && d < bestD) {
      bestD = d
      bestU = { unit: u, distPoly: dPoly, distCent: dCent }
    }
  }
  return bestU
}

// 3. Indexar señales por fuente para cada unidad

// 3a. Verificacion visual Google Maps (datos-fuente/verificacion-google-maps-pac.json)
const gmapPorKey = new Map()
for (const h of gmapVerif.hitos || []) {
  const u = unidadPorKey.get(h.unidad_key)
  if (!u) continue
  gmapPorKey.set(u.unidad_key, h)
  if (h.calle_normalizada) {
    const info = normalizarCalleInfo(h.calle_normalizada)
    const num = limpiarNumeroExterior(h.numero_exterior)
    u.addr_candidates.push({
      fuente: 'google_maps_visual',
      proveedor: 'google_maps',
      calle: info.calle,
      corta: h.calle_corta || info.corta,
      calleKey: info.key,
      numero: num,
      peso: num ? 3.2 : 1.5,
      nota: h.observacion || '',
    })
  }
  if (h.nombre_lugar && !nombreHitoOComercioGenerico(h.nombre_lugar)) {
    u.nombre_hito = u.nombre_hito || h.nombre_lugar
  }
}

// 3b. Manual referencias (direcciones-referencias.json)
for (const [refId, val] of Object.entries(dirRef.registros || {})) {
  const targetId = refId === 'EB-SW-CLUB' || refId === 'EB-SW-COLEGIO' ? 'EB-SW' : refId
  const u = unidadPorModeloId.get(targetId)
  if (!u) continue
  const parsed = parsearDireccionTexto(val.direccion)
  const hipotetico = /hipotet|por confirmar|por verificar/i.test(`${val.nombre || ''} ${val.estado || ''} ${val.direccion || ''}`)
  if (parsed && parsed.calleKey) {
    u.addr_candidates.push({
      fuente: 'manual_referencias',
      proveedor: 'manual',
      calle: parsed.calle,
      corta: parsed.corta,
      calleKey: parsed.calleKey,
      numero: hipotetico ? '' : parsed.numero,
      peso: parsed.numero && !hipotetico ? 2.6 : 0.9,
      hipotetico,
      secundario: refId === 'EB-SW-COLEGIO' || refId === 'EB-SW-CLUB',
    })
  }
}

// 3c. DENUE Nov 2026 (ajuste espacial estricto al poligono de cuadra <= 5 m y unidad <= 14 m)
let denueEmparejados = 0
for (const d of denueRows) {
  if (!Number.isFinite(d.lng) || !Number.isFinite(d.lat)) continue
  const blk = encontrarCuadraDePunto(d.lng, d.lat, null, 5.0)
  if (!blk) continue
  const hit = mejorUnidadEnCuadra(blk.cuadra_id, d.lng, d.lat, 15.0)
  if (!hit) continue
  denueEmparejados++
  const u = hit.unit
  const rawCalle = [d.tipo_vial, d.nom_vial].filter(Boolean).join(' ').trim()
  const info = normalizarCalleInfo(rawCalle)
  const num = limpiarNumeroExterior(
    d.numero_ext && d.letra_ext && /^\d+$/.test(String(d.numero_ext).trim()) && /^[A-Za-z]$/.test(String(d.letra_ext).trim())
      ? `${d.numero_ext}-${d.letra_ext}`
      : d.numero_ext,
  )
  if (info.key && num) {
    u.addr_candidates.push({
      fuente: 'denue_2026',
      proveedor: 'denue',
      calle: info.calle,
      corta: info.corta,
      calleKey: info.key,
      numero: num,
      peso: 1.85,
    })
  } else if (info.key) {
    u.addr_candidates.push({
      fuente: 'denue_2026',
      proveedor: 'denue',
      calle: info.calle,
      corta: info.corta,
      calleKey: info.key,
      numero: '',
      peso: 0.4,
    })
  }
  const nom = String(d.nom_estab || '').trim()
  if (nom && !nombreHitoOComercioGenerico(nom)) {
    u.neg_signals.push({
      fuente: 'denue_2026',
      proveedor: 'denue',
      nombre: nom,
      normNombre: normalizarTxt(nom),
      categoria: categoriaDeTexto(d.nombre_act || nom),
      actividad: d.nombre_act || '',
      numero_ext: num || null,
    })
  }
}

// 3d. ArcGIS PointAddress deduplicado 1:1 (1 punto unico por lote ganador dentro <= 12 m)
const arcUnicos = new Map()
for (const [k, v] of Object.entries(arcgisPointAddr || {})) {
  if (!v || !v.Address || !Number.isFinite(v.x) || !Number.isFinite(v.y)) continue
  const addNum = limpiarNumeroExterior(v.AddNum)
  if (!addNum) continue
  const calleStr = String(v.Address).replace(new RegExp(`\\s+${addNum.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i'), '').trim()
  const info = normalizarCalleInfo(calleStr)
  if (!info.key) continue
  const dedupKey = `${info.key}|${addNum}|${v.x.toFixed(5)}|${v.y.toFixed(5)}`
  if (!arcUnicos.has(dedupKey)) {
    arcUnicos.set(dedupKey, { info, addNum, x: v.x, y: v.y })
  }
}
for (const item of arcUnicos.values()) {
  const blk = encontrarCuadraDePunto(item.x, item.y, null, 4.5)
  if (!blk) continue
  const hit = mejorUnidadEnCuadra(blk.cuadra_id, item.x, item.y, 12.0)
  if (!hit) continue
  hit.unit.addr_candidates.push({
    fuente: 'arcgis_pointaddress',
    proveedor: 'arcgis',
    calle: item.info.calle,
    corta: item.info.corta,
    calleKey: item.info.key,
    numero: item.addNum,
    peso: 1.9,
  })
}

// 3e. ArcGIS POI (accepted === true o deduplicado por coordenada en Congreso)
const poiPorCoord = new Set()
for (const [rawKey, v] of Object.entries(arcgisPoi || {})) {
  if (!v || !v.accepted || !Number.isFinite(v.x) || !Number.isFinite(v.y)) continue
  const mappedKey = rawKey === 'E:ola_c-C76-osm-1-1' ? 'E:GRP-C76-CONGRESO' : rawKey
  const u = unidadPorKey.get(mappedKey)
  if (!u) continue
  const addNum = limpiarNumeroExterior(v.AddNum)
  if (addNum && v.Address) {
    const calleStr = String(v.Address).replace(new RegExp(`\\s+${addNum.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i'), '').trim()
    const info = normalizarCalleInfo(calleStr)
    if (info.key) {
      u.addr_candidates.push({
        fuente: 'arcgis_poi',
        proveedor: 'arcgis',
        calle: info.calle,
        corta: info.corta,
        calleKey: info.key,
        numero: addNum,
        peso: 1.25,
      })
    }
  }
  const pn = String(v.PlaceName || '').trim()
  const coordKey = `${u.unidad_key}|${normalizarTxt(pn)}`
  if (pn && !nombreHitoOComercioGenerico(pn) && !/^\d+$/.test(pn) && !poiPorCoord.has(coordKey)) {
    poiPorCoord.add(coordKey)
    u.neg_signals.push({
      fuente: 'arcgis_poi',
      proveedor: 'arcgis',
      nombre: pn,
      normNombre: normalizarTxt(pn),
      categoria: categoriaDeTexto(`${pn} ${v.Type || ''}`),
      actividad: v.Type || '',
    })
  }
}

// 3f. OSM POIs & addr:housenumber
for (const p of osmPac.pois || []) {
  if (!Number.isFinite(p.lng) || !Number.isFinite(p.lat)) continue
  const tags = p.tags || {}
  const blk = encontrarCuadraDePunto(p.lng, p.lat, null, 5.0)
  if (!blk) continue
  const hit = mejorUnidadEnCuadra(blk.cuadra_id, p.lng, p.lat, 14.0)
  if (!hit) continue
  const u = hit.unit
  const addNum = limpiarNumeroExterior(tags['addr:housenumber'])
  const street = tags['addr:street']
  if (street && addNum) {
    const info = normalizarCalleInfo(street)
    if (info.key) {
      u.addr_candidates.push({
        fuente: 'osm',
        proveedor: 'osm',
        calle: info.calle,
        corta: info.corta,
        calleKey: info.key,
        numero: addNum,
        peso: 2.1,
      })
    }
  }
  const nombre = String(tags.name || '').trim()
  const esLugarComercial = tags.shop || tags.amenity || tags.tourism || tags.office || tags.healthcare || tags.historic || tags.building === 'civic' || tags.building === 'cathedral'
  if (nombre && esLugarComercial && !nombreHitoOComercioGenerico(nombre)) {
    u.neg_signals.push({
      fuente: 'osm',
      proveedor: 'osm',
      nombre,
      normNombre: normalizarTxt(nombre),
      categoria: categoriaDeTexto(nombre, tags),
      actividad: tags.amenity || tags.shop || tags.tourism || tags.office || '',
    })
  }
}

// 3g. Entorno nombres propios comerciales/institucionales (como señal de entorno)
for (const u of unidades) {
  for (const nom of u.nombres_modelo || []) {
    if (!nombreHitoOComercioGenerico(nom)) {
      u.neg_signals.push({
        fuente: 'modelo_entorno',
        proveedor: 'modelo_pac',
        nombre: nom,
        normNombre: normalizarTxt(nom),
        categoria: categoriaDeTexto(nom),
        actividad: '',
      })
    }
  }
}

// 3h. Negocios comprobados con foto (datos-fuente/negocios-comprobados-pac.json)
for (const n of negComprobados.negocios || []) {
  const u = unidadPorKey.get(n.unidad_key) || unidadPorModeloId.get(n.unidad_key?.replace(/^N:|^E:/, ''))
  if (!u) {
    throw new Error(`Negocio comprobado sin unidad destino: ${n.unidad_key} (${n.nombre})`)
  }
  u.neg_comprobados.push(n)
}

// 4. Preindexar calles OSM para respaldar frentes cuando una unidad no tenga candidatos numerados
const osmStreetsByKey = new Map()
for (const st of osmPac.streets || []) {
  const info = normalizarCalleInfo(st.name)
  if (!info.key || !Array.isArray(st.coords) || st.coords.length < 2) continue
  if (!osmStreetsByKey.has(info.key)) osmStreetsByKey.set(info.key, { info, polylines: [] })
  osmStreetsByKey.get(info.key).polylines.push(st.coords)
}

function calleMasCercanaDeUnidad(u) {
  const blk = cuadras.get(u.cuadra_id)
  const frenteKeys = new Set((blk?.calles_frente_info || []).map((x) => x.key))
  let best = null
  let bestDist = Infinity
  for (const [k, obj] of osmStreetsByKey.entries()) {
    if (frenteKeys.size > 0 && !frenteKeys.has(k)) continue
    for (const coords of obj.polylines) {
      const d = distanciaASegmentosPolyline(u.lng, u.lat, coords, mx, mz)
      if (d < bestDist) {
        bestDist = d
        best = obj.info
      }
    }
  }
  if (!best && blk?.calles_frente_info?.length) best = blk.calles_frente_info[0]
  return best
}

// 5. Resolver direccion canonica de cada unidad y detectar discrepancias
const sitConPano = (indicePac.sitios || []).filter((s) => s.pano && Number.isFinite(s.lng) && Number.isFinite(s.lat))
function encontrarPanoCercano(lng, lat, preferidoId = null) {
  if (preferidoId) return preferidoId
  let best = null
  let bestD = Infinity
  for (const s of sitConPano) {
    const d = distanciaM(lng, lat, s.lng, s.lat, mx, mz)
    if (d < bestD) {
      bestD = d
      best = s.id
    }
  }
  return bestD <= 80 ? best : null
}

for (const u of unidades) {
  const conNumero = u.addr_candidates.filter((c) => Boolean(c.numero))
  const gmap = gmapPorKey.get(u.unidad_key)
  let chosenCalle = null
  let chosenNum = null
  let numerosLocales = []
  let fuentesDir = []
  let confianza = 'solo_esquina_o_sin_numero'

  if (conNumero.length > 0) {
    // Agrupar por (calleKey, numero) y calcular puntaje honesto por diversidad de proveedores
    const grupos = new Map()
    for (const c of conNumero) {
      const gk = `${c.calleKey}|${c.numero}`
      if (!grupos.has(gk)) {
        grupos.set(gk, {
          calle: c.calle,
          corta: c.corta,
          calleKey: c.calleKey,
          numero: c.numero,
          score: 0,
          proveedores: new Set(),
          fuentes: new Set(),
          todosHipoteticos: true,
        })
      }
      const g = grupos.get(gk)
      g.proveedores.add(c.proveedor)
      g.fuentes.add(c.fuente)
      if (!c.hipotetico) g.todosHipoteticos = false
      g.score += c.peso
    }
    for (const g of grupos.values()) {
      g.score += (g.proveedores.size - 1) * 1.6
      if (g.proveedores.has('google_maps')) g.score += 1.5
    }
    const ordenados = [...grupos.values()].sort((a, b) => b.score - a.score)
    const ganador = ordenados[0]

    // Detectar discrepancias reales entre fuentes distintas sobre la misma calle o distinta
    const vistosOtros = new Set()
    for (let i = 1; i < ordenados.length; i++) {
      const otro = ordenados[i]
      if (otro.calleKey === ganador.calleKey && otro.numero !== ganador.numero) {
        const msg = `Fuentes indican también ${otro.corta} ${otro.numero} (${[...otro.fuentes].join(', ')})`
        if (!vistosOtros.has(msg)) {
          vistosOtros.add(msg)
          u.discrepancias_fuentes.push(msg)
        }
      } else if (otro.calleKey !== ganador.calleKey) {
        const msg = `Frente alterno / esquina en ${otro.corta} ${otro.numero} (${[...otro.fuentes].join(', ')})`
        if (!vistosOtros.has(msg)) {
          vistosOtros.add(msg)
          u.discrepancias_fuentes.push(msg)
        }
      }
    }

    // Numeros locales en la misma calle ganadora (p. ej. multi-locales 27 y 29)
    const numsMismaCalle = ordenados.filter((g) => g.calleKey === ganador.calleKey && !g.todosHipoteticos)
    const unicosNums = [...new Set((numsMismaCalle.length ? numsMismaCalle : [ganador]).map((g) => g.numero))]
    unicosNums.sort((a, b) => (extraerNumBase(a) || 0) - (extraerNumBase(b) || 0))
    numerosLocales = unicosNums

    chosenCalle = { calle: ganador.calle, corta: ganador.corta, key: ganador.calleKey }
    // Si hay multiples locales en el mismo frente separados por <= 6 (todos enteros puros distintos), mostrar rango compacto
    const soloEnteros = unicosNums.every((x) => /^\d+$/.test(x))
    const bases = unicosNums.map(extraerNumBase).filter((n) => n !== null)
    const minBase = bases.length ? Math.min(...bases) : null
    const maxBase = bases.length ? Math.max(...bases) : null
    if (
      soloEnteros &&
      unicosNums.length >= 2 &&
      unicosNums.length <= 4 &&
      bases.length === unicosNums.length &&
      minBase !== null &&
      maxBase !== null &&
      minBase < maxBase &&
      maxBase - minBase <= 6
    ) {
      chosenNum = `${minBase}–${maxBase}`
    } else {
      chosenNum = ganador.numero
    }

    fuentesDir = [...new Set(ordenados.filter((g) => g.calleKey === ganador.calleKey).flatMap((g) => [...g.fuentes]))]
    const baseGanadora = extraerNumBase(ganador.numero)
    const proveedoresMismaBase = new Set(
      ordenados
        .filter((g) => g.calleKey === ganador.calleKey && (g.numero === ganador.numero || (baseGanadora !== null && extraerNumBase(g.numero) === baseGanadora)))
        .flatMap((g) => [...g.proveedores]),
    )
    if (proveedoresMismaBase.size >= 2 || (proveedoresMismaBase.has('google_maps') && conNumero.length >= 1)) {
      confianza = 'confirmada_multifuente'
    } else {
      confianza = 'referencia_fuente_unica'
    }
  } else {
    const sinNumCalle = u.addr_candidates.find((c) => c.calleKey)
    const cerca = calleMasCercanaDeUnidad(u)
    chosenCalle = sinNumCalle ? { calle: sinNumCalle.calle, corta: sinNumCalle.corta, key: sinNumCalle.calleKey } : cerca
    fuentesDir = [...new Set(u.addr_candidates.map((c) => c.fuente))]
    if (!fuentesDir.length && chosenCalle) fuentesDir = ['inegi_marco_geoestadistico']
    confianza = 'solo_esquina_o_sin_numero'
  }

  // 6. Negocios en 3 niveles estrictos de comprobacion
  const negociosPorNombre = new Map()
  const agregarNegocio = (key, payload) => {
    const prev = negociosPorNombre.get(key)
    const rango = { comprobado_foto: 3, consolidado_multifuente: 2, registrado_denue: 1 }
    if (!prev || rango[payload.verificacion_foto] > rango[prev.verificacion_foto]) {
      negociosPorNombre.set(key, payload)
    } else if (prev && payload.fuentes) {
      prev.fuentes = [...new Set([...prev.fuentes, ...payload.fuentes])]
      if (!prev.foto_evidencia && payload.foto_evidencia) prev.foto_evidencia = payload.foto_evidencia
      if (!prev.pano_id && payload.pano_id) prev.pano_id = payload.pano_id
      if (!prev.nota_visual && payload.nota_visual) prev.nota_visual = payload.nota_visual
    }
  }

  // Tier 1: comprobado_foto (estrictamente verificados visualmente)
  let preferidoPano = null
  for (const nc of u.neg_comprobados) {
    if (!preferidoPano && nc.pano_id) preferidoPano = nc.pano_id
    agregarNegocio(normalizarTxt(nc.nombre), {
      nombre: nc.nombre,
      categoria: nc.categoria || 'comercio',
      verificacion_foto: 'comprobado_foto',
      fuente_foto: nc.fuente_foto || 'foto_repo',
      foto_evidencia: nc.foto_evidencia || null,
      pano_id: nc.pano_id || null,
      nota_visual: nc.nota_visual || null,
      fuentes: [nc.fuente_foto || 'foto_repo'],
    })
  }

  // Tier 2 y 3: agrupar señales DENUE / OSM / ArcGIS POI / modelo_entorno
  const gruposNeg = new Map()
  for (const sig of u.neg_signals) {
    if (!sig.normNombre || nombreHitoOComercioGenerico(sig.nombre)) continue
    // Buscar coincidencia parcial dentro de la misma unidad para consolidar variantes ("OXXO" vs "CADENA COMERCIAL OXXO")
    let claveMatch = null
    for (const [k, g] of gruposNeg.entries()) {
      if (k === sig.normNombre || (k.length >= 5 && sig.normNombre.includes(k)) || (sig.normNombre.length >= 5 && k.includes(sig.normNombre))) {
        claveMatch = k
        break
      }
    }
    const targetKey = claveMatch || sig.normNombre
    if (!gruposNeg.has(targetKey)) {
      gruposNeg.set(targetKey, {
        nombre: sig.nombre,
        categoria: sig.categoria,
        actividad: sig.actividad || '',
        proveedores: new Set(),
        fuentes: new Set(),
      })
    }
    const g = gruposNeg.get(targetKey)
    g.proveedores.add(sig.proveedor)
    g.fuentes.add(sig.fuente)
    // Preferir nombre de OSM o ArcGIS POI o Modelo si es mas corto/legible que razon social DENUE en MAYUSCULAS
    if ((sig.proveedor === 'osm' || sig.proveedor === 'arcgis' || sig.proveedor === 'modelo_pac') && sig.nombre.length <= 52) {
      g.nombre = sig.nombre
    }
  }

  for (const [k, g] of gruposNeg.entries()) {
    // Evitar duplicar si ya quedo comprobado_foto con nombre similar
    let yaFoto = false
    for (const fk of negociosPorNombre.keys()) {
      if (fk === k || (fk.length >= 5 && k.includes(fk)) || (k.length >= 5 && fk.includes(k))) {
        yaFoto = true
        break
      }
    }
    if (yaFoto) continue
    if (g.proveedores.size >= 2) {
      agregarNegocio(k, {
        nombre: g.nombre,
        categoria: g.categoria || 'comercio',
        verificacion_foto: 'consolidado_multifuente',
        fuente_foto: null,
        foto_evidencia: null,
        pano_id: null,
        nota_visual: g.actividad || `Coincidencia en ${[...g.proveedores].join(' + ')}`,
        fuentes: [...g.fuentes],
      })
    } else if (g.proveedores.has('denue')) {
      agregarNegocio(k, {
        nombre: g.nombre,
        categoria: g.categoria || 'comercio',
        verificacion_foto: 'registrado_denue',
        fuente_foto: null,
        foto_evidencia: null,
        pano_id: null,
        nota_visual: g.actividad || 'Registro INEGI DENUE Nov 2026',
        fuentes: [...g.fuentes],
      })
    }
  }

  // Ordenar negocios: primero comprobado_foto, luego consolidado_multifuente, luego registrado_denue
  const rangoVerif = { comprobado_foto: 3, consolidado_multifuente: 2, registrado_denue: 1 }
  u.negocios = [...negociosPorNombre.values()].sort(
    (a, b) => rangoVerif[b.verificacion_foto] - rangoVerif[a.verificacion_foto] || a.nombre.localeCompare(b.nombre, 'es'),
  )

  const blk = cuadras.get(u.cuadra_id)
  const calleStr = chosenCalle?.calle || (blk?.calles_frente?.[0] || `Cuadra ${u.cuadra_id}`)
  const calleCorta = chosenCalle?.corta || normalizarCalleInfo(calleStr).corta || u.cuadra_id
  const esHito = Boolean(u.nombre_hito || (gmap && gmap.nombre_lugar))
  const nombreLugar = u.nombre_hito || gmap?.nombre_lugar || null

  let etiquetaCorta = ''
  let direccionCompleta = ''
  if (chosenNum) {
    etiquetaCorta = `${calleCorta} ${chosenNum}`
    direccionCompleta = `${calleStr} ${chosenNum}, Centro, C.P. 83000, Hermosillo, Son.`
  } else if (gmap?.etiqueta_corta) {
    etiquetaCorta = gmap.etiqueta_corta
    direccionCompleta = `${nombreLugar || gmap.etiqueta_corta} · ${calleStr} S/N, Centro, C.P. 83000, Hermosillo, Son.`
  } else if (nombreLugar) {
    etiquetaCorta = nombreLugar.length > 38 ? `${nombreLugar.slice(0, 36)}…` : nombreLugar
    direccionCompleta = `${nombreLugar} · ${calleStr} S/N, Centro, C.P. 83000, Hermosillo, Son.`
  } else if (u.negocios.length > 0 && u.negocios[0].verificacion_foto === 'comprobado_foto') {
    etiquetaCorta = `${calleCorta} · ${u.negocios[0].nombre.slice(0, 22)}`
    direccionCompleta = `${calleStr} S/N (${u.cuadra_id}), Centro, C.P. 83000, Hermosillo, Son.`
  } else {
    etiquetaCorta = `${u.cuadra_id} · ${calleCorta}`
    direccionCompleta = `${calleStr} S/N (${u.cuadra_id}), Centro, C.P. 83000, Hermosillo, Son.`
  }

  u.calle = calleStr
  u.calle_corta = calleCorta
  u.calle_key = chosenCalle?.key || normalizarTxt(calleCorta)
  u.numero_exterior = chosenNum || null
  u.numeros_locales = numerosLocales
  u.direccion_completa = direccionCompleta
  u.etiqueta_corta = etiquetaCorta
  u.nombre_lugar = nombreLugar
  u.es_hito = esHito
  u.confianza = confianza
  u.fuentes_direccion = fuentesDir
  u.pano_id = encontrarPanoCercano(u.lng, u.lat, preferidoPano)
  u.catastro = {
    estatus: 'pendiente',
    claves_catastrales: [],
    direccion_catastral: null,
    fecha_cruce: null,
    archivo_fuente: null,
    discrepancia_detectada: false,
    alias_anteriores: [],
  }
}

// 7. Chequeo automatico de paridad par/impar por cara de cuadra (cuadra_id + calle_key)
const caras = new Map()
for (const u of unidades) {
  if (!u.numero_exterior || !u.calle_key) continue
  const ck = `${u.cuadra_id}|${u.calle_key}`
  if (!caras.has(ck)) caras.set(ck, [])
  caras.get(ck).push(u)
}
for (const lista of caras.values()) {
  if (lista.length < 3) continue
  let pares = 0
  let impares = 0
  for (const u of lista) {
    const n = extraerNumBase(u.numero_exterior)
    if (n === null) continue
    if (n % 2 === 0) pares++
    else impares++
  }
  if (pares >= 2 && impares === 1) {
    for (const u of lista) {
      const n = extraerNumBase(u.numero_exterior)
      if (n !== null && n % 2 === 1) {
        u.discrepancias_fuentes.push(`Revisar paridad en campo/catastro: frente mayormente par en ${u.calle_corta} (${u.cuadra_id})`)
      }
    }
  } else if (impares >= 2 && pares === 1) {
    for (const u of lista) {
      const n = extraerNumBase(u.numero_exterior)
      if (n !== null && n % 2 === 0) {
        u.discrepancias_fuentes.push(`Revisar paridad en campo/catastro: frente mayormente impar en ${u.calle_corta} (${u.cuadra_id})`)
      }
    }
  }
}

// Limpiar propiedades pesadas internas antes de serializar
const cuadrasSalida = [...cuadras.values()]
  .sort((a, b) => a.cuadra_id.localeCompare(b.cuadra_id))
  .map((c) => {
    const units = unidadesPorCuadra.get(c.cuadra_id) || []
    return {
      cuadra_id: c.cuadra_id,
      cvegeo: c.cvegeo,
      zona: c.zona,
      ola: c.ola,
      nombre: c.nombre,
      numero_tablero: c.numero_tablero,
      cx: c.cx,
      cy: c.cy,
      calles_frente: c.calles_frente,
      total_unidades: units.length,
      con_numero: units.filter((u) => Boolean(u.numero_exterior)).length,
      con_negocios: units.filter((u) => u.negocios.length > 0).length,
      negocios_comprobados_foto: units.reduce(
        (s, u) => s + u.negocios.filter((n) => n.verificacion_foto === 'comprobado_foto').length,
        0,
      ),
    }
  })

const unidadesSalida = unidades.map((u) => ({
  unidad_id: u.unidad_id,
  unidad_key: u.unidad_key,
  cuadra_id: u.cuadra_id,
  zona: u.zona,
  ola: u.ola,
  modelo_ids: u.modelo_ids,
  numero_provisional: u.numero_provisional,
  lng: u.lng,
  lat: u.lat,
  calle: u.calle,
  calle_corta: u.calle_corta,
  numero_exterior: u.numero_exterior,
  numeros_locales: u.numeros_locales,
  direccion_completa: u.direccion_completa,
  etiqueta_corta: u.etiqueta_corta,
  nombre_lugar: u.nombre_lugar,
  es_hito: u.es_hito,
  confianza: u.confianza,
  fuentes_direccion: u.fuentes_direccion,
  discrepancias_fuentes: u.discrepancias_fuentes,
  negocios: u.negocios,
  pano_id: u.pano_id,
  catastro: u.catastro,
}))

const resumenNegocios = {
  unidades_con_negocio: unidadesSalida.filter((u) => u.negocios.length > 0).length,
  total_negocios: unidadesSalida.reduce((s, u) => s + u.negocios.length, 0),
  comprobado_foto: unidadesSalida.reduce((s, u) => s + u.negocios.filter((n) => n.verificacion_foto === 'comprobado_foto').length, 0),
  consolidado_multifuente: unidadesSalida.reduce((s, u) => s + u.negocios.filter((n) => n.verificacion_foto === 'consolidado_multifuente').length, 0),
  registrado_denue: unidadesSalida.reduce((s, u) => s + u.negocios.filter((n) => n.verificacion_foto === 'registrado_denue').length, 0),
}

const resumen = {
  total_cuadras: cuadrasSalida.length,
  total_unidades: unidadesSalida.length,
  unidades_nucleo: unidadesSalida.filter((u) => u.zona === 'zona_nucleo').length,
  unidades_entorno: unidadesSalida.filter((u) => u.zona === 'entorno_pac').length,
  cuerpos_modelo_nucleo: new Set(unidadesSalida.filter((u) => u.zona === 'zona_nucleo').flatMap((u) => u.modelo_ids)).size,
  cuerpos_modelo_entorno: new Set(unidadesSalida.filter((u) => u.zona === 'entorno_pac').flatMap((u) => u.modelo_ids)).size,
  con_numero_exterior: unidadesSalida.filter((u) => Boolean(u.numero_exterior)).length,
  confirmada_multifuente: unidadesSalida.filter((u) => u.confianza === 'confirmada_multifuente').length,
  referencia_fuente_unica: unidadesSalida.filter((u) => u.confianza === 'referencia_fuente_unica').length,
  solo_esquina_o_sin_numero: unidadesSalida.filter((u) => u.confianza === 'solo_esquina_o_sin_numero').length,
  con_discrepancias: unidadesSalida.filter((u) => u.discrepancias_fuentes.length > 0).length,
  con_pano_360: unidadesSalida.filter((u) => Boolean(u.pano_id)).length,
  negocios: resumenNegocios,
  denue_emparejados: denueEmparejados,
}

const padronSalida = {
  version: 1,
  generado_en: new Date().toISOString().slice(0, 10),
  fuentes: [
    'INEGI DENUE Noviembre 2026 (Sonora)',
    'INEGI Marco Geoestadístico 2025/2026 (Frentes de Manzana 26fm)',
    'Esri ArcGIS World Geocoder (PointAddress + POI)',
    'OpenStreetMap (vialidades y comercios Centro Hermosillo)',
    'Google Maps + Street View + Evidencia fotográfica PAC Amalaya',
    'Referencias documentadas del proyecto (direcciones-referencias.json)',
  ],
  resumen,
  cuadras: cuadrasSalida,
  unidades: unidadesSalida,
}

fs.mkdirSync(path.join(ROOT, 'public/datos'), { recursive: true })
const outJsonPath = path.join(ROOT, 'public/datos/unidades-pac.json')
fs.writeFileSync(outJsonPath, JSON.stringify(padronSalida, null, 2))
const sizeKb = Math.round(fs.statSync(outJsonPath).size / 1024)

// Generar documentacion tecnica y guia operativa en docs/PADRON-DIRECCIONES-PAC.md
const fotosList = unidadesSalida
  .flatMap((u) => u.negocios.filter((n) => n.verificacion_foto === 'comprobado_foto').map((n) => ({ u, n })))
  .slice(0, 80)

const docMd = `# Padrón Maestro de Direcciones y Negocios Consolidados — PAC Amalaya (80 cuadras)

Generado: ${padronSalida.generado_en}  
Archivo de datos: \`public/datos/unidades-pac.json\` (${sizeKb} KB)

## Cobertura real alcanzada (sin números inventados)

| Indicador | Conteo real |
| --- | ---: |
| Cuadras cubiertas (\`C01\`–\`C80\`) | **${resumen.total_cuadras} / 80** |
| Unidades lógicas totales | **${resumen.total_unidades}** (${resumen.unidades_nucleo} Zona Núcleo + ${resumen.unidades_entorno} Entorno PAC) |
| Cuerpos del modelo 3D vinculados | **${resumen.cuerpos_modelo_nucleo}** Núcleo + **${resumen.cuerpos_modelo_entorno}** Entorno (0 huérfanos) |
| Unidades con número exterior real | **${resumen.con_numero_exterior} / ${resumen.total_unidades}** (${Math.round((resumen.con_numero_exterior / resumen.total_unidades) * 1000) / 10}%) |
| Confianza \`confirmada_multifuente\` | **${resumen.confirmada_multifuente}** |
| Confianza \`referencia_fuente_unica\` | **${resumen.referencia_fuente_unica}** |
| Solo esquina / referencia de frente sin número | **${resumen.solo_esquina_o_sin_numero}** |
| Unidades con notas/discrepancias detectadas | **${resumen.con_discrepancias}** |
| Unidades con vista 360° (\`pano_id\`) | **${resumen.con_pano_360}** |
| Inmuebles con negocios/locales mapeados | **${resumenNegocios.unidades_con_negocio}** (**${resumenNegocios.total_negocios}** establecimientos) |
| Negocios \`comprobado_foto\` (verificados con foto) | **${resumenNegocios.comprobado_foto}** |
| Negocios \`consolidado_multifuente\` (2+ fuentes) | **${resumenNegocios.consolidado_multifuente}** |
| Negocios \`registrado_denue\` (INEGI DENUE Nov 2026) | **${resumenNegocios.registrado_denue}** |

## Fuentes trianguladas

1. **INEGI DENUE Noviembre 2026** (ajustado espacialmente dentro de cada manzana \`<= 5 m\` y polígono de edificio \`<= 15 m\`; \`${resumen.denue_emparejados}\` establecimientos enlazados).
2. **INEGI Marco Geoestadístico** (\`26fm\` Frentes de Manzana para los 80 \`cvegeo\`).
3. **Esri ArcGIS World Geocoder** (\`PointAddress\` deduplicado 1:1 por predio + \`POI\`).
4. **OpenStreetMap** (traza vial y comercios del Centro de Hermosillo).
5. **Google Maps, Google Street View y evidencia fotográfica real** del levantamiento Amalaya (\`datos-fuente/verificacion-google-maps-pac.json\` y \`datos-fuente/negocios-comprobados-pac.json\`).
6. **Referencias documentales previas del proyecto** (\`public/levantamiento/direcciones-referencias.json\`).

## Negocios comprobados visualmente mediante fotografía (${resumenNegocios.comprobado_foto})

| Cuadra | Unidad | Dirección | Negocio / institución | Evidencia |
| --- | --- | --- | --- | --- |
${fotosList.map(({ u, n }) => `| ${u.cuadra_id} | \`${u.unidad_id}\` | ${u.etiqueta_corta} | **${n.nombre}** | ${n.fuente_foto}${n.foto_evidencia ? ` (\`${n.foto_evidencia}\`)` : ''}${n.pano_id ? ` · 360° ${n.pano_id}` : ''} |`).join('\n')}

## Fase 2 — Cómo conciliar cuando llegue el padrón de Catastro

Los IDs internos \`unidad_id\` (\`PAC-C30-06\`, etc.) y \`modelo_ids\` (\`ISC-58\`, \`EB-SW\`, etc.) son estables y nunca se sobreescriben. Cuando recibas el archivo de Catastro (JSON, GeoJSON o CSV con columnas como \`clave_catastral\`, \`calle\`, \`numero_exterior\`, \`cuadra_id\`, \`lng\`, \`lat\`):

1. Previsualizar cambios sin modificar el padrón:
\`\`\`bash
node scripts/conciliar-catastro-pac.mjs --entrada ruta/catastro.csv --dry-run
\`\`\`
2. Aplicar oficialmente (promueve la dirección catastral, preserva la anterior en \`catastro.alias_anteriores\` y soporta cruces 1:1, 1:N subdividido y N:1 fusionado):
\`\`\`bash
node scripts/conciliar-catastro-pac.mjs --entrada ruta/catastro.csv --aplicar
\`\`\`
`

fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'docs/PADRON-DIRECCIONES-PAC.md'), docMd)

console.log(JSON.stringify({ ...resumen, sizeKb }, null, 2))
