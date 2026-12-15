import { useState, useMemo, useEffect } from 'react'
import { Printer, Snowflake, Eye, X, FileText, Download } from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { BASE } from '../config.js'
import {
  VERSION_PORTAL_UI,
  construirManifiestoVisualReporte,
  generarLaminaHtmlReporte,
  sanearErrorTecnico,
  clasificarCodigoError,
  registrarEventoTecnico,
} from '../ux-reporte-calidad.js'
import { moneda, metros2, fechaHora } from '../formato.js'
import { resumenGlobal, mapaConfig, normalizarId, m2Construidos, lineasVigentes, configNum } from '../calc.js'
import { leerRecintos, consolidarRecintos } from '../recintos.js'
import { leerPuntos } from './Rutas.jsx'
import { puedeCongelarRol } from '../roles.js'
import { nombreTipo } from '../tipos.js'
import ImagenDrive from './ImagenDrive.jsx'
import { confianzaEspacio, nombreNivel } from '../confianza.js'
import AvisoIncompleto, { ListaErrores } from './AvisoIncompleto.jsx'
import LineaAmalaya from './LineaAmalaya.jsx'
import { nombreEstado } from '../avance.js'
import AvisoSupuestos from './AvisoSupuestos.jsx'
import {
  RESUMEN_PLUSVALIA_PAC,
  CORREDORES_SUELO_PAC,
  INDICADORES_MACRO_HOJA3,
  formatoValorM2,
} from '../impacto-suelo.js'
import * as puenteCapas from '../puente-capas-cam.js'
import * as modeloInstitucional from '../modelo-institucional.js'
import * as foroFicha from '../foro-ficha.js'

const BASE_REPORTE = BASE || '/amalaya-board/'

function fmtRepMdp(n) {
  return `$${(Number(n || 0) / 1e6).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M`
}

function fmtRepPesos(n) {
  return `$${Math.round(Number(n || 0)).toLocaleString('es-MX')}`
}

function SeccionInstitucionalReporte({ datos }) {
  const [alcance, setAlcance] = useState('zona_nucleo')
  const [usarDeudaVerdeEdge, setUsarDeudaVerdeEdge] = useState(true)
  const [preventaLoftsN3, setPreventaLoftsN3] = useState(false)
  const [capRateSalidaPct, setCapRateSalidaPct] = useState(9.0)

  const calcFn = modeloInstitucional?.calcularModeloInstitucional
  const simularAccFn = modeloInstitucional?.simularAportacionAcciones
  const activosVisuales = Array.isArray(foroFicha?.ACTIVOS_VISUALES_FORO)
    ? foroFicha.ACTIVOS_VISUALES_FORO
    : []

  const modelo = useMemo(() => {
    if (typeof calcFn !== 'function' || !datos) return null
    return calcFn(datos, {
      alcance,
      usarDeudaVerdeEdge,
      preventaLoftsN3,
      capRateSalidaPct,
    })
  }, [calcFn, datos, alcance, usarDeudaVerdeEdge, preventaLoftsN3, capRateSalidaPct])

  const simAcciones = useMemo(() => {
    if (!modelo || typeof simularAccFn !== 'function') return null
    return simularAccFn(modelo, [1000000, 5000000, 10000000])
  }, [simularAccFn, modelo])

  if (!modelo && activosVisuales.length === 0) return null

  return (
    <section id="r-institucional" className="mt-10 imp-seccion tarjeta p-5 sm:p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full bg-oro/15 border border-oro/40 px-2.5 py-0.5 text-[11px] font-medium text-oro">
            Tesis institucional · Puebla Arquitectos &amp; Yodesarrollo
          </span>
          <h2 className="mt-1.5 font-titulo text-2xl text-marfil">
            Tesis institucional, Foro Amalaya y cascada LP/GP
          </h2>
          <p className="text-xs text-arena mt-1">
            Integración arquitectónica y financiera de Zona Núcleo: modelo 70/30 bancable, doble flujo Defensivo/Dinámico, retorno Año 6 y cascada fiduciaria de 4 tramos.
          </p>
        </div>

        {modelo && (
          <div className="flex flex-wrap gap-1.5 no-imprimir">
            {[
              ['zona_nucleo', 'Zona Núcleo (5)'],
              ['fase_1', 'Fase 1 Ancla (3)'],
              ['foro_solo', 'Solo Foro (E-001)'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setAlcance(id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors duration-micro ease-casa ${
                  alcance === id
                    ? 'bg-oro text-noche border-oro font-semibold'
                    : 'bg-noche/60 text-arena border-linea hover:text-marfil hover:border-oro/50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {activosVisuales.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activosVisuales.map((item) => (
            <figure key={item.id} className="overflow-hidden rounded-xl border border-linea bg-noche/60">
              <div className="aspect-[16/10] bg-noche overflow-hidden">
                <img
                  src={`${BASE_REPORTE}${item.archivo}`}
                  alt={item.titulo}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="p-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wide text-oro">
                  <span>{item.categoria}</span>
                  <span>{item.lamina}</span>
                </div>
                <div className="text-xs font-semibold text-marfil">{item.titulo}</div>
                <p className="text-[11px] text-arena leading-snug">{item.pie}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {modelo && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-noche/60 p-3 border border-linea text-xs text-marfil no-imprimir">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={usarDeudaVerdeEdge}
                onChange={(e) => setUsarDeudaVerdeEdge(e.target.checked)}
                className="accent-[#C9A45C]"
              />
              <span>Deuda verde EDGE (<span className="cifra text-oro">{usarDeudaVerdeEdge ? '9.5%' : '11.0%'}</span>)</span>
            </label>
            <label className={`flex items-center gap-2 ${alcance === 'foro_solo' ? 'opacity-50' : 'cursor-pointer'}`}>
              <input
                type="checkbox"
                checked={preventaLoftsN3 && alcance !== 'foro_solo'}
                disabled={alcance === 'foro_solo'}
                onChange={(e) => setPreventaLoftsN3(e.target.checked)}
                className="accent-[#C9A45C]"
              />
              <span>Preventa 28 lofts N3 (-$45.5M CapEx)</span>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Cap Rate salida: <strong className="cifra text-oro">{capRateSalidaPct.toFixed(1)}%</strong></span>
              <input
                type="range"
                min="8.5"
                max="11.5"
                step="0.5"
                value={capRateSalidaPct}
                onChange={(e) => setCapRateSalidaPct(Number(e.target.value))}
                className="w-28 accent-[#C9A45C]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-noche/60 border border-linea p-3">
              <div className="text-[11px] uppercase text-terciario">CapEx Total</div>
              <div className="cifra text-lg font-semibold text-marfil">{fmtRepMdp(modelo.capexTotal)}</div>
              <div className="text-[11px] text-arena">Suelo {fmtRepMdp(modelo.valorSueloTotal)} · Obra+12% {fmtRepMdp(modelo.costoObraTotal + modelo.contingenciaTotal)}</div>
            </div>
            <div className="rounded-xl bg-noche/60 border border-linea p-3">
              <div className="text-[11px] uppercase text-terciario">NOI &amp; Yield on Cost</div>
              <div className="cifra text-lg font-semibold text-marfil">{fmtRepMdp(modelo.noiEstabilizado)} <span className="text-salvia">({Number(modelo.yocPct || 0).toFixed(2)}%)</span></div>
              <div className="text-[11px] text-arena">{Number(modelo.pctDefensivo || 0).toFixed(0)}% Defensivo · {Number(modelo.pctDinamico || 0).toFixed(0)}% Dinámico</div>
            </div>
            <div className="rounded-xl bg-noche/60 border border-linea p-3">
              <div className="text-[11px] uppercase text-terciario">Estructura 70/30 &amp; DSCR</div>
              <div className="cifra text-lg font-semibold text-marfil">DSCR {Number(modelo.dscrEstabilizado || 0).toFixed(2)}x</div>
              <div className="text-[11px] text-arena">Deuda {fmtRepMdp(modelo.deudaSenior)} @ {modelo.tasaDeudaPct}% · Equity {fmtRepMdp(modelo.equityTotal)}</div>
            </div>
            <div className="rounded-xl bg-noche/60 border border-linea p-3">
              <div className="text-[11px] uppercase text-terciario">TIR Apalancada (6 años)</div>
              <div className="cifra text-lg font-semibold text-oro">{Number(modelo.tirApalancadaPct || 0).toFixed(1)}%</div>
              <div className="text-[11px] text-arena">Meta comité: 19.5% – 23.0%</div>
            </div>
            <div className="rounded-xl bg-noche/60 border border-linea p-3">
              <div className="text-[11px] uppercase text-terciario">MOIC &amp; Equity Salida</div>
              <div className="cifra text-lg font-semibold text-marfil">{Number(modelo.moic || 0).toFixed(2)}x ({fmtRepMdp(modelo.equityNetoSalida)})</div>
              <div className="text-[11px] text-arena">{modelo.accionesEmitidas} acc. · {fmtRepPesos(modelo.valorEquityPorAccion)}/acc.</div>
            </div>
            <div className="rounded-xl bg-noche/60 border border-linea p-3">
              <div className="text-[11px] uppercase text-terciario">Corredor CAM (200 m)</div>
              <div className="cifra text-lg font-semibold text-marfil">{fmtRepMdp(modelo.camCorredor?.capexTramo)}</div>
              <div className="text-[11px] text-arena">{modelo.camCorredor?.bdanPct}% BDAN verde · Superávit {fmtRepPesos(modelo.camCorredor?.superavitMensual)}/mes</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl bg-noche/60 border border-linea p-3.5 space-y-2">
              <h3 className="text-sm font-semibold text-marfil">Cascada Fideicomiso Mixto (Pool <span className="cifra text-oro">{fmtRepMdp(modelo.cascada?.poolDistribuible)}</span>)</h3>
              {(modelo.cascada?.tramos || []).map((t) => (
                <div key={t.id} className="flex items-center justify-between text-xs bg-elevada border border-linea rounded-lg px-2.5 py-1.5">
                  <div>
                    <span className="font-medium text-marfil">{t.titulo}</span>
                    <span className="block text-[10px] text-terciario">{t.regla}</span>
                  </div>
                  <div className="cifra text-right">
                    <span className="text-salvia font-medium">LP {fmtRepMdp(t.lp)}</span> · <span className="text-arena">GP {fmtRepMdp(t.gp)}</span>
                  </div>
                </div>
              ))}
              <div className="flex justify-between text-xs pt-2 border-t border-linea font-medium text-marfil cifra">
                <span className="text-salvia">MOIC LP ({modelo.parametros?.lpSharePct}%): {Number(modelo.cascada?.moicLp || 0).toFixed(2)}x</span>
                <span className="text-oro">MOIC GP ({100 - (modelo.parametros?.lpSharePct || 80)}%): {Number(modelo.cascada?.moicGp || 0).toFixed(2)}x</span>
              </div>
            </div>

            <div className="rounded-xl bg-noche/60 border border-linea p-3.5 space-y-2">
              <h3 className="text-sm font-semibold text-marfil">Sensibilidad Exit Cap Rate (Año 6)</h3>
              <table className="w-full text-xs text-left">
                <thead className="text-terciario border-b border-linea">
                  <tr>
                    <th className="py-1">Cap Rate</th>
                    <th className="py-1 text-right">Valor Neto</th>
                    <th className="py-1 text-right">TIR</th>
                    <th className="py-1 text-right">MOIC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linea">
                  {(modelo.sensibilidadCapRate || []).map((s) => (
                    <tr key={s.capRatePct} className={Math.abs(s.capRatePct - capRateSalidaPct) < 0.05 ? 'bg-oro/15 font-semibold text-marfil' : 'text-arena'}>
                      <td className="py-1 cifra">{Number(s.capRatePct).toFixed(1)}%</td>
                      <td className="py-1 text-right cifra">{fmtRepMdp(s.valorSalidaNeto)}</td>
                      <td className="py-1 text-right cifra text-salvia">{Number(s.tirApalancadaPct).toFixed(1)}%</td>
                      <td className="py-1 text-right cifra">{Number(s.moic).toFixed(2)}x</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {simAcciones && simAcciones.accionesEmitidas > 0 && (
            <div className="rounded-xl bg-noche/60 border border-linea p-4 space-y-3 imp-seccion">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-marfil">
                  Valor de 1 Acción Amalaya y Multiplicación de Rendimiento
                </h3>
                <span className="text-[11px] text-arena cifra">
                  {simAcciones.accionesEmitidas.toLocaleString('es-MX')} acciones emitidas · Equity {fmtRepMdp(simAcciones.equityTotal)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-lg border border-linea p-2.5">
                  <div className="text-[10px] uppercase text-terciario">Valor entrada / acción</div>
                  <div className="cifra text-base font-semibold text-marfil">{fmtRepPesos(simAcciones.valorEntradaPorAccion)}</div>
                </div>
                <div className="rounded-lg border border-linea p-2.5">
                  <div className="text-[10px] uppercase text-terciario">Retorno total Año 6 / acción</div>
                  <div className="cifra text-base font-semibold text-salvia imp-oro">{fmtRepPesos(simAcciones.retornoTotalPorAccion)}</div>
                  <div className="text-[10px] text-arena">Equity salida {fmtRepPesos(simAcciones.valorEquitySalidaPorAccion)}</div>
                </div>
                <div className="rounded-lg border border-linea p-2.5">
                  <div className="text-[10px] uppercase text-terciario">Multiplicador Pool + TIR</div>
                  <div className="cifra text-base font-semibold text-oro imp-oro">
                    {Number(simAcciones.moicPoolCascada || 0).toFixed(2)}x · {Number(simAcciones.tirApalancadaPct || 0).toFixed(1)}% TIR
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-terciario border-b border-linea">
                    <tr>
                      <th className="py-1.5">Aportación</th>
                      <th className="py-1.5 text-right">Acciones equiv.</th>
                      <th className="py-1.5 text-right">% Part.</th>
                      <th className="py-1.5 text-right">Equity salida</th>
                      <th className="py-1.5 text-right">Retorno Año 6</th>
                      <th className="py-1.5 text-right">Ganancia neta</th>
                      <th className="py-1.5 text-right">MOIC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-linea">
                    {simAcciones.simulacionMontos.map((row) => (
                      <tr key={row.monto} className="text-arena">
                        <td className="py-1.5 cifra font-medium text-marfil">{fmtRepPesos(row.monto)}</td>
                        <td className="py-1.5 text-right cifra">{Number(row.accionesEquivalentes || 0).toFixed(2)}</td>
                        <td className="py-1.5 text-right cifra">{Number(row.participacionPct || 0).toFixed(2)}%</td>
                        <td className="py-1.5 text-right cifra">{fmtRepPesos(row.valorEquitySalida)}</td>
                        <td className="py-1.5 text-right cifra text-salvia">{fmtRepPesos(row.retornoTotalEstimado)}</td>
                        <td className="py-1.5 text-right cifra text-oro imp-oro">+{fmtRepPesos(row.gananciaNeta)}</td>
                        <td className="py-1.5 text-right cifra">{Number(row.moicEfectivo || 0).toFixed(2)}x</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function SeccionBlindajeReporte() {
  const matriz = Array.isArray(foroFicha?.MATRIZ_BLINDAJE_TRAMITES) ? foroFicha.MATRIZ_BLINDAJE_TRAMITES : []
  const lineamientos = Array.isArray(foroFicha?.LINEAMIENTOS_MINIMOS_NEGOCIO) ? foroFicha.LINEAMIENTOS_MINIMOS_NEGOCIO : []
  const arbitraje = modeloInstitucional?.ARBITRAJE_SUELO_HISTORICO

  if (matriz.length === 0 && lineamientos.length === 0) return null

  return (
    <section id="r-blindaje" className="mt-10 imp-seccion tarjeta p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="font-titulo text-2xl text-marfil">
          Blindaje normativo, trámites y arbitraje de suelo (60%)
        </h2>
        <p className="text-xs text-arena mt-1">
          Instrumentos jurídicos, permisos y parámetros mínimos de operación por recinto para garantizar ejecución sin sobresaltos.
        </p>
      </div>

      {arbitraje && (
        <div className="rounded-xl bg-noche/60 border border-linea p-3.5 text-xs space-y-1">
          <div className="font-semibold text-marfil">
            Arbitraje de suelo histórico: hasta <span className="cifra text-oro">{arbitraje.descuentoVsPeriferiaPct}%</span> de descuento vs. periferia comercial
          </div>
          <p className="text-arena">
            Suelo promedio ponderado Zona Núcleo: <strong className="cifra text-marfil">{fmtRepPesos(arbitraje.sueloCentroPromedioM2)}/m²</strong> · Valor proyectado tras consolidación: <strong className="cifra text-marfil">{fmtRepPesos(arbitraje.sueloCentroProyectadoM2)}/m²</strong> (plusvalía trimestral de referencia <span className="cifra">{arbitraje.plusvaliaRefTrimestralPct}%</span>). {arbitraje.reglaAportacion}
          </p>
        </div>
      )}

      {matriz.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-linea bg-noche/60">
          <table className="w-full text-xs text-left">
            <thead className="bg-elevada text-arena border-b border-linea">
              <tr>
                <th className="py-2 px-3 font-medium">Frente de riesgo</th>
                <th className="py-2 px-3 font-medium">Instrumento / Trámite</th>
                <th className="py-2 px-3 font-medium">Mitigación</th>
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
      )}

      {lineamientos.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lineamientos.map((item) => (
            <div key={item.recinto} className="rounded-xl bg-noche/60 border border-linea p-3 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-marfil">{item.recinto}</strong>
                <span className="rounded bg-salvia/15 border border-salvia/40 px-1.5 py-0.5 cifra text-[10px] text-salvia">
                  YoC {item.yocObjetivo}
                </span>
              </div>
              <div className="text-[11px] font-medium text-oro">CapEx: {item.capexObjetivo}</div>
              <p className="text-arena">{item.minimos}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

const leerTramoPuente = () =>
  typeof puenteCapas.leerTramoCapas === 'function' ? puenteCapas.leerTramoCapas() : null
const limpiarTramoPuente = () =>
  typeof puenteCapas.limpiarTramoCapas === 'function' ? puenteCapas.limpiarTramoCapas() : false

// ============================================================
// El Reporte — el plan de negocios limpio para banco e
// inversionista. En pantalla vive en el tema oscuro del board;
// al imprimir (Exportar a PDF) sale en papel claro con tinta
// (las reglas están en index.css bajo @media print).
//
// El rol `inversionista` SOLO ve esta vista: el servidor le
// entrega únicamente las pestañas que la alimentan.
// ============================================================

// Índice del reporte (anclas).
const INDICE = [
  ['r-proyecto', 'El proyecto'],
  ['r-valor', 'Valor por acción'],
  ['r-por-espacio', 'Qué parte de cada acción es cada espacio'],
  ['r-espacios', 'Los espacios'],
  ['r-rutas', 'Las rutas temáticas'],
  ['r-impacto-suelo', 'Impacto territorial agregado por corredor (estudio PAC)'],
  ['r-corredor-cam', 'Corredor operativo, CAM y Fideicomiso (Por Capas)'],
  ['r-institucional', 'Tesis institucional, Foro Amalaya y cascada LP/GP'],
  ['r-blindaje', 'Blindaje normativo, trámites y arbitraje 60%'],
  ['r-supuestos', 'Supuestos y fuentes'],
]

const COLORES_ESPACIO = ['#B85C38', '#C9A45C', '#8FA382', '#8FB8D9', '#D98FA3', '#E8923A', '#9E8D78', '#E9D36A']
const ESCENARIOS_LISTA = [
  ['prudente', 'Prudente'],
  ['base', 'Base'],
  ['impulso', 'Impulso'],
]

const NOTA_RECALCULADO_CORTE = 'Recalculado desde datos del corte (no incluido en snapshot antiguo)'

function porcentajeSeguro(parte, totalSeguro) {
  if (!Number.isFinite(parte) || !Number.isFinite(totalSeguro) || totalSeguro <= 0) return 0
  return Math.max(0, Math.min(100, (parte / totalSeguro) * 100))
}

function resolverCifrasReporte(versionMostrada, g) {
  const v = g.valorPorAccion
  const c = versionMostrada?.cifras
  const esCorte = Boolean(versionMostrada)
  const tomar = (campo, fallback) => {
    const congelado = c && c[campo] != null
    return {
      valor: congelado ? c[campo] : fallback,
      recalculado: esCorte && !congelado,
    }
  }
  return {
    porAccion: tomar('porAccion', v.porAccion),
    total: tomar('total', v.total),
    inmobiliario: tomar('inmobiliario', v.inmobiliario),
    operativo: tomar('operativo', v.operativo),
    regalias: tomar('regalias', v.regalias),
    costoConstruccion: tomar('costoConstruccion', g.costoConstruccion),
    utilidadTotal: tomar('utilidadTotal', g.utilidadTotal),
    aniosRecuperacion: tomar('aniosRecuperacion', g.aniosRecuperacion),
  }
}

export default function Reporte() {
  const { sesion, datos: datosVivos, modo, ultimaSync, congelada, apiAccion, actualizar, editarFila, crearFila } = usarDatos()
  const puedeEditarResumen = ['admin', 'master'].includes(sesion?.rol) && modo !== 'demo'
  const puedeCongelar = modo !== 'demo' && puedeCongelarRol(sesion?.rol)
  const [viendo, setViendo] = useState(null)   // {version, datos} al abrir una versión congelada
  const [papel, setPapel] = useState(false)     // vista previa del PDF
  const [editandoResumen, setEditandoResumen] = useState(false)
  const [borradorResumen, setBorradorResumen] = useState('')
  const [guardandoResumen, setGuardandoResumen] = useState(false)
  const [errorResumen, setErrorResumen] = useState(null)
  const [escenarioRecintos, setEscenarioRecintos] = useState('base')
  const [tramoCapas, setTramoCapas] = useState(() => leerTramoPuente())
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
    const clave = puenteCapas.PUENTE_CAPAS_KEY || 'amalaya_tramo_capas_v1'
    const onStorage = (ev) => {
      if (ev && ev.key && ev.key !== clave) return
      setTramoCapas(leerTramoPuente())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  const datos = viendo?.datos || datosVivos
  const versionMostrada = viendo?.version || congelada
  const config = mapaConfig(datos?.Config || [])
  const espacios = datos?.Espacios || []
  const rutas = (datos?.Rutas || [])
  const paradas = datos?.Paradas || []
  const escenarios = datos?.Escenarios || []

  const g = resumenGlobal({
    espacios,
    lineas: datos?.Finanzas_Lineas || [],
    factores: datos?.Factores || [],
    escenarios,
    config,
  })
  const v = g.valorPorAccion
  const cifrasResueltas = resolverCifrasReporte(versionMostrada, g)
  const porAccionMostrado = cifrasResueltas.porAccion.valor
  const totalValor = Number.isFinite(cifrasResueltas.total.valor) ? cifrasResueltas.total.valor : 0
  const totalSeguro = totalValor > 0 ? totalValor : 1
  const accionesEmitidas = configNum(config, 'acciones_emitidas', 0)
  const rawAcciones = v.porAccion !== null && v.porAccion !== 0 ? v.total / v.porAccion : 0
  const accionesEf = accionesEmitidas > 0
    ? accionesEmitidas
    : (Number.isFinite(rawAcciones) && rawAcciones > 0 ? rawAcciones : 0)

  const recintosLeidos = leerRecintos(datos)
  const planesValidados = recintosLeidos.validos.map((x) => x.plan)
  const consolidadoRecintos = planesValidados.length > 0
    ? consolidarRecintos(planesValidados, accionesEmitidas, escenarioRecintos)
    : null
  const tieneErroresRecintos = Boolean(consolidadoRecintos?.errores?.length || recintosLeidos.errores.length)
  const dscrConsolidado = !tieneErroresRecintos && consolidadoRecintos
    && Number.isFinite(consolidadoRecintos.flujo)
    && Number.isFinite(consolidadoRecintos.servicio)
    && consolidadoRecintos.servicio > 0
    ? consolidadoRecintos.flujo / consolidadoRecintos.servicio
    : null
  const valorPorAccionRecintos = !tieneErroresRecintos && accionesEmitidas > 0
    && Number.isFinite(consolidadoRecintos?.porAccion)
    ? consolidadoRecintos.porAccion
    : null

  const baseIndice = versionMostrada
    ? INDICE.filter(([id]) => id !== 'r-impacto-suelo')
    : INDICE
  const indice = planesValidados.length > 0
    ? [...baseIndice.slice(0, 4), ['r-recintos', 'Consolidado de recintos'], ...baseIndice.slice(4)]
    : baseIndice

  const nombre = config[normalizarId('nombre_proyecto')] || 'Amalaya'
  const resumen = config[normalizarId('resumen_proyecto')] || ''
  const hoy = new Date()
  const expedienteVisual = versionMostrada
    ? construirManifiestoVisualReporte({
        nombre,
        fechaCorte: versionMostrada.fecha,
        modo,
        versionMostrada,
        basePath: BASE,
      })
    : null

  function exportarLamina() {
    const inicio = Date.now()
    try {
      const ind = (etiqueta, campo, formatear) => {
        const dato = cifrasResueltas[campo]
        return {
          etiqueta,
          valor: formatear(dato.valor),
          detalle: dato.recalculado ? NOTA_RECALCULADO_CORTE : '',
        }
      }
      const leyendaSupuestos = modo === 'demo'
        ? 'Demostración — cifras ilustrativas sujetas a supuestos de trabajo.'
        : versionMostrada
          ? 'Versión histórica congelada — proyección sujeta a supuestos de trabajo al corte.'
          : modo === 'copia'
            ? 'Copia local en navegador (sin conexión con el servidor al exportar); cifras sujetas a supuestos de trabajo.'
            : 'Documento en vivo generado con los datos vigentes del momento; cifras sujetas a supuestos de trabajo.'
      const htmlBase = generarLaminaHtmlReporte({
        titulo: nombre,
        subtitulo: versionMostrada
          ? `Versión congelada · ${versionMostrada.nombre || versionMostrada.id || ''}`
          : 'Polígono de actuación concertada · Centro de Hermosillo, Sonora',
        fechaCorte: versionMostrada?.fecha || hoy.toISOString().slice(0, 10),
        seccionId: 'r-valor',
        textoResumen: resumen,
        versionApp: versionMostrada ? (expedienteVisual?.version_ui ?? expedienteVisual?.version_app ?? null) : VERSION_PORTAL_UI,
        versionLevantamiento: versionMostrada ? (expedienteVisual?.version_levantamiento || null) : undefined,
        indicadores: [
          ind('Valor por acción', 'porAccion', (x) => (x == null ? '—' : moneda(x))),
          ind('Valor del proyecto', 'total', moneda),
          ind('Componente inmobiliario', 'inmobiliario', moneda),
          ind('Componente operativo', 'operativo', moneda),
          ind('Regalías', 'regalias', moneda),
          ind('Costo de construcción', 'costoConstruccion', moneda),
          ind('Utilidad anual', 'utilidadTotal', moneda),
          ind('Recuperación', 'aniosRecuperacion', (x) => (x === null ? '—' : `${x.toFixed(1)} años`)),
        ],
        leyendaSupuestos,
      })
      const tramoActual = leerTramoPuente() ?? tramoCapas
      const html = typeof puenteCapas.insertarBloqueCorredorEnLaminaHtml === 'function'
        ? puenteCapas.insertarBloqueCorredorEnLaminaHtml(htmlBase, tramoActual)
        : htmlBase
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const slug = normalizarId(nombre || 'amalaya') || 'amalaya'
      const fechaSlug = String(versionMostrada?.fecha || hoy.toISOString()).slice(0, 10)
      a.href = url
      a.download = `lamina-${slug}-${fechaSlug}.html`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: 'reporte',
        tarea: 'exportar_lamina',
        duracionMs: Date.now() - inicio,
        exito: true,
        codigoError: 'OK',
      })
    } catch (e) {
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: 'reporte',
        tarea: 'exportar_lamina',
        duracionMs: Date.now() - inicio,
        exito: false,
        error: e,
        codigoError: clasificarCodigoError(e, 'exportar_lamina'),
      })
    }
  }

  function abrirEditorResumen() {
    if (!puedeEditarResumen || viendo) return
    setBorradorResumen(resumen)
    setErrorResumen(null)
    setEditandoResumen(true)
  }

  async function guardarResumen() {
    if (!puedeEditarResumen || viendo) return
    setGuardandoResumen(true)
    setErrorResumen(null)
    try {
      const valor = borradorResumen.trim()
      const existente = (datosVivos?.Config || []).find((f) => normalizarId(f.clave) === 'resumen_proyecto')
      if (existente) {
        editarFila('Config', existente.clave, { valor })
      } else {
        await crearFila('Config', { clave: 'resumen_proyecto', valor, notas: 'Editado desde Reporte' })
      }
      setEditandoResumen(false)
    } catch (e) {
      const mensaje = sanearErrorTecnico(e) || 'No se pudo guardar el resumen.'
      setErrorResumen(mensaje)
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: 'reporte',
        tarea: 'guardar_resumen',
        duracionMs: 0,
        exito: false,
        error: e,
        codigoError: clasificarCodigoError(e, 'guardar_resumen'),
      })
    } finally {
      setGuardandoResumen(false)
    }
  }

  return (
    <div className={`reporte max-w-3xl mx-auto px-5 py-8 ${papel ? 'modo-papel' : ''}`}>
      {/* Botones (no salen en el PDF) */}
      <div className="no-imprimir flex flex-wrap items-center justify-end gap-2 mb-4">
        {puedeCongelar && <Versiones viendo={viendo} setViendo={setViendo} versionMostrada={versionMostrada} apiAccion={apiAccion} actualizar={actualizar} versiones={datosVivos?.Versiones || []} cifras={cifrasDe(g)} nombre={nombre} modo={modo} />}
        <button className="text-xs text-arena hover:text-marfil flex items-center gap-1.5 px-2 py-1.5" onClick={() => setPapel(!papel)} aria-pressed={papel}>
          <Eye size={13} /> {papel ? 'Salir de la vista previa' : 'Vista previa'}
        </button>
        <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs flex items-center gap-1.5" onClick={exportarLamina}>
          <Download size={13} /> Exportar lámina
        </button>
        <button className="boton-primario !px-4 !py-2 text-sm" onClick={() => window.print()}>
          <span className="flex items-center gap-2"><Printer size={15} /> Exportar a PDF</span>
        </button>
      </div>

      {/* Antifallos: la versión congelada trae sus cifras; si el motor de hoy
          da otro número, se enseña el congelado y se avisa la diferencia. */}
      {versionMostrada?.cifras && Math.abs((versionMostrada.cifras.porAccion ?? 0) - (v.porAccion ?? 0)) > 0.5 && (
        <p className="text-xs text-center text-oro border border-oro/60 rounded-lg py-1.5 mb-4" role="status">
          Al congelarse, el valor por acción era <b className="cifra">{moneda(versionMostrada.cifras.porAccion)}</b>; con el cálculo de hoy sale <b className="cifra">{moneda(v.porAccion)}</b>. Vale lo congelado.
        </p>
      )}
      {versionMostrada && (
        <p className="text-xs text-center text-arena border border-linea rounded-lg py-1.5 mb-4">
          <Snowflake size={12} className="inline -mt-0.5 mr-1" />
          Versión congelada · {versionMostrada.nombre} · {fechaHora(new Date(versionMostrada.fecha))}
          {viendo && <button className="ml-2 underline print:hidden" onClick={() => setViendo(null)}>volver a la versión en vivo</button>}
        </p>
      )}
      {expedienteVisual && (
        <details className="tarjeta p-4 mb-6 text-xs imp-seccion" data-ux="expediente-visual">
          <summary className="cursor-pointer font-medium text-marfil flex flex-wrap items-center justify-between gap-2">
            <span>Expediente visual e inmutabilidad de corte</span>
            <span className="text-[11px] text-terciario cifra">
              Corte {String(expedienteVisual.fecha_corte || '').slice(0, 10)}
              {expedienteVisual.nombre_corte ? ` · ${expedienteVisual.nombre_corte}` : ''}
              {' · '}
              {(expedienteVisual.version_ui ?? expedienteVisual.version_app) ? `UI ${expedienteVisual.version_ui ?? expedienteVisual.version_app}` : 'Sin versión UI registrada'}
            </span>
          </summary>
          <div className="mt-3 pt-3 border-t border-linea space-y-2 text-arena">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <span className="text-terciario block">Portada</span>
                <span className="text-marfil">
                  {typeof expedienteVisual.portada === 'string'
                    ? expedienteVisual.portada
                    : [expedienteVisual.portada?.titulo, expedienteVisual.portada?.subtitulo].filter(Boolean).join(' · ')}
                </span>
              </div>
              <div>
                <span className="text-terciario block">Fecha de corte</span>
                <span className="cifra text-marfil">{expedienteVisual.fecha_corte}</span>
              </div>
              <div>
                <span className="text-terciario block">Versión modelo 3D (levantamiento)</span>
                <span className="cifra text-marfil">{expedienteVisual.version_levantamiento || 'No registrada en este corte'}</span>
              </div>
              <div>
                <span className="text-terciario block">Versión caminata 3D</span>
                <span className="cifra text-marfil">{expedienteVisual.version_caminata || 'No registrada en este corte'}</span>
              </div>
            </div>
            {expedienteVisual.es_fallback_historico && (
              <p className="text-[11px] text-terciario">
                {expedienteVisual.aviso_legacy || 'Corte previo sin inventario visual de activos · datos recalculados donde falten'}
              </p>
            )}
            {expedienteVisual.modelo_respaldo?.nota && !expedienteVisual.es_fallback_historico && (
              <p className="text-[11px] text-terciario">
                {expedienteVisual.modelo_respaldo.nota}
              </p>
            )}
            {Array.isArray(expedienteVisual.activos) && expedienteVisual.activos.length > 0 && (
              <ul className="space-y-1 pt-1">
                {expedienteVisual.activos.map((activo) => (
                  <li key={activo.id || activo.ruta} className="flex flex-wrap items-center justify-between gap-2 border-t border-linea/60 pt-1">
                    <a href={activo.ruta} target="_blank" rel="noreferrer" className="text-oro imp-oro hover:underline">
                      {activo.titulo}
                    </a>
                    <span className="text-[11px] text-terciario cifra">
                      {activo.version} · {activo.inmutable ? 'inmutable' : 'referencia versionada'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}

      {/* Portada (en papel, la firma cae a Fraunces: sobriedad de documento) */}
      <header className="text-center imp-seccion">
        <div className="text-xs uppercase tracking-[0.35em] text-arena">Plan de negocios</div>
        <h1 className="font-firma font-normal print:font-titulo text-6xl print:text-5xl mt-3">{nombre}</h1>
        <p className="text-terciario text-sm mt-2">
          Polígono de actuación concertada · Centro de Hermosillo, Sonora
        </p>
        <LineaAmalaya className="my-6 max-w-xs mx-auto" />
        <p className="text-terciario text-xs">
          {(() => {
            const fCorte = versionMostrada?.fecha ? new Date(versionMostrada.fecha) : null
            const fechaTitulo = fCorte && !Number.isNaN(fCorte.getTime()) ? fCorte : hoy
            return fechaTitulo.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
          })()}
          {modo === 'demo' ? ' · DEMOSTRACIÓN — cifras inventadas' : versionMostrada ? ` · versión congelada${versionMostrada.nombre ? ` (${versionMostrada.nombre})` : ''}` : ' · documento en vivo: se genera con los datos del momento'}
        </p>
      </header>

      {/* Índice */}
      <nav className="mt-8 imp-seccion" aria-label="Índice del reporte">
        <div className="text-xs uppercase tracking-[0.25em] text-terciario mb-2">Índice</div>
        <ol className="text-sm space-y-1 list-decimal list-inside text-arena">
          {indice.map(([id, t]) => <li key={id}><a className="hover:text-marfil" href={`#${id}`}>{t}</a></li>)}
        </ol>
      </nav>

      {/* Resumen */}
      {resumen ? (
        <section id="r-proyecto" className="mt-10 imp-seccion">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-titulo text-2xl">El proyecto</h2>
            {puedeEditarResumen && !viendo && !editandoResumen && (
              <button type="button" className="no-imprimir boton-secundario !px-3 !py-1.5 text-xs" onClick={abrirEditorResumen}>
                Editar resumen
              </button>
            )}
          </div>
          {editandoResumen && puedeEditarResumen && !viendo ? (
            <div className="no-imprimir tarjeta p-4 space-y-3">
              <label className="block text-xs text-arena">
                Resumen ejecutivo (clave <b>resumen_proyecto</b> en Config)
                <textarea
                  className="campo mt-1.5 min-h-[120px] text-sm"
                  value={borradorResumen}
                  onChange={(e) => setBorradorResumen(e.target.value)}
                  disabled={guardandoResumen}
                  placeholder="Describe la visión ejecutiva y alcance del proyecto…"
                />
              </label>
              {errorResumen && <p className="text-ladrillo text-xs" role="alert">{errorResumen}</p>}
              <div className="flex items-center gap-2">
                <button type="button" className="boton-primario !px-4 !py-1.5 text-xs" onClick={guardarResumen} disabled={guardandoResumen}>
                  {guardandoResumen ? 'Guardando…' : 'Guardar resumen'}
                </button>
                <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={() => setEditandoResumen(false)} disabled={guardandoResumen}>
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-arena leading-relaxed whitespace-pre-line">{resumen}</p>
          )}
        </section>
      ) : (puedeEditarResumen && !viendo) && (
        <section className="mt-10 imp-seccion no-imprimir">
          <div className="tarjeta p-4 space-y-3">
            {editandoResumen ? (
              <>
                <label className="block text-xs text-arena">
                  Resumen ejecutivo (clave <b>resumen_proyecto</b> en Config)
                  <textarea
                    className="campo mt-1.5 min-h-[120px] text-sm"
                    value={borradorResumen}
                    onChange={(e) => setBorradorResumen(e.target.value)}
                    disabled={guardandoResumen}
                    placeholder="Describe la visión ejecutiva y alcance del proyecto…"
                  />
                </label>
                {errorResumen && <p className="text-ladrillo text-xs" role="alert">{errorResumen}</p>}
                <div className="flex items-center gap-2">
                  <button type="button" className="boton-primario !px-4 !py-1.5 text-xs" onClick={guardarResumen} disabled={guardandoResumen}>
                    {guardandoResumen ? 'Guardando…' : 'Guardar resumen'}
                  </button>
                  <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={() => setEditandoResumen(false)} disabled={guardandoResumen}>
                    Cancelar
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-terciario text-sm flex-1 min-w-[14rem]">
                  Aún no hay resumen ejecutivo en <b>Config → resumen_proyecto</b>. Mientras esté vacío, el PDF sale sin esta sección.
                </p>
                <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={abrirEditorResumen}>
                  Editar resumen
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Artistas de la casa: el gancho emocional del proyecto (deduplicados por artista) */}
      {(() => {
        const rawCaras = (datos?.Archivos || []).filter((a) => String(a.tipo) === 'cara' && a.file_id && a.nombre)
        if (rawCaras.length === 0) return null
        const mapaCaras = new Map()
        for (const c of rawCaras) {
          const k = String(c.nombre).trim().toLocaleLowerCase('es')
          const esp = espacios.find((e) => String(e.id) === String(c.espacio_id))
          if (!mapaCaras.has(k)) {
            mapaCaras.set(k, { ...c, espaciosLista: esp ? [esp.nombre] : [] })
          } else if (esp && !mapaCaras.get(k).espaciosLista.includes(esp.nombre)) {
            mapaCaras.get(k).espaciosLista.push(esp.nombre)
          }
        }
        const caras = [...mapaCaras.values()]
        const archivosRaw = Array.isArray(datos?.Archivos)
          ? datos.Archivos
          : Array.isArray(datos?.archivos) ? datos.archivos : []
        const usaActivosNucleo = archivosRaw.some((a) =>
          /local:(foro-|zona-nucleo|plaza-mixta|estudios-escuela|estacionamiento-)/i.test(
            String(a?.file_id || a?.url || a?.ruta || a?.archivo || a?.nombre || ''),
          ),
        )
        return (
          <section className="mt-10 imp-seccion">
            <h2 className="font-titulo text-2xl mb-4 text-center">
              {usaActivosNucleo ? 'Los 5 activos de Zona Núcleo' : 'Artistas de la casa'}
            </h2>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-4">
              {caras.map((c) => (
                <figure key={c.id} className="text-center w-28">
                  <span className="block w-16 h-16 mx-auto rounded-full overflow-hidden border-2 border-oro imp-barra bg-noche">
                    <ImagenDrive fileId={c.file_id} sz="w200" alt={c.nombre} className="w-full h-full object-cover" />
                  </span>
                  <figcaption className="mt-1.5">
                    <div className="text-marfil text-xs font-semibold leading-tight">{c.nombre}</div>
                    {c.espaciosLista.length > 0 && <div className="text-terciario text-[10px] leading-tight mt-0.5">{c.espaciosLista.join(' · ')}</div>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )
      })()}

      {/* El dato estrella */}
      <section id="r-valor" className="mt-10 imp-seccion">
        <AvisoSupuestos datos={datos} />
        <div className="tarjeta bg-elevada border-t-2 border-t-ambar p-6 text-center">
          <div className="text-xs uppercase tracking-[0.25em] text-arena">Valor por acción</div>
          <div className="cifra font-cartel font-normal print:font-titulo text-5xl mt-2 imp-oro text-marfil glow-ambar">
            {porAccionMostrado === null ? '—' : moneda(porAccionMostrado)}
          </div>
          {cifrasResueltas.porAccion.recalculado && (
            <div className="text-[11px] text-terciario mt-1">{NOTA_RECALCULADO_CORTE}</div>
          )}
          {versionMostrada?.cifras?.porAccion == null && <><div className="mt-2"><AvisoIncompleto g={g} centrado /></div><ListaErrores g={g} /></>}
          <div className="flex h-2.5 rounded-full overflow-hidden mt-5 bg-linea imp-barra max-w-md mx-auto">
            <div className="bg-terracota" style={{ width: `${porcentajeSeguro(cifrasResueltas.inmobiliario.valor, totalSeguro)}%` }} />
            <div className="bg-oro" style={{ width: `${porcentajeSeguro(cifrasResueltas.operativo.valor, totalSeguro)}%` }} />
            <div className="bg-salvia" style={{ width: `${porcentajeSeguro(cifrasResueltas.regalias.valor, totalSeguro)}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4 max-w-md mx-auto text-sm">
            <div><div className="text-terciario text-xs">Inmobiliario</div><div className="cifra">{moneda(cifrasResueltas.inmobiliario.valor)}</div></div>
            <div><div className="text-terciario text-xs">Operativo</div><div className="cifra">{moneda(cifrasResueltas.operativo.valor)}</div></div>
            <div><div className="text-terciario text-xs">Regalías</div><div className="cifra">{moneda(cifrasResueltas.regalias.valor)}</div></div>
          </div>
          {(cifrasResueltas.inmobiliario.recalculado || cifrasResueltas.operativo.recalculado || cifrasResueltas.regalias.recalculado) && (
            <p className="text-[11px] text-terciario mt-2">{NOTA_RECALCULADO_CORTE}</p>
          )}
          <p className="text-terciario text-xs mt-4 leading-relaxed max-w-md mx-auto">
            Cada acción combina el metro cuadrado inmobiliario, la utilidad de
            operar los espacios y las regalías de los artistas grabados en la
            escuela-estudio.
          </p>
        </div>
      </section>

      {/* Cifras clave */}
      <section className="mt-8 imp-seccion">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            ['Valor del proyecto', moneda(cifrasResueltas.total.valor), cifrasResueltas.total.recalculado],
            ['Costo de construcción', moneda(cifrasResueltas.costoConstruccion.valor), cifrasResueltas.costoConstruccion.recalculado],
            ['Utilidad anual', moneda(cifrasResueltas.utilidadTotal.valor), cifrasResueltas.utilidadTotal.recalculado],
            ['Recuperación', cifrasResueltas.aniosRecuperacion.valor === null ? '—' : `${cifrasResueltas.aniosRecuperacion.valor.toFixed(1)} años`, cifrasResueltas.aniosRecuperacion.recalculado],
          ].map(([titulo, valor, recalculado]) => (
            <div key={titulo} className="tarjeta p-4">
              <div className="text-xs text-terciario">{titulo}</div>
              <div className="cifra text-marfil text-lg mt-1">{valor}</div>
              {recalculado && <div className="text-[10px] text-terciario mt-1 leading-snug">{NOTA_RECALCULADO_CORTE}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* Valor por acción desglosado por espacio */}
      <section id="r-por-espacio" className="mt-10 imp-seccion">
        <h2 className="font-titulo text-2xl mb-1">Qué parte de cada acción es cada espacio</h2>
        <p className="text-terciario text-xs mb-3">
          Cada acción vale {porAccionMostrado === null ? '—' : moneda(porAccionMostrado)}; así se reparte entre los espacios.
          {versionMostrada && ' '}
          {versionMostrada ? NOTA_RECALCULADO_CORTE : ''}
        </p>
        {porAccionMostrado === null ? (
          <p className="text-terciario text-sm">Falta capturar acciones_emitidas para repartir la acción.</p>
        ) : (
          <>
            <div className="flex h-4 rounded-full overflow-hidden bg-linea imp-barra" role="img" aria-label="Valor por acción por espacio">
              {g.porEspacio.filter((x) => x.valor > 0).map((x, i) => (
                <div key={x.espacio.id} title={`${x.espacio.nombre}: ${moneda(x.porAccion)}`} style={{ width: `${porcentajeSeguro(x.valor, totalSeguro)}%`, background: COLORES_ESPACIO[i % COLORES_ESPACIO.length] }} />
              ))}
            </div>
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-terciario text-left">
                  <th className="font-normal py-1">Espacio</th>
                  <th className="font-normal py-1 text-right">Inmobiliario</th>
                  <th className="font-normal py-1 text-right">Operativo</th>
                  <th className="font-normal py-1 text-right">Regalías</th>
                  <th className="font-normal py-1 text-right">Por acción</th>
                  <th className="font-normal py-1 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {g.porEspacio.filter((x) => x.valor !== 0).map((x, i) => (
                  <tr key={x.espacio.id} className="border-t border-linea">
                    <td className="py-1.5"><span className="inline-block w-2.5 h-2.5 rounded-full mr-2 imp-barra" style={{ background: COLORES_ESPACIO[i % COLORES_ESPACIO.length] }} />{x.espacio.nombre}</td>
                    <td className="cifra text-right text-arena">{moneda(accionesEf > 0 ? x.inmobiliario / accionesEf : 0)}</td>
                    <td className="cifra text-right text-arena">{moneda(accionesEf > 0 ? x.operativo / accionesEf : 0)}</td>
                    <td className="cifra text-right text-arena">{moneda(accionesEf > 0 ? x.regaliasValor / accionesEf : 0)}</td>
                    <td className="cifra text-right text-marfil imp-oro">{moneda(x.porAccion)}</td>
                    <td className="cifra text-right text-terciario">{totalValor > 0 ? porcentajeSeguro(x.valor, totalSeguro).toFixed(1) : '0.0'}%</td>
                  </tr>
                ))}
                <tr className="border-t border-linea font-medium">
                  <td className="py-1.5">Total</td><td /><td /><td />
                  <td className="cifra text-right text-oro imp-oro">{moneda(porAccionMostrado)}</td>
                  <td className="cifra text-right text-terciario">100%</td>
                </tr>
              </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Espacios */}
      <section id="r-espacios" className="mt-10 imp-seccion imp-salto">
        <h2 className="font-titulo text-2xl mb-3">Los espacios</h2>
        {espacios.length === 0 ? (
          <p className="text-terciario text-sm">Aún no hay espacios capturados.</p>
        ) : (
          <div className="space-y-2">
            {espacios.map((e) => {
              const r = g.porEspacio.find((x) => x.espacio.id === e.id)
              const { m2c, cos, pisos } = m2Construidos(e, datos?.Factores || [])
              const areaEstimada = cos !== null || pisos !== null
              // Los supuestos de las líneas vigentes: la letra chica que
              // responde el «¿de dónde sale?» del inversionista.
              const vigentes = lineasVigentes(
                (datos?.Finanzas_Lineas || []).filter((l) => String(l.espacio_id) === String(e.id)),
                escenarios.filter((x) => String(x.espacio_id) === String(e.id))
              )
              const supuestos = vigentes
                .filter((l) => String(l.supuesto || '').trim())
                .map((l) => `${l.concepto}: ${String(l.supuesto).trim()}`)
              return (
                <div key={e.id} className="tarjeta p-4">
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <div className="flex-1 min-w-[10rem]">
                      <span className="text-xs uppercase tracking-wide text-terciario mr-2">{nombreTipo(e.tipo)}</span>
                      <span className="font-titulo text-lg">{e.nombre}</span>
                      {e.descripcion && <p className="text-arena text-sm mt-1 leading-relaxed">{e.descripcion}</p>}
                    </div>
                    <div className="text-right">
                      <div className="cifra text-sm text-marfil">{e.m2 ? metros2(e.m2) : '—'} · superficie base</div>
                      {(() => { const c = confianzaEspacio(e); return (
                        <div className="text-[11px] text-terciario r-confianza">m² {nombreNivel(c.m2)} · posición {nombreNivel(c.posicion)}{c.fuente ? ` · ${c.fuente}` : ''}</div>
                      ) })()}
                      {areaEstimada ? (
                        <div className="text-xs text-terciario">≈ {metros2(Math.round(m2c))} construidos estimados</div>
                      ) : <div className="text-xs text-terciario">Área construida por confirmar</div>}
                      <div className="text-xs text-terciario capitalize">{nombreEstado(e.estado_desarrollo)}</div>
                    </div>
                    <div className="text-right w-36">
                      {r && (r.ingreso !== 0 || r.costo !== 0) && (
                        <div className="text-xs text-terciario leading-relaxed">
                          <div>ingreso <span className="cifra text-marfil">{moneda(r.ingreso)}</span></div>
                          <div>costo <span className="cifra text-marfil">{moneda(r.costo)}</span></div>
                        </div>
                      )}
                      <div className="text-xs text-terciario">utilidad anual</div>
                      <div className="cifra text-sm imp-oro text-oro">{r ? moneda(r.utilidad) : '—'}</div>
                    </div>
                  </div>
                  {supuestos.length > 0 && (
                    <p className="text-terciario text-[11px] mt-2 leading-relaxed border-t border-linea pt-2">
                      Supuestos: {supuestos.join(' · ')}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Escenarios activos */}
      {escenarios.length > 0 && (
        <section className="mt-8 imp-seccion">
          <h2 className="font-titulo text-2xl mb-3">Escenarios del modelo</h2>
          <div className="space-y-1.5">
            {escenarios.map((esc) => {
              const espacio = espacios.find((e) => String(e.id) === String(esc.espacio_id))
              const activo = normalizarId(esc.activo) === 'si'
              return (
                <div key={esc.id} className="flex items-center gap-3 text-sm">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${activo ? 'bg-salvia' : 'bg-linea'}`} />
                  <span className="text-marfil">{esc.nombre}</span>
                  <span className="text-terciario text-xs">
                    {espacio ? espacio.nombre : ''} · {activo ? 'considerado en las cifras' : 'alternativa'}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Consolidado de recintos y estructura financiera */}
      {planesValidados.length > 0 && (
        <section id="r-recintos" className="mt-10 imp-seccion">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-titulo text-2xl">Consolidado de recintos y estructura financiera (Deuda, DSCR y escenarios)</h2>
              <p className="text-terciario text-xs mt-1">
                Escenario activo: <b className="text-arena capitalize">{escenarioRecintos}</b>
                {accionesEmitidas > 0 ? ` · ${accionesEmitidas.toLocaleString('es-MX')} acciones emitidas` : ''}
              </p>
            </div>
            <div className="no-imprimir flex flex-wrap gap-1.5" role="group" aria-label="Escenario de recintos">
              {ESCENARIOS_LISTA.map(([claveEsc, etqEsc]) => (
                <button
                  key={claveEsc}
                  type="button"
                  className={escenarioRecintos === claveEsc ? 'boton-primario !px-3 !py-1.5 text-xs' : 'boton-secundario !px-3 !py-1.5 text-xs'}
                  onClick={() => setEscenarioRecintos(claveEsc)}
                  aria-pressed={escenarioRecintos === claveEsc}
                >
                  {etqEsc}
                </button>
              ))}
            </div>
          </div>

          {tieneErroresRecintos && (
            <p role="alert" className="text-ladrillo text-xs border border-ladrillo/40 rounded-lg p-3 mb-4">
              Revisar recintos: {[...(consolidadoRecintos?.errores || []), ...recintosLeidos.errores].join(' · ')}. No se consolida un total parcial.
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {[
              ['Valor inmobiliario total', tieneErroresRecintos ? '—' : moneda(consolidadoRecintos?.activo)],
              ['Saldo de deuda', tieneErroresRecintos ? '—' : moneda(consolidadoRecintos?.deuda)],
              ['Flujo anual libre', tieneErroresRecintos ? '—' : moneda(consolidadoRecintos?.libre)],
              ['DSCR consolidado', dscrConsolidado === null ? '—' : `${dscrConsolidado.toFixed(2)}×`],
              ['Valor neto por acción de recintos', valorPorAccionRecintos === null ? '—' : moneda(valorPorAccionRecintos)],
            ].map(([titulo, valor]) => (
              <div key={titulo} className="tarjeta p-3.5">
                <div className="text-[11px] text-terciario leading-tight">{titulo}</div>
                <div className="cifra text-marfil text-base mt-1 imp-oro">{valor}</div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-terciario text-left">
                  <th className="font-normal py-1.5">Recinto</th>
                  <th className="font-normal py-1.5 text-right">Área</th>
                  <th className="font-normal py-1.5 text-right">Deuda</th>
                  <th className="font-normal py-1.5 text-right">Flujo libre</th>
                  <th className="font-normal py-1.5 text-right">DSCR</th>
                  <th className="font-normal py-1.5 text-right">Valor neto</th>
                </tr>
              </thead>
              <tbody>
                {recintosLeidos.validos.map((item, idx) => {
                  const res = consolidadoRecintos?.recintos?.[idx]
                  const esp = espacios.find((e) => String(e.id) === String(item.fila.espacio_id))
                  const nombreRecinto = esp?.nombre || item.plan?.nombre || item.fila.espacio_id || `Recinto ${idx + 1}`
                  const conError = Boolean(res?.error)
                  const areaRecinto = !conError && Number.isFinite(res?.area) ? res.area : item.plan?.area
                  const dscrFila = !conError && Number.isFinite(res?.servicio) && res.servicio > 0 && Number.isFinite(res?.dscr)
                    ? `${res.dscr.toFixed(2)}×`
                    : '—'
                  return (
                    <tr key={item.fila.id || item.fila.espacio_id || idx} className="border-t border-linea">
                      <td className="py-2 pr-2">
                        <div className="text-marfil">{nombreRecinto}</div>
                        {conError && <div className="text-[11px] text-ladrillo">{res.error}</div>}
                      </td>
                      <td className="cifra text-right text-arena">{metros2(areaRecinto)}</td>
                      <td className="cifra text-right text-arena">{conError ? '—' : moneda(res?.deuda)}</td>
                      <td className="cifra text-right text-arena">{conError ? '—' : moneda(res?.libre)}</td>
                      <td className="cifra text-right text-arena">{dscrFila}</td>
                      <td className="cifra text-right text-marfil imp-oro">{conError ? '—' : moneda(res?.valor)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Rutas */}
      <section id="r-rutas" className="mt-10 imp-seccion">
        <h2 className="font-titulo text-2xl mb-3">Las rutas temáticas</h2>
        {rutas.length === 0 ? (
          <p className="text-terciario text-sm">Aún no hay rutas trazadas.</p>
        ) : (
          <div className="space-y-2">
            {rutas.map((r) => {
              const numParadas = paradas.filter((p) => String(p.ruta_id) === String(r.id)).length
              return (
                <div key={r.id} className="tarjeta p-4 flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full shrink-0 imp-barra" style={{ background: r.color || '#C9A45C' }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-marfil font-medium">{r.nombre}</div>
                    <div className="text-terciario text-xs">
                      {r.homenaje_a ? `Homenaje a ${r.homenaje_a}` : ''}
                      {r.artista_mural ? ` · mural de ${r.artista_mural}` : ''}
                    </div>
                  </div>
                  <div className="text-right text-xs text-terciario shrink-0">
                    {leerPuntos(r).length > 1 ? 'ruta peatonal trazada' : 'por trazar'}
                    {numParadas > 0 ? ` · ${numParadas} punto${numParadas === 1 ? '' : 's'} de interés` : ''}
                  </div>
                </div>
              )
            })}
          </div>
        )}
        <p className="text-terciario text-xs mt-3 leading-relaxed">
          Las rutas conectan los espacios sobre las calles del polígono, cada
          una en homenaje a una figura de la música o el arte, con murales de
          artistas sonorenses y mejoras urbanas gestionadas con el municipio.
        </p>
      </section>

      {/* Impacto territorial agregado por corredor */}
      {!versionMostrada && <ImpactoTerritorialPAC />}

      {/* Corredor operativo, CAM y Fideicomiso (Por Capas) */}
      <SeccionCorredorCam
        tramo={tramoCapas}
        onRecargar={() => setTramoCapas(leerTramoPuente())}
        onLimpiar={() => {
          limpiarTramoPuente()
          setTramoCapas(null)
        }}
      />

      {/* Tesis institucional, Foro Amalaya y cascada LP/GP */}
      <SeccionInstitucionalReporte datos={datos} />

      {/* Blindaje normativo, trámites y arbitraje 60% */}
      <SeccionBlindajeReporte />

      {/* Supuestos y fuentes */}
      <SupuestosYFuentes datos={datos} espacios={espacios} escenarios={escenarios} />

      {/* Pie */}
      <footer className="mt-12 pt-4 border-t border-linea text-center">
        <p className="text-terciario text-xs">
          {nombre} · board de control ·{' '}
          {ultimaSync ? `datos sincronizados ${fechaHora(ultimaSync)}` : 'datos del momento'}
        </p>
      </footer>
    </div>
  )
}

// ------------------------------------------------------------
// Impacto territorial agregado por corredor (careta pública estricta).
// ------------------------------------------------------------
function ImpactoTerritorialPAC() {
  const indicadorCalculado = INDICADORES_MACRO_HOJA3.find((i) => i.estado === 'calculado')
  const indicadoresPendientes = INDICADORES_MACRO_HOJA3.filter((i) => i.estado === 'pendiente_censo')

  return (
    <section id="r-impacto-suelo" className="mt-10 imp-seccion">
      <h2 className="font-titulo text-2xl mb-1">Impacto territorial agregado por corredor (estudio PAC)</h2>
      <p className="text-terciario text-xs mb-4 leading-relaxed">
        Promedio zonal: <b className="cifra text-marfil imp-oro">$5,919.54 → $7,985.46 / m² (+34.9%)</b> · {RESUMEN_PLUSVALIA_PAC.fuente}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
        <div className="tarjeta p-4">
          <div className="text-xs text-terciario">Valor promedio actual</div>
          <div className="cifra text-marfil text-lg mt-1">{formatoValorM2(RESUMEN_PLUSVALIA_PAC.valorActualM2)} / m²</div>
        </div>
        <div className="tarjeta p-4">
          <div className="text-xs text-terciario">Proyección Amalaya</div>
          <div className="cifra text-marfil text-lg mt-1 imp-oro">{formatoValorM2(RESUMEN_PLUSVALIA_PAC.valorAmalayaM2)} / m²</div>
        </div>
        <div className="tarjeta p-4">
          <div className="text-xs text-terciario">Incremento promedio</div>
          <div className="cifra text-salvia text-lg mt-1 imp-oro">
            +{formatoValorM2(RESUMEN_PLUSVALIA_PAC.incrementoM2)} / m² (+{RESUMEN_PLUSVALIA_PAC.incrementoPct}%)
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-terciario text-left">
              <th className="font-normal py-1.5 pr-2">Corredor</th>
              <th className="font-normal py-1.5 px-2 text-right">Catastral 2013–2027</th>
              <th className="font-normal py-1.5 px-2 text-right">Comercial 2027</th>
              <th className="font-normal py-1.5 px-2 text-right">Amalaya Conservador</th>
              <th className="font-normal py-1.5 px-2 text-right">Amalaya Base</th>
              <th className="font-normal py-1.5 pl-2 text-right">Amalaya Alto</th>
            </tr>
          </thead>
          <tbody>
            {CORREDORES_SUELO_PAC.map((c) => (
              <tr key={c.id} className="border-t border-linea">
                <td className="py-2 pr-2">
                  <div className="text-marfil">{c.nombre}</div>
                  <div className="text-[11px] text-terciario cifra">TCM 2013–2027: {c.tcm13_27Pct.toFixed(1)}%</div>
                </td>
                <td className="cifra text-right text-arena px-2 whitespace-nowrap">
                  <div>{formatoValorM2(c.cat2013, 0)} → {formatoValorM2(c.cat2027, 0)}</div>
                  <div className="text-[11px] text-terciario">2023: {formatoValorM2(c.cat2023, 0)}</div>
                </td>
                <td className="cifra text-right text-arena px-2 whitespace-nowrap">{formatoValorM2(c.com2027Base)}</td>
                <td className="cifra text-right text-arena px-2 whitespace-nowrap">{formatoValorM2(c.amalayaConservador)}</td>
                <td className="cifra text-right text-marfil px-2 whitespace-nowrap imp-oro">{formatoValorM2(c.amalayaBase)}</td>
                <td className="cifra text-right text-marfil pl-2 whitespace-nowrap">{formatoValorM2(c.amalayaAlto)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 tarjeta p-4 space-y-2.5">
        <div className="text-xs uppercase tracking-wide text-terciario">
          Indicadores macro del polígono (sin cifras estimadas sin censo)
        </div>
        {indicadorCalculado && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-linea pb-2">
            <span className="text-marfil font-medium">{indicadorCalculado.nombre}</span>
            <span className="cifra text-marfil imp-oro">
              {indicadorCalculado.actual} → {indicadorCalculado.amalaya}
            </span>
          </div>
        )}
        <ul className="space-y-1.5 text-xs">
          {indicadoresPendientes.map((ind) => (
            <li key={ind.id} className="flex flex-wrap items-center justify-between gap-2 text-arena">
              <span>· {ind.nombre}</span>
              <span className="text-terciario italic">Pendiente de censo</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ------------------------------------------------------------
// Corredor operativo, CAM y Fideicomiso importado desde Por Capas.
// 100% aislado de resumenGlobal() y de Finanzas_Lineas.
// ------------------------------------------------------------
function SeccionCorredorCam({ tramo, onRecargar, onLimpiar }) {
  const fmtPct = (v, dec = 1) =>
    typeof puenteCapas.formatoPorcentajePuente === 'function'
      ? puenteCapas.formatoPorcentajePuente(v, dec)
      : `${Number(v || 0).toFixed(dec)}%`
  const fmtDec = (v) =>
    typeof puenteCapas.formatoDecimalPuente === 'function'
      ? puenteCapas.formatoDecimalPuente(v)
      : String(v ?? '0')
  const fmtFecha = (iso) =>
    typeof puenteCapas.formatoFechaPuente === 'function'
      ? puenteCapas.formatoFechaPuente(iso)
      : String(iso || '—')

  return (
    <section id="r-corredor-cam" className="mt-10 imp-seccion">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div>
          <h2 className="font-titulo text-2xl">Corredor operativo, CAM y Fideicomiso (Por Capas)</h2>
          <p className="text-terciario text-xs mt-0.5">
            Referencia paramétrica local del navegador · independiente de los cálculos base y del valor por acción.
          </p>
        </div>
        <div className="no-imprimir flex flex-wrap items-center gap-2">
          <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={onRecargar}>
            Recargar tramo
          </button>
          {tramo && (
            <button type="button" className="boton-secundario !px-3 !py-1.5 text-xs" onClick={onLimpiar}>
              Limpiar tramo
            </button>
          )}
        </div>
      </div>

      {!tramo ? (
        <div className="tarjeta p-4 text-xs text-arena space-y-1">
          <p className="text-marfil font-medium">Sin tramo enviado desde Amalaya por capas en este navegador.</p>
          <p className="text-terciario">
            Para incluir aquí el desglose de CAPEX del tramo, operación CAM mensual/anual, autonomía solar, ingresos complementarios y ficha Fideicomiso, abre «Amalaya por capas» y pulsa «Enviar a Financiero y Reporte».
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-terciario">
            Tramo de <b className="cifra text-marfil">{tramo.tramo.longitudM} m</b> · separación cada <b className="cifra text-marfil">{tramo.tramo.separacionTotemM} m</b> · <b className="cifra text-marfil">{tramo.tramo.capas.length}</b> capas activas · <b className="cifra text-marfil">{tramo.parametros.localesAdheridos}</b> locales adheridos ({moneda(tramo.parametros.cuotaMensualCam)}/mes) · actualizado {fmtFecha(tramo.actualizadoEn)}
          </p>

          {tramo.tramo.capasDetalle.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Capas activas del corredor">
              {tramo.tramo.capasDetalle.map((c) => (
                <span key={c.id} className="text-[11px] rounded-full border border-linea px-2.5 py-0.5 text-arena">
                  {c.label}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div className="tarjeta p-3.5">
              <div className="text-[11px] text-terciario">CAPEX paramétrico</div>
              <div className="cifra text-marfil text-base mt-1 imp-oro">{moneda(tramo.resumen.capexTotal)}</div>
              <div className="text-[11px] text-terciario cifra mt-0.5">{moneda(tramo.resumen.capexPorMetro)}/m lineal</div>
            </div>
            <div className="tarjeta p-3.5">
              <div className="text-[11px] text-terciario">OPEX CAM (mensual / anual)</div>
              <div className="cifra text-marfil text-base mt-1">{moneda(tramo.resumen.camOpexMensual)} / mes</div>
              <div className="text-[11px] text-terciario cifra mt-0.5">{moneda(tramo.resumen.camOpexAnual)} / año</div>
            </div>
            <div className="tarjeta p-3.5">
              <div className="text-[11px] text-terciario">Ingresos + cuotas CAM</div>
              <div className="cifra text-marfil text-base mt-1">{moneda(tramo.resumen.camIngresosTotalesMensuales)} / mes</div>
              <div className="text-[11px] text-terciario cifra mt-0.5">{moneda(tramo.resumen.camIngresosTotalesAnuales)} / año</div>
            </div>
            <div className="tarjeta p-3.5">
              <div className="text-[11px] text-terciario">Balance operativo CAM</div>
              <div className={`cifra text-base mt-1 ${tramo.resumen.camBalanceAnual >= 0 ? 'text-salvia' : 'text-ladrillo'}`}>
                {moneda(tramo.resumen.camBalanceMensual)} / mes
              </div>
              <div className="text-[11px] text-terciario cifra mt-0.5">
                {moneda(tramo.resumen.camBalanceAnual)} / año · cobertura {fmtPct(tramo.resumen.camCoberturaOpexPct)}
              </div>
            </div>
            <div className="tarjeta p-3.5">
              <div className="text-[11px] text-terciario">Autonomía solar</div>
              <div className="cifra text-marfil text-base mt-1 imp-oro">{fmtPct(tramo.resumen.solarCoberturaPct)}</div>
              <div className="text-[11px] text-terciario mt-0.5">
                {fmtDec(tramo.resumen.solarGeneracionKwhDia)} / {fmtDec(tramo.resumen.solarDemandaKwhDia)} kWh/d · baterías {fmtDec(tramo.resumen.solarBancoBateriasKwh)} kWh
              </div>
            </div>
            <div className="tarjeta p-3.5">
              <div className="text-[11px] text-terciario">Ingresos complementarios</div>
              <div className="cifra text-marfil text-base mt-1 imp-oro">{moneda(tramo.resumen.complementariosTotalMensual)} / mes</div>
              <div className="text-[11px] text-terciario cifra mt-0.5">
                {moneda(tramo.resumen.complementariosTotalAnual)} / año · combinado {fmtPct(tramo.resumen.combinadoCoberturaOpexPct)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="tarjeta p-4 space-y-2">
              <div className="text-terciario uppercase tracking-wide text-[10px]">Reglas y beneficios del Fideicomiso PAC</div>
              <p className="text-marfil leading-relaxed">{tramo.fideicomiso.reglaActiva}</p>
              {tramo.fideicomiso.beneficios.length > 0 && (
                <ul className="space-y-1 text-arena border-t border-linea pt-2">
                  {tramo.fideicomiso.beneficios.map((b) => (
                    <li key={b.id}>
                      · <b className="text-marfil">{b.titulo}:</b> {b.regla}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="tarjeta p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-terciario uppercase tracking-wide text-[10px]">Criterios bancables (NADBank / EDGE)</span>
                <span className="cifra text-marfil font-medium imp-oro">
                  {tramo.fideicomiso.criteriosBancables.cubiertos} / {tramo.fideicomiso.criteriosBancables.total} ({fmtPct(tramo.fideicomiso.criteriosBancables.porcentaje, 0)})
                </span>
              </div>
              <div className="text-[11px] text-arena">
                Veredicto solar: <b className="text-marfil">{tramo.resumen.solarVeredicto}</b> · Balance combinado: <b className="cifra text-marfil">{moneda(tramo.resumen.combinadoBalanceAnual)}/año</b>
              </div>
              {tramo.fideicomiso.criteriosBancables.criterios.length > 0 && (
                <ul className="space-y-1 text-arena border-t border-linea pt-2">
                  {tramo.fideicomiso.criteriosBancables.criterios.map((c) => (
                    <li key={c.id}>
                      {c.met ? '✓' : '○'} <b className="text-marfil">{c.label}:</b>{' '}
                      {c.met
                        ? (c.matched.length ? `Cubierto (${c.matched.join(', ')})` : 'Cubierto')
                        : (c.detail || 'Pendiente')}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <p className="text-terciario text-[11px] leading-relaxed">
            {tramo.notas}
          </p>
        </div>
      )}
    </section>
  )
}

// ------------------------------------------------------------
// Supuestos y fuentes: de dónde sale cada número.
// ------------------------------------------------------------
function SupuestosYFuentes({ datos, espacios, escenarios }) {
  const parametros = (datos?.Config || []).filter((c) => /supuesto/i.test(String(c.notas || '')) && String(c.valor ?? '').trim() !== '' && !/^(mapa_geo|google_client_id|resumen_proyecto|nombre_proyecto)$/.test(String(c.clave)))
  const lineas = lineasVigentes(datos?.Finanzas_Lineas || [], escenarios)
  const porEspacio = espacios.map((e) => ({
    e,
    items: lineas.filter((l) => String(l.espacio_id) === String(e.id)).map((l) => ({ concepto: l.concepto, supuesto: String(l.supuesto || '').trim() })),
  })).filter((x) => x.items.length)
  const fuentes = (datos?.Conocimientos || []).filter((c) => String(c.fuente || '').trim())
  return (
    <section id="r-supuestos" className="mt-10 imp-seccion">
      <h2 className="font-titulo text-2xl mb-3">Supuestos y fuentes</h2>
      {porEspacio.length > 0 && (
        <div className="space-y-2">
          {porEspacio.map(({ e, items }) => (
            <div key={e.id} className="text-xs">
              <div className="text-marfil font-medium">{e.nombre}</div>
              <ul className="text-arena leading-relaxed">
                {items.map((it, i) => (
                  <li key={i}>· {it.concepto}: {it.supuesto || <span className="text-terciario italic">sin supuesto escrito</span>}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {parametros.length > 0 && (
        <div className="mt-4 text-xs">
          <div className="text-marfil font-medium mb-1">Parámetros del modelo (supuestos — editables)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 text-arena">
            {parametros.map((c) => <div key={c.clave} className="flex justify-between border-b border-linea py-0.5"><span>{c.clave}</span><span className="cifra">{String(c.valor)}</span></div>)}
          </div>
        </div>
      )}
      {fuentes.length > 0 && (
        <div className="mt-4 text-xs">
          <div className="text-marfil font-medium mb-1">Fuentes</div>
          <ul className="text-arena leading-relaxed">
            {fuentes.map((c) => <li key={c.id}>· {c.texto} — <span className="text-terciario">{c.fuente}</span></li>)}
          </ul>
        </div>
      )}
      <p className="text-terciario text-[11px] mt-4 leading-relaxed">
        Todas las cifras son proyecciones calculadas con estos supuestos; no son una promesa de rendimiento.
      </p>
    </section>
  )
}

// ------------------------------------------------------------
// Versiones congeladas (solo admin y máster). Congelar guarda en
// Drive una foto de los datos del Reporte; el inversionista ve la
// última congelada.
// ------------------------------------------------------------
// Las cifras que se congelan junto con los datos (antifallos).
function cifrasDe(g) {
  const v = g.valorPorAccion
  return {
    motor: 2, porAccion: v.porAccion, total: v.total, inmobiliario: v.inmobiliario, operativo: v.operativo, regalias: v.regalias,
    utilidadTotal: g.utilidadTotal, costoConstruccion: g.costoConstruccion,
    porEspacio: g.porEspacio.map((x) => ({ id: x.espacio.id, nombre: x.espacio.nombre, utilidad: x.utilidad, porAccion: x.porAccion })),
  }
}

function Versiones({ viendo, setViendo, versionMostrada, apiAccion, actualizar, versiones, cifras, nombre, modo }) {
  const [abierto, setAbierto] = useState(false)
  const [ocupado, setOcupado] = useState(null)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)
  const enHistorico = Boolean(viendo || versionMostrada)

  async function congelar() {
    if (enHistorico) {
      setError('Vuelve a la versión en vivo para congelar un corte nuevo')
      return
    }
    if (!window.confirm('¿Congelar el reporte tal como está ahora? El inversionista verá esta versión.')) return
    setOcupado('congelar'); setError(null)
    const inicio = Date.now()
    try {
      const activos_visuales = construirManifiestoVisualReporte({
        nombre,
        fechaCorte: new Date().toISOString(),
        modo,
        basePath: BASE,
      })
      const r = await apiAccion('congelarReporte', { cifras, activos_visuales })
      setAviso(`Versión ${r.fila.id} congelada.`)
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: 'reporte',
        tarea: 'congelar_reporte',
        duracionMs: Date.now() - inicio,
        exito: true,
        codigoError: 'OK',
      })
      await actualizar()
    } catch (e) {
      const mensaje = sanearErrorTecnico(e)
      setError(mensaje)
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: 'reporte',
        tarea: 'congelar_reporte',
        duracionMs: Date.now() - inicio,
        exito: false,
        error: e,
        codigoError: clasificarCodigoError(e, 'congelar_reporte'),
      })
    } finally { setOcupado(null) }
  }
  async function ver(v) {
    setOcupado(v.id); setError(null)
    const inicio = Date.now()
    try {
      const r = await apiAccion('verVersion', { id: v.id })
      setViendo({ version: r.version, datos: r.datos })
      setAbierto(false)
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: 'reporte',
        tarea: 'ver_version',
        duracionMs: Date.now() - inicio,
        exito: true,
        codigoError: 'OK',
      })
    } catch (e) {
      const mensaje = sanearErrorTecnico(e)
      setError(mensaje)
      registrarEventoTecnico({
        appVersion: VERSION_PORTAL_UI,
        pantalla: 'reporte',
        tarea: 'ver_version',
        duracionMs: Date.now() - inicio,
        exito: false,
        error: e,
        codigoError: clasificarCodigoError(e, 'ver_version'),
      })
    } finally { setOcupado(null) }
  }
  return (
    <div className="relative">
      <button className="text-xs text-arena hover:text-marfil flex items-center gap-1.5 px-2 py-1.5" onClick={() => setAbierto(!abierto)} aria-expanded={abierto}>
        <Snowflake size={13} /> Versiones{versiones.length ? ` (${versiones.length})` : ''}
      </button>
      {abierto && (
        <div className="absolute right-0 top-full mt-1 z-30 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-linea shadow-2xl p-3 text-sm" style={{ background: '#1C1613' }}>
          <div className="flex items-center mb-2">
            <span className="text-marfil flex-1">Versiones congeladas</span>
            <button onClick={() => setAbierto(false)} aria-label="Cerrar"><X size={14} /></button>
          </div>
          <button
            type="button"
            className="boton-secundario w-full !py-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={congelar}
            disabled={ocupado === 'congelar' || enHistorico}
            title={enHistorico ? 'Vuelve a la versión en vivo para congelar un corte nuevo' : undefined}
          >
            <span className="flex items-center justify-center gap-1.5"><Snowflake size={12} /> {ocupado === 'congelar' ? 'Congelando…' : 'Congelar esta versión'}</span>
          </button>
          {enHistorico && (
            <p className="text-terciario text-[11px] mt-1.5" role="status">
              Vuelve a la versión en vivo para congelar un corte nuevo
            </p>
          )}
          {aviso && <p className="text-salvia text-xs mt-2">{aviso}</p>}
          {error && <p className="text-ladrillo text-xs mt-2" role="alert">{error}</p>}
          <ul className="mt-2 space-y-1 max-h-60 overflow-y-auto">
            {[...versiones].reverse().map((v) => (
              <li key={v.id}>
                <button className={`w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-2 hover:bg-oro/10 ${viendo?.version?.id === v.id ? 'text-ambar' : 'text-arena'}`} onClick={() => ver(v)} disabled={ocupado === v.id}>
                  <FileText size={12} /> <span className="flex-1 truncate">{v.id} · {fechaHora(new Date(v.fecha))}</span>
                  <span className="text-terciario">{v.usuario}</span>
                </button>
              </li>
            ))}
            {versiones.length === 0 && <li className="text-terciario text-xs">Aún no hay versiones congeladas.</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
