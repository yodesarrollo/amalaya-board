#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  LAYERS,
  PARAMETRIC_UNIT_COSTS,
  PARAMETRIC_CAM_SPECS,
  FIDEICOMISO_BENEFICIOS,
  NADBANK_CRITERIA,
  estimateCorridorCapex,
  estimateCorridorOperations,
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

console.log('Capas presupuesto: costos lineales, intervalos 20/50/100m, saneamiento anti-NaN, NADBank, CAM, Fideicomiso PAC y enlaces verificados.')
