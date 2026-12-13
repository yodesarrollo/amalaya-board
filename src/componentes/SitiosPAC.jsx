import { useRef, useState } from 'react'
import { ArrowLeft, MapPin } from 'lucide-react'
import { BASE } from '../config.js'
import '../sitios-pac.css'

const pagina = `${BASE}recorrido/sitios.html`

// El PAC conserva en su propia URL la estación elegida. Solo se lee al
// volver y únicamente si el documento sigue siendo el visor local.
function seleccionDelVisor(marco) {
  const href = marco?.contentDocument?.URL
  if (!href) return null
  const url = new URL(href)
  if (url.origin !== location.origin || url.pathname !== pagina) return null
  const params = url.searchParams
  return { ruta: params.get('r'), punto: params.get('p') }
}

export default function SitiosPAC({ ruta, punto, alAbrir, alVolver, foto = false, className = '' }) {
  const enlace = useRef(null)
  const dialogo = useRef(null)
  const marco = useRef(null)
  const [src, setSrc] = useState('')
  const ultima = useRef(null)
  const vista = foto ? { vista: '360' } : { mapa: 'anclas' }
  const titulo = foto ? 'Abrir Street View en Amalaya' : 'Mapa PAC y recorrido 360°'
  const href = `${pagina}?${new URLSearchParams({ ...vista, r: ruta, p: punto })}`

  function abrir(evento) {
    if (!dialogo.current?.showModal || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return
    evento.preventDefault()
    dialogo.current.showModal()
    alAbrir?.()
    const sitio = ultima.current
    setSrc(sitio?.base === href ? sitio.url : href)
  }

  function cerrar() {
    const seleccion = seleccionDelVisor(marco.current)
    ultima.current = null
    if (/^S\d{4}$/.test(seleccion?.punto)) {
      ultima.current = { base: href, url: marco.current.contentDocument.URL }
    }
    setSrc('')
    alVolver?.(seleccion)
    enlace.current?.focus({ preventScroll: true })
  }

  return <>
    <a ref={enlace} href={href} className={`pac-enlace ${className}`} onClick={abrir}
      aria-haspopup="dialog" aria-label={titulo} title={titulo}>
      {foto ? 'Google 360°' : <><MapPin size={15} aria-hidden="true" /> Mapa PAC</>}
    </a>
    <dialog ref={dialogo} className="pac-dialogo" aria-label="Sitios del PAC" onClose={cerrar}>
      <header>
        <strong>Sitios del PAC</strong>
        <button type="button" onClick={() => dialogo.current.close()}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver al recorrido
        </button>
      </header>
      {src && <iframe ref={marco} title="Mapa del PAC y recorrido 360°" src={src} allow="fullscreen" />}
    </dialog>
  </>
}
