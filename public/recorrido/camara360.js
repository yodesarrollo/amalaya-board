// Cámara común para el visor WebGL y su respaldo 2D. Ángulos internos en radianes.
// El ángulo de apertura se refiere al lado largo, no al ancho de la pantalla.
globalThis.Camara360 = (() => {
  const limite = (n, min, max) => Math.max(min, Math.min(max, n))
  const rad = Math.PI / 180
  function proyeccion(w, h, apertura) {
    const foco = Math.max(w, h) / (2 * Math.tan(apertura * rad / 2))
    return {
      horizontal: 2 * Math.atan(w / (2 * foco)) / rad,
      vertical: 2 * Math.atan(h / (2 * foco)) / rad,
      foco
    }
  }
  function rumbo(puntos, i) {
    const ultimo = i === puntos.length - 1
    const a = puntos[ultimo ? i - 1 : i], b = puntos[ultimo ? i : i + 1]
    return a && b ? Math.atan2((b.lng-a.lng)*111320*Math.cos(a.lat*rad), (b.lat-a.lat)*110574) : 0
  }
  // Solo se reinicia la cámara al entrar a otra ruta o si viene una indicación expresa.
  function destino(anterior, ruta, i, heading) {
    const igual = anterior?.ruta === ruta.id && anterior.i === i
    const cambioRuta = anterior?.ruta !== ruta.id
    return {ruta:ruta.id, i, igual, cambioRuta,
      rumbo:Number.isFinite(heading) ? heading*rad : cambioRuta ? rumbo(ruta.puntos,i) : null}
  }
  function gestos(canvas, leer, mover, tocar, horizontal=false) {
    const dedos = new Map()
    let inicial, base, arrastre
    function medir() {
      const [a,b] = dedos.values()
      if (!b) return {x:a.x, y:a.y, distancia:1}
      return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, distancia:Math.max(4, Math.hypot(a.x-b.x,a.y-b.y))}
    }
    function anclar() {inicial = medir(); base = leer()}
    function terminar(e) {
      if (!dedos.delete(e.pointerId)) return
      if (dedos.size) anclar()
      else if (!arrastre && e.type==='pointerup') tocar?.(e)
    }
    canvas.onpointerdown = e => {
      if (dedos.size >= 2 || e.button !== 0) return
      dedos.set(e.pointerId,{x:e.clientX,y:e.clientY})
      canvas.setPointerCapture(e.pointerId)
      arrastre = dedos.size > 1
      anclar()
    }
    canvas.onpointermove = e => {
      if (!dedos.has(e.pointerId)) return
      dedos.set(e.pointerId,{x:e.clientX,y:e.clientY})
      const pos = medir(), dx = pos.x-inicial.x, dy = pos.y-inicial.y
      if (!arrastre && Math.hypot(dx,dy)<4) return
      arrastre = true
      const {foco} = proyeccion(canvas.clientWidth,horizontal?0:canvas.clientHeight,base.apertura)
      const apertura = 2*Math.atan(Math.tan(base.apertura*rad/2)*inicial.distancia/pos.distancia)/rad
      mover({yaw:base.yaw-dx/foco, pitch:limite(base.pitch+dy/foco,-1.25,1.25), apertura:horizontal?limite(apertura,30,100):limite(apertura,42,105)})
    }
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = terminar
    canvas.addEventListener('wheel', e => {
      e.preventDefault()
      const v = leer()
      mover({...v, apertura:limite(v.apertura+e.deltaY*(e.deltaMode===1?1:.04),horizontal?30:42,horizontal?100:105)})
    }, {passive:false})
  }
  async function cargarRutas() {
    for (const archivo of ['red.json','rutas.json']) {
      try {
        const r=await fetch(archivo)
        if (r.ok) {
          const d = await r.json()
          if (d.rutas?.length && d.rutas.every(r=>r.puntos?.length)) return d
        }
      } catch { /* El índice de respaldo sigue disponible en versiones anteriores. */ }
    }
    throw Error('No se pudo cargar el índice de rutas')
  }
  function avisar(ruta, p) {
    const url = new URL(location.href)
    url.searchParams.set('r',ruta.id)
    url.searchParams.set('p',p.id)
    history.replaceState(null,'',url)
    if (window.parent!==window) window.parent.postMessage({tipo:'recorrido360', ruta:ruta.id, punto:p.id, lat:p.lat, lng:p.lng, orden:p.orden},location.origin)
  }
  function navegacion(previo, siguiente) {
    const atras=document.getElementById('previo'), adelante=document.getElementById('proximo')
    atras.onclick=previo; adelante.onclick=siguiente
    addEventListener('keydown', e => {
      if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('select,input,textarea,[contenteditable]'))return
      if(e.key==='ArrowRight' && !adelante.disabled) {e.preventDefault(); siguiente()}
      if(e.key==='ArrowLeft' && !atras.disabled) {e.preventDefault(); previo()}
    })
    return (i,total)=>{
      atras.disabled=i===0; adelante.disabled=i===total-1
      document.getElementById('pasos').textContent=(i+1)+' / '+total
    }
  }
  // Las tomas del catálogo ya cuentan con verticales niveladas. La rotación
  // histórica se puede consultar sin sustituir el archivo de calibración.
  async function niveles(params) {
    if (params.get('nivel')!=='legacy') return {}
    return fetch('roll.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
  }
  return {proyeccion, rumbo, destino, gestos, cargarRutas, avisar, navegacion, niveles}
})()
