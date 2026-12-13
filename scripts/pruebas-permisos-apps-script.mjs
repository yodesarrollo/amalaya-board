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
      fetch: () => ({ getResponseCode: () => 403, getContentText: () => '{}' }),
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
  assert.equal(viaLiga.rol, 'admin')

  const rev = env.post({ action: 'revocarLiga', codigo: env.codes.admin, usuario_id: 'U-001' })
  assert.equal(rev.ok, true)

  const trasRevocar = env.post({ action: 'login', codigo: env.codes.adminLiga })
  assert.equal(trasRevocar.ok, false)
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

  for (const [rol, tabsEsperadas] of Object.entries(esperadoPorRol)) {
    const r = env.post({ action: 'getAll', codigo: env.codes[rol] })
    assert.equal(r.ok, true)
    assert.equal(r.rol, rol)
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

  // Contrato sinCambios con v vigente
  const sinCambios = env.post({ action: 'getAll', codigo: env.codes.editor, v: adminAll.v })
  assert.equal(sinCambios.ok, true)
  assert.equal(sinCambios.sinCambios, true)
  assert.equal('datos' in sinCambios, false)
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
