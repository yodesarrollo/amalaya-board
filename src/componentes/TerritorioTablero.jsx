import { useEffect, useRef, useState } from 'react'
import { BASE } from '../config.js'
import { actualizarEnlace, origenVisor, vistaActual } from '../rutasTerritorio.js'

export default function TerritorioTablero({ entrada, onNavigate, children }) {
  const marco = useRef(null)
  const vista = vistaActual(new URL(entrada))
  const mapa = vista !== 'calles' && vista !== 'capas'
  const [visitado, setVisitado] = useState(mapa)
  useEffect(() => {
    if (mapa) {
      setVisitado(true)
      const comparar = ({detail}) => {
        if (!detail?.calle || !detail.tramo || !detail.p) return
        const {calle,tramo,p} = detail
        onNavigate('calles', {punto: {calle,tramo,p,vista:'doble'}})
      }
      window.addEventListener('amalaya:comparar-calle', comparar)
      return () => window.removeEventListener('amalaya:comparar-calle', comparar)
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
  }, [mapa, vista, onNavigate])

  return <div className="territorio-tablero">
    {(visitado || mapa) && <div className={mapa ? undefined : 'mapa-en-espera'} inert={mapa ? undefined : ''} aria-hidden={!mapa}>
      {children}
    </div>}
    {!mapa && <div className="mapa-workspace visor-territorio"><div className="mapa-stage-wrap">
      <iframe className="mapa-stage" key={vista} ref={marco}
        src={BASE + origenVisor(entrada, vista)} referrerPolicy="no-referrer"
        title={vista === 'calles' ? 'Calles 3D de Amalaya' : 'Corte por capas de Amalaya'}
        allow="fullscreen" allowFullScreen />
    </div></div>}
  </div>
}
