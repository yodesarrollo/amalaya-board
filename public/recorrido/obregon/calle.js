import {LAYERS,THEMES,sanitize,encode} from '../../capas/model.js'
import {panoramaPixels} from '../panorama-ligero.js'

const e=Object.fromEntries([...document.querySelectorAll('[id]')].map(el=>[el.id,el]))
const params=new URLSearchParams(location.search)
const ids=LAYERS.map(l=>l.id), rad=Math.PI/180
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const leer=(s,v,a,b)=>params.has(s)&&params.get(s)&&isFinite(+params.get(s))?clamp(+params.get(s),a,b):v
const controles=new Map(), barrido=document.querySelector('.barrido')
let activos=new Set(params.has('capas')?sanitize(params.get('capas').split(',')):ids)
let modo=['doble','foto'].includes(params.get('vista'))?params.get('vista'):'proyecto'
let noche=params.get('luz')==='tarde'
const recuperar=()=>({yaw:86.4*rad,pitch:4*rad,apertura:matchMedia('(max-width:680px)').matches?104:90})
let vista={yaw:leer('h',86.4,0,360)*rad,pitch:leer('v',4,-71.6,71.6)*rad,apertura:leer('f',recuperar().apertura,42,105)}
let puntos=[],pos=0,render,imagen,fallo3d=false,fotograma=0,retardo,aviso,solicitud=0
const camara=()=>puntos[pos]
const pasos=Camara360.navegacion(()=>ir(pos-1),()=>ir(pos+1))
const titulo={solar:'Paneles fotovoltaicos',arboles:'Árboles y jardineras',huellas:'Huellas de botas',luces:'Faroles y guirnaldas',seguridad:'Cámaras y auxilio'}
const color={urbanismo:'#39593a',arte:'#964326',tecnologia:'#235574',comercio:'#78551d'}
function informar(t,tiempo=2700){
  clearTimeout(aviso)
  e.mensaje.hidden=false;e.mensaje.textContent=t
  aviso=setTimeout(()=>e.mensaje.hidden=true,tiempo)
}
function enlace(){
  if(!camara())return
  const h=((vista.yaw/rad%360)+360)%360
  const parametros=new URLSearchParams({p:e.punto.textContent,vista:modo,h:h.toFixed(2),v:(vista.pitch/rad).toFixed(2),f:vista.apertura.toFixed(2)})
  if(noche)parametros.set('luz','tarde')
  if(activos.size!==ids.length)parametros.set('capas',ids.filter(id=>activos.has(id)).join(','))
  if(modo==='doble')parametros.set('corte',e.limite.value)
  if(e.opacidad.value!=='93')parametros.set('fondo',e.opacidad.value)
  parametros.set('leyenda',e.panel.hidden?'0':'1')
  history.replaceState(null,'','?'+parametros)
  e.corte.href='../../capas/#'+encode({layers:[...activos],theme:'todo',mode:'tema',background:'croquis'})
  const {lat,lng,pano}=camara()
  const maps=new URLSearchParams({api:1,map_action:'pano',pano,viewpoint:[lat,lng],heading:h.toFixed(1),pitch:(vista.pitch/rad).toFixed(1),fov:clamp(Camara360.proyeccion(e.visor.clientWidth,e.visor.clientHeight,vista.apertura).horizontal,10,100).toFixed(1)})
  e.google.href='https://www.google.com/maps/@?'+maps
}
function transparencia(){
  e.panel.style.setProperty('--fondo',e.opacidad.value/100)
  e.panel.classList.toggle('claro',e.opacidad.value<65)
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
  for(const k of ['proyecto','foto','doble'])e[k].setAttribute('aria-pressed',k===v)
  e.panorama.hidden=e.google.hidden=modo==='proyecto'
  e.modelo.hidden=e.luz.hidden=modo==='foto'
  barrido.hidden=modo!=='doble'
  e.luz.setAttribute('aria-pressed',noche)
  e.luz.querySelector('span').textContent=noche?'Día':'Atardecer'
  e.estado.textContent={proyecto:'Propuesta conceptual',foto:'Panorama de archivo',doble:'Archivo 360°  /  Amalaya 3D'}[modo]
  e.credito.textContent=modo==='proyecto'?'Estudio de imagen urbana · Referencia de PG / Puebla Arquitectos':'© Google Street View · Archivo sin fecha confirmada'+(modo==='doble'?' · Encuadre aproximado':'')
  if(v!=='proyecto'&&!e.panel.hidden)leyenda(false)
  dividir();enlace();pintar()
}
async function cargarFoto(p){
  const turno=++solicitud
  imagen=null
  const ctx=e.panorama.getContext('2d')
  ctx.clearRect(0,0,e.panorama.width,e.panorama.height)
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
function ir(i){
  if(!puntos[i])return
  pos=i
  pasos(pos,puntos.length)
  e.punto.textContent=camara().id.split('/')[1]
  cargarFoto(camara())
  enlace();pintar()
}
function pintar(rapido=false){
  cancelAnimationFrame(fotograma)
  fotograma=requestAnimationFrame(()=>{
    if(!camara())return
    const {clientWidth:w,clientHeight:h}=e.visor
    if(!w||!h)return
    e.espera.hidden=(modo==='foto'||!!render)&&(modo==='proyecto'||imagen!==null)
    if(modo!=='foto'&&render) render(camara(),vista,activos,noche,rapido)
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
  vista=v
  clearTimeout(retardo)
  pintar(true)
  retardo=setTimeout(()=>{enlace();pintar()},170)
}
function respaldo(){
  fallo3d=true
  cambiar('foto')
  e.espera.hidden=true
  informar('No se pudo iniciar el 3D. Puedes girar la panorámica y ver el corte por capas.',8000)
}
construir()
for(const k of ['proyecto','foto','doble'])e[k].onclick=()=>cambiar(k)
e.opacidad.oninput=transparencia
e.opacidad.onchange=enlace
e.limite.oninput=dividir
e.limite.onchange=enlace
e.abrir.onclick=()=>{leyenda(true);e.cerrar.focus({preventScroll:true})}
e.cerrar.onclick=()=>{leyenda(false);e.abrir.focus({preventScroll:true})}
e.luz.onclick=()=>{noche=!noche;cambiar(modo)}
e.mirar.onclick=()=>mover(recuperar())
e.todas.onclick=()=>{activos=new Set(ids);aplicar()}
e.ninguna.onclick=()=>{activos.clear();aplicar()}
e.sombra.onclick=()=>{activos=new Set(['arboles','solar','bancas','piso']);aplicar()}
e.copiar.onclick=async()=>{
  enlace()
  try{await navigator.clipboard.writeText(location.href);informar('Enlace copiado con esta vista y sus capas.')}
  catch{informar('Copia la dirección del navegador para compartir esta vista.')}
}
e.modelo.addEventListener('webglcontextlost',respaldo)
addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&!e.panel.hidden)e.cerrar.click()
  if(ev.target===e.visor&&['ArrowUp','ArrowDown'].includes(ev.key)){
    ev.preventDefault()
    mover({...vista,pitch:clamp(vista.pitch+(ev.key==='ArrowUp' ? .1 : -.1),-1.25,1.25)})
  }
})
Camara360.gestos(e.visor,()=>vista,mover)
new ResizeObserver(()=>pintar()).observe(e.visor)
cambiar(modo)
async function iniciar(){
  const d=await fetch('../camaras-pac.json').then(r=>r.json())
  puntos=d.camaras.filter(c=>/^R-001\/P(09|10|11)a?$/.test(c.id)&&c.archivo&&c.modelo).sort((a,b)=>a.orden-b.orden)
  if(!puntos.length)throw Error('Tramo sin cámaras')
  const i=puntos.findIndex(c=>c.id==='R-001/'+(params.get('p')||'P10'))
  ir(i<0?0:i)
  try{
    const {maqueta}=await import('./modelo.js')
    render=await maqueta(e.modelo,ids)
    pintar()
  }catch(error){console.error(error);respaldo()}
}
iniciar().catch(()=>{
  e.espera.hidden=true
  informar('No se pudo abrir el tramo. Recarga la página para intentarlo otra vez.',30000)
})
