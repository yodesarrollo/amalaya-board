import { Columns2 } from 'lucide-react'
import { accesos } from '../accesos-calles.js'

// El mapa coloca estas acciones junto con los demás rótulos en la misma pasada.
export default function CallesDelPlano({ base, comparar }) {
  return <div className="calles-del-plano" ref={base}>
    {accesos.map(({calle,tramo,nombre}) =>
      <button type="button" key={calle} aria-label={'Comparar ' + nombre} title={'Comparar ' + nombre}
        onClick={ev=>{ev.stopPropagation(); comparar({calle,tramo})}}>
        <Columns2 aria-hidden="true" size={14}/>{nombre}
      </button>)}
  </div>
}
