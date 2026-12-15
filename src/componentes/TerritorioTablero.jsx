import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ControlesMapa } from '../controles-mapa.js'
import { BASE } from '../config.js'
import { actualizarEnlace, origenVisor, vistaActual } from '../rutasTerritorio.js'

export default function TerritorioTablero({ entrada, onNavigate, trabajo = false, children }) {
  const marco = useRef(null)
  const vista = vistaActual(new URL(entrada))
  const mapa = vista !== 'calles' && vista !== 'capas'
  const [visitado, setVisitado] = useState(mapa)
  const [panel, abrir] = useState(null)
  const cerrar = useCallback(() => abrir(null), [])
  const comparar = useCallback((punto = {}) => {
    cerrar()
    const {calle, tramo, p} = punto
    const seleccion = {vista:'doble'}
    if (calle) seleccion.calle = calle
    if (tramo) seleccion.tramo = tramo
    if (p) seleccion.p = p
    onNavigate('calles', { punto: seleccion })
  }, [cerrar, onNavigate])
  const controles = useMemo(() => ({panel, abrir, cerrar, comparar, trabajo}), [panel,cerrar,comparar,trabajo])
  useEffect(() => {
    if (!mapa || !panel) return
    const escape = e => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open], [aria-modal="true"]')) cerrar()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [mapa, panel, cerrar])
  useEffect(() => {
    cerrar()
    if (mapa) {
      setVisitado(true)
      const desdePunto = ({detail}) => {
        if (detail?.calle && detail.tramo && detail.p) comparar(detail)
      }
      window.addEventListener('amalaya:comparar-calle', desdePunto)
      return () => window.removeEventListener('amalaya:comparar-calle', desdePunto)
    }
    const recibir = ({origin, source, data}) => {
      if (origin !== location.origin || !source || source !== marco.current?.contentWindow || !data) return
      const url = new URL(location.href)
      if (vistaActual(url) !== vista) return
      if (data.tipo === 'amalaya:ir-territorio' && ['mapa','calles','capas'].includes(data.destino)) {
        onNavigate(data.destino)
      } else if (actualizarEnlace(url, data) && url.href !== location.href) {
        history.replaceState(history.state, '', url)
      }
    }
    window.addEventListener('message', recibir)
    return () => window.removeEventListener('message', recibir)
  }, [mapa, vista, onNavigate, cerrar, comparar])

  return <div className="territorio-tablero">
    {(visitado || mapa) && <div className={mapa ? undefined : 'mapa-en-espera'} inert={mapa ? undefined : ''} aria-hidden={!mapa}>
      <ControlesMapa.Provider value={controles}>{children}</ControlesMapa.Provider>
    </div>}
    {!mapa && <div className="mapa-workspace visor-territorio"><div className="mapa-stage-wrap">
      <iframe className="mapa-stage" key={vista} ref={marco}
        src={BASE + origenVisor(entrada, vista)} referrerPolicy="no-referrer"
        title={vista === 'calles' ? 'Calles 3D de Amalaya' : 'Corte por capas de Amalaya'}
        allow="fullscreen" allowFullScreen />
    </div></div>}
  </div>
}
