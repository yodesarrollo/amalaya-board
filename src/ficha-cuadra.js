// ============================================================
// Contrato puro FichaEspacio ↔ cuadras y visores 3D (M9-05).
// Módulo ESM puro sin dependencias de React ni de la capa de sesión.
// ============================================================

export const BASE_DEFECTO = '/amalaya-board/'
export const TOTAL_CUADRAS = 33
export const CUADRA_IDS = Object.freeze(
  Array.from({ length: TOTAL_CUADRAS }, (_, i) => `C${String(i + 1).padStart(2, '0')}`)
)

const CUADRA_SET = new Set(CUADRA_IDS)
const PREFIJOS_HOJA_NO_EDIFICIO = /^(?:E|F|L|R|P|T|M|O|C|U|A|ESC)-\d+$/i
const PATRON_EDIFICIO_EXPLICITO = /^[A-Z]{1,4}[0-9]?(?:-[A-Z0-9]{1,8})+$/i
const PATRON_EDIFICIO_CANONICO = /^(?:OB|ISC|EB|CH|SER|[ABCD][1-3])-[A-Z0-9-]+$/i
const PLACEHOLDER = /^(?:-|—|ninguno|ninguna|n\/a|na|sin asignar|por confirmar)$/i

function normalizarBase(base) {
  if (base === undefined || base === null) return BASE_DEFECTO
  const limpia = String(base).trim()
  if (!limpia) return ''
  return limpia.endsWith('/') ? limpia : `${limpia}/`
}

/**
 * Normaliza identificadores canónicos de cuadra (`C01`..`C33`).
 * Acepta formatos como `'c10'`, `'C10'`, `'Cuadra C10'`, `'10'` o `10`.
 * Devuelve `null` si está fuera del rango `C01`..`C33` o es ambiguo.
 */
export function normalizarIdCuadra(valor) {
  if (typeof valor === 'number') {
    if (!Number.isInteger(valor) || valor < 1 || valor > TOTAL_CUADRAS) return null
    return `C${String(valor).padStart(2, '0')}`
  }
  if (typeof valor !== 'string') return null
  const limpio = valor.trim()
  if (!limpio) return null
  const m = limpio.match(/^(?:cuadra[\s:=]+)?(?:c\s*)?0*(\d{1,2})$/i)
  if (!m) return null
  const num = Number(m[1])
  if (!Number.isInteger(num) || num < 1 || num > TOTAL_CUADRAS) return null
  const id = `C${String(num).padStart(2, '0')}`
  return CUADRA_SET.has(id) ? id : null
}

/**
 * URL pública del visor ligero en modo identificación de cuadras y edificios.
 */
export function urlIdentificar3D(base = BASE_DEFECTO) {
  return `${normalizarBase(base)}modelo-completo.html?identificar=1`
}

/**
 * Construye la URL al visor ligero para una cuadra (`?cuadra=C10`),
 * con soporte opcional para `edificio`, `identificar=1`, `vista` y `embed`.
 */
export function urlVisorCuadra(cuadraId, opts = {}) {
  const opciones = typeof opts === 'string'
    ? { base: opts }
    : (opts && typeof opts === 'object' ? opts : {})

  const cuadraTexto = cuadraId == null ? '' : String(cuadraId).trim()
  const cuadra = cuadraTexto !== '' ? normalizarIdCuadra(cuadraId) : null
  if (cuadraTexto !== '' && !cuadra) return null

  const edificio = typeof opciones.edificio === 'string' ? opciones.edificio.trim() : ''
  const identificar = opciones.identificar === true || opciones.identificar === 1 || opciones.identificar === '1'
  if (!cuadra && !edificio && !identificar) return null

  const params = new URLSearchParams()
  if (cuadra) params.set('cuadra', cuadra)
  if (edificio) params.set('edificio', edificio)
  if (identificar) params.set('identificar', '1')
  if (typeof opciones.vista === 'string' && opciones.vista.trim()) {
    params.set('vista', opciones.vista.trim())
  }
  if (opciones.embed === true || opciones.embed === 1 || opciones.embed === '1') {
    params.set('embed', '1')
  }
  return `${normalizarBase(opciones.base)}modelo-completo.html?${params.toString()}`
}

/**
 * Construye la URL al visor ligero para un edificio específico (`?edificio=...`),
 * añadiendo `&cuadra=...` cuando existe una cuadra válida.
 */
export function urlVisorEdificio(edificioId, cuadraId = null, base = BASE_DEFECTO) {
  const opciones = typeof base === 'object' && base !== null ? base : { base }
  const edificio = typeof edificioId === 'string' ? edificioId.trim() : ''
  if (!edificio) return null

  const cuadra = cuadraId != null && String(cuadraId).trim() !== ''
    ? normalizarIdCuadra(cuadraId)
    : null

  const params = new URLSearchParams()
  params.set('edificio', edificio)
  if (cuadra) params.set('cuadra', cuadra)
  if (opciones.identificar === true || opciones.identificar === 1 || opciones.identificar === '1') {
    params.set('identificar', '1')
  }
  if (typeof opciones.vista === 'string' && opciones.vista.trim()) {
    params.set('vista', opciones.vista.trim())
  }
  return `${normalizarBase(opciones.base)}modelo-completo.html?${params.toString()}`
}

/**
 * Construye la URL al visor 3D detallado en modo caminar para una cuadra (`?cuadra=C10&movement=walk&clean=1`).
 */
export function urlCaminarCuadra(cuadraId, base = BASE_DEFECTO) {
  const opciones = typeof base === 'object' && base !== null ? base : { base }
  const cuadra = normalizarIdCuadra(cuadraId)
  if (!cuadra) return null

  const params = new URLSearchParams()
  params.set('cuadra', cuadra)
  if (typeof opciones.edificio === 'string' && opciones.edificio.trim()) {
    params.set('edificio', opciones.edificio.trim())
  }
  params.set('movement', 'walk')
  params.set('clean', '1')
  return `${normalizarBase(opciones.base)}levantamiento/visor/?${params.toString()}`
}

function construirIndicesCatalogo(catalogo) {
  const listaCuadras = Array.isArray(catalogo?.cuadras)
    ? catalogo.cuadras
    : (Array.isArray(catalogo?.cuadras?.blocks) ? catalogo.cuadras.blocks : [])
  const listaAsignaciones = Array.isArray(catalogo?.asignaciones)
    ? catalogo.asignaciones
    : (Array.isArray(catalogo?.asignaciones?.assignments) ? catalogo.asignaciones.assignments : [])

  const cuadrasPorId = new Map()
  const cuadraPorCvegeo = new Map()
  const cuadraPorEdificio = new Map()
  const edificiosPorId = new Map()

  for (const b of listaCuadras) {
    const id = normalizarIdCuadra(b?.id)
    if (!id) continue
    cuadrasPorId.set(id, b)
    if (typeof b.cvegeo === 'string' && b.cvegeo.trim()) {
      cuadraPorCvegeo.set(b.cvegeo.trim(), id)
    }
    if (Array.isArray(b.buildingIds)) {
      for (const bid of b.buildingIds) {
        const limpio = typeof bid === 'string' ? bid.trim() : ''
        if (!limpio) continue
        const upper = limpio.toUpperCase()
        cuadraPorEdificio.set(upper, id)
        if (!edificiosPorId.has(upper)) edificiosPorId.set(upper, limpio)
      }
    }
  }

  for (const a of listaAsignaciones) {
    const bid = typeof a?.buildingId === 'string' ? a.buildingId.trim() : ''
    if (!bid) continue
    const upper = bid.toUpperCase()
    edificiosPorId.set(upper, bid)
    const cvegeo = typeof a.cvegeo === 'string' ? a.cvegeo.trim() : ''
    if (!cuadraPorEdificio.has(upper) && cvegeo && cuadraPorCvegeo.has(cvegeo)) {
      cuadraPorEdificio.set(upper, cuadraPorCvegeo.get(cvegeo))
    }
  }

  return {
    cuadrasPorId,
    cuadraPorCvegeo,
    cuadraPorEdificio,
    edificiosPorId,
    tieneCuadras: cuadrasPorId.size > 0,
    tieneEdificios: edificiosPorId.size > 0,
  }
}

function validarCuadraEnCatalogo(candidato, indices) {
  const norm = normalizarIdCuadra(candidato)
  if (!norm) return null
  if (indices.tieneCuadras && !indices.cuadrasPorId.has(norm)) return null
  return norm
}

function validarEdificioEnCatalogo(candidato, indices, { estricto = false } = {}) {
  if (typeof candidato !== 'string') return null
  const limpio = candidato.trim()
  if (!limpio || PLACEHOLDER.test(limpio)) return null
  if (PREFIJOS_HOJA_NO_EDIFICIO.test(limpio)) return null

  const upper = limpio.toUpperCase()
  if (indices.tieneEdificios) {
    return indices.edificiosPorId.get(upper) || null
  }
  if (estricto) {
    return PATRON_EDIFICIO_CANONICO.test(upper) ? upper : null
  }
  return PATRON_EDIFICIO_EXPLICITO.test(upper) ? upper : null
}

function extraerCuadraDeTexto(texto, indices) {
  if (typeof texto !== 'string' || !texto.trim()) return null
  const m = texto.match(/\bcuadra\s*[:=]?\s*(c\s*0*\d{1,2})\b(?!\s*-)/i)
  return m ? validarCuadraEnCatalogo(m[1], indices) : null
}

function extraerEdificioDeTexto(texto, indices) {
  if (typeof texto !== 'string' || !texto.trim()) return null
  const m = texto.match(/\b(?:edificio|inmueble)\s*[:=]?\s*([A-Z]{1,4}[0-9]?(?:-[A-Z0-9]{1,8})+)\b/i)
  return m ? validarEdificioEnCatalogo(m[1], indices, { estricto: true }) : null
}

/**
 * Resuelve el vínculo 3D real de una fila `espacio` del tablero contra los campos
 * explícitos de la fila y, opcionalmente, el catálogo `{ cuadras, asignaciones }`.
 * Nunca inventa IDs ni asignaciones por proximidad o coincidencia difusa.
 */
export function resolverVinculo3DEspacio(espacio, catalogo = null) {
  if (!espacio || typeof espacio !== 'object') return null

  const indices = construirIndicesCatalogo(catalogo)
  const base = catalogo?.base

  let cuadraId = null
  for (const candidato of [espacio.cuadra_id, espacio.cuadraId, espacio.cuadra]) {
    cuadraId = validarCuadraEnCatalogo(candidato, indices)
    if (cuadraId) break
  }

  let edificioId = null
  for (const candidato of [
    espacio.edificio_id,
    espacio.edificioId,
    espacio.inmueble_id,
    espacio.inmuebleId,
    espacio.edificio,
    espacio.inmueble,
  ]) {
    edificioId = validarEdificioEnCatalogo(candidato, indices)
    if (edificioId) break
  }

  if (!cuadraId && indices.cuadraPorCvegeo.size > 0) {
    for (const candidato of [espacio.cvegeo, espacio.clave_catastral, espacio.claveCatastral]) {
      const clave = typeof candidato === 'string' || typeof candidato === 'number'
        ? String(candidato).trim()
        : ''
      if (clave && indices.cuadraPorCvegeo.has(clave)) {
        cuadraId = indices.cuadraPorCvegeo.get(clave)
        break
      }
    }
  }

  const idTexto = String(espacio.id || '').trim()
  if (!cuadraId && /^c\s*0*\d{1,2}$/i.test(idTexto)) {
    cuadraId = validarCuadraEnCatalogo(idTexto, indices)
  }
  if (!edificioId) edificioId = validarEdificioEnCatalogo(espacio.id, indices, { estricto: true })

  if (!cuadraId) {
    cuadraId = extraerCuadraDeTexto(espacio.nombre, indices) ||
      extraerCuadraDeTexto(espacio.nota, indices) ||
      extraerCuadraDeTexto(espacio.notas, indices)
  }
  if (!edificioId) {
    edificioId = extraerEdificioDeTexto(espacio.nota, indices) ||
      extraerEdificioDeTexto(espacio.notas, indices)
  }

  if (edificioId) {
    const cuadraDeEdificio = indices.cuadraPorEdificio.get(edificioId.toUpperCase()) || null
    if (!cuadraId && cuadraDeEdificio) {
      cuadraId = cuadraDeEdificio
    } else if (cuadraId && cuadraDeEdificio && cuadraDeEdificio !== cuadraId) {
      // Si la fila declara una cuadra que contradice la pertenencia del edificio en catálogo,
      // conservamos la cuadra explícita y evitamos emparejar un edificio incompatible.
      edificioId = null
    }
  }

  if (!cuadraId && !edificioId) return null

  const modo = edificioId ? 'edificio' : 'cuadra'
  const urlModelo = modo === 'edificio'
    ? urlVisorEdificio(edificioId, cuadraId, base)
    : urlVisorCuadra(cuadraId, { base })
  const urlIdentificar = modo === 'edificio'
    ? urlVisorEdificio(edificioId, cuadraId, { base, identificar: 1 })
    : urlVisorCuadra(cuadraId, { base, identificar: 1 })
  const urlCaminar = cuadraId ? urlCaminarCuadra(cuadraId, base) : null

  return {
    cuadraId: cuadraId || null,
    edificioId: edificioId || null,
    modo,
    urlModelo,
    urlIdentificar,
    urlCaminar,
  }
}
