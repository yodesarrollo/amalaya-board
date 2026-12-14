// Dos paneles con una sola pose. Street View oficial recibe órdenes por URL.
// La referencia del archivo utiliza el mismo proyector del recorrido existente.
import {panoramaPixels} from './panorama-ligero.js'
import {vistasFachada,referenciasGuerrero} from './fachadas-pac.js'
const el=Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,e]))
const frame=document.querySelector('iframe')
const url=new URL(location.href), q=url.searchParams
const rad=Math.PI/180
const redondear=x=>Math.round(x*10)/10
const normal=x=>redondear((x%360+360)%360)%360
const acotar=(x,a,b)=>Math.max(a,Math.min(b,x))
const numero=(nombre,base)=>q.has(nombre)&&Number.isFinite(Number(q.get(nombre)))?Number(q.get(nombre)):base
const options=(n,pares)=>n.replaceChildren(...pares.map(([v,t])=>new Option(t,v)))
const mostrar=(c,texto)=>{c.textContent=texto;c.hidden=!texto}
const leer=async res=>{if(!res.ok)throw Error('No disponible');return res.json()}
const [registro,config]=await Promise.all([
  fetch('./camaras-pac.json').then(leer).catch(()=>null),
  fetch('./embed-web.json').then(leer).catch(()=>({}))
])
if(!registro?.camaras?.length){
  el.nombre.textContent='Inventario pendiente'
  el.aviso.textContent='No se pudo abrir el inventario de cámaras. Recarga o vuelve al recorrido.'
  for(const n of document.querySelectorAll('button,select,input'))n.disabled=true
  for(const n of [el.sinFoto,el.sinModelo])mostrar(n,'Sin datos de cámara')
}else iniciar(registro)

function iniciar({camaras,unidades,piloto,pilotoOrdinal}){
  const index=new Map(camaras.map(c=>[c.id,c]))
  const nombres={'R-000':'Serdán','R-001':'Guerrero','R-002':'Tumbado','R-003':'Tirado'}
  const opciones=[['pilotos','Pilotos'],...Object.entries(nombres),['pares','Con ambas vistas'],['sitios','Sitios del PAC'],['miradas','Miradas'],['edificios','139 unidades']]
  const grupos=new Map(opciones.map(([id])=>[id,[]]))
  for(const c of camaras){
    grupos.get(c.archivo?c.id.split('/')[0]:c.id.startsWith('S')?'sitios':'miradas').push(c)
    if(c.modelo&&c.pano)grupos.get('pares').push(c)
  }
  // Estas cámaras sólo amplían el selector. No cambian el inventario ni
  // convierten el sitio de referencia en un punto transitable o en un par.
  const fachadas=[]
  for(const [id,fachada,heading,pitch,fov] of vistasFachada){
    const sitio=index.get(id)
    if(!sitio?.pano||sitio.motivo!=='fuera')continue
    const modelo={lat:sitio.lat,lng:sitio.lng,desvioM:0,fija:true}
    fachadas.push({...sitio,fachada,heading,pitch,fov,modelo})
  }
  if(fachadas.length){
    opciones.push(['fachadas','Fachadas del entorno'])
    grupos.set('fachadas',fachadas)
    const fijas=new Map(fachadas.map(c=>[c.id,c]))
    grupos.set('sitios',grupos.get('sitios').map(c=>fijas.get(c.id)||c))
  }
  // Un panorama puede mostrar dos frentes distintos. Estos encuadres
  // conservan por separado las direcciones del recorrido general.
  const sitios=new Map(grupos.get('sitios').map(c=>[c.id,c]))
  // Fotografías de contraste del extremo norte, fuera de los 1,165 sitios.
  for(const [id,lat,lng,pano] of referenciasGuerrero){
    sitios.set(id,{id,lat,lng,pano,fachada:'Guerrero y Noriega',modelo:{lat,lng,fija:true,desvioM:0}})
  }
  // Solo en Patios y cubiertas. La posición de la panorámica puede diferir
  // del ancla de ruta. Si cambia el panorama, volver a la posición original.
  for(const [id,lat,lng,pano] of [
    ['S0077',29.0776558,-110.9492855,'nCm0675qqofY1QpWFKAxcw'],
    ['S0303',29.0740415,-110.9557756,'pga0JXKRAtTq5h7DIzR2wA'],
    ['S0297',29.073868,-110.9560153,'3HzOL2u2ibrBapyFT_IYfg'],
    ['S0294',29.0736006,-110.9559712,'QOfEqp-DQA0ZEW9PZp5a6Q'],
    ['S0293',29.0735103,-110.9559369,'rBZ9Z50xlCSheVt9u-hSaw'],
    ['S0266',29.0734951,-110.9557601,'GyWVmRqRM9WwYzYetAITYw'],
  ]){
    const sitio=sitios.get(id)
    if(sitio?.pano!==pano||!sitio.modelo?.fija)continue
    sitios.set(id,{...sitio,lat,lng,centroFoto:true,modelo:{...sitio.modelo,lat,lng}})
  }
  const visitas=[
    ['S0427','C08','Esquina de Sufragio Efectivo',32],
    ['S0428','C08','Cubierta junto al portón',335],
    ['S0481','C08','Costado poniente',126],
    ['S0031','C42','Leona Vicario · Yáñez',83],
    ['S0061','C42','Plutarco Elías Calles',355],
    ['S0054','C42','Anexo de García Morales',266],
    ['S0859','C76','Cubiertas de Pedro Moreno',264],
    ['S0858','C76','Barda y techumbres',239],
    ['S0401','C76','Anexos de Allende',86],
    ['S0402','C76','Frente sur de Allende',72],
    ['G35-1','C35','Comercios de Guerrero',84,5],
    ['G35-2','C35','Patio tras la barda',84,7],
    ['G35-3','C35','Esquina de Noriega',35,5],
    ['G35-4','C35','Frente de Noriega',355,13],
    ['S0048','C44','Parque Leona Vicario',86,3],
    ['S0050','C44','Cerchas del parque',115,3],
    ['S0075','C45','Barda de Arista',8,5],
    ['S0077','C45','Casa de dos plantas',7,11],
    ['S0078','C45','Patio y portón',7,3],
    ['S0079','C45','Casa 11',7,4],
    ['S0082','C45','Cochera de Arista',7,5],
    ['S0085','C45','Porche en esquina',311,5],
    ['S0344','C68','Portada de Paliza',173,3],
    ['S0914','C68','Arcos de Pedro Moreno',264,4],
    ['S0237','C68','Acceso de Hoeffer',354,3],
    ['S1018','C68','Rejas de Allende',85,3],
    ['S0339','C69','Estacionamiento de Paliza',182,6],
    ['S0340','C69','Acceso en chaflán',219,7],
    ['S1017','C69','Reja de Allende',261,6],
    ['S1019','C69','Café y recercos',265,7],
    ['S1021','C69','Terraza de la esquina',265,10],
    ['S0622','C69','Casa de Hoeffer',355,6],
    ['S0303','C74','Balcones de Bavispe',209,10],
    ['S0297','C74','Portada y balcones',98,14],
    ['S0294','C74','Arcos de Pino Suárez',83,11],
    ['S0293','C74','Esquina de Oposura',42,9],
    ['S0266','C74','Rejas de Oposura',11,10],
    // Parque y frentes en torno a Hoeffer. Una fecha antigua se señala en la toma.
    ['S0970','C44','Jardineras de la plaza',6,2],
    ['S0973','C44','Cancha y gradas',329,3],
    ['S0029','C44','Lado de Yáñez',261,3],
    ['S0046','C44','Módulo y pérgola',80,3],
    ['S0232','C70','Paliza y Ocampo',139,7],
    ['S1158','C70','Puerta con arco',174,7],
    ['S1161','C70','Portada de Paliza',174,6],
    ['S1163','C70','Balaustrada',174,10],
    ['S0927','C70','Locales de Comonfort',264,6],
    ['S0839','C70','Acceso de Hoeffer · 2018',354,4],
    ['S0840','C73','Esquina de Hoeffer · 2022',145,9],
    ['S0838','C73','Alero de teja · 2022',174,4],
    ['S0836','C73','Pilastras de Hoeffer · 2022',174,6],
    ['S1022','C73','Inicio de Tehuantepec',30,5],
    ['S1024','C73','Café y ventana enrejada',354,4],
    ['S1025','C73','Barda y vano',354,3],
    ['S1028','C73','Remate de Tehuantepec',354,3],
  ].flatMap(([id,cuadra,frente,heading,pitch=3])=>{
    const s=sitios.get(id)
    if(!s?.pano||!s.modelo)return []
    return [{...s,cuadra,frente,heading,pitch,fov:85}]
  })
  if(visitas.length){
    opciones.push(['cuadras','Patios y cubiertas'])
    grupos.set('cuadras',visitas)
  }
  grupos.set('pilotos',[index.get(piloto),index.get(pilotoOrdinal)])
  for(const u of unidades){
    const cam=index.get(u.camara)
    grupos.get('edificios').push({...cam,id:u.camara||'sin-camara',u,heading:u.heading??cam?.heading??0,pitch:u.pitch??0})
  }
  const getId=c=>c.u?'U'+c.u.numero:c.id
  const etiqueta=c=>c.frente?c.cuadra+' · '+c.frente:c.u?c.u.cuadra+' · '+c.u.numero+' / '+c.u.edificio:c.id===piloto?'C18 · R-001 / P14':c.id===pilotoOrdinal?'C24 · P014 · Cuadra 18':c.id+' · '+(c.fachada||c.calle||nombres[c.id.split('/')[0]]||'Mirada')
  options(el.grupo,opciones)
  const primera=grupos.get(q.get('grupo'))?.[0]
  const id=q.get('id')||(primera?getId(primera):piloto)
  const grupo=opciones.map(o=>o[0]).find(g=>g===q.get('grupo')&&grupos.get(g).some(c=>getId(c)===id))
    ||(index.get(id)?.archivo?id.split('/')[0]:index.has(id)?id[0]==='S'?'sitios':'miradas':null)
    ||opciones.map(o=>o[0]).find(g=>grupos.get(g).some(c=>getId(c)===id))||'pilotos'
  const insertable=/^AIza[\w-]{35}$/.test(config.embed||'')
  let c,lista,i,h,pitch,fov,modo='doble',foto,turno=0,timer,repintado,ultimo='',entrada,motor
  let fuente=q.get('fuente')==='google'?'google':'archivo'
  const control={value:'calle'}, vida=new AbortController()
  const almacenamiento='amalaya.cotejos.v1'
  const fuentes=()=>el.fuente.value==='archivo'
  const pose=()=>({heading:h,pitch,fov})
  function colocarGrupo(g,destino,primera=false){
    el.grupo.value=g
    lista=grupos.get(g)
    options(el.punto,lista.map((a,j)=>[j,etiqueta(a)+(a.fachada?' · Vista fija':!a.modelo?' · Sin 3D':!a.pano?' · Sin foto':'')]))
    escoger(Math.max(0,lista.findIndex(x=>getId(x)===destino)),primera)
  }
  function enlazar(){
    const busqueda=new URLSearchParams({grupo:el.grupo.value,id:getId(c),h,pitch,fov,vista:modo,version:el.version.value,fuente:el.fuente.value})
    el.informe.hidden=c.id.startsWith('G35-')
    el.informe.href='./informe-pac.html?camara='+encodeURIComponent(c.id)
    if(c.u)busqueda.set('toma',el.angulo.value)
    if(q.has('volver'))busqueda.set('volver',q.get('volver'))
    history.replaceState(null,'','?'+busqueda)
    const maps=new URL('https://www.google.com/maps/@')
    maps.search=new URLSearchParams({api:1,map_action:'pano',viewpoint:[c.lat,c.lng],...pose()})
    if(c.pano)maps.searchParams.set('pano',fuentes()?c.archivo:c.pano)
    el.maps.href=maps.href
    el.maps.hidden=!c.pano
    const salida=new URL('./sitios.html',location.href)
    if(c.lat!=null){
      salida.searchParams.set('p',c.archivo||c.id)
      if(c.archivo)salida.searchParams.set('r',c.id.split('/')[0])
      if(q.get('volver')==='mapa'||!c.modelo&&!c.pano)salida.searchParams.set('mapa',c.archivo?'anclas':c.id[0]==='P'?'miradas':'sitios')
      else salida.searchParams.set('vista',q.get('volver')==='360'&&c.pano||!c.modelo||c.fachada?'360':'3d')
    }
    if(!q.has('volver') || q.get('volver')==='mapa'){
      salida.searchParams.delete('vista')
      salida.searchParams.set('mapa','todo')
    }
    if(c.u){
      salida.search = new URLSearchParams({mapa:'todo',p:getId(c)})
    }
    el.volver.href=c.frente?'../?seccion=mapa&pac=todo&cuadra='+c.cuadra:salida.href
    el.volver.setAttribute('aria-label',c.frente?'Volver a '+c.cuadra+' en el mapa':'Volver al recorrido')
  }
  function aviso(){
    const partes=[]
    if(c.u)partes.push(c.id+' · Dirección estimada')
    if(el.grupo.value==='pilotos')partes.push('Pilotos distintos · 102 m entre puntos')
    if(['pares','sitios','edificios','miradas','cuadras'].includes(el.grupo.value)&&i>0){
      const a=lista[i-1]
      const d=Math.hypot((a.lat-c.lat)*110950,(a.lng-c.lng)*97200)
      if(d>25)partes.push('Salto de '+Math.round(d)+' m desde el anterior')
    }
    if(c.modelo?.desvioM)partes.push('3D desplazado '+c.modelo.desvioM+' m')
    if(!c.centroFoto&&!fuentes()&&c.sustitucionM)partes.push('Foto cercana a '+c.sustitucionM+' m')
    if(!c.pano||!c.modelo)partes.push('Sin par completo · evidencia insuficiente')
    else if(fuentes())partes.push('Arrastra cualquiera de las vistas · Archivo de Google Street View'+(c.fecha?' · '+c.fecha:''))
    else partes.push('Gira desde el modelo o los controles. Si mueves Google por separado, pulsa Centrar.')
    if(c.id===piloto&&el.version.value!=='previa')partes.push('Esquina C22 estimada')
    if(!c.fachada && c.modelo && modo!=='foto' && ['calle','propuesta','v192'].includes(el.version.value))partes.push('Fachadas del entorno estimadas')
    if(c.modelo && modo!=='foto' && el.version.value==='v192')partes.unshift('Luz de #192 con la geometría actual')
    if(c.fachada)partes.unshift('Vista fija · fuera de la caminata · fachada y calle estimadas')
    if(el.version.value==='propuesta')partes.push('Mobiliario propuesto')
    el.aviso.textContent=partes.join(' · ')
  }
  function solicitarMotor(){
    if(!entrada)entrada=import('./calle-ligera.js').then(m=>m.iniciarLigera(el.modelo3d,control,()=>{},vida.signal,true))
      .then(x=>{motor=x;pintar3d()}).catch(()=>{entrada=null;mostrar(el.sinModelo,'No se pudo abrir el modelo. Usa Centrar para reintentar.')})
  }
  function pintar3d(){
    if(el.der.hidden)return
    if(!c.modelo){mostrar(el.sinModelo,c.motivo==='fuera'?'Fuera de la extensión del modelo':'Sin cámara 3D despejada en este punto');return}
    if(!motor){mostrar(el.sinModelo,'Preparando el modelo…');solicitarMotor();return}
    mostrar(el.sinModelo,'')
    control.value=el.version.value==='propuesta'?'calle':el.version.value
    motor.ambiente(el.version.value==='propuesta')
    motor(c.modelo,h,pose())
  }
  function pintarFoto(moviendo=false){
    const lienzo=el.pano
    if(!foto||el.izq.hidden||!fuentes()||!lienzo.clientWidth)return
    cancelAnimationFrame(repintado)
    repintado=requestAnimationFrame(()=>{
      if(!foto||el.izq.hidden||!fuentes()||!lienzo.clientWidth||!lienzo.clientHeight)return
      const k=Math.min(devicePixelRatio,(moviendo?430:1080)/Math.max(lienzo.clientWidth,lienzo.clientHeight))
      const w=Math.max(1,Math.round(lienzo.clientWidth*k)),alto=Math.max(1,Math.round(lienzo.clientHeight*k))
      if(lienzo.width!==w||lienzo.height!==alto){lienzo.width=w;lienzo.height=alto}
      const pix=panoramaPixels(foto,w,alto,h*rad,pitch*rad,fov)
      lienzo.getContext('2d').putImageData(new ImageData(pix,w,alto),0,0)
      mostrar(el.sinFoto,'')
    })
  }
  async function cargarFoto(){
    const token=++turno
    foto=null
    frame.hidden=true;frame.removeAttribute('src');ultimo=''
    el.pano.hidden=!fuentes()
    if(el.izq.hidden)return
    if(!c.pano){mostrar(el.sinFoto,'Sin panorama confirmado para este punto');return}
    if(!fuentes()){actualizarGoogle();return}
    mostrar(el.sinFoto,'Abriendo archivo 360°…')
    try{
      const img=new Image()
      img.src=encodeURIComponent(c.archivo)+'.jpg'
      await img.decode()
      if(token!==turno)return
      const aux=document.createElement('canvas')
      aux.width=img.naturalWidth;aux.height=img.naturalHeight
      const ctx=aux.getContext('2d')
      ctx.drawImage(img,0,0)
      foto=ctx.getImageData(0,0,aux.width,aux.height)
      aux.width=aux.height=1
      pintarFoto()
    }catch{if(token===turno)mostrar(el.sinFoto,'Archivo no disponible. Consulta la referencia en Google Maps.')}
  }
  function actualizarGoogle(){
    if(el.izq.hidden||fuentes()||!c.pano)return
    if(!insertable){mostrar(el.sinFoto,'La inserción requiere el dominio configurado. Abre esta toma en Google Maps.');return}
    const parametros=new URLSearchParams({pano:c.pano,...pose()})
    if(parametros.toString()===ultimo)return
    ultimo=parametros.toString()
    frame.hidden=false
    mostrar(el.sinFoto,'')
    parametros.set('key',config.embed)
    frame.src='https://www.google.com/maps/embed/v1/streetview?'+parametros
  }
  function actualizar(moviendo=false){
    clearTimeout(timer)
    el.rumbo.value=h;el.pitch.value=pitch;el.fov.value=fov
    el.rumboTxt.textContent='Rumbo '+h+'°'
    el.pitchTxt.textContent='Inclinación '+pitch+'°'
    el.fovTxt.textContent='Apertura '+fov+'°'
    pintar3d();pintarFoto(moviendo)
    if(moviendo)timer=setTimeout(()=>{enlazar();pintarFoto();actualizarGoogle()},280)
    else {enlazar();actualizarGoogle()}
  }
  function vista(v){
    modo=['doble','foto','modelo'].includes(v)?v:'doble'
    aviso()
    for(const key of ['doble','foto','modelo'])el[key].setAttribute('aria-pressed',String(key===modo))
    el.izq.hidden=modo==='modelo'
    el.der.hidden=modo==='foto'
    if(!el.izq.hidden&&!foto&&frame.hidden)cargarFoto()
    actualizar()
  }
  function centrar(inicial=false){
    h=normal(inicial?numero('h',c.heading):c.heading)
    pitch=redondear(acotar(inicial?numero('pitch',c.pitch):c.pitch,-70,70))
    fov=redondear(acotar(inicial?numero('fov',c.fov??80):c.fov??80,30,100))
    ultimo=''
  }
  function escoger(j,inicial=false,alternativa=0){
    if(!lista[j])return
    i=j;c=lista[i]
    el.angulo.hidden=!c.u
    if(c.u){
      const u=c.u,tomas=[u,...u.alternativas]
      const n=acotar(Math.trunc(inicial?numero('toma',0):alternativa),0,tomas.length-1)
      const t=tomas[n]
      options(el.angulo,tomas.map((a,k)=>[k,(k+1)+'/'+tomas.length+' · '+a.camara]))
      el.angulo.value=n
      el.angulo.disabled=tomas.length<2
      c={...index.get(t.camara),u,heading:t.heading,pitch:t.pitch??0}
    }
    el.punto.value=i
    el.prev.disabled=!i;el.next.disabled=i===lista.length-1
    el.nombre.textContent=[etiqueta(c),[i+1,lista.length].join(' / ')].join(' · ')
    el.fuente.options[0].disabled=!c.archivo
    el.fuente.value=c.archivo?fuente:'google'
    el.fuente.disabled=!c.archivo
    if(inicial&&['calle','v192','v191','v189','v188','v186','previa','propuesta'].includes(q.get('version')))el.version.value=q.get('version')
    for(const op of el.version.options){
      op.disabled=op.hidden=Boolean(c.fachada)&&!op.hasAttribute('data-fija')
    }
    if(el.version.selectedOptions[0]?.disabled)el.version.value='calle'
    centrar(inicial)
    ++turno;foto=null;frame.hidden=true;frame.removeAttribute('src')
    vista(inicial?q.get('vista'):modo)
  }
  function cambios(){
    h=normal(+el.rumbo.value);pitch=redondear(+el.pitch.value);fov=redondear(+el.fov.value)
    actualizar(true)
  }
  for(const rango of [el.rumbo,el.pitch,el.fov]){
    rango.oninput=cambios
    rango.onchange=()=>actualizar()
  }
  el.grupo.onchange=()=>colocarGrupo(el.grupo.value,getId(c))
  el.angulo.onchange=()=>escoger(i,false,+el.angulo.value)
  el.punto.onchange=()=>escoger(+el.punto.value)
  el.prev.onclick=()=>escoger(i-1);el.next.onclick=()=>escoger(i+1)
  el.fuente.onchange=()=>{fuente=el.fuente.value;aviso();cargarFoto();actualizar()}
  el.version.onchange=()=>{aviso();actualizar()}
  for(const key of ['foto','doble','modelo'])el[key].onclick=()=>vista(key)
  el.alternar.onclick=()=>vista(modo==='foto'?'modelo':'foto')
  el.centrar.onclick=()=>{centrar();if(!foto&&fuentes())cargarFoto();actualizar()}
  el.giroI.onclick=()=>{h=normal(h-15);actualizar()}
  el.giroD.onclick=()=>{h=normal(h+15);actualizar()}
  // Misma proyección horizontal al girar cualquiera de los dos lienzos.
  for(const lienzo of [el.pano,el.modelo3d]){
    Camara360.gestos(lienzo,()=>({yaw:h*rad,pitch:pitch*rad,apertura:fov}),s=>{
      h=normal(s.yaw/rad);pitch=redondear(acotar(s.pitch/rad,-70,70))
      fov=redondear(acotar(s.apertura,30,100))
      actualizar(true)
    },null,true)
  }
  addEventListener('keydown',e=>{
    if(el.revision.open||/INPUT|SELECT|BUTTON|TEXTAREA|A/.test(e.target.tagName))return
    const accion={' ':el.alternar,ArrowLeft:el.giroI,ArrowRight:el.giroD,PageDown:el.next,PageUp:el.prev}[e.key]
    if(accion){e.preventDefault();accion.click()}
  })
  addEventListener('resize',()=>pintarFoto())
  const leerNotas=()=>{try{const a=JSON.parse(localStorage.getItem(almacenamiento)||'[]');return Array.isArray(a)?a:[]}catch{return []}}
  el.ficha.onclick=()=>{
    actualizar()
    el.identidad.textContent=etiqueta(c)+' · '+c.id
    const fila=(a,b)=>{const k=document.createElement('dt'),v=document.createElement('dd');k.textContent=a;v.textContent=b;el.datos.append(k,v)}
    el.datos.replaceChildren()
    if(c.u)fila('Encuadre',el.angulo.selectedOptions[0].textContent)
    fila('Punto',c.lat!=null?[c.lat,c.lng].join(', '):'No definido')
    fila('Modelo',c.modelo?[c.modelo.lat,c.modelo.lng].join(', ')+' · Δ '+c.modelo.desvioM+' m':'Sin cámara')
    fila('Panorama',(fuentes()?c.archivo:c.pano)||'Sin correspondencia')
    fila('Fecha',!fuentes()&&c.sustitucionM?'Sin confirmar':c.fecha||'Sin confirmar')
    fila('Cámara',h+'° · inclinación '+pitch+'° · campo '+fov+'°')
    fila('Altura','1.74 m en modelo · desconocida en foto')
    fila('Versión',el.version.selectedOptions[0].textContent)
    el.limite.textContent='El eje y la altura de la toma son aproximaciones. '+(c.centroFoto?'Cámara fija en las coordenadas de la panorámica. ':c.archivo?'La referencia usa el horizonte del catálogo. ':'El sitio es el ancla del modelo. El centro de la foto puede diferir. ')+(c.u?'La dirección por edificio es candidata y requiere contraste visual. ':'')+el.aviso.textContent
    el.registro.reset()
    el.confirmaGoogle.hidden=fuentes()||frame.hidden||!c.modelo||el.version.value==='propuesta'||modo!=='doble'
    el.alineada.onchange=()=>{
      const falta=!c.modelo||!c.pano||el.version.value==='propuesta'||modo!=='doble'||!motor||
        (fuentes()?!foto:frame.hidden||!el.alineada.checked)
      if(falta)el.estado.value='gris'
      for(const op of el.estado.options)op.disabled=op.value!=='gris'&&falta
    }
    el.alineada.onchange()
    el.mensaje.textContent=leerNotas().length+' revisiones guardadas en este navegador'
    el.revision.showModal()
  }
  el.cerrar.onclick=()=>el.revision.close()
  el.registro.onsubmit=e=>{
    e.preventDefault()
    if(!el.nota.value.trim()||el.estado.selectedOptions[0]?.disabled)return
    const notas=leerNotas(),estado=el.estado.value
    const nota={fecha:new Date().toISOString(),camara:c.id,unidad:c.u?.edificio||null,
      ...pose(),verificadaEnGoogle:!fuentes()&&!frame.hidden&&el.alineada.checked,referencia:fuentes()?c.archivo:c.pano,version:el.version.value,estado,responsable:el.area.value,
      evidencia:el.nota.value.trim(),repetir:location.href,tarea:['rojo','amarillo'].includes(estado)?'Corregir y repetir':'Revisar evidencia'}
    try{
      localStorage.setItem(almacenamiento,JSON.stringify([...notas,nota]))
      el.mensaje.textContent='Revisión guardada · '+(notas.length+1)+' en este navegador'
      el.nota.value=''
    }catch{el.mensaje.textContent='Sin espacio o almacenamiento bloqueado. La revisión no se guardó.'}
  }
  el.exportar.onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(leerNotas(),null,2)],{type:'application/json'}))
    a.download='amalaya-revisiones.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  colocarGrupo(grupo,id,true)
}
