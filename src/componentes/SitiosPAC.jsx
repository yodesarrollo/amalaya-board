import { useContext, useEffect, useRef, useState } from 'react'
import { ArrowLeft, MapPin } from 'lucide-react'
import { BASE } from '../config.js'
import { CambioSeleccionRecorrido } from '../seleccion-recorrido.js'
import '../sitios-pac.css'

const pagina = `${BASE}recorrido/sitios.html`

// Las claves de ruta se repiten entre calles. Usar siempre ruta y clave
// juntas, o el identificador único S#### del sitio en el PAC.
export function CompararCalle({ estacion, alComparar, children = null }) {
  const enTablero = !!useContext(CambioSeleccionRecorrido)
  const [calles, setCalles] = useState([])
  const activo = enTablero && !!estacion
  useEffect(() => {
    if (!activo) return
    let vigente = true
    const archivo = BASE + 'recorrido/obregon/tramos.js'
    import(/* @vite-ignore */ archivo)
      .then(mod => { if (vigente) setCalles(mod.calles) })
      .catch(() => {}) // Sin catálogo el 360 sigue funcionando.
    return () => { vigente = false }
  }, [activo])
  if (!activo) return children
  for (const calle of calles) {
    const tramo = calle.tramos.find(t => t.ids.includes(estacion))
    if (!tramo) continue
    const p = estacion.split('/').at(-1)
    const comparar = () => {
      alComparar?.()
      const detail = { calle: calle.id, tramo: tramo.id, p, vista: 'doble' }
      window.dispatchEvent(new CustomEvent('amalaya:comparar-calle', { detail }))
    }
    return <button type="button" className="recorrido-comparar" onClick={comparar}
      title={`${calle.nombre} · ${tramo.nombre} · ${p}`}>Comparar esta calle</button>
  }
  return children
}

// Solo aceptar la selección del visor local que sigue abierto.
function parametrosDelVisor(marco) {
  const href = marco?.contentDocument?.URL
  if (!href) return null
  const url = new URL(href)
  if (url.origin !== location.origin || url.pathname !== pagina) return null
  return url.searchParams
}

function seleccionDelVisor(marco) {
  const params = parametrosDelVisor(marco)
  if (!params) return null
  return { ruta: params.get('r'), punto: params.get('p') }
}

export default function SitiosPAC({ ruta, punto, alAbrir, alVolver, foto = false, className = '' }) {
  const enlace = useRef(null)
  const dialogo = useRef(null)
  const marco = useRef(null)
  const [src, setSrc] = useState('')
  const [estacion, setEstacion] = useState(null)
  const ultima = useRef(null)
  const vista = foto ? { vista: '360' } : { mapa: 'todo' }
  const titulo = foto ? 'Abrir Street View en Amalaya' : 'Mapa PAC y recorrido 360°'
  const href = `${pagina}?${new URLSearchParams({ ...vista, r: ruta, p: punto })}`

  useEffect(() => {
    if (!src) return
    const recibir = ({ origin, source, data }) => {
      if (origin !== location.origin || !dialogo.current?.open || !marco.current ||
          source !== marco.current.contentWindow || data?.tipo !== 'amalaya:vista-pac') return
      const params = parametrosDelVisor(marco.current)
      if (params?.get('vista') !== '360' || params.get('p') !== data.punto) return setEstacion(null)
      if (/^S\d{4}$/.test(data.punto)) return setEstacion(data.punto)
      const r = params.get('r')
      setEstacion(/^R-\d{3}$/.test(r) && typeof data.clave === 'string' && /^P\d{2}a?$/.test(data.clave)
        ? r + '/' + data.clave : null)
    }
    window.addEventListener('message', recibir)
    return () => window.removeEventListener('message', recibir)
  }, [src])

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
    setEstacion(null)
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
        <CompararCalle estacion={estacion} alComparar={() => dialogo.current.close()}>
          <strong>Amalaya · 3D y 360°</strong>
        </CompararCalle>
        <button type="button" onClick={() => dialogo.current.close()}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver al recorrido
        </button>
      </header>
      {src && <iframe ref={marco} title="Mapa del PAC y recorrido 360°" src={src} allow="fullscreen"
        onLoad={() => { if (!parametrosDelVisor(marco.current)) setEstacion(null) }} />}
    </dialog>
  </>
}
