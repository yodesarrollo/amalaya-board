#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ARBITRAJE_SUELO_HISTORICO,
  CAM_CORREDOR_200M,
  METAS_TESIS_PG_LUIS,
  PARAMETROS_INSTITUCIONALES_DEFECTO,
  calcularCascadaFideicomiso,
  calcularModeloInstitucional,
  evaluarActivoInstitucional,
  simularSensibilidadCapRate,
} from '../src/modelo-institucional.js'
import {
  ACTIVOS_VISUALES_FORO,
  LINEAMIENTOS_MINIMOS_NEGOCIO,
  MATRIZ_BLINDAJE_TRAMITES,
} from '../src/foro-ficha.js'
import { mapaConfig } from '../src/calc.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')

// Escenario calibrado 5 activos (exactamente la estructura que va a AMALAYA - Control)
const CONFIG = mapaConfig([
  { clave: 'valor_m2_venue', valor: '7210.38' },
  { clave: 'costo_m2_venue', valor: '22000' },
  { clave: 'valor_m2_estudio', valor: '7210.38' },
  { clave: 'costo_m2_estudio', valor: '12500' },
  { clave: 'valor_m2_estacionamiento', valor: '4957.38' },
  { clave: 'costo_m2_estacionamiento', valor: '6500' },
  { clave: 'valor_m2_mixto', valor: '5741.99' },
  { clave: 'costo_m2_mixto', valor: '16500' },
  { clave: 'acciones_emitidas', valor: '1174' },
])

const ESPACIOS = [
  { id: 'E-001', nombre: 'Foro Musical Amalaya', tipo: 'venue', m2: '2211' },
  { id: 'E-002', nombre: 'Estudios, Escuela y Sala Flex', tipo: 'estudio', m2: '2521' },
  { id: 'E-003', nombre: 'Estacionamiento Norte + PB Solar', tipo: 'estacionamiento', m2: '2573' },
  { id: 'E-004', nombre: 'Plaza de Usos Mixtos y Vivienda', tipo: 'mixto', m2: '2549' },
  { id: 'E-005', nombre: 'Estacionamiento Multinivel HEALY 300', tipo: 'estacionamiento', m2: '3305' },
]

const FACTORES = [
  { id: 'F-01', espacio_id: 'E-001', etiqueta: 'Area construida', valor: '2442' },
  { id: 'F-02', espacio_id: 'E-001', etiqueta: 'Shows grandes', valor: '20' },
  { id: 'F-03', espacio_id: 'E-001', etiqueta: 'Shows medianos', valor: '40' },
  { id: 'F-04', espacio_id: 'E-001', etiqueta: 'Eventos corporativos', valor: '24' },
  { id: 'F-05', espacio_id: 'E-001', etiqueta: 'Jornadas diurnas', valor: '48' },
  { id: 'F-06', espacio_id: 'E-001', etiqueta: 'Patrocinio anual', valor: '2400000' },

  { id: 'F-07', espacio_id: 'E-002', etiqueta: 'COS', valor: '70' },
  { id: 'F-08', espacio_id: 'E-002', etiqueta: 'Pisos', valor: '2' },
  { id: 'F-09', espacio_id: 'E-002', etiqueta: 'Horas cabina', valor: '2200' },
  { id: 'F-10', espacio_id: 'E-002', etiqueta: 'Tarifa cabina', valor: '1100' },
  { id: 'F-11', espacio_id: 'E-002', etiqueta: 'Alumnos escuela', valor: '220' },
  { id: 'F-12', espacio_id: 'E-002', etiqueta: 'Colegiatura mes', valor: '2800' },
  { id: 'F-13', espacio_id: 'E-002', etiqueta: 'Renta PB NNN', valor: '260' },

  { id: 'F-14', espacio_id: 'E-003', etiqueta: 'COS', valor: '70' },
  { id: 'F-15', espacio_id: 'E-003', etiqueta: 'Pisos', valor: '4' },
  { id: 'F-16', espacio_id: 'E-003', etiqueta: 'Pensiones', valor: '150' },
  { id: 'F-17', espacio_id: 'E-003', etiqueta: 'Tarifa pension', valor: '1400' },
  { id: 'F-18', espacio_id: 'E-003', etiqueta: 'Tarifa hora', valor: '25' },
  { id: 'F-19', espacio_id: 'E-003', etiqueta: 'Renta PB NNN', valor: '280' },

  { id: 'F-20', espacio_id: 'E-004', etiqueta: 'COS', valor: '70' },
  { id: 'F-21', espacio_id: 'E-004', etiqueta: 'Pisos', valor: '3' },
  { id: 'F-22', espacio_id: 'E-004', etiqueta: 'Renta PB NNN', valor: '320' },
  { id: 'F-23', espacio_id: 'E-004', etiqueta: 'Renta N2 creativos NNN', valor: '230' },
  { id: 'F-24', espacio_id: 'E-004', etiqueta: 'Lofts N3', valor: '28' },
  { id: 'F-25', espacio_id: 'E-004', etiqueta: 'Renta loft mes', valor: '14500' },

  { id: 'F-26', espacio_id: 'E-005', etiqueta: 'COS', valor: '72.6' },
  { id: 'F-27', espacio_id: 'E-005', etiqueta: 'Pisos', valor: '3' },
  { id: 'F-28', espacio_id: 'E-005', etiqueta: 'Pensiones', valor: '150' },
  { id: 'F-29', espacio_id: 'E-005', etiqueta: 'Tarifa pension', valor: '1400' },
  { id: 'F-30', espacio_id: 'E-005', etiqueta: 'Tarifa hora', valor: '25' },
  { id: 'F-31', espacio_id: 'E-005', etiqueta: 'Renta PB NNN', valor: '280' },
]

const LINEAS = [
  { id: 'L-01', espacio_id: 'E-001', escenario_id: '', concepto: 'Ingreso Dinámico — Taquilla y F&B shows grandes', tipo: 'ingreso', monto_anual: '=shows_grandes * 950 * (850 * 0.18 + 115)' },
  { id: 'L-02', espacio_id: 'E-001', escenario_id: '', concepto: 'Ingreso Dinámico — Taquilla y F&B shows medianos', tipo: 'ingreso', monto_anual: '=shows_medianos * 450 * (450 * 0.18 + 95)' },
  { id: 'L-03', espacio_id: 'E-001', escenario_id: '', concepto: 'Ingreso Dinámico — Corporativos y jornadas diurnas', tipo: 'ingreso', monto_anual: '=eventos_corporativos * 85000 + jornadas_diurnas * 20000' },
  { id: 'L-04', espacio_id: 'E-001', escenario_id: '', concepto: 'Ingreso Defensivo — Patrocinios y naming rights anuales', tipo: 'ingreso', monto_anual: '=patrocinio_anual' },
  { id: 'L-05', espacio_id: 'E-001', escenario_id: '', concepto: 'Operación variable por evento', tipo: 'costo', monto_anual: '=shows_grandes * 35000 + shows_medianos * 35000 + eventos_corporativos * 18000 + jornadas_diurnas * 5000' },
  { id: 'L-06', espacio_id: 'E-001', escenario_id: '', concepto: 'Operación fija anual (con ahorro EDGE -40% energía/agua)', tipo: 'costo', monto_anual: '2600000' },

  { id: 'L-07', espacio_id: 'E-002', escenario_id: '', concepto: 'Ingreso Dinámico — Estudios de grabación (4 cabinas)', tipo: 'ingreso', monto_anual: '=4 * horas_cabina * 0.55 * tarifa_cabina' },
  { id: 'L-08', espacio_id: 'E-002', escenario_id: '', concepto: 'Ingreso Dinámico — Escuela de música (10 meses)', tipo: 'ingreso', monto_anual: '=alumnos_escuela * 10 * 0.75 * colegiatura_mes' },
  { id: 'L-09', espacio_id: 'E-002', escenario_id: '', concepto: 'Ingreso Defensivo — Locales PB NNN (500 m²)', tipo: 'ingreso', monto_anual: '=500 * renta_pb_nnn * 12 * 0.90' },
  { id: 'L-10', espacio_id: 'E-002', escenario_id: '', concepto: 'Ingreso Dinámico — Sala flexible 350 pax', tipo: 'ingreso', monto_anual: '1920000' },
  { id: 'L-11', espacio_id: 'E-002', escenario_id: '', concepto: 'Operación estudios, docentes y sala flexible', tipo: 'costo', monto_anual: '6268000' },

  { id: 'L-12', espacio_id: 'E-003', escenario_id: '', concepto: 'Ingreso Defensivo — Pensiones diurnas y PB comercial NNN', tipo: 'ingreso', monto_anual: '=pensiones * tarifa_pension * 12 + 400 * renta_pb_nnn * 12 * 0.90' },
  { id: 'L-13', espacio_id: 'E-003', escenario_id: '', concepto: 'Ingreso Dinámico — Rotación diaria, noches evento y solar', tipo: 'ingreso', monto_anual: '=150 * 8 * 0.55 * tarifa_hora * 360 + 60 * 220 * 120 + 600000' },
  { id: 'L-14', espacio_id: 'E-003', escenario_id: '', concepto: 'Operación estacionamiento y solar (25%)', tipo: 'costo', monto_anual: '=(pensiones * tarifa_pension * 12 + 400 * renta_pb_nnn * 12 * 0.90 + 150 * 8 * 0.55 * tarifa_hora * 360 + 60 * 220 * 120 + 600000) * 0.25' },

  { id: 'L-15', espacio_id: 'E-004', escenario_id: '', concepto: 'Ingreso Defensivo — Locales PB comercio/terrazas NNN', tipo: 'ingreso', monto_anual: '=1400 * renta_pb_nnn * 12 * 0.90' },
  { id: 'L-16', espacio_id: 'E-004', escenario_id: '', concepto: 'Ingreso Defensivo — Oficinas y talleres creativos N2 NNN', tipo: 'ingreso', monto_anual: '=1400 * renta_n2_creativos_nnn * 12 * 0.90' },
  { id: 'L-17', espacio_id: 'E-004', escenario_id: '', concepto: 'Ingreso Defensivo — Vivienda / Lofts para creadores N3', tipo: 'ingreso', monto_anual: '=lofts_n3 * renta_loft_mes * 12 * 0.88' },
  { id: 'L-18', espacio_id: 'E-004', escenario_id: '', concepto: 'Administración NNN (5%) y operación residencial N3 (18%)', tipo: 'costo', monto_anual: '=(1400 * renta_pb_nnn * 12 * 0.90 + 1400 * renta_n2_creativos_nnn * 12 * 0.90) * 0.05 + (lofts_n3 * renta_loft_mes * 12 * 0.88) * 0.18' },

  { id: 'L-19', espacio_id: 'E-005', escenario_id: '', concepto: 'Ingreso Defensivo — Pensiones diurnas y PB comercial NNN', tipo: 'ingreso', monto_anual: '=pensiones * tarifa_pension * 12 + 400 * renta_pb_nnn * 12 * 0.90' },
  { id: 'L-20', espacio_id: 'E-005', escenario_id: '', concepto: 'Ingreso Dinámico — Rotación diaria, noches evento y solar', tipo: 'ingreso', monto_anual: '=150 * 8 * 0.55 * tarifa_hora * 360 + 60 * 220 * 120 + 600000' },
  { id: 'L-21', espacio_id: 'E-005', escenario_id: '', concepto: 'Operación estacionamiento y solar (25%)', tipo: 'costo', monto_anual: '=(pensiones * tarifa_pension * 12 + 400 * renta_pb_nnn * 12 * 0.90 + 150 * 8 * 0.55 * tarifa_hora * 360 + 60 * 220 * 120 + 600000) * 0.25' },
]

const dataset = { espacios: ESPACIOS, factores: FACTORES, lineas: LINEAS, escenarios: [], config: CONFIG }

// 1. Verificar Zona Núcleo Completa (5 activos)
const zn = calcularModeloInstitucional(dataset)
assert.equal(zn.activos.length, 5)
assert.ok(zn.capexTotal > 380e6 && zn.capexTotal < 405e6, `CapEx esperado ~391M, salió ${zn.capexTotal}`)
assert.ok(zn.noiEstabilizado > 43e6 && zn.noiEstabilizado < 46e6, `NOI esperado ~44.5M, salió ${zn.noiEstabilizado}`)
assert.ok(zn.yocPct >= 11.0 && zn.yocPct <= 11.8, `YoC esperado 11.0-11.8%, salió ${zn.yocPct}`)
assert.ok(zn.dscrEstabilizado >= 1.22, `DSCR esperado >= 1.22x, salió ${zn.dscrEstabilizado}`)
assert.ok(zn.tirApalancadaPct >= 18.8 && zn.tirApalancadaPct <= 24.0, `TIR esperada ~19-22%, salió ${zn.tirApalancadaPct}`)
assert.ok(zn.moic >= 2.5, `MOIC esperado >= 2.5x, salió ${zn.moic}`)
assert.ok(zn.pctDefensivo > 25 && zn.pctDefensivo < 55, 'Doble flujo debe balancear defensivo y dinámico')
assert.equal(Math.round(zn.pctDefensivo + zn.pctDinamico), 100)
for (const a of zn.activos) {
  assert.ok(a.noiAnual > 0, `Ningún activo en pérdida: ${a.espacioId} NOI=${a.noiAnual}`)
  assert.ok(a.yocPct >= 9.9, `${a.espacioId} YoC >= 9.9%, salió ${a.yocPct}`)
}

// 2. Verificar que E-001 usa 2,211 m² de suelo pero 2,442 m² construidos
const foro = zn.activos.find((a) => a.espacioId === 'E-001')
assert.equal(foro.m2Terreno, 2211)
assert.equal(foro.m2Construidos, 2442)
assert.equal(foro.valorSuelo, Math.round(2211 * 7210.38))
assert.equal(foro.costoObra, 2442 * 22000)

// 3. Verificar Fase 1 (3 activos) y Foro Solo (1 activo)
const f1 = calcularModeloInstitucional(dataset, { alcance: 'fase_1' })
assert.deepEqual(f1.activos.map((a) => a.espacioId), ['E-001', 'E-004', 'E-005'])
assert.ok(f1.capexTotal < zn.capexTotal)
assert.ok(f1.yocPct >= 10.8)

const fs1 = calcularModeloInstitucional(dataset, { alcance: 'foro_solo' })
assert.deepEqual(fs1.activos.map((a) => a.espacioId), ['E-001'])
assert.ok(fs1.yocPct >= 10.5)

// 4. Interruptor EDGE OFF sube tasa a 11% y baja DSCR/TIR
const sinEdge = calcularModeloInstitucional(dataset, { usarDeudaVerdeEdge: false })
assert.equal(sinEdge.tasaDeudaPct, PARAMETROS_INSTITUCIONALES_DEFECTO.tasaDeudaComercialPct)
assert.ok(sinEdge.noiEstabilizado < zn.noiEstabilizado)
assert.ok(sinEdge.dscrEstabilizado < zn.dscrEstabilizado)
assert.ok(sinEdge.tirApalancadaPct < zn.tirApalancadaPct)

// 5. Interruptor Preventa Lofts N3 reduce CapEx y sube YoC de E-004
const conPreventa = calcularModeloInstitucional(dataset, { preventaLoftsN3: true })
const e4Base = zn.activos.find((a) => a.espacioId === 'E-004')
const e4Prev = conPreventa.activos.find((a) => a.espacioId === 'E-004')
assert.ok(e4Prev.capexNeto < e4Base.capexNeto)
assert.ok(e4Prev.yocPct > e4Base.yocPct)

// 6. Conservación exacta de la Cascada del Fideicomiso (lpTotal + gpTotal === poolDistribuible)
assert.equal(zn.cascada.lpTotal + zn.cascada.gpTotal, zn.cascada.poolDistribuible)
assert.equal(zn.cascada.tramos.length, 4)
assert.ok(zn.cascada.moicLp >= 2.0)

// 7. Sensibilidad Cap Rate: menor Cap Rate = mayor valor de salida y mayor TIR
assert.equal(zn.sensibilidadCapRate.length, 5)
assert.ok(zn.sensibilidadCapRate[0].valorSalidaNeto > zn.sensibilidadCapRate[4].valorSalidaNeto)
assert.ok(zn.sensibilidadCapRate[0].tirApalancadaPct > zn.sensibilidadCapRate[4].tirApalancadaPct)

// 8. Constantes CAM 200 m, Arbitraje y Activos visuales
assert.equal(CAM_CORREDOR_200M.totalIngresosMensuales - CAM_CORREDOR_200M.totalOpexMensual, CAM_CORREDOR_200M.superavitMensual)
assert.ok(ARBITRAJE_SUELO_HISTORICO.descuentoVsPeriferiaPct === 60)
assert.equal(ACTIVOS_VISUALES_FORO.length, 6)
assert.equal(LINEAMIENTOS_MINIMOS_NEGOCIO.length, 5)
assert.equal(MATRIZ_BLINDAJE_TRAMITES.length, 5)

// 9. Careta y anti-NaN en entradas vacías o sucias
const vacio = calcularModeloInstitucional({}, { capRateSalidaPct: 0, plazoDeudaAnios: -1 })
for (const k of ['capexTotal', 'noiEstabilizado', 'yocPct', 'dscrEstabilizado', 'tirApalancadaPct', 'moic']) {
  assert.ok(Number.isFinite(vacio[k]), `Campo ${k} debe ser finito aún con datos vacíos`)
}
const srcModelo = readFileSync(join(RAIZ, 'src/modelo-institucional.js'), 'utf8')
assert.equal(/\bfrom\s+['"]react/.test(srcModelo), false, 'src/modelo-institucional.js debe ser ESM puro sin React')

// 10. Verificar que todas las imágenes declaradas existen en public/
for (const img of ACTIVOS_VISUALES_FORO) {
  const bytes = readFileSync(join(RAIZ, 'public', img.archivo))
  assert.ok(bytes.length > 5000, `Imagen ${img.archivo} debe existir y no estar vacía`)
}

// 11. Compatibilidad con formato real React/usarDatos() (llaves PascalCase y Config arreglo)
const znReact = calcularModeloInstitucional({
  Espacios: ESPACIOS,
  Factores: FACTORES,
  Finanzas_Lineas: LINEAS,
  Escenarios: [],
  Config: Object.entries(CONFIG).map(([clave, valor]) => ({ clave, valor })),
})
for (const k of ['capexTotal', 'noiEstabilizado', 'yocPct', 'dscrEstabilizado', 'tirApalancadaPct', 'moic']) {
  assert.equal(znReact[k], zn[k], `Paridad React vs modelo en campo ${k}`)
}

console.log(
  `Modelo institucional OK: Zona Núcleo CapEx=${(zn.capexTotal / 1e6).toFixed(1)}M, NOI=${(zn.noiEstabilizado / 1e6).toFixed(1)}M, YoC=${zn.yocPct}%, DSCR=${zn.dscrEstabilizado}x, TIR=${zn.tirApalancadaPct}%, MOIC=${zn.moic}x.`,
)
