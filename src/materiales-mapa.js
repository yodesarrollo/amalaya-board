// El hilo auxiliar calcula los materiales pesados de OB-01 y OB-02 en
// paralelo con la construcción de la escena. Las texturas reservadas son
// locales a esta escena. Ninguna queda retenida por la caché del módulo.
export function precalcular(codigo, cache, textura, sintetizar, signal) {
  if (signal.aborted) return
  const lado = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 512 : 1024
  const pedidos = [['painted-steel',512], ['painted-render',512], ['stone',512], ['galvanized-steel',lado]]
  if (lado === 1024) pedidos.push(['stone',lado], ['painted-render',lado])
  const canales = ['albedo', 'normal', 'orm']
  const enCurso = new Map()
  const pendientes = pedidos.filter(([tipo, n]) => !cache.has(tipo + ':' + n))
  if (!pendientes.length) return
  for (const [tipo, n] of pendientes) {
    const mapas = {}
    for (const k of canales) mapas[k] = textura(null, n, tipo, k)
    enCurso.set(tipo + ':' + n, mapas)
  }
  const listo = new Promise(resolve => {
    let url, hilo, timer, cerrado = false, faltan = pendientes.length
    const terminar = () => {
      if (cerrado) return
      cerrado = true
      clearTimeout(timer)
      signal.removeEventListener('abort', terminar)
      if (hilo) {
        hilo.onmessage = hilo.onerror = hilo.onmessageerror = null
        hilo.terminate()
      }
      if (url) URL.revokeObjectURL(url)
      resolve()
    }
    if (typeof Worker === 'undefined') return terminar()
    try {
      url = URL.createObjectURL(new Blob([codigo], { type:'text/javascript' }))
      hilo = new Worker(url)
      timer = setTimeout(terminar, 6000)
      signal.addEventListener('abort', terminar, {once:true})
      hilo.onerror = hilo.onmessageerror = terminar
      hilo.onmessage = ({data:[tipo,n,datos]}) => {
        const mapas = enCurso.get(tipo + ':' + n)
        for (const k of canales) mapas[k].image.data = datos[k]
        if (!--faltan) terminar()
      }
      hilo.postMessage(pendientes)
    } catch { terminar() }
  })
  // Si se bloquea el hilo, completar sólo los canales pendientes con el
  // algoritmo original, en turnos separados y tras el primer dibujo.
  async function completar(pausa, mundo) {
    await listo
    for (const [tipo, n] of pendientes) {
      if (signal.aborted) return
      const clave = tipo + ':' + n
      const mapas = enCurso.get(clave)
      if (mapas.albedo.image.data) continue
      const conservar = cache.has(clave)
      const original = sintetizar(tipo, n)
      if (!conservar) cache.delete(clave)
      for (const k of canales) mapas[k].image.data = original[k].image.data
      await pausa?.(mundo)
    }
  }
  return { enCurso, completar }
}
