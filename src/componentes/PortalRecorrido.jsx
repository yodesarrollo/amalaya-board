import {useRef, useState} from 'react'
import {ArrowLeft, Footprints} from 'lucide-react'
import {BASE} from '../config.js'

const RECORRIDO = `${BASE}explorar.html`

export default function PortalRecorrido({ seleccion, etiqueta }) {
  const rotulo = etiqueta || 'Recorrido 3D'
  const entrada = useRef(null)
  const dialogo = useRef(null)
  const [marco, setMarco] = useState(null)
  const parametros = new URLSearchParams(seleccion || {})
  const recorrido = parametros.size ? `${RECORRIDO}?${parametros}` : RECORRIDO

  function abrir(evento) {
    const ventana = dialogo.current
    if (!ventana?.showModal || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return

    evento.preventDefault()
    const destino = new URL(evento.currentTarget.href)
    destino.searchParams.set('integrado', '1')
    ventana.showModal()
    setMarco(destino.href)
  }

  function alCerrar() {
    setMarco(null)
    entrada.current?.focus({preventScroll: true})
  }

  return <>
    <a ref={entrada} className="portal-recorrido-enlace" href={recorrido} onClick={abrir} aria-haspopup="dialog">
      <Footprints size={16} aria-hidden="true" /> {rotulo}
    </a>
    <dialog ref={dialogo} className="portal-recorrido-dialog" aria-labelledby="portal-recorrido-titulo" onClose={alCerrar}>
      <header>
        <h2 id="portal-recorrido-titulo">{rotulo}</h2>
        <button type="button" onClick={() => dialogo.current.close()}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver al portal
        </button>
      </header>
      {marco && <iframe title="Recorrido público 3D de Amalaya" src={marco} allow="fullscreen" allowFullScreen />}
    </dialog>
  </>
}
