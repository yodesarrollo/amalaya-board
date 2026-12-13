import { useEffect, useState } from 'react'
import { BASE } from '../config.js'
import { urlActivo } from '../modelos3d.js'
import { evaluarEscalaMedicion } from '../ux-visual.js'

// UX-15: vistas unificadas con el Addendum preservando el módulo seleccionado.
export const VISTAS_MODULO_3D = Object.freeze([
  Object.freeze({
    id: 'isometrico',
    etiqueta: 'Isométrico',
    incluye3d: true,
    laminas: Object.freeze([
      Object.freeze({ archivo: 'iso_01', titulo: 'Isométrico 1' }),
      Object.freeze({ archivo: 'iso_02', titulo: 'Isométrico 2' }),
      Object.freeze({ archivo: 'iso_03', titulo: 'Isométrico 3' }),
      Object.freeze({ archivo: 'iso_04', titulo: 'Isométrico 4' }),
    ]),
  }),
  Object.freeze({
    id: 'fachadas',
    etiqueta: 'Fachadas A–D',
    incluye3d: false,
    laminas: Object.freeze([
      Object.freeze({ archivo: 'alzado_A', titulo: 'Fachada A' }),
      Object.freeze({ archivo: 'alzado_B', titulo: 'Fachada B' }),
      Object.freeze({ archivo: 'alzado_C', titulo: 'Fachada C' }),
      Object.freeze({ archivo: 'alzado_D', titulo: 'Fachada D' }),
    ]),
  }),
  Object.freeze({
    id: 'azoteas',
    etiqueta: 'Azoteas',
    incluye3d: false,
    laminas: Object.freeze([
      Object.freeze({ archivo: 'azotea', titulo: 'Azoteas' }),
    ]),
  }),
])

// Piloto de solo lectura: no llama Apps Script, no sube datos ni modifica cifras.
export default function Biblioteca3D({ moduloId = null, soloModulos = null }) {
  const [catalogo, setCatalogo] = useState(null)
  const [seleccion, setSeleccion] = useState(moduloId || '01')
  const [error, setError] = useState('')
  const [vista, setVista] = useState('isometrico')
  useEffect(() => { if (moduloId) setSeleccion(moduloId) }, [moduloId])
  useEffect(() => {
    const abort = new AbortController()
    fetch(urlActivo(BASE, 'manifest.json'), { signal: abort.signal })
      .then((r) => { if (!r.ok) throw new Error('No se encontró el catálogo 3D.'); return r.json() })
      .then((j) => {
        if (j.version !== 1 || !Array.isArray(j.modulos) || !j.modulos.every((m) => /^[0-9]{2}$/.test(m.id))) throw new Error('El catálogo no tiene el formato esperado.')
        setCatalogo(j)
      })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message) })
    return () => abort.abort()
  }, [])
  if (error) return <p className="tarjeta p-4 text-ladrillo" role="alert">{error}</p>
  if (!catalogo) return <p className="p-4 text-arena" role="status">Cargando modelos…</p>
  const m = catalogo.modulos.find((item) => item.id === seleccion)
  if (!m) return <p className="p-4 text-arena">El módulo asignado no existe en esta versión del catálogo.</p>
  const link = (path) => urlActivo(BASE, path)
  const folder = `modulos/${m.id}/`
  const vistaActiva = VISTAS_MODULO_3D.find((v) => v.id === vista) || VISTAS_MODULO_3D[0]
  const estadoEscala = typeof evaluarEscalaMedicion === 'function'
    ? evaluarEscalaMedicion(m)
    : { calibrado: false, origen: 'relativa / conceptual', precision: 'pendiente', aviso: 'Medición pendiente de calibración' }
  const avisoDescarga = estadoEscala.calibrado
    ? `Escala validada · Origen: ${estadoEscala.origen} · Precisión: ${estadoEscala.precision}`
    : `${estadoEscala.aviso} · Origen: ${estadoEscala.origen} · Precisión esperada: ${estadoEscala.precision} (sin medidas en metros)`
  return (
    <section className="max-w-6xl mx-auto p-4 space-y-4" aria-label="Biblioteca de modelos 3D">
      <div>
        <h2 className="font-titulo text-2xl">Volúmenes de Amalaya</h2>
        <p className="text-sm text-arena mt-2">Modelos conceptuales. Dimensiones relativas y fachadas interpretadas; orientación geográfica pendiente.</p>
      </div>
      {(!moduloId || (soloModulos && soloModulos.length > 1)) && <label className="block text-sm text-arena">Módulo
        <select className="campo mt-1" value={seleccion} onChange={(e) => setSeleccion(e.target.value)}>
          {catalogo.modulos.filter((item) => !soloModulos || soloModulos.length < 2 || soloModulos.includes(item.id)).map((item) => <option key={item.id} value={item.id}>{item.id} · {item.nombre}</option>)}
        </select>
      </label>}
      <p className="text-sm text-terciario">{m.nota}</p>
      <div
        className="aviso-incompleto !mt-1 !max-w-none flex flex-wrap items-center gap-x-4 gap-y-1"
        role="status"
        data-ux="escala-medicion"
      >
        <span className="etq">
          {estadoEscala.calibrado ? 'Escala validada' : estadoEscala.aviso}
        </span>
        <span>Origen: {estadoEscala.origen}</span>
        <span>Precisión esperada: {estadoEscala.precision}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Vistas del módulo">
          {VISTAS_MODULO_3D.map((v) => (
            <button
              key={v.id}
              type="button"
              className={vistaActiva.id === v.id ? 'boton-primario' : 'boton-secundario'}
              aria-pressed={vistaActiva.id === v.id}
              onClick={() => setVista(v.id)}
            >
              {v.etiqueta}
            </button>
          ))}
        </div>
        <a
          className="boton-secundario"
          href={link(m.glb)}
          download
          title={avisoDescarga}
          aria-description={avisoDescarga}
          data-escala-estado={estadoEscala.calibrado ? 'calibrado' : 'pendiente'}
          data-escala-origen={estadoEscala.origen}
          data-escala-precision={estadoEscala.precision}
        >Descargar GLB</a>
        <a
          className="boton-secundario"
          href={link(m.obj)}
          download
          title={avisoDescarga}
          aria-description={avisoDescarga}
          data-escala-estado={estadoEscala.calibrado ? 'calibrado' : 'pendiente'}
          data-escala-origen={estadoEscala.origen}
          data-escala-precision={estadoEscala.precision}
        >OBJ</a>
        <a
          className="boton-secundario"
          href={link(m.mtl)}
          download
          title={avisoDescarga}
          data-escala-estado={estadoEscala.calibrado ? 'calibrado' : 'pendiente'}
        >Materiales MTL</a>
      </div>
      {vistaActiva.incluye3d && (
        <div>
          <iframe key={m.id} src={`${link('Visor_3D.html')}?modulo=${encodeURIComponent(m.id)}`} title={`Modelo 3D · ${m.nombre}`} className="w-full border border-linea rounded-xl bg-white" style={{ height: 'min(740px,80vh)', minHeight: 420 }} />
          <p className="text-xs text-terciario mt-2">Arrastra para girar y usa los botones de 90°. Si tu equipo no muestra 3D, usa las láminas PNG de abajo.</p>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {vistaActiva.laminas.map((lam) => (
          <article key={lam.archivo} className="tarjeta p-3">
            <img src={link(`${folder}${lam.archivo}.png`)} alt={`${lam.titulo} · ${m.nombre}`} width="700" height="700" className="w-full h-auto rounded bg-white" />
            <h3 className="text-sm mt-2 text-marfil">{lam.titulo}</h3>
            <div className="flex gap-4 text-xs mt-2 text-oro"><a download href={link(`${folder}${lam.archivo}.png`)}>PNG</a><a download href={link(`${folder}${lam.archivo}.svg`)}>SVG para calcar</a></div>
          </article>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-oro">
        <a href={link(m.lamina)} target="_blank" rel="noreferrer">Lámina de este módulo</a>
        <a href={link('Amalaya_3D.zip')} download>Todos los módulos</a>
        <a href={link('Amalaya_Territorio.zip')} download>Mapas, máscaras y entorno</a>
      </div>
    </section>
  )
}
