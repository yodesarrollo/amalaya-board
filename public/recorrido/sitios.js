import {camino3D,distancia,posicion,rumbo} from './tramos-pac.js'
import {escenaPac} from './escena-pac.js'
const ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(n=>[n.id,n]))
const query=new URLSearchParams(location.search)
const read=async file=>{const res=await fetch(file); if(!res.ok)throw Error(file);return res.json()}
const options=(select,list)=>select.replaceChildren(...list.map(([key,label])=>new Option(label,key)))
const [{rutas},enlaces]=await Promise.all([read('./red.json'),read('./entradas-360.json').catch(()=>({}))]).catch(error=>{
  ui.espera.querySelector('strong').textContent='No se pudieron abrir las rutas'
  ui.espera.querySelector('span').textContent='Comprueba tu conexión y vuelve a cargar la página.'
  throw error
})
const all=rutas.flatMap(r=>r.puntos.map((p,i)=>({...p,r,i})))
let route=rutas.find(r=>r.id===query.get('r'))||all.find(p=>p.id===query.get('p'))?.r||rutas[0]
let step=route.puntos.findIndex(p=>p.id===(query.get('p')||'Apyr0uKeZr_XWmfLfLeBjQ'))
if(step<0)step=0
let heading=query.has('p') || query.has('r')?rumbo(route,step):108
let timer=0,onTour=false,anim=0,map,pasos,encuadres={},config={},panos={},target,visible=[],zoom=1,center=[0,0]
let selected=-1,list=[],kind='anclas',mapSetup=false
const pretty=r=>r.id==='R-000'?'Serdán':r.id==='R-001'?'Guerrero peatonal':r.nombre
const original=()=>route.puntos[step]
const actual=()=>kind==='anclas'?original():list[selected]
const rumboSitio=p=>encuadres[p.id]??p.heading
const angulo=()=>kind==='anclas'?heading:rumboSitio(actual())
const indice=p=>Number(p.id.slice(1))-1
const ajuste=p=>pasos?.alternativas[p.id]
function camara(p=actual()){
 if(!p)return null
 if(kind==='anclas'||pasos?.[kind][indice(p)]==='L')return p
 const q=ajuste(p)
 return q?{lng:q[0],lat:q[1]}:null
}
function unido(a,b){
 if(!a||!b)return false
 if(kind==='anclas')return true
 const i=indice(a),j=indice(b)
 return kind==='sitios'&&Math.abs(i-j)===1&&pasos?.siguiente[Math.min(i,j)]==='1'
}
const siguiente=()=>kind==='anclas'?route.puntos[step+1]:list[selected+1]
const puedeSeguir=()=>unido(actual(),siguiente())
function estado3d(p){
 const q=ajuste(p)
 if(q)return 'Cámara a '+q[2]+' m del sitio'
 if(camara(p))return 'Acceso 3D'
 if(!pasos)return '3D sin verificar'
 return pasos[kind][indice(p)]==='F'?'Fuera del modelo 3D':'Paso obstruido en 3D'
}
const escena=escenaPac(ui,{seleccion:()=>({p:camara(),h:angulo()}),actualizar:update,interrumpir:()=>{stop();finish();ui.adelante.hidden=true}})
function boton(){
 const enMapa=!ui.mapa.hidden
 const paseo=kind==='anclas'||puedeSeguir()
 ui.play.textContent=onTour?'Pausar':enMapa?camara()?'Ver en 3D':'Ruta cercana':paseo?'Recorrer':'Mapa PAC'
 ui.play.disabled=!enMapa&&paseo&&!escena.lista
}
function stop(){onTour=false;clearTimeout(timer);boton()}
function finish(){
 if(!anim)return
 cancelAnimationFrame(anim);anim=0
 if(escena.lista)escena.mover(camara(),angulo())
}
function googleUrl(p,pano,h){
 const params=new URLSearchParams({api:1,map_action:'pano',viewpoint:[p.lat,p.lng],heading:Math.round(h+360)%360,fov:80,pitch:0})
 if(pano)params.set('pano',pano)
 return 'https://www.google.com/maps/@?'+params
}
function guardarVista(vista){
 const url=new URL(location.href)
 const params=url.searchParams
 params.set('r',route.id);params.set('p',actual().id)
 if(vista==='mapa'){params.delete('vista');params.set('mapa',kind)}
 else {params.delete('mapa');params.set('vista',vista)}
 if(kind!=='anclas'&&ui.filtro.value)params.set('calle',ui.filtro.value)
 else params.delete('calle')
 history.replaceState(null,'',url)
}
function update(){
 if(!ui.real.hidden)return
 const own=kind==='anclas',p=actual()
 if(!p)return
 const count=own?route.puntos.length:list.length,n=own?step:selected
 ui.ruta.hidden=!own;ui.busca.hidden=own
 ui.calle.disabled=!camara()
 ui.foto.title=own||config.embed?'Ver esta estación en 360°':'Consultar esta ubicación en Google Maps'
 boton()
 ui.rutas.value=route.id
 ui.pasos.value=n
 ui.conteo.textContent=(own?'Paso ':kind==='sitios'?'Sitio ':'Vista ')+(n+1)+' de '+count
 ui.prev.disabled=n===0;ui.sig.disabled=n===count-1
 ui.progreso.firstElementChild.style.width=(n+1)*100/count+'%'
 const h=angulo()
 ui.google.href=googleUrl(p,own?p.id:panoSitio(p),own?h:p.heading)
 const integrado=!own&&/^AIza[\w-]{35}$/.test(config.embed||'')
 ui.google.textContent=integrado?'Ver 360°':'Street View'
 ui.google.onclick=integrado?e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();showReal()}}:null
 ui.google.title=integrado?'Abrir la vista de Google dentro del portal':own?'Abrir la estación en Google Maps':'Buscar la foto más cercana en Google Maps'
 ui.itinerario.textContent=own?pretty(route)+' · '+p.clave:p.name+' · '+p.id
 const tramo=puedeSeguir()?'Siguiente paso a '+Math.round(distancia(camara(),camara(siguiente())))+' m':own?'Fin del recorrido':'Vista puntual'
 ui.indicacion.textContent=tramo+' · '+(escena.ligera?'Modelo ligero':ui.luz.value==='base'?'Luz original':'Modelo 3D')
 const link=own&&all.find(a=>a.id===p.id&&a.r.id!==route.id)
 ui.salida.hidden=!link
 if(link){ui.salida.textContent='Seguir por '+pretty(link.r);ui.salida.onclick=()=>choose(link.r,link.i)}
 const coords=p.lat.toFixed(6)+', '+p.lng.toFixed(6)
 ui.detalle.textContent=own?(map?.fuera.includes(p.id)?'Borde exterior · ':'')+route.id+' · '+p.clave+' · '+coords:estado3d(p)+' · '+coords
 ui.adelante.hidden=!ui.mapa.hidden||!escena.lista||onTour||!puedeSeguir()||(!own&&encuadres[p.id]!==undefined)
 if(!ui.mapa.hidden)draw()
 guardarVista(ui.mapa.hidden?'3d':'mapa')
}
function fillSteps(){
 const values=kind==='anclas'?route.puntos:list
 options(ui.pasos,values.map((p,i)=>[i,kind==='anclas'?p.clave+(p.clave.endsWith('a')?' · Intermedio':' · Estación'):p.id+' · '+p.name+(camara(p)?' · 3D':'')]))
}
function choose(r,i){
 stop();finish()
 route=r;step=i;heading=rumbo(route,step)
 focusSelected();fillSteps();update()
 if(escena.lista)escena.mover(original(),heading)
}
function elegirSitio(i){
 stop();finish()
 selected=i;focusSelected()
 if(ui.mapa.hidden&&!camara()){showMap();return}
 update()
 if(escena.lista)escena.mover(camara(),angulo())
}
function advance(dir,manual=true){
 if(manual)stop()
 finish()
 const own=kind==='anclas',next=(own?step:selected)+dir
 const destino=own?route.puntos[next]:list[next]
 if(!destino){stop();return}
 if(!own&&(!ui.mapa.hidden||!unido(actual(),destino))){
   if(manual)elegirSitio(next);else stop()
   return
 }
 const path=own?camino3D(route,step,next):[camara(),camara(destino)]
 const startHeading=angulo(),end=own?rumbo(route,next):rumboSitio(destino)
 const diff=((end-startHeading+540)%360)-180
 const duration=Math.min(2100,Math.max(820,distancia(path[0],path.at(-1))*94))
 if(own){step=next;heading=end}else selected=next
 focusSelected();update()
 const done=()=>{
   anim=0
   if(escena.lista)escena.mover(camara(),angulo())
   if(onTour&&puedeSeguir())timer=setTimeout(()=>advance(1,false),1500)
   else stop()
 }
 if(!escena.lista||!ui.mapa.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
 const t0=performance.now()
 function move(now){
   const t=Math.min(1,(now-t0)/duration),u=t*t*(3-2*t)
   if(t>=1){done();return}
   escena.mover(posicion(path,u),startHeading+diff*u);anim=requestAnimationFrame(move)
 }
 anim=requestAnimationFrame(move)
}
ui.adelante.onclick=()=>advance(1)
ui.prev.onclick=()=>advance(-1)
ui.sig.onclick=()=>advance(1)
ui.play.onclick=()=>{
 if(onTour){stop();finish();update();return}
 if(!ui.mapa.hidden){if(camara())showStreet();else irACercana();return}
 if(kind!=='anclas'&&!puedeSeguir()){showMap();return}
 if(kind==='anclas'&&step===route.puntos.length-1)choose(route,0)
 onTour=true;boton();advance(1,false)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();finish()}})
addEventListener('pagehide',()=>escena.cerrar())
addEventListener('pageshow',e=>{if(e.persisted&&!ui.escena.hidden)escena.iniciar()})
options(ui.rutas,rutas.map(r=>[r.id,pretty(r)]))
ui.rutas.onchange=()=>{
 const r=rutas.find(t=>t.id===ui.rutas.value)
 choose(r,Math.max(0,r.puntos.findIndex(p=>p.id===original().id)))
}
ui.pasos.onchange=()=>{
 if(kind==='anclas')choose(route,+ui.pasos.value)
 else elegirSitio(+ui.pasos.value)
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
 const p=actual()
 if(!p)return
 const ref=all.reduce((a,b)=>distancia(p,a)<=distancia(p,b)?a:b)
 route=ref.r;step=ref.i;heading=rumbo(route,step)
 kind='anclas';ui.capa.value=kind;fillSteps();showStreet()
}
function showStreet(){
 if(!camara()){showMap();return}
 const abierta=!ui.escena.hidden&&escena.lista
 stop();finish();closeReal()
 ui.escena.hidden=false;ui.mapa.hidden=true
 ui.calle.setAttribute('aria-pressed','true');ui.plano.setAttribute('aria-pressed','false')
 if(abierta){escena.mover(camara(),angulo());update()}
 else escena.iniciar()
}
ui.calle.onclick=showStreet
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
 if(own)for(const r of rutas)s+='<polyline points="'+line(r.puntos.map(p=>[p.lng,p.lat]))+'" fill="none" stroke="'+(r===route?'#12625a':'#578a81')+'" stroke-width="'+(4/scale)+'"/>'
 visible=own?all:list
 if(own)for(const p of all)s+=dot(p,radius,p.r===route?'#064640':'#478779')
 else {
   for(let i=1;i<list.length;i++)if(unido(list[i-1],list[i]))
     s+='<polyline points="'+line([list[i-1],list[i]].map(p=>[p.lng,p.lat]))+'" stroke="#11655d" stroke-width="'+(3/scale)+'"/>'
   for(const p of list)s+=dot(p,radius,camara(p)?'#00524c':'#ad5318')
 }
 s+=dot(target,12/scale,'#162e2b')+dot(target,9/scale,'#f7c46c')+dot(target,4/scale,'#172624')
 u.innerHTML=s
 ui.aviso.textContent=own?'Toca una ruta o elige «Sitios por calle» para consultar 1,165 ubicaciones. Las cuatro rutas incluyen 61 panorámicas dentro del PAC y 2 al exterior.':
   target.name+' · '+target.id+'. '+(pasos?'En verde hay acceso al 3D. En naranja solo hay consulta de calle.':'Consulta Street View para ver si hay una foto cercana.')
}
function focusSelected(){
 if(zoom>1)center=coords(kind==='anclas'?original():list[selected])
}
function filterList(id){
 stop();finish()
 list=visibleList().filter(p=>!ui.filtro.value || p.name===ui.filtro.value)
 selected=Math.max(0,list.findIndex(p=>p.id===id))
 fillSteps();elegirSitio(selected)
}
function visibleList(){
 return (kind==='sitios'?map.sitios:map.miradas).map(([lng,lat,heading,k,title],i)=>({lng,lat,heading,id:title?k:'S'+String(i+1).padStart(4,'0'),name:title||map.vias[k].calle}))
}
function layer(name,id,filtro){
 stop();kind=name;ui.capa.value=name;zoom=1;center=[0,0]
 if(kind==='anclas'){fillSteps();update();return}
 const names=[...new Set(visibleList().map(p=>p.name))].sort((a,b)=>a.localeCompare(b,'es'))
 options(ui.filtro,[['','Todo el PAC'],...names.map(n=>[n,n])])
 if(names.includes(filtro)&&visibleList().some(p=>p.id===id&&p.name===filtro)){ui.filtro.value=filtro;zoom=2}
 filterList(id)
}
ui.capa.onchange=()=>layer(ui.capa.value)
ui.filtro.onchange=()=>{zoom=ui.filtro.value?2:1;center=[0,0];filterList()}
async function showMap(){
 stop();finish();closeReal();escena.cerrar()
 ui.mapa.hidden=false;ui.escena.hidden=true
 ui.calle.setAttribute('aria-pressed','false');ui.plano.setAttribute('aria-pressed','true')
 if(!map){
   ui.aviso.textContent='Cargando el polígono…'
   ui.capa.disabled=true
   try{
     ;[map,pasos,encuadres,config,panos]=await Promise.all([
       read('./sitios.json'),read('./pasos-pac.json').catch(()=>null),read('./encuadres-pac.json').catch(()=>({})),
       read('./embed-web.json').catch(()=>({})),read('./panoramas-pac.json').catch(()=>({}))
     ])
     ui.capa.disabled=false
   }catch{ui.aviso.textContent='No se pudo abrir el mapa. Vuelve a pulsar Mapa PAC.';return}
 }
 if(ui.mapa.hidden)return
 if(mapSetup){focusSelected();update();return}
 const q=query.get('p')||''
 const capa=/^P\d{3}$/.test(q)?'miradas':/^S\d{4}$/.test(q)?'sitios':['sitios','miradas'].includes(query.get('mapa'))?query.get('mapa'):'anclas'
 mapSetup=true;layer(capa,q,query.get('calle'))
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

const fuentes=new Map()
for(const p of all){
 const key=key360(p), entrada=enlaces[key]
 if(!entrada?.url?.startsWith('https://www.google.com/maps/embed?pb='))continue
 if(entrada.idCercano&&!(entrada.metros>0&&entrada.metros<=12))continue
 if(entrada.url.includes('!1s'+(entrada.idCercano||p.id)+'!'))fuentes.set(key,entrada)
}
// La inserción oficial carga una sola vista cuando el visitante la pide.
// Los puntos del modelo conservan las coordenadas y el rumbo del proyecto.
const panoSitio=p=>kind==='sitios'?panos[p.id]:null
function vistaSitio(p){
 const location=[p.lat,p.lng], heading=Math.round(p.heading+360)%360
 const q=new URLSearchParams({key:config.embed,location,heading,pitch:0,fov:80,radius:12,source:'outdoor'})
 if(panoSitio(p))q.set('pano',panoSitio(p))
 return 'https://www.google.com/maps/embed/v1/streetview?'+q
}
function prepararEntradas(){
 if(kind==='anclas'){
   options(ui.entradas,all.map(p=>{
     const key=key360(p),entrada=fuentes.get(key)
     return [key,pretty(p.r)+' · '+p.clave+(!entrada?' · Archivo':entrada.idCercano?' · Cercana':'')]
   }))
 }else{
   options(ui.entradas,list.map((p,i)=>[i,p.id+' · '+p.name+(panoSitio(p)?' · 360°':'')]))
 }
 ui.etiqueta360.textContent=kind==='anclas'?'Estación 360°':kind==='sitios'?'Sitios por calle':'Miradas del proyecto'
}
function proximaToma(dir){
 const p=actual()
 const comprobadas=Object.keys(panos).length
 for(let i=selected+dir;i>=0&&i<list.length;i+=dir){
   if(kind!=='sitios'||!comprobadas)return i
   const id=panoSitio(list[i])
   if(id&&id!==panoSitio(p))return i
 }
 return -1
}
function renderSitio(){
 const p=actual(),pano=panoSitio(p),otra=proximaToma(1)
 archivo=false
 pendiente360=null
 ui.entradas.value=selected
 ui.prev360.disabled=proximaToma(-1)<0
 ui.sig360.disabled=otra<0
 ui.calle.disabled=!camara()
 ui.comparar.textContent=camara()?'Ver en 3D':'Ver en mapa'
 ui.insercion.title='Street View de Google Maps'
 ui.externo.href=googleUrl(p,pano,p.heading)
 const disponible=kind!=='sitios'||!!pano||!Object.keys(panos).length
 ui.sinToma.hidden=disponible
 ui.insercion.hidden=!disponible
 if(disponible){
   ui.insercion.src=vistaSitio(p)
 }else{
   ui.insercion.removeAttribute('src')
   const q=list.filter(panoSitio).reduce((a,b)=>!a||distancia(p,b)<distancia(p,a)?b:a,null)
   ui.proxima.hidden=!q
   if(q){
     ui.proxima.textContent='Ver '+q.id+' · a '+Math.round(distancia(p,q))+' m'
     ui.proxima.onclick=()=>{selected=list.indexOf(q);render360()}
   }
 }
 const next=otra>=0?list[otra]:null
 const aviso=pano?'Toma cercana, hasta 12 m.':disponible?'Google busca una toma exterior a 12 m.':'Sin coincidencia en 12 m.'
 const salto=next&&(p.name!==next.name||distancia(p,next)>25)
 ui.avisoReal.textContent=aviso+' '+(salto?'Siguiente sitio en '+next.name+' a '+Math.round(distancia(p,next))+' m.':'Las flechas cambian de sitio en Amalaya.')
 guardarVista('360')
}
let archivo=false, pendiente360=null
function render360(deVisor=false){
 if(kind!=='anclas'){renderSitio();return}
 ui.insercion.hidden=false
 ui.sinToma.hidden=true
 ui.comparar.textContent='Ver en 3D'
 const p=original()
 const entrada=fuentes.get(route.id+'/'+p.id)
 const alternativa=entrada?.idCercano ? entrada : null
 const url=entrada?.url
 const page=new URL(location.href)
 const oculto=page.searchParams.get('paisaje')==='0'
 page.search=new URLSearchParams({vista:'360',r:route.id,p:p.id})
 if(oculto)page.searchParams.set('paisaje','0')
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
 if(kind!=='anclas'&&!/^AIza[\w-]{35}$/.test(config.embed||'')){ui.google.click();return}
 prepararEntradas()
 stop();finish()
 ui.calle.setAttribute('aria-pressed','false');ui.plano.setAttribute('aria-pressed','false')
 ui.foto.setAttribute('aria-pressed','true')
 escena.cerrar();ui.escena.hidden=true;ui.mapa.hidden=true;ui.principal.hidden=true
 ui.real.hidden=false;ui.pieReal.hidden=false
 render360()
}
function select360(r,i,deVisor=false){
 if(!r?.puntos[i]||(r===route&&step===i))return
 route=r;step=i;heading=rumbo(route,i)
 render360(deVisor)
}
function move360(delta){
 if(kind==='anclas'){select360(route,step+delta);return}
 const n=proximaToma(delta)
 if(n>=0){selected=n;render360()}
}
ui.prev360.onclick=()=>move360(-1)
ui.sig360.onclick=()=>move360(1)
ui.comparar.onclick=showStreet
ui.foto.onclick=()=>{if(ui.real.hidden)showReal()}
ui.entradas.onchange=()=>{
 if(kind!=='anclas'){selected=+ui.entradas.value;render360();return}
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
if(query.has('mapa')||/^[PS]\d{3,4}$/.test(query.get('p'))){
 await showMap()
 if(!ui.mapa.hidden&&actual()?.id===query.get('p')&&!query.has('mapa')){
   if(query.get('vista')==='3d'&&camara())showStreet()
   else if(query.get('vista')==='360'&&config.embed)showReal()
 }
}else if(query.get('vista')==='360')showReal()
else showStreet()

// Reutilizar el punto que se ve en pantalla y no el primer punto de la ruta.
ui.cotejo.onclick=()=>{
 const p=actual()
 if(!p)return
 const id=kind==='anclas'?route.id+'/'+p.clave:p.id
 const vista=!ui.real.hidden?'360':!ui.escena.hidden?'3d':'mapa'
 const url=new URL('./comparar.html',location.href)
 url.search=new URLSearchParams({grupo:kind==='anclas'?route.id:kind,id,volver:vista})
 location.assign(url)
}
