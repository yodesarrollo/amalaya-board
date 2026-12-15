import { useState } from 'react'
import { createPortal } from 'react-dom'
import { RefreshCw, LogOut, Settings, X, FileEdit, Search, UserRound } from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { fechaHora } from '../formato.js'
import { NOMBRE_ROL } from '../roles.js'
import { puedeRedactarPortal } from '../editor-portal.js'
import Usuarios from './Usuarios.jsx'
import EditorPortal from './EditorPortal.jsx'
import MarcaAmalaya from './MarcaAmalaya.jsx'
import { usarDialogo } from '../usarDialogo.js'

// Encabezado sobrio: sello, nombre, estado de sincronización,
// Actualizar y salir. La pastilla DEMOSTRACIÓN o "copia local"
// aparece junto al logo — discreta, nunca un banner.
export default function Encabezado({ onInicio, onVistaPrevia, vistaPreviaActiva, onAbrirBuscador, children, navegacion, ayuda }) {
  const { sesion, modo, sincronizando, ultimaSync, errorSync, copiaTs, actualizar, salir, guardados, reintentarTodo } = usarDatos()
  // El engrane ⚙️ (solo admin) abre los accesos como ventana lateral.
  const [accesos, setAccesos] = useState(false)
  const [editorAbierto, setEditorAbierto] = useState(false)
  const esAdmin = modo !== 'demo' && sesion?.rol === 'admin'
  const puedeEditor = modo !== 'demo' && puedeRedactarPortal(sesion?.rol)
  const refAccesos = usarDialogo(accesos, () => setAccesos(false))
  const refEditor = usarDialogo(editorAbierto, () => setEditorAbierto(false))

  return (
    <header className="portal-account-header no-imprimir sticky top-0 z-40 bg-noche/95 backdrop-blur border-b border-linea">
      <div className={navegacion ? "cabecera-trabajo" : "mx-auto px-4 py-3 flex flex-wrap items-center gap-3"}>

        <div className="flex items-center gap-2 min-w-0">
          <button type="button" onClick={onInicio} disabled={!onInicio} className="portal-brand-button" aria-label="Inicio de Amalaya"><MarcaAmalaya/></button>
          {modo === 'demo' && <span className="pastilla-demo">Demostración</span>}
          {/* Chinche #19: solo se ve si de verdad el servidor no contestó; dice de cuándo es lo que ves. */}
          {modo === 'copia' && errorSync && (
            <button
              onClick={actualizar}
              disabled={sincronizando}
              className="cifra etiqueta-legible text-oro border border-oro/60 rounded-full px-2.5 py-0.5 whitespace-nowrap"
              title="El servidor no contestó. Toca para reintentar."
            >
              Sin conexión · copia de {haceCuanto(copiaTs)} · Reintentar
            </button>
          )}
        </div>

        {navegacion}
        <div className="accion-principal-grupo">
          {children}
        {modo !== 'demo' && <EstadoGuardado guardados={guardados} ultimaSync={ultimaSync} modo={modo} onReintentar={reintentarTodo} />}

          <details className="cuenta-tablero" onKeyDown={e => {
            if (e.key === 'Escape') {
              e.currentTarget.open = false
              e.currentTarget.querySelector('summary').focus()
            }
          }} onBlur={e => {
            if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
          }}>
            <summary aria-label="Mi cuenta y herramientas" title="Mi cuenta y herramientas"><UserRound size={18}/></summary>
            <div className="cuenta-panel" onClick={e=>{
              if(e.target.closest('button'))e.currentTarget.parentElement.open=false
            }}>
        <div className="cuenta-identidad">
          <div className="text-sm text-marfil truncate max-w-[10rem]">{sesion?.nombre}</div>
          {modo !== 'demo' && <div className="etiqueta-legible text-terciario">{NOMBRE_ROL[sesion?.rol] || sesion?.rol}</div>}
        </div>


              {onAbrirBuscador && <button type="button" onClick={onAbrirBuscador} title="Buscar en el tablero (Ctrl+K / Cmd+K)">
                <Search size={16}/>Buscar en el tablero
              </button>}
              {ayuda}
        <div className="flex items-center gap-1 sm:border-l sm:border-linea/60 sm:pl-2" role="group" aria-label="Herramientas secundarias">
          {modo !== 'demo' && (
            <button
              onClick={actualizar}
              className="flex items-center gap-2 text-sm text-arena hover:text-marfil
                         transition-colors duration-micro ease-casa px-3 py-2 rounded-lg"
              disabled={sincronizando}
              title={ultimaSync ? `Última sincronización: ${fechaHora(ultimaSync)}` : 'Actualizar'}
            >
              <RefreshCw size={16} className={sincronizando ? 'animate-spin' : ''} />
              <span className="etiqueta-legible">{sincronizando ? 'Actualizando…' : 'Actualizar'}</span>
            </button>
          )}

          {puedeEditor && (
            <button
              type="button"
              onClick={() => setEditorAbierto(true)}
              className="flex items-center gap-1.5 text-sm text-arena hover:text-marfil transition-colors duration-micro ease-casa px-2.5 py-2 rounded-lg border border-[var(--portal-line)]"
              title="Editar textos públicos del portal"
              aria-label="Editor del portal"
            >
              <FileEdit size={15} />
              <span className="etiqueta-legible">Editor del portal</span>
            </button>
          )}

          {esAdmin && (
            <button
              onClick={() => setAccesos(true)}
              className="text-arena hover:text-marfil transition-colors duration-micro ease-casa p-2 rounded-lg"
              title="Accesos: quién entra y con qué rol"
              aria-label="Accesos"
            >
              <Settings size={16} />Accesos
            </button>
          )}

          <button
            onClick={salir}
            className="text-arena hover:text-marfil transition-colors duration-micro ease-casa p-2 rounded-lg"
            title="Salir"
            aria-label="Salir"
          >
            <LogOut size={16} />Salir
          </button>
        </div>

            </div>
          </details>
        </div>
        {sesion?.rol === 'inversionista' && (
          <nav className="flex items-center gap-1 sm:gap-2 flex-wrap" aria-label="Vistas públicas de solo lectura">
            <a href="/amalaya-board/observatorio.html" className="etiqueta-legible text-oro hover:text-ambar px-2 py-1.5 whitespace-nowrap" title="Publicaciones y red de comunicación">Observatorio</a>
            <a href="/amalaya-board/explorar.html?ruta=R-001&punto=Apyr0uKeZr_XWmfLfLeBjQ&version=actual" className="etiqueta-legible text-oro hover:text-ambar px-2 py-1.5 whitespace-nowrap" title="Recorrido 3D público">Recorrido 3D</a>
            <a href="/amalaya-board/?seccion=capas" className="etiqueta-legible text-oro hover:text-ambar px-2 py-1.5 whitespace-nowrap" title="Amalaya por capas">Por capas</a>
          </nav>
        )}

      </div>
      {errorSync && modo !== 'demo' && (
        <div className="bg-superficie border-t border-linea">
          <p className="max-w-6xl mx-auto px-4 py-2 text-xs text-ladrillo">{errorSync} <a className="underline text-oro" href="/amalaya-board/explorar.html?forzar3d=1&integrado=1">Abrir modelo 3D público para presentar</a></p>
        </div>
      )}
      {/* Portal: el backdrop-blur del encabezado encerraría a un «fixed» */}
      {accesos && createPortal(
        <div className="fixed inset-0 z-50 bg-noche/70 flex justify-end" onClick={() => setAccesos(false)}>
          <aside
            ref={refAccesos}
            role="dialog"
            aria-modal="true"
            className="h-full w-full max-w-xl bg-noche border-l border-linea overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            aria-label="Accesos"
          >
            <div className="sticky top-0 z-10 bg-noche/95 backdrop-blur border-b border-linea px-4 py-3 flex items-center">
              <span className="flex items-center gap-2 text-marfil"><Settings size={16} /> Accesos</span>
              <div className="flex-1" />
              <button className="text-arena hover:text-marfil p-2 rounded-lg flex items-center gap-1.5 text-sm" onClick={() => setAccesos(false)}>
                <X size={16} /> Cerrar
              </button>
            </div>
            <Usuarios />
          </aside>
        </div>,
        document.body,
      )}
      {puedeEditor && editorAbierto && createPortal(
        <div className="fixed inset-0 z-50 bg-noche/70 flex justify-end portal-editor-backdrop" onClick={() => setEditorAbierto(false)}>
          <aside
            ref={refEditor}
            role="dialog"
            aria-modal="true"
            className="h-full w-full max-w-3xl bg-noche border-l border-linea overflow-y-auto portal-editor-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Editor del portal"
          >
            <div className="sticky top-0 z-10 bg-noche/95 backdrop-blur border-b border-linea px-4 py-3 flex items-center portal-editor-drawer-head">
              <span className="flex items-center gap-2 text-marfil"><FileEdit size={16} /> Editor del portal</span>
              <div className="flex-1" />
              <button type="button" className="text-arena hover:text-marfil p-2 rounded-lg flex items-center gap-1.5 text-sm" onClick={() => setEditorAbierto(false)}>
                <X size={16} /> Cerrar
              </button>
            </div>
            <EditorPortal
              onCerrar={() => setEditorAbierto(false)}
              onVistaPrevia={onVistaPrevia}
              vistaPreviaActiva={vistaPreviaActiva}
            />
          </aside>
        </div>,
        document.body,
      )}
    </header>
  )
}

function haceCuanto(ts) {
  if (!ts) return 'antes'
  const min = Math.max(0, Math.round((Date.now() - ts) / 60000))
  if (min < 1) return 'hace un momento'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  return h < 48 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`
}

// UX-01: estado global de guardado, siempre a la vista (no solo en tooltip).
function EstadoGuardado({ guardados = {}, ultimaSync, modo, onReintentar }) {
  const v = Object.values(guardados)
  const errores = v.filter((e) => e === 'error').length
  const enCurso = v.filter((e) => e === 'guardando' || e === 'pendiente').length
  const plural = (n) => (n === 1 ? '1 cambio' : `${n} cambios`)
  if (errores) {
    return (
      <button type="button" onClick={onReintentar} className="estado-guardado est-error cifra etiqueta-legible" role="status" aria-live="polite" title="No se guardó. Tus valores siguen aquí; toca para reintentar.">
        {plural(errores)} sin guardar · Reintentar
      </button>
    )
  }
  if (enCurso) return <span className="estado-guardado est-curso cifra etiqueta-legible" role="status" aria-live="polite">Guardando {plural(enCurso)}…</span>
  if (modo === 'copia') return <span className="estado-guardado est-copia cifra etiqueta-legible" role="status">Copia local</span>
  return (
    <span className="estado-guardado est-ok cifra etiqueta-legible" role="status" aria-live="polite">
      Al día{ultimaSync ? ` · ${new Date(ultimaSync).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}` : ''}
    </span>
  )
}
