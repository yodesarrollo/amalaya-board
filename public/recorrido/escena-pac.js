// Controlador del recorrido. Cada intento tiene su propia ventana y señal de
// cancelación. Una respuesta tardía no puede sustituir otra vista o estación.
export function escenaPac(ui,{seleccion,actualizar,interrumpir}) {
  const visorVacio=ui.visor.cloneNode(false)
  const estado=ui.espera.querySelector('strong'), consejo=ui.espera.querySelector('span')
  let operacion, iniciarLigera, limite, movil, completa=false, girando=false
  const activa=()=>!ui.escena.hidden && operacion && !operacion.signal.aborted
  const post=data=>ui.visor.contentWindow?.postMessage(data,location.origin)
  let propuesto=new URLSearchParams(location.search).get('paisaje')!=='0'
  const verPropuesta=()=>propuesto&&ui.luz.value!=='base'
  function ambiente(){
    const visible=verPropuesta()
    ui.ambiente.disabled=ui.luz.value==='base'
    ui.ambiente.setAttribute('aria-pressed',String(visible))
    if(movil)movil.ambiente(visible)
    // La versión invalida el fotograma en reposo. El proyecto y la
    // ambientación se controlan por separado en la calle del PAC.
    if(completa)post({type:'amalaya:version',version:'actual',entorno:visible})
  }
  ui.ambiente.onclick=()=>{
    propuesto=!propuesto
    ambiente()
    const url=new URL(location.href)
    if(propuesto)url.searchParams.delete('paisaje')
    else url.searchParams.set('paisaje','0')
    history.replaceState(null,'',url)
  }
  const mover=(p,h)=>{
    if(!activa() || !p)return
    if(movil)movil(p,h)
    else if(completa)post({type:'amalaya:navigate',lng:p.lng,lat:p.lat,heading:h})
  }
  function quitarVisor(){
    clearTimeout(iniciarLigera)
    clearTimeout(limite)
    completa=false
    if(ui.visor.hasAttribute('src')){
      const siguiente=visorVacio.cloneNode(false)
      ui.visor.replaceWith(siguiente)
      ui.visor=siguiente
    }
  }
  function cerrar(){
    operacion?.abort()
    operacion=null
    quitarVisor()
    movil?.dispose?.()
    movil=null
    girando=false
    ui.compatible.hidden=true
    ui.detalle3d.hidden=true
    ui.rapido.hidden=true
    ui.reintentar.hidden=true
  }
  function mostrar(){
    const {p,h}=seleccion()
    ui.espera.hidden=true
    ui.visor.hidden=!!movil
    ui.compatible.hidden=!movil
    ui.detalle3d.hidden=!(completa && movil)
    if(!movil){
      post({type:'amalaya:walk-view',firstPerson:true})
    }
    ambiente()
    mover(p,h)
    actualizar()
  }
  function usarCompleta(){
    if(!activa()||!completa)return
    movil?.dispose?.()
    movil=null
    girando=false
    mostrar()
  }
  function fallo(){
    if(!activa()||movil||completa)return
    ui.espera.hidden=false
    estado.textContent='No se pudo abrir la calle'
    consejo.textContent='Puedes seguir explorando el mapa y las fotos.'
    ui.reintentar.hidden=false
    ui.rapido.hidden=true
    actualizar()
  }
  function cargarMovil(){
    if(!activa()||movil||completa)return
    if(operacion.ligera){
      if(operacion.falloLigera && !ui.visor.hasAttribute('src'))fallo()
      return
    }
    clearTimeout(iniciarLigera)
    const actual=operacion
    actual.ligera=true
    ui.rapido.hidden=true
    estado.textContent='Abriendo la calle…'
    import('./calle-ligera.js').then(async({iniciarLigera})=>{
      if(actual!==operacion||completa)return
      const dibujar=await iniciarLigera(ui.compatible,ui.luz,()=>{girando=true;interrumpir()},actual.signal)
      if(actual!==operacion||completa){dibujar.dispose?.();return}
      movil=dibujar
      mostrar()
    }).catch(()=>{
      if(actual!==operacion||completa)return
      actual.falloLigera=true
      if(!ui.visor.hasAttribute('src'))fallo()
      else {estado.textContent='Abriendo el modelo 3D…';ui.reintentar.hidden=false}
    })
  }
  function respaldo(){
    quitarVisor()
    ui.detalle3d.hidden=true
    if(movil){actualizar();return}
    cargarMovil()
  }
  function iniciar(){
    cerrar()
    operacion=new AbortController()
    ui.espera.hidden=false
    estado.textContent='Preparando la calle…'
    consejo.textContent='Arrastra para mirar a tu alrededor.'
    ui.luz.disabled=false
    ambiente()
    actualizar()
    const red=navigator.connection
    if(red?.saveData || /(^|-)2g$/.test(red?.effectiveType)||navigator.deviceMemory<=2){
      cargarMovil();return
    }
    const gl=document.createElement('canvas').getContext('webgl2')
    if(!gl){cargarMovil();return}
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    const src=new URL('../levantamiento/visor/index.html',document.baseURI)
    src.search=new URLSearchParams({embed:1,character:'sonora',route:'R-001',waypoint:3,
      view:'street',movement:'walk',clean:1,paisaje:verPropuesta()?1:0,heading:seleccion().h,luz:ui.luz.value})
    ui.visor.hidden=false
    ui.visor.src=src.href
    ui.rapido.hidden=false
    iniciarLigera=setTimeout(cargarMovil,2400)
    limite=setTimeout(respaldo,30000)
  }
  function recibir(e){
    if(!activa()||!ui.visor.hasAttribute('src')||e.origin!==location.origin||e.source!==ui.visor.contentWindow)return
    if(e.data?.type==='amalaya:failed'){respaldo();return}
    if(e.data?.type!=='amalaya:scene-ready'||completa)return
    clearTimeout(iniciarLigera);clearTimeout(limite)
    completa=true
    const doc=ui.visor.contentDocument
    const trazos=doc.getElementById('toggle-amalaya-routes')
    if(trazos){
      trazos.checked=false
      trazos.dispatchEvent(new Event('change'))
    }
    const style=doc.createElement('style')
    style.textContent='.board-embedded .character-control{display:none!important}.touch-walk{bottom:92px!important} .board-embedded .touch-walk button{border-radius:12px;background:#132321e3;border-color:#f3dec3}'
    doc.head.append(style)
    doc.addEventListener('pointerdown',interrumpir,true)
    doc.addEventListener('keydown',interrumpir,true)
    // Un giro libre no se puede transferir fielmente entre ambos motores.
    if(movil&&girando){ui.detalle3d.hidden=false;ambiente();return}
    usarCompleta()
  }
  addEventListener('message',recibir)
  ui.rapido.onclick=cargarMovil
  ui.reintentar.onclick=iniciar
  ui.detalle3d.onclick=()=>{interrumpir();usarCompleta()}
  ui.luz.onchange=()=>{
    interrumpir()
    if(movil){
      quitarVisor()
      ui.detalle3d.hidden=true
      mostrar()
    }else iniciar()
  }
  return {iniciar,cerrar,mover,get lista(){return !!movil||completa},get ligera(){return !!movil}}
}
