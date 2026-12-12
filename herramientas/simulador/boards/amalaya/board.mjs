// Amalaya (repo yodesarrollo/amalaya-board). El Apps Script real está en
// apps-script/Code.gs de ese repo; esto imita sus acciones con datos inventados.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { datos } from './datos.mjs'
import { renderPrueba } from '../../mosaicos.mjs'

export const base = '/amalaya-board/'

// Credenciales que acepta el servidor falso. SIMULADOR entra como admin;
// MASTER1 como master; EDITOR1 como editor; VISOR1 como visor; INVERSOR1 como inversionista.
export const CODIGO = 'SIMULADOR'
const QUIENES = {
  SIMULADOR: { id: 'U-001', rol: 'admin', nombre: 'Alejandro Puebla' },
  EDITOR1: { id: 'U-002', rol: 'editor', nombre: 'Luis Puebla' },
  INVERSOR1: { id: 'U-003', rol: 'inversionista', nombre: 'Inversionista de prueba' },
  MASTER1: { id: 'U-004', rol: 'master', nombre: 'Máster de prueba' },
  VISOR1: { id: 'U-005', rol: 'visor', nombre: 'Visor de prueba' },
}
const TABS_INVERSIONISTA = ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas']
const TABS_OPERATIVAS = ['Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos']
const PESTANAS_POR_ROL = {
  admin: ['Config', 'Usuarios', ...TABS_OPERATIVAS, 'Historial', 'Versiones'],
  master: ['Config', ...TABS_OPERATIVAS, 'Historial', 'Versiones'],
  editor: ['Config', ...TABS_OPERATIVAS, 'Historial'],
  visor: ['Config', ...TABS_OPERATIVAS, 'Historial'],
  inversionista: [...TABS_INVERSIONISTA],
}
const ESCRITURA_POR_ROL = {
  admin: ['Config', 'Usuarios', ...TABS_OPERATIVAS],
  master: [...TABS_OPERATIVAS],
  editor: [...TABS_OPERATIVAS],
  visor: [],
  inversionista: [],
}
const TABS_VALIDAS = new Set([
  'Config', 'Usuarios', ...TABS_OPERATIVAS, 'Historial', 'Versiones', 'Chinches', 'Portal_Revisiones', 'Predios',
])
const CAMPOS_SECRETOS = new Set(['codigo_acceso', 'liga_token'])

const ESQUEMA_PORTAL = JSON.parse(
  readFileSync(new URL('../../../../docs/ESQUEMA-PORTAL-CONTENIDO-V1.json', import.meta.url), 'utf8')
)
const MAX_PORTAL_BYTES = 16384
const CTRL_PROHIBIDOS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const HTML_ETIQUETA = /<\s*\/?\s*[a-z!?]/i
const PATRON_URL_PERMITIDA = new RegExp(ESQUEMA_PORTAL.politicaSeguridad.patronUrlPermitida)
const PATRON_IMAGEN_PERMITIDA = new RegExp(ESQUEMA_PORTAL.politicaSeguridad.patronImagenPermitida)
const ESQUEMAS_URL_PROHIBIDOS = ESQUEMA_PORTAL.politicaSeguridad.esquemasUrlProhibidos || []

let caidaRed = false
let escriturasPos = 0 // UX-02: cuántas veces se escribió una posición // UX-01: simula que el guardado no llega
const congeladas = [] // [{fila, foto}] — lo que el servidor real guarda en Drive/Reportes
// Graba el recorrido completo (la entrada del mapa se revisa en video).
export const video = true

// La entrada del mapa dura ~4 s; en el simulador va 4× más lenta para que
// cada etapa alcance su captura (en el video también se ve completa).
export const antes = () => { window.__amalayaEntradaX = 4 }

// Google falso: el botón del simulador entrega este id_token.
const TOKEN_GOOGLE = 'SIM-GOOGLE-ID-TOKEN-0123456789'

// Google Identity Services falso (se sirve en lugar de accounts.google.com).
export const locales = [[/accounts\.google\.com\/gsi\/client/, new URL('./gsi-falso.js', import.meta.url).pathname]]

// Un render 360 de prueba en el primer punto del recorrido.
export const PUNTO_CON_RENDER = 'G5UapkZfu_gIeRoydqjPBw'

function crearDbInicial() {
  const estado = structuredClone(datos)
  // Historial vacío al arrancar; lo llena el servidor falso como el real.
  estado.Historial = []
  estado.Versiones = []
  estado.Metas = []
  estado.Chinches = []
  estado.Objetivos = []
  estado.Portal_Revisiones = []
  estado.Archivos.push({ id: 'A-900', espacio_id: PUNTO_CON_RENDER, tipo: 'render360', nombre: 'render-prueba.png', file_id: 'SIM-RENDER', privado: 'si', fecha: '2026-09-24' })
  if (!Array.isArray(estado.Predios)) estado.Predios = []
  return estado
}

let db = crearDbInicial()
let v = 1
let portalSeq = 0

export function resetSimulador() {
  db = crearDbInicial()
  congeladas.length = 0
  caidaRed = false
  escriturasPos = 0
  v = 1
  portalSeq = 0
}

// Antifallos (espejo de vetoUsuarios en Code.gs). La maestra del simulador
// vive «fuera del Sheet», como la Propiedad CUENTAS_MAESTRAS del real.
const MAESTRAS = ['admin@ejemplo.mx']
const esMaestra = (c) => MAESTRAS.includes(String(c || '').trim().toLowerCase())
function vetoUsuarios(quien, key, patch, borrando) {
  if ('codigo_acceso' in patch || 'liga_token' in patch) return 'Los códigos y ligas solo se cambian con sus botones.'
  const fila = db.Usuarios.find((u) => u.id === key)
  if (!fila) return null
  const apaga = borrando || ('activo' in patch && String(patch.activo).toLowerCase() !== 'si')
  const degrada = borrando || ('rol' in patch && String(patch.rol).toLowerCase() !== 'admin')
  const cambiaCorreo = 'correo' in patch && String(patch.correo).trim().toLowerCase() !== String(fila.correo || '').trim().toLowerCase()
  if (esMaestra(fila.correo) && (apaga || degrada || cambiaCorreo)) return 'Es una cuenta maestra de recuperación.'
  if (fila.id === quien.id && (apaga || degrada)) return 'No puedes quitarte tu propio acceso de admin.'
  const adminActivo = (u) => u.rol === 'admin' && u.activo === 'si'
  if (adminActivo(fila) && (apaga || degrada) && !db.Usuarios.some((u) => u.id !== key && adminActivo(u))) return 'Es el último admin activo.'
  return null
}

const enmascarar = (codigo) => {
  const s = String(codigo || '')
  return s.length <= 4 ? '••••' : '••••' + s.slice(-4)
}
const redactarValorHistorial = (campo, val) => {
  if (CAMPOS_SECRETOS.has(campo)) return val ? '••••' : ''
  return String(val ?? '')
}
const redactarResumenFila = (obj) => {
  const copia = {}
  for (const [k, val] of Object.entries(obj || {})) {
    copia[k] = CAMPOS_SECRETOS.has(k) ? (val ? '••••' : '') : val
  }
  return JSON.stringify(copia)
}
const anotar = (quien, tab, llave, campo, antesVal, despuesVal) =>
  db.Historial.push({
    fecha: new Date().toISOString(),
    usuario: quien.nombre,
    tab,
    llave,
    campo,
    antes: redactarValorHistorial(campo, antesVal),
    despues: redactarValorHistorial(campo, despuesVal),
  })

const prefijo = { Espacios: 'E-', Factores: 'F-', Finanzas_Lineas: 'L-', Rutas: 'R-', Paradas: 'P-', Tareas: 'T-', Conocimientos: 'C-', Archivos: 'A-', Escenarios: 'ESC-', Usuarios: 'U-', Metas: 'M-', Objetivos: 'O-', Predios: 'PD-' }
const llave = (fila) => fila.id ?? fila.clave
function siguienteId(tab) {
  const p = prefijo[tab] || ''
  let max = 0
  for (const r of db[tab] || []) {
    const m = String(llave(r) || '').match(/(\d+)\s*$/)
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  return p + String(max + 1).padStart(3, '0')
}

function validarEscritura(quien, tab) {
  if (!tab || !TABS_VALIDAS.has(tab)) return { ok: false, error: 'Pestaña inválida.' }
  const permitidas = ESCRITURA_POR_ROL[quien.rol] || []
  if (!permitidas.includes(tab)) return { ok: false, error: `Tu rol no puede escribir en ${tab}.` }
  return null
}

function esObjetoPlano(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val)
}

function validarTextoPlano(val, maxLength, etiqueta, obligatorio) {
  if (typeof val !== 'string') return `${etiqueta} debe ser texto plano.`
  if (CTRL_PROHIBIDOS.test(val)) return `${etiqueta} contiene caracteres de control prohibidos.`
  if (HTML_ETIQUETA.test(val)) return `${etiqueta} no puede contener marcado HTML.`
  if (obligatorio && !val.trim()) return `${etiqueta} es obligatorio.`
  if (val.length > maxLength) return `${etiqueta} excede el máximo de ${maxLength} caracteres.`
  return null
}

function validarUrlPortal(val, esImagen, maxLength, etiqueta, obligatorio) {
  if (typeof val !== 'string') return `${etiqueta} debe ser una URL de texto.`
  if (CTRL_PROHIBIDOS.test(val)) return `${etiqueta} contiene caracteres de control prohibidos.`
  if (!val.trim()) {
    return obligatorio ? `${etiqueta} es obligatorio.` : null
  }
  if (val.length > maxLength) return `${etiqueta} excede el máximo de ${maxLength} caracteres.`
  if (val.includes('..')) return `${etiqueta} contiene saltos de ruta prohibidos.`
  const lower = val.trim().toLowerCase()
  if (ESQUEMAS_URL_PROHIBIDOS.some((s) => lower.startsWith(s))) {
    return `${etiqueta} usa un esquema de URL prohibido.`
  }
  const patron = esImagen ? PATRON_IMAGEN_PERMITIDA : PATRON_URL_PERMITIDA
  if (!patron.test(val)) return `${etiqueta} no coincide con la lista blanca de URLs.`
  return null
}

function sha256Hex(texto) {
  return createHash('sha256').update(String(texto), 'utf8').digest('hex')
}

function validarContenidoPortal(crudo) {
  let obj = crudo
  if (typeof obj === 'string') {
    if (Buffer.byteLength(obj, 'utf8') > MAX_PORTAL_BYTES) {
      return { ok: false, error: 'El contenido supera el límite de 16384 bytes.' }
    }
    try { obj = JSON.parse(obj) } catch { return { ok: false, error: 'El contenido JSON no es válido.' } }
  }
  if (!esObjetoPlano(obj)) return { ok: false, error: 'El contenido editorial debe ser un objeto JSON.' }

  const campos = ESQUEMA_PORTAL.campos
  for (const k of Object.keys(obj)) {
    if (!Object.hasOwn(campos, k)) return { ok: false, error: `Campo no permitido en esquema: ${k}.` }
  }

  const limpio = {}
  for (const [k, spec] of Object.entries(campos)) {
    const tiene = Object.hasOwn(obj, k) && obj[k] !== undefined && obj[k] !== null
    if (!tiene) {
      if (spec.obligatorio) return { ok: false, error: `Falta el campo obligatorio: ${k}.` }
      continue
    }
    const val = obj[k]
    if (spec.tipo === 'texto_plano') {
      const err = validarTextoPlano(val, spec.maxLength, k, spec.obligatorio)
      if (err) return { ok: false, error: err }
      limpio[k] = val
    } else if (spec.tipo === 'imagen_url_permitida') {
      const err = validarUrlPortal(val, true, spec.maxLength, k, spec.obligatorio)
      if (err) return { ok: false, error: err }
      limpio[k] = val
    } else if (spec.tipo === 'lista_tarjetas_destacadas' || spec.tipo === 'lista_enlaces_destacados') {
      if (!Array.isArray(val)) return { ok: false, error: `${k} debe ser una lista.` }
      if (val.length > spec.maxItems) return { ok: false, error: `${k} excede el máximo de ${spec.maxItems} elementos.` }
      const listaLimpia = []
      for (let i = 0; i < val.length; i++) {
        const item = val[i]
        if (!esObjetoPlano(item)) return { ok: false, error: `${k}[${i}] debe ser un objeto.` }
        for (const sk of Object.keys(item)) {
          if (!Object.hasOwn(spec.subcampos, sk)) return { ok: false, error: `${k}[${i}] contiene subcampo no permitido: ${sk}.` }
        }
        const itemLimpio = {}
        for (const [sk, subSpec] of Object.entries(spec.subcampos)) {
          const tieneSub = Object.hasOwn(item, sk) && item[sk] !== undefined && item[sk] !== null
          if (!tieneSub) {
            if (subSpec.obligatorio) return { ok: false, error: `Falta ${k}[${i}].${sk}.` }
            continue
          }
          const subVal = item[sk]
          const err = subSpec.tipo === 'url_permitida'
            ? validarUrlPortal(subVal, false, subSpec.maxLength, `${k}[${i}].${sk}`, subSpec.obligatorio)
            : validarTextoPlano(subVal, subSpec.maxLength, `${k}[${i}].${sk}`, subSpec.obligatorio)
          if (err) return { ok: false, error: err }
          itemLimpio[sk] = subVal
        }
        listaLimpia.push(itemLimpio)
      }
      if (JSON.stringify(listaLimpia).length > spec.maxLength) {
        return { ok: false, error: `${k} excede la longitud serializada máxima de ${spec.maxLength}.` }
      }
      limpio[k] = listaLimpia
    } else if (spec.tipo === 'lista_textos_planos') {
      if (!Array.isArray(val)) return { ok: false, error: `${k} debe ser una lista de textos.` }
      if (val.length > spec.maxItems) return { ok: false, error: `${k} excede el máximo de ${spec.maxItems} elementos.` }
      const listaLimpia = []
      for (let i = 0; i < val.length; i++) {
        const err = validarTextoPlano(val[i], spec.itemMaxLength, `${k}[${i}]`, true)
        if (err) return { ok: false, error: err }
        listaLimpia.push(val[i])
      }
      if (JSON.stringify(listaLimpia).length > spec.maxLength) {
        return { ok: false, error: `${k} excede la longitud serializada máxima de ${spec.maxLength}.` }
      }
      limpio[k] = listaLimpia
    } else {
      return { ok: false, error: `Tipo de campo no soportado en esquema: ${spec.tipo}.` }
    }
  }

  const json = JSON.stringify(limpio)
  if (Buffer.byteLength(json, 'utf8') > MAX_PORTAL_BYTES) {
    return { ok: false, error: 'El contenido supera el límite de 16384 bytes.' }
  }
  return { ok: true, contenido: limpio, json, sha256: sha256Hex(json) }
}

function accPortalContenidoPublico() {
  const publicables = db.Portal_Revisiones.filter((r) => r.estado === 'publicada' || r.estado === 'restaurada')
  if (!publicables.length) return { ok: true, publicado: false, contenido: null }
  const activa = publicables.reduce((best, r) => (Number(r.version_seq) > Number(best.version_seq) ? r : best))
  if (sha256Hex(activa.contenido_json) !== activa.contenido_sha256) {
    return { ok: true, publicado: false, contenido: null }
  }
  const validacion = validarContenidoPortal(activa.contenido_json)
  if (!validacion.ok) return { ok: true, publicado: false, contenido: null }
  return {
    ok: true,
    publicado: true,
    schemaVersion: ESQUEMA_PORTAL.schemaVersion,
    revision_id: activa.id,
    version_seq: Number(activa.version_seq),
    publicado_en: activa.publicado_en,
    contenido_sha256: activa.contenido_sha256,
    contenido: validacion.contenido,
  }
}

export function servidor(accion, b = {}) {
  const body = b && typeof b === 'object' ? b : {}
  if (accion === 'ping') return { ok: true, servicio: 'amalaya-board (simulado)', google_client_id: 'simulador.apps.googleusercontent.com' }
  if (accion === 'google') {
    return body.id_token === TOKEN_GOOGLE
      ? { ok: true, codigo: CODIGO, rol: 'admin', nombre: 'Alejandro Puebla' }
      : { ok: false, error: 'Tu cuenta de Google no tiene acceso a Amalaya. Pídeselo a Alejandro.' }
  }
  if (accion === 'peticiones') return { ok: true, rutas: db.Rutas, paradas: db.Paradas }
  if (accion === 'ligaPorCorreo') return { ok: true, mensaje: '(simulado) Si tu correo está registrado, tu liga va en camino.' }
  if (accion === 'portalContenidoPublico') return accPortalContenidoPublico()

  const codigo = String(body.codigo || '').trim()
  const quien = codigo && Object.hasOwn(QUIENES, codigo) ? QUIENES[codigo] : null
  if (!quien) return { ok: false, error: 'El código no es válido. Revísalo o pide uno nuevo.' }

  switch (accion) {
    case 'login': return { ok: true, ...quien }
    case 'getAll': {
      if (body.v !== undefined && body.v !== null && String(body.v) === String(v)) {
        return { ok: true, sinCambios: true, v }
      }
      if (quien.rol === 'inversionista') {
        const ultima = congeladas[congeladas.length - 1]
        if (ultima) return { ok: true, v, datos: structuredClone(ultima.foto), rol: quien.rol, congelada: { id: ultima.fila.id, fecha: ultima.fila.fecha, nombre: ultima.fila.nombre, cifras: ultima.cifras } }
        return { ok: true, v, datos: structuredClone(Object.fromEntries(TABS_INVERSIONISTA.map((t) => [t, db[t]]))), rol: quien.rol }
      }
      const pestanas = PESTANAS_POR_ROL[quien.rol] || []
      const salida = {}
      for (const tab of pestanas) {
        if (tab === 'Usuarios') {
          salida.Usuarios = db.Usuarios.map((u) => {
            const { codigo_acceso, liga_token, ...limpio } = u
            return {
              ...limpio,
              codigo_enmascarado: limpio.codigo_enmascarado || enmascarar(codigo_acceso),
              tiene_liga: limpio.tiene_liga || (String(liga_token || '').length >= 4 ? 'si' : 'no'),
              maestra: esMaestra(u.correo) ? 'si' : 'no',
              yo: u.id === quien.id ? 'si' : 'no',
            }
          })
        } else if (tab === 'Historial') {
          const hist = db.Historial
          salida.Historial = structuredClone(hist.length > 300 ? hist.slice(hist.length - 300) : hist)
        } else {
          salida[tab] = structuredClone(db[tab] || [])
        }
      }
      return { ok: true, v, datos: salida, rol: quien.rol }
    }
    case 'chinche': {
      if (!['admin', 'master', 'editor', 'visor'].includes(quien.rol)) {
        return { ok: false, error: 'Tu rol no clava chinches.' }
      }
      const c = body.chinche || {}
      const id = String(c.id || '').slice(0, 60)
      if (!id || !String(c.texto || '').trim()) return { ok: false, error: 'La chinche llegó vacía.' }
      if (db.Chinches.some((x) => x.id === id)) return { ok: true, id, repetida: true }
      db.Chinches.push({ ...c, id, quien: quien.nombre, estado: 'nueva' })
      return { ok: true, id }
    }
    case 'congelarReporte': {
      if (!['admin', 'master'].includes(quien.rol)) return { ok: false, error: 'Solo admin o máster pueden congelar el reporte.' }
      const foto = structuredClone(Object.fromEntries(TABS_INVERSIONISTA.map((t) => [t, db[t]])))
      const fila = { id: 'V-' + String(db.Versiones.length + 1).padStart(3, '0'), fecha: new Date().toISOString(), usuario: quien.nombre, nombre: 'amalaya-reporte-simulado.json', file_id: 'SIM-V' + (db.Versiones.length + 1), notas: '' }
      db.Versiones.push(fila); congeladas.push({ fila, foto, cifras: body.cifras || null })
      return { ok: true, fila, v: ++v }
    }
    case 'verVersion': {
      if (!['admin', 'master'].includes(quien.rol)) return { ok: false, error: 'Tu rol no puede abrir versiones.' }
      const c = congeladas.find((x) => x.fila.id === body.id)
      return c ? { ok: true, datos: structuredClone(c.foto), version: { id: c.fila.id, fecha: c.fila.fecha, nombre: c.fila.nombre, cifras: c.cifras } } : { ok: false, error: 'No se encontró esa versión.' }
    }
    case 'guardar': {
      if (caidaRed) return { ok: false, error: 'Sin conexión (simulada).' }
      const permiso = validarEscritura(quien, body.tab)
      if (permiso) return permiso
      if (!body.key) return { ok: false, error: 'Falta la llave de la fila.' }
      if (!esObjetoPlano(body.patch)) return { ok: false, error: 'El parche no tiene el formato esperado.' }
      if (body.tab === 'Espacios' && 'pos_x' in body.patch) escriturasPos++
      if (body.tab === 'Usuarios') { const veto = vetoUsuarios(quien, body.key, body.patch, false); if (veto) return { ok: false, error: veto } }
      const fila = db[body.tab]?.find((x) => llave(x) === body.key)
      if (!fila) return { ok: false, error: 'No se encontró la fila.' }
      if (body.esperado) { const d = Object.keys(body.esperado).filter((k) => String(fila[k]) !== String(body.esperado[k])); if (d.length) return { ok: false, conflicto: true, error: 'Alguien más cambió ' + d.join(', ') + ' después de ti; no se deshizo para no pisar su cambio.' } }
      const campoLlave = body.tab === 'Config' ? 'clave' : 'id'
      for (const [k, val] of Object.entries(body.patch)) {
        if (k === campoLlave) continue
        if (String(fila[k] ?? '') !== String(val ?? '')) anotar(quien, body.tab, body.key, k, fila[k], val)
        fila[k] = val
      }
      return { ok: true, key: body.key, v: ++v }
    }
    case 'crear': {
      const permiso = validarEscritura(quien, body.tab)
      if (permiso) return permiso
      const filaIn = esObjetoPlano(body.fila) ? body.fila : {}
      const campoLlave = body.tab === 'Config' ? 'clave' : 'id'
      const key = String(filaIn[campoLlave] || '').trim() || (body.tab === 'Config' ? '' : siguienteId(body.tab))
      if (!key) return { ok: false, error: 'Falta la llave de la fila.' }
      if (db[body.tab].some((x) => llave(x) === key)) return { ok: false, error: `Ya existe una fila con la llave «${key}».` }
      const fila = { ...filaIn, [campoLlave]: key }
      db[body.tab].push(fila)
      anotar(quien, body.tab, key, '(fila nueva)', '', redactarResumenFila(fila))
      return { ok: true, fila: structuredClone(fila), v: ++v }
    }
    case 'borrar': {
      const permiso = validarEscritura(quien, body.tab)
      if (permiso) return permiso
      if (!body.key) return { ok: false, error: 'Falta la llave de la fila.' }
      if (body.tab === 'Usuarios') { const veto = vetoUsuarios(quien, body.key, {}, true); if (veto) return { ok: false, error: veto } }
      const previa = db[body.tab].find((x) => llave(x) === body.key)
      if (!previa) return { ok: false, error: 'No se encontró la fila.' }
      db[body.tab] = db[body.tab].filter((x) => llave(x) !== body.key)
      anotar(quien, body.tab, body.key, '(fila borrada)', redactarResumenFila(previa), '')
      return { ok: true, v: ++v }
    }
    case 'nuevoCodigo':
      if (quien.rol !== 'admin') return { ok: false, error: 'Solo un admin puede generar códigos.' }
      return { ok: true, codigo: 'SIM-NUEVO1', v: ++v }
    case 'generarLiga':
      if (quien.rol !== 'admin') return { ok: false, error: 'Solo un admin puede generar ligas.' }
      return { ok: true, liga: 'https://yodesarrollo.github.io/amalaya-board/?t=SIMULADOR', v: ++v }
    case 'revocarLiga':
      if (quien.rol !== 'admin') return { ok: false, error: 'Solo un admin puede revocar ligas.' }
      return { ok: true, v }
    case 'respaldoAhora':
      if (quien.rol !== 'admin') return { ok: false, error: 'Solo un admin puede generar respaldos.' }
      return { ok: true, respaldo: 'amalaya-respaldo-simulado.json', v }
    case 'instalarRespaldo':
      if (quien.rol !== 'admin') return { ok: false, error: 'Solo un admin puede activar el respaldo.' }
      return { ok: true, v }
    case 'verArchivo': {
      const fileId = String(body.file_id || '').trim()
      const reg = db.Archivos.find((a) => String(a.file_id) === fileId)
      if (!reg) return { ok: false, error: '(simulado) Ese archivo de Drive no existe en el simulador.' }
      const permitidos = String(reg.tipo) === 'render360' ? ['admin', 'master', 'editor', 'visor'] : ['admin', 'master', 'editor']
      if (!permitidos.includes(quien.rol)) return { ok: false, error: 'Tu rol no puede abrir documentos.' }
      if (fileId === 'SIM-RENDER') return { ok: true, nombre: 'render-prueba.png', mime: 'image/png', base64: renderPrueba().toString('base64') }
      return { ok: false, error: '(simulado) Ese archivo de Drive no existe en el simulador.' }
    }
    case 'subirArchivo':
      if (!['admin', 'master', 'editor'].includes(quien.rol)) return { ok: false, error: 'Tu rol no puede subir archivos.' }
      return { ok: false, error: '(simulado) Los archivos de Drive no existen en el simulador.' }
    case 'portalListarRevisiones': {
      if (!['editor', 'master', 'admin'].includes(quien.rol)) {
        return { ok: false, error: 'Tu rol no puede consultar revisiones del portal.' }
      }
      const ordenadas = [...db.Portal_Revisiones].sort((a, b) => Number(b.version_seq) - Number(a.version_seq))
      return { ok: true, revisiones: structuredClone(ordenadas) }
    }
    case 'portalGuardarBorrador': {
      if (!['editor', 'master', 'admin'].includes(quien.rol)) {
        return { ok: false, error: 'Tu rol no puede guardar borradores del portal.' }
      }
      const crudo = body.contenido !== undefined ? body.contenido : body.contenido_json
      const val = validarContenidoPortal(crudo)
      if (!val.ok) return { ok: false, error: val.error }
      const revId = String(body.id || body.revision_id || '').trim()
      const ahora = new Date().toISOString()
      if (!revId) {
        const seq = db.Portal_Revisiones.reduce((m, r) => Math.max(m, Number(r.version_seq) || 0), 0) + 1
        const nueva = {
          id: 'PR-' + String(++portalSeq).padStart(3, '0'),
          version_seq: seq,
          estado: 'borrador',
          contenido_json: val.json,
          contenido_sha256: val.sha256,
          autor_id: quien.id,
          autor_nombre: quien.nombre,
          creado_en: ahora,
          revisor_id: '',
          revisor_nombre: '',
          revisado_en: '',
          motivo_revision: '',
          publicado_en: '',
          restaurada_de_id: '',
        }
        db.Portal_Revisiones.push(nueva)
        return { ok: true, revision: structuredClone(nueva), id: nueva.id, version_seq: nueva.version_seq, estado: nueva.estado, contenido_sha256: nueva.contenido_sha256, v: ++v }
      }
      const fila = db.Portal_Revisiones.find((r) => r.id === revId)
      if (!fila) return { ok: false, error: 'No se encontró la revisión.' }
      if (fila.estado === 'publicada' || fila.estado === 'restaurada') {
        return { ok: false, error: 'Las revisiones publicadas o restauradas son inmutables.' }
      }
      fila.estado = 'borrador'
      fila.contenido_json = val.json
      fila.contenido_sha256 = val.sha256
      fila.autor_id = quien.id
      fila.autor_nombre = quien.nombre
      fila.creado_en = ahora
      fila.revisor_id = ''
      fila.revisor_nombre = ''
      fila.revisado_en = ''
      fila.motivo_revision = ''
      fila.publicado_en = ''
      return { ok: true, revision: structuredClone(fila), id: fila.id, version_seq: fila.version_seq, estado: fila.estado, contenido_sha256: fila.contenido_sha256, v: ++v }
    }
    case 'portalEnviarRevision': {
      if (!['editor', 'master', 'admin'].includes(quien.rol)) {
        return { ok: false, error: 'Tu rol no puede enviar revisiones del portal.' }
      }
      const revId = String(body.id || body.revision_id || '').trim()
      const fila = db.Portal_Revisiones.find((r) => r.id === revId)
      if (!fila) return { ok: false, error: 'No se encontró la revisión.' }
      if (fila.estado !== 'borrador') return { ok: false, error: 'Solo se puede enviar a revisión un borrador.' }
      const shaEnviado = String(body.contenido_sha256 || '').trim()
      if (!shaEnviado || shaEnviado !== fila.contenido_sha256) {
        return { ok: false, error: 'El resumen SHA-256 no coincide con el borrador almacenado.' }
      }
      const val = validarContenidoPortal(fila.contenido_json)
      if (!val.ok || val.sha256 !== fila.contenido_sha256) {
        return { ok: false, error: 'El borrador almacenado no cumple el esquema vigente.' }
      }
      fila.estado = 'en_revision'
      return { ok: true, revision: structuredClone(fila), id: fila.id, estado: fila.estado, contenido_sha256: fila.contenido_sha256, v: ++v }
    }
    case 'portalAprobar': {
      if (!['master', 'admin'].includes(quien.rol)) {
        return { ok: false, error: 'Solo máster o admin pueden aprobar revisiones.' }
      }
      const revId = String(body.id || body.revision_id || '').trim()
      const fila = db.Portal_Revisiones.find((r) => r.id === revId)
      if (!fila) return { ok: false, error: 'No se encontró la revisión.' }
      if (fila.estado !== 'en_revision') return { ok: false, error: 'La revisión debe estar en estado en_revision.' }
      if (String(quien.id) === String(fila.autor_id)) {
        return { ok: false, error: 'Quien redactó la revisión no puede aprobarla.' }
      }
      const shaEnviado = String(body.contenido_sha256 || '').trim()
      if (!shaEnviado || shaEnviado !== fila.contenido_sha256) {
        return { ok: false, error: 'El resumen SHA-256 no coincide con la revisión vigente.' }
      }
      const val = validarContenidoPortal(fila.contenido_json)
      if (!val.ok || val.sha256 !== fila.contenido_sha256) {
        return { ok: false, error: 'La revisión no cumple el esquema vigente.' }
      }
      fila.estado = 'aprobada'
      fila.revisor_id = quien.id
      fila.revisor_nombre = quien.nombre
      fila.revisado_en = new Date().toISOString()
      fila.motivo_revision = ''
      return { ok: true, revision: structuredClone(fila), id: fila.id, estado: fila.estado, contenido_sha256: fila.contenido_sha256, v: ++v }
    }
    case 'portalRechazar': {
      if (!['master', 'admin'].includes(quien.rol)) {
        return { ok: false, error: 'Solo máster o admin pueden rechazar revisiones.' }
      }
      const revId = String(body.id || body.revision_id || '').trim()
      const fila = db.Portal_Revisiones.find((r) => r.id === revId)
      if (!fila) return { ok: false, error: 'No se encontró la revisión.' }
      if (fila.estado !== 'en_revision') return { ok: false, error: 'La revisión debe estar en estado en_revision.' }
      if (String(quien.id) === String(fila.autor_id)) {
        return { ok: false, error: 'Quien redactó la revisión no puede rechazarla.' }
      }
      if (body.contenido_sha256 !== undefined && String(body.contenido_sha256).trim() !== fila.contenido_sha256) {
        return { ok: false, error: 'El resumen SHA-256 no coincide con la revisión vigente.' }
      }
      const motivo = String(body.motivo_revision ?? body.motivo ?? '').trim()
      if (motivo.length < 5) return { ok: false, error: 'El motivo de rechazo debe tener al menos 5 caracteres.' }
      const errMotivo = validarTextoPlano(motivo, 300, 'motivo_revision', true)
      if (errMotivo) return { ok: false, error: errMotivo }
      fila.estado = 'rechazada'
      fila.revisor_id = quien.id
      fila.revisor_nombre = quien.nombre
      fila.revisado_en = new Date().toISOString()
      fila.motivo_revision = motivo
      return { ok: true, revision: structuredClone(fila), id: fila.id, estado: fila.estado, v: ++v }
    }
    case 'portalPublicar': {
      if (!['master', 'admin'].includes(quien.rol)) {
        return { ok: false, error: 'Solo máster o admin pueden publicar revisiones.' }
      }
      const revId = String(body.id || body.revision_id || '').trim()
      const fila = db.Portal_Revisiones.find((r) => r.id === revId)
      if (!fila) return { ok: false, error: 'No se encontró la revisión.' }
      if (fila.estado !== 'aprobada') return { ok: false, error: 'Solo se puede publicar una revisión aprobada.' }
      const shaEnviado = String(body.contenido_sha256 || '').trim()
      if (!shaEnviado || shaEnviado !== fila.contenido_sha256) {
        return { ok: false, error: 'El resumen SHA-256 no coincide con la revisión aprobada.' }
      }
      const val = validarContenidoPortal(fila.contenido_json)
      if (!val.ok || val.sha256 !== fila.contenido_sha256) {
        return { ok: false, error: 'La revisión no cumple el esquema vigente.' }
      }
      fila.estado = 'publicada'
      fila.publicado_en = new Date().toISOString()
      anotar(quien, 'Portal_Revisiones', fila.id, 'estado', 'aprobada', 'publicada')
      return { ok: true, revision: structuredClone(fila), id: fila.id, estado: fila.estado, contenido_sha256: fila.contenido_sha256, v: ++v }
    }
    case 'portalRestaurar': {
      if (!['master', 'admin'].includes(quien.rol)) {
        return { ok: false, error: 'Solo máster o admin pueden restaurar revisiones.' }
      }
      const revId = String(body.id || body.revision_id || body.restaurada_de_id || '').trim()
      const origen = db.Portal_Revisiones.find((r) => r.id === revId)
      if (!origen) return { ok: false, error: 'No se encontró la revisión origen.' }
      if (origen.estado !== 'publicada' && origen.estado !== 'restaurada') {
        return { ok: false, error: 'Solo se puede restaurar una revisión publicada o restaurada.' }
      }
      if (body.contenido_sha256 !== undefined && String(body.contenido_sha256).trim() !== origen.contenido_sha256) {
        return { ok: false, error: 'El resumen SHA-256 no coincide con la revisión origen.' }
      }
      const val = validarContenidoPortal(origen.contenido_json)
      if (!val.ok || val.sha256 !== origen.contenido_sha256) {
        return { ok: false, error: 'La revisión origen tiene contenido o SHA-256 inválido.' }
      }
      const ahora = new Date().toISOString()
      const seq = db.Portal_Revisiones.reduce((m, r) => Math.max(m, Number(r.version_seq) || 0), 0) + 1
      const nueva = {
        id: 'PR-' + String(++portalSeq).padStart(3, '0'),
        version_seq: seq,
        estado: 'restaurada',
        contenido_json: origen.contenido_json,
        contenido_sha256: origen.contenido_sha256,
        autor_id: origen.autor_id || quien.id,
        autor_nombre: origen.autor_nombre || quien.nombre,
        creado_en: ahora,
        revisor_id: quien.id,
        revisor_nombre: quien.nombre,
        revisado_en: ahora,
        motivo_revision: '',
        publicado_en: ahora,
        restaurada_de_id: origen.id,
      }
      db.Portal_Revisiones.push(nueva)
      anotar(quien, 'Portal_Revisiones', nueva.id, '(fila restaurada)', origen.id, nueva.id)
      return { ok: true, revision: structuredClone(nueva), id: nueva.id, version_seq: nueva.version_seq, estado: nueva.estado, restaurada_de_id: origen.id, contenido_sha256: nueva.contenido_sha256, v: ++v }
    }
    case 'listarPredios': {
      if (!['admin', 'master'].includes(quien.rol)) {
        return { ok: false, error: 'Permiso denegado: solo Administración o Máster pueden ver Predios.' }
      }
      return { ok: true, filas: structuredClone(db.Predios || []), v }
    }
    case 'guardarPredio': {
      if (!['admin', 'master'].includes(quien.rol)) {
        return { ok: false, error: 'Permiso denegado: solo Administración o Máster pueden guardar Predios.' }
      }
      const crudo = body.predio !== undefined ? body.predio : (body.fila !== undefined ? body.fila : body)
      if (!esObjetoPlano(crudo) || Object.getOwnPropertyNames(crudo).some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) {
        return { ok: false, error: 'El predio debe enviarse como un objeto válido.' }
      }
      const ESTATUS_OK = ['sin_contacto', 'negociando', 'carta_intencion', 'aportado_pac', 'descartado']
      const idObjetivo = crudo.id !== undefined && crudo.id !== null ? String(crudo.id).trim() : ''

      let cuadraVal
      if (Object.hasOwn(crudo, 'cuadra_id') && crudo.cuadra_id !== undefined) {
        if (crudo.cuadra_id === null || crudo.cuadra_id === '') cuadraVal = ''
        else if (typeof crudo.cuadra_id !== 'string' && typeof crudo.cuadra_id !== 'number') return { ok: false, error: 'La cuadra debe ser texto C01..C33 o vacía.' }
        else {
          const s = String(crudo.cuadra_id).trim()
          if (!s) cuadraVal = ''
          else {
            const m = /^c(0[1-9]|[12][0-9]|3[0-3])$/i.exec(s)
            if (!m) return { ok: false, error: 'La cuadra debe estar entre C01 y C33 (o vacía).' }
            cuadraVal = 'C' + m[1]
          }
        }
      }

      let estatusVal
      if (Object.hasOwn(crudo, 'estatus_negociacion') && crudo.estatus_negociacion !== undefined) {
        if (crudo.estatus_negociacion === null || crudo.estatus_negociacion === '') estatusVal = 'sin_contacto'
        else if (typeof crudo.estatus_negociacion !== 'string') return { ok: false, error: 'El estatus de negociación debe ser texto.' }
        else {
          const s = crudo.estatus_negociacion.trim().toLowerCase()
          if (!s) estatusVal = 'sin_contacto'
          else if (!ESTATUS_OK.includes(s)) return { ok: false, error: 'Estatus de negociación inválido.' }
          else estatusVal = s
        }
      }

      const numVals = {}
      for (const k of ['m2_terreno', 'precio_pedido', 'valor_banqueta_m2', 'valor_residual_max']) {
        if (!Object.hasOwn(crudo, k) || crudo[k] === undefined) continue
        const raw = crudo[k]
        if (raw === null || raw === '') { numVals[k] = ''; continue }
        if (typeof raw !== 'number' && typeof raw !== 'string') return { ok: false, error: `El campo ${k} debe ser numérico.` }
        const s = String(raw).trim()
        if (!s) { numVals[k] = ''; continue }
        const n = Number(s)
        if (!Number.isFinite(n) || n < 0) return { ok: false, error: `El campo ${k} debe ser un número mayor o igual a 0.` }
        numVals[k] = String(n)
      }

      const limitesTexto = { edificio_id: 60, alias: 160, frente_calle: 200, contacto_ref: 200, esquema_propuesto: 120, notas: 2000 }
      const txtVals = {}
      for (const [k, maxLen] of Object.entries(limitesTexto)) {
        if (!Object.hasOwn(crudo, k) || crudo[k] === undefined) continue
        const raw = crudo[k]
        if (raw === null) { txtVals[k] = ''; continue }
        if (typeof raw !== 'string' && typeof raw !== 'number') return { ok: false, error: `El campo ${k} debe ser texto.` }
        const str = String(raw)
        if (CTRL_PROHIBIDOS.test(str)) return { ok: false, error: `El campo ${k} contiene caracteres de control no permitidos.` }
        const s = str.trim()
        if (s.length > maxLen) return { ok: false, error: `El campo ${k} excede ${maxLen} caracteres.` }
        txtVals[k] = s
      }

      let existente = null
      if (idObjetivo) {
        existente = db.Predios.find((p) => p.id === idObjetivo)
        if (!existente) return { ok: false, error: `No se encontró el predio «${idObjetivo}».` }
      }
      const ahora = new Date().toISOString()
      const nuevo = {
        id: existente ? existente.id : siguienteId('Predios'),
        cuadra_id: cuadraVal !== undefined ? cuadraVal : (existente?.cuadra_id || ''),
        edificio_id: txtVals.edificio_id !== undefined ? txtVals.edificio_id : (existente?.edificio_id || ''),
        alias: txtVals.alias !== undefined ? txtVals.alias : (existente?.alias || ''),
        frente_calle: txtVals.frente_calle !== undefined ? txtVals.frente_calle : (existente?.frente_calle || ''),
        m2_terreno: numVals.m2_terreno !== undefined ? numVals.m2_terreno : (existente?.m2_terreno || ''),
        contacto_ref: txtVals.contacto_ref !== undefined ? txtVals.contacto_ref : (existente?.contacto_ref || ''),
        estatus_negociacion: estatusVal !== undefined ? estatusVal : (existente?.estatus_negociacion || 'sin_contacto'),
        precio_pedido: numVals.precio_pedido !== undefined ? numVals.precio_pedido : (existente?.precio_pedido || ''),
        valor_banqueta_m2: numVals.valor_banqueta_m2 !== undefined ? numVals.valor_banqueta_m2 : (existente?.valor_banqueta_m2 || ''),
        valor_residual_max: numVals.valor_residual_max !== undefined ? numVals.valor_residual_max : (existente?.valor_residual_max || ''),
        esquema_propuesto: txtVals.esquema_propuesto !== undefined ? txtVals.esquema_propuesto : (existente?.esquema_propuesto || ''),
        notas: txtVals.notas !== undefined ? txtVals.notas : (existente?.notas || ''),
        actualizado_por: quien.nombre || quien.id,
        actualizado_en: ahora,
      }
      if (existente) {
        Object.assign(existente, nuevo)
      } else {
        db.Predios.push(nuevo)
      }
      return { ok: true, predio: structuredClone(nuevo), fila: structuredClone(nuevo), v: ++v }
    }
    case 'eliminarPredio': {
      if (!['admin', 'master'].includes(quien.rol)) {
        return { ok: false, error: 'Permiso denegado: solo Administración o Máster pueden eliminar Predios.' }
      }
      const id = String(body.id || body.key || '').trim()
      if (!id) return { ok: false, error: 'Falta el identificador del predio.' }
      const existe = db.Predios.some((p) => p.id === id)
      if (!existe) return { ok: false, error: `No se encontró el predio «${id}».` }
      db.Predios = db.Predios.filter((p) => p.id !== id)
      return { ok: true, id, v: ++v }
    }
    default: return { ok: false, error: 'Acción no reconocida: ' + accion }
  }
}

// RAPIDO=1: solo entra y fotografía el mapa (para iterar el diseño en segundos).
export async function rapido({ pagina, foto, clic, base }) {
  await pagina.goto(base); await pagina.waitForTimeout(1200); await clic('#gsi-falso')
  await pagina.waitForSelector('[data-entrada="4"]', { timeout: 20000 }).catch(() => {})
  await foto('r1-mapa', 5000)
  await clic('.globo-guia button:has-text("Saltar")'); await foto('r2-sin-guia', 800)
  await clic('button:has-text("Planta")'); await foto('r3-planta', 2500)
  await clic('button:has-text("Maqueta")'); await pagina.waitForTimeout(2500)
  await pagina.evaluate(() => { const m = window.__amalayaMapa; m.jumpTo({ center: [-110.9547, 29.0759], zoom: 18.3, pitch: 60, bearing: -25 }) })
  await foto('r4-cerca', 3000)
}

export async function guion({ pagina, foto, clic, base }) {
  const salir = async () => { await clic('button[title="Salir"]'); await pagina.waitForTimeout(600) }

  // Portada: Google, liga por correo y «tengo un código»
  await pagina.goto(base); await foto('01-portada')
  await clic('text=Peticiones a la ciudad'); await foto('02-peticiones-publicas')
  // Fase 6 · detalle de una petición (texto, estado, foto de hoy / visión)
  await clic('button:has-text("Arbolado")'); await foto('02b-detalle-peticion', 800)
  const grupos = await pagina.locator('section[aria-label]').count()
  console.log(`${grupos === db.Rutas.length ? '✓' : '✗'} peticiones agrupadas por ruta: ${grupos} grupo(s)`)

  // 1 · Entrar con Google (falso)
  await pagina.goto(base); await pagina.waitForTimeout(1500)
  await clic('#gsi-falso')
  // La entrada del mapa por capas: una captura por etapa
  for (const [n, archivo] of [[0, '03-entrada-0-satelite'], [1, '03-entrada-1-lamina'], [2, '03-entrada-2-rutas'], [3, '03-entrada-3-puntos'], [4, '03-entrada-4-vuelo']]) {
    await pagina.waitForSelector(`[data-entrada="${n}"]`, { timeout: 15000 }).catch(() => {})
    await foto(archivo, n === 2 ? 2400 : n === 4 ? 4000 : 800)
  }
  await foto('03-mapa', 2000)
  // Cada pin debe mostrar las rayitas de SU estado_desarrollo
  const niveles = await pagina.$$eval('.pin3d', (els) => els.map((el) => [el.querySelector('.pin3d-nombre')?.textContent, Number(el.querySelector('.avance5')?.dataset.nivel)]))
  const esperado = Object.fromEntries(db.Espacios.map((e) => [e.nombre, ['idea', 'negociacion', 'proyecto', 'obra', 'operando'].indexOf(String(e.estado_desarrollo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()) + 1]))
  for (const [nombre, n] of niveles) {
    console.log(`${n === esperado[nombre] ? '✓' : '✗ NO COINCIDE'} avance ${nombre}: ${n} de 5 (Sheet: ${esperado[nombre]})`)
  }
  // Guía de primera vez (3 globos) y el indicador de avance
  for (const g of ['03g-guia-1', '03g-guia-2', '03g-guia-3']) {
    await foto(g, 300); await clic('.globo-guia button.ctrl-mapa')
  }
  // Chinche #17: leyenda con los tipos presentes, su cuenta, y clicable
  const ley = await pagina.$$eval('.cartela-ley .ley-tipo', (bs) => bs.map((b) => b.textContent.trim()))
  console.log(`${ley.some((t) => /Foro\s*1/.test(t)) && ley.some((t) => /Estacionamiento\s*2/.test(t)) ? '✓' : '✗'} leyenda con cuenta por tipo: ${ley.join(' · ')}`)
  const antesPins = await pagina.locator('.pin3d:visible').count()
  await clic('.cartela-ley .ley-tipo:has-text("Estacionamiento")'); await pagina.waitForTimeout(500)
  const despuesPins = await pagina.locator('.pin3d:visible').count()
  console.log(`${despuesPins === antesPins - 2 ? '✓' : '✗'} apagar «Estacionamiento» oculta sus 2 espacios (${antesPins} → ${despuesPins})`)
  await foto('03k-leyenda-apagada', 300)
  await clic('.cartela-ley .ley-tipo:has-text("Estacionamiento")'); await pagina.waitForTimeout(300)
  // UX-02: mover es previsualización — Cancelar = 0 escrituras, Aplicar confirma
  {
    const posDe = () => { const e = db.Espacios[1]; return `${e.pos_x},${e.pos_y}` } // E-002: fuera de la lámina, se mueve a mano
    const antesPos = posDe(); escriturasPos = 0
    await clic('button:has-text("Mover espacios")'); await pagina.waitForTimeout(600)
    const arrastrar = async () => {
      const pin = pagina.locator('.pin3d.pin3d-editable').first(); const bx = await pin.boundingBox()
      await pagina.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pagina.mouse.down()
      await pagina.mouse.move(bx.x + bx.width / 2 + 40, bx.y + bx.height / 2 + 30, { steps: 8 }); await pagina.mouse.up()
      await pagina.waitForTimeout(1800)
    }
    await arrastrar()
    const aplicarTxt = (await pagina.locator('button:has-text("Aplicar")').textContent()) || ''
    await foto('03p-ux02-previa', 200)
    await clic('button:has-text("Cancelar")'); await pagina.waitForTimeout(1800)
    console.log(`${escriturasPos === 0 && posDe() === antesPos && /\(1\)/.test(aplicarTxt) ? '✓' : '✗'} UX-02 cancelar: «${aplicarTxt.trim()}» y luego Cancelar → ${escriturasPos} escrituras, posición ${posDe()}`)
    await clic('button:has-text("Mover espacios")'); await pagina.waitForTimeout(600)
    await arrastrar()
    await clic('button:has-text("Aplicar")'); await pagina.waitForTimeout(2200)
    console.log(`${escriturasPos === 1 && posDe() !== antesPos ? '✓' : '✗'} UX-02 aplicar: ${escriturasPos} escritura, ${antesPos} → ${posDe()}`)
    await foto('03q-ux02-aplicado', 200)
  }
  // UX-05: con teclado y clics, sin arrastrar: elegir, mover y cancelar
  {
    const pos = () => `${db.Espacios[1].pos_x},${db.Espacios[1].pos_y}`
    const antes5 = pos(); escriturasPos = 0
    await clic('button:has-text("Mover espacios")'); await pagina.waitForTimeout(500)
    await pagina.selectOption('select[aria-label="Espacio a mover"]', db.Espacios[1].id)
    await pagina.locator('button[aria-label="Mover a la derecha"]').focus()
    await pagina.keyboard.press('Enter'); await pagina.keyboard.press('ArrowDown'); await pagina.keyboard.press('ArrowDown')
    const x5 = await pagina.locator('input[aria-label="Posición X %"]').inputValue()
    const y5 = await pagina.locator('input[aria-label="Posición Y %"]').inputValue()
    const txtAplicar = (await pagina.locator('button:has-text("Aplicar")').textContent()) || ''
    await foto('03r-ux05-sin-arrastre', 300)
    await pagina.keyboard.press('Escape'); await pagina.waitForTimeout(1500)
    const fuera = (await pagina.locator('select[aria-label="Espacio a mover"]').count()) === 0
    console.log(`${/\(1\)/.test(txtAplicar) && escriturasPos === 0 && pos() === antes5 && fuera ? '✓' : '✗'} UX-05 teclado: elegir → Enter (derecha) + ↓↓ → X ${x5} Y ${y5}, «${txtAplicar.trim()}», Esc cancela con ${escriturasPos} escrituras`)
  }
  // UX-06: paneles con foco inicial, Tab contenido, Esc y regreso al botón de origen
  {
    const dentro = (sel) => pagina.evaluate((s) => !!document.querySelector(s)?.contains(document.activeElement), sel)
    const disparador = pagina.locator('button[aria-label^="Ayuda de"]:visible').first()
    await disparador.focus(); await pagina.keyboard.press('Enter'); await pagina.waitForTimeout(400)
    const f1 = await dentro('[role=dialog][aria-label^="Ayuda"]')
    for (let i = 0; i < 15; i++) await pagina.keyboard.press('Tab')
    const f2 = await dentro('[role=dialog][aria-label^="Ayuda"]')
    await pagina.keyboard.press('Escape'); await pagina.waitForTimeout(300)
    const cerrado = (await pagina.locator('[role=dialog][aria-label^="Ayuda"]').count()) === 0
    const regreso = await disparador.evaluate((el) => el === document.activeElement)
    console.log(`${f1 && f2 && cerrado && regreso ? '✓' : '✗'} UX-06 ayuda: foco adentro ${f1}, Tab contenido ${f2}, Esc cierra ${cerrado}, foco regresa ${regreso}`)
    await clic('button[title="Lista y buscador de espacios"]'); await pagina.waitForTimeout(300)
    const fila = pagina.locator('.lista-espacios .fila-espacio').first()
    await fila.focus(); await pagina.keyboard.press('Enter'); await pagina.waitForTimeout(900)
    const g1 = await dentro('aside[role=dialog][aria-modal=true]')
    const nombre = await pagina.locator('aside[role=dialog][aria-modal=true]').getAttribute('aria-label').catch(() => '')
    await foto('03s-ux06-ficha-foco', 200)
    await pagina.keyboard.press('Escape'); await pagina.waitForTimeout(700)
    const g2 = (await pagina.locator('aside[role=dialog][aria-modal=true]').count()) === 0
    const g3 = await pagina.evaluate(() => document.activeElement && document.activeElement !== document.body)
    console.log(`${g1 && g2 && g3 ? '✓' : '✗'} UX-06 ficha «${nombre}»: foco adentro ${g1}, Esc cierra ${g2}, el foco no se pierde ${g3}`)
    // Zoom 200 %: la mitad del ancho de la ventana
    const vp = pagina.viewportSize(); await pagina.setViewportSize({ width: Math.round(vp.width / 2), height: Math.round(vp.height / 2) }); await pagina.waitForTimeout(600)
    const navOk = await pagina.$$eval('nav[aria-label=Secciones] button', (bs) => { const v = bs.filter((b) => b.getBoundingClientRect().width > 0); return v.length > 0 && v.every((b) => { const r = b.getBoundingClientRect(); return r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight }) })
    const capasOk = await pagina.locator('button.ctrl-mapa:has-text("Capas")').isVisible()
    await foto('03t-ux06-zoom200', 200)
    await pagina.setViewportSize(vp); await pagina.waitForTimeout(600)
    console.log(`${navOk && capasOk ? '✓' : '✗'} UX-06 zoom 200 %: navegación ${navOk ? 'a la vista' : 'cortada'}, Capas ${capasOk ? 'a la vista' : 'oculto'}`)
  }
  // Chinche #15: panel de Capas compacto, sin scroll, y se cierra tocando el mapa
  await clic('button.ctrl-mapa:has-text("Capas")'); await pagina.waitForTimeout(300)
  const sinScroll = await pagina.$eval('.panel-lista', (e) => e.scrollHeight <= e.clientHeight + 1)
  console.log(`${sinScroll ? '✓' : '✗'} panel de Capas cabe sin scroll`)
  await foto('03o-panel-capas', 200)
  const badge = (await pagina.locator('.panel-pie .badge').textContent().catch(() => '')) || ''
  console.log(`${/por validar/i.test(badge) ? '✓' : '✗'} UX-04 modelo 3D marcado como «${badge.trim()}» (no como levantamiento)`)
  await pagina.mouse.click(1000, 260); await pagina.waitForTimeout(400)
  const cerrado = (await pagina.locator('.panel-mapa').count()) === 0
  console.log(`${cerrado ? '✓' : '✗'} tocar el mapa cierra el panel de Capas`)
  await clic('button[title="Lista y buscador de espacios"]'); await foto('03l-lista-espacios', 500)
  await pagina.locator('.lista-espacios input').fill('foro'); await foto('03m-buscar-foro', 400)
  await clic('.lista-espacios .fila-espacio'); await foto('03n-ficha-desde-lista', 1500)

  // Fase 3 · ficha: resumen, siguiente paso, historial, anterior/siguiente
  await foto('11-ficha-resumen', 400)
  // UX-04: la ficha dice la confianza del dato
  const chips = await pagina.$$eval('.chip-confianza', (cs) => cs.map((c) => c.textContent.trim()))
  console.log(`${chips.some((c) => /^Posición · (Medido|Cartografía|Estimado|Por validar)$/.test(c)) && chips.some((c) => /^m² · /.test(c)) ? '✓' : '✗'} UX-04 ficha: ${chips.join(' | ')}`)
  await pagina.locator('#campo-m2').fill('2600'); await pagina.waitForTimeout(1800)
  await clic('[role=tab]:has-text("Historial")'); await foto('11b-ficha-historial', 600)
  const renglones = await pagina.locator('[aria-label="Historial de cambios"] li').count()
  console.log(`${renglones > 0 ? '✓' : '✗ SIN RENGLÓN'} historial: ${renglones} renglón(es) tras cambiar los m²`)
  const oficial = db.Historial.filter((h) => h.campo === 'm2')
  console.log(`${oficial.length ? '✓' : '✗'} servidor: Historial anotó ${oficial.map((h) => `${h.usuario} · ${h.tab} ${h.llave} · m2 ${h.antes} → ${h.despues}`).join('; ') || 'nada'}`)
  // UX-01: con la red caída nada aparece como guardado y el reintento no pierde el valor
  caidaRed = true
  await pagina.locator('#campo-m2').fill('2700'); await pagina.waitForTimeout(1800)
  const pill = (await pagina.locator('.estado-guardado').textContent().catch(() => '')) || ''
  const valorCampo = await pagina.locator('#campo-m2').inputValue()
  const enServidor = db.Espacios.find((e) => e.id === 'E-001')?.m2
  console.log(`${/sin guardar/.test(pill) && valorCampo === '2700' && String(enServidor) !== '2700' ? '✓' : '✗'} UX-01 caída de red: «${pill.trim()}», el campo conserva ${valorCampo}, el servidor sigue en ${enServidor}`)
  await foto('11d-ux01-sin-guardar', 200)
  caidaRed = false
  await clic('button:has-text("No se guardó · Reintentar")'); await pagina.waitForTimeout(1500)
  const pill2 = (await pagina.locator('.estado-guardado').textContent().catch(() => '')) || ''
  const ya = db.Espacios.find((e) => e.id === 'E-001')?.m2
  console.log(`${/Al día/.test(pill2) && String(ya) === '2700' ? '✓' : '✗'} UX-01 reintento: «${pill2.trim()}», servidor = ${ya}`)
  await foto('11e-ux01-al-dia', 200)
  // UX-03: deshacer detecta el cambio ajeno y no lo pisa; sin conflicto sí deshace
  db.Espacios.find((e) => e.id === 'E-001').m2 = '2800' // «otra persona» cambió los m²
  await clic('.deshacer-propio button:has-text("Deshacer")'); await pagina.waitForTimeout(1500)
  const avisoConf = (await pagina.locator('.deshacer-propio').textContent().catch(() => '')) || ''
  const tras = db.Espacios.find((e) => e.id === 'E-001').m2
  console.log(`${String(tras) === '2800' && /Alguien más/.test(avisoConf) ? '✓' : '✗'} UX-03 conflicto: el servidor sigue en ${tras} · «${avisoConf.trim().slice(0, 90)}»`)
  await foto('11f-ux03-conflicto', 200)
  await pagina.locator('#campo-m2').fill('2900'); await pagina.waitForTimeout(2000)
  await clic('.deshacer-propio button:has-text("Deshacer")'); await pagina.waitForTimeout(1500)
  const tras2 = db.Espacios.find((e) => e.id === 'E-001').m2
  const campo2 = await pagina.locator('#campo-m2').inputValue()
  console.log(`${String(tras2) === '2800' && campo2 === '2800' ? '✓' : '✗'} UX-03 deshacer propio: 2900 → servidor ${tras2}, campo ${campo2}`)
  await foto('11g-ux03-deshecho', 200)
  await clic('button[aria-label="Espacio siguiente"]'); await foto('11c-ficha-siguiente', 600)
  await clic('button[aria-label="Espacio anterior"]'); await pagina.waitForTimeout(300)
  await pagina.keyboard.press('Escape'); await pagina.goto(base); await pagina.waitForTimeout(2500)
  await salir()

  // 2 · Entrar con la liga (?t=)
  await pagina.goto(base + '?t=' + CODIGO); await foto('03a-entrada-con-liga', 3000)
  await salir()

  // 3 · Pedir la liga por correo
  await pagina.goto(base); await pagina.waitForTimeout(1200)
  await pagina.locator('#correo-liga').fill('admin@ejemplo.mx')
  await clic('button:has-text("Mandar")'); await foto('01b-liga-por-correo', 1200)

  // 4 · Un editor entra con código: no ve el ⚙️
  await clic('text=Tengo un código'); await pagina.waitForTimeout(300)
  await pagina.locator('input[type=password]').first().fill('EDITOR1')
  await clic('button[type=submit]:has-text("Entrar")')
  await pagina.waitForSelector('[data-entrada="4"]', { timeout: 30000 }).catch(() => {}); await foto('03c-editor-sin-engrane', 2500)
  await clic('nav button:has-text("Reporte")'); await pagina.waitForTimeout(800)
  const botonEditor = await pagina.locator('button:has-text("Versiones")').count()
  console.log(`${botonEditor === 0 ? '✓' : '✗'} el editor ${botonEditor === 0 ? 'NO ve' : 'SÍ ve'} el botón de versiones`)
  await foto('06c-reporte-editor-sin-congelar', 200)
  await clic('nav button:has-text("Mapa")')
  await salir()

  // 5 · El admin entra con código y abre el ⚙️
  await clic('text=Tengo un código'); await pagina.waitForTimeout(300)
  await pagina.locator('input[type=password]').first().fill(CODIGO)
  await clic('button[type=submit]:has-text("Entrar")')
  await pagina.waitForSelector('[data-entrada="4"]', { timeout: 30000 }).catch(() => {}); await pagina.waitForTimeout(2500)
  await clic('button[aria-label="Accesos"]'); await foto('07-accesos')
  // Antifallos: la maestra y tu propia cuenta no tienen «Apagar acceso»
  const tarjetaYo = pagina.locator('.tarjeta', { hasText: 'Alejandro Puebla' }).first()
  console.log(`${(await tarjetaYo.locator('button:has-text("Apagar acceso")').count()) === 0 ? '✓' : '✗'} la cuenta maestra / propia no se puede apagar desde el ⚙️`)
  const yo = QUIENES.SIMULADOR
  const intentos = [
    ['apagar a la maestra', servidor('guardar', { codigo: CODIGO, tab: 'Usuarios', key: 'U-001', patch: { activo: 'no' } })],
    ['degradar a la maestra', servidor('guardar', { codigo: CODIGO, tab: 'Usuarios', key: 'U-001', patch: { rol: 'visor' } })],
    ['borrar a la maestra', servidor('borrar', { codigo: CODIGO, tab: 'Usuarios', key: 'U-001' })],
    ['escribir un código a mano', servidor('guardar', { codigo: CODIGO, tab: 'Usuarios', key: 'U-002', patch: { codigo_acceso: 'HACK' } })],
  ]
  for (const [que, r] of intentos) console.log(`${r.ok === false ? '✓' : '✗'} el servidor rechaza ${que}: ${r.error || 'lo permitió'}`)
  void yo
  await clic('button:has-text("Apagar acceso")'); await foto('07b-confirmar-apagar', 600)
  await clic('button:has-text("Cancelar")'); await clic('aside button:has-text("Cerrar")')

  await clic('button:has-text("Capas")'); await clic('.fila-capa:has-text("Satélite")')
  await foto('03b-mapa-sin-satelite', 3000); await clic('button:has-text("Capas")')
  await clic('button:has-text("Rutas")'); await foto('04-mapa-rutas')
  await clic('button:has-text("Rutas")')

  // Fase 3 · 360 antes/después: tocar el punto que tiene render de prueba
  const xy = await pagina.evaluate((id) => {
    const m = window.__amalayaMapa
    const f = m.querySourceFeatures('recorrido').find((x) => x.properties.id === id)
    if (!f) return null
    m.jumpTo({ center: f.geometry.coordinates, zoom: 18 })
    return true
  }, PUNTO_CON_RENDER)
  if (xy) {
    await pagina.waitForTimeout(1200)
    const p = await pagina.evaluate((id) => {
      const m = window.__amalayaMapa
      const f = m.querySourceFeatures('recorrido').find((x) => x.properties.id === id)
      const r = m.getCanvas().getBoundingClientRect(); const q = m.project(f.geometry.coordinates)
      return { x: r.left + q.x, y: r.top + q.y }
    }, PUNTO_CON_RENDER)
    // El círculo abre la pantalla Street View (ya no un pop-up aparte), en ese punto.
    await pagina.mouse.click(p.x, p.y); await pagina.waitForTimeout(5000)
    const enStreetView = await pagina.locator('.recorrido-unico__modos button.activo:has-text("Street View")').count()
    console.log(`${enStreetView ? '✓' : '✗'} tocar un círculo del recorrido abre su Street View`)
    const visor = pagina.frameLocator('iframe[title="Street View 360 del punto seleccionado"]')
    const apagado = await visor.locator('.slider.apagado').count()
    console.log(`${apagado === 0 ? '✓' : '✗ APAGADO'} slider del punto con render: ${apagado === 0 ? 'encendido' : 'apagado'}`)
    await visor.locator('#mezcla').fill('65'); await foto('12-360-render-slider', 800)
    await clic('.recorrido-unico__paso:has-text("Siguiente")')
    await foto('12b-360-render-en-camino', 3000)
    const sinRender = await visor.locator('.slider.apagado').count()
    console.log(`${sinRender === 1 ? '✓' : '✗'} Siguiente pasa de punto sin salir del Street View (el que sigue aún no tiene render)`)
    // Regresión: regresar al punto con render (ya en caché) no debe tronar
    const errores360 = []
    const alError = (e) => errores360.push(e.message)
    pagina.on('pageerror', alError)
    await clic('.recorrido-unico__paso:has-text("Anterior")'); await pagina.waitForTimeout(2500)
    pagina.off('pageerror', alError)
    const apagado2 = await visor.locator('.slider.apagado').count()
    console.log(`${errores360.length === 0 && apagado2 === 0 ? '✓' : '✗'} 360: volver al punto con render sin error (${errores360.join('; ') || 'sin errores'})`)
    await clic('.recorrido-unico__modos button:has-text("3D")')
  } else console.log('✗ no encontré el punto con render en el mapa')
  // Objetivo 5: biblioteca 3D — recorre los 8 módulos con fachadas y azoteas
  {
    const sec = 'section[aria-label="Biblioteca de modelos 3D"]'
    await clic('nav button:has-text("Modelos 3D")'); await pagina.waitForSelector(`${sec} select`, { timeout: 10000 }).catch(() => {})
    await foto('09a-biblioteca-3d', 2500)
    const ids = await pagina.$$eval(`${sec} select option`, (os) => os.map((o) => o.value))
    let vistasOk = 0
    for (const id of ids) {
      await pagina.selectOption(`${sec} select`, id)
      await clic('button:has-text("Fachadas y azoteas")'); await pagina.waitForTimeout(700)
      const ok = await pagina.$$eval(`${sec} article img`, (im) => im.length === 9 && im.every((i) => i.complete && i.naturalWidth > 0))
      if (ok) vistasOk++
      if (id === '01' || id === '08') await foto(`09b-modulo-${id}-fachadas`, 300)
    }
    console.log(`${ids.length === 8 && vistasOk === 8 ? '✓' : '✗'} biblioteca 3D: ${vistasOk}/${ids.length} módulos con sus 4 isométricos, 4 fachadas y azotea`)
    await clic('button:has-text("Girar modelo")'); await foto('09c-modelo-girar', 3000)
    await clic('nav button:has-text("Mapa")'); await pagina.waitForTimeout(800)
    await pagina.waitForTimeout(2500)
    const cargados = await pagina.evaluate(() => window.__amalayaModelos || 0)
    console.log(`${cargados === 8 ? '✓' : '✗'} el mapa carga los 8 volúmenes de la lámina en su sitio (${cargados}/8)`)
    await pagina.waitForSelector('[data-entrada="4"]', { timeout: 20000 }).catch(() => {})
    if (!(await pagina.locator('.lista-espacios').count())) await clic('button[title="Lista y buscador de espacios"]')
    await pagina.locator('.lista-espacios input').fill(''); await clic('.lista-espacios .fila-espacio:has-text("Foro")'); await pagina.waitForTimeout(900)
    const tab = pagina.locator('[role=tab]:has-text("Modelo 3D")')
    const hayTab = await tab.count()
    if (hayTab) { await tab.first().click(); await pagina.waitForTimeout(1500) }
    const visor = await pagina.locator('aside[role=dialog] iframe[title^="Modelo 3D"]').count()
    await foto('09d-ficha-modelo', 1500)
    console.log(`${hayTab && visor ? '✓' : '✗'} la ficha del espacio muestra su modelo de la lámina (pestaña ${hayTab ? 'sí' : 'no'}, visor ${visor ? 'sí' : 'no'})`)
    await pagina.keyboard.press('Escape'); await pagina.waitForTimeout(500)
  }
  for (const [seccion, archivo] of [['Finanzas', '05-finanzas'], ['Reporte', '06-reporte'], ['Ayuda', '08-ayuda']]) {
    if (seccion === 'Ayuda') {
      // Fase 5 · reporte: índice, desglose por espacio, supuestos, versión congelada, vista previa
      await pagina.locator('#r-por-espacio').scrollIntoViewIfNeeded(); await foto('06a-reporte-por-espacio', 400)
      await pagina.locator('#r-supuestos').scrollIntoViewIfNeeded(); await foto('06b-reporte-supuestos', 400)
      const confRep = await pagina.$$eval('.r-confianza', (cs) => cs.length)
      console.log(`${confRep === db.Espacios.length ? '✓' : '✗'} UX-04 reporte: confianza en ${confRep}/${db.Espacios.length} espacios`)
      await pagina.locator('.r-confianza').first().scrollIntoViewIfNeeded(); await foto('06c-ux04-reporte-confianza', 300)
      await pagina.evaluate(() => window.scrollTo(0, 0))
      pagina.once('dialog', (d) => d.accept())
      await clic('button:has-text("Versiones")'); await clic('button:has-text("Congelar esta versión")'); await pagina.waitForTimeout(1500)
      console.log(`${db.Versiones.length === 1 ? '✓' : '✗'} congelar: ${db.Versiones.length} versión(es) en el servidor (${db.Versiones.map((x) => x.id).join(', ')})`)
      await foto('06d-versiones', 300)
      await clic('button:has-text("V-001")'); await foto('06e-viendo-version', 800)
      await clic('button:has-text("Vista previa")'); await foto('06f-vista-previa', 600)
      await clic('button:has-text("Salir de la vista previa")')
    }
    await clic(`nav button:has-text("${seccion}")`); await foto(archivo)
    if (seccion === 'Finanzas') {
      await foto('05-finanzas-cerradas', 300)
      await clic('button[aria-expanded]:has-text("Foro Amalaya")'); await foto('05a-finanzas-foro-abierto', 500)
      // Autocompletar: escribir «=ev» en el monto de una línea
      const monto = pagina.locator('input[aria-autocomplete="list"]').nth(1)
      const previo = await monto.inputValue()
      await monto.fill(''); await monto.type('=ev'); await foto('05c-autocompletar', 500)
      const opciones = await pagina.locator('[aria-label="Factores del espacio"] li').count()
      console.log(`${opciones > 0 ? '✓' : '✗'} autocompletar: ${opciones} sugerencia(s) al escribir «=ev»`)
      // UX-08: una fórmula rota marca el total como incompleto y enlaza al error
      await monto.fill('=factor_que_no_existe * 2'); await monto.press('Escape'); await pagina.waitForTimeout(700)
      const aviso8 = (await pagina.locator('.aviso-incompleto').first().textContent().catch(() => '')) || ''
      const lista8 = await pagina.locator('#errores-formulas li').count()
      await pagina.locator('.aviso-incompleto').first().scrollIntoViewIfNeeded().catch(() => {}); await foto('05e-ux08-incompleto', 300)
      console.log(`${/Datos incompletos/.test(aviso8) && /fórmula con error/.test(aviso8) && lista8 >= 1 ? '✓' : '✗'} UX-08 total con fórmula rota: «${aviso8.trim().slice(0, 110)}» · ${lista8} error(es) listados`)
      await monto.fill(previo); await monto.press('Escape'); await pagina.waitForTimeout(1500)
      // Comparar escenarios
      await clic('text=Comparar dos escenarios'); await foto('05d-comparar-escenarios', 400)
      const comp = await pagina.locator('[aria-label="Comparación de escenarios"]').count()
      console.log(`${comp ? '✓' : '✗'} comparar escenarios lado a lado`)
      // ¿Y si…? — sube precios 20% y vuelve
      const antes = await pagina.locator('.sticky button[title="¿Qué significa este número?"]').first().textContent().catch(() => '')
      await clic('.sticky button:has-text("¿Y si…?")')
      await pagina.locator('.sticky input[aria-label="Precios (%)"]').first().fill('20'); await foto('05e-y-si', 400)
      const despues = await pagina.locator('.sticky button[title="¿Qué significa este número?"]').first().textContent().catch(() => '')
      console.log(`${antes !== despues ? '✓' : '✗'} ¿y si…? +20% precios: ${antes} → ${despues} (no se guarda)`)
      await clic('.sticky button:has-text("volver")')
      await clic('text=¿qué significa?'); await foto('05b-que-significa'); await clic('text=Entendido')
    }
  }
  // Fase 6 · mini MOAC: meta → objetivo → acción ligada a una petición
  await pagina.goto(base); await pagina.waitForSelector('[data-entrada="4"]', { timeout: 30000 }).catch(() => {}); await pagina.waitForTimeout(1500)
  await clic('nav button:has-text("Plan")'); await foto('13-plan-vacio', 600)
  const cuenta = async () => Number(await pagina.locator('[aria-label="Acciones sin objetivo"]').first().getAttribute('data-sin-objetivo'))
  console.log(`  antes: ${await cuenta()} acción(es) sin objetivo`)
  await pagina.locator('input[aria-label="Nueva meta"]').fill('Foro Amalaya operando en 2028'); await clic('button[type=submit]:has-text("Meta")'); await pagina.waitForTimeout(600)
  await pagina.locator('input[aria-label^="Nuevo objetivo para"]').first().fill('Calle Guerrero peatonal'); await clic('button[type=submit]:has-text("Objetivo")'); await pagina.waitForTimeout(600)
  await clic('button:has-text("Acción")'); await pagina.waitForTimeout(300)
  await pagina.locator('input[aria-label="Texto de la acción"]').fill('Llevar la petición de arbolado a Obras Públicas')
  await pagina.locator('input[aria-label="Fecha"]').fill('2026-09-28')
  const valorPeticion = await pagina.locator('select[aria-label="Ligar a"] option', { hasText: 'Arbolado' }).first().getAttribute('value')
  await pagina.locator('select[aria-label="Ligar a"]').selectOption(valorPeticion)
  await foto('13b-nueva-accion', 300)
  await clic('button[type=submit]:has-text("Guardar acción")'); await pagina.waitForTimeout(800)
  await foto('13c-plan-con-accion', 300)
  // La acción vieja (T-001) no tiene objetivo: se le asigna y el contador llega a 0
  const sel = pagina.locator('select[aria-label^="Objetivo para"]').first()
  if (await sel.count()) { const v1 = await sel.locator('option').nth(1).getAttribute('value'); await sel.selectOption(v1); await pagina.waitForTimeout(1500) }
  await foto('13d-plan-contador-cero', 400)
  const final = await cuenta()
  const ligada = db.Tareas.find((t) => t.peticion_id && t.objetivo_id)
  console.log(`${db.Metas.length === 1 && db.Objetivos.length === 1 ? '✓' : '✗'} servidor: ${db.Metas.length} meta, ${db.Objetivos.length} objetivo`)
  console.log(`${ligada ? '✓' : '✗'} acción ligada a la petición ${ligada?.peticion_id || '—'} con objetivo ${ligada?.objetivo_id || '—'}`)
  console.log(`${final === 0 ? '✓' : '✗'} contador «acciones sin objetivo»: ${final}`)
  // El detalle de la petición ya muestra su acción del plan
  await clic('nav button:has-text("Mapa")'); await pagina.waitForTimeout(800)
  await clic('button:has-text("Rutas")'); await pagina.waitForTimeout(400)
  await clic('button:has-text("Peticiones")'); await clic('button:has-text("Arbolado")'); await foto('13e-peticion-con-accion', 800)
  await pagina.goto(base); await pagina.waitForTimeout(2500)

  // Fase 7 · «?» de la sección y La Chinche
  await clic('nav button:has-text("Finanzas")'); await pagina.waitForTimeout(500)
  await clic('button[aria-label="Ayuda de Finanzas"]'); await foto('14-ayuda-finanzas', 1200)
  await clic('button[aria-label="Cerrar ayuda"]')
  await clic('nav button:has-text("Ayuda")'); await foto('14b-ayuda-gifs', 1500)
  // Clavar una chinche de prueba y ver a dónde la manda «Mandar a Claude»
  await pagina.evaluate(() => window.YODChinche.anotar({ texto: 'botón de prueba', css: 'nav' }))
  await pagina.waitForTimeout(600)
  await pagina.locator('.chn-txt').fill('Chinche de prueba del simulador: el título de Ayuda podría ir más chico')
  await clic('.chn-btn[data-ok]'); await pagina.waitForTimeout(2500)
  // Envío automático: sin «Mandar a Claude», la chinche ya está en el servidor
  const llegada = db.Chinches.find((c) => /Chinche de prueba del simulador/.test(c.texto || ''))
  console.log(`${llegada ? '✓' : '✗'} la chinche llegó sola al servidor${llegada ? ` (${llegada.id}, de ${llegada.quien})` : ''}`)
  const enPila = await pagina.evaluate(() => window.YODChinche.cuantas())
  console.log(`${enPila === 0 ? "✓" : "✗"} la pastilla queda en ${enPila} pendientes (no hay que mandar nada a mano)`)
  await foto('14d-chinche-enviada', 300)
  await pagina.goto(base); await pagina.waitForTimeout(2500)

  // El inversionista ve la última versión congelada
  await salir(); await pagina.goto(base); await pagina.waitForTimeout(1200)
  await clic('text=Tengo un código'); await pagina.waitForTimeout(300)
  await pagina.locator('input[type=password]').first().fill('INVERSOR1')
  await clic('button[type=submit]:has-text("Entrar")'); await pagina.waitForTimeout(3000)
  const banda = await pagina.locator('text=Versión congelada').count()
  console.log(`${banda ? '✓' : '✗'} el inversionista ve la versión congelada`)
  await foto('06g-inversionista-congelada', 300)
  await pagina.goto(base + 'recorrido/'); await foto('09-recorrido-360', 4000)
  await pagina.goto(base + 'modelo/serdan-garmendia.html'); await foto('10-modelo-esquina', 5000)
  // La Chinche también en las pantallas sueltas (modelo 3D y recorrido a pantalla completa)
  await pagina.evaluate(() => localStorage.setItem('amalaya_sesion', JSON.stringify({ codigo: 'SIMULADOR', rol: 'admin', nombre: 'Alejandro Puebla', ts: Date.now() })))
  for (const [ruta, nombre] of [['modelo/serdan-garmendia.html', 'modelo'], ['recorrido/', 'recorrido']]) {
    await pagina.goto(base + ruta); await pagina.waitForTimeout(3500)
    const hay = await pagina.locator('button[aria-label="Pendientes de cambio"]').count()
    console.log(`${hay ? '✓' : '✗'} La Chinche en ${nombre}: ${hay ? 'sí' : 'no'} aparece`)
    await foto(`15-chinche-${nombre}`, 300)
  }
  await pagina.goto(base + 'recorrido/?embed=1'); await pagina.waitForTimeout(2500)
  const dentro = await pagina.locator('button[aria-label="Pendientes de cambio"]').count()
  console.log(`${dentro === 0 ? '✓' : '✗'} dentro del mapa (embed) no sale una segunda pastilla`)

  // UX-07: sin WebGL y sin servicio de mapas se encuentra un espacio, se lee su ficha y se baja su documento
  {
    const p2 = await pagina.context().newPage()
    await p2.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(t) ? null : orig.call(this, t, ...r) }
    })
    await p2.route(/openfreemap|arcgisonline/, (r) => r.abort())
    await p2.goto(base); await p2.waitForTimeout(3000)
    const aviso = (await p2.locator('.mapa-plan-b p').first().textContent().catch(() => '')) || ''
    await p2.locator('.lista-plan-b input').fill('foro'); await p2.waitForTimeout(300)
    await p2.locator('.lista-plan-b .fila-espacio').first().click(); await p2.waitForTimeout(900)
    const ficha = await p2.locator('aside[role=dialog][aria-modal=true]').getAttribute('aria-label').catch(() => '')
    await p2.locator('[role=tab]:has-text("Documentos")').click().catch(() => {}); await p2.waitForTimeout(600)
    const docs = await p2.locator('aside[role=dialog] button:has(svg.lucide-download), aside[role=dialog] a[download]').count()
    await p2.screenshot({ path: new URL('../../capturas/amalaya/16-ux07-sin-3d.png', import.meta.url).pathname })
    console.log(`${/no cargó/.test(aviso) && /Ficha/.test(ficha || '') && docs > 0 ? '✓' : '✗'} UX-07 sin 3D: «${aviso.trim().slice(0, 70)}» → ${ficha} · ${docs} documento(s) para descargar`)
    await p2.close()
  }
}

// GIFs cortos de la Ayuda (npm run gifs): mover un espacio, trazar una
// ruta y escribir una fórmula. Datos inventados del simulador.
export async function gifs({ pagina, clic, base, gif, carpeta }) {
  const entrar = async () => {
    await pagina.goto(base); await pagina.waitForTimeout(1200)
    await clic('text=Tengo un código'); await pagina.waitForTimeout(300)
    await pagina.locator('input[type=password]').first().fill(CODIGO)
    await clic('button[type=submit]:has-text("Entrar")')
    await pagina.waitForSelector('[data-entrada="4"]', { timeout: 30000 }).catch(() => {})
    await pagina.waitForTimeout(2500)
    await clic('text=Saltar guía')
  }
  await entrar()

  // 1 · Mover un espacio
  let g = gif()
  await g.cuadro(600)
  await clic('button:has-text("Mover espacios")'); await pagina.waitForTimeout(500); await g.cuadro(700)
  const pin = pagina.locator('.pin3d', { hasText: 'Uso mixto' }).first()
  const caja = await pin.boundingBox()
  if (caja) {
    const x0 = caja.x + caja.width / 2, y0 = caja.y + caja.height / 2
    await pagina.mouse.move(x0, y0); await pagina.mouse.down(); await g.cuadro(300)
    for (let i = 1; i <= 8; i++) { await pagina.mouse.move(x0 - i * 14, y0 + i * 6, { steps: 3 }); await g.cuadro(110) }
    await pagina.mouse.up(); await pagina.waitForTimeout(400); await g.cuadro(700)
  }
  await clic('button:has-text("Terminar")'); await pagina.waitForTimeout(400); await g.cuadro(1400)
  console.log(`gif mover-espacio: ${g.guardar(`${carpeta}/mover-espacio.gif`)} cuadros`)

  // 2 · Trazar una ruta
  g = gif()
  await clic('button:has-text("Rutas")'); await pagina.waitForTimeout(700); await g.cuadro(600)
  await clic('button:has-text("Ruta Serdán")'); await pagina.waitForTimeout(400); await g.cuadro(500)
  await clic('button:has-text("Trazar (toca el mapa)")'); await pagina.waitForTimeout(400); await g.cuadro(600)
  const lienzo = await pagina.locator('.mapa3d, main [style*="crosshair"]').first().boundingBox()
  const cx = lienzo ? lienzo.x + lienzo.width * 0.3 : 500, cy = lienzo ? lienzo.y + lienzo.height * 0.7 : 600
  for (let i = 0; i < 4; i++) { await pagina.mouse.click(cx + i * 70, cy - i * 25); await pagina.waitForTimeout(350); await g.cuadro(350) }
  await clic('button:has-text("Listo con el trazo")'); await pagina.waitForTimeout(400); await g.cuadro(1400)
  console.log(`gif trazar-ruta: ${g.guardar(`${carpeta}/trazar-ruta.gif`)} cuadros`)
  await clic('button:has-text("Cerrar rutas")')

  // 3 · Escribir una fórmula
  g = gif()
  await clic('nav button:has-text("Finanzas")'); await pagina.waitForTimeout(600)
  await clic('button[aria-expanded]:has-text("Foro Amalaya")'); await pagina.waitForTimeout(500)
  await clic('button:has-text("Ingreso")'); await pagina.waitForTimeout(700)
  const monto = pagina.locator('input[aria-autocomplete="list"]').last()
  await monto.scrollIntoViewIfNeeded(); await pagina.waitForTimeout(300); await g.cuadro(700)
  for (const t of ['=', 'a', 'f']) { await monto.type(t); await g.cuadro(220) }
  await g.cuadro(700)
  await monto.press('Enter'); await g.cuadro(500)
  for (const t of [' ', '*', ' ', 'b', 'o']) { await monto.type(t); await g.cuadro(200) }
  await monto.press('Enter'); await pagina.waitForTimeout(600); await g.cuadro(1600)
  console.log(`gif escribir-formula: ${g.guardar(`${carpeta}/escribir-formula.gif`)} cuadros`)
}
