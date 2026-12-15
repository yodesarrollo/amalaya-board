#!/usr/bin/env node
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { transformSync } from 'esbuild'

import {
  calcularModeloInstitucional,
  simularAportacionAcciones,
} from '../src/modelo-institucional.js'
import {
  cargarUnidadesPac,
  resumirUniversoPac,
} from '../src/unidades-pac.js'
import * as territorio from '../src/territorio.js'
import { mapaConfig } from '../src/calc.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8')

const RUTA_FUENTES =
  '/home/direccion/yod-agent-world/tablero/trabajos/2026-12-15-amalaya-presentacion-socios-v2/fuentes/fuentes_verificadas.json'
const FUENTES = existsSync(RUTA_FUENTES) ? JSON.parse(readFileSync(RUTA_FUENTES, 'utf8')) : null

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

const DATASET = { espacios: ESPACIOS, factores: FACTORES, lineas: LINEAS, escenarios: [], config: CONFIG }

function crearMiniReact() {
  const hookStore = new Map()
  let path = 'root'
  let idx = 0
  let effects = []
  const h = (type, props, ...children) => ({
    type,
    props: props || {},
    children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== true),
  })
  const Fragment = Symbol('Fragment')
  const useState = (init) => {
    const key = `${path}:${idx++}`
    if (!hookStore.has(key)) hookStore.set(key, typeof init === 'function' ? init() : init)
    const set = (v) => {
      hookStore.set(key, typeof v === 'function' ? v(hookStore.get(key)) : v)
    }
    return [hookStore.get(key), set]
  }
  const useEffect = (fn) => { effects.push(fn) }
  const useRef = (init) => {
    const key = `${path}:${idx++}`
    if (!hookStore.has(key)) hookStore.set(key, { current: init })
    return hookStore.get(key)
  }
  const useCallback = (fn) => fn
  const useMemo = (fn) => fn()
  const renderArbol = (node, nodePath = 'root') => {
    if (node === null || node === undefined || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') return node
    if (Array.isArray(node)) return node.map((c, i) => renderArbol(c, `${nodePath}[${i}]`))
    if (typeof node.type === 'function') {
      const prevPath = path
      const prevIdx = idx
      const compPath = `${nodePath}/${node.type.name || 'anon'}`
      path = compPath
      idx = 0
      const out = node.type({ ...(node.props || {}), children: node.children })
      path = prevPath
      idx = prevIdx
      return renderArbol(out, compPath)
    }
    return { ...node, children: (node.children || []).map((c, i) => renderArbol(c, `${nodePath}.${i}`)) }
  }
  const render = (Comp, props = {}) => {
    path = 'root'
    idx = 0
    effects = []
    return renderArbol(h(Comp, props), 'root')
  }
  const flushEffects = () => {
    const lista = effects
    effects = []
    for (const fn of lista) fn()
  }
  return { h, Fragment, render, flushEffects, api: { useState, useEffect, useRef, useCallback, useMemo, Fragment } }
}

function nodosDe(el) {
  if (!el || typeof el !== 'object') return []
  if (Array.isArray(el)) return el.flatMap(nodosDe)
  return [el].concat(nodosDe(el.children || el.props?.children))
}

function textoDe(el) {
  if (el === null || el === undefined || typeof el === 'boolean') return ''
  if (typeof el === 'string' || typeof el === 'number') return String(el)
  if (Array.isArray(el)) return el.map(textoDe).join('')
  if (typeof el === 'object') return textoDe(el.children) + (el.props?.children ? textoDe(el.props.children) : '')
  return ''
}

function cargarModuloJsx(rel, mocks = {}) {
  const src = leer(rel)
  const { code } = transformSync(src, {
    loader: 'jsx',
    jsxFactory: '__h',
    jsxFragment: '__Frag',
    format: 'cjs',
    sourcefile: rel,
  })
  const mod = { exports: {} }
  const icono = new Proxy({}, { get: (_t, prop) => () => ({ type: String(prop), props: {}, children: [] }) })
  const req = (id) => {
    if (id in mocks) return mocks[id]
    if (id === 'lucide-react') return icono
    if (id.endsWith('.css')) return {}
    return {}
  }
  const ctx = {
    module: mod,
    exports: mod.exports,
    require: req,
    __h: mocks.__h,
    __Frag: mocks.__Frag,
    URL,
    URLSearchParams,
    Date,
    Math,
    Promise,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Error,
    RegExp,
    JSON,
    Intl,
    Blob: mocks.Blob || globalThis.Blob,
    setTimeout,
    clearTimeout,
    fetch: mocks.fetch,
    document: mocks.document || { createElement: () => ({ click() {} }), getElementById: () => null, querySelector: () => null },
    window: mocks.window || { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }), location: { search: '' } },
    localStorage: mocks.localStorage,
    sessionStorage: mocks.sessionStorage,
  }
  vm.runInNewContext(code, ctx, { timeout: 3000 })
  return mod.exports
}

test('1. simularAportacionAcciones coincide al peso con fuentes_verificadas.json en los 3 escenarios', () => {
  const escenarios = [
    { key: 'zonaNucleoBaseEdge', opts: { alcance: 'zona_nucleo', usarDeudaVerdeEdge: true, preventaLoftsN3: false } },
    { key: 'zonaNucleoPreventaN3', opts: { alcance: 'zona_nucleo', usarDeudaVerdeEdge: true, preventaLoftsN3: true } },
    { key: 'fase1BaseEdge', opts: { alcance: 'fase_1', usarDeudaVerdeEdge: true, preventaLoftsN3: false } },
  ]

  const esperados = FUENTES?.accionAmalaya || {
    zonaNucleoBaseEdge: {
      accionesEmitidas: 1174,
      equityRequeridoTotal: 117375296,
      valorEntradaPorAccion: 99979,
      valorEquitySalidaPorAccion: 258482,
      retornoTotalPorAccion: 287091,
      moicProyecto: 2.76,
      moicPoolCascada: 2.87,
      tirApalancadaPct: 19.1,
      simulacionMontos: [
        { monto: 500000, accionesEquivalentes: 5, participacionPct: 0.43, valorEquitySalida: 1292682, retornoTotalEstimado: 1435757, moicEfectivo: 2.87 },
        { monto: 1000000, accionesEquivalentes: 10, participacionPct: 0.85, valorEquitySalida: 2585364, retornoTotalEstimado: 2871515, moicEfectivo: 2.87 },
        { monto: 5000000, accionesEquivalentes: 50.01, participacionPct: 4.26, valorEquitySalida: 12926820, retornoTotalEstimado: 14357574, moicEfectivo: 2.87 },
        { monto: 10000000, accionesEquivalentes: 100.02, participacionPct: 8.52, valorEquitySalida: 25853640, retornoTotalEstimado: 28715148, moicEfectivo: 2.87 },
        { monto: 25000000, accionesEquivalentes: 250.05, participacionPct: 21.3, valorEquitySalida: 64634101, retornoTotalEstimado: 71787871, moicEfectivo: 2.87 },
      ],
    },
    zonaNucleoPreventaN3: {
      accionesEmitidas: 1174,
      equityRequeridoTotal: 103725296,
      valorEntradaPorAccion: 88352,
      valorEquitySalidaPorAccion: 245026,
      retornoTotalPorAccion: 275816,
      moicProyecto: 3.03,
      moicPoolCascada: 3.12,
      tirApalancadaPct: 21.1,
      simulacionMontos: [
        { monto: 500000, accionesEquivalentes: 5.66, participacionPct: 0.48, valorEquitySalida: 1386646, retornoTotalEstimado: 1560892, moicEfectivo: 3.12 },
        { monto: 1000000, accionesEquivalentes: 11.32, participacionPct: 0.96, valorEquitySalida: 2773292, retornoTotalEstimado: 3121784, moicEfectivo: 3.12 },
        { monto: 5000000, accionesEquivalentes: 56.59, participacionPct: 4.82, valorEquitySalida: 13866460, retornoTotalEstimado: 15608922, moicEfectivo: 3.12 },
        { monto: 10000000, accionesEquivalentes: 113.18, participacionPct: 9.64, valorEquitySalida: 27732919, retornoTotalEstimado: 31217844, moicEfectivo: 3.12 },
        { monto: 25000000, accionesEquivalentes: 282.96, participacionPct: 24.1, valorEquitySalida: 69332298, retornoTotalEstimado: 78044610, moicEfectivo: 3.12 },
      ],
    },
    fase1BaseEdge: {
      accionesEmitidas: 1174,
      equityRequeridoTotal: 77537594,
      valorEntradaPorAccion: 66046,
      valorEquitySalidaPorAccion: 162818,
      retornoTotalPorAccion: 179085,
      moicProyecto: 2.59,
      moicPoolCascada: 2.71,
      tirApalancadaPct: 17.8,
      simulacionMontos: [
        { monto: 500000, accionesEquivalentes: 7.57, participacionPct: 0.64, valorEquitySalida: 1232617, retornoTotalEstimado: 1355770, moicEfectivo: 2.71 },
        { monto: 1000000, accionesEquivalentes: 15.14, participacionPct: 1.29, valorEquitySalida: 2465234, retornoTotalEstimado: 2711539, moicEfectivo: 2.71 },
        { monto: 5000000, accionesEquivalentes: 75.71, participacionPct: 6.45, valorEquitySalida: 12326171, retornoTotalEstimado: 13557695, moicEfectivo: 2.71 },
        { monto: 10000000, accionesEquivalentes: 151.41, participacionPct: 12.9, valorEquitySalida: 24652342, retornoTotalEstimado: 27115390, moicEfectivo: 2.71 },
        { monto: 25000000, accionesEquivalentes: 378.53, participacionPct: 32.24, valorEquitySalida: 61630856, retornoTotalEstimado: 67788476, moicEfectivo: 2.71 },
      ],
    },
  }

  for (const { key, opts } of escenarios) {
    const modelo = calcularModeloInstitucional(DATASET, opts)
    const sim = simularAportacionAcciones(modelo)
    const exp = esperados[key]
    assert.equal(sim.accionesEmitidas, exp.accionesEmitidas, `${key}: accionesEmitidas`)
    assert.equal(sim.equityTotal, exp.equityRequeridoTotal, `${key}: equityTotal`)
    assert.equal(sim.valorEntradaPorAccion, exp.valorEntradaPorAccion, `${key}: valorEntradaPorAccion`)
    assert.equal(sim.valorEquitySalidaPorAccion, exp.valorEquitySalidaPorAccion, `${key}: valorEquitySalidaPorAccion`)
    assert.equal(sim.retornoTotalPorAccion, exp.retornoTotalPorAccion, `${key}: retornoTotalPorAccion`)
    assert.equal(sim.moicProyecto, exp.moicProyecto, `${key}: moicProyecto`)
    assert.equal(sim.moicPoolCascada, exp.moicPoolCascada, `${key}: moicPoolCascada`)
    assert.equal(sim.tirApalancadaPct, exp.tirApalancadaPct, `${key}: tirApalancadaPct`)

    assert.equal(sim.simulacionMontos.length, exp.simulacionMontos.length)
    sim.simulacionMontos.forEach((row, i) => {
      const e = exp.simulacionMontos[i]
      assert.equal(row.monto, e.monto, `${key}[${i}]: monto`)
      assert.equal(row.accionesEquivalentes, e.accionesEquivalentes, `${key}[${i}]: accionesEquivalentes`)
      assert.equal(row.participacionPct, e.participacionPct, `${key}[${i}]: participacionPct`)
      assert.equal(row.valorEquitySalida, e.valorEquitySalida, `${key}[${i}]: valorEquitySalida`)
      assert.equal(row.retornoTotalEstimado, e.retornoTotalEstimado, `${key}[${i}]: retornoTotalEstimado`)
      assert.equal(row.gananciaNeta, e.retornoTotalEstimado - e.monto, `${key}[${i}]: gananciaNeta`)
      assert.equal(row.moicEfectivo, e.moicEfectivo, `${key}[${i}]: moicEfectivo`)
    })
  }

  // Entradas vacías / nulas no producen NaN
  const vacio = simularAportacionAcciones(null, [1000000, NaN, -50])
  assert.equal(vacio.accionesEmitidas, 0)
  assert.equal(vacio.valorEntradaPorAccion, 0)
  for (const r of vacio.simulacionMontos) {
    for (const val of Object.values(r)) assert.equal(Number.isFinite(val), true)
  }
})

test('2. Integridad de public/datos/unidades-pac.json y coincidencia exacta con fuentes_verificadas.json', () => {
  const padron = JSON.parse(leer('public/datos/unidades-pac.json'))
  const u = resumirUniversoPac(padron)
  const exp = FUENTES?.universoPac || {
    totalCuadras: 80,
    cuadrasZonaNucleo: 33,
    cuadrasEntornoPac: 47,
    totalUnidades: 497,
    unidadesZonaNucleo: 139,
    unidadesEntornoPac: 358,
    conVista360Total: 497,
    conNumeroExterior: 292,
    totalNumerosLocales: 435,
    unidadesConNegocioActivo: 200,
    totalNegociosCensados: 458,
    unidadesSinNegocioVivLote: 297,
    negociosPorCategoria: {
      comercio: 157,
      servicios: 153,
      alimentos: 65,
      cultura_institucion: 31,
      salud: 18,
      financiero: 18,
      educacion: 12,
      hotel: 4,
    },
    desgloseZonaNucleo: { sinNegocioVivLote: 69 },
    desgloseEntornoPac: { sinNegocioVivLote: 228 },
  }

  assert.equal(u.totalCuadras, exp.totalCuadras)
  assert.equal(u.cuadrasZonaNucleo, exp.cuadrasZonaNucleo)
  assert.equal(u.cuadrasEntornoPac, exp.cuadrasEntornoPac)
  assert.equal(u.totalUnidades, exp.totalUnidades)
  assert.equal(u.unidadesZonaNucleo, exp.unidadesZonaNucleo)
  assert.equal(u.unidadesEntornoPac, exp.unidadesEntornoPac)
  assert.equal(u.conVista360Total, exp.conVista360Total)
  assert.equal(u.conNumeroExterior, exp.conNumeroExterior)
  assert.equal(u.totalNumerosLocales, exp.totalNumerosLocales)
  assert.equal(u.unidadesConNegocioActivo, exp.unidadesConNegocioActivo)
  assert.equal(u.totalNegociosCensados, exp.totalNegociosCensados)
  assert.equal(u.unidadesSinNegocioVivLote, exp.unidadesSinNegocioVivLote)
  assert.equal(u.sinNegocioNucleo, exp.desgloseZonaNucleo.sinNegocioVivLote)
  assert.equal(u.sinNegocioEntorno, exp.desgloseEntornoPac.sinNegocioVivLote)
  assert.deepEqual(u.negociosPorCategoria, exp.negociosPorCategoria)
})

test('3. ResumenProyecto.jsx renderiza Universo Finito del PAC dinámicamente y resguarda sin fetch', async () => {
  const padron = JSON.parse(leer('public/datos/unidades-pac.json'))
  const navegar = []

  // Caso A: sin fetch y sin predios en secciones
  {
    const mr = crearMiniReact()
    const mod = cargarModuloJsx('src/componentes/ResumenProyecto.jsx', {
      __h: mr.h,
      __Frag: mr.Fragment,
      react: mr.api,
      '../datos.jsx': { usarDatos: () => ({ sesion: { nombre: 'Visor', rol: 'visor' }, datos: { Espacios: [] } }) },
      '../ux-p1.js': { construirResumenProyecto: () => ({ tarjetas: [], disponible: {}, hitos: null, cambiosRecientes: null }) },
      '../config.js': { BASE: '/amalaya-board/' },
      '../unidades-pac.js': { cargarUnidadesPac, resumirUniversoPac },
      '../moac.js': { semaforo: () => 'verde' },
      '../formato.js': { fechaHora: (x) => String(x || '') },
      '../tipos.js': { nombreTipo: (x) => x },
      '../avance.js': { nombreEstado: (x) => x },
    })
    const tree = mr.render(mod.default, { secciones: [{ id: 'mapa' }], onNavegar: (s) => navegar.push(s) })
    mr.flushEffects()
    const tree2 = mr.render(mod.default, { secciones: [{ id: 'mapa' }], onNavegar: (s) => navegar.push(s) })
    const txt = textoDe(tree2)
    assert.ok(txt.includes('Universo Finito del PAC (36.6 ha)'))
    assert.ok(txt.includes('Regla 1 clave catastral ≈ 1 decisor responsable'))
    assert.ok(txt.includes('Explorar gabinete en Mapa 3D'))
    assert.equal(txt.includes('Padrón de predios y avalúos'), false)
  }

  // Caso B: con fetch simulado y con predios autorizado
  {
    const mr = crearMiniReact()
    const mod = cargarModuloJsx('src/componentes/ResumenProyecto.jsx', {
      __h: mr.h,
      __Frag: mr.Fragment,
      react: mr.api,
      fetch: async () => ({ ok: true, json: async () => padron }),
      '../datos.jsx': { usarDatos: () => ({ sesion: { nombre: 'Admin', rol: 'admin' }, datos: { Espacios: [] } }) },
      '../ux-p1.js': { construirResumenProyecto: () => ({ tarjetas: [], disponible: {}, hitos: null, cambiosRecientes: null }) },
      '../config.js': { BASE: '/amalaya-board/' },
      '../unidades-pac.js': {
        cargarUnidadesPac: async () => padron,
        resumirUniversoPac,
      },
      '../moac.js': { semaforo: () => 'verde' },
      '../formato.js': { fechaHora: (x) => String(x || '') },
      '../tipos.js': { nombreTipo: (x) => x },
      '../avance.js': { nombreEstado: (x) => x },
    })
    mr.render(mod.default, { secciones: [{ id: 'mapa' }, { id: 'predios' }], onNavegar: (s) => navegar.push(s) })
    mr.flushEffects()
    await new Promise((r) => setTimeout(r, 10))
    const tree = mr.render(mod.default, { secciones: [{ id: 'mapa' }, { id: 'predios' }], onNavegar: (s) => navegar.push(s) })
    const txt = textoDe(tree)
    for (const esperado of [
      '80 manzanas',
      '497 inmuebles / propiedades',
      '497/497 vista 360°',
      '292 con domicilio numerado y 435 números locales',
      '200 inmuebles comerciales · 458 negocios censados',
      '297 inmuebles vivienda / uso privado / lotes',
      'Comercio157',
      'Servicios153',
      'Alimentos65',
      'Cultura/Inst.31',
      'Salud18',
      'Financiero18',
      'Educación12',
      'Hoteles4',
      'Explorar gabinete en Mapa 3D',
      'Padrón de predios y avalúos',
    ]) {
      assert.ok(txt.includes(esperado), `Falta "${esperado}" en ResumenProyecto`)
    }
  }
})

test('4. Mapa3D.jsx vincula E-001..E-005 sin falsos positivos y respeta fail-closed', () => {
  const padron = JSON.parse(leer('public/datos/unidades-pac.json'))
  const mr = crearMiniReact()
  const mod = cargarModuloJsx('src/componentes/Mapa3D.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../territorio.js': territorio,
    '../datos.jsx': { usarDatos: () => ({ datos: {}, sesion: { rol: 'visor' }, modo: 'demo', editarFila() {}, crearFila: async () => ({}) }) },
    '../roles.js': { puedeEditarRol: () => false },
    '../config.js': { BASE: '/amalaya-board/' },
    '../ux-p1.js': { PRESETS_MAPA_3D: [], CAPAS_MAPA_DEF: {}, aplicarPresetMapa: () => ({}), leerCamaraGuardada: () => null, guardarCamara() {} },
    '../ux-visual.js': { LEYENDA_SEMANTICA: [], esEstadoPropuesta: () => false, estadoMetaDe: () => ({}), preferenciaEntradaAnimada: () => false, guardarEntradaAnimada() {}, debeAnimarEntrada: () => false, fueGuiaVistaMemoria: () => true, marcarGuiaVistaMemoria() {} },
    '../cuadras-pac.js': { TOTALES_PAC: {} },
    '../controles-mapa.js': { useControlesMapa: () => null },
    '../unidades-pac.js': {
      ETIQUETA_CONFIANZA_DIRECCION: {},
      ETIQUETA_VERIFICACION_NEGOCIO: {},
      CATEGORIAS_NEGOCIO: {},
      cargarUnidadesPac: async () => padron,
      normalizarTextoDireccion: (s) => String(s || ''),
      resolverUnidadPorModeloId: () => null,
      unidadesAGeoJSON: () => ({ type: 'FeatureCollection', features: [] }),
    },
    '../../public/levantamiento/ground-reference.json': { bounds: [0, 0, 1, 1] },
    '../../public/recorrido/obregon/tramos.js': { calles: [] },
    './Glifos.jsx': { NOMBRE_TIPO: {}, GlifoEstado: () => null },
    './Rutas.jsx': { leerRuta: () => ({}) },
    './CallesDelPlano.jsx': () => null,
    './SitiosPAC.jsx': () => null,
  })

  const buscar = mod.buscarEspacioVinculadoUnidad
  assert.equal(typeof buscar, 'function')

  const espacios = [
    { id: 'E-001', nombre: 'Foro Musical Amalaya' },
    { id: 'E-002', nombre: 'Estudios, Escuela y Sala Flex' },
    { id: 'E-003', nombre: 'Estacionamiento Norte + PB Solar' },
    { id: 'E-004', nombre: 'Plaza de Usos Mixtos y Vivienda' },
    { id: 'E-005', nombre: 'Estacionamiento Multinivel HEALY 300' },
  ]

  const uC21 = padron.unidades.find((u) => u.cuadra_id === 'C21')
  const uC24 = padron.unidades.find((u) => u.cuadra_id === 'C24')
  const uC23 = padron.unidades.find((u) => u.cuadra_id === 'C23')
  const uC08 = padron.unidades.find((u) => u.cuadra_id === 'C08')
  const uC19 = padron.unidades.find((u) => u.cuadra_id === 'C19')
  const uC01 = padron.unidades.find((u) => u.cuadra_id === 'C01')
  const uC67 = padron.unidades.find((u) => u.cuadra_id === 'C67')

  assert.equal(buscar(uC21, espacios)?.id, 'E-001')
  assert.equal(buscar(uC24, espacios)?.id, 'E-002')
  assert.equal(buscar(uC23, espacios)?.id, 'E-003')
  assert.equal(buscar(uC08, espacios)?.id, 'E-004')
  assert.equal(buscar(uC19, espacios)?.id, 'E-005')
  assert.equal(buscar(uC01, espacios), null)
  assert.equal(buscar(uC67, espacios), null)

  // Con zona: 'libre', E-002 no genera falso positivo en C24
  assert.equal(buscar(uC24, [{ id: 'E-002', nombre: 'Libre', zona: 'libre' }]), null)
  // Con cuadra_id explícita (ej. simulador E-001 -> C10), respeta C10 y no cruza a C21
  const uC10 = padron.unidades.find((u) => u.cuadra_id === 'C10')
  assert.equal(buscar(uC10, [{ id: 'E-001', nombre: 'Foro', cuadra_id: 'C10' }])?.id, 'E-001')
  assert.equal(buscar(uC21, [{ id: 'E-001', nombre: 'Foro', cuadra_id: 'C10' }]), null)

  const mapaSrc = leer('src/componentes/Mapa3D.jsx')
  assert.ok(mapaSrc.includes('Gabinete del domicilio · 1 clave ≈ 1 decisor'))
  assert.ok(mapaSrc.includes('Abrir ficha de negocio y tareas'))
  assert.ok(mapaSrc.includes('Expediente patrimonial y negociación'))
  assert.ok(mapaSrc.includes('Abrir expediente en Predios (avalúo, decisor y minutas)'))
  assert.ok(mapaSrc.includes('visibles solo con usuario y rol autorizados.'))

  const prediosSrc = leer('src/componentes/Predios.jsx')
  assert.ok(prediosSrc.includes('Regla operativa: 1 Clave Catastral = 1 Decisor Responsable'))
  assert.ok(prediosSrc.includes('Correo oficial del decisor, liga a minuta grabada'))
})

test('5. Financiero.jsx y Reporte.jsx integran Valor de 1 Acción y Multiplicación de Rendimiento y cumplen Careta', () => {
  const mr = crearMiniReact()
  const datosPrueba = {
    Config: Object.entries(CONFIG).map(([clave, valor]) => ({ clave, valor })),
    Espacios: ESPACIOS,
    Factores: FACTORES,
    Finanzas_Lineas: LINEAS,
    Escenarios: [],
    Rutas: [],
    Paradas: [],
    Versiones: [],
  }

  // Financiero.jsx
  const modFin = cargarModuloJsx('src/componentes/Financiero.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: { rol: 'admin', nombre: 'Dirección' },
        modo: 'vivo',
        datos: datosPrueba,
        guardados: {},
        editarFila() {},
        crearFila: async () => ({}),
        borrarFila: async () => {},
      }),
    },
    '../roles.js': { puedeEditarRol: () => true },
    '../tipos.js': { nombreTipo: (t) => t },
    '../formato.js': { moneda: (n) => `$${Math.round(Number(n || 0)).toLocaleString('es-MX')}`, porcentaje: (n) => `${n}%` },
    './AvisoIncompleto.jsx': Object.assign(() => null, { ListaErrores: () => null }),
    './AvisoSupuestos.jsx': () => null,
    '../confianza.js': { haySupuestosFinancieros: () => false },
    '../calc.js': {
      resumenGlobal: () => ({
        valorPorAccion: { porAccion: 351020, total: 412097380, inmobiliario: 145191969, operativo: 266905411, regalias: 0 },
        utilidadTotal: 44484235,
        costoConstruccion: 313356834,
        aniosRecuperacion: 7.0,
        porEspacio: [],
        faltantes: [],
        errores: [],
      }),
      resumenEspacio: () => ({ ingreso: 0, costo: 0, utilidad: 0, regalias: 0, errores: [] }),
      montoLinea: () => ({ valor: 0, error: null }),
      mapaConfig,
      configNum: (c, k, d = 0) => Number(c[k] ?? d),
      normalizarId: (s) => String(s || '').toLowerCase(),
      resumenConEscenario: () => ({ ingreso: 0, costo: 0, utilidad: 0 }),
      sugerirFactores: () => ({ parcial: '', desde: 0, sugerencias: [] }),
    },
    '../impacto-suelo.js': {
      RESUMEN_PLUSVALIA_PAC: { valorActualM2: 5919.54, valorAmalayaM2: 7985.46, incrementoM2: 2065.92, incrementoPct: 34.9, fuente: 'PAC' },
      CORREDORES_SUELO_PAC: [],
      calcularDeltaEscenario: () => null,
      formatoValorM2: (n) => `$${n}`,
      formatoDeltaTexto: () => '',
    },
    '../puente-capas-cam.js': { PUENTE_CAPAS_KEY: 'k', leerTramoCapas: () => null, limpiarTramoCapas: () => false },
    '../modelo-institucional.js': { calcularModeloInstitucional, simularAportacionAcciones },
    '../foro-ficha.js': { LINEAMIENTOS_MINIMOS_NEGOCIO: [] },
  })
  const treeFin = mr.render(modFin.default, {})
  const txtFin = textoDe(treeFin)
  assert.ok(txtFin.includes('Valor de 1 Acción Amalaya y Multiplicación de Rendimiento'))
  assert.ok(txtFin.includes('$99,979') && txtFin.includes('$287,091'))
  assert.ok(txtFin.includes('2.87x'))
  assert.ok(txtFin.includes('$2,871,515'))
  assert.ok(txtFin.includes('$71,787,871'))

  // Reporte.jsx
  const mrRep = crearMiniReact()
  const modRep = cargarModuloJsx('src/componentes/Reporte.jsx', {
    __h: mrRep.h,
    __Frag: mrRep.Fragment,
    react: mrRep.api,
    '../config.js': { BASE: '/amalaya-board/' },
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: { rol: 'inversionista', nombre: 'Socio' },
        modo: 'vivo',
        datos: datosPrueba,
        ultimaSync: new Date('2026-12-15T12:00:00Z'),
        congelada: null,
        apiAccion: async () => ({}),
        actualizar: async () => {},
        editarFila() {},
        crearFila: async () => ({}),
      }),
    },
    '../formato.js': { moneda: (n) => `$${n}`, metros2: (n) => `${n} m²`, fechaHora: (d) => String(d || '') },
    '../calc.js': {
      resumenGlobal: () => ({
        valorPorAccion: { porAccion: 351020, total: 412097380, inmobiliario: 145191969, operativo: 266905411, regalias: 0 },
        utilidadTotal: 44484235,
        costoConstruccion: 313356834,
        aniosRecuperacion: 7.0,
        porEspacio: [],
        faltantes: [],
        errores: [],
      }),
      mapaConfig,
      normalizarId: (s) => String(s || '').toLowerCase(),
      m2Construidos: () => ({ m2c: 0 }),
      lineasVigentes: () => [],
      configNum: (c, k, d = 0) => Number(c[k] ?? d),
    },
    '../recintos.js': { leerRecintos: () => ({ validos: [], errores: [] }), consolidarRecintos: () => null },
    './Rutas.jsx': { leerPuntos: () => [] },
    '../roles.js': { puedeCongelarRol: () => false },
    '../tipos.js': { nombreTipo: (t) => t },
    './ImagenDrive.jsx': () => null,
    '../confianza.js': { confianzaEspacio: () => ({}), nombreNivel: (x) => x },
    './AvisoIncompleto.jsx': Object.assign(() => null, { ListaErrores: () => null }),
    './LineaAmalaya.jsx': () => null,
    '../avance.js': { nombreEstado: (s) => s },
    './AvisoSupuestos.jsx': () => null,
    '../impacto-suelo.js': {
      RESUMEN_PLUSVALIA_PAC: { valorActualM2: 5919.54, valorAmalayaM2: 7985.46, incrementoM2: 2065.92, incrementoPct: 34.9, fuente: 'PAC' },
      CORREDORES_SUELO_PAC: [],
      INDICADORES_MACRO_HOJA3: [],
      formatoValorM2: (n) => `$${n}`,
    },
    '../puente-capas-cam.js': { PUENTE_CAPAS_KEY: 'k', leerTramoCapas: () => null, limpiarTramoCapas: () => false },
    '../ux-reporte-calidad.js': {
      VERSION_PORTAL_UI: 'v1',
      construirManifiestoVisualReporte: () => ({}),
      generarLaminaHtmlReporte: () => '',
      sanearErrorTecnico: (e) => String(e),
      clasificarCodigoError: () => 'ERR',
      registrarEventoTecnico() {},
    },
    '../modelo-institucional.js': { calcularModeloInstitucional, simularAportacionAcciones },
    '../foro-ficha.js': { ACTIVOS_VISUALES_FORO: [], LINEAMIENTOS_MINIMOS_NEGOCIO: [], MATRIZ_BLINDAJE_TRAMITES: [] },
  })
  const treeRep = mrRep.render(modRep.default, {})
  const txtRep = textoDe(treeRep)
  assert.ok(txtRep.includes('Valor de 1 Acción Amalaya y Multiplicación de Rendimiento'))
  assert.ok(txtRep.includes('$99,979') && txtRep.includes('$287,091'))
  assert.ok(txtRep.includes('$1,000,000') && txtRep.includes('$5,000,000') && txtRep.includes('$10,000,000'))

  // Careta estricta y compilación JSX
  const archivosTocados = [
    'src/unidades-pac.js',
    'src/modelo-institucional.js',
    'src/componentes/ResumenProyecto.jsx',
    'src/componentes/Mapa3D.jsx',
    'src/componentes/Predios.jsx',
    'src/componentes/Financiero.jsx',
    'src/componentes/Reporte.jsx',
  ]
  const jergaProhibida = /\b(?:openai|anthropic|chatgpt|claude|codex|gemini|llm|copilot|langchain|implan)\b/i
  const hash16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
  const digestsProhibidos = new Set([
    'd5358ec522f20c55', '957e984230c0adf1', 'b1b716da14a18f61', '45614290270f9909',
    '47f6c8c4b34d11e5', 'ac1964eb089654e0', '9ecd60ff3bca4fec', 'cfc9f9d59644d2c7',
    '3921a7d7066d4666', 'cfe0815a32292cc3', '1507e991ed63ae16', 'ccd3fbe81fa3a5a0',
    'f2b813e6b9df9b38', 'ba9ccef5409ef277', 'e9db363b9bbfbc97', 'f6166b45feca480d',
    '8284b92531032782', '74ccf63e6510aade',
  ])
  for (const rel of archivosTocados) {
    const src = leer(rel)
    assert.equal(jergaProhibida.test(src), false, `${rel} no debe contener jerga IA ni mención prohibida`)
    const lower = src.toLowerCase()
    const tokens = lower.match(/[a-z0-9_]+/g) || []
    for (const tk of tokens) {
      assert.equal(digestsProhibidos.has(hash16(tk)), false, `${rel} expone dato privado (${hash16(tk)})`)
    }
    if (rel.endsWith('.jsx')) {
      const compiled = transformSync(src, { loader: 'jsx', jsx: 'automatic', format: 'esm', sourcefile: rel })
      assert.ok(compiled.code.length > 0, `${rel} compila JSX`)
    }
  }
})
