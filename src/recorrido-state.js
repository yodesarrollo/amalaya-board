export function rumboRuta(points, index) {
  const a = points[index === points.length - 1 ? index - 1 : index]
  const b = points[index === points.length - 1 ? index : index + 1]
  if (!a || !b) return 0
  return (Math.atan2((b.lng-a.lng)*97200, (b.lat-a.lat)*110950)*180/Math.PI+360)%360
}
const RUMBOS_REFERENCIA = new Map([
  ['XLuGJnj_XmtAuKd4eXeTDw', 185], // OB-01 · P02, fachada hacia el sur
  ['Apyr0uKeZr_XWmfLfLeBjQ', 185], // OB-02 · P03, fachada hacia el sur
])
export function rumboConsulta(route, index) {
  const point = route?.puntos?.[index]
  if (!point) return 0
  if (Number.isFinite(point.headingDegrees)) return (point.headingDegrees + 360) % 360
  return RUMBOS_REFERENCIA.get(point.id) ?? rumboRuta(route.puntos, index)
}
export function mensajeRecorrido(data, routes) {
  if (data?.tipo !== 'recorrido360') return null
  const ruta = routes.find(r => r.id === data.ruta)
  const index = ruta?.puntos.findIndex(p => p.id === data.punto)
  return index >= 0 ? { routeId: ruta.id, index } : null
}
// Un círculo del mapa trae {ruta, punto}; si la ruta no viene o ya no existe,
// el punto manda (sus IDs son únicos entre rutas).
export function buscarPunto(routes, routeId, pointId) {
  if (!pointId) return null
  const candidatas = [routes.find(r => r.id === routeId), ...routes].filter(Boolean)
  for (const ruta of candidatas) {
    const index = ruta.puntos.findIndex(p => p.id === pointId)
    if (index >= 0) return { routeId: ruta.id, index }
  }
  return null
}
// Vecino del punto dentro de su ruta: null en los extremos (no da la vuelta).
export function vecinoRecorrido(route, index, delta) {
  const destino = index + delta
  const punto = route?.puntos?.[destino]
  return punto && destino >= 0 ? { index: destino, punto, etiqueta: punto.clave || `P${String(destino + 1).padStart(2, '0')}` } : null
}
export function urlPanorama(base, route, point) {
  const q = new URLSearchParams({ embed:'1', portal:'1', r:route.id, p:point.id })
  return `${base}recorrido/?${q}`
}
export const PLAN = [
  ['01', 'Medir el territorio', 'Chihuahua y Garmendia, dentro de las rutas Amalaya. Sección por lado, cruces y alturas; aprobar una cuadra a la vez.'],
  ['02', 'Definir la transformación', 'Acordar el proyecto de espacio público y los volúmenes. Sustituir el ensayo de sombra por elementos aprobados.'],
  ['03', 'Producir los pares 360', 'Misma posición, rumbo y horizonte para actual y propuesta. Vincular cada render con su ID original y registrar su revisión.'],
  ['04', 'Afinar la experiencia', 'Materiales y sombras, navegación táctil, colisiones y carga por cercanía. Medir fluidez y memoria en móvil antes de ampliar.'],
]
