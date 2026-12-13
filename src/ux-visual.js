// ============================================================
// Helpers puros UX-12 / UX-13 / UX-17 / UX-27 (ESM sin JSX ni
// dependencia obligatoria de DOM).
// Centraliza leyenda semántica accesible en escala de grises,
// preferencia de entrada 3D animada y evaluación estricta de escala.
// ============================================================

import { TIPOS } from './tipos.js'
import { ETAPAS_DESARROLLO, nivelAvance } from './avance.js'

export const CLAVE_ENTRADA_ANIMADA = 'amalaya_entrada_animada_v1'
export const AVISO_MEDICION_PENDIENTE = 'Medición pendiente de calibración'

export const SEMAFORO_ESTADO_META = Object.freeze({
  idea: Object.freeze({
    clave: 'idea',
    etiqueta: 'Idea',
    simbolo: '○',
    abreviatura: 'ID',
    nivel: 1,
    propuesta: true,
    descripcion: 'Idea inicial o propuesta conceptual',
  }),
  negociacion: Object.freeze({
    clave: 'negociacion',
    etiqueta: 'Negociación',
    simbolo: '◔',
    abreviatura: 'NG',
    nivel: 2,
    propuesta: true,
    descripcion: 'En diálogo o gestión previa',
  }),
  proyecto: Object.freeze({
    clave: 'proyecto',
    etiqueta: 'Proyecto',
    simbolo: '◑',
    abreviatura: 'PY',
    nivel: 3,
    propuesta: false,
    descripcion: 'Proyecto ejecutivo en definición',
  }),
  obra: Object.freeze({
    clave: 'obra',
    etiqueta: 'Obra',
    simbolo: '◕',
    abreviatura: 'OB',
    nivel: 4,
    propuesta: false,
    descripcion: 'En construcción o habilitación',
  }),
  operando: Object.freeze({
    clave: 'operando',
    etiqueta: 'Operando',
    simbolo: '●',
    abreviatura: 'OP',
    nivel: 5,
    propuesta: false,
    descripcion: 'En operación activa',
  }),
  por_confirmar: Object.freeze({
    clave: 'por_confirmar',
    etiqueta: 'Por confirmar',
    simbolo: '◇',
    abreviatura: 'PC',
    nivel: 0,
    propuesta: true,
    descripcion: 'Estado de avance por confirmar',
  }),
})

export function estadoMetaDe(estado) {
  const n = nivelAvance(estado)
  const clave = n ? ETAPAS_DESARROLLO[n - 1] : 'por_confirmar'
  return SEMAFORO_ESTADO_META[clave] || SEMAFORO_ESTADO_META.por_confirmar
}

export function esEstadoPropuesta(estado) {
  return Boolean(estadoMetaDe(estado).propuesta)
}

// UX-13: leyenda semántica ordenada separando uso (color), estado
// (icono + texto), trama (sólida vs discontinua) y selección (halo + contorno doble).
export const LEYENDA_SEMANTICA = Object.freeze([
  Object.freeze({
    clave: 'uso',
    titulo: 'Uso del espacio',
    canal: 'color',
    metodo: 'color',
    descripcion: 'El color identifica la vocación o uso principal del espacio.',
    items: Object.freeze(
      TIPOS.map((t) =>
        Object.freeze({
          clave: t.clave,
          etiqueta: t.nombre,
          color: t.color,
        }),
      ),
    ),
  }),
  Object.freeze({
    clave: 'estado',
    titulo: 'Estado de avance',
    canal: 'icono y texto',
    metodo: 'icono-texto',
    descripcion: 'Icono geométrico y etiqueta legibles sin depender del color.',
    items: Object.freeze(ETAPAS_DESARROLLO.map((k) => SEMAFORO_ESTADO_META[k])),
  }),
  Object.freeze({
    clave: 'trama',
    titulo: 'Trama y borde',
    canal: 'trama',
    metodo: 'solida-vs-discontinua',
    descripcion: 'Trazo sólido en proyecto/obra/operando; trama discontinua en propuesta o incertidumbre.',
    items: Object.freeze([
      Object.freeze({
        clave: 'solida',
        etiqueta: 'Sólida · definido',
        simbolo: '▬',
        claseCss: 'leyenda-trama-solida',
        detalle: 'Proyecto, Obra u Operando (contorno continuo)',
      }),
      Object.freeze({
        clave: 'discontinua',
        etiqueta: 'Discontinua · propuesta / incertidumbre',
        simbolo: '┈',
        claseCss: 'leyenda-trama-propuesta',
        detalle: 'Idea, Negociación o hipótesis conceptual por validar',
      }),
    ]),
  }),
  Object.freeze({
    clave: 'seleccion',
    titulo: 'Selección activa',
    canal: 'halo + contorno doble',
    metodo: 'halo-contorno-doble',
    descripcion: 'Halo y contorno doble distinguibles en escala de grises sin depender solo del color.',
    items: Object.freeze([
      Object.freeze({
        clave: 'seleccion',
        etiqueta: 'Halo + contorno doble',
        simbolo: '◎',
        claseCss: 'leyenda-seleccion-halo',
        detalle: 'Elemento seleccionado o enfocado en el mapa',
      }),
    ]),
  }),
])

// UX-27: preferencia persistente de entrada animada 3D (fail-safe sin DOM/localStorage).
export function preferenciaEntradaAnimada() {
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = String(localStorage.getItem(CLAVE_ENTRADA_ANIMADA) ?? '').trim().toLowerCase()
    if (raw === 'si' || raw === 'true' || raw === '1') return 'si'
    if (raw === 'no' || raw === 'false' || raw === '0') return 'no'
    return null
  } catch {
    return null
  }
}

export function guardarEntradaAnimada(activa) {
  if (activa === undefined || activa === null) return false
  try {
    if (typeof localStorage === 'undefined') return false
    const s = String(activa).trim().toLowerCase()
    const valor = activa === false || activa === 0 || s === 'no' || s === 'false' || s === '0' ? 'no' : 'si'
    localStorage.setItem(CLAVE_ENTRADA_ANIMADA, valor)
    return true
  } catch {
    return false
  }
}

export function debeAnimarEntrada({ reducido = false, guardado = null, primeraVez = true } = {}) {
  if (reducido === true) return false
  const val = typeof guardado === 'boolean' ? (guardado ? 'si' : 'no') : String(guardado ?? '').trim().toLowerCase()
  if (val === 'no' || val === 'false' || val === '0') return false
  if (val === 'si' || val === 'true' || val === '1') return true
  return primeraVez !== false
}

export const CLAVE_GUIA_MAPA = 'amalaya_guia_mapa_v1'
let guiaVistaMemoria = false

export function fueGuiaVistaMemoria() {
  return guiaVistaMemoria
}

export function marcarGuiaVistaMemoria() {
  guiaVistaMemoria = true
  return true
}

export function fueGuiaVistaPreferencia(clave = CLAVE_GUIA_MAPA) {
  if (guiaVistaMemoria) return true
  try {
    if (typeof localStorage === 'undefined') return false
    const vista = localStorage.getItem(clave) === 'si'
    if (vista) guiaVistaMemoria = true
    return vista
  } catch {
    return false
  }
}

export function marcarGuiaVistaPreferencia(clave = CLAVE_GUIA_MAPA) {
  marcarGuiaVistaMemoria()
  try {
    if (typeof localStorage === 'undefined') return false
    localStorage.setItem(clave, 'si')
    return true
  } catch {
    return false
  }
}

const RESPUESTA_SIN_CALIBRAR = Object.freeze({
  calibrado: false,
  origen: 'relativa / conceptual',
  precision: 'pendiente',
  aviso: AVISO_MEDICION_PENDIENTE,
})

export function esNumeroFinitoNoVacio(v) {
  if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return false
  if (typeof v === 'string' && v.trim() === '') return false
  if (typeof v !== 'number' && typeof v !== 'string') return false
  return Number.isFinite(Number(v))
}

function esCoordValida(val, limite, estricto = false) {
  if (!esNumeroFinitoNoVacio(val)) return false
  const n = Number(val)
  return estricto ? Math.abs(n) < limite : Math.abs(n) <= limite
}

function tieneValorNoVacio(v) {
  if (v === null || v === undefined) return false
  if (typeof v === 'string' && v.trim() === '') return false
  return true
}

// UX-17: valida estado, activo, georreferencia y escala positiva antes de habilitar medidas en metros.
export function evaluarEscalaMedicion(fila) {
  if (!fila || typeof fila !== 'object') return { ...RESPUESTA_SIN_CALIBRAR }
  if (fila.estado !== 'validado') return { ...RESPUESTA_SIN_CALIBRAR }
  if (String(fila.activo ?? '').trim().toLowerCase() !== 'si') return { ...RESPUESTA_SIN_CALIBRAR }

  if (!esNumeroFinitoNoVacio(fila.escala_m_por_unidad)) return { ...RESPUESTA_SIN_CALIBRAR }
  const escala = Number(fila.escala_m_por_unidad)
  if (escala <= 0) return { ...RESPUESTA_SIN_CALIBRAR }

  const geoRaw = fila.georreferencia_validada
  const geoNorm = String(geoRaw ?? '').trim().toLowerCase()
  if (geoRaw === false || geoNorm === 'no' || geoNorm === 'false' || geoNorm === '0') {
    return { ...RESPUESTA_SIN_CALIBRAR }
  }

  const geoExplicita = geoRaw === true || geoNorm === 'si'
  const tieneCoords = tieneValorNoVacio(fila.longitud) || tieneValorNoVacio(fila.latitud)
  const coordsValidas = esCoordValida(fila.longitud, 180, false) && esCoordValida(fila.latitud, 85, true)
  const origenDeclarado = String(fila.origen_escala ?? '').trim()

  if (geoExplicita) {
    if (tieneCoords && !coordsValidas) return { ...RESPUESTA_SIN_CALIBRAR }
  } else if (!origenDeclarado || !coordsValidas) {
    return { ...RESPUESTA_SIN_CALIBRAR }
  }

  const precisionNum = esNumeroFinitoNoVacio(fila.precision_m) ? Number(fila.precision_m) : NaN
  const precisionExplicita = String(fila.precision_escala ?? fila.precision ?? '').trim()
  const precision =
    precisionExplicita ||
    (Number.isFinite(precisionNum) && precisionNum > 0
      ? `±${precisionNum} m`
      : 'calibrada')

  return {
    calibrado: true,
    origen: origenDeclarado || String(fila.origen ?? '').trim() || 'georreferencia validada',
    precision,
    aviso: null,
  }
}
