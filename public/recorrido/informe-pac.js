// El informe usa las cámaras registradas y el dictamen, sin descargar fotografías.
const el=Object.fromEntries([...document.querySelectorAll('[id]')].map(n=>[n.id,n]))
const leer=async ruta=>{
  const r=await fetch(ruta)
  if(!r.ok)throw Error(ruta)
  return r.json()
}
const local=globalThis.informeLocal
const base=local?.base||location.href
const url=ruta=>new URL(ruta,base).href
const crear=(tag,texto,clase)=>{
  const e=document.createElement(tag)
  if(texto!=null)e.textContent=texto
  if(clase)e.className=clase
  return e
}
const enlace=(href,texto)=>{
  const a=crear('a',texto)
  a.href=url(href)
  return a
}
function fila(nombre,info,titulo,detalle,extra,fin,estado){
  const e=crear('div',null,'registro')
  const a=crear('div'),b=crear('div'),c=crear('div')
  a.append(crear('b',nombre),crear('small',info))
  if(estado)a.append(crear('span',estado[0].toUpperCase()+estado.slice(1),'etiqueta '+estado))
  b.append(crear('span',titulo),crear('small',detalle))
  for(const x of [extra,fin])if(x)c.append(typeof x==='string'?crear('small',x):x)
  e.append(a,b,c)
  return e
}
const rutas={ 'R-000':'Serdán','R-001':'Guerrero','R-002':'Tumbado','R-003':'Tirado' }
const limpio=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const numero=n=>Number(n).toLocaleString('es-MX')
const q=new URLSearchParams(location.search)
function iniciar([{resumen,camaras,unidades,piloto,pilotoOrdinal},aud]){
  const r=aud.resumen,tot=resumen.total
  const indice=new Map(camaras.map(c=>[c.id,c]))
  el.marca.href=url('./sitios.html')
  el.abrir.href=url('./comparar.html')
  el.corte.textContent='Las 33 cuadras tienen cámara de revisión. Ninguna cuenta aún con aprobación visual completa.'
  for(const [n,t] of [[resumen.unidades,'unidades con encuadre'],[tot.ambas,'puntos con ambas fuentes'],[r.tomas,'tomas revisadas'],[r.verde,'tomas aprobadas']]){
    const e=crear('div')
    e.append(crear('b',numero(n)),t);el.cuentas.append(e)
  }
  const ejemplos=new Map([['piloto',{...indice.get(piloto),nombre:'La casa azul de Obregón',texto:'En C18, la esquina de C22 tapaba cuatro de cinco ejes de la fachada. Se despejaron los cinco. El radio del torreón y el retranqueo siguen estimados. Falta comprobar el mural y los vanos laterales.'}],
    ['ordinal',{...indice.get(pilotoOrdinal),nombre:'Cuadra 18 del tablero · C24',texto:'P014 queda a 102 m de R-001/P14. Se conserva su posición. Falta una fotografía registrada en este punto para emitir un dictamen.'}]])
  for(const u of unidades)if(u.numero===64||local?.fotos?.['U'+u.numero]){
    ejemplos.set('U'+u.numero,{...indice.get(u.camara),heading:u.heading,pitch:u.pitch,nombre:u.cuadra+' · '+u.numero+' / '+u.edificio,texto:u.numero===64?'El modelo anterior mostraba un muro liso. Se corrigió un desplazamiento de la fachada y se recuperaron cinco vanos entre los frentes de Chihuahua y Abasolo. La rotulación y las sombras del alero requieren revisión.':'La cámara se eligió por intersección con la geometría. Para comprobar la fachada, abre la referencia y revisa también las oclusiones.'})
  }
  for(const [k,c] of ejemplos)el.muestra.add(new Option(k==='piloto'?'C18 · R-001/P14':k==='ordinal'?'C24 · P014':c.nombre,k))
  function ver(k){
    const c=ejemplos.get(k)
    el.frente.textContent=c.nombre
    for(const n of [el.antes,el.despues])n.height=k.startsWith('U')?600:540
    el.muestra.value=k
    el.antes.src=local?.fotos[k][0]||'./'+k+'-previa.webp'
    el.despues.src=local?.fotos[k][1]||'./'+k+'-calle.webp'
    el.pose.textContent=c.id+'  ·  '+c.heading+'°  ·  inclinación '+c.pitch+'°  ·  campo '+c.fov+'°'
    el.lectura.textContent=c.texto
    el.referencia.hidden=!c.pano
    el.referencia.href='https://www.google.com/maps/@?'+new URLSearchParams({api:1,map_action:'pano',pano:c.archivo||c.pano,viewpoint:[c.lat,c.lng],heading:c.heading,pitch:c.pitch,fov:c.fov})
    el.doble.href=url('./comparar.html?'+new URLSearchParams({id:k.startsWith('U')?k:c.id,h:c.heading,pitch:c.pitch,fov:c.fov}))
  }
  el.muestra.onchange=()=>ver(el.muestra.value)
  const origen=q.get('camara')
  ver(origen===pilotoOrdinal?'ordinal':origen===ejemplos.get('U64')?.id?'U64':'piloto')
  const otras=camaras.filter(c=>!c.archivo)
  const estado={ambas:'Falta comparación fotográfica directa',soloPanorama:'Sin cámara 3D despejada',soloModelo:'Sin panorama registrado',sinPar:'Sin panorama ni cámara 3D'}
  const cola=otras.map(c=>({camara:c.id,heading:c.heading,estado:'gris',responsable:c.modelo?'A1':'A2',evidencia:estado[c.cobertura],tarea:c.modelo?'Confirmar el encuadre y solicitar revisión.':'Verificar la cobertura del modelo y el acceso a pie.',repetir:'./comparar.html?id='+encodeURIComponent(c.id)}))
  let tipo='todas',pagina=0
  const tam=8
  if(origen&&indice.has(origen)){
    el.buscar.value=origen
    if(!indice.get(origen).archivo)tipo='cola'
  }
  function listar(){
    const texto=limpio(el.buscar.value.trim())
    for(const e of el.filtros.children)e.setAttribute('aria-pressed',String(tipo===e.dataset.tipo))
    const fuente=tipo==='cola'?cola:aud.tomas
    const filtradas=fuente.filter(t=>{
      if(!['todas','cola',t.estado].includes(tipo))return false
      const c=indice.get(t.camara)
      return !texto||limpio([t.camara,t.aliases,c?.calle||rutas[t.camara.slice(0,5)],t.responsable,t.evidencia,t.tarea].join(' ')).includes(texto)
    })
    const inicio=pagina*tam
    const fragmento=document.createDocumentFragment()
    for(const t of filtradas.slice(inicio,inicio+tam)){
      const c=indice.get(t.camara)
      const nombre=c?.calle||rutas[t.camara.slice(0,5)]||'Mirada'
      const href=new URL(t.repetir,base)
      const antes=new URL(href);antes.searchParams.set('version','previa')
      fragmento.append(fila(t.camara,nombre+' · '+t.heading+'°',t.evidencia,t.responsable+' · '+t.tarea,
        enlace(href,'Repetir toma ↗'),c?.modelo?enlace(antes,'Anterior'):null,t.estado))
    }
    el.resultados.replaceChildren(fragmento)
    el.pagina.textContent=filtradas.length?numero(inicio+1)+'–'+numero(Math.min(inicio+tam,filtradas.length))+' de '+numero(filtradas.length):'Sin resultados'
    el.prev.disabled=!pagina
    el.next.disabled=inicio+tam>=filtradas.length
    el.metodo.textContent=tipo==='cola'?'Esta lista cuenta ubicaciones del PAC y miradas del proyecto. Siguen en gris hasta revisar sus imágenes. Se cuentan aparte de los sectores del archivo.':
      r.archivos+' panorámicas distintas en '+r.estaciones+' estaciones. Se revisaron cuatro sectores de 90° por panorama y una toma adicional de P14. Cada dictamen describe la diferencia principal del encuadre.'
  }
  for(const [id,label,n] of [['todas','Revisadas',r.tomas],['rojo','Rojo',r.rojo],['amarillo','Amarillo',r.amarillo],['verde','Verde',r.verde],['gris','Gris',r.gris],['cola','Puntos pendientes',cola.length]]){
    const btn=crear('button',label+' · '+numero(n))
    btn.dataset.tipo=id
    btn.onclick=()=>{pagina=0;tipo=id;el.buscar.value='';listar()}
    el.filtros.append(btn)
  }
  el.buscar.oninput=()=>{pagina=0;listar()}
  el.next.onclick=()=>{pagina++;listar();el.filtros.scrollIntoView({block:'start'})}
  el.prev.onclick=()=>{pagina--;listar();el.filtros.scrollIntoView({block:'start'})}
  listar()
  const cuadras=new Map()
  for(const u of unidades){
    if(!cuadras.has(u.cuadra))cuadras.set(u.cuadra,[])
    cuadras.get(u.cuadra).push(u)
  }
  for(const [id,l] of cuadras)el.cuadra.add(new Option(String(l[0].ordinal).padStart(2,'0')+' / '+id+' · '+l.length+' ud.',id))
  el.cuadra.value=origen===pilotoOrdinal||origen===ejemplos.get('U64')?.id?'C24':'C18'
  function bloque(){
    el.unidades.replaceChildren()
    for(const u of cuadras.get(el.cuadra.value)){
      const key='U'+u.numero,cam=indice.get(u.camara)
      const link=ejemplos.has(key)?crear('button','Antes y después'):enlace('./comparar.html?id='+key+'&version=previa','Anterior')
      if(ejemplos.has(key))link.onclick=()=>{ver(key);el.piloto.scrollIntoView()}
      el.unidades.append(fila(u.edificio,'Unidad '+u.numero,cam.id+' · '+u.heading+'° · '+(cam.archivo?'Archivo 360°':'Street View en línea'),
       (u.alternativas.length+1)+' cámara'+(u.alternativas.length?'s':'')+' · A1 / A2 · '+(u.citada?'Referencia citada en el levantamiento. ':'')+'Pendiente de dictamen integral.',enlace('./comparar.html?id='+key,'Comparar ↗'),link,'gris'))
    }
  }
  el.cuadra.onchange=bloque;bloque()
  el.rendimiento.textContent=aud.notaMetricas
  for(const grupo of aud.metricas){
    const panel=crear('div',null,'medida')
    panel.append(crear('b',grupo.motor+' · anterior → actual'))
    for(const [m,antes,despues] of grupo.filas){
      const f=crear('div')
      f.append(crear('span',m),crear('span',antes+' → '+despues))
      panel.append(f)
    }
    el.metricas.append(panel)
  }
  el.horas.textContent=aud.horas
  for(const a of aud.equipo)el.equipo.append(fila(...a))
  el.cobertura.textContent='Se registraron '+numero(tot.encuadres)+' posiciones de recorrido, incluidas visitas repetidas. '+tot.ambas+' tienen modelo e identificador fotográfico, '+tot.soloPanorama+' solo identificador, '+tot.soloModelo+' solo modelo y '+tot.sinPar+' carecen de ambos. Hay '+tot.idsPanorama+' panoramas distintos identificados, '+tot.idsConModelo+' asociados con al menos una cámara 3D. De los 1,165 sitios del PAC, 991 cuentan con identificador de Google. La disponibilidad actual se verifica al abrir cada toma.'
}
try{
  iniciar(local?.datos||await Promise.all([leer('./camaras-pac.json'),leer('./auditoria-pac.json')]))
}catch(e){
  el.corte.textContent='No se pudo cargar el informe completo. Vuelve a abrirlo con conexión.'
  console.error(e)
}
