// Utilidades de direcciones, negocios consolidados y conciliación catastral
// del Polígono de Actuación Concertada (PAC) Amalaya (80 cuadras · C01–C80).

export const ETIQUETA_CONFIANZA_DIRECCION = Object.freeze({
  confirmada_multifuente: 'Confirmada (multifuente)',
  referencia_fuente_unica: 'Referencia (1 fuente)',
  solo_esquina_o_sin_numero: 'Sin número oficial aún',
})

export const COLOR_CONFIANZA_DIRECCION = Object.freeze({
  confirmada_multifuente: '#1D7A5F',
  referencia_fuente_unica: '#C9822B',
  solo_esquina_o_sin_numero: '#6B7275',
})

export const ETIQUETA_VERIFICACION_NEGOCIO = Object.freeze({
  comprobado_foto: 'Comprobado con foto',
  consolidado_multifuente: 'Consolidado (2+ fuentes)',
  registrado_denue: 'Registrado DENUE',
})

export const CATEGORIAS_NEGOCIO = Object.freeze({
  alimentos: 'Alimentos y bebidas',
  comercio: 'Comercio',
  financiero: 'Financiero / bancos',
  educacion: 'Educación',
  salud: 'Salud y farmacias',
  hotel: 'Hospedaje',
  cultura_institucion: 'Cultura / gobierno / culto',
  servicios: 'Servicios',
})

export function normalizarTextoDireccion(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const EQUIVALENCIAS_CALLE = [
  [/\bsu(?:r)?fragio(?:\s+efectivo)?\b/, 'Calle Sufragio Efectivo', 'Sufragio Efectivo'],
  [/\b(?:miguel\s+)?hidalgo(?:\s+y\s+costilla)?\b/, 'Blvd. Miguel Hidalgo y Costilla', 'Blvd. Hidalgo'],
  [/\b(?:alvaro\s+)?obregon\b/, 'Avenida Álvaro Obregón', 'Obregón'],
  [/\baquiles\s+serdan\b|\bserdan\b/, 'Avenida Aquiles Serdán', 'Aquiles Serdán'],
  [/\b(?:jose\s+maria\s+)?pino\s+suarez\b/, 'Calle José María Pino Suárez', 'Pino Suárez'],
  [/\b(?:plutarco\s+)?elias\s+calles\b|\bp\.?\s+elias\s+calles\b/, 'Avenida Plutarco Elías Calles', 'Elías Calles'],
  [/\b(?:vicente\s+)?guerrero\b/, 'Calle Vicente Guerrero', 'Guerrero'],
  [/\b(?:mariano\s+)?matamoros\b/, 'Calle Mariano Matamoros', 'Matamoros'],
  [/\b(?:alberto\s+)?noriega\b/, 'Avenida Dr. Alberto Noriega', 'Dr. Noriega'],
  [/\b(?:jesus\s+)?garmendia\b/, 'Calle Garmendia', 'Garmendia'],
  [/\b(?:antonio\s+)?rosales\b/, 'Calle Rosales', 'Rosales'],
  [/\b(?:ignacio\s+)?yanez\b/, 'Calle Yáñez', 'Yáñez'],
  [/\bh(?:o|oe)f+er\b/, 'Calle Dr. Hoeffer', 'Dr. Hoeffer'],
  [/\bpaliza\b/, 'Avenida Dr. Paliza', 'Dr. Paliza'],
  [/\b(?:ignacio\s+)?allende\b/, 'Calle Ignacio Allende', 'Allende'],
  [/\b(?:ignacio\s+)?comonfort\b/, 'Calle Comonfort', 'Comonfort'],
  [/\bpedro\s+moreno\b/, 'Calle Pedro Moreno', 'Pedro Moreno'],
  [/\b(?:juan\s+)?alvarez\b/, 'Andador Juan Álvarez', 'Juan Álvarez'],
  [/\bchihuahua\b/, 'Avenida Chihuahua', 'Chihuahua'],
  [/\b(?:mariano\s+|ignacio\s+)?abasolo\b/, 'Calle Abasolo', 'Abasolo'],
  [/\bmonterrey\b/, 'Avenida Monterrey', 'Monterrey'],
  [/\bmorelia\b/, 'Avenida Morelia', 'Morelia'],
  [/\btehuantepec\b/, 'Avenida Tehuantepec', 'Tehuantepec'],
  [/\bgarcia\s+morales\b/, 'Calle García Morales', 'García Morales'],
  [/\bno\s+reeleccion\b/, 'Calle No Reelección', 'No Reelección'],
  [/\bjesus\s+garcia(?:\s+corona)?\b/, 'Calle Jesús García Corona', 'Jesús García'],
  [/\bbavispe\b/, 'Calle Bavispe', 'Bavispe'],
  [/\bvelaz?co\b/, 'Callejón Velazco', 'Velazco'],
  [/\b(?:de\s+)?ayon\b/, 'Callejón De Ayón', 'De Ayón'],
]

const RESUMEN_ENTORNO_C35 = Object.freeze({
  id: 'C35',
  displayNumber: 35,
  total: 6,
  nucleo: 0,
  pacSolo: 5,
  enPac: 5,
  fueraPac: 1,
  estado: 'parcial_pac',
  edificiosFuera: Object.freeze([]),
})

/**
 * Extiende la clasificación territorial PAC a las 80 cuadras (`C01`–`C80`),
 * conservando intacto el registro núcleo (`C01`–`C33`) cuando `infoNucleo` se proporciona.
 */
export function obtenerZonaPacAmpliada(cuadraId, infoNucleo = null) {
  if (infoNucleo) return infoNucleo
  const key = String(cuadraId || '').trim().toUpperCase()
  const m = key.match(/^C(3[4-9]|[4-7]\d|80)$/)
  if (!m) return null
  if (key === 'C35') return RESUMEN_ENTORNO_C35
  const num = Number(m[1])
  return {
    id: key,
    displayNumber: num,
    total: 1,
    nucleo: 0,
    pacSolo: 1,
    enPac: 1,
    fueraPac: 0,
    estado: 'pac',
    edificiosFuera: [],
  }
}

export function normalizarCalle(raw) {
  const txt = String(raw || '').trim()
  if (!txt) return { key: '', calle: '', corta: '' }
  const norm = normalizarTextoDireccion(txt)
    .replace(/\b(?:calle|avenida|av|blvd|bulevar|callejon|andador|dr|doctor|gral|general|prof|profesor)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  for (const [rx, calle, corta] of EQUIVALENCIAS_CALLE) {
    if (rx.test(norm) || rx.test(normalizarTextoDireccion(txt))) {
      return { key: normalizarTextoDireccion(corta), calle, corta }
    }
  }
  const corta = txt.replace(/^(?:Calle|Avenida|Av\.?|Blvd\.?|Bulevar|Andador|Callejón)\s+/i, '').trim() || txt
  return { key: normalizarTextoDireccion(corta), calle: txt, corta }
}

const CACHE_FETCH = new Map()

export async function cargarUnidadesPac(base = './') {
  const prefix = String(base || './').endsWith('/') ? String(base || './') : `${base}/`
  const url = `${prefix}datos/unidades-pac.json`
  if (!CACHE_FETCH.has(url)) {
    const p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} al leer ${url}`)
        return r.json()
      })
      .catch((err) => {
        CACHE_FETCH.delete(url)
        throw err
      })
    CACHE_FETCH.set(url, p)
  }
  return CACHE_FETCH.get(url)
}

function coincideNumeroEnRango(unidad, numQuery) {
  const qn = parseInt(numQuery, 10)
  if (!Number.isFinite(qn)) return false
  const rango = String(unidad.numero_exterior || '').match(/^(\d+)[–-](\d+)$/)
  if (rango) {
    const a = parseInt(rango[1], 10)
    const b = parseInt(rango[2], 10)
    if (qn >= Math.min(a, b) && qn <= Math.max(a, b)) return true
  }
  if (Array.isArray(unidad.numeros_locales)) {
    if (unidad.numeros_locales.some((x) => normalizarTextoDireccion(x) === String(qn))) return true
  }
  return false
}

export function resolverUnidadPorModeloId(unidades, modeloId) {
  const raw = String(modeloId || '').trim()
  if (!raw || !Array.isArray(unidades)) return null
  const upper = raw.toUpperCase()
  return (
    unidades.find(
      (u) =>
        String(u.unidad_id || '').toUpperCase() === upper ||
        String(u.unidad_key || '').toUpperCase() === upper ||
        (Array.isArray(u.modelo_ids) && u.modelo_ids.some((m) => String(m).toUpperCase() === upper)),
    ) || null
  )
}

export function buscarUnidadesPac(unidades, query, { limite = 12, soloConNegocio = false, cuadraId = '' } = {}) {
  if (!Array.isArray(unidades) || !unidades.length) return []
  const qNorm = normalizarTextoDireccion(query)
  const cuadraFiltro = String(cuadraId || '').trim().toUpperCase()
  const tokens = qNorm ? qNorm.split(' ').filter(Boolean) : []
  const numTokens = tokens.filter((t) => /^\d+$/.test(t))

  const conPuntaje = []
  for (const u of unidades) {
    if (cuadraFiltro && String(u.cuadra_id || '').toUpperCase() !== cuadraFiltro) continue
    if (soloConNegocio && (!Array.isArray(u.negocios) || !u.negocios.length)) continue
    if (!tokens.length) {
      conPuntaje.push({ u, score: (u.negocios?.some((n) => n.verificacion_foto === 'comprobado_foto') ? 10 : 1) })
      continue
    }

    const negTexto = (u.negocios || []).map((n) => `${n.nombre} ${n.categoria || ''}`).join(' ')
    const aliasTexto = (u.catastro?.alias_anteriores || []).join(' ')
    const clavesCat = (u.catastro?.claves_catastrales || []).join(' ')
    const modelosTexto = (u.modelo_ids || []).join(' ')
    const localesTexto = (u.numeros_locales || []).join(' ')
    const haystack = normalizarTextoDireccion(
      `${u.unidad_id} ${u.unidad_key} ${u.cuadra_id} ${modelosTexto} ${u.etiqueta_corta} ${u.calle} ${u.calle_corta || ''} ${u.numero_exterior || ''} ${localesTexto} ${u.direccion_completa} ${u.nombre_lugar || ''} ${negTexto} ${aliasTexto} ${clavesCat} ${u.catastro?.direccion_catastral || ''}`,
    )

    let ok = true
    for (const tk of tokens) {
      if (haystack.includes(tk)) continue
      if (/^\d+$/.test(tk) && coincideNumeroEnRango(u, tk)) continue
      ok = false
      break
    }
    if (!ok) continue

    let score = 1
    const normEtiq = normalizarTextoDireccion(u.etiqueta_corta)
    const normNeg = normalizarTextoDireccion(negTexto)
    const normAlias = normalizarTextoDireccion(aliasTexto)
    if (normEtiq === qNorm) score += 40
    else if (normEtiq.includes(qNorm)) score += 20
    if (normNeg.includes(qNorm)) score += 25
    if (normAlias.includes(qNorm)) score += 15
    if (numTokens.length && numTokens.some((n) => coincideNumeroEnRango(u, n))) score += 12
    if (u.negocios?.some((n) => n.verificacion_foto === 'comprobado_foto')) score += 6
    if (u.confianza === 'confirmada_multifuente') score += 4
    conPuntaje.push({ u, score })
  }

  conPuntaje.sort((a, b) => b.score - a.score || String(a.u.unidad_id).localeCompare(String(b.u.unidad_id)))
  return conPuntaje.slice(0, Math.max(1, limite)).map((x) => x.u)
}

export function unidadesAGeoJSON(unidades) {
  const features = []
  for (const u of unidades || []) {
    if (!Number.isFinite(u.lng) || !Number.isFinite(u.lat)) continue
    const negs = Array.isArray(u.negocios) ? u.negocios : []
    const tieneFoto = negs.some((n) => n.verificacion_foto === 'comprobado_foto')
    const principalNeg = negs[0]?.nombre || ''
    const etiNeg = principalNeg.length > 26 ? `${principalNeg.slice(0, 24)}…` : principalNeg
    const etiquetaNumero = u.numero_exterior
      ? `${u.calle_corta || u.calle} ${u.numero_exterior}`
      : (u.es_hito ? u.etiqueta_corta : u.etiqueta_corta)
    features.push({
      type: 'Feature',
      properties: {
        unidad_id: u.unidad_id,
        unidad_key: u.unidad_key,
        cuadra_id: u.cuadra_id,
        zona: u.zona,
        ola: u.ola,
        etiqueta_corta: u.etiqueta_corta,
        etiqueta_numero: etiquetaNumero,
        etiqueta_negocio: etiNeg,
        confianza: u.confianza,
        color_confianza: COLOR_CONFIANZA_DIRECCION[u.confianza] || COLOR_CONFIANZA_DIRECCION.solo_esquina_o_sin_numero,
        tiene_numero: Boolean(u.numero_exterior),
        tiene_negocio: negs.length > 0,
        tiene_negocio_foto: tieneFoto,
        total_negocios: negs.length,
        pano_id: u.pano_id || '',
        tiene_360: Boolean(u.pano_id || u.street_view),
      },
      geometry: {
        type: 'Point',
        coordinates: [u.lng, u.lat],
      },
    })
  }
  return { type: 'FeatureCollection', features }
}

export function resumirNegociosPac(unidades) {
  const porCategoria = {}
  let total = 0
  let comprobado_foto = 0
  let consolidado_multifuente = 0
  let registrado_denue = 0
  let unidades_con_negocio = 0
  for (const u of unidades || []) {
    const negs = u.negocios || []
    if (negs.length) unidades_con_negocio++
    for (const n of negs) {
      total++
      if (n.verificacion_foto === 'comprobado_foto') comprobado_foto++
      else if (n.verificacion_foto === 'consolidado_multifuente') consolidado_multifuente++
      else registrado_denue++
      const cat = n.categoria || 'servicios'
      porCategoria[cat] = (porCategoria[cat] || 0) + 1
    }
  }
  return {
    unidades_con_negocio,
    total,
    comprobado_foto,
    consolidado_multifuente,
    registrado_denue,
    por_categoria: porCategoria,
  }
}

export const ORDEN_RUBROS_UNIVERSO_PAC = Object.freeze([
  { id: 'comercio', etiqueta: 'Comercio' },
  { id: 'servicios', etiqueta: 'Servicios' },
  { id: 'alimentos', etiqueta: 'Alimentos' },
  { id: 'cultura_institucion', etiqueta: 'Cultura/Inst.' },
  { id: 'salud', etiqueta: 'Salud' },
  { id: 'financiero', etiqueta: 'Financiero' },
  { id: 'educacion', etiqueta: 'Educación' },
  { id: 'hotel', etiqueta: 'Hoteles' },
])

export function resumirUniversoPac(padron) {
  const cuadras = Array.isArray(padron?.cuadras) ? padron.cuadras : []
  const unidades = Array.isArray(padron?.unidades) ? padron.unidades : []
  const cuadrasZonaNucleo = cuadras.filter((c) => c?.zona === 'zona_nucleo').length
  const cuadrasEntornoPac = Math.max(0, cuadras.length - cuadrasZonaNucleo)

  let unidadesZonaNucleo = 0
  let unidadesEntornoPac = 0
  let conVista360Total = 0
  let conNumeroExterior = 0
  let totalNumerosLocales = 0
  let unidadesConNegocioActivo = 0
  let totalNegociosCensados = 0
  let sinNegocioNucleo = 0
  let sinNegocioEntorno = 0
  const porCategoria = {
    comercio: 0,
    servicios: 0,
    alimentos: 0,
    cultura_institucion: 0,
    salud: 0,
    financiero: 0,
    educacion: 0,
    hotel: 0,
  }

  for (const u of unidades) {
    const esNucleo = u?.zona === 'zona_nucleo'
    if (esNucleo) unidadesZonaNucleo++
    else unidadesEntornoPac++
    if (u?.pano_id || u?.street_view) conVista360Total++
    if (u?.numero_exterior) conNumeroExterior++
    if (Array.isArray(u?.numeros_locales)) totalNumerosLocales += u.numeros_locales.length

    const negs = Array.isArray(u?.negocios) ? u.negocios : []
    if (negs.length > 0) {
      unidadesConNegocioActivo++
      for (const n of negs) {
        totalNegociosCensados++
        const cat = n?.categoria || 'servicios'
        porCategoria[cat] = (porCategoria[cat] || 0) + 1
      }
    } else if (esNucleo) {
      sinNegocioNucleo++
    } else {
      sinNegocioEntorno++
    }
  }

  const rubros = ORDEN_RUBROS_UNIVERSO_PAC.map((r) => ({
    ...r,
    total: porCategoria[r.id] || 0,
    porcentaje: totalNegociosCensados > 0
      ? Math.round(((porCategoria[r.id] || 0) / totalNegociosCensados) * 1000) / 10
      : 0,
  }))

  return {
    totalCuadras: cuadras.length,
    cuadrasZonaNucleo,
    cuadrasEntornoPac,
    totalUnidades: unidades.length,
    unidadesZonaNucleo,
    unidadesEntornoPac,
    conVista360Total,
    conNumeroExterior,
    totalNumerosLocales,
    unidadesConNegocioActivo,
    totalNegociosCensados,
    unidadesSinNegocioVivLote: sinNegocioNucleo + sinNegocioEntorno,
    sinNegocioNucleo,
    sinNegocioEntorno,
    negociosPorCategoria: porCategoria,
    rubros,
  }
}

function parseNumCatastro(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/^#/, '')
}

function distMetros(lng1, lat1, lng2, lat2) {
  return Math.hypot((lng1 - lng2) * 97200, (lat1 - lat2) * 110950)
}

function textoDireccionCatastro(reg, calleNorm, num) {
  if (reg.direccion_completa || reg.direccion) return String(reg.direccion_completa || reg.direccion).trim()
  if (calleNorm.calle && num) return `${calleNorm.calle} ${num}, Centro, C.P. 83000, Hermosillo, Son.`
  return calleNorm.calle || ''
}

export function conciliarConCatastro(
  padron,
  registrosCatastro,
  { archivoFuente = 'catastro-oficial', fechaCruce = new Date().toISOString().slice(0, 10), toleranciaMetros = 14 } = {},
) {
  const copia = JSON.parse(JSON.stringify(padron || { version: 1, unidades: [] }))
  const unidades = Array.isArray(copia.unidades) ? copia.unidades : []
  const detalles = []
  const matchesPorUnidad = new Map()
  const unidadesPorClave = new Map()
  let sinEmparejar = 0

  for (const raw of registrosCatastro || []) {
    const clave = String(raw.clave_catastral || raw.clave || raw.cuenta_catastral || raw.cvecat || '').trim()
    const num = parseNumCatastro(raw.numero_exterior || raw.numero || raw.num_ext || '')
    const calleInfo = normalizarCalle(raw.calle || raw.nombre_vialidad || '')
    const cuadra = String(raw.cuadra_id || raw.cuadra || '').trim().toUpperCase()
    const regNorm = {
      ...raw,
      clave_catastral: clave,
      numero_exterior: num,
      calleInfo,
      cuadra_id: cuadra,
      lng: Number.isFinite(Number(raw.lng)) ? Number(raw.lng) : null,
      lat: Number.isFinite(Number(raw.lat)) ? Number(raw.lat) : null,
    }

    let target = null
    let metodoMatch = null

    if (raw.unidad_id || raw.modelo_id) {
      target = resolverUnidadPorModeloId(unidades, raw.unidad_id || raw.modelo_id)
      if (target) metodoMatch = 'id_explicito'
    }

    if (!target && calleInfo.key && num) {
      target = unidades.find((u) => {
        if (cuadra && String(u.cuadra_id || '').toUpperCase() !== cuadra) return false
        const uCalle = normalizarCalle(u.calle).key
        if (uCalle !== calleInfo.key) return false
        if (parseNumCatastro(u.numero_exterior) === num) return true
        return Array.isArray(u.numeros_locales) && u.numeros_locales.some((x) => parseNumCatastro(x) === num)
      })
      if (target) metodoMatch = 'direccion'
    }

    if (!target && regNorm.lng !== null && regNorm.lat !== null) {
      let bestD = Infinity
      for (const u of unidades) {
        if (cuadra && String(u.cuadra_id || '').toUpperCase() !== cuadra) continue
        if (!Number.isFinite(u.lng) || !Number.isFinite(u.lat)) continue
        const d = distMetros(u.lng, u.lat, regNorm.lng, regNorm.lat)
        if (d <= toleranciaMetros && d < bestD) {
          bestD = d
          target = u
        }
      }
      if (target) metodoMatch = 'espacial'
    }

    if (!target) {
      sinEmparejar++
      detalles.push({ accion: 'sin_emparejar', clave_catastral: clave, cuadra_id: cuadra, direccion: textoDireccionCatastro(raw, calleInfo, num) })
      continue
    }

    if (!matchesPorUnidad.has(target.unidad_id)) matchesPorUnidad.set(target.unidad_id, [])
    matchesPorUnidad.get(target.unidad_id).push({ reg: regNorm, metodoMatch })

    if (clave) {
      if (!unidadesPorClave.has(clave)) unidadesPorClave.set(clave, new Set())
      unidadesPorClave.get(clave).add(target.unidad_id)
    }
  }

  let exactos = 0
  let conCambio = 0
  let subdivididos = 0
  let fusionados = 0

  for (const u of unidades) {
    const hits = matchesPorUnidad.get(u.unidad_id)
    if (!hits || !hits.length) continue

    u.catastro = u.catastro || {
      estatus: 'pendiente',
      claves_catastrales: [],
      direccion_catastral: null,
      fecha_cruce: null,
      archivo_fuente: null,
      discrepancia_detectada: false,
      alias_anteriores: [],
    }

    const clavesNuevas = [...new Set(hits.map((h) => h.reg.clave_catastral).filter(Boolean))]
    for (const c of clavesNuevas) {
      if (!u.catastro.claves_catastrales.includes(c)) u.catastro.claves_catastrales.push(c)
    }

    const esFusion = clavesNuevas.some((c) => (unidadesPorClave.get(c)?.size || 0) > 1)
    const principal = hits[0].reg
    const dirCat = textoDireccionCatastro(principal, principal.calleInfo, principal.numero_exterior)
    u.catastro.direccion_catastral = dirCat || u.catastro.direccion_catastral
    u.catastro.fecha_cruce = fechaCruce
    u.catastro.archivo_fuente = archivoFuente

    const nuevaCalleKey = principal.calleInfo.key
    const actualCalleKey = normalizarCalle(u.calle).key
    const actualNum = parseNumCatastro(u.numero_exterior)
    const nuevoNum = principal.numero_exterior

    const cambioCalle = Boolean(nuevaCalleKey && nuevaCalleKey !== actualCalleKey)
    const cambioNum = Boolean(nuevoNum && nuevoNum !== actualNum)
    const hayDiscrepancia = cambioCalle || cambioNum

    if (hayDiscrepancia) {
      for (const prevAlias of [u.direccion_completa, u.etiqueta_corta]) {
        if (prevAlias && !u.catastro.alias_anteriores.includes(prevAlias)) {
          u.catastro.alias_anteriores.push(prevAlias)
        }
      }
      if (principal.calleInfo.calle) {
        u.calle = principal.calleInfo.calle
        u.calle_corta = principal.calleInfo.corta
      }
      if (nuevoNum) u.numero_exterior = nuevoNum
      for (const h of hits) {
        if (h.reg.numero_exterior && !u.numeros_locales.includes(h.reg.numero_exterior)) {
          u.numeros_locales.push(h.reg.numero_exterior)
        }
      }
      u.etiqueta_corta = u.numero_exterior ? `${u.calle_corta || u.calle} ${u.numero_exterior}` : u.etiqueta_corta
      u.direccion_completa = dirCat || `${u.calle} ${u.numero_exterior || ''}, Centro, C.P. 83000, Hermosillo, Son.`.trim()
      u.confianza = 'confirmada_multifuente'
      if (!u.fuentes_direccion.includes('catastro_oficial')) u.fuentes_direccion.push('catastro_oficial')
      u.catastro.discrepancia_detectada = true
    } else if (!u.fuentes_direccion.includes('catastro_oficial')) {
      u.fuentes_direccion.push('catastro_oficial')
    }

    if (clavesNuevas.length > 1 || hits.length > 1) {
      for (const h of hits) {
        if (h.reg.numero_exterior && !u.numeros_locales.includes(h.reg.numero_exterior)) {
          u.numeros_locales.push(h.reg.numero_exterior)
        }
      }
      u.catastro.estatus = 'subdividido_catastro'
      subdivididos++
      detalles.push({ accion: 'subdividido_catastro', unidad_id: u.unidad_id, claves: clavesNuevas })
    } else if (esFusion) {
      const hermanas = [...new Set(clavesNuevas.flatMap((c) => [...(unidadesPorClave.get(c) || [])]))].filter(
        (id) => id !== u.unidad_id,
      )
      u.catastro.estatus = 'fusionado_catastro'
      u.catastro.unidades_relacionadas = hermanas
      fusionados++
      detalles.push({ accion: 'fusionado_catastro', unidad_id: u.unidad_id, claves: clavesNuevas, hermanas })
    } else if (hayDiscrepancia) {
      u.catastro.estatus = 'conciliado_con_cambio'
      conCambio++
      detalles.push({ accion: 'conciliado_con_cambio', unidad_id: u.unidad_id, clave: clavesNuevas[0], nueva_direccion: u.direccion_completa })
    } else {
      u.catastro.estatus = 'conciliado'
      u.catastro.discrepancia_detectada = false
      exactos++
      detalles.push({ accion: 'conciliado', unidad_id: u.unidad_id, clave: clavesNuevas[0] })
    }
  }

  if (copia.resumen) {
    copia.resumen.con_numero_exterior = unidades.filter((u) => Boolean(u.numero_exterior)).length
    copia.resumen.confirmada_multifuente = unidades.filter((u) => u.confianza === 'confirmada_multifuente').length
    copia.resumen.referencia_fuente_unica = unidades.filter((u) => u.confianza === 'referencia_fuente_unica').length
    copia.resumen.solo_esquina_o_sin_numero = unidades.filter((u) => u.confianza === 'solo_esquina_o_sin_numero').length
  }

  return {
    padronActualizado: copia,
    resumen: {
      total_catastro: (registrosCatastro || []).length,
      exactos,
      con_cambio: conCambio,
      subdivididos,
      fusionados,
      sin_emparejar: sinEmparejar,
    },
    detalles,
  }
}
