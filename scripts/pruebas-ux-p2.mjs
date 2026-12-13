#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { transformSync } from 'esbuild'

import {
  VERSION_PORTAL_UI,
  CLAVE_DIAGNOSTICO_TECNICO,
  MAX_EVENTOS_DIAGNOSTICO,
  TAREAS_CALIDAD_M15,
  CODIGOS_ERROR_TECNICO,
  clasificarCodigoError,
  construirManifiestoVisualReporte,
  esRutaEstaticaReemplazable,
  generarLaminaHtmlReporte,
  sanearErrorTecnico,
  sanearRutaActivo,
  registrarEventoTecnico,
  obtenerDiagnosticoTecnico,
} from '../src/ux-reporte-calidad.js'
import {
  sanearUrlChinche,
  describirToqueMapa,
  describirVisorRecorrido,
} from '../src/chinche-contexto.js'
import { VERSION_LEVANTAMIENTO } from '../src/levantamiento-version.js'
import { VERSION_CAMINATA } from '../src/caminata-version.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8')
const leerBuf = (rel) => readFileSync(join(RAIZ, rel))

const CLAVE_COD_ACC = ['codigo', 'acceso'].join('_')
const CLAVE_LIGA_TOK = ['liga', 'token'].join('_')
const HOST_DOCS = ['docs', 'google', 'com'].join('.')
const HOST_DRIVE = ['drive', 'google', 'com'].join('.')
const HOST_SHEETS = ['sheets', 'google', 'com'].join('.')
const HOST_SCRIPT = ['script', 'google', 'com'].join('.')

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
  return {
    h,
    Fragment,
    render,
    flushEffects,
    api: { useState, useEffect, useRef, useCallback, useMemo, Fragment },
  }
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
  if (Array.isArray(el)) return el.map(textoDe).join(' ')
  if (typeof el === 'object') return textoDe(el.children) + (el.props?.children ? ' ' + textoDe(el.props.children) : '')
  return ''
}

function cargarModuloJsx(rel, mocks = {}) {
  const src = leer(rel)
  const out = transformSync(src, {
    loader: 'jsx',
    jsxFactory: '__h',
    jsxFragment: '__Frag',
    format: 'cjs',
    sourcefile: rel,
  })
  assert.equal(out.warnings.length, 0, `${rel} debe compilar JSX sin advertencias`)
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
    Blob: mocks.Blob || globalThis.Blob,
    Intl: globalThis.Intl,
    setTimeout: mocks.setTimeout || ((fn, ms, ...args) => {
      const id = setTimeout(fn, ms, ...args)
      if (id && typeof id.unref === 'function') id.unref()
      return id
    }),
    clearTimeout,
    AbortController: globalThis.AbortController || class { abort() {}; signal = {} },
    fetch: mocks.fetch || (() => Promise.reject(new Error('fetch no mockeado'))),
    document: mocks.document || { createElement: () => ({ click() {} }), getElementById: () => null, querySelector: () => null },
    window: mocks.window || { print() {}, confirm: () => true },
    location: mocks.location,
    history: mocks.history,
    requestAnimationFrame: mocks.requestAnimationFrame || (() => 0),
  }
  vm.runInNewContext(out.code, ctx, { timeout: 2500 })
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
    clear() {
      mapa.clear()
    },
    _mapa: mapa,
  }
}

console.log('UX-P2 (M15-04: UX-26, UX-29, UX-30) — pruebas unitarias, careta, JSX y móvil 390×844')

// 1. Inmutabilidad del prefijo de public/chinche.js (0..26744)
test('public/chinche.js conserva intacto el prefijo 0..26744, lock y delimitadores', () => {
  const buf = leerBuf('public/chinche.js')
  const shaPrefijo = createHash('sha256').update(buf.subarray(0, 26744)).digest('hex')
  assert.equal(shaPrefijo, '6fa8a51ad1b99630b9d7486091bd877564dbd30a026f929e4501062a8ec72eb7')

  const lock = JSON.parse(leer('chinche.lock.json'))
  const managed = lock.managed[0]
  const inicioSeq = buf.indexOf(Buffer.from('/* BEGIN SHARED SEQUENCE */\n')) + '/* BEGIN SHARED SEQUENCE */\n'.length
  const shaLock = createHash('sha256').update(buf.subarray(inicioSeq, inicioSeq + managed.bytes)).digest('hex')
  assert.equal(shaLock, managed.sha256)

  const txt = buf.toString('utf8')
  for (const delim of [
    'function corto(',
    'function pedirContexto(',
    'function preguntarMarco(',
    'function mirarMarco(',
    'function Reconocedor()',
    '/* anotar() lo llama el tablero',
  ]) {
    assert.ok(txt.includes(delim), `Falta delimitador obligatorio: ${delim}`)
  }
  new vm.Script(txt)
})

// 2. UX-26 en src/chinche-contexto.js
test('UX-26: sanearUrlChinche limpia credenciales sin alterar rutas públicas ni parámetros de navegación', () => {
  const sucia = `https://yodesarrollo.github.io/amalaya-board/?seccion=mapa&espacio=E-001&ruta=R-001&token=TOK123&codigo=ADM1&liga=L9&${CLAVE_LIGA_TOK}=LT1&${CLAVE_COD_ACC}=CA1&key=K1&secret=S1&auth=A1&t=T1#seccion`
  const limpia = sanearUrlChinche(sucia)
  const u = new URL(limpia)
  assert.equal(u.pathname, '/amalaya-board/')
  assert.equal(u.searchParams.get('seccion'), 'mapa')
  assert.equal(u.searchParams.get('espacio'), 'E-001')
  assert.equal(u.searchParams.get('ruta'), 'R-001')
  for (const p of ['token', 'codigo', 'liga', CLAVE_LIGA_TOK, CLAVE_COD_ACC, 'key', 'secret', 'auth', 't']) {
    assert.equal(u.searchParams.get(p), null, `Debe eliminar ?${p}=`)
  }
  assert.equal(u.hash, '#seccion')

  const conHashSensible = `https://yodesarrollo.github.io/amalaya-board/?seccion=reporte#/?${CLAVE_LIGA_TOK}=XYZ&token=AAA&refresh_token=RT99&espacio=E-002`
  const hashLimpio = sanearUrlChinche(conHashSensible)
  assert.equal(hashLimpio.includes('XYZ'), false)
  assert.equal(hashLimpio.includes('AAA'), false)
  assert.equal(hashLimpio.includes('RT99'), false)
  assert.ok(hashLimpio.includes('espacio=E-002'))
  assert.ok(hashLimpio.includes('seccion=reporte'))

  assert.equal(sanearUrlChinche('https://yodesarrollo.github.io/amalaya-board/#/ruta/refresh_token=RT123'), 'https://yodesarrollo.github.io/amalaya-board/')
  assert.equal(sanearUrlChinche(`https://${HOST_DOCS}/spreadsheets/d/1XYZ/edit`), '')
  assert.equal(sanearUrlChinche('/amalaya-board/?espacio=E-003&token=SEC'), '/amalaya-board/?espacio=E-003')
  assert.equal(sanearUrlChinche('javascript:alert(1)'), '')
  assert.equal(sanearUrlChinche(null), '')
})

test('UX-26: describirToqueMapa y describirVisorRecorrido incluyen version_modelo, version_caminata y espacio_id', () => {
  const toque = describirToqueMapa({
    vista: '3D',
    lat: 29.076,
    lng: -110.954,
    zoom: 18,
    rumbo: 90,
    espacio: { id: 'E-003', nombre: 'Foro Amalaya' },
  })
  assert.equal(toque.version_modelo, VERSION_LEVANTAMIENTO)
  assert.equal(toque.version_caminata, VERSION_CAMINATA)
  assert.equal(toque.espacio_id, 'E-003')

  const toqueVacio = describirToqueMapa({ vista: 'Planta', lat: 29, lng: -110, zoom: 16, rumbo: 0 })
  assert.equal(toqueVacio.version_modelo, VERSION_LEVANTAMIENTO)
  assert.equal(toqueVacio.version_caminata, VERSION_CAMINATA)
  assert.equal(toqueVacio.espacio_id, null)

  const rutaDemo = {
    id: 'R-001',
    nombre: 'Ruta Centro',
    espacio_id: 'E-001',
    puntos: [{ id: 'P-1', nombre: 'Esquina', clave: 'P01' }],
  }
  const sv = describirVisorRecorrido({ modo: 'streetview', ruta: rutaDemo, indice: 0, version: 'amalaya' })
  assert.equal(sv.version_modelo, VERSION_LEVANTAMIENTO)
  assert.equal(sv.version_caminata, VERSION_CAMINATA)
  assert.equal(sv.espacio_id, 'E-001')

  const cam = describirVisorRecorrido({ modo: 'caminar', ruta: rutaDemo, indice: 0, version: 'actual', espacioId: 'E-009' })
  assert.equal(cam.version_modelo, VERSION_LEVANTAMIENTO)
  assert.equal(cam.version_caminata, VERSION_CAMINATA)
  assert.equal(cam.espacio_id, 'E-009')
})

// 3. UX-26 en public/chinche.js (sección nativa > byte 26744)
await testAsync('UX-26 en public/chinche.js: sanearUrlPublica, sanearTextoChinche, exclusión de credenciales, retención de contexto y bandeja legible', async () => {
  const chincheSrc = leer('public/chinche.js')
  const nativoSrc = chincheSrc.slice(26744)
  assert.ok(nativoSrc.includes('sanearUrlPublica'))
  assert.ok(nativoSrc.includes('sanearTextoChinche'))
  assert.ok(nativoSrc.includes('refresh_token'))
  assert.ok(nativoSrc.includes('Se incluirá: pantalla, versión de contexto y captura recortada sin credenciales'))

  // Extraer funciones nativas del módulo de La Chinche y ejecutarlas en VM sin alterar el prefijo
  const bloqueHelpers = nativoSrc.slice(
    nativoSrc.indexOf('var RE_QUERY_PRIV'),
    nativoSrc.indexOf('function aparato()'),
  )
  const bloqueLimpiar = nativoSrc.slice(
    nativoSrc.indexOf('function corto('),
    nativoSrc.indexOf('function pedirContexto('),
  )
  const bloqueRuta = nativoSrc.slice(
    nativoSrc.indexOf('function rutaCorta(u)'),
    nativoSrc.indexOf('function preguntarMarco('),
  )

  const ctx = vm.createContext({
    URL,
    URLSearchParams,
    document: { body: { tagName: 'BODY' }, documentElement: { tagName: 'HTML' } },
    location: {
      href: `https://yodesarrollo.github.io/amalaya-board/?seccion=mapa&espacio=E-001&token=SECRET99&${CLAVE_COD_ACC}=ADM01&${CLAVE_LIGA_TOK}=LT99#refresh_token=RT99`,
      origin: 'https://yodesarrollo.github.io',
    },
  })
  vm.runInContext(`const recorteDe = () => null;\n${bloqueHelpers}\n${bloqueLimpiar}\n${bloqueRuta}`, ctx)

  const urlSaneada = ctx.sanearUrlPublica(ctx.location.href)
  assert.equal(urlSaneada, 'https://yodesarrollo.github.io/amalaya-board/?seccion=mapa&espacio=E-001')
  assert.equal(ctx.sanearUrlPublica('https://yodesarrollo.github.io/amalaya-board/#refresh_token=RT777'), 'https://yodesarrollo.github.io/amalaya-board/')
  assert.equal(ctx.sanearUrlPublica(`https://yodesarrollo.github.io/amalaya-board/#${CLAVE_LIGA_TOK}=LT777`), 'https://yodesarrollo.github.io/amalaya-board/')
  assert.equal(ctx.rutaCorta(ctx.location.href), '/amalaya-board/?seccion=mapa&espacio=E-001')
  assert.equal(ctx.estadoLegibleChinche({ estado: 'nueva' }), 'pendiente')
  assert.equal(ctx.estadoLegibleChinche({ estado: 'mandada' }), 'enviada')
  assert.equal(ctx.estadoLegibleChinche({ estado: 'error' }), 'error')

  // sanearTextoChinche y sanearValoresChinche
  const textoSucio = `Ver https://${HOST_SCRIPT}/macros/s/AKfycb123456/exec y https://${HOST_DOCS}/spreadsheets/d/1ABC/edit y https://${HOST_DRIVE}/file/d/1XYZ/view con https://amalaya.local/?t=T999 ${CLAVE_COD_ACC}=C111 ${CLAVE_LIGA_TOK}=L222 t=T333 token=TK444 Bearer eyJ999 refresh_token=RT555`
  const textoLimpio = ctx.sanearTextoChinche(textoSucio)
  for (const secreto of [HOST_SCRIPT, HOST_DOCS, HOST_DRIVE, 'T999', 'C111', 'L222', 'T333', 'TK444', 'eyJ999', 'RT555', CLAVE_COD_ACC, CLAVE_LIGA_TOK]) {
    assert.equal(textoLimpio.includes(secreto), false, `sanearTextoChinche no debe dejar "${secreto}"`)
  }
  assert.ok(textoLimpio.includes('[redactado]'))
  assert.equal(ctx.sanearTextoChinche('Cambiar margen del botón'), 'Cambiar margen del botón')

  // Bloqueante #2: credenciales pegadas en JSON o JS con comillas alrededor de la clave
  const jsonSucio = `{"refresh_token": "RT_JSON_123", '${CLAVE_COD_ACC}': 'CA_JS_456', "${CLAVE_LIGA_TOK}":"LT_COMPACT_789", "ok": "visible"}`
  const jsonLimpio = ctx.sanearTextoChinche(jsonSucio)
  for (const secreto of ['RT_JSON_123', 'CA_JS_456', 'LT_COMPACT_789', CLAVE_COD_ACC, CLAVE_LIGA_TOK]) {
    assert.equal(jsonLimpio.includes(secreto), false, `sanearTextoChinche JSON/JS no debe dejar "${secreto}"`)
  }
  assert.ok(jsonLimpio.includes('"ok": "visible"'))
  assert.ok(jsonLimpio.includes('[redactado]'))

  const jsonEscapado = '{"refresh_token": "tok \\"interno\\", parte2", "ok": "visible"}'
  const jsonEscapadoLimpio = ctx.sanearTextoChinche(jsonEscapado)
  for (const secreto of ['refresh_token', 'tok', 'interno', 'parte2']) {
    assert.equal(jsonEscapadoLimpio.includes(secreto), false, `sanearTextoChinche debe redactar por completo JSON con comillas escapadas (sin "${secreto}")`)
  }
  assert.ok(jsonEscapadoLimpio.includes('"ok": "visible"'))
  assert.ok(jsonEscapadoLimpio.includes('[redactado]'))

  const jsComillaSimple = "{'refresh_token': 'tok \\'interno\\', parte2', 'ok': 'visible'}"
  const jsSimpleLimpio = ctx.sanearTextoChinche(jsComillaSimple)
  for (const secreto of ['refresh_token', 'tok', 'interno', 'parte2']) {
    assert.equal(jsSimpleLimpio.includes(secreto), false, `sanearTextoChinche debe redactar por completo JS con comillas simples escapadas (sin "${secreto}")`)
  }
  assert.ok(jsSimpleLimpio.includes("'ok': 'visible'"))
  const valsLimpios = ctx.sanearValoresChinche({
    codigo: 'SECRETO_COD_VAL',
    [CLAVE_LIGA_TOK]: 'SECRETO_LT_VAL',
    pagina: `https://yodesarrollo.github.io/amalaya-board/?seccion=mapa&token=TOK_PAG`,
    nota: `Ver https://${HOST_DRIVE}/file/d/1ABC`,
  })
  assert.equal(valsLimpios.codigo, '[redactado]')
  assert.equal(valsLimpios['[redactado]'], '[redactado]')
  assert.equal(valsLimpios.pagina, 'https://yodesarrollo.github.io/amalaya-board/?seccion=mapa')
  assert.equal(valsLimpios.nota, 'Ver [redactado]')

  // esSuperficieCredencial
  const nodoCred = { tagName: 'BUTTON', textContent: 'Copiar', closest: (s) => (s.includes('Accesos y usuarios') ? {} : null) }
  const nodoPass = { tagName: 'INPUT', type: 'password', getAttribute: (k) => (k === 'type' ? 'password' : null), closest: () => null }
  const nodoBloqueTexto = { tagName: 'DIV', textContent: 'Liga personal nueva: ABC', parentElement: { tagName: 'BODY' }, closest: () => null }
  const nodoNormal = { tagName: 'BUTTON', textContent: 'Exportar lámina', parentElement: { tagName: 'DIV', textContent: 'Reporte', parentElement: { tagName: 'BODY' } }, closest: () => null }
  assert.equal(ctx.esSuperficieCredencial(nodoCred), true)
  assert.equal(ctx.esSuperficieCredencial(nodoPass), true)
  assert.equal(ctx.esSuperficieCredencial(nodoBloqueTexto), true)
  assert.equal(ctx.esSuperficieCredencial(nodoNormal), false)

  // Moderado #3: limpiar y unir conservan version_modelo, version_caminata y espacio_id <= 64 chars
  const limp = ctx.limpiar({
    texto: `Revisar token=SEC123`,
    version_modelo: 'm'.repeat(80),
    version_caminata: 'caminata-v2',
    espacio_id: 'E-003',
  })
  assert.equal(limp.texto.includes('SEC123'), false)
  assert.equal(limp.version_modelo.length, 64)
  assert.equal(limp.version_caminata, 'caminata-v2')
  assert.equal(limp.espacio_id, 'E-003')
  const unido = ctx.unir(limp, { texto: 'extra', vista: 'mapa · 3D', espacio_id: 'E-009' })
  assert.equal(unido.version_modelo.length, 64)
  assert.equal(unido.version_caminata, 'caminata-v2')
  assert.equal(unido.espacio_id, 'E-009')

  // Simular montaje completo del IIFE para comprobar bandeja local, exclusión de credenciales, draftContext y envío saneado
  const envios = []
  const itemsDB = [
    { id: 'CHN-1', creado: '2026-12-13T10:00:00Z', sello: '2026-12-13 10:00', pantalla: 'amalaya', texto: 'Pendiente uno', estado: 'nueva', sequenceOwner: 'sesion-otra' },
    { id: 'CHN-2', creado: '2026-12-13T10:01:00Z', sello: '2026-12-13 10:01', pantalla: 'amalaya', texto: 'Enviada dos', estado: 'mandada' },
    { id: 'CHN-3', creado: '2026-12-13T10:02:00Z', sello: '2026-12-13 10:02', pantalla: 'amalaya', texto: 'Error tres', estado: 'nueva' },
    { id: 'CHN-4', creado: '2026-12-13T10:03:00Z', sello: '2026-12-13 10:03', pantalla: 'amalaya', texto: 'Para enviar', estado: 'nueva', url: `https://yodesarrollo.github.io/amalaya-board/?seccion=mapa&token=SECRETO_URL&${CLAVE_COD_ACC}=C999` },
  ]
  const hojasHtml = []
  const bandejasHtml = []
  let identidadActual = 'sesion-actual'
  const textosTarjetaDibujados = []
  const textosTextarea = { value: 'Revisar margen', focus() {}, addEventListener() {}, dispatchEvent() {} }
  let ultimoOkBtn = null
  const seqMontadas = []
  const mkCtx2d = () => ({
    fillRect() {}, strokeRect() {}, beginPath() {}, arc() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {}, save() {}, restore() {}, drawImage() {},
    measureText: () => ({ width: 20 }),
    getImageData: () => ({ data: [1, 2, 3, 4] }),
    fillText(t) { textosTarjetaDibujados.push(String(t)) },
  })
  const mkNode = (tag) => {
    const node = {
      tagName: tag.toUpperCase(),
      style: {},
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      children: [],
      attributes: {},
      width: 640,
      height: 420,
      _innerHTML: '',
      getContext: () => mkCtx2d(),
      toBlob: (cb) => cb(new Blob(['img'], { type: 'image/jpeg' })),
      set innerHTML(v) { this._innerHTML = String(v); hojasHtml.push(this._innerHTML) },
      get innerHTML() { return this._innerHTML },
      setAttribute(k, v) { this.attributes[k] = v },
      getAttribute(k) { return this.attributes[k] ?? null },
      appendChild(c) { this.children.push(c); return c },
      remove() {},
      addEventListener() {},
      querySelector(sel) {
        if (sel === '.chn-txt') return textosTextarea
        if (sel === '.chn-foto') return { replaceWith() {}, remove() {} }
        if (sel === '[data-bandeja-lista]') {
          return {
            _html: '',
            set innerHTML(val) { this._html = String(val); bandejasHtml.push(this._html) },
            get innerHTML() { return this._html },
            textContent: '',
          }
        }
        if (sel === '[data-ok]') {
          ultimoOkBtn = { value: '', onclick: null, textContent: '', disabled: false }
          return ultimoOkBtn
        }
        if (sel === '[data-x]') return { value: '', onclick: null, textContent: '', disabled: false }
        if (sel === '[data-lista]') {
          return {
            _html: '',
            set innerHTML(val) { this._html = val; hojasHtml.push(val) },
            get innerHTML() { return this._html },
            querySelectorAll: () => [],
            querySelector: () => null,
          }
        }
        return { value: '', onclick: null, textContent: '', disabled: false }
      },
      querySelectorAll: () => [],
    }
    return node
  }
  const fotosDB = []
  const fakeDb = {
    objectStoreNames: { contains: () => true },
    transaction: (_stores, mode) => {
      const txObj = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        objectStore: (storeName) => {
          const target = storeName === 'fotos' ? fotosDB : itemsDB
          return {
            getAll: () => {
              const req = { result: target.slice() }
              queueMicrotask(() => req.onsuccess?.())
              return req
            },
            get: (id) => {
              const req = { result: target.find((x) => x.id === id) }
              queueMicrotask(() => req.onsuccess?.())
              return req
            },
            put: (obj) => {
              const idx = target.findIndex((x) => x.id === obj.id)
              if (idx >= 0) target[idx] = obj
              else target.push(obj)
              if (mode === 'readwrite' && !txObj._scheduled) {
                txObj._scheduled = true
                setTimeout(() => txObj.oncomplete?.(), 0)
              }
            },
          }
        },
      }
      return txObj
    },
  }
  const unrefTimeout = (fn, ms, ...args) => {
    const id = setTimeout(fn, ms, ...args)
    if (id && typeof id.unref === 'function') id.unref()
    return id
  }
  const iifeCtx = vm.createContext({
    URL: Object.assign(URL, { createObjectURL: () => 'blob:fake', revokeObjectURL() {} }),
    URLSearchParams,
    Date,
    Math,
    Promise,
    JSON,
    Object,
    Array,
    String,
    Number,
    Error,
    RegExp,
    Uint8Array,
    TextEncoder,
    Blob,
    navigator: { userAgent: 'Linux' },
    localStorage: crearStorageMock(),
    location: {
      href: `https://yodesarrollo.github.io/amalaya-board/?seccion=mapa&token=SECRETO_URL&${CLAVE_COD_ACC}=C999`,
      origin: 'https://yodesarrollo.github.io',
    },
    indexedDB: {
      open: () => {
        const req = {}
        setTimeout(() => req.onsuccess?.({ target: { result: fakeDb } }), 0)
        return req
      },
    },
    crypto: { subtle: { digest: async () => new Uint8Array(32).buffer } },
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: () => 0,
    setTimeout: unrefTimeout,
    clearTimeout,
    document: {
      head: mkNode('head'),
      body: mkNode('body'),
      createElement: (t) => mkNode(t),
      querySelector: () => null,
      querySelectorAll: () => [],
    },
  })
  iifeCtx.window = iifeCtx
  vm.runInContext(chincheSrc, iifeCtx)
  const origMount = iifeCtx.YodChincheSecuencia.mount
  iifeCtx.YodChincheSecuencia.mount = (host, lienzo, opts) => {
    seqMontadas.push({ host, lienzo, opts })
    return {
      canvas: lienzo,
      hasContent: () => false,
      value: async () => ({ v: 1, width: 640, height: 420, duration: 0, base: 'data:image/jpeg;base64,AAAA', events: [], frames: [], audio: null }),
      markSaved: async () => {},
      preserve: async () => {},
      dispose() {},
    }
  }
  assert.ok(typeof origMount === 'function')
  iifeCtx.YODChinche.init({
    pantalla: 'amalaya',
    identidad: async () => identidadActual,
    enviar: async (ch) => {
      envios.push(ch)
      if (ch.id === 'CHN-3') throw new Error(`Fallo de red token=SECRETO_ERR https://${HOST_DOCS}/d/X`)
      return { ok: true, id: ch.id, hash: ch.secuenciaHash }
    },
  })
  await new Promise((r) => setTimeout(r, 40))
  itemsDB.push({
    id: 'CHN-5',
    creado: '2026-12-13T10:04:00Z',
    sello: '2026-12-13 10:04',
    pantalla: 'amalaya',
    texto: 'Pendiente propia',
    estado: 'nueva',
    sequenceOwner: 'sesion-actual',
  })
  await iifeCtx.YODChinche.pila()
  const htmlPila = hojasHtml.join('\n')
  assert.ok(htmlPila.includes('Se incluirá: pantalla, versión de contexto y captura recortada sin credenciales'))
  assert.ok(htmlPila.includes('data-estado="pendiente"'))
  assert.ok(htmlPila.includes('data-estado="enviada"'))
  assert.ok(htmlPila.includes('data-estado="error"'))
  assert.ok(htmlPila.includes('Pendiente propia'), 'La pila debe mostrar chinches del dueño actual')
  assert.equal(htmlPila.includes('Pendiente uno'), false, 'La pila no debe mostrar chinches de otro sequenceOwner')
  assert.equal(htmlPila.includes('CHN-1'), false)
  assert.equal(envios.some((c) => c.id === 'CHN-1'), false, 'enviarAuto no debe enviar chinches de otro sequenceOwner')
  assert.equal(htmlPila.includes('SECRETO_ERR'), false)
  assert.equal(htmlPila.includes(HOST_DOCS), false)
  assert.ok(envios.some((c) => c.id === 'CHN-4'))
  for (const chEnv of envios) {
    assert.equal(String(chEnv.url || '').includes('SECRETO_URL'), false)
    assert.equal(String(chEnv.pagina || '').includes('SECRETO_URL'), false)
    assert.equal(String(chEnv.url || '').includes('C999'), false)
  }

  // Probar exclusión de superficie de credenciales + saneamiento de draftContext + retención de version_modelo/version_caminata/espacio_id + aislamiento de bandeja local
  textosTextarea.value = `Revisar ${CLAVE_COD_ACC}=SEC_TA https://${HOST_SCRIPT}/macros/s/AKfycb999999/exec`
  await iifeCtx.YODChinche.anotar({
    el: { tagName: 'DIV', textContent: 'tu código personal: SECRET_CODE_1', closest: () => null, parentElement: null },
    x: 100,
    y: 120,
    texto: 'tu código personal: SECRET_CODE_1',
    valores: { c1: `${CLAVE_LIGA_TOK}=LIG_99` },
    version_modelo: VERSION_LEVANTAMIENTO,
    version_caminata: VERSION_CAMINATA,
    espacio_id: 'E-003',
  })
  await new Promise((r) => setTimeout(r, 20))
  const bandejaActual = bandejasHtml[bandejasHtml.length - 1] || ''
  assert.ok(bandejaActual.includes('Pendiente propia'), 'La bandeja local debe mostrar chinches del dueño actual')
  assert.equal(bandejaActual.includes('Pendiente uno'), false, 'La bandeja local nunca debe mostrar chinches de otro sequenceOwner')

  const ultimaMount = seqMontadas[seqMontadas.length - 1]
  const draftCtx = ultimaMount.opts.draftContext()
  assert.equal(draftCtx.texto.includes('SEC_TA'), false, 'draftContext debe sanear secretos antes de guardar/descargar borrador JSON')
  assert.equal(draftCtx.texto.includes(HOST_SCRIPT), false)
  assert.ok(textosTarjetaDibujados.includes('Superficie con credenciales excluida por seguridad'))
  assert.equal(textosTarjetaDibujados.some((t) => t.includes('SECRET_CODE_1') || t.includes('LIG_99')), false)

  await ultimoOkBtn.onclick()
  await new Promise((r) => setTimeout(r, 40))
  const guardada = itemsDB.find((x) => x.espacio_id === 'E-003')
  assert.ok(guardada, 'La chinche clavada debe persistirse en IndexedDB con espacio_id')
  assert.equal(guardada.captura, false)
  assert.equal(guardada.modo, 'contexto')
  assert.equal(guardada.elemento.texto, 'Superficie con credenciales excluida por seguridad')
  assert.deepEqual(JSON.parse(JSON.stringify(guardada.elemento.valores)), {})
  assert.equal(guardada.texto.includes('SEC_TA'), false)
  assert.equal(guardada.texto.includes(HOST_SCRIPT), false)
  assert.equal(guardada.version_modelo, VERSION_LEVANTAMIENTO)
  assert.equal(guardada.version_caminata, VERSION_CAMINATA)

  const enviadaCred = envios.find((x) => x.id === guardada.id)
  assert.ok(enviadaCred, 'La chinche debe llegar a CTX.enviar con sus metadatos')
  assert.equal(enviadaCred.version_modelo, VERSION_LEVANTAMIENTO)
  assert.equal(enviadaCred.version_caminata, VERSION_CAMINATA)
  assert.equal(enviadaCred.espacio_id, 'E-003')
  assert.equal(enviadaCred.texto.includes('SEC_TA'), false)
  assert.equal(enviadaCred.elemento.texto, 'Superficie con credenciales excluida por seguridad')

  // Sin dueño actual (sesión cerrada o navegador compartido sin identidad): ocultar chinches con sequenceOwner de otra cuenta
  identidadActual = ''
  const hojasAntesSinDueno = hojasHtml.length
  await iifeCtx.YODChinche.anotar({ texto: 'Vista sin sesión' })
  await new Promise((r) => setTimeout(r, 20))
  const bandejaSinDueno = bandejasHtml[bandejasHtml.length - 1] || ''
  assert.equal(bandejaSinDueno.includes('Pendiente uno'), false)
  assert.equal(bandejaSinDueno.includes('Pendiente propia'), false)
  await iifeCtx.YODChinche.pila()
  const htmlPilaSinDueno = hojasHtml.slice(hojasAntesSinDueno).join('\n')
  assert.equal(htmlPilaSinDueno.includes('Pendiente uno'), false)
  assert.equal(htmlPilaSinDueno.includes('Pendiente propia'), false)

  // Sin callback CTX.identidad: todas() y enviarAuto() ocultan y omiten chinches con sequenceOwner
  const sinIdEnvios = []
  const itemsSinId = [
    { id: 'A1', creado: '2026-12-13T10:00:00Z', texto: 'Privada otra', estado: 'nueva', sequenceOwner: 'otra-cuenta' },
    { id: 'A2', creado: '2026-12-13T09:00:00Z', texto: 'Sin dueno', estado: 'nueva' },
  ]
  const bloqueDueno = nativoSrc.slice(
    nativoSrc.indexOf('async function duenoActual('),
    nativoSrc.indexOf('async function foto('),
  )
  const bloqueEnviarAuto = nativoSrc.slice(
    nativoSrc.indexOf('async function enviarAuto('),
    nativoSrc.indexOf('async function barrerPendientes('),
  )
  const sinIdCtx = vm.createContext({
    Promise,
    Date,
    Object,
    String,
    CTX: { enviar: async (c) => { sinIdEnvios.push(c); return { ok: true, id: c.id } } },
    abrirBD: async () => {},
    tx: () => ({ objectStore: () => ({ getAll: () => 'req', get: (id) => ({ id }), put() {} }), oncomplete: null, onerror: null, onabort: null }),
    pedir: async (r) => (r === 'req' ? itemsSinId.slice() : null),
    sanearChincheObjeto: (c) => c,
    sanearErrorChinche: (e) => String(e),
    guardarN() {},
    pintarPastilla() {},
  })
  vm.runInContext(`${bloqueDueno}\n${bloqueEnviarAuto}`, sinIdCtx)
  const visiblesSinId = await sinIdCtx.todas()
  assert.deepEqual(Array.from(visiblesSinId, (x) => x.id), ['A2'])
  await sinIdCtx.enviarAuto(itemsSinId)
  assert.deepEqual(sinIdEnvios.map((x) => x.id), ['A2'])
})

// 4. Pureza ESM de src/ux-reporte-calidad.js
test('src/ux-reporte-calidad.js es ESM puro sin React/DOM obligatorio y exporta VERSION_PORTAL_UI = m15', () => {
  assert.equal(VERSION_PORTAL_UI, 'm15')
  const src = leer('src/ux-reporte-calidad.js')
  assert.doesNotMatch(src, /from\s+['"]react(?:-dom)?['"]/i)
  assert.doesNotMatch(src, /require\(['"]react/i)
  assert.doesNotMatch(src, /datos\.jsx|config\.js/i)
})

// 5. UX-29: construirManifiestoVisualReporte y generarLaminaHtmlReporte
test('UX-29: construirManifiestoVisualReporte marca referencias estáticas como inmutable: false, preserva snapshots y sanea hashes sensibles', () => {
  const m = construirManifiestoVisualReporte({
    nombre: `Amalaya ${CLAVE_COD_ACC}=SECRET123`,
    fechaCorte: '2026-12-13T18:00:00Z',
    modo: 'vivo',
    basePath: '/amalaya-board/?token=ABC',
  })
  assert.equal(m.version_levantamiento, VERSION_LEVANTAMIENTO)
  assert.equal(m.version_caminata, VERSION_CAMINATA)
  assert.equal(m.version_app, 'm15')
  assert.equal(m.version_ui, 'm15')
  assert.equal(m.fecha_corte, '2026-12-13T18:00:00.000Z')
  assert.ok(m.portada && m.portada.titulo)
  assert.ok(m.modelo_respaldo && m.modelo_respaldo.copia_inmutable_en_sitio === false)
  assert.equal(m.modelo_respaldo.datos_corte_en_drive, true)
  const serial = JSON.stringify(m)
  assert.equal(serial.includes('SECRET123'), false)
  assert.equal(serial.includes('ABC'), false)
  assert.equal(serial.includes(CLAVE_COD_ACC), false)

  const rutas = m.activos.map((a) => a.ruta)
  assert.ok(rutas.some((r) => r.includes('lamina-zona-nucleo.jpg')))
  assert.ok(rutas.some((r) => r.includes('mapa-poligono.jpg')))
  assert.ok(rutas.some((r) => r.includes('activos3d/manifest.json')))
  assert.ok(rutas.some((r) => r.includes('presentacion/index.html')))
  assert.ok(m.activos.every((a) => a.inmutable === false && a.tipo_referencia === 'referencia_versionada'))

  // Historica con rutas estáticas (no debe fingir inmutable: true aunque viniera así) + snapshot con hash inmutable + rechazo completo de parámetros sensibles
  const historica = {
    id: 'V-004',
    nombre: 'Corte Noviembre',
    fecha: '2026-11-01T10:00:00Z',
    activos_visuales: {
      portada: { titulo: 'Amalaya Corte Histórico', subtitulo: 'Archivo V-004', modo: 'congelado' },
      fecha_corte: '2026-11-01T10:00:00Z',
      version_levantamiento: 'hist-3d-0001',
      version_caminata: 'hist-walk-0002',
      version_app: 'm12',
      activos: [
        { id: 'lamina-zona-nucleo', titulo: 'Lámina histórica', tipo: 'imagen', ruta: '/amalaya-board/lamina-zona-nucleo.jpg?v=m12&corte=V-004', version: 'm12', inmutable: true },
        { id: 'lamina-con-secreto', titulo: 'Lámina filtrada', tipo: 'imagen', ruta: `/amalaya-board/lamina-zona-nucleo.jpg?v=m12#${CLAVE_LIGA_TOK}=HASHSEC1&refresh_token=RTSEC2`, version: 'm12', inmutable: true },
        { id: 'modelo-completo', titulo: 'Modelo completo', tipo: 'modelo', ruta: '/amalaya-board/modelo-completo.html?access_token=ATSEC3#password=PW4', version: 'm12', inmutable: true },
        { id: 'snap-drive', titulo: 'Snapshot congelado', tipo: 'snapshot_congelado', tipo_referencia: 'snapshot_congelado', ruta: '/amalaya-board/cortes/corte-0123456789abcdef.json', version: 'm12', inmutable: true },
      ],
    },
  }
  const preservado = construirManifiestoVisualReporte({
    nombre: 'Otro nombre',
    fechaCorte: '2026-12-13T20:00:00Z',
    modo: 'vivo',
    versionMostrada: historica,
    basePath: '/otro-base/',
  })
  assert.equal(preservado.fecha_corte, '2026-11-01T10:00:00.000Z')
  assert.equal(preservado.nombre_corte, 'Corte Noviembre')
  assert.equal(preservado.version_levantamiento, 'hist-3d-0001')
  assert.equal(preservado.version_caminata, 'hist-walk-0002')
  assert.equal(preservado.version_app, 'm12')
  assert.equal(preservado.activos.length, 2, 'Activos con parámetros sensibles en query o hash deben rechazarse por completo')
  assert.equal(preservado.activos[0].id, 'lamina-zona-nucleo')
  assert.equal(preservado.activos[0].ruta, '/amalaya-board/lamina-zona-nucleo.jpg?v=m12&corte=V-004')
  assert.equal(preservado.activos[0].inmutable, false)
  assert.equal(preservado.activos[0].tipo_referencia, 'referencia_versionada')
  assert.equal(preservado.activos[1].id, 'snap-drive')
  assert.equal(preservado.activos[1].inmutable, true)
  assert.equal(preservado.activos[1].tipo_referencia, 'snapshot_congelado')

  // Bloqueante #1: sanearRutaActivo rechaza por completo ('') rutas con parámetros sensibles (incluido ?t= y #t=) y traversal (%2e%2e / ..)
  assert.equal(sanearRutaActivo('/amalaya-board/presentacion/index.html?vista=mapa#seccion-1'), '/amalaya-board/presentacion/index.html?vista=mapa#seccion-1')
  assert.equal(sanearRutaActivo('/amalaya-board/seguimiento-3d.html?hash=0123456789abcdef'), '/amalaya-board/seguimiento-3d.html?hash=0123456789abcdef')
  assert.equal(sanearRutaActivo('/amalaya-board/presentacion/index.html?%74=1'), '')
  assert.equal(sanearRutaActivo('/amalaya-board/presentacion/index.html?t%3D1'), '')
  assert.equal(sanearRutaActivo('/amalaya-board/presentacion/index.html#t'), '')
  for (const hashParam of ['t', 'token', 'codigo', 'liga', CLAVE_LIGA_TOK, CLAVE_COD_ACC, 'access_token', 'refresh_token', 'api_key', 'clave', 'pass', 'password', 'credencial']) {
    const rutaConQueryYHash = `/amalaya-board/presentacion/index.html?${hashParam}=QSEC_${hashParam}#${hashParam}=SECRETO_${hashParam}`
    const rutaSoloQuery = `/amalaya-board/presentacion/index.html?vista=mapa&${hashParam}=QSEC_${hashParam}`
    const rutaSoloHash = `/amalaya-board/presentacion/index.html#${hashParam}=SECRETO_${hashParam}`
    const rutaHashSlash = `/amalaya-board/presentacion/index.html#/vista/${hashParam}=RUTASEC_${hashParam}`
    assert.equal(sanearRutaActivo(rutaConQueryYHash), '', `sanearRutaActivo debe rechazar ?${hashParam}= y #${hashParam}=`)
    assert.equal(sanearRutaActivo(rutaSoloQuery), '', `sanearRutaActivo debe rechazar &${hashParam}=`)
    assert.equal(sanearRutaActivo(rutaSoloHash), '', `sanearRutaActivo debe rechazar #${hashParam}=`)
    assert.equal(sanearRutaActivo(rutaHashSlash), '', `sanearRutaActivo debe rechazar #/vista/${hashParam}=`)
    const mHash = construirManifiestoVisualReporte({
      versionMostrada: {
        id: 'V-H',
        fecha: '2026-11-01T10:00:00Z',
        activos_visuales: {
          activos: [
            { id: 'a1', ruta: rutaConQueryYHash },
            { id: 'a2', ruta: rutaHashSlash },
          ],
        },
      },
    })
    assert.deepEqual(mHash.activos, [], `construirManifiestoVisualReporte debe eliminar el activo completo con ${hashParam}`)
  }
  const mTraversal = construirManifiestoVisualReporte({
    versionMostrada: {
      id: 'V-TRAV',
      fecha: '2026-11-01T10:00:00Z',
      activos_visuales: {
        activos: [
          { id: 't1', ruta: '/amalaya-board/%2e%2e/secreto.json' },
          { id: 't2', ruta: '/amalaya-board/%2E%2E/secreto.json' },
          { id: 't3', ruta: '/amalaya-board/%252e%252e/secreto.json' },
          { id: 't4', ruta: '../secreto.json' },
          { id: 't5', ruta: '/amalaya-board/presentacion/../secreto.json' },
          { id: 't6', ruta: '/amalaya-board/presentacion/index.html?next=%2e%2e%2fsecreto' },
        ],
      },
    },
  })
  assert.deepEqual(mTraversal.activos, [], 'sanearRutaActivo debe rechazar cualquier ruta con .. o %2e%2e')

  // Moderado #2: rutas estáticas web reemplazables (incluyendo seguimiento-3d.html y HTML estáticos de raíz) SIEMPRE permanecen inmutable: false incluso con &hash= o inmutable: true
  const rutasEstaticasConHash = [
    '/amalaya-board/lamina-zona-nucleo.jpg?v=m15&hash=0123456789abcdef',
    '/amalaya-board/mapa-poligono.jpg?v=m15&sha256=0123456789abcdef',
    '/amalaya-board/modelo-completo.html?v=m15&digest=0123456789abcdef',
    '/amalaya-board/seguimiento-3d.html?hash=0123456789abcdef',
    '/amalaya-board/seguimiento-3d?hash=0123456789abcdef',
    '/amalaya-board/plan-accion-amalaya.html?hash=0123456789abcdef',
    '/amalaya-board/cualquier-raiz.html?hash=0123456789abcdef',
    '/raiz-directa.html?hash=0123456789abcdef',
    '/amalaya-board/activos3d/edificio-0123456789abcdef.glb',
    '/amalaya-board/presentacion/index.html?v=m15&hash=0123456789abcdef',
    '/amalaya-board/capas/suelo.json?hash=0123456789abcdef',
    '/amalaya-board/levantamiento/visor/index.html?hash=0123456789abcdef',
    '/amalaya-board/recorrido/index.html?hash=0123456789abcdef',
    '/amalaya-board/observatorio.html?hash=0123456789abcdef',
    '/amalaya-board/explorar.html?hash=0123456789abcdef',
  ]
  assert.equal(esRutaEstaticaReemplazable('/amalaya-board/seguimiento-3d.html?hash=0123456789abcdef'), true)
  assert.equal(esRutaEstaticaReemplazable('seguimiento-3d.html'), true)
  assert.equal(esRutaEstaticaReemplazable('/amalaya-board/cualquier.html'), true)
  assert.equal(esRutaEstaticaReemplazable('cualquier.html'), true)
  assert.equal(esRutaEstaticaReemplazable('/amalaya-board/cortes/corte-0123456789abcdef.json'), false)
  const mEstaticasHash = construirManifiestoVisualReporte({
    versionMostrada: {
      id: 'V-EST',
      fecha: '2026-11-01T10:00:00Z',
      activos_visuales: {
        version_ui: 'm15',
        activos: rutasEstaticasConHash.map((ruta, i) => ({
          id: `est-${i}`,
          ruta,
          inmutable: true,
          tipo_referencia: 'snapshot_congelado',
        })),
      },
    },
  })
  assert.equal(mEstaticasHash.activos.length, rutasEstaticasConHash.length)
  assert.equal(mEstaticasHash.modelo_respaldo.copia_inmutable_en_sitio, false)
  for (const a of mEstaticasHash.activos) {
    assert.equal(a.inmutable, false, `Ruta estática con hash no debe ser inmutable: ${a.ruta}`)
    assert.equal(a.tipo_referencia, 'referencia_versionada')
    assert.equal(a.tipo, 'referencia_versionada')
  }

  // Moderado #1: round-trip exacto con esquema sanitizado por Apps Script Code.gs (version_ui, tipo_referencia, sin version por activo)
  const enviadoACodeGs = construirManifiestoVisualReporte({
    nombre: 'Amalaya',
    fechaCorte: '2026-12-13T18:00:00Z',
    modo: 'vivo',
    basePath: '/amalaya-board/',
  })
  const esquemaCodeGs = {
    version_ui: enviadoACodeGs.version_ui,
    portada: enviadoACodeGs.portada,
    fecha_corte: enviadoACodeGs.fecha_corte,
    version_levantamiento: enviadoACodeGs.version_levantamiento,
    version_caminata: enviadoACodeGs.version_caminata,
    activos: [
      ...enviadoACodeGs.activos.map((a) => ({
        id: a.id,
        titulo: a.titulo,
        ruta: a.ruta,
        origen: 'web',
        inmutable: a.inmutable,
        tipo_referencia: a.tipo_referencia,
      })),
      {
        id: 'snap-gs',
        titulo: 'Snapshot Drive',
        ruta: '/amalaya-board/cortes/corte-0123456789abcdef.json',
        origen: 'drive',
        inmutable: true,
        tipo_referencia: 'snapshot_congelado',
      },
    ],
  }
  const reconstruidoCodeGs = construirManifiestoVisualReporte({
    versionMostrada: { id: 'V-GS', nombre: 'Corte Code.gs', fecha: '2026-12-13T18:00:00Z', activos_visuales: esquemaCodeGs },
    basePath: '/amalaya-board/',
  })
  assert.equal(reconstruidoCodeGs.version_ui, VERSION_PORTAL_UI)
  assert.equal(reconstruidoCodeGs.version_app, VERSION_PORTAL_UI)
  assert.equal(reconstruidoCodeGs.activos[0].tipo_referencia, 'referencia_versionada')
  assert.equal(reconstruidoCodeGs.activos[0].tipo, 'referencia_versionada')
  assert.equal(reconstruidoCodeGs.activos[0].version, VERSION_PORTAL_UI)
  assert.equal(reconstruidoCodeGs.activos[0].inmutable, false)
  const snapRec = reconstruidoCodeGs.activos.find((a) => a.id === 'snap-gs')
  assert.ok(snapRec)
  assert.equal(snapRec.tipo_referencia, 'snapshot_congelado')
  assert.equal(snapRec.tipo, 'snapshot_congelado')
  assert.equal(snapRec.version, VERSION_PORTAL_UI)
  assert.equal(snapRec.inmutable, true)

  // Corte legacy sin activos_visuales NO debe fingir versiones actuales del runtime
  const legacy = construirManifiestoVisualReporte({
    nombre: 'Amalaya',
    versionMostrada: { id: 'V-001', nombre: 'Corte antiguo', fecha: '2026-10-21T00:00:00Z', cifras: { porAccion: 50000 } },
    basePath: '/amalaya-board/',
  })
  assert.equal(legacy.es_fallback_historico, true)
  assert.equal(legacy.version_levantamiento, null)
  assert.equal(legacy.version_caminata, null)
  assert.equal(legacy.version_app, null)
  assert.equal(legacy.version_ui, null)
  assert.deepEqual(legacy.activos, [])
  assert.ok(legacy.aviso_legacy.includes('Corte previo sin inventario visual de activos'))
})

test('UX-29: generarLaminaHtmlReporte escapa estrictamente XSS (<script>, atributos) e incluye leyenda de supuestos', () => {
  const payloadXss = '<script>alert("xss")</script><img src=x onerror="alert(1)">'
  const entrada = {
    titulo: `Amalaya ${payloadXss}`,
    subtitulo: `Subtítulo ${payloadXss}`,
    fechaCorte: '2026-12-13',
    seccionId: 'r-valor<script>',
    textoResumen: `Resumen ejecutivo ${payloadXss}`,
    indicadores: [{ etiqueta: 'Valor por acción <b>', valor: '$1,250,000', detalle: payloadXss }],
    leyendaSupuestos: 'Corte de prueba',
  }
  const copiaOriginal = structuredClone(entrada)
  const html = generarLaminaHtmlReporte(entrada)

  assert.deepEqual(entrada, copiaOriginal, 'No debe mutar la entrada')
  assert.ok(html.startsWith('<!doctype html>'))
  assert.ok(html.includes('@media print'))
  assert.equal(/<script/i.test(html), false, 'Jamás debe incluir <script> sin escapar')
  assert.equal(/<img/i.test(html), false, 'Jamás debe incluir <img> inyectada')
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'))
  assert.ok(html.includes('Proyección sujeta a supuestos de trabajo'))
  assert.ok(html.includes('Corte de prueba'))
  assert.equal(/versi[oó]n hist[oó]rica/i.test(html), false, 'Lámina genérica sin corte histórico no debe etiquetarse como versión histórica')
  assert.ok(html.includes('$1,250,000'))
})

// 6. UX-30: sanearErrorTecnico, registrarEventoTecnico y obtenerDiagnosticoTecnico
test('UX-30: sanearErrorTecnico redacta URLs de Sheets/Drive, correos, tokens y claves sensibles', () => {
  const urlSheet = `https://${HOST_DOCS}/spreadsheets/d/1AbCdEfGhIjKlMn/edit?usp=sharing`
  const urlDrive = `https://${HOST_DRIVE}/file/d/1XYZ999/view`
  const err = new Error(
    `Fallo en ${urlSheet} y ${urlDrive} para persona@ejemplo.com con Bearer eyJabc.def.ghi ${CLAVE_COD_ACC}=ADM999 ${CLAVE_LIGA_TOK}=TOK777 token=secreto123`,
  )
  const limpio = sanearErrorTecnico(err)
  assert.equal(limpio.includes(HOST_DOCS), false)
  assert.equal(limpio.includes(HOST_DRIVE), false)
  assert.equal(limpio.includes('persona@ejemplo.com'), false)
  assert.equal(limpio.includes('eyJabc'), false)
  assert.equal(limpio.includes('ADM999'), false)
  assert.equal(limpio.includes('TOK777'), false)
  assert.equal(limpio.includes('secreto123'), false)
  assert.equal(limpio.includes(CLAVE_COD_ACC), false)
  assert.equal(limpio.includes(CLAVE_LIGA_TOK), false)
  assert.ok(limpio.includes('[redactado]'))

  assert.equal(sanearErrorTecnico('No se pudo leer esa versión en Drive.'), 'No se pudo leer esa versión en Drive.')
})

test('UX-30: CODIGOS_ERROR_TECNICO, clasificarCodigoError y esquema cerrado sin detalle libre ni fugas en localStorage', () => {
  assert.deepEqual(CODIGOS_ERROR_TECNICO, [
    'OK',
    'ERR_RED',
    'ERR_CARGA',
    'ERR_CONGELAR',
    'ERR_VER_VERSION',
    'ERR_EXPORTAR',
    'ERR_PERMISO',
    'ERR_DESCONOCIDO',
  ])
  assert.equal(Object.isFrozen(CODIGOS_ERROR_TECNICO), true)
  assert.equal(clasificarCodigoError(new Error('403 Forbidden permiso denegado')), 'ERR_PERMISO')
  assert.equal(clasificarCodigoError(new Error('Failed to fetch network timeout')), 'ERR_RED')
  assert.equal(clasificarCodigoError(new Error('No encontrado 404 al cargar')), 'ERR_CARGA')
  assert.equal(clasificarCodigoError(new Error('Error raro'), 'congelar_reporte'), 'ERR_CONGELAR')
  assert.equal(clasificarCodigoError(new Error('Error raro'), 'ver_version'), 'ERR_VER_VERSION')
  assert.equal(clasificarCodigoError(new Error('Error raro'), 'exportar_lamina'), 'ERR_EXPORTAR')
  assert.equal(clasificarCodigoError(new Error('Error genérico')), 'ERR_DESCONOCIDO')

  const storage = crearStorageMock({
    [CLAVE_DIAGNOSTICO_TECNICO]: JSON.stringify([
      {
        fecha: '2026-12-13T10:00:00Z',
        appVersion: 'm14',
        pantalla: 'reporte_legacy',
        tarea: 'ver_version',
        duracionMs: 42,
        exito: false,
        detalle: `TEXTO_LIBRE_PROHIBIDO ${HOST_SHEETS}/d/X owner@mail.mx`,
        error: 'stack trace secreto',
        mensaje: 'otro campo libre',
      },
    ]),
  })
  globalThis.localStorage = storage
  try {
    const diagPrevio = obtenerDiagnosticoTecnico()
    assert.equal(diagPrevio.eventos.length, 1)
    assert.deepEqual(Object.keys(diagPrevio.eventos[0]).sort(), ['app_version', 'codigo_error', 'duracion_ms', 'exito', 'pantalla', 'tarea', 'ts'])
    assert.equal(diagPrevio.eventos[0].codigo_error, 'ERR_VER_VERSION')
    assert.equal('detalle' in diagPrevio.eventos[0], false)
    assert.equal('error' in diagPrevio.eventos[0], false)
    assert.equal('mensaje' in diagPrevio.eventos[0], false)

    for (let i = 0; i < 45; i++) {
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: `reporte_${i}`,
        tarea: 'congelar_reporte',
        duracionMs: 120 + i,
        exito: i % 2 === 0,
        error: new Error(`Fallo con contrato_privado.pdf ${HOST_SHEETS}/d/X owner@mail.mx $1,250,000 ${CLAVE_COD_ACC}=XYZ`),
        detalle: `texto libre que jamas debe guardarse`,
      })
    }
    const diag = obtenerDiagnosticoTecnico()
    assert.equal(diag.total, MAX_EVENTOS_DIAGNOSTICO)
    assert.equal(diag.eventos.length, 30)
    const guardadoRaw = storage.getItem(CLAVE_DIAGNOSTICO_TECNICO)
    assert.ok(guardadoRaw)
    const parsed = JSON.parse(guardadoRaw)
    assert.equal(parsed.length, 30)
    for (const ev of parsed) {
      assert.deepEqual(Object.keys(ev).sort(), ['app_version', 'codigo_error', 'duracion_ms', 'exito', 'pantalla', 'tarea', 'ts'])
      assert.ok(CODIGOS_ERROR_TECNICO.includes(ev.codigo_error))
      assert.equal('detalle' in ev, false)
    }

    for (const prohibido of ['contrato_privado.pdf', 'owner@mail.mx', '1,250,000', HOST_SHEETS, 'XYZ', CLAVE_COD_ACC, 'texto libre', 'TEXTO_LIBRE_PROHIBIDO']) {
      assert.equal(guardadoRaw.includes(prohibido), false, `No debe almacenar dato sensible o texto libre: ${prohibido}`)
    }
    assert.equal(diag.eventos[0].pantalla, 'reporte_15')
    assert.equal(diag.eventos[29].pantalla, 'reporte_44')
  } finally {
    delete globalThis.localStorage
  }
})

// 7. Integración en src/componentes/Reporte.jsx
await testAsync('Reporte.jsx: deshabilita congelar en histórico, alinea lámina y pantalla con corte y usa códigos cerrados', async () => {
  const storage = crearStorageMock()
  globalThis.localStorage = storage
  const llamadasApi = []
  const descargas = []
  const blobs = []
  class BlobStub {
    constructor(parts, opts) {
      this.parts = parts
      this.type = opts?.type || ''
    }
  }
  const mr = crearMiniReact()
  let modoVersion = 'vivo'
  let modoBoard = 'vivo'
  let fallarCongelar = false

  const versionCongeladaMock = {
    id: 'V-010',
    nombre: 'Corte M15',
    fecha: '2026-12-13T19:00:00Z',
    cifras: { porAccion: 98765 },
    activos_visuales: {
      portada: { titulo: 'Amalaya M15', subtitulo: 'Corte oficial', modo: 'congelado' },
      fecha_corte: '2026-12-13T19:00:00Z',
      version_levantamiento: 'corte-3d-v010',
      version_caminata: 'corte-walk-v010',
      version_ui: 'm14',
      activos: [
        { id: 'lamina-zona-nucleo', titulo: 'Lámina Zona Núcleo', ruta: '/amalaya-board/lamina-zona-nucleo.jpg?v=m14&corte=V-010', inmutable: false, tipo_referencia: 'referencia_versionada' },
      ],
    },
  }

  const mod = cargarModuloJsx('src/componentes/Reporte.jsx', {
    __h: mr.h,
    __Frag: mr.Fragment,
    react: mr.api,
    Blob: BlobStub,
    '../config.js': { BASE: '/amalaya-board/' },
    '../ux-reporte-calidad.js': {
      VERSION_PORTAL_UI,
      CODIGOS_ERROR_TECNICO,
      clasificarCodigoError,
      construirManifiestoVisualReporte,
      generarLaminaHtmlReporte,
      sanearErrorTecnico,
      registrarEventoTecnico,
    },
    '../datos.jsx': {
      usarDatos: () => ({
        sesion: { rol: 'master', nombre: 'Dirección' },
        datos: {
          Config: [
            { clave: 'nombre_proyecto', valor: 'Amalaya Test' },
            { clave: 'resumen_proyecto', valor: 'Resumen ejecutivo de prueba.' },
          ],
          Espacios: [{ id: 'E-001', nombre: 'Foro', tipo: 'venue', m2: '2400', estado_desarrollo: 'proyecto' }],
          Finanzas_Lineas: [],
          Factores: [],
          Escenarios: [],
          Rutas: [],
          Paradas: [],
          Versiones: [versionCongeladaMock],
        },
        modo: modoBoard,
        ultimaSync: new Date('2026-12-13T19:00:00Z'),
        congelada: modoVersion === 'congelada' ? versionCongeladaMock : (modoVersion === 'legacy' ? { id: 'V-001', nombre: 'Corte antiguo', fecha: '2026-10-21T00:00:00Z', cifras: { porAccion: 50000 } } : null),
        apiAccion: async (accion, payload) => {
          llamadasApi.push({ accion, payload })
          if (accion === 'verVersion') {
            return {
              version: versionCongeladaMock,
              datos: {
                Config: [{ clave: 'nombre_proyecto', valor: 'Amalaya Test' }],
                Espacios: [{ id: 'E-001', nombre: 'Foro', tipo: 'venue', m2: '2400', estado_desarrollo: 'proyecto' }],
                Finanzas_Lineas: [], Factores: [], Escenarios: [], Rutas: [], Paradas: [], Versiones: [],
              },
            }
          }
          if (fallarCongelar) {
            throw new Error(`Fallo en https://${HOST_DOCS}/spreadsheets/d/1SECRET Bearer AAA`)
          }
          return { fila: { id: 'V-011' } }
        },
        actualizar: async () => {},
        editarFila() {},
        crearFila: async () => ({}),
      }),
    },
    '../formato.js': { moneda: (n) => `$${Math.round(n || 0)}`, metros2: (n) => `${n} m²`, fechaHora: (d) => String(d || '') },
    '../calc.js': {
      resumenGlobal: () => ({
        valorPorAccion: { porAccion: 100000, total: 1000000, inmobiliario: 500000, operativo: 400000, regalias: 100000 },
        utilidadTotal: 250000,
        costoConstruccion: 400000,
        aniosRecuperacion: 4.5,
        porEspacio: [],
      }),
      mapaConfig: (cfg) => Object.fromEntries((cfg || []).map((c) => [String(c.clave).toLowerCase(), c.valor])),
      normalizarId: (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      m2Construidos: () => ({ m2c: 2400, cos: null, pisos: null }),
      lineasVigentes: () => [],
      configNum: () => 10,
    },
    '../recintos.js': { leerRecintos: () => ({ validos: [], errores: [] }), consolidarRecintos: () => null },
    './Rutas.jsx': { leerPuntos: () => [] },
    '../roles.js': { puedeCongelarRol: () => true },
    '../tipos.js': { nombreTipo: () => 'Venue' },
    './ImagenDrive.jsx': () => null,
    '../confianza.js': { confianzaEspacio: () => ({ m2: 'alta', posicion: 'alta' }), nombreNivel: (x) => x },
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
    window: {
      confirm: () => true,
      print() {},
      URL: {
        createObjectURL: (b) => { blobs.push(b); return 'blob:lamina-1' },
        revokeObjectURL() {},
      },
    },
    document: {
      createElement: () => ({
        href: '',
        download: '',
        click() { descargas.push({ href: this.href, download: this.download }) },
        remove() {},
      }),
      body: { appendChild() {} },
    },
  })

  // Stub global URL.createObjectURL usado directamente en Reporte.jsx
  const origCreate = globalThis.URL.createObjectURL
  const origRevoke = globalThis.URL.revokeObjectURL
  globalThis.URL.createObjectURL = (b) => { blobs.push(b); return 'blob:lamina-1' }
  globalThis.URL.revokeObjectURL = () => {}

  try {
    const Reporte = mod.default
    let tree = mr.render(Reporte, {})
    const botones = nodosDe(tree).filter((n) => n.type === 'button')

    // Exportar lámina en vivo (Moderado #5: nunca etiquetar vivo como "versión histórica")
    const btnLamina = botones.find((b) => textoDe(b).includes('Exportar lámina'))
    assert.ok(btnLamina, 'Reporte debe renderizar el botón Exportar lámina')
    btnLamina.props.onClick()
    assert.equal(descargas.length, 1)
    assert.match(descargas[0].download, /^lamina-.*\.html$/)
    const htmlLaminaVivo = blobs[0].parts.join('')
    assert.ok(htmlLaminaVivo.includes('Documento en vivo generado con los datos vigentes del momento; cifras sujetas a supuestos de trabajo.'))
    assert.equal(/versi[oó]n hist[oó]rica/i.test(htmlLaminaVivo), false, 'Lámina en vivo no debe etiquetarse como versión histórica')

    // Exportar lámina en demo (Moderado #5: nunca etiquetar demo como "versión histórica")
    modoBoard = 'demo'
    const treeDemo = mr.render(Reporte, {})
    const btnLaminaDemo = nodosDe(treeDemo).find((b) => b.type === 'button' && textoDe(b).includes('Exportar lámina'))
    btnLaminaDemo.props.onClick()
    const htmlLaminaDemo = blobs[blobs.length - 1].parts.join('')
    assert.ok(htmlLaminaDemo.includes('Demostración — cifras ilustrativas sujetas a supuestos de trabajo.'))
    assert.equal(/versi[oó]n hist[oó]rica/i.test(htmlLaminaDemo), false, 'Lámina en demo no debe etiquetarse como versión histórica')

    // Exportar lámina en copia local en navegador (Moderado #5: distinguir los 4 estados reales)
    modoBoard = 'copia'
    const treeCopia = mr.render(Reporte, {})
    const btnLaminaCopia = nodosDe(treeCopia).find((b) => b.type === 'button' && textoDe(b).includes('Exportar lámina'))
    btnLaminaCopia.props.onClick()
    const htmlLaminaCopia = blobs[blobs.length - 1].parts.join('')
    assert.ok(htmlLaminaCopia.includes('Copia local en navegador (sin conexión con el servidor al exportar); cifras sujetas a supuestos de trabajo.'))
    assert.equal(/versi[oó]n hist[oó]rica/i.test(htmlLaminaCopia), false, 'Lámina en copia local sin corte no debe etiquetarse como versión histórica')
    assert.equal(/documento en vivo/i.test(htmlLaminaCopia), false, 'Lámina en copia local no debe etiquetarse como documento en vivo')

    modoVersion = 'congelada'
    const treeCopiaCong = mr.render(Reporte, {})
    const btnLaminaCopiaCong = nodosDe(treeCopiaCong).find((b) => b.type === 'button' && textoDe(b).includes('Exportar lámina'))
    btnLaminaCopiaCong.props.onClick()
    const htmlLaminaCopiaCong = blobs[blobs.length - 1].parts.join('')
    assert.ok(htmlLaminaCopiaCong.includes('Versión histórica congelada — proyección sujeta a supuestos de trabajo al corte.'))
    modoVersion = 'vivo'

    modoBoard = 'vivo'
    tree = mr.render(Reporte, {})

    // Abrir dropdown de Versiones y congelar con activos_visuales (inmutable: false en rutas web estáticas)
    const btnVer = botones.find((b) => textoDe(b).includes('Versiones'))
    btnVer.props.onClick()
    tree = mr.render(Reporte, {})
    const btnCongelar = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Congelar esta versión'))
    assert.ok(btnCongelar)
    assert.equal(btnCongelar.props.disabled, false)
    await btnCongelar.props.onClick()

    assert.equal(llamadasApi.length, 1)
    assert.equal(llamadasApi[0].accion, 'congelarReporte')
    assert.ok(llamadasApi[0].payload.activos_visuales, 'congelarReporte debe enviar activos_visuales')
    assert.equal(llamadasApi[0].payload.activos_visuales.version_levantamiento, VERSION_LEVANTAMIENTO)
    assert.equal(llamadasApi[0].payload.activos_visuales.version_caminata, VERSION_CAMINATA)
    assert.equal(llamadasApi[0].payload.activos_visuales.version_app, VERSION_PORTAL_UI)
    assert.equal(llamadasApi[0].payload.activos_visuales.version_ui, VERSION_PORTAL_UI)
    assert.ok(llamadasApi[0].payload.activos_visuales.activos.every((a) => a.inmutable === false && a.tipo_referencia === 'referencia_versionada'))

    // Error al congelar: debe sanearse en UI y registrar código cerrado en diagnóstico técnico sin detalle libre
    fallarCongelar = true
    await btnCongelar.props.onClick()
    tree = mr.render(Reporte, {})
    const alerta = nodosDe(tree).find((n) => n.props?.role === 'alert')
    assert.ok(alerta)
    assert.equal(textoDe(alerta).includes(HOST_DOCS), false)
    assert.ok(textoDe(alerta).includes('[redactado]'))

    const diag = obtenerDiagnosticoTecnico()
    const evFallo = diag.eventos.find((e) => e.tarea === 'congelar_reporte' && e.exito === false)
    assert.ok(evFallo)
    assert.equal(evFallo.codigo_error, 'ERR_CONGELAR')
    assert.equal('detalle' in evFallo, false)

    // Bloqueante #4: Al abrir una versión histórica (viendo), deshabilita "Congelar esta versión", muestra aviso y bloquea congelarReporte
    const btnVerHist = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('V-010'))
    assert.ok(btnVerHist)
    await btnVerHist.props.onClick()
    tree = mr.render(Reporte, {})
    const btnVerDesp = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Versiones'))
    btnVerDesp.props.onClick()
    tree = mr.render(Reporte, {})
    const btnCongelarHist = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Congelar esta versión'))
    assert.equal(btnCongelarHist.props.disabled, true, 'Botón congelar debe estar deshabilitado en consulta histórica')
    assert.ok(textoDe(tree).includes('Vuelve a la versión en vivo para congelar un corte nuevo'))
    const llamadasAntes = llamadasApi.length
    await btnCongelarHist.props.onClick()
    assert.equal(llamadasApi.length, llamadasAntes, 'Llamado manual estando en histórico no debe invocar congelarReporte')

    // Exportar lámina en corte V-010: coherencia con pantalla ($98765, metadatos del corte y nota de recalculado en desgloses faltantes)
    const btnLaminaHist = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('Exportar lámina'))
    btnLaminaHist.props.onClick()
    const htmlLaminaHist = blobs[blobs.length - 1].parts.join('')
    assert.ok(htmlLaminaHist.includes('$98765'))
    assert.ok(htmlLaminaHist.includes('Corte M15'))
    assert.ok(htmlLaminaHist.includes('Versión UI: m14'))
    assert.ok(htmlLaminaHist.includes('Levantamiento: corte-3d-v010'))
    assert.ok(htmlLaminaHist.includes('Versión histórica congelada — proyección sujeta a supuestos de trabajo al corte.'))
    assert.ok(htmlLaminaHist.includes('Recalculado desde datos del corte (no incluido en snapshot antiguo)'))
    assert.ok(textoDe(tree).includes('$98765'))
    assert.ok(textoDe(tree).includes('Recalculado desde datos del corte (no incluido en snapshot antiguo)'))

    // Volver a vivo para probar vista congelada desde props (congelada y legacy)
    const btnVolver = nodosDe(tree).find((n) => n.type === 'button' && textoDe(n).includes('volver a la versión en vivo'))
    btnVolver.props.onClick()

    // Vista congelada con activos_visuales y vista congelada legacy (fallback)
    for (const mVer of ['congelada', 'legacy']) {
      modoVersion = mVer
      const tFrozen = mr.render(Reporte, {})
      const exp = nodosDe(tFrozen).find((n) => n.props?.['data-ux'] === 'expediente-visual')
      assert.ok(exp, `Debe mostrar expediente visual en modo ${mVer}`)
      const txtExp = textoDe(exp)
      assert.ok(txtExp.includes('Expediente visual e inmutabilidad de corte'))
      if (mVer === 'congelada') {
        assert.ok(txtExp.includes('corte-3d-v010'))
        assert.ok(txtExp.includes('corte-walk-v010'))
        assert.ok(txtExp.includes('UI m14'))
      } else {
        assert.ok(txtExp.includes('Corte previo sin inventario visual de activos · datos recalculados donde falten'))
        assert.equal(txtExp.includes(VERSION_LEVANTAMIENTO), false, 'Legacy no debe fingir versión de levantamiento del runtime actual')
        assert.equal(txtExp.includes(VERSION_CAMINATA), false, 'Legacy no debe fingir versión de caminata del runtime actual')
      }
      assert.equal(textoDe(tFrozen).includes('Impacto territorial agregado por corredor'), false, 'Snapshot congelado mantiene oculto ImpactoTerritorialPAC')
    }
  } finally {
    globalThis.URL.createObjectURL = origCreate
    globalThis.URL.revokeObjectURL = origRevoke
    delete globalThis.localStorage
  }
})

// 8. Contrato de las 5 tareas principales en escritorio + viewport móvil 390×844
test('TAREAS_CALIDAD_M15: verifica contrato de las 5 tareas en escritorio y móvil 390×844', () => {
  assert.equal(TAREAS_CALIDAD_M15.length, 5)
  const esperadas = [
    'src/componentes/Mapa.jsx',
    'src/componentes/PlanAccion.jsx',
    'src/componentes/Biblioteca3D.jsx',
    'src/componentes/Reporte.jsx',
    'src/componentes/AyudaPantalla.jsx',
  ]
  assert.deepEqual(
    TAREAS_CALIDAD_M15.map((t) => t.componente),
    esperadas,
  )

  for (const tarea of TAREAS_CALIDAD_M15) {
    assert.equal(tarea.movil.viewport, '390×844')
    assert.equal(tarea.movil.maxAnchoPx, 390)
    assert.equal(tarea.movil.altoPx, 844)
    const src = leer(tarea.componente)
    // Compilación JSX limpia de cada una de las 5 pantallas
    const compiled = transformSync(src, {
      loader: 'jsx',
      jsx: 'automatic',
      format: 'esm',
      sourcefile: tarea.componente,
    })
    assert.equal(compiled.warnings.length, 0, `${tarea.componente} sin advertencias JSX`)

    for (const reqToken of [...tarea.escritorio.requisitos, ...tarea.movil.requisitos]) {
      assert.ok(src.includes(reqToken), `${tarea.componente} debe cumplir contrato "${reqToken}"`)
    }
  }

  // Verificar reglas CSS móviles 390×844 en mapa-workspace.css y portal.css
  const mapaCss = leer('src/mapa-workspace.css')
  assert.match(mapaCss, /@media\(max-width:900px\)/)
  const portalCss = leer('src/portal.css')
  assert.match(portalCss, /@media\(max-width:700px\)/)
})

// 9. Careta estricta en todos los archivos tocados/creados (por digest SHA-256)
test('Careta estricta: cero credenciales, URLs de Sheets/Drive o datos privados en archivos M15-04', () => {
  const hash16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
  const digestsProhibidos = new Set([
    'd5358ec522f20c55', '957e984230c0adf1', 'b1b716da14a18f61', '45614290270f9909',
    '47f6c8c4b34d11e5', 'f946ec75008dd601', 'ac1964eb089654e0', '9ecd60ff3bca4fec',
    'cfc9f9d59644d2c7', '3921a7d7066d4666', 'cfe0815a32292cc3',
    '1507e991ed63ae16', 'ccd3fbe81fa3a5a0', 'f2b813e6b9df9b38', 'ba9ccef5409ef277',
    'e9db363b9bbfbc97', 'f6166b45feca480d', '8284b92531032782', '74ccf63e6510aade',
    '459911cc951c7cc7',
  ])
  const archivos = [
    'src/ux-reporte-calidad.js',
    'src/componentes/Reporte.jsx',
    'src/chinche-contexto.js',
    'public/chinche.js',
    'scripts/pruebas-ux-p2.mjs',
  ]
  for (const rel of archivos) {
    const lower = leer(rel).toLowerCase()
    const tokens = lower.match(/[a-z0-9_]+/g) || []
    const words = lower.match(/[a-z]+/g) || []
    const bigrams = words.slice(0, -1).map((w, i) => `${w} ${words[i + 1]}`)
    const urls = (lower.match(/[a-z0-9.-]+\.[a-z]{2,}\/[a-z0-9_/-]+/g) || [])
      .map((u) => u.split('/').slice(0, 2).join('/'))
    for (const cand of [...tokens, ...bigrams, ...urls]) {
      assert.equal(digestsProhibidos.has(hash16(cand)), false, `${rel} expone literal prohibido (${hash16(cand)})`)
    }
  }
})

console.log(`\nUX-P2 (M15-04): ${aprobadas} bloque(s) de prueba verificados correctamente.`)
