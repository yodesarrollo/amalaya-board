import { accesos } from './accesos-calles.js'

// Una sola reserva de espacio para calles, recintos y estudios del tablero.
// Las posiciones son las proyectadas por MapLibre, sin trasladar la referencia.
export function distribuirRotulos(items, ancho, alto, zoom, reservas = []) {
  const movil = ancho < 640
  const limite = zoom < 16.4 ? 1 : zoom < 18 ? (movil ? 2 : 4) : (movil ? 4 : 9)
  const cajas = reservas.slice()
  const visibles = new Set()
  let puestos = 0
  for (const item of [...items].sort((a,b) => b.prioridad - a.prioridad)) {
    const { x, y, w, h, fijo, calle } = item
    if (!fijo && puestos >= limite) continue
    const caja = { izq:x-w/2, der:x+w/2, arriba:y-h-8, abajo:y+5 }
    if (!fijo && (caja.izq < 8 || caja.der > ancho-8 || caja.arriba < 8 || caja.abajo > alto-8)) continue
    const margen = calle ? 22 : 13
    if (!fijo && cajas.some(c => caja.izq < c.der+margen && caja.der > c.izq-margen &&
        caja.arriba < c.abajo+margen && caja.abajo > c.arriba-margen)) continue
    cajas.push(caja)
    visibles.add(item.el)
    puestos++
  }
  return visibles
}

export function acomodarTablero(m, espacio, estudios, calles, rotulos) {
  const raiz = m.getContainer()
  const ancho = raiz.clientWidth, alto = raiz.clientHeight
  if (!ancho || !alto) return
  const zoom = m.getZoom()
  const reservas = [{izq:0,der:ancho,arriba:alto-44,abajo:alto}]
  const lienzo = raiz.getBoundingClientRect()
  // Medir todo antes de escribir en el DOM para no rehacer la composición por pin.
  const host = raiz.closest('.mapa-workspace')
  const controles = host?.querySelectorAll('.barra-vista__acciones, .camara-compacta, .mapa-paneles>.panel-mapa, .buscar-en-mapa, button[aria-label="Crear espacio"], .mapa-cancelar-monito')
  for (const nodo of controles || []) {
    const r = nodo.getBoundingClientRect()
    if (r.width && r.height) reservas.push({izq:r.left-lienzo.left,der:r.right-lienzo.left,arriba:r.top-lienzo.top,abajo:r.bottom-lienzo.top})
  }
  const filas = []
  const elementos = []
  const proponer = (el, pos, prioridad, fijo = false, calle = false) => {
    const {x,y} = m.project(pos)
    const w = el.offsetWidth, h = el.offsetHeight
    if (w && h) filas.push({el,x,y,w,h,prioridad,fijo,calle})
  }
  for (const [i,el] of Array.from(calles?.children || []).entries()) {
    elementos.push(el)
    if (rotulos && (i === 0 || zoom >= 17.2)) proponer(el, accesos[i].pos, i === 0 ? 95 : 50, false, true)
  }
  for (const mk of espacio) {
    const el = mk.getElement()
    elementos.push(el)
    if (el.style.display === 'none') continue
    const activo = el.classList.contains('pin3d-seleccionado')
    const editar = el.classList.contains('pin3d-editable')
    const foro = el.dataset.hito === 'foro'
    if (activo || editar || (rotulos && zoom >= (foro ? 16.4 : 17.4))) {
      proponer(el, mk.getLngLat(), activo || editar ? 110 : foro ? 90 : 45, editar)
    }
  }
  for (const mk of estudios) {
    const el = mk.getElement()
    elementos.push(el)
    if (rotulos && zoom >= 17) proponer(el, mk.getLngLat(), 40)
  }
  const visibles = distribuirRotulos(filas, ancho, alto, zoom, reservas)
  for (const el of elementos) {
    const vista = visibles.has(el) ? 'visible' : 'hidden'
    if (el.style.visibility !== vista) el.style.visibility = vista
  }
  for (const {el,x,y,calle} of filas) {
    if (!calle || !visibles.has(el)) continue
    const posicion = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'
    if (el.style.transform !== posicion) el.style.transform = posicion
  }
}
