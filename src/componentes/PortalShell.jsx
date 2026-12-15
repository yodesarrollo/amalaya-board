import {useState,useEffect} from 'react'
import {createPortal} from 'react-dom'
import {Home,Map,Route,Box,ScanLine,Building2,BarChart3,FileText,ListChecks,Network,Layers,HelpCircle,FolderOpen,ShieldCheck,Plug,ArrowUpRight,ArrowRight,LayoutGrid,X,ChevronRight,BriefcaseBusiness,Presentation,MessageSquare,Eye} from 'lucide-react'
import {usarDialogo} from '../usarDialogo.js'
import {areasDisponibles} from '../areas-tablero.js'
export const PORTAL_ICONS={home:Home,grid:LayoutGrid,map:Map,route:Route,box:Box,scan:ScanLine,building:Building2,chart:BarChart3,file:FileText,check:ListChecks,network:Network,layers:Layers,help:HelpCircle,folder:FolderOpen,shield:ShieldCheck,plug:Plug}
export function PortalIcon({name,...props}){const Icon=PORTAL_ICONS[name]||Layers;return <Icon {...props}/>}

export function SelectorModo({trabajo = false, cambiar}) {
  return <div className="selector-modo" role="group" aria-label="Modo del tablero">
    <button type="button" aria-pressed={!trabajo} onClick={() => trabajo && cambiar()}>
      <Presentation size={15} aria-hidden="true"/>Presentar
    </button>
    <button type="button" aria-pressed={trabajo} onClick={() => !trabajo && cambiar()}>
      <BriefcaseBusiness size={15} aria-hidden="true"/>Trabajar
    </button>
  </div>
}

export default function PortalShell({sections,section,onNavigate,publicMode=false,cabecera,onPeticiones,onDemo,children}) {
  const [menu,setMenu] = useState(null)
  const [cargando,setCargando] = useState(false)
  const [error,setError] = useState('')
  const grupos = areasDisponibles(sections)
  const panel = grupos.find(a => a.id === menu)
  const cerrar = () => { setMenu(null); setError('') }
  const ref = usarDialogo(!!panel, cerrar)
  useEffect(() => {
    if (!menu) return
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('popstate', cerrar)
    return () => {
      document.body.style.overflow = before
      window.removeEventListener('popstate',cerrar)
    }
  }, [menu])
  useEffect(() => setMenu(null), [section])
  const ir = (id, opciones) => { cerrar(); onNavigate(id,opciones) }
  function seleccionar(area) {
    if (area.id === 'explorar') return ir('mapa')
    if (area.id === 'amalaya') {
      if (section === 'calles') return ir('calles', {punto:{plano:'1'}})
      return ir(area.opciones[0].id)
    }
    if (area.id === 'proyecto' && area.opciones.length === 1) return ir(area.opciones[0].id)
    setMenu(area.id)
  }
  async function demo() {
    if (cargando) return
    setCargando(true)
    try { await onDemo(); cerrar() }
    catch (e) { setError(e?.message || 'No se pudo abrir la demostración.') }
    finally { setCargando(false) }
  }
  const botones = grupos.map(area => {
    const desplegable = area.id === 'gestion' || (area.id === 'proyecto' && area.opciones.length > 1)
    return <button type="button" key={area.id} onClick={() => seleccionar(area)}
        aria-current={area.ids.includes(section) ? 'page' : undefined}
        aria-haspopup={desplegable ? 'dialog' : undefined}
        aria-expanded={desplegable ? area.id === menu : undefined}>
      <PortalIcon name={area.icono} size={18} aria-hidden="true"/>
      <span>{area.titulo}</span>
    </button>
  })
  const territorio = ['mapa','calles','capas'].includes(section)
  return <>
    {cabecera(<nav className="areas-escritorio no-imprimir" aria-label="Vistas del tablero">{botones}</nav>)}
    <div className={['portal-shell','tablero-simple',publicMode && 'portal-public',territorio && 'portal-map-active'].filter(Boolean).join(' ')}>
      <div className="portal-main">{children}</div>
      <nav className="portal-mobile-nav no-imprimir" aria-label="Navegación principal">{botones}</nav>
    </div>
    {panel && createPortal(<div className="portal-sheet-backdrop areas-fondo" onClick={cerrar}>
      <section className="portal-menu-sheet areas-panel" ref={ref} role="dialog" aria-modal="true"
        aria-labelledby="titulo-area" onClick={e=>e.stopPropagation()}>
        <header className="portal-sheet-head">
          <h2 id="titulo-area">{panel.titulo}</h2>
          <button type="button" aria-label="Cerrar menú" onClick={cerrar}><X size={20}/></button>
        </header>
        <div className="areas-lista">
          {panel.opciones.map(s => <button key={s.id} type="button" onClick={() => ir(s.id)}
                aria-current={s.id === section ? 'page' : undefined}>
            <PortalIcon name={s.icon} size={19}/>
            <span>{s.label}<small>{s.description}</small></span><ChevronRight size={16}/>
          </button>)}
          {panel.id === 'gestion' && onPeticiones && <button type="button" onClick={() => { cerrar();onPeticiones() }}>
            <MessageSquare size={19}/><span>Peticiones a la ciudad</span><ChevronRight size={16}/></button>}
          {panel.id === 'gestion' && onDemo && <button type="button" disabled={cargando} onClick={demo}>
            <Eye size={19}/><span>{cargando ? 'Cargando vista…' : 'Vista ilustrativa (sin sesión)'}<small>Explora las herramientas de trabajo con vista ilustrativa pública.</small></span><ChevronRight size={16}/></button>}
        </div>
        {error && <p role="alert" className="portal-error">{error}</p>}
      </section>
    </div>,document.body)}
  </>
}

export function PortalFrame({type}) {
  // La presentación tiene su propio índice y un enlace a la escena en curso.
  if (type === 'presentacion') {
    return <section className="portal-presentacion" aria-label="Presentación de Amalaya">
      <iframe title="Presentación interactiva" src="/amalaya-board/presentacion/index.html?integrado=1&v=lectura-3"
        allow="fullscreen" allowFullScreen />
    </section>
  }
  const options={observatorio:{title:'Observatorio de comunicación',subtitle:'Publicaciones y actores en una misma red.',path:'observatorio.html?integrado=1'},seguimiento:{title:'Seguimiento del levantamiento',subtitle:'Evidencia, revisión y estado por elemento.',path:'seguimiento-3d.html'},mapa:{title:'Explorar el territorio',subtitle:'Planta, 3D, caminar y Street View.',path:'explorar.html?forzar3d=1&integrado=1'}};const v=options[type];return <section className="portal-frame"><header><div><h1>{v.title}</h1><p>{v.subtitle}</p></div><a href={'/amalaya-board/'+v.path} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${v.title} en otra pestaña`}><ArrowUpRight size={17}/><span>Vista amplia</span></a></header><iframe key={type} src={'/amalaya-board/'+v.path} title={v.title} allow="fullscreen" allowFullScreen/><p className="portal-frame-note">Conserva todas las herramientas de esta sección. <a href={'/amalaya-board/'+v.path}>Abrir directamente <ArrowRight size={12}/></a></p></section>}
