#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  LAYERS,
  PARAMETRIC_UNIT_COSTS,
  PARAMETRIC_CAM_SPECS,
  FIDEICOMISO_BENEFICIOS,
  NADBANK_CRITERIA,
  LAYER_KPI_EVIDENCE,
  SOLAR_LOAD_WATTS,
  OPERACION_DISTRITO_CHECKLIST,
  KPIS_DISTRITO_BASE,
  estimateCorridorCapex,
  estimateCorridorOperations,
  estimateSolarAutonomy,
  estimateComplementaryRevenues,
  decode,
  encode,
} from '../public/capas/model.js'

// 1. Invariantes de catálogo y URL hash
assert.equal(LAYERS.length, 17, 'Debe conservar las 17 capas')
for (const l of LAYERS) {
  const spec = PARAMETRIC_UNIT_COSTS[l.id]
  assert.ok(spec, `Falta costo unitario para ${l.id}`)
  assert.ok(['metro', 'intervalo', 'fijo'].includes(spec.modo), `Modo inválido en ${l.id}`)
  assert.ok(Number.isFinite(spec.unitCost) && spec.unitCost > 0, `Costo inválido en ${l.id}`)
  assert.match(spec.supuesto, /supuesto paramétrico de estudio/i)
}
const sampleState = { layers: ['piso', 'solar'], background: 'croquis', theme: 'todo', mode: 'tema' }
assert.deepEqual(Object.keys(decode('#' + encode(sampleState))).sort(), ['background', 'layers', 'mode', 'theme'])

// 2. Capas lineales ('metro') escalan proporcionalmente con lengthMeters
const lineal200 = estimateCorridorCapex(['piso', 'drenaje', 'luces', 'solar'], { lengthMeters: 200, totemSpacing: 50 })
const lineal400 = estimateCorridorCapex(['piso', 'drenaje', 'luces', 'solar'], { lengthMeters: 400, totemSpacing: 50 })
assert.equal(lineal200.lengthMeters, 200)
assert.equal(lineal200.items.length, 4)
for (const it of lineal200.items) assert.equal(it.quantity, 200)
assert.equal(lineal400.totalCapex, lineal200.totalCapex * 2)
assert.equal(lineal400.capexPerMeter, lineal200.capexPerMeter)

// 3. Capas por intervalo (20m vs 50m vs 100m en tramo de 200m)
const iv20 = estimateCorridorCapex(['arboles', 'bancas', 'bocinas', 'pantallas', 'conectividad', 'seguridad'], { lengthMeters: 200, totemSpacing: 20 })
const iv50 = estimateCorridorCapex(['arboles', 'bancas', 'bocinas', 'pantallas', 'conectividad', 'seguridad'], { lengthMeters: 200, totemSpacing: 50 })
const iv100 = estimateCorridorCapex(['arboles', 'bancas', 'bocinas', 'pantallas', 'conectividad', 'seguridad'], { lengthMeters: 200, totemSpacing: 100 })
assert.equal(iv20.items[0].quantity, 10)
assert.equal(iv50.items[0].quantity, 4)
assert.equal(iv100.items[0].quantity, 2)
assert.ok(iv20.totalCapex > iv50.totalCapex && iv50.totalCapex > iv100.totalCapex)

// 4. Capas fijas por tramo no cambian al duplicar longitud
const fijo200 = estimateCorridorCapex(['murales', 'esculturas'], { lengthMeters: 200, totemSpacing: 50 })
const fijo400 = estimateCorridorCapex(['murales', 'esculturas'], { lengthMeters: 400, totemSpacing: 50 })
assert.equal(fijo200.totalCapex, fijo400.totalCapex)
assert.equal(fijo400.capexPerMeter, fijo200.capexPerMeter / 2)

// 5. Defaults (200 m, 50 m) y fórmula de capexPerMeter + disclaimer
const defEst = estimateCorridorCapex(['piso', 'arboles', 'murales'])
assert.equal(defEst.lengthMeters, 200)
assert.equal(defEst.totemSpacing, 50)
assert.equal(defEst.totalCapex, defEst.items.reduce((s, it) => s + it.subtotal, 0))
assert.equal(defEst.capexPerMeter, defEst.totalCapex / 200)
assert.equal(defEst.disclaimer, 'Supuestos paramétricos de estudio; no equivale a presupuesto ejecutivo de obra.')

// 6. Saneamiento anti-NaN / negativos / rangos / IDs inválidos
const sanitizado = estimateCorridorCapex(['piso', 'piso', 'invalida', null, '<script>'], {
  lengthMeters: -150,
  totemSpacing: -25,
  customUnitCosts: { piso: Number.NaN },
})
assert.equal(sanitizado.lengthMeters, 20)
assert.equal(sanitizado.totemSpacing, 50)
assert.equal(sanitizado.items.length, 1)
assert.equal(sanitizado.items[0].id, 'piso')
assert.ok(Number.isFinite(sanitizado.totalCapex) && sanitizado.totalCapex > 0)
assert.ok(Number.isFinite(sanitizado.capexPerMeter) && sanitizado.capexPerMeter > 0)

const clampedMax = estimateCorridorCapex(['piso'], { lengthMeters: 99999, totemSpacing: Number.POSITIVE_INFINITY })
assert.equal(clampedMax.lengthMeters, 2000)
assert.equal(clampedMax.totemSpacing, 50)

const negCustom = estimateCorridorCapex(['piso'], { customUnitCosts: { piso: -500 } })
assert.equal(negCustom.items[0].unitCost, PARAMETRIC_UNIT_COSTS.piso.unitCost)

const validCustom = estimateCorridorCapex(['piso'], { lengthMeters: 200, customUnitCosts: { piso: 1000 } })
assert.equal(validCustom.totalCapex, 200000)
assert.equal(validCustom.capexPerMeter, 1000)

const vacio = estimateCorridorCapex(null, { lengthMeters: 'abc', totemSpacing: 0 })
assert.equal(vacio.lengthMeters, 200)
assert.equal(vacio.totemSpacing, 50)
assert.equal(vacio.totalCapex, 0)
assert.equal(vacio.capexPerMeter, 0)
assert.equal(vacio.nadbank.met, 0)
assert.equal(vacio.nadbank.total, 4)
assert.equal(vacio.nadbank.percent, 0)

// 7. Criterios NADBank (4 criterios)
assert.equal(NADBANK_CRITERIA.length, 4)
assert.equal(estimateCorridorCapex(['drenaje']).nadbank.met, 1)
assert.equal(estimateCorridorCapex(['drenaje']).nadbank.percent, 25)
assert.equal(estimateCorridorCapex(['drenaje', 'arboles']).nadbank.met, 2)
assert.equal(estimateCorridorCapex(['drenaje', 'bancas', 'luces', 'conectividad']).nadbank.met, 4)
assert.equal(estimateCorridorCapex(['drenaje', 'arboles', 'solar', 'piso']).nadbank.percent, 100)
assert.equal(estimateCorridorCapex(['murales', 'esculturas']).nadbank.met, 0)

// 8. Enlace de HTML / JS / CSS en public/capas/
const html = readFileSync('public/capas/index.html', 'utf8')
const appJs = readFileSync('public/capas/app.js', 'utf8')
const styleCss = readFileSync('public/capas/style.css', 'utf8')

assert.ok(html.includes('class="scene-fallback"'))
assert.ok(html.includes('href="../?seccion=mapa"'))
for (const token of [
  'id="budget-module"',
  'Presupuesto paramétrico del tramo',
  'Supuesto paramétrico de estudio',
  'id="budget-length"',
  'data-spacing="20"',
  'data-spacing="50"',
  'data-spacing="100"',
  'id="budget-total"',
  'id="budget-per-meter"',
  'id="nadbank-score"',
  'id="nadbank-checks"',
  'class="budget-breakdown"',
  'id="budget-items"',
]) {
  assert.ok(html.includes(token), `public/capas/index.html debe incluir ${token}`)
}

assert.match(appJs, /import\s*\{[^}]*estimateCorridorCapex[^}]*\}\s*from\s*'\.\/model\.js/)
for (const hook of [
  '#budget-module',
  '#budget-length',
  '#budget-total',
  '#budget-per-meter',
  '#nadbank-score',
  '#nadbank-checks',
  '#budget-items',
  'renderBudget()',
]) {
  assert.ok(appJs.includes(hook), `public/capas/app.js debe enlazar ${hook}`)
}

assert.ok(styleCss.includes('.budget-module'))
assert.ok(styleCss.includes('@media(max-width:480px)') || styleCss.includes('@media(max-width:700px)'))

// 5. Operación CAM, ingresos propios, Fideicomiso PAC y matriz de atributos (Lámina 14)
assert.equal(FIDEICOMISO_BENEFICIOS.length, 5, 'Debe incluir los 5 beneficios/reglas del Fideicomiso PAC')
assert.equal(FIDEICOMISO_BENEFICIOS[0].id, 'regla_activa')
for (const l of LAYERS) {
  const cam = PARAMETRIC_CAM_SPECS[l.id]
  assert.ok(cam, `Falta especificación CAM para ${l.id}`)
  assert.ok(['metro', 'intervalo', 'fijo'].includes(cam.opexModo), `Modo OPEX inválido en ${l.id}`)
  assert.ok(['metro', 'intervalo', 'fijo'].includes(cam.ingresoModo), `Modo ingreso inválido en ${l.id}`)
  assert.ok(Number.isFinite(cam.opexAnualUnitario) && cam.opexAnualUnitario > 0)
  assert.ok(Number.isFinite(cam.ingresoAnualUnitario) && cam.ingresoAnualUnitario >= 0)
  assert.ok(cam.responsable && cam.dependencia && cam.estado)
}

const opsTodo = estimateCorridorOperations(LAYERS.map(l => l.id), {
  lengthMeters: 200,
  totemSpacing: 50,
  localesAdheridos: 12,
  cuotaMensualCam: 4500,
})
assert.equal(opsTodo.matrizAtributos.length, LAYERS.length)
assert.ok(Number.isFinite(opsTodo.opexAnual) && opsTodo.opexAnual > 0)
assert.ok(Number.isFinite(opsTodo.ingresosPropiosAnuales) && opsTodo.ingresosPropiosAnuales > 0)
assert.equal(opsTodo.aportacionCamAnual, 12 * 4500 * 12)
assert.equal(opsTodo.ingresosTotalesAnuales, opsTodo.ingresosPropiosAnuales + opsTodo.aportacionCamAnual)
assert.equal(opsTodo.balanceOperativoAnual, Math.round((opsTodo.ingresosTotalesAnuales - opsTodo.opexAnual) * 100) / 100)

const opsSoloUrbano = estimateCorridorOperations(['piso', 'arboles'], {
  lengthMeters: 200,
  totemSpacing: 50,
  localesAdheridos: 10,
  cuotaMensualCam: 0,
})
assert.equal(opsSoloUrbano.ingresosPropiosAnuales, 0)
assert.equal(opsSoloUrbano.balanceOperativoAnual, -opsSoloUrbano.opexAnual)
assert.ok(opsSoloUrbano.cuotaEquilibrioMensualPorLocal > 0)

for (const edge of [
  estimateCorridorOperations([], { lengthMeters: 'x', totemSpacing: -1, localesAdheridos: 0, cuotaMensualCam: 'bad' }),
  estimateCorridorOperations(['invalid', 'piso'], { localesAdheridos: -5, cuotaMensualCam: -100 }),
]) {
  for (const key of [
    'opexAnual',
    'ingresosPropiosAnuales',
    'aportacionCamAnual',
    'ingresosTotalesAnuales',
    'balanceOperativoAnual',
    'coberturaOpexPct',
    'cuotaEquilibrioMensualPorLocal',
  ]) {
    assert.ok(Number.isFinite(edge[key]), `${key} debe ser finito ante entradas extremas`)
  }
}

for (const token of [
  'id="cam-module"',
  'id="cam-locales"',
  'id="cam-cuota"',
  'id="cam-opex"',
  'id="cam-ingresos-propios"',
  'id="cam-balance"',
  'id="cam-equilibrio"',
  'id="fideicomiso-module"',
  'id="fideicomiso-list"',
  'id="atributos-module"',
  'id="atributos-table"',
  'id="copy-finanzas"',
  'id="export-atributos-csv"',
]) {
  assert.ok(html.includes(token), `public/capas/index.html debe incluir ${token}`)
}

for (const hook of [
  'estimateCorridorOperations',
  '#cam-module',
  '#cam-opex',
  '#cam-ingresos-propios',
  '#cam-balance',
  '#cam-equilibrio',
  '#fideicomiso-list',
  '#atributos-table',
  '#copy-finanzas',
  '#export-atributos-csv',
]) {
  assert.ok(appJs.includes(hook), `public/capas/app.js debe enlazar ${hook}`)
}

// 6. M13-04: Matriz con métrica/evidencia (Lámina 14), autonomía solar, ingresos complementarios, checklist operativo y KPIs base
assert.equal(Object.isFrozen(LAYER_KPI_EVIDENCE), true)
for (const r of opsTodo.matrizAtributos) {
  assert.ok(r.metricaKpi && r.metricaKpi.length > 8, `Falta metricaKpi en ${r.id}`)
  assert.ok(r.evidenciaRequerida && r.evidenciaRequerida.length > 8, `Falta evidenciaRequerida en ${r.id}`)
  assert.equal(r.metricaKpi, LAYER_KPI_EVIDENCE[r.id].metricaKpi)
}

for (const id of ['luces', 'bocinas', 'pantallas', 'conectividad', 'seguridad']) {
  const load = SOLAR_LOAD_WATTS[id]
  assert.ok(load && Number.isFinite(load.watts) && load.watts > 0, `Carga solar inválida para ${id}`)
  assert.ok(Number.isFinite(load.horasDia) && load.horasDia > 0)
}

const solarVacio = estimateSolarAutonomy([], {})
assert.equal(solarVacio.kwhDiaDemanda, 0)
assert.equal(solarVacio.kwpInstalados, 0)
assert.equal(solarVacio.kwhDiaGeneracion, 0)
assert.equal(solarVacio.coberturaSolarPct, 0)
assert.equal(solarVacio.bancoBateriasKwh, 0)
assert.equal(solarVacio.veredicto, 'Sin generación solar activa')

const solarSinCubierta = estimateSolarAutonomy(['luces', 'pantallas'], { lengthMeters: 200, totemSpacing: 50 })
assert.ok(solarSinCubierta.kwhDiaDemanda > 0)
assert.equal(solarSinCubierta.kwhDiaGeneracion, 0)
assert.equal(solarSinCubierta.bancoBateriasKwh, 0)
assert.equal(solarSinCubierta.veredicto, 'Sin generación solar activa')

const solarCubierto = estimateSolarAutonomy(['luces', 'bocinas', 'pantallas', 'conectividad', 'seguridad', 'solar'], {
  lengthMeters: 200,
  totemSpacing: 50,
})
assert.equal(solarCubierto.areaSolarM2, 1200)
assert.equal(solarCubierto.kwpInstalados, 102)
assert.equal(solarCubierto.kwhDiaGeneracion, 437.58)
assert.ok(solarCubierto.kwhDiaDemanda > 0)
assert.ok(solarCubierto.coberturaSolarPct >= 100)
assert.ok(solarCubierto.bancoBateriasKwh > 0)
assert.equal(solarCubierto.veredicto, 'Cubierto en estudio preliminar')

const solar12h = estimateSolarAutonomy(['luces', 'solar'], { autonomyHours: 12 })
const solar6h = estimateSolarAutonomy(['luces', 'solar'], { autonomyHours: 6 })
assert.equal(solar12h.bancoBateriasKwh, solar6h.bancoBateriasKwh * 2)
assert.equal(estimateSolarAutonomy(['luces', 'solar'], { autonomyHours: 0 }).bancoBateriasKwh, 0)

const solarParcial = estimateSolarAutonomy(['luces', 'bocinas', 'pantallas', 'conectividad', 'seguridad', 'solar'], {
  lengthMeters: 200,
  totemSpacing: 20,
  coverageRatio: 0.15,
})
assert.ok(solarParcial.kwhDiaGeneracion < solarParcial.kwhDiaDemanda)
assert.ok(solarParcial.coberturaSolarPct < 100)
assert.equal(solarParcial.veredicto, 'Autonomía parcial · requiere respaldo CFE o ajuste de cargas')

const solarEdge = estimateSolarAutonomy(['invalida', 'solar', 'luces'], {
  lengthMeters: 'bad',
  totemSpacing: 0,
  coverageRatio: Number.NaN,
  autonomyHours: -5,
})
for (const key of ['kwhDiaDemanda', 'kwpInstalados', 'kwhDiaGeneracion', 'coberturaSolarPct', 'bancoBateriasKwh']) {
  assert.ok(Number.isFinite(solarEdge[key]) && solarEdge[key] >= 0, `${key} solar debe ser finito y >= 0`)
}

const compVacio = estimateComplementaryRevenues(['piso'], {})
assert.equal(compVacio.galeriaQrAnual, 0)
assert.equal(compVacio.publicidadPantallasAnual, 0)
assert.equal(compVacio.agua10Anual, 0)
assert.equal(compVacio.totalComplementarioAnual, 0)
assert.equal(compVacio.habilitarAgua10, false)

const compGaleriaLow = estimateComplementaryRevenues(['exposiciones'], { comisionGaleriaPct: 3 })
assert.equal(compGaleriaLow.comisionGaleriaPct, 10)
assert.ok(compGaleriaLow.galeriaQrAnual > 0)

const compGaleriaHigh = estimateComplementaryRevenues(['esculturas'], { comisionGaleriaPct: 40 })
assert.equal(compGaleriaHigh.comisionGaleriaPct, 15)
assert.ok(compGaleriaHigh.galeriaQrAnual > compGaleriaLow.galeriaQrAnual)
assert.match(compGaleriaHigh.partidas[0].nota, /custodia.*seguro/i)

const compPantallas20 = estimateComplementaryRevenues(['pantallas'], { lengthMeters: 200, totemSpacing: 20 })
const compPantallas50 = estimateComplementaryRevenues(['pantallas'], { lengthMeters: 200, totemSpacing: 50 })
assert.ok(compPantallas20.publicidadPantallasAnual > compPantallas50.publicidadPantallasAnual)
assert.match(compPantallas50.partidas[1].nota, /pauta gratuita.*adherentes/i)

const compAguaOn = estimateComplementaryRevenues(['exposiciones', 'pantallas'], {
  habilitarAgua10: true,
  aguaServiciosDia: 40,
  aguaDiasAnio: 300,
})
assert.equal(compAguaOn.habilitarAgua10, true)
assert.equal(compAguaOn.agua10Anual, 120000)
assert.equal(
  compAguaOn.totalComplementarioAnual,
  Math.round((compAguaOn.galeriaQrAnual + compAguaOn.publicidadPantallasAnual + compAguaOn.agua10Anual) * 100) / 100
)
assert.match(compAguaOn.partidas[2].nota, /Hipótesis abierta por definir operación, consumo y costo/)

assert.equal(Object.isFrozen(OPERACION_DISTRITO_CHECKLIST), true)
assert.equal(OPERACION_DISTRITO_CHECKLIST.length, 8)
const checklistText = OPERACION_DISTRITO_CHECKLIST.map(x => `${x.titulo} ${x.detalle}`).join(' | ')
for (const pat of [/C5/i, /mujeres/i, /QR/i, /sensores/i, /fallas.*evidencia de cierre/i, /carga.*descarga/i, /residuos/i, /baños públicos/i]) {
  assert.match(checklistText, pat)
}

assert.equal(Object.isFrozen(KPIS_DISTRITO_BASE), true)
assert.equal(KPIS_DISTRITO_BASE.length, 7)
const kpisText = KPIS_DISTRITO_BASE.map(x => `${x.nombre} ${x.supuesto}`).join(' | ')
for (const pat of [/permanencia.*afluencia/i, /ocupación comercial/i, /margen.*línea/i, /agua.*energía/i, /tiempo.*fallas/i, /artistas pagados/i, /permanencia.*creadores locales/i]) {
  assert.match(kpisText, pat)
}

for (const token of [
  'id="solar-module"',
  'id="solar-demanda"',
  'id="solar-generacion"',
  'id="solar-baterias"',
  'id="solar-veredicto"',
  'id="complementarios-module"',
  'id="comp-comision-qr"',
  'id="comp-agua10" type="checkbox"',
  'id="comp-total"',
  'id="operacion-kpis-module"',
  'id="operacion-checklist"',
  'id="kpis-distrito-list"',
  './app.js?v=marca-6',
]) {
  assert.ok(html.includes(token), `public/capas/index.html debe incluir ${token}`)
}
assert.equal(html.includes('id="comp-agua10" type="checkbox" checked'), false, 'Agua $10 debe iniciar apagada por defecto')

for (const hook of [
  'estimateSolarAutonomy',
  'estimateComplementaryRevenues',
  'OPERACION_DISTRITO_CHECKLIST',
  'KPIS_DISTRITO_BASE',
  '#solar-module',
  '#complementarios-module',
  '#operacion-kpis-module',
  'Métrica / Evidencia (Lámina 14)',
]) {
  assert.ok(appJs.includes(hook), `public/capas/app.js debe enlazar ${hook}`)
}

for (const cssHook of ['.solar-module', '.complementarios-module', '.operacion-kpis-module']) {
  assert.ok(styleCss.includes(cssHook), `public/capas/style.css debe estilizar ${cssHook}`)
}

// 7. Verificación de careta pública en archivos de capas (model.js y app.js)
const modelJs = readFileSync('public/capas/model.js', 'utf8')
const capasPublicText = `${modelJs}\n${appJs}`
for (const prohibido of ['IMPLAN', 'Gilio', 'Ladrillos', 'Ortiz Tirado', '4269', '4,269', '3351', '3,351', '2929', '2,929', '2681', '2,681', '1484', '1,484']) {
  assert.equal(capasPublicText.includes(prohibido), false, `public/capas no debe exponer término de careta «${prohibido}»`)
}
assert.doesNotMatch(capasPublicText, /docs\.google\.com\/spreadsheets|sk-[A-Za-z0-9_-]{20,}/)

console.log('Capas presupuesto: costos lineales, intervalos 20/50/100m, saneamiento anti-NaN, NADBank, CAM, Fideicomiso PAC, M13-04 solar/complementarios/KPIs, careta y enlaces verificados.')
