#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { transformSync } from 'esbuild'

import {
  normalizarBusqueda,
  buscarAutorizado,
  construirResumenProyecto,
  leerUltimaSeccion,
  guardarUltimaSeccion,
  sanearIdUrl,
  leerCamaraGuardada,
  guardarCamara,
  CAPAS_MAPA_DEF,
  PRESETS_MAPA_3D,
  aplicarPresetMapa,
  construirSintesisFicha,
} from '../src/ux-p1.js'
import { filtrarTareasMoac, contarAlertasMoac } from '../src/moac.js'
import {
  PORTAL_BASE_COMMIT,
  PUBLIC_SECTIONS,
  SECTIONS,
  availableSections,
  resolveSection,
} from '../src/portal-model.js'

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
  const lazy = () => () => null
  const Suspense = ({ children }) => children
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
  const api = { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense, Fragment }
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
    Uint8Array,
    Blob: globalThis.Blob,
    Intl: globalThis.Intl,
    setTimeout,
    clearTimeout,
    AbortController: globalThis.AbortController || class { abort() {}; signal = {} },
    fetch: mocks.fetch || (() => Promise.reject(new Error('fetch no mockeado'))),
    document: mocks.document || { createElement: () => ({ click() {} }), getElementById: () => null, querySelector: () => null },
    window: mocks.window,
    location: mocks.location,
    history: mocks.history,
    requestAnimationFrame: mocks.requestAnimationFrame || (() => 0),
    CustomEvent: globalThis.CustomEvent,
    atob: globalThis.atob || ((s) => Buffer.from(s, 'base64').toString('binary')),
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

console.log('UX-P1 (M14-03) — pruebas unitarias, seguridad, careta y JSX')

// 1. Pureza de src/ux-p1.js
test('src/ux-p1.js es ESM puro sin imports de React ni hooks del DOM', () => {
  const src = leer('src/ux-p1.js')
  assert.doesNotMatch(src, /from\s+['"]react(?:-dom)?['"]/i)
  assert.doesNotMatch(src, /require\(['"]react/i)
  assert.doesNotMatch(src, /datos\.jsx|config\.js/i)
})

// 2. Búsqueda global autorizada (UX-10)
test('normalizarBusqueda y buscarAutorizado buscan sin acentos y excluyen Predios/Usuarios/ausentes', () => {
  assert.equal(normalizarBusqueda('  Árbol Núcleo · Éxito  '), 'arbol nucleo · exito')
  assert.equal(normalizarBusqueda(null), '')

  const datosMix = {
    Espacios: [
      { id: 'E-001', nombre: 'Foro Álamo', tipo: 'venue', descripcion: 'Acústica principal', responsable: 'Lucía Gómez' },
      { id: 'E-002', nombre: 'Café Norte', tipo: 'comercial', descripcion: 'Terraza', responsable: '' },
    ],
    Rutas: [
      { id: 'R-001', nombre: 'Corredor Árboles', tipo: 'peatonal', descripcion: 'Sombra' },
    ],
    Tareas: [
      { id: 'T-001', espacio_id: 'E-001', texto: 'Medir árbol central', responsable: 'Sofía Núñez', fecha: '2026-10-01', hecho: 'no' },
    ],
    Archivos: [
      { id: 'A-001', espacio_id: 'E-001', nombre: 'Plano acústico', tipo: 'documento' },
    ],
    Predios: [
      { id: 'PR-1', alias: 'Árbol secreto', propietario: 'Privado Confidencial', valor: 999999 },
    ],
    Usuarios: [
      { id: 'U-1', nombre: 'Árbol Admin', correo: 'a@b.c' },
    ],
  }

  const r1 = buscarAutorizado(datosMix, 'arbol')
  assert.deepEqual(r1.espacios, [])
  assert.deepEqual(r1.rutas.map((x) => x.id), ['R-001'])
  assert.deepEqual(r1.tareas.map((x) => x.id), ['T-001'])
  assert.deepEqual(r1.documentos, [])
  assert.equal(r1.total, 2)

  // Jamás filtra Predios ni Usuarios aunque coincidan exactamente
  const rPriv = buscarAutorizado(datosMix, 'Privado Confidencial')
  assert.equal(rPriv.total, 0)
  const rUsr = buscarAutorizado(datosMix, 'Árbol Admin')
  assert.equal(rUsr.total, 0)

  // Búsqueda por acento y responsable en Espacios y Archivos (privados solo para rol editor+)
  const rAc = buscarAutorizado(datosMix, 'acustica')
  assert.deepEqual(rAc.espacios.map((x) => x.id), ['E-001'])
  const rDocEditor = buscarAutorizado(datosMix, 'acustico', { rol: 'editor' })
  assert.deepEqual(rDocEditor.documentos.map((x) => x.id), ['A-001'])
  assert.deepEqual(buscarAutorizado(datosMix, 'acustico', { rol: 'visor' }).documentos, [])
  assert.deepEqual(buscarAutorizado(datosMix, 'acustico').documentos, [])
  const rFotoPub = buscarAutorizado({
    Archivos: [
      { id: 'A-PRIV', espacio_id: 'E-001', nombre: 'Foto privada', tipo: 'foto', privado: 'si' },
      { id: 'A-PUB', espacio_id: 'E-001', nombre: 'Foto fachada', tipo: 'foto', privado: 'no' },
    ],
  }, 'foto', { rol: 'visor' })
  assert.deepEqual(rFotoPub.documentos.map((x) => x.id), ['A-PUB'])
  const rResp = buscarAutorizado(datosMix, 'lucia')
  assert.deepEqual(rResp.espacios.map((x) => x.id), ['E-001'])

  // Pestañas ausentes no fallan y regresan vacías
  const soloEspacios = buscarAutorizado({ Espacios: datosMix.Espacios }, 'alamo')
  assert.equal(soloEspacios.espacios.length, 1)
  assert.deepEqual(soloEspacios.rutas, [])
  assert.deepEqual(soloEspacios.tareas, [])
  assert.deepEqual(soloEspacios.documentos, [])
  assert.equal(buscarAutorizado(datosMix, '   ').total, 0)
})

// 3. Resumen del proyecto sin inventar ceros en pestañas ausentes (UX-09)
test('construirResumenProyecto calcula hitos, miPendientePrincipal y omite tabs ausentes sin inventar ceros', () => {
  const hoy = new Date('2026-10-10T12:00:00')
  const completo = {
    Espacios: [{ id: 'E-001', nombre: 'Foro' }],
    Metas: [{ id: 'M-1', texto: 'Piloto 60d', responsable: 'Ana', fecha: '2026-11-01', estado: 'activa' }],
    Objetivos: [{ id: 'O-1', meta: 'M-1', texto: 'Validar nodo', responsable: 'Ana', fecha: '2026-10-20', estado: 'activo' }],
    Tareas: [
      { id: 'T-1', texto: 'Hecha', responsable: 'Ana Pérez', fecha: '2026-09-01', hecho: 'si', objetivo_id: 'O-1' },
      { id: 'T-2', texto: 'Futuro', responsable: 'Ana Pérez', fecha: '2026-10-25', hecho: 'no', objetivo_id: 'O-1' },
      { id: 'T-3', texto: 'Vencida urgente', responsable: 'Ana Pérez', fecha: '2026-10-05', hecho: 'no', objetivo_id: 'O-1' },
      { id: 'T-4', texto: 'De otra persona', responsable: 'Luis', fecha: '2026-10-01', hecho: 'no', objetivo_id: 'O-1' },
    ],
    Historial: [
      { fecha: '2026-10-09T10:00:00Z', usuario: 'Luis', tab: 'Espacios', llave: 'E-001', campo: 'm2', antes: '100', despues: '200' },
    ],
  }

  const res = construirResumenProyecto(completo, { nombre: 'Ana Pérez', rol: 'editor' }, hoy)
  assert.equal(res.disponible.tareas, true)
  assert.equal(res.disponible.historial, true)
  assert.equal(res.miPendientePrincipal?.id, 'T-3')
  assert.equal(res.misPendientes.length, 2)
  assert.equal(res.conteos.tareasVencidas, 2)
  assert.equal(res.cambiosRecientes.length, 1)
  assert.ok(res.tarjetas.some((c) => c.id === 'tareas'))
  assert.ok(res.tarjetas.some((c) => c.id === 'historial'))

  // Sin Tareas ni Historial (ej. rol restringido) -> omite tarjetas sin inventar ceros
  const sinOperativo = construirResumenProyecto({ Espacios: [{ id: 'E-001', nombre: 'Foro' }] }, { nombre: 'Invitado', rol: 'visor' }, hoy)
  assert.equal(sinOperativo.disponible.tareas, false)
  assert.equal(sinOperativo.disponible.historial, false)
  assert.equal(sinOperativo.miPendientePrincipal, null)
  assert.equal(sinOperativo.misPendientes, null)
  assert.equal(sinOperativo.cambiosRecientes, null)
  assert.equal('tareasPendientes' in sinOperativo.conteos, false)
  assert.equal('historial' in sinOperativo.conteos, false)
  assert.equal(sinOperativo.tarjetas.some((c) => c.id === 'tareas' || c.id === 'historial'), false)
  assert.deepEqual(sinOperativo.tarjetas.map((c) => c.id), ['espacios'])
})

// 4. Persistencia de última sección + portal-model.js (UX-09)
test('leerUltimaSeccion/guardarUltimaSeccion y contrato exacto de portal-model.js', () => {
  const prevLS = globalThis.localStorage
  try {
    const ls = crearStorageMock()
    globalThis.localStorage = ls

    assert.equal(guardarUltimaSeccion('editor:ana', 'resumen', ['mapa', 'resumen', 'plan']), true)
    assert.equal(ls._mapa.get('amalaya_ultima_seccion_v1:editor:ana'), 'resumen')
    assert.equal(leerUltimaSeccion('editor:ana', ['mapa', 'resumen']), 'resumen')
    assert.equal(leerUltimaSeccion('editor:ana', ['mapa']), null)

    // Rechaza inversionista, público y posibles tokens/códigos
    assert.equal(guardarUltimaSeccion('inversionista', 'reporte', ['reporte']), false)
    assert.equal(leerUltimaSeccion('inversionista'), null)
    assert.equal(guardarUltimaSeccion('publico', 'mapa', ['mapa']), false)
    assert.equal(guardarUltimaSeccion('LIGAADM1001ABCDEFGHJK', 'mapa', ['mapa']), false)
    assert.equal(guardarUltimaSeccion({ rol: 'inversionista', nombre: 'Inv' }, 'reporte', ['reporte']), false)
    assert.equal(guardarUltimaSeccion({ rol: 'editor', nombre: 'Ana', codigo: 'NO_GUARDAR_ESTE' }, 'plan', ['plan']), true)
    for (const k of ls._mapa.keys()) assert.equal(k.includes('NO_GUARDAR_ESTE'), false)

    // Modo privado que lanza error -> fail-safe sin excepción
    globalThis.localStorage = crearStorageMock({}, true)
    assert.equal(guardarUltimaSeccion('editor:ana', 'mapa', ['mapa']), false)
    assert.equal(leerUltimaSeccion('editor:ana', ['mapa']), null)
  } finally {
    globalThis.localStorage = prevLS
  }

  // Contrato portal-model.js
  assert.equal(PORTAL_BASE_COMMIT, 'm8-corte-final-2026-12-11')
  assert.deepEqual(PUBLIC_SECTIONS, ['mapa', 'capas', 'presentacion', 'seguimiento', 'observatorio', 'sistema'])
  assert.deepEqual(availableSections({ publicMode: true }).map((s) => s.id), PUBLIC_SECTIONS)
  assert.deepEqual(availableSections({ role: 'inversionista', data: { Espacios: [] }, models: true }).map((s) => s.id), ['reporte'])
  assert.equal(availableSections({ role: 'editor', data: null }).some((s) => s.id === 'resumen'), false)
  assert.equal(availableSections({ role: '', data: {} }).some((s) => s.id === 'resumen'), false)
  assert.equal(availableSections({ role: 'editor', data: {} }).some((s) => s.id === 'resumen'), true)
  assert.equal(SECTIONS.find((s) => s.id === 'resumen')?.icon, 'home')
  assert.equal(resolveSection('resumen', availableSections({ role: 'editor', data: {} })), 'resumen')
})

// 5. URLs seguras y persistencia de cámara (UX-11)
test('sanearIdUrl rechaza XSS/tokens y guardarCamara/leerCamaraGuardada funcionan en sessionStorage', () => {
  assert.equal(sanearIdUrl('E-001'), 'E-001')
  assert.equal(sanearIdUrl('foro_principal_2'), 'foro_principal_2')

  const credKeyA = ['codigo', 'acceso'].join('_')
  const credKeyB = ['liga', 'token'].join('_')
  for (const malo of [
    '<script>alert(1)</script>',
    'javascript:alert(1)',
    'E-001" onclick="x',
    '../secreto',
    'E-001?t=123',
    'E'.repeat(33),
    '',
    '   ',
    null,
    undefined,
    123,
    credKeyA,
    credKeyB,
    'LIGAADM1001ABCDEFGHJK',
  ]) {
    assert.equal(sanearIdUrl(malo), null, `Debe rechazar: ${String(malo)}`)
  }

  const prevSS = globalThis.sessionStorage
  try {
    const ss = crearStorageMock()
    globalThis.sessionStorage = ss
    assert.equal(guardarCamara({ center: [-110.954, 29.076], zoom: 16.5, pitch: 52, bearing: -18 }), true)
    const cam = leerCamaraGuardada()
    assert.deepEqual(cam, { center: [-110.954, 29.076], zoom: 16.5, pitch: 52, bearing: -18 })
    assert.equal(guardarCamara({ center: [999, 29], zoom: 16, pitch: 40, bearing: 0 }), false)
    assert.equal(guardarCamara({ center: [-110.9, 29], zoom: NaN, pitch: 40, bearing: 0 }), false)

    globalThis.sessionStorage = crearStorageMock({}, true)
    assert.equal(guardarCamara({ center: [-110.9, 29], zoom: 16, pitch: 40, bearing: 0 }), false)
    assert.equal(leerCamaraGuardada(), null)
  } finally {
    globalThis.sessionStorage = prevSS
  }

  const navSrc = leer('src/usePortalNavigation.js')
  assert.ok(navSrc.includes("||'mapa'"), 'usePortalNavigation.js debe conservar literal ||\'mapa\'')
  assert.ok(navSrc.includes('export function useEspacioUrl'), 'usePortalNavigation.js debe exportar useEspacioUrl')
})

// 6. Presets 3D (UX-16)
test('PRESETS_MAPA_3D es determinista, congelado, usa llaves exactas de CAPAS_DEF y no muta al aplicar', () => {
  assert.equal(Object.isFrozen(PRESETS_MAPA_3D), true)
  assert.deepEqual(PRESETS_MAPA_3D.map((p) => p.id), ['proyecto', 'ciudad', 'comparar', 'presentacion'])
  const llavesEsperadas = Object.keys(CAPAS_MAPA_DEF).sort()
  assert.deepEqual(llavesEsperadas, [
    'auditoriaPac', 'calco', 'catalogoPac', 'ciudad', 'espacios', 'expansionPac',
    'lamina', 'modelos', 'nucleo', 'pac', 'recorrido', 'rutas', 'satelite',
  ])

  for (const p of PRESETS_MAPA_3D) {
    assert.equal(Object.isFrozen(p), true)
    assert.equal(Object.isFrozen(p.capas), true)
    assert.deepEqual(Object.keys(p.capas).sort(), llavesEsperadas)
    assert.ok(p.descripcion.length > 10)
  }

  const pProy = aplicarPresetMapa('proyecto')
  assert.deepEqual(pProy.capas, CAPAS_MAPA_DEF)
  assert.equal(pProy.tema, 'lamina')
  assert.equal(pProy.escenario, 'actual')

  const pCiu = aplicarPresetMapa('ciudad')
  assert.equal(pCiu.escenario, 'actual')
  assert.equal(pCiu.capas.ciudad, true)
  assert.equal(pCiu.capas.satelite, true)
  assert.equal(pCiu.capas.pac, true)
  assert.equal(pCiu.capas.nucleo, true)
  assert.equal(pCiu.capas.espacios, false)
  assert.equal(pCiu.capas.expansionPac, false)

  const pComp = aplicarPresetMapa('comparar')
  assert.equal(pComp.escenario, 'amalaya')
  assert.equal(pComp.capas.auditoriaPac, true)
  assert.equal(pComp.capas.ciudad, true)
  assert.match(`${pComp.descripcion} ${pComp.nota}`, /conceptual/i)
  assert.match(`${pComp.descripcion} ${pComp.nota}`, /no modifica.*Sheet/i)

  const pPres = aplicarPresetMapa('presentacion')
  for (const k of ['pac', 'nucleo', 'expansionPac', 'modelos', 'espacios', 'rutas']) {
    assert.equal(pPres.capas[k], true, `presentacion debe encender ${k}`)
  }
  assert.equal(pPres.capas.auditoriaPac, false)
  assert.equal(pPres.capas.calco, false)

  // Mutar el retorno no muta el preset congelado
  pProy.capas.ciudad = true
  assert.equal(PRESETS_MAPA_3D[0].capas.ciudad, false)
})

// 7. Síntesis de ficha UX-18: jamás deduce responsable desde Historial
test('construirSintesisFicha ignora editores en Historial cuando falta espacio.responsable', () => {
  const espacioSinResp = {
    id: 'E-001',
    nombre: 'Foro Amalaya',
    tipo: 'venue',
    estado_desarrollo: 'proyecto',
    m2: '1200',
    descripcion: 'Foro principal',
  }
  const datosConHist = {
    Archivos: [
      { id: 'A-1', espacio_id: 'E-001', tipo: 'foto', nombre: 'f1.jpg' },
      { id: 'A-2', espacio_id: 'E-001', tipo: 'foto', nombre: 'f2.jpg' },
      { id: 'A-3', espacio_id: 'E-001', tipo: 'documento', nombre: 'd1.pdf' },
    ],
    Factores: [],
    Finanzas_Lineas: [],
    Historial: [
      { fecha: '2026-12-10T10:00:00Z', usuario: 'Editor Que No Es Responsable', tab: 'Espacios', llave: 'E-001', campo: 'm2', antes: '1000', despues: '1200' },
    ],
  }

  const s1 = construirSintesisFicha(espacioSinResp, datosConHist)
  assert.equal(s1.tieneResponsable, false)
  assert.equal(s1.responsable, 'Sin responsable asignado')
  assert.equal(s1.tipo, 'Foro')
  assert.equal(s1.etapa, 'proyecto')
  assert.deepEqual(s1.evidencia, { fotos: 2, documentos: 1, modelo3d: true })
  assert.equal(s1.proximaAccion.destino, 'factores')

  const s2 = construirSintesisFicha({ ...espacioSinResp, responsable: 'Arq. Valeria Ruiz' }, datosConHist)
  assert.equal(s2.tieneResponsable, true)
  assert.equal(s2.responsable, 'Arq. Valeria Ruiz')
})

// 8. MOAC filtros y conteo de alertas (UX-22)
test('filtrarTareasMoac y contarAlertasMoac filtran y cuentan alertas exactas', () => {
  const hoy = new Date('2026-10-10T12:00:00')
  const objetivos = [{ id: 'O-1', texto: 'Cerrar nodo' }]
  const tareas = [
    { id: 'T-1', espacio_id: 'E-001', texto: 'Vencida mía', responsable: 'Sofía Ruiz', fecha: '2026-10-01', hecho: 'no', objetivo_id: 'O-1' },
    { id: 'T-2', espacio_id: 'E-001', texto: 'Sin resp', responsable: '', fecha: '2026-10-12', hecho: 'no', objetivo_id: '' },
    { id: 'T-3', espacio_id: 'E-002', texto: 'Hecha mía', responsable: 'Sofía Ruiz', fecha: '2026-09-15', hecho: 'si', objetivo_id: 'O-1' },
    { id: 'T-4', espacio_id: 'E-002', texto: 'Vencida otro', responsable: 'Carlos', fecha: '2026-10-02', hecho: 'no', objetivo_id: 'O-borrado' },
  ]

  const alertas = contarAlertasMoac(tareas, objetivos, hoy, 'sofia ruiz')
  assert.deepEqual(alertas, { vencidas: 2, sinResponsable: 1, sinObjetivo: 2, mias: 1 })
  assert.deepEqual(contarAlertasMoac(tareas, objetivos, hoy), { vencidas: 2, sinResponsable: 1, sinObjetivo: 2, mias: 0 })

  assert.deepEqual(filtrarTareasMoac(tareas, { semaforo: 'rojo' }, hoy).map((t) => t.id), ['T-1', 'T-4'])
  assert.deepEqual(filtrarTareasMoac(tareas, { responsable: '__sin' }, hoy).map((t) => t.id), ['T-2'])
  assert.deepEqual(filtrarTareasMoac(tareas, { espacioId: 'E-001' }, hoy).map((t) => t.id), ['T-1', 'T-2'])
  assert.deepEqual(
    filtrarTareasMoac(tareas, { soloMias: true, soloPendientes: true, usuario: 'Sofía Ruiz' }, hoy).map((t) => t.id),
    ['T-1'],
  )
})

// 9. UX-15: Biblioteca3D unifica etiquetas del Addendum y conserva módulo al cambiar de vista
await testAsync('UX-15: Biblioteca3D.jsx unifica Isométrico, Fachadas A–D y Azoteas conservando selección', async () => {
  const mr = crearMiniReact()
  const manifest = {
    version: 1,
    modulos: [
      { id: '01', nombre: 'Foro Amalaya', nota: 'Nota 01', glb: 'modulos/01/modelo.glb', obj: 'modulos/01/modelo.obj', mtl: 'modulos/01/modelo.mtl', lamina: 'modulos/01/lamina.png' },
      { id: '04', nombre: 'Pabellón Sur', nota: 'Nota 04', glb: 'modulos/04/modelo.glb', obj: 'modulos/04/modelo.obj', mtl: 'modulos/04/modelo.mtl', lamina: 'modulos/04/lamina.png' },
    ],
  }
  const mod = cargarModuloJsx('src/componentes/Biblioteca3D.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../config.js': { BASE: '/amalaya-board/' },
    '../modelos3d.js': { urlActivo: (b, p) => `${b}activos3d/${p}` },
    fetch: async () => ({ ok: true, json: async () => manifest }),
  })
  const Biblioteca3D = mod.default
  assert.deepEqual([...mod.VISTAS_MODULO_3D.map((v) => v.etiqueta)], ['Isométrico', 'Fachadas A–D', 'Azoteas'])

  mr.render(Biblioteca3D, {})
  mr.flushEffects()
  await new Promise((r) => setTimeout(r, 0))

  let tree = mr.render(Biblioteca3D, {})
  let nodos = nodosDe(tree)
  const botones = nodos.filter((n) => n.type === 'button')
  assert.deepEqual(botones.map((b) => textoDe(b)), ['Isométrico', 'Fachadas A–D', 'Azoteas'])
  assert.equal(botones[0].props['aria-pressed'], true)

  // Cambiar a módulo 04 y verificar conservación al alternar vistas
  const select = nodos.find((n) => n.type === 'select')
  assert.ok(select, 'Debe existir selector de módulo')
  select.props.onChange({ target: { value: '04' } })

  tree = mr.render(Biblioteca3D, {})
  nodos = nodosDe(tree)
  assert.equal(nodos.find((n) => n.type === 'select').props.value, '04')
  assert.ok(nodos.some((n) => n.type === 'iframe' && String(n.props.src).includes('modulo=04')))

  // Cambiar a Fachadas A–D conserva módulo 04
  nodos.find((n) => n.type === 'button' && textoDe(n) === 'Fachadas A–D').props.onClick()
  tree = mr.render(Biblioteca3D, {})
  nodos = nodosDe(tree)
  assert.equal(nodos.find((n) => n.type === 'select').props.value, '04')
  assert.equal(nodos.find((n) => n.type === 'button' && textoDe(n) === 'Fachadas A–D').props['aria-pressed'], true)
  const imgsFachadas = nodos.filter((n) => n.type === 'img').map((n) => n.props.src)
  assert.deepEqual(imgsFachadas, [
    '/amalaya-board/activos3d/modulos/04/alzado_A.png',
    '/amalaya-board/activos3d/modulos/04/alzado_B.png',
    '/amalaya-board/activos3d/modulos/04/alzado_C.png',
    '/amalaya-board/activos3d/modulos/04/alzado_D.png',
  ])

  // Cambiar a Azoteas conserva módulo 04
  nodos.find((n) => n.type === 'button' && textoDe(n) === 'Azoteas').props.onClick()
  tree = mr.render(Biblioteca3D, {})
  nodos = nodosDe(tree)
  assert.equal(nodos.find((n) => n.type === 'select').props.value, '04')
  const imgsAzotea = nodos.filter((n) => n.type === 'img').map((n) => n.props.src)
  assert.deepEqual(imgsAzotea, ['/amalaya-board/activos3d/modulos/04/azotea.png'])

  // Cambiar de módulo desde Azoteas no fuerza reinicio de vista
  nodos.find((n) => n.type === 'select').props.onChange({ target: { value: '01' } })
  tree = mr.render(Biblioteca3D, {})
  nodos = nodosDe(tree)
  assert.equal(nodos.find((n) => n.type === 'select').props.value, '01')
  assert.equal(nodos.find((n) => n.type === 'button' && textoDe(n) === 'Azoteas').props['aria-pressed'], true)
  assert.deepEqual(nodos.filter((n) => n.type === 'img').map((n) => n.props.src), ['/amalaya-board/activos3d/modulos/01/azotea.png'])
})

// 10. UX-19 & UX-20: Expediente con filtros/vigencia y subidas claras en FichaEspacio.jsx
await testAsync('UX-19 y UX-20: FichaEspacio.jsx filtra expediente, marca Vigente, Privado/Público y etapas reales de subida', async () => {
  const mr = crearMiniReact()
  const archivos = [
    { id: 'A-1', espacio_id: 'E-001', tipo: 'cara', nombre: 'Artista Demo', file_id: 'local:demo.jpg', privado: 'no', fecha: '2026-09-01' },
    { id: 'A-2', espacio_id: 'E-001', tipo: 'documento', nombre: 'contrato-v1.pdf', file_id: 'F-C1', privado: 'si', fecha: '2026-09-10' },
    { id: 'A-3', espacio_id: 'E-001', tipo: 'documento', nombre: 'contrato-v2.pdf', file_id: 'F-C2', privado: 'si', fecha: '2026-10-15' },
    { id: 'A-4', espacio_id: 'E-001', tipo: 'documento', nombre: 'planta-baja.dwg', file_id: 'F-P1', privado: 'si', fecha: '2026-10-12' },
    { id: 'A-5', espacio_id: 'E-001', tipo: 'documento', nombre: 'volumen-foro.glb', file_id: 'F-M1', privado: 'si', fecha: '2026-10-11' },
    { id: 'A-6', espacio_id: 'E-001', tipo: 'documento', nombre: 'reporte-oct.pdf', file_id: 'F-R1', privado: 'si', fecha: '2026-10-08' },
    { id: 'A-7', espacio_id: 'E-001', tipo: 'foto', nombre: 'fachada-dia.jpg', file_id: 'F-F1', privado: 'no', fecha: '2026-10-20' },
  ]
  const datosMock = {
    Espacios: [{ id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue', m2: '1200', descripcion: 'Foro', estado_desarrollo: 'proyecto', responsable: 'Arq. Valeria' }],
    Archivos: archivos,
    Factores: [],
    Finanzas_Lineas: [],
    Tareas: [],
    Conocimientos: [],
    Historial: [],
  }
  const subidasLog = []
  const descargasLog = []
  let resolverSubida = null
  const mockDatos = {
    sesion: { rol: 'editor', nombre: 'Editor' },
    datos: datosMock,
    modo: 'vivo',
    editarFila() {},
    crearFila: async () => ({ id: 'X' }),
    borrarFila: async () => true,
    subirArchivo: (espacioId, file, privado) => {
      subidasLog.push({ espacioId, nombre: file.name, privado })
      return new Promise((resolve) => { resolverSubida = () => resolve({ id: 'A-NEW', espacio_id: espacioId, nombre: file.name, privado: privado ? 'si' : 'no', fecha: '2026-12-13' }) })
    },
    verArchivo: async (fid) => {
      descargasLog.push(fid)
      return { nombre: 'doc.pdf', mime: 'application/pdf', base64: Buffer.from('ok').toString('base64') }
    },
  }
  const linksCreados = []
  const mockDoc = {
    getElementById: () => null,
    createElement: () => ({ click() { linksCreados.push(true) } }),
  }
  const origURL = { createObjectURL: globalThis.URL.createObjectURL, revokeObjectURL: globalThis.URL.revokeObjectURL }
  globalThis.URL.createObjectURL = () => 'blob:test'
  globalThis.URL.revokeObjectURL = () => {}

  try {
    const mod = cargarModuloJsx('src/componentes/FichaEspacio.jsx', {
      __h: mr.h,
      __Frag: mr.Fragment,
      react: mr.api,
      '../config.js': { BASE: '/amalaya-board/' },
      '../recintos.js': { ARTISTAS_SONORA: [], FUENTE_RECINTO: 'recinto' },
      '../datos.jsx': { usarDatos: () => mockDatos },
      '../roles.js': { puedeEditarRol: () => true },
      '../tipos.js': { nombreTipo: () => 'Foro' },
      '../confianza.js': { confianzaEspacio: () => ({}), nombreNivel: () => '', NIVELES: {} },
      './Factores.jsx': Object.assign(() => null, { EstadoGuardado: () => null }),
      './ImagenDrive.jsx': () => null,
      './Glifos.jsx': { GLIFO_TIPO: { otro: () => null, venue: () => null } },
      '../calc.js': { m2Construidos: () => ({ m2c: 1200, cos: null, pisos: null }), resumenEspacio: () => ({ utilidad: 0 }) },
      '../avance.js': { nivelAvance: () => 3, nombreEstado: () => 'proyecto' },
      '../formato.js': { moneda: (n) => `$${n}`, monedaCorta: (n) => `$${n}`, fechaHora: () => 'hoy' },
      '../compartir.js': { compartirCard() {} },
      '../ux-p1.js': { construirSintesisFicha },
      '../modelos3d.js': { BIBLIOTECA_3D: false, moduloDeEspacio: () => null },
      '../territorio.js': { MODULOS: [], zonasDeEspacio: () => [] },
      '../ficha-cuadra.js': { CUADRA_IDS: [], normalizarIdCuadra: () => '', resolverVinculo3DEspacio: () => null, urlIdentificar3D: () => '#' },
      document: mockDoc,
    })

    // Helpers puros UX-19 & UX-20
    assert.deepEqual([...mod.FILTROS_EXPEDIENTE], ['Todos', 'Modelos', 'Planos', 'Fotos', 'Contratos', 'Reportes'])
    assert.equal(mod.clasificarArchivoExpediente({ nombre: 'volumen-foro.glb', tipo: 'documento' }), 'Modelos')
    assert.equal(mod.clasificarArchivoExpediente({ nombre: 'modelo-3d.pdf', tipo: 'documento' }), 'Modelos')
    assert.equal(mod.clasificarArchivoExpediente({ nombre: 'planta-baja.dwg', tipo: 'documento' }), 'Planos')
    assert.equal(mod.clasificarArchivoExpediente({ nombre: 'plano-arquitectonico.pdf', tipo: 'documento' }), 'Planos')
    assert.equal(mod.clasificarArchivoExpediente({ nombre: 'contrato-modelo.pdf', tipo: 'documento' }), 'Contratos')
    assert.equal(mod.clasificarArchivoExpediente({ nombre: 'corrida-2026.xlsx', tipo: 'documento' }), 'Reportes')
    assert.equal(mod.clasificarArchivoExpediente({ nombre: 'fachada.jpg', tipo: 'foto' }), 'Fotos')
    assert.equal(mod.esArchivoPrivado({ tipo: 'documento', privado: 'si' }), true)
    assert.equal(mod.esArchivoPrivado({ tipo: 'foto', privado: 'no' }), false)
    assert.equal(mod.formatearTamanoArchivo(512), '0.5 KB')
    assert.equal(mod.formatearTamanoArchivo(45056), '44 KB')
    assert.equal(mod.formatearTamanoArchivo(2621440), '2.5 MB')
    assert.equal(mod.DESTINO_SUBIDA.privado, 'Privado · solo equipo autorizado')
    assert.equal(mod.DESTINO_SUBIDA.publico, 'Público del espacio')
    assert.deepEqual([...mod.ETAPAS_SUBIDA], ['Preparando…', 'Enviando…', 'Registrando…'])

    const exp = mod.prepararExpedienteEspacio(archivos, 'E-001')
    assert.equal(exp.items.some((x) => x.archivo.tipo === 'cara'), false, 'cara no entra al expediente')
    assert.equal(exp.items.find((x) => x.archivo.id === 'A-3')?.vigente, true, 'contrato más reciente vigente')
    assert.equal(exp.items.find((x) => x.archivo.id === 'A-2')?.vigente, false, 'contrato previo no vigente')
    assert.equal(exp.items.find((x) => x.archivo.id === 'A-4')?.vigente, true)
    assert.equal(exp.items.find((x) => x.archivo.id === 'A-5')?.vigente, true)
    assert.equal(exp.items.find((x) => x.archivo.id === 'A-6')?.vigente, true)
    assert.equal(exp.items.find((x) => x.archivo.id === 'A-7')?.vigente, true)
    assert.equal(exp.items.find((x) => x.archivo.id === 'A-7')?.privado, false)

    // Renderizar FichaEspacio y validar Documentos + síntesis UX-18 intacta
    const FichaEspacio = mod.default
    let tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    let nodos = nodosDe(tree)
    assert.ok(nodos.some((n) => n.props?.['data-ux'] === 'sintesis-ficha'), 'UX-18 debe seguir presente')
    nodos.find((n) => n.props?.role === 'tab' && textoDe(n) === 'Documentos').props.onClick()

    tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    nodos = nodosDe(tree)
    const expDiv = nodos.find((n) => n.props?.['data-ux'] === 'expediente-documentos')
    assert.ok(expDiv, 'Debe renderizar expediente-documentos')
    const txtExp = textoDe(expDiv)
    for (const chip of ['Todos', 'Modelos', 'Planos', 'Fotos', 'Contratos', 'Reportes']) {
      assert.ok(txtExp.includes(chip), `Debe mostrar chip ${chip}`)
    }
    assert.ok(txtExp.includes('Vigente'), 'Debe mostrar insignia Vigente')
    assert.ok(txtExp.includes('Privado') && txtExp.includes('Público'), 'Debe distinguir Privado y Público')
    assert.ok(txtExp.includes('Privado · solo equipo autorizado'), 'Debe mostrar destino explícito privado')

    // Probar descarga existente
    const btnDesc = nodosDe(expDiv).find((n) => n.type === 'button' && n.props?.title === 'Descargar')
    await btnDesc.props.onClick()
    assert.equal(descargasLog.length, 1, 'Descarga debe invocar verArchivo')
    assert.equal(linksCreados.length, 1, 'Descarga debe disparar descarga Blob')

    // Probar filtro Contratos
    nodosDe(expDiv).find((n) => n.type === 'button' && textoDe(n).startsWith('Contratos')).props.onClick()
    tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    const txtContratos = textoDe(nodosDe(tree).find((n) => n.props?.['data-ux'] === 'expediente-documentos'))
    assert.ok(txtContratos.includes('contrato-v2.pdf') && txtContratos.includes('contrato-v1.pdf'))
    assert.equal(txtContratos.includes('planta-baja.dwg'), false)

    // Probar UX-20 subida en Documentos: Preparando… -> Enviando… -> Registrando… sin barra de %
    const expContratos = nodosDe(tree).find((n) => n.props?.['data-ux'] === 'expediente-documentos')
    const inputDoc = nodosDe(expContratos).find((n) => n.type === 'input' && n.props?.type === 'file')
    const promesaDoc = inputDoc.props.onChange({
      target: {
        value: 'x',
        files: [{ name: 'contrato-v3.pdf', size: 2621440, type: 'application/pdf', slice: () => ({ arrayBuffer: async () => new ArrayBuffer(4) }) }],
      },
    })
    tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    let estadoSub = nodosDe(tree).find((n) => n.props?.['data-ux'] === 'estado-subida')
    assert.ok(textoDe(estadoSub).includes('contrato-v3.pdf'))
    assert.ok(textoDe(estadoSub).includes('2.5 MB'))
    assert.ok(textoDe(estadoSub).includes('Privado · solo equipo autorizado'))
    assert.ok(textoDe(estadoSub).includes('Preparando…'))
    assert.equal(nodosDe(estadoSub).some((n) => n.type === 'progress'), false, 'Sin barra <progress> falsa')
    assert.equal(textoDe(estadoSub).includes('%'), false, 'Sin porcentaje falso')

    await new Promise((r) => setTimeout(r, 45))
    tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    estadoSub = nodosDe(tree).find((n) => n.props?.['data-ux'] === 'estado-subida')
    assert.equal(nodosDe(estadoSub).find((n) => n.type === 'li' && textoDe(n) === 'Enviando…')?.props.className.includes('border-oro'), true)

    resolverSubida()
    await promesaDoc
    tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    estadoSub = nodosDe(tree).find((n) => n.props?.['data-ux'] === 'estado-subida')
    assert.ok(textoDe(estadoSub).includes('Registrando…'))
    assert.ok(textoDe(estadoSub).includes('Listo · registrado en Privado · solo equipo autorizado'))
    assert.deepEqual(subidasLog[0], { espacioId: 'E-001', nombre: 'contrato-v3.pdf', privado: true })

    // Cambiar a pestaña Fotos y probar UX-20 público
    nodosDe(tree).find((n) => n.props?.role === 'tab' && textoDe(n) === 'Fotos').props.onClick()
    tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    nodos = nodosDe(tree)
    const fotosDiv = nodos.find((n) => n.props?.['data-ux'] === 'fotos-espacio')
    assert.ok(fotosDiv, 'Debe renderizar fotos-espacio')
    assert.ok(textoDe(fotosDiv).includes('Público del espacio'))
    const inputFoto = nodosDe(fotosDiv).find((n) => n.type === 'input' && n.props?.type === 'file')
    const promesaFoto = inputFoto.props.onChange({
      target: {
        value: 'x',
        files: [{ name: 'acceso-norte.jpg', size: 45056, type: 'image/jpeg', slice: () => ({ arrayBuffer: async () => new ArrayBuffer(4) }) }],
      },
    })
    await new Promise((r) => setTimeout(r, 45))
    resolverSubida()
    await promesaFoto
    tree = mr.render(FichaEspacio, { espacio: datosMock.Espacios[0], onCerrar() {} })
    const estadoFoto = nodosDe(tree).find((n) => n.props?.['data-ux'] === 'estado-subida')
    assert.ok(textoDe(estadoFoto).includes('acceso-norte.jpg'))
    assert.ok(textoDe(estadoFoto).includes('44 KB'))
    assert.ok(textoDe(estadoFoto).includes('Público del espacio'))
    assert.equal(subidasLog[1].privado, false)
  } finally {
    globalThis.URL.createObjectURL = origURL.createObjectURL
    globalThis.URL.revokeObjectURL = origURL.revokeObjectURL
  }
})

// 11. UX-23: Mapa.jsx alterna ficha móvil compacta (48dvh) / expandida (90dvh) en 1 toque y restablece al cerrar
test('UX-23: Mapa.jsx ofrece botón sm:hidden Expandir/Compactar ficha con aria-expanded y reset al cerrar', () => {
  const mr = crearMiniReact()
  const ManijaSheet = () => mr.h('manija-sheet-stub', {})
  const FichaEspacio = () => null
  const mod = cargarModuloJsx('src/componentes/Mapa.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: { rol: 'visor' },
        datos: { Espacios: [{ id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue' }], Rutas: [], Paradas: [] },
        modo: 'vivo',
        editarFila() {},
        crearFila: async () => ({}),
      }),
    },
    '../roles.js': { puedeEditarRol: () => false },
    '../tipos.js': { TIPOS: [] },
    '../usarDialogo.js': { usarDialogo: () => ({ current: null }) },
    './FichaEspacio.jsx': FichaEspacio,
    './ManijaSheet.jsx': ManijaSheet,
    './Peticiones.jsx': () => null,
    './Rutas.jsx': { BarraRutas: () => null, Recorrido: () => null, leerPuntos: () => [], guardarRuta: () => '' },
    './Mapa3D.jsx': () => null,
    './RecorridoModelo.jsx': () => null,
  })
  const Mapa = mod.default
  let tree = mr.render(Mapa, { espacioAbiertoId: 'E-001', onCambioEspacio() {} })
  mr.flushEffects()
  let aside = nodosDe(tree).find((n) => n.type === 'aside')
  assert.ok(aside.props.className.includes('max-h-[48dvh]'), 'Debe iniciar en altura compacta 48dvh')
  assert.equal(aside.props.className.includes('max-h-[90dvh]'), false)

  let btnExpandir = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Expandir ficha'))
  assert.ok(btnExpandir, 'Debe existir botón Expandir ficha')
  assert.equal(btnExpandir.props['aria-expanded'], false)
  const barraMovil = nodosDe(tree).find((n) => n.type === 'div' && String(n.props.className).includes('sm:hidden') && nodosDe(n).some((c) => c.type === 'manija-sheet-stub') && nodosDe(n).some((c) => c === btnExpandir))
  assert.ok(barraMovil, 'Botón debe estar en contenedor sm:hidden junto a ManijaSheet')

  // Tocar para expandir
  btnExpandir.props.onClick()
  tree = mr.render(Mapa, { espacioAbiertoId: 'E-001', onCambioEspacio() {} })
  aside = nodosDe(tree).find((n) => n.type === 'aside')
  assert.ok(aside.props.className.includes('max-h-[90dvh]'), 'Debe pasar a 90dvh al expandir')
  btnExpandir = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Compactar ficha'))
  assert.ok(btnExpandir)
  assert.equal(btnExpandir.props['aria-expanded'], true)

  // Cerrar ficha restablece a compacta al reabrir
  mr.render(Mapa, { espacioAbiertoId: null, onCambioEspacio() {} })
  mr.flushEffects()
  tree = mr.render(Mapa, { espacioAbiertoId: 'E-001', onCambioEspacio() {} })
  aside = nodosDe(tree).find((n) => n.type === 'aside')
  assert.ok(aside.props.className.includes('max-h-[48dvh]'), 'Al cerrar debe restablecer a compacta 48dvh')
  assert.equal(nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Expandir ficha')).props['aria-expanded'], false)
})

// 12. Careta estricta + compilación JSX de todos los .jsx nuevos/modificados con esbuild
const { createHash } = await import('node:crypto')
const { semaforo: realSemaforo } = await import('../src/moac.js')
test('Todos los archivos nuevos y editados cumplen careta estricta y compilan JSX limpio con esbuild', () => {
  const jsxArchivos = [
    'src/componentes/ResumenProyecto.jsx',
    'src/componentes/BuscadorGlobal.jsx',
    'src/App.jsx',
    'src/componentes/Encabezado.jsx',
    'src/componentes/PortalShell.jsx',
    'src/componentes/Mapa.jsx',
    'src/componentes/Mapa3D.jsx',
    'src/componentes/FichaEspacio.jsx',
    'src/componentes/Biblioteca3D.jsx',
    'src/componentes/PlanAccion.jsx',
  ]
  const todosArchivos = [
    'src/ux-p1.js',
    'src/portal-model.js',
    'src/usePortalNavigation.js',
    'src/moac.js',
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
    const src = leer(rel)
    const out = transformSync(src, {
      loader: 'jsx',
      jsx: 'automatic',
      format: 'esm',
      sourcefile: rel,
    })
    assert.ok(out.code.length > 0, `${rel} debe transformar correctamente`)
  }
})

// 13. ResumenProyecto renderiza sin colisión de Map y filtra Historial por pestañas seguras
test('ResumenProyecto renderiza con new Map() intacto y filtra Usuarios/Predios del Historial', () => {
  const mr = crearMiniReact()
  const mod = cargarModuloJsx('src/componentes/ResumenProyecto.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: { nombre: 'Ana', rol: 'visor' },
        datos: {
          Espacios: [{ id: 'E-001', nombre: 'Foro', tipo: 'recinto', avance: 'en_curso', presupuesto: 100 }],
          Finanzas_Lineas: [{ id: 'F-1', monto: 500 }],
          Historial: [
            { fecha: '2026-12-13', usuario: 'Ana', tab: 'Usuarios', llave: 'U-003', campo: 'rol', antes: 'visor', despues: 'ADM1234ABC' },
            { fecha: '2026-12-13', usuario: 'Ana', tab: 'Predios', llave: 'P-01', campo: 'notas', antes: 'X', despues: 'Y' },
            { fecha: '2026-12-13', usuario: 'Ana', tab: 'TabInexistente', llave: 'X-1', campo: 'algo', antes: '1', despues: '2' },
            { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'estado', antes: 'idea', despues: 'en_obra' },
          ],
        },
      }),
    },
    '../ux-p1.js': { construirResumenProyecto },
    '../moac.js': { semaforo: realSemaforo },
    '../formato.js': { fechaHora: (f) => String(f || '') },
    '../tipos.js': { nombreTipo: (t) => String(t || '') },
    '../avance.js': { nombreEstado: (e) => String(e || '') },
  })
  const ResumenProyecto = mod.default
  const tree = mr.render(ResumenProyecto, {
    secciones: [{ id: 'mapa', label: 'Mapa' }],
    onNavegar() {},
    onAbrirEspacio() {},
    onAbrirBuscador() {},
  })
  const txt = textoDe(tree)
  assert.ok(txt.includes('Resumen'))
  assert.ok(txt.includes('Abrir mapa 3D'))
  assert.equal(txt.includes('ADM1234ABC'), false, 'No debe filtrar fila de Usuarios al DOM')
  assert.equal(txt.includes('Predios'), false, 'No debe filtrar fila de Predios al DOM')

  const resumen = construirResumenProyecto(
    {
      Espacios: [{ id: 'E-001', nombre: 'Foro' }],
      Historial: [
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Usuarios', llave: 'U-003', campo: 'rol', antes: 'visor', despues: 'admin' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Predios', llave: 'P-01', campo: 'notas', antes: 'a', despues: 'b' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: '', llave: 'E-001', campo: 'notas', antes: 'a', despues: 'b' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'cred_token_1', campo: 'notas', antes: 'a', despues: 'b' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'notas', antes: 'a', despues: 'COD1234X' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'notas', antes: 'a', despues: 'AB12' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: '12345678', campo: 'notas', antes: 'a', despues: 'b' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'notas', antes: 'a', despues: '12345678' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'notas', antes: 'a', despues: '123-456.' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'código', antes: 'a', despues: 'b' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'notas', antes: 'a', despues: 'El código cambió' },
        { fecha: '2026-12-13', usuario: 'U-001', tab: 'Espacios', llave: 'E-001', campo: 'notas', antes: 'a', despues: 'b' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'u-003', campo: 'notas', antes: 'U-003', despues: 'PD-01' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'p-01', campo: 'notas', antes: 'a', despues: 'Ver docs.google.com' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'campo_mixto', antes: ['liga', 'token'].join('_'), despues: ['codigo', 'acceso'].join('_') },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'enlace', antes: '', despues: 'https://drive.google.com/uc?id=1AbCdEfGhIjKlMn' },
        { fecha: '2026-12-13', usuario: 'Admin', tab: 'Espacios', llave: 'E-001', campo: 'm2', antes: '1200000 m2', despues: '1500000 m2' },
        { fecha: '2026-12-13', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'estado', antes: 'idea', despues: 'en_obra' },
      ],
    },
    { nombre: 'Ana', rol: 'visor' },
    new Date('2026-12-13T12:00:00Z'),
  )
  assert.equal(resumen.conteos.historial, 2)
  assert.equal(resumen.cambiosRecientes.length, 2)
  assert.equal(resumen.cambiosRecientes[0].tab, 'Espacios')
  assert.equal(resumen.cambiosRecientes[1].usuario, 'Admin')
  assert.equal(resumen.cambiosRecientes[1].despues, '1500000 m2')
})

// 14. sanearIdUrl rechaza códigos de acceso/tokens alfanuméricos de 8..20+ caracteres
test('sanearIdUrl rechaza formatos de código de acceso y token sin romper IDs reales', () => {
  assert.equal(sanearIdUrl('E-001'), 'E-001')
  assert.equal(sanearIdUrl('C1-13'), 'C1-13')
  assert.equal(sanearIdUrl('foro_principal_2'), 'foro_principal_2')
  assert.equal(sanearIdUrl('auditorio'), 'auditorio')
  for (const token of [
    'ADM1234ABC',
    '7EGURGW6MM7BVHZ28G2K',
    'aB3dE6gH9jK2mN5p',
    'aB3dE6gH9_jK2mN5pQ8rS1',
    'ab12cd34_ef56',
    'ADM-1234-XYZ',
    'tok_abc12345',
    '123456',
    'U-003',
    'p-01',
    'PD-01',
  ]) {
    assert.equal(sanearIdUrl(token), null, `Debe rechazar posible token/código: ${token}`)
  }
})

// 15. Visor no ve nombres ni conteos de archivos privados (FichaEspacio/BuscadorGlobal/Resumen) y URL pública limpia ?espacio=
await testAsync('Visor excluye nombres y conteos de archivos privados y URL pública limpia ?espacio=U-003', async () => {
  const mr = crearMiniReact()
  const linksVisor = []
  const fotosRendered = []
  const ImagenDriveStub = (p) => { fotosRendered.push(p.fileId); return null }
  const archivosSoloPrivado = [
    { id: 'A-PRIV', espacio_id: 'E-001', tipo: 'documento', nombre: 'contrato-confidencial.pdf', file_id: 'https://ejemplo.local/privado.pdf', privado: 'si', fecha: '2026-12-13' },
    { id: 'A-FOTO-PRIV', espacio_id: 'E-001', tipo: 'foto', nombre: 'foto-interna.jpg', file_id: 'https://ejemplo.local/privada.jpg', privado: 'si', fecha: '2026-12-13' },
  ]
  const archivosMix = [
    ...archivosSoloPrivado,
    { id: 'A-PUB', espacio_id: 'E-001', tipo: 'foto', nombre: 'vista-publica.jpg', file_id: 'https://ejemplo.local/publica.jpg', privado: 'no', fecha: '2026-12-13' },
  ]
  const datosVisor = {
    Espacios: [{ id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue', m2: '2442' }],
    Archivos: archivosMix,
    Factores: [],
    Finanzas_Lineas: [],
    Tareas: [],
    Conocimientos: [],
    Historial: [
      { fecha: '2026-12-13T10:00:00Z', usuario: 'Ana', tab: 'Archivos', llave: 'A-PRIV', campo: 'nombre', antes: 'archivo-viejo-privado.pdf', despues: 'archivo-nuevo-privado.pdf' },
      { fecha: '2026-12-13T10:05:00Z', usuario: 'Ana', tab: 'Espacios', llave: 'E-001', campo: 'nombre', antes: 'Viejo', despues: 'Foro Amalaya' },
    ],
  }
  const datosLlenadoSoloPriv = { ...datosVisor, Archivos: archivosSoloPrivado }
  let usarSoloPrivados = true
  const mod = cargarModuloJsx('src/componentes/FichaEspacio.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    '../config.js': { BASE: '/amalaya-board/' },
    '../recintos.js': { ARTISTAS_SONORA: [], FUENTE_RECINTO: 'recinto' },
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: { rol: 'visor', nombre: 'Invitado' },
        datos: usarSoloPrivados ? datosLlenadoSoloPriv : datosVisor,
        modo: 'vivo',
        editarFila() {},
        crearFila: async () => ({}),
        subirArchivo: async () => ({}),
        verArchivo: async () => { throw new Error('No debe llamar verArchivo para visor') },
      }),
    },
    '../roles.js': { puedeEditarRol: (r) => ['admin', 'master', 'editor'].includes(r) },
    '../tipos.js': { nombreTipo: () => 'Foro' },
    '../confianza.js': { confianzaEspacio: () => ({}), nombreNivel: () => '', NIVELES: {} },
    './Factores.jsx': Object.assign(() => null, { EstadoGuardado: () => null }),
    './ImagenDrive.jsx': ImagenDriveStub,
    './Glifos.jsx': { GLIFO_TIPO: { otro: () => null, venue: () => null } },
    '../calc.js': { m2Construidos: () => ({ m2c: 2442, cos: null, pisos: null }), resumenEspacio: () => ({ utilidad: 0 }) },
    '../avance.js': { nivelAvance: () => 3, nombreEstado: () => 'proyecto' },
    '../formato.js': { moneda: (n) => `$${n}`, monedaCorta: (n) => `$${n}`, fechaHora: () => 'hoy' },
    '../compartir.js': { compartirCard() {} },
    '../ux-p1.js': { construirSintesisFicha },
    '../modelos3d.js': { BIBLIOTECA_3D: false, moduloDeEspacio: () => null },
    '../territorio.js': { MODULOS: [], zonasDeEspacio: () => [] },
    '../ficha-cuadra.js': { CUADRA_IDS: [], normalizarIdCuadra: () => '', resolverVinculo3DEspacio: () => null, urlIdentificar3D: () => '#' },
    document: { getElementById: () => null, createElement: () => ({ click() { linksVisor.push(true) } }) },
  })
  const FichaEspacio = mod.default
  let tree = mr.render(FichaEspacio, { espacio: { id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue', m2: '2442' }, onCerrar() {} })
  assert.ok(textoDe(tree).includes('1 de 6'), 'Una foto privada no debe subir el llenado de 1 de 6 a 2 de 6 para visor')

  usarSoloPrivados = false
  tree = mr.render(FichaEspacio, { espacio: { id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue', m2: '2442' }, onCerrar() {} })
  assert.ok(textoDe(tree).includes('2 de 6'), 'Con foto pública sí avanza el llenado a 2 de 6')
  const txtSintesis = textoDe(nodosDe(tree).find((n) => n.props?.['data-ux'] === 'sintesis-ficha'))
  assert.ok(txtSintesis.includes('1 fotos · 0 docs'), `Síntesis visor no debe contar privados: ${txtSintesis}`)

  nodosDe(tree).find((n) => n.props?.role === 'tab' && textoDe(n) === 'Historial').props.onClick()
  tree = mr.render(FichaEspacio, { espacio: { id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue', m2: '2442' }, onCerrar() {} })
  const histTxt = textoDe(tree)
  assert.equal(histTxt.includes('archivo-viejo-privado.pdf'), false, 'Historial visor no debe mostrar nombre anterior de archivo privado')
  assert.equal(histTxt.includes('archivo-nuevo-privado.pdf'), false, 'Historial visor no debe mostrar nombre nuevo de archivo privado')
  assert.ok(histTxt.includes('Foro Amalaya'), 'Historial visor conserva cambios de Espacios')

  nodosDe(tree).find((n) => n.props?.role === 'tab' && textoDe(n) === 'Fotos').props.onClick()
  tree = mr.render(FichaEspacio, { espacio: { id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue' }, onCerrar() {} })
  assert.deepEqual(fotosRendered, ['https://ejemplo.local/publica.jpg'], 'Visor solo debe ver fotos no privadas')

  nodosDe(tree).find((n) => n.props?.role === 'tab' && textoDe(n) === 'Documentos').props.onClick()
  tree = mr.render(FichaEspacio, { espacio: { id: 'E-001', nombre: 'Foro Amalaya', tipo: 'venue' }, onCerrar() {} })
  const exp = nodosDe(tree).find((n) => n.props?.['data-ux'] === 'expediente-documentos')
  const txtExp = textoDe(exp)
  assert.equal(txtExp.includes('contrato-confidencial.pdf'), false, 'Visor no debe ver nombre de documento privado')
  assert.equal(txtExp.includes('foto-interna.jpg'), false, 'Visor no debe ver nombre de foto privada')
  assert.ok(txtExp.includes('vista-publica.jpg'), 'Visor sí conserva foto pública')
  assert.equal(linksVisor.length, 0)

  // BuscadorGlobal y construirResumenProyecto filtran privados al visor
  const mrBuscador = crearMiniReact()
  const modBusc = cargarModuloJsx('src/componentes/BuscadorGlobal.jsx', {
    __h: mrBuscador.h,
    __Frag: mrBuscador.Fragment,
    react: mrBuscador.api,
    'react-dom': { createPortal: (node) => node },
    '../datos.jsx': { usarDatos: () => ({ sesion: { rol: 'visor', nombre: 'Invitado' }, datos: datosVisor }) },
    '../usarDialogo.js': { usarDialogo: () => ({ current: null }) },
    '../ux-p1.js': { buscarAutorizado },
    '../tipos.js': { nombreTipo: () => 'Foro' },
    '../avance.js': { nombreEstado: () => 'proyecto' },
  })
  const BuscadorGlobal = modBusc.default
  let buscTree = mrBuscador.render(BuscadorGlobal, { abierto: true, onCerrar() {}, secciones: [{ id: 'mapa' }] })
  const inputBusc = nodosDe(buscTree).find((n) => n.type === 'input')
  inputBusc.props.onChange({ target: { value: 'contrato' } })
  buscTree = mrBuscador.render(BuscadorGlobal, { abierto: true, onCerrar() {}, secciones: [{ id: 'mapa' }] })
  assert.equal(textoDe(buscTree).includes('contrato-confidencial.pdf'), false, 'BuscadorGlobal no debe mostrar doc privado al visor')
  inputBusc.props.onChange({ target: { value: 'vista-publica' } })
  buscTree = mrBuscador.render(BuscadorGlobal, { abierto: true, onCerrar() {}, secciones: [{ id: 'mapa' }] })
  assert.ok(textoDe(buscTree).includes('vista-publica.jpg'), 'BuscadorGlobal sí muestra foto pública al visor')

  const resumenVisor = construirResumenProyecto(datosVisor, { nombre: 'Ana', rol: 'visor' })
  assert.equal(resumenVisor.conteos.archivos, 1, 'Resumen visor solo debe contar archivo no privado')
  assert.equal(resumenVisor.cambiosRecientes.length, 1, 'Resumen visor filtra Archivos y conserva Espacios')
  assert.equal(resumenVisor.cambiosRecientes[0].tab, 'Espacios')

  // Limpieza de ?espacio=U-003 incluso en navegador sin sesión (usePortalNavigation)
  const mrNav = crearMiniReact()
  const navLoc = { href: 'https://yodesarrollo.github.io/amalaya-board/?espacio=U-003', search: '?espacio=U-003' }
  const histLog = []
  const navHist = {
    replaceState: (_s, _t, u) => { navLoc.href = String(u); navLoc.search = new URL(navLoc.href).search; histLog.push(['replace', navLoc.href]) },
    pushState: (_s, _t, u) => { navLoc.href = String(u); navLoc.search = new URL(navLoc.href).search; histLog.push(['push', navLoc.href]) },
  }
  const navWin = { addEventListener() {}, removeEventListener() {}, scrollTo() {}, dispatchEvent() {} }
  const modNav = cargarModuloJsx('src/usePortalNavigation.js', {
    __h: mrNav.h,
    __Frag: mrNav.Fragment,
    react: mrNav.api,
    './ux-p1.js': { sanearIdUrl },
    window: navWin,
    location: navLoc,
    history: navHist,
    document: { querySelector: () => null, getElementById: () => null },
    requestAnimationFrame: () => 0,
  })
  let navApi = null
  const DummyPublico = () => {
    navApi = modNav.usePortalNavigation()
    return mrNav.h('div', {}, navApi[0])
  }
  mrNav.render(DummyPublico, {})
  mrNav.flushEffects()
  assert.equal(new URL(navLoc.href).searchParams.get('espacio'), null, 'usePortalNavigation sin sesión debe limpiar ?espacio=U-003 al montar')
  assert.equal(histLog[0][0], 'replace')

    navLoc.href = 'https://yodesarrollo.github.io/amalaya-board/?espacio=U-003'
    navLoc.search = '?espacio=U-003'
    navApi[1]('capas')
    assert.equal(new URL(navLoc.href).searchParams.get('espacio'), null, 'navigate sin sesión debe limpiar ?espacio=U-003 al navegar')
    assert.equal(new URL(navLoc.href).searchParams.get('seccion'), 'capas')

    navLoc.href = 'https://yodesarrollo.github.io/amalaya-board/?espacio=E-001&espacio=U-003'
    navLoc.search = '?espacio=E-001&espacio=U-003'
    modNav.limpiarEspacioInvalidoUrl()
    assert.deepEqual(new URL(navLoc.href).searchParams.getAll('espacio'), ['E-001'], 'Debe colapsar ?espacio=E-001&espacio=U-003 eliminando U-003')

    navLoc.href = 'https://yodesarrollo.github.io/amalaya-board/?espacio=E-001&espacio=U-003'
    navLoc.search = '?espacio=E-001&espacio=U-003'
    navApi[1]('presentacion')
    assert.deepEqual(new URL(navLoc.href).searchParams.getAll('espacio'), ['E-001'], 'navigate debe colapsar parámetros duplicados eliminando U-003')

  const datosSrc = leer('src/datos.jsx')
  assert.match(datosSrc, /guardarLocal\(LLAVE_DATOS,\s*\{[^}]*congelada:\s*r\.congelada/)
  assert.match(datosSrc, /setCongelada\(cache\.congelada/)
})

console.log(`\nUX-P1: ${aprobadas} bloque(s) de prueba verificados correctamente.`)
