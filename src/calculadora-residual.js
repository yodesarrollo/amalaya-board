// ============================================================================
// Calculadora Residual ("sistema Walmart") para tierra y aportación al PAC.
// Módulo ESM puro sin dependencias de React ni de sesión; apto para pruebas
// unitarias directas en Node y consumo en interfaz privada.
// ============================================================================

export const DEFAULTS_RESIDUAL = Object.freeze({
  m2Terreno: 1200,
  m2Construibles: 1800,
  costoObraM2: 22000,
  gastosIndirectosPct: 14,
  rentaAnualBruta: 12500000,
  opexPct: 22,
  rentaOperadoraPct: 85,
  capRatePct: 9.5,
  tirObjetivoPct: 13.5,
  deudaPct: 70,
  tasaDeudaPct: 10.5,
  plazoAnios: 15,
  precioPedido: 0,
  horizontesPacAnios: 5,
  rentaAccesibleTopeM2Mes: 250,
})

export const ESTATUS_PREDIOS = Object.freeze([
  'sin_contacto',
  'negociando',
  'carta_intencion',
  'aportado_pac',
  'descartado',
])

export const ETIQUETAS_ESTATUS_PREDIOS = Object.freeze({
  sin_contacto: 'Sin contacto',
  negociando: 'Negociando',
  carta_intencion: 'Carta de intención',
  aportado_pac: 'Aportado a PAC',
  descartado: 'Descartado',
})

function normalizarNumero(valor, fallback, { min = 0, max = Infinity } = {}) {
  if (valor === undefined) {
    return Math.min(max, Math.max(min, fallback))
  }
  if (valor === null || valor === '') return min
  const n = typeof valor === 'number' ? valor : Number(String(valor).replace(/,/g, '').trim())
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

function normalizarPct(valor, fallback, max = 100) {
  return normalizarNumero(valor, fallback, { min: 0, max })
}

/**
 * Calcula el valor residual máximo pagable por la tierra ("sistema Walmart"),
 * separando el NOI inmobiliario del margen de la operadora, modelando deuda 70/30
 * con DSCR y comparando Compra Directa vs. Aportación al Fideicomiso / PAC.
 */
export function calcularValorResidual(params = {}) {
  const src = params && typeof params === 'object' ? params : {}

  const m2Terreno = normalizarNumero(src.m2Terreno, DEFAULTS_RESIDUAL.m2Terreno)
  const m2Construibles = normalizarNumero(src.m2Construibles, DEFAULTS_RESIDUAL.m2Construibles)
  const costoObraM2 = normalizarNumero(src.costoObraM2, DEFAULTS_RESIDUAL.costoObraM2)
  const gastosIndirectosPct = normalizarPct(src.gastosIndirectosPct, DEFAULTS_RESIDUAL.gastosIndirectosPct, 100)
  const rentaAnualBruta = normalizarNumero(src.rentaAnualBruta, DEFAULTS_RESIDUAL.rentaAnualBruta)
  const opexPct = normalizarPct(src.opexPct, DEFAULTS_RESIDUAL.opexPct, 100)
  const rentaOperadoraPct = normalizarPct(src.rentaOperadoraPct, DEFAULTS_RESIDUAL.rentaOperadoraPct, 100)
  const capRatePct = normalizarPct(src.capRatePct, DEFAULTS_RESIDUAL.capRatePct, 100)
  const tirObjetivoPct = normalizarPct(src.tirObjetivoPct, DEFAULTS_RESIDUAL.tirObjetivoPct, 100)
  const deudaPct = normalizarPct(src.deudaPct, DEFAULTS_RESIDUAL.deudaPct, 100)
  const tasaDeudaPct = normalizarPct(src.tasaDeudaPct, DEFAULTS_RESIDUAL.tasaDeudaPct, 100)
  const plazoAnios = normalizarNumero(src.plazoAnios, DEFAULTS_RESIDUAL.plazoAnios, { min: 0, max: 50 })
  const precioPedido = normalizarNumero(src.precioPedido, DEFAULTS_RESIDUAL.precioPedido)
  const horizontesPacAnios = normalizarNumero(src.horizontesPacAnios, DEFAULTS_RESIDUAL.horizontesPacAnios, { min: 0, max: 50 })
  const rentaAccesibleTopeM2Mes = normalizarNumero(src.rentaAccesibleTopeM2Mes, DEFAULTS_RESIDUAL.rentaAccesibleTopeM2Mes)

  // 1. Separación explícita Inmobiliaria vs. Operadora
  const noiOperativoTotal = rentaAnualBruta * (1 - opexPct / 100)
  const noiInmobiliario = noiOperativoTotal * (rentaOperadoraPct / 100)
  const margenOperadora = noiOperativoTotal - noiInmobiliario

  // 2. Despeje "sistema Walmart"
  const tasaObjetivo = Math.max(capRatePct, tirObjetivoPct) / 100
  const valorPorCapRate = capRatePct > 0 ? noiInmobiliario / (capRatePct / 100) : 0
  const valorObjetivo = tasaObjetivo > 0 ? noiInmobiliario / tasaObjetivo : 0
  const costoDesarrolloSinTierra = m2Construibles * costoObraM2 * (1 + gastosIndirectosPct / 100)
  const valorResidualMaxTotal = Math.max(0, valorObjetivo - costoDesarrolloSinTierra)
  const valorResidualMaxM2 = m2Terreno > 0 ? valorResidualMaxTotal / m2Terreno : 0

  // 3. Estructura financiera 70/30 y DSCR
  const baseFinanciable = valorResidualMaxTotal + costoDesarrolloSinTierra
  const montoDeuda = baseFinanciable * (deudaPct / 100)
  const equityTotal = Math.max(0, baseFinanciable - montoDeuda)

  const tasaDecimal = tasaDeudaPct / 100
  let servicioDeudaAnual = 0
  if (montoDeuda > 0 && plazoAnios > 0) {
    if (tasaDecimal > 0) {
      const denom = 1 - Math.pow(1 + tasaDecimal, -plazoAnios)
      servicioDeudaAnual = denom > 0 ? (montoDeuda * tasaDecimal) / denom : montoDeuda / plazoAnios
    } else {
      servicioDeudaAnual = montoDeuda / plazoAnios
    }
  }

  const dscr = servicioDeudaAnual > 0 ? noiInmobiliario / servicioDeudaAnual : null
  const flujoDespuesDeuda = noiInmobiliario - servicioDeudaAnual

  // 4. Comparativa Compra Directa vs. Aportación al Fideicomiso / PAC
  let brechaVsPedido = null
  let diferenciaPct = null
  let recomendacion = 'sin_precio_pedido'
  let comparativaPac = null

  if (precioPedido > 0) {
    brechaVsPedido = valorResidualMaxTotal - precioPedido
    diferenciaPct = ((precioPedido - valorResidualMaxTotal) / Math.max(1, valorResidualMaxTotal)) * 100

    if (precioPedido <= valorResidualMaxTotal) {
      recomendacion = 'viable_compra'
    } else if (diferenciaPct <= 35) {
      recomendacion = 'proponer_aportacion_pac'
    } else {
      recomendacion = 'renegociar_o_descartar'
    }

    const valorAportacionReconocido = Math.min(precioPedido, valorResidualMaxTotal * 1.15)
    const participacionEquityEstimadaPct = equityTotal > 0
      ? Math.min(
          95,
          (valorAportacionReconocido /
            (equityTotal + Math.max(0, valorAportacionReconocido - valorResidualMaxTotal))) *
            100,
        )
      : 0
    const flujoAnualProyectadoSocio = Math.max(0, flujoDespuesDeuda) * (participacionEquityEstimadaPct / 100)
    const flujoAcumuladoHorizonte = flujoAnualProyectadoSocio * horizontesPacAnios
    const rescateTotalHorizonte = valorAportacionReconocido + flujoAcumuladoHorizonte

    comparativaPac = {
      compraDirecta: {
        desembolsoInicialTierra: valorResidualMaxTotal,
        precioPedido,
        viabilidad: brechaVsPedido >= 0 ? 'Dentro de tope' : 'Arriba del tope',
        ahorroRequerido: Math.max(0, precioPedido - valorResidualMaxTotal),
      },
      aportacionPac: {
        valorAportacionReconocido,
        participacionEquityEstimadaPct,
        flujoAnualProyectadoSocio,
        flujoAcumuladoHorizonte,
        rescateTotalHorizonte,
        horizontesPacAnios,
      },
    }
  }

  // 5. Termómetro anti-especulación ("Ciudad feudal"): contrasta renta requerida vs. tope accesible
  const rentaRequeridaM2Mes = m2Construibles > 0 ? rentaAnualBruta / (m2Construibles * 12) : 0
  const excesoPct = m2Construibles > 0 && rentaAccesibleTopeM2Mes > 0
    ? ((rentaRequeridaM2Mes - rentaAccesibleTopeM2Mes) / rentaAccesibleTopeM2Mes) * 100
    : 0
  let estatusAsequibilidad = 'sin_referencia'
  if (m2Construibles > 0 && rentaAccesibleTopeM2Mes > 0) {
    if (rentaRequeridaM2Mes <= rentaAccesibleTopeM2Mes) {
      estatusAsequibilidad = 'accesible'
    } else if (excesoPct <= 35) {
      estatusAsequibilidad = 'tension_moderada'
    } else {
      estatusAsequibilidad = 'riesgo_desplazamiento'
    }
  }
  const asequibilidad = {
    rentaRequeridaM2Mes,
    topeAccesibleM2Mes: rentaAccesibleTopeM2Mes,
    excesoPct,
    estatus: estatusAsequibilidad,
  }

  return {
    parametros: {
      m2Terreno,
      m2Construibles,
      costoObraM2,
      gastosIndirectosPct,
      rentaAnualBruta,
      opexPct,
      rentaOperadoraPct,
      capRatePct,
      tirObjetivoPct,
      deudaPct,
      tasaDeudaPct,
      plazoAnios,
      precioPedido,
      horizontesPacAnios,
      rentaAccesibleTopeM2Mes,
    },
    noiOperativoTotal,
    noiInmobiliario,
    margenOperadora,
    tasaObjetivo,
    valorPorCapRate,
    valorObjetivo,
    costoDesarrolloSinTierra,
    valorResidualMaxTotal,
    valorResidualMaxM2,
    baseFinanciable,
    montoDeuda,
    equityTotal,
    servicioDeudaAnual,
    dscr,
    flujoDespuesDeuda,
    brechaVsPedido,
    diferenciaPct,
    recomendacion,
    comparativaPac,
    asequibilidad,
  }
}
