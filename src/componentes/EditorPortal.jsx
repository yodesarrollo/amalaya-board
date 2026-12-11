import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  History,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Smartphone,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { fechaHora } from '../formato.js'
import {
  ESQUEMA_PORTAL_V1,
  GRUPOS_EDITOR_PORTAL,
  PATRON_IMAGEN_PERMITIDA,
  PATRON_URL_PERMITIDA,
  PORTAL_CONTENIDO_DEFAULT,
  canonizarContenidoPortal,
  validarContenidoPortal,
} from '../portal-contenido-default.js'
import {
  extraerContenidoRevision,
  usarContenidoPortal,
} from '../portal-contenido-cliente.js'
import {
  aprobarRevisionPortal,
  enviarRevisionPortal,
  guardarBorradorPortal,
  listarRevisionesPortal,
  publicarRevisionPortal,
  puedeAprobarPortal,
  puedeRedactarPortal,
  rechazarRevisionPortal,
  restaurarRevisionPortal,
} from '../editor-portal.js'

const RE_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const RE_URL = new RegExp(PATRON_URL_PERMITIDA)
const RE_IMAGEN = new RegExp(PATRON_IMAGEN_PERMITIDA)

const CAMPOS_META = {
  cabecera_subtitulo_titulo: {
    etiqueta: 'Subtítulo principal de cabecera',
    ayuda: 'Aparece junto al logo en la barra pública superior.',
  },
  cabecera_subtitulo_ubicacion: {
    etiqueta: 'Ubicación en cabecera',
    ayuda: 'Segunda línea debajo del subtítulo en la barra superior.',
  },
  cabecera_boton_recorrido: {
    etiqueta: 'Botón del recorrido 3D',
    ayuda: 'Etiqueta del botón que abre el recorrido público.',
  },
  cabecera_boton_acceso: {
    etiqueta: 'Botón de acceso personal',
    ayuda: 'Etiqueta del botón para entrar al espacio de trabajo.',
  },
  acceso_eyebrow: {
    etiqueta: 'Sobretítulo de acceso',
    ayuda: 'Texto breve arriba del título en la ventana de ingreso.',
  },
  acceso_titulo: {
    etiqueta: 'Título de acceso',
    ayuda: 'Encabezado principal al abrir «Mi espacio».',
  },
  acceso_intro: {
    etiqueta: 'Introducción de acceso',
    ayuda: 'Explicación debajo del título al entrar al tablero.',
    multiline: true,
  },
  acceso_aviso_privacidad: {
    etiqueta: 'Aviso de privacidad y código personal',
    ayuda: 'Nota sobre resguardo de ligas y códigos en acceso.',
    multiline: true,
  },
  aviso_demo: {
    etiqueta: 'Aviso de modo demostración',
    ayuda: 'Nota al pie cuando se navega la maqueta de demostración.',
    multiline: true,
  },
  sistema_cabecera_eyebrow: {
    etiqueta: 'Sobretítulo del mapa del sistema',
    ayuda: 'Línea superior de la sección «Mapa del sistema».',
  },
  sistema_cabecera_titulo: {
    etiqueta: 'Título del mapa del sistema',
    ayuda: 'Encabezado principal de «Mapa del sistema».',
  },
  sistema_cabecera_descripcion: {
    etiqueta: 'Descripción del mapa del sistema',
    ayuda: 'Párrafo introductorio de las diez áreas del tablero.',
    multiline: true,
  },
  sistema_fecha_revision: {
    etiqueta: 'Fecha de revisión funcional',
    ayuda: 'Fecha mostrada en la esquina del mapa del sistema.',
  },
  sistema_nota_alcance: {
    etiqueta: 'Nota metodológica del semáforo',
    ayuda: 'Explica el significado de los colores verde, naranja y rojo.',
    multiline: true,
  },
  recorrido_kicker: {
    etiqueta: 'Cintillo superior del recorrido 3D',
    ayuda: 'Línea en mayúsculas sobre el título de explorar.html.',
  },
  recorrido_titulo: {
    etiqueta: 'Título del recorrido 3D público',
    ayuda: 'Encabezado principal de la página pública del recorrido.',
  },
  recorrido_subtitulo: {
    etiqueta: 'Subtítulo del recorrido 3D',
    ayuda: 'Párrafo introductorio debajo del título del recorrido.',
    multiline: true,
  },
  recorrido_nota_alcance: {
    etiqueta: 'Nota de alcance del recorrido 3D',
    ayuda: 'Aclara que el levantamiento y las fachadas son provisionales.',
    multiline: true,
  },
  inicio_bienvenida_eyebrow: {
    etiqueta: 'Bienvenida superior (en reserva)',
    ayuda: 'Sobretítulo en la esquina superior de PortalInicio.',
  },
  inicio_ubicacion_publica: {
    etiqueta: 'Ubicación pública (en reserva)',
    ayuda: 'Etiqueta de ubicación en la barra de bienvenida.',
  },
  inicio_hero_kicker: {
    etiqueta: 'Sobretítulo principal (en reserva)',
    ayuda: 'Línea introductoria sobre el título de portada.',
  },
  inicio_hero_titulo: {
    etiqueta: 'Título principal de portada (en reserva)',
    ayuda: 'Encabezado grande del hero de PortalInicio.',
  },
  inicio_hero_descripcion: {
    etiqueta: 'Descripción de portada (en reserva)',
    ayuda: 'Párrafo debajo del título principal del hero.',
    multiline: true,
  },
  inicio_hero_cta_primario: {
    etiqueta: 'Botón principal (en reserva)',
    ayuda: 'Texto del botón primario en PortalInicio.',
  },
  inicio_hero_cta_secundario: {
    etiqueta: 'Botón secundario (en reserva)',
    ayuda: 'Texto del botón secundario en PortalInicio.',
  },
  inicio_hero_tarjeta_etiqueta: {
    etiqueta: 'Etiqueta de tarjeta visual (en reserva)',
    ayuda: 'Encabezado de la tarjeta lateral de territorio.',
  },
  inicio_hero_tarjeta_imagen_url: {
    etiqueta: 'Ruta de imagen permitida (en reserva)',
    ayuda:
      'Debe iniciar con /amalaya-board/, ./ o https://yodesarrollo.github.io/amalaya-board/ y terminar en .webp, .jpg, .jpeg o .png.',
  },
  inicio_hero_tarjeta_imagen_alt: {
    etiqueta: 'Texto alternativo de la imagen (en reserva)',
    ayuda: 'Descripción accesible para lectores de pantalla.',
  },
  inicio_hero_tarjeta_titulo: {
    etiqueta: 'Título al pie de imagen (en reserva)',
    ayuda: 'Texto principal debajo de la lámina conceptual.',
  },
  inicio_hero_tarjeta_descargo: {
    etiqueta: 'Descargo al pie de imagen (en reserva)',
    ayuda: 'Aclaración de que es visión conceptual y no obra ejecutada.',
  },
  inicio_acceso_nota: {
    etiqueta: 'Nota de acceso en directorio (en reserva)',
    ayuda: 'Explica qué áreas son públicas y cuáles requieren ingreso.',
    multiline: true,
  },
  inicio_pie_texto: {
    etiqueta: 'Texto de pie de portada (en reserva)',
    ayuda: 'Línea final del pie de página de PortalInicio.',
  },
  tarjetas_destacadas: {
    etiqueta: 'Tarjetas destacadas (máx. 4)',
    ayuda: 'Tarjetas editoriales con enlace interno permitido.',
  },
  enlaces_destacados: {
    etiqueta: 'Enlaces destacados (máx. 6)',
    ayuda: 'Accesos rápidos públicos con ruta interna permitida.',
  },
  ayuda_editorial_mapa: {
    etiqueta: 'Líneas de ayuda del mapa (máx. 8)',
    ayuda: 'Puntos mostrados al pulsar «?» en la pantalla Territorio.',
  },
  ayuda_editorial_portal: {
    etiqueta: 'Introducción de ayuda del portal',
    ayuda: 'Primera línea de la ayuda contextual en «Guía de uso».',
    multiline: true,
  },
}

const ESTADOS_INFO = {
  borrador: {
    etiqueta: 'Borrador',
    clase: 'is-draft',
    descripcion: 'En edición. Todavía no se envía a revisión ni es visible al público.',
  },
  en_revision: {
    etiqueta: 'En revisión',
    clase: 'is-review',
    descripcion:
      'Enviada a revisión. Requiere que otra persona (máster o admin) la apruebe o rechace.',
  },
  aprobada: {
    etiqueta: 'Aprobada',
    clase: 'is-approved',
    descripcion: 'Lista para publicarse en el portal cuando máster o admin lo confirme.',
  },
  rechazada: {
    etiqueta: 'Rechazada',
    clase: 'is-rejected',
    descripcion: 'Devuelta con observaciones. Al editar y guardar vuelve a borrador.',
  },
  publicada: {
    etiqueta: 'Publicada',
    clase: 'is-published',
    descripcion: 'Versión inmutable publicada en el portal.',
  },
  restaurada: {
    etiqueta: 'Restaurada',
    clase: 'is-published',
    descripcion: 'Versión restaurada como publicación activa a partir de un corte previo.',
  },
}

function clonar(v) {
  return JSON.parse(JSON.stringify(v))
}

function validarCampoSimple(campo, valor) {
  const def = ESQUEMA_PORTAL_V1[campo]
  if (!def) return null
  if (typeof valor !== 'string') return 'Debe ser texto plano.'
  if (RE_CONTROL.test(valor)) return 'Contiene caracteres de control prohibidos.'
  const limpio = valor.trim()
  if (def.obligatorio && limpio.length === 0) return 'Este campo es obligatorio.'
  if (limpio.length > def.maxLength) {
    return `Excede el máximo de ${def.maxLength} caracteres (${limpio.length}).`
  }
  if (def.tipo === 'imagen_url_permitida' && limpio.length > 0) {
    if (limpio.includes('..') || /%2e%2e/i.test(limpio)) {
      return 'No se permiten saltos de ruta ("..").'
    }
    if (!RE_IMAGEN.test(limpio)) {
      return 'Ruta inválida. Usa /amalaya-board/, ./ o https://yodesarrollo.github.io/amalaya-board/ terminando en .webp, .jpg, .jpeg o .png.'
    }
  }
  return null
}

function validarUrlItem(url) {
  if (typeof url !== 'string') return 'Debe ser texto.'
  if (RE_CONTROL.test(url)) return 'Contiene caracteres de control prohibidos.'
  const limpio = url.trim()
  if (!limpio) return 'La URL es obligatoria.'
  if (limpio.length > 160) return `Máximo 160 caracteres (${limpio.length}).`
  if (limpio.includes('..') || /%2e%2e/i.test(limpio)) {
    return 'No se permiten saltos de ruta ("..").'
  }
  if (!RE_URL.test(limpio)) {
    return 'Solo se permiten rutas /amalaya-board/..., ./... o https://yodesarrollo.github.io/amalaya-board/...'
  }
  return null
}

function ordenarRevisiones(lista) {
  return [...(Array.isArray(lista) ? lista : [])].sort(
    (a, b) => Number(b.version_seq || 0) - Number(a.version_seq || 0),
  )
}

export default function EditorPortal({ onCerrar, onVistaPrevia, vistaPreviaActiva }) {
  const { sesion, datos } = usarDatos()
  const { contenido: contenidoActualPortal, recargarContenidoPublico } =
    usarContenidoPortal()

  const rol = sesion?.rol || ''
  const puedeRedactar = puedeRedactarPortal(rol)
  const puedeAprobar = puedeAprobarPortal(rol)

  const [vista, setVista] = useState('editar') // 'editar' | 'preview' | 'historial'
  const [grupoActivo, setGrupoActivo] = useState(GRUPOS_EDITOR_PORTAL[0].id)

  const [borrador, setBorrador] = useState(() =>
    canonizarContenidoPortal(contenidoActualPortal || PORTAL_CONTENIDO_DEFAULT),
  )
  const [revisionEditandoId, setRevisionEditandoId] = useState(null)
  const [revisiones, setRevisiones] = useState([])
  const [usuarioActualId, setUsuarioActualId] = useState(() => {
    const yo = (datos?.Usuarios || []).find(
      (u) => String(u.yo).toLowerCase() === 'si',
    )
    return yo?.id || sesion?.id || null
  })

  const [cargandoLista, setCargandoLista] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [confirmarDefault, setConfirmarDefault] = useState(false)
  const [previewDispositivo, setPreviewDispositivo] = useState('desktop') // 'desktop' | 'mobile'
  const [previewSeccion, setPreviewSeccion] = useState('sistema') // 'sistema' | 'recorrido'
  const [previewRevisionId, setPreviewRevisionId] = useState('')

  // Controles de rechazo / publicación / restauración en Historial
  const [rechazoActivoId, setRechazoActivoId] = useState(null)
  const [motivoRechazo, setMotivoRechazo] = useState('')
  const [confirmarPublicarId, setConfirmarPublicarId] = useState(null)
  const [confirmarRestaurarId, setConfirmarRestaurarId] = useState(null)

  const [ultimoGuardadoJson, setUltimoGuardadoJson] = useState('')

  const validacion = useMemo(() => validarContenidoPortal(borrador), [borrador])
  const canonicoActualJson = useMemo(
    () => JSON.stringify(canonizarContenidoPortal(borrador)),
    [borrador],
  )
  const hayCambiosSinGuardar =
    Boolean(ultimoGuardadoJson) && canonicoActualJson !== ultimoGuardadoJson

  const revisionEditando = useMemo(
    () => revisiones.find((r) => r.id === revisionEditandoId) || null,
    [revisiones, revisionEditandoId],
  )

  const cargarRevisiones = useCallback(
    async ({ inicializarBorrador = false } = {}) => {
      if (!sesion?.codigo) return
      setCargandoLista(true)
      setError('')
      try {
        const res = await listarRevisionesPortal(sesion.codigo)
        const lista = ordenarRevisiones(res?.revisiones || [])
        setRevisiones(lista)
        if (res?.usuario_id || res?.usuario?.id) {
          setUsuarioActualId(res.usuario_id || res.usuario.id)
        }
        if (inicializarBorrador) {
          const editable = lista.find((r) =>
            ['borrador', 'en_revision', 'aprobada', 'rechazada'].includes(
              r.estado,
            ),
          )
          const baseRev =
            editable ||
            lista.find((r) => ['publicada', 'restaurada'].includes(r.estado))
          if (baseRev) {
            const ext = extraerContenidoRevision(baseRev)
            if (ext.ok && ext.contenido) {
              setBorrador(clonar(ext.contenido))
              setUltimoGuardadoJson(JSON.stringify(ext.contenido))
              setRevisionEditandoId(editable ? editable.id : null)
              setPreviewRevisionId(baseRev.id)
            }
          } else {
            const def = canonizarContenidoPortal(
              contenidoActualPortal || PORTAL_CONTENIDO_DEFAULT,
            )
            setBorrador(def)
            setUltimoGuardadoJson(JSON.stringify(def))
            setRevisionEditandoId(null)
          }
        }
      } catch (e) {
        setError(e.message || 'No se pudieron consultar las revisiones del portal.')
      } finally {
        setCargandoLista(false)
      }
    },
    [sesion?.codigo, contenidoActualPortal],
  )

  useEffect(() => {
    cargarRevisiones({ inicializarBorrador: true })
  }, [cargarRevisiones])

  const esMismoAutor = useCallback(
    (rev) => {
      if (!rev) return false
      if (usuarioActualId && rev.autor_id) {
        return String(rev.autor_id) === String(usuarioActualId)
      }
      if (sesion?.nombre && rev.autor_nombre) {
        return (
          String(rev.autor_nombre).trim().toLowerCase() ===
          String(sesion.nombre).trim().toLowerCase()
        )
      }
      return false
    },
    [usuarioActualId, sesion?.nombre],
  )

  function actualizarCampo(campo, valor) {
    setAviso('')
    setBorrador((prev) => ({ ...prev, [campo]: valor }))
  }

  function aplicarDefault() {
    const def = canonizarContenidoPortal(PORTAL_CONTENIDO_DEFAULT)
    setBorrador(def)
    setConfirmarDefault(false)
    setAviso(
      'Se restablecieron los textos por defecto en el borrador. Guarda para conservarlos.',
    )
  }

  function cargarRevisionEnEditor(rev) {
    const ext = extraerContenidoRevision(rev)
    if (!ext.ok || !ext.contenido) {
      setError('Esa revisión no contiene un JSON válido para editar.')
      return
    }
    const esEditable = [
      'borrador',
      'en_revision',
      'aprobada',
      'rechazada',
    ].includes(rev.estado)
    setBorrador(clonar(ext.contenido))
    setUltimoGuardadoJson(JSON.stringify(ext.contenido))
    setRevisionEditandoId(esEditable ? rev.id : null)
    setPreviewRevisionId(rev.id)
    setError('')
    setAviso(
      esEditable
        ? `Cargada revisión ${rev.id} (${ESTADOS_INFO[rev.estado]?.etiqueta || rev.estado}) en el editor.`
        : `Se usó ${rev.id} como base para un borrador nuevo (las versiones publicadas no se sobrescriben).`,
    )
    setVista('editar')
  }

  async function manejarGuardarBorrador({ silencioso = false } = {}) {
    if (!puedeRedactar) return null
    if (!validacion.ok || !validacion.contenido) {
      setError(validacion.errores[0] || 'Revisa los campos marcados en rojo.')
      return null
    }
    setOcupado(true)
    setError('')
    if (!silencioso) setAviso('')
    try {
      const idObjetivo =
        revisionEditando &&
        ['borrador', 'en_revision', 'aprobada', 'rechazada'].includes(
          revisionEditando.estado,
        )
          ? revisionEditando.id
          : undefined
      const res = await guardarBorradorPortal(
        sesion.codigo,
        validacion.contenido,
        idObjetivo,
      )
      const guardada = res?.revision || {
        id: res?.id,
        version_seq: res?.version_seq,
        estado: res?.estado || 'borrador',
        contenido_sha256: res?.contenido_sha256,
        contenido: validacion.contenido,
      }
      setBorrador(clonar(validacion.contenido))
      setUltimoGuardadoJson(JSON.stringify(validacion.contenido))
      if (guardada.id) {
        setRevisionEditandoId(guardada.id)
        setPreviewRevisionId(guardada.id)
      }
      await cargarRevisiones({ inicializarBorrador: false })
      if (!silencioso) {
        setAviso(
          `Borrador ${guardada.id || ''} guardado en el servidor correctamente.`,
        )
      }
      return guardada
    } catch (e) {
      setError(e.message || 'No se pudo guardar el borrador.')
      return null
    } finally {
      setOcupado(false)
    }
  }

  async function manejarEnviarARevision(revDirecta = null) {
    if (!puedeRedactar) return
    setError('')
    setAviso('')
    let objetivo = revDirecta
    if (!objetivo) {
      if (
        !revisionEditando ||
        revisionEditando.estado !== 'borrador' ||
        hayCambiosSinGuardar
      ) {
        objetivo = await manejarGuardarBorrador({ silencioso: true })
        if (!objetivo) return
      } else {
        objetivo = revisionEditando
      }
    }
    if (!objetivo?.id || !objetivo?.contenido_sha256) {
      setError('Falta el identificador o huella SHA-256 del borrador para enviarlo.')
      return
    }
    setOcupado(true)
    try {
      await enviarRevisionPortal(
        sesion.codigo,
        objetivo.id,
        objetivo.contenido_sha256,
      )
      await cargarRevisiones({ inicializarBorrador: false })
      setAviso(
        `La revisión ${objetivo.id} se envió a revisión. Otra persona autorizada (máster o admin) debe revisarla.`,
      )
    } catch (e) {
      setError(e.message || 'No se pudo enviar la revisión.')
    } finally {
      setOcupado(false)
    }
  }

  async function manejarAprobar(rev) {
    if (!puedeAprobar || esMismoAutor(rev)) return
    setOcupado(true)
    setError('')
    setAviso('')
    try {
      await aprobarRevisionPortal(
        sesion.codigo,
        rev.id,
        rev.contenido_sha256,
        '',
      )
      await cargarRevisiones({ inicializarBorrador: false })
      setAviso(
        `Revisión ${rev.id} aprobada. Ya puedes publicarla desde el botón «Publicar».`,
      )
    } catch (e) {
      setError(e.message || 'No se pudo aprobar la revisión.')
    } finally {
      setOcupado(false)
    }
  }

  async function manejarRechazar(rev) {
    if (!puedeAprobar || esMismoAutor(rev)) return
    const limpio = motivoRechazo.trim()
    if (limpio.length < 5) {
      setError('Escribe un motivo de rechazo de al menos 5 caracteres.')
      return
    }
    setOcupado(true)
    setError('')
    setAviso('')
    try {
      await rechazarRevisionPortal(sesion.codigo, rev.id, limpio)
      setRechazoActivoId(null)
      setMotivoRechazo('')
      await cargarRevisiones({ inicializarBorrador: false })
      setAviso(`Revisión ${rev.id} devuelta con observaciones.`)
    } catch (e) {
      setError(e.message || 'No se pudo rechazar la revisión.')
    } finally {
      setOcupado(false)
    }
  }

  async function manejarPublicar(rev) {
    if (!puedeAprobar) return
    setOcupado(true)
    setError('')
    setAviso('')
    try {
      await publicarRevisionPortal(sesion.codigo, rev.id, rev.contenido_sha256)
      setConfirmarPublicarId(null)
      await Promise.all([
        cargarRevisiones({ inicializarBorrador: false }),
        recargarContenidoPublico(),
      ])
      setAviso(
        `La revisión ${rev.id} quedó publicada como contenido activo del portal.`,
      )
    } catch (e) {
      setError(e.message || 'No se pudo publicar la revisión.')
    } finally {
      setOcupado(false)
    }
  }

  async function manejarRestaurar(rev) {
    if (!puedeAprobar) return
    setOcupado(true)
    setError('')
    setAviso('')
    try {
      const r = await restaurarRevisionPortal(sesion.codigo, rev.id)
      setConfirmarRestaurarId(null)
      await Promise.all([
        cargarRevisiones({ inicializarBorrador: false }),
        recargarContenidoPublico(),
      ])
      const nuevaId = r?.revision?.id || r?.id || ''
      setAviso(
        `Se restauró ${rev.id}${nuevaId ? ` como nueva revisión ${nuevaId}` : ''} y ya está activa en el portal público.`,
      )
    } catch (e) {
      setError(e.message || 'No se pudo restaurar la versión.')
    } finally {
      setOcupado(false)
    }
  }

  const revisionParaVistaPrevia = useMemo(() => {
    if (previewRevisionId) {
      const encontrada = revisiones.find((r) => r.id === previewRevisionId)
      if (encontrada) return encontrada
    }
    return revisionEditando || revisiones[0] || null
  }, [previewRevisionId, revisiones, revisionEditando])

  const contenidoPrevisualizado = useMemo(() => {
    if (vista === 'preview' && previewRevisionId && previewRevisionId !== revisionEditandoId) {
      const rev = revisiones.find((r) => r.id === previewRevisionId)
      const ext = extraerContenidoRevision(rev)
      if (ext.ok && ext.contenido) return ext.contenido
    }
    return canonizarContenidoPortal(borrador)
  }, [vista, previewRevisionId, revisionEditandoId, revisiones, borrador])

  const grupoActual =
    GRUPOS_EDITOR_PORTAL.find((g) => g.id === grupoActivo) ||
    GRUPOS_EDITOR_PORTAL[0]

  return (
    <div className="portal-editor-body">
      <div className="portal-editor-intro">
        <div>
          <p className="portal-editor-subtitle">
            Edita los textos del portal público en texto plano seguro. Para publicar un
            cambio, una segunda persona con rol Máster o Admin debe revisarlo y aprobarlo.
          </p>
        </div>
        <button
          type="button"
          className="portal-editor-btn-secondary"
          onClick={() => cargarRevisiones({ inicializarBorrador: false })}
          disabled={cargandoLista || ocupado}
        >
          <RefreshCw size={14} className={cargandoLista ? 'animate-spin' : ''} />
          Actualizar historial
        </button>
      </div>

      <div className="portal-editor-tabs" role="tablist" aria-label="Vistas del editor">
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'editar'}
          className={vista === 'editar' ? 'is-active' : ''}
          onClick={() => setVista('editar')}
        >
          <Pencil size={15} /> Editar borrador
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'preview'}
          className={vista === 'preview' ? 'is-active' : ''}
          onClick={() => setVista('preview')}
        >
          <Eye size={15} /> Vista previa
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={vista === 'historial'}
          className={vista === 'historial' ? 'is-active' : ''}
          onClick={() => setVista('historial')}
        >
          <History size={15} /> Historial y versiones ({revisiones.length})
        </button>
      </div>

      {error && (
        <div className="portal-editor-alert is-error" role="alert">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}
      {aviso && (
        <div className="portal-editor-alert is-ok" role="status">
          <CheckCircle2 size={16} />
          <span>{aviso}</span>
        </div>
      )}

      {vista === 'editar' && (
        <div className="portal-editor-section">
          <div className="portal-editor-status-bar">
            <div className="portal-editor-status-pill-row">
              {revisionEditando ? (
                <>
                  <span
                    className={`portal-editor-badge ${ESTADOS_INFO[revisionEditando.estado]?.clase || 'is-draft'}`}
                  >
                    {revisionEditando.id} · v{revisionEditando.version_seq} ·{' '}
                    {ESTADOS_INFO[revisionEditando.estado]?.etiqueta ||
                      revisionEditando.estado}
                  </span>
                  {hayCambiosSinGuardar && (
                    <span className="portal-editor-unsaved">
                      Cambios sin guardar
                    </span>
                  )}
                </>
              ) : (
                <span className="portal-editor-badge is-draft">
                  Borrador nuevo (se creará al guardar)
                </span>
              )}
            </div>
            {revisionEditando && (
              <button
                type="button"
                className="portal-editor-link-btn"
                onClick={() => {
                  const base = canonizarContenidoPortal(
                    contenidoActualPortal || PORTAL_CONTENIDO_DEFAULT,
                  )
                  setBorrador(base)
                  setUltimoGuardadoJson(JSON.stringify(base))
                  setRevisionEditandoId(null)
                  setAviso('Iniciado un nuevo borrador a partir de la versión publicada.')
                }}
              >
                Iniciar borrador nuevo
              </button>
            )}
          </div>

          {revisionEditando &&
            ['en_revision', 'aprobada', 'rechazada'].includes(
              revisionEditando.estado,
            ) && (
              <div className="portal-editor-alert is-warn">
                <AlertTriangle size={16} />
                <span>
                  Esta revisión está en estado «
                  {ESTADOS_INFO[revisionEditando.estado]?.etiqueta}». Si guardas
                  nuevos cambios aquí, volverá automáticamente a estado «Borrador» y
                  caducará la revisión anterior.
                </span>
              </div>
            )}

          <div
            className="portal-editor-groups"
            role="tablist"
            aria-label="Grupos de contenido"
          >
            {GRUPOS_EDITOR_PORTAL.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={grupoActivo === g.id}
                className={grupoActivo === g.id ? 'is-active' : ''}
                onClick={() => setGrupoActivo(g.id)}
              >
                {g.titulo}
              </button>
            ))}
          </div>

          <div className="portal-editor-group-panel">
            <div className="portal-editor-group-head">
              <h3>{grupoActual.titulo}</h3>
              <p>{grupoActual.descripcion}</p>
            </div>

            {grupoActual.enReserva && (
              <div className="portal-editor-alert is-warn">
                <AlertTriangle size={16} />
                <span>
                  <strong>Portada en reserva (PM10-01 · Opción A):</strong>{' '}
                  PortalInicio.jsx no está montada en el portal público (la entrada
                  directa sigue siendo Territorio / Mapa). Puedes editar y validar estos
                  14 campos desde ahora sin alterar la pantalla inicial actual.
                </span>
              </div>
            )}

            <div className="portal-editor-fields">
              {grupoActual.campos.map((campo) => {
                const def = ESQUEMA_PORTAL_V1[campo]
                const meta = CAMPOS_META[campo] || { etiqueta: campo, ayuda: '' }

                if (def.tipo === 'lista_tarjetas_destacadas') {
                  return (
                    <EditorTarjetas
                      key={campo}
                      campo={campo}
                      meta={meta}
                      def={def}
                      valor={borrador[campo]}
                      onChange={(val) => actualizarCampo(campo, val)}
                    />
                  )
                }

                if (def.tipo === 'lista_enlaces_destacados') {
                  return (
                    <EditorEnlaces
                      key={campo}
                      campo={campo}
                      meta={meta}
                      def={def}
                      valor={borrador[campo]}
                      onChange={(val) => actualizarCampo(campo, val)}
                    />
                  )
                }

                if (def.tipo === 'lista_textos_planos') {
                  return (
                    <EditorListaLineas
                      key={campo}
                      campo={campo}
                      meta={meta}
                      def={def}
                      valor={borrador[campo]}
                      onChange={(val) => actualizarCampo(campo, val)}
                    />
                  )
                }

                const valStr = typeof borrador[campo] === 'string' ? borrador[campo] : ''
                const lenTrim = valStr.trim().length
                const errCampo = validarCampoSimple(campo, valStr)
                const inputId = `editor-campo-${campo}`

                return (
                  <div
                    key={campo}
                    className={`portal-editor-field ${errCampo ? 'has-error' : ''}`}
                  >
                    <div className="portal-editor-field-top">
                      <label htmlFor={inputId}>
                        {meta.etiqueta}
                        {def.obligatorio && (
                          <span className="portal-editor-req"> *</span>
                        )}
                      </label>
                      <span
                        className={`portal-editor-counter ${lenTrim > def.maxLength ? 'is-over' : ''}`}
                      >
                        {lenTrim} / {def.maxLength}
                      </span>
                    </div>
                    {meta.ayuda && (
                      <p className="portal-editor-help">{meta.ayuda}</p>
                    )}
                    {meta.multiline ? (
                      <textarea
                        id={inputId}
                        rows={3}
                        value={valStr}
                        onChange={(e) => actualizarCampo(campo, e.target.value)}
                      />
                    ) : (
                      <input
                        id={inputId}
                        type="text"
                        value={valStr}
                        onChange={(e) => actualizarCampo(campo, e.target.value)}
                      />
                    )}
                    {errCampo && (
                      <p className="portal-editor-field-error" role="alert">
                        {errCampo}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {!validacion.ok && (
            <div className="portal-editor-alert is-error" role="alert">
              <AlertTriangle size={16} />
              <div>
                <strong>Hay {validacion.errores.length} detalle(s) por corregir:</strong>
                <ul className="portal-editor-error-list">
                  {validacion.errores.slice(0, 5).map((errMsg, idx) => (
                    <li key={idx}>{errMsg}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="portal-editor-actions">
            {!confirmarDefault ? (
              <button
                type="button"
                className="portal-editor-btn-secondary"
                onClick={() => setConfirmarDefault(true)}
                disabled={ocupado}
              >
                <RotateCcw size={14} /> Restablecer valores por defecto
              </button>
            ) : (
              <div className="portal-editor-confirm-inline">
                <span>¿Restablecer los 36 campos?</span>
                <button
                  type="button"
                  className="portal-editor-btn-danger"
                  onClick={aplicarDefault}
                >
                  Sí, restablecer
                </button>
                <button
                  type="button"
                  className="portal-editor-btn-secondary"
                  onClick={() => setConfirmarDefault(false)}
                >
                  Cancelar
                </button>
              </div>
            )}

            <div className="portal-editor-actions-right">
              <button
                type="button"
                className="portal-editor-btn-secondary"
                onClick={() => manejarGuardarBorrador()}
                disabled={!puedeRedactar || !validacion.ok || ocupado}
              >
                <Check size={15} /> Guardar borrador
              </button>
              <button
                type="button"
                className="portal-editor-btn-primary"
                onClick={() => manejarEnviarARevision()}
                disabled={!puedeRedactar || !validacion.ok || ocupado}
              >
                <Send size={15} /> Enviar a revisión
              </button>
            </div>
          </div>
        </div>
      )}

      {vista === 'preview' && (
        <div className="portal-editor-section">
          <div className="portal-editor-preview-controls">
            <div className="portal-editor-preview-meta">
              <span className="portal-editor-badge is-preview">
                Vista previa no publicada
              </span>
              {revisionParaVistaPrevia ? (
                <span className="portal-editor-status-copy">
                  Estado actual de {revisionParaVistaPrevia.id}:{' '}
                  <strong>
                    {ESTADOS_INFO[revisionParaVistaPrevia.estado]?.etiqueta ||
                      revisionParaVistaPrevia.estado}
                  </strong>{' '}
                  — {ESTADOS_INFO[revisionParaVistaPrevia.estado]?.descripcion || ''}
                  {hayCambiosSinGuardar
                    ? ' (Tienes cambios sin guardar en el editor; guarda el borrador para verlos en el portal real).'
                    : ''}
                </span>
              ) : (
                <span className="portal-editor-status-copy">
                  Mostrando el borrador actual en edición (aún sin guardar en el
                  servidor).
                </span>
              )}
            </div>

            <div className="portal-editor-preview-toolbar">
              {revisiones.length > 0 && (
                <label className="portal-editor-select-label">
                  Revisión:
                  <select
                    value={previewRevisionId}
                    onChange={(e) => setPreviewRevisionId(e.target.value)}
                  >
                    <option value={revisionEditandoId || ''}>
                      Borrador actual en editor
                    </option>
                    {revisiones.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id} · v{r.version_seq} (
                        {ESTADOS_INFO[r.estado]?.etiqueta || r.estado})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div
                className="portal-editor-device-toggle"
                role="group"
                aria-label="Tamaño de vista previa"
              >
                <button
                  type="button"
                  aria-pressed={previewDispositivo === 'desktop'}
                  className={previewDispositivo === 'desktop' ? 'is-active' : ''}
                  onClick={() => setPreviewDispositivo('desktop')}
                >
                  <Monitor size={14} /> Escritorio (1366 px)
                </button>
                <button
                  type="button"
                  aria-pressed={previewDispositivo === 'mobile'}
                  className={previewDispositivo === 'mobile' ? 'is-active' : ''}
                  onClick={() => setPreviewDispositivo('mobile')}
                >
                  <Smartphone size={14} /> Celular (440 px)
                </button>
              </div>

              <button
                type="button"
                className="portal-editor-btn-primary"
                disabled={!revisionParaVistaPrevia || !onVistaPrevia}
                onClick={() => {
                  if (revisionParaVistaPrevia && onVistaPrevia) {
                    onVistaPrevia(revisionParaVistaPrevia)
                    onCerrar?.()
                  }
                }}
                title={
                  revisionParaVistaPrevia
                    ? `Abrir ${revisionParaVistaPrevia.id} en el portal real`
                    : 'Guarda un borrador primero para generar su ID de revisión'
                }
              >
                <Eye size={14} /> Ver en el portal real (?preview_revision=
                {revisionParaVistaPrevia?.id || '…'})
              </button>
            </div>
          </div>

          <div className="portal-editor-preview-viewport">
            <div
              className={`portal-editor-preview-canvas ${
                previewDispositivo === 'mobile' ? 'is-mobile' : 'is-desktop'
              }`}
            >
              <div className="portal-editor-preview-badge-bar">
                <span>Vista previa no publicada</span>
                <div className="portal-editor-preview-screen-switch">
                  <button
                    type="button"
                    className={previewSeccion === 'sistema' ? 'is-active' : ''}
                    onClick={() => setPreviewSeccion('sistema')}
                  >
                    Mapa del sistema
                  </button>
                  <button
                    type="button"
                    className={previewSeccion === 'recorrido' ? 'is-active' : ''}
                    onClick={() => setPreviewSeccion('recorrido')}
                  >
                    Recorrido 3D público
                  </button>
                </div>
              </div>

              {/* Cabecera pública simulada */}
              <div className="portal-editor-mock-header">
                <div className="portal-editor-mock-brand">
                  <span className="portal-editor-mock-logo">AMALAYA</span>
                  <div>
                    <strong>
                      {contenidoPrevisualizado.cabecera_subtitulo_titulo}
                    </strong>
                    <small>
                      {contenidoPrevisualizado.cabecera_subtitulo_ubicacion}
                    </small>
                  </div>
                </div>
                <div className="portal-editor-mock-actions">
                  <span className="portal-editor-mock-chip">
                    {contenidoPrevisualizado.cabecera_boton_recorrido}
                  </span>
                  <span className="portal-editor-mock-btn">
                    {contenidoPrevisualizado.cabecera_boton_acceso}
                  </span>
                </div>
              </div>

              {/* Bloque principal simulado: Mapa del sistema o Recorrido */}
              {previewSeccion === 'sistema' ? (
                <div className="portal-editor-mock-body">
                  <div className="portal-editor-mock-head-row">
                    <div>
                      <span className="portal-editor-mock-eyebrow">
                        {contenidoPrevisualizado.sistema_cabecera_eyebrow}
                      </span>
                      <h4>{contenidoPrevisualizado.sistema_cabecera_titulo}</h4>
                      <p>
                        {contenidoPrevisualizado.sistema_cabecera_descripcion}
                      </p>
                    </div>
                    <div className="portal-editor-mock-date">
                      <small>Revisión funcional</small>
                      <strong>
                        {contenidoPrevisualizado.sistema_fecha_revision}
                      </strong>
                    </div>
                  </div>
                  <p className="portal-editor-mock-note">
                    {contenidoPrevisualizado.sistema_nota_alcance}
                  </p>
                </div>
              ) : (
                <div className="portal-editor-mock-body">
                  <span className="portal-editor-mock-eyebrow">
                    {contenidoPrevisualizado.recorrido_kicker}
                  </span>
                  <h4>{contenidoPrevisualizado.recorrido_titulo}</h4>
                  <p>{contenidoPrevisualizado.recorrido_subtitulo}</p>
                  <p className="portal-editor-mock-note">
                    {contenidoPrevisualizado.recorrido_nota_alcance}
                  </p>
                </div>
              )}

              {/* Tarjetas y enlaces destacados + Acceso */}
              <div className="portal-editor-mock-extras">
                <div className="portal-editor-mock-box">
                  <span className="portal-editor-mock-eyebrow">
                    {contenidoPrevisualizado.acceso_eyebrow}
                  </span>
                  <strong>{contenidoPrevisualizado.acceso_titulo}</strong>
                  <p>{contenidoPrevisualizado.acceso_intro}</p>
                  <small>
                    {contenidoPrevisualizado.acceso_aviso_privacidad}
                  </small>
                </div>
                <div className="portal-editor-mock-box">
                  <span className="portal-editor-mock-eyebrow">
                    Tarjetas y enlaces destacados
                  </span>
                  <ul className="portal-editor-mock-list">
                    {contenidoPrevisualizado.tarjetas_destacadas.map((t) => (
                      <li key={t.id}>
                        <strong>{t.titulo}</strong> — {t.descripcion} ({t.url})
                      </li>
                    ))}
                    {contenidoPrevisualizado.enlaces_destacados.map((l) => (
                      <li key={l.id}>
                        <strong>{l.etiqueta}</strong> ({l.url})
                      </li>
                    ))}
                  </ul>
                  <small>{contenidoPrevisualizado.aviso_demo}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {vista === 'historial' && (
        <div className="portal-editor-section">
          {revisiones.length === 0 ? (
            <p className="portal-editor-empty">
              {cargandoLista
                ? 'Cargando historial de revisiones…'
                : 'Aún no hay revisiones guardadas en Portal_Revisiones. Guarda el primer borrador desde la pestaña «Editar borrador».'}
            </p>
          ) : (
            <div className="portal-editor-history">
              {revisiones.map((rev) => {
                const infoEstado = ESTADOS_INFO[rev.estado] || {
                  etiqueta: rev.estado,
                  clase: 'is-draft',
                }
                const mismoAutor = esMismoAutor(rev)
                const esPreviewActiva = vistaPreviaActiva?.id === rev.id

                return (
                  <article key={rev.id} className="portal-editor-history-card">
                    <div className="portal-editor-history-head">
                      <div>
                        <strong>
                          {rev.id} · v{rev.version_seq ?? '—'}
                        </strong>
                        <span
                          className={`portal-editor-badge ${infoEstado.clase}`}
                        >
                          {infoEstado.etiqueta}
                        </span>
                        {rev.restaurada_de_id && (
                          <span className="portal-editor-badge is-restored-ref">
                            Restaurada de {rev.restaurada_de_id}
                          </span>
                        )}
                        {esPreviewActiva && (
                          <span className="portal-editor-badge is-preview">
                            En vista previa
                          </span>
                        )}
                      </div>
                      <span className="portal-editor-history-date">
                        {rev.creado_en ? fechaHora(rev.creado_en) : '—'}
                      </span>
                    </div>

                    <div className="portal-editor-history-meta">
                      <span>
                        Autor: <strong>{rev.autor_nombre || rev.autor_id || '—'}</strong>
                      </span>
                      {(rev.revisor_nombre || rev.revisor_id) && (
                        <span>
                          Revisor:{' '}
                          <strong>
                            {rev.revisor_nombre || rev.revisor_id}
                          </strong>
                          {rev.revisado_en
                            ? ` (${fechaHora(rev.revisado_en)})`
                            : ''}
                        </span>
                      )}
                      {rev.publicado_en && (
                        <span>
                          Publicado: <strong>{fechaHora(rev.publicado_en)}</strong>
                        </span>
                      )}
                    </div>

                    {rev.motivo_revision && (
                      <p className="portal-editor-history-reason">
                        Observación: {rev.motivo_revision}
                      </p>
                    )}

                    {rev.estado === 'en_revision' &&
                      puedeAprobar &&
                      mismoAutor && (
                        <div className="portal-editor-alert is-warn">
                          <AlertTriangle size={15} />
                          <span>
                            La aprobación requiere otra persona revisora distinta a
                            quien redactó.
                          </span>
                        </div>
                      )}

                    <div className="portal-editor-history-actions">
                      {puedeRedactar && (
                        <button
                          type="button"
                          className="portal-editor-btn-secondary"
                          onClick={() => cargarRevisionEnEditor(rev)}
                          disabled={ocupado}
                        >
                          <Pencil size={13} />{' '}
                          {['publicada', 'restaurada'].includes(rev.estado)
                            ? 'Usar como base'
                            : 'Cargar en editor'}
                        </button>
                      )}

                      {onVistaPrevia && (
                        <button
                          type="button"
                          className="portal-editor-btn-secondary"
                          onClick={() => {
                            onVistaPrevia(rev)
                            onCerrar?.()
                          }}
                          disabled={ocupado}
                        >
                          <Eye size={13} /> Previsualizar
                        </button>
                      )}

                      {puedeRedactar && rev.estado === 'borrador' && (
                        <button
                          type="button"
                          className="portal-editor-btn-primary"
                          onClick={() => manejarEnviarARevision(rev)}
                          disabled={ocupado}
                        >
                          <Send size={13} /> Enviar a revisión
                        </button>
                      )}

                      {puedeAprobar && rev.estado === 'en_revision' && (
                        <>
                          <button
                            type="button"
                            className="portal-editor-btn-primary"
                            onClick={() => manejarAprobar(rev)}
                            disabled={ocupado || mismoAutor}
                          >
                            <CheckCircle2 size={13} /> Aprobar
                          </button>
                          <button
                            type="button"
                            className="portal-editor-btn-danger"
                            onClick={() => {
                              setRechazoActivoId(
                                rechazoActivoId === rev.id ? null : rev.id,
                              )
                              setMotivoRechazo('')
                            }}
                            disabled={ocupado || mismoAutor}
                          >
                            <XCircle size={13} /> Rechazar
                          </button>
                        </>
                      )}

                      {puedeAprobar && rev.estado === 'aprobada' && (
                        <>
                          {confirmarPublicarId === rev.id ? (
                            <div className="portal-editor-confirm-inline">
                              <span>¿Publicar {rev.id} al público?</span>
                              <button
                                type="button"
                                className="portal-editor-btn-primary"
                                onClick={() => manejarPublicar(rev)}
                                disabled={ocupado}
                              >
                                Confirmar publicación
                              </button>
                              <button
                                type="button"
                                className="portal-editor-btn-secondary"
                                onClick={() => setConfirmarPublicarId(null)}
                                disabled={ocupado}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="portal-editor-btn-primary"
                              onClick={() => setConfirmarPublicarId(rev.id)}
                              disabled={ocupado}
                            >
                              <UploadCloud size={13} /> Publicar
                            </button>
                          )}
                        </>
                      )}

                      {puedeAprobar &&
                        ['publicada', 'restaurada'].includes(rev.estado) && (
                          <>
                            {confirmarRestaurarId === rev.id ? (
                              <div className="portal-editor-confirm-inline">
                                <span>
                                  ¿Restaurar {rev.id} como versión pública activa?
                                </span>
                                <button
                                  type="button"
                                  className="portal-editor-btn-primary"
                                  onClick={() => manejarRestaurar(rev)}
                                  disabled={ocupado}
                                >
                                  Sí, restaurar
                                </button>
                                <button
                                  type="button"
                                  className="portal-editor-btn-secondary"
                                  onClick={() => setConfirmarRestaurarId(null)}
                                  disabled={ocupado}
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="portal-editor-btn-secondary"
                                onClick={() => setConfirmarRestaurarId(rev.id)}
                                disabled={ocupado}
                              >
                                <RotateCcw size={13} /> Restaurar esta versión
                              </button>
                            )}
                          </>
                        )}
                    </div>

                    {rechazoActivoId === rev.id && (
                      <div className="portal-editor-reject-box">
                        <label htmlFor={`motivo-rechazo-${rev.id}`}>
                          Motivo del rechazo (mínimo 5 caracteres):
                        </label>
                        <textarea
                          id={`motivo-rechazo-${rev.id}`}
                          rows={2}
                          maxLength={300}
                          placeholder="Explica qué debe corregirse antes de aprobar…"
                          value={motivoRechazo}
                          onChange={(e) => setMotivoRechazo(e.target.value)}
                          disabled={ocupado}
                        />
                        <div className="portal-editor-reject-actions">
                          <span>{motivoRechazo.trim().length} / 300</span>
                          <button
                            type="button"
                            className="portal-editor-btn-secondary"
                            onClick={() => {
                              setRechazoActivoId(null)
                              setMotivoRechazo('')
                            }}
                            disabled={ocupado}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            className="portal-editor-btn-danger"
                            onClick={() => manejarRechazar(rev)}
                            disabled={
                              ocupado || motivoRechazo.trim().length < 5
                            }
                          >
                            Confirmar rechazo
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function EditorTarjetas({ meta, def, valor, onChange }) {
  const lista = Array.isArray(valor) ? valor : []

  function actualizarItem(indice, subcampo, nuevo) {
    const siguiente = lista.map((item, i) =>
      i === indice ? { ...item, [subcampo]: nuevo } : item,
    )
    onChange(siguiente)
  }

  function agregar() {
    if (lista.length >= def.maxItems) return
    onChange([
      ...lista,
      {
        id: `tarjeta-${lista.length + 1}`,
        eyebrow: 'Sección destacada',
        titulo: 'Nueva tarjeta',
        descripcion: 'Descripción breve de esta sección del tablero.',
        url: '/amalaya-board/?seccion=sistema',
      },
    ])
  }

  function quitar(indice) {
    onChange(lista.filter((_, i) => i !== indice))
  }

  return (
    <div className="portal-editor-collection">
      <div className="portal-editor-field-top">
        <span className="portal-editor-collection-title">{meta.etiqueta}</span>
        <span className="portal-editor-counter">
          {lista.length} / {def.maxItems} tarjetas
        </span>
      </div>
      <p className="portal-editor-help">{meta.ayuda}</p>
      {lista.length < 1 && (
        <p className="portal-editor-field-error" role="alert">
          Debe haber al menos 1 tarjeta destacada.
        </p>
      )}

      <div className="portal-editor-collection-items">
        {lista.map((item, idx) => {
          const errUrl = validarUrlItem(item.url)
          return (
            <div key={idx} className="portal-editor-collection-card">
              <div className="portal-editor-collection-card-head">
                <strong>Tarjeta {idx + 1}</strong>
                <button
                  type="button"
                  className="portal-editor-icon-btn"
                  onClick={() => quitar(idx)}
                  aria-label={`Quitar tarjeta ${idx + 1}`}
                >
                  <Trash2 size={14} /> Quitar
                </button>
              </div>
              <div className="portal-editor-subgrid">
                <SubcampoInput
                  label="Identificador (id)"
                  value={item.id || ''}
                  max={24}
                  onChange={(v) => actualizarItem(idx, 'id', v)}
                />
                <SubcampoInput
                  label="Sobretítulo (eyebrow)"
                  value={item.eyebrow || ''}
                  max={60}
                  onChange={(v) => actualizarItem(idx, 'eyebrow', v)}
                />
                <SubcampoInput
                  label="Título"
                  value={item.titulo || ''}
                  max={60}
                  onChange={(v) => actualizarItem(idx, 'titulo', v)}
                />
                <SubcampoInput
                  label="URL permitida"
                  value={item.url || ''}
                  max={160}
                  error={errUrl}
                  onChange={(v) => actualizarItem(idx, 'url', v)}
                />
              </div>
              <SubcampoInput
                label="Descripción"
                value={item.descripcion || ''}
                max={180}
                multiline
                onChange={(v) => actualizarItem(idx, 'descripcion', v)}
              />
            </div>
          )
        })}
      </div>

      <button
        type="button"
        className="portal-editor-btn-secondary"
        onClick={agregar}
        disabled={lista.length >= def.maxItems}
      >
        <Plus size={14} /> Agregar tarjeta ({lista.length} / {def.maxItems})
      </button>
    </div>
  )
}

function EditorEnlaces({ meta, def, valor, onChange }) {
  const lista = Array.isArray(valor) ? valor : []

  function actualizarItem(indice, subcampo, nuevo) {
    const siguiente = lista.map((item, i) =>
      i === indice ? { ...item, [subcampo]: nuevo } : item,
    )
    onChange(siguiente)
  }

  function agregar() {
    if (lista.length >= def.maxItems) return
    onChange([
      ...lista,
      {
        id: `enlace-${lista.length + 1}`,
        etiqueta: 'Nuevo enlace',
        url: '/amalaya-board/explorar.html?ligero=1&integrado=1',
      },
    ])
  }

  function quitar(indice) {
    onChange(lista.filter((_, i) => i !== indice))
  }

  return (
    <div className="portal-editor-collection">
      <div className="portal-editor-field-top">
        <span className="portal-editor-collection-title">{meta.etiqueta}</span>
        <span className="portal-editor-counter">
          {lista.length} / {def.maxItems} enlaces
        </span>
      </div>
      <p className="portal-editor-help">{meta.ayuda}</p>
      {lista.length < 1 && (
        <p className="portal-editor-field-error" role="alert">
          Debe haber al menos 1 enlace destacado.
        </p>
      )}

      <div className="portal-editor-collection-items">
        {lista.map((item, idx) => {
          const errUrl = validarUrlItem(item.url)
          return (
            <div key={idx} className="portal-editor-collection-card">
              <div className="portal-editor-collection-card-head">
                <strong>Enlace {idx + 1}</strong>
                <button
                  type="button"
                  className="portal-editor-icon-btn"
                  onClick={() => quitar(idx)}
                  aria-label={`Quitar enlace ${idx + 1}`}
                >
                  <Trash2 size={14} /> Quitar
                </button>
              </div>
              <div className="portal-editor-subgrid">
                <SubcampoInput
                  label="Identificador (id)"
                  value={item.id || ''}
                  max={32}
                  onChange={(v) => actualizarItem(idx, 'id', v)}
                />
                <SubcampoInput
                  label="Etiqueta visible"
                  value={item.etiqueta || ''}
                  max={60}
                  onChange={(v) => actualizarItem(idx, 'etiqueta', v)}
                />
              </div>
              <SubcampoInput
                label="URL permitida"
                value={item.url || ''}
                max={160}
                error={errUrl}
                onChange={(v) => actualizarItem(idx, 'url', v)}
              />
            </div>
          )
        })}
      </div>

      <button
        type="button"
        className="portal-editor-btn-secondary"
        onClick={agregar}
        disabled={lista.length >= def.maxItems}
      >
        <Plus size={14} /> Agregar enlace ({lista.length} / {def.maxItems})
      </button>
    </div>
  )
}

function EditorListaLineas({ meta, def, valor, onChange }) {
  const lista = Array.isArray(valor) ? valor : []

  function actualizarLinea(indice, nuevo) {
    onChange(lista.map((l, i) => (i === indice ? nuevo : l)))
  }

  function agregar() {
    if (lista.length >= def.maxItems) return
    onChange([...lista, 'Nueva indicación para la pantalla del mapa.'])
  }

  function quitar(indice) {
    onChange(lista.filter((_, i) => i !== indice))
  }

  return (
    <div className="portal-editor-collection">
      <div className="portal-editor-field-top">
        <span className="portal-editor-collection-title">{meta.etiqueta}</span>
        <span className="portal-editor-counter">
          {lista.length} / {def.maxItems} líneas
        </span>
      </div>
      <p className="portal-editor-help">{meta.ayuda}</p>

      <div className="portal-editor-collection-items">
        {lista.map((linea, idx) => {
          const str = typeof linea === 'string' ? linea : ''
          const len = str.trim().length
          const err =
            RE_CONTROL.test(str)
              ? 'Contiene caracteres de control prohibidos.'
              : len === 0
                ? 'La línea no puede quedar vacía.'
                : len > def.itemMaxLength
                  ? `Máximo ${def.itemMaxLength} caracteres (${len}).`
                  : null
          return (
            <div key={idx} className={`portal-editor-field ${err ? 'has-error' : ''}`}>
              <div className="portal-editor-field-top">
                <label htmlFor={`ayuda-linea-${idx}`}>Línea {idx + 1}</label>
                <div className="portal-editor-line-tools">
                  <span
                    className={`portal-editor-counter ${len > def.itemMaxLength ? 'is-over' : ''}`}
                  >
                    {len} / {def.itemMaxLength}
                  </span>
                  <button
                    type="button"
                    className="portal-editor-icon-btn"
                    onClick={() => quitar(idx)}
                    aria-label={`Quitar línea ${idx + 1}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <input
                id={`ayuda-linea-${idx}`}
                type="text"
                value={str}
                onChange={(e) => actualizarLinea(idx, e.target.value)}
              />
              {err && (
                <p className="portal-editor-field-error" role="alert">
                  {err}
                </p>
              )}
            </div>
          )
        })}
      </div>

      <button
        type="button"
        className="portal-editor-btn-secondary"
        onClick={agregar}
        disabled={lista.length >= def.maxItems}
      >
        <Plus size={14} /> Agregar línea ({lista.length} / {def.maxItems})
      </button>
    </div>
  )
}

function SubcampoInput({ label, value, max, multiline = false, error, onChange }) {
  const len = value.trim().length
  const errLocal =
    error ||
    (RE_CONTROL.test(value)
      ? 'Caracteres prohibidos.'
      : len === 0
        ? 'Obligatorio.'
        : len > max
          ? `Máximo ${max} caracteres.`
          : null)

  return (
    <div className={`portal-editor-subcampo ${errLocal ? 'has-error' : ''}`}>
      <div className="portal-editor-field-top">
        <label>{label}</label>
        <span className={`portal-editor-counter ${len > max ? 'is-over' : ''}`}>
          {len} / {max}
        </span>
      </div>
      {multiline ? (
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {errLocal && (
        <p className="portal-editor-field-error" role="alert">
          {errLocal}
        </p>
      )}
    </div>
  )
}
