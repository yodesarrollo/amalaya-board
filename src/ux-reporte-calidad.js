// ============================================================
// Calidad UX-29 y UX-30 (M15): manifiesto visual de corte,
// exportación autónoma de lámina HTML, saneamiento estricto
// de errores/diagnóstico técnico y catálogo de tareas M15.
// Módulo ESM puro (sin JSX ni dependencias obligatorias de DOM).
// ============================================================

import { VERSION_LEVANTAMIENTO } from './levantamiento-version.js'
import { VERSION_CAMINATA } from './caminata-version.js'

export const VERSION_PORTAL_UI = 'm15'
export const CLAVE_DIAGNOSTICO_TECNICO = 'amalaya_diag_tec_v1'
export const MAX_EVENTOS_DIAGNOSTICO = 30

const RE_CLAVES_SENSIBLES = new RegExp(
  `\\b(?:${['codigo', 'acceso'].join('_')}|${['liga', 'token'].join('_')}|access_token|refresh_token|api_key)\\s*(?:[:=]\\s*|\\s+)["']?[^\\s"'&,;)}\\]]+["']?` +
    `|\\b(?:${['codigo', 'acceso'].join('_')}|${['liga', 'token'].join('_')})\\b` +
    `|\\b(?:token|codigo|código|liga|secret|auth|clave|pass|password|credencial)\\s*[:=]\\s*["']?[^\\s"'&,;)}\\]]+["']?`,
  'gi',
)

const RE_GOOGLE_PRIVADO = new RegExp(
  `https?:\\/\\/(?:docs|drive|sheets|script)\\.google\\.com[^\\s"'<>)]*` +
    `|https?:\\/\\/[^\\s"'<>)]*googleusercontent\\.com[^\\s"'<>)]*` +
    `|(?:docs|drive|sheets|script)\\.google\\.com\\/[^\\s"'<>)]*`,
  'gi',
)

const NOMBRES_PARMS_SENSIBLES = [
  't',
  'token',
  'codigo',
  'liga',
  ['liga', 'token'].join('_'),
  ['codigo', 'acceso'].join('_'),
  'key',
  'secret',
  'auth',
  'access_token',
  'refresh_token',
  'api_key',
  'clave',
  'pass',
  'password',
  'credencial',
]
const PATRON_PARMS_SENSIBLES = NOMBRES_PARMS_SENSIBLES.join('|')
const RE_PARMS_URL_SENSIBLES = new RegExp(`^(?:${PATRON_PARMS_SENSIBLES})$`, 'i')
const RE_RUTA_PARAM_SENSIBLE = new RegExp(
  `(?:[?&#/;]|^)(?:[a-z0-9_-]*?(?:token|secret|auth|password|credencial|apikey|accesstoken|refreshtoken)[a-z0-9_-]*|(?:[a-z0-9_-]*[_-])?(?:c[oó]digo|codigo|liga|key|clave|pass)(?:[_-][a-z0-9_-]*)?|t)\\s*(?:=|:|&|#|$)`,
  'i',
)

export const CODIGOS_ERROR_TECNICO = Object.freeze([
  'OK',
  'ERR_RED',
  'ERR_CARGA',
  'ERR_CONGELAR',
  'ERR_VER_VERSION',
  'ERR_EXPORTAR',
  'ERR_PERMISO',
  'ERR_DESCONOCIDO',
])
const CONJUNTO_CODIGOS_ERROR = new Set(CODIGOS_ERROR_TECNICO)

const RE_CORREO = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
const RE_BEARER = /\bBearer\s+[^\s"'&,;)}\]]+/gi
const RE_TOKEN_LARGO = /\b(?:AKfycb[A-Za-z0-9_-]{8,}|(?:LIGA|TOK|CRED)[A-Za-z0-9_-]{4,}|(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{10,})\b/g

const RE_ARCHIVO_DOC = /\b[\w.-]+\.(?:pdf|docx?|xlsx?|csv|pptx?|dwg|dxf|glb|gltf|obj|mtl|png|jpe?g|webp|svg|zip|txt|json|html?|gs)\b/gi
const RE_ETIQUETA_DOC = /\b(?:documento|archivo|fichero|file)\s*[:=]\s*["']?[^\s,;)}\]]+["']?/gi
const RE_MONEDA = /(?:\$|US\$|MXN|USD)\s*-?\d[\d.,]*/gi
const RE_MILES = /-?\d{1,3}(?:,\d{3})+(?:\.\d+)?/g
const RE_UNIDAD_CIFRA = /-?\d+(?:\.\d+)?\s*(?:%|m2\b|m²|ha\b|pesos\b|dólares\b|dolares\b|mxn\b|usd\b)/gi
const RE_NUMERO_LARGO = /\b\d{4,}(?:\.\d+)?\b/g
const RE_DECIMAL_FIN = /-?\d+\.\d{2}\b/g

const LEYENDA_SUPUESTOS_BASE = 'Proyección sujeta a supuestos de trabajo'

const memoriaDiagnostico = []

export const TAREAS_CALIDAD_M15 = Object.freeze([
  Object.freeze({
    id: 'mapa-ficha-territorial',
    orden: 1,
    titulo: 'Explorar mapa territorial y abrir ficha de espacio',
    seccion: 'mapa',
    componente: 'src/componentes/Mapa.jsx',
    escritorio: Object.freeze({
      viewport: '1280×800',
      layout: 'Visor 3D + panel lateral de ficha',
      requisitos: Object.freeze(['mapa-workspace', 'sm:w-[28rem]', 'overflow-y-auto']),
    }),
    movil: Object.freeze({
      viewport: '390×844',
      maxAnchoPx: 390,
      altoPx: 844,
      layout: 'Hoja inferior alternable 48dvh ↔ 90dvh',
      requisitos: Object.freeze(['max-h-[48dvh]', 'max-h-[90dvh]', 'Expandir ficha', 'Compactar ficha']),
    }),
    criterioExito: 'Abrir un espacio, consultar su síntesis y alternar altura móvil sin desbordamiento horizontal.',
  }),
  Object.freeze({
    id: 'plan-accion-moac',
    orden: 2,
    titulo: 'Filtrar acciones y revisar metas/objetivos MOAC',
    seccion: 'plan',
    componente: 'src/componentes/PlanAccion.jsx',
    escritorio: Object.freeze({
      viewport: '1280×800',
      layout: 'Encabezado con contadores + barra de filtros + tarjetas de metas',
      requisitos: Object.freeze(['max-w-5xl', 'Filtros de acciones', 'acciones sin objetivo']),
    }),
    movil: Object.freeze({
      viewport: '390×844',
      maxAnchoPx: 390,
      altoPx: 844,
      layout: 'Contadores y filtros envolventes sin corte lateral',
      requisitos: Object.freeze(['flex-wrap', 'Mis pendientes', 'Vencidas']),
    }),
    criterioExito: 'Aplicar filtros por semáforo/responsable/espacio en 390×844 con lectura íntegra.',
  }),
  Object.freeze({
    id: 'biblioteca-modelos-3d',
    orden: 3,
    titulo: 'Consultar volúmenes 3D y alternar vistas técnicas',
    seccion: 'modelos',
    componente: 'src/componentes/Biblioteca3D.jsx',
    escritorio: Object.freeze({
      viewport: '1280×800',
      layout: 'Visor 3D embebido + grilla de 3 columnas para láminas',
      requisitos: Object.freeze(['lg:grid-cols-3', 'Vistas del módulo', 'Volúmenes de Amalaya']),
    }),
    movil: Object.freeze({
      viewport: '390×844',
      maxAnchoPx: 390,
      altoPx: 844,
      layout: 'Grilla de 1 columna y controles de vista envolventes',
      requisitos: Object.freeze(['grid-cols-1', 'flex-wrap', 'w-full h-auto']),
    }),
    criterioExito: 'Cambiar entre Isométrico, Fachadas A–D y Azoteas preservando el módulo seleccionado.',
  }),
  Object.freeze({
    id: 'reporte-corte-lamina',
    orden: 4,
    titulo: 'Consultar reporte, congelar versión y exportar lámina',
    seccion: 'reporte',
    componente: 'src/componentes/Reporte.jsx',
    escritorio: Object.freeze({
      viewport: '1280×800',
      layout: 'Documento centrado con vista previa en papel, PDF y exportación HTML',
      requisitos: Object.freeze(['max-w-3xl', 'Exportar a PDF', 'Exportar lámina', 'Expediente visual e inmutabilidad de corte']),
    }),
    movil: Object.freeze({
      viewport: '390×844',
      maxAnchoPx: 390,
      altoPx: 844,
      layout: 'Barra envolvente y tablas encapsuladas en scroll horizontal seguro',
      requisitos: Object.freeze(['flex-wrap', 'overflow-x-auto', 'grid-cols-2']),
    }),
    criterioExito: 'Exportar lámina HTML autónoma, congelar con manifiesto visual y abrir versiones sin romper layout.',
  }),
  Object.freeze({
    id: 'ayuda-contextual-pantalla',
    orden: 5,
    titulo: 'Abrir y cerrar la guía contextual de pantalla',
    seccion: 'ayuda',
    componente: 'src/componentes/AyudaPantalla.jsx',
    escritorio: Object.freeze({
      viewport: '1280×800',
      layout: 'Modal centrado accesible con gestión de foco',
      requisitos: Object.freeze(['role="dialog"', 'sm:items-center', 'max-w-md']),
    }),
    movil: Object.freeze({
      viewport: '390×844',
      maxAnchoPx: 390,
      altoPx: 844,
      layout: 'Hoja inferior acotada a 85dvh con desplazamiento interno',
      requisitos: Object.freeze(['items-end', 'max-h-[85dvh]', 'overflow-y-auto', 'Cerrar ayuda']),
    }),
    criterioExito: 'Desplegar ayuda de la sección activa y cerrarla con botón o Escape en móvil y escritorio.',
  }),
])

export function escaparHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function extraerMensajeBruto(err) {
  if (err == null) return ''
  if (typeof err === 'string') return err
  if (err instanceof Error) return err.message || err.name || ''
  if (typeof err === 'object') {
    if (typeof err.message === 'string') return err.message
    if (typeof err.error === 'string') return err.error
    return ''
  }
  return String(err)
}

function redactarCadenaSensible(texto) {
  const limpio = String(texto ?? '')
    .replace(RE_GOOGLE_PRIVADO, '[redactado]')
    .replace(RE_BEARER, '[redactado]')
    .replace(RE_CORREO, '[redactado]')
    .replace(RE_CLAVES_SENSIBLES, '[redactado]')
    .replace(RE_TOKEN_LARGO, '[redactado]')
    .replace(/\s+/g, ' ')
    .trim()
  return limpio.slice(0, 240)
}

export function sanearErrorTecnico(err) {
  const bruto = extraerMensajeBruto(err)
  const saneado = redactarCadenaSensible(bruto)
  return saneado || 'Error técnico'
}

export function clasificarCodigoError(err, tarea = '') {
  if (typeof err === 'string' && CONJUNTO_CODIGOS_ERROR.has(err.trim())) {
    return err.trim()
  }
  const codigoObj = err && typeof err === 'object' ? String(err.codigoError || err.codigo || err.code || '').trim() : ''
  if (CONJUNTO_CODIGOS_ERROR.has(codigoObj)) return codigoObj

  const txt = `${extraerMensajeBruto(err)} ${err && typeof err === 'object' ? String(err.name || '') : ''} ${String(err?.status || '')}`
    .toLowerCase()
  const tareaLow = String(tarea || '').toLowerCase()

  if (/\b(?:401|403)\b|permiso|no autorizado|unauthorized|forbidden|sesi[oó]n|acceso denegado|inactivo|\brol\b/.test(txt)) {
    return 'ERR_PERMISO'
  }
  if (/network|failed to fetch|\bfetch\b|timeout|aborted|abort|conexi[oó]n|\bred\b|offline|sin internet|econn|enotfound|\b50[234]\b/.test(txt)) {
    return 'ERR_RED'
  }
  if (/congelar|snapshot/.test(txt) || tareaLow === 'congelar_reporte') {
    return 'ERR_CONGELAR'
  }
  if (/verversion|ver_version|versi[oó]n/.test(txt) || tareaLow === 'ver_version') {
    return 'ERR_VER_VERSION'
  }
  if (/exportar|l[aá]mina|\bblob\b|descarga|\bpdf\b|\bprint\b/.test(txt) || tareaLow === 'exportar_lamina') {
    return 'ERR_EXPORTAR'
  }
  if (/carga|cargar|\bload\b|\bjson\b|\bparse\b|\b404\b|no encontrado|leer/.test(txt)) {
    return 'ERR_CARGA'
  }
  return 'ERR_DESCONOCIDO'
}

function sanearTextoMetrica(valor) {
  const base = redactarCadenaSensible(valor)
  if (!base) return ''
  return base
    .replace(RE_ETIQUETA_DOC, '[redactado]')
    .replace(RE_ARCHIVO_DOC, '[redactado]')
    .replace(RE_MONEDA, '[redactado]')
    .replace(RE_MILES, '[redactado]')
    .replace(RE_UNIDAD_CIFRA, '[redactado]')
    .replace(RE_NUMERO_LARGO, '[redactado]')
    .replace(RE_DECIMAL_FIN, '[redactado]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)
}

function normalizarBasePublica(basePath) {
  const raw = String(basePath || '/amalaya-board/').trim()
  try {
    const u = new URL(raw, 'https://amalaya.local')
    let p = u.pathname || '/amalaya-board/'
    if (!p.startsWith('/')) p = `/${p}`
    if (!p.endsWith('/')) p = `${p}/`
    return p
  } catch {
    return '/amalaya-board/'
  }
}

function decodificarSeguro(txt) {
  let cur = String(txt || '')
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(cur)
      if (next === cur) break
      cur = next
    } catch {
      return i === 0 ? null : cur
    }
  }
  return cur
}

function contienePatronPrivado(texto) {
  RE_GOOGLE_PRIVADO.lastIndex = 0
  RE_CORREO.lastIndex = 0
  const hay = RE_GOOGLE_PRIVADO.test(texto) || RE_CORREO.test(texto)
  RE_GOOGLE_PRIVADO.lastIndex = 0
  RE_CORREO.lastIndex = 0
  return hay
}

function tieneSufijoSensible(sufijo) {
  if (!sufijo) return false
  if (RE_RUTA_PARAM_SENSIBLE.test(sufijo)) return true
  const dec = decodificarSeguro(sufijo)
  return dec === null || RE_RUTA_PARAM_SENSIBLE.test(dec)
}

function contieneParametroSensibleEnRuta(texto, dec, u) {
  for (const k of u.searchParams.keys()) {
    if (RE_PARMS_URL_SENSIBLES.test(String(k || '').trim())) return true
  }
  const idxRaw = texto.search(/[?#]/)
  if (idxRaw !== -1 && tieneSufijoSensible(texto.slice(idxRaw))) return true
  const idxDec = dec.search(/[?#]/)
  if (idxDec !== -1 && tieneSufijoSensible(dec.slice(idxDec))) return true
  if ((u.search || u.hash) && tieneSufijoSensible(`${u.search}${u.hash}`)) return true
  return false
}

export function sanearRutaActivo(rawRuta, fallbackBase = '/amalaya-board/') {
  const texto = String(rawRuta || '').trim()
  if (!texto) return ''
  const dec = decodificarSeguro(texto)
  if (dec === null || dec.indexOf('..') !== -1) return ''
  if (contienePatronPrivado(texto) || contienePatronPrivado(dec)) return ''
  try {
    const esAbsoluta = /^https?:\/\//i.test(texto)
    const u = new URL(texto, `https://amalaya.local${fallbackBase}`)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return ''
    const decPath = decodificarSeguro(u.pathname)
    if (decPath === null || decPath.indexOf('..') !== -1) return ''
    if (contieneParametroSensibleEnRuta(texto, dec, u)) return ''
    return esAbsoluta ? u.toString() : `${u.pathname}${u.search}${u.hash}`
  } catch {
    return ''
  }
}

function normalizarFechaCorte(fechaCorte, versionMostrada) {
  const cand = fechaCorte || versionMostrada?.fecha || ''
  if (cand instanceof Date && !Number.isNaN(cand.getTime())) return cand.toISOString()
  const txt = redactarCadenaSensible(String(cand || '').trim())
  if (txt) {
    const parsed = new Date(txt)
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
    return txt.slice(0, 32)
  }
  return new Date().toISOString()
}

function sanearPortada(portadaRaw, nombreFallback, modoSeguro) {
  if (portadaRaw && typeof portadaRaw === 'object') {
    return {
      titulo: redactarCadenaSensible(portadaRaw.titulo || nombreFallback || 'Amalaya') || 'Amalaya',
      subtitulo:
        redactarCadenaSensible(
          portadaRaw.subtitulo || 'Plan de negocios · Polígono de actuación concertada',
        ) || 'Plan de negocios · Polígono de actuación concertada',
      modo: redactarCadenaSensible(portadaRaw.modo || modoSeguro) || modoSeguro,
    }
  }
  if (typeof portadaRaw === 'string' && portadaRaw.trim()) {
    return {
      titulo: redactarCadenaSensible(portadaRaw) || 'Amalaya',
      subtitulo: 'Plan de negocios · Polígono de actuación concertada',
      modo: modoSeguro,
    }
  }
  return {
    titulo: redactarCadenaSensible(nombreFallback || 'Amalaya') || 'Amalaya',
    subtitulo: 'Plan de negocios · Polígono de actuación concertada',
    modo: modoSeguro,
  }
}

const RE_RUTAS_ESTATICAS_REEMPLAZABLES =
  /(?:^|\/)(?:lamina-|mapa-|modelo-completo|seguimiento-3d|observatorio|explorar|activos3d\/|presentacion\/|levantamiento\/visor\/|modelo\/|recorrido\/|capas\/)/i
const RE_HTML_RAIZ_ESTATICO = /^\/(?:[^/]+\/)?[^/]+\.html?$/i
const RE_CORTES_O_SNAPSHOTS = /^\/(?:[^/]+\/)?(?:cortes|snapshots)\//i
const RE_HASH_CONTENIDO_INMUTABLE = /(?:[.-][0-9a-f]{12,}\.[a-z0-9]+(?:$|\?)|[?&](?:sha256|hash|digest)=[0-9a-f]{12,})/i

export function esRutaEstaticaReemplazable(ruta) {
  const sinQuery = String(ruta || '').trim().split(/[?#]/)[0]
  if (!sinQuery) return false
  if (RE_RUTAS_ESTATICAS_REEMPLAZABLES.test(sinQuery)) return true
  try {
    const pathname = new URL(sinQuery, 'https://amalaya.local/').pathname
    if (RE_CORTES_O_SNAPSHOTS.test(pathname)) return false
    return RE_HTML_RAIZ_ESTATICO.test(pathname)
  } catch {
    return false
  }
}

function esActivoInmutableGarantizado(activo, rutaLimpia) {
  if (!rutaLimpia || activo?.inmutable === false) return false
  if (esRutaEstaticaReemplazable(rutaLimpia)) return false
  if (RE_HASH_CONTENIDO_INMUTABLE.test(rutaLimpia)) return true
  return Boolean(
    activo?.tipo_referencia === 'snapshot_congelado' ||
      activo?.tipo === 'snapshot_congelado',
  )
}

// UX-29: manifiesto visual careta-safe al corte.
// Rutas estáticas web usan `inmutable: false` y `tipo_referencia: 'referencia_versionada'`;
// solo snapshots congelados o rutas con hash inmutable llevan `inmutable: true`.
export function construirManifiestoVisualReporte({
  nombre,
  fechaCorte,
  modo,
  versionMostrada,
  basePath,
} = {}) {
  const base = normalizarBasePublica(basePath)
  const modoSeguro = modo === 'demo' ? 'demo' : (versionMostrada ? 'congelado' : 'vivo')
  const previo = versionMostrada?.activos_visuales
  const nombreCorte = redactarCadenaSensible(versionMostrada?.nombre || '') || null

  if (previo && typeof previo === 'object') {
    const verAppPrevia = redactarCadenaSensible((previo.version_ui ?? previo.version_app) || '') || null
    const verLevPrevia = redactarCadenaSensible(previo.version_levantamiento || '') || null
    const verCamPrevia = redactarCadenaSensible(previo.version_caminata || '') || null
    const activosPrevios = Array.isArray(previo.activos)
      ? previo.activos
          .filter((a) => a && typeof a === 'object')
          .map((a, idx) => {
            const ruta = sanearRutaActivo(a.ruta || a.url, base)
            const inmutable = esActivoInmutableGarantizado(a, ruta)
            const tipoRef = inmutable ? 'snapshot_congelado' : 'referencia_versionada'
            const candTipo = redactarCadenaSensible((a.tipo_referencia ?? a.tipo) || tipoRef) || tipoRef
            const tipo = !inmutable && candTipo === 'snapshot_congelado' ? 'referencia_versionada' : candTipo
            return {
              id: redactarCadenaSensible(a.id || `activo-${idx + 1}`) || `activo-${idx + 1}`,
              titulo: redactarCadenaSensible(a.titulo || a.nombre || 'Activo visual') || 'Activo visual',
              tipo,
              ruta,
              version: redactarCadenaSensible((a.version ?? verAppPrevia) || '') || 'No registrada en el corte',
              inmutable,
              tipo_referencia: tipoRef,
            }
          })
          .filter((a) => Boolean(a.ruta))
      : []

    const todosInmutables = activosPrevios.length > 0 && activosPrevios.every((a) => a.inmutable)
    return {
      portada: sanearPortada(previo.portada, nombreCorte || nombre, modoSeguro),
      nombre_corte: nombreCorte,
      fecha_corte: normalizarFechaCorte(previo.fecha_corte || versionMostrada?.fecha || fechaCorte, versionMostrada),
      version_levantamiento: verLevPrevia,
      version_caminata: verCamPrevia,
      version_app: verAppPrevia,
      version_ui: verAppPrevia,
      es_fallback_historico: false,
      modelo_respaldo: {
        estrategia: todosInmutables ? 'snapshot_congelado' : 'referencia_versionada',
        copia_inmutable_en_sitio: todosInmutables,
        datos_corte_en_drive: true,
        nota: todosInmutables
          ? 'Activos verificados con hash inmutable o snapshot congelado en Drive.'
          : 'Metadato descriptivo: las rutas estáticas del sitio son referencias versionadas reemplazables en otros despliegues; los datos del corte se conservan congelados en Drive.',
      },
      activos: activosPrevios,
    }
  }

  const fechaFinal = normalizarFechaCorte(versionMostrada?.fecha || fechaCorte, versionMostrada)
  if (versionMostrada) {
    const avisoLegacy = 'Corte previo sin inventario visual de activos · datos recalculados donde falten'
    return {
      portada: sanearPortada(null, nombreCorte || nombre, modoSeguro),
      nombre_corte: nombreCorte,
      fecha_corte: fechaFinal,
      version_levantamiento: null,
      version_caminata: null,
      version_app: null,
      version_ui: null,
      es_fallback_historico: true,
      aviso_legacy: avisoLegacy,
      modelo_respaldo: {
        estrategia: 'sin_inventario_visual',
        copia_inmutable_en_sitio: false,
        datos_corte_en_drive: true,
        nota: avisoLegacy,
      },
      activos: [],
    }
  }

  const corteTag = String(fechaFinal.slice(0, 10))
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, 24) || 'corte'

  const activos = [
    {
      id: 'lamina-zona-nucleo',
      titulo: 'Lámina Zona Núcleo',
      tipo: 'imagen',
      ruta: `${base}lamina-zona-nucleo.jpg?v=${VERSION_PORTAL_UI}&corte=${corteTag}`,
      version: VERSION_PORTAL_UI,
      inmutable: false,
      tipo_referencia: 'referencia_versionada',
    },
    {
      id: 'mapa-poligono',
      titulo: 'Plano del polígono PAC',
      tipo: 'imagen',
      ruta: `${base}mapa-poligono.jpg?v=${VERSION_PORTAL_UI}&corte=${corteTag}`,
      version: VERSION_PORTAL_UI,
      inmutable: false,
      tipo_referencia: 'referencia_versionada',
    },
    {
      id: 'modelos-3d',
      titulo: 'Catálogo de modelos 3D (manifest.json)',
      tipo: 'manifest3d',
      ruta: `${base}activos3d/manifest.json?v=${VERSION_LEVANTAMIENTO}&corte=${corteTag}`,
      version: VERSION_LEVANTAMIENTO,
      inmutable: false,
      tipo_referencia: 'referencia_versionada',
    },
    {
      id: 'storyboard',
      titulo: 'Storyboard y presentación interactiva',
      tipo: 'storyboard',
      ruta: `${base}presentacion/index.html?v=${VERSION_PORTAL_UI}&corte=${corteTag}`,
      version: VERSION_PORTAL_UI,
      inmutable: false,
      tipo_referencia: 'referencia_versionada',
    },
    {
      id: 'caminata-3d',
      titulo: 'Visor de caminata 3D (corte)',
      tipo: 'caminata3d',
      ruta: `${base}levantamiento/visor/index.html?v=${VERSION_CAMINATA}&corte=${corteTag}`,
      version: VERSION_CAMINATA,
      inmutable: false,
      tipo_referencia: 'referencia_versionada',
    },
  ]

  return {
    portada: sanearPortada(null, nombre, modoSeguro),
    nombre_corte: null,
    fecha_corte: fechaFinal,
    version_levantamiento: VERSION_LEVANTAMIENTO,
    version_caminata: VERSION_CAMINATA,
    version_app: VERSION_PORTAL_UI,
    version_ui: VERSION_PORTAL_UI,
    es_fallback_historico: false,
    modelo_respaldo: {
      estrategia: 'referencia_versionada',
      copia_inmutable_en_sitio: false,
      datos_corte_en_drive: true,
      nota: 'Metadato descriptivo: los archivos estáticos del sitio son referencias versionadas reemplazables en futuros despliegues; el snapshot de datos en Drive queda congelado al corte.',
    },
    activos,
  }
}

function normalizarIndicadoresLamina(indicadores) {
  if (!Array.isArray(indicadores)) return []
  return indicadores
    .map((item) => {
      if (Array.isArray(item)) {
        return {
          etiqueta: redactarCadenaSensible(item[0] ?? ''),
          valor: redactarCadenaSensible(item[1] ?? '—'),
          detalle: redactarCadenaSensible(item[2] ?? ''),
        }
      }
      if (!item || typeof item !== 'object') return null
      const etiqueta = redactarCadenaSensible(item.etiqueta || item.titulo || item.label || item.nombre || '')
      const valor = redactarCadenaSensible(item.valor ?? item.value ?? '—')
      const detalle = redactarCadenaSensible(item.detalle || item.nota || '')
      if (!etiqueta && !valor) return null
      return { etiqueta: etiqueta || 'Indicador', valor: valor || '—', detalle }
    })
    .filter(Boolean)
}

// UX-29: HTML autónomo e imprimible con escape estricto contra XSS.
export function generarLaminaHtmlReporte({
  titulo,
  subtitulo,
  fechaCorte,
  seccionId,
  textoResumen,
  indicadores,
  leyendaSupuestos,
  versionApp,
  versionLevantamiento,
} = {}) {
  const tituloLimpio = redactarCadenaSensible(titulo || 'Amalaya') || 'Amalaya'
  const subtituloLimpio = redactarCadenaSensible(subtitulo || 'Polígono de actuación concertada · Hermosillo, Sonora')
  const fechaLimpia = redactarCadenaSensible(fechaCorte || new Date().toISOString().slice(0, 10))
  const seccionLimpia = redactarCadenaSensible(seccionId || 'reporte')
  const resumenLimpio = redactarCadenaSensible(textoResumen || '')
  const listaIndicadores = normalizarIndicadoresLamina(indicadores)
  const verApp = versionApp === null
    ? 'No registrada en este corte'
    : (redactarCadenaSensible(versionApp || VERSION_PORTAL_UI) || VERSION_PORTAL_UI)
  const verLev = versionLevantamiento === null
    ? 'No registrada en este corte'
    : (redactarCadenaSensible(versionLevantamiento || VERSION_LEVANTAMIENTO) || VERSION_LEVANTAMIENTO)
  const notaSupuestosCustom = redactarCadenaSensible(leyendaSupuestos || '')
  const leyendaFinal = !notaSupuestosCustom
    ? `${LEYENDA_SUPUESTOS_BASE}.`
    : /supuestos de trabajo/i.test(notaSupuestosCustom)
      ? notaSupuestosCustom
      : `${LEYENDA_SUPUESTOS_BASE} · ${notaSupuestosCustom}`

  const tarjetasHtml = listaIndicadores.length
    ? listaIndicadores
        .map(
          (ind) =>
            `<article class="card"><div class="label">${escaparHtml(ind.etiqueta)}</div>` +
            `<div class="value">${escaparHtml(ind.valor)}</div>` +
            (ind.detalle ? `<div class="note">${escaparHtml(ind.detalle)}</div>` : '') +
            `</article>`,
        )
        .join('')
    : '<p class="empty">Sin indicadores seleccionados para este corte.</p>'

  return [
    '<!doctype html>',
    '<html lang="es">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<title>${escaparHtml(tituloLimpio)} — Lámina ejecutiva</title>`,
    '<style>',
    '*{box-sizing:border-box}body{margin:0;background:#FAF6EE;color:#2B211A;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.5;padding:32px 20px}',
    '.sheet{max-width:860px;margin:0 auto;border:1px solid #D8CFC0;border-radius:14px;padding:32px;background:#FFFDF9}',
    '.cover{border-bottom:1px solid #D8CFC0;padding-bottom:20px;margin-bottom:24px}',
    '.eyebrow{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#7A5E2A;font-weight:700}',
    'h1{margin:8px 0 6px;font-size:32px;line-height:1.15;color:#2B211A}',
    '.sub{margin:0;color:#5A4C30;font-size:14px}',
    '.meta{margin-top:10px;font-size:12px;color:#6B6151}',
    '.summary{margin:0 0 24px;padding:16px;border-left:3px solid #7A5E2A;background:#FAF6EE;font-size:14px;white-space:pre-line}',
    '.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:24px}',
    '.card{border:1px solid #D8CFC0;border-radius:10px;padding:14px;background:#FAF6EE}',
    '.label{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6B6151}',
    '.value{margin-top:6px;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;color:#2B211A}',
    '.note{margin-top:4px;font-size:11px;color:#5A4C30}',
    '.legend{margin-top:20px;padding-top:14px;border-top:1px solid #D8CFC0;font-size:12px;color:#5A4C30}',
    '.empty{font-size:13px;color:#6B6151}',
    '@media print{body{background:#fff;padding:0}.sheet{border:0;padding:16px}}',
    '</style>',
    '</head>',
    '<body>',
    '<main class="sheet">',
    '<header class="cover">',
    `<div class="eyebrow">Amalaya · Lámina de reporte · ${escaparHtml(seccionLimpia)}</div>`,
    `<h1>${escaparHtml(tituloLimpio)}</h1>`,
    subtituloLimpio ? `<p class="sub">${escaparHtml(subtituloLimpio)}</p>` : '',
    `<div class="meta">Fecha de corte: ${escaparHtml(fechaLimpia)} · Versión UI: ${escaparHtml(verApp)} · Levantamiento: ${escaparHtml(verLev)}</div>`,
    '</header>',
    resumenLimpio ? `<section class="summary" aria-label="Resumen ejecutivo">${escaparHtml(resumenLimpio)}</section>` : '',
    `<section class="grid" aria-label="Cifras seleccionadas">${tarjetasHtml}</section>`,
    `<footer class="legend">${escaparHtml(leyendaFinal)}</footer>`,
    '</main>',
    '</body>',
    '</html>',
  ].join('')
}

function normalizarClaveTecnica(valor, fallback) {
  const limpio = sanearTextoMetrica(valor)
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48)
  return limpio || fallback
}

function normalizarAppVersion(appVersion) {
  const verRaw = String(appVersion || VERSION_PORTAL_UI).trim()
  return /^[A-Za-z0-9._-]{1,24}$/.test(verRaw) && !/\d{4,}/.test(verRaw)
    ? verRaw
    : VERSION_PORTAL_UI
}

function normalizarEventoTecnico(raw) {
  if (!raw || typeof raw !== 'object') return null
  const exito = Boolean(raw.exito)
  const tarea = normalizarClaveTecnica(raw.tarea || 'operacion', 'operacion')
  const pantalla = normalizarClaveTecnica(raw.pantalla || 'reporte', 'reporte')
  const durRaw = raw.duracion_ms ?? raw.duracionMs
  const duracion_ms = Number.isFinite(Number(durRaw)) ? Math.max(0, Math.round(Number(durRaw))) : 0
  const tsCand = raw.ts ?? raw.fecha
  const parsed = tsCand ? new Date(tsCand) : null
  const ts = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString()
  const codCand = String(raw.codigo_error ?? raw.codigoError ?? '').trim()
  let codigo_error = 'OK'
  if (!exito) {
    codigo_error = CONJUNTO_CODIGOS_ERROR.has(codCand) && codCand !== 'OK'
      ? codCand
      : clasificarCodigoError(null, tarea)
  }
  return {
    ts,
    app_version: normalizarAppVersion(raw.app_version ?? raw.appVersion),
    pantalla,
    tarea,
    duracion_ms,
    exito,
    codigo_error,
  }
}

function leerEventosStorage() {
  if (typeof localStorage === 'undefined') {
    return memoriaDiagnostico.map(normalizarEventoTecnico).filter(Boolean).slice(-MAX_EVENTOS_DIAGNOSTICO)
  }
  try {
    const raw = localStorage.getItem(CLAVE_DIAGNOSTICO_TECNICO)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizarEventoTecnico).filter(Boolean).slice(-MAX_EVENTOS_DIAGNOSTICO)
  } catch {
    return memoriaDiagnostico.map(normalizarEventoTecnico).filter(Boolean).slice(-MAX_EVENTOS_DIAGNOSTICO)
  }
}

function guardarEventosStorage(lista) {
  const acotada = lista.map(normalizarEventoTecnico).filter(Boolean).slice(-MAX_EVENTOS_DIAGNOSTICO)
  memoriaDiagnostico.length = 0
  memoriaDiagnostico.push(...acotada)
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(CLAVE_DIAGNOSTICO_TECNICO, JSON.stringify(acotada))
  } catch {
    // Modo privado o almacenamiento lleno: se conserva la cola en memoria sin fallar.
  }
}

// UX-30: registra exclusivamente métrica técnica tipada y cerrada (<= 30 eventos), sin texto libre.
export function registrarEventoTecnico({
  appVersion,
  pantalla,
  tarea,
  duracionMs,
  exito,
  error,
  codigoError,
} = {}) {
  const ok = Boolean(exito)
  const tareaLimpia = normalizarClaveTecnica(tarea || 'operacion', 'operacion')
  const codExplicit = String(codigoError || '').trim()
  let codigoFinal = 'OK'
  if (!ok) {
    codigoFinal = CONJUNTO_CODIGOS_ERROR.has(codExplicit) && codExplicit !== 'OK'
      ? codExplicit
      : clasificarCodigoError(error, tareaLimpia)
  }

  const evento = normalizarEventoTecnico({
    ts: new Date().toISOString(),
    app_version: appVersion,
    pantalla: pantalla || 'reporte',
    tarea: tareaLimpia,
    duracion_ms: duracionMs,
    exito: ok,
    codigo_error: codigoFinal,
  })

  const actuales = leerEventosStorage()
  actuales.push(evento)
  guardarEventosStorage(actuales)
  return evento
}

export function obtenerDiagnosticoTecnico() {
  const eventos = leerEventosStorage()
  const exitosos = eventos.filter((e) => e && e.exito).length
  return {
    appVersion: VERSION_PORTAL_UI,
    versionLevantamiento: VERSION_LEVANTAMIENTO,
    versionCaminata: VERSION_CAMINATA,
    total: eventos.length,
    exitosos,
    fallidos: eventos.length - exitosos,
    eventos,
  }
}
