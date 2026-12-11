// ============================================================================
// editor-portal.js — Cliente del flujo editorial Portal_Revisiones (M10).
// Usa exclusivamente apiCall (src/api.js) con fail-closed en servidor.
// ============================================================================

import { apiCall } from './api.js'

const ROLES_REDACCION = ['admin', 'master', 'editor']
const ROLES_APROBACION = ['admin', 'master']

export function puedeRedactarPortal(rol) {
  return ROLES_REDACCION.includes(rol)
}

export function puedeAprobarPortal(rol) {
  return ROLES_APROBACION.includes(rol)
}

export function listarRevisionesPortal(codigo, id) {
  const payload = { codigo }
  if (id) payload.id = id
  return apiCall('portalListarRevisiones', payload)
}

export function guardarBorradorPortal(codigo, contenido, id) {
  const payload = { codigo, contenido }
  if (id) payload.id = id
  return apiCall('portalGuardarBorrador', payload)
}

export function enviarRevisionPortal(codigo, id, sha256) {
  return apiCall('portalEnviarRevision', {
    codigo,
    id,
    contenido_sha256: sha256,
  })
}

export function aprobarRevisionPortal(codigo, id, sha256, motivo) {
  const payload = {
    codigo,
    id,
    contenido_sha256: sha256,
  }
  const limpio = typeof motivo === 'string' ? motivo.trim() : ''
  if (limpio) payload.motivo_revision = limpio
  return apiCall('portalAprobar', payload)
}

export function rechazarRevisionPortal(codigo, id, motivo) {
  return apiCall('portalRechazar', {
    codigo,
    id,
    motivo_revision: String(motivo || '').trim(),
  })
}

export function publicarRevisionPortal(codigo, id, sha256) {
  return apiCall('portalPublicar', {
    codigo,
    id,
    contenido_sha256: sha256,
  })
}

export function restaurarRevisionPortal(codigo, id) {
  return apiCall('portalRestaurar', {
    codigo,
    id,
  })
}
