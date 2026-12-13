import { useState, useEffect, useCallback } from 'react'
import { sanearIdUrl } from './ux-p1.js'

const EVENTO_ESPACIO_URL = 'amalaya:espacio-url'

export function usePortalNavigation() {
  const read = () => new URLSearchParams(location.search).get('seccion')||'mapa'
  const [requested, setRequested] = useState(read)
  useEffect(() => {
    const change = () => setRequested(read())
    window.addEventListener('popstate', change)
    return () => window.removeEventListener('popstate', change)
  }, [])
  const navigate = useCallback((id, { replace = false, espacio } = {}) => {
    const url = new URL(location.href)
    url.searchParams.set('seccion', id)
    url.searchParams.delete('t')
    let espacioSaneado
    if (espacio !== undefined) {
      espacioSaneado = sanearIdUrl(espacio)
      if (espacioSaneado) url.searchParams.set('espacio', espacioSaneado)
      else url.searchParams.delete('espacio')
    }
    if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState']({}, '', url)
    setRequested(id)
    if (espacio !== undefined && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(EVENTO_ESPACIO_URL, { detail: espacioSaneado }))
    }
    setTimeout(() => {
      if (!document.querySelector('[aria-modal="true"]')) document.getElementById('portal-contenido')?.focus({ preventScroll: true })
    }, 60)
    window.scrollTo({ top: 0, behavior: 'instant' })
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }, [])
  return [requested, navigate]
}

export function useEspacioUrl() {
  const read = () => sanearIdUrl(new URLSearchParams(location.search).get('espacio'))
  const [espacioId, setEspacioId] = useState(read)
  useEffect(() => {
    const limpiarUrlSiInvalido = () => {
      const url = new URL(location.href)
      const raw = url.searchParams.get('espacio')
      if (raw !== null && !sanearIdUrl(raw)) {
        url.searchParams.delete('espacio')
        history.replaceState({}, '', url)
      }
    }
    limpiarUrlSiInvalido()
    const change = () => {
      limpiarUrlSiInvalido()
      setEspacioId(read())
    }
    const sync = (ev) => setEspacioId(ev && 'detail' in ev ? ev.detail : read())
    window.addEventListener('popstate', change)
    window.addEventListener(EVENTO_ESPACIO_URL, sync)
    return () => {
      window.removeEventListener('popstate', change)
      window.removeEventListener(EVENTO_ESPACIO_URL, sync)
    }
  }, [])
  const setEspacioUrl = useCallback((id, { replace = false } = {}) => {
    const limpio = sanearIdUrl(id)
    const url = new URL(location.href)
    if (limpio) url.searchParams.set('espacio', limpio)
    else url.searchParams.delete('espacio')
    if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState']({}, '', url)
    setEspacioId(limpio)
  }, [])
  return [espacioId, setEspacioUrl]
}
