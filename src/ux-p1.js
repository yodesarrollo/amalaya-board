// ============================================================
// Helpers puros UX-P1 (ESM sin React ni efectos DOM obligatorios).
// Cubren: búsqueda global autorizada (UX-10), resumen del proyecto
// y persistencia de sección (UX-09), saneamiento URL y cámara del
// mapa (UX-11), presets 3D de lectura (UX-16) y síntesis de ficha
// sin atribución inferida de responsables (UX-18).
// ============================================================

import { nombreTipo } from './tipos.js'
import { nombreEstado } from './avance.js'
import { moduloDeEspacio } from './modelos3d.js'
import { MODULOS, zonasDeEspacio } from './territorio.js'
import { resolverVinculo3DEspacio } from './ficha-cuadra.js'
import { semaforo } from './moac.js'

const CLAVE_ULTIMA_SECCION = 'amalaya_ultima_seccion_v1:'
const CLAVE_CAMARA_MAPA = 'amalaya_camara_mapa_v1'
const esClaveSecreta = (k) => /^(?:codigo|liga)(?:_|$)|^token$/i.test(String(k || '').trim())

const esHecho = (t) => ['si', 'sí', 'true', '1'].includes(String(t?.hecho ?? '').trim().toLowerCase())

export function normalizarBusqueda(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function esArchivoPrivadoDato(archivo) {
  const p = normalizarBusqueda(archivo?.privado)
  if (['si', 'true', '1'].includes(p)) return true
  if (['no', 'false', '0'].includes(p)) return false
  return normalizarBusqueda(archivo?.tipo) !== 'foto'
}

export function puedeVerArchivosPrivados(sesionOrRol) {
  const rol = typeof sesionOrRol === 'string' ? sesionOrRol : sesionOrRol?.rol
  return ['admin', 'master', 'editor'].includes(String(rol || '').trim().toLowerCase())
}

function limpiarFilaPublica(item) {
  if (!item || typeof item !== 'object') return item
  const copia = {}
  for (const [k, v] of Object.entries(item)) {
    if (esClaveSecreta(k)) continue
    copia[k] = v
  }
  return copia
}

function coincideCampos(item, tokens) {
  if (!item || typeof item !== 'object') return false
  const camposNorm = [
    item.id,
    item.nombre,
    item.texto,
    item.descripcion,
    item.responsable,
    item.tipo,
  ].map(normalizarBusqueda)
  return tokens.every((tok) => camposNorm.some((campo) => campo.includes(tok)))
}

// UX-10: búsqueda insensible a acentos SOLO en pestañas autorizadas presentes en `datos`.
// Jamás inspecciona `Predios`, `Usuarios` ni pestañas ausentes; oculta archivos privados salvo rol editor+.
export function buscarAutorizado(datos, query, opciones = null) {
  const q = normalizarBusqueda(query)
  if (!q || !datos || typeof datos !== 'object') {
    return { espacios: [], rutas: [], tareas: [], documentos: [], total: 0 }
  }
  const incluirPrivados =
    typeof opciones?.incluirPrivados === 'boolean'
      ? opciones.incluirPrivados
      : puedeVerArchivosPrivados(opciones?.sesion ?? opciones?.rol)
  const tokens = q.split(/\s+/).filter(Boolean)
  const buscarEn = (nombreTab) => {
    const lista = datos[nombreTab]
    if (!Array.isArray(lista)) return []
    return lista
      .filter((item) => {
        if (nombreTab === 'Archivos' && !incluirPrivados && esArchivoPrivadoDato(item)) return false
        return coincideCampos(item, tokens)
      })
      .map(limpiarFilaPublica)
  }

  const espacios = buscarEn('Espacios')
  const rutas = buscarEn('Rutas')
  const tareas = buscarEn('Tareas')
  const documentos = buscarEn('Archivos')
  return {
    espacios,
    rutas,
    tareas,
    documentos,
    total: espacios.length + rutas.length + tareas.length + documentos.length,
  }
}

const PRIORIDAD_SEMAFORO = { rojo: 0, ambar: 1, verde: 2, 'sin-fecha': 3, hecho: 4 }

function compararFechasAsc(a, b) {
  const fa = String(a || '').slice(0, 10)
  const fb = String(b || '').slice(0, 10)
  const va = /^\d{4}-\d{2}-\d{2}$/.test(fa) ? fa : '9999-99-99'
  const vb = /^\d{4}-\d{2}-\d{2}$/.test(fb) ? fb : '9999-99-99'
  return va.localeCompare(vb)
}

// UX-09: resumen del proyecto calculado SOLO con pestañas presentes en `datos`.
// Si falta `Tareas` o `Historial`, omite esas tarjetas sin inventar ceros.
export function construirResumenProyecto(datos, sesion, hoy = new Date()) {
  const d = datos && typeof datos === 'object' ? datos : {}
  const fechaHoy = hoy instanceof Date ? hoy : new Date(hoy || Date.now())

  const tieneEspacios = Array.isArray(d.Espacios)
  const tieneRutas = Array.isArray(d.Rutas)
  const tieneMetas = Array.isArray(d.Metas)
  const tieneObjetivos = Array.isArray(d.Objetivos)
  const tieneTareas = Array.isArray(d.Tareas)
  const tieneArchivos = Array.isArray(d.Archivos)
  const tieneHistorial = Array.isArray(d.Historial)

  const disponible = {
    espacios: tieneEspacios,
    rutas: tieneRutas,
    metas: tieneMetas,
    objetivos: tieneObjetivos,
    tareas: tieneTareas,
    archivos: tieneArchivos,
    historial: tieneHistorial,
  }

  const conteos = {}
  const tarjetas = []

  if (tieneEspacios) {
    conteos.espacios = d.Espacios.length
    tarjetas.push({
      id: 'espacios',
      titulo: 'Espacios en tablero',
      valor: d.Espacios.length,
      detalle: 'Fichas territoriales autorizadas',
      seccion: 'mapa',
    })
  }

  if (tieneRutas) {
    conteos.rutas = d.Rutas.length
  }

  const puedePrivados = puedeVerArchivosPrivados(sesion)

  if (tieneArchivos) {
    conteos.archivos = d.Archivos.filter((a) => a && (puedePrivados || !esArchivoPrivadoDato(a))).length
  }

  let hitos = null
  if (tieneMetas || tieneObjetivos) {
    const metasActivas = (tieneMetas ? d.Metas : []).filter(
      (m) => !['hecha', 'cerrada', 'completada', 'inactiva'].includes(normalizarBusqueda(m?.estado)),
    )
    const objetivosActivos = (tieneObjetivos ? d.Objetivos : []).filter(
      (o) => !['hecho', 'hecha', 'cerrado', 'cerrada', 'completado', 'completada', 'inactivo'].includes(normalizarBusqueda(o?.estado)),
    )
    if (tieneMetas) conteos.metas = d.Metas.length
    if (tieneObjetivos) conteos.objetivos = d.Objetivos.length

    const items = [
      ...metasActivas.map((m) => ({
        id: m.id,
        tipo: 'meta',
        texto: m.texto || '',
        responsable: m.responsable || '',
        fecha: m.fecha || '',
        estado: m.estado || 'activa',
      })),
      ...objetivosActivos.map((o) => ({
        id: o.id,
        tipo: 'objetivo',
        metaId: o.meta || '',
        texto: o.texto || '',
        responsable: o.responsable || '',
        fecha: o.fecha || '',
        estado: o.estado || 'activo',
      })),
    ].sort((a, b) => compararFechasAsc(a.fecha, b.fecha))

    hitos = items.slice(0, 6)
    tarjetas.push({
      id: 'hitos',
      titulo: tieneMetas ? 'Metas activas' : 'Objetivos activos',
      valor: tieneMetas ? metasActivas.length : objetivosActivos.length,
      detalle: tieneObjetivos ? `${objetivosActivos.length} objetivo(s) en curso` : 'Rumbo del proyecto',
      seccion: tieneMetas ? 'plan' : 'resumen',
    })
  }

  let miPendientePrincipal = null
  let misPendientes = null
  if (tieneTareas) {
    const abiertas = d.Tareas.filter((t) => !esHecho(t))
    const vencidas = abiertas.filter((t) => semaforo(t, fechaHoy) === 'rojo')
    const usuarioNorm = normalizarBusqueda(sesion?.nombre)

    misPendientes = usuarioNorm
      ? abiertas
          .filter((t) => normalizarBusqueda(t?.responsable) === usuarioNorm)
          .sort((a, b) => {
            const pa = PRIORIDAD_SEMAFORO[semaforo(a, fechaHoy)] ?? 9
            const pb = PRIORIDAD_SEMAFORO[semaforo(b, fechaHoy)] ?? 9
            if (pa !== pb) return pa - pb
            return compararFechasAsc(a?.fecha, b?.fecha)
          })
          .map(limpiarFilaPublica)
      : []

    miPendientePrincipal = misPendientes[0] || null
    conteos.tareasTotal = d.Tareas.length
    conteos.tareasPendientes = abiertas.length
    conteos.tareasVencidas = vencidas.length
    conteos.misPendientes = misPendientes.length

    tarjetas.push({
      id: 'tareas',
      titulo: usuarioNorm ? 'Tus pendientes' : 'Pendientes',
      valor: usuarioNorm ? misPendientes.length : abiertas.length,
      detalle: `${abiertas.length} abierta(s) · ${vencidas.length} vencida(s)`,
      seccion: 'plan',
    })
  }

  let cambiosRecientes = null
  if (tieneHistorial) {
    const tabsRestringidas = new Set(['usuarios', 'predios', 'portal_revisiones', 'chinches', 'historial', 'versiones'])
    if (!puedePrivados) tabsRestringidas.add('archivos')
    const tabsDisponibles = new Set(
      Object.keys(d)
        .filter((k) => Array.isArray(d[k]))
        .map((k) => String(k).trim().toLowerCase()),
    )
    const esIdentificadorSeguro = (v) =>
      !/^(?:u|pd?|tk|adm|usr|cod|sec|cred)-\d+$/i.test(v) &&
      (/^[EFRMOTCA]\d?-\d{1,5}$/.test(v) || (/^[a-z][a-z0-9]*(?:[_-][a-z0-9]{1,12})*$/.test(v) && !/\d{6,}/.test(v)))
    const esClaveOCampoSensible = (val) => {
      const norm = normalizarBusqueda(val)
      if (!norm) return false
      if (esClaveSecreta(norm)) return true
      return /codigo|(?:^|[_-\s])liga(?:[_-\s]|$)|token|clave|secret|password|\bpass\b|contrasena|credencial|correo|\bemail\b|telefono|\bcel(?:ular)?\b|propietario|dueno|file_id/i.test(norm)
    }
    const esValorSensible = (val) => {
      const str = String(val ?? '').trim()
      if (!str) return false
      if (esClaveOCampoSensible(str)) return true
      if (/(?:docs|drive|sheets|script)\.google\.com|googleusercontent\.com/i.test(str)) return true
      if (/https?:\/\//i.test(str)) return true
      if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(str)) return true
      if (/\b(?:U|PD?)-\d+\b/i.test(str)) return true
      if (/\d{3,}[_-]\d{3,}/.test(str)) return true
      if (/^\d{4}-\d{2}-\d{2}(?:[T ][\d:.-]+Z?)?$/.test(str)) return false
      // Conserva cifras reales con formato o unidad explícita (ej. "1500000 m2", "$1,250,000").
      if (/^(?:\$[\d,]+(?:\.\d+)?|-?[\d,]+(?:\.\d+)?\s*(?:%|m2|m²|mxn|usd|ha|km))$/i.test(str)) return false
      // Rechaza códigos numéricos puros de 6+ dígitos sin formato de moneda/unidad.
      if (/^\d{6,}$/.test(str)) return true
      if (/^(?:\$[\d,]+(?:\.\d+)?|-?[\d,]{1,5}(?:\.\d+)?)$/.test(str)) return false
      const segmentos = str.match(/[A-Za-z0-9_-]{4,}/g) || []
      for (const seg of segmentos) {
        if (/^(?:E|F|R|M|O|T|C\d?|A)-\d{1,5}$/.test(seg)) continue
        if (/^[a-z]{2,}(?:[_-][a-z]{2,})*$/.test(seg)) continue
        if (/\d{6,}/.test(seg)) return true
        if (/^(?:U|PD?)-\d+$/i.test(seg)) return true
        if (/^(?:LIGA|COD|TOK|SEC|CRED|USR|ADM)(?:[_-]?\d|[A-Z0-9_-]{3,}|$)/i.test(seg) && !/^Admin$/i.test(seg)) return true
        if (/(?:\d.*[A-Za-z]|[A-Za-z].*\d)/.test(seg) && !/^\d+(?:m2|px|ms|mb|kb|ha|km)$/i.test(seg)) return true
        if (/[A-Z].*[A-Z]/.test(seg) && /[a-z]/.test(seg) && seg.length >= 6) return true
        if (/^[A-Z]{8,}$/.test(seg) && !/^(?:AMALAYA|SONORA|HERMOSILLO|PROYECTO|REVISION|PENDIENTE)$/.test(seg)) return true
        if (seg.length >= 16) return true
      }
      return false
    }
    const historialPermitido = d.Historial.filter((h) => {
      if (!h) return false
      const tabLow = String(h.tab || '').trim().toLowerCase()
      if (!tabLow || tabsRestringidas.has(tabLow) || !tabsDisponibles.has(tabLow)) return false
      if (esClaveOCampoSensible(h.campo) || esClaveOCampoSensible(h.llave)) return false
      const llave = String(h.llave || '').trim()
      if (llave && (!esIdentificadorSeguro(llave) || esValorSensible(llave))) return false
      if (esValorSensible(h.usuario) || esValorSensible(h.antes) || esValorSensible(h.despues)) return false
      return true
    })
    conteos.historial = historialPermitido.length
    cambiosRecientes = historialPermitido
      .slice(-8)
      .reverse()
      .map((h) => ({
        fecha: String(h.fecha || '').slice(0, 32),
        usuario: String(h.usuario || '').slice(0, 48),
        tab: String(h.tab || '').slice(0, 32),
        llave: String(h.llave || '').slice(0, 32),
        campo: String(h.campo || '').slice(0, 48),
        antes: String(h.antes ?? '').slice(0, 80),
        despues: String(h.despues ?? '').slice(0, 80),
      }))

    tarjetas.push({
      id: 'historial',
      titulo: 'Actividad reciente',
      valor: cambiosRecientes.length,
      detalle: cambiosRecientes.length ? `Último: ${cambiosRecientes[0].usuario || 'equipo'}` : 'Sin movimientos recientes',
      seccion: 'resumen',
    })
  }

  return {
    disponible,
    conteos,
    tarjetas,
    hitos,
    miPendientePrincipal,
    misPendientes,
    cambiosRecientes,
  }
}

export function resolverClaveUsuario(usuarioKey) {
  if (!usuarioKey) return null
  if (typeof usuarioKey === 'object') {
    const rol = String(usuarioKey.rol || '').trim().toLowerCase()
    if (!rol || rol === 'inversionista' || rol === 'publico' || rol === 'public') return null
    const nombre = normalizarBusqueda(usuarioKey.nombre || 'equipo').replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '')
    return nombre ? `${rol}:${nombre}` : rol
  }
  if (typeof usuarioKey !== 'string') return null
  const s = usuarioKey.trim()
  if (!s || s.length > 64) return null
  if (/^(inversionista|publico|public)$/i.test(s)) return null
  if (/(?:^|[_-])(?:codigo|liga)[_-]|token=|[?&]t=|^LIGA[A-Z0-9_-]{8,}/i.test(s)) return null
  if (!/^[A-Za-z0-9_.:-]{1,64}$/.test(s)) return null
  return s
}

function esIdSeccionValido(seccion, validIds) {
  if (typeof seccion !== 'string') return false
  const s = seccion.trim()
  if (!/^[a-z0-9_-]{1,32}$/i.test(s)) return false
  if (s === 'inversionista' || /(?:^|[_-])(?:codigo|liga)[_-]|token/i.test(s)) return false
  if (validIds) {
    const set = validIds instanceof Set ? validIds : new Set(validIds)
    return set.has(s)
  }
  return true
}

// UX-09: persistencia segura en localStorage de la última sección visitada.
export function leerUltimaSeccion(usuarioKey, validIds) {
  const id = resolverClaveUsuario(usuarioKey)
  if (!id) return null
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(`${CLAVE_ULTIMA_SECCION}${id}`)
    return esIdSeccionValido(raw, validIds) ? raw.trim() : null
  } catch {
    return null
  }
}

export function guardarUltimaSeccion(usuarioKey, seccion, validIds) {
  const id = resolverClaveUsuario(usuarioKey)
  if (!id || !esIdSeccionValido(seccion, validIds)) return false
  try {
    if (typeof localStorage === 'undefined') return false
    localStorage.setItem(`${CLAVE_ULTIMA_SECCION}${id}`, seccion.trim())
    return true
  } catch {
    return false
  }
}

// UX-11: sanea `?espacio=<id>` rechazando XSS, códigos y tokens.
export function sanearIdUrl(raw) {
  if (typeof raw !== 'string') return null
  const s = raw.trim()
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(s)) return null
  if (/^(?:(?:codigo|liga|token|clave|secret|auth|sess|pass|tok|sec|cred)(?:[_-][A-Za-z0-9_-]+)?|javascript|vbscript|data|script|alert)$/i.test(s)) return null
  if (/^(?:LIGA|CRED|TOK)[A-Za-z0-9_-]{5,}$/i.test(s)) return null
  if (/^(?:u|pd?|tk|adm|usr|cod|sec|cred)-\d+$/i.test(s)) return null
  // Acepta código canónico corto (ej. E-001, R-12, C1-13) o slug minúscula iniciando en letra (sin solo dígitos ni tokens).
  if (/^[A-Z]{1,3}\d?-\d{1,5}$/.test(s)) return s
  if (!/^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/.test(s)) return null
  const partes = s.split(/[_-]+/)
  if (partes.some((p) => /[a-z]/.test(p) && /\d/.test(p))) return null
  if (partes.filter((p) => /^\d+$/.test(p)).length > 1) return null
  return s
}

function normalizarCamara(cam) {
  if (!cam || typeof cam !== 'object') return null
  const c = cam.center
  if (!Array.isArray(c) || c.length !== 2) return null
  const lng = Number(c[0])
  const lat = Number(c[1])
  const zoom = Number(cam.zoom)
  const pitch = Number(cam.pitch)
  const bearing = Number(cam.bearing)
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90) return null
  if (!Number.isFinite(zoom) || zoom < 0 || zoom > 24) return null
  if (!Number.isFinite(pitch) || pitch < 0 || pitch > 85) return null
  if (!Number.isFinite(bearing)) return null
  return {
    center: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
    zoom: Number(zoom.toFixed(3)),
    pitch: Number(pitch.toFixed(2)),
    bearing: Number(bearing.toFixed(2)),
  }
}

export function leerCamaraGuardada() {
  try {
    if (typeof sessionStorage === 'undefined') return null
    const raw = sessionStorage.getItem(CLAVE_CAMARA_MAPA)
    if (!raw) return null
    return normalizarCamara(JSON.parse(raw))
  } catch {
    return null
  }
}

export function guardarCamara(cam) {
  const limpia = normalizarCamara(cam)
  if (!limpia) return false
  try {
    if (typeof sessionStorage === 'undefined') return false
    sessionStorage.setItem(CLAVE_CAMARA_MAPA, JSON.stringify(limpia))
    return true
  } catch {
    return false
  }
}

// UX-16: 4 presets deterministas sobre las mismas llaves exactas de CAPAS_DEF.
export const CAPAS_MAPA_DEF = Object.freeze({
  pac: true,
  nucleo: true,
  expansionPac: true,
  catalogoPac: false,
  auditoriaPac: false,
  satelite: true,
  ciudad: false,
  modelos: true,
  espacios: true,
  rutas: true,
  recorrido: true,
  calco: false,
  lamina: false,
})

function crearPreset(spec) {
  return Object.freeze({
    ...spec,
    capas: Object.freeze({ ...CAPAS_MAPA_DEF, ...spec.capas }),
  })
}

export const PRESETS_MAPA_3D = Object.freeze([
  crearPreset({
    id: 'proyecto',
    nombre: 'Proyecto',
    descripcion: 'Vista base del proyecto Amalaya (espacios, rutas y modelos 3D).',
    nota: '',
    tema: 'lamina',
    escenario: 'actual',
    capas: {},
  }),
  crearPreset({
    id: 'ciudad',
    nombre: 'Ciudad',
    descripcion: 'Ciudad 3D, satélite y contornos PAC/Núcleo sin propuesta Amalaya.',
    nota: '',
    tema: 'lamina',
    escenario: 'actual',
    capas: {
      pac: true,
      nucleo: true,
      expansionPac: false,
      catalogoPac: false,
      auditoriaPac: false,
      satelite: true,
      ciudad: true,
      modelos: false,
      espacios: false,
      rutas: false,
      recorrido: false,
      calco: false,
      lamina: false,
    },
  }),
  crearPreset({
    id: 'comparar',
    nombre: 'Comparar',
    descripcion: 'Comparación conceptual (Visión Amalaya + auditoría PAC + ciudad); no modifica el Sheet.',
    nota: 'Comparación conceptual de solo lectura; no modifica estados ni datos del Sheet.',
    tema: 'lamina',
    escenario: 'amalaya',
    capas: {
      pac: true,
      nucleo: true,
      expansionPac: true,
      catalogoPac: false,
      auditoriaPac: true,
      satelite: true,
      ciudad: true,
      modelos: true,
      espacios: true,
      rutas: true,
      recorrido: false,
      calco: false,
      lamina: false,
    },
  }),
  crearPreset({
    id: 'presentacion',
    nombre: 'Presentación',
    descripcion: 'Vista limpia de exposición: PAC, Núcleo, modelos 3D, espacios y rutas.',
    nota: '',
    tema: 'lamina',
    escenario: 'actual',
    capas: {
      pac: true,
      nucleo: true,
      expansionPac: true,
      catalogoPac: false,
      auditoriaPac: false,
      satelite: false,
      ciudad: false,
      modelos: true,
      espacios: true,
      rutas: true,
      recorrido: false,
      calco: false,
      lamina: false,
    },
  }),
])

export function aplicarPresetMapa(presetId) {
  const encontrado = PRESETS_MAPA_3D.find((p) => p.id === presetId) || PRESETS_MAPA_3D[0]
  return {
    id: encontrado.id,
    nombre: encontrado.nombre,
    descripcion: encontrado.descripcion,
    nota: encontrado.nota,
    tema: encontrado.tema,
    escenario: encontrado.escenario,
    capas: { ...encontrado.capas },
  }
}

// UX-18: síntesis superior de la ficha.
// REGLA CRÍTICA: `responsable` viene ÚNICAMENTE de `espacio?.responsable`.
// Jamás se deduce de `Historial`.
export function construirSintesisFicha(espacio, datos = {}, sesion = undefined) {
  const e = espacio && typeof espacio === 'object' ? espacio : {}
  const d = datos && typeof datos === 'object' ? datos : {}
  const id = String(e.id ?? '')

  const incluirPrivados = sesion === undefined ? true : puedeVerArchivosPrivados(sesion)
  const archivos = Array.isArray(d.Archivos)
    ? d.Archivos.filter((a) => String(a?.espacio_id) === id && (incluirPrivados || !esArchivoPrivadoDato(a)))
    : []
  const fotos = archivos.filter((a) => String(a?.tipo || '').toLowerCase() === 'foto').length
  const documentos = archivos.filter((a) => String(a?.tipo || '').toLowerCase() === 'documento').length

  const zonas = id ? zonasDeEspacio(e) : []
  const tieneModulo = Boolean(
    id && (
      moduloDeEspacio(Array.isArray(d.Modelos3D) ? d.Modelos3D : [], id) ||
      MODULOS.some((m) => zonas.includes(m.zona)) ||
      resolverVinculo3DEspacio(e)
    ),
  )

  const responsableExplicit = String(e.responsable ?? '').trim()
  const tieneResponsable = responsableExplicit.length > 0
  const responsable = tieneResponsable ? responsableExplicit : 'Sin responsable asignado'

  let proximaAccion = { texto: 'Revisar ficha del espacio', destino: 'campo-m2', tipo: 'campo' }
  if (!(Number(e.m2) > 0)) {
    proximaAccion = { texto: 'Capturar superficie (m²)', destino: 'campo-m2', tipo: 'campo' }
  } else if (String(e.descripcion || '').trim() === '') {
    proximaAccion = { texto: 'Escribir descripción del espacio', destino: 'campo-descripcion', tipo: 'campo' }
  } else if (Array.isArray(d.Factores) && !d.Factores.some((f) => String(f?.espacio_id) === id)) {
    proximaAccion = { texto: 'Agregar factores', destino: 'factores', tipo: 'pestana' }
  } else if (
    Array.isArray(d.Finanzas_Lineas) &&
    !d.Finanzas_Lineas.some((l) => String(l?.espacio_id) === id && String(l?.tipo || '').toLowerCase() === 'ingreso')
  ) {
    proximaAccion = { texto: 'Capturar ingreso en Finanzas', destino: 'finanzas', tipo: 'seccion' }
  } else if (
    Array.isArray(d.Finanzas_Lineas) &&
    !d.Finanzas_Lineas.some((l) => String(l?.espacio_id) === id && String(l?.tipo || '').toLowerCase() === 'costo')
  ) {
    proximaAccion = { texto: 'Capturar costo en Finanzas', destino: 'finanzas', tipo: 'seccion' }
  } else if (Array.isArray(d.Archivos) && fotos === 0) {
    proximaAccion = { texto: 'Subir primera foto', destino: 'fotos', tipo: 'pestana' }
  } else if (
    Array.isArray(d.Tareas) &&
    d.Tareas.some((t) => String(t?.espacio_id) === id && !esHecho(t))
  ) {
    proximaAccion = { texto: 'Revisar tarea pendiente', destino: 'tareas', tipo: 'pestana' }
  } else if (Array.isArray(d.Tareas)) {
    proximaAccion = { texto: 'Ver tareas del espacio', destino: 'tareas', tipo: 'pestana' }
  } else if (Array.isArray(d.Factores)) {
    proximaAccion = { texto: 'Revisar factores', destino: 'factores', tipo: 'pestana' }
  }

  return {
    tipo: nombreTipo(e.tipo),
    etapa: nombreEstado(e.estado_desarrollo),
    evidencia: {
      fotos,
      documentos,
      modelo3d: tieneModulo,
    },
    responsable,
    tieneResponsable,
    proximaAccion,
  }
}
