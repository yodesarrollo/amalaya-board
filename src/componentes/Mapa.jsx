import '../mapa-workspace.css'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { Plus, Pencil, Check, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ClipboardList, X, ChevronUp, ChevronDown } from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { puedeEditarRol } from '../roles.js'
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

export default function Mapa({ onIrFinanzas, espacioAbiertoId, onCambioEspacio, onCrearTareaEspacio, rutaInicial }) {
  const { sesion, datos, modo, editarFila, crearFila } = usarDatos()
  const espaciosSheet = datos?.Espacios || []
  // UX-02: mover es una PREVISUALIZACIÓN. Nada llega al Sheet hasta «Aplicar»;
  // «Cancelar» la descarta sin una sola escritura.
  const [previa, setPrevia] = useState({}) // { [id]: { pos_x, pos_y, ancho?, alto? } }
  const espacios = useMemo(() => espaciosSheet.map((e) => (previa[e.id] ? { ...e, ...previa[e.id] } : e)), [espaciosSheet, previa])
  const proponer = useCallback((id, parche) => setPrevia((p) => ({ ...p, [id]: { ...(p[id] || {}), ...parche } })), [])
  const rutas = (datos?.Rutas || []).slice().sort((a, b) => num(a.orden, 999) - num(b.orden, 999))
  const paradas = datos?.Paradas || []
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

  return (
    <div className="relative mapa-workspace">
      {/* Barra del mapa */}
      <div className="mapa-heading max-w-6xl mx-auto px-4 pt-2 pb-1 flex items-center gap-2 flex-wrap">
        <h2 className="font-normal uppercase tracking-wide text-2xl">Mapa Amalaya</h2>

        <div className="flex-1" />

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
              espacios={espacios} rutas={rutas} paradas={paradas} onAbrir={setAbierto} enfocado={abierto}
              onNuevo={puedeEditar ? () => setCreando(true) : undefined}
              edicion={{
                modoEdicion,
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
