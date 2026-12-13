// ============================================================
// IMPACTO TERRITORIAL Y PLUSVALÍA POR CORREDOR — módulo ESM puro.
// Cero dependencias de React o del DOM; todas las tablas son
// promedios agregados por corredor vial sin lotes individuales
// ni nombres de propietarios privados (careta pública estricta).
// ============================================================

/**
 * Resumen agregado de plusvalía proyectada en la zona de influencia del PAC.
 */
export const RESUMEN_PLUSVALIA_PAC = Object.freeze({
  valorActualM2: 5919.54,
  valorAmalayaM2: 7985.46,
  incrementoM2: 2065.92,
  incrementoPct: Number((((7985.46 - 5919.54) / 5919.54) * 100).toFixed(1)),
  fuente:
    'Estudio agregado de valores catastrales y comerciales por corredor (PAC Amalaya, dic-2026) · proyección de estudio, sin lotes individuales',
})

/**
 * Valores catastrales, comerciales base y proyección Amalaya por corredor vial (MXN / m²).
 */
export const CORREDORES_SUELO_PAC = Object.freeze([
  Object.freeze({
    id: 'chihuahua',
    nombre: 'Chihuahua y ZH Centro',
    cat2013: 1200,
    cat2023: 2705,
    cat2027: 4040,
    tcm13_27Pct: 9.5,
    com2027Base: 5369.16,
    amalayaConservador: 7228.12,
    amalayaBase: 8518.33,
    amalayaAlto: 13533.81,
  }),
  Object.freeze({
    id: 'serdan',
    nombre: 'Serdán',
    cat2013: 2240,
    cat2023: 6114,
    cat2027: 7065,
    tcm13_27Pct: 9.0,
    com2027Base: 9389.39,
    amalayaConservador: 15961.12,
    amalayaBase: 18824.36,
    amalayaAlto: 29931.61,
  }),
  Object.freeze({
    id: 'garmendia',
    nombre: 'Garmendia',
    cat2013: 1585,
    cat2023: 3705,
    cat2027: 4911,
    tcm13_27Pct: 8.9,
    com2027Base: 6526.72,
    amalayaConservador: 9610.99,
    amalayaBase: 11337.43,
    amalayaAlto: 18030.94,
  }),
  Object.freeze({
    id: 'obregon',
    nombre: 'Álvaro Obregón',
    cat2013: 1785,
    cat2023: 3730,
    cat2027: 5075,
    tcm13_27Pct: 8.2,
    com2027Base: 6744.68,
    amalayaConservador: 9383.31,
    amalayaBase: 11079.93,
    amalayaAlto: 17639.95,
  }),
  Object.freeze({
    id: 'sufragio',
    nombre: 'Sufragio Efectivo',
    cat2013: 1200,
    cat2023: 2705,
    cat2027: 4012,
    tcm13_27Pct: 9.5,
    com2027Base: 5331.95,
    amalayaConservador: 7210.19,
    amalayaBase: 8497.88,
    amalayaAlto: 13502.45,
  }),
])

/**
 * Indicadores macro territoriales: el promedio de suelo está calculado y los 6 restantes
 * permanecen transparentemente pendientes de censo sin inventar cifras.
 */
export const INDICADORES_MACRO_HOJA3 = Object.freeze([
  Object.freeze({
    id: 'valor_promedio_suelo',
    nombre: 'Valor promedio del suelo (zona de influencia)',
    estado: 'calculado',
    actual: '$5,919.54 / m²',
    amalaya: '$7,985.46 / m² (+34.9%)',
  }),
  Object.freeze({
    id: 'patrimonio_poligono',
    nombre: 'Valor total del patrimonio inmobiliario del polígono',
    estado: 'pendiente_censo',
    actual: null,
    amalaya: null,
  }),
  Object.freeze({
    id: 'recaudacion_predial',
    nombre: 'Recaudación potencial de predial',
    estado: 'pendiente_censo',
    actual: null,
    amalaya: null,
  }),
  Object.freeze({
    id: 'nuevas_inversiones',
    nombre: 'Nuevas inversiones inducidas',
    estado: 'pendiente_censo',
    actual: null,
    amalaya: null,
  }),
  Object.freeze({
    id: 'empleos_permanentes',
    nombre: 'Empleos permanentes',
    estado: 'pendiente_censo',
    actual: null,
    amalaya: null,
  }),
  Object.freeze({
    id: 'flujo_visitantes',
    nombre: 'Flujo diario de visitantes',
    estado: 'pendiente_censo',
    actual: null,
    amalaya: null,
  }),
  Object.freeze({
    id: 'ocupacion_locales',
    nombre: 'Ocupación de locales comerciales',
    estado: 'pendiente_censo',
    actual: null,
    amalaya: null,
  }),
])

function aNumeroFinito(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  if (typeof valor === 'string') {
    const limpio = valor.trim().replace(/[$,\s]/g, '')
    if (!limpio) return null
    const num = Number(limpio)
    return Number.isFinite(num) ? num : null
  }
  return null
}

/**
 * Calcula diferencia absoluta y porcentual entre un escenario base y uno alternativo (UX-21).
 * Devuelve siempre un número finito en deltaAbs (0 si falta dato) y null en deltaPct cuando
 * valorBase es 0 o alguno de los valores no es finito, evitando NaN e Infinity.
 */
export function calcularDeltaEscenario(valorBase, valorAlternativo) {
  const base = aNumeroFinito(valorBase)
  const alt = aNumeroFinito(valorAlternativo)
  if (base === null || alt === null) {
    return { deltaAbs: 0, deltaPct: null }
  }
  const rawDelta = alt - base
  if (!Number.isFinite(rawDelta)) {
    return { deltaAbs: 0, deltaPct: null }
  }
  const deltaAbs = rawDelta === 0 ? 0 : rawDelta
  if (base === 0) {
    return { deltaAbs, deltaPct: null }
  }
  // Usamos |base| para conservar el signo real de mejora/deterioro aun con utilidades negativas.
  const rawPct = (deltaAbs / Math.abs(base)) * 100
  if (!Number.isFinite(rawPct)) {
    return { deltaAbs, deltaPct: null }
  }
  return {
    deltaAbs,
    deltaPct: rawPct === 0 ? 0 : rawPct,
  }
}

const fmtPeso2 = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const fmtPeso0 = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/**
 * Formatea valores de suelo por m² con 2 o 0 decimales en estilo MXN sin sufijo largo.
 */
export function formatoValorM2(valor, decimales = 2) {
  const n = Number(valor)
  if (!Number.isFinite(n)) return '—'
  return `$${(decimales === 0 ? fmtPeso0 : fmtPeso2).format(n)}`
}

/**
 * Formatea delta absoluto y porcentual para comparación de escenarios UX-21.
 */
export function formatoDeltaTexto(deltaAbs, deltaPct, formatearMonto) {
  const signo = deltaAbs > 0 ? '+' : ''
  const absTxt = `${signo}${formatearMonto(deltaAbs)}`
  if (deltaPct === null || !Number.isFinite(deltaPct)) return absTxt
  const signoPct = deltaPct > 0 ? '+' : ''
  return `${absTxt} (${signoPct}${deltaPct.toFixed(1)}%)`
}
