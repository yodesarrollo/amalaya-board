// ============================================================
// Puente vivo Por Capas ↔ Financiero ↔ Reporte (B1 · M16-02).
// Módulo ESM puro (sin React ni DOM obligatorio).
// Almacena y normaliza un escenario paramétrico local en
// localStorage ('amalaya_tramo_capas_v1'), 100% aislado de
// Finanzas_Lineas y resumenGlobal() en src/calc.js.
// ============================================================

export const PUENTE_CAPAS_KEY = 'amalaya_tramo_capas_v1'
export const PUENTE_CAPAS_VERSION = 1

const TEMAS_VALIDOS = new Set(['todo', 'urbanismo', 'arte', 'tecnologia', 'comercio'])

const RE_GOOGLE_PRIVADO = new RegExp(
  `https?:\\/\\/(?:docs|drive|sheets|script)\\.google\\.com[^\\s"'<>)]*` +
    `|https?:\\/\\/[^\\s"'<>)]*googleusercontent\\.com[^\\s"'<>)]*` +
    `|(?:docs|drive|sheets|script)\\.google\\.com\\/[^\\s"'<>)]*`,
  'gi',
)
const RE_CORREO = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
const RE_BEARER = /\bBearer\s+[^\s"'&,;)}\]]+/gi
const RE_CLAVES_SENSIBLES = new RegExp(
  `\\b(?:${['codigo', 'acceso'].join('_')}|${['liga', 'token'].join('_')}|access_token|refresh_token|api_key)\\s*(?:[:=]\\s*|\\s+)["']?[^\\s"'&,;)}\\]]+["']?` +
    `|\\b(?:token|secret|password|credencial)\\s*[:=]\\s*["']?[^\\s"'&,;)}\\]]+["']?`,
  'gi',
)

const fmtMxn = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const fmtDec = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 2,
})

export function escaparHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanearTextoPuente(val, maxLen = 280) {
  const limpio = String(val ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(RE_GOOGLE_PRIVADO, '[redactado]')
    .replace(RE_BEARER, '[redactado]')
    .replace(RE_CORREO, '[redactado]')
    .replace(RE_CLAVES_SENSIBLES, '[redactado]')
    .replace(/\s+/g, ' ')
    .trim()
  return limpio.slice(0, maxLen)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function numFinito(val, fallback = 0, { min = -Infinity, max = Infinity } = {}) {
  if (typeof val === 'boolean' || val === null || val === undefined || String(val).trim() === '') {
    return fallback
  }
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function entero(val, fallback = 0, { min = 0, max = Infinity } = {}) {
  return Math.round(numFinito(val, fallback, { min, max }))
}

function normalizarFechaIso(val) {
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val.toISOString()
  const txt = sanearTextoPuente(val, 40)
  if (txt) {
    const parsed = new Date(txt)
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
  }
  return new Date().toISOString()
}

function obtenerStoragePorDefecto() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage
    }
    if (typeof localStorage !== 'undefined') return localStorage
  } catch {
    return null
  }
  return null
}

function normalizarCapasDetalle(rawCapas, rawDetalle) {
  const mapaDetalle = new Map()
  if (Array.isArray(rawDetalle)) {
    for (const item of rawDetalle.slice(0, 30)) {
      if (!item || typeof item !== 'object') continue
      const id = sanearTextoPuente(item.id, 40)
      if (!id) continue
      const label = sanearTextoPuente(item.label || item.titulo || id, 96) || id
      const theme = sanearTextoPuente(item.theme || item.tema || '', 40)
      mapaDetalle.set(id, { id, label, theme })
    }
  }

  const ids = []
  const vistos = new Set()
  const fuenteIds = Array.isArray(rawCapas) ? rawCapas : [...mapaDetalle.keys()]
  for (const rawId of fuenteIds.slice(0, 30)) {
    const id = sanearTextoPuente(typeof rawId === 'object' ? rawId?.id : rawId, 40)
    if (!id || vistos.has(id)) continue
    vistos.add(id)
    ids.push(id)
    if (!mapaDetalle.has(id)) {
      const label = sanearTextoPuente(typeof rawId === 'object' ? rawId?.label || id : id, 96) || id
      mapaDetalle.set(id, { id, label, theme: '' })
    }
  }

  return {
    capas: ids,
    capasDetalle: ids.map((id) => mapaDetalle.get(id)),
  }
}

function normalizarPartidasCapex(rawPartidas) {
  if (!Array.isArray(rawPartidas)) return []
  return rawPartidas
    .filter((p) => p && typeof p === 'object')
    .slice(0, 30)
    .map((p) => ({
      id: sanearTextoPuente(p.id, 40),
      label: sanearTextoPuente(p.label || p.id, 96) || 'Partida',
      modo: ['metro', 'intervalo', 'fijo'].includes(p.modo) ? p.modo : 'fijo',
      cantidad: round2(numFinito(p.cantidad ?? p.quantity, 0, { min: 0, max: 1e6 })),
      costoUnitario: round2(numFinito(p.costoUnitario ?? p.unitCost, 0, { min: 0, max: 1e9 })),
      subtotal: round2(numFinito(p.subtotal, 0, { min: 0, max: 1e11 })),
    }))
    .filter((p) => Boolean(p.id || p.label))
}

function normalizarBeneficiosFideicomiso(rawBeneficios, reglaActivaFallback) {
  if (!Array.isArray(rawBeneficios) || rawBeneficios.length === 0) {
    if (!reglaActivaFallback) return []
    return [
      {
        id: 'regla_activa',
        titulo: 'Regla de ruta activa',
        regla: reglaActivaFallback,
        impacto: 'Alinea beneficios del corredor con la aportación al Fideicomiso PAC.',
      },
    ]
  }
  return rawBeneficios
    .filter((b) => b && typeof b === 'object')
    .slice(0, 12)
    .map((b, i) => ({
      id: sanearTextoPuente(b.id || `beneficio_${i + 1}`, 48) || `beneficio_${i + 1}`,
      titulo: sanearTextoPuente(b.titulo || 'Regla del Fideicomiso', 120) || 'Regla del Fideicomiso',
      regla: sanearTextoPuente(b.regla || '', 320),
      impacto: sanearTextoPuente(b.impacto || '', 280),
    }))
}

function normalizarCriteriosBancables(rawCrit) {
  const src = rawCrit && typeof rawCrit === 'object' ? rawCrit : {}
  const listaRaw = Array.isArray(src.criterios)
    ? src.criterios
    : Array.isArray(src.checks)
      ? src.checks
      : []

  const criterios = listaRaw
    .filter((c) => c && typeof c === 'object')
    .slice(0, 12)
    .map((c, i) => ({
      id: sanearTextoPuente(c.id || `criterio_${i + 1}`, 48) || `criterio_${i + 1}`,
      label: sanearTextoPuente(c.label || c.titulo || 'Criterio', 120) || 'Criterio',
      detail: sanearTextoPuente(c.detail || c.detalle || '', 240),
      met: Boolean(c.met),
      matched: Array.isArray(c.matched)
        ? c.matched.slice(0, 10).map((m) => sanearTextoPuente(m, 64)).filter(Boolean)
        : [],
    }))

  const totalDefault = criterios.length > 0 ? criterios.length : 4
  const cubiertosCalculado = criterios.length > 0 ? criterios.filter((c) => c.met).length : 0
  const total = entero(src.total, totalDefault, { min: 0, max: 20 })
  const cubiertos = entero(src.cubiertos ?? src.met, cubiertosCalculado, { min: 0, max: Math.max(total, cubiertosCalculado) })
  const pctFallback = total > 0 ? Math.round((cubiertos / total) * 100) : 0
  const porcentaje = round2(numFinito(src.porcentaje ?? src.percent, pctFallback, { min: 0, max: 100 }))

  return { cubiertos, total, porcentaje, criterios }
}

/**
 * Normaliza y valida una carga útil del puente Por Capas ↔ Financiero/Reporte.
 * Devuelve null si el insumo es nulo, corrupto o no corresponde a la versión 1.
 */
export function normalizarTramoCapas(raw) {
  let obj = raw
  if (typeof raw === 'string') {
    const txt = raw.trim()
    if (!txt) return null
    try {
      obj = JSON.parse(txt)
    } catch {
      return null
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
  if (obj.v !== undefined && obj.v !== null && Number(obj.v) !== PUENTE_CAPAS_VERSION) {
    return null
  }

  const rawTramo = obj.tramo && typeof obj.tramo === 'object' && !Array.isArray(obj.tramo) ? obj.tramo : null
  const rawResumen = obj.resumen && typeof obj.resumen === 'object' && !Array.isArray(obj.resumen) ? obj.resumen : null
  if (!rawTramo && !rawResumen) return null

  const t = rawTramo || {}
  const p = obj.parametros && typeof obj.parametros === 'object' && !Array.isArray(obj.parametros) ? obj.parametros : {}
  const r = rawResumen || {}
  const f = obj.fideicomiso && typeof obj.fideicomiso === 'object' && !Array.isArray(obj.fideicomiso) ? obj.fideicomiso : {}

  const longitudM = round2(numFinito(t.longitudM ?? t.lengthMeters, 200, { min: 20, max: 2000 }))
  const rawSep = numFinito(t.separacionTotemM ?? t.totemSpacing, 50, { max: 2000 })
  const separacionTotemM = rawSep > 0 ? round2(rawSep) : 50
  const { capas, capasDetalle } = normalizarCapasDetalle(t.capas, t.capasDetalle)

  const camOpexAnual = round2(numFinito(r.camOpexAnual, r.camOpexMensual !== undefined ? numFinito(r.camOpexMensual, 0) * 12 : 0, { min: 0, max: 1e11 }))
  const camOpexMensual = round2(numFinito(r.camOpexMensual, camOpexAnual / 12, { min: 0, max: 1e10 }))

  const camIngresosPropiosAnuales = round2(
    numFinito(
      r.camIngresosPropiosAnuales,
      r.camIngresosPropiosMensuales !== undefined ? numFinito(r.camIngresosPropiosMensuales, 0) * 12 : 0,
      { min: 0, max: 1e11 },
    ),
  )
  const camIngresosPropiosMensuales = round2(numFinito(r.camIngresosPropiosMensuales, camIngresosPropiosAnuales / 12, { min: 0, max: 1e10 }))

  const camAportacionAnual = round2(
    numFinito(
      r.camAportacionAnual,
      r.camAportacionMensual !== undefined ? numFinito(r.camAportacionMensual, 0) * 12 : 0,
      { min: 0, max: 1e11 },
    ),
  )
  const camAportacionMensual = round2(numFinito(r.camAportacionMensual, camAportacionAnual / 12, { min: 0, max: 1e10 }))

  const camIngresosTotalesAnuales = round2(
    numFinito(r.camIngresosTotalesAnuales, camIngresosPropiosAnuales + camAportacionAnual, { min: 0, max: 1e11 }),
  )
  const camIngresosTotalesMensuales = round2(numFinito(r.camIngresosTotalesMensuales, camIngresosTotalesAnuales / 12, { min: 0, max: 1e10 }))

  const camBalanceAnual = round2(numFinito(r.camBalanceAnual, camIngresosTotalesAnuales - camOpexAnual, { min: -1e11, max: 1e11 }))
  const camBalanceMensual = round2(numFinito(r.camBalanceMensual, camBalanceAnual / 12, { min: -1e10, max: 1e10 }))

  const camCoberturaOpexPct = round2(
    numFinito(
      r.camCoberturaOpexPct,
      camOpexAnual > 0 ? (camIngresosTotalesAnuales / camOpexAnual) * 100 : (camIngresosTotalesAnuales > 0 ? 100 : 0),
      { min: 0, max: 10000 },
    ),
  )
  const camCuotaEquilibrioMensual = round2(numFinito(r.camCuotaEquilibrioMensual, 0, { min: 0, max: 1e9 }))

  const complementariosGaleriaQrAnual = round2(numFinito(r.complementariosGaleriaQrAnual, 0, { min: 0, max: 1e11 }))
  const complementariosPantallasAnual = round2(numFinito(r.complementariosPantallasAnual, 0, { min: 0, max: 1e11 }))
  const complementariosAgua10Anual = round2(numFinito(r.complementariosAgua10Anual, 0, { min: 0, max: 1e11 }))
  const complementariosTotalAnual = round2(
    numFinito(
      r.complementariosTotalAnual,
      complementariosGaleriaQrAnual + complementariosPantallasAnual + complementariosAgua10Anual,
      { min: 0, max: 1e11 },
    ),
  )
  const complementariosTotalMensual = round2(numFinito(r.complementariosTotalMensual, complementariosTotalAnual / 12, { min: 0, max: 1e10 }))

  const combinadoIngresosAnuales = round2(
    numFinito(r.combinadoIngresosAnuales, camIngresosTotalesAnuales + complementariosTotalAnual, { min: 0, max: 1e11 }),
  )
  const combinadoIngresosMensuales = round2(numFinito(r.combinadoIngresosMensuales, combinadoIngresosAnuales / 12, { min: 0, max: 1e10 }))
  const combinadoBalanceAnual = round2(
    numFinito(r.combinadoBalanceAnual, combinadoIngresosAnuales - camOpexAnual, { min: -1e11, max: 1e11 }),
  )
  const combinadoBalanceMensual = round2(numFinito(r.combinadoBalanceMensual, combinadoBalanceAnual / 12, { min: -1e10, max: 1e10 }))
  const combinadoCoberturaOpexPct = round2(
    numFinito(
      r.combinadoCoberturaOpexPct,
      camOpexAnual > 0 ? (combinadoIngresosAnuales / camOpexAnual) * 100 : (combinadoIngresosAnuales > 0 ? 100 : 0),
      { min: 0, max: 10000 },
    ),
  )

  const capexTotal = round2(numFinito(r.capexTotal, 0, { min: 0, max: 1e12 }))
  const capexPorMetro = round2(numFinito(r.capexPorMetro, longitudM > 0 ? capexTotal / longitudM : 0, { min: 0, max: 1e10 }))

  const solarActivo = Boolean(r.solarActivo ?? capas.includes('solar'))
  const solarDemandaKwhDia = round2(numFinito(r.solarDemandaKwhDia, 0, { min: 0, max: 1e7 }))
  const solarGeneracionKwhDia = round2(numFinito(r.solarGeneracionKwhDia, 0, { min: 0, max: 1e7 }))
  const solarCoberturaPct = round2(numFinito(r.solarCoberturaPct, 0, { min: 0, max: 10000 }))
  const solarBancoBateriasKwh = round2(numFinito(r.solarBancoBateriasKwh, 0, { min: 0, max: 1e7 }))
  const solarKwpInstalados = round2(numFinito(r.solarKwpInstalados, 0, { min: 0, max: 1e6 }))
  const solarAreaM2 = round2(numFinito(r.solarAreaM2, 0, { min: 0, max: 1e7 }))
  const solarVeredicto = sanearTextoPuente(r.solarVeredicto || (solarActivo ? 'En estudio solar' : 'Sin generación solar activa'), 140)

  const reglaActiva = sanearTextoPuente(
    f.reglaActiva || 'La venta en calle, terrazas y activaciones culturales son exclusivas para comercios adheridos al Fideicomiso PAC.',
    320,
  )
  const beneficios = normalizarBeneficiosFideicomiso(f.beneficios, reglaActiva)
  const criteriosBancables = normalizarCriteriosBancables(f.criteriosBancables ?? f.nadbank ?? obj.nadbank)

  return {
    v: PUENTE_CAPAS_VERSION,
    actualizadoEn: normalizarFechaIso(obj.actualizadoEn),
    tramo: {
      longitudM,
      separacionTotemM,
      capas,
      capasDetalle,
      fondo: t.fondo === 'foto' ? 'foto' : 'croquis',
      tema: TEMAS_VALIDOS.has(t.tema) ? t.tema : 'todo',
      modo: t.modo === 'acumulativo' ? 'acumulativo' : 'tema',
    },
    parametros: {
      localesAdheridos: entero(p.localesAdheridos, 12, { min: 0, max: 500 }),
      cuotaMensualCam: round2(numFinito(p.cuotaMensualCam, 4500, { min: 0, max: 200000 })),
      solarCoveragePct: round2(numFinito(p.solarCoveragePct ?? p.coberturaSolarPct, 60, { min: 0, max: 100 })),
      solarAutonomyHours: round2(numFinito(p.solarAutonomyHours ?? p.respaldoBateriasHoras, 6, { min: 0, max: 72 })),
      comisionGaleriaPct: round2(numFinito(p.comisionGaleriaPct, 12.5, { min: 10, max: 15 })),
      obrasRotativas: entero(p.obrasRotativas, 24, { min: 0, max: 500 }),
      precioPromedioObra: round2(numFinito(p.precioPromedioObra, 18000, { min: 0, max: 5000000 })),
      tasaVentaAnualPct: round2(numFinito(p.tasaVentaAnualPct, 35, { min: 0, max: 100 })),
      pautaMensualPantalla: round2(numFinito(p.pautaMensualPantalla, 3000, { min: 0, max: 500000 })),
      habilitarAgua10: p.habilitarAgua10 === true,
    },
    resumen: {
      capexTotal,
      capexPorMetro,
      capexPartidas: normalizarPartidasCapex(r.capexPartidas),
      camOpexAnual,
      camOpexMensual,
      camIngresosPropiosAnuales,
      camIngresosPropiosMensuales,
      camAportacionAnual,
      camAportacionMensual,
      camIngresosTotalesAnuales,
      camIngresosTotalesMensuales,
      camBalanceAnual,
      camBalanceMensual,
      camCoberturaOpexPct,
      camCuotaEquilibrioMensual,
      solarActivo,
      solarDemandaKwhDia,
      solarGeneracionKwhDia,
      solarCoberturaPct,
      solarBancoBateriasKwh,
      solarKwpInstalados,
      solarAreaM2,
      solarVeredicto,
      complementariosGaleriaQrAnual,
      complementariosPantallasAnual,
      complementariosAgua10Anual,
      complementariosTotalAnual,
      complementariosTotalMensual,
      combinadoIngresosAnuales,
      combinadoIngresosMensuales,
      combinadoBalanceAnual,
      combinadoBalanceMensual,
      combinadoCoberturaOpexPct,
    },
    fideicomiso: {
      reglaActiva,
      beneficios,
      criteriosBancables,
    },
    notas: sanearTextoPuente(
      obj.notas || 'Supuestos paramétricos de estudio desde Por Capas; independientes del modelo base de Finanzas_Lineas.',
      320,
    ),
  }
}

export function leerTramoCapas(storage = obtenerStoragePorDefecto()) {
  if (!storage || typeof storage.getItem !== 'function') return null
  try {
    const raw = storage.getItem(PUENTE_CAPAS_KEY)
    if (!raw) return null
    return normalizarTramoCapas(raw)
  } catch {
    return null
  }
}

export function guardarTramoCapas(tramoRaw, storage = obtenerStoragePorDefecto()) {
  const normalizado = normalizarTramoCapas(tramoRaw)
  if (!normalizado) return null
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(PUENTE_CAPAS_KEY, JSON.stringify(normalizado))
    } catch {
      return null
    }
  }
  return normalizado
}

export function limpiarTramoCapas(storage = obtenerStoragePorDefecto()) {
  if (!storage || typeof storage.removeItem !== 'function') return false
  try {
    storage.removeItem(PUENTE_CAPAS_KEY)
    return true
  } catch {
    return false
  }
}

// --- Helpers puros de formateo -------------------------------
export function formatoMonedaPuente(n) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  return `${fmtMxn.format(Math.round(v))} MXN`
}

export function formatoPorcentajePuente(n, decimales = 1) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  return `${v.toFixed(decimales)}%`
}

export function formatoDecimalPuente(n) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  return fmtDec.format(v)
}

export function formatoFechaPuente(iso) {
  const f = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(f.getTime())) return '—'
  return f.toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function describirCapasTramo(tramo) {
  const norm = normalizarTramoCapas(tramo)
  if (!norm) return []
  return norm.tramo.capasDetalle.length
    ? norm.tramo.capasDetalle.map((c) => c.label)
    : norm.tramo.capas
}

// --- Bloque HTML saneado para lámina descargable/imprimible --
const ESTILOS_BLOQUE_CORREDOR =
  '.corredor-cam{margin:24px 0;padding:20px;border:1px solid #D8CFC0;border-radius:12px;background:#FAF6EE;break-inside:avoid}' +
  '.corredor-cam h2{margin:0 0 6px;font-size:18px;color:#2B211A}' +
  '.corredor-cam-meta{margin:0 0 14px;font-size:12px;color:#5A4C30}' +
  '.corredor-cam-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}' +
  '.corredor-cam-card{border:1px solid #D8CFC0;border-radius:8px;padding:10px 12px;background:#FFFDF9}' +
  '.corredor-cam-card .k{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#6B6151}' +
  '.corredor-cam-card .v{margin-top:4px;font-size:16px;font-weight:700;font-variant-numeric:tabular-nums;color:#2B211A}' +
  '.corredor-cam-card .s{margin-top:3px;font-size:11px;color:#5A4C30}' +
  '.corredor-cam-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}' +
  '.corredor-cam-chip{font-size:11px;padding:3px 8px;border:1px solid #D8CFC0;border-radius:999px;background:#FFFDF9;color:#2B211A}' +
  '.corredor-cam-box{border-top:1px solid #D8CFC0;padding-top:10px;margin-top:10px;font-size:12px;color:#2B211A}' +
  '.corredor-cam-list{margin:6px 0 0;padding-left:18px;font-size:12px;color:#5A4C30}' +
  '.corredor-cam-note{margin:10px 0 0;font-size:11px;color:#6B6151}'

export function generarBloqueCorredorCamHtml(tramoRaw) {
  const data = normalizarTramoCapas(tramoRaw)
  if (!data) {
    return (
      '<section id="r-corredor-cam" class="corredor-cam" aria-label="Corredor operativo CAM y Fideicomiso">' +
      '<h2>Corredor operativo, CAM y Fideicomiso (Por Capas)</h2>' +
      '<p class="corredor-cam-meta">Sin tramo enviado desde Amalaya por capas en este navegador.</p>' +
      '<p class="corredor-cam-note">Esta sección es una referencia paramétrica opcional e independiente: no suma ni altera las cifras base ni el valor por acción del Reporte.</p>' +
      '</section>'
    )
  }

  const { tramo, parametros, resumen, fideicomiso } = data
  const etiquetasCapas = describirCapasTramo(data)
  const crit = fideicomiso.criteriosBancables

  const tarjetas = [
    {
      k: 'CAPEX paramétrico',
      v: formatoMonedaPuente(resumen.capexTotal),
      s: `${formatoMonedaPuente(resumen.capexPorMetro)}/m · ${tramo.longitudM} m`,
    },
    {
      k: 'OPEX CAM',
      v: `${formatoMonedaPuente(resumen.camOpexMensual)} / mes`,
      s: `${formatoMonedaPuente(resumen.camOpexAnual)} / año`,
    },
    {
      k: 'Ingresos + cuotas CAM',
      v: `${formatoMonedaPuente(resumen.camIngresosTotalesMensuales)} / mes`,
      s: `${formatoMonedaPuente(resumen.camIngresosTotalesAnuales)} / año (${parametros.localesAdheridos} locales)`,
    },
    {
      k: 'Balance operativo CAM',
      v: `${formatoMonedaPuente(resumen.camBalanceMensual)} / mes`,
      s: `${formatoMonedaPuente(resumen.camBalanceAnual)} / año · cobertura ${formatoPorcentajePuente(resumen.camCoberturaOpexPct)}`,
    },
    {
      k: 'Autonomía solar',
      v: formatoPorcentajePuente(resumen.solarCoberturaPct),
      s: `${formatoDecimalPuente(resumen.solarGeneracionKwhDia)} / ${formatoDecimalPuente(resumen.solarDemandaKwhDia)} kWh/d · baterías ${formatoDecimalPuente(resumen.solarBancoBateriasKwh)} kWh`,
    },
    {
      k: 'Ingresos complementarios',
      v: `${formatoMonedaPuente(resumen.complementariosTotalMensual)} / mes`,
      s: `${formatoMonedaPuente(resumen.complementariosTotalAnual)} / año · combinado ${formatoPorcentajePuente(resumen.combinadoCoberturaOpexPct)}`,
    },
  ]

  const tarjetasHtml = tarjetas
    .map(
      (t) =>
        `<article class="corredor-cam-card"><div class="k">${escaparHtml(t.k)}</div>` +
        `<div class="v">${escaparHtml(t.v)}</div>` +
        `<div class="s">${escaparHtml(t.s)}</div></article>`,
    )
    .join('')

  const chipsHtml = etiquetasCapas.length
    ? `<div class="corredor-cam-chips" aria-label="Capas activas del tramo">${etiquetasCapas
        .map((lbl) => `<span class="corredor-cam-chip">${escaparHtml(lbl)}</span>`)
        .join('')}</div>`
    : '<p class="corredor-cam-note">Sin capas seleccionadas en el tramo enviado.</p>'

  const criteriosHtml = crit.criterios.length
    ? `<ul class="corredor-cam-list">${crit.criterios
        .map(
          (c) =>
            `<li><strong>${escaparHtml(c.met ? '✓' : '○')} ${escaparHtml(c.label)}:</strong> ${escaparHtml(
              c.met
                ? c.matched.length
                  ? `Cubierto (${c.matched.join(', ')})`
                  : 'Cubierto'
                : c.detail || 'Pendiente de activar capa',
            )}</li>`,
        )
        .join('')}</ul>`
    : ''

  const beneficiosHtml = fideicomiso.beneficios.length
    ? `<ul class="corredor-cam-list">${fideicomiso.beneficios
        .map((b) => `<li><strong>${escaparHtml(b.titulo)}:</strong> ${escaparHtml(b.regla)}</li>`)
        .join('')}</ul>`
    : ''

  return [
    '<section id="r-corredor-cam" class="corredor-cam" aria-label="Corredor operativo CAM y Fideicomiso">',
    '<h2>Corredor operativo, CAM y Fideicomiso (Por Capas)</h2>',
    `<p class="corredor-cam-meta">Tramo de ${escaparHtml(tramo.longitudM)} m · tótems c/${escaparHtml(tramo.separacionTotemM)} m · ${escaparHtml(etiquetasCapas.length)} capas activas · actualizado ${escaparHtml(formatoFechaPuente(data.actualizadoEn))}</p>`,
    `<div class="corredor-cam-grid">${tarjetasHtml}</div>`,
    chipsHtml,
    '<div class="corredor-cam-box">',
    `<div><strong>Fideicomiso PAC:</strong> ${escaparHtml(fideicomiso.reglaActiva)}</div>`,
    beneficiosHtml,
    '</div>',
    '<div class="corredor-cam-box">',
    `<div><strong>Criterios bancables (NADBank / EDGE):</strong> ${escaparHtml(crit.cubiertos)} / ${escaparHtml(crit.total)} cubiertos (${escaparHtml(formatoPorcentajePuente(crit.porcentaje, 0))})</div>`,
    `<div><strong>Veredicto solar:</strong> ${escaparHtml(resumen.solarVeredicto)} · <strong>Balance combinado CAM + complementarios:</strong> ${escaparHtml(formatoMonedaPuente(resumen.combinadoBalanceAnual))}/año</div>`,
    criteriosHtml,
    '</div>',
    `<p class="corredor-cam-note">${escaparHtml(data.notas)}</p>`,
    '</section>',
  ].join('')
}

export function insertarBloqueCorredorEnLaminaHtml(htmlBase, tramoRaw) {
  const base = String(htmlBase || '')
  if (!base) return base
  const bloque = generarBloqueCorredorCamHtml(tramoRaw)
  let conEstilo = base
  if (conEstilo.includes('</style>') && !conEstilo.includes('.corredor-cam{')) {
    conEstilo = conEstilo.replace('</style>', () => `${ESTILOS_BLOQUE_CORREDOR}</style>`)
  }
  if (conEstilo.includes('<footer class="legend">')) {
    return conEstilo.replace('<footer class="legend">', () => `${bloque}<footer class="legend">`)
  }
  if (conEstilo.includes('</main>')) {
    return conEstilo.replace('</main>', () => `${bloque}</main>`)
  }
  return `${conEstilo}${bloque}`
}
