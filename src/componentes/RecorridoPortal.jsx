import { cargarRed, urlFuente } from '../red-recorrido.js'
import {VERSION_CAMINATA} from '../caminata-version.js'
import {usarEstadoCaminata} from '../usarEstadoCaminata.js'
import { useContext, useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { ArrowUpRight, ChevronLeft, ChevronRight, Maximize2, Share2, LocateFixed, Map, PersonStanding, Scan, X, Compass } from 'lucide-react'
import { rumboRuta, mensajeRecorrido, urlPanorama, PLAN } from '../recorrido-state'
import SitiosPAC from './SitiosPAC.jsx'
import '../recorrido.css'
import { crearMundoMapa, importarMundoMapa, leerContextoMapa } from '../levantamiento-mapa.js'
import { encuadrarPac, montarConjuntoPac, montarExpansionPac } from '../mapa-conjunto-pac.js'
import {
  PortalProviderActivoContext,
  cargarContenidoPortalPublico,
  usarContenidoPortal,
} from '../portal-contenido-cliente.js'
const BASE = import.meta.env.BASE_URL
const HOME = [-110.9542, 29.07615]
const INITIAL = new URLSearchParams(location.search)

const EMPTY_SPACES = []
export default function RecorridoPortal({ board = false, espacios = EMPTY_SPACES, onAbrirEspacio, espacioAbierto }) {
  const { contenido: contenidoContexto } = usarContenidoPortal()
  const providerActivo = useContext(PortalProviderActivoContext)
  const [contenidoPublico, setContenidoPublico] = useState(null)
  const contenido = contenidoPublico || contenidoContexto
  useEffect(() => {
    if (board || providerActivo) return
    const abort = new AbortController()
    cargarContenidoPortalPublico({ signal: abort.signal }).then((res) => {
      if (!abort.signal.aborted && res.ok && res.contenido) {
        setContenidoPublico(res.contenido)
      }
    })
    return () => abort.abort()
  }, [board, providerActivo])
  const [routes, setRoutes] = useState([]), [observations, setObservations] = useState([])
  const [routeId, setRouteId] = useState(INITIAL.get('ruta') || 'R-001'), [index, setIndex] = useState(4)
  const [observationId, setObservationId] = useState('')
  const [mode, setMode] = useState(['map','walk','360'].includes(INITIAL.get('vista'))?INITIAL.get('vista'):'map'), [version, setVersion] = useState(INITIAL.get('version')==='amalaya'?'amalaya':'actual')
  const [status, setStatus] = useState('Preparando el territorio…'), [error, setError] = useState('')
  const [plan, setPlan] = useState(false), [mapReady, setMapReady] = useState(false)
  const [pacAbierto, setPacAbierto] = useState(false)
  const [spaceSearch,setSpaceSearch] = useState(''), [showSpaces,setShowSpaces] = useState(true), [showRoutes,setShowRoutes] = useState(true)
  const spacesRef=useRef([])
  const [notice,setNotice] = useState(''), [frameReady,setFrameReady] = useState(false)
  const cameraState = useRef(null), pins = useRef([]), focusedPoint = useRef('')
  const root = useRef(), container = useRef(), map = useRef(), layer = useRef(), frame = useRef(), latest = useRef()
  useEffect(()=>{
    if (!board && (INITIAL.get('vista')==='360' || INITIAL.get('vista')==='walk') && matchMedia('(max-width:760px)').matches)
      root.current?.querySelector('.tour-toolbar')?.scrollIntoView({block:'start'})
  },[board])
  const [walkAttempt,setWalkAttempt] = useState(0)
  const [mapAttempt,setMapAttempt] = useState(0), [slow,setSlow] = useState(false)
  const walkState = usarEstadoCaminata(frame,mode === 'walk' && !pacAbierto,walkAttempt)
  const [mapFallback,setMapFallback] = useState(INITIAL.get('ligero')==='1')
  const mapLight = mode==='map' && mapFallback
  const lightView = mapLight || (mode === 'walk' && walkState === 'light')
  const inicio360 = useRef(''), ultimo360 = useRef(null)
  const route = routes.find(r => r.id === routeId) || routes[0]
  const obs = observations.find(p => p.id === observationId)
  const point = obs || route?.puntos[index]
  const heading = obs?.headingDegrees ?? (route ? rumboRuta(route.puntos,index) : 0)
  if (mode !== '360' || obs || pacAbierto) { inicio360.current = ''; ultimo360.current = null }
  else if (point && !inicio360.current) inicio360.current = urlPanorama(BASE,route,point)
  latest.current = { routes, point, heading, version, mode, route, index, obs }
  const send = (versionOnly = false) => {
    const s = latest.current
    if (!s.point || !frame.current) return
    if (s.mode === 'walk') frame.current.contentWindow?.postMessage({ type:versionOnly?'amalaya:version':'amalaya:navigate',lat:s.point.lat,lng:s.point.lng,heading:s.heading,version:s.version }, location.origin)
    else if (s.mode === '360' && !s.obs) {
      const prev = ultimo360.current
      const orientar = !prev || prev.route !== s.route.id || Math.abs(prev.i - s.index) > 1
      if (!versionOnly && (!prev || prev.route !== s.route.id || prev.i !== s.index)) {
        ultimo360.current = { route:s.route.id, i:s.index }
        frame.current.contentWindow?.postMessage({ tipo:'ir360', ruta:s.route.id, punto:s.point.id },location.origin)
      }
      frame.current.contentWindow?.postMessage({ tipo:'version360',version:s.version,...(!versionOnly && orientar?{heading:s.heading}:{}) }, location.origin)
    }
  }
  useEffect(() => {
    const abort = new AbortController()
    Promise.all([
      cargarRed(BASE,abort.signal),
      fetch(`${BASE}levantamiento/data/amalaya-observations.json`,{signal:abort.signal}).then(r=>r.ok?r.json():{points:[]}),
    ]).then(([r,o])=>{ setRoutes(r.rutas); setObservations(o.points || []); const selected=r.rutas.find(x=>x.id===INITIAL.get('ruta')) || r.rutas[0]; if(selected){const i=selected.puntos.findIndex(x=>x.id===INITIAL.get('punto'));const inicio=INITIAL.has('ruta')?0:selected.puntos.findIndex(x=>x.clave==='P05');setIndex(i>=0?i:Math.max(0,inicio))};if((o.points||[]).some(x=>x.id===INITIAL.get('observacion')))setObservationId(INITIAL.get('observacion')) }).catch(e=>{if(e.name!=='AbortError')setError(e.message)})
    return ()=>abort.abort()
  },[])
  useEffect(() => {
    setMapReady(false)
    setError('')
    setStatus('Preparando el territorio…')
    setSlow(false)
    if(mode!=='map'||mapFallback||pacAbierto)return
    let alive = true, failed = false, world, api, m
    let timer
    const fallback=()=>{if(!alive||failed)return;failed=true;clearTimeout(timer);abort.abort();setMapReady(false);setError('No se pudo iniciar el modelo 3D. Puedes reintentar o elegir la vista ligera.')}
    const abort = new AbortController()
    const base = `${BASE}levantamiento/`
    // A slow connection suggests the light view; it never selects it for the user.
    timer=setTimeout(()=>{if(alive&&!failed)setSlow(true)},15000)
    ;(async()=>{
      try {
        api = await importarMundoMapa(base, abort.signal)
        world = await crearMundoMapa(api, base, abort.signal)
        if (!alive || failed) { api.disposeWorld(world);world=null;return }
        // Bundled OSM vector context keeps the map usable without a remote tile service.
        const osm = await leerContextoMapa(api, base, abort.signal)
        if(!alive||failed)return
        const features = osm.elements.filter(e=>e.tags?.highway && e.geometry?.length>1).map(e=>({type:'Feature',properties:{name:e.tags.name||''},geometry:{type:'LineString',coordinates:e.geometry.map(p=>[p.lon,p.lat])}}))
        m = new maplibregl.Map({container:container.current,center:HOME,zoom:15,pitch:38,bearing:0,maxZoom:21,minZoom:10,
          ...(cameraState.current || {}),
          antialias:true,
          style:{version:8,sources:{city:{type:'geojson',data:{type:'FeatureCollection',features},attribution:'© OpenStreetMap contributors'}},layers:[
            {id:'ground',type:'background',paint:{'background-color':'#ddd8ca'}},
            {id:'streets-border',type:'line',source:'city',paint:{'line-color':'#bdb6a8','line-width':['interpolate',['linear'],['zoom'],15,3,19,25]}},
            {id:'streets',type:'line',source:'city',paint:{'line-color':'#eeebe3','line-width':['interpolate',['linear'],['zoom'],15,1.5,19,20]}},
          ]}})
        map.current = m
        m.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'bottom-right')
        m.addControl(new maplibregl.ScaleControl(),'bottom-left')
        m.on('style.load',()=>{
          if(!alive||failed)return
          try {
          if (!cameraState.current) encuadrarPac(m,{top:18,bottom:48})
          const actualizarEscala = () => m.getContainer().classList.toggle('tour-general',m.getZoom()<17.6)
          m.on('zoom',actualizarEscala)
          actualizarEscala()
          const signal = abort.signal
          montarExpansionPac({map:m,base:BASE,signal}).then(r=>{
            if (alive && r?.faltantes) setNotice('Falta parte del contexto urbano. Puedes consultar el plano en Ver todo.')
          }).catch(()=>{if (alive) setNotice('No se pudo cargar el contexto de las cuadras exteriores.')})
          if (world.userData.entornoPAC) {
            for (const id of ['expansion-pac-3d','expansion-pac-borde']) {
              if (m.getLayer(id)) m.setLayoutProperty(id,'visibility','none')
            }
          }
          const l = api.createMapLayer({mercator:maplibregl.MercatorCoordinate,world})
          layer.current=l; m.addLayer(l); l.setScenario(latest.current.version)
          m.addSource('route',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
          m.addLayer({id:'route-line',type:'line',source:'route',paint:{
            'line-color':['get','color'],'line-width':['case',['get','activa'],3,1.8],
            'line-opacity':['case',['get','activa'],.85,.64]
          }})
          montarConjuntoPac({map:m,base:BASE,signal,onSelect:p=>{
            if (!alive) return
            if (latest.current.obs?.id==='P031') {
              // Esa observación está fuera del PAC. Conservar su ID al regresar.
              window.open(BASE+'recorrido/sitios.html?mapa=todo&p='+encodeURIComponent(p.id),'_blank','noopener')
              return
            }
            const detail = {id:p.id, vista:p.id.startsWith('S') && p.pano ? '360' : 'mapa'}
            window.dispatchEvent(new CustomEvent('amalaya:abrir-pac',{detail}))
          }}).catch(()=>{if(alive)setNotice('El índice del mapa no respondió. Abre Ver todo para reintentar.')})
          clearTimeout(timer);setSlow(false);setMapReady(true);setStatus('Levantamiento conectado')
          } catch { fallback() }
        })
        m.on('error',fallback);m.on('webglcontextlost',fallback)
      } catch(e) { if(alive && e.name!=='AbortError')fallback() }
    })()
    return ()=>{ alive=false;clearTimeout(timer);abort.abort();if(m){cameraState.current={center:m.getCenter().toArray(),zoom:m.getZoom(),pitch:m.getPitch(),bearing:m.getBearing()};m.remove()}else if(world)api.disposeWorld(world);map.current=null;layer.current=null }
  },[mode,mapFallback,mapAttempt,pacAbierto])
  useEffect(()=>{
    if(!mapReady || !map.current || !board || !showSpaces)return
    const m=map.current
    const markers=espacios.map(space=>{
      const el=document.createElement('button');el.className='tour-space-pin';el.setAttribute('role','button');el.textContent=space.nombre
      el.setAttribute('aria-label',`Abrir ficha: ${space.nombre}`);el.setAttribute('aria-pressed',String(space.id===espacioAbierto));el.title=space.referencia
      el.onclick=()=>onAbrirEspacio?.(space.id)
      const marker=new maplibregl.Marker({element:el,anchor:'bottom',offset:[0,-10]}).setLngLat(space.coordinates).addTo(m)
      el.setAttribute('aria-label',`Abrir ficha: ${space.nombre}`)
      return marker
    })
    spacesRef.current=markers
    return()=>{markers.forEach(m=>m.remove());spacesRef.current=[]}
  },[mapReady,board,espacios,onAbrirEspacio,espacioAbierto,showSpaces])
  useEffect(()=>{
    const space=espacios.find(s=>s.id===espacioAbierto)
    if(space && mapReady && map.current)map.current.easeTo({center:space.coordinates,duration:400})
  },[espacioAbierto,espacios,mapReady])
  useEffect(()=>{
    if(!mapReady || !map.current || !routes.length || !showRoutes)return
    const m=map.current
    const markers=[], vistos=new Set()
    const primero = [route, ...routes.filter(r=>r.id!==route.id)]
    primero.forEach(r=>r.puntos.forEach((p,i)=>{
      if(vistos.has(p.id))return
      vistos.add(p.id)
      const el=document.createElement('button');el.className='tour-pin';el.setAttribute('role','button');el.title=`${r.nombre} · ${i+1}`;el.setAttribute('aria-label',el.title)
      el.dataset.point=p.id;el.dataset.route=r.id;el.textContent=p.clave?.slice(1)||String(i+1); el.style.setProperty('--route',r.color)
      el.onclick=e=>{e.stopPropagation();setRouteId(r.id);setIndex(i);setObservationId('')}
      markers.push(new maplibregl.Marker({element:el}).setLngLat([p.lng,p.lat]).addTo(m))
      el.setAttribute('aria-label',el.title)
    }))
    pins.current=markers
    return ()=>{markers.forEach(m=>m.remove());pins.current=[]}
  },[mapReady,routes,showRoutes,route?.id])
  useEffect(()=>{
    if(point && !focusedPoint.current && (!INITIAL.get('punto') || INITIAL.get('integrado')==='1') && !obs)focusedPoint.current=point.id
    if(point && map.current && mapReady && !pacAbierto && focusedPoint.current!==point.id){map.current.easeTo({center:[point.lng,point.lat],duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:500});focusedPoint.current=point.id}
    send()
  },[point?.id,heading,mode,mapReady,route?.id])
  useEffect(()=>{
    if(!mapReady)return
    for (const id of ['route-line','pac-sitios','pac-edificios']) {
      if(map.current?.getLayer(id))map.current.setLayoutProperty(id,'visibility',showRoutes?'visible':'none')
    }
  },[mapReady,showRoutes])
  useEffect(()=>{
    pins.current.forEach(marker=>{const el=marker.getElement();el.classList.toggle('is-active',el.dataset.point===point?.id);el.classList.toggle('is-muted',el.dataset.route!==route?.id);el.setAttribute('aria-pressed',String(el.dataset.point===point?.id))})
    const source=map.current?.getSource('route')
    if(source && route)source.setData({type:'FeatureCollection',features:routes.map(r=>({
      type:'Feature',properties:{color:r.color||'#b36735',activa:r.id===route.id},
      geometry:{type:'LineString',coordinates:r.puntos.map(p=>[p.lng,p.lat])}
    }))})
  },[point?.id,route?.id,mapReady,showRoutes,routes])
  useEffect(()=>{setFrameReady(false)},[mode,Boolean(obs),pacAbierto])
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),5000);return()=>clearTimeout(timer)},[notice])
  const share=async()=>{
    const url=new URL(`${BASE}explorar.html`,location.origin)
    url.search=new URLSearchParams({ruta:route?.id||'R-001',punto:route?.puntos[index]?.id||'',vista:mode,version,...(mapLight?{ligero:'1'}:{}),...(obs?{observacion:obs.id}:{})})
    try{await navigator.clipboard.writeText(url.href);setNotice('Enlace copiado. Abre este mismo punto y versión.')}catch{setNotice(`Enlace para compartir: ${url.href}`)}
  }
  useEffect(()=>{layer.current?.setScenario(version);map.current?.triggerRepaint();send(true)},[version])
  useEffect(()=>{
    const listener=e=>{
      if(e.origin!==location.origin || e.source!==frame.current?.contentWindow)return
      if(e.data?.type==='amalaya:scene-ready'||e.data?.tipo==='amalaya:360-ready'){setFrameReady(true);ultimo360.current=null;send();return}
      const p=mensajeRecorrido(e.data,latest.current.routes)
      if(p && latest.current.mode==='360'){
        if(p.routeId===latest.current.route?.id && e.data.punto===latest.current.point?.id)return
        ultimo360.current={route:p.routeId,i:p.index}
        setRouteId(p.routeId);setIndex(p.index);setObservationId('')
      }
    }
    addEventListener('message',listener);return ()=>removeEventListener('message',listener)
  },[])
  useEffect(()=>{ if(mode==='map')requestAnimationFrame(()=>map.current?.resize()) },[mode])
  useEffect(()=>{
    if(!plan)return
    const previous=document.activeElement
    const key=e=>{
      if(e.key==='Escape'){setPlan(false);return}
      if(e.key!=='Tab')return
      const buttons=[...root.current.querySelectorAll('.tour-modal button')]
      const first=buttons[0],last=buttons.at(-1)
      if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus()}
      else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus()}
    }
    addEventListener('keydown',key)
    return ()=>{removeEventListener('keydown',key);previous?.focus()}
  },[plan])
  const step=d=>{setObservationId('');setIndex(i=>Math.max(0,Math.min((route?.puntos.length||1)-1,i+d)))}
  function volverDelPAC(seleccion) {
    const destino = mensajeRecorrido({ tipo: 'recorrido360', ...seleccion }, routes)
    if (destino) {
      setRouteId(destino.routeId)
      setIndex(destino.index)
      setObservationId('')
    } else if (observations.some(o => o.id === seleccion?.punto)) {
      setObservationId(seleccion.punto)
    }
    setPacAbierto(false)
  }
  const streetUrl = point ? urlFuente(point,heading,!!obs) : ''
  return <section className={`tour ${board?'tour-board':''}`} ref={root} aria-label="Recorrido Amalaya">
    {!board && <header className="tour-heading"><div><p className="tour-kicker">{contenido.recorrido_kicker}</p><h1>{contenido.recorrido_titulo}</h1><p>{contenido.recorrido_subtitulo}</p></div><button className="tour-outline" onClick={()=>setPlan(true)}>Propuesta y próximos pasos <ArrowUpRight size={16}/></button></header>}
    {!board && <div className="tour-intro"><span><b>04</b> recorridos conectados</span><span><b>139</b> unidades 3D</span><span><b>991</b> sitios con 360°</span><span><b>{new Set(routes.flatMap(r=>r.puntos.map(p=>p.id))).size || '…'}</b> panorámicas de ruta</span><button onClick={share}><Share2 size={15}/> Compartir vista</button></div>}
    {board && <div className="tour-workspace"><label className="tour-space-search">Buscar un espacio<input value={spaceSearch} onChange={e=>setSpaceSearch(e.target.value)} placeholder="Nombre del espacio…"/></label><div className="tour-space-results" aria-label="Espacios del tablero">{espacios.filter(s=>s.nombre.toLocaleLowerCase('es').includes(spaceSearch.toLocaleLowerCase('es'))).map(s=><button key={s.id} aria-pressed={s.id===espacioAbierto} onClick={()=>onAbrirEspacio?.(s.id)}>{s.nombre}</button>)}{espacios.length===0 && <p>No hay espacios disponibles para esta sesión.</p>}</div><div className="tour-layer-toggles"><label><input type="checkbox" checked={showSpaces} onChange={e=>setShowSpaces(e.target.checked)}/>Espacios</label><label><input type="checkbox" checked={showRoutes} onChange={e=>setShowRoutes(e.target.checked)}/>Puntos de recorrido</label><button className="tour-outline" onClick={share}>Compartir recorrido público <Share2 size={14}/></button></div></div>}
    <div className="tour-toolbar">
      <div className="tour-segment" hidden={lightView} aria-label="Versión del entorno">{[['actual','Actual'],['amalaya','Amalaya']].map(([v,t])=><button key={v} aria-pressed={version===v} onClick={()=>setVersion(v)}>{t}</button>)}</div>
      {/* La observación P031 queda fuera del polígono y no tiene ficha en el PAC. */}
      {route && point && obs?.id !== 'P031' && <SitiosPAC ruta={route.id} punto={point.id} className="tour-outline"
        alAbrir={() => setPacAbierto(true)} alVolver={volverDelPAC} />}
      {mode==='map' && !mapLight && mapReady && <button className="tour-outline" onClick={()=>setMapFallback(true)}>Vista ligera</button>}
      {mapLight && <><span className="tour-version">Vista ligera activa · gira y acerca el modelo</span><button className="tour-outline" onClick={()=>{setMapFallback(false);setMapAttempt(n=>n+1)}}>Volver al 3D completo</button></>}
      <span className="tour-version tour-avance" hidden={lightView}>{version==='actual'?'Entorno con fachadas estimadas':'Ensayo conceptual · no aprobado'}</span>
      <div className="tour-segment tour-modes" aria-label="Forma de recorrer">{[['map','Territorio',Map],['walk','Caminar 3D',PersonStanding],['360','Puntos 360',Scan]].map(([v,t,Icon])=><button key={v} aria-pressed={mode===v} onClick={()=>{if(v==='walk'&&mode===v&&['failed','light','timeout'].includes(walkState))setWalkAttempt(n=>n+1);setMode(v);if(v!=='map')setShowRoutes(true)}}><Icon size={15}/>{t}</button>)}</div>
    </div>
    <div className="tour-stage">
      <div ref={container} className="tour-map" style={{visibility:mode==='map'&&!mapLight?'visible':'hidden'}}/>
      {mapLight && !pacAbierto && <iframe title="Modelo 3D ligero de Amalaya" className="tour-frame" src={`${BASE}modelo-completo.html?embed=1&vista=volumen`} allow="fullscreen"/>}
      {mode==='walk' && !pacAbierto && <iframe key={walkAttempt} ref={frame} title="Caminar por Amalaya en 3D" className="tour-frame" src={`${BASE}levantamiento/visor/?embed=1&character=sonora&route=R-001&waypoint=05&clean=1&v=${VERSION_CAMINATA}`} allow="fullscreen; pointer-lock"/>}
      {mode==='360' && point && !obs && !pacAbierto && <iframe ref={frame} title="Puntos 360 del recorrido Amalaya" className="tour-frame" src={inicio360.current} allow="fullscreen"/>}
      {mode==='360' && obs && <div className="tour-empty"><Scan size={36}/><h2>{obs.id} · {obs.name}</h2><p>Esta observación conserva su ubicación y rumbo. Su referencia se consulta en Google Maps.</p><a href={streetUrl} target="_blank" rel="noreferrer">Abrir referencia 360 <ArrowUpRight size={16}/></a></div>}
      <div className="tour-stage-top" style={lightView?{left:'auto',right:16}:undefined}>{mode==='map' && !mapLight && mapReady ?
        <button className="tour-chip tour-reset" type="button" onClick={()=>{setShowRoutes(true);if(map.current)encuadrarPac(map.current,{duration:300,top:18,bottom:48})}}>Encuadrar PAC</button> :
        <span className="tour-chip"><span className="tour-live"/>{mapLight?'Vista ligera del conjunto':mode==='map'?'Vista de conjunto':mode==='walk'?(lightView?'Vista ligera del conjunto':'A la altura de tus ojos'):'La calle en 360°'}</span>}<div className="tour-tools">{mode==='map'&&!mapLight && <button className="tour-square" aria-label="Volver al punto seleccionado" onClick={()=>map.current?.easeTo({center:point?[point.lng,point.lat]:HOME,zoom:18,pitch:58,bearing:heading,duration:600})}><LocateFixed size={17}/></button>}<button className="tour-square" aria-label="Pantalla completa" onClick={()=>document.fullscreenElement?document.exitFullscreen():(board?root.current.closest('[data-territorio-board]'):root.current).requestFullscreen?.().catch(()=>{})}><Maximize2 size={17}/></button></div></div>
      {((mode==='walk' && walkState==='loading') || (mode==='360' && !frameReady)) && !obs && <div className="tour-loading" role="status"><Compass size={32}/><p>{mode==='walk'?'Entrando al modelo 3D…':'Abriendo el panorama…'}</p></div>}
      {mode==='walk' && walkState==='timeout' && <div className="tour-error" role="alert">El recorrido tardó demasiado. <button onClick={()=>{setMapFallback(true);setMode('map')}}>Abrir vista ligera</button></div>}
      {error && mode!=='360' && <div role="alert" className="tour-error">{error} <button onClick={()=>setMapAttempt(n=>n+1)}>Reintentar 3D</button> <button onClick={()=>{setMapFallback(true);setMode('map')}}>Usar vista ligera</button></div>}
      {slow && mode==='map' && !mapLight && !error && <div className="tour-error" role="status" style={{zIndex:2}}>El modelo sigue cargando. Si tu conexión es lenta, puedes <button onClick={()=>setMapFallback(true)}>usar vista ligera</button>.</div>}
      {!mapReady && !mapLight && !error && mode==='map' && <div className="tour-loading" role="status"><Compass size={32}/><p>{status}</p></div>}
      {mode==='map' && !mapLight && mapReady && <div className="tour-claves" role="group" aria-label="Puntos del PAC">
        <button aria-pressed={showRoutes} onClick={()=>setShowRoutes(v=>!v)}>{showRoutes?'Ocultar puntos':'Mostrar puntos'}</button>
        {showRoutes && <><span>3D</span><span>360°</span><span>Sin foto</span></>}
      </div>}
      <div className="tour-caption" hidden={mode!=='walk'||lightView}>{version==='amalaya' ? (mode==='360'?'Los puntos sin render Amalaya conservan la vista actual.':'Propuesta de estudio: dos estancias con sombra en Plaza Hidalgo.') : 'Geometría provisional · escala calibrada en dos tramos.'}</div>
    </div>
    <div className="tour-progress" hidden={lightView} aria-hidden="true"><i style={{width:`${route?.puntos.length ? Math.min(100, Math.max(0, ((index + 1) / route.puntos.length) * 100)) : 0}%`}}/></div>
    {notice && <p className="tour-notice" role="status">{notice}</p>}
    <div className="tour-controls" hidden={lightView}>
      <label>RECORRIDO<select value={route?.id||''} onChange={e=>{setRouteId(e.target.value);setIndex(Math.max(0,routes.find(r=>r.id===e.target.value).puntos.findIndex(p=>p.id===point?.id)));setObservationId('')}}>{routes.map(r=><option key={r.id} value={r.id}>{r.nombre}</option>)}</select></label>
      <div className="tour-step"><button className="tour-square" aria-label="Punto anterior" disabled={!route || (!obs && index===0)} onClick={()=>step(-1)}><ChevronLeft/></button><div><span>{obs?obs.id:`PASO ${String(index+1).padStart(2,'0')} / ${route?.puntos.length||'—'}`}</span><strong>{point?.nombre||point?.name||'Cargando recorrido…'}</strong></div><button className="tour-square" aria-label="Punto siguiente" disabled={!route||(!obs && index===route.puntos.length-1)} onClick={()=>step(1)}><ChevronRight/></button></div>
      <label>OBSERVACIONES<select value={observationId} onChange={e=>setObservationId(e.target.value)}><option value="">Ver desde el recorrido</option>{observations.map(p=><option value={p.id} key={p.id}>{p.id} · {p.name}</option>)}</select></label>
    </div>
    {point && <nav className="tour-pac" aria-label="Enlaces de la estación">
      {obs ? <a href={streetUrl} target="_blank" rel="noreferrer">Abrir en Street View</a> :
        <SitiosPAC foto ruta={route.id} punto={point.id} alAbrir={() => setPacAbierto(true)} alVolver={volverDelPAC} />}
      {!obs && routes.filter(r=>r.id!==route.id && r.puntos.some(p=>p.id===point.id)).map(r=><button key={r.id} onClick={()=>{setRouteId(r.id);setIndex(r.puntos.findIndex(p=>p.id===point.id))}}>Conectar con {r.nombre}</button>)}
    </nav>}
    <footer className="tour-footer" hidden={lightView}><span>{point?`${point.lat.toFixed(7)}, ${point.lng.toFixed(7)} · ${heading.toFixed(1)}°`:'WGS84'} · © OpenStreetMap</span><span>{mode==='map'?'Rueda: zoom · arrastra: desplazar · botón derecho: girar':mode==='walk'?'Arrastra para mirar en móvil · controles para caminar · WASD en computadora':'Arrastra para mirar · flechas para avanzar'}</span></footer>
    {!board && <div className="tour-story"><div><p className="tour-kicker">DEL TERRITORIO A LA EXPERIENCIA</p><h2>Un lugar para encontrarse.<br/><em>Una nueva forma de recorrerlo.</em></h2></div><div><p>Empieza desde arriba. Elige una calle, baja al nivel de la banqueta y abre su registro 360. Cambia entre Actual y Amalaya para revisar la propuesta conservando el punto seleccionado.</p><p className="tour-note">{contenido.recorrido_nota_alcance}</p><button className="tour-outline" onClick={()=>setPlan(true)}>Conocer el plan de evolución <ArrowUpRight size={16}/></button></div></div>}
    {plan && <div className="tour-modal" role="dialog" aria-modal="true" aria-label="Propuesta del recorrido"><div><button className="tour-square tour-close" aria-label="Cerrar propuesta" onClick={()=>setPlan(false)} autoFocus><X/></button><p className="tour-kicker">UNA VENTANA AL FUTURO DEL CENTRO</p><h2>Caminar Amalaya<br/><em>antes de construirlo.</em></h2><p>Entrar al territorio, acercarse a una calle y alternar su estado actual con el proyecto. Los mismos puntos conectan la experiencia 3D con el registro 360.</p><div className="tour-plan">{PLAN.map(([n,t,d])=><article key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></article>)}</div><p className="tour-note">Esta revisión conecta el levantamiento existente y 37 estaciones de ruta y 29 pasos intermedios. Las 128 observaciones conservan sus coordenadas; no se les asignan panoramas por proximidad. La versión Amalaya es un ensayo de sombra y estancia, pendiente de diseño aprobado.</p><button className="tour-outline" onClick={()=>setPlan(false)}>Volver al territorio</button></div></div>}
  </section>
}
