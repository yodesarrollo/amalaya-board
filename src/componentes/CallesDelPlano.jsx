import { useEffect, useRef } from 'react'
import { Columns2 } from 'lucide-react'
import { accesos } from '../accesos-calles.js'

// La primera estación de cada tramo sale de camaras-pac. Un único rótulo
// en la vista general, y más calles conforme quepan sin solaparse.
export default function CallesDelPlano({ mapa, comparar }) {
  const base = useRef(null)
  useEffect(() => {
    if (!mapa || !base.current) return
    const rotulos = [...base.current.children]
    const mover = () => {
      const {clientWidth:w, clientHeight:h} = base.current
      const ocupados = []
      const cerca = mapa.getZoom() >= 17.2
      for (const [i, boton] of rotulos.entries()) {
        const {pos} = accesos[i]
        const {x,y} = mapa.project(pos)
        const mitad = boton.offsetWidth / 2
        const cabe = (cerca || i === 0) && x >= mitad + 8 && x <= w - mitad - 8 && y > 126 && y < h - 54
          && !ocupados.some(r => Math.abs(r.y - y) < 54 && Math.abs(r.x - x) < r.ancho + mitad + 10)
        boton.style.visibility = cabe ? 'visible' : 'hidden'
        if (cabe) {
          ocupados.push({x,y,ancho:mitad})
          boton.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'
        }
      }
    }
    mover()
    mapa.on('move', mover)
    mapa.on('resize', mover)
    return () => { mapa.off('move', mover); mapa.off('resize', mover) }
  }, [mapa])
  return <div className="calles-del-plano" ref={base}>
    {accesos.map(({calle,tramo,nombre}) =>
      <button type="button" key={calle} aria-label={'Comparar ' + nombre} title={'Comparar ' + nombre}
        onClick={ev=>{ev.stopPropagation(); comparar({calle,tramo})}}>
        <Columns2 aria-hidden="true" size={14}/>{nombre}
      </button>)}
  </div>
}
