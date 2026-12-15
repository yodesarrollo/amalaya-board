#!/usr/bin/env node
// Pruebas de P1-1:
// Bloque 1: Motor matemático puro src/calculadora-residual.js ("sistema Walmart").
// Bloque 2: Backend fail-closed Predios en apps-script/Code.gs (Node VM) y
//           espejo en herramientas/simulador/boards/amalaya/{datos.mjs,board.mjs}.

import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

import {
  DEFAULTS_RESIDUAL,
  ESTATUS_PREDIOS,
  calcularValorResidual,
} from '../src/calculadora-residual.js'
import { obtenerZonaPacDeCuadra } from '../src/cuadras-pac.js'
import {
  aplicarMarcaRutaActiva,
  evaluarElegibilidadFideicomiso,
  extraerMarcaRutaActiva,
} from '../src/piloto-nodo.js'
import { datos as datosSim } from '../herramientas/simulador/boards/amalaya/datos.mjs'
import { servidor, resetSimulador } from '../herramientas/simulador/boards/amalaya/board.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const CODE_GS = readFileSync(join(RAIZ, 'apps-script/Code.gs'), 'utf8')

function afirmarSinNaN(val, ruta = 'resultado') {
  if (typeof val === 'number') {
    assert.equal(Number.isNaN(val), false, `${ruta} no debe ser NaN`)
    assert.equal(Number.isFinite(val), true, `${ruta} debe ser finito (observado: ${val})`)
    return
  }
  if (Array.isArray(val)) {
    val.forEach((item, i) => afirmarSinNaN(item, `${ruta}[${i}]`))
    return
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      afirmarSinNaN(v, `${ruta}.${k}`)
    }
  }
}

function crearEntornoVM({ crearPredios = false } = {}) {
  const propsMap = new Map([
    ['SHEET_ID', 'sheet-test-amalaya'],
    ['V', '1'],
    ['CARPETA_ID', 'folder-root-amalaya'],
    ['RESPALDOS_ID', 'folder-respaldos-amalaya'],
    ['CUENTAS_MAESTRAS', 'admin@amalaya.test'],
  ])
  const cacheMap = new Map()
  const sheetsMap = new Map()
  const filesMap = new Map([
    [
      'sheet-test-amalaya',
      {
        getId: () => 'sheet-test-amalaya',
        getLastUpdated: () => new Date('2026-12-11T12:00:00Z'),
      },
    ],
  ])

  function makeBlob(bytes, mime = 'application/octet-stream', name = 'blob') {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes || ''), 'utf8')
    return {
      getBytes: () => buf,
      getContentType: () => mime,
      getName: () => name,
      getDataAsString: () => buf.toString('utf8'),
    }
  }

  function makeSheet(name) {
    const rows = []
    let frozenRows = 0
    const colFormats = new Map()
    const sheet = {
      _name: name,
      _rows: rows,
      _colFormats: colFormats,
      getName: () => sheet._name,
      getLastRow: () => rows.length,
      getLastColumn: () => rows.reduce((m, r) => Math.max(m, r.length), 0),
      getMaxRows: () => Math.max(rows.length, 2),
      setFrozenRows: (n) => { frozenRows = n },
      getFrozenRows: () => frozenRows,
      appendRow: (arr) => {
        rows.push([...arr])
      },
      deleteRow: (rowIdx1) => {
        rows.splice(rowIdx1 - 1, 1)
      },
      getRange: (row1, col1, numRows = 1, numCols = 1) => ({
        getValues: () => {
          const out = []
          for (let r = 0; r < numRows; r++) {
            const src = rows[row1 - 1 + r] || []
            const line = []
            for (let c = 0; c < numCols; c++) {
              line.push(src[col1 - 1 + c] ?? '')
            }
            out.push(line)
          }
          return out
        },
        setValues: (vals) => {
          for (let r = 0; r < vals.length; r++) {
            const idx = row1 - 1 + r
            while (rows.length <= idx) rows.push([])
            for (let c = 0; c < vals[r].length; c++) {
              const colIdx = col1 - 1 + c
              while (rows[idx].length < colIdx) rows[idx].push('')
              rows[idx][colIdx] = vals[r][c]
            }
          }
        },
        setValue: (val) => {
          const idx = row1 - 1
          const colIdx = col1 - 1
          while (rows.length <= idx) rows.push([])
          while (rows[idx].length < colIdx) rows[idx].push('')
          rows[idx][colIdx] = val
        },
        setNumberFormat: (fmt) => {
          colFormats.set(col1, fmt)
        },
      }),
    }
    return sheet
  }

  let ssName = 'AMALAYA - Control'
  const ss = {
    getId: () => 'sheet-test-amalaya',
    getName: () => ssName,
    getUrl: () => 'https://docs.google.com/spreadsheets/d/sheet-test-amalaya',
    rename: (n) => { ssName = n },
    getSheetByName: (name) => sheetsMap.get(name) || null,
    insertSheet: (name) => {
      const s = makeSheet(name)
      sheetsMap.set(name, s)
      return s
    },
    deleteSheet: (h) => { sheetsMap.delete(h.getName()) },
    getSheets: () => [...sheetsMap.values()],
  }

  const context = vm.createContext({
    SpreadsheetApp: {
      openById: (id) => {
        if (id !== 'sheet-test-amalaya') throw new Error('Sheet not found')
        return ss
      },
      getActiveSpreadsheet: () => ss,
      create: () => ss,
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => propsMap.get(k) ?? null,
        setProperty: (k, v) => { propsMap.set(k, String(v)) },
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {},
        releaseLock: () => {},
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => cacheMap.get(k) ?? null,
        put: (k, v) => { cacheMap.set(k, String(v)) },
      }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({
        _text: text,
        _mime: null,
        setMimeType(m) { this._mime = m; return this },
        getContent() { return this._text },
      }),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      getUuid: () => randomUUID(),
      computeDigest: (_alg, input) => {
        const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8')
        const digest = createHash('sha256').update(buf).digest()
        return Array.from(digest, (b) => (b << 24) >> 24)
      },
      formatDate: (date, _tz, fmt) => {
        const d = date instanceof Date ? date : new Date(date)
        const iso = d.toISOString()
        if (fmt === 'yyyy-MM-dd') return iso.slice(0, 10)
        if (fmt === 'yyyy-MM-dd-HHmm') return iso.slice(0, 10) + '-' + iso.slice(11, 16).replace(':', '')
        if (fmt === "yyyy-MM-dd'T'HH:mm") return iso.slice(0, 16)
        return iso
      },
      base64Decode: (b64) => Buffer.from(String(b64), 'base64'),
      base64Encode: (bytes) => Buffer.from(bytes).toString('base64'),
      newBlob: (bytes, mime, name) => makeBlob(bytes, mime, name),
    },
    DriveApp: {
      getFileById: (id) => {
        const f = filesMap.get(id)
        if (!f) throw new Error('File not found: ' + id)
        return f
      },
    },
    Session: {
      getEffectiveUser: () => ({ getEmail: () => 'admin@amalaya.test' }),
    },
    UrlFetchApp: {
      fetch: () => ({ getResponseCode: () => 403, getContentText: () => '{}' }),
    },
    Logger: { log: () => {} },
    console: { log: () => {}, error: () => {} },
  })

  vm.runInContext(CODE_GS, context, { filename: 'apps-script/Code.gs' })
  const meta = vm.runInContext('({ TABS, PESTANAS_POR_ROL, ESCRITURA_POR_ROL })', context)

  for (const [tab, conf] of Object.entries(meta.TABS)) {
    if (tab === 'Predios' && !crearPredios) continue
    const hoja = ss.insertSheet(tab)
    hoja.appendRow(conf.headers)
  }

  const hojaU = ss.getSheetByName('Usuarios')
  ;[
    ['U-001', 'Admin Maestra', 'admin@amalaya.test', 'admin', 'ADM1001XYZ', 'si', '', ''],
    ['U-002', 'Máster Prueba', 'master@amalaya.test', 'master', 'MAS2002XYZ', 'si', '', ''],
    ['U-003', 'Editor Prueba', 'editor@amalaya.test', 'editor', 'EDI3003XYZ', 'si', '', ''],
    ['U-004', 'Visor Prueba', 'visor@amalaya.test', 'visor', 'VIS4004XYZ', 'si', '', ''],
    ['U-005', 'Inversionista Prueba', 'inv@amalaya.test', 'inversionista', 'INV5005XYZ', 'si', '', ''],
    ['U-006', 'Usuario Apagado', 'off@amalaya.test', 'admin', 'OFF6006XYZ', 'no', '', ''],
  ].forEach((u) => hojaU.appendRow(u))

  ss.getSheetByName('Config').appendRow(['nombre_proyecto', 'Amalaya Test', ''])

  const post = (payload) => {
    const raw = typeof payload === 'string' ? payload : JSON.stringify(payload)
    const res = context.doPost({ postData: { contents: raw } })
    return JSON.parse(res.getContent())
  }

  return {
    meta,
    ss,
    post,
    clearCache: () => cacheMap.clear(),
    codes: {
      admin: 'ADM1001XYZ',
      master: 'MAS2002XYZ',
      editor: 'EDI3003XYZ',
      visor: 'VIS4004XYZ',
      inversionista: 'INV5005XYZ',
      apagado: 'OFF6006XYZ',
    },
  }
}

const casos = []
const test = (nombre, fn) => casos.push({ nombre, fn })

// ===========================================================================
// BLOQUE 1 · Motor matemático puro src/calculadora-residual.js
// ===========================================================================
test('Bloque 1 · DEFAULTS_RESIDUAL, ESTATUS_PREDIOS y cálculo base con separación inmobiliaria/operadora y DSCR', () => {
  assert.deepEqual(ESTATUS_PREDIOS, [
    'sin_contacto',
    'negociando',
    'carta_intencion',
    'aportado_pac',
    'descartado',
  ])
  assert.equal(DEFAULTS_RESIDUAL.m2Terreno, 1200)
  assert.equal(DEFAULTS_RESIDUAL.deudaPct, 70)

  const res = calcularValorResidual()
  afirmarSinNaN(res)

  // NOI operativo = 12.5M * (1 - 0.22) = 9,750,000
  assert.ok(Math.abs(res.noiOperativoTotal - 9750000) < 1e-6)
  // NOI inmobiliario = 9,750,000 * 0.85 = 8,287,500
  assert.ok(Math.abs(res.noiInmobiliario - 8287500) < 1e-6)
  assert.ok(Math.abs(res.margenOperadora - 1462500) < 1e-6)
  assert.ok(Math.abs(res.tasaObjetivo - 0.135) < 1e-9)

  // Costo desarrollo = 1800 * 22000 * 1.14 = 45,144,000
  assert.ok(Math.abs(res.costoDesarrolloSinTierra - 45144000) < 1e-6)
  const valorObjEsp = 8287500 / 0.135
  assert.ok(Math.abs(res.valorObjetivo - valorObjEsp) < 1e-4)
  assert.ok(Math.abs(res.valorResidualMaxTotal - (valorObjEsp - 45144000)) < 1e-4)
  assert.ok(Math.abs(res.valorResidualMaxM2 - res.valorResidualMaxTotal / 1200) < 1e-4)

  // Deuda 70% y DSCR
  assert.ok(Math.abs(res.baseFinanciable - valorObjEsp) < 1e-4)
  assert.ok(Math.abs(res.montoDeuda - res.baseFinanciable * 0.7) < 1e-4)
  assert.ok(Math.abs(res.equityTotal - res.baseFinanciable * 0.3) < 1e-4)
  assert.ok(res.servicioDeudaAnual > 0)
  assert.ok(Math.abs(res.dscr - res.noiInmobiliario / res.servicioDeudaAnual) < 1e-9)
  assert.equal(res.recomendacion, 'sin_precio_pedido')
  assert.equal(res.comparativaPac, null)
})

test('Bloque 1 · Brecha cuando piden $50M y el tope da ~$40M: propone aportación PAC y calcula comparativa', () => {
  // Parámetros que producen tope residual = $39,856,000 (~$40M) vs pedido $50M (+25.45%)
  const res = calcularValorResidual({
    m2Terreno: 1200,
    m2Construibles: 1800,
    costoObraM2: 22000,
    gastosIndirectosPct: 14,
    rentaAnualBruta: 15000000,
    opexPct: 20,
    rentaOperadoraPct: 85,
    capRatePct: 9.5,
    tirObjetivoPct: 12,
    deudaPct: 70,
    tasaDeudaPct: 10.5,
    plazoAnios: 15,
    precioPedido: 50000000,
    horizontesPacAnios: 5,
  })
  afirmarSinNaN(res)

  assert.ok(Math.abs(res.valorResidualMaxTotal - 39856000) < 1)
  assert.ok(Math.abs(res.brechaVsPedido - -10144000) < 1)
  assert.ok(res.diferenciaPct > 25 && res.diferenciaPct < 26)
  assert.equal(res.recomendacion, 'proponer_aportacion_pac')

  assert.equal(res.comparativaPac.compraDirecta.viabilidad, 'Arriba del tope')
  assert.ok(Math.abs(res.comparativaPac.compraDirecta.ahorroRequerido - 10144000) < 1)

  const pac = res.comparativaPac.aportacionPac
  assert.ok(Math.abs(pac.valorAportacionReconocido - 39856000 * 1.15) < 1)
  assert.ok(pac.participacionEquityEstimadaPct > 0 && pac.participacionEquityEstimadaPct <= 95)
  assert.ok(pac.flujoAnualProyectadoSocio > 0)
  assert.ok(pac.rescateTotalHorizonte > pac.valorAportacionReconocido)

  // Dentro de tope -> viable_compra; exceso > 35% -> renegociar_o_descartar
  const viable = calcularValorResidual({ ...res.parametros, precioPedido: 35000000 })
  assert.equal(viable.recomendacion, 'viable_compra')
  assert.equal(viable.comparativaPac.compraDirecta.viabilidad, 'Dentro de tope')
  assert.equal(viable.comparativaPac.compraDirecta.ahorroRequerido, 0)

  const caro = calcularValorResidual({ ...res.parametros, precioPedido: 70000000 })
  assert.equal(caro.recomendacion, 'renegociar_o_descartar')
})

test('Bloque 1 · Ceros, vacíos, NaN, negativos y tasa 0% jamás producen NaN ni Infinity', () => {
  const combinaciones = [
    {
      m2Terreno: 0,
      m2Construibles: 0,
      costoObraM2: 0,
      gastosIndirectosPct: 0,
      rentaAnualBruta: 0,
      opexPct: 0,
      rentaOperadoraPct: 0,
      capRatePct: 0,
      tirObjetivoPct: 0,
      deudaPct: 0,
      tasaDeudaPct: 0,
      plazoAnios: 0,
      precioPedido: 0,
      horizontesPacAnios: 0,
    },
    {
      m2Terreno: '',
      m2Construibles: '',
      costoObraM2: '',
      gastosIndirectosPct: '',
      rentaAnualBruta: '',
      opexPct: '',
      rentaOperadoraPct: '',
      capRatePct: '',
      tirObjetivoPct: '',
      deudaPct: '',
      tasaDeudaPct: '',
      plazoAnios: '',
      precioPedido: '',
      horizontesPacAnios: '',
    },
    {
      m2Terreno: NaN,
      m2Construibles: -500,
      costoObraM2: 'invalido',
      gastosIndirectosPct: 500,
      rentaAnualBruta: null,
      opexPct: 200,
      rentaOperadoraPct: -10,
      capRatePct: 0,
      tirObjetivoPct: 10,
      deudaPct: 70,
      tasaDeudaPct: 0,
      plazoAnios: 10,
      precioPedido: 1000000,
      horizontesPacAnios: 5,
    },
  ]

  for (const entrada of combinaciones) {
    const r = calcularValorResidual(entrada)
    afirmarSinNaN(r)
  }

  // Con tasa 0% y plazo 10 años, servicioDeudaAnual = montoDeuda / 10
  const rTasaCero = calcularValorResidual({
    tasaDeudaPct: 0,
    plazoAnios: 10,
    deudaPct: 50,
  })
  afirmarSinNaN(rTasaCero)
  assert.ok(Math.abs(rTasaCero.servicioDeudaAnual - rTasaCero.montoDeuda / 10) < 1e-6)
})

test('Bloque 1 · Termómetro anti-especulación (Ciudad feudal) cubre los 4 estatus sin NaN', () => {
  const accesible = calcularValorResidual({ m2Construibles: 1000, rentaAnualBruta: 2400000, rentaAccesibleTopeM2Mes: 250 })
  afirmarSinNaN(accesible)
  assert.equal(accesible.asequibilidad.estatus, 'accesible')
  assert.equal(accesible.asequibilidad.rentaRequeridaM2Mes, 200)

  const tension = calcularValorResidual({ m2Construibles: 1000, rentaAnualBruta: 3600000, rentaAccesibleTopeM2Mes: 250 })
  afirmarSinNaN(tension)
  assert.equal(tension.asequibilidad.estatus, 'tension_moderada')

  const riesgo = calcularValorResidual({ m2Construibles: 1000, rentaAnualBruta: 6000000, rentaAccesibleTopeM2Mes: 250 })
  afirmarSinNaN(riesgo)
  assert.equal(riesgo.asequibilidad.estatus, 'riesgo_desplazamiento')

  const sinRef = calcularValorResidual({ m2Construibles: 0, rentaAnualBruta: 1000000, rentaAccesibleTopeM2Mes: 0 })
  afirmarSinNaN(sinRef)
  assert.equal(sinRef.asequibilidad.estatus, 'sin_referencia')
})

// ===========================================================================
// BLOQUE 2 · Backend Apps Script (Node VM) + Espejo en Simulador
// ===========================================================================
test('Bloque 2 (Code.gs VM) · Predios excluido de getAll y CRUD genérico; permisos fail-closed y escudo =/@', () => {
  const env = crearEntornoVM({ crearPredios: false })
  assert.equal(env.ss.getSheetByName('Predios'), null, 'Inicia sin hoja Predios para validar lazy-init')
  assert.equal(env.meta.TABS.Predios.prefix, 'PD-')
  assert.equal(env.meta.TABS.Predios.headers.length, 15)

  // Ningún rol recibe Predios en getAll ni en PESTANAS_POR_ROL / ESCRITURA_POR_ROL
  for (const rol of ['admin', 'master', 'editor', 'visor', 'inversionista']) {
    assert.equal(env.meta.PESTANAS_POR_ROL[rol].includes('Predios'), false, `${rol} no tiene Predios en PESTANAS_POR_ROL`)
    assert.equal(env.meta.ESCRITURA_POR_ROL[rol].includes('Predios'), false, `${rol} no tiene Predios en ESCRITURA_POR_ROL`)

    const all = env.post({ action: 'getAll', codigo: env.codes[rol] })
    assert.equal(all.ok, true)
    assert.equal('Predios' in all.datos, false, `getAll de ${rol} nunca expone Predios`)
  }

  // CRUD genérico bloqueado incluso para admin y master
  for (const rol of ['admin', 'master', 'editor', 'visor', 'inversionista']) {
    const codigo = env.codes[rol]
    assert.equal(env.post({ action: 'crear', codigo, tab: 'Predios', fila: { alias: 'Bypass' } }).ok, false)
    assert.equal(env.post({ action: 'guardar', codigo, tab: 'Predios', key: 'PD-001', patch: { alias: 'Bypass' } }).ok, false)
    assert.equal(env.post({ action: 'borrar', codigo, tab: 'Predios', key: 'PD-001' }).ok, false)
  }

  // Anónimo, inválido, inactivo y roles editor/visor/inversionista rechazados fail-closed
  for (const cod of ['', '   ', 'NO_EXISTE', env.codes.apagado, env.codes.editor, env.codes.visor, env.codes.inversionista]) {
    env.clearCache()
    const l = env.post({ action: 'listarPredios', codigo: cod })
    const g = env.post({ action: 'guardarPredio', codigo: cod, predio: { alias: 'Intento', cuadra_id: 'C10' } })
    const e = env.post({ action: 'eliminarPredio', codigo: cod, id: 'PD-001' })
    assert.equal(l.ok, false, `listarPredios rechaza "${cod}"`)
    assert.equal('filas' in l, false)
    assert.equal(g.ok, false, `guardarPredio rechaza "${cod}"`)
    assert.equal(e.ok, false, `eliminarPredio rechaza "${cod}"`)
  }

  // Admin hace lazy-init con listarPredios y verifica blindaje '@' en las 14 columnas de datos
  const listaInit = env.post({ action: 'listarPredios', codigo: env.codes.admin })
  assert.equal(listaInit.ok, true)
  assert.deepEqual(listaInit.filas, [])

  const hojaPredios = env.ss.getSheetByName('Predios')
  assert.ok(hojaPredios, 'Predios debe haberse creado con lazy-init')
  assert.equal(hojaPredios.getFrozenRows(), 1)
  assert.deepEqual([...hojaPredios._rows[0]], [...env.meta.TABS.Predios.headers])
  for (const colName of env.meta.TABS.Predios.headers.slice(1)) {
    const col1 = env.meta.TABS.Predios.headers.indexOf(colName) + 1
    assert.equal(hojaPredios._colFormats.get(col1), '@', `Columna ${colName} blindada con '@'`)
  }

  // Validaciones estrictas en guardarPredio
  assert.equal(
    env.post({ action: 'guardarPredio', codigo: env.codes.admin, predio: { cuadra_id: 'C99', alias: 'Mal' } }).ok,
    false,
    'Rechaza cuadra fuera de C01..C80',
  )
  assert.equal(
    env.post({ action: 'guardarPredio', codigo: env.codes.admin, predio: { cuadra_id: 'C81', alias: 'Mal 81' } }).ok,
    false,
    'Rechaza cuadra C81 fuera de C01..C80',
  )
  assert.equal(
    env.post({ action: 'guardarPredio', codigo: env.codes.admin, predio: { estatus_negociacion: 'inventado' } }).ok,
    false,
    'Rechaza estatus inválido',
  )
  assert.equal(
    env.post({ action: 'guardarPredio', codigo: env.codes.admin, predio: { precio_pedido: -5000 } }).ok,
    false,
    'Rechaza números negativos',
  )
  assert.equal(
    env.post({ action: 'guardarPredio', codigo: env.codes.admin, predio: { m2_terreno: '=1+1' } }).ok,
    false,
    'Rechaza fórmula en campo numérico',
  )

  // Admin crea PD-001 con fórmulas = y @ en campos de texto -> sanitizados con apóstrofe en el Sheet
  const creado1 = env.post({
    action: 'guardarPredio',
    codigo: env.codes.admin,
    predio: {
      cuadra_id: 'c10',
      alias: '=SUM(A1)',
      frente_calle: 'Calle Test 1',
      m2_terreno: 1200,
      contacto_ref: '@contacto_privado',
      estatus_negociacion: 'negociando',
      precio_pedido: 25000000,
      valor_banqueta_m2: 12000,
      valor_residual_max: 16244889,
      esquema_propuesto: 'aportacion_pac',
      notas: '+cmd|test',
    },
  })
  assert.equal(creado1.ok, true)
  assert.equal(creado1.predio.id, 'PD-001')
  assert.equal(creado1.predio.cuadra_id, 'C10')
  assert.equal(creado1.predio.actualizado_por, 'Admin Maestra')
  assert.ok(creado1.predio.actualizado_en)

  const colAlias = env.meta.TABS.Predios.headers.indexOf('alias')
  const colContacto = env.meta.TABS.Predios.headers.indexOf('contacto_ref')
  const colNotas = env.meta.TABS.Predios.headers.indexOf('notas')
  assert.equal(hojaPredios._rows[1][colAlias], "'=SUM(A1)")
  assert.equal(hojaPredios._rows[1][colContacto], "'@contacto_privado")
  assert.equal(hojaPredios._rows[1][colNotas], "'+cmd|test")

  // Master lista, actualiza PD-001 conservando campos previos y crea PD-002
  const listaMaster = env.post({ action: 'listarPredios', codigo: env.codes.master })
  assert.equal(listaMaster.ok, true)
  assert.equal(listaMaster.filas.length, 1)
  assert.equal(listaMaster.filas[0].alias, '=SUM(A1)')

  const actMaster = env.post({
    action: 'guardarPredio',
    codigo: env.codes.master,
    predio: { id: 'PD-001', estatus_negociacion: 'carta_intencion', valor_residual_max: 40000000 },
  })
  assert.equal(actMaster.ok, true)
  assert.equal(actMaster.predio.id, 'PD-001')
  assert.equal(actMaster.predio.estatus_negociacion, 'carta_intencion')
  assert.equal(actMaster.predio.valor_residual_max, '40000000')
  assert.equal(actMaster.predio.actualizado_por, 'Máster Prueba')

  const creado2 = env.post({
    action: 'guardarPredio',
    codigo: env.codes.master,
    predio: { cuadra_id: 'C01', alias: 'Predio Sintético C01', m2_terreno: 900 },
  })
  assert.equal(creado2.ok, true)
  assert.equal(creado2.predio.id, 'PD-002')

  // Historial visible para editor/visor jamás filtra información de Predios
  const editorAll = env.post({ action: 'getAll', codigo: env.codes.editor })
  assert.equal('Predios' in editorAll.datos, false)
  assert.equal(JSON.stringify(editorAll.datos.Historial).includes('PD-001'), false)
  assert.equal(JSON.stringify(editorAll.datos.Historial).includes('@contacto_privado'), false)

  // Eliminar PD-001 por master y verificar rechazo cuando ya no existe
  const del = env.post({ action: 'eliminarPredio', codigo: env.codes.master, id: 'PD-001' })
  assert.equal(del.ok, true)
  assert.equal(env.post({ action: 'eliminarPredio', codigo: env.codes.admin, id: 'PD-001' }).ok, false)
  const listaFinal = env.post({ action: 'listarPredios', codigo: env.codes.admin })
  assert.equal(listaFinal.filas.length, 1)
  assert.equal(listaFinal.filas[0].id, 'PD-002')

  // Acepta cuadras del entorno PAC ampliado (C01..C80, p. ej. 'c80' -> 'C80')
  const creadoC80 = env.post({
    action: 'guardarPredio',
    codigo: env.codes.admin,
    predio: { cuadra_id: 'c80', alias: 'Predio Sintético C80', m2_terreno: 750 },
  })
  assert.equal(creadoC80.ok, true, 'Debe aceptar cuadra C80')
  assert.equal(creadoC80.predio.cuadra_id, 'C80')
  assert.equal(env.post({ action: 'eliminarPredio', codigo: env.codes.admin, id: creadoC80.predio.id }).ok, true)
})

test('Bloque 2 (Simulador) · datos.mjs sintético y board.mjs fail-closed coinciden con Code.gs', () => {
  resetSimulador()

  // Verificar careta / datos sintéticos en datosSim.Predios
  assert.ok(Array.isArray(datosSim.Predios) && datosSim.Predios.length === 1)
  assert.equal(datosSim.Predios[0].id, 'PD-001')
  assert.equal(datosSim.Predios[0].cuadra_id, 'C10')
  assert.match(datosSim.Predios[0].alias, /Ejemplo sintético/i)
  const serialSim = JSON.stringify(datosSim.Predios)
  for (const prohibido of ['4269', '4,269', '3351', '3,351', '2929', '2,929', '2681', '2,681', '1484', '1,484', 'Gilio', 'IMPLAN', 'Ladrillos', 'Ortiz Tirado']) {
    assert.equal(serialSim.includes(prohibido), false, `Simulador Predios no debe contener «${prohibido}»`)
  }

  // getAll nunca incluye Predios en ningún rol; guardar/crear/borrar genéricos fallan
  for (const cod of ['SIMULADOR', 'MASTER1', 'EDITOR1', 'VISOR1', 'INVERSOR1']) {
    const all = servidor('getAll', { codigo: cod })
    assert.equal(all.ok, true)
    assert.equal('Predios' in all.datos, false)
    assert.equal(servidor('crear', { codigo: cod, tab: 'Predios', fila: { alias: 'X' } }).ok, false)
    assert.equal(servidor('guardar', { codigo: cod, tab: 'Predios', key: 'PD-001', patch: { alias: 'X' } }).ok, false)
    assert.equal(servidor('borrar', { codigo: cod, tab: 'Predios', key: 'PD-001' }).ok, false)
  }

  // Fail-closed para anónimo, editor, visor, inversionista
  for (const cod of ['', 'INVALIDO', '__proto__', 'EDITOR1', 'VISOR1', 'INVERSOR1']) {
    assert.equal(servidor('listarPredios', { codigo: cod }).ok, false)
    assert.equal(servidor('guardarPredio', { codigo: cod, predio: { alias: 'X' } }).ok, false)
    assert.equal(servidor('eliminarPredio', { codigo: cod, id: 'PD-001' }).ok, false)
  }

  // Admin y Master operan listarPredios / guardarPredio / eliminarPredio en simulador
  const lAdmin = servidor('listarPredios', { codigo: 'SIMULADOR' })
  assert.equal(lAdmin.ok, true)
  assert.equal(lAdmin.filas.length, 1)

  const gMaster = servidor('guardarPredio', {
    codigo: 'MASTER1',
    predio: { cuadra_id: 'C12', alias: 'Ejemplo sintético · C12', m2_terreno: 1000, precio_pedido: 15000000 },
  })
  assert.equal(gMaster.ok, true)
  assert.equal(gMaster.predio.id, 'PD-002')

  const eAdmin = servidor('eliminarPredio', { codigo: 'SIMULADOR', id: 'PD-002' })
  assert.equal(eAdmin.ok, true)
  assert.equal(servidor('listarPredios', { codigo: 'MASTER1' }).filas.length, 1)

  const gC80Sim = servidor('guardarPredio', {
    codigo: 'MASTER1',
    predio: { cuadra_id: 'c80', alias: 'Ejemplo sintético · C80', m2_terreno: 800 },
  })
  assert.equal(gC80Sim.ok, true, 'Simulador debe aceptar cuadra C80')
  assert.equal(gC80Sim.predio.cuadra_id, 'C80')
  assert.equal(servidor('eliminarPredio', { codigo: 'SIMULADOR', id: gC80Sim.predio.id }).ok, true)
})

test('Bloque 3 · Integración de en_ruta_activa en Predios (notas retrocompatible con Code.gs y Simulador)', () => {
  // 1) Persistencia en Code.gs VM sin alterar las 15 columnas de TABS.Predios
  const env = crearEntornoVM({ crearPredios: false })
  const notasActivas = aplicarMarcaRutaActiva('Acuerdo preliminar de fachada', true)
  const guardado = env.post({
    action: 'guardarPredio',
    codigo: env.codes.admin,
    predio: {
      cuadra_id: 'C10',
      alias: 'Predio piloto ruta activa',
      m2_terreno: 1000,
      notas: notasActivas,
    },
  })
  assert.equal(guardado.ok, true)
  assert.equal(env.meta.TABS.Predios.headers.length, 15)

  const listado = env.post({ action: 'listarPredios', codigo: env.codes.master })
  assert.equal(listado.ok, true)
  const fila = listado.filas.find((x) => x.id === guardado.predio.id)
  assert.ok(fila)

  const extraida = extraerMarcaRutaActiva(fila.notas)
  assert.equal(extraida.enRutaActiva, true)
  assert.equal(extraida.notasLimpias, 'Acuerdo preliminar de fachada')

  const zonaC10 = obtenerZonaPacDeCuadra(fila.cuadra_id)
  const resRiesgo = calcularValorResidual({ m2Construibles: 1000, rentaAnualBruta: 6000000, rentaAccesibleTopeM2Mes: 250 })
  const elegC10 = evaluarElegibilidadFideicomiso({
    zonaPac: zonaC10?.estado,
    enRutaActiva: extraida.enRutaActiva,
    estatusAsequibilidad: resRiesgo.asequibilidad.estatus,
  })
  assert.equal(elegC10.estado, 'elegible_fideicomiso')
  assert.equal(elegC10.elegible, true)
  assert.equal(elegC10.alertaRenta, true)

  // Al desactivar la bandera y guardar, queda limpio y pasa a espera de ruta
  const actualizado = env.post({
    action: 'guardarPredio',
    codigo: env.codes.admin,
    predio: {
      id: fila.id,
      notas: aplicarMarcaRutaActiva(extraida.notasLimpias, false),
    },
  })
  assert.equal(actualizado.ok, true)
  const extraidaDespues = extraerMarcaRutaActiva(actualizado.predio.notas)
  assert.equal(extraidaDespues.enRutaActiva, false)
  assert.equal(extraidaDespues.notasLimpias, 'Acuerdo preliminar de fachada')
  assert.equal(
    evaluarElegibilidadFideicomiso({ zonaPac: zonaC10?.estado, enRutaActiva: extraidaDespues.enRutaActiva }).estado,
    'en_pac_esperando_ruta',
  )

  // 2) Simulador y cuadra fuera del PAC (C17 -> contexto_urbano)
  resetSimulador()
  const simC17 = servidor('guardarPredio', {
    codigo: 'SIMULADOR',
    predio: {
      cuadra_id: 'C17',
      alias: 'Ejemplo sintético · fuera de PAC',
      notas: aplicarMarcaRutaActiva('', true),
    },
  })
  assert.equal(simC17.ok, true)
  const { enRutaActiva: simFlag, notasLimpias: simLimpias } = extraerMarcaRutaActiva(simC17.predio.notas)
  assert.equal(simFlag, true)
  assert.equal(simLimpias, '')
  const elegC17 = evaluarElegibilidadFideicomiso({
    zonaPac: obtenerZonaPacDeCuadra(simC17.predio.cuadra_id)?.estado,
    enRutaActiva: simFlag,
  })
  assert.equal(elegC17.estado, 'fuera_del_pac')
  assert.equal(elegC17.elegible, false)
})

let fallos = 0
for (const c of casos) {
  try {
    c.fn()
    console.log(`  ✓ ${c.nombre}`)
  } catch (err) {
    fallos++
    console.error(`  ✗ ${c.nombre}\n    ${err.stack || err.message}`)
  }
}

console.log(`\nResultado pruebas Predios/Residual: ${casos.length - fallos}/${casos.length} bloques aprobados.`)
if (fallos > 0) process.exit(1)
