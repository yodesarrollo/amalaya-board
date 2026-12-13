// El índice oficial conserva su orden para expedientes y pruebas de levantamiento.
// La red intercala las posiciones históricas sin mover una sola estación.
export async function cargarRed(base, signal) {
  for (const archivo of ['red', 'rutas']) {
    try {
      const res = await fetch(base + 'recorrido/' + archivo + '.json', {signal})
      if (!res.ok) throw Error('HTTP ' + res.status)
      const data = await res.json()
      if (data.rutas?.length && data.rutas.every(r => r.puntos?.length)) return data
    } catch (e) {
      if (signal?.aborted) throw e
    }
  }
  throw Error('No se pudieron abrir las rutas.')
}

export function urlFuente(p, heading, observacion=false) {
  const q = new URLSearchParams({api:1, map_action:'pano', viewpoint:[p.lat,p.lng], heading, pitch:0, fov:80})
  if (!observacion) q.set('pano', p.id)
  return 'https://www.google.com/maps/@?' + q
}
