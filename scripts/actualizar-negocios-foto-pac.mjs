import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizarCalle, normalizarTextoDireccion, resolverUnidadPorModeloId } from '../src/unidades-pac.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const rutaPadron = path.join(ROOT, 'public/datos/unidades-pac.json')
const rutaFoto = path.join(ROOT, 'datos-fuente/negocios-comprobados-pac.json')
const rutaIndice = path.join(ROOT, 'public/recorrido/indice-pac.json')
const rutaDoc = path.join(ROOT, 'docs/PADRON-DIRECCIONES-PAC.md')

const padron = JSON.parse(fs.readFileSync(rutaPadron, 'utf8'))
const fotoCatalogo = JSON.parse(fs.readFileSync(rutaFoto, 'utf8'))
const indicePac = JSON.parse(fs.readFileSync(rutaIndice, 'utf8'))
const sitiosConPano = (indicePac.sitios || []).filter(
  (s) => s.pano && Number.isFinite(s.lng) && Number.isFinite(s.lat),
)
const sitiosPanoValidos = new Set(sitiosConPano.map((s) => s.id))

const REF_LNG = -110.955
const REF_LAT = 29.0765
const MX = 111320 * Math.cos((REF_LAT * Math.PI) / 180)
const MZ = 111320

const EJES_STREET_VIEW_C34_C37 = [
  { id: 'guerrero_norte', cuadras: ['C34', 'C35'], calle: 'Guerrero', a: [-110.953471, 29.080151], b: [-110.953534, 29.080720] },
  { id: 'guerrero_sur', cuadras: ['C36', 'C37'], calle: 'Guerrero', a: [-110.953354, 29.079269], b: [-110.953452, 29.080068] },
  { id: 'noriega_oeste', cuadras: ['C34', 'C37'], calle: 'Dr. Noriega', a: [-110.953754, 29.080087], b: [-110.953498, 29.080105] },
  { id: 'noriega_este', cuadras: ['C35', 'C36'], calle: 'Dr. Noriega', a: [-110.953425, 29.080114], b: [-110.952993, 29.080145] },
  { id: 'morelia_oeste', cuadras: ['C37'], calle: 'Morelia', a: [-110.953711, 29.079197], b: [-110.953388, 29.079213] },
  { id: 'morelia_este', cuadras: ['C36'], calle: 'Morelia', a: [-110.953320, 29.079215], b: [-110.952753, 29.079243] },
]

function calcularStreetViewDirecto(u) {
  if (!Number.isFinite(u?.lng) || !Number.isFinite(u?.lat)) return null
  const deCuadra = EJES_STREET_VIEW_C34_C37.filter((seg) => seg.cuadras.includes(u.cuadra_id))
  if (!deCuadra.length) return null

  const calleNorm = normalizarTextoDireccion(u.calle_corta || u.calle || '')
  const porCalle = deCuadra.filter((seg) => normalizarTextoDireccion(seg.calle) === calleNorm)
  const candidatos = porCalle.length ? porCalle : deCuadra

  let mejor = null
  for (const seg of candidatos) {
    const abx = (seg.b[0] - seg.a[0]) * MX
    const aby = (seg.b[1] - seg.a[1]) * MZ
    const apx = (u.lng - seg.a[0]) * MX
    const apy = (u.lat - seg.a[1]) * MZ
    const denom = abx * abx + aby * aby || 1
    const t = Math.max(0.04, Math.min(0.96, (apx * abx + apy * aby) / denom))
    const svLng = seg.a[0] + t * (seg.b[0] - seg.a[0])
    const svLat = seg.a[1] + t * (seg.b[1] - seg.a[1])
    const d = distMetros(u.lng, u.lat, svLng, svLat)
    if (!mejor || d < mejor.dist) {
      mejor = { seg, svLng, svLat, dist: d }
    }
  }
  if (!mejor) return null

  const dx = (u.lng - mejor.svLng) * MX
  const dy = (u.lat - mejor.svLat) * MZ
  const heading = (Math.round((Math.atan2(dx, dy) * 180) / Math.PI) + 360) % 360
  return {
    lat: Number(mejor.svLat.toFixed(6)),
    lng: Number(mejor.svLng.toFixed(6)),
    heading,
    calle: mejor.seg.calle,
    fuente: 'street_view_directo',
  }
}

function distMetros(lng1, lat1, lng2, lat2) {
  return Math.hypot((lng1 - lng2) * MX, (lat1 - lat2) * MZ)
}

function esNegocioGenericoProhibido(nombre) {
  const norm = normalizarTextoDireccion(nombre)
  if (!norm || norm.length < 3) return true
  return (
    /\bsin\s+nombre\b/.test(norm) ||
    /\bsin\s+razon\s+social\b/.test(norm) ||
    /^(?:no especificado|desconocido|comercio ambulante|puesto semifijo|estacionamiento|local comercial|sanitario publico)$/.test(norm)
  )
}

function compacto(str) {
  return normalizarTextoDireccion(str).replace(/[\s-]+/g, '')
}

function levenshteinCorto(a, b) {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > 2) return 99
  const n = a.length
  const m = b.length
  let prev = Array.from({ length: m + 1 }, (_, j) => j)
  for (let i = 1; i <= n; i++) {
    const curr = [i]
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    prev = curr
  }
  return prev[m]
}

const ALIAS_CANONICOS = [
  ['su super burro', ['super burros']],
  ['enquetucchi', ['enquetuchi']],
  ['la terraza allende', ['la terraza allende restaurante bar']],
  ['despacho juridico', ['despacho de abogados']],
  ['farmacias del ahorro', ['farmacias del ahorro tab hrps pino suarez']],
  ['citibanamex', ['banamex hermosillo son', 'afore banamex']],
  ['coppel canada matamoros', ['coppel tienda departamental elias calles 16']],
  ['isssteson', ['instituto de seguridad y servicios sociales de los trabajadores del estado de sonora']],
  ['sidur', ['secretaria de infraestructura y desarrollo urbano']],
  ['farmacias similares', ['consultorio medico de farmacias similares', 'consultorio medico farmacias similares']],
]

function llaveCanonicaAlias(nombre) {
  const norm = normalizarTextoDireccion(nombre)
  for (const [canon, alts] of ALIAS_CANONICOS) {
    if (norm === canon || norm.includes(canon) || alts.some((a) => norm === a || norm.includes(a))) {
      return canon
    }
  }
  return ''
}

const stopwords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'en', 'con', 'suc', 'sucursal', 'hermosillo', 'hmo', 'centro', 'mexico'])
function tokensClave(nombre) {
  return normalizarTextoDireccion(nombre)
    .split(' ')
    .filter((t) => t.length >= 3 && !stopwords.has(t))
}

function coincideNegocio(aNombre, bNombre) {
  const a = normalizarTextoDireccion(aNombre)
  const b = normalizarTextoDireccion(bNombre)
  if (!a || !b) return false
  if (a === b) return true
  const ca = compacto(aNombre)
  const cb = compacto(bNombre)
  if (ca && ca === cb) return true
  if (ca.length >= 10 && cb.length >= 10 && levenshteinCorto(ca, cb) <= 2) return true
  const aa = llaveCanonicaAlias(aNombre)
  const ab = llaveCanonicaAlias(bNombre)
  if (aa && ab && aa === ab) return true
  if ((a.length >= 5 && b.includes(a)) || (b.length >= 5 && a.includes(b))) return true
  const ta = tokensClave(aNombre)
  const tb = new Set(tokensClave(bNombre))
  if (!ta.length || !tb.size) return false
  const comunes = ta.filter((t) => tb.has(t))
  return comunes.length >= Math.min(2, ta.length, tb.size) && comunes.some((t) => t.length >= 5)
}

const CORRECCIONES_DIRECCION = {
  'N:CH-GA-OXXO': {
    calle: 'Avenida Aquiles Serdán',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    etiqueta_corta: 'C24 · Serdán y Garmendia',
    fuentes_direccion: ['manual_referencias', 'openstreetmap'],
    removerDiscrepanciasRx: /Serd[aá]n 1\b/i,
  },
  'N:C1-01': {
    calle: 'Avenida Álvaro Obregón',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    etiqueta_corta: 'Obregón y Rosales',
    fuentes_direccion: ['manual_referencias'],
    limpiarDiscrepancias: true,
  },
  'N:B2-01': {
    calle: 'Calle Garmendia',
    numero_exterior: '184',
    numeros_locales: ['184'],
    confianza: 'confirmada_multifuente',
    agregarFuente: 'street_view_pac',
  },
  'N:D1-05': {
    calle: 'Calle Pedro Moreno',
    numero_exterior: '35',
    numeros_locales: ['35'],
    confianza: 'confirmada_multifuente',
    nombre_lugar: 'Escuela Primaria Profr. José Lafontaine',
    es_hito: true,
    etiqueta_corta: 'Esc. José Lafontaine · Pedro Moreno 35',
    fuentes_direccion: ['street_view_pac', 'denue_2026'],
  },
  'E:OLA-A-C36-L07': {
    calle: 'Calle Mariano Matamoros',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    fuentes_direccion: ['inegi_marco_geoestadistico'],
  },
  'E:OLA-A-C41-E03': {
    calle: 'Calle Garmendia',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    fuentes_direccion: ['inegi_marco_geoestadistico'],
    retirarNegociosRx: /^china\s*loa$/i,
  },
  'E:OLA-A-C41-L02': {
    calle: 'Avenida Plutarco Elías Calles',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    fuentes_direccion: ['inegi_marco_geoestadistico'],
  },
  'E:AER-C54-A02': {
    calle: 'Avenida Dr. Ignacio Pesqueira',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    fuentes_direccion: ['openstreetmap'],
  },
  'E:AER-C54-A03': {
    calle: 'Avenida Dr. Ignacio Pesqueira',
    numero_exterior: '4',
    numeros_locales: ['4'],
    confianza: 'confirmada_multifuente',
    nombre_lugar: 'Cineteca Sonora',
    es_hito: true,
    etiqueta_corta: 'Cineteca Sonora · Dr. Pesqueira 4',
    fuentes_direccion: ['street_view_pac', 'openstreetmap'],
  },
  'E:ola_c-C54-ed-02': {
    calle: 'Avenida Dr. Ignacio Pesqueira',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    fuentes_direccion: ['openstreetmap'],
  },
  'E:ola_c-C66-ed-02': {
    calle: 'Calle Ignacio Allende',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    fuentes_direccion: ['street_view_pac'],
  },
  'E:ola_c-C72-edificio-bicentenario-1': {
    calle: 'Calle Ignacio Allende',
    numero_exterior: null,
    numeros_locales: [],
    confianza: 'solo_esquina_o_sin_numero',
    nombre_lugar: 'Edificio Bicentenario · Plaza Bicentenario',
    es_hito: true,
    etiqueta_corta: 'Edificio Bicentenario · Allende',
    fuentes_direccion: ['street_view_pac', 'openstreetmap'],
  },
  'E:GRP-C41-MERCADO': {
    etiqueta_corta: 'Mercado Municipal No. 1',
  },
  'E:GRP-C42-ESCUELA': {
    etiqueta_corta: 'Esc. Leona Vicario · Yáñez 12',
  },
  'E:GRP-C64-PALACIO-MUN': {
    etiqueta_corta: 'Palacio Municipal · Hidalgo 14',
  },
  'E:GRP-C67-PALACIO-GOB': {
    etiqueta_corta: 'Palacio de Gobierno · Comonfort 294',
  },
  'E:GRP-C76-CONGRESO': {
    etiqueta_corta: 'Congreso del Estado · Allende 32–36',
  },
  'N:A1-01': {
    nombre_lugar: 'Palacio Federal / Correos de México',
    es_hito: true,
    etiqueta_corta: 'Palacio Federal · Pino Suárez 160',
  },
  'E:ola_c-C80-osm-1-1': {
    etiqueta_corta: 'Supremo Tribunal · Allende 32',
  },
}

// 1. Normalizar calles en cuadras[] y unidades[] (p. ej. "Hofer" / "Doctor Hoefer" -> "Dr. Hoeffer")
for (const c of padron.cuadras || []) {
  const vista = new Map()
  for (const r of c.calles_frente || []) {
    const info = normalizarCalle(r)
    if (info.key && !vista.has(info.key)) vista.set(info.key, info.calle)
  }
  c.calles_frente = [...vista.values()]
}

for (const u of padron.unidades || []) {
  if (/hoef+er|hofer/i.test(`${u.calle || ''} ${u.calle_corta || ''}`)) {
    const info = normalizarCalle(u.calle || u.calle_corta)
    u.calle = info.calle
    u.calle_corta = info.corta
    if (u.numero_exterior) {
      u.etiqueta_corta = `${u.calle_corta} ${u.numero_exterior}`
      u.direccion_completa = `${u.calle} ${u.numero_exterior}, Centro, C.P. 83000, Hermosillo, Son.`
    } else if (/Doctor Hoefer|Hofer/i.test(u.etiqueta_corta || '')) {
      u.etiqueta_corta = `${u.cuadra_id} · ${u.calle_corta}`
      u.direccion_completa = `${u.calle} S/N (${u.cuadra_id}), Centro, C.P. 83000, Hermosillo, Son.`
    }
  }

  // 1b. Retirar negocios genericos prohibidos y aplicar correcciones de direccion verificadas
  u.negocios = (Array.isArray(u.negocios) ? u.negocios : []).filter(
    (n) => !esNegocioGenericoProhibido(n.nombre),
  )

  const corr = CORRECCIONES_DIRECCION[u.unidad_key]
  if (corr) {
    if (corr.retirarNegociosRx) {
      u.negocios = u.negocios.filter((n) => !corr.retirarNegociosRx.test(String(n.nombre || '').trim()))
    }
    if (corr.calle) {
      const info = normalizarCalle(corr.calle)
      u.calle = info.calle
      u.calle_corta = info.corta
    }
    if ('numero_exterior' in corr) u.numero_exterior = corr.numero_exterior
    if ('numeros_locales' in corr) u.numeros_locales = [...corr.numeros_locales]
    if (corr.confianza) u.confianza = corr.confianza
    if (corr.nombre_lugar) u.nombre_lugar = corr.nombre_lugar
    if ('es_hito' in corr) u.es_hito = corr.es_hito
    if (corr.fuentes_direccion) u.fuentes_direccion = [...corr.fuentes_direccion]
    if (corr.agregarFuente && !u.fuentes_direccion.includes(corr.agregarFuente)) {
      u.fuentes_direccion.push(corr.agregarFuente)
    }
    if (corr.limpiarDiscrepancias) u.discrepancias_fuentes = []
    if (corr.removerDiscrepanciasRx && Array.isArray(u.discrepancias_fuentes)) {
      u.discrepancias_fuentes = u.discrepancias_fuentes.filter((d) => !corr.removerDiscrepanciasRx.test(d))
    }
    if (corr.etiqueta_corta) {
      u.etiqueta_corta = corr.etiqueta_corta
    } else if (u.numero_exterior) {
      u.etiqueta_corta = `${u.calle_corta} ${u.numero_exterior}`
    } else {
      u.etiqueta_corta = `${u.cuadra_id} · ${u.calle_corta}`
    }
    if (u.numero_exterior) {
      u.direccion_completa = `${u.calle} ${u.numero_exterior}, Centro, C.P. 83000, Hermosillo, Son.`
    } else if (u.nombre_lugar) {
      u.direccion_completa = `${u.nombre_lugar} · ${u.calle} S/N (${u.cuadra_id}), Centro, C.P. 83000, Hermosillo, Son.`
    } else {
      u.direccion_completa = `${u.calle} S/N (${u.cuadra_id}), Centro, C.P. 83000, Hermosillo, Son.`
    }
  }

  // 1c. Enlazar pano_id faltante hasta 80 m cuando exista en indice-pac, y street_view directo en C34-C37
  if (!u.pano_id && Number.isFinite(u.lng) && Number.isFinite(u.lat)) {
    let bestId = null
    let bestDist = Infinity
    for (const s of sitiosConPano) {
      const d = distMetros(u.lng, u.lat, s.lng, s.lat)
      if (d < bestDist) {
        bestDist = d
        bestId = s.id
      }
    }
    if (bestId && bestDist <= 80) u.pano_id = bestId
  }
  u.street_view = u.pano_id ? null : calcularStreetViewDirecto(u)
}

// 2. Promover / fusionar negocios comprobados con foto desde datos-fuente/negocios-comprobados-pac.json
let promovidos = 0
for (const item of fotoCatalogo.negocios || []) {
  const u =
    (padron.unidades || []).find((x) => x.unidad_key === item.unidad_key) ||
    resolverUnidadPorModeloId(padron.unidades, String(item.unidad_key || '').replace(/^N:|^E:/, ''))
  if (!u) {
    throw new Error(`No se encontró unidad para negocio comprobado: ${item.unidad_key} (${item.nombre})`)
  }
  const panoSeguro = item.pano_id && sitiosPanoValidos.has(item.pano_id) ? item.pano_id : null
  if (!u.pano_id && panoSeguro) u.pano_id = panoSeguro

  u.negocios = Array.isArray(u.negocios) ? u.negocios : []
  const candidatosExistentes = u.negocios.filter((n) => coincideNegocio(n.nombre, item.nombre))
  const fuentesCombinadas = new Set([item.fuente_foto || 'foto_repo'])
  for (const prev of candidatosExistentes) {
    for (const f of prev.fuentes || []) fuentesCombinadas.add(f)
  }

  u.negocios = u.negocios.filter((n) => n.verificacion_foto === 'comprobado_foto' || !coincideNegocio(n.nombre, item.nombre))
  const yaFoto = u.negocios.find((n) => n.verificacion_foto === 'comprobado_foto' && coincideNegocio(n.nombre, item.nombre))
  if (yaFoto) {
    yaFoto.nombre = item.nombre
    if (item.categoria) yaFoto.categoria = item.categoria
    if (item.fuente_foto) yaFoto.fuente_foto = item.fuente_foto
    if ('foto_evidencia' in item) yaFoto.foto_evidencia = item.foto_evidencia || null
    if (panoSeguro) yaFoto.pano_id = panoSeguro
    if (item.nota_visual) yaFoto.nota_visual = item.nota_visual
    yaFoto.fuentes = [...new Set([...(yaFoto.fuentes || []), ...fuentesCombinadas])]
  } else {
    u.negocios.push({
      nombre: item.nombre,
      categoria: item.categoria || 'comercio',
      verificacion_foto: 'comprobado_foto',
      fuente_foto: item.fuente_foto || 'foto_repo',
      foto_evidencia: item.foto_evidencia || null,
      pano_id: panoSeguro,
      nota_visual: item.nota_visual || null,
      fuentes: [...fuentesCombinadas],
    })
    promovidos++
  }
}

// 2b. Deduplicacion final por similitud dentro de cada unidad
const rango = { comprobado_foto: 3, consolidado_multifuente: 2, registrado_denue: 1 }
for (const u of padron.unidades || []) {
  const ordenados = [...(u.negocios || [])].sort(
    (a, b) => (rango[b.verificacion_foto] || 0) - (rango[a.verificacion_foto] || 0) || a.nombre.localeCompare(b.nombre, 'es'),
  )
  const limpios = []
  for (const n of ordenados) {
    const dup = limpios.find((x) => coincideNegocio(x.nombre, n.nombre))
    if (dup) {
      dup.fuentes = [...new Set([...(dup.fuentes || []), ...(n.fuentes || [])])]
      if (!dup.foto_evidencia && n.foto_evidencia) dup.foto_evidencia = n.foto_evidencia
      if (!dup.pano_id && n.pano_id) dup.pano_id = n.pano_id
      if (!dup.nota_visual && n.nota_visual) dup.nota_visual = n.nota_visual
      continue
    }
    limpios.push(n)
  }
  u.negocios = limpios
}

// 3. Recalcular contadores por cuadra y resumen global
const porCuadra = new Map()
for (const u of padron.unidades || []) {
  if (!porCuadra.has(u.cuadra_id)) porCuadra.set(u.cuadra_id, [])
  porCuadra.get(u.cuadra_id).push(u)
}
for (const c of padron.cuadras || []) {
  const units = porCuadra.get(c.cuadra_id) || []
  c.total_unidades = units.length
  c.con_numero = units.filter((u) => Boolean(u.numero_exterior)).length
  c.con_negocios = units.filter((u) => (u.negocios || []).length > 0).length
  c.negocios_comprobados_foto = units.reduce(
    (s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'comprobado_foto').length,
    0,
  )
}

const units = padron.unidades || []
const resumenNeg = {
  unidades_con_negocio: units.filter((u) => (u.negocios || []).length > 0).length,
  total_negocios: units.reduce((s, u) => s + (u.negocios || []).length, 0),
  comprobado_foto: units.reduce((s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'comprobado_foto').length, 0),
  consolidado_multifuente: units.reduce((s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'consolidado_multifuente').length, 0),
  registrado_denue: units.reduce((s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'registrado_denue').length, 0),
}
padron.generado_en = new Date().toISOString().slice(0, 10)
padron.resumen.con_numero_exterior = units.filter((u) => Boolean(u.numero_exterior)).length
padron.resumen.confirmada_multifuente = units.filter((u) => u.confianza === 'confirmada_multifuente').length
padron.resumen.referencia_fuente_unica = units.filter((u) => u.confianza === 'referencia_fuente_unica').length
padron.resumen.solo_esquina_o_sin_numero = units.filter((u) => u.confianza === 'solo_esquina_o_sin_numero').length
padron.resumen.con_discrepancias = units.filter((u) => (u.discrepancias_fuentes || []).length > 0).length
padron.resumen.con_pano_360 = units.filter((u) => Boolean(u.pano_id)).length
padron.resumen.con_street_view_directo = units.filter((u) => Boolean(!u.pano_id && u.street_view)).length
padron.resumen.con_vista_360 = units.filter((u) => Boolean(u.pano_id || u.street_view)).length
padron.resumen.negocios = resumenNeg

fs.writeFileSync(rutaPadron, JSON.stringify(padron, null, 2))
const sizeKb = Math.round(fs.statSync(rutaPadron).size / 1024)

const fotosList = units.flatMap((u) =>
  (u.negocios || []).filter((n) => n.verificacion_foto === 'comprobado_foto').map((n) => ({ u, n })),
)

const resumen = padron.resumen
const docMd = `# Padrón Maestro de Direcciones y Negocios Consolidados — PAC Amalaya (80 cuadras)

Generado: ${padron.generado_en}  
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
| Unidades con vista 360° total | **${resumen.con_vista_360} / ${resumen.total_unidades}** (${Math.round((resumen.con_vista_360 / resumen.total_unidades) * 1000) / 10}% · ${resumen.con_pano_360} recorrido PAC + ${resumen.con_street_view_directo} Street View directo C34–C37) |
| Inmuebles con negocios/locales mapeados | **${resumenNeg.unidades_con_negocio}** (**${resumenNeg.total_negocios}** establecimientos) |
| Negocios \`comprobado_foto\` (verificados con foto) | **${resumenNeg.comprobado_foto}** |
| Negocios \`consolidado_multifuente\` (2+ fuentes) | **${resumenNeg.consolidado_multifuente}** |
| Negocios \`registrado_denue\` (INEGI DENUE Nov 2026) | **${resumenNeg.registrado_denue}** |

## Fuentes trianguladas

1. **INEGI DENUE Noviembre 2026** (ajustado espacialmente dentro de cada manzana \`<= 5 m\` y polígono de edificio \`<= 15 m\`; \`${resumen.denue_emparejados}\` establecimientos enlazados).
2. **INEGI Marco Geoestadístico** (\`26fm\` Frentes de Manzana para los 80 \`cvegeo\`).
3. **Esri ArcGIS World Geocoder** (\`PointAddress\` deduplicado 1:1 por predio + \`POI\`).
4. **OpenStreetMap** (traza vial y comercios del Centro de Hermosillo).
5. **Google Maps, Google Street View y evidencia fotográfica real** del levantamiento Amalaya (\`datos-fuente/verificacion-google-maps-pac.json\` y \`datos-fuente/negocios-comprobados-pac.json\`).
6. **Referencias documentales previas del proyecto** (\`public/levantamiento/direcciones-referencias.json\`).

## Negocios comprobados visualmente mediante fotografía (${resumenNeg.comprobado_foto})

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

fs.writeFileSync(rutaDoc, docMd)
console.log(JSON.stringify({ promovidos, ...resumenNeg, con_pano_360: resumen.con_pano_360, con_street_view_directo: resumen.con_street_view_directo, con_vista_360: resumen.con_vista_360, con_numero_exterior: resumen.con_numero_exterior, sizeKb }, null, 2))
