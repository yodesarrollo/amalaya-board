import { useEffect, useRef, useState } from 'react'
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
  const vista = foto ? { vista: '360' } : { mapa: 'todo' }
  const titulo = foto ? 'Abrir Street View en Amalaya' : 'Mapa PAC y recorrido 360°'
  const href = `${pagina}?${new URLSearchParams({ ...vista, r: ruta, p: punto })}`

  // La capa WebGL y el plano ligero abren el mismo recorrido. Las posiciones
  // de sitio, miradas y edificios se resuelven por su ID, sin asignarles la
  // fotografía de la parada activa de otra calle.
  useEffect(() => {
    if (foto) return
    const desdeMapa = evento => {
      const { id, vista } = evento.detail || {}
      if (id && !/^(S\d{4}|P\d{3}|U\d{1,3})$/.test(id)) return
      const conFoto = /^S\d{4}$/.test(id) && vista === '360'
      const parametros = new URLSearchParams({
        ...(conFoto ? { vista: '360' } : { mapa: 'todo' }), r: ruta, p: id || punto,
      })
      const destino = pagina + '?' + parametros
      if (!dialogo.current?.showModal) { location.assign(destino); return }
      if (dialogo.current.open) return
      dialogo.current.showModal()
      alAbrir?.()
      setSrc(destino)
    }
    window.addEventListener('amalaya:abrir-pac', desdeMapa)
    return () => window.removeEventListener('amalaya:abrir-pac', desdeMapa)
  }, [foto, punto, ruta, alAbrir])

  function abrir(evento) {
    if (!dialogo.current?.showModal || evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return
    evento.preventDefault()
    dialogo.current.showModal()
    alAbrir?.()
    const sitio = ultima.current
    setSrc(foto && sitio?.base === href ? sitio.url : href)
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
      {foto ? 'Google 360°' : <><MapPin size={15} aria-hidden="true" /> Ver todo</>}
    </a>
    <dialog ref={dialogo} className="pac-dialogo" aria-label="Sitios del PAC" onClose={cerrar}>
      <header>
        <strong>Amalaya · 3D y 360°</strong>
        <button type="button" onClick={() => dialogo.current.close()}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver al recorrido
        </button>
      </header>
      {src && <iframe ref={marco} title="Mapa del PAC y recorrido 360°" src={src} allow="fullscreen" />}
    </dialog>
  </>
}
