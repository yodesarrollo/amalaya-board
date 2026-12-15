import { useState, useRef, useEffect, lazy, Suspense } from 'react'
import { X, Upload, FileText, Download, Plus, Check, Share2, ChevronLeft, ChevronRight, History, ArrowRight, Box, ExternalLink, Image, Lock, Globe } from 'lucide-react'
import { BASE } from '../config.js'
import { ARTISTAS_SONORA, FUENTE_RECINTO } from '../recintos.js'
import { usarDatos } from '../datos.jsx'
import { puedeEditarRol } from '../roles.js'
import { nombreTipo } from '../tipos.js'
import { confianzaEspacio, nombreNivel, NIVELES } from '../confianza.js'
import Factores, { EstadoGuardado } from './Factores.jsx'
import ImagenDrive from './ImagenDrive.jsx'
import { GLIFO_TIPO } from './Glifos.jsx'
import { m2Construidos, resumenEspacio } from '../calc.js'
import { nivelAvance, nombreEstado } from '../avance.js'
import { moneda, monedaCorta, fechaHora } from '../formato.js'
import { compartirCard } from '../compartir.js'
import { construirSintesisFicha } from '../ux-p1.js'

// ============================================================
// La ficha de un espacio: Factores | Fotos | Documentos |
// Conocimientos | Tareas. Se abre con el zoom del mapa.
// Solo se muestran las pestañas cuyos datos el servidor entregó
// al rol de la sesión (el filtrado real pasa en el servidor).
// ============================================================

import { BIBLIOTECA_3D, moduloDeEspacio } from '../modelos3d.js'
import { MODULOS, zonasDeEspacio } from '../territorio.js'
import { CUADRA_IDS, normalizarIdCuadra, resolverVinculo3DEspacio, urlIdentificar3D } from '../ficha-cuadra.js'
import { FORO_FICHA_OFICIAL, ACTIVOS_VISUALES_FORO } from '../foro-ficha.js'
const Recintos = lazy(() => import('./Recintos.jsx'))
const Biblioteca3D = lazy(() => import('./Biblioteca3D.jsx'))

const PESTANAS = [
  { clave: 'negocio', titulo: 'Negocio', requiere: 'Conocimientos' },
  { clave: 'factores', titulo: 'Factores', requiere: 'Factores' },
  { clave: 'fotos', titulo: 'Fotos', requiere: 'Archivos' },
  { clave: 'documentos', titulo: 'Documentos', requiere: 'Archivos' },
  { clave: 'conocimientos', titulo: 'Conocimientos', requiere: 'Conocimientos' },
  { clave: 'tareas', titulo: 'Tareas', requiere: 'Tareas' },
  { clave: 'historial', titulo: 'Historial', requiere: 'Historial' },
]

// ------------------------------------------------------------
// Representante: el artista de música regional que le pone cara
// al espacio. Vive como fila de `Archivos` con tipo='cara'
// (nombre = artista, file_id = su cara recortada en Drive), así
// que NO toca el contrato del Apps Script desplegado.
// ------------------------------------------------------------

// Candidatos iniciales (regional mexicano con raíz sonorense).
// Es solo el arranque de la lista: se puede escribir cualquier otro.
export const ARTISTAS_SEMILLA = ARTISTAS_SONORA.map(a => a.nombre)
export const CARAS_SEMILLA = Object.fromEntries(ARTISTAS_SONORA.map(a => [a.nombre, `local:${a.foto}`]))

// La cara vigente de un espacio: la última fila tipo='cara'.
export function caraDeEspacio(datos, espacioId) {
  const caras = (datos?.Archivos || []).filter(
    (a) => String(a.espacio_id) === String(espacioId) && String(a.tipo) === 'cara'
  )
  return caras.length ? caras[caras.length - 1] : null
}

// Iniciales para el medallón mientras no hay foto.
export function inicialesDe(nombre) {
  return String(nombre || '')
    .split(/\s+/)
    .filter((p) => p && !/^\(/.test(p))
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

export default function FichaEspacio({ espacio, onCerrar, onAnterior, onSiguiente, posicion, onIrFinanzas, onCrearTareaEspacio }) {
  const { sesion, datos, modo, editarFila } = usarDatos()
  const editable = modo !== 'demo' && puedeEditarRol(sesion?.rol)
  const [pestana, setPestana] = useState((datos?.Conocimientos || []).some(c => c.espacio_id === espacio.id && c.fuente === FUENTE_RECINTO) ? 'negocio' : 'factores')
  const sintesis = construirSintesisFicha(espacio, datos, sesion)

  function ejecutarProximaAccion() {
    const { destino, tipo } = sintesis.proximaAccion || {}
    if (!destino) return
    if (tipo === 'campo' || destino.startsWith('campo-')) {
      document.getElementById(destino)?.focus()
    } else if (tipo === 'seccion' && destino === 'finanzas') {
      onIrFinanzas ? onIrFinanzas() : setPestana('factores')
    } else {
      setPestana(destino)
    }
  }

  // Modelo 3D: el vínculo validado del Sheet manda; si no hay, el de la lámina puesta en su sitio.
  const zonasE = zonasDeEspacio(espacio)
  const deLamina = MODULOS.filter((m) => zonasE.includes(m.zona)).map((m) => m.modulo)
  const validado = BIBLIOTECA_3D ? moduloDeEspacio(datos?.Modelos3D || [], espacio.id) : null
  const modulosFicha = validado ? [validado] : (BIBLIOTECA_3D ? deLamina : [])
  const moduloId = modulosFicha[0] || null
  const visibles = [...PESTANAS.filter((p) => Array.isArray(datos?.[p.requiere])), ...(moduloId ? [{ clave: 'modelo3d', titulo: 'Modelo 3D' }] : [])]
  const activa = visibles.some((p) => p.clave === pestana) ? pestana : visibles[0]?.clave

  return (
    <div className="p-5 sm:p-6">
      {/* Encabezado de la ficha */}
      <div className="flex items-start gap-3">
        {onAnterior && (
          <button className="text-arena hover:text-marfil p-2 -m-1 mt-3" onClick={onAnterior} aria-label="Espacio anterior" title="Espacio anterior">
            <ChevronLeft size={20} />
          </button>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-xs uppercase tracking-wide text-terciario">{nombreTipo(espacio.tipo)}</div>
          <h3 className="font-titulo text-2xl mt-0.5 truncate">{espacio.nombre}</h3>
          {posicion && <div className="text-[11px] text-terciario">{posicion}</div>}
          <Confianza espacio={espacio} />
        </div>
        {onSiguiente && (
          <button className="text-arena hover:text-marfil p-2 -m-1" onClick={onSiguiente} aria-label="Espacio siguiente" title="Espacio siguiente">
            <ChevronRight size={20} />
          </button>
        )}
        <button
          className="text-arena hover:text-marfil p-2 -m-1 transition-colors duration-micro ease-casa"
          onClick={() => compartirCard({ titulo: espacio.nombre, subtitulo: nombreTipo(espacio.tipo), detalle: espacio.descripcion || '' })}
          aria-label="Compartir"
          title="Genera la card para tu historia"
        >
          <Share2 size={18} />
        </button>
        <button className="text-arena hover:text-marfil p-2 -m-2 transition-colors duration-micro ease-casa" onClick={onCerrar} aria-label="Cerrar">
          <X size={20} />
        </button>
      </div>

      <div className="tarjeta p-3 mt-4 space-y-2" data-ux="sintesis-ficha" aria-label="Síntesis rápida del espacio">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-marfil font-medium">{sintesis.tipo} · <span className="capitalize">{sintesis.etapa}</span></span>
          <span className="text-arena cifra">
            {sintesis.evidencia.fotos} fotos · {sintesis.evidencia.documentos} docs · {sintesis.evidencia.modelo3d ? '3D' : 'sin 3D'}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-terciario">
            Responsable:{' '}
            <strong className={sintesis.tieneResponsable ? 'text-marfil font-medium' : 'text-oro font-normal'}>
              {sintesis.responsable}
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-linea/60">
          <button
            type="button"
            className="text-xs text-oro hover:text-ambar inline-flex items-center gap-1"
            onClick={ejecutarProximaAccion}
          >
            <span>Siguiente paso: {sintesis.proximaAccion.texto}</span>
            <ArrowRight size={12} />
          </button>
          {onCrearTareaEspacio && (
            <button
              type="button"
              className="boton-secundario !px-2.5 !py-1 text-xs ml-auto inline-flex items-center gap-1"
              onClick={() => onCrearTareaEspacio(espacio)}
            >
              <Plus size={12} /> Crear tarea
            </button>
          )}
        </div>
      </div>

      <ResumenArriba espacio={espacio} />

      <Vinculo3DEspacio espacio={espacio} />

      {editable && <DeshacerPropio espacioId={espacio.id} />}

      {/* Datos base editables (los m² alimentan el valor por acción) */}
      <div className="grid grid-cols-2 gap-2 mt-4">
        <label className="block">
          <span className="text-xs text-arena">Superficie (m²)</span>
          <input
            id="campo-m2"
            type="number"
            className="campo !py-2 mt-1 cifra"
            value={espacio.m2 ?? ''}
            onChange={(e) => editarFila('Espacios', espacio.id, { m2: e.target.value })}
            disabled={!editable}
            placeholder="—"
          />
          <span className="block min-h-[1rem] mt-0.5"><EstadoGuardado tab="Espacios" id={espacio.id} /></span>
        </label>
        <label className="block">
          <span className="text-xs text-arena">Estado</span>
          <select
            className="campo !py-2 mt-1"
            value={nivelAvance(espacio.estado_desarrollo) ? nombreEstado(espacio.estado_desarrollo) : ''}
            onChange={(e) => editarFila('Espacios', espacio.id, { estado_desarrollo: e.target.value })}
            disabled={!editable}
          >
            <option value="" disabled>Por confirmar</option>
            {['idea', 'negociación', 'proyecto', 'obra', 'operando'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block mt-2">
        <span className="text-xs text-arena">Descripción</span>
        <textarea
          id="campo-descripcion"
          className="campo !py-2 mt-1 resize-none"
          rows={2}
          value={espacio.descripcion || ''}
          onChange={(e) => editarFila('Espacios', espacio.id, { descripcion: e.target.value })}
          disabled={!editable}
          placeholder={editable ? 'Qué es este espacio dentro de Amalaya…' : '—'}
        />
      </label>

      {editable && <Vinculo3DEditable espacio={espacio} onEditar={editarFila} />}

      <M2Construidos espacio={espacio} />
      <Llenado espacio={espacio} editable={editable} onIr={setPestana} onIrFinanzas={onIrFinanzas} />

      {String(espacio.id) === 'E-001' && Array.isArray(ACTIVOS_VISUALES_FORO) && ACTIVOS_VISUALES_FORO.length > 0 && (
        <div className="tarjeta p-3 mt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs uppercase tracking-wide text-oro font-semibold">
              Proyecto arquitectónico oficial · {FORO_FICHA_OFICIAL?.superficieConstruidaM2?.toLocaleString('es-MX') || '2,442'} m²
            </span>
            <span className="text-[11px] text-terciario cifra">
              {FORO_FICHA_OFICIAL?.aforoMaximoPie?.toLocaleString('es-MX') || '1,428'} pie · {FORO_FICHA_OFICIAL?.aforoButacas || '952'} butacas
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ACTIVOS_VISUALES_FORO.slice(0, 3).map((item) => (
              <a
                key={item.id}
                href={`${BASE}${item.archivo}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-lg overflow-hidden border border-linea bg-noche hover:border-oro transition-colors"
                title={item.titulo}
              >
                <img src={`${BASE}${item.archivo}`} alt={item.titulo} className="w-full h-20 object-cover" loading="lazy" />
                <div className="px-2 py-1 text-[10px] text-arena truncate">{item.titulo}</div>
              </a>
            ))}
          </div>
        </div>
      )}

      <Representante espacio={espacio} editable={editable} />

      {/* Pestañas */}
      <div className="flex gap-1 mt-5 border-b border-linea overflow-x-auto" role="tablist">
        {visibles.map((p) => (
          <button
            key={p.clave}
            role="tab"
            aria-selected={activa === p.clave}
            className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors duration-micro ease-casa
              ${activa === p.clave ? 'border-oro text-marfil' : 'border-transparent text-terciario hover:text-arena'}`}
            onClick={() => setPestana(p.clave)}
          >
            {p.titulo}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {activa === 'modelo3d' && moduloId && <Suspense fallback={<p>Cargando modelo…</p>}><Biblioteca3D moduloId={moduloId} soloModulos={modulosFicha} /></Suspense>}
        {activa === 'factores' && <Factores espacio={espacio} />}
        {activa === 'fotos' && <Fotos espacio={espacio} editable={editable} />}
        {activa === 'documentos' && <Documentos espacio={espacio} editable={editable} />}
        {activa === 'negocio' && <Suspense fallback={<p>Cargando negocio…</p>}><Recintos espacioId={espacio.id}/></Suspense>}
        {activa === 'conocimientos' && <Conocimientos espacio={espacio} editable={editable} />}
        {activa === 'tareas' && <Tareas espacio={espacio} editable={editable} />}
        {activa === 'historial' && <Historial espacio={espacio} />}
      </div>
    </div>
  )
}

// ------------------------------------------------------------
// m² construidos: la superficie que de verdad vale y cuesta
// (m² × COS × pisos, con los factores del espacio). El motor
// financiero usa este mismo número.
// ------------------------------------------------------------
function M2Construidos({ espacio }) {
  const { datos } = usarDatos()
  const { m2c, cos, pisos } = m2Construidos(espacio, datos?.Factores || [])
  if (cos === null && pisos === null) return (
    <p className="text-arena text-xs mt-2">Área construida por confirmar. El cálculo usa la superficie base.</p>
  )
  const partes = []
  if (cos !== null) partes.push(`COS ${cos}%`)
  if (pisos !== null) partes.push(`${pisos} pisos`)
  return (
    <p className="text-arena text-xs mt-2">
      ≈ <span className="cifra text-marfil">{Math.round(m2c).toLocaleString('es-MX')} m² construidos estimados</span>
      {' '}({partes.join(' × ')}) — con esto se calculan valor y costo.
    </p>
  )
}

// ------------------------------------------------------------
// Termómetro de llenado: qué ya está capturado y qué falta para
// que este espacio cuente completo en el reporte.
// ------------------------------------------------------------
function Llenado({ espacio, editable, onIr, onIrFinanzas }) {
  const { sesion, datos } = usarDatos()
  const puedePrivados = Boolean(puedeEditarRol(sesion?.rol))
  const id = String(espacio.id)
  const lineas = (datos?.Finanzas_Lineas || []).filter((l) => String(l.espacio_id) === id)
  // [nombre, hecho, adónde lleva el botón del «siguiente paso»]
  const pasos = [
    ['m²', Number(espacio.m2) > 0, 'campo-m2'],
    ['descripción', String(espacio.descripcion || '').trim() !== '', 'campo-descripcion'],
    ['factores', (datos?.Factores || []).some((f) => String(f.espacio_id) === id), 'factores'],
    ['un ingreso', lineas.some((l) => String(l.tipo).toLowerCase() === 'ingreso'), 'finanzas'],
    ['un costo', lineas.some((l) => String(l.tipo).toLowerCase() === 'costo'), 'finanzas'],
    ['una foto', (datos?.Archivos || []).some((a) => String(a.espacio_id) === id && a.tipo === 'foto' && (puedePrivados || !esArchivoPrivado(a))), 'fotos'],
  ]
  const siguiente = pasos.find(([, ok]) => !ok)
  const TEXTO_PASO = {
    'campo-m2': 'Captura los m² del espacio', 'campo-descripcion': 'Escribe qué es este espacio',
    factores: 'Agrega sus factores', finanzas: 'Captura sus líneas en Finanzas', fotos: 'Sube una foto',
  }
  function irAlPaso() {
    const destino = siguiente?.[2]
    if (!destino) return
    if (destino.startsWith('campo-')) document.getElementById(destino)?.focus()
    else if (destino === 'finanzas') onIrFinanzas ? onIrFinanzas() : onIr?.('factores')
    else onIr?.(destino)
  }
  const hechos = pasos.filter(([, ok]) => ok).length
  const faltan = pasos.filter(([, ok]) => !ok).map(([n]) => n)
  const completo = hechos === pasos.length
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs">
        <span className="uppercase tracking-wide text-terciario">Llenado del espacio</span>
        <span className={`cifra ${completo ? 'text-salvia' : 'text-arena'}`}>{hechos} de {pasos.length}</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-superficie overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-panel ease-casa ${completo ? 'bg-salvia' : 'bg-oro'}`}
          style={{ width: `${(hechos / pasos.length) * 100}%` }}
        />
      </div>
      {!completo && (
        <p className="text-terciario text-xs mt-1.5">Falta: {faltan.join(' · ')}.</p>
      )}
      {!completo && editable && siguiente && (
        <p className="text-xs mt-1 flex items-center gap-1.5">
          <span className="text-arena">Siguiente paso:</span>
          <button className="text-oro hover:text-ambar flex items-center gap-1" onClick={irAlPaso}>
            {TEXTO_PASO[siguiente[2]]} <ArrowRight size={12} />
          </button>
        </p>
      )}
    </div>
  )
}

// ------------------------------------------------------------
// Representante del espacio: elegir artista + subir su cara
// recortada. La cara elegida es el ícono del pin en el mapa.
// ------------------------------------------------------------
function Representante({ espacio, editable }) {
  const { datos, crearFila, editarFila, borrarFila, subirArchivo } = usarDatos()
  const cara = caraDeEspacio(datos, espacio.id)
  const [eligiendoOtro, setEligiendoOtro] = useState(false)
  const [nombreOtro, setNombreOtro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)
  const inputRef = useRef(null)

  const opciones = [...ARTISTAS_SEMILLA]
  if (cara?.nombre && !opciones.includes(cara.nombre)) opciones.unshift(cara.nombre)

  async function asignar(nombre) {
    setError(null)
    setEligiendoOtro(false)
    try {
      if (!nombre) {
        if (cara) await borrarFila('Archivos', cara.id)
        return
      }
      // Si el artista viene con cara empacada, sale de inmediato;
      // un nombre libre queda sin cara hasta que se suba una.
      const file_id = CARAS_SEMILLA[nombre] || ''
      if (cara) {
        editarFila('Archivos', cara.id, { nombre, file_id: file_id || cara.file_id })
      } else {
        await crearFila('Archivos', {
          espacio_id: espacio.id,
          tipo: 'cara',
          nombre,
          file_id,
          privado: 'no',
          fecha: new Date().toISOString().slice(0, 10),
        })
      }
    } catch (e) {
      setError(e.message)
    }
  }

  async function subirCara(ev) {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('La cara debe ser una imagen (PNG o JPG ya recortada).')
      return
    }
    setOcupado(true)
    setError(null)
    try {
      // Sube como foto normal y se reclasifica a 'cara' con el nombre
      // del artista; la cara anterior (si había) se retira para que
      // solo quede una vigente.
      const fila = await subirArchivo(espacio.id, file, false)
      editarFila('Archivos', fila.id, { tipo: 'cara', nombre: cara?.nombre || '' })
      if (cara) await borrarFila('Archivos', cara.id)
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="tarjeta p-3 mt-3">
      <div className="text-xs uppercase tracking-wide text-terciario">
        {String(cara?.file_id || '').startsWith('local:foro-') ||
        String(cara?.file_id || '').startsWith('local:estudios-') ||
        String(cara?.file_id || '').startsWith('local:estacionamiento-') ||
        String(cara?.file_id || '').startsWith('local:plaza-')
          ? 'Imagen principal del recinto'
          : 'Identidad propuesta · música sonorense'}
      </div>
      <div className="flex items-center gap-3 mt-2">
        {/* El medallón: cara recortada (con la insignia del tipo de
            espacio encima), o iniciales mientras no hay foto */}
        {cara?.file_id ? (
          <span className="relative shrink-0">
            <span className="block w-14 h-14 rounded-full overflow-hidden border-2 border-oro bg-noche">
              <ImagenDrive fileId={cara.file_id} sz="w200" alt={cara.nombre} className="w-full h-full object-cover" />
            </span>
            {(() => {
              const Glifo = GLIFO_TIPO[String(espacio.tipo).toLowerCase()] || GLIFO_TIPO.otro
              return (
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center bg-oro border border-noche/60 shadow">
                  <span className="text-noche"><Glifo size={13} /></span>
                </span>
              )
            })()}
          </span>
        ) : (
          <span className="w-14 h-14 rounded-full border-2 border-dashed border-oro/60 shrink-0 flex items-center justify-center bg-superficie">
            <span className="font-cartel text-oro text-lg tracking-wide">{cara ? inicialesDe(cara.nombre) : '?'}</span>
          </span>
        )}

        <div className="flex-1 min-w-0 space-y-2">
          {!eligiendoOtro ? (
            <select
              className="campo !py-2"
              value={cara?.nombre || ''}
              disabled={!editable || ocupado}
              onChange={(e) => {
                const v = e.target.value
                if (v === '__otro') { setEligiendoOtro(true); setNombreOtro('') } else asignar(v)
              }}
            >
              <option value="">— sin representante todavía —</option>
              {opciones.map((n) => <option key={n} value={n}>{n}</option>)}
              <option value="__otro">Otro artista sonorense…</option>
            </select>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(ev) => { ev.preventDefault(); if (nombreOtro.trim()) asignar(nombreOtro.trim()) }}
            >
              <input
                className="campo !py-2 flex-1"
                value={nombreOtro}
                onChange={(e) => setNombreOtro(e.target.value)}
                placeholder="Nombre del artista sonorense…"
                autoFocus
              />
              <button type="submit" className="boton-primario !px-3 !py-2" disabled={!nombreOtro.trim()} aria-label="Asignar">
                <Check size={14} />
              </button>
              <button type="button" className="boton-secundario !px-3 !py-2" onClick={() => setEligiendoOtro(false)} aria-label="Cancelar">
                <X size={14} />
              </button>
            </form>
          )}

          {editable && cara && (
            <>
              <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={subirCara} />
              <button className="boton-secundario !px-3 !py-1.5 text-xs" onClick={() => inputRef.current?.click()} disabled={ocupado}>
                <span className="flex items-center gap-1.5">
                  <Upload size={12} /> {ocupado ? 'Subiendo…' : cara.file_id ? 'Cambiar la cara' : 'Subir cara recortada'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
      <p className="text-terciario text-[11px] mt-2 leading-snug">
        Referencia creativa propuesta, sin participación ni respaldo confirmado. La cara del artista identifica el espacio en el mapa.
      </p>
      {error && <p className="text-ladrillo text-xs mt-1" role="alert">{error}</p>}
    </div>
  )
}

// ------------------------------------------------------------
// UX-19 & UX-20: clasificación del expediente por nombre/extensión/tipo,
// marca de versión vigente por categoría y estado real de subida.
// ------------------------------------------------------------
export const FILTROS_EXPEDIENTE = Object.freeze([
  'Todos',
  'Modelos',
  'Planos',
  'Fotos',
  'Contratos',
  'Reportes',
])

export const DESTINO_SUBIDA = Object.freeze({
  publico: 'Público del espacio',
  privado: 'Privado · solo equipo autorizado',
})

export const ETAPAS_SUBIDA = Object.freeze([
  'Preparando…',
  'Enviando…',
  'Registrando…',
])

const EXTS_MODELOS = new Set(['glb', 'gltf', 'obj', 'mtl', 'fbx', 'skp', 'rvt', 'ifc', '3ds', 'dae', 'stl', 'blend', 'ply', '3dm', 'usdz'])
const EXTS_PLANOS = new Set(['dwg', 'dxf', 'svg', 'dgn'])
const EXTS_REPORTES = new Set(['xlsx', 'xls', 'csv', 'pptx', 'ppt'])
const EXTS_FOTOS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'avif', 'bmp', 'tif', 'tiff'])

function normalizarTextoArchivo(v) {
  return String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function formatearTamanoArchivo(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n < 0) return '—'
  if (n === 0) return '0 KB'
  if (n < 1024 * 1024) {
    const kb = n / 1024
    return kb < 10 ? `${kb.toFixed(1)} KB` : `${Math.round(kb)} KB`
  }
  const mb = n / (1024 * 1024)
  return mb >= 10 ? `${mb.toFixed(0)} MB` : `${mb.toFixed(1)} MB`
}

export function esArchivoPrivado(archivo) {
  const p = String(archivo?.privado ?? '').trim().toLowerCase()
  if (['si', 'sí', 'true', '1'].includes(p)) return true
  if (['no', 'false', '0'].includes(p)) return false
  return normalizarTextoArchivo(archivo?.tipo) !== 'foto'
}

export function clasificarArchivoExpediente(archivo) {
  const tipo = normalizarTextoArchivo(archivo?.tipo)
  const nombre = normalizarTextoArchivo(archivo?.nombre)
  const extMatch = nombre.match(/\.([a-z0-9]{1,8})$/)
  const ext = extMatch ? extMatch[1] : ''

  if (/^modelo/.test(tipo) || tipo === '3d' || tipo === 'modelo3d') return 'Modelos'
  if (/^plano/.test(tipo) || tipo === 'cad') return 'Planos'
  if (/^contrato/.test(tipo) || tipo === 'legal' || tipo === 'convenio') return 'Contratos'
  if (/^reporte/.test(tipo) || tipo === 'informe') return 'Reportes'

  if (EXTS_MODELOS.has(ext)) return 'Modelos'
  if (EXTS_PLANOS.has(ext)) return 'Planos'
  if (tipo === 'foto' || tipo === 'fotos' || tipo === 'imagen') return 'Fotos'

  if (/\b(contrato|contratos|convenio|escritura|arrendamiento|compraventa|comodato|acuerdo|legal|poder|licencia|permiso)\b/.test(nombre)) {
    return 'Contratos'
  }
  if (/(plano|planta|corte|alzado|fachada|azotea|lotificacion|levantamiento|topograf|arquitecton|estructural|lamina|croquis)/.test(nombre)) {
    return 'Planos'
  }
  if (/(modelo|volumetria|maqueta|\bbim\b|\b3d\b)/.test(nombre)) {
    return 'Modelos'
  }
  if (EXTS_REPORTES.has(ext) || /(reporte|informe|resumen|balance|presupuesto|cotizacion|corrida|financier|avance|memoria|estudio|diagnostico|minuta|dictamen|presentacion)/.test(nombre)) {
    return 'Reportes'
  }
  if (EXTS_FOTOS.has(ext) || /(foto|fotograf)/.test(nombre)) {
    return 'Fotos'
  }
  return 'General'
}

function claveFechaArchivo(fecha) {
  const s = String(fecha || '').trim()
  if (!s) return 0
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const t = Date.parse(`${s}T00:00:00Z`)
    return Number.isFinite(t) ? t : 0
  }
  const t = Date.parse(s)
  return Number.isFinite(t) ? t : 0
}

export function prepararExpedienteEspacio(archivos, espacioId, { incluirPrivados = true } = {}) {
  const id = String(espacioId ?? '')
  const lista = (Array.isArray(archivos) ? archivos : [])
    .filter((a) => {
      if (!a || String(a.espacio_id) !== id) return false
      if (!incluirPrivados && esArchivoPrivado(a)) return false
      const t = normalizarTextoArchivo(a.tipo)
      return t !== 'cara' && t !== 'render360'
    })
    .map((archivo, idx) => ({
      archivo,
      idx,
      categoria: clasificarArchivoExpediente(archivo),
      privado: esArchivoPrivado(archivo),
      fechaClave: claveFechaArchivo(archivo.fecha),
    }))

  const ganadorPorCat = new Map()
  for (const item of lista) {
    const actual = ganadorPorCat.get(item.categoria)
    if (
      !actual ||
      item.fechaClave > actual.fechaClave ||
      (item.fechaClave === actual.fechaClave && item.idx > actual.idx)
    ) {
      ganadorPorCat.set(item.categoria, item)
    }
  }

  const conteos = { Todos: lista.length, Modelos: 0, Planos: 0, Fotos: 0, Contratos: 0, Reportes: 0 }
  const items = lista
    .map((item) => {
      if (item.categoria in conteos) conteos[item.categoria]++
      return {
        ...item,
        vigente: ganadorPorCat.get(item.categoria)?.idx === item.idx,
      }
    })
    .sort((a, b) => (b.fechaClave - a.fechaClave) || (b.idx - a.idx))

  return { items, conteos }
}

function esperarPintado() {
  return new Promise((resolve) => setTimeout(resolve, 30))
}

function useSubidaEspacio({ espacioId, privado, soloImagen = false, subirArchivo }) {
  const [subida, setSubida] = useState(null)
  const [error, setError] = useState(null)
  const subiendo = subida?.estado === 'curso'

  async function manejarArchivo(file) {
    if (!file) return
    const destino = privado ? DESTINO_SUBIDA.privado : DESTINO_SUBIDA.publico
    const base = {
      nombre: file.name || 'archivo',
      tamano: formatearTamanoArchivo(file.size),
      destino,
    }
    setError(null)
    if (soloImagen && !String(file.type || '').startsWith('image/')) {
      setSubida({ ...base, etapa: ETAPAS_SUBIDA[0], estado: 'error' })
      setError('Ese archivo no es una imagen. Para PDFs y documentos usa la pestaña Documentos.')
      return
    }
    if (Number(file.size) > 10 * 1024 * 1024) {
      setSubida({ ...base, etapa: ETAPAS_SUBIDA[0], estado: 'error' })
      setError('El archivo pesa más de 10 MB. Usa una versión más ligera.')
      return
    }

    setSubida({ ...base, etapa: ETAPAS_SUBIDA[0], estado: 'curso' })
    try {
      if (typeof file.slice === 'function') {
        await file.slice(0, 16).arrayBuffer()
      }
      await esperarPintado()
      setSubida({ ...base, etapa: ETAPAS_SUBIDA[1], estado: 'curso' })
      await subirArchivo(espacioId, file, privado)
      setSubida({ ...base, etapa: ETAPAS_SUBIDA[2], estado: 'curso' })
      await esperarPintado()
      setSubida({ ...base, etapa: ETAPAS_SUBIDA[2], estado: 'completado' })
    } catch (e) {
      setSubida((prev) => (prev ? { ...prev, estado: 'error' } : null))
      setError(e.message)
    }
  }

  return { subida, subiendo, error, setError, manejarArchivo }
}

function EstadoSubidaArchivo({ subida, privado }) {
  const destino = subida?.destino || (privado ? DESTINO_SUBIDA.privado : DESTINO_SUBIDA.publico)
  if (!subida) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-terciario" data-ux="destino-subida">
        {privado ? <Lock size={12} className="text-oro shrink-0" aria-hidden="true" /> : <Globe size={12} className="text-salvia shrink-0" aria-hidden="true" />}
        <span>Destino al subir: <strong className="text-arena font-medium">{destino}</strong></span>
      </div>
    )
  }

  const idxEtapa = Math.max(0, ETAPAS_SUBIDA.indexOf(subida.etapa))
  return (
    <div className="tarjeta p-3 space-y-2" role="status" aria-live="polite" data-ux="estado-subida">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm text-marfil truncate">{subida.nombre}</div>
          <div className="text-xs text-terciario cifra">{subida.tamano}</div>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] border ${privado ? 'border-oro/50 text-oro' : 'border-salvia/50 text-salvia'}`}>
          {subida.destino}
        </span>
      </div>
      <ol className="flex flex-wrap items-center gap-1.5 text-[11px]" aria-label="Etapas de subida">
        {ETAPAS_SUBIDA.map((etapa, i) => {
          const completada = subida.estado === 'completado' || (subida.estado === 'curso' && i < idxEtapa)
          const activa = subida.estado === 'curso' && i === idxEtapa
          return (
            <li
              key={etapa}
              className={`rounded-full px-2 py-0.5 border ${
                completada
                  ? 'border-salvia/60 text-salvia'
                  : activa
                    ? 'border-oro text-oro font-medium'
                    : 'border-linea text-terciario'
              }`}
            >
              {etapa}
            </li>
          )
        })}
      </ol>
      {subida.estado === 'completado' && (
        <div className="text-xs text-salvia">Listo · registrado en {subida.destino}.</div>
      )}
    </div>
  )
}

// ------------------------------------------------------------
// Fotos: con enlace público (el board las pinta directo).
// ------------------------------------------------------------
function Fotos({ espacio, editable }) {
  const { sesion, datos, subirArchivo } = usarDatos()
  const puedePrivados = Boolean(puedeEditarRol(sesion?.rol))
  const inputRef = useRef(null)
  const { subida, subiendo, error, manejarArchivo } = useSubidaEspacio({
    espacioId: espacio.id,
    privado: false,
    soloImagen: true,
    subirArchivo,
  })

  const fotos = (datos?.Archivos || []).filter(
    (a) => String(a.espacio_id) === String(espacio.id) && a.tipo === 'foto' && (!esArchivoPrivado(a) || puedePrivados)
  )

  async function alElegir(ev) {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    await manejarArchivo(file)
  }

  return (
    <div className="space-y-3" data-ux="fotos-espacio">
      {fotos.length === 0 && (
        <p className="text-terciario text-sm">
          Aún no hay fotos de este espacio.{editable ? ' Sube la primera.' : ''}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {fotos.map((a) => (
          <ImagenDrive
            key={a.id}
            fileId={a.file_id}
            sz="w400"
            alt={a.nombre}
            className="w-full aspect-square object-cover rounded-xl border border-linea"
          />
        ))}
      </div>
      {editable && (
        <div className="space-y-2">
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={alElegir} />
          <EstadoSubidaArchivo subida={subida} privado={false} />
          <button className="boton-secundario w-full text-sm" onClick={() => inputRef.current?.click()} disabled={subiendo}>
            <span className="flex items-center justify-center gap-1.5">
              <Upload size={14} /> {subiendo ? subida.etapa : 'Subir foto'}
            </span>
          </button>
        </div>
      )}
      {error && <p className="text-ladrillo text-sm" role="alert">{error}</p>}
      <p className="text-terciario text-xs leading-relaxed">
        Las fotos quedan en Drive → AMALAYA → Espacio {espacio.id}, con enlace
        para que el board pueda mostrarlas.
      </p>
    </div>
  )
}

// ------------------------------------------------------------
// Documentos: expediente con filtros, versión vigente y archivos
// privados en Drive (entregados solo a roles de trabajo).
// ------------------------------------------------------------
function Documentos({ espacio, editable }) {
  const { sesion, datos, subirArchivo, verArchivo } = usarDatos()
  const puedePrivados = Boolean(puedeEditarRol(sesion?.rol))
  const [filtro, setFiltro] = useState('Todos')
  const [abriendo, setAbriendo] = useState(null)
  const inputRef = useRef(null)
  const { subida, subiendo, error, setError, manejarArchivo } = useSubidaEspacio({
    espacioId: espacio.id,
    privado: true,
    soloImagen: false,
    subirArchivo,
  })

  const { items: expediente, conteos } = prepararExpedienteEspacio(datos?.Archivos, espacio.id, { incluirPrivados: puedePrivados })
  const visibles = filtro === 'Todos'
    ? expediente
    : expediente.filter((item) => item.categoria === filtro)

  async function alElegir(ev) {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    await manejarArchivo(file)
  }

  async function abrir(a) {
    if (esArchivoPrivado(a) && !puedePrivados) {
      setError('Tu rol no puede abrir documentos privados.')
      return
    }
    setAbriendo(a.id)
    setError(null)
    try {
      const fid = String(a.file_id || '')
      if (fid.startsWith('local:') || /^https?:\/\//.test(fid)) {
        const liga = document.createElement('a')
        liga.href = fid.startsWith('local:') ? `${BASE}caras/${fid.slice(6)}` : fid
        liga.download = a.nombre || 'archivo'
        liga.target = '_blank'
        liga.rel = 'noreferrer'
        liga.click()
        return
      }
      const r = await verArchivo(a.file_id)
      const bytes = Uint8Array.from(atob(r.base64), (c) => c.charCodeAt(0))
      const blob = new Blob([bytes], { type: r.mime })
      const url = URL.createObjectURL(blob)
      const liga = document.createElement('a')
      liga.href = url
      liga.download = r.nombre
      liga.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch (e) {
      setError(e.message)
    } finally {
      setAbriendo(null)
    }
  }

  return (
    <div className="space-y-3" data-ux="expediente-documentos">
      {expediente.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar expediente por tipo">
          {FILTROS_EXPEDIENTE.map((cat) => {
            const activo = filtro === cat
            const n = conteos[cat] || 0
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={activo}
                onClick={() => setFiltro(cat)}
                className={`rounded-full px-2.5 py-1 text-xs border transition-colors duration-micro ease-casa inline-flex items-center gap-1 ${
                  activo
                    ? 'border-oro bg-oro text-noche font-medium'
                    : 'border-linea text-arena hover:text-marfil hover:border-arena'
                }`}
              >
                <span>{cat}</span>
                {n > 0 && <span className="cifra text-[11px] opacity-80">({n})</span>}
              </button>
            )
          })}
        </div>
      )}
      {expediente.length === 0 && (
        <p className="text-terciario text-sm">
          Aún no hay documentos.{editable ? ' Sube el primero (PDF, plano, contrato…).' : ''}
        </p>
      )}
      {expediente.length > 0 && visibles.length === 0 && (
        <div className="tarjeta p-3 flex items-center justify-between gap-2 text-xs text-terciario">
          <span>No hay archivos en {filtro}.</span>
          <button type="button" className="text-oro hover:text-ambar" onClick={() => setFiltro('Todos')}>
            Ver todos
          </button>
        </div>
      )}
      {visibles.map((item) => {
        const a = item.archivo
        const Icono = item.categoria === 'Fotos' ? Image : FileText
        return (
          <div key={a.id || `${item.idx}-${a.nombre}`} className="tarjeta p-3 flex items-center gap-3">
            <Icono size={18} className="text-oro shrink-0" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <div className="text-sm text-marfil truncate">{a.nombre}</div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-terciario mt-1">
                <span>{a.fecha || 'Sin fecha'}</span>
                {item.vigente && (
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-medium border border-salvia/60 text-salvia">
                    Vigente
                  </span>
                )}
                <span className="rounded-full px-2 py-0.5 text-[11px] border border-linea text-arena">
                  {item.categoria === 'General' ? 'Documento' : item.categoria}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] border ${
                    item.privado ? 'border-oro/50 text-oro' : 'border-salvia/50 text-salvia'
                  }`}
                >
                  {item.privado ? 'Privado' : 'Público'}
                </span>
              </div>
            </div>
            <button
              className="text-arena hover:text-marfil disabled:opacity-40 disabled:cursor-not-allowed p-2 transition-colors duration-micro ease-casa"
              onClick={() => abrir(a)}
              disabled={abriendo === a.id || (item.privado && !puedePrivados)}
              aria-label={item.privado && !puedePrivados ? `Documento privado ${a.nombre || 'archivo'} (solo roles de trabajo)` : `Descargar ${a.nombre || 'archivo'}`}
              title={item.privado && !puedePrivados ? 'Solo roles de trabajo' : 'Descargar'}
            >
              <Download size={16} className={abriendo === a.id ? 'animate-pulse' : ''} />
            </button>
          </div>
        )
      })}
      {editable && (
        <div className="space-y-2">
          <input ref={inputRef} type="file" className="hidden" onChange={alElegir} />
          <EstadoSubidaArchivo subida={subida} privado={true} />
          <button className="boton-secundario w-full text-sm" onClick={() => inputRef.current?.click()} disabled={subiendo}>
            <span className="flex items-center justify-center gap-1.5">
              <Upload size={14} /> {subiendo ? subida.etapa : 'Subir documento'}
            </span>
          </button>
        </div>
      )}
      {error && <p className="text-ladrillo text-sm" role="alert">{error}</p>}
      <p className="text-terciario text-xs leading-relaxed">
        Los documentos quedan SIN compartir en Drive: solo se entregan aquí,
        con código válido y rol de trabajo.
      </p>
    </div>
  )
}

// ------------------------------------------------------------
// Conocimientos: lo que sabemos / lo que nos falta.
// ------------------------------------------------------------
function Conocimientos({ espacio, editable }) {
  const { datos, crearFila, editarFila, borrarFila } = usarDatos()
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState('nos falta')
  const [error, setError] = useState(null)

  const filas = (datos?.Conocimientos || []).filter(
    (c) => String(c.espacio_id) === String(espacio.id) && c.fuente !== FUENTE_RECINTO
  )

  async function agregar(ev) {
    ev.preventDefault()
    if (!texto.trim()) return
    setError(null)
    try {
      await crearFila('Conocimientos', {
        espacio_id: espacio.id,
        texto: texto.trim(),
        estado,
        fuente: '',
      })
      setTexto('')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="space-y-3">
      {filas.length === 0 && (
        <p className="text-terciario text-sm">
          Aquí se apunta lo que ya sabemos de este espacio y lo que nos falta averiguar.
        </p>
      )}
      {filas.map((c) => {
        const sabemos = String(c.estado).toLowerCase().includes('sabemos')
        return (
          <div key={c.id} className="tarjeta p-3 flex items-start gap-3">
            <button
              className={`shrink-0 text-xs rounded-full px-2 py-0.5 border transition-colors duration-micro ease-casa
                ${sabemos ? 'border-salvia text-salvia' : 'border-oro text-oro'}
                ${editable ? '' : 'pointer-events-none'}`}
              onClick={() => editable && editarFila('Conocimientos', c.id, { estado: sabemos ? 'nos falta' : 'lo sabemos' })}
              title={editable ? 'Cambiar estado' : undefined}
            >
              {sabemos ? 'lo sabemos' : 'nos falta'}
            </button>
            <p className="flex-1 text-sm text-marfil leading-relaxed">{c.texto}</p>
            {editable && (
              <button className="text-terciario hover:text-ladrillo p-1 transition-colors duration-micro ease-casa" onClick={() => borrarFila('Conocimientos', c.id).catch((e) => setError(e.message))} aria-label="Borrar">
                <X size={14} />
              </button>
            )}
          </div>
        )
      })}
      {editable && (
        <form className="flex gap-2" onSubmit={agregar}>
          <select className="campo !py-2 !w-auto" value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="nos falta">nos falta</option>
            <option value="lo sabemos">lo sabemos</option>
          </select>
          <input className="campo !py-2 flex-1" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej. planos y medidas del local" />
          <button type="submit" className="boton-primario !px-3 !py-2" disabled={!texto.trim()} aria-label="Agregar">
            <Plus size={16} />
          </button>
        </form>
      )}
      {error && <p className="text-ladrillo text-sm" role="alert">{error}</p>}
    </div>
  )
}

// ------------------------------------------------------------
// Tareas del espacio, con palomita.
// ------------------------------------------------------------
function Tareas({ espacio, editable }) {
  const { datos, crearFila, editarFila, borrarFila } = usarDatos()
  const [texto, setTexto] = useState('')
  const [responsable, setResponsable] = useState('')
  const [error, setError] = useState(null)

  const filas = (datos?.Tareas || []).filter(
    (t) => String(t.espacio_id) === String(espacio.id)
  )
  const pendientes = filas.filter((t) => String(t.hecho).toLowerCase() !== 'si')
  const hechas = filas.filter((t) => String(t.hecho).toLowerCase() === 'si')

  async function agregar(ev) {
    ev.preventDefault()
    if (!texto.trim()) return
    setError(null)
    try {
      await crearFila('Tareas', {
        espacio_id: espacio.id,
        texto: texto.trim(),
        responsable: responsable.trim(),
        fecha: new Date().toISOString().slice(0, 10),
        hecho: 'no',
      })
      setTexto('')
    } catch (e) {
      setError(e.message)
    }
  }

  function Fila({ t }) {
    const hecha = String(t.hecho).toLowerCase() === 'si'
    return (
      <div className="tarjeta p-3 flex items-center gap-3">
        <button
          className={`shrink-0 w-6 h-6 rounded-md border flex items-center justify-center transition-colors duration-micro ease-casa
            ${hecha ? 'bg-salvia border-salvia text-noche' : 'border-linea hover:border-arena'}
            ${editable ? '' : 'pointer-events-none'}`}
          onClick={() => editable && editarFila('Tareas', t.id, { hecho: hecha ? 'no' : 'si' })}
          aria-label={hecha ? 'Marcar pendiente' : 'Marcar hecha'}
        >
          {hecha && <Check size={14} />}
        </button>
        <div className="flex-1 min-w-0">
          <p className={`text-sm leading-snug ${hecha ? 'text-terciario line-through' : 'text-marfil'}`}>{t.texto}</p>
          <p className="text-xs text-terciario mt-0.5">
            {t.responsable || 'sin responsable'}{t.fecha ? ` · ${t.fecha}` : ''}
          </p>
        </div>
        {editable && (
          <button className="text-terciario hover:text-ladrillo p-1 transition-colors duration-micro ease-casa" onClick={() => borrarFila('Tareas', t.id).catch((e) => setError(e.message))} aria-label="Borrar">
            <X size={14} />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {filas.length === 0 && (
        <p className="text-terciario text-sm">
          Sin tareas para este espacio.{editable ? ' Agrega la primera.' : ''}
        </p>
      )}
      {pendientes.map((t) => <Fila key={t.id} t={t} />)}
      {hechas.length > 0 && (
        <details>
          <summary className="text-terciario text-xs cursor-pointer">{hechas.length} hecha(s)</summary>
          <div className="space-y-2 mt-2">{hechas.map((t) => <Fila key={t.id} t={t} />)}</div>
        </details>
      )}
      {editable && (
        <form className="space-y-2" onSubmit={agregar}>
          <input className="campo !py-2" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Qué hay que hacer…" />
          <div className="flex gap-2">
            <input className="campo !py-2 flex-1" value={responsable} onChange={(e) => setResponsable(e.target.value)} placeholder="Responsable" />
            <button type="submit" className="boton-primario !px-4 !py-2 text-sm" disabled={!texto.trim()}>Agregar</button>
          </div>
        </form>
      )}
      {error && <p className="text-ladrillo text-sm" role="alert">{error}</p>}
    </div>
  )
}

// ------------------------------------------------------------
// Resumen arriba: m² construidos, utilidad anual y estado.
// ------------------------------------------------------------
function ResumenArriba({ espacio }) {
  const { datos } = usarDatos()
  const { m2c, cos, pisos } = m2Construidos(espacio, datos?.Factores || [])
  const areaEstimada = cos !== null || pisos !== null
  const r = resumenEspacio(espacio, datos?.Finanzas_Lineas || [], datos?.Factores || [], datos?.Escenarios || [])
  const hayFinanzas = Array.isArray(datos?.Finanzas_Lineas)
  const n = nivelAvance(espacio.estado_desarrollo)
  return (
    <div className="grid grid-cols-3 gap-2 mt-4" aria-label="Resumen del espacio">
      <div className="tarjeta p-2.5">
        <div className="text-[10px] uppercase tracking-wide text-terciario">{areaEstimada ? 'm² estimados' : 'superficie base (m²)'}</div>
        <div className="cifra text-marfil text-lg">{m2c > 0 ? Math.round(m2c).toLocaleString('es-MX') : '—'}</div>
      </div>
      <div className="tarjeta p-2.5">
        <div className="text-[10px] uppercase tracking-wide text-terciario">Utilidad anual</div>
        <div className={`cifra text-lg ${r.utilidad < 0 ? 'text-ladrillo' : 'text-marfil'}`}>{hayFinanzas ? <span title={moneda(r.utilidad)}>{monedaCorta(r.utilidad)}</span> : '—'}</div>
      </div>
      <div className="tarjeta p-2.5">
        <div className="text-[10px] uppercase tracking-wide text-terciario">Estado</div>
        <div className="text-marfil text-sm capitalize mt-0.5">{nombreEstado(espacio.estado_desarrollo)}</div>
        <div className="flex gap-0.5 mt-1" title={n ? `Avance: ${n} de 5` : 'Estado por confirmar'}>
          {[1, 2, 3, 4, 5].map((k) => <i key={k} className={`h-[3px] flex-1 rounded ${k <= n ? 'bg-oro' : 'bg-linea'}`} />)}
        </div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------
// Historial: los últimos 20 cambios de este espacio y de sus filas
// ligadas (factores, líneas, tareas…). Lo escribe el servidor.
// ------------------------------------------------------------
const TABS_LIGADAS = ['Factores', 'Finanzas_Lineas', 'Escenarios', 'Tareas', 'Conocimientos', 'Archivos']
export function historialDeEspacio(datos, espacioId, { incluirPrivados = true } = {}) {
  const id = String(espacioId)
  const tabs = incluirPrivados ? TABS_LIGADAS : TABS_LIGADAS.filter((t) => t !== 'Archivos')
  const tabsPermitidas = new Set(['Espacios', ...tabs])
  const ligadas = new Set()
  for (const tab of tabs) {
    for (const f of datos?.[tab] || []) if (String(f.espacio_id) === id) ligadas.add(`${tab}|${f.id}`)
  }
  return (datos?.Historial || [])
    .filter((h) => {
      if (!h || (!incluirPrivados && h.tab === 'Archivos') || !tabsPermitidas.has(h.tab)) return false
      if (!incluirPrivados && (/"tipo"\s*:\s*"documento"/i.test(`${h.antes || ''}${h.despues || ''}`) || /"privado"\s*:\s*"(?:si|sí|true|1)"/i.test(`${h.antes || ''}${h.despues || ''}`))) return false
      return (h.tab === 'Espacios' && String(h.llave) === id) || ligadas.has(`${h.tab}|${h.llave}`) ||
        (String(h.antes || '').includes(`"espacio_id":"${id}"`)) || (String(h.despues || '').includes(`"espacio_id":"${id}"`))
    })
    .slice(-20)
    .reverse()
}

const NOMBRE_TAB = { Espacios: 'espacio', Factores: 'factor', Finanzas_Lineas: 'finanzas', Escenarios: 'escenario', Tareas: 'tarea', Conocimientos: 'conocimiento', Archivos: 'archivo' }
function corto(v) {
  const t = String(v ?? '')
  if (t.startsWith('{')) return 'fila completa'
  return t.length > 40 ? t.slice(0, 38) + '…' : t || '—'
}

function Historial({ espacio }) {
  const { sesion, datos } = usarDatos()
  const puedePrivados = Boolean(puedeEditarRol(sesion?.rol))
  const filas = historialDeEspacio(datos, espacio.id, { incluirPrivados: puedePrivados })
  if (filas.length === 0) {
    return <p className="text-terciario text-sm">Todavía no hay cambios anotados. Cada cambio que se guarde aparecerá aquí.</p>
  }
  return (
    <ul className="space-y-2" aria-label="Historial de cambios">
      {filas.map((h, i) => (
        <li key={`${h.fecha}-${i}`} className="text-xs flex gap-2">
          <History size={12} className="text-terciario mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-arena">
              <b className="text-marfil font-medium">{h.usuario}</b> · {NOMBRE_TAB[h.tab] || h.tab} · {h.campo}
            </div>
            <div className="text-terciario">
              {h.campo === '(fila nueva)' ? 'creó la fila' : h.campo === '(fila borrada)' ? 'borró la fila' : <>{corto(h.antes)} → <span className="text-marfil">{corto(h.despues)}</span></>}
              {' · '}{h.fecha ? fechaHora(new Date(h.fecha)) : ''}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

// UX-03: deshacer el último cambio propio con resumen; nunca pisa uno ajeno.
function DeshacerPropio({ espacioId }) {
  const { ultimoPropio: ultimo, deshacer } = usarDatos()
  // Solo el último cambio de ESTE espacio (el de otro espacio confundía).
  const ultimoPropio = ultimo && ultimo.tab === 'Espacios' && String(ultimo.key) !== String(espacioId) ? null : ultimo
  const [aviso, setAviso] = useState(null)
  const [andando, setAndando] = useState(false)
  if (!ultimoPropio && !aviso) return null
  const resumen = ultimoPropio
    ? Object.keys(ultimoPropio.despues).map((c) => `${c === 'm2' ? 'm²' : c}: ${ultimoPropio.antes[c] || '—'} → ${ultimoPropio.despues[c] || '—'}`).join(' · ')
    : ''
  return (
    <div className="deshacer-propio mt-3" role="status" aria-live="polite">
      {ultimoPropio && (
        <>
          <span className="text-xs text-arena">Tu último cambio · {ultimoPropio.key} · {resumen}</span>
          <button type="button" className="boton-secundario !px-2 !py-1 text-xs" disabled={andando}
            onClick={async () => { setAndando(true); const r = await deshacer(); setAndando(false); setAviso(r.ok ? 'Listo: quedó como estaba.' : r.error) }}>
            {andando ? 'Deshaciendo…' : 'Deshacer'}
          </button>
        </>
      )}
      {aviso && <span className={`text-xs ${/Listo/.test(aviso) ? 'text-salvia' : 'text-ladrillo'}`}>{aviso}</span>}
    </div>
  )
}

// UX-04: confianza del dato, a la vista (no se presenta un aproximado como medido).
function Confianza({ espacio }) {
  const c = confianzaEspacio(espacio)
  const chip = (etq, n) => n && (
    <span className={`chip-confianza conf-${n}`} title={NIVELES[n]?.nota}>{etq} · {nombreNivel(n)}</span>
  )
  return (
    <div className="flex flex-wrap gap-1.5 mt-1" aria-label="Confianza de los datos">
      {chip('m²', c.m2)}{chip('Posición', c.posicion)}
      {c.fuente && <span className="text-[11px] text-terciario self-center">Fuente: {c.fuente}</span>}
    </div>
  )
}

// M9-05: enlace discreto de salida directa al visor 3D (o "Identificar en 3D"
// si la fila del Sheet aún no declara una cuadra ni un edificio).
function Vinculo3DEspacio({ espacio }) {
  if (!espacio) return null
  const vinculo = resolverVinculo3DEspacio(espacio)
  if (!vinculo) {
    return (
      <div className="flex flex-wrap items-center gap-2 mt-3" aria-label="Vínculo con modelo 3D">
        <a
          href={urlIdentificar3D()}
          target="_blank"
          rel="noreferrer"
          className="boton-secundario !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5 text-arena hover:text-marfil"
          title="Abre el modelo 3D ligero con cuadras y números provisionales"
        >
          <Box size={13} aria-hidden="true" />
          <span>Identificar en 3D</span>
          <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>
    )
  }
  const etiquetaModelo = vinculo.edificioId
    ? `Ver ${vinculo.edificioId} en 3D`
    : `Ver cuadra ${vinculo.cuadraId} en 3D`
  return (
    <div className="flex flex-wrap items-center gap-2 mt-3" aria-label="Vínculo con modelo 3D">
      <a
        href={vinculo.urlModelo}
        target="_blank"
        rel="noreferrer"
        className="boton-secundario !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5 text-marfil hover:border-oro"
        title="Abre este espacio en el modelo 3D ligero"
      >
        <Box size={13} className="text-oro shrink-0" aria-hidden="true" />
        <span>{etiquetaModelo}</span>
        <ExternalLink size={11} aria-hidden="true" />
      </a>
      {vinculo.urlCaminar && (
        <a
          href={vinculo.urlCaminar}
          target="_blank"
          rel="noreferrer"
          className="boton-secundario !px-3 !py-1.5 text-xs inline-flex items-center gap-1.5 text-arena hover:text-marfil"
          title={`Abre el recorrido a pie de la cuadra ${vinculo.cuadraId}`}
        >
          <span>Caminar {vinculo.cuadraId}</span>
          <ExternalLink size={11} aria-hidden="true" />
        </a>
      )}
    </div>
  )
}

let catalogoCuadrasCache = null
let catalogoCuadrasPromesa = null
function cargarCatalogoCuadras() {
  if (catalogoCuadrasCache) return Promise.resolve(catalogoCuadrasCache)
  if (!catalogoCuadrasPromesa) {
    catalogoCuadrasPromesa = fetch(`${BASE}levantamiento/cuadras.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const blocks = Array.isArray(json?.blocks) ? json.blocks : []
        catalogoCuadrasCache = blocks
        return blocks
      })
      .catch(() => null)
  }
  return catalogoCuadrasPromesa
}

// Selector editable de cuadra 3D (cuadra_id) y edificio (edificio_id) para ligar espacios al modelo 3D.
function Vinculo3DEditable({ espacio, onEditar }) {
  const [bloques, setBloques] = useState(() => catalogoCuadrasCache || [])
  useEffect(() => {
    let activo = true
    cargarCatalogoCuadras().then((b) => {
      if (activo && Array.isArray(b) && b.length) setBloques(b)
    })
    return () => { activo = false }
  }, [])

  const porId = new Map(bloques.map((b) => [b.id, b]))
  const cuadraActual = normalizarIdCuadra(
    espacio.cuadra_id !== undefined ? espacio.cuadra_id : (espacio.cuadraId || espacio.cuadra)
  ) || ''
  const edificioActual = espacio.edificio_id ?? (espacio.edificioId ?? espacio.inmueble_id ?? '')
  const edificiosSugeridos = cuadraActual && porId.has(cuadraActual)
    ? (porId.get(cuadraActual).buildingIds || [])
    : bloques.flatMap((b) => b.buildingIds || [])

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
      <label className="block">
        <span className="text-xs text-arena">Cuadra 3D vinculada</span>
        <select
          id="campo-cuadra-3d"
          className="campo !py-2 mt-1"
          value={cuadraActual}
          onChange={(e) => onEditar('Espacios', espacio.id, { cuadra_id: e.target.value })}
        >
          <option value="">Sin asignar</option>
          {CUADRA_IDS.map((id) => {
            const b = porId.get(id)
            const etiqueta = b ? `${id} · Cuadra ${b.displayNumber} (${b.name})` : `Cuadra ${id}`
            return <option key={id} value={id}>{etiqueta}</option>
          })}
        </select>
      </label>
      <label className="block">
        <span className="text-xs text-arena">Edificio 3D (opcional)</span>
        <input
          id="campo-edificio-3d"
          type="text"
          list={edificiosSugeridos.length ? `edificios-3d-${espacio.id}` : undefined}
          className="campo !py-2 mt-1"
          value={edificioActual}
          onChange={(e) => onEditar('Espacios', espacio.id, { edificio_id: e.target.value.trim() })}
          placeholder="Ej. D1-08, SER-HSBC"
        />
        {edificiosSugeridos.length > 0 && (
          <datalist id={`edificios-3d-${espacio.id}`}>
            {edificiosSugeridos.map((bid) => <option key={bid} value={bid} />)}
          </datalist>
        )}
      </label>
    </div>
  )
}
