import { useEffect, useMemo, useState } from 'react'
import { Map as MapIcon, ListChecks, History, Target, Search, ArrowRight, CircleAlert, CheckCircle2, Building2, ShieldCheck } from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { construirResumenProyecto } from '../ux-p1.js'
import * as configMod from '../config.js'
import * as unidadesPac from '../unidades-pac.js'
import * as modeloInstitucional from '../modelo-institucional.js'
import { semaforo } from '../moac.js'
import { fechaHora } from '../formato.js'
import { nombreTipo } from '../tipos.js'
import { nombreEstado } from '../avance.js'

function fmtMdpRes(n) {
  return `$${(Number(n || 0) / 1e6).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M`
}

function PulsoInstitucionalResumen() {
  const ctx = typeof usarDatos === 'function' ? usarDatos() : null
  const datos = ctx?.datos
  const calcFn = modeloInstitucional?.calcularModeloInstitucional
  const modelo = useMemo(() => {
    if (typeof calcFn !== 'function' || !datos) return null
    return calcFn(datos, { alcance: 'zona_nucleo', usarDeudaVerdeEdge: true })
  }, [calcFn, datos])

  return (
    <section
      aria-label="Pulso institucional Amalaya"
      className="tarjeta p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-oro/15 border border-oro/40 px-2 py-0.5 text-[10px] font-medium text-oro">
            Master Plan Zona Núcleo
          </span>
          <h2 className="mt-1 text-base font-semibold text-marfil">
            Pulso institucional de Amalaya · Tierra Sonora
          </h2>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-arena">
          <span className="rounded-lg bg-noche/60 border border-linea px-2.5 py-1">
            <strong className="cifra text-marfil">33</strong> cuadras · <strong className="cifra text-marfil">139</strong> inmuebles
          </span>
          <span className="rounded-lg bg-noche/60 border border-linea px-2.5 py-1">
            <strong className="cifra text-marfil">37</strong> fuentes en Observatorio
          </span>
        </div>
      </div>

      {modelo ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl bg-noche/60 border border-linea p-2.5">
            <div className="text-[10px] uppercase text-terciario">CapEx Zona Núcleo</div>
            <div className="cifra mt-0.5 text-base font-semibold text-marfil">{fmtMdpRes(modelo.capexTotal)}</div>
            <div className="text-[10px] text-arena">{modelo.activos?.length || 5} activos en fideicomiso</div>
          </div>
          <div className="rounded-xl bg-noche/60 border border-linea p-2.5">
            <div className="text-[10px] uppercase text-terciario">NOI &amp; Yield on Cost</div>
            <div className="cifra mt-0.5 text-base font-semibold text-salvia">
              {fmtMdpRes(modelo.noiEstabilizado)} ({Number(modelo.yocPct || 0).toFixed(2)}%)
            </div>
            <div className="text-[10px] text-arena">{Number(modelo.pctDefensivo || 0).toFixed(0)}% flujo defensivo</div>
          </div>
          <div className="rounded-xl bg-noche/60 border border-linea p-2.5">
            <div className="text-[10px] uppercase text-terciario">Deuda EDGE &amp; DSCR</div>
            <div className="cifra mt-0.5 text-base font-semibold text-marfil">
              {Number(modelo.dscrEstabilizado || 0).toFixed(2)}x DSCR
            </div>
            <div className="text-[10px] text-arena">70/30 · {Number(modelo.tasaDeudaPct || 9.5).toFixed(1)}% verde</div>
          </div>
          <div className="rounded-xl bg-noche/60 border border-linea p-2.5">
            <div className="text-[10px] uppercase text-terciario">TIR 6 años &amp; MOIC</div>
            <div className="cifra mt-0.5 text-base font-semibold text-oro">
              {Number(modelo.tirApalancadaPct || 0).toFixed(1)}% · {Number(modelo.moic || 0).toFixed(2)}x
            </div>
            <div className="text-[10px] text-arena">Cap Rate salida {Number(modelo.parametros?.capRateSalidaPct || 9).toFixed(1)}%</div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-arena">
          5 recintos integrados con corrida 70/30 EDGE, doble flujo Defensivo/Dinámico, cascada LP/GP y piloto urbano CAM 200 m.
        </p>
      )}
    </section>
  )
}

function calcularUniversoLocalFallback(padron) {
  const cuadras = Array.isArray(padron?.cuadras) ? padron.cuadras : []
  const unidades = Array.isArray(padron?.unidades) ? padron.unidades : []
  const orden = [
    { id: 'comercio', etiqueta: 'Comercio' },
    { id: 'servicios', etiqueta: 'Servicios' },
    { id: 'alimentos', etiqueta: 'Alimentos' },
    { id: 'cultura_institucion', etiqueta: 'Cultura/Inst.' },
    { id: 'salud', etiqueta: 'Salud' },
    { id: 'financiero', etiqueta: 'Financiero' },
    { id: 'educacion', etiqueta: 'Educación' },
    { id: 'hotel', etiqueta: 'Hoteles' },
  ]
  const cuadrasZonaNucleo = cuadras.filter((c) => c?.zona === 'zona_nucleo').length
  let unidadesZonaNucleo = 0
  let unidadesEntornoPac = 0
  let conVista360Total = 0
  let conNumeroExterior = 0
  let totalNumerosLocales = 0
  let unidadesConNegocioActivo = 0
  let totalNegociosCensados = 0
  let sinNegocioNucleo = 0
  let sinNegocioEntorno = 0
  const cats = {}
  for (const u of unidades) {
    const esNuc = u?.zona === 'zona_nucleo'
    if (esNuc) unidadesZonaNucleo++
    else unidadesEntornoPac++
    if (u?.pano_id || u?.street_view) conVista360Total++
    if (u?.numero_exterior) conNumeroExterior++
    if (Array.isArray(u?.numeros_locales)) totalNumerosLocales += u.numeros_locales.length
    const negs = Array.isArray(u?.negocios) ? u.negocios : []
    if (negs.length > 0) {
      unidadesConNegocioActivo++
      for (const n of negs) {
        totalNegociosCensados++
        const c = n?.categoria || 'servicios'
        cats[c] = (cats[c] || 0) + 1
      }
    } else if (esNuc) sinNegocioNucleo++
    else sinNegocioEntorno++
  }
  return {
    totalCuadras: cuadras.length,
    cuadrasZonaNucleo,
    cuadrasEntornoPac: Math.max(0, cuadras.length - cuadrasZonaNucleo),
    totalUnidades: unidades.length,
    unidadesZonaNucleo,
    unidadesEntornoPac,
    conVista360Total,
    conNumeroExterior,
    totalNumerosLocales,
    unidadesConNegocioActivo,
    totalNegociosCensados,
    unidadesSinNegocioVivLote: sinNegocioNucleo + sinNegocioEntorno,
    sinNegocioNucleo,
    sinNegocioEntorno,
    rubros: orden.map((r) => ({
      ...r,
      total: cats[r.id] || 0,
      porcentaje: totalNegociosCensados > 0 ? Math.round(((cats[r.id] || 0) / totalNegociosCensados) * 1000) / 10 : 0,
    })),
  }
}

function UniversoFinitoResumen({ secciones = [], onNavegar }) {
  const [padron, setPadron] = useState(null)
  const [sinFetchOError, setSinFetchOError] = useState(false)

  useEffect(() => {
    let cancelado = false
    const cargarFn = unidadesPac?.cargarUnidadesPac
    const baseUrl = configMod?.BASE || './'
    if (typeof cargarFn !== 'function' || typeof fetch !== 'function') {
      setSinFetchOError(true)
      return undefined
    }
    cargarFn(baseUrl)
      .then((json) => {
        if (!cancelado && json && Array.isArray(json.unidades)) {
          setPadron(json)
        } else if (!cancelado) {
          setSinFetchOError(true)
        }
      })
      .catch(() => {
        if (!cancelado) setSinFetchOError(true)
      })
    return () => { cancelado = true }
  }, [])

  const stats = useMemo(() => {
    if (!padron) return null
    return typeof unidadesPac?.resumirUniversoPac === 'function'
      ? unidadesPac.resumirUniversoPac(padron)
      : calcularUniversoLocalFallback(padron)
  }, [padron])

  const puedeMapa = secciones.some((s) => s.id === 'mapa')
  const puedePredios = secciones.some((s) => s.id === 'predios')
  const maxRubro = stats ? Math.max(1, ...stats.rubros.map((r) => r.total)) : 1

  return (
    <section
      aria-label="Universo Finito del PAC (36.6 ha)"
      className="tarjeta p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-salvia/15 border border-salvia/40 px-2.5 py-0.5 text-[10px] font-medium text-salvia">
            <Building2 size={11} /> Universo Finito del PAC (36.6 ha)
          </span>
          <h3 className="mt-1.5 text-base font-semibold text-marfil">
            Censo territorial completo por manzana, domicilio y giro
          </h3>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-oro/15 border border-oro/40 px-3 py-1 text-[11px] font-medium text-oro">
          Regla 1 clave catastral ≈ 1 decisor responsable · Gabinete por domicilio (correo oficial + minutas grabadas)
        </span>
      </div>

      {stats ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-noche/60 border border-linea p-3 space-y-1">
              <div className="text-[10px] uppercase tracking-wide text-terciario">Manzanas del polígono</div>
              <div className="cifra text-xl font-semibold text-marfil">{stats.totalCuadras} manzanas</div>
              <div className="text-[11px] text-arena">
                <strong className="cifra text-marfil">{stats.cuadrasZonaNucleo}</strong> Zona Núcleo +{' '}
                <strong className="cifra text-marfil">{stats.cuadrasEntornoPac}</strong> Entorno PAC
              </div>
            </div>

            <div className="rounded-xl bg-noche/60 border border-linea p-3 space-y-1">
              <div className="text-[10px] uppercase tracking-wide text-terciario">Inmuebles / propiedades</div>
              <div className="cifra text-xl font-semibold text-marfil">{stats.totalUnidades} inmuebles / propiedades</div>
              <div className="text-[11px] text-arena leading-snug">
                <strong className="cifra text-marfil">{stats.unidadesZonaNucleo}</strong> Zona Núcleo +{' '}
                <strong className="cifra text-marfil">{stats.unidadesEntornoPac}</strong> Entorno PAC ·{' '}
                <strong className="cifra text-salvia">{stats.conVista360Total}/{stats.totalUnidades}</strong> vista 360° ·{' '}
                <strong className="cifra text-marfil">{stats.conNumeroExterior}</strong> con domicilio numerado y{' '}
                <strong className="cifra text-marfil">{stats.totalNumerosLocales}</strong> números locales
              </div>
            </div>

            <div className="rounded-xl bg-noche/60 border border-linea p-3 space-y-1">
              <div className="text-[10px] uppercase tracking-wide text-terciario">Actividad económica censada</div>
              <div className="cifra text-base font-semibold text-oro leading-snug">
                {stats.unidadesConNegocioActivo} inmuebles comerciales · {stats.totalNegociosCensados} negocios censados
              </div>
              <div className="text-[11px] text-arena">
                8 rubros clasificados (DENUE + foto de fachada)
              </div>
            </div>

            <div className="rounded-xl bg-noche/60 border border-linea p-3 space-y-1">
              <div className="text-[10px] uppercase tracking-wide text-terciario">Vivienda, uso privado y lotes</div>
              <div className="cifra text-base font-semibold text-marfil leading-snug">
                {stats.unidadesSinNegocioVivLote} inmuebles vivienda / uso privado / lotes
              </div>
              <div className="text-[11px] text-arena">
                <strong className="cifra text-marfil">{stats.sinNegocioNucleo}</strong> en Zona Núcleo +{' '}
                <strong className="cifra text-marfil">{stats.sinNegocioEntorno}</strong> en Entorno PAC
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-noche/50 border border-linea p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-arena">
              <span className="uppercase tracking-wide text-terciario">Distribución de {stats.totalNegociosCensados} negocios por rubro</span>
              <span className="cifra text-marfil">{stats.rubros.length} rubros</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {stats.rubros.map((r) => (
                <div key={r.id} className="rounded-lg border border-linea/80 bg-elevada/50 px-2.5 py-2 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-arena truncate">{r.etiqueta}</span>
                    <strong className="cifra text-marfil">{r.total}</strong>
                  </div>
                  <div className="h-1.5 rounded-full bg-noche overflow-hidden">
                    <div
                      className="h-full rounded-full bg-oro"
                      style={{ width: `${Math.max(4, Math.round((r.total / maxRubro) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className="text-xs text-arena">
          {sinFetchOError
            ? 'Padrón territorial del PAC (36.6 ha): 80 manzanas, 497 inmuebles y censo comercial disponible en navegación activa.'
            : 'Cargando universo finito del PAC (36.6 ha)…'}
        </p>
      )}

      {(puedeMapa || puedePredios) && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {puedeMapa && (
            <button
              type="button"
              className="boton-primario !px-3.5 !py-2 text-xs inline-flex items-center gap-1.5"
              onClick={() => onNavegar?.('mapa')}
            >
              <MapIcon size={14} /> Explorar gabinete en Mapa 3D
            </button>
          )}
          {puedePredios && (
            <button
              type="button"
              className="boton-secundario !px-3.5 !py-2 text-xs inline-flex items-center gap-1.5"
              onClick={() => onNavegar?.('predios')}
            >
              <ShieldCheck size={14} /> Padrón de predios y avalúos
            </button>
          )}
        </div>
      )}
    </section>
  )
}

const BADGE_SEMAFORO = {
  rojo: { texto: 'Vencida', clase: 'border-ladrillo text-ladrillo' },
  ambar: { texto: 'Esta semana', clase: 'border-oro text-oro' },
  verde: { texto: 'A tiempo', clase: 'border-salvia text-salvia' },
  'sin-fecha': { texto: 'Sin fecha', clase: 'border-linea text-terciario' },
  hecho: { texto: 'Hecha', clase: 'border-salvia text-salvia' },
}

export default function ResumenProyecto({ secciones = [], onNavegar, onAbrirEspacio, onAbrirBuscador }) {
  const { sesion, datos } = usarDatos()
  const resumen = useMemo(() => construirResumenProyecto(datos, sesion), [datos, sesion])

  const puedeMapa = secciones.some((s) => s.id === 'mapa')
  const puedePlan = secciones.some((s) => s.id === 'plan')
  const nombreProyecto = useMemo(() => {
    const fila = (datos?.Config || []).find((c) => String(c.clave) === 'nombre_proyecto')
    return String(fila?.valor || 'Amalaya').trim()
  }, [datos?.Config])

  const espaciosPorId = useMemo(
    () => new Map((datos?.Espacios || []).map((e) => [String(e.id), e])),
    [datos?.Espacios],
  )

  const irASeccion = (id) => {
    if (secciones.some((s) => s.id === id)) onNavegar?.(id)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6" data-ux="resumen-proyecto">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11px] uppercase tracking-[0.16em] text-oro font-semibold">Resumen operativo</span>
          <h2 className="font-cartel font-normal uppercase tracking-wide text-2xl mt-1">{nombreProyecto}</h2>
          <p className="text-terciario text-sm mt-1">
            {sesion?.nombre ? `Sesión de ${sesion.nombre}. ` : ''}
            Vista calculada únicamente con las pestañas autorizadas para tu rol.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onAbrirBuscador && (
            <button type="button" className="boton-secundario !px-3.5 !py-2 text-xs inline-flex items-center gap-1.5" onClick={onAbrirBuscador}>
              <Search size={14} /> Buscar
            </button>
          )}
          {puedeMapa && (
            <button type="button" className="boton-primario !px-4 !py-2 text-xs inline-flex items-center gap-1.5" onClick={() => irASeccion('mapa')}>
              <MapIcon size={14} /> Abrir mapa 3D
            </button>
          )}
        </div>
      </header>

      {/* Tarjetas de conteo: solo de pestañas presentes en `datos` */}
      {resumen.tarjetas.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Indicadores del proyecto">
          {resumen.tarjetas.map((card) => {
            const navegable = card.seccion && card.seccion !== 'resumen' && secciones.some((s) => s.id === card.seccion)
            return (
              <div key={card.id} className="tarjeta p-4 flex flex-col justify-between gap-2">
                <div className="text-xs uppercase tracking-wide text-terciario">{card.titulo}</div>
                <div className="cifra text-3xl text-marfil">{card.valor}</div>
                <div className="flex items-center justify-between gap-2 text-xs text-arena">
                  <span>{card.detalle}</span>
                  {navegable && (
                    <button
                      type="button"
                      className="text-oro hover:underline inline-flex items-center gap-1 shrink-0"
                      onClick={() => irASeccion(card.seccion)}
                    >
                      Abrir <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </section>
      )}

      <PulsoInstitucionalResumen />

      <UniversoFinitoResumen secciones={secciones} onNavegar={irASeccion} />

      {/* Tus pendientes (solo si existe pestaña Tareas) */}
      {resumen.disponible.tareas && (
        <section className="tarjeta p-4 sm:p-5 space-y-3" aria-label="Tu pendiente principal">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <ListChecks size={16} className="text-oro" />
              <h3 className="font-titulo text-lg text-marfil">
                {sesion?.nombre ? 'Tu pendiente principal' : 'Pendientes próximos'}
              </h3>
            </div>
            {puedePlan && (
              <button type="button" className="text-xs text-oro hover:underline inline-flex items-center gap-1" onClick={() => irASeccion('plan')}>
                Ir al plan de acción <ArrowRight size={12} />
              </button>
            )}
          </div>

          {resumen.miPendientePrincipal ? (() => {
            const p = resumen.miPendientePrincipal
            const sem = semaforo(p)
            const badge = BADGE_SEMAFORO[sem] || BADGE_SEMAFORO['sin-fecha']
            const espacio = p.espacio_id ? espaciosPorId.get(String(p.espacio_id)) : null
            return (
              <div className="rounded-xl border border-oro/40 bg-noche/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[11px] border rounded-full px-2 py-0.5 ${badge.clase}`}>{badge.texto}</span>
                    {p.fecha && <span className="text-xs text-terciario cifra">{p.fecha}</span>}
                    {espacio && <span className="text-xs text-arena">· {espacio.nombre}</span>}
                  </div>
                  <p className="text-sm text-marfil">{p.texto}</p>
                </div>
                <div className="flex items-center gap-2">
                  {espacio && puedeMapa && onAbrirEspacio && (
                    <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={() => onAbrirEspacio(espacio.id)}>
                      Ver espacio
                    </button>
                  )}
                  {puedePlan && (
                    <button type="button" className="boton-primario !px-3 !py-1.5 text-xs" onClick={() => irASeccion('plan')}>
                      Atender
                    </button>
                  )}
                </div>
              </div>
            )
          })() : (
            <p className="text-sm text-arena flex items-center gap-2">
              <CheckCircle2 size={15} className="text-salvia shrink-0" />
              {sesion?.nombre ? 'No tienes tareas pendientes asignadas a tu nombre.' : 'Sin pendientes personales identificados.'}
            </p>
          )}

          {Array.isArray(resumen.misPendientes) && resumen.misPendientes.length > 1 && (
            <ul className="space-y-1.5 pt-1 border-t border-linea/60">
              {resumen.misPendientes.slice(1, 5).map((t) => (
                <li key={t.id} className="text-xs text-arena flex items-center justify-between gap-2">
                  <span className="truncate">{t.texto}</span>
                  <span className="text-terciario cifra shrink-0">{t.fecha || 'sin fecha'}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Próximos hitos (Metas / Objetivos si existen) */}
        {resumen.hitos !== null && (
          <section className="tarjeta p-4 sm:p-5 space-y-3" aria-label="Próximos hitos">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target size={16} className="text-oro" />
                <h3 className="font-titulo text-lg text-marfil">Próximos hitos y metas</h3>
              </div>
              {puedePlan && (
                <button type="button" className="text-xs text-oro hover:underline inline-flex items-center gap-1" onClick={() => irASeccion('plan')}>
                  Ver plan <ArrowRight size={12} />
                </button>
              )}
            </div>
            {resumen.hitos.length === 0 ? (
              <p className="text-sm text-terciario">No hay metas ni objetivos activos registrados.</p>
            ) : (
              <ul className="space-y-2">
                {resumen.hitos.map((h) => (
                  <li key={`${h.tipo}-${h.id}`} className="rounded-lg border border-linea bg-noche/40 px-3 py-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase tracking-wider text-oro">{h.tipo}</span>
                      <div className="text-sm text-marfil">{h.texto}</div>
                      {h.responsable && <div className="text-[11px] text-terciario">{h.responsable}</div>}
                    </div>
                    <span className="text-xs text-terciario cifra shrink-0">{h.fecha || 'Sin fecha'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Actividad reciente (Historial si existe) */}
        {resumen.cambiosRecientes !== null && (
          <section className="tarjeta p-4 sm:p-5 space-y-3" aria-label="Actividad reciente">
            <div className="flex items-center gap-2">
              <History size={16} className="text-oro" />
              <h3 className="font-titulo text-lg text-marfil">Actividad reciente</h3>
            </div>
            {resumen.cambiosRecientes.length === 0 ? (
              <p className="text-sm text-terciario">Sin cambios registrados en el historial.</p>
            ) : (
              <ul className="space-y-2">
                {resumen.cambiosRecientes.map((h, i) => (
                  <li key={`${h.fecha}-${i}`} className="text-xs border-b border-linea/50 pb-2 last:border-0 last:pb-0 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-arena">
                        <strong className="text-marfil font-medium">{h.usuario || 'Equipo'}</strong> · {h.tab} · {h.campo}
                      </div>
                      <div className="text-terciario truncate">
                        {h.llave ? `${h.llave}: ` : ''}{h.antes ? `${h.antes} → ` : ''}{h.despues || '—'}
                      </div>
                    </div>
                    <span className="text-[11px] text-terciario shrink-0">{h.fecha ? fechaHora(h.fecha) : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      {/* Acceso rápido a espacios */}
      {resumen.disponible.espacios && (datos?.Espacios || []).length > 0 && puedeMapa && onAbrirEspacio && (
        <section className="tarjeta p-4 sm:p-5 space-y-3" aria-label="Espacios del proyecto">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-titulo text-lg text-marfil">Acceso rápido a espacios</h3>
            <span className="text-xs text-terciario cifra">{datos.Espacios.length} en total</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {datos.Espacios.slice(0, 6).map((e) => (
              <button
                key={e.id}
                type="button"
                className="text-left rounded-xl border border-linea bg-noche/40 hover:border-oro p-3 transition-colors"
                onClick={() => onAbrirEspacio(e.id)}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-terciario">
                  <span>{nombreTipo(e.tipo)}</span>
                  <span className="capitalize">{nombreEstado(e.estado_desarrollo)}</span>
                </div>
                <div className="text-sm text-marfil font-medium truncate mt-0.5">{e.nombre}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {!resumen.disponible.tareas && !resumen.disponible.historial && (
        <p className="text-xs text-terciario flex items-center gap-1.5">
          <CircleAlert size={13} /> Algunas tarjetas operativas no aplican a esta sesión y se omitieron.
        </p>
      )}
    </div>
  )
}
