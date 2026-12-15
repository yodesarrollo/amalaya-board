import { datosCalle, datosCorte, camposCalle } from '../public/vista-territorio.js'
import { LAYERS } from '../public/capas/model.js'

const todas = LAYERS.map(l => l.id).join(',')
export function vistaActual(url) {
  const seccion = url.searchParams.get('seccion') || 'mapa'
  return seccion === 'mapa' && url.searchParams.get('pasaje') === '1' ? 'calles' : seccion
}

function actualizarCalle(url, datos) {
  for (const k of camposCalle) url.searchParams.delete(k)
  for (const [k,v] of datos) url.searchParams.set(k,v)
}

// La selección vive en la pestaña. Los enlaces directos y Atrás tienen prioridad.
export function cambiarVista(url, destino, memoria, punto) {
  const actual = vistaActual(url)
  if (actual === destino && !punto) return
  const enVisor = actual === 'calles' || actual === 'capas'
  const abrirVisor = destino === 'calles' || destino === 'capas'
  if (enVisor) {
    memoria.calle = datosCalle(url.searchParams)
    if (actual === 'capas') {
      memoria.corte = datosCorte(url.hash)
      if (memoria.corte.has('capas')) memoria.calle.set('capas', memoria.corte.get('capas'))
    } else {
      memoria.corte ??= new URLSearchParams()
      memoria.corte.set('capas', memoria.calle.get('capas') ?? todas)
    }
    url.searchParams.delete('pasaje')
    actualizarCalle(url, memoria.mapa || [])
    url.hash = memoria.hashMapa || ''
  }
  if (!abrirVisor) return
  if (!enVisor) {
    memoria.mapa = datosCalle(url.searchParams)
    memoria.hashMapa = url.hash
  }
  const datos = new URLSearchParams(memoria.calle)
  if (punto?.plano === '1') datos.set('plano','1')
  else if (punto) {
    for (const campo of ['plano','h','v','f','calle','tramo','p','vista']) datos.delete(campo)
    for (const [k,v] of datosCalle(punto)) datos.set(k,v)
  }
  if (destino === 'calles') {
    url.searchParams.set('pasaje','1')
    if (!datos.has('vista')) datos.set('vista','doble')
    if (!datos.has('calle') && !datos.has('p')) datos.set('plano','1')
    else if (actual === 'capas') datos.delete('plano')
    url.hash = ''
  } else {
    url.hash = memoria.corte?.toString() || ''
  }
  actualizarCalle(url, datos)
}

export function origenVisor(entrada, vista) {
  const url = new URL(entrada)
  const calle = vista === 'calles'
  const params = datosCalle(url.searchParams)
  params.set('integrado', '1')
  const hash = calle ? '' : datosCorte(url.hash).toString()
  return (calle ? 'recorrido/obregon/' : 'capas/') + 'index.html?' + params + (hash ? '#' + hash : '')
}

// Un movimiento de cámara actualiza el enlace sin crear historial ni recargar el visor.
export function actualizarEnlace(url, evento) {
  const vista = vistaActual(url)
  if (vista === 'calles' && evento.tipo === 'amalaya:vista-calle' && typeof evento.query === 'string') {
    actualizarCalle(url, datosCalle(evento.query))
  } else if (vista === 'capas' && evento.tipo === 'amalaya:vista-corte' && typeof evento.hash === 'string') {
    url.hash = datosCorte(evento.hash).toString()
  } else return false
  return true
}
