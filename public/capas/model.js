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
  const quantity=quantityByMode(spec.modo,lengthMeters,totemSpacing)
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

export function quantityByMode(modo,lengthMeters=200,totemSpacing=50){
 const len=Number.isFinite(lengthMeters)&&lengthMeters>0?lengthMeters:200
 const spacing=Number.isFinite(totemSpacing)&&totemSpacing>0?totemSpacing:50
 if(modo==='metro')return len
 if(modo==='intervalo')return Math.max(1,Math.ceil(len/spacing))
 return 1
}

// Supuestos paramétricos anuales de operación CAM, ingresos propios y matriz de atributos (Lámina 14).
export const PARAMETRIC_CAM_SPECS={
 piso:{opexAnualUnitario:420,opexModo:'metro',opexConcepto:'Limpieza profunda, hidrolavado y resane de pavimento',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Infraestructura base; sin cobro directo',responsable:'Fideicomiso PAC / Obra pública',dependencia:'Nivelación topográfica y permiso municipal de vialidad',estado:'En definición técnica'},
 drenaje:{opexAnualUnitario:280,opexModo:'metro',opexConcepto:'Desazolve de rejillas y limpieza previa a lluvias',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Mitigación pluvial y elegibilidad NADBank',responsable:'Fideicomiso PAC / Agua de Hermosillo',dependencia:'Estudio de cuenca pluvial y descarga municipal',estado:'En definición técnica'},
 arboles:{opexAnualUnitario:2400,opexModo:'intervalo',opexConcepto:'Riego por goteo, poda formativa y sanidad vegetal',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Confort térmico; extiende horas de estadía peatonal',responsable:'Fideicomiso PAC / Parques y Jardines',dependencia:'Paleta vegetal nativa y red de riego por tramo',estado:'Listo para piloto 60 días'},
 bancas:{opexAnualUnitario:1500,opexModo:'intervalo',opexConcepto:'Limpieza diaria, sellador y reposición de herrajes',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Amenidad pública sin cobro directo',responsable:'Fideicomiso PAC (CAM operativo)',dependencia:'Ubicación en sombra sin obstruir circulación libre',estado:'Listo para piloto 60 días'},
 murales:{opexAnualUnitario:28000,opexModo:'fijo',opexConcepto:'Sellador antigrafiti y retoque anual con artistas',ingresoAnualUnitario:18000,ingresoModo:'fijo',ingresoConcepto:'Patrocinio cultural o adopta-un-mural',responsable:'Comité cultural / Artistas locales',dependencia:'Curaduría por pasaje y anuencia de propietarios de fachada',estado:'Listo para piloto 60 días'},
 esculturas:{opexAnualUnitario:36000,opexModo:'fijo',opexConcepto:'Conservación, seguro de obra y limpieza especializada',ingresoAnualUnitario:12000,ingresoModo:'fijo',ingresoConcepto:'Mecenazgo y placas de patrocinio cultural',responsable:'Fideicomiso PAC / Alianza artística',dependencia:'Contrato de custodia, anclaje estructural y seguro',estado:'En definición técnica'},
 exposiciones:{opexAnualUnitario:48000,opexModo:'fijo',opexConcepto:'Curaduría rotativa, montaje y seguros temporales',ingresoAnualUnitario:30000,ingresoModo:'fijo',ingresoConcepto:'Comisión por venta y patrocinio de exhibición',responsable:'Foro / Curaduría y Fideicomiso PAC',dependencia:'Calendario rotativo y condiciones con artistas',estado:'Listo para piloto 60 días'},
 huellas:{opexAnualUnitario:14000,opexModo:'fijo',opexConcepto:'Limpieza y nivelación de placas conmemorativas',ingresoAnualUnitario:18000,ingresoModo:'fijo',ingresoConcepto:'Patrocinio de placas al ras sin tropiezos',responsable:'Comité de identidad Amalaya',dependencia:'Reglamento de accesibilidad al ras del pavimento',estado:'En definición técnica'},
 luces:{opexAnualUnitario:310,opexModo:'metro',opexConcepto:'Consumo nocturno, reemplazo de luminarias y control',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Extiende horario comercial nocturno',responsable:'Fideicomiso PAC / Alumbrado municipal',dependencia:'Contrato de suministro y estudio de confort visual',estado:'En definición técnica'},
 solar:{opexAnualUnitario:450,opexModo:'metro',opexConcepto:'Limpieza de paneles, inversores y estructura',ingresoAnualUnitario:240,ingresoModo:'metro',ingresoConcepto:'Ahorro energético neto / cesión CFE estimada',responsable:'Fideicomiso PAC / Proveedor solar',dependencia:'Memoria de cálculo estructural e interconexión CFE',estado:'En definición técnica'},
 bocinas:{opexAnualUnitario:3600,opexModo:'intervalo',opexConcepto:'Programación de audio, licencias y soporte técnico',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Ambientación cultural sin cobro directo',responsable:'Operación del corredor Amalaya',dependencia:'Reglamento de decibeles y horarios con vecinos',estado:'Listo para piloto 60 días'},
 pantallas:{opexAnualUnitario:14500,opexModo:'intervalo',opexConcepto:'Gestión de pauta, conectividad, energía y refacciones',ingresoAnualUnitario:28000,ingresoModo:'intervalo',ingresoConcepto:'Renta de espacios publicitarios en tótems',responsable:'Fideicomiso PAC / Operador comercial',dependencia:'Licencia municipal de anuncios y límite de brillo',estado:'Requiere convenio municipal'},
 conectividad:{opexAnualUnitario:7200,opexModo:'intervalo',opexConcepto:'Enlace de fibra/Wi-Fi, soporte y directorio digital',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Atrae registro al directorio de comercios adheridos',responsable:'Fideicomiso PAC / Proveedor telecom',dependencia:'Contrato ISP y portal de directorio de locales',estado:'Listo para piloto 60 días'},
 seguridad:{opexAnualUnitario:9600,opexModo:'intervalo',opexConcepto:'Monitoreo, enlace de botones de auxilio y soporte',ingresoAnualUnitario:0,ingresoModo:'fijo',ingresoConcepto:'Percepción segura y coordinación institucional',responsable:'Fideicomiso PAC + Municipio / C5',dependencia:'Convenio de enlace C5 y aviso de privacidad',estado:'Requiere convenio municipal'},
 terrazas:{opexAnualUnitario:42000,opexModo:'fijo',opexConcepto:'Ordenamiento de franja exterior, limpieza y supervisión',ingresoAnualUnitario:84000,ingresoModo:'fijo',ingresoConcepto:'Derecho de uso de terraza frente a local adherido',responsable:'Comercios adheridos / Fideicomiso PAC',dependencia:'Permiso municipal de vía pública y libre tránsito ≥ 1.5 m',estado:'Requiere regla en Fideicomiso'},
 venta:{opexAnualUnitario:32000,opexModo:'fijo',opexConcepto:'Gafetes, verificación de padrón y limpieza de puntos',ingresoAnualUnitario:24000,ingresoModo:'fijo',ingresoConcepto:'Activaciones y eventos temporales autorizados',responsable:'Fideicomiso PAC (Padrón activo)',dependencia:'Reglamento interior: solo comercios adheridos vigentes',estado:'Requiere regla en Fideicomiso'},
 marcas:{opexAnualUnitario:60000,opexModo:'fijo',opexConcepto:'Gestión de licencias, diseño y operación de coleccionables',ingresoAnualUnitario:96000,ingresoModo:'fijo',ingresoConcepto:'Regalías de coleccionables y colaboraciones Amalaya',responsable:'Comité comercial / Marca Amalaya',dependencia:'Acuerdos de marca compartida con comercios y artistas',estado:'Requiere regla en Fideicomiso'},
}

export const FIDEICOMISO_BENEFICIOS=[
 {id:'regla_activa',titulo:'Regla de ruta activa',regla:'La venta en calle, terrazas y activaciones culturales son exclusivas para comercios adheridos al Fideicomiso PAC.',impacto:'Evita aprovechamiento gratuito sin cuota CAM y alinea incentivos del corredor.'},
 {id:'ventanilla_unica',titulo:'Ventanilla de permisos y terraza',regla:'Gestión coordinada de franja de mesas, horarios y permisos de vía pública bajo criterios comunes.',impacto:'Reduce fricción administrativa individual ante Ayuntamiento.'},
 {id:'marca_distrito',titulo:'Visibilidad y directorio del corredor',regla:'Presencia prioritaria en directorio web, tótems digitales, eventos ancla y activaciones de temporada.',impacto:'Convierte el flujo peatonal en consumo medible por local.'},
 {id:'mantenimiento_cam',titulo:'Estándar CAM garantizado',regla:'Limpieza, riego de arbolado, iluminación y vigilancia operando con presupuesto transparente.',impacto:'Protege la plusvalía y evita el deterioro tras la inauguración.'},
 {id:'antiespeculacion',titulo:'Cláusula anti-especulación',regla:'Condiciones de ocupación activa y plazos de desarrollo para frenar lotes ociosos dentro del perímetro.',impacto:'Impide que la inversión del corredor premie únicamente la especulación pasiva.'},
]

export function estimateCorridorOperations(selectedIds,options={}){
 const opts=options&&typeof options==='object'?options:{}
 const capex=estimateCorridorCapex(selectedIds,opts)
 const rawLocales=opts.localesAdheridos!==undefined&&opts.localesAdheridos!==null&&String(opts.localesAdheridos).trim()!==''?Number(opts.localesAdheridos):12
 const localesAdheridos=Number.isFinite(rawLocales)?Math.min(500,Math.max(0,Math.round(rawLocales))):12
 const rawCuota=opts.cuotaMensualCam!==undefined&&opts.cuotaMensualCam!==null&&String(opts.cuotaMensualCam).trim()!==''?Number(opts.cuotaMensualCam):4500
 const cuotaMensualCam=Number.isFinite(rawCuota)?Math.min(200000,Math.max(0,rawCuota)):4500

 const matrizAtributos=capex.items.map(item=>{
  const cam=PARAMETRIC_CAM_SPECS[item.id]
  const opexCantidad=quantityByMode(cam.opexModo,capex.lengthMeters,capex.totemSpacing)
  const opexAnual=Math.round(cam.opexAnualUnitario*opexCantidad*100)/100
  const ingresoCantidad=quantityByMode(cam.ingresoModo,capex.lengthMeters,capex.totemSpacing)
  const ingresoAnual=Math.round(cam.ingresoAnualUnitario*ingresoCantidad*100)/100
  return {
   id:item.id,
   label:item.label,
   theme:item.theme,
   responsable:cam.responsable,
   dependencia:cam.dependencia,
   estado:cam.estado,
   capexSubtotal:item.subtotal,
   opexModo:cam.opexModo,
   opexCantidad,
   opexAnualUnitario:cam.opexAnualUnitario,
   opexAnual,
   opexConcepto:cam.opexConcepto,
   ingresoModo:cam.ingresoModo,
   ingresoCantidad,
   ingresoAnualUnitario:cam.ingresoAnualUnitario,
   ingresoAnual,
   ingresoConcepto:cam.ingresoConcepto,
  }
 })

 const opexAnual=Math.round(matrizAtributos.reduce((acc,r)=>acc+r.opexAnual,0)*100)/100
 const ingresosPropiosAnuales=Math.round(matrizAtributos.reduce((acc,r)=>acc+r.ingresoAnual,0)*100)/100
 const aportacionCamAnual=Math.round(localesAdheridos*cuotaMensualCam*12*100)/100
 const ingresosTotalesAnuales=Math.round((ingresosPropiosAnuales+aportacionCamAnual)*100)/100
 const balanceOperativoAnual=Math.round((ingresosTotalesAnuales-opexAnual)*100)/100
 const coberturaOpexPct=opexAnual>0?Math.round((ingresosTotalesAnuales/opexAnual)*1000)/10:(ingresosTotalesAnuales>0?100:0)
 const opexNetoCam=Math.max(0,opexAnual-ingresosPropiosAnuales)
 const cuotaEquilibrioMensualPorLocal=localesAdheridos>0?Math.round((opexNetoCam/(localesAdheridos*12))*100)/100:0

 return {
  lengthMeters:capex.lengthMeters,
  totemSpacing:capex.totemSpacing,
  localesAdheridos,
  cuotaMensualCam,
  opexAnual,
  ingresosPropiosAnuales,
  aportacionCamAnual,
  ingresosTotalesAnuales,
  balanceOperativoAnual,
  coberturaOpexPct,
  cuotaEquilibrioMensualPorLocal,
  beneficiosFideicomiso:FIDEICOMISO_BENEFICIOS,
  matrizAtributos,
  reglaFideicomiso:FIDEICOMISO_BENEFICIOS[0].regla,
  disclaimer:'Supuestos paramétricos de operación CAM e ingresos propios; sujetos a reglamento del Fideicomiso PAC.',
 }
}
