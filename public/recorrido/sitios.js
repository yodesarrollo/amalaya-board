import {camino3D,distancia,posicion,rumbo} from './tramos-pac.js'
import {vistasFachada} from './fachadas-pac.js'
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
const edificios=()=>kind==='edificios'
const fijas=new Set(vistasFachada.map(v=>v[0]))
const fija=(p=actual())=>kind==='sitios'&&fijas.has(p?.id)
function fachada(vista){
 const params=new URLSearchParams({grupo:fija()?'fachadas':'edificios',id:actual().id,vista,version:'calle',volver:ui.real.hidden?'mapa':'360'})
 location.assign('./comparar.html?'+params)
}
const rumboSitio=p=>encuadres[p.id]??p.heading
const angulo=()=>kind==='anclas'?heading:rumboSitio(actual())
const indice=p=>Number(p.id.slice(1))-1
const ajuste=p=>pasos?.alternativas[p.id]
function camara(p=actual()){
 if(!p)return null
 if(edificios())return p.modelo?p:null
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
 if(fija(p))return 'Vista fija 3D · fuera de la caminata'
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
function notificarVista(){
 if(window.parent===window)return
 const p=actual()
 window.parent.postMessage({tipo:'amalaya:vista-pac',punto:p.id,clave:kind==='anclas'?p.clave:null},location.origin)
}
function guardarVista(vista){
 const url=new URL(location.href)
 const params=url.searchParams
 params.set('r',route.id);params.set('p',actual().id)
 if(vista==='mapa'){params.delete('vista');params.set('mapa',ui.capa.value)}
 else {params.delete('mapa');params.set('vista',vista)}
 if(kind!=='anclas'&&ui.filtro.value)params.set('calle',ui.filtro.value)
 else params.delete('calle')
 history.replaceState(null,'',url)
 notificarVista()
}
function update(){
 if(!ui.real.hidden)return
 const own=kind==='anclas',p=actual()
 if(!p)return
 const count=own?route.puntos.length:list.length,n=own?step:selected
 ui.ruta.hidden=!own;ui.busca.hidden=own
 ui.calle.disabled=!camara()&&!fija()
 ui.calle.textContent=edificios()||fija()?'Fachada 3D':'Caminar 3D'
 ui.foto.disabled=edificios()&&!p.pano
 ui.tipoFiltro.textContent=edificios()?'Cuadra':'Calle o zona'
 ui.foto.title=edificios()?'Ver la referencia de la fachada':own||config.embed?'Ver esta estación en 360°':'Consultar esta ubicación en Google Maps'
 boton()
 ui.rutas.value=route.id
 ui.pasos.value=n
 ui.conteo.textContent=(own?'Paso ':kind==='sitios'?'Sitio ':edificios()?'Edificio ':'Vista ')+(n+1)+' de '+count
 ui.prev.disabled=n===0;ui.sig.disabled=n===count-1
 ui.progreso.firstElementChild.style.width=(n+1)*100/count+'%'
 if(edificios()){
   ui.google.href='../modelo-completo.html?'+new URLSearchParams({edificio:p.edificio,cuadra:p.cuadra,identificar:1})
   ui.google.textContent='Conjunto 3D'
   ui.google.title='Ubicar este edificio en el modelo completo'
   ui.google.onclick=null
   ui.salida.hidden=true
   ui.detalle.textContent='Unidad '+p.numero+' · '+p.edificio+' · '+p.cuadra
   draw();guardarVista('mapa')
   return
 }
 const h=angulo()
 ui.google.href=googleUrl(p,own?p.id:panoSitio(p),own?h:p.heading)
 const integrado=!own&&/^AIza[\w-]{35}$/.test(config.embed||'')
 ui.google.textContent=integrado?'Ver 360°':!own&&panoSitio(p)?'Ver 360° ↗':'Street View'
 ui.google.onclick=integrado?e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();showReal()}}:null
 ui.google.title=integrado?'Abrir la vista de Google dentro del portal':own||panoSitio(p)?'Abrir la estación en Google Maps':'Buscar la foto más cercana en Google Maps'
 ui.itinerario.textContent=own?pretty(route)+' · '+p.clave:p.name+' · '+p.id
 const tramo=puedeSeguir()?'Siguiente paso a '+Math.round(distancia(camara(),camara(siguiente())))+' m':own?'Fin del recorrido':'Vista puntual'
 ui.indicacion.textContent=tramo+' · '+(ui.luz.value==='base'?'Luz original':escena.ligera?'Modelo ligero · entorno estimado':'Modelo 3D · entorno estimado')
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
 options(ui.pasos,values.map((p,i)=>{
   if(kind==='anclas')return [i,p.clave+(p.clave.endsWith('a')?' · Intermedio':' · Estación')]
   if(edificios())return [i,p.id+' · '+p.edificio+' · '+p.cuadra]
   return [i,p.id+' · '+p.name+(panoSitio(p)?' · 360°':'')+(fija(p)?' · Vista fija':camara(p)?' · 3D':'')]
 }))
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
 kind='anclas'
 if(!todo())ui.capa.value=kind
 fillSteps();showStreet()
}
function showStreet(){
 if(edificios()||fija()){fachada('modelo');return}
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
const coincide=(p,q)=>p.lng===q.lng&&p.lat===q.lat
const line=points=>points.map(p=>project(p).map(n=>+n.toFixed(1)).join(',')).join(' ')
const puntos={}
const formato=n=>n.toLocaleString('es-MX')
const todo=()=>ui.capa.value==='todo'
const rangos={sitios:'Sitios por calle',miradas:'Miradas',anclas:'Rutas 360°',edificios:'Edificios 3D'}
function prepararMapa(unidades){
 puntos.anclas=all
 for(const k of ['sitios','miradas']){
   puntos[k]=map[k].map(([lng,lat,heading,v,title],i)=>({lng,lat,heading,id:title?v:'S'+String(i+1).padStart(4,'0'),name:title||map.vias[v].calle}))
 }
 puntos.edificios=unidades.map(p=>({...p,name:p.cuadra})).sort((a,b)=>a.numero-b.numero)
 for(const [capa,grupo] of Object.entries(puntos)){
   const op=ui.capa.querySelector('[value="'+capa+'"]')
   op.disabled=!grupo.length
   op.textContent=rangos[capa]+' · '+formato(grupo.length)
   for(const p of grupo){
     p.capa=capa
     p.xy=coords(p)
     p.marca=capa==='sitios'?(panos[p.id]?'foto':'sin'):capa
   }
 }
 // Las capas que se superponen siguen siendo accesibles por separado.
 puntos.todo=[...puntos.sitios,...puntos.miradas,...puntos.edificios,...all]
 const f=line(map.borde)
 let s='<polygon fill="#e7ede6" stroke="#67867c" stroke-width="2" points="'+f+'"/>'
 s+='<defs><clipPath id="borde"><polygon points="'+f+'"/></clipPath></defs><g clip-path="url(#borde)">'
 for(const m of map.manzanas)s+='<polygon points="'+line(m)+'" fill="#d1dcd2" stroke="#b6c7bf" stroke-width=".8"/>'
 s+='</g>'
 for(const v of map.vias)s+='<polyline points="'+line(v.trazo)+'" fill="none" stroke="white" stroke-linecap="round" stroke-width="5"/>'
 ui.dibujo.innerHTML=s+'<g id="marcas"></g><g id="cursor" fill="#172624"><circle r="11" stroke="white" stroke-width="2"/><circle r="8" fill="#f7c46c"/><circle r="3"/></g>'
}
let trazo,escala
function marcas(grupo){
 const leyenda={foto:'con 360°',sin:Object.keys(panos).length?'sin foto':'por verificar',anclas:'en rutas',miradas:'miradas',edificios:'edificios 3D'}
 const glifos={foto:'<circle r="1"/>',sin:'<circle r=".89" fill="white" stroke="#a14423" stroke-width=".53"/>',
   anclas:'<circle r="1.15" stroke="#522e07" stroke-width=".3"/>',miradas:'<path d="M0 -1.5 1.5 0 0 1.5 -1.5 0Z"/>',
   edificios:'<rect x="-1.2" y="-1.2" width="2.4" height="2.4" rx=".2" stroke="white" stroke-width=".29"/>'}
 let s='<defs>'+Object.entries(glifos).map(([k,forma])=>'<g id="marca-'+k+'" class="'+k+'">'+forma+'</g>').join('')+'</defs>'
 if(grupo===puntos.todo||grupo===all){
   for(const r of rutas)s+='<polyline points="'+line(r.puntos.map(p=>[p.lng,p.lat]))+'" fill="none" stroke="'+(r===route?'#98611c':'#e29c3d')+'" vector-effect="non-scaling-stroke" stroke-width="2.3"/>'
 }else if(kind==='sitios'){
   for(let i=1;i<grupo.length;i++)if(unido(grupo[i-1],grupo[i]))
     s+='<polyline points="'+line([grupo[i-1],grupo[i]].map(p=>[p.lng,p.lat]))+'" stroke="#7aa69a" stroke-width="2" vector-effect="non-scaling-stroke"/>'
 }
 const counts={}
 for(const p of grupo){
   counts[p.marca]=(counts[p.marca]||0)+1
   s+='<use href="#marca-'+p.marca+'" data-capa="'+p.capa+'" data-id="'+p.id+'" x="'+p.xy[0]+'" y="'+p.xy[1]+'"/>'
 }
 ui.dibujo.querySelector('#marcas').innerHTML=s
 ui.leyenda.replaceChildren()
 for(const [id,etiqueta] of Object.entries(leyenda)){
   if(!counts[id])continue
   const a=document.createElement('span')
   a.className=id
   a.textContent=formato(counts[id])+' '+etiqueta
   ui.leyenda.append(a)
 }
 trazo=route
 visible=grupo
 escala=null
}
function ajustarPlano(){
 const u=ui.dibujo
 if(ui.mapa.hidden||!u.clientWidth||!u.clientHeight||!target)return
 const scale=Math.min(u.clientWidth/1260,u.clientHeight/960)*zoom
 const w=u.clientWidth/scale,h=u.clientHeight/scale
 u.setAttribute('viewBox',[center[0]-w/2,center[1]-h/2,w,h].join(' '))
 if(scale!==escala){
   const radio=Math.max(1.1,Math.min(4.6,3.9*scale))/scale
   for(const m of u.querySelectorAll('#marcas defs g'))m.setAttribute('transform','scale('+radio+')')
   escala=scale
 }
 u.querySelector('#cursor').setAttribute('transform','translate('+coords(target).join(' ')+')scale('+1/scale+')')
}
function draw(){
 if(!map||ui.mapa.hidden)return
 target=actual()
 if(!target)return
 const grupo=todo()?puntos.todo:kind==='anclas'?all:list
 if(grupo!==visible||trazo!==route)marcas(grupo)
 const many=visible.filter(p=>coincide(p,target)).length
 const nombre=kind==='anclas'?pretty(route)+' · '+target.clave:kind==='edificios'?target.cuadra+' · '+target.edificio+' · '+target.id:target.name+' · '+target.id
 const foto=kind==='anclas'||target.pano||panos[target.id]?'360°':'Sin foto confirmada'
 const info=many>1?many+' aquí · toca para alternar':zoom===1?'Toca para acercar':'Arrastra el plano'
 const cobertura=[!puntos.edificios.length&&'edificios',!pasos&&'pasos 3D',!Object.keys(panos).length&&'fotos'].filter(Boolean)
 const aviso=cobertura.length?'Recarga para ver '+cobertura.join(', '):info
 ui.aviso.textContent=nombre+' · '+foto+(camara()?' · 3D':'')+' · '+aviso
 ajustarPlano()
}
function focusSelected(){
 if(zoom>1&&actual())center=coords(actual())
}
function filterList(id){
 stop();finish()
 list=puntos[kind].filter(p=>!ui.filtro.value || p.name===ui.filtro.value)
 selected=Math.max(0,list.findIndex(p=>p.id===id))
 fillSteps();elegirSitio(selected)
}
function layer(name,id,filtro,conservar=false){
 stop();finish();mapSetup=true
 if(!conservar){zoom=1;center=[0,0]}
 if(!Array.isArray(puntos[name])||!puntos[name].length)name='todo'
 ui.capa.value=name
 kind=name==='todo'?puntos.todo.find(p=>p.id===id)?.capa||'anclas':name
 if(kind==='anclas'){focusSelected();fillSteps();update();return}
 const names=[...new Set(puntos[kind].map(p=>p.name))].sort((a,b)=>a.localeCompare(b,'es'))
 options(ui.filtro,[['','Todo el PAC'],...names.map(n=>[n,n])])
 if(!todo()&&names.includes(filtro)&&puntos[kind].some(p=>p.id===id&&p.name===filtro)){ui.filtro.value=filtro;zoom=2}
 filterList(id)
}
ui.capa.onchange=()=>layer(ui.capa.value,actual()?.id)
ui.filtro.onchange=()=>{
 if(ui.filtro.value)ui.capa.value=kind
 zoom=ui.filtro.value?2:1;center=[0,0];filterList()
}
let cargaMapa
async function cargarPlano(){
 if(map)return
 cargaMapa??=Promise.all([
   read('./sitios.json'),read('./pasos-pac.json').catch(()=>null),read('./encuadres-pac.json').catch(()=>({})),
   read('./embed-web.json').catch(()=>({})),read('./panoramas-pac.json').catch(()=>({})),read('./indice-pac.json').catch(()=>({edificios:[]}))
 ])
 try{
   const datos=await cargaMapa
   if(!map){
     ;[map,pasos,encuadres,config,panos]=datos
     prepararMapa(datos[5].edificios)
   }
 }catch(error){cargaMapa=null;map=null;throw error}
}
async function showMap(){
 stop();finish();closeReal();escena.cerrar()
 ui.mapa.hidden=false;ui.escena.hidden=true
 ui.calle.setAttribute('aria-pressed','false');ui.plano.setAttribute('aria-pressed','true')
 if(!map){
   ui.aviso.textContent='Cargando el polígono…'
   ui.capa.disabled=true
   try{await cargarPlano()}
   catch{ui.aviso.textContent='No se pudo abrir el mapa. Vuelve a pulsar Mapa PAC.';return}
   ui.capa.disabled=false
 }
 if(ui.mapa.hidden)return
 if(mapSetup){focusSelected();fillSteps();update();return}
 const q=query.get('p')||''
 const tipo=/^P\d{3}$/.test(q)?'miradas':/^S\d{4}$/.test(q)?'sitios':/^U\d+$/.test(q)?'edificios':null
 const capa=query.get('mapa')==='todo'?'todo':tipo||query.get('mapa')||'todo'
 layer(capa,q,query.get('calle'))
}
ui.plano.onclick=showMap
ui.mas.onclick=()=>{zoom=Math.min(28,zoom*1.85);focusSelected();ajustarPlano()}
ui.menos.onclick=()=>{zoom=Math.max(1,zoom/1.85);if(zoom===1)center=[0,0];ajustarPlano()}
ui.todo.onclick=()=>{if(map)layer('todo',actual()?.id)}
const dedos=new Map()
const plano=ui.dibujo
const limites=([x,y])=>[Math.max(-608,Math.min(608,x)),Math.max(-445,Math.min(445,y))]
let tocar
function puntoPantalla(x,y){return new DOMPoint(x,y).matrixTransform(plano.getScreenCTM().inverse())}
function acercar(x,y,proporcion,dx=0,dy=0){
 const p=puntoPantalla(x,y)
 const nuevo=Math.min(28,Math.max(1,zoom*proporcion))
 const siguiente=escala*nuevo/zoom
 center=nuevo===1?[0,0]:limites([p.x-(p.x-center[0])*zoom/nuevo-dx/siguiente,p.y-(p.y-center[1])*zoom/nuevo-dy/siguiente])
 zoom=nuevo;ajustarPlano()
}
plano.onwheel=e=>{
 if(!escala||e.ctrlKey)return
 e.preventDefault()
 acercar(e.clientX,e.clientY,Math.exp(Math.max(-.55,Math.min(.55,-e.deltaY*.002))))
}
plano.onpointerdown=e=>{
 if(!escala||e.button!==0)return
 plano.setPointerCapture(e.pointerId)
 dedos.set(e.pointerId,e)
 tocar=dedos.size===1?e:null
}
plano.onpointermove=e=>{
 const anterior=dedos.get(e.pointerId)
 if(!anterior)return
 const dx=e.clientX-anterior.clientX,dy=e.clientY-anterior.clientY
 dedos.set(e.pointerId,e)
 if(tocar&&Math.hypot(e.clientX-tocar.clientX,e.clientY-tocar.clientY)>7)tocar=null
 if(dedos.size===2){
   const otro=[...dedos.values()].find(a=>a.pointerId!==e.pointerId)
   const x=anterior.clientX-otro.clientX,y=anterior.clientY-otro.clientY
   const k=Math.hypot(x+dx,y+dy)/Math.max(1,Math.hypot(x,y))
   acercar(otro.clientX+x/2,otro.clientY+y/2,k,dx/2,dy/2)
 }else if(zoom>1){
   center=limites([center[0]-dx/escala,center[1]-dy/escala])
   ajustarPlano()
 }
}
plano.onpointercancel=e=>{dedos.delete(e.pointerId);tocar=null}
plano.onpointerup=e=>{
 dedos.delete(e.pointerId)
 const inicio=tocar
 tocar=null
 if(!inicio||Math.hypot(e.clientX-inicio.clientX,e.clientY-inicio.clientY)>7||!visible.length)return
 const {x,y}=puntoPantalla(e.clientX,e.clientY)
 const dif=p=>Math.hypot(x-p.xy[0],y-p.xy[1])
 let p=visible.reduce((p,q)=>dif(p)<=dif(q)?p:q)
 if(dif(p)*escala>28){acercar(e.clientX,e.clientY,2);return}
 // Varias miradas comparten posición y hay estaciones comunes a dos rutas.
 const coinciden=visible.filter(q=>coincide(p,q))
 if(coinciden.length>1){
   const i=coinciden.findIndex(q=>q.capa===kind&&q.id===target.id&&(kind!=='anclas'||q.r===route))
   p=coinciden[(i+1)%coinciden.length]
 }
 zoom=Math.min(28,Math.max(zoom,1.55/(escala/zoom)))
 if(p.r){
   kind='anclas';choose(p.r,p.i)
 }else if(kind!==p.capa)layer('todo',p.id,null,true)
 else elegirSitio(list.indexOf(p))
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
const panoSitio=p=>p.capa==='sitios'?panos[p.id]:null
function vistaSitio(p){
 const location=[p.lat,p.lng], heading=Math.round(p.heading+360)%360
 const q=new URLSearchParams({key:config.embed,location,heading,pitch:0,fov:80,radius:12,source:'outdoor'})
 if(panoSitio(p))q.set('pano',panoSitio(p))
 return 'https://www.google.com/maps/embed/v1/streetview?'+q
}
function prepararEntradas(){
 const rutas360=all.map(p=>{
   const key=key360(p),entrada=fuentes.get(key)
   return [key,pretty(p.r)+' · '+p.clave+(!entrada?' · Archivo':entrada.idCercano?' · Cercana':'')]
 })
 const agrupar=(etiqueta,opciones)=>{
   if(!opciones.length)return
   const grupo=document.createElement('optgroup')
   grupo.label=etiqueta+' · '+formato(opciones.length)
   options(grupo,opciones)
   ui.entradas.append(grupo)
 }
 ui.entradas.replaceChildren()
 if(kind!=='anclas')agrupar(rangos[kind],list.map((p,i)=>[i,p.id+' · '+p.name+(panoSitio(p)?' · 360°':'')]))
 agrupar(rangos.anclas,rutas360)
 if(puntos.sitios&&kind!=='sitios'){
   const fotos=puntos.sitios.filter(panoSitio)
   agrupar('Sitios con 360°',fotos.map(p=>[p.id,p.id+' · '+p.name]))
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
 ui.calle.disabled=!camara()&&!fija()
 ui.comparar.textContent=fija()?'Fachada 3D':camara()?'Ver en 3D':'Ver en mapa'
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
 notificarVista()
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
 if(edificios()){fachada('foto');return}
 if(kind!=='anclas'&&!/^AIza[\w-]{35}$/.test(config.embed||'')){ui.google.click();return}
 prepararEntradas()
 stop();finish()
 ui.calle.setAttribute('aria-pressed','false');ui.plano.setAttribute('aria-pressed','false')
 ui.foto.setAttribute('aria-pressed','true')
 escena.cerrar();ui.escena.hidden=true;ui.mapa.hidden=true;ui.principal.hidden=true
 ui.real.hidden=false;ui.pieReal.hidden=false
 render360()
 // La estación se abre de inmediato. El listado de calles se incorpora
 // cuando está disponible, sin volver a cargar la panorámica activa.
 if(!map)cargarPlano().then(()=>{
   if(ui.real.hidden||kind!=='anclas')return
   prepararEntradas()
   ui.entradas.value=route.id+'/'+original().id
 }).catch(()=>{})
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
 const key=ui.entradas.value
 if(/^\d+$/.test(key)){selected=+key;render360();return}
 const p=all.find(a=>key360(a)===key)
 if(p&&kind==='anclas'){select360(p.r,p.i);return}
 // El selector permite pasar de la ruta a cualquier sitio con panorámica
 // y regresar sin limitar el próximo plano a la última capa consultada.
 if(p){route=p.r;step=p.i;heading=rumbo(route,step)}
 if(p||panos[key]){
   closeReal()
   ui.mapa.hidden=false
   ui.plano.setAttribute('aria-pressed','true')
   layer('todo',p?.id||key)
   if(p||config.embed)showReal()
   else ui.google.click()
 }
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
if(query.has('mapa')||/^(?:[PS]\d{3,4}|U\d+)$/.test(query.get('p'))||!query.has('p')&&!query.has('vista')&&!query.has('r')){
 await showMap()
 if(!ui.mapa.hidden&&actual()?.id===query.get('p')&&!query.has('mapa')){
   if(query.get('vista')==='3d'&&camara())showStreet()
   else if(query.get('vista')==='360'&&config.embed)showReal()
 }
}else if(query.get('vista')==='360')showReal()
else showStreet()

// Reutilizar el punto que se ve en pantalla y no el primer punto de la ruta.
ui.cotejo.onclick=()=>{
 if(edificios()||fija()){fachada('doble');return}
 const p=actual()
 if(!p)return
 const id=kind==='anclas'?route.id+'/'+p.clave:p.id
 const vista=!ui.real.hidden?'360':!ui.escena.hidden?'3d':'mapa'
 const url=new URL('./comparar.html',location.href)
 url.search=new URLSearchParams({grupo:kind==='anclas'?route.id:kind,id,volver:vista})
 location.assign(url)
}
