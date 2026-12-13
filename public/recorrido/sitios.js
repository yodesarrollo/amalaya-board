import {camino3D,distancia,posicion,rumbo} from './tramos-pac.js'
const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(n=>[n.id,n]))
const query=new URLSearchParams(location.search)
const read=async file=>{const res=await fetch(file); if(!res.ok)throw Error(file);return res.json()}
const options=(select,list)=>select.replaceChildren(...list.map(([key,label])=>new Option(label,key)))
const {rutas}=await read('./red.json').catch(error=>{
  ui.espera.querySelector('strong').textContent='No se pudieron abrir las rutas'
  ui.espera.querySelector('span').textContent='Comprueba tu conexión y vuelve a cargar la página.'
  throw error
})
const all=rutas.flatMap(r=>r.puntos.map((p,i)=>({...p,r,i})))
let route=rutas.find(r=>r.id===query.get('r'))||all.find(p=>p.id===query.get('p'))?.r||rutas[0]
let step=route.puntos.findIndex(p=>p.id===(query.get('p')||'Apyr0uKeZr_XWmfLfLeBjQ'))
if(step<0)step=0
let heading=query.has('p') || query.has('r')?rumbo(route,step):108
let ready=false, timer=0, onTour=false, anim=0, loading=0, map, target, visible=[], zoom=1, center=[0,0]
let selected=-1, list=[], kind='anclas', mapSetup=false
const pretty=r=>r.id==='R-000'?'Serdán':r.id==='R-001'?'Guerrero peatonal':r.nombre
const original=()=>route.puntos[step]
const post=data=>ui.visor.contentWindow?.postMessage(data,location.origin)
let soft=null
const goTo=(p,h)=>soft?soft(p,h):post({type:'amalaya:navigate',lng:p.lng,lat:p.lat,heading:h})
const firstPerson=()=>post({type:'amalaya:walk-view',firstPerson:true})
const stop=()=>{onTour=false;clearTimeout(timer);ui.play.textContent=kind==='anclas'?'Recorrer':'Ver ruta'}
const finish=()=>{if(anim){cancelAnimationFrame(anim);anim=0;if(ready)goTo(original(),heading)}}
const msg=message=>{ui.espera.hidden=false;ui.espera.querySelector('strong').textContent=message}
let cargandoLigera=false
async function fallback(){
  if(cargandoLigera)return
  cargandoLigera=true
  ui.visor.removeAttribute('src')
  ui.visor.hidden=true
  ui.luz.options[1].text='Luz original'
  ui.compatible.hidden=false
  msg('Abriendo el modelo ligero…')
  try{
    const {iniciarLigera}=await import('./calle-ligera.js')
    soft=await iniciarLigera(ui.compatible, ui.luz, ()=>{stop();finish()})
    ui.espera.hidden=true;ready=true;goTo(original(),heading);update()
  }catch(e){
    msg('No se pudo cargar el modelo')
    ui.espera.querySelector('span').textContent='Abre Mapa PAC o recarga para intentarlo de nuevo.'
  }
}
function loadScene(){
  if(soft){goTo(original(),heading);update();return}
  if(!ui.visor.getAttribute('src')){
    const probe=document.createElement('canvas').getContext('webgl2')
    if(!probe){fallback();return}
    probe.getExtension('WEBGL_lose_context')?.loseContext()
  }
  ready=false;stop();finish();update()
  msg('Preparando la calle…')
  const src=new URL('../levantamiento/visor/index.html',document.baseURI)
  src.search=new URLSearchParams({embed:1,character:'sonora',route:'R-001',waypoint:3,view:'street',movement:'walk',clean:1,heading,luz:ui.luz.value})
  ui.visor.src=src.href
  clearTimeout(loading)
  loading=setTimeout(()=>{if(!ready&&!soft)fallback()},46000)
}
addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==ui.visor.contentWindow)return
 if(e.data?.type==='amalaya:failed'&&!soft){clearTimeout(loading);ready=false;stop();update();fallback();return}
 if(e.data?.type!=='amalaya:scene-ready'||soft||cargandoLigera)return
 clearTimeout(loading);ui.espera.hidden=true;ready=true
 const doc=ui.visor.contentDocument
 const style=doc.createElement('style')
 style.textContent='.board-embedded .character-control{display:none!important}.touch-walk{bottom:92px!important} .board-embedded .touch-walk button{border-radius:12px;background:#132321e3;border-color:#f3dec3}'
 doc.head.append(style)
 doc.addEventListener('pointerdown',()=>{stop();finish()},true)
 doc.addEventListener('keydown',()=>{stop();finish()},true)
 firstPerson();goTo(original(),heading);update()
})
function update(){
 if(!ui.real.hidden)return
 const own=kind==='anclas'
 const p=own?original():list[selected]
 if(!p)return
 const count=own?route.puntos.length:list.length,n=own?step:selected
 ui.ruta.hidden=!own;ui.busca.hidden=own
 ui.foto.title=own?'Ver esta estación en 360°':'Consultar esta ubicación en Google Maps'
 if(!onTour)ui.play.textContent=own && ui.mapa.hidden?'Recorrer':own?'Ver ruta':'Ruta cercana'
 ui.rutas.value=route.id
 ui.pasos.value=n
 ui.conteo.textContent=(own?'Paso ':'Sitio ')+(n+1)+' de '+count
 ui.prev.disabled=n===0;ui.sig.disabled=n===count-1
 ui.play.disabled=own&&!ready&&ui.mapa.hidden
 ui.progreso.firstElementChild.style.width=(n+1)*100/count+'%'
 const h=own?heading:p.heading
 const params=new URLSearchParams({api:1,map_action:'pano',viewpoint:[p.lat,p.lng],heading:Math.round(h+360)%360,fov:80,pitch:0})
 if(own)params.set('pano',p.id)
 ui.google.href='https://www.google.com/maps/@?'+params
 ui.google.title=own?'Abrir el ID del proyecto en Google Maps. Si cambió, Google buscará la vista más cercana.':'Consultar la imagen disponible más cercana en Google Maps'
 ui.itinerario.textContent=pretty(route)+' · '+original().clave
 const next=route.puntos[step+1]
 ui.indicacion.textContent=next?'Siguiente paso a '+Math.round(distancia(original(),next))+' m · '+(ui.luz.value==='base'?'Luz original':soft?'Modelo ligero':'Modelo 3D'):'Fin del recorrido'
 const link=own&&all.find(a=>a.id===p.id&&a.r.id!==route.id)
 ui.salida.hidden=!link
 if(link){ui.salida.textContent='Seguir por '+pretty(link.r);ui.salida.onclick=()=>choose(link.r,link.i)}
 const coords=p.lat.toFixed(6)+', '+p.lng.toFixed(6)
 ui.detalle.textContent=own?(map?.fuera.includes(p.id)?'Borde exterior · ':'')+route.id+' · '+p.clave+' · '+coords:coords+' · '+Math.round(h)+'° · '+(kind==='miradas'?p.id:'Sin confirmar')
 if(!ui.mapa.hidden)draw()
 const url=new URL(location.href)
 url.searchParams.delete('vista');url.searchParams.set('r',route.id);url.searchParams.set('p',own?p.id:p.id||'')
 if(!ui.mapa.hidden)url.searchParams.set('mapa',kind)
 else url.searchParams.delete('mapa')
 history.replaceState(null,'',url)
}
function fillSteps(){
 const values=kind==='anclas'?route.puntos:list
 options(ui.pasos,values.map((p,i)=>[i,kind==='anclas'?p.clave+(p.clave.endsWith('a')?' · Intermedio':' · Estación'):p.id+' · '+p.name]))
}
function choose(r,i){
 stop();finish()
 route=r;step=i;heading=rumbo(route,step)
 fillSteps();update();if(ready)goTo(original(),heading)
}
function advance(dir,manual=true){
 if(manual)stop()
 if(kind!=='anclas'){
    selected=Math.max(0,Math.min(list.length-1,selected+dir));focusSelected();update();return
 }
 finish()
 const next=step+dir
 if(!route.puntos[next]){stop();return}
 const path=camino3D(route,step,next)
 const startHeading=heading, end=rumbo(route,next)
 const diff=((end-startHeading+540)%360)-180
 const duration=Math.min(2100,Math.max(820,distancia(original(),route.puntos[next])*94))
 step=next;heading=end;update()
 const done=()=>{
    anim=0
    if(ready)goTo(original(),heading)
    if(onTour && step<route.puntos.length-1)timer=setTimeout(()=>advance(1,false),1500)
    else stop()
 }
 if(!ready||!ui.mapa.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
 const t0=performance.now()
 function move(now){
    const t=Math.min(1,(now-t0)/duration),u=t*t*(3-2*t)
    if(t>=1){done();return}
    goTo(posicion(path,u),startHeading+diff*u);anim=requestAnimationFrame(move)
 }
 anim=requestAnimationFrame(move)
}
ui.prev.onclick=()=>advance(-1)
ui.sig.onclick=()=>advance(1)
ui.play.onclick=()=>{
 if(kind!=='anclas'){irACercana();return}
 if(onTour){stop();finish();return}
 if(!ui.mapa.hidden){showStreet();return}
 if(step===route.puntos.length-1)choose(route,0)
 onTour=true;ui.play.textContent='Pausar'
 advance(1,false)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();finish()}})
ui.luz.onchange=()=>{stop();finish();loadScene()}
options(ui.rutas,rutas.map(r=>[r.id,pretty(r)]))
ui.rutas.onchange=()=>{
 const r=rutas.find(t=>t.id===ui.rutas.value)
 choose(r,Math.max(0,r.puntos.findIndex(p=>p.id===original().id)))
}
ui.pasos.onchange=()=>{
 if(kind==='anclas')choose(route,+ui.pasos.value)
 else {selected=+ui.pasos.value;focusSelected();update()}
}
addEventListener('keydown',e=>{
 if(e.target.closest('select,input')||e.metaKey||e.altKey||e.ctrlKey)return
 if(!ui.real.hidden){
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move360(e.key==='ArrowLeft'?-1:1)}
   return
 }
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}
})
function closeReal(){
 ui.real.hidden=true;ui.pieReal.hidden=true;ui.principal.hidden=false
 ui.foto.setAttribute('aria-pressed','false')
 ui.insercion.removeAttribute('src')
}
function irACercana(){
 const p=list[selected]
 if(!p)return
 const ref=all.reduce((a,b)=>distancia(p,a)<=distancia(p,b)?a:b)
 route=ref.r;step=ref.i;heading=rumbo(route,step)
 showStreet()
}
function showStreet(){
 closeReal()
 stop();finish()
 ui.escena.hidden=false;ui.mapa.hidden=true
 ui.calle.setAttribute('aria-pressed','true');ui.plano.setAttribute('aria-pressed','false')
 kind='anclas';ui.capa.value=kind;stop();fillSteps();update()
 if(soft)goTo(original(),heading);else if(!ui.visor.getAttribute('src'))loadScene()
 else if(ready)goTo(original(),heading)
}
ui.calle.onclick=()=>kind==='anclas'?showStreet():irACercana()
const project=([x,y])=>[(x+110.95413)*97200,(29.07673-y)*110950]
const coords=p=>project([p.lng,p.lat])
const line=points=>points.map(p=>project(p).map(n=>+n.toFixed(1)).join(',')).join(' ')
const dot=(p,r,col)=>{const [x,y]=coords(p);return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col+'"/>'}
function draw(){
 if(!map||ui.mapa.hidden)return
 const own=kind==='anclas'
 target=own?original():list[selected]
 if(!target)return
 const u=ui.dibujo,scale=Math.min(u.clientWidth/1260,Math.max(110,u.clientHeight-174)/900)*zoom
 const w=u.clientWidth/scale,h=u.clientHeight/scale
 u.setAttribute('viewBox',[center[0]-w/2,center[1]-h/2,w,h].join(' '))
 const radius=Math.min(5,2.8/scale)
 let s='<polygon fill="#dfe8e0" stroke="#67867c" stroke-width="2" points="'+line(map.borde)+'"/>'
 s+='<defs><clipPath id="borde"><polygon points="'+line(map.borde)+'"/></clipPath></defs><g clip-path="url(#borde)">'
 for(const m of map.manzanas)s+='<polygon points="'+line(m)+'" fill="#c1d0c7" stroke="#a1b4ab" stroke-width=".8"/>'
 s+='</g>'
 for(const v of map.vias)s+='<polyline points="'+line(v.trazo)+'" fill="none" stroke="white" stroke-linecap="round" stroke-width="5"/>'
 for(const r of rutas)s+='<polyline points="'+line(r.puntos.map(p=>[p.lng,p.lat]))+'" fill="none" stroke="'+(r===route?'#12625a':'#578a81')+'" stroke-width="'+(4/scale)+'"/>'
 visible=own?all:list
 if(own)for(const p of all)s+=dot(p,radius,p.r===route?'#064640':'#478779')
 else for(const p of list)s+=dot(p,radius,kind==='sitios'?'#ad5318':'#364789')
 s+=dot(target,12/scale,'#162e2b')+dot(target,9/scale,'#f7c46c')+dot(target,4/scale,'#172624')
 u.innerHTML=s
 ui.aviso.textContent=own?'61 panorámicas del catálogo en el PAC y 2 fuera del límite. Toca una ruta o cambia de capa para buscar cobertura.':kind==='sitios'?map.sitios.length.toLocaleString('es-MX')+' ubicaciones propuestas sobre calles y pasos. Toca un punto y consulta Street View para comprobar si existe una foto cercana.':'127 vistas planeadas dentro del PAC. Varias comparten posición y cambian de orientación.'
}
function focusSelected(){
 if(zoom>1)center=coords(kind==='anclas'?original():list[selected])
}
function filterList(id){
 list=visibleList().filter(p=>!ui.filtro.value || p.name===ui.filtro.value)
 selected=Math.max(0,list.findIndex(p=>p.id===id))
 focusSelected();fillSteps();update()
}
function visibleList(){
 return (kind==='sitios'?map.sitios:map.miradas).map(([lng,lat,heading,k,title],i)=>({lng,lat,heading,id:title?k:'S'+String(i+1).padStart(4,'0'),name:title||map.vias[k].calle}))
}
function layer(name,id){
 kind=name;stop();ui.capa.value=name;zoom=1;center=[0,0]
 if(kind==='anclas'){fillSteps();update();return}
 const names=[...new Set(visibleList().map(p=>p.name))].sort((a,b)=>a.localeCompare(b,'es'))
 options(ui.filtro,[['','Todo el PAC'],...names.map(n=>[n,n])])
 filterList(id)
}
ui.capa.onchange=()=>layer(ui.capa.value)
ui.filtro.onchange=()=>{zoom=ui.filtro.value?2:1;center=[0,0];filterList()}
async function showMap(){
 closeReal()
 stop();finish()
 ui.mapa.hidden=false;ui.escena.hidden=true
 ui.calle.setAttribute('aria-pressed','false');ui.plano.setAttribute('aria-pressed','true')
 if(!map){
   ui.aviso.textContent='Cargando el polígono…'
   try{map=await read('./sitios.json')}catch{ui.aviso.textContent='No se pudo abrir el mapa. Vuelve a pulsar Mapa PAC.';return}
 }
 if(ui.mapa.hidden)return
 const q=query.get('p')||''
 const capa=mapSetup?'anclas':/^P\d{3}$/.test(q)?'miradas':/^S\d{4}$/.test(q)?'sitios':'anclas'
 mapSetup=true;layer(capa,q)
}
ui.plano.onclick=showMap
ui.mas.onclick=()=>{zoom=Math.min(10,zoom*1.75);focusSelected();draw()}
ui.menos.onclick=()=>{zoom=Math.max(1,zoom/1.75);if(zoom===1)center=[0,0];draw()}
ui.todo.onclick=()=>{zoom=1;center=[0,0];draw()}
let drag=null
function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(ui.dibujo.getScreenCTM().inverse())}
ui.dibujo.onpointerdown=e=>{ui.dibujo.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,p:point(e)}}
ui.dibujo.onpointermove=e=>{
 if(!drag || zoom===1)return
 const a=point(e)
 center=[Math.max(-608,Math.min(608,center[0]+drag.p.x-a.x)),Math.max(-445,Math.min(445,center[1]+drag.p.y-a.y))]
 draw()
}
ui.dibujo.onpointercancel=()=>drag=null
ui.dibujo.onpointerup=e=>{
 if(!drag)return
 const d=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);drag=null
 if(d>7||!visible.length)return
 const {x,y}=point(e)
 const dif=p=>{const [a,b]=coords(p);return Math.hypot(x-a,y-b)}
 const nearest=visible.reduce((p,q)=>dif(p)<=dif(q)?p:q)
 if(kind==='anclas')choose(nearest.r,nearest.i)
 else{selected=list.indexOf(nearest);update()}
}
addEventListener('resize',draw)
fillSteps()
// Enlaces oficiales generados por Compartir > Insertar un mapa en Google Maps.
// Las imágenes y la navegación permanecen en el iframe del proveedor.
const key360=p=>p.r.id+'/'+p.id
const enlaces=await read('./entradas-360.json').catch(()=>({}))
const fuentes=new Map()
for(const p of all){
 const key=key360(p), entrada=enlaces[key]
 if(!entrada?.url?.startsWith('https://www.google.com/maps/embed?pb='))continue
 if(entrada.idCercano&&!(entrada.metros>0&&entrada.metros<=12))continue
 if(entrada.url.includes('!1s'+(entrada.idCercano||p.id)+'!'))fuentes.set(key,entrada)
}
options(ui.entradas,all.map(p=>{
 const key=key360(p), entrada=fuentes.get(key)
 return [key,pretty(p.r)+' · '+p.clave+(!entrada?' · Archivo':entrada.idCercano?' · Cercana':'')]
}))
let archivo=false, pendiente360=null
function render360(deVisor=false){
 const p=original()
 const entrada=fuentes.get(route.id+'/'+p.id)
 const alternativa=entrada?.idCercano ? entrada : null
 const url=entrada?.url
 const page=new URL(location.href)
 page.search=new URLSearchParams({vista:'360',r:route.id,p:p.id})
 history.replaceState(null,'',page)
 ui.entradas.value=route.id+'/'+p.id
 ui.prev360.disabled=step===0
 ui.sig360.disabled=step===route.puntos.length-1
 ui.externo.href='https://www.google.com/maps/@?'+new URLSearchParams({api:1,map_action:'pano',pano:alternativa?.idCercano||p.id,viewpoint:[p.lat,p.lng],heading:Math.round(heading),pitch:0,fov:80})
 ui.insercion.title=url?'Street View de Google Maps':'Panorama del recorrido de Amalaya'
 ui.avisoReal.textContent=alternativa?
   'Google muestra una toma cercana, a unos '+alternativa.metros+' m. El 3D conserva la estación original.':url?'Las flechas de abajo cambian de estación. Al volver a 3D se conserva la entrada elegida.':'Archivo del recorrido · '+route.id+' · '+p.clave+'. Abre Google para consultar la imagen disponible.'
 if(url)ui.insercion.src=url
 else if(!archivo || !ui.insercion.hasAttribute('src')){
   pendiente360=p.id
   ui.insercion.src='./?'+new URLSearchParams({embed:1,portal:1,r:route.id,p:p.id})
 }else if(!deVisor){
   pendiente360=p.id
   ui.insercion.contentWindow?.postMessage({tipo:'ir360',ruta:route.id,punto:p.id},location.origin)
 }
 archivo=!url
}
function showReal(){
 if(kind!=='anclas'){ui.google.click();return}
 stop();finish()
 ui.calle.setAttribute('aria-pressed','false');ui.plano.setAttribute('aria-pressed','false')
 ui.foto.setAttribute('aria-pressed','true')
 ui.escena.hidden=true;ui.mapa.hidden=true;ui.principal.hidden=true
 ui.real.hidden=false;ui.pieReal.hidden=false
 render360()
}
function select360(r,i,deVisor=false){
 if(!r?.puntos[i]||(r===route&&step===i))return
 route=r;step=i;heading=rumbo(route,i)
 render360(deVisor)
}
function move360(delta){select360(route,step+delta)}
ui.prev360.onclick=()=>move360(-1)
ui.sig360.onclick=()=>move360(1)
ui.comparar.onclick=showStreet
ui.foto.onclick=()=>{if(ui.real.hidden)showReal()}
ui.entradas.onchange=()=>{
 const p=all.find(a=>key360(a)===ui.entradas.value)
 if(p)select360(p.r,p.i)
}
addEventListener('message',e=>{
 if(!archivo||ui.real.hidden||e.origin!==location.origin||e.source!==ui.insercion.contentWindow)return
 const d=e.data
 if(d?.tipo==='amalaya:360-ready'){
   ui.insercion.contentWindow.postMessage({tipo:'ir360',ruta:route.id,punto:original().id},location.origin)
 }else if(d?.tipo==='recorrido360'){
   if(pendiente360&&pendiente360!==d.punto)return
   pendiente360=null
   const p=all.find(a=>a.r.id===d.ruta && a.id===d.punto)
   if(p)select360(p.r,p.i,true)
 }
})
if(query.has('mapa')||/^[PS]\d{3,4}$/.test(query.get('p')))showMap()
else if(query.get('vista')==='360')showReal()
else showStreet()
