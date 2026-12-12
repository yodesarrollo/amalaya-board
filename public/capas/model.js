export const THEMES=[{id:'urbanismo',label:'Espacio y sombra',color:'#516d4b'},{id:'arte',label:'Arte y ambiente',color:'#af6346'},{id:'tecnologia',label:'Tecnología',color:'#426f8c'},{id:'comercio',label:'Vida comercial',color:'#946d32'}]
export const LAYERS=[
{id:'piso',theme:'urbanismo',label:'Piso continuo',note:'Explorar una superficie peatonal continua. Levantar niveles y resolver accesos antes de fijar pendientes.'},
{id:'drenaje',theme:'urbanismo',label:'Captación de lluvia',note:'Trazo conceptual de captación. Se requieren cuenca, pendientes, capacidad, descarga y mantenimiento. No garantiza ausencia de inundaciones.'},
{id:'arboles',theme:'urbanismo',label:'Árboles alternados',note:'Arbolado de la paleta municipal, con raíces, copas y floraciones por estudiar. La especie dibujada es ilustrativa. El patrón alternado se estudia en planta; aquí se muestra la sección.'},
{id:'bancas',theme:'urbanismo',label:'Bancas y descanso',note:'Ubicar mobiliario en sombra, sin interrumpir el paso. Comprobar sombra por temporada y horario.'},
{id:'murales',theme:'arte',label:'Murales sonorenses',note:'Una identidad por pasaje y autoría sonorense. Diseño ilustrativo, sin artista contratado.'},
{id:'esculturas',theme:'arte',label:'Esculturas',note:'Obras de artistas plásticos con ficha, responsable de custodia, conservación y seguro por acordar.'},
{id:'exposiciones',theme:'arte',label:'Exposiciones cambiantes',note:'Un pasaje como galería con rotación de obras y opción de venta. Definir curaduría y condiciones con cada artista.'},
{id:'huellas',theme:'arte',label:'Recorrido de botas',note:'Improntas al ras del pavimento, con un detalle ampliado en el corte. Relatos y participantes por definir. Sin relieves que dificulten caminar.'},
{id:'luces',theme:'arte',label:'Luz ambiental',note:'Iluminación por zonas y horarios. Estudiar confort visual, consumo y convivencia con los vecinos.'},
{id:'solar',theme:'tecnologia',label:'Cubierta solar',note:'Cubierta parcial, con claros para árboles. Estructura, cargas, generación y almacenamiento por dimensionar. La autonomía no está comprobada.'},
{id:'bocinas',theme:'tecnologia',label:'Bocinas',note:'Audio distribuido por zonas, sujeto a programación, horarios y operación. La ubicación es conceptual.'},
{id:'pantallas',theme:'tecnologia',label:'Pantallas',note:'Contenido cultural y publicidad con reglas de brillo, horarios y renta de espacios.'},
{id:'conectividad',theme:'tecnologia',label:'Wi-Fi y atención',note:'Internet gratuito, directorio y reporte de fallas. Requiere proveedor, atención y presupuesto de operación.'},
{id:'seguridad',theme:'tecnologia',label:'Cámaras y auxilio',note:'Videovigilancia y puntos de ayuda. Conexión con C5, personal, respuesta y privacidad requieren acuerdos.'},
{id:'terrazas',theme:'comercio',label:'Mesas frente al local',note:'Franja exterior ligada a cada fachada. El 35% es una hipótesis por revisar con anchos y circulación, no un permiso concedido.'},
{id:'venta',theme:'comercio',label:'Venta itinerante',note:'Vendedores identificados de los comercios dentro del distrito. Beneficio sin cuota adicional propuesto, sujeto a reglas y autorización.'},
{id:'marcas',theme:'comercio',label:'Marcas y coleccionables',note:'Café, ropa, cerveza, tacos y coleccionables Amalaya. Colaboraciones con comercios y artistas por acordar.'}
]
export const IDS=new Set(LAYERS.map(x=>x.id))
export function sanitize(ids){return [...new Set(ids)].filter(id=>IDS.has(id))}
export function sequence(theme='todo',mode='tema'){
 const end=THEMES.findIndex(x=>x.id===theme)
 return LAYERS.filter(x=>theme==='todo'||(mode==='acumulativo'?THEMES.findIndex(t=>t.id===x.theme)<=end:x.theme===theme)).map(x=>x.id)
}
export function decode(hash){const q=new URLSearchParams(hash.replace(/^#/,''));return {layers:sanitize((q.get('capas')||'').split(',')),background:q.get('fondo')==='foto'?'foto':'croquis',theme:THEMES.some(x=>x.id===q.get('tema'))?q.get('tema'):'todo',mode:q.get('modo')==='acumulativo'?'acumulativo':'tema'}}
export function encode(s){return new URLSearchParams({capas:sanitize(s.layers).join(','),fondo:s.background,tema:s.theme,modo:s.mode}).toString()}

// Supuestos paramétricos de estudio para estimar CAPEX preliminar del corredor.
// No equivalen a presupuesto ejecutivo ni precios unitarios de obra.
export const PARAMETRIC_UNIT_COSTS={
 piso:{modo:'metro',unitCost:14500,unitLabel:'MXN / m lineal',supuesto:'Supuesto paramétrico de estudio'},
 drenaje:{modo:'metro',unitCost:5200,unitLabel:'MXN / m lineal',supuesto:'Supuesto paramétrico de estudio'},
 arboles:{modo:'intervalo',unitCost:18500,unitLabel:'MXN / punto',supuesto:'Supuesto paramétrico de estudio'},
 bancas:{modo:'intervalo',unitCost:24000,unitLabel:'MXN / punto',supuesto:'Supuesto paramétrico de estudio'},
 murales:{modo:'fijo',unitCost:165000,unitLabel:'MXN / tramo',supuesto:'Supuesto paramétrico de estudio'},
 esculturas:{modo:'fijo',unitCost:380000,unitLabel:'MXN / tramo',supuesto:'Supuesto paramétrico de estudio'},
 exposiciones:{modo:'fijo',unitCost:140000,unitLabel:'MXN / tramo',supuesto:'Supuesto paramétrico de estudio'},
 huellas:{modo:'fijo',unitCost:95000,unitLabel:'MXN / tramo',supuesto:'Supuesto paramétrico de estudio'},
 luces:{modo:'metro',unitCost:3800,unitLabel:'MXN / m lineal',supuesto:'Supuesto paramétrico de estudio'},
 solar:{modo:'metro',unitCost:22000,unitLabel:'MXN / m lineal',supuesto:'Supuesto paramétrico de estudio'},
 bocinas:{modo:'intervalo',unitCost:26000,unitLabel:'MXN / punto',supuesto:'Supuesto paramétrico de estudio'},
 pantallas:{modo:'intervalo',unitCost:85000,unitLabel:'MXN / tótem',supuesto:'Supuesto paramétrico de estudio'},
 conectividad:{modo:'intervalo',unitCost:32000,unitLabel:'MXN / nodo',supuesto:'Supuesto paramétrico de estudio'},
 seguridad:{modo:'intervalo',unitCost:54000,unitLabel:'MXN / punto',supuesto:'Supuesto paramétrico de estudio'},
 terrazas:{modo:'fijo',unitCost:120000,unitLabel:'MXN / tramo',supuesto:'Supuesto paramétrico de estudio'},
 venta:{modo:'fijo',unitCost:75000,unitLabel:'MXN / tramo',supuesto:'Supuesto paramétrico de estudio'},
 marcas:{modo:'fijo',unitCost:90000,unitLabel:'MXN / tramo',supuesto:'Supuesto paramétrico de estudio'},
}

export const NADBANK_CRITERIA=[
 {id:'pluvial',label:'Captación pluvial',requiredAny:['drenaje'],detail:'Manejo de escurrimiento e infiltración (Captación de lluvia)'},
 {id:'sombra',label:'Isla de calor y sombra',requiredAny:['arboles','bancas'],detail:'Confort térmico con arbolado alternado o bancas'},
 {id:'energia',label:'Energía limpia',requiredAny:['solar','luces'],detail:'Generación solar parcial o iluminación eficiente'},
 {id:'movilidad',label:'Movilidad peatonal y eficiencia',requiredAny:['piso','conectividad'],detail:'Superficie peatonal continua o conectividad y atención'},
]

export function estimateCorridorCapex(selectedIds,options={}){
 const opts=options&&typeof options==='object'?options:{}
 const rawIds=selectedIds&&typeof selectedIds[Symbol.iterator]==='function'?[...selectedIds]:[]
 const ids=sanitize(rawIds)
 const hasLength=opts.lengthMeters!==undefined&&opts.lengthMeters!==null&&String(opts.lengthMeters).trim()!==''
 const rawLength=hasLength?Number(opts.lengthMeters):200
 const lengthMeters=Number.isFinite(rawLength)?Math.min(2000,Math.max(20,rawLength)):200
 const hasSpacing=opts.totemSpacing!==undefined&&opts.totemSpacing!==null&&String(opts.totemSpacing).trim()!==''
 const rawSpacing=hasSpacing?Number(opts.totemSpacing):50
 const totemSpacing=Number.isFinite(rawSpacing)&&rawSpacing>0?rawSpacing:50
 const custom=opts.customUnitCosts&&typeof opts.customUnitCosts==='object'?opts.customUnitCosts:{}

 const items=ids.map(id=>{
  const layer=LAYERS.find(x=>x.id===id)
  const spec=PARAMETRIC_UNIT_COSTS[id]
  const rawCustom=custom[id]!==undefined&&custom[id]!==null&&String(custom[id]).trim()!==''?Number(custom[id]):NaN
  const unitCost=Number.isFinite(rawCustom)&&rawCustom>=0?rawCustom:spec.unitCost
  const quantity=spec.modo==='metro'?lengthMeters:spec.modo==='intervalo'?Math.max(1,Math.ceil(lengthMeters/totemSpacing)):1
  const subtotal=Math.round(unitCost*quantity*100)/100
  return {
   id,
   label:layer?layer.label:id,
   theme:layer?layer.theme:'',
   modo:spec.modo,
   unitCost,
   quantity,
   unitLabel:spec.unitLabel,
   subtotal,
   supuesto:spec.supuesto,
  }
 })

 const totalCapex=Math.round(items.reduce((acc,it)=>acc+it.subtotal,0)*100)/100
 const capexPerMeter=lengthMeters>0?totalCapex/lengthMeters:0
 const activeSet=new Set(ids)
 const checks=NADBANK_CRITERIA.map(c=>{
  const matched=c.requiredAny.filter(req=>activeSet.has(req))
  return {
   id:c.id,
   label:c.label,
   detail:c.detail,
   requiredAny:[...c.requiredAny],
   matched,
   met:matched.length>0,
  }
 })
 const met=checks.filter(c=>c.met).length
 const total=NADBANK_CRITERIA.length
 const percent=total>0?Math.round((met/total)*100):0

 return {
  lengthMeters,
  totemSpacing,
  totalCapex,
  capexPerMeter,
  items,
  nadbank:{met,total,percent,checks},
  disclaimer:'Supuestos paramétricos de estudio; no equivale a presupuesto ejecutivo de obra.',
 }
}
