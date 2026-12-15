import { useEffect, useMemo, useState } from 'react'
import { Plus, Target, Flag, CircleAlert, Check, Pencil, Trash2, Compass, Copy, Calendar, RotateCcw, CheckSquare, Download, ChevronDown, ChevronUp } from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { puedeEditarRol } from '../roles.js'
import { leerElementos } from './Rutas.jsx'
import { semaforo, accionesSinObjetivo, peticionesDe, avanceObjetivo, filtrarTareasMoac, contarAlertasMoac } from '../moac.js'
import { MAX_LOTE_TAREAS, resumirLoteTareas } from '../ux-vistas.js'
import {
  CLAVE_BORRADOR_PILOTO_60,
  FASES_PILOTO_60_DIAS,
  NODOS_CANDIDATOS_PILOTO,
  MATRIZ_ATRIBUTOS_LAMINA_14,
  KPIS_PILOTO_60_DIAS,
  generarActaArranquePiloto,
  resumirMatrizPiloto,
  exportarMatrizPilotoCsv,
} from '../piloto-nodo.js'
import * as foroFicha from '../foro-ficha.js'

function MatrizBlindajePlan() {
  const matriz = Array.isArray(foroFicha?.MATRIZ_BLINDAJE_TRAMITES)
    ? foroFicha.MATRIZ_BLINDAJE_TRAMITES
    : []
  if (matriz.length === 0) return null

  return (
    <details className="tarjeta p-4">
      <summary className="cursor-pointer text-sm font-semibold text-marfil flex items-center justify-between gap-2">
        <span>Matriz de Blindaje Normativo y Trámites (Lámina 15 · {matriz.length} frentes)</span>
        <span className="text-xs font-normal text-oro">Ver mitigación y responsables</span>
      </summary>
      <div className="mt-3 overflow-x-auto rounded-xl border border-linea bg-noche/60">
        <table className="w-full text-xs text-left">
          <thead className="bg-elevada text-arena border-b border-linea">
            <tr>
              <th className="py-2 px-3 font-medium">Frente</th>
              <th className="py-2 px-3 font-medium">Instrumento / Trámite</th>
              <th className="py-2 px-3 font-medium">Mitigación en tablero</th>
              <th className="py-2 px-3 font-medium">Responsable</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {matriz.map((row) => (
              <tr key={row.id}>
                <td className="py-2 px-3 font-medium text-marfil">{row.frente}</td>
                <td className="py-2 px-3 text-arena">{row.instrumento}</td>
                <td className="py-2 px-3 text-terciario">{row.mitigacion}</td>
                <td className="py-2 px-3 text-oro whitespace-nowrap">{row.responsable}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

// ============================================================
// Plan de acción — el mini MOAC de Amalaya (editor en adelante).
// Metas → objetivos → acciones (las Tareas de siempre, con
// objetivo_id). Cada acción lleva responsable, fecha y semáforo, y
// se puede ligar a un espacio o a una petición a la ciudad.
// Regla D.2 del MOAC: toda acción cierra un objetivo — el contador
// «acciones sin objetivo» tiene que llegar a 0.
// ============================================================

const COLOR_SEMAFORO = {
  rojo: 'bg-ladrillo', ambar: 'bg-oro', verde: 'bg-salvia', hecho: 'bg-linea', 'sin-fecha': 'bg-linea',
}
const TITULO_SEMAFORO = {
  rojo: 'Vencida', ambar: 'Vence esta semana', verde: 'A tiempo', hecho: 'Hecha', 'sin-fecha': 'Sin fecha',
}

export default function PlanAccion({ contextoInicial = null }) {
  const { sesion, datos, modo, crearFila, editarFila } = usarDatos()
  const editable = modo !== 'demo' && puedeEditarRol(sesion?.rol)
  const metas = datos?.Metas || []
  const objetivos = datos?.Objetivos || []
  const tareas = datos?.Tareas || []
  const espacios = datos?.Espacios || []
  const sinObjetivo = accionesSinObjetivo(tareas, objetivos)
  const alertas = useMemo(
    () => contarAlertasMoac(tareas, objetivos, new Date(), sesion?.nombre || ''),
    [tareas, objetivos, sesion?.nombre],
  )
  const [nuevaMeta, setNuevaMeta] = useState('')
  const [creandoMeta, setCreandoMeta] = useState(false)
  const [errorMeta, setErrorMeta] = useState(null)

  const [filtroEspacio, setFiltroEspacio] = useState('')
  const [filtroResponsable, setFiltroResponsable] = useState('')
  const [filtroSemaforo, setFiltroSemaforo] = useState('todos')
  const [soloMiasPendientes, setSoloMiasPendientes] = useState(false)
  const [espacioCompositor, setEspacioCompositor] = useState(null)

  // UX-28: selección múltiple acotada (máx. 25) con confirmación previa
  const [modoLote, setModoLote] = useState(false)
  const [seleccionIds, setSeleccionIds] = useState([])
  const [confirmacionLote, setConfirmacionLote] = useState(null) // null | 'hecho' | 'reabrir'
  const [ejecutandoLote, setEjecutandoLote] = useState(false)
  const [resultadoLote, setResultadoLote] = useState(null)

  useEffect(() => {
    if (editable) return
    setModoLote(false)
    setSeleccionIds([])
    setConfirmacionLote(null)
    setResultadoLote(null)
  }, [editable])

  useEffect(() => {
    if (!contextoInicial?.espacioId) return
    setEspacioCompositor(String(contextoInicial.espacioId))
  }, [contextoInicial?.ts, contextoInicial?.espacioId])

  const peticiones = useMemo(
    () => peticionesDe(datos?.Paradas || [], datos?.Rutas || [], leerElementos),
    [datos?.Paradas, datos?.Rutas],
  )

  const responsables = useMemo(() => {
    const vistos = new Set()
    for (const t of tareas) {
      const r = String(t.responsable || '').trim()
      if (r) vistos.add(r)
    }
    return [...vistos].sort((a, b) => a.localeCompare(b, 'es'))
  }, [tareas])
  const haySinResponsable = tareas.some((t) => !String(t.responsable || '').trim())

  const filtroActivo = filtroEspacio !== '' || filtroResponsable !== '' || filtroSemaforo !== 'todos' || soloMiasPendientes
  const tareasFiltradas = useMemo(() => {
    if (!filtroActivo) return tareas
    return filtrarTareasMoac(tareas, {
      espacioId: filtroEspacio,
      responsable: filtroResponsable,
      semaforo: filtroSemaforo,
      soloMias: soloMiasPendientes,
      soloPendientes: soloMiasPendientes,
      usuario: sesion?.nombre || '',
    })
  }, [tareas, filtroActivo, filtroEspacio, filtroResponsable, filtroSemaforo, soloMiasPendientes, sesion?.nombre])

  const filtradasSet = useMemo(() => new Set(tareasFiltradas), [tareasFiltradas])
  const sinObjetivoVisibles = filtroActivo ? sinObjetivo.filter((t) => filtradasSet.has(t)) : sinObjetivo

  const tareasVisiblesIds = useMemo(() => {
    const ids = []
    const vistos = new Set()
    const agregar = (t) => {
      const id = String(t?.id ?? '').trim()
      if (id && !vistos.has(id)) {
        vistos.add(id)
        ids.push(id)
      }
    }
    for (const m of metas) {
      const objs = objetivos.filter((o) => String(o.meta) === String(m.id))
      for (const o of objs) {
        for (const t of tareasFiltradas) {
          if (String(t.objetivo_id) === String(o.id)) agregar(t)
        }
      }
    }
    for (const t of sinObjetivoVisibles) agregar(t)
    return ids
  }, [metas, objetivos, tareasFiltradas, sinObjetivoVisibles])

  const seleccionSet = useMemo(() => new Set(seleccionIds), [seleccionIds])
  const resumenLote = useMemo(() => {
    if (!confirmacionLote || typeof resumirLoteTareas !== 'function') return null
    return resumirLoteTareas({ seleccionIds, tareas, accion: confirmacionLote })
  }, [confirmacionLote, seleccionIds, tareas])

  function alternarModoLote() {
    setResultadoLote(null)
    setConfirmacionLote(null)
    setModoLote((activo) => {
      if (activo) setSeleccionIds([])
      return !activo
    })
  }

  function alternarSeleccionTarea(rawId) {
    const id = String(rawId ?? '').trim()
    if (!id || ejecutandoLote) return
    setConfirmacionLote(null)
    setResultadoLote(null)
    setSeleccionIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function seleccionarVisiblesAcotadas() {
    if (ejecutandoLote) return
    setConfirmacionLote(null)
    setResultadoLote(null)
    setSeleccionIds(tareasVisiblesIds.slice(0, MAX_LOTE_TAREAS || 25))
  }

  function limpiarSeleccionLote() {
    if (ejecutandoLote) return
    setConfirmacionLote(null)
    setSeleccionIds([])
  }

  async function ejecutarLoteConfirmado() {
    if (!editable || !resumenLote || !resumenLote.puedeEjecutar || ejecutandoLote) return
    const nuevoHecho = resumenLote.accion === 'hecho' ? 'si' : 'no'
    setEjecutandoLote(true)
    let encoladas = 0
    let fallidas = 0
    for (const id of resumenLote.aplicables) {
      try {
        await Promise.resolve(editarFila('Tareas', id, { hecho: nuevoHecho }))
        encoladas++
      } catch {
        fallidas++
      }
    }
    setEjecutandoLote(false)
    setConfirmacionLote(null)
    setSeleccionIds([])
    setResultadoLote({
      accion: resumenLote.accion,
      encoladas,
      fallidas,
      omitidas: resumenLote.omitidas.length,
    })
  }

  async function agregarMeta(ev) {
    ev.preventDefault()
    if (!nuevaMeta.trim() || creandoMeta) return
    setErrorMeta(null)
    setCreandoMeta(true)
    try {
      await crearFila('Metas', { texto: nuevaMeta.trim(), responsable: sesion?.nombre || '', fecha: '', estado: 'activa' })
      setNuevaMeta('')
    } catch (e) {
      setErrorMeta(e?.message || 'No se pudo crear la meta.')
    } finally {
      setCreandoMeta(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-end gap-3 flex-wrap">
        <div className="flex-1">
          <h2 className="font-cartel font-normal uppercase tracking-wide text-2xl">Plan de acción</h2>
          <p className="text-terciario text-sm">Metas → objetivos → acciones. Toda acción cierra un objetivo.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`tarjeta px-3 py-2 text-sm flex items-center gap-2 ${alertas.sinObjetivo ? 'border-oro' : 'border-salvia'}`}
            aria-label="Acciones sin objetivo"
            data-sin-objetivo={alertas.sinObjetivo}
          >
            {alertas.sinObjetivo ? <CircleAlert size={15} className="text-oro" /> : <Check size={15} className="text-salvia" />}
            <span className="cifra text-marfil">{alertas.sinObjetivo}</span>
            <span className="text-arena">acciones sin objetivo</span>
          </div>
          <div
            className={`tarjeta px-3 py-2 text-sm flex items-center gap-2 ${alertas.sinResponsable ? 'border-oro' : 'border-salvia'}`}
            aria-label="Acciones sin responsable"
            data-sin-responsable={alertas.sinResponsable}
          >
            {alertas.sinResponsable ? <CircleAlert size={15} className="text-oro" /> : <Check size={15} className="text-salvia" />}
            <span className="cifra text-marfil">{alertas.sinResponsable}</span>
            <span className="text-arena">sin responsable</span>
          </div>
        </div>
      </div>

      {/* Barra de filtros para las acciones */}
      <div className="tarjeta p-3 space-y-2" role="region" aria-label="Filtros de acciones">
        <div className="flex flex-wrap items-center gap-2">
          {sesion?.nombre && (
            <button
              type="button"
              aria-pressed={soloMiasPendientes}
              className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1.5 ${
                soloMiasPendientes ? 'bg-oro text-noche border-oro font-semibold' : 'border-linea text-arena hover:text-marfil'
              }`}
              onClick={() => {
                const next = !soloMiasPendientes
                setSoloMiasPendientes(next)
                if (next) {
                  setFiltroResponsable('')
                  setFiltroSemaforo('todos')
                }
              }}
            >
              <span>Mis pendientes</span>
              <span className="cifra">{alertas.mias}</span>
            </button>
          )}
          <button
            type="button"
            aria-pressed={filtroSemaforo === 'rojo'}
            className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1.5 ${
              filtroSemaforo === 'rojo' ? 'bg-oro text-noche border-oro font-semibold' : 'border-linea text-arena hover:text-marfil'
            }`}
            onClick={() => {
              setFiltroSemaforo(filtroSemaforo === 'rojo' ? 'todos' : 'rojo')
              setSoloMiasPendientes(false)
            }}
          >
            <span>Vencidas</span>
            <span className="cifra">{alertas.vencidas}</span>
          </button>
          <button
            type="button"
            aria-pressed={filtroResponsable === '__sin'}
            className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1.5 ${
              filtroResponsable === '__sin' ? 'bg-oro text-noche border-oro font-semibold' : 'border-linea text-arena hover:text-marfil'
            }`}
            onClick={() => {
              setFiltroResponsable(filtroResponsable === '__sin' ? '' : '__sin')
              setSoloMiasPendientes(false)
            }}
          >
            <span>Sin responsable</span>
            <span className="cifra">{alertas.sinResponsable}</span>
          </button>
          {editable && (
            <button
              type="button"
              aria-pressed={modoLote}
              className={`ml-auto px-2.5 py-1.5 rounded-lg text-xs border transition-colors inline-flex items-center gap-1.5 ${
                modoLote ? 'bg-oro text-noche border-oro font-semibold' : 'border-linea text-arena hover:text-marfil'
              }`}
              onClick={alternarModoLote}
              disabled={ejecutandoLote}
            >
              <CheckSquare size={13} aria-hidden="true" />
              <span>Selección múltiple</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="campo !py-1.5 !px-2 text-xs !w-auto min-w-[9rem]"
            value={filtroEspacio}
            onChange={(e) => setFiltroEspacio(e.target.value)}
            aria-label="Filtrar por espacio"
          >
            <option value="">Todos los espacios</option>
            {espacios.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
          <select
            className="campo !py-1.5 !px-2 text-xs !w-auto min-w-[9rem]"
            value={filtroResponsable}
            onChange={(e) => { setFiltroResponsable(e.target.value); setSoloMiasPendientes(false) }}
            aria-label="Filtrar por responsable"
          >
            <option value="">Todos los responsables</option>
            {responsables.map((r) => <option key={r} value={r}>{r}</option>)}
            {haySinResponsable && <option value="__sin">Sin responsable</option>}
          </select>
          <select
            className="campo !py-1.5 !px-2 text-xs !w-auto min-w-[9rem]"
            value={filtroSemaforo}
            onChange={(e) => { setFiltroSemaforo(e.target.value); setSoloMiasPendientes(false) }}
            aria-label="Filtrar por semáforo"
          >
            <option value="todos">Semáforo: todos</option>
            <option value="rojo">Vencidas (rojo)</option>
            <option value="ambar">Esta semana (ámbar)</option>
            <option value="verde">A tiempo (verde)</option>
            <option value="sin-fecha">Sin fecha</option>
            <option value="hecho">Hechas</option>
          </select>
          {filtroActivo && (
            <>
              <span className="text-xs text-terciario cifra">{tareasFiltradas.length} de {tareas.length}</span>
              <button
                type="button"
                className="text-xs text-oro hover:underline ml-auto"
                onClick={() => { setFiltroEspacio(''); setFiltroResponsable(''); setFiltroSemaforo('todos'); setSoloMiasPendientes(false) }}
              >
                Limpiar filtros
              </button>
            </>
          )}
        </div>
      </div>

      {editable && modoLote && (
        <BarraLoteTareas
          seleccionCount={seleccionIds.length}
          visiblesCount={tareasVisiblesIds.length}
          confirmacionLote={confirmacionLote}
          resumenLote={resumenLote}
          ejecutando={ejecutandoLote}
          onSeleccionarVisibles={seleccionarVisiblesAcotadas}
          onLimpiarSeleccion={limpiarSeleccionLote}
          onSolicitarAccion={(accion) => { setResultadoLote(null); setConfirmacionLote(accion) }}
          onCancelarConfirmacion={() => setConfirmacionLote(null)}
          onConfirmar={ejecutarLoteConfirmado}
        />
      )}

      {editable && resultadoLote && (
        <div
          className={`tarjeta p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
            resultadoLote.fallidas > 0 ? 'border-oro' : 'border-salvia'
          }`}
          role="status"
          aria-live="polite"
        >
          <span className="text-marfil">
            Lote ({resultadoLote.accion === 'hecho' ? 'marcar hechas' : 'reabrir pendientes'}):{' '}
            <strong className="cifra">{resultadoLote.encoladas}</strong> tarea(s) enviadas a cola de guardado
            {resultadoLote.fallidas > 0 ? (
              <> · <strong className="cifra">{resultadoLote.fallidas}</strong> no pudieron encolarse</>
            ) : null}
            {resultadoLote.omitidas > 0 ? ` · ${resultadoLote.omitidas} omitida(s)` : ''}
            {' · '}revisa el indicador de sincronización superior para confirmar recepción del servidor.
          </span>
          <button
            type="button"
            className="text-arena hover:text-marfil"
            onClick={() => setResultadoLote(null)}
          >
            Cerrar
          </button>
        </div>
      )}

      {editable && espacioCompositor && (
        <FormaAccionRapidaEspacio
          espacioId={espacioCompositor}
          espacios={espacios}
          objetivos={objetivos}
          onCerrar={() => setEspacioCompositor(null)}
        />
      )}

      <Piloto60Panel />

      <MatrizPilotoPanel />

      <MatrizBlindajePlan />

      {metas.length === 0 && (
        <div className="tarjeta p-5 space-y-3">
          <p className="text-terciario text-sm">Todavía no hay metas. Empieza por la meta grande del proyecto o toma una base sugerida:</p>
          {editable && (
            <div className="flex flex-wrap gap-2">
              {[
                'Cerrar primer nodo piloto 60 días',
                'Definir reglas Fideicomiso PAC y CAM',
                'Conciliar portales y modelo financiero',
              ].map((sug) => (
                <button
                  key={sug}
                  type="button"
                  className="boton-secundario !px-3 !py-1.5 text-xs"
                  onClick={() => setNuevaMeta(sug)}
                >
                  + {sug}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {metas.map((m) => (
        <Meta
          key={m.id}
          meta={m}
          objetivos={objetivos.filter((o) => String(o.meta) === String(m.id))}
          tareas={tareasFiltradas}
          todasTareas={tareas}
          filtroActivo={filtroActivo}
          peticiones={peticiones}
          editable={editable}
          modoLote={modoLote}
          seleccionSet={seleccionSet}
          onAlternarSeleccion={alternarSeleccionTarea}
          ejecutandoLote={ejecutandoLote}
        />
      ))}

      {editable && (
        <form className="flex gap-2" onSubmit={agregarMeta}>
          <input className="campo !py-2 flex-1 text-sm" placeholder="Nueva meta (ej. Foro operando en 2028)" value={nuevaMeta} onChange={(e) => setNuevaMeta(e.target.value)} aria-label="Nueva meta" disabled={creandoMeta} />
          <button type="submit" className="boton-primario !px-3 !py-2 text-sm" disabled={creandoMeta || !nuevaMeta.trim()}>
            <span className="flex items-center gap-1.5"><Plus size={14} /> {creandoMeta ? 'Creando…' : 'Meta'}</span>
          </button>
        </form>
      )}
      {errorMeta && <p className="text-ladrillo text-sm" role="alert">{errorMeta}</p>}

      {sinObjetivoVisibles.length > 0 && (
        <section className="tarjeta p-4 border-oro/60">
          <div className="text-xs uppercase tracking-wide text-oro mb-2">Acciones sin objetivo · asígnales uno</div>
          <ul className="space-y-2">
            {sinObjetivoVisibles.map((t) => (
              <Accion
                key={t.id}
                tarea={t}
                objetivos={objetivos}
                peticiones={peticiones}
                editable={editable}
                mostrarObjetivo
                modoLote={modoLote}
                seleccionada={seleccionSet.has(String(t.id))}
                onAlternarSeleccion={alternarSeleccionTarea}
                ejecutandoLote={ejecutandoLote}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function BarraLoteTareas({
  seleccionCount,
  visiblesCount,
  confirmacionLote,
  resumenLote,
  ejecutando,
  onSeleccionarVisibles,
  onLimpiarSeleccion,
  onSolicitarAccion,
  onCancelarConfirmacion,
  onConfirmar,
}) {
  const maxLote = MAX_LOTE_TAREAS || 25
  return (
    <div
      className="tarjeta p-3 space-y-2 border-oro/50"
      role="region"
      aria-label="Barra de operación por lotes"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-marfil font-medium cifra">
          {seleccionCount} seleccionada(s)
        </span>
        {seleccionCount > maxLote && (
          <span className="text-xs text-ladrillo">
            Supera el máximo de {maxLote} tareas por lote
          </span>
        )}
        <button
          type="button"
          className="boton-secundario !px-2.5 !py-1 text-xs"
          onClick={onSeleccionarVisibles}
          disabled={ejecutando || visiblesCount === 0}
        >
          Seleccionar visibles (máx. {maxLote})
        </button>
        <button
          type="button"
          className="boton-secundario !px-2.5 !py-1 text-xs"
          onClick={onLimpiarSeleccion}
          disabled={ejecutando || seleccionCount === 0}
        >
          Limpiar selección
        </button>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <button
            type="button"
            className="boton-primario !px-3 !py-1 text-xs"
            onClick={() => onSolicitarAccion('hecho')}
            disabled={ejecutando || seleccionCount === 0}
          >
            Marcar hechas
          </button>
          <button
            type="button"
            className="boton-secundario !px-3 !py-1 text-xs"
            onClick={() => onSolicitarAccion('reabrir')}
            disabled={ejecutando || seleccionCount === 0}
          >
            Reabrir pendientes
          </button>
        </div>
      </div>

      {confirmacionLote && resumenLote && (
        <div
          className="rounded-xl border border-oro/60 bg-noche/60 p-3 space-y-2"
          role="region"
          aria-label="Confirmar operación por lotes"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-marfil">
              {resumenLote.accion === 'hecho' ? 'Confirmar: marcar hechas' : 'Confirmar: reabrir pendientes'}
            </p>
            <span className="text-xs text-oro cifra">
              {resumenLote.aplicables.length} tarea(s) a actualizar
            </span>
          </div>

          {resumenLote.motivoBloqueo ? (
            <p className="text-xs text-ladrillo" role="alert">
              {resumenLote.motivoBloqueo}
            </p>
          ) : (
            <>
              <p className="text-xs text-arena">
                Se aplicarán en pantalla y enviarán a cola de guardado{' '}
                <span className="cifra text-marfil font-semibold">{resumenLote.aplicables.length}</span> de{' '}
                <span className="cifra">{resumenLote.totalSeleccionadas}</span> seleccionadas
                {resumenLote.omitidas.length > 0
                  ? ` (${resumenLote.omitidas.length} omitida(s) por ya estar en ese estado).`
                  : '.'}
              </p>
              <ul className="list-disc pl-5 space-y-0.5 text-xs text-arena max-h-36 overflow-y-auto">
                {resumenLote.titulos.slice(0, 8).map((titulo, idx) => (
                  <li key={resumenLote.aplicables[idx] || idx} className="truncate">{titulo}</li>
                ))}
                {resumenLote.titulos.length > 8 && (
                  <li className="text-terciario">… y {resumenLote.titulos.length - 8} más</li>
                )}
              </ul>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              className="boton-secundario !px-3 !py-1 text-xs"
              onClick={onCancelarConfirmacion}
              disabled={ejecutando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="boton-primario !px-3 !py-1 text-xs"
              onClick={onConfirmar}
              disabled={ejecutando || !resumenLote.puedeEjecutar}
            >
              {ejecutando ? 'Enviando a cola…' : 'Confirmar'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Meta({ meta, objetivos, tareas, todasTareas, filtroActivo, peticiones, editable, modoLote, seleccionSet, onAlternarSeleccion, ejecutandoLote }) {
  const { crearFila, sesion } = usarDatos()
  const [nuevo, setNuevo] = useState('')
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState(null)

  async function agregarObjetivo(ev) {
    ev.preventDefault()
    if (!nuevo.trim() || creando) return
    setError(null)
    setCreando(true)
    try {
      await crearFila('Objetivos', { meta: meta.id, texto: nuevo.trim(), responsable: sesion?.nombre || '', fecha: '', estado: 'activo' })
      setNuevo('')
    } catch (e) {
      setError(e?.message || 'No se pudo crear el objetivo.')
    } finally {
      setCreando(false)
    }
  }
  return (
    <section className="tarjeta p-4" aria-label={`Meta ${meta.texto}`}>
      <div className="flex items-center gap-2">
        <Flag size={15} className="text-oro" />
        <h3 className="font-titulo text-lg flex-1">{meta.texto}</h3>
        {meta.responsable && <span className="text-xs text-terciario">{meta.responsable}</span>}
      </div>
      <div className="mt-3 space-y-3 pl-5 border-l border-linea">
        {objetivos.map((o) => (
          <Objetivo
            key={o.id}
            objetivo={o}
            tareas={tareas}
            todasTareas={todasTareas}
            filtroActivo={filtroActivo}
            peticiones={peticiones}
            editable={editable}
            modoLote={modoLote}
            seleccionSet={seleccionSet}
            onAlternarSeleccion={onAlternarSeleccion}
            ejecutandoLote={ejecutandoLote}
          />
        ))}
        {objetivos.length === 0 && <p className="text-terciario text-xs">Sin objetivos todavía.</p>}
        {editable && (
          <form className="flex gap-2" onSubmit={agregarObjetivo}>
            <input className="campo !py-1.5 flex-1 text-xs" placeholder="Nuevo objetivo de esta meta" value={nuevo} onChange={(e) => setNuevo(e.target.value)} aria-label={`Nuevo objetivo para ${meta.texto}`} disabled={creando} />
            <button type="submit" className="boton-secundario !px-2.5 !py-1.5 text-xs" disabled={creando || !nuevo.trim()}>
              <span className="flex items-center gap-1"><Plus size={12} /> {creando ? 'Creando…' : 'Objetivo'}</span>
            </button>
          </form>
        )}
        {error && <p className="text-ladrillo text-xs" role="alert">{error}</p>}
      </div>
    </section>
  )
}

function Objetivo({ objetivo, tareas, todasTareas, filtroActivo, peticiones, editable, modoLote, seleccionSet, onAlternarSeleccion, ejecutandoLote }) {
  const { datos } = usarDatos()
  const suyas = tareas.filter((t) => String(t.objetivo_id) === String(objetivo.id))
  const { total, hechas } = avanceObjetivo(objetivo, todasTareas || tareas)
  const [creando, setCreando] = useState(false)
  return (
    <div aria-label={`Objetivo ${objetivo.texto}`}>
      <div className="flex items-center gap-2">
        <Target size={13} className="text-arena" />
        <span className="text-sm text-marfil flex-1">{objetivo.texto}</span>
        <span className="text-xs text-terciario cifra">{hechas}/{total}</span>
      </div>
      <ul className="mt-1.5 space-y-1.5 pl-5">
        {suyas.map((t) => (
          <Accion
            key={t.id}
            tarea={t}
            objetivos={datos?.Objetivos || []}
            peticiones={peticiones}
            editable={editable}
            modoLote={modoLote}
            seleccionada={seleccionSet ? seleccionSet.has(String(t.id)) : false}
            onAlternarSeleccion={onAlternarSeleccion}
            ejecutandoLote={ejecutandoLote}
          />
        ))}
        {filtroActivo && suyas.length === 0 && total > 0 && (
          <li className="text-[11px] text-terciario">Sin acciones con el filtro actual.</li>
        )}
      </ul>
      {editable && (creando
        ? <FormaAccion objetivo={objetivo} peticiones={peticiones} onListo={() => setCreando(false)} />
        : <button className="text-xs text-arena hover:text-marfil mt-1.5 pl-5 flex items-center gap-1" onClick={() => setCreando(true)}><Plus size={12} /> Acción</button>
      )}
    </div>
  )
}

function Accion({ tarea, objetivos, peticiones: peticionesProp, editable, mostrarObjetivo = false, modoLote = false, seleccionada = false, onAlternarSeleccion, ejecutandoLote = false }) {
  const { datos, editarFila, borrarFila } = usarDatos()
  const s = semaforo(tarea)
  const espacio = (datos?.Espacios || []).find((e) => String(e.id) === String(tarea.espacio_id))
  const peticionesLista = peticionesProp || peticionesDe(datos?.Paradas || [], datos?.Rutas || [], leerElementos)
  const peticion = tarea.peticion_id ? peticionesLista.find((p) => p.id === tarea.peticion_id) : null
  const hecha = s === 'hecho'

  const [editando, setEditando] = useState(false)
  const [textoEdit, setTextoEdit] = useState(tarea.texto || '')
  const [respEdit, setRespEdit] = useState(tarea.responsable || '')
  const [fechaEdit, setFechaEdit] = useState(String(tarea.fecha || '').slice(0, 10))
  const [confirmarBorrar, setConfirmarBorrar] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState(null)

  function abrirEdicion() {
    setTextoEdit(tarea.texto || '')
    setRespEdit(tarea.responsable || '')
    setFechaEdit(String(tarea.fecha || '').slice(0, 10))
    setError(null)
    setConfirmarBorrar(false)
    setEditando(true)
  }

  async function guardarEdicion(ev) {
    ev.preventDefault()
    if (!textoEdit.trim()) return
    setError(null)
    try {
      await Promise.resolve(editarFila('Tareas', tarea.id, {
        texto: textoEdit.trim(),
        responsable: respEdit.trim(),
        fecha: fechaEdit,
      }))
      setEditando(false)
    } catch (e) {
      setError(e?.message || 'No se pudo editar la acción.')
    }
  }

  async function alternarHecha() {
    setError(null)
    try {
      await Promise.resolve(editarFila('Tareas', tarea.id, { hecho: hecha ? 'no' : 'si' }))
    } catch (e) {
      setError(e?.message || 'No se pudo actualizar la acción.')
    }
  }

  async function asignarObjetivo(ev) {
    const val = ev.target.value
    if (!val) return
    setError(null)
    try {
      await Promise.resolve(editarFila('Tareas', tarea.id, { objetivo_id: val }))
    } catch (e) {
      setError(e?.message || 'No se pudo asignar el objetivo.')
    }
  }

  async function eliminarAccion() {
    setError(null)
    setBorrando(true)
    try {
      await borrarFila('Tareas', tarea.id)
    } catch (e) {
      setError(e?.message || 'No se pudo borrar la acción.')
      setBorrando(false)
      setConfirmarBorrar(false)
    }
  }

  return (
    <li className="flex items-start gap-2 text-sm">
      {editable && modoLote && (
        <input
          type="checkbox"
          className="mt-1 accent-[#C85025] cursor-pointer shrink-0"
          checked={Boolean(seleccionada)}
          onChange={() => onAlternarSeleccion?.(tarea.id)}
          disabled={ejecutandoLote}
          aria-label={`Seleccionar acción ${tarea.texto || tarea.id}`}
        />
      )}
      <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${COLOR_SEMAFORO[s]}`} title={TITULO_SEMAFORO[s]} aria-label={TITULO_SEMAFORO[s]} />
      <div className="flex-1 min-w-0">
        {editando ? (
          <form className="space-y-2" onSubmit={guardarEdicion} aria-label={`Editar acción ${tarea.texto}`}>
            <input
              className="campo !py-1 text-sm"
              value={textoEdit}
              onChange={(e) => setTextoEdit(e.target.value)}
              aria-label="Texto de la acción"
              autoFocus
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                className="campo !py-1 text-xs"
                value={respEdit}
                onChange={(e) => setRespEdit(e.target.value)}
                placeholder="Responsable"
                aria-label="Responsable"
              />
              <input
                className="campo !py-1 text-xs"
                type="date"
                value={fechaEdit}
                onChange={(e) => setFechaEdit(e.target.value)}
                aria-label="Fecha"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" className="boton-secundario !px-2.5 !py-1 text-xs" onClick={() => setEditando(false)}>Cancelar</button>
              <button type="submit" className="boton-primario !px-2.5 !py-1 text-xs" disabled={!textoEdit.trim()}>Guardar</button>
            </div>
          </form>
        ) : (
          <>
            <div className={hecha ? 'text-terciario line-through' : 'text-marfil'}>{tarea.texto}</div>
            <div className="text-[11px] text-terciario">
              {tarea.responsable || 'sin responsable'} · {tarea.fecha || 'sin fecha'}
              {espacio ? ` · espacio: ${espacio.nombre}` : ''}
              {peticion ? ` · petición: ${peticion.texto}` : ''}
            </div>
            {mostrarObjetivo && editable && (
              <select className="campo !py-1 !px-2 text-xs !w-auto mt-1" value="" onChange={asignarObjetivo} aria-label={`Objetivo para ${tarea.texto}`}>
                <option value="">elige su objetivo…</option>
                {objetivos.map((o) => <option key={o.id} value={o.id}>{o.texto}</option>)}
              </select>
            )}
          </>
        )}
        {error && <p className="text-ladrillo text-xs mt-1" role="alert">{error}</p>}
      </div>
      {editable && !editando && (
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" className="text-[11px] text-arena hover:text-marfil" onClick={alternarHecha} disabled={borrando}>
            {hecha ? 'Reabrir' : 'Hecha'}
          </button>
          <button type="button" className="text-terciario hover:text-marfil p-1" onClick={abrirEdicion} disabled={borrando} aria-label={`Editar ${tarea.texto}`} title="Editar acción">
            <Pencil size={12} />
          </button>
          {!confirmarBorrar ? (
            <button type="button" className="text-terciario hover:text-ladrillo p-1" onClick={() => { setError(null); setConfirmarBorrar(true) }} disabled={borrando} aria-label={`Borrar ${tarea.texto}`} title="Borrar acción">
              <Trash2 size={12} />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px]">
              <span className="text-ladrillo">¿Borrar?</span>
              <button type="button" className="text-ladrillo font-semibold hover:underline" onClick={eliminarAccion} disabled={borrando}>
                {borrando ? 'Borrando…' : 'Sí'}
              </button>
              <button type="button" className="text-arena hover:text-marfil" onClick={() => setConfirmarBorrar(false)} disabled={borrando}>
                No
              </button>
            </span>
          )}
        </div>
      )}
    </li>
  )
}

function FormaAccion({ objetivo, peticiones: peticionesProp, onListo }) {
  const { datos, crearFila, sesion } = usarDatos()
  const [texto, setTexto] = useState('')
  const [responsable, setResponsable] = useState(sesion?.nombre || '')
  const [fecha, setFecha] = useState('')
  const [liga, setLiga] = useState('') // 'e:E-001' | 'p:P-001#0'
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const peticiones = peticionesProp || peticionesDe(datos?.Paradas || [], datos?.Rutas || [], leerElementos)

  async function enviar(ev) {
    ev.preventDefault()
    if (!texto.trim() || ocupado) return
    setOcupado(true)
    setError(null)
    try {
      await crearFila('Tareas', {
        texto: texto.trim(), responsable, fecha, hecho: 'no', objetivo_id: objetivo.id,
        espacio_id: liga.startsWith('e:') ? liga.slice(2) : '',
        peticion_id: liga.startsWith('p:') ? liga.slice(2) : '',
      })
      onListo()
    } catch (e) {
      setError(e?.message || 'No se pudo guardar la acción.')
    } finally {
      setOcupado(false)
    }
  }
  return (
    <form className="mt-2 ml-5 p-3 rounded-lg border border-linea space-y-2" onSubmit={enviar} aria-label="Nueva acción">
      <input className="campo !py-1.5 text-sm" placeholder="Qué se va a hacer" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus aria-label="Texto de la acción" />
      <div className="grid grid-cols-2 gap-2">
        <input className="campo !py-1.5 text-xs" placeholder="Responsable" value={responsable} onChange={(e) => setResponsable(e.target.value)} aria-label="Responsable" />
        <input className="campo !py-1.5 text-xs" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-label="Fecha" />
      </div>
      <select className="campo !py-1.5 text-xs" value={liga} onChange={(e) => setLiga(e.target.value)} aria-label="Ligar a">
        <option value="">sin ligar a espacio ni petición</option>
        <optgroup label="Espacio">
          {(datos?.Espacios || []).map((e) => <option key={e.id} value={`e:${e.id}`}>{e.nombre}</option>)}
        </optgroup>
        <optgroup label="Petición a la ciudad">
          {peticiones.map((p) => <option key={p.id} value={`p:${p.id}`}>{p.texto} · {p.parada.nombre}</option>)}
        </optgroup>
      </select>
      {error && <p className="text-ladrillo text-xs" role="alert">{error}</p>}
      <div className="flex gap-2 justify-end">
        <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={onListo} disabled={ocupado}>Cancelar</button>
        <button type="submit" className="boton-primario !px-3 !py-1.5 text-xs" disabled={ocupado || !texto.trim()}>{ocupado ? 'Guardando…' : 'Guardar acción'}</button>
      </div>
    </form>
  )
}

function FormaAccionRapidaEspacio({ espacioId, espacios, objetivos, onCerrar }) {
  const { crearFila, sesion } = usarDatos()
  const espacio = espacios.find((e) => String(e.id) === String(espacioId))
  const [objetivoId, setObjetivoId] = useState('')
  const [texto, setTexto] = useState('')
  const [responsable, setResponsable] = useState(sesion?.nombre || '')
  const [fecha, setFecha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  async function enviar(ev) {
    ev.preventDefault()
    if (!texto.trim() || !objetivoId || ocupado) return
    setOcupado(true)
    setError(null)
    try {
      await crearFila('Tareas', {
        texto: texto.trim(),
        responsable: responsable.trim(),
        fecha,
        hecho: 'no',
        objetivo_id: objetivoId,
        espacio_id: String(espacioId),
        peticion_id: '',
      })
      onCerrar?.()
    } catch (e) {
      setError(e?.message || 'No se pudo guardar la acción.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form className="tarjeta p-4 border-oro/60 space-y-3" onSubmit={enviar} aria-label="Nueva acción ligada a este espacio">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="font-titulo text-base text-marfil">Nueva acción ligada a este espacio</h3>
          <p className="text-xs text-arena">
            Espacio: <strong className="text-oro font-medium">{espacio?.nombre || espacioId}</strong> · Regla D.2: elige el objetivo que cierra antes de guardar.
          </p>
        </div>
        <button type="button" className="text-xs text-arena hover:text-marfil" onClick={onCerrar} disabled={ocupado}>
          Cerrar
        </button>
      </div>
      {objetivos.length === 0 ? (
        <p className="text-xs text-oro">Primero crea una meta y un objetivo abajo para poder asignar esta acción.</p>
      ) : (
        <>
          <select
            required
            className="campo !py-1.5 text-xs"
            value={objetivoId}
            onChange={(e) => setObjetivoId(e.target.value)}
            aria-label="Objetivo de la acción"
            disabled={ocupado}
          >
            <option value="">Elige un objetivo (obligatorio)…</option>
            {objetivos.map((o) => <option key={o.id} value={o.id}>{o.texto}</option>)}
          </select>
          <input
            className="campo !py-1.5 text-sm"
            placeholder="Qué se va a hacer"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Texto de la acción"
            autoFocus
            disabled={ocupado}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              className="campo !py-1.5 text-xs"
              placeholder="Responsable"
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              aria-label="Responsable"
              disabled={ocupado}
            />
            <input
              className="campo !py-1.5 text-xs"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              aria-label="Fecha"
              disabled={ocupado}
            />
          </div>
          {error && <p className="text-ladrillo text-xs" role="alert">{error}</p>}
          <div className="flex gap-2 justify-end">
            <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={onCerrar} disabled={ocupado}>Cancelar</button>
            <button type="submit" className="boton-primario !px-3 !py-1.5 text-xs" disabled={ocupado || !texto.trim() || !objetivoId}>
              {ocupado ? 'Guardando…' : 'Guardar acción'}
            </button>
          </div>
        </>
      )}
    </form>
  )
}

function leerEstadoPiloto() {
  const defecto = {
    nodoId: NODOS_CANDIDATOS_PILOTO[0]?.id || 'NODO-A',
    interlocutor: '',
    fechaInicio: '',
    criteriosExito: '',
    hechos: {},
  }
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defecto
    const crudo = window.localStorage.getItem(CLAVE_BORRADOR_PILOTO_60)
    if (!crudo) return defecto
    const parsed = JSON.parse(crudo)
    if (!parsed || typeof parsed !== 'object') return defecto
    const nodoValido = NODOS_CANDIDATOS_PILOTO.some((n) => n.id === parsed.nodoId)
    return {
      nodoId: nodoValido ? parsed.nodoId : defecto.nodoId,
      interlocutor: typeof parsed.interlocutor === 'string' ? parsed.interlocutor : '',
      fechaInicio: typeof parsed.fechaInicio === 'string' ? parsed.fechaInicio : '',
      criteriosExito: typeof parsed.criteriosExito === 'string' ? parsed.criteriosExito : '',
      hechos: parsed.hechos && typeof parsed.hechos === 'object' && !Array.isArray(parsed.hechos) ? parsed.hechos : {},
    }
  } catch {
    return defecto
  }
}

function Piloto60Panel() {
  const [piloto, setPiloto] = useState(leerEstadoPiloto)
  const [estadoCopia, setEstadoCopia] = useState('idle') // 'idle' | 'copiado' | 'manual'

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(CLAVE_BORRADOR_PILOTO_60, JSON.stringify(piloto))
      }
    } catch {
      // Sin persistencia si el navegador restringe almacenamiento local
    }
  }, [piloto])

  const todosEntregables = useMemo(
    () => FASES_PILOTO_60_DIAS.flatMap((f) => f.entregables),
    [],
  )
  const totalEntregables = todosEntregables.length
  const completados = todosEntregables.filter((e) => piloto.hechos[e.id] === true).length
  const nodoActivo = NODOS_CANDIDATOS_PILOTO.find((n) => n.id === piloto.nodoId) || NODOS_CANDIDATOS_PILOTO[0]

  const actaTexto = useMemo(
    () =>
      generarActaArranquePiloto({
        nodoId: piloto.nodoId,
        interlocutor: piloto.interlocutor,
        fechaInicio: piloto.fechaInicio,
        criteriosExito: piloto.criteriosExito,
      }),
    [piloto.nodoId, piloto.interlocutor, piloto.fechaInicio, piloto.criteriosExito],
  )

  function alternarEntregable(id) {
    setPiloto((prev) => ({
      ...prev,
      hechos: { ...prev.hechos, [id]: !prev.hechos[id] },
    }))
  }

  function reiniciarAvance() {
    setPiloto((prev) => ({ ...prev, hechos: {} }))
  }

  async function copiarMinutaDia1() {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(actaTexto)
        setEstadoCopia('copiado')
        setTimeout(() => setEstadoCopia((s) => (s === 'copiado' ? 'idle' : s)), 3000)
        return
      }
    } catch {
      // Fallar de forma segura abriendo vista previa para copia manual
    }
    setEstadoCopia('manual')
  }

  return (
    <section
      className="tarjeta p-4 sm:p-5 space-y-4 border-oro/50"
      aria-label="Piloto de 60 días · Primer nodo"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-[220px]">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-oro">
            <Compass size={14} />
            <span>Propuesta YoDesarrollo para Amalaya</span>
          </div>
          <h3 className="font-titulo text-xl text-marfil">
            Piloto de 60 días · Primer nodo
          </h3>
          <p className="text-xs text-arena">
            Elige el primer nodo, define interlocutor y arranque, da seguimiento a las 3 fases y copia la minuta de decisión del Día 1.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs border border-linea rounded-full px-3 py-1 text-arena cifra">
            {completados}/{totalEntregables} hitos marcados
          </span>
          <button
            type="button"
            className="boton-primario !py-2 !px-3 text-xs inline-flex items-center gap-1.5"
            onClick={copiarMinutaDia1}
          >
            {estadoCopia === 'copiado' ? <Check size={13} /> : <Copy size={13} />}
            {estadoCopia === 'copiado' ? 'Minuta copiada' : 'Copiar minuta del Día 1'}
          </button>
        </div>
      </div>

      {estadoCopia === 'manual' && (
        <p role="status" className="text-xs text-oro">
          El portapapeles no está disponible en este contexto; copia el texto desde la vista previa de minuta abajo.
        </p>
      )}

      {/* Selector de candidato del piloto */}
      <div className="space-y-2">
        <div className="text-xs text-arena">Nodo candidato seleccionado</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {NODOS_CANDIDATOS_PILOTO.map((nodo) => {
            const activo = nodo.id === piloto.nodoId
            return (
              <button
                key={nodo.id}
                type="button"
                aria-pressed={activo}
                onClick={() => setPiloto((prev) => ({ ...prev, nodoId: nodo.id }))}
                className={`text-left rounded-xl border p-3 transition-colors space-y-1 ${
                  activo
                    ? 'bg-elevada border-oro text-marfil'
                    : 'bg-noche/50 border-linea text-arena hover:border-oro/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="cifra text-xs font-semibold text-oro">{nodo.id}</span>
                  <span className="text-[10px] border border-linea rounded-full px-2 py-0.5 text-terciario">
                    {nodo.zonaPac === 'zona_nucleo' ? 'Zona Núcleo' : 'PAC'}
                  </span>
                </div>
                <div className="text-xs font-medium text-marfil">{nodo.nombre}</div>
                <p className="text-[11px] text-terciario">{nodo.resumen}</p>
              </button>
            )
          })}
        </div>
        {nodoActivo && (
          <p className="text-[11px] text-terciario">
            Criterio de selección ({nodoActivo.id}): {nodoActivo.ventajaPiloto}
          </p>
        )}
      </div>

      {/* Datos de arranque del Día 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block space-y-1">
          <span className="text-xs text-arena">Interlocutor de Amalaya</span>
          <input
            type="text"
            className="campo !py-1.5 !px-2.5 text-xs"
            placeholder="Nombre o rol designado"
            value={piloto.interlocutor}
            onChange={(e) => setPiloto((prev) => ({ ...prev, interlocutor: e.target.value }))}
            aria-label="Interlocutor de Amalaya"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-arena inline-flex items-center gap-1">
            <Calendar size={12} /> Fecha de arranque
          </span>
          <input
            type="date"
            className="campo !py-1.5 !px-2.5 text-xs"
            value={piloto.fechaInicio}
            onChange={(e) => setPiloto((prev) => ({ ...prev, fechaInicio: e.target.value }))}
            aria-label="Fecha de arranque del piloto"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-arena">Criterios de éxito (opcional)</span>
          <input
            type="text"
            className="campo !py-1.5 !px-2.5 text-xs"
            placeholder="Ej. Carta de intención + modelo CAM cerrado"
            value={piloto.criteriosExito}
            onChange={(e) => setPiloto((prev) => ({ ...prev, criteriosExito: e.target.value }))}
            aria-label="Criterios de éxito del piloto"
          />
        </label>
      </div>

      {/* Checklist de 3 fases */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {FASES_PILOTO_60_DIAS.map((fase) => {
          const hechosFase = fase.entregables.filter((e) => piloto.hechos[e.id] === true).length
          const completa = hechosFase === fase.entregables.length
          return (
            <div
              key={fase.id}
              className={`bg-noche/60 border rounded-xl p-3 space-y-2 ${
                completa ? 'border-salvia/70' : 'border-linea'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="cifra text-xs font-semibold text-oro">{fase.ventana}</span>
                <span className={`cifra text-[11px] ${completa ? 'text-salvia' : 'text-terciario'}`}>
                  {hechosFase}/{fase.entregables.length}
                </span>
              </div>
              <div className="text-xs font-semibold text-marfil">{fase.titulo}</div>
              <p className="text-[11px] text-terciario">{fase.resumen}</p>
              <ul className="space-y-1.5 pt-1 border-t border-linea/60">
                {fase.entregables.map((item) => {
                  const marcado = piloto.hechos[item.id] === true
                  return (
                    <li key={item.id}>
                      <label className="flex items-start gap-2 cursor-pointer text-xs">
                        <input
                          type="checkbox"
                          className="mt-0.5 accent-[#8FA382]"
                          checked={marcado}
                          onChange={() => alternarEntregable(item.id)}
                        />
                        <span className={marcado ? 'text-terciario line-through' : 'text-arena'}>
                          {item.etiqueta}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-linea/60">
        <details className="flex-1 min-w-[220px]" open={estadoCopia === 'manual' ? true : undefined}>
          <summary className="cursor-pointer text-xs text-arena hover:text-marfil select-none">
            Vista previa de minuta del Día 1
          </summary>
          <pre className="mt-2 p-3 rounded-lg bg-noche/80 border border-linea text-[11px] text-arena whitespace-pre-wrap font-sans">
            {actaTexto}
          </pre>
        </details>
        {completados > 0 && (
          <button
            type="button"
            className="text-xs text-arena hover:text-marfil inline-flex items-center gap-1"
            onClick={reiniciarAvance}
          >
            <RotateCcw size={12} /> Reiniciar avances
          </button>
        )}
      </div>
    </section>
  )
}

function MatrizPilotoPanel() {
  const [desplegada, setDesplegada] = useState(false)
  const [estadoCsv, setEstadoCsv] = useState('')

  const matrizAtributos = Array.isArray(MATRIZ_ATRIBUTOS_LAMINA_14) ? MATRIZ_ATRIBUTOS_LAMINA_14 : []
  const kpisPiloto = Array.isArray(KPIS_PILOTO_60_DIAS) ? KPIS_PILOTO_60_DIAS : []

  const resumen = useMemo(() => {
    if (typeof resumirMatrizPiloto === 'function') {
      return resumirMatrizPiloto(matrizAtributos, kpisPiloto)
    }
    return {
      totalAtributos: matrizAtributos.length,
      totalKpis: kpisPiloto.length,
      totalFases: Array.isArray(FASES_PILOTO_60_DIAS) ? FASES_PILOTO_60_DIAS.length : 0,
      totalHitos: 0,
      horizonteDias: 60,
      categorias: [],
      vistasPortal: [],
      resumenTexto: '',
    }
  }, [matrizAtributos, kpisPiloto])

  function descargarMatrizCsv() {
    if (typeof exportarMatrizPilotoCsv !== 'function' || matrizAtributos.length === 0) return
    const csv = exportarMatrizPilotoCsv(matrizAtributos)
    try {
      if (
        typeof Blob !== 'undefined' &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function' &&
        typeof document !== 'undefined'
      ) {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const enlace = document.createElement('a')
        enlace.href = url
        enlace.download = 'amalaya-matriz-14-atributos-piloto60.csv'
        enlace.click()
        if (typeof URL.revokeObjectURL === 'function') {
          setTimeout(() => URL.revokeObjectURL(url), 1000)
        }
        setEstadoCsv(`CSV descargado (${matrizAtributos.length} atributos).`)
        return
      }
    } catch {
      // Fallback seguro si el entorno restringe descargas de archivo
    }
    setEstadoCsv('Descarga CSV disponible únicamente en navegador.')
  }

  return (
    <section
      className="tarjeta p-4 sm:p-5 space-y-3 border-linea"
      aria-label="Matriz de 14 atributos y Piloto 60 días"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 flex-1 min-w-[220px]">
          <div className="text-xs uppercase tracking-wider text-oro">
            Lámina 14 · Control semanal en junta
          </div>
          <h3 className="font-titulo text-xl text-marfil">
            Matriz de 14 atributos y Piloto 60 días
          </h3>
          <p className="text-xs text-arena">
            {resumen.resumenTexto || 'Cruce operativo de atributos del corredor, metas a 60 días y KPIs de seguimiento.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="boton-secundario !py-1.5 !px-3 text-xs inline-flex items-center gap-1.5"
            onClick={descargarMatrizCsv}
            disabled={matrizAtributos.length === 0}
            aria-label="Descargar matriz de 14 atributos en CSV"
          >
            <Download size={13} aria-hidden="true" />
            <span>Descargar CSV</span>
          </button>
          <button
            type="button"
            className="boton-primario !py-1.5 !px-3 text-xs inline-flex items-center gap-1.5"
            aria-expanded={desplegada}
            aria-controls="panel-matriz-piloto"
            onClick={() => setDesplegada((abierta) => !abierta)}
          >
            {desplegada ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
            <span>{desplegada ? 'Ocultar matriz y KPIs' : 'Ver matriz y KPIs'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="border border-linea rounded-full px-2.5 py-0.5 text-marfil cifra">
          {resumen.totalAtributos} atributos
        </span>
        <span className="border border-linea rounded-full px-2.5 py-0.5 text-marfil cifra">
          {resumen.totalKpis} KPIs piloto 60 días
        </span>
        {resumen.categorias.map((cat) => (
          <span
            key={cat.categoria}
            className="border border-linea bg-noche/50 rounded-full px-2.5 py-0.5 text-arena"
          >
            {cat.categoria}: <strong className="cifra text-marfil">{cat.cantidad}</strong>
          </span>
        ))}
      </div>

      {estadoCsv && (
        <p role="status" aria-live="polite" className="text-xs text-salvia">
          {estadoCsv}
        </p>
      )}

      {desplegada && (
        <div id="panel-matriz-piloto" className="space-y-5 pt-3 border-t border-linea/60">
          <div className="space-y-2">
            <h4 className="text-xs uppercase tracking-wider text-oro font-semibold">
              Matriz de 14 atributos del corredor y nodo piloto
            </h4>
            <div className="overflow-x-auto rounded-lg border border-linea">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-noche/70 text-oro">
                  <tr>
                    <th className="py-2 px-2.5 border-b border-linea whitespace-nowrap">#</th>
                    <th className="py-2 px-2.5 border-b border-linea whitespace-nowrap">Categoría</th>
                    <th className="py-2 px-2.5 border-b border-linea">Atributo</th>
                    <th className="py-2 px-2.5 border-b border-linea">Línea base</th>
                    <th className="py-2 px-2.5 border-b border-linea">Meta 60 días</th>
                    <th className="py-2 px-2.5 border-b border-linea">Métrica</th>
                    <th className="py-2 px-2.5 border-b border-linea whitespace-nowrap">Vista</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linea/50">
                  {matrizAtributos.map((item) => (
                    <tr key={item.id} className="align-top hover:bg-noche/60">
                      <td className="py-2 px-2.5 text-oro cifra whitespace-nowrap">{item.numero}</td>
                      <td className="py-2 px-2.5 text-arena whitespace-nowrap">{item.categoria}</td>
                      <td className="py-2 px-2.5 text-marfil font-medium">{item.atributo}</td>
                      <td className="py-2 px-2.5 text-terciario">{item.lineaBase}</td>
                      <td className="py-2 px-2.5 text-arena">{item.meta60d}</td>
                      <td className="py-2 px-2.5 text-arena">{item.metrica}</td>
                      <td className="py-2 px-2.5 text-marfil whitespace-nowrap">{item.vistaPortal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs uppercase tracking-wider text-oro font-semibold">
              KPIs del Piloto 60 días
            </h4>
            <div className="overflow-x-auto rounded-lg border border-linea">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-noche/70 text-oro">
                  <tr>
                    <th className="py-2 px-2.5 border-b border-linea whitespace-nowrap">ID</th>
                    <th className="py-2 px-2.5 border-b border-linea">Indicador</th>
                    <th className="py-2 px-2.5 border-b border-linea">Línea base</th>
                    <th className="py-2 px-2.5 border-b border-linea">Meta 60 días</th>
                    <th className="py-2 px-2.5 border-b border-linea whitespace-nowrap">Frecuencia</th>
                    <th className="py-2 px-2.5 border-b border-linea">Responsable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linea/50">
                  {kpisPiloto.map((kpi) => (
                    <tr key={kpi.id} className="align-top hover:bg-noche/60">
                      <td className="py-2 px-2.5 text-oro cifra whitespace-nowrap">{kpi.id}</td>
                      <td className="py-2 px-2.5 text-marfil font-medium">{kpi.indicador}</td>
                      <td className="py-2 px-2.5 text-terciario">{kpi.lineaBase}</td>
                      <td className="py-2 px-2.5 text-arena">{kpi.meta60d}</td>
                      <td className="py-2 px-2.5 text-marfil whitespace-nowrap">{kpi.frecuencia}</td>
                      <td className="py-2 px-2.5 text-arena">{kpi.responsable}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
