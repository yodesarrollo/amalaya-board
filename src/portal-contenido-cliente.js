// ============================================================================
// portal-contenido-cliente.js — Carga fail-safe del contenido público del
// portal y proveedor React con soporte para vista previa autenticada.
//
// Reglas críticas:
// - JAMÁS importar el proveedor privado de negocio (se usa en pantallas públicas aisladas).
// - Sin sintaxis JSX (archivo .js puro compatible con Vite/Rollup/Node ESM).
// - Fail-closed: cualquier fallo de red/timeout/HTML/esquema cae en silencio
//   a PORTAL_CONTENIDO_DEFAULT sin lanzar excepciones.
// ============================================================================

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { APPS_SCRIPT_URL, BACKEND_LISTO } from './config.js'
import {
  PORTAL_CONTENIDO_DEFAULT,
  validarContenidoPortal,
} from './portal-contenido-default.js'

const PUBLIC_FETCH_TIMEOUT_MS = 6000

const DEFAULT_CTX = Object.freeze({
  contenido: PORTAL_CONTENIDO_DEFAULT,
  estadoCarga: 'default',
  revisionActiva: null,
  vistaPrevia: null,
  limpiarVistaPrevia: () => {},
  recargarContenidoPublico: async () => ({
    ok: false,
    fallback: true,
    contenido: PORTAL_CONTENIDO_DEFAULT,
  }),
})

export const PortalContenidoContext = createContext(DEFAULT_CTX)
export const PortalProviderActivoContext = createContext(false)

/**
 * Extrae y valida fail-closed el contenido editorial de una revisión
 * (acepta `revision.contenido` o `revision.contenido_json`).
 */
export function extraerContenidoRevision(revision) {
  if (!revision || typeof revision !== 'object') {
    return { ok: false, contenido: null, errores: ['Revisión inválida.'] }
  }
  let raw = revision.contenido
  if (raw === undefined || raw === null) {
    if (typeof revision.contenido_json === 'string' && revision.contenido_json.trim()) {
      try {
        raw = JSON.parse(revision.contenido_json)
      } catch {
        return {
          ok: false,
          contenido: null,
          errores: ['El JSON de la revisión no es válido.'],
        }
      }
    }
  }
  return validarContenidoPortal(raw)
}

/**
 * Consulta `portalContenidoPublico` sin credencial y valida contra esquema v1.
 * Nunca lanza excepciones: ante cualquier falla devuelve fallback default.
 */
export async function cargarContenidoPortalPublico({ signal } = {}) {
  if (!BACKEND_LISTO || (signal && signal.aborted)) {
    return { ok: false, fallback: true, contenido: PORTAL_CONTENIDO_DEFAULT }
  }

  const controlador = new AbortController()
  const timer = setTimeout(() => controlador.abort(), PUBLIC_FETCH_TIMEOUT_MS)
  const alAbortarExterno = () => controlador.abort()
  if (signal) signal.addEventListener('abort', alAbortarExterno, { once: true })

  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'portalContenidoPublico' }),
      redirect: 'follow',
      signal: controlador.signal,
    })

    if (!res || !res.ok) {
      return { ok: false, fallback: true, contenido: PORTAL_CONTENIDO_DEFAULT }
    }

    const texto = await res.text()
    let data
    try {
      data = JSON.parse(texto)
    } catch {
      return { ok: false, fallback: true, contenido: PORTAL_CONTENIDO_DEFAULT }
    }

    if (!data || data.ok !== true || data.publicado !== true || !data.contenido) {
      return { ok: false, fallback: true, contenido: PORTAL_CONTENIDO_DEFAULT }
    }

    const validacion = validarContenidoPortal(data.contenido)
    if (!validacion.ok || !validacion.contenido) {
      return { ok: false, fallback: true, contenido: PORTAL_CONTENIDO_DEFAULT }
    }

    return {
      ok: true,
      fallback: false,
      contenido: validacion.contenido,
      revisionActiva: {
        id: data.revision_id || null,
        version_seq: data.version_seq ?? null,
        publicado_en: data.publicado_en || null,
        contenido_sha256: data.contenido_sha256 || null,
        schemaVersion: data.schemaVersion ?? 1,
      },
    }
  } catch {
    return { ok: false, fallback: true, contenido: PORTAL_CONTENIDO_DEFAULT }
  } finally {
    clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', alAbortarExterno)
  }
}

export function PortalContenidoProvider({ vistaPrevia = null, children }) {
  const [publicado, setPublicado] = useState(() => ({
    contenido: PORTAL_CONTENIDO_DEFAULT,
    estadoCarga: 'default',
    revisionActiva: null,
  }))

  const recargarContenidoPublico = useCallback(async (opts = {}) => {
    const res = await cargarContenidoPortalPublico(opts)
    if (opts.signal?.aborted) return res
    if (res.ok) {
      setPublicado({
        contenido: res.contenido,
        estadoCarga: 'publicado',
        revisionActiva: res.revisionActiva || null,
      })
    } else {
      setPublicado({
        contenido: PORTAL_CONTENIDO_DEFAULT,
        estadoCarga: 'default',
        revisionActiva: null,
      })
    }
    return res
  }, [])

  useEffect(() => {
    const controlador = new AbortController()
    recargarContenidoPublico({ signal: controlador.signal })
    return () => controlador.abort()
  }, [recargarContenidoPublico])

  const previewValidada = useMemo(() => {
    if (!vistaPrevia?.revision) return null
    const val = extraerContenidoRevision(vistaPrevia.revision)
    if (!val.ok || !val.contenido) return null
    return {
      revision: vistaPrevia.revision,
      contenido: val.contenido,
      onLimpiar:
        typeof vistaPrevia.onLimpiar === 'function'
          ? vistaPrevia.onLimpiar
          : () => {},
    }
  }, [vistaPrevia])

  const valor = useMemo(() => {
    if (previewValidada) {
      return {
        contenido: previewValidada.contenido,
        estadoCarga: 'preview',
        revisionActiva: publicado.revisionActiva,
        vistaPrevia: previewValidada.revision,
        limpiarVistaPrevia: previewValidada.onLimpiar,
        recargarContenidoPublico,
      }
    }
    return {
      contenido: publicado.contenido,
      estadoCarga: publicado.estadoCarga,
      revisionActiva: publicado.revisionActiva,
      vistaPrevia: null,
      limpiarVistaPrevia: () => {},
      recargarContenidoPublico,
    }
  }, [previewValidada, publicado, recargarContenidoPublico])

  return createElement(
    PortalProviderActivoContext.Provider,
    { value: true },
    createElement(PortalContenidoContext.Provider, { value: valor }, children),
  )
}

export function usarContenidoPortal() {
  return useContext(PortalContenidoContext)
}
