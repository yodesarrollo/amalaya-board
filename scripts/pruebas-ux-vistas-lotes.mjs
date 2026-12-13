#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { transformSync } from 'esbuild'

import * as uxVistas from '../src/ux-vistas.js'
import { filtrarTareasMoac, contarAlertasMoac, semaforo, accionesSinObjetivo, peticionesDe, avanceObjetivo } from '../src/moac.js'
import { CLAVE_BORRADOR_PILOTO_60, FASES_PILOTO_60_DIAS, NODOS_CANDIDATOS_PILOTO, generarActaArranquePiloto } from '../src/piloto-nodo.js'

const {
  MAX_VISTAS_PERSONALES,
  MAX_FAVORITOS,
  MAX_LOTE_TAREAS,
  clavePreferenciasMapa,
  cargarPreferenciasMapa,
  guardarPreferenciasMapa,
  alternarFavoritoEspacio,
  guardarVistaPersonal,
  eliminarVistaPersonal,
  resumirLoteTareas,
} = uxVistas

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
  const api = { useState, useEffect, useRef, useCallback, useMemo, Fragment }
  return { h, Fragment, render, flushEffects, api }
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
    Intl: globalThis.Intl,
    setTimeout,
    clearTimeout,
    setInterval: mocks.setInterval || (() => 0),
    clearInterval: mocks.clearInterval || (() => {}),
    localStorage: mocks.localStorage ?? globalThis.localStorage,
    window: mocks.window,
    document: mocks.document || { createElement: () => ({ click() {} }), getElementById: () => null, querySelector: () => null },
    CustomEvent: mocks.CustomEvent || globalThis.CustomEvent,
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

console.log('UX-28 (M15-03) — favoritos, vistas personales locales y lotes acotados')

// 1. Pureza y constantes de src/ux-vistas.js
test('src/ux-vistas.js es ESM puro y exporta los topes exactos', () => {
  const src = leer('src/ux-vistas.js')
  assert.doesNotMatch(src, /from\s+['"]react(?:-dom)?['"]/i)
  assert.doesNotMatch(src, /require\(['"]react/i)
  assert.doesNotMatch(src, /datos\.jsx|config\.js/i)
  assert.equal(MAX_VISTAS_PERSONALES, 12)
  assert.equal(MAX_FAVORITOS, 24)
  assert.equal(MAX_LOTE_TAREAS, 25)
})

// 2. Claves aisladas por rol + usuario.id estable, rechazo de sin-id/inversionista/demo/tokens y allow-list estricta
test('clavePreferenciasMapa, cargarPreferenciasMapa y guardarPreferenciasMapa aíslan por usuario.id, omiten sin-id/demo/inversionista y filtran campos privados', () => {
  const credKeyA = ['codigo', 'acceso'].join('_')
  const credKeyB = ['liga', 'token'].join('_')

  const claveU1 = clavePreferenciasMapa({ id: 'U-001', rol: 'editor', nombre: 'Ana García', codigo: 'NO_GUARDAR' })
  const claveU2 = clavePreferenciasMapa({ id: 'U-002', rol: 'editor', nombre: 'Ana García', codigo: 'NO_GUARDAR_2' })
  assert.equal(claveU1, 'amalaya_vistas_v1:editor:u-001')
  assert.equal(claveU2, 'amalaya_vistas_v1:editor:u-002')
  assert.notEqual(claveU1, claveU2, 'Mismo nombre/rol con distinto id nunca debe compartir clave')
  assert.equal(clavePreferenciasMapa({ id: 'U-003', rol: 'visor', nombre: 'Carlos' }), 'amalaya_vistas_v1:visor:u-003')
  assert.equal(clavePreferenciasMapa({ id: '  U-004  ', rol: 'admin', nombre: 'Dirección' }), 'amalaya_vistas_v1:admin:u-004')

  // Rechaza ausencia de usuario.id, inversionista, demo, público, id igual a rol, null y posibles tokens/credenciales
  for (const invalido of [
    null,
    undefined,
    '',
    'inversionista',
    'inversionista:socio',
    { id: 'U-009', rol: 'inversionista', nombre: 'Socio' },
    'demo',
    { id: 'U-010', rol: 'demo', nombre: 'Demostración' },
    'publico',
    'public',
    { id: 'U-011', rol: 'publico' },
    { id: 'U-012', rol: 'public' },
    { rol: 'editor', nombre: 'Ana García', codigo: 'NO_GUARDAR' },
    { rol: 'visor', nombre: 'Carlos' },
    { rol: 'editor', id: '' },
    { rol: 'editor', id: '   ' },
    { rol: 'editor', id: 123 },
    { rol: 'editor', id: 'editor' },
    { rol: 'editor', id: 'inversionista' },
    { rol: 'editor', id: 'publico' },
    { rol: 'editor', id: 'public' },
    { rol: 'editor', id: 'demo' },
    { id: 'U-001' },
    'editor:ana',
    'visor',
    'U-001',
    'LIGAADM1001ABCDEFGHJK',
    'ADM1234ABC',
    'aB3dE6gH9jK2mN5p',
    credKeyA,
    credKeyB,
    '../otro',
    { rol: 'editor', id: '../otro' },
    { rol: 'editor', id: 'LIGAADM1001ABCDEFGHJK' },
    { rol: 'editor', id: 'ADM1234ABC' },
    { rol: 'editor', id: 'aB3dE6gH9jK2mN5p' },
  ]) {
    assert.equal(clavePreferenciasMapa(invalido), null, `Debe rechazar: ${JSON.stringify(invalido)}`)
  }

  const prevLS = globalThis.localStorage
  try {
    const ls = crearStorageMock()
    globalThis.localStorage = ls

    // Inversionista, demo y usuario sin id nunca guardan ni leen en localStorage
    assert.equal(guardarPreferenciasMapa({ id: 'U-009', rol: 'inversionista', nombre: 'Socio' }, { favoritos: ['E-001'], vistas: [] }), false)
    assert.equal(guardarPreferenciasMapa({ id: 'U-010', rol: 'demo', nombre: 'Demo' }, { favoritos: ['E-001'], vistas: [] }), false)
    assert.equal(guardarPreferenciasMapa({ rol: 'editor', nombre: 'Ana García' }, { favoritos: ['E-001'], vistas: [] }), false)
    assert.deepEqual(cargarPreferenciasMapa('inversionista'), { favoritos: [], vistas: [] })
    assert.deepEqual(cargarPreferenciasMapa({ rol: 'editor', nombre: 'Ana García' }), { favoritos: [], vistas: [] })
    assert.equal(ls._mapa.size, 0)

    // Allow-list estricta y aislamiento entre dos cuentas con el mismo nombre y distinto id
    const sucio = {
      favoritos: ['E-001', '<script>xss</script>', 'U-003', 'LIGAADM1001ABCDEFGHJK', 'E-001', 'E-002'],
      vistas: [
        {
          id: 'v-1',
          nombre: 'Foro presentación',
          vista: '3d',
          preset: 'presentacion',
          espacioId: 'E-001',
          creadaEn: '2026-12-13T12:00:00Z',
          pos_x: 42.5,
          pos_y: 55.1,
          lat: 29.076,
          lng: -110.953,
          permisos: ['admin'],
          [credKeyA]: 'SECRETO',
          [credKeyB]: 'TOKEN_SECRETO',
        },
        { id: 'v-mala-vista', nombre: 'Mala', vista: 'editar_sheet', preset: 'proyecto' },
        { id: 'v-mal-preset', nombre: 'Mala 2', vista: '3d', preset: 'admin_hack' },
        { id: 'v-sin-nombre', nombre: '   ', vista: '3d', preset: 'proyecto' },
      ],
      coordenadas: [1, 2],
      [credKeyA]: 'NO_DEBE_GUARDARSE',
    }
    const ana1 = { id: 'U-001', rol: 'editor', nombre: 'Ana García', [credKeyB]: 'NO_TOKEN' }
    const ana2 = { id: 'U-002', rol: 'editor', nombre: 'Ana García' }
    assert.equal(guardarPreferenciasMapa(ana1, sucio), true)
    assert.equal(guardarPreferenciasMapa(ana2, { favoritos: ['E-003'], vistas: [] }), true)

    const prefsAna1 = cargarPreferenciasMapa({ id: 'U-001', rol: 'editor', nombre: 'Ana García' })
    const prefsAna2 = cargarPreferenciasMapa({ id: 'U-002', rol: 'editor', nombre: 'Ana García' })
    assert.deepEqual(prefsAna1.favoritos, ['E-001', 'E-002'])
    assert.deepEqual(prefsAna2.favoritos, ['E-003'])
    assert.equal(prefsAna1.vistas.length, 1)
    assert.equal(prefsAna2.vistas.length, 0)
    assert.deepEqual(Object.keys(prefsAna1.vistas[0]).sort(), ['creadaEn', 'espacioId', 'id', 'nombre', 'preset', 'vista'])
    assert.equal('pos_x' in prefsAna1.vistas[0], false)
    assert.equal('lat' in prefsAna1.vistas[0], false)
    assert.equal('permisos' in prefsAna1.vistas[0], false)

    const crudoAna1 = ls._mapa.get('amalaya_vistas_v1:editor:u-001')
    assert.equal(crudoAna1.includes('pos_x'), false)
    assert.equal(crudoAna1.includes('NO_DEBE_GUARDARSE'), false)
    assert.equal(crudoAna1.includes('TOKEN_SECRETO'), false)
    assert.equal(crudoAna1.includes('NO_TOKEN'), false)

    // JSON corrupto y storage que lanza excepción -> fail-safe
    ls._mapa.set('amalaya_vistas_v1:editor:u-001', '{corrupto')
    assert.deepEqual(cargarPreferenciasMapa(ana1), { favoritos: [], vistas: [] })

    globalThis.localStorage = crearStorageMock({}, true)
    assert.equal(guardarPreferenciasMapa(ana1, { favoritos: ['E-001'], vistas: [] }), false)
    assert.deepEqual(cargarPreferenciasMapa(ana1), { favoritos: [], vistas: [] })
  } finally {
    globalThis.localStorage = prevLS
  }
})

// 3. Favoritos y vistas personales: toggle sin duplicados, topes 24/12, sin coordenadas ni alteración de permisos
test('alternarFavoritoEspacio, guardarVistaPersonal y eliminarVistaPersonal respetan topes y allow-list', () => {
  let prefs = { favoritos: [], vistas: [] }

  // Toggle sin duplicados + rechazo de IDs inválidos
  prefs = alternarFavoritoEspacio(prefs, 'E-001')
  assert.deepEqual(prefs.favoritos, ['E-001'])
  prefs = alternarFavoritoEspacio(prefs, '<script>')
  prefs = alternarFavoritoEspacio(prefs, 'U-003')
  assert.deepEqual(prefs.favoritos, ['E-001'])
  prefs = alternarFavoritoEspacio(prefs, 'E-001')
  assert.deepEqual(prefs.favoritos, [])

  // Tope 24 favoritos
  for (let i = 1; i <= 30; i++) {
    prefs = alternarFavoritoEspacio(prefs, `E-${String(i).padStart(3, '0')}`)
  }
  assert.equal(prefs.favoritos.length, MAX_FAVORITOS)
  assert.equal(prefs.favoritos.includes('E-025'), false)

  // Vistas personales: solo vista de presentación, sin pos_x/pos_y, tope 12
  for (let i = 1; i <= 15; i++) {
    prefs = guardarVistaPersonal(prefs, {
      nombre: `Vista ${i}`,
      vista: i % 2 === 0 ? 'rutas' : '3d',
      preset: i % 2 === 0 ? 'ciudad' : 'presentacion',
      espacioId: i === 1 ? 'E-001' : i === 2 ? 'U-003' : null,
      pos_x: 10,
      pos_y: 20,
      permisos: 'admin',
    })
  }
  assert.equal(prefs.vistas.length, MAX_VISTAS_PERSONALES)
  assert.equal(prefs.vistas[0].espacioId, 'E-001')
  assert.equal(prefs.vistas[1].espacioId, null)
  for (const v of prefs.vistas) {
    assert.deepEqual(Object.keys(v).sort(), ['creadaEn', 'espacioId', 'id', 'nombre', 'preset', 'vista'])
  }

  // Rechaza vista o preset inválido
  const antes = prefs.vistas.length
  prefs = guardarVistaPersonal(prefs, { nombre: 'Mala', vista: 'otra', preset: 'proyecto' })
  assert.equal(prefs.vistas.length, antes)

  const idEliminar = prefs.vistas[0].id
  prefs = eliminarVistaPersonal(prefs, idEliminar)
  assert.equal(prefs.vistas.length, 11)
  assert.equal(prefs.vistas.some((v) => v.id === idEliminar), false)
})

// 4. Lotes acotados a MAX_LOTE_TAREAS (25)
test('resumirLoteTareas calcula resumen exacto y bloquea lotes vacíos o > 25', () => {
  const tareas = Array.from({ length: 30 }, (_, idx) => ({
    id: `T-${idx + 1}`,
    texto: `Acción ${idx + 1}`,
    hecho: idx % 5 === 0 ? 'si' : 'no',
  }))

  const vacio = resumirLoteTareas({ seleccionIds: [], tareas, accion: 'hecho' })
  assert.equal(vacio.vacio, true)
  assert.equal(vacio.excedido, false)
  assert.equal(vacio.totalSeleccionadas, 0)
  assert.deepEqual(vacio.aplicables, [])
  assert.equal(vacio.puedeEjecutar, false)

  const mixto = resumirLoteTareas({
    seleccionIds: ['T-1', 'T-2', 'T-3', 'T-2', 'T-NO-EXISTE'],
    tareas,
    accion: 'hecho',
  })
  assert.equal(mixto.totalSeleccionadas, 4) // deduplica T-2
  assert.equal(mixto.excedido, false)
  assert.deepEqual(mixto.aplicables, ['T-2', 'T-3']) // T-1 ya hecha, T-NO-EXISTE omitida
  assert.deepEqual(mixto.omitidas, ['T-1', 'T-NO-EXISTE'])
  assert.deepEqual(mixto.titulos, ['Acción 2', 'Acción 3'])
  assert.equal(mixto.accion, 'hecho')
  assert.equal(mixto.puedeEjecutar, true)

  const reabrir = resumirLoteTareas({
    seleccionIds: ['T-1', 'T-2', 'T-6'],
    tareas,
    accion: 'reabrir',
  })
  assert.deepEqual(reabrir.aplicables, ['T-1', 'T-6'])
  assert.deepEqual(reabrir.omitidas, ['T-2'])
  assert.equal(reabrir.puedeEjecutar, true)

  const exacto25 = resumirLoteTareas({
    seleccionIds: tareas.slice(0, 25).map((t) => t.id),
    tareas,
    accion: 'hecho',
  })
  assert.equal(exacto25.totalSeleccionadas, 25)
  assert.equal(exacto25.excedido, false)
  assert.equal(exacto25.puedeEjecutar, true)

  const excedido26 = resumirLoteTareas({
    seleccionIds: tareas.slice(0, 26).map((t) => t.id),
    tareas,
    accion: 'hecho',
  })
  assert.equal(excedido26.totalSeleccionadas, 26)
  assert.equal(excedido26.excedido, true)
  assert.ok(excedido26.aplicables.length <= MAX_LOTE_TAREAS)
  assert.ok(excedido26.titulos.length <= MAX_LOTE_TAREAS)
  assert.equal(excedido26.puedeEjecutar, false)
})

// 5. Contrato JSX en Mapa.jsx (UX-28 + conservación UX-23)
test('Mapa.jsx aísla vistas/favoritos fuera de inversionista, dispara evento preset y nunca escribe al Sheet', () => {
  const prevLS = globalThis.localStorage
  const ls = crearStorageMock()
  globalThis.localStorage = ls

  try {
    let sesionActual = { id: 'U-009', rol: 'inversionista', nombre: 'Socio' }
    let modoActual = 'vivo'
    const edits = []
    const creates = []
    const eventos = []
    const espaciosMock = [
      { id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue', pos_x: '40', pos_y: '40' },
      { id: 'E-002', nombre: 'Terraza Norte', tipo: 'comercial', pos_x: '20', pos_y: '30' },
    ]
    const mockWin = {
      dispatchEvent(ev) {
        eventos.push({ type: ev.type, detail: ev.detail ? { ...ev.detail } : null })
      },
    }

    const cargarMapa = (mr) => cargarModuloJsx('src/componentes/Mapa.jsx', {
      __h: mr.h,
      __Frag: mr.Fragment,
      react: mr.api,
      '../datos.jsx': {
        usarDatos: () => ({
          sesion: sesionActual,
          datos: { Espacios: espaciosMock, Rutas: [], Paradas: [] },
          modo: modoActual,
          editarFila: (...a) => edits.push(a),
          crearFila: async (...a) => { creates.push(a); return { id: 'X' } },
        }),
      },
      '../roles.js': { puedeEditarRol: (r) => ['admin', 'master', 'editor'].includes(r) },
      '../tipos.js': { TIPOS: [] },
      '../ux-vistas.js': uxVistas,
      '../usarDialogo.js': { usarDialogo: () => ({ current: null }) },
      './FichaEspacio.jsx': () => null,
      './ManijaSheet.jsx': () => mr.h('manija-sheet-stub', {}),
      './Peticiones.jsx': () => null,
      './Rutas.jsx': { BarraRutas: () => null, Recorrido: () => null, leerPuntos: () => [], guardarRuta: () => '' },
      './Mapa3D.jsx': () => null,
      './RecorridoModelo.jsx': () => null,
      window: mockWin,
    })

    // Inversionista, demo y sin sesión: NO ven "Vistas y favoritos"
    const mrInv = crearMiniReact()
    const MapaInv = cargarMapa(mrInv).default
    let treeInv = mrInv.render(MapaInv, {})
    assert.equal(nodosDe(treeInv).some((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos')), false)
    sesionActual = { id: 'U-010', rol: 'demo', nombre: 'Demo' }
    modoActual = 'demo'
    treeInv = mrInv.render(MapaInv, {})
    assert.equal(nodosDe(treeInv).some((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos')), false)
    sesionActual = null
    modoActual = 'vivo'
    treeInv = mrInv.render(MapaInv, {})
    assert.equal(nodosDe(treeInv).some((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos')), false)

    // Usuario sin id (o con id rechazado por clavePreferenciasMapa): NO ve el botón ni escribe en localStorage
    for (const sesionSinClave of [
      { rol: 'visor', nombre: 'Carlos' },
      { id: '', rol: 'editor', nombre: 'Carlos' },
      { id: 'inversionista', rol: 'editor', nombre: 'Carlos' },
    ]) {
      sesionActual = sesionSinClave
      const mrSinId = crearMiniReact()
      const MapaSinId = cargarMapa(mrSinId).default
      let treeSinId = mrSinId.render(MapaSinId, { espacioAbiertoId: 'E-001', onCambioEspacio: () => {} })
      mrSinId.flushEffects()
      treeSinId = mrSinId.render(MapaSinId, { espacioAbiertoId: 'E-001', onCambioEspacio: () => {} })
      const btnSinId = nodosDe(treeSinId).find((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos'))
      assert.equal(btnSinId, undefined, 'Sesión sin clavePreferenciasMapa válida no debe mostrar Vistas y favoritos')
    }
    assert.equal(ls._mapa.size, 0, 'Usuario sin id no debe escribir en localStorage')

    // Visor autenticado con id y espacio abierto: marca favorito, abre favorito con origen='favorito', guarda, activa vista con origen='vista-personal' y aísla por id
    sesionActual = { id: 'U-001', rol: 'visor', nombre: 'Carlos' }
    let abiertoActual = 'E-001'
    const onCambioEspacio = (id) => { abiertoActual = id }
    const mr = crearMiniReact()
    const Mapa = cargarMapa(mr).default

    let tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    mr.flushEffects()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })

    // Conservación UX-23
    assert.ok(nodosDe(tree).some((n) => n.type === 'button' && textoDe(n).includes('Expandir ficha')), 'UX-23 Expandir ficha intacto')
    assert.ok(nodosDe(tree).some((n) => n.type === 'div' && String(n.props?.className).includes('sm:hidden')), 'UX-23 sm:hidden intacto')

    const btnPanel = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos'))
    assert.ok(btnPanel, 'Debe renderizar botón Vistas y favoritos')
    assert.equal(btnPanel.props['aria-expanded'], false)
    btnPanel.props.onClick()

    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    const nodos = nodosDe(tree)
    const panel = nodos.find((n) => n.props?.id === 'panel-vistas-favoritos')
    assert.ok(panel, 'Debe abrir panel de vistas y favoritos')

    // Marcar espacio actual como favorito
    const btnFav = nodosDe(panel).find((n) => n.type === 'button' && textoDe(n).includes('Marcar espacio actual como favorito'))
    assert.ok(btnFav)
    btnFav.props.onClick()
    assert.deepEqual(cargarPreferenciasMapa(sesionActual).favoritos, ['E-001'])

    // Abrir favorito desde el panel -> abre E-001 y emite origen: 'favorito'
    abiertoActual = null
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    const btnAbrirFav = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n) === 'Foro Amalaya')
    assert.ok(btnAbrirFav, 'Debe listar favorito Foro Amalaya')
    btnAbrirFav.props.onClick()
    assert.equal(abiertoActual, 'E-001')
    assert.deepEqual(eventos[0], {
      type: 'amalaya:aplicar-vista-personal',
      detail: { preset: 'proyecto', espacioId: 'E-001', origen: 'favorito' },
    })

    // Reabrir panel y guardar vista personal con preset 'presentacion' y vista '3d'
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos')).props.onClick()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    const form = nodosDe(tree).find((n) => n.type === 'form' && n.props?.['aria-label'] === 'Guardar vista personal')
    const inputNombre = nodosDe(form).find((n) => n.type === 'input')
    const selectPreset = nodosDe(form).find((n) => n.type === 'select')
    inputNombre.props.onChange({ target: { value: 'Recorrido Foro' } })
    selectPreset.props.onChange({ target: { value: 'presentacion' } })

    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    const form2 = nodosDe(tree).find((n) => n.type === 'form' && n.props?.['aria-label'] === 'Guardar vista personal')
    form2.props.onSubmit({ preventDefault() {} })

    const guardadas = cargarPreferenciasMapa(sesionActual)
    assert.equal(guardadas.vistas.length, 1)
    assert.equal(guardadas.vistas[0].nombre, 'Recorrido Foro')
    assert.equal(guardadas.vistas[0].preset, 'presentacion')
    assert.equal(guardadas.vistas[0].espacioId, 'E-001')

    // Cambiar espacio cerrado y activar vista guardada -> reabre E-001 y dispara evento con origen: 'vista-personal'
    abiertoActual = null
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    const btnActivar = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Recorrido Foro'))
    assert.ok(btnActivar)
    btnActivar.props.onClick()
    assert.equal(abiertoActual, 'E-001')
    assert.deepEqual(eventos[1], {
      type: 'amalaya:aplicar-vista-personal',
      detail: { preset: 'presentacion', espacioId: 'E-001', origen: 'vista-personal' },
    })

    // Si una vista guardada referencia un espacio ausente en `espacios`, limpia espacio abierto sin fallar y emite espacioId: null
    const prevConInexistente = {
      favoritos: [],
      vistas: [{ id: 'v-ausente', nombre: 'Ruta ciudad', vista: 'rutas', preset: 'ciudad', espacioId: 'E-999', creadaEn: '2026-12-13T12:00:00Z' }],
    }
    guardarPreferenciasMapa(sesionActual, prevConInexistente)
    const mrAus = crearMiniReact()
    const MapaAus = cargarMapa(mrAus).default
    abiertoActual = 'E-001'
    let treeAus = mrAus.render(MapaAus, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    mrAus.flushEffects()
    treeAus = mrAus.render(MapaAus, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    nodosDe(treeAus).find((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos')).props.onClick()
    treeAus = mrAus.render(MapaAus, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    nodosDe(treeAus).find((n) => n.type === 'button' && textoDe(n).includes('Ruta ciudad')).props.onClick()
    assert.equal(abiertoActual, null)
    assert.deepEqual(eventos[2], {
      type: 'amalaya:aplicar-vista-personal',
      detail: { preset: 'ciudad', espacioId: null, origen: 'vista-personal' },
    })

    // Cambiar a otra cuenta con mismo nombre y distinto id (U-002) recarga preferencias vacías (sin fuga de U-001)
    guardarPreferenciasMapa(sesionActual, guardadas)
    sesionActual = { id: 'U-002', rol: 'visor', nombre: 'Carlos' }
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    mr.flushEffects()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Vistas y favoritos')).props.onClick()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    assert.equal(nodosDe(tree).some((n) => n.type === 'button' && textoDe(n).includes('Recorrido Foro')), false, 'U-002 no debe ver vistas de U-001')

    // Volver a U-001 y eliminar vista
    sesionActual = { id: 'U-001', rol: 'visor', nombre: 'Carlos' }
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    mr.flushEffects()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    const btnEliminar = nodosDe(tree).find((n) => n.type === 'button' && n.props?.['aria-label'] === 'Eliminar vista Recorrido Foro')
    assert.ok(btnEliminar)
    btnEliminar.props.onClick()
    assert.equal(cargarPreferenciasMapa(sesionActual).vistas.length, 0)

    // Si guardarPreferenciasMapa devuelve false (storage bloqueado/cuota llena), NO actualiza estado optimista en RAM y avisa
    abiertoActual = 'E-001'
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    const btnQuitarFav = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Quitar de favoritos'))
    if (btnQuitarFav) btnQuitarFav.props.onClick()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })

    globalThis.localStorage = crearStorageMock({}, true)
    nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Marcar espacio actual como favorito')).props.onClick()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    assert.ok(
      nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Marcar espacio actual como favorito')),
      'Si falla el guardado local, no debe marcar favorito en RAM',
    )
    const alertaFav = nodosDe(tree).find((n) => n.props?.role === 'alert')
    assert.ok(alertaFav && textoDe(alertaFav).includes('No se pudo guardar'), 'Debe mostrar alerta si falla guardarPreferenciasMapa')

    const formFallo = nodosDe(tree).find((n) => n.type === 'form' && n.props?.['aria-label'] === 'Guardar vista personal')
    nodosDe(formFallo).find((n) => n.type === 'input').props.onChange({ target: { value: 'Vista sin storage' } })
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    nodosDe(tree).find((n) => n.type === 'form' && n.props?.['aria-label'] === 'Guardar vista personal').props.onSubmit({ preventDefault() {} })
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    assert.ok(textoDe(nodosDe(tree).find((n) => n.props?.id === 'panel-vistas-favoritos')).includes('Aún no tienes vistas guardadas.'), 'Si falla guardado local, no debe agregar vista en RAM')
    assert.equal(nodosDe(tree).find((n) => n.type === 'form' && n.props?.['aria-label'] === 'Guardar vista personal').children[0].props.value, 'Vista sin storage', 'Debe conservar texto si falla el guardado')

    // Al restaurar storage y guardar con éxito, actualiza estado y limpia alerta
    globalThis.localStorage = ls
    nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Marcar espacio actual como favorito')).props.onClick()
    tree = mr.render(Mapa, { espacioAbiertoId: abiertoActual, onCambioEspacio })
    assert.equal(nodosDe(tree).some((n) => n.props?.role === 'alert'), false, 'Al guardar ok debe limpiar alerta')
    assert.deepEqual(cargarPreferenciasMapa(sesionActual).favoritos, ['E-001'])

    // Cero escrituras al Sheet
    assert.equal(edits.length, 0)
    assert.equal(creates.length, 0)
  } finally {
    globalThis.localStorage = prevLS
  }
})

// 6. Contrato JSX en PlanAccion.jsx (UX-28 lotes acotados + confirmación previa + conservación UX-22)
await testAsync('PlanAccion.jsx restringe lotes a editable, conserva UX-22 y exige confirmación inline antes de editarFila', async () => {
  const tareasBase = Array.from({ length: 28 }, (_, i) => ({
    id: `T-${i + 1}`,
    objetivo_id: i < 27 ? 'O-1' : '',
    espacio_id: 'E-001',
    texto: `Tarea ${i + 1}`,
    responsable: i === 0 ? 'Ana' : 'Luis',
    fecha: i === 0 ? '2026-09-01' : '2026-12-30',
    hecho: i === 25 ? 'si' : 'no',
  }))
  const datosBase = {
    Espacios: [{ id: 'E-001', nombre: 'Foro Amalaya' }],
    Metas: [{ id: 'M-1', texto: 'Meta 1', responsable: 'Ana' }],
    Objetivos: [{ id: 'O-1', meta: 'M-1', texto: 'Objetivo 1' }],
    Tareas: tareasBase,
    Rutas: [],
    Paradas: [],
  }

  let sesionActual = { rol: 'visor', nombre: 'Ana' }
  let modoActual = 'vivo'
  let llamadasEditar = []
  let fallarId = null

  const cargarPlan = (mr) => cargarModuloJsx('src/componentes/PlanAccion.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: sesionActual,
        datos: datosBase,
        modo: modoActual,
        crearFila: async () => ({ id: 'NEW' }),
        editarFila: async (tab, id, parche) => {
          llamadasEditar.push({ tab, id, parche: parche ? { ...parche } : {} })
          if (fallarId && id === fallarId) throw new Error('Error de red')
        },
        borrarFila: async () => true,
      }),
    },
    '../roles.js': { puedeEditarRol: (r) => ['admin', 'master', 'editor'].includes(r) },
    './Rutas.jsx': { leerElementos: () => [] },
    '../moac.js': { semaforo, accionesSinObjetivo, peticionesDe, avanceObjetivo, filtrarTareasMoac, contarAlertasMoac },
    '../ux-vistas.js': uxVistas,
    '../piloto-nodo.js': { CLAVE_BORRADOR_PILOTO_60, FASES_PILOTO_60_DIAS, NODOS_CANDIDATOS_PILOTO, generarActaArranquePiloto },
  })

  // Visor y modo demo: NO muestran Selección múltiple; UX-22 sigue intacto
  for (const [rol, modo] of [['visor', 'vivo'], ['editor', 'demo']]) {
    sesionActual = { rol, nombre: 'Ana' }
    modoActual = modo
    const mrNoEdit = crearMiniReact()
    const PlanNoEdit = cargarPlan(mrNoEdit).default
    const tree = mrNoEdit.render(PlanNoEdit, {})
    const nodos = nodosDe(tree)
    assert.equal(nodos.some((n) => n.type === 'button' && textoDe(n).includes('Selección múltiple')), false, `Sin lotes para ${rol}/${modo}`)
    assert.ok(nodos.some((n) => n.type === 'button' && textoDe(n).includes('Mis pendientes')), 'UX-22 Mis pendientes intacto')
    assert.ok(nodos.some((n) => n.type === 'button' && textoDe(n).includes('Vencidas')), 'UX-22 Vencidas intacto')
    assert.ok(nodos.some((n) => n.type === 'button' && textoDe(n).includes('Sin responsable')), 'UX-22 Sin responsable intacto')
  }

  // Editor en vivo: selección múltiple, tope 25, vista previa previa a cambio, ejecución en serie y resumen
  sesionActual = { rol: 'editor', nombre: 'Ana' }
  modoActual = 'vivo'
  const mr = crearMiniReact()
  const PlanAccion = cargarPlan(mr).default
  let tree = mr.render(PlanAccion, {})
  let nodos = nodosDe(tree)

  const btnToggle = nodos.find((n) => n.type === 'button' && textoDe(n).includes('Selección múltiple'))
  assert.ok(btnToggle, 'Editor vivo debe ver Selección múltiple')
  btnToggle.props.onClick()

  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const checkboxes = nodos.filter((n) => n.type === 'input' && n.props?.type === 'checkbox' && String(n.props?.['aria-label']).startsWith('Seleccionar acción '))
  assert.equal(checkboxes.length, 28, 'Debe mostrar checkbox por cada tarea visible (meta + sin objetivo)')

  // Seleccionar visibles (máx. 25) -> acota a 25 de las 28 visibles
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Seleccionar visibles (máx. 25)')).props.onClick()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  assert.ok(textoDe(nodos.find((n) => n.props?.['aria-label'] === 'Barra de operación por lotes')).includes('25 seleccionada(s)'))

  // Limpiar selección y seleccionar 2 manualmente (T-1 y T-2)
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Limpiar selección')).props.onClick()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const cbs2 = nodos.filter((n) => n.type === 'input' && n.props?.type === 'checkbox' && String(n.props?.['aria-label']).startsWith('Seleccionar acción '))
  cbs2[0].props.onChange()
  cbs2[1].props.onChange()

  // Pulsar "Marcar hechas" abre vista previa inline SIN llamar editarFila todavía
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Marcar hechas')).props.onClick()
  assert.equal(llamadasEditar.length, 0, 'Nunca debe editarFila antes de confirmar')

  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const confirmRegion = nodos.find((n) => n.props?.role === 'region' && n.props?.['aria-label'] === 'Confirmar operación por lotes')
  assert.ok(confirmRegion, 'Debe mostrar confirmación inline')
  const txtConfirm = textoDe(confirmRegion)
  assert.ok(txtConfirm.includes('2 tarea(s) a actualizar'))
  assert.ok(txtConfirm.includes('cola de guardado'))
  assert.ok(txtConfirm.includes('Tarea 1') && txtConfirm.includes('Tarea 2'))

  // Confirmar con fallo simulado en T-2 -> texto honesto de cola de guardado, 1 no pudo encolarse, limpia selección
  fallarId = 'T-2'
  const btnConfirmar = nodosDe(confirmRegion).find((n) => n.type === 'button' && textoDe(n) === 'Confirmar')
  await btnConfirmar.props.onClick()

  assert.deepEqual(llamadasEditar, [
    { tab: 'Tareas', id: 'T-1', parche: { hecho: 'si' } },
    { tab: 'Tareas', id: 'T-2', parche: { hecho: 'si' } },
  ])
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const statusRes = nodos.find((n) => n.props?.role === 'status')
  const txtStatus = textoDe(statusRes)
  assert.ok(statusRes && txtStatus.includes('1 tarea(s) enviadas a cola de guardado'))
  assert.ok(txtStatus.includes('1 no pudieron encolarse'))
  assert.ok(txtStatus.includes('revisa el indicador de sincronización superior para confirmar recepción del servidor'))
  assert.equal(txtStatus.includes('1 actualizadas'), false, 'No debe afirmar confirmación síncrona del servidor')
  assert.ok(textoDe(nodos.find((n) => n.props?.['aria-label'] === 'Barra de operación por lotes')).includes('0 seleccionada(s)'))

  // Probar bloqueo cuando se seleccionan 26 tareas manualmente
  fallarId = null
  llamadasEditar = []
  const cbs26 = nodos.filter((n) => n.type === 'input' && n.props?.type === 'checkbox' && String(n.props?.['aria-label']).startsWith('Seleccionar acción '))
  for (let i = 0; i < 26; i++) cbs26[i].props.onChange()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Marcar hechas')).props.onClick()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const confExc = nodos.find((n) => n.props?.role === 'region' && n.props?.['aria-label'] === 'Confirmar operación por lotes')
  assert.ok(textoDe(confExc).includes('supera el máximo permitido de 25'))
  const btnConfExc = nodosDe(confExc).find((n) => n.type === 'button' && textoDe(n) === 'Confirmar')
  assert.equal(btnConfExc.props.disabled, true, 'Botón Confirmar debe estar deshabilitado con > 25')
  assert.equal(llamadasEditar.length, 0)

  // Probar Reabrir pendientes en T-26 (que ya tiene hecho: 'si')
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Limpiar selección')).props.onClick()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const cbHecha = nodos.find((n) => n.type === 'input' && n.props?.['aria-label'] === 'Seleccionar acción Tarea 26')
  cbHecha.props.onChange()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Reabrir pendientes')).props.onClick()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const confReabrir = nodos.find((n) => n.props?.role === 'region' && n.props?.['aria-label'] === 'Confirmar operación por lotes')
  await nodosDe(confReabrir).find((n) => n.type === 'button' && textoDe(n) === 'Confirmar').props.onClick()
  assert.deepEqual(llamadasEditar, [{ tab: 'Tareas', id: 'T-26', parche: { hecho: 'no' } }])
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const txtReabrir = textoDe(nodos.find((n) => n.props?.role === 'status'))
  assert.ok(txtReabrir.includes('1 tarea(s) enviadas a cola de guardado'))
  assert.ok(txtReabrir.includes('revisa el indicador de sincronización superior para confirmar recepción del servidor'))

  // Filtro UX-22 "Mis pendientes" + "Seleccionar visibles (máx. 25)" selecciona solo las filtradas visibles
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Mis pendientes')).props.onClick()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  const cbsFiltrados = nodos.filter((n) => n.type === 'input' && n.props?.type === 'checkbox' && String(n.props?.['aria-label']).startsWith('Seleccionar acción '))
  assert.equal(cbsFiltrados.length, 1)
  nodos.find((n) => n.type === 'button' && textoDe(n).includes('Seleccionar visibles (máx. 25)')).props.onClick()
  tree = mr.render(PlanAccion, {})
  nodos = nodosDe(tree)
  assert.ok(textoDe(nodos.find((n) => n.props?.['aria-label'] === 'Barra de operación por lotes')).includes('1 seleccionada(s)'))
})

// 7. Integración sesión real en src/datos.jsx (4 rutas) y compuerta en Mapa.jsx
await testAsync('src/datos.jsx propaga id en las 4 rutas de autenticación y Mapa.jsx compuerta puedeVistasPersonales + verifica guardado', async () => {
  const esperarTicks = () => new Promise((r) => setTimeout(r, 15))

  async function montarDatos({ search = '', ls = crearStorageMock(), apiHandler, waitEffect = true }) {
    const mr = crearMiniReact()
    let contextoValor = null
    let replaceCalls = 0
    const reactMock = {
      ...mr.api,
      createContext: () => ({
        Provider: ({ value }) => {
          contextoValor = value
          return null
        },
      }),
      useContext: () => contextoValor,
    }
    const winMock = {
      location: { search, pathname: '/amalaya-board/' },
      history: { replaceState() { replaceCalls++ } },
      addEventListener() {},
      removeEventListener() {},
    }
    const mod = cargarModuloJsx('src/datos.jsx', {
      __h: mr.h,
      __Frag: mr.Fragment,
      react: reactMock,
      './api.js': {
        apiCall: apiHandler,
        cargarDemo: async () => ({ datos: { Espacios: [] } }),
      },
      './config.js': {
        REFRESH_MS: 600000,
        SESION_DIAS: 30,
        LLAVE_SESION: 'amalaya_sesion',
        LLAVE_DATOS: 'amalaya_datos',
      },
      localStorage: ls,
      window: winMock,
    })
    mr.render(mod.DatosProvider, {})
    mr.flushEffects()
    if (waitEffect) {
      await esperarTicks()
      mr.render(mod.DatosProvider, {})
    }
    return {
      get valor() { return contextoValor },
      rerender: () => mr.render(mod.DatosProvider, {}),
      ls,
      get replaceCalls() { return replaceCalls },
    }
  }

  // Ruta 1: arranque por ?t=
  const ls1 = crearStorageMock()
  const d1 = await montarDatos({
    search: '?t=TOK_LIGA_PRUEBA',
    ls: ls1,
    apiHandler: async (action) => (
      action === 'login'
        ? { id: 'U-101', rol: 'editor', nombre: 'Ana Prueba' }
        : { datos: { Espacios: [] }, v: 2, congelada: { id: 'C-1', fecha: '2026-12-01', nombre: 'Corte' } }
    ),
  })
  assert.equal(d1.replaceCalls, 1)
  assert.equal(d1.valor.sesion.id, 'U-101')
  assert.equal(d1.valor.sesion.codigo, 'TOK_LIGA_PRUEBA')
  assert.equal(d1.valor.sesion.rol, 'editor')
  assert.equal(d1.valor.congelada?.id, 'C-1')
  assert.equal(JSON.parse(ls1.getItem('amalaya_sesion')).id, 'U-101')

  const d1SinId = await montarDatos({
    search: '?t=TOK_LIGA_SIN_ID',
    apiHandler: async (action) => (
      action === 'login' ? { rol: 'visor', nombre: 'Sin Id' } : { datos: { Espacios: [] }, v: 1 }
    ),
  })
  assert.equal(d1SinId.valor.sesion.id, null)

  // Ruta 2: arranque por sesión guardada (actualiza con r.id o conserva s.id, y preserva fail-closed)
  const ls2a = crearStorageMock({
    amalaya_sesion: JSON.stringify({ id: 'U-201', codigo: 'COD_GUARDADO', rol: 'visor', nombre: 'Luis Prueba', ts: Date.now() }),
  })
  const d2a = await montarDatos({
    ls: ls2a,
    apiHandler: async (action) => (
      action === 'login' ? { id: 'U-202', rol: 'editor', nombre: 'Luis Prueba' } : { datos: { Espacios: [] }, v: 3 }
    ),
  })
  assert.equal(d2a.valor.sesion.id, 'U-202')
  assert.equal(JSON.parse(ls2a.getItem('amalaya_sesion')).id, 'U-202')

  const ls2b = crearStorageMock({
    amalaya_sesion: JSON.stringify({ id: 'U-201', codigo: 'COD_GUARDADO', rol: 'visor', nombre: 'Luis Prueba', ts: Date.now() }),
  })
  const d2b = await montarDatos({
    ls: ls2b,
    apiHandler: async (action) => (
      action === 'login' ? { rol: 'visor', nombre: 'Luis Prueba' } : { datos: { Espacios: [] }, v: 3 }
    ),
  })
  assert.equal(d2b.valor.sesion.id, 'U-201')
  assert.equal(JSON.parse(ls2b.getItem('amalaya_sesion')).id, 'U-201')

  const ls2c = crearStorageMock({
    amalaya_sesion: JSON.stringify({ id: 'U-201', codigo: 'COD_BAJA', rol: 'inversionista', nombre: 'Socio', ts: Date.now() }),
    amalaya_datos: JSON.stringify({ datos: { Espacios: [] }, v: 1, congelada: null, ts: Date.now() }),
  })
  const d2c = await montarDatos({
    ls: ls2c,
    apiHandler: async () => { throw new Error('El código no es válido') },
  })
  assert.equal(d2c.valor.sesion, null)
  assert.equal(d2c.valor.datos, null)
  assert.equal(d2c.valor.congelada, null)
  assert.equal(ls2c.getItem('amalaya_sesion'), null)
  assert.equal(ls2c.getItem('amalaya_datos'), null)

  // Ruta 3: entrar(codigo)
  const ls3 = crearStorageMock()
  const d3 = await montarDatos({
    ls: ls3,
    apiHandler: async (action) => (
      action === 'login' ? { id: 'U-303', rol: 'admin', nombre: 'Dirección Prueba' } : { datos: { Espacios: [] }, v: 4 }
    ),
  })
  const sesionEntrar = await d3.valor.entrar('COD_MANUAL_TEST')
  d3.rerender()
  assert.equal(sesionEntrar.id, 'U-303')
  assert.equal(d3.valor.sesion.id, 'U-303')
  assert.equal(JSON.parse(ls3.getItem('amalaya_sesion')).id, 'U-303')

  // Ruta 4: entrarConGoogle(idToken)
  const ls4 = crearStorageMock()
  const d4 = await montarDatos({
    ls: ls4,
    apiHandler: async (action, payload) => {
      if (action === 'google') {
        assert.equal(payload.id_token, 'GOOGLE_ID_TOKEN_TEST')
        return { id: 'U-404', codigo: 'TOK_GOOGLE_TEST', rol: 'editor', nombre: 'Google Prueba' }
      }
      return { datos: { Espacios: [] }, v: 5 }
    },
  })
  const sesionGoogle = await d4.valor.entrarConGoogle('GOOGLE_ID_TOKEN_TEST')
  d4.rerender()
  assert.equal(sesionGoogle.id, 'U-404')
  assert.equal(d4.valor.sesion.id, 'U-404')
  assert.equal(d4.valor.sesion.codigo, 'TOK_GOOGLE_TEST')
  assert.equal(JSON.parse(ls4.getItem('amalaya_sesion')).id, 'U-404')

  // Ruta 5 (R4): login sin id se hidrata desde getAll (respuesta normal y sinCambios)
  const lsNormal = crearStorageMock()
  const dNormal = await montarDatos({
    ls: lsNormal,
    apiHandler: async (action) => (
      action === 'login'
        ? { ok: true, rol: 'editor', nombre: 'Luis' }
        : { ok: true, id: 'U-007', datos: { Espacios: [] }, v: 6 }
    ),
  })
  await dNormal.valor.entrar('COD_HIDRATA_NORMAL')
  dNormal.rerender()
  assert.equal(dNormal.valor.sesion.id, 'U-007')
  assert.equal(JSON.parse(lsNormal.getItem('amalaya_sesion')).id, 'U-007')
  assert.ok(clavePreferenciasMapa(dNormal.valor.sesion))

  const lsSinCambiosArranque = crearStorageMock({
    amalaya_sesion: JSON.stringify({ codigo: 'COD_HIDRATA_CACHE', rol: 'editor', nombre: 'Luis', ts: Date.now() }),
    amalaya_datos: JSON.stringify({ datos: { Espacios: [] }, v: 6, congelada: null, ts: Date.now() }),
  })
  const dSinCambiosArranque = await montarDatos({
    ls: lsSinCambiosArranque,
    apiHandler: async (action) => (
      action === 'login'
        ? { ok: true, rol: 'editor', nombre: 'Luis' }
        : { ok: true, sinCambios: true, v: 6, id: 'U-007' }
    ),
  })
  assert.equal(dSinCambiosArranque.valor.sesion.id, 'U-007')
  assert.equal(JSON.parse(lsSinCambiosArranque.getItem('amalaya_sesion')).id, 'U-007')
  assert.ok(clavePreferenciasMapa(dSinCambiosArranque.valor.sesion))

  const lsSinCambiosRefresh = crearStorageMock()
  let getAllCalls = 0
  const dSinCambiosRefresh = await montarDatos({
    ls: lsSinCambiosRefresh,
    apiHandler: async (action) => {
      if (action === 'login') return { ok: true, rol: 'editor', nombre: 'Luis' }
      getAllCalls++
      if (getAllCalls === 1) return { ok: true, datos: { Espacios: [] }, v: 6 }
      return { ok: true, sinCambios: true, v: 6, id: 'U-007' }
    },
  })
  await dSinCambiosRefresh.valor.entrar('COD_HIDRATA_REFRESH')
  dSinCambiosRefresh.rerender()
  assert.equal(dSinCambiosRefresh.valor.sesion.id, null)
  const okRefresh = await dSinCambiosRefresh.valor.actualizar()
  dSinCambiosRefresh.rerender()
  assert.equal(okRefresh, true)
  assert.equal(dSinCambiosRefresh.valor.sesion.id, 'U-007')
  assert.equal(JSON.parse(lsSinCambiosRefresh.getItem('amalaya_sesion')).id, 'U-007')

  // Ruta 6 (R5): respuesta tardía de getAll de cuenta A no contamina sesión/datos de cuenta B tras salir() + entrar()
  for (const modoSinCambios of [false, true]) {
    let resolverTardioA = null
    const lsCarrera = crearStorageMock()
    const dCarrera = await montarDatos({
      ls: lsCarrera,
      apiHandler: async (action, payload) => {
        if (action === 'login') {
          if (payload.codigo === 'COD_A') return { ok: true, id: null, rol: 'editor', nombre: 'Cuenta A' }
          if (payload.codigo === 'COD_B') return { ok: true, id: 'U-002', rol: 'editor', nombre: 'Cuenta B' }
        }
        if (action === 'getAll' && payload.codigo === 'COD_A') {
          return await new Promise((resolve) => { resolverTardioA = resolve })
        }
        return { ok: true, id: 'U-002', datos: { Espacios: [{ id: 'E-B' }] }, v: 'v-b' }
      },
    })
    const pEntrarA = dCarrera.valor.entrar('COD_A')
    for (let k = 0; k < 10 && !resolverTardioA; k++) await Promise.resolve()
    assert.equal(typeof resolverTardioA, 'function')
    dCarrera.valor.salir()
    dCarrera.rerender()
    await dCarrera.valor.entrar('COD_B')
    dCarrera.rerender()
    assert.equal(dCarrera.valor.sesion.id, 'U-002')
    assert.equal(dCarrera.valor.sesion.codigo, 'COD_B')
    resolverTardioA(
      modoSinCambios
        ? { ok: true, sinCambios: true, id: 'U-001', v: 'v-a' }
        : { ok: true, id: 'U-001', datos: { Espacios: [{ id: 'E-A' }] }, v: 'v-a' }
    )
    const okA = await pEntrarA
    dCarrera.rerender()
    assert.equal(okA === null || dCarrera.valor.sesion.id === 'U-002', true)
    assert.equal(dCarrera.valor.sesion.id, 'U-002')
    assert.equal(dCarrera.valor.sesion.codigo, 'COD_B')
    assert.equal(JSON.parse(lsCarrera.getItem('amalaya_sesion')).id, 'U-002')
    assert.deepEqual(dCarrera.valor.datos?.Espacios, [{ id: 'E-B' }])
    dCarrera.valor.salir()
    assert.equal(dCarrera.valor.sincronizando, false)
  }

  // Ruta 6b (R5bis): ninguna escritura en LLAVE_SESION ocurre dentro del updater diferido de setSesion, y salir()+verDemo() apaga sincronizando
  {
    let resolverDemo = null
    const lsPur = crearStorageMock()
    const dPur = await montarDatos({
      ls: lsPur,
      apiHandler: async (action, payload) => {
        if (action === 'login') return { ok: true, id: null, rol: 'editor', nombre: 'A' }
        if (action === 'getAll' && payload.codigo === 'COD_A_PUR') {
          return await new Promise((resolve) => { resolverDemo = resolve })
        }
        return { ok: true, id: 'U-B', datos: { Espacios: [] }, v: 1 }
      },
    })
    const pA = dPur.valor.entrar('COD_A_PUR')
    for (let k = 0; k < 10 && !resolverDemo; k++) await Promise.resolve()
    dPur.valor.salir()
    await dPur.valor.verDemo()
    dPur.rerender()
    assert.equal(dPur.valor.modo, 'demo')
    assert.equal(dPur.valor.sincronizando, false)
    resolverDemo({ ok: true, id: 'U-A', datos: { Espacios: [{ id: 'E-A' }] }, v: 2 })
    await pA
    dPur.rerender()
    assert.equal(dPur.valor.modo, 'demo')
    assert.equal(lsPur.getItem('amalaya_sesion'), null)
  }

  // Ruta 6c (R5ter): rechazo tardío de login de arranque y entrar(A) tardío no desplazan a B; verDemo fallida apaga sincronizando
  {
    let rechazarLoginA = null
    const lsArranque = crearStorageMock({
      amalaya_sesion: JSON.stringify({ id: 'U-A', codigo: 'COD_A_STALE', rol: 'editor', nombre: 'A', ts: Date.now() }),
      amalaya_datos: JSON.stringify({ datos: { Espacios: [{ id: 'E-A' }] }, v: 1, congelada: null, ts: Date.now() }),
    })
    const dArr = await montarDatos({
      ls: lsArranque,
      waitEffect: false,
      apiHandler: async (action, payload) => {
        if (action === 'login' && payload.codigo === 'COD_A_STALE') {
          return await new Promise((_, rej) => { rechazarLoginA = rej })
        }
        if (action === 'login') return { ok: true, id: 'U-B', rol: 'editor', nombre: 'B' }
        return { ok: true, id: 'U-B', datos: { Espacios: [{ id: 'E-B' }] }, v: 2 }
      },
    })
    for (let k = 0; k < 10 && !rechazarLoginA; k++) await Promise.resolve()
    await dArr.valor.entrar('COD_B_NUEVA')
    dArr.rerender()
    rechazarLoginA(new Error('El código no es válido'))
    for (let k = 0; k < 10; k++) await Promise.resolve()
    dArr.rerender()
    assert.equal(dArr.valor.sesion.id, 'U-B')
    assert.equal(JSON.parse(lsArranque.getItem('amalaya_sesion')).id, 'U-B')
    assert.deepEqual(dArr.valor.datos?.Espacios, [{ id: 'E-B' }])

    // Entrar(A) tardío después de entrar(B)
    let resolverLoginTardio = null
    const lsEntrar = crearStorageMock()
    const dEnt = await montarDatos({
      ls: lsEntrar,
      apiHandler: async (action, payload) => {
        if (action === 'login' && payload.codigo === 'COD_A_LENTA') {
          return await new Promise((res) => { resolverLoginTardio = res })
        }
        if (action === 'login') return { ok: true, id: 'U-B', rol: 'editor', nombre: 'B' }
        return { ok: true, id: 'U-B', datos: { Espacios: [{ id: 'E-B' }] }, v: 2 }
      },
    })
    const pSlowA = dEnt.valor.entrar('COD_A_LENTA')
    for (let k = 0; k < 10 && !resolverLoginTardio; k++) await Promise.resolve()
    await dEnt.valor.entrar('COD_B_WIN')
    dEnt.rerender()
    resolverLoginTardio({ ok: true, id: 'U-A', rol: 'admin', nombre: 'A' })
    const resSlow = await pSlowA
    dEnt.rerender()
    assert.equal(resSlow, null)
    assert.equal(dEnt.valor.sesion.id, 'U-B')
    assert.deepEqual(dEnt.valor.datos?.Espacios, [{ id: 'E-B' }])
  }

  // Verificación estructural en datos.jsx y Mapa.jsx
  const datosSrc = leer('src/datos.jsx')
  assert.match(datosSrc, /id:\s*r\.id\s*\?\?\s*null/)
  assert.match(datosSrc, /id:\s*r\.id\s*\?\?\s*s\.id\s*\?\?\s*null/)
  assert.match(datosSrc, /setCongelada\(cache\.congelada/)
  assert.equal(transformSync(datosSrc, { loader: 'jsx', jsx: 'automatic', format: 'esm', sourcefile: 'src/datos.jsx' }).code.length > 0, true)

  const mapaSrc = leer('src/componentes/Mapa.jsx')
  assert.match(mapaSrc, /clavePreferenciasMapa/)
  assert.match(mapaSrc, /const puedeVistasPersonales\s*=\s*Boolean\([^)]*clavePreferenciasMapa\(sesion\)/s)
  assert.match(mapaSrc, /guardarPreferenciasMapa\(sesion,\s*siguiente\)\s*===\s*true/)
})

// 8. Careta estricta y compilación JSX con esbuild
test('Archivos UX-28 cumplen careta estricta y compilan JSX limpio', () => {
  const jsxArchivos = ['src/componentes/Mapa.jsx', 'src/componentes/PlanAccion.jsx']
  const todosArchivos = ['src/ux-vistas.js', ...jsxArchivos, 'scripts/pruebas-ux-vistas-lotes.mjs']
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
    assert.ok(out.code.length > 0, `${rel} debe transformar correctamente`)
  }
})

console.log(`\nUX-28: ${aprobadas} bloque(s) de prueba verificados correctamente.`)
