import { useState, useEffect, useCallback, useRef } from 'react'
import { sanearIdUrl } from './ux-p1.js'

const EVENTO_ESPACIO_URL = 'amalaya:espacio-url'

function leerPrimerEspacioValido(searchParams) {
  for (const raw of searchParams.getAll('espacio')) {
    const limpio = sanearIdUrl(raw)
    if (limpio) return limpio
  }
  return null
}

function normalizarEspacioEnUrl(url) {
  const todos = url.searchParams.getAll('espacio')
  if (todos.length === 0) return { changed: false, value: null }
  const primeroValido = leerPrimerEspacioValido(url.searchParams)
  if (todos.length > 1 || !primeroValido || todos[0] !== primeroValido) {
    if (primeroValido) url.searchParams.set('espacio', primeroValido)
    else url.searchParams.delete('espacio')
    return { changed: true, value: primeroValido }
  }
  return { changed: false, value: primeroValido }
}

export function limpiarEspacioInvalidoUrl() {
  if (typeof window === 'undefined' || typeof location === 'undefined' || typeof history === 'undefined') return null
  const url = new URL(location.href)
  const { changed, value } = normalizarEspacioEnUrl(url)
  if (changed) history.replaceState({}, '', url)
  return value
}

export function usePortalNavigation(prepararVista) {
  const memoria = useRef({})
  const [entrada, setEntrada] = useState(() => location.href)
  const read = () => new URLSearchParams(location.search).get('seccion')||'mapa'
  const [requested, setRequested] = useState(read)
  useEffect(() => {
    limpiarEspacioInvalidoUrl()
    const change = () => {
      limpiarEspacioInvalidoUrl()
      setEntrada(location.href)
      setRequested(read())
    }
    window.addEventListener('popstate', change)
    return () => window.removeEventListener('popstate', change)
  }, [])
  const navigate = useCallback((id, { replace = false, espacio, punto } = {}) => {
    const url = new URL(location.href)
    prepararVista?.(url, id, memoria.current, punto)
    if (id === 'calles') id = 'mapa'
    url.searchParams.set('seccion', id)
    url.searchParams.delete('t')
    let espacioSaneado
    if (espacio !== undefined) {
      espacioSaneado = sanearIdUrl(espacio)
      if (espacioSaneado) url.searchParams.set('espacio', espacioSaneado)
      else url.searchParams.delete('espacio')
    } else {
      normalizarEspacioEnUrl(url)
    }
    if (url.href !== location.href) {
      history[replace ? 'replaceState' : 'pushState']({}, '', url)
      setEntrada(url.href)
    }
    setRequested(id)
    if (espacio !== undefined && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(EVENTO_ESPACIO_URL, { detail: espacioSaneado }))
    }
    setTimeout(() => {
      if (!document.querySelector('[aria-modal="true"]')) document.getElementById('portal-contenido')?.focus({ preventScroll: true })
    }, 60)
    window.scrollTo({ top: 0, behavior: 'instant' })
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }, [prepararVista])
  return [requested, navigate, entrada]
}

export function useEspacioUrl() {
  const read = () => leerPrimerEspacioValido(new URLSearchParams(location.search))
  const [espacioId, setEspacioId] = useState(read)
  useEffect(() => {
    limpiarEspacioInvalidoUrl()
    const change = () => {
      limpiarEspacioInvalidoUrl()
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
