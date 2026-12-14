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
  el.marca.href=url('./sitios.html?mapa=todo')
  el.abrir.href=url('./comparar.html')
  el.corte.textContent='Las 33 cuadras tienen cámara de revisión. Ninguna cuenta aún con aprobación visual completa.'
  el.encuadres.textContent=numero(resumen.unidades)+' unidades con encuadre y '+numero(tot.ambas)+' puntos con ambas fuentes.'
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
    el.antes.src=local?.fotos?.[k]?.[0]||'./'+k+'-previa.webp'
    el.despues.src=local?.fotos?.[k]?.[1]||'./'+k+'-calle.webp'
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
  const nuevas=aud.tomas.filter(t=>t.revision100)
  const ampliacion=aud.tomas.filter(t=>t.revision253)
  const lote1=nuevas.length?nuevas.filter(t=>t.revision100.n<=50):aud.tomas.filter(t=>t.lote)
  const grupos=new Map([
    ['',aud.tomas],['253',ampliacion],
    ['3',ampliacion.filter(t=>t.revision253.n<=150)],
    ['4',ampliacion.filter(t=>t.revision253.n>150&&t.revision253.n<=200)],
    ['5',ampliacion.filter(t=>t.revision253.n>200)],['100',nuevas],['1',lote1],['2',nuevas.filter(t=>t.revision100.n>50)]
  ])
  const revision=t=>t.revision253||t.revision100||t.lote
  const conFechas=t=>!!t.revision253?.historicas?.length
  const rotulo=s=>s.charAt(0).toUpperCase()+s.slice(1)
  const actualizadas=nuevas.length||lote1.length
  if(actualizadas){
    el.alcance.hidden=false
    el.todas.textContent='Informe completo · '+numero(aud.tomas.length)
    el.corte.textContent='Las primeras '+actualizadas+' tomas comparan '+(nuevas.length?'#188':'#186')+' con el modelo actual.'
    const resto=aud.tomas.length-actualizadas
    if(resto)el.corte.append(' Las otras '+resto+' conservan el dictamen de #186.')
  }
  if(ampliacion.length){
    el.corte.textContent='En 1–100 se compara el modelo de #188 con el actual. En 101–253 se comparan #189 y el actual para revisar los hallazgos de #186.'
  }
  function resumenGrupo(lista){
    const verdes=lista.filter(t=>t.estado==='verde').length
    el.revisadas.textContent=numero(lista.length)
    el.verdes.textContent=numero(verdes)
    el.pendientes.textContent=numero(lista.length-verdes)
    el.balance.hidden=!grupo
    if(!grupo)return
    el.balance.replaceChildren(crear('b',lista[0]?.revision253?'Resultado de la revisión':'Cambio respecto a '+(nuevas.length?'#188':'#186')))
    for(const [clave,nombre,singular] of [['resuelta','resueltas','resuelta'],['conservada','conservadas','conservada'],['parcial','parciales','parcial'],['sin cambio','sin cambio'],['regresión','con regresión'],['sin evidencia','sin evidencia']]){
      const n=lista.filter(t=>revision(t).mejora===clave).length
      if(n)el.balance.append(crear('span',n+' '+(n===1&&singular?singular:nombre)))
    }
  }
  function repetir(t,version,pose){
    const u=new URL(t.repetir,base)
    u.searchParams.set('version',version)
    if(pose){
      if(pose.camara)u.searchParams.set('id',pose.camara)
      u.searchParams.set('h',pose.heading)
      u.searchParams.set('pitch',pose.pitch)
      u.searchParams.set('fov',pose.fov)
    }
    return u
  }
  function revisada(t,nombre){
    const l=revision(t),registro=crear('article',null,'contraste')
    registro.dataset.toma=l.n
    const cabecera=crear('div',null,'fila')
    const id=crear('div')
    id.append(crear('b','Toma '+String(l.n).padStart(2,'0')+' · '+t.camara),
      crear('small',nombre+' · '+t.heading+'° · Inclinación '+t.pitch+'° · Campo '+t.fov+'°'))
    const cambio=l.mejora==='parcial'?'Mejora parcial':rotulo(l.mejora)
    cabecera.append(id,crear('span',cambio,'mejora'))
    const par=crear('div',null,'dictamenes')
    const anterior=t.revision253?'189':t.revision100?'188':'186'
    for(const [version,label,estado,texto] of [
      ['v'+anterior,'Antes · #'+anterior,l.estadoAntes,l.evidenciaAntes],
      ['calle','Después · actual',t.estado,t.evidencia]
    ]){
      const item=crear('div'),a=enlace(repetir(t,version),label+' ↗')
      a.setAttribute('aria-label',label+' · Toma '+l.n+' · '+t.camara+' · '+t.heading+'°')
      item.append(a,crear('span',rotulo(estado)+(t.revision253&&version==='v189'?' en #186':''),'etiqueta '+estado),crear('p',texto))
      par.append(item)
    }
    registro.append(cabecera,par)
    if(l.complemento){
      const c=l.complemento
      const extra=crear('p',null,'complemento')
      const otra=c.camara&&c.camara!==t.camara
      const titulo=otra?'Ver desde '+c.camara+' ↗':'Repetir vista complementaria ↗'
      extra.append(enlace(repetir(t,'calle',c),titulo),' · '+c.motivo)
      registro.append(extra)
    }
    if(l.historicas?.length){
      const fotos=crear('p','Sin el camión en Street View · ','fechas')
      for(const [i,f] of l.historicas.entries()){
        if(i)fotos.append(' · ')
        const params=new URLSearchParams({api:1,map_action:'pano',pano:f.pano,viewpoint:[f.lat,f.lng],heading:335,pitch:-1,fov:75})
        fotos.append(enlace('https://www.google.com/maps/@?'+params,f.fecha+' ↗'))
      }
      registro.append(fotos)
    }
    const detalle=crear('details')
    detalle.append(crear('summary','Cambio, referencia y límites'))
    for(const [titulo,texto] of [['Tarea en #'+(t.revision253?'186':anterior),l.tareaAntes],['Intervención',l.cambio],['Referencia',l.ancla],['Límites',l.incertidumbre],[t.responsable,t.tarea]]){
      if(!texto)continue
      const p=crear('p')
      p.append(crear('b',titulo+' · '),texto)
      detalle.append(p)
    }
    if(t.revision100&&ampliacion.length){
      const referencia=crear('p')
      referencia.append(enlace(repetir(t,'v189'),'Archivo · #189 ↗'),' · Corte de las primeras 100 tomas.')
      detalle.append(referencia)
    }
    if(t.revision100&&t.lote){
      const archivo=crear('p')
      archivo.append(enlace(repetir(t,'v186'),'Archivo · #186 ↗'),' · '+rotulo(t.lote.estadoAntes)+' · '+t.lote.evidenciaAntes)
      detalle.append(archivo)
    }
    const destino=new URL('./informe-pac.html',base)
    if(grupo)destino.searchParams.set('lote',grupo)
    destino.searchParams.set('toma',l.n)
    detalle.append(enlace(destino,'Enlace a la toma '+l.n))
    registro.append(detalle)
    return registro
  }
  let grupo=grupos.get(q.get('lote'))?.length?q.get('lote'):''
  let tipo='todas',pagina=0
  const tam=8
  const directa=Number(q.get('toma'))
  if(Number.isInteger(directa)&&directa>0){
    el.buscar.value='Toma '+directa
  }else if(origen&&indice.has(origen)){
    el.buscar.value=origen
    if(!grupo&&!indice.get(origen).archivo)tipo='cola'
  }
  function sincronizar(toma){
    if(local)return
    const u=new URL(location.href)
    if(grupo)u.searchParams.set('lote',grupo)
    else u.searchParams.delete('lote')
    if(toma)u.searchParams.set('toma',toma)
    else u.searchParams.delete('toma')
    if(el.buscar.value!==origen||!origen)u.searchParams.delete('camara')
    if(u.href!==location.href)history.replaceState(null,'',u)
  }
  function listar(){
    const texto=limpio(el.buscar.value.trim())
    const toma=tipo!=='cola'&&texto.match(/^(?:toma\s*|#)?(\d+)$/)?.[1]
    sincronizar(toma)
    for(const e of el.filtros.children)e.setAttribute('aria-pressed',String(tipo===e.dataset.tipo))
    const fuente=tipo==='cola'?cola:grupos.get(grupo)
    const filtradas=fuente.filter(t=>{
      if(tipo==='fechas' ? !conFechas(t) : !['todas','cola',t.estado].includes(tipo))return false
      const l=revision(t)
      if(toma)return l?.n===Number(toma)
      const c=indice.get(t.camara)
      return !texto||limpio([t.camara,t.aliases,c?.calle||rutas[t.camara.slice(0,5)],t.responsable,t.evidencia,t.tarea,
        l?.evidenciaAntes,l?.tareaAntes,l?.cambio,l?.ancla,l?.mejora,l?.incertidumbre,l?.complemento?.motivo,t.lote?.evidenciaAntes].join(' ')).includes(texto)
    })
    const inicio=pagina*tam
    const fragmento=document.createDocumentFragment()
    for(const t of filtradas.slice(inicio,inicio+tam)){
      const c=indice.get(t.camara)
      const nombre=c?.calle||rutas[t.camara.slice(0,5)]||'Mirada'
      if(revision(t)){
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
      tipo==='fechas'?'En estas tres tomas el camión oculta el frente. Los enlaces de julio de 2022 y enero de 2026 muestran las fachadas despejadas.':
      grupo?'El verde se limita al detalle señalado. Si la referencia lo oculta, abre la vista de apoyo. El gris indica que falta evidencia.':
      r.archivos+' panorámicas en '+r.estaciones+' estaciones. Se revisaron cuatro sectores de 90° por panorama y una toma adicional de P14. El verde se limita al rasgo revisado. Los sitios sin archivo se cuentan aparte.'
  }
  function filtros(){
    const lista=grupos.get(grupo)
    resumenGrupo(lista)
    el.revision.classList.toggle('lote',!!grupo)
    for(const btn of el.alcance.children)btn.setAttribute('aria-pressed',String(btn.dataset.lote===grupo))
    el.filtros.replaceChildren()
    for(const [id,label] of [['todas',grupo?'Todas':'Revisadas'],['rojo','Rojo'],['amarillo','Amarillo'],['verde','Verde'],['gris','Gris'],['fechas','Otras fechas'],['cola','Puntos sin archivo']]){
      if(grupo&&id==='cola'||id==='fechas'&&!lista.some(conFechas))continue
      const n=id==='cola'?cola.length:id==='todas'?lista.length:lista.filter(id==='fechas'?conFechas:t=>t.estado===id).length
      const btn=crear('button',label+' · '+numero(n))
      btn.dataset.tipo=id
      btn.onclick=()=>{pagina=0;tipo=id;el.buscar.value='';listar()}
      el.filtros.append(btn)
    }
    listar()
  }
  for(const btn of el.alcance.children){
    btn.hidden=!grupos.get(btn.dataset.lote).length
    btn.onclick=()=>{
      grupo=btn.dataset.lote
      pagina=0
      tipo='todas'
      el.buscar.value=''
      filtros()
    }
  }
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
