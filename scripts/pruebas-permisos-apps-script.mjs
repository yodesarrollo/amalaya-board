#!/usr/bin/env node
// Suite unitaria en sandbox VM para verificar fail-closed, separación de roles,
// enmascaramiento de credenciales y paridad frontend-backend en apps-script/Code.gs.
// Sin red, sin hoja productiva y sin secretos reales.

import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

import { ROLES, NOMBRE_ROL, puedeEditarRol, puedeCongelarRol } from '../src/roles.js'
import { SECTIONS, PUBLIC_SECTIONS, availableSections, resolveSection } from '../src/portal-model.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const CODE_GS = readFileSync(join(RAIZ, 'apps-script/Code.gs'), 'utf8')

function crearEntornoAppsScript() {
  const propsMap = new Map([
    ['SHEET_ID', 'sheet-test-amalaya'],
    ['V', '1'],
    ['CARPETA_ID', 'folder-root-amalaya'],
    ['RESPALDOS_ID', 'folder-respaldos-amalaya'],
    ['CUENTAS_MAESTRAS', 'maestra@amalaya.test'],
  ])
  const cacheMap = new Map()
  const sheetsMap = new Map()
  const foldersMap = new Map()
  const filesMap = new Map()
  const sentEmails = []
  const triggers = []
  let idSeq = 1
  const nextId = (p) => `${p}-${idSeq++}`

  function makeBlob(bytes, mime = 'application/octet-stream', name = 'blob') {
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes || ''), 'utf8')
    return {
      getBytes: () => buf,
      getContentType: () => mime,
      getName: () => name,
      getDataAsString: () => buf.toString('utf8'),
    }
  }

  function makeFile({ id, name, content = '', mime = 'application/json', bytes = null }) {
    const buf = bytes ? Buffer.from(bytes) : Buffer.from(String(content), 'utf8')
    const file = {
      _id: id,
      _name: name,
      _mime: mime,
      _buf: buf,
      _lastUpdated: new Date('2026-12-11T12:00:00Z'),
      _sharing: null,
      getId: () => file._id,
      getName: () => file._name,
      getSize: () => file._buf.length,
      getLastUpdated: () => file._lastUpdated,
      getBlob: () => makeBlob(file._buf, file._mime, file._name),
      setSharing: (access, perm) => { file._sharing = { access, perm } },
    }
    filesMap.set(id, file)
    return file
  }

  function makeFolder({ id, name }) {
    const childrenFolders = new Map()
    const folder = {
      _id: id,
      _name: name,
      getId: () => folder._id,
      getName: () => folder._name,
      getFoldersByName: (q) => {
        const match = childrenFolders.get(q)
        let used = false
        return {
          hasNext: () => Boolean(match && !used),
          next: () => {
            used = true
            return match
          },
        }
      },
      createFolder: (childName) => {
        const child = makeFolder({ id: nextId('folder'), name: childName })
        childrenFolders.set(childName, child)
        return child
      },
      createFile: (blobOrName, content, mime) => {
        if (typeof blobOrName === 'string') {
          return makeFile({ id: nextId('file'), name: blobOrName, content: content || '', mime: mime || 'application/json' })
        }
        return makeFile({
          id: nextId('file'),
          name: blobOrName.getName(),
          bytes: blobOrName.getBytes(),
          mime: blobOrName.getContentType(),
        })
      },
    }
    foldersMap.set(id, folder)
    return folder
  }

  const rootFolder = makeFolder({ id: 'folder-root-amalaya', name: 'AMALAYA' })
  const backupFolder = makeFolder({ id: 'folder-respaldos-amalaya', name: 'Respaldos' })
  // Vincular subcarpeta Respaldos bajo AMALAYA por consistencia.
  makeFile({ id: 'sheet-test-amalaya', name: 'AMALAYA - Control', content: '' })

  function makeSheet(name) {
    const rows = []
    let frozenRows = 0
    const sheet = {
      _name: name,
      _rows: rows,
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
        setNumberFormat: () => {},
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

  let urlFetchImpl = () => ({ getResponseCode: () => 403, getContentText: () => '{}' })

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
      createTextOutput: (text) => {
        const out = {
          _text: text,
          _mime: null,
          setMimeType(m) { this._mime = m; return this },
          getContent() { return this._text },
        }
        return out
      },
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      getUuid: () => randomUUID(),
      computeDigest: (_alg, input) => {
        const digest = createHash('sha256').update(String(input)).digest()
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
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' },
      Permission: { VIEW: 'VIEW' },
      getFileById: (id) => {
        const f = filesMap.get(id)
        if (!f) throw new Error('File not found: ' + id)
        return f
      },
      getFolderById: (id) => {
        if (id === rootFolder.getId()) return rootFolder
        if (id === backupFolder.getId()) return backupFolder
        const f = foldersMap.get(id)
        if (!f) throw new Error('Folder not found: ' + id)
        return f
      },
      createFolder: (name) => makeFolder({ id: nextId('folder'), name }),
    },
    MailApp: {
      sendEmail: (opts) => { sentEmails.push(opts) },
    },
    ScriptApp: {
      getProjectTriggers: () => triggers,
      deleteTrigger: (t) => {
        const i = triggers.indexOf(t)
        if (i >= 0) triggers.splice(i, 1)
      },
      newTrigger: (fnName) => ({
        timeBased: () => ({
          everyDays: () => ({
            atHour: () => ({
              create: () => { triggers.push({ getHandlerFunction: () => fnName }) },
            }),
          }),
        }),
      }),
    },
    Session: {
      getEffectiveUser: () => ({ getEmail: () => 'admin@amalaya.test' }),
    },
    UrlFetchApp: {
      fetch: (url, reqOpts) => urlFetchImpl(url, reqOpts),
    },
    Logger: { log: () => {} },
    console: { log: () => {}, error: () => {} },
  })

  vm.runInContext(CODE_GS, context, { filename: 'apps-script/Code.gs' })
  const meta = vm.runInContext('({ TABS, PESTANAS_POR_ROL, ESCRITURA_POR_ROL })', context)

  // Sembrar hojas y filas sintéticas de prueba.
  for (const [tab, conf] of Object.entries(meta.TABS)) {
    const hoja = ss.insertSheet(tab)
    hoja.appendRow(conf.headers)
  }

  const usuariosSinteticos = [
    ['U-001', 'Admin Maestra', 'maestra@amalaya.test', 'admin', 'ADM1001XYZ', 'si', 'LIGAADM1001ABCDEFGHJK', ''],
    ['U-002', 'Admin Secundario', 'admin2@amalaya.test', 'admin', 'ADM2002XYZ', 'si', '', ''],
    ['U-003', 'Máster Prueba', 'master@amalaya.test', 'master', 'MAS3003XYZ', 'si', '', ''],
    ['U-004', 'Editor Prueba', 'editor@amalaya.test', 'editor', 'EDI4004XYZ', 'si', '', ''],
    ['U-005', 'Visor Prueba', 'visor@amalaya.test', 'visor', 'VIS5005XYZ', 'si', '', ''],
    ['U-006', 'Inversionista Prueba', 'inv@amalaya.test', 'inversionista', 'INV6006XYZ', 'si', '', ''],
    ['U-007', 'Usuario Apagado', 'off@amalaya.test', 'editor', 'OFF7007XYZ', 'no', 'LIGAOFF7007ABCDEFGHJK', ''],
  ]
  const hojaU = ss.getSheetByName('Usuarios')
  usuariosSinteticos.forEach((u) => hojaU.appendRow(u))

  ss.getSheetByName('Config').appendRow(['nombre_proyecto', 'Amalaya Test', ''])
  ss.getSheetByName('Config').appendRow(['google_client_id', 'test-client-id.apps.googleusercontent.com', ''])
  ss.getSheetByName('Espacios').appendRow(['E-001', 'Foro Prueba', 'venue', 'idea', 'Espacio de prueba', '1000', '40', '40', '18', '14', ''])
  ss.getSheetByName('Factores').appendRow(['F-001', 'E-001', 'Aforo', 'numero', '500', '100', '1000', '50', 'personas', 'Boletos', '1'])
  ss.getSheetByName('Finanzas_Lineas').appendRow(['L-001', 'E-001', '', 'Boletos', 'ingreso', '500000', 'supuesto test'])
  ss.getSheetByName('Escenarios').appendRow(['ESC-001', 'E-001', 'Base', 'si', ''])
  ss.getSheetByName('Rutas').appendRow(['R-001', 'Obregón', '#C9A45C', 'Homenaje', 'Muralista', '[[10,20],[30,40]]', '1'])
  ss.getSheetByName('Paradas').appendRow(['P-001', 'R-001', 'Parada 1', 'f1', 'f2', '[{"texto":"Banqueta","estado":"pendiente"}]', '', '1', '20', '30'])
  ss.getSheetByName('Tareas').appendRow(['T-001', 'E-001', 'Tarea privada', 'Editor Prueba', '2026-12-20', 'no', 'O-001', ''])
  ss.getSheetByName('Metas').appendRow(['M-001', 'Meta test', 'Admin Maestra', '2026-12-31', 'activa'])
  ss.getSheetByName('Objetivos').appendRow(['O-001', 'M-001', 'Objetivo test', 'Admin Maestra', '2026-12-31', 'activo'])
  ss.getSheetByName('Conocimientos').appendRow(['C-001', 'E-001', 'Dato privado', 'sabemos', 'acta'])
  ss.getSheetByName('Chinches').appendRow(['CHN-001', '2026-12-11T00:00:00Z', 'Editor Prueba', 'amalaya', 'mapa', 'https://yodesarrollo.github.io/amalaya-board/', 'Chinche inicial', '{}', 'nueva', ''])

  const post = (payload) => {
    const res = context.doPost({ postData: { contents: JSON.stringify(payload) } })
    return JSON.parse(res.getContent())
  }
  const get = (params = {}) => {
    const res = context.doGet({ parameter: params })
    return JSON.parse(res.getContent())
  }

  return {
    context,
    meta,
    post,
    get,
    ss,
    sentEmails,
    clearCache: () => cacheMap.clear(),
    setUrlFetch: (fn) => { urlFetchImpl = fn },
    codes: {
      admin: 'ADM1001XYZ',
      adminLiga: 'LIGAADM1001ABCDEFGHJK',
      admin2: 'ADM2002XYZ',
      master: 'MAS3003XYZ',
      editor: 'EDI4004XYZ',
      visor: 'VIS5005XYZ',
      inversionista: 'INV6006XYZ',
      apagado: 'OFF7007XYZ',
      apagadoLiga: 'LIGAOFF7007ABCDEFGHJK',
    },
  }
}

const casos = []
const test = (nombre, fn) => casos.push({ nombre, fn })

// 1. Puertas públicas y autenticación fail-closed
test('doGet/ping/peticiones públicas sin credenciales no filtran datos privados', () => {
  const env = crearEntornoAppsScript()
  const g = env.get()
  assert.equal(g.ok, true)
  assert.equal(g.servicio, 'amalaya-board')
  assert.equal('datos' in g, false)

  const p = env.post({ action: 'ping' })
  assert.equal(p.ok, true)
  assert.equal(p.servicio, 'amalaya-board')
  assert.equal(p.google_client_id, 'test-client-id.apps.googleusercontent.com')
  assert.equal('datos' in p, false)

  const pet = env.post({ action: 'peticiones' })
  assert.equal(pet.ok, true)
  assert.equal(pet.rutas.length, 1)
  assert.deepEqual(Object.keys(pet.rutas[0]).sort(), ['color', 'id', 'nombre'])
  assert.equal(pet.paradas.length, 1)
  assert.deepEqual(Object.keys(pet.paradas[0]).sort(), ['elementos', 'foto_actual_id', 'foto_vision_id', 'id', 'nombre', 'ruta_id'])
  assert.equal('Espacios' in pet, false)
  assert.equal('Usuarios' in pet, false)
  assert.equal('Finanzas_Lineas' in pet, false)
})

test('Fail-closed en login, getAll, guardar, crear, borrar y acciones privilegiadas ante código vacío o inválido', () => {
  const env = crearEntornoAppsScript()
  const acciones = [
    { action: 'login' },
    { action: 'getAll' },
    { action: 'guardar', tab: 'Espacios', key: 'E-001', patch: { m2: '2000' } },
    { action: 'crear', tab: 'Espacios', fila: { nombre: 'Intruso' } },
    { action: 'borrar', tab: 'Espacios', key: 'E-001' },
    { action: 'congelarReporte', cifras: {} },
    { action: 'nuevoCodigo', usuario_id: 'U-004' },
    { action: 'generarLiga', usuario_id: 'U-004' },
    { action: 'revocarLiga', usuario_id: 'U-001' },
    { action: 'respaldoAhora' },
    { action: 'listarObservatorio' },
    { action: 'guardarObservatorio', url: 'https://ejemplo.local/nota', title: 'Intruso' },
  ]
  for (const invalido of ['', '   ', '123', 'CODIGO_INVALIDO_999', env.codes.apagado, env.codes.apagadoLiga]) {
    env.clearCache()
    for (const req of acciones) {
      const r = env.post({ ...req, codigo: invalido })
      assert.equal(r.ok, false, `Debe rechazar ${req.action} con código "${invalido}"`)
      assert.equal('datos' in r, false)
      assert.equal('codigo' in r, false)
      assert.equal('liga' in r, false)
    }
  }
})

test('Freno de intentos en autenticar bloquea tras MAX_INTENTOS y recupera con otro prefijo', () => {
  const env = crearEntornoAppsScript()
  for (let i = 0; i < 8; i++) {
    const r = env.post({ action: 'login', codigo: 'AD_MALO_' + i })
    assert.equal(r.ok, false)
  }
  // El prefijo AD queda bloqueado aunque el código ADM1001XYZ sea válido
  const bloqueadoPfx = env.post({ action: 'login', codigo: env.codes.admin })
  assert.equal(bloqueadoPfx.ok, false)
  // Otro prefijo (EDI4004XYZ) sigue pudiendo entrar mientras no supere el tope global (20)
  const otroPfx = env.post({ action: 'login', codigo: env.codes.editor })
  assert.equal(otroPfx.ok, true)
  assert.equal(otroPfx.id, 'U-004')
  assert.equal(otroPfx.rol, 'editor')

  // Límite global (20)
  env.clearCache()
  for (let i = 0; i < 20; i++) {
    env.post({ action: 'login', codigo: `P${String.fromCharCode(65 + i)}_INVALIDO` })
  }
  assert.equal(env.post({ action: 'login', codigo: env.codes.editor }).ok, false)
})

test('Acceso con liga_token es equivalente al código y se rechaza tras revocarLiga', () => {
  const env = crearEntornoAppsScript()
  const viaLiga = env.post({ action: 'login', codigo: env.codes.adminLiga })
  assert.equal(viaLiga.ok, true)
  assert.equal(viaLiga.id, 'U-001')
  assert.equal(viaLiga.rol, 'admin')

  const rev = env.post({ action: 'revocarLiga', codigo: env.codes.admin, usuario_id: 'U-001' })
  assert.equal(rev.ok, true)

  const trasRevocar = env.post({ action: 'login', codigo: env.codes.adminLiga })
  assert.equal(trasRevocar.ok, false)
})

test('login, google y getAll devuelven id estable del usuario y google falla cerrado', () => {
  const env = crearEntornoAppsScript()
  const esperadoIds = {
    admin: 'U-001',
    adminLiga: 'U-001',
    admin2: 'U-002',
    master: 'U-003',
    editor: 'U-004',
    visor: 'U-005',
    inversionista: 'U-006',
  }
  for (const [clave, idEsperado] of Object.entries(esperadoIds)) {
    const res = env.post({ action: 'login', codigo: env.codes[clave] })
    assert.equal(res.ok, true, `login ok para ${clave}`)
    assert.equal(res.id, idEsperado, `login devuelve id para ${clave}`)
  }

  // Google fail-closed ante token inválido, aud distinto, correo no verificado o usuario inexistente
  assert.equal(env.post({ action: 'google', id_token: 'corto' }).ok, false)
  env.setUrlFetch(() => ({
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({
      aud: 'otro-client-id.apps.googleusercontent.com',
      email_verified: 'true',
      email: 'maestra@amalaya.test',
    }),
  }))
  assert.equal(env.post({ action: 'google', id_token: 'tok-google-sintetico-1234567890' }).ok, false)

  env.setUrlFetch(() => ({
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({
      aud: 'test-client-id.apps.googleusercontent.com',
      email_verified: 'false',
      email: 'maestra@amalaya.test',
    }),
  }))
  assert.equal(env.post({ action: 'google', id_token: 'tok-google-sintetico-1234567890' }).ok, false)

  env.setUrlFetch(() => ({
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({
      aud: 'test-client-id.apps.googleusercontent.com',
      email_verified: 'true',
      email: 'desconocido@amalaya.test',
    }),
  }))
  assert.equal(env.post({ action: 'google', id_token: 'tok-google-sintetico-1234567890' }).ok, false)

  // Google válido para cuenta maestra (ya tiene liga_token) y editor (genera liga_token nuevo)
  env.setUrlFetch(() => ({
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({
      aud: 'test-client-id.apps.googleusercontent.com',
      email_verified: 'true',
      email: 'maestra@amalaya.test',
    }),
  }))
  const gAdmin = env.post({ action: 'google', id_token: 'tok-google-maestra-1234567890' })
  assert.equal(gAdmin.ok, true)
  assert.equal(gAdmin.id, 'U-001')
  assert.equal(gAdmin.rol, 'admin')
  assert.equal(gAdmin.nombre, 'Admin Maestra')
  assert.equal(gAdmin.codigo, env.codes.adminLiga)

  env.setUrlFetch(() => ({
    getResponseCode: () => 200,
    getContentText: () => JSON.stringify({
      aud: 'test-client-id.apps.googleusercontent.com',
      email_verified: 'true',
      email: 'editor@amalaya.test',
    }),
  }))
  const gEditor = env.post({ action: 'google', id_token: 'tok-google-editor-1234567890' })
  assert.equal(gEditor.ok, true)
  assert.equal(gEditor.id, 'U-004')
  assert.equal(gEditor.rol, 'editor')
  assert.equal(gEditor.nombre, 'Editor Prueba')
  assert.ok(typeof gEditor.codigo === 'string' && gEditor.codigo.length >= 4)

  const loginTrasGoogle = env.post({ action: 'login', codigo: gEditor.codigo })
  assert.equal(loginTrasGoogle.ok, true)
  assert.equal(loginTrasGoogle.id, 'U-004')

  const getAllEditor = env.post({ action: 'getAll', codigo: gEditor.codigo })
  assert.equal(getAllEditor.ok, true)
  assert.equal(getAllEditor.id, 'U-004')
  const getAllSinCambios = env.post({ action: 'getAll', codigo: gEditor.codigo, v: getAllEditor.v })
  assert.equal(getAllSinCambios.ok, true)
  assert.equal(getAllSinCambios.sinCambios, true)
  assert.equal(getAllSinCambios.id, 'U-004')
})

// 2. accGetAll: separación estricta por rol y enmascaramiento de Usuarios
test('accGetAll entrega exactamente las pestañas de PESTANAS_POR_ROL y nunca expone Usuarios sin admin ni credenciales en claro', () => {
  const env = crearEntornoAppsScript()
  const esperadoPorRol = {
    admin: ['Config', 'Usuarios', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial', 'Versiones'],
    master: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial', 'Versiones'],
    editor: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial'],
    visor: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial'],
    inversionista: ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas'],
  }
  const idPorRol = {
    admin: 'U-001',
    master: 'U-003',
    editor: 'U-004',
    visor: 'U-005',
    inversionista: 'U-006',
  }

  for (const [rol, tabsEsperadas] of Object.entries(esperadoPorRol)) {
    const r = env.post({ action: 'getAll', codigo: env.codes[rol] })
    assert.equal(r.ok, true)
    assert.equal(r.rol, rol)
    assert.equal(r.id, idPorRol[rol])
    assert.deepEqual(Object.keys(r.datos).sort(), [...tabsEsperadas].sort(), `Pestañas exactas para ${rol}`)
    assert.equal('Chinches' in r.datos, false, `${rol} nunca recibe Chinches`)

    if (rol !== 'admin') {
      assert.equal('Usuarios' in r.datos, false, `${rol} nunca recibe Usuarios`)
    }
    if (rol === 'inversionista') {
      for (const prohibida of ['Usuarios', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial', 'Versiones', 'Chinches']) {
        assert.equal(prohibida in r.datos, false, `inversionista nunca recibe ${prohibida}`)
      }
    }
    if (rol === 'editor' || rol === 'visor') {
      assert.equal('Versiones' in r.datos, false, `${rol} no recibe Versiones`)
    }
  }

  // Verificar enmascaramiento estricto de Usuarios en admin
  const adminAll = env.post({ action: 'getAll', codigo: env.codes.admin })
  const serial = JSON.stringify(adminAll.datos.Usuarios)
  for (const secret of [env.codes.admin, env.codes.adminLiga, env.codes.master, env.codes.editor, env.codes.visor, env.codes.inversionista, env.codes.apagado, env.codes.apagadoLiga]) {
    assert.equal(serial.includes(secret), false, `El código o token ${secret} jamás debe viajar en getAll`)
  }
  const u1 = adminAll.datos.Usuarios.find((u) => u.id === 'U-001')
  assert.equal('codigo_acceso' in u1, false)
  assert.equal('liga_token' in u1, false)
  assert.equal(u1.codigo_enmascarado, '••••1XYZ')
  assert.equal(u1.tiene_liga, 'si')
  assert.equal(u1.maestra, 'si')
  assert.equal(u1.yo, 'si')

  // Contrato sinCambios con v vigente (incluye política y rol)
  const editorAll = env.post({ action: 'getAll', codigo: env.codes.editor })
  assert.equal(editorAll.ok, true)
  assert.ok(String(editorAll.v).endsWith('|m15.1|editor'))
  const sinCambios = env.post({ action: 'getAll', codigo: env.codes.editor, v: editorAll.v })
  assert.equal(sinCambios.ok, true)
  assert.equal(sinCambios.sinCambios, true)
  assert.equal(sinCambios.v, editorAll.v)
  assert.equal('datos' in sinCambios, false)

  // Invalidación de caché: v previo al despliegue de política o de otro rol NO da sinCambios
  const editorConVAdmin = env.post({ action: 'getAll', codigo: env.codes.editor, v: adminAll.v })
  assert.equal(editorConVAdmin.ok, true)
  assert.equal(Boolean(editorConVAdmin.sinCambios), false)
  assert.ok(editorConVAdmin.datos)

  const visorConVViejo = env.post({ action: 'getAll', codigo: env.codes.visor, v: '1' })
  assert.equal(visorConVViejo.ok, true)
  assert.equal(Boolean(visorConVViejo.sinCambios), false)
  assert.ok(visorConVViejo.datos)
  assert.ok(String(visorConVViejo.v).endsWith('|m15.1|visor'))

  const visorConVAdmin = env.post({ action: 'getAll', codigo: env.codes.visor, v: adminAll.v })
  assert.equal(visorConVAdmin.ok, true)
  assert.equal(Boolean(visorConVAdmin.sinCambios), false)
  assert.ok(visorConVAdmin.datos)
  assert.equal(visorConVAdmin.v, visorConVViejo.v)

  const visorSinCambios = env.post({ action: 'getAll', codigo: env.codes.visor, v: visorConVViejo.v })
  assert.equal(visorSinCambios.ok, true)
  assert.equal(visorSinCambios.sinCambios, true)
  assert.equal('datos' in visorSinCambios, false)
})

// 3. Escritura por rol (guardar, crear, borrar) y blindaje de Historial / Versiones / Chinches / Usuarios
test('validarEscritura bloquea a visor e inversionista y protege Historial, Versiones y Chinches contra todo rol', () => {
  const env = crearEntornoAppsScript()

  // Visor e inversionista rechazados en toda escritura
  for (const rol of ['visor', 'inversionista']) {
    for (const tab of ['Espacios', 'Finanzas_Lineas', 'Tareas', 'Config', 'Usuarios']) {
      assert.equal(env.post({ action: 'guardar', codigo: env.codes[rol], tab, key: 'E-001', patch: { m2: '1' } }).ok, false, `${rol} no guarda en ${tab}`)
      assert.equal(env.post({ action: 'crear', codigo: env.codes[rol], tab, fila: { nombre: 'X' } }).ok, false, `${rol} no crea en ${tab}`)
      assert.equal(env.post({ action: 'borrar', codigo: env.codes[rol], tab, key: 'E-001' }).ok, false, `${rol} no borra en ${tab}`)
    }
  }

  // Ningún rol (ni admin, ni master, ni editor) puede escribir en Historial, Versiones o Chinches por guardar/crear/borrar
  for (const rol of ['admin', 'master', 'editor']) {
    for (const tabBloqueada of ['Historial', 'Versiones', 'Chinches']) {
      const g = env.post({ action: 'guardar', codigo: env.codes[rol], tab: tabBloqueada, key: 'CHN-001', patch: { estado: 'terminada' } })
      const c = env.post({ action: 'crear', codigo: env.codes[rol], tab: tabBloqueada, fila: { texto: 'forzado' } })
      const b = env.post({ action: 'borrar', codigo: env.codes[rol], tab: tabBloqueada, key: 'CHN-001' })
      assert.equal(g.ok, false, `${rol} rechazado al guardar en ${tabBloqueada}`)
      assert.equal(c.ok, false, `${rol} rechazado al crear en ${tabBloqueada}`)
      assert.equal(b.ok, false, `${rol} rechazado al borrar en ${tabBloqueada}`)
    }
  }

  // Editor y Master no escriben en Config ni Usuarios, pero sí en las 11 pestañas operativas
  for (const rol of ['editor', 'master']) {
    assert.equal(env.post({ action: 'guardar', codigo: env.codes[rol], tab: 'Config', key: 'nombre_proyecto', patch: { valor: 'Hack' } }).ok, false)
    assert.equal(env.post({ action: 'guardar', codigo: env.codes[rol], tab: 'Usuarios', key: 'U-004', patch: { rol: 'admin' } }).ok, false)
    assert.equal(env.post({ action: 'crear', codigo: env.codes[rol], tab: 'Usuarios', fila: { nombre: 'X', rol: 'admin' } }).ok, false)

    const okEdit = env.post({ action: 'guardar', codigo: env.codes[rol], tab: 'Espacios', key: 'E-001', patch: { notas: `Editado por ${rol}`, cuadra_id: 'C10', edificio_id: 'OB-01' } })
    assert.equal(okEdit.ok, true, `${rol} sí edita Espacios`)
    const checkAll = env.post({ action: 'getAll', codigo: env.codes[rol] })
    const espEditado = (checkAll.datos.Espacios || []).find((e) => e.id === 'E-001')
    assert.equal(espEditado?.cuadra_id, 'C10', `${rol} conserva cuadra_id en Espacios`)
    assert.equal(espEditado?.edificio_id, 'OB-01', `${rol} conserva edificio_id en Espacios`)
    const okCreate = env.post({ action: 'crear', codigo: env.codes[rol], tab: 'Tareas', fila: { espacio_id: 'E-001', texto: `Tarea ${rol}` } })
    assert.equal(okCreate.ok, true, `${rol} sí crea en Tareas`)
  }

  // Admin sí edita Config y Usuarios (respetando vetoUsuarios)
  const okConfig = env.post({ action: 'guardar', codigo: env.codes.admin, tab: 'Config', key: 'nombre_proyecto', patch: { valor: 'Amalaya Activo' } })
  assert.equal(okConfig.ok, true)
})

test('vetoUsuarios impide parchar códigos/ligas, degradar cuenta maestra, auto-degradarse o dejar cero admins', () => {
  const env = crearEntornoAppsScript()

  // No se puede escribir codigo_acceso ni liga_token vía guardar
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin, tab: 'Usuarios', key: 'U-004', patch: { codigo_acceso: 'FORZADO99' } }).ok, false)
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin, tab: 'Usuarios', key: 'U-004', patch: { liga_token: 'FORZADO99' } }).ok, false)

  // No se puede degradar ni borrar la cuenta maestra U-001 ni desde admin2
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin2, tab: 'Usuarios', key: 'U-001', patch: { activo: 'no' } }).ok, false)
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin2, tab: 'Usuarios', key: 'U-001', patch: { rol: 'visor' } }).ok, false)
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin2, tab: 'Usuarios', key: 'U-001', patch: { correo: 'otro@amalaya.test' } }).ok, false)
  assert.equal(env.post({ action: 'borrar', codigo: env.codes.admin2, tab: 'Usuarios', key: 'U-001' }).ok, false)

  // No se puede auto-quitar admin ni apagar a sí mismo
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin2, tab: 'Usuarios', key: 'U-002', patch: { rol: 'editor' } }).ok, false)
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin2, tab: 'Usuarios', key: 'U-002', patch: { activo: 'no' } }).ok, false)
  assert.equal(env.post({ action: 'borrar', codigo: env.codes.admin2, tab: 'Usuarios', key: 'U-002' }).ok, false)

  // Regla "último admin activo" (otros.length === 0) verificada directamente sobre vetoUsuarios
  const hojaU = env.ss.getSheetByName('Usuarios')
  hojaU.getRange(2, 6).setValue('no') // U-001 inactiva temporalmente → U-002 es el único admin activo
  const vetoUltimo = env.context.vetoUsuarios({ id: 'U-EXTERNO', rol: 'admin' }, 'U-002', { activo: 'no' }, false)
  assert.match(String(vetoUltimo), /último admin activo/i)
  hojaU.getRange(2, 6).setValue('si')

  // Enmascaramiento de código corto (<=4 chars) y redacción de secretos en Historial
  const creado = env.post({
    action: 'crear',
    codigo: env.codes.admin,
    tab: 'Usuarios',
    fila: { nombre: 'Corto Prueba', correo: 'corto@amalaya.test', rol: 'visor', codigo_acceso: 'AB12', activo: 'si', liga_token: 'LIGA_SECRETA_9999' },
  })
  assert.equal(creado.ok, true)
  const adminTrasCrear = env.post({ action: 'getAll', codigo: env.codes.admin })
  const uCorto = adminTrasCrear.datos.Usuarios.find((u) => u.id === creado.fila.id)
  assert.equal(uCorto.codigo_enmascarado, '••••')
  assert.equal(uCorto.tiene_liga, 'si')
  const borrado = env.post({ action: 'borrar', codigo: env.codes.admin, tab: 'Usuarios', key: creado.fila.id })
  assert.equal(borrado.ok, true)
  const adminTrasBorrar = env.post({ action: 'getAll', codigo: env.codes.admin })
  const histSerial = JSON.stringify(adminTrasBorrar.datos.Historial)
  assert.equal(histSerial.includes('AB12'), false, 'Historial nunca guarda codigo_acceso en claro')
  assert.equal(histSerial.includes('LIGA_SECRETA_9999'), false, 'Historial nunca guarda liga_token en claro')
})

// 4. Congelar reporte, verVersion, acciones admin-only, archivos y chinches
test('congelarReporte y verVersion exclusivos de admin y master; inversionista lee snapshot congelado sin fugas', () => {
  const env = crearEntornoAppsScript()

  for (const rol of ['editor', 'visor', 'inversionista']) {
    assert.equal(env.post({ action: 'congelarReporte', codigo: env.codes[rol], cifras: { porAccion: 100 } }).ok, false, `${rol} no congela reporte`)
    assert.equal(env.post({ action: 'verVersion', codigo: env.codes[rol], id: 'V-001' }).ok, false, `${rol} no abre versiones`)
  }

  const cong = env.post({ action: 'congelarReporte', codigo: env.codes.master, nombre: 'Corte M9', cifras: { porAccion: 1234 } })
  assert.equal(cong.ok, true)
  assert.equal(cong.fila.id, 'V-001')

  const ver = env.post({ action: 'verVersion', codigo: env.codes.admin, id: 'V-001' })
  assert.equal(ver.ok, true)
  assert.equal(ver.version.cifras.porAccion, 1234)
  assert.deepEqual(Object.keys(ver.datos).sort(), [...env.meta.PESTANAS_POR_ROL.inversionista].sort())

  // El inversionista ahora recibe la versión congelada y solo las 7 pestañas del reporte
  const inv = env.post({ action: 'getAll', codigo: env.codes.inversionista })
  assert.equal(inv.ok, true)
  assert.equal(inv.congelada.id, 'V-001')
  assert.deepEqual(Object.keys(inv.datos).sort(), [...env.meta.PESTANAS_POR_ROL.inversionista].sort())
  assert.equal('Usuarios' in inv.datos, false)
  assert.equal('Versiones' in inv.datos, false)
  assert.equal('Tareas' in inv.datos, false)
})

test('nuevoCodigo, generarLiga, revocarLiga y respaldoAhora solo responden a admin', () => {
  const env = crearEntornoAppsScript()
  for (const rol of ['master', 'editor', 'visor', 'inversionista']) {
    assert.equal(env.post({ action: 'nuevoCodigo', codigo: env.codes[rol], usuario_id: 'U-004' }).ok, false)
    assert.equal(env.post({ action: 'generarLiga', codigo: env.codes[rol], usuario_id: 'U-004' }).ok, false)
    assert.equal(env.post({ action: 'revocarLiga', codigo: env.codes[rol], usuario_id: 'U-004' }).ok, false)
    assert.equal(env.post({ action: 'respaldoAhora', codigo: env.codes[rol] }).ok, false)
  }

  const nc = env.post({ action: 'nuevoCodigo', codigo: env.codes.admin, usuario_id: 'U-004' })
  assert.equal(nc.ok, true)
  assert.equal(nc.codigo.length, 10)
  // El código viejo de U-004 dejó de servir inmediatamente
  assert.equal(env.post({ action: 'login', codigo: env.codes.editor }).ok, false)
  assert.equal(env.post({ action: 'login', codigo: nc.codigo }).ok, true)

  const gl = env.post({ action: 'generarLiga', codigo: env.codes.admin, usuario_id: 'U-004' })
  assert.equal(gl.ok, true)
  assert.ok(gl.liga.startsWith('https://yodesarrollo.github.io/amalaya-board/?t='))

  const resp = env.post({ action: 'respaldoAhora', codigo: env.codes.admin })
  assert.equal(resp.ok, true)
  assert.ok(resp.respaldo.startsWith('amalaya-respaldo-'))
})

test('subirArchivo, verArchivo y chinche respetan la jerarquía de roles', () => {
  const env = crearEntornoAppsScript()
  const payloadDoc = {
    action: 'subirArchivo',
    espacio_id: 'E-001',
    nombre: 'contrato.txt',
    mime: 'text/plain',
    base64: Buffer.from('documento privado').toString('base64'),
    privado: true,
  }
  assert.equal(env.post({ ...payloadDoc, codigo: env.codes.visor }).ok, false)
  assert.equal(env.post({ ...payloadDoc, codigo: env.codes.inversionista }).ok, false)

  const subDoc = env.post({ ...payloadDoc, codigo: env.codes.editor })
  assert.equal(subDoc.ok, true)
  const docFileId = subDoc.fila.file_id

  const subRender = env.post({ ...payloadDoc, codigo: env.codes.editor, nombre: 'p1.jpg', mime: 'image/jpeg', tipo: 'render360' })
  assert.equal(subRender.ok, true)
  const renderFileId = subRender.fila.file_id

  // Documento privado: admin/master/editor sí, visor/inversionista no
  assert.equal(env.post({ action: 'verArchivo', codigo: env.codes.admin, file_id: docFileId }).ok, true)
  assert.equal(env.post({ action: 'verArchivo', codigo: env.codes.visor, file_id: docFileId }).ok, false)
  assert.equal(env.post({ action: 'verArchivo', codigo: env.codes.inversionista, file_id: docFileId }).ok, false)

  // render360: visor sí puede verlo, inversionista no
  assert.equal(env.post({ action: 'verArchivo', codigo: env.codes.visor, file_id: renderFileId }).ok, true)
  assert.equal(env.post({ action: 'verArchivo', codigo: env.codes.inversionista, file_id: renderFileId }).ok, false)

  // Chinche: admin/master/editor/visor sí, inversionista no
  assert.equal(env.post({ action: 'chinche', codigo: env.codes.visor, chinche: { id: 'CHN-002', texto: 'Revisar borde' } }).ok, true)
  assert.equal(env.post({ action: 'chinche', codigo: env.codes.inversionista, chinche: { id: 'CHN-003', texto: 'Intruso' } }).ok, false)

  // accChinche persiste version_modelo, version_caminata y espacio_id saneados en detalle (<=64 chars sin espacios de más)
  const chCtx = env.post({
    action: 'chinche',
    codigo: env.codes.editor,
    chinche: {
      id: 'CHN-CTX-001',
      texto: 'Revisar ancla en modelo 3D',
      tipo: '3d',
      vista: 'mapa · 3D',
      version_modelo: '  8b55914225fb  ',
      version_caminata: '  6c10d0890b81  ',
      espacio_id: '  E-001   zona  ',
    },
  })
  assert.equal(chCtx.ok, true)
  const filasCh = env.context.leerHoja('Chinches')
  const filaCtx = filasCh.find((r) => r.id === 'CHN-CTX-001')
  assert.ok(filaCtx, 'Debe existir la fila CHN-CTX-001 en Chinches')
  const detCtx = JSON.parse(filaCtx.detalle)
  assert.equal(detCtx.version_modelo, '8b55914225fb')
  assert.equal(detCtx.version_caminata, '6c10d0890b81')
  assert.equal(detCtx.espacio_id, 'E-001 zona')

  // Acotación a <=64 chars, colapso de espacios y rechazo de URLs/tokens u objetos en metadatos de chinche
  const hostDriveCh = ['drive', 'google', 'com'].join('.')
  const chLarga = env.post({
    action: 'chinche',
    codigo: env.codes.visor,
    chinche: {
      id: 'CHN-CTX-002',
      texto: 'Prueba acotación metadatos',
      version_modelo: '  v3   ' + 'm'.repeat(75) + '  ',
      version_caminata: `https://${hostDriveCh}/file/d/SECRETO`,
      espacio_id: { objeto: 'invalido' },
    },
  })
  assert.equal(chLarga.ok, true)
  const filaLarga = env.context.leerHoja('Chinches').find((r) => r.id === 'CHN-CTX-002')
  const detLarga = JSON.parse(filaLarga.detalle)
  assert.equal(detLarga.version_modelo.length, 64)
  assert.equal(detLarga.version_modelo.startsWith('v3 m'), true)
  assert.equal('version_caminata' in detLarga, false)
  assert.equal('espacio_id' in detLarga, false)
})

// 5. Paridad estricta entre src/roles.js, src/portal-model.js y apps-script/Code.gs
test('Paridad exacta entre src/roles.js, src/portal-model.js y apps-script/Code.gs', () => {
  const env = crearEntornoAppsScript()
  const { PESTANAS_POR_ROL, ESCRITURA_POR_ROL } = env.meta

  assert.deepEqual([...ROLES].sort(), Object.keys(PESTANAS_POR_ROL).sort())
  assert.deepEqual([...ROLES].sort(), Object.keys(ESCRITURA_POR_ROL).sort())

  for (const rol of ROLES) {
    assert.ok(NOMBRE_ROL[rol], `Falta etiqueta legible en NOMBRE_ROL para ${rol}`)
    const puedeEscribirEnBackend = (ESCRITURA_POR_ROL[rol] || []).length > 0
    assert.equal(puedeEditarRol(rol), puedeEscribirEnBackend, `Paridad puedeEditarRol(${rol}) vs ESCRITURA_POR_ROL`)

    const puedeCongelarEnBackend = ['admin', 'master'].includes(rol)
    assert.equal(puedeCongelarRol(rol), puedeCongelarEnBackend, `Paridad puedeCongelarRol(${rol}) vs Code.gs`)
    assert.equal(PESTANAS_POR_ROL[rol].includes('Versiones'), puedeCongelarRol(rol), `Paridad Versiones en ${rol}`)

    // Simular payload real entregado por accGetAll para verificar qué secciones habilita availableSections
    const all = env.post({ action: 'getAll', codigo: env.codes[rol] })
    const secs = availableSections({ role: rol, data: all.datos, models: true }).map((s) => s.id)
    if (rol === 'inversionista') {
      assert.deepEqual(secs, ['reporte'])
      assert.equal(secs.includes('resumen'), false)
    } else if (rol === 'visor') {
      assert.equal(secs.includes('plan'), false)
      assert.equal(secs.includes('predios'), false)
      assert.equal(secs.includes('recintos'), true)
      assert.equal(secs.includes('finanzas'), true)
      assert.equal(secs.includes('resumen'), true)
    } else if (rol === 'editor') {
      assert.equal(secs.includes('plan'), true)
      assert.equal(secs.includes('predios'), false)
      assert.equal(secs.includes('recintos'), true)
      assert.equal(secs.includes('finanzas'), true)
      assert.equal(secs.includes('resumen'), true)
    } else {
      assert.equal(secs.includes('plan'), true)
      assert.equal(secs.includes('predios'), true)
      assert.equal(secs.includes('recintos'), true)
      assert.equal(secs.includes('finanzas'), true)
      assert.equal(secs.includes('resumen'), true)
    }
  }

  // Modo demo y modo público nunca habilitan edición ni congelación
  assert.equal(puedeEditarRol('demo'), false)
  assert.equal(puedeCongelarRol('demo'), false)
  assert.equal(puedeEditarRol(undefined), false)
  assert.equal(puedeCongelarRol(null), false)

  const demoJson = JSON.parse(readFileSync(join(RAIZ, 'public/data.json'), 'utf8'))
  assert.equal(demoJson.demo, true)
  assert.equal('Usuarios' in demoJson.datos, false)
  const demoSecs = availableSections({ role: 'demo', data: demoJson.datos, models: true }).map((s) => s.id)
  assert.equal(demoSecs.includes('plan'), false)
  assert.equal(demoSecs.includes('predios'), false)

  const pubSecs = availableSections({ publicMode: true }).map((s) => s.id)
  assert.deepEqual(pubSecs, PUBLIC_SECTIONS)
  assert.equal(SECTIONS.length, 14)
  assert.equal(pubSecs.includes('resumen'), false)
  assert.equal(pubSecs.includes('presentacion'), true)
  assert.equal(pubSecs.includes('predios'), false)
  assert.equal(resolveSection('finanzas', availableSections({ publicMode: true })), 'mapa')
  assert.equal(resolveSection('resumen', availableSections({ publicMode: true })), 'mapa')
})

// 6. M15-01: privacidad servidor de Archivos/Historial para visor y versionado estricto de activos_visuales
test('esArchivoPrivadoParaVisor, esHistorialVisibleParaVisor y accGetAll filtran Archivos e Historial para visor sin afectar admin, master ni editor', () => {
  const env = crearEntornoAppsScript()
  const fnPrivado = env.context.esArchivoPrivadoParaVisor
  const fnHistVisor = env.context.esHistorialVisibleParaVisor

  // Contrato unitario del helper puro esArchivoPrivadoParaVisor (fail-closed)
  assert.equal(fnPrivado(null), true)
  assert.equal(fnPrivado({}), true)
  assert.equal(fnPrivado({ tipo: 'render360', privado: 'si' }), false)
  assert.equal(fnPrivado({ tipo: ' RENDER360 ', privado: '1' }), false)
  assert.equal(fnPrivado({ tipo: 'foto', privado: 'no' }), false)
  assert.equal(fnPrivado({ tipo: 'foto', privado: false }), false)
  assert.equal(fnPrivado({ tipo: 'foto', privado: 0 }), false)
  assert.equal(fnPrivado({ tipo: 'foto', privado: '' }), false)
  assert.equal(fnPrivado({ tipo: 'foto', privado: 'sí' }), true)
  assert.equal(fnPrivado({ tipo: 'foto', privado: 'interno' }), true)
  assert.equal(fnPrivado({ tipo: 'foto', privado: 'yes' }), true)
  assert.equal(fnPrivado({ tipo: 'foto', privado: 'restringido' }), true)
  assert.equal(fnPrivado({ tipo: 'documento', privado: 'si' }), true)
  assert.equal(fnPrivado({ tipo: 'contrato', privado: '' }), true)
  assert.equal(fnPrivado({ tipo: '', privado: '' }), true)

  // Contrato unitario de esHistorialVisibleParaVisor (lista positiva estricta + trim/null seguro)
  for (const tabPos of ['espacios', 'factores', 'finanzas_lineas', 'escenarios', 'rutas', 'paradas', 'tareas', 'metas', 'objetivos', 'conocimientos']) {
    assert.equal(fnHistVisor({ tab: tabPos }), true, `Lista positiva debe incluir ${tabPos}`)
  }
  assert.equal(fnHistVisor({ tab: '  Espacios  ' }), true)
  assert.equal(fnHistVisor({ tab: null, tabla: ' Tareas ' }), true)
  assert.equal(fnHistVisor({ tab: '   ', tabla: 'Rutas' }), true)
  for (const tabNeg of ['Archivos', 'archivos', 'Portal_Revisiones', 'portal_revisiones', 'Usuarios', 'Predios', 'Versiones', 'Chinches', '', '   ', 'constructor', '__proto__', 'desconocida']) {
    assert.equal(fnHistVisor({ tab: tabNeg }), false, `Lista positiva debe excluir ${tabNeg}`)
  }
  assert.equal(fnHistVisor({ tab: null, tabla: 'Archivos' }), false)
  assert.equal(fnHistVisor(null), false)

  // Sembrar archivos reales por accSubirArchivo (foto pública, render360 y documento privado)
  const b64 = Buffer.from('contenido-sintetico').toString('base64')
  const subFoto = env.post({
    action: 'subirArchivo',
    codigo: env.codes.editor,
    espacio_id: 'E-001',
    nombre: 'fachada-publica.jpg',
    mime: 'image/jpeg',
    base64: b64,
    privado: 'no',
  })
  assert.equal(subFoto.ok, true)

  const subRender = env.post({
    action: 'subirArchivo',
    codigo: env.codes.editor,
    espacio_id: 'E-001',
    nombre: 'recorrido-360.jpg',
    mime: 'image/jpeg',
    base64: b64,
    tipo: 'render360',
  })
  assert.equal(subRender.ok, true)

  const subDoc = env.post({
    action: 'subirArchivo',
    codigo: env.codes.editor,
    espacio_id: 'E-001',
    nombre: 'escritura-privada.pdf',
    mime: 'application/pdf',
    base64: b64,
    privado: true,
  })
  assert.equal(subDoc.ok, true)

  // Filas ambiguas, foto con privado='interno', foto con acento y foto con privado=''
  const hojaArch = env.ss.getSheetByName('Archivos')
  hojaArch.appendRow(['A-004', 'E-001', 'contrato', 'contrato-ambiguo.pdf', 'file-amb-1', '', '2026-12-13'])
  hojaArch.appendRow(['A-005', 'E-001', '', 'sin-tipo-ambiguo.bin', 'file-amb-2', '', '2026-12-13'])
  hojaArch.appendRow(['A-006', 'E-001', 'foto', 'foto-acento-privada.jpg', 'file-priv-foto', 'sí', '2026-12-13'])
  hojaArch.appendRow(['A-007', 'E-001', 'foto', 'foto-interna-ambigua.jpg', 'file-priv-interno', 'interno', '2026-12-13'])
  hojaArch.appendRow(['A-008', 'E-001', 'foto', 'foto-vacia-visible.jpg', 'file-pub-foto', '', '2026-12-13'])

  // Actividad en Espacios, Usuarios, Versiones y rastros en Archivos/Portal_Revisiones/Predios en Historial
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.editor, tab: 'Espacios', key: 'E-001', patch: { notas: 'Nota pública M15' } }).ok, true)
  assert.equal(env.post({ action: 'guardar', codigo: env.codes.admin, tab: 'Usuarios', key: 'U-004', patch: { nombre: 'Editor Renombrado' } }).ok, true)
  assert.equal(env.post({ action: 'congelarReporte', codigo: env.codes.master, nombre: 'Corte Historial' }).ok, true)

  const hojaHist = env.ss.getSheetByName('Historial')
  hojaHist.appendRow(['2026-12-13T10:00:00Z', 'Editor Prueba', 'Archivos', 'A-004', 'nombre', '', 'contrato-ambiguo.pdf'])
  hojaHist.appendRow(['2026-12-13T10:01:00Z', 'Editor Prueba', 'Archivos', 'A-005', 'nombre', '', 'sin-tipo-ambiguo.bin'])
  hojaHist.appendRow(['2026-12-13T10:02:00Z', 'Editor Prueba', 'Archivos', 'A-006', 'nombre', '', 'foto-acento-privada.jpg'])
  hojaHist.appendRow(['2026-12-13T10:02:30Z', 'Editor Prueba', 'Archivos', 'A-007', 'nombre', '', 'foto-interna-ambigua.jpg'])
  hojaHist.appendRow(['2026-12-13T10:03:00Z', 'Editor Prueba', 'Archivos', 'A-999', '(fila borrada)', 'rastro-huerfano-privado.pdf', ''])
  hojaHist.appendRow(['2026-12-13T10:04:00Z', 'Máster Prueba', 'Predios', 'PD-001', 'notas', '', 'negociacion-interna'])
  hojaHist.appendRow(['2026-12-13T10:05:00Z', 'Admin Maestra', 'Portal_Revisiones', 'PR-001', 'estado', 'borrador', 'revision-portal-privada'])
  hojaHist.appendRow(['2026-12-13T10:06:00Z', 'Sistema', '', 'X-001', 'campo', '', 'tabla-vacia-oculta'])

  // Visor: Archivos filtrados (solo foto pública, foto con privado='' y render360)
  const visorAll = env.post({ action: 'getAll', codigo: env.codes.visor })
  assert.equal(visorAll.ok, true)
  const idsVisorArch = visorAll.datos.Archivos.map((a) => a.id).sort()
  assert.deepEqual(idsVisorArch, [subFoto.fila.id, subRender.fila.id, 'A-008'].sort())
  const serialVisorArch = JSON.stringify(visorAll.datos.Archivos)
  for (const oculto of ['escritura-privada.pdf', 'contrato-ambiguo.pdf', 'sin-tipo-ambiguo.bin', 'foto-acento-privada.jpg', 'foto-interna-ambigua.jpg']) {
    assert.equal(serialVisorArch.includes(oculto), false, `visor no debe recibir ${oculto} en Archivos`)
  }

  // Visor: Historial sin Archivos, Portal_Revisiones, Usuarios, Predios, Versiones ni tablas vacías
  const histVisor = visorAll.datos.Historial
  const tabsEnHistVisor = new Set(histVisor.map((h) => String(h.tab || '').toLowerCase()))
  for (const tabOculta of ['archivos', 'portal_revisiones', 'usuarios', 'predios', 'versiones', '']) {
    assert.equal(tabsEnHistVisor.has(tabOculta), false, `Historial visor no debe incluir tab "${tabOculta}"`)
  }
  assert.ok(histVisor.some((h) => h.tab === 'Espacios' && h.llave === 'E-001' && h.despues === 'Nota pública M15'))

  const serialHistVisor = JSON.stringify(histVisor)
  for (const rastro of [
    'fachada-publica.jpg',
    'recorrido-360.jpg',
    'escritura-privada.pdf',
    'contrato-ambiguo.pdf',
    'sin-tipo-ambiguo.bin',
    'foto-acento-privada.jpg',
    'foto-interna-ambigua.jpg',
    'rastro-huerfano-privado.pdf',
    'negociacion-interna',
    'revision-portal-privada',
    'tabla-vacia-oculta',
    'Editor Renombrado',
    'Corte Historial',
  ]) {
    assert.equal(serialHistVisor.includes(rastro), false, `Historial de visor no debe filtrar ${rastro}`)
  }

  // Admin, master y editor conservan Archivos completos (los 8 registros) e Historial íntegro
  for (const rol of ['admin', 'master', 'editor']) {
    const r = env.post({ action: 'getAll', codigo: env.codes[rol] })
    assert.equal(r.ok, true)
    assert.equal(r.datos.Archivos.length, 8, `${rol} conserva los 8 registros de Archivos`)
    assert.ok(r.datos.Historial.some((h) => h.tab === 'Archivos' && h.llave === subDoc.fila.id), `${rol} conserva Historial de doc privado`)
    assert.ok(r.datos.Historial.some((h) => h.tab === 'Portal_Revisiones' && h.llave === 'PR-001'), `${rol} conserva Historial de Portal_Revisiones`)
  }
})

test('rutaPublicaSegura, sanitizarActivosVisuales, accCongelarReporte y leerVersion cumplen esquema cerrado y bloquean desde_historico', () => {
  const env = crearEntornoAppsScript()
  const fnRuta = env.context.rutaPublicaSegura
  const fnSan = env.context.sanitizarActivosVisuales
  const hostDocs = ['docs', 'google', 'com'].join('.')
  const hostDrive = ['drive', 'google', 'com'].join('.')
  const hostScript = ['script', 'google', 'com'].join('.')

  // Validación directa de rutaPublicaSegura
  for (const rutaOk of [
    '/amalaya-board/lamina-zona-nucleo.jpg?v=m15&corte=V-001',
    './presentacion/index.html',
    'presentacion/index.html?vista=resumen',
    'capas/pac.geojson',
    'activos3d/manifest.json?v=m15',
    'levantamiento/visor/index.html',
    'recorrido/parada-1.jpg',
    'observatorio',
    'explorar?vista=3d',
    'lamina-portada.jpg',
    'mapa-centro.jpg',
    'modelo-modulo.glb',
    '?vista=mapa#seccion-1',
    'presentacion/index.html?tab=mapa&tipo=3d',
    'observatorio?vista=resumen#seccion-1',
  ]) {
    assert.equal(fnRuta(rutaOk), rutaOk, `Debe aceptar ruta segura: ${rutaOk}`)
  }

  const rutasBloqueadas = [
    null,
    123,
    '',
    '   ',
    '/amalaya-board/' + 'a'.repeat(230),
    'https://ejemplo.local/lamina.jpg',
    'http://ejemplo.local/lamina.jpg',
    '//ejemplo.local/lamina.jpg',
    'javascript:alert(1)',
    'data:text/html,<svg>',
    'blob:https://ejemplo.local/id',
    `./${hostDocs}/spreadsheets/d/123`,
    `./${hostDrive}/file/d/123`,
    `./${hostScript}/macros/s/123`,
    `presentacion/index.html?next=https://${hostDrive}/x`,
    'presentacion/../privado/algo.json',
    'presentacion/%2e%2e/privado/algo.json',
    'presentacion/%252e%252e/privado/algo.json',
    '/amalaya-board/%2E%2E/secreto.json',
    '/amalaya-board/%252E%252E/secreto.json',
    'presentacion/..%2fprivado/algo.json',
    './%2e%2e%2fsecreto',
    '/amalaya-board/%ZZ/malo',
    '/amalaya-board/%25ZZ/malo',
    'otro-directorio/lamina.jpg',
    '/amalaya-board/presentacion/index.html?%74oken=abc',
    '/amalaya-board/presentacion/index.html?%74=abc',
    '/amalaya-board/presentacion/index.html?%2574=abc',
    '/amalaya-board/presentacion/index.html?t%3Dabc',
    '/amalaya-board/presentacion/index.html?t%253Dabc',
    'observatorio%253F%2574=abc',
    'presentacion/index.html?a=%2500',
    `presentacion/index.html?next=https%253A%252F%252F${hostDrive}/x`,
    '?t=abc',
    '?%2574=abc',
    'observatorio#t',
  ]
  for (const param of ['t', 'token', 'codigo', 'liga', 'secret', 'auth', 'key', 'refresh_token', 'access_token', 'api_key', 'clave', 'pass', 'password', 'credencial']) {
    rutasBloqueadas.push(`/amalaya-board/presentacion/index.html?${param}=VAL123`)
    rutasBloqueadas.push(`/amalaya-board/presentacion/index.html?vista=mapa&${param}=VAL123`)
    rutasBloqueadas.push(`observatorio#${param}=VAL123`)
  }
  for (const rutaMal of rutasBloqueadas) {
    assert.equal(fnRuta(rutaMal), null, `Debe rechazar ruta insegura: ${String(rutaMal)}`)
  }

  // Validación directa de sanitizarActivosVisuales (esquema cerrado estricto)
  assert.equal(fnSan(null), null)
  assert.equal(fnSan(undefined), null)
  assert.equal(fnSan('texto'), null)
  assert.equal(fnSan(123), null)
  assert.equal(fnSan(new Date()), null)
  assert.equal(fnSan([]), null)
  assert.equal(fnSan({}), null)
  assert.equal(fnSan({ mapa_file_id: 'MAP-001', rutas: [{ id: 'R-001' }], codigo: 'SEC', token: 'TOK' }), null)

  const listaConInvalidosYExceso = [
    { id: 'BAD-1', titulo: 'Sin ruta' },
    { id: 'BAD-2', ruta: '/amalaya-board/lamina-sin-titulo.jpg' },
    { id: 'BAD-3', titulo: 'Drive bloqueada', ruta: `https://${hostDrive}/file/d/1XYZ/view` },
    { id: 'BAD-4', titulo: 'Token en query', ruta: '/amalaya-board/presentacion/index.html?token=ABC' },
    ...Array.from({ length: 30 }, (_, i) => ({
      id: `A-${i}`,
      titulo: `Lámina ${i}`,
      ruta: `/amalaya-board/lamina-${i}.jpg?v=m15`,
      origen: 'repo',
      inmutable: i % 2 === 0,
      tipo_referencia: 'imagen',
      extra_prohibido: 'OCULTO',
      codigo_acceso: 'NO',
    })),
  ]

  const sanitizado = fnSan({
    version_ui: 'm15.1',
    portada: {
      titulo: 'Amalaya',
      subtitulo: 'Plan PAC',
      modo: 'vivo',
      codigo: 'SECRETO-1',
      drive_url: `https://${hostDrive}/priv`,
    },
    fecha_corte: '2026-12-13T20:00:00Z',
    version_levantamiento: 'lev-v1',
    version_caminata: 'cam-v1',
    activos: listaConInvalidosYExceso,
    mapa_file_id: 'NO-DEBE-ESTAR',
    liga: 'SECRETO-LIGA',
    token: 'SECRETO-TOK',
    base64: 'AAAA',
  })

  assert.deepEqual(
    Object.keys(sanitizado).sort(),
    ['activos', 'fecha_corte', 'portada', 'version_app', 'version_caminata', 'version_levantamiento', 'version_ui'],
  )
  assert.equal(sanitizado.version_ui, 'm15.1')
  assert.equal(sanitizado.version_app, 'm15.1')
  assert.deepEqual(Object.keys(sanitizado.portada).sort(), ['modo', 'subtitulo', 'titulo'])
  assert.equal(sanitizado.activos.length, 25, 'Debe acotar activos a máximo 25 elementos')
  assert.equal(sanitizado.activos[0].id, 'A-0')
  assert.deepEqual(
    Object.keys(sanitizado.activos[0]).sort(),
    ['id', 'inmutable', 'origen', 'ruta', 'tipo_referencia', 'titulo'],
  )
  assert.equal(typeof sanitizado.activos[0].inmutable, 'boolean')
  const serialSan = JSON.stringify(sanitizado)
  for (const secreto of ['SECRETO-1', 'SECRETO-LIGA', 'SECRETO-TOK', 'AAAA', 'NO-DEBE-ESTAR', 'OCULTO', hostDrive, 'Drive bloqueada', 'Token en query']) {
    assert.equal(serialSan.includes(secreto), false, `sanitizarActivosVisuales debe eliminar ${secreto}`)
  }

  // Compatibilidad con manifiesto construido por ux-reporte-calidad.js (paridad version_ui/version_app y a.version)
  const manifiestoUx = fnSan({
    version_app: 'm15',
    portada: { titulo: 'Amalaya', subtitulo: 'Polígono PAC', modo: 'vivo' },
    fecha_corte: '2026-12-13T20:00:00Z',
    version_levantamiento: 'lev-ux',
    version_caminata: 'cam-ux',
    es_fallback_historico: false,
    activos: [
      { id: 'lamina-zona-nucleo', titulo: 'Lámina Zona Núcleo', tipo: 'imagen', ruta: '/amalaya-board/lamina-zona-nucleo.jpg?v=m15&corte=V-001', version: '  m15  ', inmutable: true },
      { id: 'modelos-3d', titulo: 'Modelos 3D', tipo: 'manifest3d', ruta: 'activos3d/manifest.json?v=8b55914225fb', version: '  v1   ' + 'x'.repeat(70), inmutable: false },
      { id: 'caminata-3d', titulo: 'Caminata 3D', tipo: 'caminata3d', ruta: 'levantamiento/visor/index.html', version: `https://${hostDrive}/file/d/SEC`, inmutable: false },
    ],
  })
  assert.equal(manifiestoUx.version_ui, 'm15')
  assert.equal(manifiestoUx.version_app, 'm15')
  assert.equal('es_fallback_historico' in manifiestoUx, false)
  assert.equal(manifiestoUx.activos.length, 3)
  assert.equal(manifiestoUx.activos[0].tipo_referencia, 'imagen')
  assert.equal('tipo' in manifiestoUx.activos[0], false)
  assert.equal(manifiestoUx.activos[0].version, 'm15')
  assert.equal(manifiestoUx.activos[1].version.length, 64)
  assert.equal(manifiestoUx.activos[1].version.startsWith('v1 x'), true)
  assert.equal('version' in manifiestoUx.activos[2], false)

  // Si todos los activos son inválidos y no hay metadatos válidos, devuelve null
  assert.equal(
    fnSan({ activos: [{ id: 'X', titulo: 'Mal', ruta: `https://${hostDrive}/file/d/999` }] }),
    null,
  )

  // accCongelarReporte rechaza desde_historico: true antes de crear versión
  const versionesAntes = env.ss.getSheetByName('Versiones').getLastRow()
  const rejHist = env.post({
    action: 'congelarReporte',
    codigo: env.codes.master,
    desde_historico: true,
    cifras: { porAccion: 2500 },
  })
  assert.equal(rejHist.ok, false)
  assert.equal(rejHist.error, 'Vuelve a la versión en vivo antes de congelar una nueva versión.')
  assert.equal(env.ss.getSheetByName('Versiones').getLastRow(), versionesAntes)

  // Flujo congelarReporte -> verVersion -> inversionista getAll con esquema cerrado, rechazo ?t=/#t=/%2e%2e y round-trip version_ui/version_app/a.version
  const congConActivos = env.post({
    action: 'congelarReporte',
    codigo: env.codes.master,
    nombre: 'Corte M15 con activos',
    cifras: { porAccion: 2500 },
    activos_visuales: {
      version_app: 'm15.1',
      portada: 'Amalaya Corte Oficial',
      fecha_corte: '2026-12-13T20:00:00Z',
      version_levantamiento: 'lev-1',
      version_caminata: 'cam-1',
      activos: [
        { id: 'lamina-1', titulo: 'Lámina Zona Núcleo', ruta: '/amalaya-board/lamina-zona-nucleo.jpg?v=m15', origen: 'repo', inmutable: true, tipo_referencia: 'imagen', version: '  m15.1  ', secreto: 'NO-ITEM' },
        { id: 'modelos-3d', titulo: 'Catálogo 3D', ruta: 'activos3d/manifest.json?v=8b55914225fb', origen: 'repo', inmutable: false, tipo_referencia: 'manifest3d', version: '  8b55914225fb   sub  ' },
        { id: 'bad-drive', titulo: 'Privada Drive', ruta: `https://${hostDrive}/file/d/1ABC/view`, inmutable: false },
        { id: 'bad-t-query', titulo: 'Fuga Query t', ruta: '/amalaya-board/presentacion/index.html?t=LIGA_CONG_Q', inmutable: false },
        { id: 'bad-t-hash', titulo: 'Fuga Hash t', ruta: 'observatorio#t=LIGA_CONG_H', inmutable: false },
        { id: 'bad-pct-dot', titulo: 'Traversal Codificado', ruta: 'presentacion/%2e%2e/privado-cong.json', inmutable: false },
      ],
      token: 'NO-TOKEN',
      base64: 'NO-B64',
      drive_url: `https://${hostDrive}/no-url`,
    },
  })
  assert.equal(congConActivos.ok, true)
  const v1Id = congConActivos.fila.id

  const ver1 = env.post({ action: 'verVersion', codigo: env.codes.admin, id: v1Id })
  assert.equal(ver1.ok, true)
  assert.equal(ver1.version.cifras.porAccion, 2500)
  assert.equal(ver1.version.activos_visuales.version_ui, 'm15.1')
  assert.equal(ver1.version.activos_visuales.version_app, 'm15.1')
  assert.equal(ver1.version.activos_visuales.activos.length, 2)
  assert.equal(ver1.version.activos_visuales.activos[0].id, 'lamina-1')
  assert.equal(ver1.version.activos_visuales.activos[0].version, 'm15.1')
  assert.equal(ver1.version.activos_visuales.activos[1].id, 'modelos-3d')
  assert.equal(ver1.version.activos_visuales.activos[1].version, '8b55914225fb sub')
  for (const fuga of ['NO-ITEM', 'NO-TOKEN', 'NO-B64', 'Privada Drive', 'LIGA_CONG_Q', 'LIGA_CONG_H', 'privado-cong.json', '%2e%2e', hostDrive]) {
    assert.equal(JSON.stringify(ver1.version).includes(fuga), false)
  }

  const inv1 = env.post({ action: 'getAll', codigo: env.codes.inversionista })
  assert.equal(inv1.ok, true)
  assert.equal(inv1.id, 'U-006')
  assert.equal(inv1.congelada.id, v1Id)
  assert.equal(inv1.congelada.cifras.porAccion, 2500)
  assert.deepEqual(inv1.congelada.activos_visuales, ver1.version.activos_visuales)

  // Compatibilidad con versión formato 2 sin activos_visuales
  const congSinActivos = env.post({
    action: 'congelarReporte',
    codigo: env.codes.admin,
    nombre: 'Corte Legacy F2',
    cifras: { porAccion: 1900 },
  })
  assert.equal(congSinActivos.ok, true)
  const ver2 = env.post({ action: 'verVersion', codigo: env.codes.master, id: congSinActivos.fila.id })
  assert.equal(ver2.ok, true)
  assert.equal(ver2.version.cifras.porAccion, 1900)
  assert.equal(ver2.version.activos_visuales, null)

  const inv2 = env.post({ action: 'getAll', codigo: env.codes.inversionista })
  assert.equal(inv2.ok, true)
  assert.equal(inv2.congelada.id, congSinActivos.fila.id)
  assert.equal(inv2.congelada.activos_visuales, null)

  // Compatibilidad con versión formato 1 (sin envoltorio formato: 2)
  const fileF1 = env.context.carpetaReportes().createFile('legacy-f1.json', JSON.stringify({ Config: [], Espacios: [{ id: 'E-001' }] }), 'application/json')
  env.ss.getSheetByName('Versiones').appendRow(['V-999', '2026-01-01T00:00:00Z', 'Admin Maestra', 'Corte Legacy F1', fileF1.getId(), ''])
  const verF1 = env.post({ action: 'verVersion', codigo: env.codes.admin, id: 'V-999' })
  assert.equal(verF1.ok, true)
  assert.equal(verF1.datos.Espacios[0].id, 'E-001')
  assert.equal(verF1.version.cifras, null)
  assert.equal(verF1.version.activos_visuales, null)

  const invF1 = env.post({ action: 'getAll', codigo: env.codes.inversionista })
  assert.equal(invF1.ok, true)
  assert.equal(invF1.congelada.id, 'V-999')
  assert.equal(invF1.congelada.activos_visuales, null)

  // Defensa en profundidad en leerVersion: datos antiguos con rutas Drive/tokens/?t=/#t=/%2e%2e se sanean al leer
  const fileSucio = env.context.carpetaReportes().createFile(
    'legacy-f2-sucio.json',
    JSON.stringify({
      formato: 2,
      datos: { Config: [], Espacios: [{ id: 'E-001' }] },
      cifras: { porAccion: 2100 },
      activos_visuales: {
        version_ui: 'm15',
        mapa_file_id: 'MAP-LEGACY-OCULTO',
        activos: [
          { id: 'bad-1', titulo: 'Link Drive Viejo', ruta: `https://${hostDrive}/file/d/999` },
          { id: 'bad-2', titulo: 'Link Token Viejo', ruta: '/amalaya-board/presentacion/index.html?token=OLDTOK' },
          { id: 'bad-3', titulo: 'Link Liga Query', ruta: '/amalaya-board/presentacion/index.html?t=OLD_T_QUERY' },
          { id: 'bad-4', titulo: 'Link Liga Hash', ruta: 'observatorio#t=OLD_T_HASH' },
          { id: 'bad-5', titulo: 'Traversal Legacy', ruta: 'presentacion/%2e%2e/privado-leer.json' },
          { id: 'ok-1', titulo: 'Mapa Seguro', ruta: '/amalaya-board/mapa-poligono.jpg?v=m15', version: '  m15   ok  ', inmutable: true },
        ],
      },
    }),
    'application/json',
  )
  env.ss.getSheetByName('Versiones').appendRow(['V-998', '2026-12-01T00:00:00Z', 'Admin Maestra', 'Corte Sucio F2', fileSucio.getId(), ''])
  const verSucio = env.post({ action: 'verVersion', codigo: env.codes.admin, id: 'V-998' })
  assert.equal(verSucio.ok, true)
  assert.equal(verSucio.version.activos_visuales.version_ui, 'm15')
  assert.equal(verSucio.version.activos_visuales.version_app, 'm15')
  assert.equal(verSucio.version.activos_visuales.activos.length, 1)
  assert.equal(verSucio.version.activos_visuales.activos[0].id, 'ok-1')
  assert.equal(verSucio.version.activos_visuales.activos[0].version, 'm15 ok')
  for (const rastro of ['MAP-LEGACY-OCULTO', hostDrive, 'OLDTOK', 'OLD_T_QUERY', 'OLD_T_HASH', 'privado-leer.json', '%2e%2e']) {
    assert.equal(JSON.stringify(verSucio.version).includes(rastro), false, `leerVersion debe purgar ${rastro}`)
  }

  const invSucio = env.post({ action: 'getAll', codigo: env.codes.inversionista })
  assert.equal(invSucio.ok, true)
  assert.equal(invSucio.congelada.id, 'V-998')
  assert.deepEqual(invSucio.congelada.activos_visuales, verSucio.version.activos_visuales)

  // Versión formato 2 antigua cuyo activos_visuales solo tenía llaves/rutas prohibidas -> null al leer
  const fileSoloMalo = env.context.carpetaReportes().createFile(
    'legacy-f2-solo-malo.json',
    JSON.stringify({
      formato: 2,
      datos: { Config: [], Espacios: [{ id: 'E-001' }] },
      cifras: { porAccion: 2200 },
      activos_visuales: {
        mapa_file_id: 'MAP-SOLO-MALO',
        activos: [{ id: 'bad-only', titulo: 'Solo Drive', ruta: `https://${hostDrive}/file/d/888` }],
      },
    }),
    'application/json',
  )
  env.ss.getSheetByName('Versiones').appendRow(['V-1000', '2026-12-02T00:00:00Z', 'Admin Maestra', 'Corte Solo Malo F2', fileSoloMalo.getId(), ''])
  const verSoloMalo = env.post({ action: 'verVersion', codigo: env.codes.admin, id: 'V-1000' })
  assert.equal(verSoloMalo.ok, true)
  assert.equal(verSoloMalo.version.activos_visuales, null)
  const invSoloMalo = env.post({ action: 'getAll', codigo: env.codes.inversionista })
  assert.equal(invSoloMalo.ok, true)
  assert.equal(invSoloMalo.congelada.id, 'V-1000')
  assert.equal(invSoloMalo.congelada.activos_visuales, null)
})

// 7. M16-03: persistencia viva del Observatorio Territorial en AMALAYA - Control
test('Observatorio: auto-creación, permisos por rol, bloqueo genérico, límites 32KB, anti-fórmula, upsert e Historial privado', () => {
  const env = crearEntornoAppsScript()

  // Estructura declarada en TABS y exclusión de PESTANAS_POR_ROL / ESCRITURA_POR_ROL
  assert.deepEqual([...env.meta.TABS.Observatorio.headers], ['id', 'url_canonica', 'payload_json', 'actualizado_por', 'actualizado_en'])
  assert.equal(env.meta.TABS.Observatorio.prefix, 'OB-')
  for (const rol of ROLES) {
    assert.equal(env.meta.PESTANAS_POR_ROL[rol].includes('Observatorio'), false, `${rol} no debe recibir Observatorio vía getAll`)
    assert.equal(env.meta.ESCRITURA_POR_ROL[rol].includes('Observatorio'), false, `${rol} no debe escribir Observatorio vía rutas genéricas`)
  }

  // Bloqueo explícito de rutas genéricas guardar/crear/borrar sobre Observatorio (incluyendo admin)
  for (const rol of ['admin', 'master', 'editor', 'visor', 'inversionista']) {
    assert.equal(env.post({ action: 'guardar', codigo: env.codes[rol], tab: 'Observatorio', key: 'OB-001', patch: { url_canonica: 'https://ejemplo.local/x' } }).ok, false)
    assert.equal(env.post({ action: 'crear', codigo: env.codes[rol], tab: 'Observatorio', fila: { url_canonica: 'https://ejemplo.local/x' } }).ok, false)
    assert.equal(env.post({ action: 'borrar', codigo: env.codes[rol], tab: 'Observatorio', key: 'OB-001' }).ok, false)
  }

  // Tolerancia y auto-creación si la pestaña Observatorio todavía no existía en el Sheet
  const hojaObsExistente = env.ss.getSheetByName('Observatorio')
  if (hojaObsExistente) env.ss.deleteSheet(hojaObsExistente)
  assert.equal(env.ss.getSheetByName('Observatorio'), null)

  const listaVacia = env.post({ action: 'listarObservatorio', codigo: env.codes.visor })
  assert.equal(listaVacia.ok, true)
  assert.deepEqual(listaVacia.items, [])
  assert.equal(listaVacia.total, 0)
  const hojaObsCreada = env.ss.getSheetByName('Observatorio')
  assert.ok(hojaObsCreada, 'listarObservatorio debe auto-crear la pestaña Observatorio si faltaba')
  assert.deepEqual([...hojaObsCreada.getRange(1, 1, 1, 5).getValues()[0]], ['id', 'url_canonica', 'payload_json', 'actualizado_por', 'actualizado_en'])

  // Inversionista rechazado tanto en lectura como en escritura; visor rechazado en escritura
  assert.equal(env.post({ action: 'listarObservatorio', codigo: env.codes.inversionista }).ok, false)
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.inversionista, entrada: { title: 'X', url: 'https://ejemplo.local/a' } }).ok, false)
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.visor, entrada: { title: 'X', url: 'https://ejemplo.local/a' } }).ok, false)

  // Validación estricta de URL http(s) obligatoria
  for (const malaUrl of ['', '   ', '/ruta/relativa', 'javascript:alert(1)', 'ftp://ejemplo.local/a', 'data:text/html,hi', 'https://user:pass@ejemplo.local/a', 'http://sinpunto']) {
    const r = env.post({ action: 'guardarObservatorio', codigo: env.codes.editor, entrada: { title: 'Mala URL', url: malaUrl } })
    assert.equal(r.ok, false, `Debe rechazar URL inválida: ${malaUrl}`)
  }

  // Validación de payload_json: JSON inválido, no-objeto, prototype pollution y límite 32768 bytes
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.editor, entrada: { url_canonica: 'https://ejemplo.local/j', payload_json: '{roto' } }).ok, false)
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.editor, entrada: { url_canonica: 'https://ejemplo.local/j', payload_json: '[1,2,3]' } }).ok, false)
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.editor, entrada: { url_canonica: 'https://ejemplo.local/j', payload_json: '{"__proto__":{"polluted":true},"title":"Mal"}' } }).ok, false)
  assert.equal(({}).polluted, undefined)

  // Límite exacto <= 32768 bytes vs > 32768 bytes (ASCII y multi-byte UTF-8)
  const plantilla32k = { id: 'OB-LIM', title: 'Límite', url: 'https://ejemplo.local/limite', summary: '' }
  const overhead = Buffer.byteLength(JSON.stringify(plantilla32k), 'utf8')
  const exacto32k = { ...plantilla32k, summary: 'a'.repeat(32768 - overhead) }
  assert.equal(Buffer.byteLength(JSON.stringify(exacto32k), 'utf8'), 32768)
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.editor, entrada: exacto32k }).ok, true)

  const excede32k = { ...plantilla32k, url: 'https://ejemplo.local/excede', summary: 'a'.repeat(32769 - overhead) }
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.editor, entrada: excede32k }).ok, false)
  const excedeUtf8 = { ...plantilla32k, url: 'https://ejemplo.local/utf8', summary: 'á'.repeat(17000) }
  assert.equal(env.post({ action: 'guardarObservatorio', codigo: env.codes.editor, entrada: excedeUtf8 }).ok, false)

  // Neutralización anti-fórmula (=, +, -, @, \t, \r) al inicio de campos de texto guardados
  const conFormulas = env.post({
    action: 'guardarObservatorio',
    codigo: env.codes.editor,
    entrada: {
      title: '=SUM(1,2)',
      url: 'HTTPS://Ejemplo.Local/Nota-1/?utm_source=ig&fbclid=xyz#sec',
      medium: '+cmd|calc',
      summary: '-2+3',
      account: '@medio_prueba',
      author: '\t=HYPERLINK("http://x")',
      speaker: '\r+1',
      actors: ['@actor_formula', 'Actor Normal'],
      relations: [{ actor: '=Actor', role: '-Rol' }],
    },
  })
  assert.equal(conFormulas.ok, true)
  assert.equal(conFormulas.id, 'OB-002')
  assert.equal(conFormulas.url_canonica, 'https://ejemplo.local/Nota-1')
  assert.equal(conFormulas.item.payload.title, "'=SUM(1,2)")
  assert.equal(conFormulas.item.payload.medium, "'+cmd|calc")
  assert.equal(conFormulas.item.payload.summary, "'-2+3")
  assert.equal(conFormulas.item.payload.account, "'@medio_prueba")
  assert.equal(conFormulas.item.payload.author, "'\t=HYPERLINK(\"http://x\")")
  assert.equal(conFormulas.item.payload.speaker, "'\r+1")
  assert.equal(conFormulas.item.payload.actors[0], "'@actor_formula")
  assert.equal(conFormulas.item.payload.relations[0].actor, "'=Actor")
  assert.equal(conFormulas.item.payload.relations[0].role, "'-Rol")
  assert.equal(conFormulas.item.actualizado_por, 'Editor Prueba')
  assert.ok(conFormulas.item.actualizado_en.length >= 20)

  // Verificar celda real guardada en la hoja Observatorio (sin fórmulas activas y con id/url_canonica)
  const filasSheetObs = env.context.leerHoja('Observatorio')
  const filaFormula = filasSheetObs.find((r) => r.id === 'OB-002')
  assert.ok(filaFormula)
  assert.equal(filaFormula.payload_json.includes('"=SUM(1,2)"'), false)
  assert.equal(JSON.parse(filaFormula.payload_json).title, "'=SUM(1,2)")

  // Upsert idempotente por url_canonica (desde admin) sin duplicar fila ni doble-prefijo
  const totalAntesUpsert = env.post({ action: 'listarObservatorio', codigo: env.codes.visor }).total
  const upsertAdmin = env.post({
    action: 'guardarObservatorio',
    codigo: env.codes.admin,
    entrada: {
      ...conFormulas.item.payload,
      url: 'https://ejemplo.local/Nota-1/?outputType=amp',
      summary: 'Resumen actualizado por admin',
    },
  })
  assert.equal(upsertAdmin.ok, true)
  assert.equal(upsertAdmin.creado, false)
  assert.equal(upsertAdmin.id, 'OB-002')
  assert.equal(upsertAdmin.item.payload.title, "'=SUM(1,2)")
  assert.equal(upsertAdmin.item.payload.summary, 'Resumen actualizado por admin')
  assert.equal(upsertAdmin.item.actualizado_por, 'Admin Maestra')

  const listaVisor = env.post({ action: 'listarObservatorio', codigo: env.codes.visor })
  assert.equal(listaVisor.ok, true)
  assert.equal(listaVisor.total, totalAntesUpsert)
  const itemVisor = listaVisor.items.find((x) => x.id === 'OB-002')
  assert.equal(itemVisor.payload.summary, 'Resumen actualizado por admin')

  // Upsert por id explícito cambiando URL canónica mantiene la misma fila
  const upsertPorId = env.post({
    action: 'guardarObservatorio',
    codigo: env.codes.master,
    entrada: {
      id: 'OB-002',
      title: 'Título actualizado por máster',
      url: 'https://ejemplo.local/nota-1-canonica/',
    },
  })
  assert.equal(upsertPorId.ok, true)
  assert.equal(upsertPorId.creado, false)
  assert.equal(upsertPorId.id, 'OB-002')
  assert.equal(upsertPorId.url_canonica, 'https://ejemplo.local/nota-1-canonica')
  assert.equal(env.post({ action: 'listarObservatorio', codigo: env.codes.editor }).total, totalAntesUpsert)

  // Traza registrada en Historial y oculta por completo para visor
  assert.equal(env.context.esHistorialVisibleParaVisor({ tab: 'Observatorio' }), false)
  const histAdmin = env.post({ action: 'getAll', codigo: env.codes.admin }).datos.Historial
  assert.ok(histAdmin.some((h) => h.tab === 'Observatorio' && h.llave === 'OB-002'))
  const histVisor = env.post({ action: 'getAll', codigo: env.codes.visor }).datos.Historial
  assert.equal(histVisor.some((h) => String(h.tab || '').toLowerCase() === 'observatorio'), false)
  assert.equal(JSON.stringify(histVisor).includes('Resumen actualizado por admin'), false)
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
