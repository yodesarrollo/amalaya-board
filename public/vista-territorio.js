// Únicamente el estado público de la vista puede viajar entre el tablero y los visores.
export const camposCalle = ['calle','tramo','p','vista','h','v','f','luz','capas','corte','fondo','leyenda','plano']
function filtrar(datos, campos) {
  const parametros = new URLSearchParams(datos)
  const visibles = new URLSearchParams()
  for (const campo of campos) {
    const valor = parametros.get(campo)
    if (valor !== null && /^[a-zA-Z0-9_.,-]{0,256}$/.test(valor)) visibles.set(campo, valor)
  }
  return visibles
}
export const datosCalle = datos => filtrar(datos, camposCalle)
export const datosCorte = hash => filtrar(hash.replace(/^#/, ''), ['capas','tema','fondo','modo'])

export function urlTablero(vista, parametros, hash = '') {
  const url = new URL(/* @vite-ignore */ './', import.meta.url)
  const calle = vista === 'calles'
  url.searchParams.set('seccion', calle ? 'mapa' : 'capas')
  if (calle) url.searchParams.set('pasaje', '1')
  for (const [k,v] of datosCalle(parametros)) url.searchParams.set(k,v)
  if (!calle) url.hash = datosCorte(hash).toString()
  return url.href
}
