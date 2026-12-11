#!/usr/bin/env node
// Suite unitaria en sandbox VM para verificar el flujo editorial completo del portal
// en apps-script/Code.gs (Frente M10 · M10-04 / M10-09):
// - Lazy-init y blindaje '@' de Portal_Revisiones
// - Lectura pública anónima portalContenidoPublico (fail-closed, sin fugas)
// - Exclusión de Portal_Revisiones en getAll, guardar, crear y borrar (aún para admin)
// - Rechazo de anónimo, visor e inversionista en las 7 acciones privadas portal*
// - Validación estricta de ESQUEMA-PORTAL-CONTENIDO-V1 (36 campos, anti-XSS, anti-__proto__,
//   lista blanca URLs/imágenes, control chars, límite 16,384 bytes UTF-8, sanitizarValor)
// - Ciclo editorial completo, regla anti-autoaprobación (revisor_id !== autor_id)
//   y restauración histórica inmutable sin alterar ni borrar filas previas.

import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const CODE_GS = readFileSync(join(RAIZ, 'apps-script/Code.gs'), 'utf8')
const ESQUEMA_JSON = JSON.parse(readFileSync(join(RAIZ, 'docs/ESQUEMA-PORTAL-CONTENIDO-V1.json'), 'utf8'))

function crearEntornoPortal({ crearPortalRevisiones = false, signedBytes = true } = {}) {
  const propsMap = new Map([
    ['SHEET_ID', 'sheet-test-amalaya'],
    ['V', '1'],
    ['CARPETA_ID', 'folder-root-amalaya'],
    ['RESPALDOS_ID', 'folder-respaldos-amalaya'],
    ['CUENTAS_MAESTRAS', 'admin@amalaya.test'],
  ])
  const cacheMap = new Map()
  const sheetsMap = new Map()
  const filesMap = new Map()
  const numberFormatsLog = []

  function makeBlob(bytes, mime = 'application/octet-stream', name = 'blob') {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes || ''), 'utf8')
    return {
      getBytes: () => buf,
      getContentType: () => mime,
      getName: () => name,
      getDataAsString: () => buf.toString('utf8'),
    }
  }

  filesMap.set('sheet-test-amalaya', {
    getId: () => 'sheet-test-amalaya',
    getLastUpdated: () => new Date('2026-12-11T12:00:00Z'),
  })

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
          numberFormatsLog.push({ sheet: name, row1, col1, numRows, numCols, fmt })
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
        return signedBytes
          ? Array.from(digest, (b) => (b << 24) >> 24)
          : Array.from(digest)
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
  const meta = vm.runInContext('({ TABS, PESTANAS_POR_ROL, ESCRITURA_POR_ROL, PORTAL_CONTENIDO_ESQUEMA_V1 })', context)

  for (const [tab, conf] of Object.entries(meta.TABS)) {
    if (tab === 'Portal_Revisiones' && !crearPortalRevisiones) continue
    const hoja = ss.insertSheet(tab)
    hoja.appendRow(conf.headers)
  }

  // Cuentas sintéticas alineadas con docs/MATRIZ-CUENTAS-EDITOR-M10-02.md
  const hojaU = ss.getSheetByName('Usuarios')
  ;[
    ['U-001', 'Admin Simulador', 'admin@amalaya.test', 'admin', 'ADM1001XYZ', 'si', '', ''],
    ['U-002', 'Editor Redactor', 'editor@amalaya.test', 'editor', 'EDI2002XYZ', 'si', '', ''],
    ['U-003', 'Inversionista Prueba', 'inversor@amalaya.test', 'inversionista', 'INV3003XYZ', 'si', '', ''],
    ['U-004', 'Máster Revisora', 'master@amalaya.test', 'master', 'MAS4004XYZ', 'si', '', ''],
    ['U-005', 'Visor Prueba', 'visor@amalaya.test', 'visor', 'VIS5005XYZ', 'si', '', ''],
    ['U-006', 'Usuario Inactivo', 'off@amalaya.test', 'editor', 'OFF6006XYZ', 'no', '', ''],
  ].forEach((u) => hojaU.appendRow(u))

  ss.getSheetByName('Config').appendRow(['nombre_proyecto', 'Amalaya Test', ''])
  ss.getSheetByName('Espacios').appendRow(['E-001', 'Foro Prueba', 'venue', 'idea', 'Desc', '1000', '40', '40', '18', '14', ''])

  const post = (payload) => {
    const raw = typeof payload === 'string' ? payload : JSON.stringify(payload)
    const res = context.doPost({ postData: { contents: raw } })
    return JSON.parse(res.getContent())
  }

  return {
    context,
    meta,
    post,
    ss,
    propsMap,
    numberFormatsLog,
    clearCache: () => cacheMap.clear(),
    codes: {
      admin: 'ADM1001XYZ',
      editor: 'EDI2002XYZ',
      inversionista: 'INV3003XYZ',
      master: 'MAS4004XYZ',
      visor: 'VIS5005XYZ',
      inactivo: 'OFF6006XYZ',
    },
  }
}

function cloneDefaults(override = {}) {
  return { ...structuredClone(ESQUEMA_JSON.valoresPorDefecto), ...override }
}

const casos = []
const test = (nombre, fn) => casos.push({ nombre, fn })

// 1. Paridad exacta de esquema, defaults y anti-careta
test('ESQUEMA-PORTAL-CONTENIDO-V1.json (36 campos) coincide 1:1 con Code.gs y sus valoresPorDefecto cumplen anti-careta', () => {
  const envSigned = crearEntornoPortal({ signedBytes: true })
  const envUnsigned = crearEntornoPortal({ signedBytes: false })

  const esquemaCampos = ESQUEMA_JSON.campos
  const codeCampos = envSigned.meta.PORTAL_CONTENIDO_ESQUEMA_V1.campos
  const keysJson = Object.keys(esquemaCampos)
  const keysCode = Object.keys(codeCampos)

  assert.equal(keysJson.length, 36)
  assert.deepEqual(keysCode, keysJson)

  for (const k of keysJson) {
    assert.equal(codeCampos[k].tipo, esquemaCampos[k].tipo, `tipo de ${k}`)
    assert.equal(codeCampos[k].maxLength, esquemaCampos[k].maxLength, `maxLength de ${k}`)
    assert.equal(codeCampos[k].obligatorio, esquemaCampos[k].obligatorio, `obligatorio de ${k}`)
    if (esquemaCampos[k].maxItems !== undefined) {
      assert.equal(codeCampos[k].maxItems, esquemaCampos[k].maxItems, `maxItems de ${k}`)
    }
    if (esquemaCampos[k].itemMaxLength !== undefined) {
      assert.equal(codeCampos[k].itemMaxLength, esquemaCampos[k].itemMaxLength, `itemMaxLength de ${k}`)
    }
    if (esquemaCampos[k].subcampos) {
      assert.deepEqual(Object.keys(codeCampos[k].subcampos), Object.keys(esquemaCampos[k].subcampos))
    }
  }

  // Valores por defecto validan y producen exactamente el mismo SHA-256 en signed/unsigned bytes y node:crypto
  const resSigned = envSigned.context.validarYCanonizarContenidoPortal(cloneDefaults())
  const resUnsigned = envUnsigned.context.validarYCanonizarContenidoPortal(cloneDefaults())
  assert.equal(resSigned.ok, true)
  assert.equal(resUnsigned.ok, true)
  assert.equal(resSigned.sha256, resUnsigned.sha256)
  assert.match(resSigned.sha256, /^[0-9a-f]{64}$/)
  const expectedSha = createHash('sha256').update(Buffer.from(resSigned.json, 'utf8')).digest('hex')
  assert.equal(resSigned.sha256, expectedSha)

  // Anti-careta: sin datos prohibidos de predios/actores ni credenciales
  const serial = JSON.stringify(ESQUEMA_JSON.valoresPorDefecto)
  const prohibidos = [
    '4269', '4,269', '3351', '3,351', '2929', '2,929', '2681', '2,681', '1484', '1,484',
    'Gilio', 'IMPLAN', 'Ladrillos', 'Ortiz Tirado',
    'codigo_acceso', 'liga_token', 'SHEET_ID', 'CARPETA_ID', 'RESPALDOS_ID',
  ]
  for (const p of prohibidos) {
    assert.equal(serial.includes(p), false, `valoresPorDefecto no debe contener «${p}»`)
  }
})

// 2. Lazy-init, blindaje '@' y lectura pública anónima inicial
test('Lectura anónima inicial portalContenidoPublico hace lazy-init + blindaje y retorna publicado: false', () => {
  const env = crearEntornoPortal({ crearPortalRevisiones: false })
  assert.equal(env.ss.getSheetByName('Portal_Revisiones'), null)

  const pub = env.post({ action: 'portalContenidoPublico' })
  assert.equal(pub.ok, true)
  assert.equal(pub.schemaVersion, 1)
  assert.equal(pub.publicado, false)
  assert.equal(pub.contenido, null)

  const hoja = env.ss.getSheetByName('Portal_Revisiones')
  assert.ok(hoja, 'Portal_Revisiones debe haberse creado con lazy-init')
  assert.equal(hoja.getFrozenRows(), 1)
  assert.deepEqual([...hoja._rows[0]], [...env.meta.TABS.Portal_Revisiones.headers])

  const colsBlindadas = [
    'version_seq', 'contenido_json', 'contenido_sha256', 'autor_nombre',
    'creado_en', 'revisor_nombre', 'revisado_en', 'motivo_revision', 'publicado_en',
  ]
  for (const colName of colsBlindadas) {
    const col1 = env.meta.TABS.Portal_Revisiones.headers.indexOf(colName) + 1
    assert.equal(hoja._colFormats.get(col1), '@', `Columna ${colName} blindada con formato texto '@'`);
  }

  // Freno anti-abuso portal_publico (120 en 300s)
  for (let i = 1; i < 120; i++) {
    assert.equal(env.post({ action: 'portalContenidoPublico' }).ok, true)
  }
  const limitado = env.post({ action: 'portalContenidoPublico' })
  assert.equal(limitado.ok, false)
})

// 3. Fail-closed en acciones privadas portal* y bloqueo de Portal_Revisiones en CRUD genérico
test('Fail-closed: anónimo, código inválido, visor (U-005) e inversionista (U-003) rechazados en las 7 acciones portal*; Portal_Revisiones bloqueado en getAll/guardar/crear/borrar', () => {
  const env = crearEntornoPortal({ crearPortalRevisiones: true })
  const payloadValido = cloneDefaults()

  const accionesPrivadas = [
    { action: 'portalListarRevisiones' },
    { action: 'portalGuardarBorrador', contenido: payloadValido },
    { action: 'portalEnviarRevision', id: 'PR-001', contenido_sha256: '0'.repeat(64) },
    { action: 'portalAprobar', id: 'PR-001', contenido_sha256: '0'.repeat(64) },
    { action: 'portalRechazar', id: 'PR-001', motivo_revision: 'Motivo válido de prueba' },
    { action: 'portalPublicar', id: 'PR-001', contenido_sha256: '0'.repeat(64) },
    { action: 'portalRestaurar', id: 'PR-001' },
  ]

  // Anónimo, código inválido e inactivo
  for (const cod of ['', '   ', 'INVALIDO_999', env.codes.inactivo]) {
    env.clearCache()
    for (const req of accionesPrivadas) {
      const r = env.post({ ...req, codigo: cod })
      assert.equal(r.ok, false, `Rechaza ${req.action} con código "${cod}"`)
      assert.equal('revision' in r, false)
      assert.equal('revisiones' in r, false)
    }
  }

  // Visor (U-005) e Inversionista (U-003) rechazados en las 7 acciones
  for (const rol of ['visor', 'inversionista']) {
    for (const req of accionesPrivadas) {
      const r = env.post({ ...req, codigo: env.codes[rol] })
      assert.equal(r.ok, false, `Rechaza ${req.action} para rol ${rol}`)
      assert.equal('revision' in r, false)
      assert.equal('revisiones' in r, false)
    }
  }

  // Portal_Revisiones nunca viaja en getAll y queda bloqueado en guardar/crear/borrar incluso para admin
  for (const rol of ['admin', 'master', 'editor', 'visor', 'inversionista']) {
    const g = env.post({ action: 'getAll', codigo: env.codes[rol] })
    assert.equal(g.ok, true)
    assert.equal('Portal_Revisiones' in g.datos, false, `getAll no expone Portal_Revisiones a ${rol}`)
  }

  for (const rol of ['admin', 'master', 'editor']) {
    assert.equal(env.post({ action: 'guardar', codigo: env.codes[rol], tab: 'Portal_Revisiones', key: 'PR-001', patch: { estado: 'publicada' } }).ok, false)
    assert.equal(env.post({ action: 'crear', codigo: env.codes[rol], tab: 'Portal_Revisiones', fila: { estado: 'publicada' } }).ok, false)
    assert.equal(env.post({ action: 'borrar', codigo: env.codes[rol], tab: 'Portal_Revisiones', key: 'PR-001' }).ok, false)
  }
})

// 4. Validación estricta anti-XSS / anti-inyección / límites / sanitización
test('Validación anti-XSS y anti-inyección rechaza llaves desconocidas, __proto__, URLs peligrosas, control chars y >16,384 B', () => {
  const env = crearEntornoPortal({ crearPortalRevisiones: true })

  // Llave desconocida
  assert.equal(
    env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: cloneDefaults({ extra_maliciosa: 'x' }) }).ok,
    false
  )

  // __proto__ en JSON crudo (contaminación de prototipo)
  const rawProto = JSON.stringify({
    action: 'portalGuardarBorrador',
    codigo: env.codes.editor,
    contenido: cloneDefaults(),
  }).replace('"contenido":{', '"contenido":{"__proto__":{"polluted":true},')
  assert.equal(env.post(rawProto).ok, false)
  assert.equal(({}).polluted, undefined)

  // __proto__ en subobjeto de tarjetas_destacadas
  const rawSubProto = JSON.stringify({
    action: 'portalGuardarBorrador',
    codigo: env.codes.editor,
    contenido: cloneDefaults(),
  }).replace('"id":"observatorio"', '"__proto__":{"polluted":true},"id":"observatorio"')
  assert.equal(env.post(rawSubProto).ok, false)

  // constructor como llave
  assert.equal(
    env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: cloneDefaults({ constructor: 'hack' }) }).ok,
    false
  )

  // URLs prohibidas (javascript:, dominio externo, salto de ruta ../)
  for (const malaUrl of [
    'javascript:alert(1)',
    'https://externo.invalid/phishing',
    '/amalaya-board/../secreto',
    './../secreto.html',
    '/amalaya-board/%2e%2e/secreto.html',
    '//externo.invalid/script.js',
    'data:text/html,<script>alert(1)</script>',
  ]) {
    const tarjetasMalas = cloneDefaults()
    tarjetasMalas.tarjetas_destacadas[0].url = malaUrl
    assert.equal(
      env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: tarjetasMalas }).ok,
      false,
      `Rechaza tarjeta url=${malaUrl}`
    )
    const enlacesMalos = cloneDefaults()
    enlacesMalos.enlaces_destacados[0].url = malaUrl
    assert.equal(
      env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: enlacesMalos }).ok,
      false,
      `Rechaza enlace url=${malaUrl}`
    )
  }

  // Imagen fuera de lista blanca
  for (const malaImg of [
    'javascript:alert(1)',
    'https://externo.invalid/foto.jpg',
    '/amalaya-board/../secreto.jpg',
    '/amalaya-board/foto.svg',
    '/amalaya-board/foto.PNG',
  ]) {
    assert.equal(
      env.post({
        action: 'portalGuardarBorrador',
        codigo: env.codes.editor,
        contenido: cloneDefaults({ inicio_hero_tarjeta_imagen_url: malaImg }),
      }).ok,
      false,
      `Rechaza imagen=${malaImg}`
    )
  }

  // Caracteres de control (\x07 y \u000B antes de trim)
  assert.equal(
    env.post({
      action: 'portalGuardarBorrador',
      codigo: env.codes.editor,
      contenido: cloneDefaults({ cabecera_subtitulo_titulo: 'Amalaya\x07Test' }),
    }).ok,
    false
  )
  assert.equal(
    env.post({
      action: 'portalGuardarBorrador',
      codigo: env.codes.editor,
      contenido: cloneDefaults({ cabecera_subtitulo_titulo: '\u000BAmalaya' }),
    }).ok,
    false
  )

  // Longitud excedida y exceso de ítems
  assert.equal(
    env.post({
      action: 'portalGuardarBorrador',
      codigo: env.codes.editor,
      contenido: cloneDefaults({ cabecera_subtitulo_titulo: 'A'.repeat(61) }),
    }).ok,
    false
  )
  assert.equal(
    env.post({
      action: 'portalGuardarBorrador',
      codigo: env.codes.editor,
      contenido: cloneDefaults({ ayuda_editorial_mapa: Array(9).fill('Línea válida') }),
    }).ok,
    false
  )

  // Payload > 16,384 bytes UTF-8 aunque cada campo cumpla maxLength en UTF-16 ('€' = 1 UTF-16 char, 3 bytes UTF-8)
  const multiByte = {}
  for (const [k, def] of Object.entries(ESQUEMA_JSON.campos)) {
    if (def.tipo === 'texto_plano') multiByte[k] = '€'.repeat(def.maxLength)
  }
  multiByte.ayuda_editorial_mapa = [
    '€'.repeat(180), '€'.repeat(180), '€'.repeat(180), '€'.repeat(180),
    '€'.repeat(180), '€'.repeat(180), '€'.repeat(180),
  ]
  const payloadPesado = cloneDefaults(multiByte)
  assert.ok(Buffer.byteLength(JSON.stringify(payloadPesado), 'utf8') > 16384)
  const rPesado = env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: payloadPesado })
  assert.equal(rPesado.ok, false)
  assert.match(rPesado.error, /16384|bytes/i)

  // Campos opcionales omitidos se aceptan; campo obligatorio faltante o vacío se rechaza
  const soloObligatorios = {}
  for (const [k, def] of Object.entries(ESQUEMA_JSON.campos)) {
    if (def.obligatorio) soloObligatorios[k] = structuredClone(ESQUEMA_JSON.valoresPorDefecto[k])
  }
  assert.equal(env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: soloObligatorios }).ok, true)
  delete soloObligatorios.cabecera_subtitulo_titulo
  assert.equal(env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: soloObligatorios }).ok, false)
})

// 5. Ciclo editorial completo, sanitización de motivo_revision, anti-autoaprobación y restauración inmutable
test('Ciclo editorial completo, sanitización =SUM(A1), anti-autoaprobación (U-004 y U-001) y restauración inmutable (PR-003)', () => {
  const env = crearEntornoPortal({ crearPortalRevisiones: true })
  const hoja = env.ss.getSheetByName('Portal_Revisiones')
  const headers = env.meta.TABS.Portal_Revisiones.headers

  // 5.1 Editor (U-002) crea borrador PR-001 (v1)
  const contenidoV1A = cloneDefaults({ cabecera_subtitulo_titulo: 'Amalaya Borrador v1A' })
  const crear1 = env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido: contenidoV1A })
  assert.equal(crear1.ok, true)
  assert.equal(crear1.revision.id, 'PR-001')
  assert.equal(crear1.revision.version_seq, 1)
  assert.equal(crear1.revision.estado, 'borrador')
  assert.equal(crear1.revision.autor_id, 'U-002')

  // Verificar que contenido_json en Sheet empieza por '{' y no dispara sanitizarValor
  const colJson = headers.indexOf('contenido_json')
  assert.equal(hoja._rows[1][colJson].startsWith('{'), true)

  // Editor no puede aprobar, rechazar, publicar ni restaurar
  assert.equal(env.post({ action: 'portalAprobar', codigo: env.codes.editor, id: 'PR-001', contenido_sha256: crear1.revision.contenido_sha256 }).ok, false)
  assert.equal(env.post({ action: 'portalPublicar', codigo: env.codes.editor, id: 'PR-001', contenido_sha256: crear1.revision.contenido_sha256 }).ok, false)
  assert.equal(env.post({ action: 'portalRestaurar', codigo: env.codes.editor, id: 'PR-001' }).ok, false)

  // 5.2 Editor envía a revisión -> reedita borrador -> vuelve a borrador, cambia sha256
  const env1 = env.post({ action: 'portalEnviarRevision', codigo: env.codes.editor, id: 'PR-001', contenido_sha256: crear1.revision.contenido_sha256 })
  assert.equal(env1.ok, true)
  assert.equal(env1.revision.estado, 'en_revision')

  const contenidoV1B = cloneDefaults({ cabecera_subtitulo_titulo: 'Amalaya Borrador v1B' })
  const reed = env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, id: 'PR-001', contenido: contenidoV1B })
  assert.equal(reed.ok, true)
  assert.equal(reed.revision.estado, 'borrador')
  assert.notEqual(reed.revision.contenido_sha256, crear1.revision.contenido_sha256)

  // Máster intenta aprobar con sha256 viejo -> rechazado
  assert.equal(env.post({ action: 'portalAprobar', codigo: env.codes.master, id: 'PR-001', contenido_sha256: crear1.revision.contenido_sha256 }).ok, false)

  // 5.3 Editor reenvía -> Máster (U-004) intenta rechazar con motivo < 5 chars (rechazado) -> rechaza con =SUM(A1) (sanitizado)
  const env2 = env.post({ action: 'portalEnviarRevision', codigo: env.codes.editor, id: 'PR-001', contenido_sha256: reed.revision.contenido_sha256 })
  assert.equal(env2.ok, true)

  assert.equal(env.post({ action: 'portalRechazar', codigo: env.codes.master, id: 'PR-001', motivo_revision: 'malo' }).ok, false)
  assert.equal(env.post({ action: 'portalRechazar', codigo: env.codes.master, id: 'PR-001', motivo_revision: 'a'.repeat(301) }).ok, false)

  const rech = env.post({ action: 'portalRechazar', codigo: env.codes.master, id: 'PR-001', motivo_revision: '=SUM(A1)' })
  assert.equal(rech.ok, true)
  assert.equal(rech.revision.estado, 'rechazada')
  assert.equal(rech.revision.revisor_id, 'U-004')

  // Verificar sanitización en celda motivo_revision del Sheet (debe iniciar con ')
  const colMotivo = headers.indexOf('motivo_revision')
  assert.equal(hoja._rows[1][colMotivo], "'=SUM(A1)")
  const colHist = env.ss.getSheetByName('Historial')._rows
  assert.ok(colHist.some((r) => r[2] === 'Portal_Revisiones' && r[4] === 'motivo_revision' && r[6] === "'=SUM(A1)"))

  // Portada pública sigue sin publicación
  assert.equal(env.post({ action: 'portalContenidoPublico' }).publicado, false)

  // 5.4 Editor corrige -> vuelve a borrador y limpia rechazo previo -> reenvía -> Máster aprueba -> Editor falla publicar -> Máster publica v1
  const contenidoV1Final = cloneDefaults({ cabecera_subtitulo_titulo: 'Amalaya Publicada v1' })
  const corr = env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, id: 'PR-001', contenido: contenidoV1Final })
  assert.equal(corr.ok, true)
  assert.equal(corr.revision.estado, 'borrador')
  assert.equal(corr.revision.revisor_id, '')
  assert.equal(corr.revision.motivo_revision, '')

  const env3 = env.post({ action: 'portalEnviarRevision', codigo: env.codes.editor, id: 'PR-001', contenido_sha256: corr.revision.contenido_sha256 })
  assert.equal(env3.ok, true)

  // Falla aprobar con sha256 viejo mientras está en_revision
  assert.equal(env.post({ action: 'portalAprobar', codigo: env.codes.master, id: 'PR-001', contenido_sha256: reed.revision.contenido_sha256 }).ok, false)

  const apr1 = env.post({ action: 'portalAprobar', codigo: env.codes.master, id: 'PR-001', contenido_sha256: corr.revision.contenido_sha256, motivo_revision: 'Aprobado tras ajuste' })
  assert.equal(apr1.ok, true)
  assert.equal(apr1.revision.estado, 'aprobada')
  assert.equal(apr1.revision.revisor_id, 'U-004')

  // Editor no puede publicar aunque esté aprobada
  assert.equal(env.post({ action: 'portalPublicar', codigo: env.codes.editor, id: 'PR-001', contenido_sha256: corr.revision.contenido_sha256 }).ok, false)

  const pub1 = env.post({ action: 'portalPublicar', codigo: env.codes.master, id: 'PR-001', contenido_sha256: corr.revision.contenido_sha256 })
  assert.equal(pub1.ok, true)
  assert.equal(pub1.revision.estado, 'publicada')
  assert.ok(pub1.revision.publicado_en)

  // portalContenidoPublico entrega v1 completa sin metadatos privados
  const publicoV1 = env.post({ action: 'portalContenidoPublico' })
  assert.equal(publicoV1.ok, true)
  assert.equal(publicoV1.schemaVersion, 1)
  assert.equal(publicoV1.publicado, true)
  assert.equal(publicoV1.revision_id, 'PR-001')
  assert.equal(publicoV1.version_seq, 1)
  assert.equal(publicoV1.contenido_sha256, corr.revision.contenido_sha256)
  assert.deepEqual(publicoV1.contenido, contenidoV1Final)
  for (const privado of ['autor_id', 'autor_nombre', 'revisor_id', 'revisor_nombre', 'motivo_revision', 'creado_en', 'revisado_en', 'restaurada_de_id']) {
    assert.equal(privado in publicoV1, false, `portalContenidoPublico nunca expone ${privado}`)
  }

  // 5.5 Anti-autoaprobación: Máster (U-004) crea PR-002 (v2) -> no puede aprobar/rechazar su propio borrador -> Admin (U-001) aprueba y publica
  const contenidoV2 = cloneDefaults({ cabecera_subtitulo_titulo: 'Amalaya Publicada v2' })
  const crear2 = env.post({ action: 'portalGuardarBorrador', codigo: env.codes.master, contenido: contenidoV2 })
  assert.equal(crear2.ok, true)
  assert.equal(crear2.revision.id, 'PR-002')
  assert.equal(crear2.revision.version_seq, 2)
  assert.equal(crear2.revision.autor_id, 'U-004')

  assert.equal(env.post({ action: 'portalEnviarRevision', codigo: env.codes.master, id: 'PR-002', contenido_sha256: crear2.revision.contenido_sha256 }).ok, true)
  assert.equal(env.post({ action: 'portalAprobar', codigo: env.codes.master, id: 'PR-002', contenido_sha256: crear2.revision.contenido_sha256 }).ok, false)
  assert.equal(env.post({ action: 'portalRechazar', codigo: env.codes.master, id: 'PR-002', motivo_revision: 'Auto rechazo no permitido' }).ok, false)

  const apr2 = env.post({ action: 'portalAprobar', codigo: env.codes.admin, id: 'PR-002', contenido_sha256: crear2.revision.contenido_sha256 })
  assert.equal(apr2.ok, true)
  const pub2 = env.post({ action: 'portalPublicar', codigo: env.codes.admin, id: 'PR-002', contenido_sha256: crear2.revision.contenido_sha256 })
  assert.equal(pub2.ok, true)

  const publicoV2 = env.post({ action: 'portalContenidoPublico' })
  assert.equal(publicoV2.revision_id, 'PR-002')
  assert.equal(publicoV2.version_seq, 2)
  assert.equal(publicoV2.contenido.cabecera_subtitulo_titulo, 'Amalaya Publicada v2')

  // 5.6 Inmutabilidad y restauración: no se puede re-editar publicada; portalRestaurar hacia PR-001 crea PR-003 (v3)
  assert.equal(
    env.post({ action: 'portalGuardarBorrador', codigo: env.codes.admin, id: 'PR-001', contenido: cloneDefaults({ cabecera_subtitulo_titulo: 'Intento mutar publicada' }) }).ok,
    false
  )
  assert.equal(
    env.post({ action: 'portalGuardarBorrador', codigo: env.codes.master, id: 'PR-002', contenido: cloneDefaults({ cabecera_subtitulo_titulo: 'Intento mutar publicada 2' }) }).ok,
    false
  )

  const snapshotPR1Antes = [...hoja._rows[1]]
  const snapshotPR2Antes = [...hoja._rows[2]]

  const rest = env.post({ action: 'portalRestaurar', codigo: env.codes.master, id: 'PR-001', motivo_revision: 'Volver a v1 estable' })
  assert.equal(rest.ok, true)
  assert.equal(rest.revision.id, 'PR-003')
  assert.equal(rest.revision.version_seq, 3)
  assert.equal(rest.revision.estado, 'restaurada')
  assert.equal(rest.revision.restaurada_de_id, 'PR-001')
  assert.equal(rest.revision.revisor_id, 'U-004')
  assert.ok(rest.revision.publicado_en)

  // No se puede re-editar fila restaurada
  assert.equal(
    env.post({ action: 'portalGuardarBorrador', codigo: env.codes.admin, id: 'PR-003', contenido: contenidoV2 }).ok,
    false
  )

  // PR-001 y PR-002 permanecen bit-a-bit intactas en el Sheet
  assert.deepEqual(hoja._rows[1], snapshotPR1Antes)
  assert.deepEqual(hoja._rows[2], snapshotPR2Antes)
  assert.equal(hoja._rows.length, 4) // header + PR-001 + PR-002 + PR-003

  // portalContenidoPublico ahora sirve el contenido exacto de PR-001 desde PR-003
  const publicoV3 = env.post({ action: 'portalContenidoPublico' })
  assert.equal(publicoV3.ok, true)
  assert.equal(publicoV3.publicado, true)
  assert.equal(publicoV3.revision_id, 'PR-003')
  assert.equal(publicoV3.version_seq, 3)
  assert.deepEqual(publicoV3.contenido, contenidoV1Final)

  // Anti-autoaprobación también verificada para Admin (U-001) con PR-004
  const crear4 = env.post({ action: 'portalGuardarBorrador', codigo: env.codes.admin, contenido: cloneDefaults({ cabecera_subtitulo_titulo: 'Borrador Admin PR-004' }) })
  assert.equal(crear4.ok, true)
  assert.equal(crear4.revision.id, 'PR-004')
  assert.equal(env.post({ action: 'portalEnviarRevision', codigo: env.codes.admin, id: 'PR-004', contenido_sha256: crear4.revision.contenido_sha256 }).ok, true)
  assert.equal(env.post({ action: 'portalAprobar', codigo: env.codes.admin, id: 'PR-004', contenido_sha256: crear4.revision.contenido_sha256 }).ok, false)
  assert.equal(env.post({ action: 'portalRechazar', codigo: env.codes.admin, id: 'PR-004', motivo_revision: 'Admin auto rechazo prohibido' }).ok, false)

  // portalListarRevisiones ordena por version_seq descendente y entrega detalle por id
  const lista = env.post({ action: 'portalListarRevisiones', codigo: env.codes.editor })
  assert.equal(lista.ok, true)
  assert.deepEqual(lista.revisiones.map((r) => r.version_seq), [4, 3, 2, 1])

  const detalle = env.post({ action: 'portalListarRevisiones', codigo: env.codes.editor, id: 'PR-001' })
  assert.equal(detalle.ok, true)
  assert.equal(detalle.revision.id, 'PR-001')
  assert.deepEqual(detalle.revision.contenido, contenidoV1Final)
  assert.equal(env.post({ action: 'portalListarRevisiones', codigo: env.codes.editor, id: 'PR-999' }).ok, false)

  // Historial registró eventos de Portal_Revisiones
  const hist = env.ss.getSheetByName('Historial')._rows.slice(1).filter((r) => r[2] === 'Portal_Revisiones')
  assert.ok(hist.length >= 9, `Historial debe registrar las transiciones editoriales (observadas: ${hist.length})`)
})

// 6. Integridad fail-closed ante alteración directa de Sheet y compatibilidad con apóstrofe en JSON/hash
test('Fail-closed ante manipulación directa del Sheet en portalContenidoPublico/portalRestaurar y limpieza de apóstrofe en lectura', () => {
  const env = crearEntornoPortal({ crearPortalRevisiones: true })
  const contenido = cloneDefaults({ cabecera_subtitulo_titulo: 'Amalaya Íntegra' })

  const b = env.post({ action: 'portalGuardarBorrador', codigo: env.codes.editor, contenido })
  assert.equal(b.ok, true)
  assert.equal(env.post({ action: 'portalEnviarRevision', codigo: env.codes.editor, id: 'PR-001', contenido_sha256: b.revision.contenido_sha256 }).ok, true)
  assert.equal(env.post({ action: 'portalAprobar', codigo: env.codes.master, id: 'PR-001', contenido_sha256: b.revision.contenido_sha256 }).ok, true)
  assert.equal(env.post({ action: 'portalPublicar', codigo: env.codes.master, id: 'PR-001', contenido_sha256: b.revision.contenido_sha256 }).ok, true)

  const hoja = env.ss.getSheetByName('Portal_Revisiones')
  const headers = env.meta.TABS.Portal_Revisiones.headers
  const colJson = headers.indexOf('contenido_json')
  const colSha = headers.indexOf('contenido_sha256')

  // Si alguien leyera celda con apóstrofe inicial en JSON/hash, limpiarApostrofePortal lo tolera mientras el contenido siga íntegro
  const jsonOrig = hoja._rows[1][colJson]
  const shaOrig = hoja._rows[1][colSha]
  hoja._rows[1][colJson] = "'" + jsonOrig
  hoja._rows[1][colSha] = "'" + shaOrig
  const conApostrofe = env.post({ action: 'portalContenidoPublico' })
  assert.equal(conApostrofe.ok, true)
  assert.equal(conApostrofe.publicado, true)

  // Si alguien altera contenido_json sin coincidir con sha256 -> fail-closed (publicado: false) y portalRestaurar rechazado
  hoja._rows[1][colJson] = jsonOrig.replace('Amalaya Íntegra', 'Alteración Indebida')
  const manipulado = env.post({ action: 'portalContenidoPublico' })
  assert.equal(manipulado.ok, true)
  assert.equal(manipulado.publicado, false)
  assert.equal(manipulado.contenido, null)
  assert.equal(env.post({ action: 'portalRestaurar', codigo: env.codes.admin, id: 'PR-001' }).ok, false)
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

console.log(`\nResultado: ${casos.length - fallos}/${casos.length} pruebas aprobadas.`)
if (fallos > 0) process.exit(1)
