import { useState, useMemo, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Search, X, Map, Route, ListChecks, FileText, ArrowRight, Home } from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { usarDialogo } from '../usarDialogo.js'
import { buscarAutorizado } from '../ux-p1.js'
import { nombreTipo } from '../tipos.js'
import { nombreEstado } from '../avance.js'

export default function BuscadorGlobal({
  abierto,
  onCerrar,
  secciones = [],
  onIrEspacio,
  onIrRuta,
  onIrPlan,
  onIrResumen,
  onIrSeccion,
}) {
  const { datos, sesion } = usarDatos()
  const [query, setQuery] = useState('')
  const ref = usarDialogo(abierto, onCerrar)

  useEffect(() => {
    if (!abierto) setQuery('')
  }, [abierto])

  const resultados = useMemo(() => buscarAutorizado(datos, query, { sesion }), [datos, query, sesion])
  const tieneMapa = secciones.some((s) => s.id === 'mapa')
  const tienePlan = secciones.some((s) => s.id === 'plan')
  const tieneResumen = secciones.some((s) => s.id === 'resumen')

  if (!abierto) return null

  const irEspacio = (id) => {
    if (!id) return
    onIrEspacio?.(id)
    onCerrar?.()
  }
  const irRuta = (id) => {
    onIrRuta?.(id)
    onCerrar?.()
  }
  const irPlan = (tarea) => {
    if (tienePlan && onIrPlan) {
      onIrPlan(tarea)
    } else if (tarea?.espacio_id && tieneMapa) {
      onIrEspacio?.(tarea.espacio_id)
    } else if (tieneResumen) {
      onIrResumen?.()
    }
    onCerrar?.()
  }
  const irDocumento = (doc) => {
    if (doc?.espacio_id && tieneMapa) {
      onIrEspacio?.(doc.espacio_id)
    } else if (tieneResumen) {
      onIrResumen?.()
    } else if (tieneMapa) {
      onIrSeccion?.('mapa')
    }
    onCerrar?.()
  }

  return createPortal(
    <div className="fixed inset-0 z-[80] bg-noche/75 flex items-start justify-center p-4 pt-16 sm:pt-20" onClick={onCerrar}>
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Buscador global del tablero"
        className="tarjeta bg-elevada w-full max-w-2xl max-h-[80dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-linea">
          <Search size={17} className="text-oro shrink-0" />
          <input
            type="search"
            className="bg-transparent text-marfil placeholder:text-terciario text-sm flex-1 outline-none"
            placeholder="Buscar espacios, rutas, tareas o documentos…"
            aria-label="Buscar en el tablero"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            data-foco-inicial
          />
          {query && (
            <button type="button" className="text-xs text-arena hover:text-marfil px-2 py-1" onClick={() => setQuery('')}>
              Limpiar
            </button>
          )}
          <button type="button" className="text-arena hover:text-marfil p-1.5 rounded-lg" onClick={onCerrar} aria-label="Cerrar buscador">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-4">
          {!query.trim() ? (
            <div className="space-y-3">
              <p className="text-xs text-terciario">
                Escribe un nombre, tipo, responsable o identificador. Sólo busca en datos autorizados para tu sesión.
              </p>
              <div className="flex flex-wrap gap-2">
                {tieneResumen && (
                  <button
                    type="button"
                    className="boton-secundario !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5"
                    onClick={() => { onIrResumen?.(); onCerrar?.() }}
                  >
                    <Home size={13} /> Resumen
                  </button>
                )}
                {tieneMapa && (
                  <button
                    type="button"
                    className="boton-secundario !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5"
                    onClick={() => { onIrSeccion?.('mapa'); onCerrar?.() }}
                  >
                    <Map size={13} /> Mapa 3D
                  </button>
                )}
                {tienePlan && (
                  <button
                    type="button"
                    className="boton-secundario !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5"
                    onClick={() => { onIrPlan?.(); onCerrar?.() }}
                  >
                    <ListChecks size={13} /> Plan de acción
                  </button>
                )}
              </div>
            </div>
          ) : resultados.total === 0 ? (
            <p className="text-sm text-arena py-6 text-center">
              Sin coincidencias para «{query.trim()}» en tus pestañas autorizadas.
            </p>
          ) : (
            <>
              {resultados.espacios.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wide text-oro flex items-center gap-1.5">
                    <Map size={12} /> Espacios ({resultados.espacios.length})
                  </div>
                  <ul className="space-y-1">
                    {resultados.espacios.slice(0, 8).map((e) => (
                      <li key={e.id}>
                        <button
                          type="button"
                          className="w-full text-left rounded-xl border border-linea hover:border-oro bg-noche/40 px-3 py-2 flex items-center justify-between gap-2"
                          onClick={() => irEspacio(e.id)}
                        >
                          <div className="min-w-0">
                            <div className="text-sm text-marfil truncate">{e.nombre || e.id}</div>
                            <div className="text-[11px] text-terciario truncate">
                              {nombreTipo(e.tipo)} · {nombreEstado(e.estado_desarrollo)}
                              {e.responsable ? ` · ${e.responsable}` : ''}
                            </div>
                          </div>
                          <ArrowRight size={14} className="text-oro shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {resultados.rutas.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wide text-oro flex items-center gap-1.5">
                    <Route size={12} /> Rutas ({resultados.rutas.length})
                  </div>
                  <ul className="space-y-1">
                    {resultados.rutas.slice(0, 8).map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          className="w-full text-left rounded-xl border border-linea hover:border-oro bg-noche/40 px-3 py-2 flex items-center justify-between gap-2"
                          onClick={() => irRuta(r.id)}
                        >
                          <div className="min-w-0">
                            <div className="text-sm text-marfil truncate">{r.nombre || r.id}</div>
                            <div className="text-[11px] text-terciario truncate">Abrir rutas en el mapa</div>
                          </div>
                          <ArrowRight size={14} className="text-oro shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {resultados.tareas.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wide text-oro flex items-center gap-1.5">
                    <ListChecks size={12} /> Tareas ({resultados.tareas.length})
                  </div>
                  <ul className="space-y-1">
                    {resultados.tareas.slice(0, 8).map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          className="w-full text-left rounded-xl border border-linea hover:border-oro bg-noche/40 px-3 py-2 flex items-center justify-between gap-2"
                          onClick={() => irPlan(t)}
                        >
                          <div className="min-w-0">
                            <div className="text-sm text-marfil truncate">{t.texto || t.id}</div>
                            <div className="text-[11px] text-terciario truncate">
                              {t.responsable || 'Sin responsable'}{t.fecha ? ` · ${t.fecha}` : ''}
                            </div>
                          </div>
                          <ArrowRight size={14} className="text-oro shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {resultados.documentos.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wide text-oro flex items-center gap-1.5">
                    <FileText size={12} /> Documentos y archivos ({resultados.documentos.length})
                  </div>
                  <ul className="space-y-1">
                    {resultados.documentos.slice(0, 8).map((d) => (
                      <li key={d.id}>
                        <button
                          type="button"
                          className="w-full text-left rounded-xl border border-linea hover:border-oro bg-noche/40 px-3 py-2 flex items-center justify-between gap-2"
                          onClick={() => irDocumento(d)}
                        >
                          <div className="min-w-0">
                            <div className="text-sm text-marfil truncate">{d.nombre || d.id}</div>
                            <div className="text-[11px] text-terciario truncate">
                              {d.tipo || 'archivo'}{d.espacio_id ? ` · espacio ${d.espacio_id}` : ''}
                            </div>
                          </div>
                          <ArrowRight size={14} className="text-oro shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>,
    document.body,
  )
}
