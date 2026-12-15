#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { transformSync } from 'esbuild'

import {
  CLAVE_ENTRADA_ANIMADA,
  AVISO_MEDICION_PENDIENTE,
  SEMAFORO_ESTADO_META,
  LEYENDA_SEMANTICA,
  estadoMetaDe,
  esEstadoPropuesta,
  preferenciaEntradaAnimada,
  guardarEntradaAnimada,
  debeAnimarEntrada,
  esNumeroFinitoNoVacio,
  evaluarEscalaMedicion,
  fueGuiaVistaMemoria,
  marcarGuiaVistaMemoria,
} from '../src/ux-visual.js'
import {
  validarColocacion,
  evaluarEscalaMedicion as evaluarEscalaDesdeCapa,
  prepararMedicionValidada,
} from '../src/CapaModelos3D.js'
import { filasModelos } from '../src/territorio.js'
import * as conjuntoPac from '../src/mapa-conjunto-pac.js'
import * as encuadresCuadras from '../src/encuadres-cuadras.js'
import { PRESETS_MAPA_3D, CAPAS_MAPA_DEF, aplicarPresetMapa, leerCamaraGuardada, guardarCamara } from '../src/ux-p1.js'
import { ETAPAS_DESARROLLO, nivelAvance, rayitasHtml } from '../src/avance.js'
import { COLOR_TIPO, TIPOS, claveTipo } from '../src/tipos.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8')

let aprobadas = 0
function test(nombre, fn) {
  fn()
  aprobadas++
  console.log(`  ✓ ${nombre}`)
}
async function testAsync(nombre, fn) {
  await fn()
  aprobadas++
  console.log(`  ✓ ${nombre}`)
}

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
    const set = (v) => hookStore.set(key, typeof v === 'function' ? v(hookStore.get(key)) : v)
    return [hookStore.get(key), set]
  }
  const useEffect = (fn) => { effects.push(fn) }
  const useRef = (init) => {
    const key = `${path}:${idx++}`
    if (!hookStore.has(key)) hookStore.set(key, { current: init })
    return hookStore.get(key)
  }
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
    const ch = (node.children || []).map((c, i) => renderArbol(c, `${nodePath}.${i}`))
    return { ...node, children: ch }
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
  return { h, Fragment, render, flushEffects, api: { useState, useEffect, useRef, useMemo, Fragment } }
}

function nodosDe(el) {
  if (!el || typeof el !== 'object') return []
  if (Array.isArray(el)) return el.flatMap(nodosDe)
  const ch = el.children || el.props?.children
  return [el].concat(nodosDe(ch))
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
    setTimeout,
    clearTimeout,
    requestAnimationFrame: mocks.requestAnimationFrame || ((fn) => setTimeout(() => fn(Date.now()), 0)),
    cancelAnimationFrame: mocks.cancelAnimationFrame || ((id) => clearTimeout(id)),
    ResizeObserver: mocks.ResizeObserver || class { observe() {} disconnect() {} },
    CustomEvent: mocks.CustomEvent || globalThis.CustomEvent || class { constructor(type, init = {}) { this.type = type; this.detail = init.detail } },
    AbortController: globalThis.AbortController || class { abort() {}; signal = {} },
    fetch: mocks.fetch || (() => Promise.reject(new Error('fetch no mockeado'))),
    document: mocks.document || { body: {}, createElement: () => ({ click() {} }) },
    window: mocks.window,
    localStorage: mocks.localStorage,
    sessionStorage: mocks.sessionStorage,
  }
  vm.runInNewContext(code, ctx, { timeout: 2000 })
  return mod.exports
}

function crearStorageMock(inicial = {}, lanzar = false) {
  const mapa = new Map(Object.entries(inicial))
  return {
    getItem(k) {
      if (lanzar) throw new Error('Storage bloqueado')
      return mapa.has(k) ? mapa.get(k) : null
    },
    setItem(k, v) {
      if (lanzar) throw new Error('Cuota excedida')
      mapa.set(k, String(v))
    },
    removeItem(k) {
      if (lanzar) throw new Error('Storage bloqueado')
      mapa.delete(k)
    },
    _mapa: mapa,
  }
}

console.log('UX Visual y Escala (M15-02 · UX-12, UX-13, UX-17, UX-27)')

// 1. Pureza de src/ux-visual.js
test('src/ux-visual.js es ESM puro sin React, JSX ni DOM obligatorio', () => {
  const src = leer('src/ux-visual.js')
  assert.doesNotMatch(src, /from\s+['"]react(?:-dom)?['"]/i)
  assert.doesNotMatch(src, /require\(['"]react/i)
  assert.doesNotMatch(src, /datos\.jsx|config\.js/i)
  assert.equal(preferenciaEntradaAnimada(), null)
  assert.equal(guardarEntradaAnimada(true), false)
})

// 2. LEYENDA_SEMANTICA y símbolos independientes del color (UX-13)
test('LEYENDA_SEMANTICA separa uso (color), estado (icono/texto), trama (sólida/discontinua) y selección (halo + contorno doble)', () => {
  assert.equal(Object.isFrozen(LEYENDA_SEMANTICA), true)
  assert.deepEqual(LEYENDA_SEMANTICA.map((g) => g.clave), ['uso', 'estado', 'trama', 'seleccion'])

  const [uso, estado, trama, seleccion] = LEYENDA_SEMANTICA
  assert.equal(uso.canal, 'color')
  assert.ok(uso.items.length >= 8 && uso.items.every((i) => /^#[0-9A-F]{6}$/i.test(i.color) && i.etiqueta))

  assert.deepEqual(estado.items.map((i) => i.etiqueta), ['Idea', 'Negociación', 'Proyecto', 'Obra', 'Operando'])
  assert.equal(new Set(estado.items.map((i) => i.simbolo)).size, 5, 'Cada etapa tiene un símbolo distinto sin color')

  assert.deepEqual(trama.items.map((i) => i.clave), ['solida', 'discontinua'])
  assert.match(trama.items[1].etiqueta, /propuesta|incertidumbre/i)
  assert.equal(trama.items[1].claseCss, 'leyenda-trama-propuesta')

  assert.match(seleccion.canal, /halo.*contorno doble/i)
  assert.match(seleccion.descripcion, /escala de grises|sin depender solo del color/i)
  assert.equal(seleccion.items[0].claseCss, 'leyenda-seleccion-halo')

  // esEstadoPropuesta identifica idea, negociación y "Por confirmar"/vacío/desconocido (propuesta: true)
  assert.equal(SEMAFORO_ESTADO_META.por_confirmar.propuesta, true)
  assert.equal(esEstadoPropuesta('idea'), true)
  assert.equal(esEstadoPropuesta('negociacion'), true)
  assert.equal(esEstadoPropuesta('Negociación'), true)
  assert.equal(esEstadoPropuesta('Por confirmar'), true)
  assert.equal(esEstadoPropuesta('por_confirmar'), true)
  assert.equal(esEstadoPropuesta(''), true)
  assert.equal(esEstadoPropuesta(null), true)
  assert.equal(esEstadoPropuesta('desconocido'), true)
  assert.equal(esEstadoPropuesta('proyecto'), false)
  assert.equal(esEstadoPropuesta('obra'), false)
  assert.equal(esEstadoPropuesta('operando'), false)
  assert.equal(estadoMetaDe('desconocido').clave, 'por_confirmar')
  assert.equal(estadoMetaDe('Por confirmar').propuesta, true)
  assert.equal(estadoMetaDe('').propuesta, true)
})

// 3. Entrada animada opcional (UX-27)
test('preferenciaEntradaAnimada, guardarEntradaAnimada y debeAnimarEntrada respetan reducido, primera vez y localStorage', () => {
  const prevLS = globalThis.localStorage
  try {
    const ls = crearStorageMock()
    globalThis.localStorage = ls

    assert.equal(preferenciaEntradaAnimada(), null)
    assert.equal(debeAnimarEntrada({ reducido: false, guardado: null }), true)
    assert.equal(debeAnimarEntrada({ reducido: true, guardado: null }), false)

    assert.equal(guardarEntradaAnimada(false), true)
    assert.equal(ls._mapa.get(CLAVE_ENTRADA_ANIMADA), 'no')
    assert.equal(preferenciaEntradaAnimada(), 'no')
    assert.equal(debeAnimarEntrada({ reducido: false, guardado: preferenciaEntradaAnimada() }), false)

    assert.equal(guardarEntradaAnimada(true), true)
    assert.equal(ls._mapa.get(CLAVE_ENTRADA_ANIMADA), 'si')
    assert.equal(preferenciaEntradaAnimada(), 'si')
    assert.equal(debeAnimarEntrada({ reducido: false, guardado: preferenciaEntradaAnimada() }), true)
    assert.equal(debeAnimarEntrada({ reducido: true, guardado: preferenciaEntradaAnimada() }), false)
    assert.equal(debeAnimarEntrada({ reducido: false, guardado: null, primeraVez: false }), false)
    assert.equal(debeAnimarEntrada({ reducido: false, guardado: 'si', primeraVez: false }), true)

    // Modo privado que lanza error -> fail-safe
    globalThis.localStorage = crearStorageMock({}, true)
    assert.equal(preferenciaEntradaAnimada(), null)
    assert.equal(guardarEntradaAnimada(true), false)
  } finally {
    globalThis.localStorage = prevLS
  }
})

// 4. Evaluación estricta de escala (UX-17) en ux-visual.js y CapaModelos3D.js
test('esNumeroFinitoNoVacio, evaluarEscalaMedicion y prepararMedicionValidada rechazan espacios en blanco y aceptan solo validadas', () => {
  assert.equal(evaluarEscalaDesdeCapa, evaluarEscalaMedicion)
  for (const noNum of [null, undefined, '', '   ', '\t\n', true, false, [], {}, NaN, Infinity, -Infinity, 'abc']) {
    assert.equal(esNumeroFinitoNoVacio(noNum), false, `Debe rechazar ${String(noNum)}`)
  }
  for (const siNum of [0, -110.954, 1.5, '0', ' 1.25 ', '-110.954']) {
    assert.equal(esNumeroFinitoNoVacio(siNum), true, `Debe aceptar ${String(siNum)}`)
  }

  const esperadoSinCalibrar = {
    calibrado: false,
    origen: 'relativa / conceptual',
    precision: 'pendiente',
    aviso: AVISO_MEDICION_PENDIENTE,
  }

  for (const invalida of [
    null,
    undefined,
    {},
    { estado: 'pendiente', activo: 'si', georreferencia_validada: true, escala_m_por_unidad: 1 },
    { estado: 'validado', activo: 'no', georreferencia_validada: true, escala_m_por_unidad: 1 },
    { estado: 'validado', activo: 'si', georreferencia_validada: true, escala_m_por_unidad: 0 },
    { estado: 'validado', activo: 'si', georreferencia_validada: true, escala_m_por_unidad: -2 },
    { estado: 'validado', activo: 'si', georreferencia_validada: true, escala_m_por_unidad: '' },
    { estado: 'validado', activo: 'si', georreferencia_validada: true, escala_m_por_unidad: '   ' },
    { estado: 'validado', activo: 'si', longitud: -110.954, latitud: 29.076, escala_m_por_unidad: 1.5 },
    { estado: 'validado', activo: 'si', origen_escala: 'Topografía', longitud: '', latitud: 29.076, escala_m_por_unidad: 1.5 },
    { estado: 'validado', activo: 'si', origen_escala: 'Topografía', longitud: '   ', latitud: '   ', escala_m_por_unidad: 1.5 },
    { estado: 'validado', activo: 'si', origen_escala: 'Topografía', longitud: -110.954, latitud: '   ', escala_m_por_unidad: 1.5 },
    { estado: 'validado', activo: 'si', origen_escala: 'Topografía', longitud: -110.954, latitud: 95, escala_m_por_unidad: 1.5 },
    { estado: 'validado', activo: 'si', georreferencia_validada: 'no', origen_escala: 'Topografía', longitud: -110.954, latitud: 29.076, escala_m_por_unidad: 1.5 },
    { estado: 'validado', activo: 'si', georreferencia_validada: 'si', longitud: '   ', latitud: 29.076, escala_m_por_unidad: 1.5 },
    { estado: 'validado', activo: 'si', georreferencia_validada: 'si', longitud: -110.954, latitud: 99, escala_m_por_unidad: 1.5 },
  ]) {
    assert.deepEqual(evaluarEscalaMedicion(invalida), esperadoSinCalibrar)
    const prep = prepararMedicionValidada(invalida)
    assert.equal(prep.habilitada, false)
    assert.equal(prep.motivo, 'Medición pendiente de calibración')
  }

  // Las filas conceptuales actuales de territorio.js siguen marcadas como pendientes de calibración
  for (const filaConceptual of filasModelos('/amalaya-board/')) {
    assert.equal(evaluarEscalaMedicion(filaConceptual).calibrado, false)
    assert.equal(prepararMedicionValidada(filaConceptual).habilitada, false)
  }

  const calGeo = evaluarEscalaMedicion({
    estado: 'validado',
    activo: 'SI',
    georreferencia_validada: 'si',
    escala_m_por_unidad: 1.5,
    origen_escala: 'Levantamiento GNSS',
    precision_m: 0.05,
  })
  assert.deepEqual(calGeo, {
    calibrado: true,
    origen: 'Levantamiento GNSS',
    precision: '±0.05 m',
    aviso: null,
  })

  const calOrigen = {
    estado: 'validado',
    activo: 'si',
    origen_escala: 'Catastro georreferenciado',
    longitud: -110.95477,
    latitud: 29.07606,
    escala_m_por_unidad: '1.25',
    precision_escala: '±0.10 m',
  }
  assert.deepEqual(evaluarEscalaMedicion(calOrigen), {
    calibrado: true,
    origen: 'Catastro georreferenciado',
    precision: '±0.10 m',
    aviso: null,
  })
  assert.deepEqual(prepararMedicionValidada(calOrigen), {
    habilitada: true,
    motivo: null,
    origen: 'Catastro georreferenciado',
    precision: '±0.10 m',
    escala_m_por_unidad: 1.25,
  })

  // validarColocacion conserva su contrato previo
  assert.equal(
    validarColocacion({
      espacio_id: 'E-TEST', modulo_id: '01', activo: 'si', estado: 'validado',
      longitud: -110.95477, latitud: 29.07606, altitud_m: 0, giro_y_deg: 0,
      escala_m_por_unidad: 1, ancla_local_x: 0, ancla_local_z: 0,
    }).escala_m_por_unidad,
    1,
  )
})

// 5. Glifos.jsx exporta SEMAFORO_ESTADO_META y GlifoEstado sin depender del color
test('Glifos.jsx exporta SEMAFORO_ESTADO_META y GlifoEstado con símbolo y texto por etapa', () => {
  const mr = crearMiniReact()
  const mod = cargarModuloJsx('src/componentes/Glifos.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../tipos.js': { NOMBRE_TIPO: {} },
    '../ux-visual.js': { SEMAFORO_ESTADO_META, estadoMetaDe },
  })
  assert.equal(mod.SEMAFORO_ESTADO_META, SEMAFORO_ESTADO_META)
  for (const [clave, esperado] of [
    ['idea', 'Idea'],
    ['negociacion', 'Negociación'],
    ['proyecto', 'Proyecto'],
    ['obra', 'Obra'],
    ['operando', 'Operando'],
  ]) {
    const tree = mr.render(mod.GlifoEstado, { estado: clave })
    const txt = textoDe(tree)
    assert.ok(txt.includes(esperado), `GlifoEstado(${clave}) debe incluir "${esperado}": ${txt}`)
    assert.ok(txt.includes(SEMAFORO_ESTADO_META[clave].simbolo), `GlifoEstado(${clave}) debe incluir símbolo`)
  }
})

// 6. Biblioteca3D.jsx muestra "Medición pendiente de calibración", conserva VISTAS_MODULO_3D y advierte en descargas
await testAsync('Biblioteca3D.jsx conserva VISTAS_MODULO_3D, muestra aviso de calibración y etiqueta descargas GLB/OBJ', async () => {
  const mr = crearMiniReact()
  const manifest = {
    version: 1,
    modulos: [
      { id: '01', nombre: 'Foro Amalaya', nota: 'Nota 01', glb: 'modulos/01/modelo.glb', obj: 'modulos/01/modelo.obj', mtl: 'modulos/01/modelo.mtl', lamina: 'modulos/01/lamina.png' },
      {
        id: '02', nombre: 'Módulo Calibrado', nota: 'Nota 02', glb: 'modulos/02/modelo.glb', obj: 'modulos/02/modelo.obj', mtl: 'modulos/02/modelo.mtl', lamina: 'modulos/02/lamina.png',
        estado: 'validado', activo: 'si', georreferencia_validada: true, escala_m_por_unidad: 1, origen_escala: 'GNSS campo', precision_m: 0.05,
      },
    ],
  }
  const mod = cargarModuloJsx('src/componentes/Biblioteca3D.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../config.js': { BASE: '/amalaya-board/' },
    '../modelos3d.js': { urlActivo: (b, p) => `${b}activos3d/${p}` },
    '../ux-visual.js': { evaluarEscalaMedicion },
    fetch: async () => ({ ok: true, json: async () => manifest }),
  })
  assert.deepEqual([...mod.VISTAS_MODULO_3D.map((v) => v.etiqueta)], ['Isométrico', 'Fachadas A–D', 'Azoteas'])
  assert.deepEqual([...mod.VISTAS_MODULO_3D.map((v) => v.id)], ['isometrico', 'fachadas', 'azoteas'])

  const Biblioteca3D = mod.default
  mr.render(Biblioteca3D, {})
  mr.flushEffects()
  await new Promise((r) => setTimeout(r, 0))

  let tree = mr.render(Biblioteca3D, {})
  let nodos = nodosDe(tree)
  const aviso = nodos.find((n) => n.props?.['data-ux'] === 'escala-medicion')
  assert.ok(aviso, 'Debe existir aviso de calibración junto al módulo')
  const txtAviso = textoDe(aviso)
  assert.ok(txtAviso.includes('Medición pendiente de calibración'))
  assert.ok(txtAviso.includes('relativa / conceptual'))
  assert.ok(txtAviso.includes('pendiente'))

  const btnGlb = nodos.find((n) => n.type === 'a' && textoDe(n) === 'Descargar GLB')
  const btnObj = nodos.find((n) => n.type === 'a' && textoDe(n) === 'OBJ')
  assert.ok(btnGlb && btnObj)
  assert.ok(String(btnGlb.props.title).includes('Medición pendiente de calibración'))
  assert.ok(String(btnObj.props.title).includes('Medición pendiente de calibración'))
  assert.equal(btnGlb.props['data-escala-estado'], 'pendiente')
  assert.equal(btnObj.props['data-escala-estado'], 'pendiente')

  // Con módulo calibrado cambia el estado sin inventar medidas falsas
  nodos.find((n) => n.type === 'select').props.onChange({ target: { value: '02' } })
  tree = mr.render(Biblioteca3D, {})
  nodos = nodosDe(tree)
  const avisoCal = textoDe(nodos.find((n) => n.props?.['data-ux'] === 'escala-medicion'))
  assert.ok(avisoCal.includes('Escala validada'))
  assert.ok(avisoCal.includes('GNSS campo'))
  assert.equal(nodos.find((n) => n.type === 'a' && textoDe(n) === 'Descargar GLB').props['data-escala-estado'], 'calibrado')
})

// 7. CSS, Encabezado, AyudaPantalla, Ayuda y Mapa3D (contratos UX-12, UX-13, UX-27)
test('index.css, Encabezado, AyudaPantalla, Ayuda y Mapa3D cumplen contratos UX y compilan JSX limpio', () => {
  const css = leer('src/index.css')
  for (const cls of ['.cifra', '.accion-principal-grupo', '.etiqueta-legible', '.leyenda-trama-propuesta', '.leyenda-seleccion-halo', '.pin3d-propuesta', '.pin3d-seleccionado']) {
    assert.ok(css.includes(cls), `src/index.css debe definir ${cls}`)
  }
  assert.match(css, /\.cifra[\s\S]*font-variant-numeric:\s*tabular-nums/)

  // Especificidad .portal-map-active .mapa3d sobre brand-mapa.css y contraste WCAG >= 4.5 del botón activo Leyenda
  const bloqueProp = css.match(/\.portal-map-active\s+\.mapa3d\s+\.pin3d\.pin3d-propuesta,\s*\.portal-map-active\s+\.mapa3d\.tema-lamina\s+\.pin3d\.pin3d-propuesta\s*\{([^}]+)\}/)?.[1] || ''
  assert.match(bloqueProp, /border:\s*2px\s+dashed\s+#2C2925\s*!important/)
  assert.match(bloqueProp, /color:\s*#2C2925\s*!important/)
  assert.match(bloqueProp, /repeating-linear-gradient\(\s*135deg,\s*rgba\(44,\s*41,\s*37,\s*0\.08\)\s+0\s+4px,\s*transparent\s+4px\s+8px\s*\)\s*!important/)

  const bloqueSel = css.match(/\.portal-map-active\s+\.mapa3d\s+\.pin3d\.pin3d-seleccionado,\s*\.portal-map-active\s+\.mapa3d\.tema-lamina\s+\.pin3d\.pin3d-seleccionado\s*\{([^}]+)\}/)?.[1] || ''
  assert.match(bloqueSel, /box-shadow:\s*0\s+0\s+0\s+2px\s+#FFFDF8,\s*0\s+0\s+0\s+5px\s+#1F1F1F\s*!important/)
  assert.match(bloqueSel, /outline:\s*2px\s+solid\s+#1F1F1F\s*!important/)
  assert.match(bloqueSel, /border-color:\s*#1F1F1F\s*!important/)
  const matchCtrlOn = css.match(/\.portal-map-active\s+\.mapa3d\s+\.ctrl-mapa\.ctrl-on\.ctrl-leyenda[\s\S]*?\{([^}]+)\}/)
  assert.ok(matchCtrlOn, 'src/index.css debe definir override WCAG para botón activo de Leyenda')
  const bloqueCtrlOn = matchCtrlOn[1]
  const bgCtrl = bloqueCtrlOn.match(/background:\s*(#[0-9A-Fa-f]{6})/)?.[1]
  const fgCtrl = bloqueCtrlOn.match(/color:\s*(#[0-9A-Fa-f]{6})/)?.[1]
  assert.ok(bgCtrl && fgCtrl, 'Override de .ctrl-mapa.ctrl-on debe declarar hex explícitos de background y color')
  assert.notEqual(bgCtrl.toUpperCase(), '#C85025', 'Botón activo Leyenda no debe usar #C85025 con #FDFAF6 (<4.5:1)')
  const lum = (hex) => {
    const n = hex.replace('#', '')
    const [r, g, b] = [0, 2, 4].map((i) => {
      const c = parseInt(n.slice(i, i + 2), 16) / 255
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [l1, l2] = [lum(fgCtrl), lum(bgCtrl)].sort((a, b) => b - a)
  const contrasteLeyenda = (l1 + 0.05) / (l2 + 0.05)
  assert.ok(contrasteLeyenda >= 4.5, `Contraste botón activo Leyenda debe ser >= 4.5:1, obtenido ${contrasteLeyenda.toFixed(2)}:1`)

  const mr = crearMiniReact()
  const encMod = cargarModuloJsx('src/componentes/Encabezado.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    'react-dom': { createPortal: (n) => n },
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: { nombre: 'Ana', rol: 'editor' },
        modo: 'vivo',
        sincronizando: false,
        ultimaSync: '2026-12-13T12:00:00Z',
        errorSync: '',
        copiaTs: null,
        actualizar() {},
        salir() {},
        guardados: {},
        reintentarTodo() {},
      }),
    },
    '../formato.js': { fechaHora: () => 'hoy' },
    '../roles.js': { NOMBRE_ROL: { editor: 'Editor' } },
    '../editor-portal.js': { puedeRedactarPortal: () => false },
    './Usuarios.jsx': () => null,
    './EditorPortal.jsx': () => null,
    './MarcaAmalaya.jsx': () => mr.h('span', {}, 'Amalaya'),
    '../usarDialogo.js': { usarDialogo: () => ({ current: null }) },
  })
  const encTree = mr.render(encMod.default, { onAbrirBuscador() {}, children: mr.h('button', {}, 'Recorrido 3D') })
  const encNodos = nodosDe(encTree)
  assert.ok(encNodos.some((n) => String(n.props?.className || '').includes('accion-principal-grupo')))
  assert.ok(encNodos.some((n) => String(n.props?.className || '').includes('etiqueta-legible')))
  assert.ok(encNodos.some((n) => String(n.props?.className || '').includes('cifra')))

  const ayudaPantMod = cargarModuloJsx('src/componentes/AyudaPantalla.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    'react-dom': { createPortal: (n) => n },
    '../usarDialogo.js': { usarDialogo: () => ({ current: null }) },
    '../config.js': { BASE: '/amalaya-board/' },
    '../portal-contenido-cliente.js': { usarContenidoPortal: () => ({ contenido: {} }) },
  })
  assert.ok(Array.isArray(ayudaPantMod.AYUDA_PANTALLA.mapa.ejemplos) && ayudaPantMod.AYUDA_PANTALLA.mapa.ejemplos.length >= 3)
  for (const ej of ayudaPantMod.AYUDA_PANTALLA.mapa.ejemplos) {
    const palabras = ej.trim().split(/\s+/).length
    assert.ok(palabras >= 2 && palabras <= 5, `Ejemplo breve debe tener 2–5 palabras: "${ej}"`)
  }
  let treeAyuda = mr.render(ayudaPantMod.default, { seccion: 'mapa' })
  nodosDe(treeAyuda).find((n) => n.type === 'button').props.onClick()
  treeAyuda = mr.render(ayudaPantMod.default, { seccion: 'mapa' })
  const txtAyudaPant = textoDe(treeAyuda)
  assert.ok(txtAyudaPant.includes('Girar maqueta 3D'))
  assert.ok(txtAyudaPant.includes('Entrada 3D animada'))
  assert.ok(txtAyudaPant.includes('Bato'))

  const ayudaMod = cargarModuloJsx('src/componentes/Ayuda.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../datos.jsx': { usarDatos: () => ({ sesion: { nombre: 'Ana', rol: 'editor' } }) },
    './LineaAmalaya.jsx': () => null,
    '../config.js': { BASE: '/amalaya-board/' },
    './AyudaPantalla.jsx': { Bato: () => null },
  })
  const txtAyuda = textoDe(mr.render(ayudaMod.default, {}))
  assert.ok(txtAyuda.includes('Girar maqueta 3D'))
  assert.ok(txtAyuda.includes('Entrada 3D animada'))
  assert.ok(txtAyuda.includes('Bato'))

  const mapaSrc = leer('src/componentes/Mapa3D.jsx')
  for (const token of [
    'LEYENDA_SEMANTICA',
    'esEstadoPropuesta',
    'debeAnimarEntrada',
    'preferenciaEntradaAnimada',
    'guardarEntradaAnimada',
    'Entrada 3D animada',
    'Leyenda',
    'Reabrir guía',
    'GUIA_LLAVE',
    'fueGuiaVistaMemoria',
    'marcarGuiaVistaMemoria',
    'omitirGuardadoCamaraRef',
    'Escala de referencia cartográfica · medición CAD/KML pendiente de calibración',
    'amalaya:aplicar-vista-personal',
    'aplicarPresetMapa',
  ]) {
    assert.ok(mapaSrc.includes(token), `Mapa3D.jsx debe integrar ${token}`)
  }
  assert.equal(PRESETS_MAPA_3D.some((p) => p.id === 'proyecto'), true)
  assert.equal(aplicarPresetMapa('comparar').capas.ciudad, true)
  assert.equal(Object.keys(CAPAS_MAPA_DEF).length, 13)
})

// 7b. Memoria de guía (ux-visual) y comportamiento runtime en Mapa3D.jsx (Moderados #6, #8, #9, #10)
test('ux-visual memoria de guía y Mapa3D.jsx cumplen Moderados #6, #8, #9 y #10 en ejecución', () => {
  assert.equal(fueGuiaVistaMemoria(), false)
  assert.equal(marcarGuiaVistaMemoria(), true)
  assert.equal(fueGuiaVistaMemoria(), true)

  const espaciosPrueba = [
    { id: 'E-PC', nombre: 'Lote por confirmar', tipo: 'mixto', estado_desarrollo: 'Por confirmar', pos_x: 20, pos_y: 20, ancho: 10, alto: 10 },
    { id: 'E-VAC', nombre: 'Lote sin estado', tipo: 'comercial', estado_desarrollo: '', pos_x: 40, pos_y: 20, ancho: 10, alto: 10 },
    { id: 'E-OBR', nombre: 'Foro en obra', tipo: 'venue', estado_desarrollo: 'obra', pos_x: 60, pos_y: 20, ancho: 10, alto: 10 },
  ]

  const lsBloqueado = crearStorageMock({}, true)
  const ssMock = crearStorageMock({ amalaya_entrada: '1' }, false)
  const prevLS = globalThis.localStorage
  const prevSS = globalThis.sessionStorage
  globalThis.localStorage = lsBloqueado
  globalThis.sessionStorage = ssMock

  try {
    guardarCamara({ center: [-110.955, 29.075], zoom: 16.5, pitch: 52, bearing: -18 })
    const camInicial = leerCamaraGuardada()
    assert.deepEqual(camInicial.center, [-110.955, 29.075])

    let memoriaGuia = false
    const uxVisualLocal = {
      LEYENDA_SEMANTICA,
      esEstadoPropuesta,
      estadoMetaDe,
      preferenciaEntradaAnimada: () => null,
      guardarEntradaAnimada: () => false,
      debeAnimarEntrada: () => false,
      fueGuiaVistaMemoria: () => memoriaGuia,
      marcarGuiaVistaMemoria: () => { memoriaGuia = true; return true },
    }

    const instanciasMapa = []
    const crearElementoDom = (tag) => {
      const clases = new Set()
      const el = {
        tagName: String(tag || 'div').toUpperCase(),
        get className() { return [...clases].join(' ') },
        set className(v) {
          clases.clear()
          for (const c of String(v || '').split(/\s+/).filter(Boolean)) clases.add(c)
        },
        dataset: {},
        style: { setProperty() {} },
        innerHTML: '',
        offsetWidth: 120,
        offsetHeight: 30,
        clientWidth: 1200,
        clientHeight: 800,
        classList: {
          add(c) { clases.add(c) },
          remove(c) { clases.delete(c) },
          contains(c) { return clases.has(c) },
          toggle(c, f) { const on = f === undefined ? !clases.has(c) : Boolean(f); on ? clases.add(c) : clases.delete(c); return on },
        },
        setAttribute() {},
        addEventListener() {},
        removeEventListener() {},
        click() {},
        getContext() { return {} },
      }
      return el
    }
    const makeEl = (tag) => crearElementoDom(tag)

    class MapMock {
      constructor() {
        this._listeners = new Map()
        this._sources = new Map()
        this._layers = new Map()
        this._center = { lng: -110.955, lat: 29.075 }
        this._zoom = 16.5
        this._pitch = 52
        this._bearing = -18
        this._moving = false
        this._canvas = makeEl('canvas')
        this._container = { clientWidth: 1200, clientHeight: 800 }
        instanciasMapa.push(this)
      }
      on(ev, fn) { (this._listeners.get(ev) || this._listeners.set(ev, []).get(ev)).push(fn) }
      off(ev, fn) { this._listeners.set(ev, (this._listeners.get(ev) || []).filter((f) => f !== fn)) }
      once(ev, fn) { const w = (...a) => { this.off(ev, w); fn(...a) }; this.on(ev, w) }
      emit(ev, payload) { for (const fn of [...(this._listeners.get(ev) || [])]) fn(payload) }
      isStyleLoaded() { return true }
      getStyle() { return { layers: [], sources: {} } }
      addControl() {}
      addSource(id, spec) { this._sources.set(id, { ...spec, setData(d) { this.data = d }, setCoordinates() {} }) }
      getSource(id) { return this._sources.get(id) }
      addLayer(spec) { this._layers.set(spec.id, { ...spec, layout: { ...(spec.layout || {}) }, paint: { ...(spec.paint || {}) } }) }
      getLayer(id) { return this._layers.get(id) }
      setLayoutProperty(id, k, v) { const l = this._layers.get(id); if (l) l.layout[k] = v }
      setPaintProperty(id, k, v) { const l = this._layers.get(id); if (l) l.paint[k] = v }
      setFilter(id, f) { const l = this._layers.get(id); if (l) l.filter = f }
      setLight() {}
      setSky() {}
      setTerrain() {}
      getCanvas() { return this._canvas }
      getContainer() { return this._container }
      getCenter() { return this._center }
      getZoom() { return this._zoom }
      getPitch() { return this._pitch }
      getBearing() { return this._bearing }
      project() { return { x: 100, y: 100 } }
      cameraForBounds() { return { center: [-110.955, 29.075], zoom: 16.5 } }
      fitBounds() {}
      jumpTo(opts = {}) {
        if (opts.center) this._center = { lng: opts.center[0], lat: opts.center[1] }
        if (opts.zoom !== undefined) this._zoom = opts.zoom
        if (opts.pitch !== undefined) this._pitch = opts.pitch
        if (opts.bearing !== undefined) this._bearing = opts.bearing
      }
      easeTo(opts = {}) {
        if (opts.center) this._center = { lng: opts.center[0], lat: opts.center[1] }
        if (opts.zoom !== undefined) this._zoom = opts.zoom
        if (opts.pitch !== undefined) this._pitch = opts.pitch
        if (opts.bearing !== undefined) this._bearing = opts.bearing
      }
      flyTo(opts = {}) { this.easeTo(opts) }
      isMoving() { return this._moving }
      stop() {}
      resize() {}
      remove() {}
      queryRenderedFeatures() { return [] }
    }

    const marcadoresCreados = []
    class MarkerMock {
      constructor({ element }) { this._el = element; this._ll = { lng: 0, lat: 0 }; marcadoresCreados.push(this) }
      setLngLat(ll) { this._ll = Array.isArray(ll) ? { lng: ll[0], lat: ll[1] } : ll; return this }
      getLngLat() { return this._ll }
      addTo() { return this }
      getElement() { return this._el }
      on() {}
      remove() {}
    }

    const winListeners = new Map()
    const windowMock = {
      devicePixelRatio: 1,
      matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
      addEventListener: (t, fn) => { (winListeners.get(t) || winListeners.set(t, []).get(t)).push(fn) },
      removeEventListener: (t, fn) => { winListeners.set(t, (winListeners.get(t) || []).filter((f) => f !== fn)) },
      dispatchEvent: (ev) => { for (const fn of [...(winListeners.get(ev.type) || [])]) fn(ev); return true },
      visualViewport: { addEventListener() {}, removeEventListener() {} },
      location: { reload() {} },
    }
    const docMock = { body: {}, createElement: makeEl }

    const montarMapa = (propsIniciales = {}) => {
      const mr = crearMiniReact()
      const mod = cargarModuloJsx('src/componentes/Mapa3D.jsx', {
        __h: mr.h,
        __Frag: mr.Fragment,
        react: mr.api,
        '../mapa-conjunto-pac.js': conjuntoPac,
        '../encuadres-cuadras.js': encuadresCuadras,
        '../red-recorrido.js': { cargarRed: async () => ({ rutas: [] }) },
        'maplibre-gl': {
          Map: MapMock,
          Marker: MarkerMock,
          AttributionControl: class {},
          MercatorCoordinate: { fromLngLat: () => ({ x: 0, y: 0, z: 0, meterInMercatorCoordinateUnits: () => 1e-6 }) },
        },
        '../ux-p1.js': { PRESETS_MAPA_3D, CAPAS_MAPA_DEF, aplicarPresetMapa, leerCamaraGuardada, guardarCamara },
        '../ux-visual.js': uxVisualLocal,
        '../datos.jsx': { usarDatos: () => ({ datos: { Config: [], Factores: [] }, sesion: { rol: 'editor' }, modo: 'vivo', editarFila() {}, crearFila: async () => ({}) }) },
        '../roles.js': { puedeEditarRol: () => true },
        '../config.js': { BASE: '/amalaya-board/' },
        './Rutas.jsx': { leerRuta: () => ({ puntos: [], grosor: 1, opacidad: 1 }) },
        './Glifos.jsx': { NOMBRE_TIPO: {}, GlifoEstado: () => null },
        '../avance.js': { rayitasHtml, nivelAvance, ETAPAS_DESARROLLO },
        '../tipos.js': { COLOR_TIPO, TIPOS, claveTipo },
        '../calc.js': { m2Construidos: () => ({ m2c: 0 }) },
        '../mapa-recuperacion.js': { recuperarCartografia: () => ({ ready() {}, dispose() {} }) },
        '../../public/levantamiento/ground-reference.json': { bounds: [-110.96, 29.07, -110.95, 29.08], image: 'x.jpg', imageSha256: '0123456789abcdef' },
        '../levantamiento-mapa.js': { montarLevantamiento: () => () => {} },
        '../territorio.js': {
          ZONAS: {}, MODULOS: [], zonasDeEspacio: () => [], centroDeZonas: () => [-110.955, 29.075], filasModelos: () => [],
          CONTORNO_PAC: { anillo: [[-110.96, 29.07], [-110.95, 29.07], [-110.95, 29.08], [-110.96, 29.08], [-110.96, 29.07]] },
          CONTORNO_ZONA_NUCLEO: { anillo: [[-110.96, 29.07], [-110.95, 29.07], [-110.95, 29.08], [-110.96, 29.08], [-110.96, 29.07]] },
          bboxDeAnillo: () => [[-110.96, 29.07], [-110.95, 29.08]],
          clasificarCuadraEnPac: () => null,
        },
        '../cuadras-pac.js': { TOTALES_PAC: { enPac: 0, totalEdificios: 0, enNucleo: 0, enPacFueraNucleo: 0, fueraPac: 0 } },
        '../calco2d-model.js': { pixelToGeo: () => [0, 0] },
        '../chinche-contexto.js': { registrarContextoChinche() {}, describirToqueMapa: () => '' },
        './SitiosPAC.jsx': () => null,
        '../controles-mapa.js': { useControlesMapa: () => null },
        window: windowMock,
        document: docMock,
        localStorage: lsBloqueado,
        sessionStorage: ssMock,
      })
      const Mapa3D = mod.default
      const props = { espacios: espaciosPrueba, rutas: [], paradas: [], ...propsIniciales }
      const asignarRefs = (t) => {
        for (const n of nodosDe(t)) {
          if (n.props?.ref && typeof n.props.ref === 'object' && !n.props.ref.current) {
            n.props.ref.current = makeEl(n.type)
          }
        }
      }
      let tree = mr.render(Mapa3D, props)
      asignarRefs(tree)
      mr.flushEffects()
      const m = instanciasMapa[instanciasMapa.length - 1]
      m.emit('load')
      tree = mr.render(Mapa3D, props)
      asignarRefs(tree)
      mr.flushEffects()
      tree = mr.render(Mapa3D, props)
      return { mr, Mapa3D, tree, m, rerender: (extra = {}) => { const next = mr.render(Mapa3D, { ...props, ...extra }); asignarRefs(next); mr.flushEffects(); return mr.render(Mapa3D, { ...props, ...extra }) } }
    }

    // Montaje 1 con localStorage bloqueado: guía se abre una vez y marca memoria
    const ses1 = montarMapa()
    assert.equal(ses1.m.getSource('satelite').maxzoom, 19, 'Ampliar la ortofoto del PAC en los acercamientos')
    assert.equal(ses1.m.getLayer('satelite').maxzoom, undefined, 'La capa permanece visible a cualquier zoom')
    assert.equal(ses1.m.getBearing(), 0, 'Una sesión anterior al PAC completo estrena la vista de conjunto')
    for (const id of ['pac-edificios', 'pac-sitios', 'expansion-pac-3d']) {
      assert.equal(ses1.m.getLayer(id).layout.visibility, 'visible', id + ' visible desde la entrada')
    }
    assert.ok(nodosDe(ses1.tree).some((n) => n.props?.['aria-label'] === 'Guía del mapa'), 'Primera visita muestra guía')
    assert.equal(memoriaGuia, true, 'Marca fueGuiaVistaMemoria al abrir guía con localStorage bloqueado')

    // Saltar guía
    nodosDe(ses1.tree).find((n) => n.type === 'button' && textoDe(n) === 'Saltar guía').props.onClick()
    let tree1 = ses1.rerender()
    assert.equal(nodosDe(tree1).some((n) => n.props?.['aria-label'] === 'Guía del mapa'), false)

    // Moderado #9: features y pines marcan "Por confirmar" y "" como propuesta: true
    const featuresEsp = ses1.m.getSource('espacios').data.features
    assert.equal(featuresEsp.find((f) => f.properties.id === 'E-PC').properties.propuesta, true)
    assert.equal(featuresEsp.find((f) => f.properties.id === 'E-PC').properties.estado_norm, 'por_confirmar')
    assert.equal(featuresEsp.find((f) => f.properties.id === 'E-VAC').properties.propuesta, true)
    assert.equal(featuresEsp.find((f) => f.properties.id === 'E-VAC').properties.estado_norm, 'por_confirmar')
    assert.equal(featuresEsp.find((f) => f.properties.id === 'E-OBR').properties.propuesta, false)
    assert.equal(featuresEsp.find((f) => f.properties.id === 'E-OBR').properties.estado_norm, 'obra')

    const filtroPropLayer = JSON.parse(JSON.stringify(ses1.m.getLayer('espacios-borde-propuesta').filter))
    assert.deepEqual(filtroPropLayer, ['!', ['in', ['get', 'estado_norm'], ['literal', ['proyecto', 'obra', 'operando']]]])

    const pinPC = marcadoresCreados.find((mk) => mk.getElement().dataset.espacioId === 'E-PC').getElement()
    const pinVAC = marcadoresCreados.find((mk) => mk.getElement().dataset.espacioId === 'E-VAC').getElement()
    const pinOBR = marcadoresCreados.find((mk) => mk.getElement().dataset.espacioId === 'E-OBR').getElement()
    assert.ok(pinPC.className.includes('pin3d-propuesta'))
    assert.ok(pinVAC.className.includes('pin3d-propuesta'))
    assert.equal(pinOBR.className.includes('pin3d-propuesta'), false)

    // Moderado #8: Cartela conserva ancho x fondo y muestra aviso explícito de calibración pendiente
    nodosDe(tree1).find((n) => n.type === 'button' && n.props?.className?.includes('cartela-cab')).props.onClick()
    tree1 = ses1.rerender()
    const txtCartela = textoDe(nodosDe(tree1).find((n) => String(n.props?.className || '').includes('cartela-mapa')))
    assert.match(txtCartela, /\d+\s*×\s*\d+\s*m/)
    assert.ok(txtCartela.includes('Escala de referencia cartográfica · medición CAD/KML pendiente de calibración'))

    // Moderado #4 y #6: solo vista personal con espacioId / enfocado omiten guardado; cambiar preset sin espacioId permite guardar moveend manual
    assert.equal(ses1.m.getLayer('espacios-borde').layout.visibility, 'visible')
    windowMock.dispatchEvent({ type: 'amalaya:aplicar-vista-personal', detail: { preset: 'ciudad' } })
    tree1 = ses1.rerender()
    assert.equal(ses1.m.getLayer('espacios-borde').layout.visibility, 'none', 'Preset ciudad sin espacioId sí aplica sus capas')
    assert.equal(ses1.m.getLayer('pac-sitios').layout.visibility, 'none', 'Ciudad respeta el filtro de recorrido')
    assert.equal(ses1.m.getLayer('pac-edificios').layout.visibility, 'none', 'Ciudad respeta el filtro de modelos')
    ses1.m._center = { lng: -110.957, lat: 29.076 }
    ses1.m._zoom = 17.8
    ses1.m.emit('moveend')
    assert.deepEqual(leerCamaraGuardada().center, [-110.957, 29.076], 'Preset sin espacioId permite guardar moveend manual posterior')
    assert.equal(leerCamaraGuardada().zoom, 17.8)

    windowMock.dispatchEvent({ type: 'amalaya:aplicar-vista-personal', detail: { preset: 'proyecto', espacioId: null } })
    tree1 = ses1.rerender()
    assert.equal(ses1.m.getLayer('espacios-borde').layout.visibility, 'visible', 'Preset proyecto con espacioId: null sí restaura capas')
    ses1.m._center = { lng: -110.955, lat: 29.075 }
    ses1.m._zoom = 16.5
    ses1.m.emit('moveend')
    assert.deepEqual(leerCamaraGuardada().center, [-110.955, 29.075], 'Vista personal con espacioId: null no bloquea guardado manual')

    windowMock.dispatchEvent({ type: 'amalaya:aplicar-vista-personal', detail: { preset: 'presentacion', espacioId: 'E-PC' } })
    ses1.m._center = { lng: -110.96, lat: 29.08 }
    ses1.m._zoom = 18.2
    ses1.m.emit('moveend')
    assert.deepEqual(leerCamaraGuardada().center, [-110.955, 29.075], 'Vista personal con espacioId no pisa cámara normal en sessionStorage')

    ses1.rerender({ enfocado: 'E-PC' })
    ses1.m._center = { lng: -110.961, lat: 29.081 }
    ses1.m.emit('moveend')
    assert.deepEqual(leerCamaraGuardada().center, [-110.955, 29.075], 'Enfoque programático no pisa cámara normal en sessionStorage')

    // Movimiento manual posterior sí guarda cámara normal
    ses1.m._center = { lng: -110.952, lat: 29.074 }
    ses1.m._zoom = 17.1
    ses1.m.emit('moveend')
    assert.deepEqual(leerCamaraGuardada().center, [-110.952, 29.074])

    // Montaje 2 (remonte con localStorage aún bloqueado): guía NO vuelve a abrirse sola, pero "Reabrir guía" sí la abre
    const ses2 = montarMapa()
    assert.equal(ses2.m.getZoom(), 17.1, 'Al volver de sección se conserva una cámara manual posterior')
    assert.equal(nodosDe(ses2.tree).some((n) => n.props?.['aria-label'] === 'Guía del mapa'), false, 'Al remontar sin localStorage no se reabre sola')
    nodosDe(ses2.tree).find((n) => n.type === 'button' && textoDe(n).includes('Capas')).props.onClick()
    let tree2 = ses2.rerender()
    nodosDe(tree2).find((n) => n.type === 'button' && textoDe(n).includes('Reabrir guía')).props.onClick()
    tree2 = ses2.rerender()
    assert.ok(nodosDe(tree2).some((n) => n.props?.['aria-label'] === 'Guía del mapa'), '"Reabrir guía" abre manualmente sin depender de localStorage')
    windowMock.location = { search: '?seccion=mapa&pac=todo' }
    const ses3 = montarMapa()
    assert.equal(ses3.m.getBearing(), 0)
    assert.notEqual(ses3.m.getZoom(), 17.1, 'El enlace a todo el PAC ignora el zoom previo')
  } finally {
    globalThis.localStorage = prevLS
    globalThis.sessionStorage = prevSS
  }
})

// 8. Careta estricta + compilación JSX con esbuild de todos los archivos exclusivos
test('Todos los archivos exclusivos cumplen careta estricta y compilan JSX limpio con esbuild', () => {
  const jsxArchivos = [
    'src/componentes/Encabezado.jsx',
    'src/componentes/Glifos.jsx',
    'src/componentes/Biblioteca3D.jsx',
    'src/componentes/AyudaPantalla.jsx',
    'src/componentes/Ayuda.jsx',
    'src/componentes/Mapa3D.jsx',
  ]
  const todosArchivos = [
    'src/ux-visual.js',
    'src/CapaModelos3D.js',
    'src/index.css',
    'scripts/pruebas-ux-visual-escala.mjs',
    ...jsxArchivos,
  ]
  const hash16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
  const digestsProhibidos = new Set([
    'd5358ec522f20c55', '957e984230c0adf1', 'b1b716da14a18f61', '45614290270f9909',
    '47f6c8c4b34d11e5', 'ac1964eb089654e0', '9ecd60ff3bca4fec', 'cfc9f9d59644d2c7',
    '3921a7d7066d4666', 'cfe0815a32292cc3', '1507e991ed63ae16', 'ccd3fbe81fa3a5a0',
    'f2b813e6b9df9b38', 'ba9ccef5409ef277', 'e9db363b9bbfbc97', 'f6166b45feca480d',
    '8284b92531032782', '74ccf63e6510aade',
  ])

  for (const rel of todosArchivos) {
    const lower = leer(rel).toLowerCase()
    const nums = lower.replace(/(?<=\d),(?=\d)/g, '').match(/\d{4,}/g) || []
    const tokens = lower.match(/[a-z0-9_]+/g) || []
    const words = lower.match(/[a-z]+/g) || []
    const bigrams = words.slice(0, -1).map((w, i) => `${w} ${words[i + 1]}`)
    const urls = (lower.match(/[a-z0-9.-]+\.[a-z]{2,}\/[a-z0-9_/-]+/g) || [])
      .map((u) => u.split('/').slice(0, 2).join('/'))
    for (const c of [...nums, ...tokens, ...bigrams, ...urls]) {
      assert.equal(digestsProhibidos.has(hash16(c)), false, `${rel} no debe exponer dato privado (${hash16(c)})`)
    }
  }

  for (const rel of jsxArchivos) {
    const out = transformSync(leer(rel), {
      loader: 'jsx',
      jsx: 'automatic',
      format: 'esm',
      sourcefile: rel,
    })
    assert.ok(out.code.length > 0, `${rel} debe compilar limpio`)
  }
})

console.log(`\nUX Visual y Escala: ${aprobadas} bloque(s) de prueba verificados correctamente.`)
