// ============================================================
// Helpers puros UX-28 (ESM sin React ni efectos DOM obligatorios).
// Cubren: favoritos y vistas personales locales del mapa (aislados
// por usuario/rol sin coordenadas ni credenciales) y resumen acotado
// de operaciones por lotes en Plan de acción (máx. 25 tareas).
// ============================================================

import { normalizarBusqueda, sanearIdUrl } from './ux-p1.js'

export const MAX_VISTAS_PERSONALES = 12
export const MAX_FAVORITOS = 24
export const MAX_LOTE_TAREAS = 25

export const VISTAS_MAPA_PERMITIDAS = Object.freeze(['3d', 'rutas'])
export const PRESETS_VISTAS_PERMITIDOS = Object.freeze(['proyecto', 'ciudad', 'comparar', 'presentacion'])

const CLAVE_VISTAS_PREF = 'amalaya_vistas_v1:'
const ROLES_BLOQUEADOS = new Set(['inversionista', 'publico', 'public', 'demo'])
const VISTAS_SET = new Set(VISTAS_MAPA_PERMITIDAS)
const PRESETS_SET = new Set(PRESETS_VISTAS_PERMITIDOS)

let secuenciaVista = 0

function esHecha(tarea) {
  return ['si', 'sí', 'true', '1'].includes(String(tarea?.hecho ?? '').trim().toLowerCase())
}

function esTextoSensible(valor) {
  const s = String(valor ?? '').trim()
  if (!s) return false
  if (/^(?:inversionista|publico|public|demo)$/i.test(s)) return true
  if (/(?:^|[_.:-])(?:codigo|liga|token|secret|clave|cred|pass|auth)(?:[_.:-]|$)|token=|[?&]t=/i.test(s)) return true
  if (/(?:docs|drive|sheets|script)\.google\.com|googleusercontent\.com|https?:\/\//i.test(s)) return true
  if (/^(?:LIGA|CRED|TOK)[A-Z0-9_-]{5,}/i.test(s)) return true
  if (/^(?:pd?|tk|adm|usr|cod|sec|cred)-\d+$/i.test(s)) return true
  if (/^[A-Z0-9]{8,}$/.test(s)) return true
  if (/[A-Z].*[A-Z]/.test(s) && /[a-z]/.test(s) && /\d/.test(s) && s.length >= 10) return true
  return false
}

function sanearSegmentoClave(raw, maxLen = 32) {
  const limpio = normalizarBusqueda(raw)
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen)
  if (!limpio || esTextoSensible(limpio)) return ''
  return limpio
}

// Clave de localStorage aislada por rol + usuario.id estable; sin id, o en inversionista/demo/público, devuelve null.
export function clavePreferenciasMapa(usuario) {
  if (!usuario || typeof usuario !== 'object' || Array.isArray(usuario)) return null
  const rol = sanearSegmentoClave(usuario.rol, 24)
  if (!rol || ROLES_BLOQUEADOS.has(rol)) return null
  if (!/^[a-z][a-z0-9_-]{1,23}$/.test(rol)) return null

  if (typeof usuario.id !== 'string') return null
  const idCrudo = usuario.id.trim()
  if (!idCrudo || idCrudo.length > 64 || idCrudo.includes('..')) return null
  if (!/^[A-Za-z0-9_.:-]+$/.test(idCrudo)) return null
  if (esTextoSensible(idCrudo)) return null

  const idNorm = sanearSegmentoClave(idCrudo, 64)
  if (!idNorm || ROLES_BLOQUEADOS.has(idNorm) || idNorm === rol) return null
  return `${CLAVE_VISTAS_PREF}${rol}:${idNorm}`
}

function sanearIdVista(raw) {
  if (typeof raw !== 'string') return null
  const s = raw.trim()
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,39}$/.test(s)) return null
  if (esTextoSensible(s)) return null
  return s
}

function sanearNombreVista(raw) {
  if (typeof raw !== 'string') return null
  const limpio = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 60).trim()
  if (!limpio || esTextoSensible(limpio)) return null
  return limpio
}

function sanearFechaIso(raw) {
  if (typeof raw !== 'string') return ''
  const s = raw.trim()
  return /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z?)?$/.test(s) ? s.slice(0, 32) : ''
}

function sanearVista(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const id = sanearIdVista(raw.id)
  const nombre = sanearNombreVista(raw.nombre)
  const vista = VISTAS_SET.has(raw.vista) ? raw.vista : null
  const preset = PRESETS_SET.has(raw.preset) ? raw.preset : null
  if (!id || !nombre || !vista || !preset) return null
  const espacioId = raw.espacioId ? sanearIdUrl(String(raw.espacioId)) : null
  const creadaEn = sanearFechaIso(raw.creadaEn)
  return { id, nombre, vista, preset, espacioId, creadaEn }
}

// Allow-list estricta: solo favoritos: string[] y vistas: Array<{ id, nombre, vista, preset, espacioId, creadaEn }>.
export function sanearPreferenciasMapa(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { favoritos: [], vistas: [] }
  }
  const favoritos = []
  const favSet = new Set()
  if (Array.isArray(raw.favoritos)) {
    for (const item of raw.favoritos) {
      const id = sanearIdUrl(typeof item === 'string' ? item : String(item ?? ''))
      if (!id || favSet.has(id)) continue
      favSet.add(id)
      favoritos.push(id)
      if (favoritos.length >= MAX_FAVORITOS) break
    }
  }

  const vistas = []
  const vistasSet = new Set()
  if (Array.isArray(raw.vistas)) {
    for (const item of raw.vistas) {
      const limpia = sanearVista(item)
      if (!limpia || vistasSet.has(limpia.id)) continue
      vistasSet.add(limpia.id)
      vistas.push(limpia)
      if (vistas.length >= MAX_VISTAS_PERSONALES) break
    }
  }

  return { favoritos, vistas }
}

export function cargarPreferenciasMapa(usuario) {
  const clave = clavePreferenciasMapa(usuario)
  if (!clave) return { favoritos: [], vistas: [] }
  try {
    if (typeof localStorage === 'undefined') return { favoritos: [], vistas: [] }
    const crudo = localStorage.getItem(clave)
    if (!crudo) return { favoritos: [], vistas: [] }
    return sanearPreferenciasMapa(JSON.parse(crudo))
  } catch {
    return { favoritos: [], vistas: [] }
  }
}

export function guardarPreferenciasMapa(usuario, prefs) {
  const clave = clavePreferenciasMapa(usuario)
  if (!clave) return false
  const limpias = sanearPreferenciasMapa(prefs)
  try {
    if (typeof localStorage === 'undefined') return false
    localStorage.setItem(clave, JSON.stringify(limpias))
    return true
  } catch {
    return false
  }
}

export function alternarFavoritoEspacio(prefs, espacioId) {
  const base = sanearPreferenciasMapa(prefs)
  const id = sanearIdUrl(typeof espacioId === 'string' ? espacioId : String(espacioId ?? ''))
  if (!id) return base
  if (base.favoritos.includes(id)) {
    return { ...base, favoritos: base.favoritos.filter((x) => x !== id) }
  }
  if (base.favoritos.length >= MAX_FAVORITOS) return base
  return { ...base, favoritos: [...base.favoritos, id] }
}

export function guardarVistaPersonal(prefs, entrada) {
  const base = sanearPreferenciasMapa(prefs)
  if (base.vistas.length >= MAX_VISTAS_PERSONALES) return base
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return base

  const nombre = sanearNombreVista(entrada.nombre)
  if (!nombre) return base

  const vista = entrada.vista === undefined ? '3d' : (VISTAS_SET.has(entrada.vista) ? entrada.vista : null)
  const preset = entrada.preset === undefined ? 'proyecto' : (PRESETS_SET.has(entrada.preset) ? entrada.preset : null)
  if (!vista || !preset) return base

  const espacioId = entrada.espacioId ? sanearIdUrl(String(entrada.espacioId)) : null
  secuenciaVista = (secuenciaVista + 1) % 1000000
  const id = `v-${Date.now().toString(36)}-${secuenciaVista.toString(36)}`
  const nueva = {
    id,
    nombre,
    vista,
    preset,
    espacioId,
    creadaEn: new Date().toISOString(),
  }
  return { ...base, vistas: [...base.vistas, nueva] }
}

export function eliminarVistaPersonal(prefs, vistaId) {
  const base = sanearPreferenciasMapa(prefs)
  const id = sanearIdVista(vistaId)
  if (!id) return base
  return { ...base, vistas: base.vistas.filter((v) => v.id !== id) }
}

// Construye un resumen previo acotado a MAX_LOTE_TAREAS antes de ejecutar cambios en Sheet.
export function resumirLoteTareas({ seleccionIds = [], tareas = [], accion = 'hecho' } = {}) {
  const accionNorm = accion === 'hecho' || accion === 'reabrir' ? accion : null
  const idsUnicos = []
  const vistos = new Set()
  if (seleccionIds && typeof seleccionIds[Symbol.iterator] === 'function') {
    for (const raw of seleccionIds) {
      const id = String(raw ?? '').trim()
      if (!id || vistos.has(id)) continue
      vistos.add(id)
      idsUnicos.push(id)
    }
  }

  const totalSeleccionadas = idsUnicos.length
  const vacio = totalSeleccionadas === 0
  const excedido = totalSeleccionadas > MAX_LOTE_TAREAS

  const porId = new Map()
  if (Array.isArray(tareas)) {
    for (const t of tareas) {
      if (!t || typeof t !== 'object') continue
      const id = String(t.id ?? '').trim()
      if (id) porId.set(id, t)
    }
  }

  const aplicablesTodos = []
  const titulosTodos = []
  const omitidas = []

  for (const id of idsUnicos) {
    const t = porId.get(id)
    if (!t || !accionNorm) {
      omitidas.push(id)
      continue
    }
    const yaHecha = esHecha(t)
    const aplica = accionNorm === 'hecho' ? !yaHecha : yaHecha
    if (!aplica) {
      omitidas.push(id)
      continue
    }
    aplicablesTodos.push(id)
    titulosTodos.push(String(t.texto || id).trim().slice(0, 120))
  }

  const aplicables = aplicablesTodos.slice(0, MAX_LOTE_TAREAS)
  const titulos = titulosTodos.slice(0, MAX_LOTE_TAREAS)
  const puedeEjecutar = Boolean(accionNorm && !vacio && !excedido && aplicables.length > 0)

  let motivoBloqueo = null
  if (!accionNorm) motivoBloqueo = 'Acción de lote no válida.'
  else if (vacio) motivoBloqueo = 'Selecciona al menos una acción para continuar.'
  else if (excedido) motivoBloqueo = `El lote supera el máximo permitido de ${MAX_LOTE_TAREAS} tareas.`
  else if (aplicables.length === 0) {
    motivoBloqueo = accionNorm === 'hecho'
      ? 'Todas las acciones seleccionadas ya estaban marcadas como hechas.'
      : 'Todas las acciones seleccionadas ya estaban pendientes.'
  }

  return {
    accion: accionNorm || String(accion ?? ''),
    totalSeleccionadas,
    excedido,
    vacio,
    aplicables,
    omitidas,
    titulos,
    puedeEjecutar,
    motivoBloqueo,
  }
}
