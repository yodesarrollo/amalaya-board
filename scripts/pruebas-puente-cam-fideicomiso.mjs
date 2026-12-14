#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { transformSync } from 'esbuild'

import {
  PUENTE_CAPAS_KEY,
  PUENTE_CAPAS_VERSION,
  escaparHtml,
  normalizarTramoCapas,
  leerTramoCapas,
  guardarTramoCapas,
  limpiarTramoCapas,
  formatoMonedaPuente,
  formatoPorcentajePuente,
  formatoDecimalPuente,
  generarBloqueCorredorCamHtml,
  insertarBloqueCorredorEnLaminaHtml,
} from '../src/puente-capas-cam.js'
import * as capasModel from '../public/capas/model.js'
import { scene as capasScene } from '../public/capas/scene.js'

const {
  LAYERS,
  FIDEICOMISO_BENEFICIOS,
  NADBANK_CRITERIA,
  estimateCorridorCapex,
  estimateCorridorOperations,
  estimateSolarAutonomy,
  estimateComplementaryRevenues,
} = capasModel
import { mapaConfig, resumenGlobal } from '../src/calc.js'
import { generarLaminaHtmlReporte, VERSION_PORTAL_UI } from '../src/ux-reporte-calidad.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8')

let aprobadas = 0
function test(nombre, fn) {
  fn()
  aprobadas++
  console.log(`  ✓ ${nombre}`)
}

function crearStorageMock(inicial = {}, { failGet = false, failSet = false, failRemove = false } = {}) {
  const mapa = new Map(Object.entries(inicial))
  return {
    getItem(k) {
      if (failGet) throw new Error('Storage lectura bloqueada')
      return mapa.has(k) ? mapa.get(k) : null
    },
    setItem(k, v) {
      if (failSet) throw new Error('QuotaExceededError')
      mapa.set(k, String(v))
    },
    removeItem(k) {
      if (failRemove) throw new Error('Storage borrado bloqueado')
      mapa.delete(k)
    },
    _mapa: mapa,
  }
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
  return {
    h,
    Fragment,
    render,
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
  if (Array.isArray(el)) return el.map(textoDe).join(' ').replace(/\s+/g, ' ').trim()
  if (typeof el === 'object') return `${textoDe(el.children)} ${el.props?.children ? textoDe(el.props.children) : ''}`.replace(/\s+/g, ' ').trim()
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
    setTimeout: (fn, ms, ...args) => {
      const id = setTimeout(fn, ms, ...args)
      if (id && typeof id.unref === 'function') id.unref()
      return id
    },
    clearTimeout,
    document: mocks.document || { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} } },
    window: mocks.window || { print() {}, confirm: () => true },
    requestAnimationFrame: () => 0,
  }
  vm.runInNewContext(out.code, ctx, { timeout: 2500 })
  return mod.exports
}

function construirPayloadDesdeModelo() {
  const ids = ['piso', 'drenaje', 'arboles', 'bancas', 'exposiciones', 'luces', 'solar', 'pantallas', 'conectividad']
  const est = estimateCorridorCapex(ids, { lengthMeters: 250, totemSpacing: 50 })
  const ops = estimateCorridorOperations(ids, { lengthMeters: 250, totemSpacing: 50, localesAdheridos: 14, cuotaMensualCam: 5000 })
  const solar = estimateSolarAutonomy(ids, { lengthMeters: 250, totemSpacing: 50, coverageRatio: 0.65, autonomyHours: 8 })
  const comp = estimateComplementaryRevenues(ids, { lengthMeters: 250, totemSpacing: 50, comisionGaleriaPct: 12.5, habilitarAgua10: true })
  const r2 = (n) => Math.round(n * 100) / 100
  const combinadoIngresosAnuales = r2(ops.ingresosTotalesAnuales + comp.totalComplementarioAnual)
  return {
    v: 1,
    actualizadoEn: '2026-12-14T01:00:00.000Z',
    tramo: {
      longitudM: est.lengthMeters,
      separacionTotemM: est.totemSpacing,
      capas: est.items.map((x) => x.id),
      capasDetalle: est.items.map((x) => ({ id: x.id, label: x.label, theme: x.theme })),
      fondo: 'croquis',
      tema: 'todo',
      modo: 'tema',
    },
    parametros: {
      localesAdheridos: ops.localesAdheridos,
      cuotaMensualCam: ops.cuotaMensualCam,
      solarCoveragePct: 65,
      solarAutonomyHours: 8,
      comisionGaleriaPct: comp.comisionGaleriaPct,
      obrasRotativas: comp.obrasRotativas,
      precioPromedioObra: comp.precioPromedioObra,
      tasaVentaAnualPct: comp.tasaVentaAnualPct,
      pautaMensualPantalla: comp.pautaMensualPantalla,
      habilitarAgua10: comp.habilitarAgua10,
    },
    resumen: {
      capexTotal: est.totalCapex,
      capexPorMetro: r2(est.capexPerMeter),
      capexPartidas: est.items.map((x) => ({ id: x.id, label: x.label, modo: x.modo, cantidad: x.quantity, costoUnitario: x.unitCost, subtotal: x.subtotal })),
      camOpexAnual: ops.opexAnual,
      camOpexMensual: r2(ops.opexAnual / 12),
      camIngresosPropiosAnuales: ops.ingresosPropiosAnuales,
      camIngresosPropiosMensuales: r2(ops.ingresosPropiosAnuales / 12),
      camAportacionAnual: ops.aportacionCamAnual,
      camAportacionMensual: r2(ops.aportacionCamAnual / 12),
      camIngresosTotalesAnuales: ops.ingresosTotalesAnuales,
      camIngresosTotalesMensuales: r2(ops.ingresosTotalesAnuales / 12),
      camBalanceAnual: ops.balanceOperativoAnual,
      camBalanceMensual: r2(ops.balanceOperativoAnual / 12),
      camCoberturaOpexPct: ops.coberturaOpexPct,
      camCuotaEquilibrioMensual: ops.cuotaEquilibrioMensualPorLocal,
      solarActivo: solar.solarActivo,
      solarDemandaKwhDia: solar.kwhDiaDemanda,
      solarGeneracionKwhDia: solar.kwhDiaGeneracion,
      solarCoberturaPct: solar.coberturaSolarPct,
      solarBancoBateriasKwh: solar.bancoBateriasKwh,
      solarKwpInstalados: solar.kwpInstalados,
      solarAreaM2: solar.areaSolarM2,
      solarVeredicto: solar.veredicto,
      complementariosGaleriaQrAnual: comp.galeriaQrAnual,
      complementariosPantallasAnual: comp.publicidadPantallasAnual,
      complementariosAgua10Anual: comp.agua10Anual,
      complementariosTotalAnual: comp.totalComplementarioAnual,
      complementariosTotalMensual: r2(comp.totalComplementarioAnual / 12),
      combinadoIngresosAnuales,
      combinadoIngresosMensuales: r2(combinadoIngresosAnuales / 12),
      combinadoBalanceAnual: r2(combinadoIngresosAnuales - ops.opexAnual),
      combinadoBalanceMensual: r2((combinadoIngresosAnuales - ops.opexAnual) / 12),
      combinadoCoberturaOpexPct: r2((combinadoIngresosAnuales / ops.opexAnual) * 100),
    },
    fideicomiso: {
      reglaActiva: ops.reglaFideicomiso,
      beneficios: FIDEICOMISO_BENEFICIOS,
      criteriosBancables: {
        cubiertos: est.nadbank.met,
        total: est.nadbank.total || NADBANK_CRITERIA.length,
        porcentaje: est.nadbank.percent,
        criterios: est.nadbank.checks.map((c) => ({
          id: c.id,
          label: c.label,
          detail: c.detail,
          met: c.met,
          matched: c.matched.map((id) => LAYERS.find((l) => l.id === id)?.label || id),
        })),
      },
    },
  }
}

console.log('Puente Por Capas ↔ Financiero ↔ Reporte (B1 · M16-02) — suite completa')

// 1. Contrato, normalización y coherencia mensual/anual
test('normalizarTramoCapas normaliza v:1, clamps numéricos y deriva cifras mensuales', () => {
  assert.equal(PUENTE_CAPAS_KEY, 'amalaya_tramo_capas_v1')
  assert.equal(PUENTE_CAPAS_VERSION, 1)

  const muestra = construirPayloadDesdeModelo()
  const norm = normalizarTramoCapas(muestra)
  assert.ok(norm)
  assert.equal(norm.v, 1)
  assert.equal(norm.tramo.longitudM, 250)
  assert.equal(norm.tramo.capas.length, 9)
  assert.equal(norm.resumen.camOpexMensual, Math.round((norm.resumen.camOpexAnual / 12) * 100) / 100)
  assert.equal(norm.fideicomiso.criteriosBancables.cubiertos, 4)
  assert.equal(norm.fideicomiso.criteriosBancables.porcentaje, 100)

  // Parcial con solo mensual deriva anual y acota longitud extrema
  const parcial = normalizarTramoCapas({
    tramo: { lengthMeters: 99999, totemSpacing: -5, capas: ['piso', 'piso', 'solar'] },
    resumen: { capexTotal: 1000000, camOpexMensual: 10000, camIngresosPropiosMensuales: 3000 },
  })
  assert.ok(parcial)
  assert.equal(parcial.tramo.longitudM, 2000)
  assert.equal(parcial.tramo.separacionTotemM, 50)
  assert.deepEqual(parcial.tramo.capas, ['piso', 'solar'])
  assert.equal(parcial.resumen.camOpexAnual, 120000)
  assert.equal(parcial.resumen.camIngresosPropiosAnuales, 36000)
  assert.equal(parcial.resumen.capexPorMetro, 500)

  assert.match(formatoMonedaPuente(1250000), /1,250,000\s+MXN/)
  assert.equal(formatoPorcentajePuente(85.25, 1), '85.3%')
  assert.equal(formatoDecimalPuente(12.5), '12.5')
})

// 2. Guardado, lectura, limpieza y tolerancia a JSON corrupto / errores de storage
test('guardarTramoCapas, leerTramoCapas y limpiarTramoCapas toleran JSON corrupto y storage bloqueado', () => {
  const storage = crearStorageMock()
  const payload = construirPayloadDesdeModelo()
  const guardado = guardarTramoCapas(payload, storage)
  assert.ok(guardado)
  assert.ok(storage._mapa.has(PUENTE_CAPAS_KEY))

  const leido = leerTramoCapas(storage)
  assert.deepEqual(leido, guardado)

  assert.equal(limpiarTramoCapas(storage), true)
  assert.equal(storage._mapa.has(PUENTE_CAPAS_KEY), false)
  assert.equal(leerTramoCapas(storage), null)

  // JSON corrupto / tipos inválidos / versión no soportada
  for (const basura of ['{corrupto', 'null', '[]', '"hola"', '{"v":99,"tramo":{}}', '{"otro":1}']) {
    const sCorrupto = crearStorageMock({ [PUENTE_CAPAS_KEY]: basura })
    assert.equal(leerTramoCapas(sCorrupto), null, `Debe tolerar basura: ${basura}`)
  }
  assert.equal(normalizarTramoCapas(null), null)
  assert.equal(normalizarTramoCapas([1, 2, 3]), null)
  assert.equal(normalizarTramoCapas('{mal'), null)

  // Storage bloqueado no arroja excepción
  const sFail = crearStorageMock({ [PUENTE_CAPAS_KEY]: JSON.stringify(payload) }, { failGet: true, failSet: true, failRemove: true })
  assert.equal(leerTramoCapas(sFail), null)
  assert.equal(guardarTramoCapas(payload, sFail), null)
  assert.equal(limpiarTramoCapas(sFail), false)
})

// 3. Escape estricto anti-XSS en la lámina HTML
test('generarBloqueCorredorCamHtml e insertarBloqueCorredorEnLaminaHtml escapan estrictamente XSS', () => {
  const xss = '<script>alert("xss")</script><img src=x onerror="alert(1)">\'"><svg onload=alert(1)>'
  assert.equal(/<script|<img|<svg/i.test(escaparHtml(xss)), false)

  const malicioso = construirPayloadDesdeModelo()
  malicioso.tramo.capasDetalle[0].label = `Piso ${xss}`
  malicioso.resumen.solarVeredicto = `Veredicto ${xss}`
  malicioso.fideicomiso.reglaActiva = `Regla ${xss}`
  malicioso.fideicomiso.beneficios[0].titulo = `Titulo ${xss}`
  malicioso.fideicomiso.criteriosBancables.criterios[0].label = `Criterio ${xss}`
  malicioso.notas = `Notas ${xss}`

  const baseHtml = generarLaminaHtmlReporte({
    titulo: 'Amalaya',
    subtitulo: 'Prueba',
    fechaCorte: '2026-12-14',
    seccionId: 'r-valor',
    textoResumen: 'Resumen',
    indicadores: [{ etiqueta: 'Valor', valor: '$100 MXN' }],
  })
  const htmlFinal = insertarBloqueCorredorEnLaminaHtml(baseHtml, malicioso)

  assert.ok(htmlFinal.includes('id="r-corredor-cam"'))
  assert.equal(/<script/i.test(htmlFinal), false, 'Jamás debe inyectar <script> sin escapar')
  assert.equal(/<img/i.test(htmlFinal), false, 'Jamás debe inyectar <img> sin escapar')
  assert.equal(/<svg/i.test(htmlFinal), false, 'Jamás debe inyectar <svg> sin escapar')
  assert.equal(/<[^>]*\bon(?:error|load|click)\s*=/i.test(htmlFinal), false, 'Jamás debe inyectar atributos de evento dentro de una etiqueta HTML')
  assert.ok(htmlFinal.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'))
  assert.ok(htmlFinal.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'))
  assert.ok(htmlFinal.includes('&lt;svg onload=alert(1)&gt;'))

  const bloqueVacio = generarBloqueCorredorCamHtml(null)
  assert.ok(bloqueVacio.includes('id="r-corredor-cam"'))
  assert.ok(bloqueVacio.includes('Sin tramo enviado'))

  // Secuencias especiales de String.prototype.replace ($&, $$, $') no deben expandir marcadores
  const conDolarEspecial = construirPayloadDesdeModelo()
  conDolarEspecial.notas = "Oferta $& $$ $' $` segura"
  const htmlDolar = insertarBloqueCorredorEnLaminaHtml(baseHtml, conDolarEspecial)
  assert.equal((htmlDolar.match(/<footer class="legend">/g) || []).length, 1, 'No debe duplicar footer ante $&/$$/$\'')
  assert.ok(htmlDolar.includes('Oferta $&amp; $$ $&#39; $` segura'))
})

// 4. Aislamiento estricto respecto a resumenGlobal() de calc.js
test('El puente es 100% aislado: resumenGlobal() de calc.js no cambia con amalaya_tramo_capas_v1 activo', () => {
  const modeloBase = {
    espacios: [{ id: 'E-001', nombre: 'Venue', tipo: 'venue', m2: 1000 }],
    factores: [],
    lineas: [
      { id: 'L-1', espacio_id: 'E-001', escenario_id: '', concepto: 'Renta', tipo: 'ingreso', monto_anual: '1200000' },
      { id: 'L-2', espacio_id: 'E-001', escenario_id: '', concepto: 'Costo', tipo: 'costo', monto_anual: '200000' },
    ],
    escenarios: [],
    config: mapaConfig([
      { clave: 'valor_m2_venue', valor: '15000' },
      { clave: 'costo_m2_venue', valor: '9000' },
      { clave: 'acciones_emitidas', valor: '1000' },
      { clave: 'multiplo_operativo', valor: '6' },
    ]),
  }

  const antes = resumenGlobal(modeloBase)
  const storage = crearStorageMock()
  globalThis.localStorage = storage
  try {
    guardarTramoCapas(construirPayloadDesdeModelo(), storage)
    const conTramo = resumenGlobal(modeloBase)
    assert.deepEqual(conTramo, antes)
    limpiarTramoCapas(storage)
    const despuesLimpiar = resumenGlobal(modeloBase)
    assert.deepEqual(despuesLimpiar, antes)
  } finally {
    delete globalThis.localStorage
  }
})

// 5. Contrato y ejecución real de #send-finanzas en public/capas/app.js (sin imports desde src/)
test('public/capas/ incluye #send-finanzas, reutiliza model.js, guarda amalaya_tramo_capas_v1 al clic y enlaza al portal', () => {
  const html = leer('public/capas/index.html')
  const appJs = leer('public/capas/app.js')

  assert.ok(html.includes('id="send-finanzas"'), 'public/capas/index.html debe incluir #send-finanzas')
  assert.ok(html.includes('id="copy-finanzas"'))
  assert.ok(html.includes('Enviar a Financiero y Reporte'))
  assert.ok(html.includes('id="puente-confirmacion"'))

  assert.equal(/from\s+['"][^'"]*src\//.test(appJs), false, 'public/capas/app.js NO debe importar desde src/')
  assert.ok(appJs.includes("'amalaya_tramo_capas_v1'"))
  assert.ok(appJs.includes('#send-finanzas'))
  assert.ok(appJs.includes('FIDEICOMISO_BENEFICIOS'))
  assert.ok(appJs.includes('NADBANK_CRITERIA'))
  assert.ok(appJs.includes('../?seccion=finanzas'))
  assert.ok(appJs.includes('../?seccion=reporte'))
  assert.ok(appJs.includes('../'))

  // Ejecutar public/capas/app.js en VM con DOM simulado y pulsar #send-finanzas
  const compiled = transformSync(appJs, { loader: 'js', format: 'cjs', sourcefile: 'public/capas/app.js' })
  assert.equal(compiled.warnings.length, 0)

  const nodos = new Map()
  const getNodo = (sel) => {
    if (!nodos.has(sel)) {
      nodos.set(sel, {
        textContent: '',
        innerHTML: '',
        value: sel === '#budget-length' ? '200' : '12',
        checked: false,
        disabled: false,
        hidden: true,
        style: {},
        dataset: {},
        attrs: {},
        onclick: null,
        addEventListener() {},
        setAttribute(k, v) { this.attrs[k] = v },
        toggleAttribute() {},
      })
    }
    return nodos.get(sel)
  }
  const storage = crearStorageMock()
  const appCtx = {
    module: { exports: {} },
    exports: {},
    require: (id) => {
      if (id.startsWith('./model.js')) return capasModel
      if (id.startsWith('./scene.js')) return { scene: capasScene }
      return {}
    },
    URL,
    URLSearchParams,
    Intl: globalThis.Intl,
    Date,
    Math,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    JSON,
    Blob: globalThis.Blob,
    localStorage: storage,
    location: { search: '', hash: '#capas=piso,drenaje,arboles,solar,pantallas,exposiciones', href: 'https://example.test/amalaya-board/capas/index.html#capas=piso,drenaje,arboles,solar,pantallas,exposiciones' },
    history: { replaceState() {} },
    window: { innerWidth: 1280, addEventListener() {}, print() {} },
    document: {
      body: { classList: { add() {}, toggle() {}, contains: () => false } },
      querySelector: (sel) => getNodo(sel),
      querySelectorAll: () => [],
      addEventListener() {},
      createElement: () => ({ click() {}, setAttribute() {} }),
    },
  }
  vm.runInNewContext(compiled.code, appCtx, { timeout: 2500 })

  const sendBtn = getNodo('#send-finanzas')
  assert.equal(typeof sendBtn.onclick, 'function', '#send-finanzas debe registrar manejador onclick')
  sendBtn.onclick()

  const guardadoRaw = storage.getItem(PUENTE_CAPAS_KEY)
  assert.ok(guardadoRaw, 'Pulsar #send-finanzas debe persistir amalaya_tramo_capas_v1 en localStorage')
  const leido = leerTramoCapas(storage)
  assert.ok(leido)
  assert.equal(leido.v, 1)
  assert.deepEqual(leido.tramo.capas, ['piso', 'drenaje', 'arboles', 'solar', 'pantallas', 'exposiciones'])
  assert.ok(leido.resumen.capexTotal > 0)
  assert.ok(leido.resumen.camOpexMensual > 0 && leido.resumen.camOpexAnual > 0)
  assert.ok(leido.resumen.solarCoberturaPct > 0)
  assert.ok(leido.resumen.complementariosTotalAnual > 0)
  assert.equal(leido.fideicomiso.beneficios.length, 5)
  assert.equal(leido.fideicomiso.criteriosBancables.total, 4)

  const conf = getNodo('#puente-confirmacion')
  assert.equal(conf.hidden, false)
  assert.ok(conf.innerHTML.includes('../?seccion=finanzas'))
  assert.ok(conf.innerHTML.includes('../?seccion=reporte'))
  assert.equal(getNodo('#atributos-feedback').textContent, 'Tramo enviado a Financiero y Reporte.')
})

// 6. Tarjeta plegable en src/componentes/Financiero.jsx (estado plegado/desplegado, recargar, limpiar, aislado)
test('Financiero.jsx renderiza tarjeta plegable aislada, lee amalaya_tramo_capas_v1 y permite recargar y limpiar', () => {
  const storage = crearStorageMock()
  const payload = construirPayloadDesdeModelo()
  guardarTramoCapas(payload, storage)
  globalThis.localStorage = storage

  const escrituras = []
  const mr = crearMiniReact()

  try {
    const mod = cargarModuloJsx('src/componentes/Financiero.jsx', {
      __h: mr.h,
      __Frag: mr.Fragment,
      react: mr.api,
      '../datos.jsx': {
        usarDatos: () => ({
          sesion: { rol: 'admin', nombre: 'Dirección' },
          modo: 'vivo',
          datos: {
            Config: [{ clave: 'acciones_emitidas', valor: '1000' }],
            Espacios: [{ id: 'E-001', nombre: 'Venue', tipo: 'venue', m2: '1000' }],
            Finanzas_Lineas: [{ id: 'L-1', espacio_id: 'E-001', tipo: 'ingreso', concepto: 'Renta', monto_anual: '1200000' }],
            Factores: [],
            Escenarios: [],
          },
          guardados: {},
          editarFila: (...args) => escrituras.push(args),
          crearFila: async (...args) => { escrituras.push(args); return {} },
          borrarFila: (...args) => escrituras.push(args),
        }),
      },
      '../roles.js': { puedeEditarRol: () => true },
      '../tipos.js': { nombreTipo: (t) => t },
      '../formato.js': { moneda: formatoMonedaPuente, porcentaje: formatoPorcentajePuente },
      './AvisoIncompleto.jsx': Object.assign(() => null, { ListaErrores: () => null }),
      './AvisoSupuestos.jsx': () => null,
      '../confianza.js': { haySupuestosFinancieros: () => false },
      '../calc.js': {
        resumenGlobal: (arg) => resumenGlobal(arg),
        resumenEspacio: () => ({ ingreso: 1200000, costo: 0, utilidad: 1200000, regalias: 0, errores: [] }),
        montoLinea: () => ({ valor: 1200000, error: null }),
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
      '../puente-capas-cam.js': {
        PUENTE_CAPAS_KEY,
        leerTramoCapas: () => leerTramoCapas(storage),
        limpiarTramoCapas: () => limpiarTramoCapas(storage),
        formatoPorcentajePuente,
        formatoDecimalPuente,
        formatoFechaPuente: () => '14 dic 2026',
      },
    })

    const Financiero = mod.default
    let tree = mr.render(Financiero, {})
    const secPuente = nodosDe(tree).find((n) => n.props?.['data-puente'] === 'capas-cam')
    assert.ok(secPuente, 'Financiero debe renderizar la tarjeta del puente Por Capas')
    const btnToggle = nodosDe(secPuente).find((n) => n.type === 'button')
    assert.equal(btnToggle.props['aria-expanded'], false, 'La tarjeta debe iniciar plegada')

    // Desplegar tarjeta
    btnToggle.props.onClick()
    tree = mr.render(Financiero, {})
    const secAbierta = nodosDe(tree).find((n) => n.props?.['data-puente'] === 'capas-cam')
    const txtAbierto = textoDe(secAbierta)
    assert.ok(txtAbierto.includes('OPEX CAM'))
    assert.ok(txtAbierto.includes('Autonomía solar'))
    assert.ok(txtAbierto.includes('Ingresos complementarios'))
    assert.ok(txtAbierto.includes('Fideicomiso PAC'))
    assert.ok(txtAbierto.includes('Criterios bancables'))
    assert.ok(txtAbierto.includes('100% aislada'))

    // Modificar storage externamente y probar Recargar
    const actualizado = construirPayloadDesdeModelo()
    actualizado.tramo.longitudM = 400
    guardarTramoCapas(actualizado, storage)
    const btnRecargar = nodosDe(secAbierta).find((n) => n.type === 'button' && textoDe(n).includes('Recargar'))
    assert.ok(btnRecargar)
    btnRecargar.props.onClick()
    tree = mr.render(Financiero, {})
    assert.ok(textoDe(nodosDe(tree).find((n) => n.props?.['data-puente'] === 'capas-cam')).includes('400 m'))

    // Probar Limpiar
    const secPostRecarga = nodosDe(tree).find((n) => n.props?.['data-puente'] === 'capas-cam')
    const btnLimpiar = nodosDe(secPostRecarga).find((n) => n.type === 'button' && textoDe(n).includes('Limpiar'))
    assert.ok(btnLimpiar)
    btnLimpiar.props.onClick()
    assert.equal(leerTramoCapas(storage), null)
    tree = mr.render(Financiero, {})
    assert.ok(textoDe(nodosDe(tree).find((n) => n.props?.['data-puente'] === 'capas-cam')).includes('Aún no hay un tramo enviado'))
    assert.equal(escrituras.length, 0, 'El puente jamás debe escribir a Finanzas_Lineas ni al Sheet')
  } finally {
    delete globalThis.localStorage
  }
})

// 7. Sección r-corredor-cam y lámina HTML en src/componentes/Reporte.jsx (estado vacío + con tramo + XSS)
test('Reporte.jsx incluye sección r-corredor-cam (vacía y poblada) y exporta lámina HTML saneada contra XSS', () => {
  const storage = crearStorageMock()
  globalThis.localStorage = storage
  const blobs = []
  class BlobStub {
    constructor(parts, opts) {
      this.parts = parts
      this.type = opts?.type || ''
    }
  }
  const origCreate = globalThis.URL.createObjectURL
  const origRevoke = globalThis.URL.revokeObjectURL
  globalThis.URL.createObjectURL = (b) => { blobs.push(b); return 'blob:lamina' }
  globalThis.URL.revokeObjectURL = () => {}

  const mr = crearMiniReact()

  try {
    const mod = cargarModuloJsx('src/componentes/Reporte.jsx', {
      __h: mr.h,
      __Frag: mr.Fragment,
      react: mr.api,
      Blob: BlobStub,
      '../config.js': { BASE: '/amalaya-board/' },
      '../ux-reporte-calidad.js': {
        VERSION_PORTAL_UI,
        construirManifiestoVisualReporte: () => ({}),
        generarLaminaHtmlReporte,
        sanearErrorTecnico: (e) => String(e),
        clasificarCodigoError: () => 'ERR_DESCONOCIDO',
        registrarEventoTecnico: () => {},
      },
      '../datos.jsx': {
        usarDatos: () => ({
          sesion: { rol: 'admin', nombre: 'Dirección' },
          modo: 'vivo',
          datos: {
            Config: [{ clave: 'nombre_proyecto', valor: 'Amalaya Test' }],
            Espacios: [],
            Finanzas_Lineas: [],
            Factores: [],
            Escenarios: [],
            Rutas: [],
            Paradas: [],
            Versiones: [],
          },
          ultimaSync: new Date('2026-12-14T00:00:00Z'),
          congelada: null,
          apiAccion: async () => ({}),
          actualizar: async () => {},
          editarFila() {},
          crearFila: async () => ({}),
        }),
      },
      '../formato.js': { moneda: formatoMonedaPuente, metros2: (n) => `${n} m²`, fechaHora: (d) => String(d || '') },
      '../calc.js': {
        resumenGlobal: () => ({
          valorPorAccion: { porAccion: 50000, total: 500000, inmobiliario: 300000, operativo: 200000, regalias: 0 },
          utilidadTotal: 100000,
          costoConstruccion: 200000,
          aniosRecuperacion: 2,
          porEspacio: [],
          faltantes: [],
          errores: [],
        }),
        mapaConfig,
        normalizarId: (s) => String(s || '').toLowerCase(),
        m2Construidos: () => ({ m2c: 0, cos: null, pisos: null }),
        lineasVigentes: () => [],
        configNum: () => 10,
      },
      '../recintos.js': { leerRecintos: () => ({ validos: [], errores: [] }), consolidarRecintos: () => null },
      './Rutas.jsx': { leerPuntos: () => [] },
      '../roles.js': { puedeCongelarRol: () => true },
      '../tipos.js': { nombreTipo: (t) => t },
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
      '../puente-capas-cam.js': {
        PUENTE_CAPAS_KEY,
        leerTramoCapas: () => leerTramoCapas(storage),
        limpiarTramoCapas: () => limpiarTramoCapas(storage),
        formatoPorcentajePuente,
        formatoDecimalPuente,
        formatoFechaPuente: () => '14 dic 2026',
        insertarBloqueCorredorEnLaminaHtml,
      },
    })

    const Reporte = mod.default

    // Estado vacío informativo sin tramo
    let treeVacio = mr.render(Reporte, {})
    const secVacio = nodosDe(treeVacio).find((n) => n.props?.id === 'r-corredor-cam')
    assert.ok(secVacio, 'Reporte debe renderizar la sección #r-corredor-cam aun sin tramo guardado')
    assert.ok(textoDe(secVacio).includes('Sin tramo enviado desde Amalaya por capas'))

    // Con tramo + payload XSS en localStorage
    const conXss = construirPayloadDesdeModelo()
    conXss.fideicomiso.reglaActiva = '<script>alert(9)</script>Regla segura'
    conXss.tramo.capasDetalle[0].label = '<img src=x onerror=alert(9)>Piso'
    guardarTramoCapas(conXss, storage)

    const btnRecargar = nodosDe(secVacio).find((n) => n.type === 'button' && textoDe(n).includes('Recargar tramo'))
    assert.ok(btnRecargar)
    btnRecargar.props.onClick()

    const treePoblado = mr.render(Reporte, {})
    const secPoblado = nodosDe(treePoblado).find((n) => n.props?.id === 'r-corredor-cam')
    const txtPoblado = textoDe(secPoblado)
    assert.ok(txtPoblado.includes('250 m'))
    assert.ok(txtPoblado.includes('OPEX CAM'))
    assert.ok(txtPoblado.includes('Autonomía solar'))
    assert.ok(txtPoblado.includes('Ingresos complementarios'))
    assert.ok(txtPoblado.includes('Criterios bancables'))

    // Exportar lámina HTML descargable
    const btnLamina = nodosDe(treePoblado).find((n) => n.type === 'button' && textoDe(n).includes('Exportar lámina'))
    assert.ok(btnLamina)
    btnLamina.props.onClick()
    const htmlExportado = blobs[blobs.length - 1].parts.join('')
    assert.ok(htmlExportado.includes('id="r-corredor-cam"'))
    assert.equal(/<script/i.test(htmlExportado), false)
    assert.equal(/<img/i.test(htmlExportado), false)
    assert.ok(htmlExportado.includes('&lt;script&gt;alert(9)&lt;/script&gt;'))
  } finally {
    globalThis.URL.createObjectURL = origCreate
    globalThis.URL.revokeObjectURL = origRevoke
    delete globalThis.localStorage
  }
})

// 8. Careta estricta y ausencia de jerga de IA/bots/herramientas en los archivos del frente
test('Careta estricta: cero jerga IA/LLM/bots, credenciales o datos privados en los archivos M16-02', () => {
  const hash16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
  const digestsProhibidos = new Set([
    'd5358ec522f20c55', '957e984230c0adf1', 'b1b716da14a18f61', '45614290270f9909',
    '47f6c8c4b34d11e5', 'f946ec75008dd601', 'ac1964eb089654e0', '9ecd60ff3bca4fec',
    'cfc9f9d59644d2c7', '3921a7d7066d4666', 'cfe0815a32292cc3',
    '1507e991ed63ae16', 'ccd3fbe81fa3a5a0', 'f2b813e6b9df9b38', 'ba9ccef5409ef277',
    'e9db363b9bbfbc97', 'f6166b45feca480d', '8284b92531032782', '74ccf63e6510aade',
  ])

  const archivosNuevos = [
    'src/puente-capas-cam.js',
    'public/capas/app.js',
    'src/componentes/Financiero.jsx',
    'src/componentes/Reporte.jsx',
  ]

  const jergaProhibida = new RegExp(
    [
      'open' + 'ai',
      'anthro' + 'pic',
      'chat' + 'gpt',
      'clau' + 'de',
      'cod' + 'ex',
      'gem' + 'ini',
      'l' + 'lm',
      'co' + 'pilot',
      'lang' + 'chain',
      'agente\\s+ia',
      '\\bcon\\s+ia\\b',
      'inteligencia\\s+artificial',
      '\\bbot\\b',
    ].join('|'),
    'i',
  )

  for (const rel of archivosNuevos) {
    const src = leer(rel)
    assert.equal(jergaProhibida.test(src), false, `${rel} no debe mencionar herramientas o jerga de IA/bots`)
    const lower = src.toLowerCase()
    const tokens = lower.match(/[a-z0-9_]+/g) || []
    const words = lower.match(/[a-z]+/g) || []
    const bigrams = words.slice(0, -1).map((w, i) => `${w} ${words[i + 1]}`)
    for (const cand of [...tokens, ...bigrams]) {
      assert.equal(digestsProhibidos.has(hash16(cand)), false, `${rel} expone dato privado (${hash16(cand)})`)
    }
    assert.doesNotMatch(src, /sk-[A-Za-z0-9_-]{20,}/)
  }

  // En public/capas/index.html verificar toda la vista pública (careta y sin IDs/secretos)
  const idxHtml = leer('public/capas/index.html')
  assert.equal(jergaProhibida.test(idxHtml), false, 'public/capas/index.html no debe mencionar herramientas o jerga de IA/bots')
  assert.doesNotMatch(idxHtml, /docs\.google\.com\/spreadsheets|drive\.google\.com\/drive\/folders|sk-[A-Za-z0-9_-]{20,}/)
})

console.log(`\nPuente CAM ↔ Fideicomiso (M16-02): ${aprobadas} bloque(s) de prueba verificados correctamente.`)
