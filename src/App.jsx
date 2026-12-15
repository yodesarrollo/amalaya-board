import { cambiarVista, vistaActual } from './rutasTerritorio.js'
import TerritorioTablero from './componentes/TerritorioTablero.jsx'
import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react'
import { usarDatos, DatosPublicos } from './datos.jsx'
import Acceso from './componentes/Acceso.jsx'
import Encabezado from './componentes/Encabezado.jsx'
import InicioPendiente from './componentes/InicioPendiente.jsx'
import { PortalContenidoProvider, usarContenidoPortal } from './portal-contenido-cliente.js'
import { listarRevisionesPortal, puedeRedactarPortal } from './editor-portal.js'
const Mapa = lazy(() => import('./componentes/Mapa.jsx'))
const Financiero = lazy(() => import('./componentes/Financiero.jsx'))
const Reporte = lazy(() => import('./componentes/Reporte.jsx'))
const Ayuda = lazy(() => import('./componentes/Ayuda.jsx'))
const PlanAccion = lazy(() => import('./componentes/PlanAccion.jsx'))
const ResumenProyecto = lazy(() => import('./componentes/ResumenProyecto.jsx'))
import BuscadorGlobal from './componentes/BuscadorGlobal.jsx'
import AyudaPantalla from './componentes/AyudaPantalla.jsx'
import { BASE, APPS_SCRIPT_URL } from './config.js'
import { apiCall } from './api.js'
import { contextoChinche, repintarParaChinche } from './chinche-contexto.js'

import PortalShell, { PortalFrame, SelectorModo } from './componentes/PortalShell.jsx'
import { CambioSeleccionRecorrido } from './seleccion-recorrido.js'
import SistemaAmalaya from './componentes/SistemaAmalaya.jsx'
import { availableSections, resolveSection, PUBLIC_SECTIONS } from './portal-model.js'
import { usePortalNavigation, useEspacioUrl, limpiarEspacioInvalidoUrl } from './usePortalNavigation.js'
import { guardarUltimaSeccion, leerUltimaSeccion, resolverClaveUsuario, sanearIdUrl } from './ux-p1.js'
import './portal.css'
import './brand.css'
import './brand-mapa.css'
import './tablero-simple.css'

import { BIBLIOTECA_3D } from './modelos3d.js'
const Recintos = lazy(() => import('./componentes/Recintos.jsx'))
const Biblioteca3D = lazy(() => import('./componentes/Biblioteca3D.jsx'))
const Predios = lazy(() => import('./componentes/Predios.jsx'))

// La Chinche de Amalaya (pila propia, public/chinche.js): se carga solo con
// sesión y para los roles de trabajo; quien clava sale de la sesión.
function usarChinche(sesion, modo, seccion) {
  const seccionRef = useRef(seccion)
  const sesionRef = useRef(sesion)
  useEffect(() => { sesionRef.current = sesion }, [sesion])
  useEffect(() => { seccionRef.current = seccion }, [seccion])
  const activa = !!sesion && modo !== 'demo' && ['admin', 'master', 'editor', 'visor'].includes(sesion?.rol)
  useEffect(() => {
    if (!activa || window.YODChinche || document.getElementById('amalaya-chinche')) return
    const s = document.createElement('script')
    s.id = 'amalaya-chinche'
    s.src = `${BASE}chinche.js?v=secuencia-1`
    // Las pantallas sueltas (modelo 3D, recorrido) leen de aquí a qué servidor mandar.
    try { localStorage.setItem('amalaya_exec', APPS_SCRIPT_URL) } catch { /* modo privado */ }
    s.onload = () => window.YODChinche?.init({
      pantalla: 'amalaya', repo: 'amalaya-board',
      // Envío automático: cada chinche va sola al servidor (sin «Mandar a Claude»).
      identidad: async () => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sesionRef.current?.codigo || '')))).map(x=>x.toString(16).padStart(2,'0')).join(''),
      enviar: (ch) => apiCall('chinche', { codigo: sesionRef.current?.codigo, chinche: ch }),
      quien: () => sesionRef.current?.nombre || '',
      // Mapa y visores dicen qué había bajo el toque (el DOM solo ve un lienzo).
      contexto: (toque) => contextoChinche(toque),
      repintar: (marco) => repintarParaChinche(marco),
      seccion: () => seccionRef.current,
      vista: () => seccionRef.current,
    })
    document.body.appendChild(s)
  }, [activa]) // eslint-disable-line react-hooks/exhaustive-deps
  // Sin sesión (al salir) la pastilla 📌 se esconde.
  useEffect(() => {
    const p = document.querySelector('button[aria-label="Pendientes de cambio"]')
    if (p) p.style.display = activa ? '' : 'none'
  }, [activa])
}

function BannerVistaPrevia() {
  const { vistaPrevia, limpiarVistaPrevia } = usarContenidoPortal()
  if (!vistaPrevia) return null
  return (
    <div className="portal-preview-banner no-imprimir" role="status" aria-live="polite">
      <span>
        Vista previa no publicada · Revisión {vistaPrevia.id || 'borrador'}
        {vistaPrevia.estado ? ` (${vistaPrevia.estado})` : ''}
      </span>
      <button type="button" onClick={limpiarVistaPrevia}>
        Volver al portal publicado
      </button>
    </div>
  )
}

// Las secciones del board según el rol.
// El inversionista SOLO ve el Reporte (además, el servidor solo le
// entrega las pestañas que el Reporte necesita — la vista nada más
// refleja esa realidad).
function Principal({ onVistaPrevia, vistaPreviaActiva, presentar }) {
  const { sesion, datos, modo } = usarDatos()
  const { contenido } = usarContenidoPortal()
  const [requested, navigate, entrada] = usePortalNavigation(cambiarVista)
  const [espacioActivoId, setEspacioActivoId] = useEspacioUrl()
  const [, setSeleccionRecorrido] = useState(null)
  const [buscadorAbierto, setBuscadorAbierto] = useState(false)
  const [planContexto, setPlanContexto] = useState(null)
  const [rutaContexto, setRutaContexto] = useState(null)
  const [predioUnidadPendiente, setPredioUnidadPendiente] = useState(null)
  const esInversionista = sesion?.rol === 'inversionista'
  const secciones = availableSections({role:sesion?.rol,data:datos,models:BIBLIOTECA_3D})
  const seccionIds = useMemo(() => secciones.map((s) => s.id), [secciones])
  const seccion = resolveSection(requested,secciones)
  const usuarioPersistKey = useMemo(
    () => (esInversionista ? null : resolverClaveUsuario(sesion)),
    [esInversionista, sesion],
  )

  useEffect(() => {
    if (!espacioActivoId) return
    if (esInversionista) {
      setEspacioActivoId(null, { replace: true })
      return
    }
    const espacios = datos?.Espacios
    if (!Array.isArray(espacios)) return
    if (!espacios.some((e) => e?.id === espacioActivoId)) {
      setEspacioActivoId(null, { replace: true })
    }
  }, [esInversionista, espacioActivoId, datos?.Espacios, setEspacioActivoId])
  const restauradaRef = useRef(false)
  const restaurandoARef = useRef(null)

  useEffect(() => {
    if (esInversionista || !usuarioPersistKey || restauradaRef.current) return
    const params = new URLSearchParams(window.location.search)
    if (params.has('seccion')) {
      restauradaRef.current = true
      return
    }
    if (params.has('espacio') && sanearIdUrl(params.get('espacio'))) {
      restauradaRef.current = true
      return
    }
    const guardada = leerUltimaSeccion(usuarioPersistKey, seccionIds)
    restauradaRef.current = true
    if (guardada && guardada !== seccion) {
      restaurandoARef.current = guardada
      navigate(guardada, { replace: true })
    }
  }, [esInversionista, usuarioPersistKey, seccionIds, seccion, navigate])

  useEffect(() => {
    if (esInversionista || !usuarioPersistKey || !restauradaRef.current) return
    if (restaurandoARef.current && seccion !== restaurandoARef.current) return
    restaurandoARef.current = null
    guardarUltimaSeccion(usuarioPersistKey, seccion, seccionIds)
  }, [esInversionista, usuarioPersistKey, seccion, seccionIds])

  useEffect(() => {
    if (esInversionista) return undefined
    const onKeyDown = (ev) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.key.toLowerCase() !== 'k') return
      const tag = (ev.target?.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || ev.target?.isContentEditable) return
      ev.preventDefault()
      setBuscadorAbierto((abierto) => !abierto)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [esInversionista])

  usarChinche(sesion, modo, seccion)

  // Conservar el contrato: el inversionista sólo recibe la vista Reporte.
  if (esInversionista) return <><Encabezado /><main><Suspense fallback={<p className="p-6">Abriendo reporte…</p>}><Reporte /></Suspense></main></>

  const puedePlan = secciones.some((s) => s.id === 'plan')
  const abrirEspacioEnMapa = (id) => {
    const limpio = sanearIdUrl(id)
    if (!limpio) return
    navigate('mapa', { espacio: limpio })
  }
  const abrirUnidadEnMapa = (unidad) => {
    if (!unidad?.unidad_id) return
    if (typeof window !== 'undefined') {
      window.__amalayaUnidadPendiente = unidad.unidad_id
      window.dispatchEvent(new CustomEvent('amalaya:enfocar-unidad', { detail: unidad }))
    }
    navigate('mapa', { espacio: null })
  }

  return <>
    <PortalShell sections={secciones} section={seccion==='mapa' && vistaActual(new URL(entrada))==='calles' ? 'calles' : seccion}
      onNavigate={navigate} cabecera={nav => (
        <Encabezado onInicio={()=>navigate('mapa')} navegacion={nav}
          onVistaPrevia={onVistaPrevia} vistaPreviaActiva={vistaPreviaActiva}
          onAbrirBuscador={()=>setBuscadorAbierto(true)} ayuda={<AyudaPantalla seccion={seccion} />}>
          <SelectorModo trabajo cambiar={presentar} />
        </Encabezado>
      )}>
      <main id="portal-contenido" tabIndex="-1" className="portal-content">
        {(seccion==='mapa'||seccion==='capas') && <TerritorioTablero entrada={entrada} onNavigate={navigate} trabajo><Suspense fallback={<p className="p-6">Abriendo área…</p>}>
          <CambioSeleccionRecorrido.Provider value={setSeleccionRecorrido}>
            <Mapa
              onIrFinanzas={() => navigate('finanzas')}
              espacioAbiertoId={espacioActivoId}
              onCambioEspacio={setEspacioActivoId}
              rutaInicial={rutaContexto}
              onIrPredioConUnidad={(u) => {
                setPredioUnidadPendiente(u)
                navigate('predios')
              }}
              onCrearTareaEspacio={puedePlan && modo !== 'demo' ? (espacio) => {
                if (!espacio?.id) return
                setPlanContexto({ espacioId: String(espacio.id), ts: Date.now() })
                navigate('plan')
              } : undefined}
            />
          </CambioSeleccionRecorrido.Provider>
        </Suspense></TerritorioTablero>}
        {seccion === 'resumen' && <Suspense fallback={<p className="p-6">Abriendo resumen…</p>}>
          <ResumenProyecto
            secciones={secciones}
            onNavegar={navigate}
            onAbrirEspacio={abrirEspacioEnMapa}
            onAbrirBuscador={() => setBuscadorAbierto(true)}
          />
        </Suspense>}
        {seccion === 'recintos' && <Suspense fallback={<p className="p-4">Cargando recintos…</p>}><Recintos /></Suspense>}
        {seccion === 'modelos' && BIBLIOTECA_3D && <Suspense fallback={<p className="p-4">Cargando biblioteca…</p>}><Biblioteca3D /></Suspense>}
        {seccion === 'finanzas' && <Suspense fallback={<p className="p-6">Abriendo área…</p>}><Financiero /></Suspense>}
        {seccion === 'predios' && <Suspense fallback={<p className="p-6">Abriendo predios…</p>}><Predios unidadInicial={predioUnidadPendiente} onConsumirUnidad={() => setPredioUnidadPendiente(null)} /></Suspense>}
        {seccion === 'reporte' && <Suspense fallback={<p className="p-6">Abriendo área…</p>}><Reporte /></Suspense>}
        {seccion === 'plan' && <Suspense fallback={<p className="p-6">Abriendo área…</p>}><PlanAccion contextoInicial={planContexto} /></Suspense>}
        {seccion === 'ayuda' && <Suspense fallback={<p className="p-6">Abriendo área…</p>}><Ayuda /></Suspense>}
        {['observatorio','seguimiento','presentacion'].includes(seccion) && <PortalFrame type={seccion} />}
        {seccion === 'sistema' && <SistemaAmalaya sections={secciones} onNavigate={navigate} />}
        {modo === 'demo' && seccion !== 'reporte' && !['observatorio','seguimiento','sistema','capas','presentacion'].includes(seccion) && <p className="portal-demo-note">{contenido.aviso_demo}</p>}
      </main>
    </PortalShell>
    {buscadorAbierto && (
      <BuscadorGlobal
        abierto={buscadorAbierto}
        onCerrar={() => setBuscadorAbierto(false)}
        secciones={secciones}
        onIrEspacio={abrirEspacioEnMapa}
        onIrUnidad={abrirUnidadEnMapa}
        onIrRuta={(rutaId) => {
          setRutaContexto({ rutaId, ts: Date.now() })
          navigate('mapa', { espacio: null })
        }}
        onIrPlan={() => navigate('plan')}
        onIrResumen={() => navigate('resumen')}
        onIrSeccion={(sec) => navigate(sec)}
      />
    )}
  </>
}

export default function App() {
  const { sesion, arrancando, modo } = usarDatos()
  const [previewRevision, setPreviewRevision] = useState(null)
  const [proyeccion, setProyeccion] = useState(() => {
    try { return sessionStorage.getItem('amalaya_presentar') === '1' }
    catch { return false }
  })
  const presentando = proyeccion && sesion && sesion.rol !== 'inversionista'
  function cambiarModo(publico) {
    const url = new URL(location.href)
    const seccion = url.searchParams.get('seccion')
    if (seccion && !PUBLIC_SECTIONS.includes(seccion)) {
      url.search = '?seccion=mapa'
      url.hash = ''
    }
    for (const clave of ['espacio','t','preview_revision']) url.searchParams.delete(clave)
    if (!url.searchParams.has('seccion')) url.searchParams.set('seccion','mapa')
    history.replaceState(null, '', url)
    if (publico) setPreviewRevision(null)
    try {
      if (publico) sessionStorage.setItem('amalaya_presentar','1')
      else sessionStorage.removeItem('amalaya_presentar')
    } catch { /* En modo privado se conserva en memoria. */ }
    setProyeccion(publico)
    window.scrollTo(0,0)
  }
  useEffect(() => {
    if (!arrancando && !sesion && proyeccion) {
      setProyeccion(false)
      try { sessionStorage.removeItem('amalaya_presentar') } catch { /* sesión efímera */ }
    }
  }, [arrancando, sesion, proyeccion])

  useEffect(() => {
    limpiarEspacioInvalidoUrl()
    window.addEventListener('popstate', limpiarEspacioInvalidoUrl)
    return () => window.removeEventListener('popstate', limpiarEspacioInvalidoUrl)
  }, [])
  const puedePreview = Boolean(
    sesion && modo !== 'demo' && puedeRedactarPortal(sesion.rol),
  )

  useEffect(() => {
    if (!puedePreview || !sesion?.codigo) {
      setPreviewRevision(null)
      return
    }
    const idRev = (
      new URLSearchParams(window.location.search).get('preview_revision') || ''
    ).trim()
    if (!idRev) return
    let cancelado = false
    listarRevisionesPortal(sesion.codigo, idRev)
      .then((res) => {
        if (cancelado) return
        const encontrada =
          res?.revision ||
          (Array.isArray(res?.revisiones)
            ? res.revisiones.find((r) => r.id === idRev)
            : null)
        if (encontrada) setPreviewRevision(encontrada)
      })
      .catch(() => {
        /* fail-safe: permanece el contenido publicado */
      })
    return () => {
      cancelado = true
    }
  }, [puedePreview, sesion?.codigo])

  const activarVistaPrevia = useCallback(
    (revision) => {
      if (!puedePreview || !revision) return
      setPreviewRevision(revision)
      if (revision.id) {
        const url = new URL(window.location.href)
        url.searchParams.set('preview_revision', revision.id)
        if (url.href !== window.location.href) {
          window.history.replaceState({}, '', url)
        }
      }
    },
    [puedePreview],
  )

  const limpiarVistaPrevia = useCallback(() => {
    setPreviewRevision(null)
    const url = new URL(window.location.href)
    if (url.searchParams.has('preview_revision')) {
      url.searchParams.delete('preview_revision')
      window.history.replaceState({}, '', url)
    }
  }, [])

  if (arrancando) return <InicioPendiente />

  const vistaPreviaCfg =
    !presentando && puedePreview && previewRevision
      ? { revision: previewRevision, onLimpiar: limpiarVistaPrevia }
      : null

  return (
    <PortalContenidoProvider vistaPrevia={vistaPreviaCfg}>
      <BannerVistaPrevia />
      {presentando ? (
        <DatosPublicos><Acceso onTrabajar={()=>cambiarModo(false)} /></DatosPublicos>
      ) : !sesion ? (
        <Acceso />
      ) : (
        <Principal presentar={()=>cambiarModo(true)}
          onVistaPrevia={activarVistaPrevia}
          vistaPreviaActiva={previewRevision}
        />
      )}
    </PortalContenidoProvider>
  )
}
