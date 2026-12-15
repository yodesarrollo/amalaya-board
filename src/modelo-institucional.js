// ============================================================================
// MOTOR FINANCIERO INSTITUCIONAL UNIFICADO — Amalaya · Tierra Sonora
// Consolida la tesis de inversión de Puebla Arquitectos (ago-2026) con la
// economía operativa real de Hermosillo (Zona Núcleo, Fase 1, Foro, CAM y
// Cascada del Fideicomiso Mixto).
//
// Módulo ESM puro sin dependencias de React ni del DOM.
// ============================================================================

import { configNum, lineasVigentes, m2Construidos, mapaConfig, montoLinea, normalizarId } from './calc.js'

export const PARAMETROS_INSTITUCIONALES_DEFECTO = Object.freeze({
  alcance: 'zona_nucleo', // 'zona_nucleo' | 'fase_1' | 'foro_solo'
  ltvPct: 70,
  equityPct: 30,
  tasaDeudaVerdePct: 9.5,
  tasaDeudaComercialPct: 11.0,
  plazoDeudaAnios: 15,
  usarDeudaVerdeEdge: true,
  contingenciaHardCostPct: 12,
  capRateSalidaPct: 9.0,
  crecimientoNoiAnualPct: 4.0,
  reservaCapexPct: 3.0,
  costoVentaSalidaPct: 3.0,
  rampaOperativa: Object.freeze([0.70, 0.90, 1.00, 1.04, 1.0816]),
  preventaLoftsN3: false,
  lpSharePct: 80,
  tasaPreferenteLpPct: 9.0,
  splitSuperutilidadLpPct: 80,
})

export const METAS_TESIS_PG_LUIS = Object.freeze({
  yocMinPct: 9.5,
  yocMaxPct: 10.5,
  dscrMin: 1.25,
  tirMinPct: 19.5,
  tirMaxPct: 23.0,
  moicMin: 2.2,
  moicMax: 2.5,
  capRateMinPct: 8.5,
  capRateMaxPct: 11.5,
})

export const ARBITRAJE_SUELO_HISTORICO = Object.freeze({
  descuentoVsPeriferiaPct: 60,
  plusvaliaRefTrimestralPct: 12,
  sueloCentroPromedioM2: 5919.54,
  sueloCentroProyectadoM2: 7985.46,
  techoCompraDirectaM2: 8000,
  reglaAportacion:
    'Por encima de $8,000/m² en suelo centro se prioriza aportación al Fideicomiso (cascada LP/GP) en lugar de compra en efectivo.',
})

export const CAM_CORREDOR_200M = Object.freeze({
  longitudM: 200,
  capexTramo: 12500000,
  bdanPct: 80,
  equityFideicomiso: 2500000,
  opexMensual: Object.freeze({
    seguridadFemeninaC5: 75000,
    limpiezaJardineriaAgua: 45000,
    wifiSolarSensores: 25000,
    programacionGestion: 45000,
  }),
  ingresosMensuales: Object.freeze({
    cuotaCamComercios: 84000,
    pautaPantallasAudio: 60000,
    galeriaQrComision: 20000,
    patrociniosMerchAgua: 45000,
  }),
  totalOpexMensual: 190000,
  totalIngresosMensuales: 209000,
  superavitMensual: 19000,
  totalOpexAnual: 2280000,
  totalIngresosAnuales: 2508000,
  cuotaReferenciaM2Mes: 35,
  comerciosBase: 20,
  m2AdheridosBase: 2400,
})

const PREVENTA_N3_CONFIG = Object.freeze({
  lofts: 28,
  m2PorLoft: 48,
  precioM2Venta: 42000,
  ventaBrutaTotal: 56448000,
  creditoNetoCapex: 45500000, // venta bruta menos costos comerciales/fiscales de colocación
})

const IDS_FASE_1 = new Set(['E-001', 'E-004', 'E-005'])

function num(valor, fallback = 0, { min = -Infinity, max = Infinity } = {}) {
  if (valor === undefined || valor === null || valor === '' || typeof valor === 'boolean') {
    return Math.min(max, Math.max(min, fallback))
  }
  const n = typeof valor === 'number' ? valor : Number(String(valor).replace(/[$,%\s]/g, '').trim())
  if (!Number.isFinite(n)) return Math.min(max, Math.max(min, fallback))
  return Math.min(max, Math.max(min, n))
}

function redondear(n, decimales = 2) {
  if (!Number.isFinite(n)) return 0
  const f = Math.pow(10, decimales)
  return Math.round(n * f) / f
}

export function esIngresoDefensivo(concepto = '') {
  const c = normalizarId(concepto)
  if (c.includes('dinamic')) return false
  if (c.includes('defensiv')) return true
  return (
    c.includes('nnn') ||
    c.includes('renta') ||
    c.includes('oficina') ||
    c.includes('pension') ||
    c.includes('patrocini') ||
    c.includes('naming') ||
    c.includes('vivienda') ||
    c.includes('loft')
  )
}

function esLineaViviendaN3(concepto = '') {
  const c = normalizarId(concepto)
  return c.includes('loft') || c.includes('vivienda') || c.includes('creadores_n3')
}

export function pagoAnualFrances(tasaDecimal, plazoAnios, principal) {
  if (!Number.isFinite(principal) || principal <= 0 || !Number.isFinite(plazoAnios) || plazoAnios <= 0) {
    return 0
  }
  if (!Number.isFinite(tasaDecimal) || tasaDecimal <= 0) {
    return principal / plazoAnios
  }
  const denom = 1 - Math.pow(1 + tasaDecimal, -plazoAnios)
  return denom > 0 ? (principal * tasaDecimal) / denom : 0
}

export function saldoInsolutoAnio(tasaDecimal, plazoAnios, principal, anio) {
  if (!Number.isFinite(principal) || principal <= 0 || anio <= 0) return Math.max(0, principal || 0)
  if (anio >= plazoAnios) return 0
  const pago = pagoAnualFrances(tasaDecimal, plazoAnios, principal)
  let saldo = principal
  for (let i = 0; i < anio; i++) {
    saldo = Math.max(0, saldo * (1 + tasaDecimal) - pago)
  }
  return saldo
}

export function calcularTir(flujos = []) {
  if (!Array.isArray(flujos) || flujos.length < 2) return 0
  const tienePos = flujos.some((c) => c > 0)
  const tieneNeg = flujos.some((c) => c < 0)
  if (!tienePos || !tieneNeg) return 0

  const npv = (r) => flujos.reduce((acc, cf, t) => acc + cf / Math.pow(1 + r, t), 0)
  const dnpv = (r) =>
    flujos.reduce((acc, cf, t) => (t === 0 ? acc : acc - (t * cf) / Math.pow(1 + r, t + 1)), 0)

  let r = 0.18
  for (let i = 0; i < 120; i++) {
    const f = npv(r)
    const df = dnpv(r)
    if (!Number.isFinite(f) || !Number.isFinite(df) || Math.abs(df) < 1e-12) break
    const next = r - f / df
    if (!Number.isFinite(next) || next <= -0.98 || next > 5) break
    if (Math.abs(next - r) < 1e-8) return next
    r = next
  }

  // Fallback robusto por bisección
  let lo = -0.95
  let hi = 3.0
  let fLo = npv(lo)
  for (let i = 0; i < 90; i++) {
    const mid = (lo + hi) / 2
    const fMid = npv(mid)
    if (!Number.isFinite(fMid)) break
    if (Math.abs(fMid) < 1e-6) return mid
    if ((fLo > 0 && fMid > 0) || (fLo < 0 && fMid < 0)) {
      lo = mid
      fLo = fMid
    } else {
      hi = mid
    }
  }
  const cand = (lo + hi) / 2
  return Number.isFinite(cand) ? cand : 0
}

/**
 * Evalúa un espacio individual corrigiendo el cálculo de suelo (m² de terreno)
 * vs. obra (m² construidos) + 12% contingencia + clasificación Defensivo/Dinámico.
 */
export function evaluarActivoInstitucional(
  espacio,
  factores = [],
  lineas = [],
  escenarios = [],
  config = {},
  opciones = {},
) {
  const opts = { ...PARAMETROS_INSTITUCIONALES_DEFECTO, ...(opciones || {}) }
  const id = String(espacio?.id || '')
  const tipo = normalizarId(espacio?.tipo)
  const factoresEsp = factores.filter((f) => String(f.espacio_id) === id)
  const factorAreaConst = factoresEsp.find((f) => normalizarId(f.etiqueta) === 'area_construida')
  const areaConstFactor = factorAreaConst ? Number(factorAreaConst.valor) : NaN

  const m2Terreno = Math.max(0, Number(espacio?.m2) || 0)
  const { m2c } = m2Construidos(espacio, factoresEsp)
  const m2ConstruidoReal =
    Number.isFinite(areaConstFactor) && areaConstFactor > 0 ? areaConstFactor : m2c

  const valorM2Suelo = configNum(config, `valor_m2_${tipo}`, configNum(config, 'valor_m2', 0))
  const costoM2Obra = configNum(config, `costo_m2_${tipo}`, configNum(config, 'costo_m2', 0))

  const valorSuelo = m2Terreno * valorM2Suelo
  const costoObra = m2ConstruidoReal * costoM2Obra
  const contingencia = costoObra * (num(opts.contingenciaHardCostPct, 12, { min: 0, max: 50 }) / 100)
  const capexBruto = valorSuelo + costoObra + contingencia

  const aplicaPreventaN3 = Boolean(opts.preventaLoftsN3) && id === 'E-004'
  const creditoPreventa = aplicaPreventaN3 ? Math.min(capexBruto * 0.65, PREVENTA_N3_CONFIG.creditoNetoCapex) : 0
  const capexNeto = Math.max(1, capexBruto - creditoPreventa)

  const lineasVig = lineasVigentes(
    lineas.filter((l) => String(l.espacio_id) === id),
    escenarios.filter((e) => String(e.espacio_id) === id),
  )

  let ingresoDefensivo = 0
  let ingresoDinamico = 0
  let costoTotal = 0
  let ahorroResidencialQuitado = 0
  const errores = []

  for (const l of lineasVig) {
    const { valor, error } = montoLinea(l, factoresEsp)
    if (error || !Number.isFinite(valor)) {
      errores.push({ linea: l, error: error || 'Monto inválido' })
      continue
    }
    const t = normalizarId(l.tipo)
    if (t === 'ingreso') {
      if (aplicaPreventaN3 && esLineaViviendaN3(l.concepto)) {
        ahorroResidencialQuitado += valor * 0.18
        continue
      }
      if (esIngresoDefensivo(l.concepto)) ingresoDefensivo += valor
      else ingresoDinamico += valor
    } else if (t === 'costo') {
      costoTotal += valor
    }
  }

  if (aplicaPreventaN3 && ahorroResidencialQuitado > 0) {
    costoTotal = Math.max(0, costoTotal - ahorroResidencialQuitado)
  }

  // Sin certificación EDGE se pierde el ahorro de energía/agua (-40% utilities),
  // elevando el gasto operativo anual (~2.5% del ingreso del activo).
  const ingresoTotal = ingresoDefensivo + ingresoDinamico
  const sobrecostoSinEdge = opts.usarDeudaVerdeEdge ? 0 : ingresoTotal * 0.025
  const costoFinal = costoTotal + sobrecostoSinEdge

  const noiAnual = ingresoTotal - costoFinal
  const yocPct = capexNeto > 0 ? (noiAnual / capexNeto) * 100 : 0

  return {
    espacioId: id,
    nombre: espacio?.nombre || id,
    tipo,
    enFase1: IDS_FASE_1.has(id),
    m2Terreno: redondear(m2Terreno, 1),
    m2Construidos: redondear(m2ConstruidoReal, 1),
    valorSuelo: redondear(valorSuelo, 0),
    costoObra: redondear(costoObra, 0),
    contingencia: redondear(contingencia, 0),
    creditoPreventa: redondear(creditoPreventa, 0),
    capexBruto: redondear(capexBruto, 0),
    capexNeto: redondear(capexNeto, 0),
    ingresoDefensivo: redondear(ingresoDefensivo, 0),
    ingresoDinamico: redondear(ingresoDinamico, 0),
    ingresoTotal: redondear(ingresoTotal, 0),
    costoTotal: redondear(costoFinal, 0),
    noiAnual: redondear(noiAnual, 0),
    yocPct: redondear(yocPct, 2),
    errores,
  }
}

/**
 * Calcula la cascada de distribución en 4 tramos del Fideicomiso Mixto (Lámina 13).
 * Invariante: lpTotal + gpTotal === poolDistribuible (conservación exacta).
 */
export function calcularCascadaFideicomiso(
  equityTotal,
  flujosOperativosDespuesDeuda = [],
  equityNetoSalida = 0,
  opciones = {},
) {
  const opts = { ...PARAMETROS_INSTITUCIONALES_DEFECTO, ...(opciones || {}) }
  const eq = Math.max(0, Number(equityTotal) || 0)
  const lpShare = num(opts.lpSharePct, 80, { min: 1, max: 99 }) / 100
  const gpShare = 1 - lpShare
  const prefPct = num(opts.tasaPreferenteLpPct, 9, { min: 0, max: 25 }) / 100
  const splitLp = num(opts.splitSuperutilidadLpPct, 80, { min: 0, max: 100 }) / 100
  const splitGp = 1 - splitLp

  const aportacionLp = eq * lpShare
  const aportacionGp = eq * gpShare

  const sumaOperativaPos = flujosOperativosDespuesDeuda.reduce((s, x) => s + Math.max(0, x), 0)
  const pool = Math.max(0, sumaOperativaPos + Math.max(0, equityNetoSalida))

  // Tramo 1: Retorno de capital a LPs (100% flujos iniciales hacia LPs)
  const tramo1Lp = Math.min(pool, aportacionLp)
  const rem1 = Math.max(0, pool - tramo1Lp)

  // Tramo 2: Tasa preferente LP acumulada (5 años operativos)
  const prefObjetivoLp = aportacionLp * (Math.pow(1 + prefPct, 5) - 1)
  const tramo2Lp = Math.min(rem1, prefObjetivoLp)
  const rem2 = Math.max(0, rem1 - tramo2Lp)

  // Tramo 3: Nivelación (Catch-up GP): retorno capital GP + igualación 20% sobre superutilidad preferente
  const catchUpObjetivo = aportacionGp + (splitLp > 0 ? tramo2Lp * (splitGp / splitLp) : 0)
  const tramo3Gp = Math.min(rem2, catchUpObjetivo)
  const rem3 = Math.max(0, rem2 - tramo3Gp)

  // Tramo 4: Interés ganado (Split 80/20 sobre superutilidades restantes)
  const tramo4Lp = rem3 * splitLp
  const tramo4Gp = rem3 - tramo4Lp

  const lpTotal = tramo1Lp + tramo2Lp + tramo4Lp
  const gpTotal = tramo3Gp + tramo4Gp

  return {
    poolDistribuible: redondear(pool, 0),
    aportacionLp: redondear(aportacionLp, 0),
    aportacionGp: redondear(aportacionGp, 0),
    lpSharePct: redondear(lpShare * 100, 1),
    gpSharePct: redondear(gpShare * 100, 1),
    tasaPreferenteLpPct: redondear(prefPct * 100, 2),
    splitSuperutilidadLpPct: redondear(splitLp * 100, 1),
    tramos: [
      {
        id: 'retorno_capital_lp',
        titulo: '1. Retorno de Capital (LPs)',
        regla: '100% flujos iniciales hacia LPs',
        lp: redondear(tramo1Lp, 0),
        gp: 0,
      },
      {
        id: 'tasa_preferente_lp',
        titulo: `2. Tasa Preferente LP (${redondear(prefPct * 100, 1)}%)`,
        regla: 'Rendimiento preferente acumulado 5 años para LPs',
        lp: redondear(tramo2Lp, 0),
        gp: 0,
      },
      {
        id: 'catchup_gp',
        titulo: '3. Tramo Nivelación (Catch-up GP)',
        regla: 'Recuperación de capital GP e igualación proporcional',
        lp: 0,
        gp: redondear(tramo3Gp, 0),
      },
      {
        id: 'split_superutilidades',
        titulo: `4. Interés Ganado (Split ${Math.round(splitLp * 100)}/${Math.round(splitGp * 100)})`,
        regla: 'Reparto sobre superutilidades remanentes',
        lp: redondear(tramo4Lp, 0),
        gp: redondear(tramo4Gp, 0),
      },
    ],
    lpTotal: redondear(lpTotal, 0),
    gpTotal: redondear(gpTotal, 0),
    moicLp: aportacionLp > 0 ? redondear(lpTotal / aportacionLp, 2) : 0,
    moicGp: aportacionGp > 0 ? redondear(gpTotal / aportacionGp, 2) : 0,
  }
}

export function simularSensibilidadCapRate(resultadoBase, capRates = [8.5, 9.0, 9.5, 10.5, 11.5]) {
  if (!resultadoBase || typeof resultadoBase !== 'object') return []
  const noiAno6 = Number(resultadoBase.noiAno6Salida) || 0
  const costoVenta = num(resultadoBase.parametros?.costoVentaSalidaPct, 3, { min: 0, max: 15 }) / 100
  const saldoDeuda = Number(resultadoBase.saldoDeudaSalida) || 0
  const equity = Math.max(1, Number(resultadoBase.equityTotal) || 1)
  const flujosOp = Array.isArray(resultadoBase.flujosOperativosDespuesDeuda)
    ? resultadoBase.flujosOperativosDespuesDeuda
    : []

  return capRates.map((cr) => {
    const capDec = Math.max(0.01, Number(cr) / 100)
    const valorSalidaBruto = noiAno6 / capDec
    const valorSalidaNeto = valorSalidaBruto * (1 - costoVenta)
    const equityNetoSalida = valorSalidaNeto - saldoDeuda
    const cfs = [-equity, 0, ...flujosOp.map((cf, i) => (i === flujosOp.length - 1 ? cf + equityNetoSalida : cf))]
    const tir = calcularTir(cfs) * 100
    const totIn = cfs.filter((x) => x > 0).reduce((s, x) => s + x, 0)
    const totOut = cfs.filter((x) => x < 0).reduce((s, x) => s - x, 0)
    return {
      capRatePct: redondear(cr, 1),
      valorSalidaBruto: redondear(valorSalidaBruto, 0),
      valorSalidaNeto: redondear(valorSalidaNeto, 0),
      equityNetoSalida: redondear(equityNetoSalida, 0),
      tirApalancadaPct: redondear(tir, 1),
      moic: totOut > 0 ? redondear(totIn / totOut, 2) : 0,
    }
  })
}

/**
 * Motor institucional completo para Amalaya (5 activos o subconjuntos).
 */
export function calcularModeloInstitucional(datos = {}, opciones = {}) {
  const opts = { ...PARAMETROS_INSTITUCIONALES_DEFECTO, ...(opciones || {}) }
  const espaciosTodos = Array.isArray(datos?.espacios)
    ? datos.espacios
    : Array.isArray(datos?.Espacios) ? datos.Espacios : []
  const factores = Array.isArray(datos?.factores)
    ? datos.factores
    : Array.isArray(datos?.Factores) ? datos.Factores : []
  const lineas = Array.isArray(datos?.lineas)
    ? datos.lineas
    : Array.isArray(datos?.Finanzas_Lineas) ? datos.Finanzas_Lineas : []
  const escenarios = Array.isArray(datos?.escenarios)
    ? datos.escenarios
    : Array.isArray(datos?.Escenarios) ? datos.Escenarios : []
  const rawConfig = datos?.config ?? datos?.Config
  const config = Array.isArray(rawConfig)
    ? mapaConfig(rawConfig)
    : (rawConfig && typeof rawConfig === 'object' ? rawConfig : {})

  let espacios = espaciosTodos
  if (opts.alcance === 'fase_1') {
    const f1 = espaciosTodos.filter((e) => IDS_FASE_1.has(String(e.id)))
    espacios = f1.length > 0 ? f1 : espaciosTodos.slice(0, 3)
  } else if (opts.alcance === 'foro_solo') {
    const foro = espaciosTodos.filter((e) => String(e.id) === 'E-001' || normalizarId(e.tipo) === 'venue')
    espacios = foro.length > 0 ? [foro[0]] : espaciosTodos.slice(0, 1)
  }

  const activos = espacios.map((e) =>
    evaluarActivoInstitucional(e, factores, lineas, escenarios, config, opts),
  )

  const valorSueloTotal = activos.reduce((s, a) => s + a.valorSuelo, 0)
  const costoObraTotal = activos.reduce((s, a) => s + a.costoObra, 0)
  const contingenciaTotal = activos.reduce((s, a) => s + a.contingencia, 0)
  const creditoPreventaTotal = activos.reduce((s, a) => s + a.creditoPreventa, 0)
  const capexBrutoTotal = activos.reduce((s, a) => s + a.capexBruto, 0)
  const capexTotal = activos.reduce((s, a) => s + a.capexNeto, 0)

  const ingresoDefensivo = activos.reduce((s, a) => s + a.ingresoDefensivo, 0)
  const ingresoDinamico = activos.reduce((s, a) => s + a.ingresoDinamico, 0)
  const ingresoTotal = ingresoDefensivo + ingresoDinamico
  const costoOperativoTotal = activos.reduce((s, a) => s + a.costoTotal, 0)
  const noiEstabilizado = ingresoTotal - costoOperativoTotal

  const ltvPct = num(opts.ltvPct, 70, { min: 0, max: 85 })
  const equityPct = 100 - ltvPct
  const tasaDeudaPct = opts.usarDeudaVerdeEdge
    ? num(opts.tasaDeudaVerdePct, 9.5, { min: 0, max: 30 })
    : num(opts.tasaDeudaComercialPct, 11.0, { min: 0, max: 30 })
  const plazoAnios = num(opts.plazoDeudaAnios, 15, { min: 1, max: 35 })

  const deudaSenior = capexTotal * (ltvPct / 100)
  const equityTotal = capexTotal - deudaSenior
  const tasaDec = tasaDeudaPct / 100
  const servicioDeudaAnual = pagoAnualFrances(tasaDec, plazoAnios, deudaSenior)

  const reservaCapexPct = num(opts.reservaCapexPct, 3, { min: 0, max: 20 })
  const noiNetoReserva = noiEstabilizado * (1 - reservaCapexPct / 100)
  const yocPct = capexTotal > 0 ? (noiEstabilizado / capexTotal) * 100 : 0
  const dscrEstabilizado = servicioDeudaAnual > 0 ? noiNetoReserva / servicioDeudaAnual : 0

  const rampa = Array.isArray(opts.rampaOperativa) && opts.rampaOperativa.length === 5
    ? opts.rampaOperativa
    : PARAMETROS_INSTITUCIONALES_DEFECTO.rampaOperativa
  const crecimientoDec = num(opts.crecimientoNoiAnualPct, 4, { min: -5, max: 20 }) / 100
  const capSalidaDec = num(opts.capRateSalidaPct, 9.0, { min: 4, max: 20 }) / 100
  const costoVentaDec = num(opts.costoVentaSalidaPct, 3.0, { min: 0, max: 15 }) / 100

  const flujosOperativosDespuesDeuda = []
  let noiAno5 = 0
  for (let i = 0; i < 5; i++) {
    const noiY = noiNetoReserva * num(rampa[i], 1, { min: 0, max: 2 })
    if (i === 4) noiAno5 = noiY
    flujosOperativosDespuesDeuda.push(noiY - servicioDeudaAnual)
  }

  const noiAno6Salida = noiAno5 * (1 + crecimientoDec)
  const valorSalidaBruto = capSalidaDec > 0 ? noiAno6Salida / capSalidaDec : 0
  const valorSalidaNeto = valorSalidaBruto * (1 - costoVentaDec)
  const saldoDeudaSalida = saldoInsolutoAnio(tasaDec, plazoAnios, deudaSenior, 5)
  const equityNetoSalida = valorSalidaNeto - saldoDeudaSalida

  const flujosCompletos = [
    -equityTotal,
    0,
    ...flujosOperativosDespuesDeuda.map((cf, i) => (i === 4 ? cf + equityNetoSalida : cf)),
  ]
  const tirApalancadaPct = calcularTir(flujosCompletos) * 100
  const entradasPos = flujosCompletos.filter((x) => x > 0).reduce((s, x) => s + x, 0)
  const salidasNeg = flujosCompletos.filter((x) => x < 0).reduce((s, x) => s - x, 0)
  const moic = salidasNeg > 0 ? entradasPos / salidasNeg : 0

  const accionesEmitidas = configNum(config, 'acciones_emitidas', 0)
  const valorEquityPorAccion = accionesEmitidas > 0 ? equityNetoSalida / accionesEmitidas : null

  const pctDefensivo = ingresoTotal > 0 ? (ingresoDefensivo / ingresoTotal) * 100 : 0
  const pctDinamico = ingresoTotal > 0 ? (ingresoDinamico / ingresoTotal) * 100 : 0

  const cascada = calcularCascadaFideicomiso(
    equityTotal,
    flujosOperativosDespuesDeuda,
    equityNetoSalida,
    opts,
  )

  const resultadoParcial = {
    parametros: opts,
    noiAno6Salida: redondear(noiAno6Salida, 0),
    saldoDeudaSalida: redondear(saldoDeudaSalida, 0),
    equityTotal: redondear(equityTotal, 0),
    flujosOperativosDespuesDeuda: flujosOperativosDespuesDeuda.map((x) => redondear(x, 0)),
  }

  return {
    alcance: opts.alcance,
    activos,
    valorSueloTotal: redondear(valorSueloTotal, 0),
    costoObraTotal: redondear(costoObraTotal, 0),
    contingenciaTotal: redondear(contingenciaTotal, 0),
    creditoPreventaTotal: redondear(creditoPreventaTotal, 0),
    capexBrutoTotal: redondear(capexBrutoTotal, 0),
    capexTotal: redondear(capexTotal, 0),
    ltvPct: redondear(ltvPct, 1),
    equityPct: redondear(equityPct, 1),
    deudaSenior: redondear(deudaSenior, 0),
    equityTotal: redondear(equityTotal, 0),
    tasaDeudaPct: redondear(tasaDeudaPct, 2),
    servicioDeudaAnual: redondear(servicioDeudaAnual, 0),
    ingresoDefensivo: redondear(ingresoDefensivo, 0),
    ingresoDinamico: redondear(ingresoDinamico, 0),
    pctDefensivo: redondear(pctDefensivo, 1),
    pctDinamico: redondear(pctDinamico, 1),
    ingresoTotal: redondear(ingresoTotal, 0),
    costoOperativoTotal: redondear(costoOperativoTotal, 0),
    noiEstabilizado: redondear(noiEstabilizado, 0),
    noiNetoReserva: redondear(noiNetoReserva, 0),
    yocPct: redondear(yocPct, 2),
    dscrEstabilizado: redondear(dscrEstabilizado, 2),
    noiAno6Salida: redondear(noiAno6Salida, 0),
    valorSalidaBruto: redondear(valorSalidaBruto, 0),
    valorSalidaNeto: redondear(valorSalidaNeto, 0),
    saldoDeudaSalida: redondear(saldoDeudaSalida, 0),
    equityNetoSalida: redondear(equityNetoSalida, 0),
    tirApalancadaPct: redondear(tirApalancadaPct, 1),
    moic: redondear(moic, 2),
    accionesEmitidas,
    valorEquityPorAccion: valorEquityPorAccion === null ? null : redondear(valorEquityPorAccion, 0),
    flujosCompletos: flujosCompletos.map((x) => redondear(x, 0)),
    flujosOperativosDespuesDeuda: flujosOperativosDespuesDeuda.map((x) => redondear(x, 0)),
    cascada,
    sensibilidadCapRate: simularSensibilidadCapRate(resultadoParcial),
    bancabilidad: {
      cumpleYoc: yocPct >= METAS_TESIS_PG_LUIS.yocMinPct,
      cumpleDscr: dscrEstabilizado >= METAS_TESIS_PG_LUIS.dscrMin - 0.02, // margen 1.23x-1.25x
      cumpleDscrEstricto: dscrEstabilizado >= METAS_TESIS_PG_LUIS.dscrMin,
      cumpleTir: tirApalancadaPct >= METAS_TESIS_PG_LUIS.tirMinPct - 0.5,
      cumpleMoic: moic >= METAS_TESIS_PG_LUIS.moicMin,
    },
    camCorredor: CAM_CORREDOR_200M,
    arbitrajeSuelo: ARBITRAJE_SUELO_HISTORICO,
    parametros: opts,
  }
}

export const MONTOS_SIMULACION_ACCIONES_DEFECTO = Object.freeze([
  500000,
  1000000,
  5000000,
  10000000,
  25000000,
])

/**
 * Simula el valor de 1 acción institucional (entrada, salida y pool distribuible
 * Año 6) y la multiplicación de rendimiento para distintos tickets de aportación.
 */
export function simularAportacionAcciones(
  modelo,
  montosMxn = MONTOS_SIMULACION_ACCIONES_DEFECTO,
) {
  const accionesEmitidas = Math.max(0, Number(modelo?.accionesEmitidas) || 0)
  const equityTotal = Math.max(0, Number(modelo?.equityTotal) || 0)
  const poolDistribuible = Math.max(0, Number(modelo?.cascada?.poolDistribuible) || 0)
  const equityNetoSalida = Math.max(0, Number(modelo?.equityNetoSalida) || 0)
  const moicProyecto = redondear(Number(modelo?.moic) || 0, 2)
  const tirApalancadaPct = redondear(Number(modelo?.tirApalancadaPct) || 0, 1)
  const montos = Array.isArray(montosMxn) ? montosMxn : MONTOS_SIMULACION_ACCIONES_DEFECTO

  const valido = accionesEmitidas > 0 && equityTotal > 0
  const valorEntradaRaw = valido ? equityTotal / accionesEmitidas : 0
  const valorEquitySalidaRaw = valido
    ? (Number.isFinite(Number(modelo?.valorEquityPorAccion))
        ? Number(modelo.valorEquityPorAccion)
        : equityNetoSalida / accionesEmitidas)
    : 0
  const retornoTotalRaw = valido ? poolDistribuible / accionesEmitidas : 0

  const valorEntradaPorAccion = redondear(valorEntradaRaw, 0)
  const valorEquitySalidaPorAccion = redondear(valorEquitySalidaRaw, 0)
  const retornoTotalPorAccion = redondear(retornoTotalRaw, 0)
  const moicPoolCascada = valido ? redondear(poolDistribuible / equityTotal, 2) : 0

  const simulacionMontos = montos.map((raw) => {
    const monto = Math.max(0, Number(raw) || 0)
    if (!valido || valorEntradaRaw <= 0 || monto <= 0) {
      return {
        monto,
        accionesEquivalentes: 0,
        participacionPct: 0,
        valorEquitySalida: 0,
        retornoTotalEstimado: 0,
        gananciaNeta: 0,
        moicEfectivo: 0,
      }
    }
    const accExactas = monto / valorEntradaRaw
    const valorEquitySalida = redondear(accExactas * valorEquitySalidaRaw, 0)
    const retornoTotalEstimado = redondear(accExactas * retornoTotalRaw, 0)
    const gananciaNeta = redondear(retornoTotalEstimado - monto, 0)
    return {
      monto,
      accionesEquivalentes: redondear(accExactas, 2),
      participacionPct: redondear((accExactas / accionesEmitidas) * 100, 2),
      valorEquitySalida,
      retornoTotalEstimado,
      gananciaNeta,
      moicEfectivo: redondear(retornoTotalEstimado / monto, 2),
    }
  })

  return {
    accionesEmitidas,
    equityTotal: redondear(equityTotal, 0),
    valorEntradaPorAccion,
    valorEquitySalidaPorAccion,
    retornoTotalPorAccion,
    moicProyecto,
    moicPoolCascada,
    tirApalancadaPct,
    simulacionMontos,
  }
}
