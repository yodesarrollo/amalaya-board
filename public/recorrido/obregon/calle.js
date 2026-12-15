import {LAYERS,THEMES,sanitize,encode} from '../../capas/model.js'
import {urlTablero} from '../../vista-territorio.js'
import '../camara360.js'
import {panoramaPixels} from '../panorama-ligero.js'

import {calles,vincular} from './tramos.js'
import {plano} from './plano.js'

const e=Object.fromEntries([...document.querySelectorAll('[id]')].map(el=>[el.id,el]))
const params=new URLSearchParams(location.search)
const enTablero=window.parent!==window&&params.get('integrado')==='1'
const ids=LAYERS.map(l=>l.id), rad=Math.PI/180
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const leer=(s,v,a,b)=>params.has(s)&&params.get(s)&&isFinite(+params.get(s))?clamp(+params.get(s),a,b):v
const controles=new Map(), barrido=document.querySelector('.barrido')
let activos=new Set(params.has('capas')?sanitize(params.get('capas').split(',')):ids)
let modo=['doble','foto'].includes(params.get('vista'))?params.get('vista'):'proyecto'
let noche=params.get('luz')==='tarde'
const buscar=(opciones,id)=>opciones.find(c=>c.id===id)||opciones[0]
let calle=buscar(calles,params.get('calle')),tramo=buscar(calle.tramos,params.get('tramo'))
let indice,embed='',vista,baseAnterior=''
const vacio=new Set()
const normalizar=h=>((h%360)+360)%360
const recuperar=()=>({
  yaw:normalizar(tramo.rumbo+(pos===puntos.length-1?180:0))*rad,
  pitch:4*rad,apertura:matchMedia('(max-width:680px)').matches?104:90
})
let puntos=[],pos=0,render,imagen,fallo3d=false,fotograma=0,retardo,aviso,solicitud=0
const camara=()=>puntos[pos]
const pasos=Camara360.navegacion(()=>!e.callesPg.open&&ir(pos-1),()=>!e.callesPg.open&&ir(pos+1))
const titulo={solar:'Paneles fotovoltaicos',arboles:'Árboles y jardineras',huellas:'Huellas de botas',luces:'Faroles y guirnaldas',seguridad:'Cámaras y auxilio'}
const color={urbanismo:'#39593a',arte:'#964326',tecnologia:'#235574',comercio:'#78551d'}
function informar(t,tiempo=2700){
  clearTimeout(aviso)
  e.mensaje.hidden=false;e.mensaje.textContent=t
  aviso=setTimeout(()=>e.mensaje.hidden=true,tiempo)
}
function enlace(){
  if(!camara())return
  const h=normalizar(vista.yaw/rad)
  const parametros=new URLSearchParams({calle:calle.id,tramo:tramo.id,p:e.punto.textContent,vista:modo,h:h.toFixed(2),v:(vista.pitch/rad).toFixed(2),f:vista.apertura.toFixed(2)})
  if(noche)parametros.set('luz','tarde')
  if(activos.size!==ids.length)parametros.set('capas',ids.filter(id=>activos.has(id)).join(','))
  if(modo==='doble')parametros.set('corte',e.limite.value)
  if(e.opacidad.value!=='93')parametros.set('fondo',e.opacidad.value)
  parametros.set('leyenda',e.panel.hidden?'0':'1')
  if(e.callesPg.open)parametros.set('plano','1')
  const query=parametros.toString()
  history.replaceState(null,'',enTablero?'?integrado=1&'+query:'?'+query)
  if(enTablero)window.parent.postMessage({tipo:'amalaya:vista-calle',query},location.origin)
  const hashDeCorte=encode({layers:[...activos],theme:'todo',mode:'tema',background:'croquis'})
  e.corte.href=urlTablero('capas',parametros,hashDeCorte)
  const {lat,lng,pano}=camara()
  const maps=new URLSearchParams({api:1,map_action:'pano',pano,viewpoint:[lat,lng],heading:h.toFixed(1),pitch:(vista.pitch/rad).toFixed(1),fov:clamp(Camara360.proyeccion(e.visor.clientWidth,e.visor.clientHeight,vista.apertura).horizontal,10,100).toFixed(1)})
  e.google.href='https://www.google.com/maps/@?'+maps
  return urlTablero('calles',parametros)
}
function irAlTablero(destino){
  return ev=>{
    if(!enTablero||ev.button!==0||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return
    ev.preventDefault()
    window.parent.postMessage({tipo:'amalaya:ir-territorio',destino},location.origin)
  }
}
function transparencia(){
  e.panel.style.setProperty('--fondo',e.opacidad.value/100)
  e.panel.classList.toggle('claro',e.opacidad.value<65)
  e.porcentaje.textContent=e.opacidad.value+' %'
  e.opacidad.setAttribute('aria-valuetext',e.opacidad.value+' % de opacidad')
}
function leyenda(ver){
  e.panel.hidden=!ver;e.abrir.hidden=ver
  e.abrir.setAttribute('aria-expanded',ver)
  enlace()
}
function seleccion(){
  for(const [id,input] of controles)input.checked=activos.has(id)
  e.cantidad.textContent=activos.size+' / '+ids.length
  e.n.textContent=activos.size
  e.abrir.setAttribute('aria-label','Intervenciones, '+activos.size+' de '+ids.length+' activas')
  e.todas.setAttribute('aria-pressed',activos.size===ids.length)
  e.ninguna.setAttribute('aria-pressed',activos.size===0)
  e.sombra.setAttribute('aria-pressed',activos.size===sombra.length&&sombra.every(id=>activos.has(id)))
}
function construir(){
  for(const t of THEMES){
    const h=document.createElement('h3')
    h.style.color=color[t.id];h.textContent=t.label;e.lista.append(h)
    for(const l of LAYERS.filter(l=>l.theme===t.id).sort((a,b)=>(b.id==='solar')-(a.id==='solar'))){
      const label=document.createElement('label'),input=document.createElement('input')
      input.type='checkbox';input.value=l.id;label.title=l.note
      label.append(input,titulo[l.id]||l.label)
      e.lista.append(label);controles.set(l.id,input)
      input.onchange=()=>{
        if(input.checked)activos.add(l.id)
        else activos.delete(l.id)
        aplicar()
      }
    }
  }
  e.opacidad.value=leer('fondo',93,0,100)
  e.limite.value=leer('corte',50,5,95)
  transparencia();dividir();seleccion()
  leyenda(params.has('leyenda')?params.get('leyenda')==='1':matchMedia('(min-width:1100px) and (min-height:700px)').matches&&modo==='proyecto')
}
function aplicar(){
  seleccion()
  if(modo==='foto')cambiar('proyecto')
  else {pintar();enlace()}
}
function dividir(){
  const limite=e.limite.value+'%'
  barrido.style.setProperty('--div',limite)
  e.panorama.style.clipPath=modo==='doble'?'inset(0 '+(100-e.limite.value)+'% 0 0)':'none'
}
function cambiar(v){
  if(fallo3d&&v!=='foto')return informar('Activa WebGL para explorar las capas en 3D.')
  modo=v
  if(!camara())return
  for(const k of ['proyecto','foto','doble'])e[k].setAttribute('aria-pressed',k===v)
  const p=camara(),archivo=!!p.archivo,integrado=!archivo&&!!embed
  const mostrarGoogle=modo==='foto'&&integrado
  e.foto.textContent=archivo||integrado?'Actual 360°':'Base 3D'
  e.foto.disabled=fallo3d&&!archivo&&!integrado
  e.panorama.hidden=modo==='proyecto'||(!archivo&&modo==='foto')
  e.panorama.setAttribute('aria-label',archivo?'Panorama de archivo de Google Street View':'Modelo base sin intervenciones')
  e.google.hidden=modo==='proyecto'
  e.modelo.hidden=modo==='foto'&&(archivo||integrado)
  e.luz.hidden=modo==='foto'
  e.mirar.hidden=mostrarGoogle
  barrido.hidden=modo!=='doble'
  e.luz.setAttribute('aria-pressed',noche)
  e.luz.querySelector('span').textContent=noche?'Día':'Atardecer'
  e.calle360.hidden=!mostrarGoogle
  if(mostrarGoogle){
    const q=new URLSearchParams({key:embed,pano:p.pano,location:[p.lat,p.lng],heading:normalizar(vista.yaw/rad).toFixed(1),pitch:(vista.pitch/rad).toFixed(1),fov:Math.min(100,vista.apertura),radius:12,source:'outdoor'})
    const src='https://www.google.com/maps/embed/v1/streetview?'+q
    if(e.calle360.src!==src)e.calle360.src=src
  }else if(e.calle360.hasAttribute('src'))e.calle360.removeAttribute('src')
  const base=modo==='doble'?'Base 3D  /  Amalaya 3D':'Modelo base · Sin intervención'
  e.estado.textContent=modo==='proyecto'?'Propuesta conceptual':archivo?
    (modo==='doble'?'Archivo 360°  /  Amalaya 3D':'Panorama de archivo'):
    mostrarGoogle?'Street View · En línea':fallo3d?'Abrir en Google':base
  e.credito.textContent=modo==='proyecto'?'Estudio de imagen urbana · Referencia de PG / Puebla Arquitectos':
    archivo?'© Google Street View · Archivo sin fecha confirmada'+(modo==='doble'?' · Encuadre aproximado':''):
    mostrarGoogle?'Vista independiente de Google · El modelo vuelve al punto seleccionado':
    'Reconstrucción aproximada · Consulta la fotografía en Google Street View'
  if(v==='foto'&&!e.panel.hidden)leyenda(false)
  dividir();enlace();pintar()
}
async function cargarFoto(p){
  const turno=++solicitud
  imagen=null
  const ctx=e.panorama.getContext('2d')
  ctx.clearRect(0,0,e.panorama.width,e.panorama.height)
  baseAnterior=''
  if(!p.archivo)return
  try{
    const foto=new Image()
    foto.src='../'+encodeURIComponent(p.archivo)+'.jpg'
    await foto.decode()
    if(turno!==solicitud)return
    const c=document.createElement('canvas'),g=c.getContext('2d')
    c.width=foto.naturalWidth;c.height=foto.naturalHeight
    g.drawImage(foto,0,0)
    imagen=g.getImageData(0,0,c.width,c.height)
    pintar()
  }catch{
    if(turno!==solicitud)return
    imagen=false;pintar()
    informar('Panorama no disponible. Abre la toma en Google Street View.',6000)
  }
}
function ir(i,inicio=false,desdeUrl=false){
  if(!puntos[i])return
  const ultimo=puntos.length-1
  // Desde el remate orientar la vista hacia el tramo, también al regresar.
  const girar=!inicio&&((pos===ultimo)!==(i===ultimo))
  pos=i
  if(inicio||girar)vista=recuperar()
  if(desdeUrl)vista={yaw:leer('h',vista.yaw/rad,0,360)*rad,pitch:leer('v',4,-71.6,71.6)*rad,apertura:leer('f',vista.apertura,42,105)}
  pasos(pos,puntos.length)
  e.punto.textContent=camara().id.split('/').at(-1)
  cargarFoto(camara())
  cambiar(modo)
}
function elegir(c,t,desdeUrl=false){
  calle=buscar(calles,c)
  tramo=buscar(calle.tramos,t)
  puntos=tramo.ids.map(id=>vincular(tramo,indice.get(id)))
  e.nombre.textContent=calle.nombre
  e.elegirCalle.setAttribute('aria-label',calle.nombre+' · Cambiar calle')
  e.visor.setAttribute('aria-label','Recorrido de '+calle.nombre+'. Arrastra para girar. Usa las flechas izquierda y derecha para avanzar.')
  document.title=calle.nombre+' en 3D · Amalaya Tierra Sonora'
  e.tramo.replaceChildren(...calle.tramos.map(t=>new Option(t.nombre,t.id)))
  e.tramo.value=tramo.id
  e.tramo.hidden=calle.tramos.length===1
  e.referencia.hidden=!e.tramo.hidden
  e.referencia.textContent=tramo.nombre
  if(e.callesPg.open)e.callesPg.close()
  const i=desdeUrl?puntos.findIndex(p=>p.id.split('/').at(-1)===params.get('p')):-1
  ir(i<0?tramo.inicial:i,true,desdeUrl)
}
function abrirPlano(){
  const entrar=id=>elegir(id,id===calle.id?tramo.id:null)
  plano(e.mapa,calle.id,entrar)
  e.vias.replaceChildren(...calles.map(c=>{
    const b=document.createElement('button'),leyenda=document.createElement('small'),n=c.tramos.length
    b.className='via';b.dataset.via=c.id
    b.setAttribute('aria-pressed',c.id===calle.id)
    leyenda.textContent=c.borde?'Borde del Foro':n+(n===1?' tramo':' tramos')
    b.append(c.nombre,leyenda)
    b.onclick=()=>entrar(c.id)
    return b
  }))
  e.callesPg.showModal()
  e.callesPg.scrollTop=0
  enlace()
}
function pintar(rapido=false){
  cancelAnimationFrame(fotograma)
  fotograma=requestAnimationFrame(()=>{
    if(!camara()||e.callesPg.open)return
    const {clientWidth:w,clientHeight:h}=e.visor
    if(!w||!h)return
    const p=camara()
    e.espera.hidden=fallo3d||((e.modelo.hidden||!!render)&&(!p.archivo||modo==='proyecto'||imagen!==null))
    if(!e.modelo.hidden&&render){
      if(modo==='doble'&&!p.archivo){
        // Congelar la base sin alterar la posición ni la proyección del proyecto.
        const clave=[p.id,w,h,devicePixelRatio,vista.yaw,vista.pitch,vista.apertura,noche,rapido].join('|')
        if(baseAnterior!==clave){
          render(p,vista,vacio,noche,rapido,true)
          e.panorama.width=e.modelo.width;e.panorama.height=e.modelo.height
          e.panorama.getContext('2d').drawImage(e.modelo,0,0)
          baseAnterior=clave
        }
      }
      render(p,vista,modo==='foto'?vacio:activos,noche,rapido)
    }
    if(modo!=='proyecto'&&imagen){
      const k=Math.min(devicePixelRatio,(rapido?600:1500)/Math.max(w,h))
      const a=e.panorama.width=Math.round(w*k),b=e.panorama.height=Math.round(h*k)
      const {horizontal}=Camara360.proyeccion(a,b,vista.apertura)
      const pix=panoramaPixels(imagen,a,b,vista.yaw,vista.pitch,horizontal)
      e.panorama.getContext('2d').putImageData(new ImageData(pix,a,b),0,0)
    }
  })
}
function mover(v){
  if(!camara())return
  vista=v
  clearTimeout(retardo)
  pintar(true)
  retardo=setTimeout(()=>{enlace();pintar()},170)
}
function respaldo(){
  fallo3d=true
  cambiar('foto')
  e.espera.hidden=true
  informar('No se pudo iniciar el 3D. Puedes abrir Street View y ver el corte por capas.',8000)
}
e.mapaTablero.onclick=irAlTablero('mapa')
e.corte.onclick=irAlTablero('capas')
e.elegirCalle.disabled=true
e.elegirCalle.onclick=abrirPlano
e.tramo.onchange=()=>elegir(calle.id,e.tramo.value)
e.volver.onclick=()=>e.callesPg.close()
e.callesPg.onclose=()=>{enlace();pintar()}
e.callesPg.onclick=ev=>{
  const r=e.callesPg.getBoundingClientRect()
  if(ev.target===e.callesPg&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom))e.callesPg.close()
}
for(const k of ['proyecto','foto','doble'])e[k].onclick=()=>cambiar(k)
e.opacidad.oninput=transparencia
e.opacidad.onchange=enlace
e.limite.oninput=dividir
e.limite.onchange=enlace
e.abrir.onclick=()=>{leyenda(true);e.cerrar.focus({preventScroll:true})}
e.cerrar.onclick=()=>{leyenda(false);e.abrir.focus({preventScroll:true})}
const cabecera=e.panel.querySelector('.titulo')
let toque=null
cabecera.onpointerdown=ev=>{
  if(ev.target.closest('button')||ev.pointerType!=='touch')return
  cabecera.setPointerCapture(ev.pointerId)
  toque=ev.clientY
}
cabecera.onpointerup=ev=>{
  if(toque!==null&&ev.clientY-toque>35)e.cerrar.click()
  toque=null
}
cabecera.onpointercancel=()=>{toque=null}
e.luz.onclick=()=>{noche=!noche;cambiar(modo)}
e.mirar.onclick=()=>mover(recuperar())
e.todas.onclick=()=>{activos=new Set(ids);aplicar()}
e.ninguna.onclick=()=>{activos.clear();aplicar()}
const sombra=['arboles','solar','bancas','piso']
e.sombra.onclick=()=>{activos=new Set(sombra);aplicar()}
e.copiar.onclick=async()=>{
  const url=enlace()
  if(!url)return informar('Espera a que se cargue la calle.')
  try{await navigator.clipboard.writeText(url);informar('Enlace copiado con esta vista y sus capas.')}
  catch{window.prompt('Copia el enlace a esta vista del tablero',url)}
}
e.modelo.addEventListener('webglcontextlost',respaldo)
addEventListener('keydown',ev=>{
  if(e.callesPg.open)return
  if(ev.key==='Escape'&&!e.panel.hidden)e.cerrar.click()
  if(ev.target===e.visor&&['ArrowUp','ArrowDown'].includes(ev.key)){
    ev.preventDefault()
    mover({...vista,pitch:clamp(vista.pitch+(ev.key==='ArrowUp' ? .1 : -.1),-1.25,1.25)})
  }
})
async function iniciar(){
  if(window.top===window.self){
    document.body.hidden=true
    location.replace(urlTablero('calles',params))
    return
  }
  e.corte.href=urlTablero('capas',params)
  construir()
  Camara360.gestos(e.visor,()=>vista,mover)
  new ResizeObserver(()=>pintar()).observe(e.visor)
  const d=await fetch('../camaras-pac.json').then(r=>r.json())
  indice=new Map(d.camaras.map(p=>[p.id,p]))
  elegir(calle.id,tramo.id,true)
  e.elegirCalle.disabled=false
  if(params.get('plano')==='1')abrirPlano()
  fetch('../embed-web.json').then(r=>r.ok?r.json():{}).then(config=>{
    if(/^AIza[\w-]{35}$/.test(config.embed||'')){
      embed=config.embed
      if(!camara().archivo)cambiar(modo)
    }
  }).catch(()=>{})
  // Con el plano de entrada abierto, dar prioridad a la selección de la calle.
  if(e.callesPg.open)await new Promise(ok=>e.callesPg.addEventListener('close',ok,{once:true}))
  try{
    await import('../vendor/three-0.160.0.min.js')
    const {maqueta}=await import('./modelo.js?v=3')
    render=await maqueta(e.modelo,ids)
    pintar()
  }catch(error){console.error(error);respaldo()}
}
iniciar().catch(()=>{
  e.espera.hidden=true
  informar('No se pudo abrir el tramo. Recarga la página para intentarlo otra vez.',30000)
})
