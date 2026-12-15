// La agrupación cambia la navegación, nunca concede permisos.
export const areas = [
  { id:'explorar', titulo:'Explorar', icono:'map', ids:['mapa'] },
  { id:'amalaya', titulo:'Amalaya', icono:'route', ids:['calles','capas'] },
  { id:'proyecto', titulo:'Proyecto', icono:'building', ids:['presentacion','recintos','modelos','finanzas','reporte'] },
  { id:'gestion', titulo:'Gestión', icono:'grid', ids:['resumen','plan','predios','seguimiento','observatorio','sistema','ayuda'] }
]

export function areasDisponibles(secciones) {
  return areas.map(area => {
    const opciones = area.ids.map(id => secciones.find(s => s.id === id)).filter(Boolean)
    if (area.id === 'amalaya' && secciones.some(s => s.id === 'mapa')) {
      opciones.unshift({id:'calles',label:'Comparar una calle',icon:'route'})
    }
    return {...area, opciones}
  }).filter(area => area.opciones.length)
}
