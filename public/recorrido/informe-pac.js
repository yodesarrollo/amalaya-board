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
  for(const [n,t] of [[resumen.unidades,'unidades con encuadre'],[tot.ambas,'puntos con ambas fuentes'],[r.tomas,'tomas revisadas'],[r.verde,'tomas en verde']]){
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
    el.doble.href=url('./comparar.html?'+new URLSearchParams({id:k.startsWith('U')?k:c.id,version:'v186',h:c.heading,pitch:c.pitch,fov:c.fov}))
  }
  el.muestra.onchange=()=>ver(el.muestra.value)
  const origen=q.get('camara')
  ver(origen===pilotoOrdinal?'ordinal':origen===ejemplos.get('U64')?.id?'U64':'piloto')
  const otras=camaras.filter(c=>!c.archivo)
  const estado={ambas:'Falta comparación fotográfica directa',soloPanorama:'Sin cámara 3D despejada',soloModelo:'Sin panorama registrado',sinPar:'Sin panorama ni cámara 3D'}
  const cola=otras.map(c=>({camara:c.id,heading:c.heading,estado:'gris',responsable:c.modelo?'A1':'A2',evidencia:estado[c.cobertura],tarea:c.modelo?'Confirmar el encuadre y solicitar revisión.':'Verificar la cobertura del modelo y el acceso a pie.',repetir:'./comparar.html?id='+encodeURIComponent(c.id)}))
  const lote=aud.tomas.filter(t=>t.lote)
  let soloLote=lote.length>0&&q.get('lote')==='1'
  const historicas=aud.tomas.length-lote.length
  const rotulo=s=>s.charAt(0).toUpperCase()+s.slice(1)
  const conteos=new Map()
  for(const t of lote)conteos.set(t.lote.mejora,(conteos.get(t.lote.mejora)||0)+1)
  if(lote.length){
    el.alcance.hidden=false
    el.primero.textContent='Lote 1 · '+lote.length+' tomas'
    el.todas.textContent='Informe completo · '+aud.tomas.length
    el.corte.textContent='Se volvieron a revisar las primeras '+lote.length+' tomas. Las otras '+historicas+' conservan el dictamen de #186.'
    el.balance.append(crear('b','Cambio respecto a #186'))
    for(const [clave,nombre,singular] of [['resuelta','resueltas','resuelta'],['parcial','parciales','parcial'],['sin cambio','sin cambio'],['regresión','con regresión'],['sin evidencia','sin evidencia']]){
      if(!conteos.has(clave))continue
      const n=conteos.get(clave)
      el.balance.append(crear('span',n+' '+(n===1&&singular?singular:nombre)))
    }
  }
  function revisada(t,nombre){
    const l=t.lote,registro=crear('article',null,'contraste')
    const cabecera=crear('div',null,'fila')
    const id=crear('div')
    id.append(crear('b','Toma '+String(l.n).padStart(2,'0')+' · '+t.camara),
      crear('small',nombre+' · '+t.heading+'° · Inclinación '+t.pitch+'° · Campo '+t.fov+'°'))
    const cambio=l.mejora==='parcial'?'Mejora parcial':rotulo(l.mejora)
    cabecera.append(id,crear('span',cambio,'mejora'))
    const par=crear('div',null,'dictamenes')
    for(const [version,label,estado,texto] of [
      ['v186','Antes · #186',l.estadoAntes,l.evidenciaAntes],
      ['calle','Después · actual',t.estado,t.evidencia]
    ]){
      const u=new URL(t.repetir,base)
      u.searchParams.set('version',version)
      const item=crear('div'),a=enlace(u,label+' ↗')
      a.setAttribute('aria-label',label+' · Toma '+l.n+' · '+t.camara+' · '+t.heading+'°')
      item.append(a,crear('span',rotulo(estado),'etiqueta '+estado),crear('p',texto))
      par.append(item)
    }
    const detalle=crear('details')
    detalle.append(crear('summary','Cambio, referencia y límites'))
    for(const [titulo,texto] of [['Intervención',l.cambio],['Referencia',l.ancla],['Límites',l.incertidumbre],[t.responsable,t.tarea]]){
      const p=crear('p')
      p.append(crear('b',titulo+' · '),texto)
      detalle.append(p)
    }
    registro.append(cabecera,par,detalle)
    return registro
  }
  let tipo='todas',pagina=0
  const tam=8
  if(origen&&indice.has(origen)){
    el.buscar.value=origen
    if(!soloLote&&!indice.get(origen).archivo)tipo='cola'
  }
  function listar(){
    const texto=limpio(el.buscar.value.trim())
    for(const e of el.filtros.children)e.setAttribute('aria-pressed',String(tipo===e.dataset.tipo))
    const fuente=tipo==='cola'?cola:soloLote?lote:aud.tomas
    const filtradas=fuente.filter(t=>{
      if(!['todas','cola',t.estado].includes(tipo))return false
      const c=indice.get(t.camara)
      return !texto||limpio([t.camara,t.aliases,c?.calle||rutas[t.camara.slice(0,5)],t.responsable,t.evidencia,t.tarea,
        t.lote?.evidenciaAntes,t.lote?.cambio,t.lote?.ancla,t.lote?.mejora].join(' ')).includes(texto)
    })
    const inicio=pagina*tam
    const fragmento=document.createDocumentFragment()
    for(const t of filtradas.slice(inicio,inicio+tam)){
      const c=indice.get(t.camara)
      const nombre=c?.calle||rutas[t.camara.slice(0,5)]||'Mirada'
      if(t.lote){
        fragmento.append(revisada(t,nombre))
        continue
      }
      const href=new URL(t.repetir,base)
      const historica=tipo!=='cola'
      if(historica)href.searchParams.set('version','v186')
      const antes=new URL(href);antes.searchParams.set('version','previa')
      fragmento.append(fila(t.camara,nombre+' · '+t.heading+'°',t.evidencia,t.responsable+' · '+t.tarea,
        enlace(href,historica?'Ver #186 ↗':'Repetir toma ↗'),c?.modelo?enlace(antes,'Anterior · #185'):null,t.estado))
    }
    el.resultados.replaceChildren(fragmento)
    el.pagina.textContent=filtradas.length?numero(inicio+1)+'–'+numero(Math.min(inicio+tam,filtradas.length))+' de '+numero(filtradas.length):'Sin resultados'
    el.prev.disabled=!pagina
    el.next.disabled=inicio+tam>=filtradas.length
    el.metodo.textContent=tipo==='cola'?'Estas ubicaciones y miradas se cuentan aparte. Siguen en gris hasta revisar sus imágenes.':
      soloLote?'Antes y después abren el mismo encuadre frente a la foto de archivo. El color evalúa solo el rasgo señalado.':
      r.archivos+' panorámicas distintas en '+r.estaciones+' estaciones. Se revisaron cuatro sectores de 90° por panorama y una toma adicional de P14. Cada dictamen describe la diferencia principal del encuadre.'
  }
  function filtros(){
    el.revision.classList.toggle('lote',soloLote)
    el.primero.setAttribute('aria-pressed',String(soloLote))
    el.todas.setAttribute('aria-pressed',String(!soloLote))
    el.balance.hidden=!soloLote
    el.filtros.replaceChildren()
    const lista=soloLote?lote:aud.tomas
    for(const [id,label] of [['todas',soloLote?'Todas':'Revisadas'],['rojo','Rojo'],['amarillo','Amarillo'],['verde','Verde'],['gris','Gris'],['cola','Puntos pendientes']]){
      if(soloLote&&id==='cola')continue
      const n=id==='cola'?cola.length:id==='todas'?lista.length:lista.filter(t=>t.estado===id).length
      const btn=crear('button',label+' · '+numero(n))
      btn.dataset.tipo=id
      btn.onclick=()=>{pagina=0;tipo=id;el.buscar.value='';listar()}
      el.filtros.append(btn)
    }
    listar()
  }
  function alcance(nuevo){
    soloLote=nuevo
    pagina=0
    tipo='todas'
    el.buscar.value=''
    if(!local){
      const u=new URL(location.href)
      u.searchParams.delete('camara')
      if(nuevo)u.searchParams.set('lote','1')
      else u.searchParams.delete('lote')
      history.replaceState(null,'',u)
    }
    filtros()
  }
  el.primero.onclick=()=>alcance(true)
  el.todas.onclick=()=>alcance(false)
  el.buscar.oninput=()=>{pagina=0;listar()}
  el.next.onclick=()=>{pagina++;listar();el.filtros.scrollIntoView({block:'start'})}
  el.prev.onclick=()=>{pagina--;listar();el.filtros.scrollIntoView({block:'start'})}
  filtros()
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
    panel.append(crear('b',grupo.motor+' · #185 → #186'))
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
