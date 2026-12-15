import '../mapa-workspace.css'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { Plus, Pencil, Check, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ClipboardList, X, ChevronUp, ChevronDown, Bookmark, Star, Trash2, Eye } from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { puedeEditarRol } from '../roles.js'
import {
  MAX_VISTAS_PERSONALES,
  MAX_FAVORITOS,
  clavePreferenciasMapa,
  cargarPreferenciasMapa,
  guardarPreferenciasMapa,
  alternarFavoritoEspacio,
  guardarVistaPersonal,
  eliminarVistaPersonal,
} from '../ux-vistas.js'
import FichaEspacio from './FichaEspacio.jsx'
import ManijaSheet from './ManijaSheet.jsx'
import Peticiones from './Peticiones.jsx'
import { BarraRutas, Recorrido, leerPuntos, guardarRuta } from './Rutas.jsx'
import Mapa3D from './Mapa3D.jsx'
import RecorridoModelo from './RecorridoModelo.jsx'
import { usarDialogo } from '../usarDialogo.js'

// ============================================================
// Mapa interactivo del polígono — la pantalla principal.
// Dos capas sobre el plano: ESPACIOS (zonas) y RUTAS (polilíneas).
// ============================================================

import { TIPOS } from '../tipos.js'

function num(v, porDefecto) {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : porDefecto
}

function zonaDeFila(e) {
  return {
    x: num(e.pos_x, 40),
    y: num(e.pos_y, 40),
    w: Math.max(num(e.ancho, 18), 3),
    h: Math.max(num(e.alto, 12), 3),
  }
}

const acot = (v, min, max) => Math.min(Math.max(v, min), max)

const PRESET_ETIQUETAS = [
  ['proyecto', 'Proyecto'],
  ['ciudad', 'Ciudad'],
  ['comparar', 'Comparar'],
  ['presentacion', 'Presentación'],
]

function leerPrefsSeguras(sesion) {
  return typeof cargarPreferenciasMapa === 'function'
    ? cargarPreferenciasMapa(sesion)
    : { favoritos: [], vistas: [] }
}

const VACIO = Object.freeze([])

export default function Mapa({ onIrFinanzas, espacioAbiertoId, onCambioEspacio, onCrearTareaEspacio, rutaInicial, onIrPredioConUnidad = null }) {
  const { sesion, datos, modo, editarFila, crearFila } = usarDatos()
  const espaciosSheet = datos?.Espacios || VACIO
  // UX-02: mover es una PREVISUALIZACIÓN. Nada llega al Sheet hasta «Aplicar»;
  // «Cancelar» la descarta sin una sola escritura.
  const [previa, setPrevia] = useState({}) // { [id]: { pos_x, pos_y, ancho?, alto? } }
  const espacios = useMemo(() => espaciosSheet.map((e) => (previa[e.id] ? { ...e, ...previa[e.id] } : e)), [espaciosSheet, previa])
  const proponer = useCallback((id, parche) => setPrevia((p) => ({ ...p, [id]: { ...(p[id] || {}), ...parche } })), [])
  const rutas = useMemo(() => (datos?.Rutas || VACIO).slice().sort((a, b) => num(a.orden, 999) - num(b.orden, 999)), [datos?.Rutas])
  const paradas = datos?.Paradas || VACIO
  const puedeEditar = modo !== 'demo' && puedeEditarRol(sesion?.rol)

  // Capa activa
  const [vista, setVista] = useState('3d') // '3d' | 'rutas'
  const [mapaLigero, setMapaLigero] = useState(false)

  // Espacios (soporta modo controlado desde Principal con ?espacio= y modo standalone en Acceso)
  const [modoEdicion, setModoEdicion] = useState(false)
  const [seleccion, setSeleccion] = useState(null)
  const [abiertoLocal, setAbiertoLocal] = useState(null)
  const controlado = onCambioEspacio !== undefined || espacioAbiertoId !== undefined
  const abierto = controlado ? (espacioAbiertoId ?? null) : abiertoLocal
  const setAbierto = useCallback((nextId) => {
    if (onCambioEspacio) onCambioEspacio(nextId)
    if (!controlado) setAbiertoLocal(nextId)
  }, [onCambioEspacio, controlado])
  const [creando, setCreando] = useState(false)
  // UX-23: altura alternable por toque en móvil (compacta 48dvh ↔ expandida 90dvh).
  const [fichaExpandida, setFichaExpandida] = useState(false)

  // Rutas
  const [rutaSel, setRutaSel] = useState(null)
  const [editandoPuntos, setEditandoPuntos] = useState(false)
  const [recorrido, setRecorrido] = useState(null) // {rutaId, idx}
  const [verPeticiones, setVerPeticiones] = useState(false)

  // UX-28: vistas personales y favoritos locales (solo lectura sobre el Sheet)
  const puedeVistasPersonales = Boolean(
    sesion &&
    modo !== 'demo' &&
    sesion?.rol !== 'inversionista' &&
    sesion?.rol !== 'demo' &&
    typeof clavePreferenciasMapa === 'function' &&
    clavePreferenciasMapa(sesion),
  )
  const [panelVistas, setPanelVistas] = useState(false)
  const [prefsMapa, setPrefsMapa] = useState(() => (
    puedeVistasPersonales ? leerPrefsSeguras(sesion) : { favoritos: [], vistas: [] }
  ))
  const [nombreVista, setNombreVista] = useState('')
  const [presetVista, setPresetVista] = useState('proyecto')
  const [errorPrefs, setErrorPrefs] = useState(null)

  useEffect(() => {
    setErrorPrefs(null)
    if (!puedeVistasPersonales) {
      setPrefsMapa({ favoritos: [], vistas: [] })
      setPanelVistas(false)
      return
    }
    setPrefsMapa(leerPrefsSeguras(sesion))
  }, [puedeVistasPersonales, sesion?.id, sesion?.rol, sesion?.nombre]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!rutaInicial?.rutaId) return
    setVista('rutas')
    setRutaSel(rutaInicial.rutaId)
    setModoEdicion(false)
    setSeleccion(null)
    setEditandoPuntos(false)
  }, [rutaInicial?.ts, rutaInicial?.rutaId])

  const empujar = useCallback((dx, dy) => {
    const e = espacios.find((x) => x.id === seleccion)
    if (!e) return
    const z = zonaDeFila(e)
    proponer(e.id, {
      pos_x: acot(z.x + dx, 0, 100 - z.w).toFixed(2),
      pos_y: acot(z.y + dy, 0, 100 - z.h).toFixed(2),
    })
  }, [espacios, seleccion, proponer])

  const nPrevia = Object.keys(previa).length
  function aplicarPrevia() {
    for (const [id, parche] of Object.entries(previa)) editarFila('Espacios', id, parche)
    setPrevia({}); setModoEdicion(false); setSeleccion(null)
  }
  function cancelarPrevia() { setPrevia({}); setModoEdicion(false); setSeleccion(null) }

  async function crearEspacio(nombre, tipo) {
    const fila = await crearFila('Espacios', {
      nombre, tipo,
      estado_desarrollo: 'idea', descripcion: '', m2: '',
      pos_x: '40', pos_y: '42', ancho: '20', alto: '14', notas: '',
    })
    setCreando(false)
    setModoEdicion(true)
    setSeleccion(fila.id)
  }

  const deshacerPunto = useCallback(() => {
    const ruta = rutas.find((r) => r.id === rutaSel)
    if (!ruta) return
    const pts = leerPuntos(ruta)
    editarFila('Rutas', rutaSel, { puntos: guardarRuta(ruta, { puntos: pts.slice(0, -1) }) })
  }, [rutas, rutaSel, editarFila])

  // --- ficha abierta y recorrido activo ----------------------
  const espacioAbierto = espacios.find((e) => e.id === abierto)
  const cerrarFicha = useCallback(() => {
    setFichaExpandida(false)
    setAbierto(null)
  }, [setAbierto])
  useEffect(() => {
    if (!espacioAbierto) setFichaExpandida(false)
  }, [espacioAbierto])
  const refFicha = usarDialogo(!!espacioAbierto, cerrarFicha, 'button[title="Lista y buscador de espacios"]')
  const rutaRecorrida = recorrido ? rutas.find((r) => r.id === recorrido.rutaId) : null

  const enRutas = vista === 'rutas'

  function actualizarPrefsMapa(siguiente) {
    if (typeof guardarPreferenciasMapa !== 'function') return false
    const ok = guardarPreferenciasMapa(sesion, siguiente) === true
    if (!ok) {
      setErrorPrefs('No se pudo guardar localmente en este navegador.')
      return false
    }
    setErrorPrefs(null)
    setPrefsMapa(siguiente)
    return true
  }

  function alAlternarFavorito(espacioId) {
    if (!puedeVistasPersonales || typeof alternarFavoritoEspacio !== 'function') return
    actualizarPrefsMapa(alternarFavoritoEspacio(prefsMapa, espacioId))
  }

  function alGuardarVista(ev) {
    ev.preventDefault()
    if (!puedeVistasPersonales || !nombreVista.trim() || typeof guardarVistaPersonal !== 'function') return
    const siguiente = guardarVistaPersonal(prefsMapa, {
      nombre: nombreVista.trim(),
      vista,
      preset: presetVista,
      espacioId: espacioAbierto?.id || null,
    })
    if (actualizarPrefsMapa(siguiente)) setNombreVista('')
  }

  function alEliminarVista(vistaId) {
    if (!puedeVistasPersonales || typeof eliminarVistaPersonal !== 'function') return
    actualizarPrefsMapa(eliminarVistaPersonal(prefsMapa, vistaId))
  }

  function emitirVistaPersonal({ preset = 'proyecto', espacioId = null, origen = 'vista-personal' }) {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('amalaya:aplicar-vista-personal', {
        detail: { preset, espacioId, origen },
      }))
    }
  }

  function abrirEspacioFavorito(favId) {
    const esp = espacios.find((e) => String(e.id) === String(favId))
    if (!esp) return
    setVista('3d')
    setModoEdicion(false)
    setSeleccion(null)
    setEditandoPuntos(false)
    setAbierto(esp.id)
    emitirVistaPersonal({
      preset: 'proyecto',
      espacioId: esp.id,
      origen: 'favorito',
    })
    setPanelVistas(false)
  }

  function activarVistaPersonal(vistaGuardada) {
    if (!vistaGuardada) return
    setVista(vistaGuardada.vista === 'rutas' ? 'rutas' : '3d')
    setModoEdicion(false)
    setSeleccion(null)
    setEditandoPuntos(false)
    const espacioEncontrado = vistaGuardada.espacioId
      ? espacios.find((e) => String(e.id) === String(vistaGuardada.espacioId))
      : null
    const espacioIdDestino = espacioEncontrado ? espacioEncontrado.id : null
    const presetDestino = vistaGuardada.preset || 'proyecto'
    setAbierto(espacioIdDestino)
    setPresetVista(presetDestino)
    emitirVistaPersonal({
      preset: presetDestino,
      espacioId: espacioIdDestino,
      origen: 'vista-personal',
    })
    setPanelVistas(false)
  }

  return (
    <div className="relative mapa-workspace">
      {/* Barra del mapa */}
      <div className="mapa-heading max-w-6xl mx-auto px-4 pt-2 pb-1 flex items-center gap-2 flex-wrap">
        <h2 className="font-normal uppercase tracking-wide text-2xl">Mapa Amalaya</h2>

        <div className="flex-1" />

        {puedeVistasPersonales && (
          <div className="relative flex-none z-40">
            <button
              type="button"
              className="boton-secundario !px-2.5 !py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
              aria-expanded={panelVistas}
              aria-controls="panel-vistas-favoritos"
              onClick={() => { setErrorPrefs(null); setPanelVistas((v) => !v) }}
            >
              <Bookmark size={13} aria-hidden="true" />
              <span>Vistas y favoritos</span>
              {(prefsMapa.vistas.length > 0 || prefsMapa.favoritos.length > 0) && (
                <span className="cifra text-[11px] text-oro">
                  ({prefsMapa.vistas.length + prefsMapa.favoritos.length})
                </span>
              )}
            </button>
            {panelVistas && (
              <PanelVistasFavoritos
                prefs={prefsMapa}
                errorPrefs={errorPrefs}
                espacios={espacios}
                espacioAbierto={espacioAbierto}
                vistaActual={vista}
                nombreVista={nombreVista}
                setNombreVista={setNombreVista}
                presetVista={presetVista}
                setPresetVista={setPresetVista}
                onAlternarFavorito={alAlternarFavorito}
                onAbrirFavorito={abrirEspacioFavorito}
                onGuardarVista={alGuardarVista}
                onActivarVista={activarVistaPersonal}
                onEliminarVista={alEliminarVista}
                onCerrar={() => { setErrorPrefs(null); setPanelVistas(false) }}
              />
            )}
          </div>
        )}

        {puedeEditar && <details className="mapa-edit-menu" open={modoEdicion || enRutas || undefined}><summary>Editar mapa</summary><div className="mapa-edit-actions">
        {/* Rutas: la barra de rutas se abre sobre el mismo mapa */}
        {puedeEditar && (
          <button
            className={enRutas ? 'boton-primario !px-3 !py-2 text-sm' : 'boton-secundario !px-3 !py-2 text-sm'}
            onClick={() => { setVista(enRutas ? '3d' : 'rutas'); setModoEdicion(false); setSeleccion(null); setEditandoPuntos(false) }}
          >
            {enRutas ? 'Cerrar rutas' : 'Rutas'}
          </button>
        )}
        {enRutas && (
          <button className="boton-secundario !px-3 !py-2 text-sm" onClick={() => setVerPeticiones(true)}>
            <span className="flex items-center gap-1.5"><ClipboardList size={14} /> Peticiones</span>
          </button>
        )}
        {!enRutas && puedeEditar && (
          <>
            {modoEdicion ? (<>
              <button className="boton-secundario !px-3 !py-2 text-sm" onClick={cancelarPrevia}>
                <span className="flex items-center gap-1.5"><X size={14} /> Cancelar</span>
              </button>
              <button className="boton-primario !px-3 !py-2 text-sm" onClick={aplicarPrevia} disabled={nPrevia === 0}>
                <span className="flex items-center gap-1.5"><Check size={14} /> Aplicar{nPrevia ? ` (${nPrevia})` : ''}</span>
              </button>
            </>) : (
              <button className="boton-secundario !px-3 !py-2 text-sm" onClick={() => { setModoEdicion(true); setSeleccion(null); setAbierto(null) }}>
                <span className="flex items-center gap-1.5"><Pencil size={14} /> Mover espacios</span>
              </button>
            )}
            <button className="boton-primario !px-3 !py-2 text-sm" onClick={() => setCreando(true)} title="Crear espacio">
              <span className="flex items-center gap-1.5"><Plus size={16} /> Espacio</span>
            </button>
          </>
        )}

        </div></details>}
      </div>

      {modoEdicion && (
        <p className="max-w-6xl mx-auto px-4 pb-2 text-terciario text-sm">
          Arrastra un pin a su lugar. Es una vista previa: nada se guarda hasta «Aplicar»; «Cancelar» lo deja como estaba.
        </p>
      )}
      {modoEdicion && (
        <MoverSinArrastre
          espacios={espacios} seleccion={seleccion} setSeleccion={setSeleccion}
          empujar={empujar} proponer={proponer} onCancelar={cancelarPrevia}
        />
      )}
      {enRutas && editandoPuntos && (
        <p className="max-w-6xl mx-auto px-4 pb-2 text-terciario text-sm">
          Toca el mapa para agregar puntos a la ruta seleccionada.
        </p>
      )}

      {enRutas && (
        <BarraRutas
          rutas={rutas}
          editable={puedeEditar}
          rutaSel={rutaSel}
          setRutaSel={setRutaSel}
          editandoPuntos={editandoPuntos}
          setEditandoPuntos={setEditandoPuntos}
          onCrearRuta={(fila) => crearFila('Rutas', fila)}
          onDeshacerPunto={deshacerPunto}
        />
      )}

      {/* El mapa */}
      <div className="mapa-stage-wrap px-2 pb-3">
          <div className="mapa-stage relative mx-auto rounded-2xl overflow-hidden border border-linea" style={{ height: 'calc(100dvh - 150px)', minHeight: '420px' }}>
            <Mapa3D
              onFalla={setMapaLigero}
              espacios={espacios} rutas={rutas} paradas={paradas} onAbrir={setAbierto} enfocado={abierto} onIrPredioConUnidad={onIrPredioConUnidad}
              onNuevo={puedeEditar ? () => setCreando(true) : undefined}
              edicion={{
                modoEdicion, enRutas,
                editandoPuntos: enRutas && editandoPuntos,
                rutaSel,
                onMoverEspacio: (id, cx, cy) => {
                  const e = espacios.find((x) => x.id === id)
                  if (!e) return
                  const z = zonaDeFila(e)
                  proponer(id, { pos_x: acot(cx - z.w / 2, 0, 100 - z.w).toFixed(2), pos_y: acot(cy - z.h / 2, 0, 100 - z.h).toFixed(2) })
                },
                onAgregarPunto: (px, py) => {
                  const ruta = rutas.find((r) => r.id === rutaSel)
                  if (!ruta) return
                  const pts = leerPuntos(ruta)
                  editarFila('Rutas', rutaSel, { puntos: guardarRuta(ruta, { puntos: [...pts, [Number(px.toFixed(2)), Number(py.toFixed(2))]] }) })
                },
              }}
              onRecorrer={(paradaId) => {
                const p = paradas.find((x) => String(x.id) === String(paradaId))
                if (!p) return
                const lista = paradas.filter((x) => String(x.ruta_id) === String(p.ruta_id)).sort((a, b) => num(a.orden, 999) - num(b.orden, 999))
                setRutaSel(p.ruta_id)
                setRecorrido({ rutaId: p.ruta_id, idx: Math.max(0, lista.findIndex((x) => String(x.id) === String(paradaId))) })
              }}
            />
            {!mapaLigero && <RecorridoModelo />}
          </div>
      </div>

      {/* FAB de alta en teléfono: al alcance del pulgar, arriba de la nav */}
      {!enRutas && puedeEditar && !espacioAbierto && (
        <button
          className="sm:hidden fixed right-4 bottom-20 z-40 w-14 h-14 rounded-full bg-oro text-noche
            flex items-center justify-center shadow-2xl active:scale-95
            transition-transform duration-micro ease-casa"
          style={{ boxShadow: '0 0 28px rgba(255,184,77,0.35)' }}
          onClick={() => setCreando(true)}
          aria-label="Crear espacio"
        >
          <Plus size={26} />
        </button>
      )}

      {/* Ficha del espacio */}
      <aside
        id="ficha-espacio-panel"
        ref={refFicha}
        role="dialog"
        aria-modal={espacioAbierto ? 'true' : undefined}
        aria-label={espacioAbierto ? `Ficha: ${espacioAbierto.nombre}` : undefined}
        className={`fixed z-50 bg-elevada border-linea shadow-2xl
          inset-x-0 bottom-0 rounded-t-2xl border-t ${fichaExpandida ? 'max-h-[90dvh]' : 'max-h-[48dvh]'}
          sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[28rem] sm:rounded-none sm:border-t-0 sm:border-l sm:max-h-none
          transition-[transform,max-height] duration-panel ease-casa overflow-y-auto
          ${espacioAbierto ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-y-0 sm:translate-x-full'}`}
        aria-hidden={!espacioAbierto}
      >
        {espacioAbierto && (
          <>
            <div className="sm:hidden sticky top-0 z-10 bg-elevada border-b border-linea/60">
              <ManijaSheet onCerrar={cerrarFicha} />
              <div className="flex items-center justify-between gap-2 px-4 pb-2">
                <span className="text-[11px] text-terciario truncate">
                  {fichaExpandida ? 'Ficha expandida' : 'Vista compacta'}
                </span>
                <button
                  type="button"
                  className="boton-secundario !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5 min-h-[36px]"
                  aria-expanded={fichaExpandida}
                  aria-controls="ficha-espacio-panel"
                  onClick={() => setFichaExpandida((v) => !v)}
                >
                  {fichaExpandida ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
                  <span>{fichaExpandida ? 'Compactar ficha' : 'Expandir ficha'}</span>
                </button>
              </div>
            </div>
            <FichaEspacio
              key={espacioAbierto.id}
              espacio={espacioAbierto}
              onCerrar={cerrarFicha}
              onIrFinanzas={onIrFinanzas}
              onCrearTareaEspacio={onCrearTareaEspacio}
              posicion={`${espacios.indexOf(espacioAbierto) + 1} de ${espacios.length}`}
              onAnterior={espacios.length > 1 ? () => setAbierto(espacios[(espacios.indexOf(espacioAbierto) - 1 + espacios.length) % espacios.length].id) : null}
              onSiguiente={espacios.length > 1 ? () => setAbierto(espacios[(espacios.indexOf(espacioAbierto) + 1) % espacios.length].id) : null}
            />
          </>
        )}
      </aside>
      {espacioAbierto && (
        <div className="fixed inset-0 z-40" onClick={cerrarFicha} aria-hidden="true" />
      )}

      {/* Recorrido de la ruta activa */}
      {rutaRecorrida && (
        <Recorrido
          ruta={rutaRecorrida}
          paradas={paradas}
          idx={recorrido.idx}
          setIdx={(i) => setRecorrido({ ...recorrido, idx: i })}
          onCerrar={() => setRecorrido(null)}
        />
      )}

      {verPeticiones && <Peticiones onCerrar={() => setVerPeticiones(false)} />}

      {creando && <FormaNuevoEspacio onCrear={crearEspacio} onCerrar={() => setCreando(false)} />}
    </div>
  )
}

function FormaNuevoEspacio({ onCrear, onCerrar }) {
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState('venue')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  async function enviar(ev) {
    ev.preventDefault()
    if (!nombre.trim()) return
    setOcupado(true)
    setError(null)
    try {
      await onCrear(nombre.trim(), tipo)
    } catch (e) {
      setError(e.message)
      setOcupado(false)
    }
  }

  const refNuevo = usarDialogo(true, onCerrar)
  return (
    <div className="fixed inset-0 z-50 bg-noche/70 flex items-end sm:items-center justify-center p-4" onClick={onCerrar}>
      <form ref={refNuevo} role="dialog" aria-modal="true" aria-label="Nuevo espacio" className="tarjeta bg-elevada p-6 w-full max-w-sm" onClick={(e) => e.stopPropagation()} onSubmit={enviar}>
        <h3 className="font-titulo text-xl">Nuevo espacio</h3>
        <p className="text-terciario text-sm mt-1">
          Se coloca al centro del mapa; después lo arrastras a su lugar.
        </p>
        <label className="block mt-4">
          <span className="text-sm text-arena">Nombre</span>
          <input className="campo mt-1.5" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus disabled={ocupado} placeholder="Ej. Venue principal" />
        </label>
        <label className="block mt-3">
          <span className="text-sm text-arena">Tipo</span>
          <select className="campo mt-1.5" value={tipo} onChange={(e) => setTipo(e.target.value)} disabled={ocupado}>
            {TIPOS.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}
          </select>
        </label>
        {error && <p className="text-ladrillo text-sm mt-3" role="alert">{error}</p>}
        <div className="flex gap-2 mt-5">
          <button type="button" className="boton-secundario flex-1" onClick={onCerrar} disabled={ocupado}>Cancelar</button>
          <button type="submit" className="boton-primario flex-1" disabled={ocupado || !nombre.trim()}>
            {ocupado ? 'Creando…' : 'Crear'}
          </button>
        </div>
      </form>
    </div>
  )
}

// UX-05: mover sin arrastrar — elegir espacio, flechas o coordenadas, y
// teclado (flechas mueven 1 %, Mayús+flecha 0.2 %, Esc cancela). Todo entra a la
// misma vista previa de UX-02: nada se guarda hasta «Aplicar».
function MoverSinArrastre({ espacios, seleccion, setSeleccion, empujar, proponer, onCancelar }) {
  const e = espacios.find((x) => x.id === seleccion)
  const z = e ? zonaDeFila(e) : null
  const teclas = (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); onCancelar(); return }
    if (!e) return
    const paso = ev.shiftKey ? 0.2 : 1
    const d = { ArrowUp: [0, -paso], ArrowDown: [0, paso], ArrowLeft: [-paso, 0], ArrowRight: [paso, 0] }[ev.key]
    if (d && ev.target.tagName !== 'INPUT' && ev.target.tagName !== 'SELECT') { ev.preventDefault(); empujar(d[0], d[1]) }
  }
  const campo = (etq, clave, max) => (
    <label className="flex items-center gap-1 text-xs text-arena">{etq}
      <input type="number" step="0.5" min="0" max={max} className="campo !py-1 !px-2 w-20 cifra" aria-label={`Posición ${etq}`}
        value={z ? Number(z[clave === 'pos_x' ? 'x' : 'y']).toFixed(1) : ''} disabled={!e}
        onChange={(ev) => { const n = parseFloat(ev.target.value); if (Number.isFinite(n) && e) proponer(e.id, { [clave]: acot(n, 0, max).toFixed(2) }) }} />
    </label>
  )
  return (
    <div className="mover-sin-arrastre max-w-6xl mx-auto px-4 pb-2" role="group" aria-label="Mover sin arrastrar" onKeyDown={teclas}>
      <select className="campo !py-1 !px-2 text-sm" aria-label="Espacio a mover" value={seleccion || ''} onChange={(ev) => setSeleccion(ev.target.value || null)}>
        <option value="">Elige un espacio…</option>
        {espacios.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
      </select>
      <div className="flex items-center gap-1" aria-hidden={!e}>
        <button type="button" className="ctrl-flecha" aria-label="Mover a la izquierda" disabled={!e} onClick={() => empujar(-1, 0)}><ArrowLeft size={14} /></button>
        <button type="button" className="ctrl-flecha" aria-label="Mover arriba" disabled={!e} onClick={() => empujar(0, -1)}><ArrowUp size={14} /></button>
        <button type="button" className="ctrl-flecha" aria-label="Mover abajo" disabled={!e} onClick={() => empujar(0, 1)}><ArrowDown size={14} /></button>
        <button type="button" className="ctrl-flecha" aria-label="Mover a la derecha" disabled={!e} onClick={() => empujar(1, 0)}><ArrowRight size={14} /></button>
      </div>
      {campo('X %', 'pos_x', z ? 100 - z.w : 100)}{campo('Y %', 'pos_y', z ? 100 - z.h : 100)}
      <span className="text-[11px] text-terciario">Flechas del teclado: 1 % · con Mayús: 0.2 % · Esc cancela</span>
    </div>
  )
}

function PanelVistasFavoritos({
  prefs,
  errorPrefs = null,
  espacios,
  espacioAbierto,
  vistaActual,
  nombreVista,
  setNombreVista,
  presetVista,
  setPresetVista,
  onAlternarFavorito,
  onAbrirFavorito,
  onGuardarVista,
  onActivarVista,
  onEliminarVista,
  onCerrar,
}) {
  const limiteVistas = MAX_VISTAS_PERSONALES || 12
  const limiteFavs = MAX_FAVORITOS || 24
  const esFavActual = Boolean(espacioAbierto && prefs.favoritos.includes(espacioAbierto.id))
  const etiquetaPreset = (id) => PRESET_ETIQUETAS.find(([k]) => k === id)?.[1] || id

  return (
    <div
      id="panel-vistas-favoritos"
      role="region"
      aria-label="Vistas personales y favoritos"
      className="tarjeta bg-elevada absolute right-0 top-[calc(100%+6px)] w-80 max-w-[calc(100vw-1.5rem)] p-3 space-y-3 shadow-2xl z-50"
    >
      <div className="flex items-start justify-between gap-2 border-b border-linea/60 pb-2">
        <div>
          <h3 className="font-titulo text-sm text-marfil">Vistas y favoritos</h3>
          <p className="text-[11px] text-terciario">Solo lectura local · no modifica el Sheet.</p>
        </div>
        <button
          type="button"
          className="text-terciario hover:text-marfil p-1"
          onClick={onCerrar}
          aria-label="Cerrar vistas y favoritos"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      {errorPrefs && (
        <p className="text-[11px] text-ladrillo" role="alert">
          {errorPrefs}
        </p>
      )}

      {/* Favoritos de espacios */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-arena">
          <span>Espacios favoritos</span>
          <span className="cifra text-[11px] text-terciario">{prefs.favoritos.length}/{limiteFavs}</span>
        </div>
        {espacioAbierto ? (
          <button
            type="button"
            className="boton-secundario w-full !px-2.5 !py-1.5 text-xs flex items-center gap-1.5"
            aria-pressed={esFavActual}
            onClick={() => onAlternarFavorito(espacioAbierto.id)}
            disabled={!esFavActual && prefs.favoritos.length >= limiteFavs}
          >
            <Star size={12} aria-hidden="true" className={esFavActual ? 'text-oro shrink-0' : 'shrink-0'} />
            <span className="truncate">
              {esFavActual
                ? `Quitar de favoritos: ${espacioAbierto.nombre}`
                : `Marcar espacio actual como favorito: ${espacioAbierto.nombre}`}
            </span>
          </button>
        ) : (
          <p className="text-[11px] text-terciario">Abre un espacio en el mapa para marcarlo como favorito.</p>
        )}
        {prefs.favoritos.length > 0 && (
          <ul className="space-y-1 max-h-28 overflow-y-auto">
            {prefs.favoritos.map((favId) => {
              const esp = espacios.find((e) => String(e.id) === String(favId))
              return (
                <li key={favId} className="flex items-center justify-between gap-1.5 text-xs">
                  <button
                    type="button"
                    className="flex-1 text-left truncate text-marfil hover:text-oro py-1 px-1.5 rounded border border-linea/60"
                    onClick={() => esp && onAbrirFavorito(esp.id)}
                    disabled={!esp}
                  >
                    {esp ? esp.nombre : `${favId} (no disponible)`}
                  </button>
                  <button
                    type="button"
                    className="text-terciario hover:text-ladrillo p-1"
                    onClick={() => onAlternarFavorito(favId)}
                    aria-label={`Quitar favorito ${esp?.nombre || favId}`}
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Vistas personales */}
      <div className="space-y-2 border-t border-linea/60 pt-2">
        <div className="flex items-center justify-between text-xs text-arena">
          <span>Vistas personales</span>
          <span className="cifra text-[11px] text-terciario">{prefs.vistas.length}/{limiteVistas}</span>
        </div>

        <form className="space-y-1.5" onSubmit={onGuardarVista} aria-label="Guardar vista personal">
          <input
            className="campo !py-1.5 !px-2 text-xs"
            value={nombreVista}
            onChange={(e) => setNombreVista(e.target.value)}
            placeholder="Nombre de la vista personal"
            aria-label="Nombre de la vista personal"
            maxLength={60}
          />
          <div className="flex items-center gap-1.5">
            <select
              className="campo !py-1 !px-2 text-xs flex-1"
              value={presetVista}
              onChange={(e) => setPresetVista(e.target.value)}
              aria-label="Preset de presentación"
            >
              {PRESET_ETIQUETAS.map(([k, etq]) => (
                <option key={k} value={k}>Preset: {etq}</option>
              ))}
            </select>
            <button
              type="submit"
              className="boton-primario !px-2.5 !py-1.5 text-xs whitespace-nowrap"
              disabled={!nombreVista.trim() || prefs.vistas.length >= limiteVistas}
            >
              Guardar vista
            </button>
          </div>
          <p className="text-[11px] text-terciario truncate">
            Capas: {vistaActual === 'rutas' ? 'Rutas' : '3D'}{espacioAbierto ? ` · ${espacioAbierto.nombre}` : ''}
          </p>
        </form>

        {prefs.vistas.length === 0 ? (
          <p className="text-[11px] text-terciario">Aún no tienes vistas guardadas.</p>
        ) : (
          <ul className="space-y-1 max-h-36 overflow-y-auto">
            {prefs.vistas.map((v) => {
              const esp = v.espacioId ? espacios.find((e) => String(e.id) === String(v.espacioId)) : null
              return (
                <li key={v.id} className="flex items-center justify-between gap-1.5 text-xs">
                  <button
                    type="button"
                    className="flex-1 text-left py-1 px-1.5 rounded border border-linea/60 hover:border-oro min-w-0"
                    onClick={() => onActivarVista(v)}
                  >
                    <div className="flex items-center gap-1 text-marfil truncate">
                      <Eye size={11} aria-hidden="true" className="text-oro shrink-0" />
                      <span className="truncate font-medium">{v.nombre}</span>
                    </div>
                    <div className="text-[10px] text-terciario truncate">
                      {v.vista === 'rutas' ? 'Rutas' : '3D'} · {etiquetaPreset(v.preset)}{esp ? ` · ${esp.nombre}` : ''}
                    </div>
                  </button>
                  <button
                    type="button"
                    className="text-terciario hover:text-ladrillo p-1"
                    onClick={() => onEliminarVista(v.id)}
                    aria-label={`Eliminar vista ${v.nombre}`}
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
