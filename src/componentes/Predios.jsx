import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  Calculator,
  Check,
  ExternalLink,
  LockKeyhole,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Store,
  Trash2,
} from 'lucide-react'
import { usarDatos } from '../datos.jsx'
import { BACKEND_LISTO, BASE } from '../config.js'
import { fechaHora, metros2, moneda, monedaCorta, numero, porcentaje } from '../formato.js'
import { CUADRA_IDS, urlVisorCuadra } from '../ficha-cuadra.js'
import { obtenerZonaPacDeCuadra, ZONAS_PAC_FILTRO } from '../cuadras-pac.js'
import {
  buscarUnidadesPac,
  cargarUnidadesPac,
  obtenerZonaPacAmpliada,
  resolverUnidadPorModeloId,
} from '../unidades-pac.js'

function resolverZonaPac(cuadraId) {
  const base = obtenerZonaPacDeCuadra(cuadraId)
  if (base) return base
  return typeof obtenerZonaPacAmpliada === 'function' ? obtenerZonaPacAmpliada(cuadraId) : null
}
import {
  DEFAULTS_RESIDUAL,
  ESTATUS_PREDIOS,
  ETIQUETAS_ESTATUS_PREDIOS,
  calcularValorResidual,
} from '../calculadora-residual.js'
import {
  PAQUETE_ADHESION_FIDEICOMISO,
  aplicarMarcaRutaActiva,
  evaluarElegibilidadFideicomiso,
  extraerMarcaRutaActiva,
} from '../piloto-nodo.js'

// ============================================================================
// Módulo privado: Predios y suelo + Calculadora Residual ("sistema Walmart").
// Visible EXCLUSIVAMENTE para sesiones autenticadas con rol admin o master.
// Opera con endpoints dedicados fail-closed: listarPredios / guardarPredio /
// eliminarPredio (patrón Portal_Revisiones; nunca en getAll ni modo demo).
// ============================================================================

const ESQUEMAS_PROPUESTOS = [
  { id: 'por_definir', etiqueta: 'Por definir' },
  { id: 'compra_directa', etiqueta: 'Compra directa' },
  { id: 'aportacion_pac', etiqueta: 'Aportación PAC / Fideicomiso' },
  { id: 'mixto', etiqueta: 'Esquema mixto' },
]

const ETIQUETA_ESQUEMA = Object.fromEntries(ESQUEMAS_PROPUESTOS.map((e) => [e.id, e.etiqueta]))

const BADGE_RECOMENDACION = {
  sin_precio_pedido: {
    texto: 'Sin precio pedido',
    clase: 'border-linea text-arena',
  },
  viable_compra: {
    texto: 'Viable compra directa',
    clase: 'border-salvia text-salvia',
  },
  proponer_aportacion_pac: {
    texto: 'Proponer aportación PAC',
    clase: 'border-oro text-oro',
  },
  renegociar_o_descartar: {
    texto: 'Renegociar o descartar',
    clase: 'border-ladrillo text-ladrillo',
  },
}

const BADGE_ZONA_PAC = {
  zona_nucleo: { clase: 'border-salvia text-salvia', texto: () => 'Zona Núcleo' },
  pac: { clase: 'border-oro text-oro', texto: () => 'PAC Amalaya' },
  parcial_pac: { clase: 'border-ambar text-ambar', texto: (z) => `Borde PAC (${z.enPac}/${z.total} edif.)` },
  contexto_urbano: { clase: 'border-ladrillo text-ladrillo', texto: () => 'Fuera del PAC · contexto' },
}

const BADGE_ESTATUS = {
  sin_contacto: 'border-linea text-arena',
  negociando: 'border-oro text-oro',
  carta_intencion: 'border-ambar text-ambar',
  aportado_pac: 'border-salvia text-salvia',
  descartado: 'border-ladrillo text-ladrillo',
}

const BADGE_ELEGIBILIDAD_FIDEICOMISO = {
  elegible_fideicomiso: {
    clase: 'border-salvia text-salvia',
    texto: 'Elegible Fideicomiso PAC',
  },
  en_pac_esperando_ruta: {
    clase: 'border-oro text-oro',
    texto: 'En PAC · espera ruta',
  },
  fuera_del_pac: {
    clase: 'border-ladrillo text-ladrillo',
    texto: 'Fuera del PAC',
  },
}

function formVacio(cuadraInicial = '') {
  return {
    id: '',
    cuadra_id: cuadraInicial,
    edificio_id: '',
    alias: '',
    frente_calle: '',
    m2_terreno: '',
    contacto_ref: '',
    estatus_negociacion: 'sin_contacto',
    precio_pedido: '',
    valor_banqueta_m2: '',
    valor_residual_max: '',
    esquema_propuesto: 'por_definir',
    en_ruta_activa: false,
    notas: '',
  }
}

function predioAForm(p) {
  const { enRutaActiva, notasLimpias } = extraerMarcaRutaActiva(p?.notas || '')
  return {
    id: String(p?.id || ''),
    cuadra_id: String(p?.cuadra_id || ''),
    edificio_id: String(p?.edificio_id || ''),
    alias: String(p?.alias || ''),
    frente_calle: String(p?.frente_calle || ''),
    m2_terreno: p?.m2_terreno !== undefined && p?.m2_terreno !== null ? String(p.m2_terreno) : '',
    contacto_ref: String(p?.contacto_ref || ''),
    estatus_negociacion: ESTATUS_PREDIOS.includes(p?.estatus_negociacion)
      ? p.estatus_negociacion
      : 'sin_contacto',
    precio_pedido: p?.precio_pedido !== undefined && p?.precio_pedido !== null ? String(p.precio_pedido) : '',
    valor_banqueta_m2: p?.valor_banqueta_m2 !== undefined && p?.valor_banqueta_m2 !== null ? String(p.valor_banqueta_m2) : '',
    valor_residual_max: p?.valor_residual_max !== undefined && p?.valor_residual_max !== null ? String(p.valor_residual_max) : '',
    esquema_propuesto: String(p?.esquema_propuesto || 'por_definir'),
    en_ruta_activa: enRutaActiva,
    notas: notasLimpias,
  }
}

function CampoNumero({ etiqueta, valor, onCambio, paso = 'any', sufijo = '', ayuda = '' }) {
  return (
    <label className="block min-w-0 space-y-1">
      <span className="block text-xs text-arena truncate" title={etiqueta}>
        {etiqueta}
      </span>
      <div className="relative flex items-center">
        <input
          type="number"
          min="0"
          step={paso}
          className="campo !py-2 !px-3 text-sm cifra w-full min-w-0"
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
        />
        {sufijo && (
          <span className="ml-2 text-xs text-terciario shrink-0">{sufijo}</span>
        )}
      </div>
      {ayuda && <span className="block text-[11px] text-terciario">{ayuda}</span>}
    </label>
  )
}

const CUADRAS_PAC_80 = Array.from({ length: 80 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`)

export default function Predios({ unidadInicial = null, onConsumirUnidad = null } = {}) {
  const { sesion, modo, apiAccion } = usarDatos()
  const esDemo = modo === 'demo'
  const autorizado = !esDemo && ['admin', 'master'].includes(sesion?.rol)

  // --- Estado de la Calculadora Residual ---
  const [calcParams, setCalcParams] = useState(() => ({ ...DEFAULTS_RESIDUAL }))
  const resultado = useMemo(() => calcularValorResidual(calcParams), [calcParams])

  // --- Estado del Padrón Privado ---
  const [predios, setPredios] = useState([])
  const [cargando, setCargando] = useState(false)
  const [avisoBackend, setAvisoBackend] = useState(null)
  const [errorOperacion, setErrorOperacion] = useState(null)
  const [mensajeOk, setMensajeOk] = useState(null)

  const [filtroCuadra, setFiltroCuadra] = useState('')
  const [filtroZonaPac, setFiltroZonaPac] = useState('')
  const [filtroEstatus, setFiltroEstatus] = useState('')
  const [filtroFideicomiso, setFiltroFideicomiso] = useState('')
  const [soloRutaActiva, setSoloRutaActiva] = useState(false)
  const [busqueda, setBusqueda] = useState('')

  const [form, setForm] = useState(() => formVacio())
  const [predioSeleccionadoId, setPredioSeleccionadoId] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [confirmarEliminarId, setConfirmarEliminarId] = useState('')
  const [eliminandoId, setEliminandoId] = useState('')
  const [unidadesPac, setUnidadesPac] = useState([])
  const [buscaUnidadPac, setBuscaUnidadPac] = useState('')

  useEffect(() => {
    if (!autorizado || typeof cargarUnidadesPac !== 'function') return undefined
    let cancelado = false
    cargarUnidadesPac(typeof BASE === 'string' ? BASE : './')
      .then((d) => {
        if (!cancelado && Array.isArray(d?.unidades)) setUnidadesPac(d.unidades)
      })
      .catch(() => {})
    return () => { cancelado = true }
  }, [autorizado])

  const aplicarUnidadAForm = useCallback((u) => {
    if (!u) return
    const modeloRef = u.modelo_ids?.[0] || u.unidad_id || ''
    const nomNegocio = u.negocios?.[0]?.nombre || u.nombre_lugar || ''
    setForm((prev) => ({
      ...prev,
      cuadra_id: u.cuadra_id || prev.cuadra_id,
      edificio_id: modeloRef || prev.edificio_id,
      frente_calle: u.etiqueta_corta || u.direccion_completa || prev.frente_calle,
      alias: prev.alias.trim() ? prev.alias : (nomNegocio || u.etiqueta_corta || ''),
    }))
    setMensajeOk(`Unidad ${u.unidad_id} (${u.etiqueta_corta}) cargada en el formulario de Predios.`)
    setErrorOperacion(null)
  }, [])

  useEffect(() => {
    if (!autorizado || !unidadInicial) return
    aplicarUnidadAForm(unidadInicial)
    onConsumirUnidad?.()
  }, [autorizado, unidadInicial, aplicarUnidadAForm, onConsumirUnidad])

  const sugerenciasPac = useMemo(() => {
    if (buscaUnidadPac.trim().length < 2 || typeof buscarUnidadesPac !== 'function') return []
    return buscarUnidadesPac(unidadesPac, buscaUnidadPac, { limite: 6 })
  }, [unidadesPac, buscaUnidadPac])

  const cargarPredios = useCallback(async () => {
    if (!autorizado) return
    if (!BACKEND_LISTO) {
      setAvisoBackend(
        'El backend aún no está conectado en src/config.js; la Calculadora Residual sigue 100% operativa.',
      )
      return
    }
    setCargando(true)
    setAvisoBackend(null)
    setErrorOperacion(null)
    try {
      const r = await apiAccion('listarPredios')
      setPredios(Array.isArray(r?.filas) ? r.filas : [])
    } catch (e) {
      const msg = String(e?.message || 'No se pudo cargar el padrón de predios.')
      if (/no reconocida|desconocid|BACKEND_HTML|despleg|html/i.test(msg)) {
        setAvisoBackend(
          'El padrón en la nube se sincronizará al desplegar la nueva versión de Code.gs (acción listarPredios aún no activa en el servidor). La Calculadora Residual sigue 100% operativa.',
        )
      } else {
        setAvisoBackend(
          `${msg} La Calculadora Residual sigue 100% operativa; puedes reintentar la sincronización cuando el servidor esté disponible.`,
        )
      }
    } finally {
      setCargando(false)
    }
  }, [apiAccion, autorizado])

  useEffect(() => {
    cargarPredios()
  }, [cargarPredios])

  const prediosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return predios.filter((p) => {
      if (filtroCuadra && String(p.cuadra_id || '') !== filtroCuadra) return false
      const infoPac = resolverZonaPac(p.cuadra_id)
      const { enRutaActiva, notasLimpias } = extraerMarcaRutaActiva(p.notas)
      if (filtroZonaPac) {
        const estadoPac = infoPac?.estado || 'sin_cuadra'
        if (filtroZonaPac === 'en_pac') {
          if (!infoPac || infoPac.enPac <= 0) return false
        } else if (estadoPac !== filtroZonaPac) {
          return false
        }
      }
      if (soloRutaActiva && !enRutaActiva) return false
      if (filtroFideicomiso) {
        const elegibilidad = evaluarElegibilidadFideicomiso({
          zonaPac: infoPac?.estado,
          enRutaActiva,
        })
        if (elegibilidad.estado !== filtroFideicomiso) return false
      }
      if (filtroEstatus && String(p.estatus_negociacion || 'sin_contacto') !== filtroEstatus) return false
      if (q) {
        const texto = `${p.id || ''} ${p.alias || ''} ${p.frente_calle || ''} ${p.cuadra_id || ''} ${notasLimpias}`.toLowerCase()
        if (!texto.includes(q)) return false
      }
      return true
    })
  }, [predios, filtroCuadra, filtroZonaPac, filtroEstatus, filtroFideicomiso, soloRutaActiva, busqueda])

  function actualizarCalc(clave, valor) {
    setCalcParams((prev) => ({
      ...prev,
      [clave]: valor === '' ? '' : Number(valor),
    }))
  }

  function seleccionarPredioParaEditar(p) {
    setPredioSeleccionadoId(p.id)
    setForm(predioAForm(p))
    setErrorOperacion(null)
    setMensajeOk(null)
  }

  function cargarPredioEnCalculadora(p) {
    seleccionarPredioParaEditar(p)
    const m2 = Number(p.m2_terreno)
    const pedido = Number(p.precio_pedido)
    setCalcParams((prev) => ({
      ...prev,
      ...(Number.isFinite(m2) && m2 > 0 ? { m2Terreno: m2 } : {}),
      ...(Number.isFinite(pedido) && pedido >= 0 && String(p.precio_pedido || '').trim() !== ''
        ? { precioPedido: pedido }
        : {}),
    }))
    setMensajeOk(`Datos de ${p.id} (${p.alias || p.cuadra_id || 'sin alias'}) cargados en la calculadora.`)
  }

  function aplicarTopeAlSeleccionado() {
    const topeRedondeado = Math.round(resultado.valorResidualMaxTotal)
    setForm((prev) => ({
      ...prev,
      valor_residual_max: String(topeRedondeado),
      m2_terreno: prev.m2_terreno || String(resultado.parametros.m2Terreno),
      precio_pedido:
        prev.precio_pedido ||
        (resultado.parametros.precioPedido > 0 ? String(resultado.parametros.precioPedido) : ''),
    }))
    const objetivo = form.id || predioSeleccionadoId || 'nuevo predio en formulario'
    setMensajeOk(
      `Tope máximo (${moneda(topeRedondeado)}) aplicado a ${objetivo}. Pulsa Guardar para persistirlo.`,
    )
    setErrorOperacion(null)
  }

  async function manejarGuardar(ev) {
    ev.preventDefault()
    if (!autorizado) return
    setGuardando(true)
    setErrorOperacion(null)
    setMensajeOk(null)
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        cuadra_id: form.cuadra_id,
        edificio_id: form.edificio_id.trim(),
        alias: form.alias.trim(),
        frente_calle: form.frente_calle.trim(),
        m2_terreno: form.m2_terreno === '' ? '' : Number(form.m2_terreno),
        contacto_ref: form.contacto_ref.trim(),
        estatus_negociacion: form.estatus_negociacion,
        precio_pedido: form.precio_pedido === '' ? '' : Number(form.precio_pedido),
        valor_banqueta_m2: form.valor_banqueta_m2 === '' ? '' : Number(form.valor_banqueta_m2),
        valor_residual_max: form.valor_residual_max === '' ? '' : Number(form.valor_residual_max),
        esquema_propuesto: form.esquema_propuesto,
        notas: aplicarMarcaRutaActiva(form.notas, Boolean(form.en_ruta_activa)),
      }
      const r = await apiAccion('guardarPredio', { predio: payload })
      const guardado = r?.predio || r?.fila
      if (guardado && guardado.id) {
        setPredios((prev) => {
          const idx = prev.findIndex((x) => x.id === guardado.id)
          if (idx >= 0) {
            return prev.map((x) => (x.id === guardado.id ? guardado : x))
          }
          return [...prev, guardado]
        })
        setPredioSeleccionadoId(guardado.id)
        setForm(predioAForm(guardado))
        setMensajeOk(`Predio ${guardado.id} guardado correctamente.`)
      } else {
        await cargarPredios()
        setMensajeOk('Predio guardado correctamente.')
      }
    } catch (e) {
      const msg = String(e?.message || 'No se pudo guardar el predio.')
      if (/no reconocida|desconocid|BACKEND_HTML/i.test(msg)) {
        setErrorOperacion(
          'La acción guardarPredio aún no está activa en el backend desplegado; despliega Code.gs para guardar en el Sheet.',
        )
      } else {
        setErrorOperacion(msg)
      }
    } finally {
      setGuardando(false)
    }
  }

  async function manejarEliminar(id) {
    if (!autorizado || !id) return
    setEliminandoId(id)
    setErrorOperacion(null)
    setMensajeOk(null)
    try {
      await apiAccion('eliminarPredio', { id })
      setPredios((prev) => prev.filter((x) => x.id !== id))
      if (form.id === id) setForm(formVacio(filtroCuadra))
      if (predioSeleccionadoId === id) setPredioSeleccionadoId('')
      setConfirmarEliminarId('')
      setMensajeOk(`Predio ${id} eliminado del padrón.`)
    } catch (e) {
      setErrorOperacion(String(e?.message || 'No se pudo eliminar el predio.'))
    } finally {
      setEliminandoId('')
    }
  }

  if (!autorizado) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-8" aria-label="Acceso restringido a Predios">
        <div className="tarjeta p-6 text-marfil space-y-3 border-ladrillo/60">
          <div className="flex items-center gap-2 text-ladrillo">
            <LockKeyhole size={18} />
            <h2 className="font-titulo text-xl">Acceso restringido</h2>
          </div>
          <p className="text-sm text-arena">
            El módulo confidencial <strong>Predios y suelo</strong> solo está disponible para sesiones activas de{' '}
            <strong>Administración</strong> o <strong>Máster</strong>.
          </p>
        </div>
      </section>
    )
  }

  const badgeRec = BADGE_RECOMENDACION[resultado.recomendacion] || BADGE_RECOMENDACION.sin_precio_pedido

  return (
    <section className="max-w-6xl mx-auto px-4 py-6 space-y-6" aria-label="Predios y suelo">
      {/* Aviso superior de confidencialidad */}
      <div
        role="note"
        className="tarjeta p-4 border-oro/70 text-marfil flex flex-wrap items-center gap-3"
      >
        <ShieldCheck size={18} className="text-oro shrink-0" />
        <p className="text-sm font-medium text-marfil flex-1 min-w-0">
          Información confidencial de negociación de tierra · visible solo para Administración y Master
        </p>
        <span className="text-xs text-arena border border-linea rounded-full px-3 py-1">
          Rol activo: {sesion?.rol}
        </span>
      </div>

      {/* Aviso de gobernanza catastral y trazabilidad */}
      <div
        role="note"
        className="tarjeta p-3.5 border-linea text-marfil flex flex-wrap items-center gap-2.5 text-xs"
      >
        <span className="rounded-full bg-oro/15 border border-oro/40 px-2.5 py-0.5 text-[11px] font-medium text-oro shrink-0">
          Gobernanza por domicilio
        </span>
        <p className="text-arena flex-1 min-w-[220px]">
          <strong className="text-marfil">Regla operativa: 1 Clave Catastral = 1 Decisor Responsable</strong> · Todo contacto y acuerdo se respalda por correo oficial + minutas de reuniones/videollamadas grabadas (toma de decisiones y votaciones).
        </p>
      </div>

      {/* Aviso si el backend aún no tiene desplegado listarPredios */}
      {avisoBackend && (
        <div
          role="status"
          className="tarjeta p-4 border-oro/60 text-marfil flex flex-wrap items-center gap-3"
        >
          <AlertTriangle size={18} className="text-oro shrink-0" />
          <p className="text-xs text-arena flex-1 min-w-[200px]">{avisoBackend}</p>
          <button
            type="button"
            className="boton-secundario !py-1.5 !px-3 text-xs flex items-center gap-1.5"
            onClick={cargarPredios}
            disabled={cargando}
          >
            <RefreshCw size={13} className={cargando ? 'animate-spin' : ''} />
            Reintentar
          </button>
        </div>
      )}

      {/* Bloque 1: Calculadora Residual ("sistema Walmart") */}
      <article className="tarjeta p-4 sm:p-6 text-marfil space-y-5">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[220px]">
            <div className="flex items-center gap-2 text-oro text-xs uppercase tracking-wider">
              <Calculator size={14} />
              <span>Sistema Walmart · Despeje por retorno objetivo</span>
            </div>
            <h2 className="font-titulo text-2xl text-marfil mt-1">
              Calculadora Residual de Tierra y PAC
            </h2>
            <p className="text-xs text-arena mt-1">
              Despeja el tope máximo pagable por el suelo separando la operación del inmueble, evaluando deuda 70/30 y comparando compra directa vs. aportación al fideicomiso.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="boton-secundario !py-2 !px-3 text-xs flex items-center gap-1.5"
              onClick={() => setCalcParams({ ...DEFAULTS_RESIDUAL })}
            >
              <RotateCcw size={13} />
              Restaurar supuestos
            </button>
            <button
              type="button"
              className="boton-primario !py-2 !px-4 text-xs flex items-center gap-1.5"
              onClick={aplicarTopeAlSeleccionado}
            >
              <Check size={14} />
              Aplicar tope al predio seleccionado
            </button>
          </div>
        </div>

        {/* Cifras clave en grande */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="bg-elevada border border-oro/40 rounded-xl p-4 min-w-0">
            <div className="text-xs text-arena">Tope máximo por tierra</div>
            <div className="cifra text-2xl sm:text-3xl font-semibold text-ambar mt-1 break-words">
              {moneda(resultado.valorResidualMaxTotal)}
            </div>
            <div className="text-[11px] text-terciario mt-1 cifra">
              Valor objetivo {monedaCorta(resultado.valorObjetivo)} − obra {monedaCorta(resultado.costoDesarrolloSinTierra)}
            </div>
          </div>

          <div className="bg-elevada border border-linea rounded-xl p-4 min-w-0">
            <div className="text-xs text-arena">Tope máximo por m²</div>
            <div className="cifra text-2xl sm:text-3xl font-semibold text-marfil mt-1 break-words">
              {moneda(resultado.valorResidualMaxM2)}
            </div>
            <div className="text-[11px] text-terciario mt-1 cifra">
              Sobre {metros2(resultado.parametros.m2Terreno)} de terreno
            </div>
          </div>

          <div className="bg-elevada border border-linea rounded-xl p-4 min-w-0">
            <div className="text-xs text-arena">DSCR inmobiliario</div>
            <div className="cifra text-2xl sm:text-3xl font-semibold text-marfil mt-1">
              {resultado.dscr !== null ? `${resultado.dscr.toFixed(2)}×` : 'Sin deuda'}
            </div>
            <div className="text-[11px] text-terciario mt-1 cifra">
              Deuda {monedaCorta(resultado.montoDeuda)} · Servicio {monedaCorta(resultado.servicioDeudaAnual)}/año
            </div>
          </div>

          <div className="bg-elevada border border-linea rounded-xl p-4 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-arena">Brecha vs. pedido</span>
              <span className={`text-[10px] border rounded-full px-2 py-0.5 ${badgeRec.clase}`}>
                {badgeRec.texto}
              </span>
            </div>
            <div
              className={`cifra text-2xl sm:text-3xl font-semibold mt-1 break-words ${
                resultado.brechaVsPedido === null
                  ? 'text-arena'
                  : resultado.brechaVsPedido >= 0
                    ? 'text-salvia'
                    : 'text-ladrillo'
              }`}
            >
              {resultado.brechaVsPedido !== null ? moneda(resultado.brechaVsPedido) : '—'}
            </div>
            <div className="text-[11px] text-terciario mt-1 cifra">
              {resultado.diferenciaPct !== null
                ? `${resultado.diferenciaPct >= 0 ? '+' : ''}${resultado.diferenciaPct.toFixed(1)}% frente al tope residual`
                : 'Captura precio pedido para evaluar brecha'}
            </div>
          </div>
        </div>

        {/* Controles principales (5 campos clave diarios) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
          <CampoNumero
            etiqueta="m² de terreno"
            valor={calcParams.m2Terreno}
            onCambio={(v) => actualizarCalc('m2Terreno', v)}
            sufijo="m²"
          />
          <CampoNumero
            etiqueta="m² construibles"
            valor={calcParams.m2Construibles}
            onCambio={(v) => actualizarCalc('m2Construibles', v)}
            sufijo="m²"
          />
          <CampoNumero
            etiqueta="Renta / ingreso anual bruto"
            valor={calcParams.rentaAnualBruta}
            onCambio={(v) => actualizarCalc('rentaAnualBruta', v)}
            sufijo="MXN"
          />
          <CampoNumero
            etiqueta="Precio pedido propietario"
            valor={calcParams.precioPedido}
            onCambio={(v) => actualizarCalc('precioPedido', v)}
            sufijo="MXN"
          />
          <CampoNumero
            etiqueta="Tope renta accesible (m²/mes)"
            valor={calcParams.rentaAccesibleTopeM2Mes}
            onCambio={(v) => actualizarCalc('rentaAccesibleTopeM2Mes', v)}
            sufijo="MXN"
            ayuda="Candado anti-especulación para talento local"
          />
        </div>

        <details className="border-t border-linea pt-3">
          <summary className="cursor-pointer text-xs font-medium text-arena select-none">
            Ajustes financieros avanzados (obra, OPEX, TIR objetivo y deuda · 10 parámetros)
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3">
            <CampoNumero
              etiqueta="Costo obra por m²"
              valor={calcParams.costoObraM2}
              onCambio={(v) => actualizarCalc('costoObraM2', v)}
              sufijo="MXN"
            />
            <CampoNumero
              etiqueta="Indirectos sobre obra"
              valor={calcParams.gastosIndirectosPct}
              onCambio={(v) => actualizarCalc('gastosIndirectosPct', v)}
              sufijo="%"
            />
            <CampoNumero
              etiqueta="OPEX operativo"
              valor={calcParams.opexPct}
              onCambio={(v) => actualizarCalc('opexPct', v)}
              sufijo="%"
            />
            <CampoNumero
              etiqueta="Renta al inmueble (% del NOI)"
              valor={calcParams.rentaOperadoraPct}
              onCambio={(v) => actualizarCalc('rentaOperadoraPct', v)}
              sufijo="%"
              ayuda="Separa NOI inmobiliario vs. margen operadora"
            />
            <CampoNumero
              etiqueta="Cap Rate / TIR objetivo"
              valor={calcParams.tirObjetivoPct}
              onCambio={(v) => actualizarCalc('tirObjetivoPct', v)}
              sufijo="%"
              ayuda={`Cap Rate actual: ${porcentaje(resultado.parametros.capRatePct)}`}
            />
            <CampoNumero
              etiqueta="Cap Rate de referencia"
              valor={calcParams.capRatePct}
              onCambio={(v) => actualizarCalc('capRatePct', v)}
              sufijo="%"
            />
            <CampoNumero
              etiqueta="Apalancamiento (deuda)"
              valor={calcParams.deudaPct}
              onCambio={(v) => actualizarCalc('deudaPct', v)}
              sufijo="%"
            />
            <CampoNumero
              etiqueta="Tasa deuda anual / Plazo"
              valor={calcParams.tasaDeudaPct}
              onCambio={(v) => actualizarCalc('tasaDeudaPct', v)}
              sufijo="%"
              ayuda={`Plazo: ${resultado.parametros.plazoAnios} años`}
            />
            <CampoNumero
              etiqueta="Plazo de deuda"
              valor={calcParams.plazoAnios}
              onCambio={(v) => actualizarCalc('plazoAnios', v)}
              paso="1"
              sufijo="años"
            />
            <CampoNumero
              etiqueta="Horizonte PAC / Fideicomiso"
              valor={calcParams.horizontesPacAnios}
              onCambio={(v) => actualizarCalc('horizontesPacAnios', v)}
              paso="1"
              sufijo="años"
            />
          </div>
        </details>

        {/* Separación Inmobiliaria vs. Operadora + Estructura 70/30 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-linea pt-4 text-xs">
          <div className="bg-noche/60 border border-linea rounded-xl p-3">
            <span className="text-terciario">NOI operativo total</span>
            <div className="cifra text-base text-marfil mt-0.5">{moneda(resultado.noiOperativoTotal)}</div>
          </div>
          <div className="bg-noche/60 border border-linea rounded-xl p-3">
            <span className="text-terciario">NOI inmobiliario ({porcentaje(resultado.parametros.rentaOperadoraPct, 0)})</span>
            <div className="cifra text-base text-oro mt-0.5">{moneda(resultado.noiInmobiliario)}</div>
          </div>
          <div className="bg-noche/60 border border-linea rounded-xl p-3">
            <span className="text-terciario">Margen operadora</span>
            <div className="cifra text-base text-marfil mt-0.5">{moneda(resultado.margenOperadora)}</div>
          </div>
          <div className="bg-noche/60 border border-linea rounded-xl p-3">
            <span className="text-terciario">Equity requerido ({porcentaje(100 - resultado.parametros.deudaPct, 0)})</span>
            <div className="cifra text-base text-marfil mt-0.5">{moneda(resultado.equityTotal)}</div>
          </div>
        </div>

        {/* Comparativa Compra Directa vs. Aportación al Fideicomiso / PAC */}
        <div className="border-t border-linea pt-4 space-y-3">
          <h3 className="font-titulo text-lg text-marfil">
            Comparativa: Compra Directa vs. Aportación al Fideicomiso / PAC
          </h3>
          {!resultado.comparativaPac ? (
            <p className="text-xs text-arena bg-noche/50 border border-linea rounded-xl p-3">
              Captura un <strong>Precio pedido propietario</strong> mayor a $0 para comparar la viabilidad de compra directa frente a la aportación al PAC / Fideicomiso.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-noche/60 border border-linea rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-titulo text-base text-marfil">Compra directa</h4>
                  <span className="text-xs border border-linea rounded-full px-2.5 py-0.5 text-arena">
                    {resultado.comparativaPac.compraDirecta.viabilidad}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div>
                    <dt className="text-terciario">Tope pagable</dt>
                    <dd className="cifra text-marfil font-medium">
                      {moneda(resultado.comparativaPac.compraDirecta.desembolsoInicialTierra)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-terciario">Precio pedido</dt>
                    <dd className="cifra text-marfil font-medium">
                      {moneda(resultado.comparativaPac.compraDirecta.precioPedido)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-terciario">Descuento / ahorro requerido</dt>
                    <dd className="cifra text-oro font-medium">
                      {moneda(resultado.comparativaPac.compraDirecta.ahorroRequerido)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="bg-noche/60 border border-oro/50 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-titulo text-base text-oro">Aportación al Fideicomiso / PAC</h4>
                  <span className="text-xs border border-oro/50 rounded-full px-2.5 py-0.5 text-oro">
                    Horizonte {resultado.comparativaPac.aportacionPac.horizontesPacAnios} años
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div>
                    <dt className="text-terciario">Valor reconocido en PAC</dt>
                    <dd className="cifra text-marfil font-medium">
                      {moneda(resultado.comparativaPac.aportacionPac.valorAportacionReconocido)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-terciario">Participación equity est.</dt>
                    <dd className="cifra text-marfil font-medium">
                      {porcentaje(resultado.comparativaPac.aportacionPac.participacionEquityEstimadaPct)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-terciario">Flujo anual proyectado socio</dt>
                    <dd className="cifra text-salvia font-medium">
                      {moneda(resultado.comparativaPac.aportacionPac.flujoAnualProyectadoSocio)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-terciario">Rescate total en horizonte</dt>
                    <dd className="cifra text-ambar font-medium">
                      {moneda(resultado.comparativaPac.aportacionPac.rescateTotalHorizonte)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>

        {/* Termómetro anti-especulación ("Ciudad feudal") y regla PAC */}
        <div className="border-t border-linea pt-4">
          <div className="bg-noche/60 border border-linea rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 min-w-[220px] flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs uppercase tracking-wider text-oro">
                  Termómetro anti-especulación · Ciudad feudal
                </span>
                <span
                  className={`text-[11px] border rounded-full px-2.5 py-0.5 ${
                    resultado.asequibilidad.estatus === 'accesible'
                      ? 'border-salvia text-salvia'
                      : resultado.asequibilidad.estatus === 'tension_moderada'
                        ? 'border-oro text-oro'
                        : resultado.asequibilidad.estatus === 'riesgo_desplazamiento'
                          ? 'border-ladrillo text-ladrillo'
                          : 'border-linea text-arena'
                  }`}
                >
                  {resultado.asequibilidad.estatus === 'accesible'
                    ? 'Accesible para talento local'
                    : resultado.asequibilidad.estatus === 'tension_moderada'
                      ? 'Tensión moderada (+≤35%)'
                      : resultado.asequibilidad.estatus === 'riesgo_desplazamiento'
                        ? 'Riesgo de desplazamiento · requiere PAC o subsidio cruzado'
                        : 'Sin referencia'}
                </span>
              </div>
              <p className="text-xs text-arena">
                Renta bruta requerida para cubrir este retorno:{' '}
                <strong className="cifra text-marfil">
                  {moneda(resultado.asequibilidad.rentaRequeridaM2Mes)}/m²/mes
                </strong>{' '}
                vs. tope accesible{' '}
                <strong className="cifra text-marfil">
                  {moneda(resultado.asequibilidad.topeAccesibleM2Mes)}/m²/mes
                </strong>
                {resultado.asequibilidad.estatus !== 'sin_referencia' && (
                  <span className="cifra text-terciario">
                    {' '}({resultado.asequibilidad.excesoPct >= 0 ? '+' : ''}
                    {resultado.asequibilidad.excesoPct.toFixed(1)}%)
                  </span>
                )}
              </p>
              <p className="text-[11px] text-terciario">
                Regla PAC: los beneficios comerciales del Fideicomiso aplican únicamente a predios integrados a una ruta urbanizada activa.
              </p>
            </div>
          </div>
        </div>
      </article>

      {/* Bloque 2: Padrón Privado por Cuadra (C01-C80) */}
      <article className="tarjeta p-4 sm:p-6 text-marfil space-y-5">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[220px]">
            <div className="flex items-center gap-2 text-oro text-xs uppercase tracking-wider">
              <Building2 size={14} />
              <span>Padrón privado por cuadra (C01–C80)</span>
            </div>
            <h2 className="font-titulo text-2xl text-marfil mt-1">
              Seguimiento confidencial de predios
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="boton-secundario !py-2 !px-3 text-xs flex items-center gap-1.5"
              onClick={cargarPredios}
              disabled={cargando}
            >
              <RefreshCw size={13} className={cargando ? 'animate-spin' : ''} />
              Actualizar
            </button>
            <button
              type="button"
              className="boton-primario !py-2 !px-3 text-xs flex items-center gap-1.5"
              onClick={() => {
                setPredioSeleccionadoId('')
                setForm(formVacio(filtroCuadra))
                setErrorOperacion(null)
                setMensajeOk(null)
              }}
            >
              <Plus size={14} />
              Nuevo predio
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-xs text-arena">Filtrar por cuadra</span>
            <select
              className="campo !py-2 !px-3 text-sm"
              value={filtroCuadra}
              onChange={(e) => setFiltroCuadra(e.target.value)}
            >
              <option value="">Todas las cuadras (C01–C80)</option>
              {(CUADRAS_PAC_80.length ? CUADRAS_PAC_80 : CUADRA_IDS).map((cid) => (
                <option key={cid} value={cid}>{cid}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-arena">Filtrar por zona PAC</span>
            <select
              className="campo !py-2 !px-3 text-sm"
              value={filtroZonaPac}
              onChange={(e) => setFiltroZonaPac(e.target.value)}
            >
              <option value="">Todas las zonas</option>
              {ZONAS_PAC_FILTRO.map((z) => (
                <option key={z.id} value={z.id}>{z.label}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-arena">Filtrar por estatus</span>
            <select
              className="campo !py-2 !px-3 text-sm"
              value={filtroEstatus}
              onChange={(e) => setFiltroEstatus(e.target.value)}
            >
              <option value="">Todos los estatus</option>
              {ESTATUS_PREDIOS.map((est) => (
                <option key={est} value={est}>
                  {ETIQUETAS_ESTATUS_PREDIOS[est] || est}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-arena">Buscar en padrón</span>
            <input
              type="search"
              className="campo !py-2 !px-3 text-sm"
              placeholder="Alias, frente, ID o notas…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-arena">
            <span>Fideicomiso PAC:</span>
            <select
              className="campo !py-1.5 !px-2.5 text-xs !w-auto min-w-[11rem]"
              value={filtroFideicomiso}
              onChange={(e) => setFiltroFideicomiso(e.target.value)}
              aria-label="Filtrar por elegibilidad Fideicomiso PAC"
            >
              <option value="">Todas las condiciones</option>
              <option value="elegible_fideicomiso">Elegible Fideicomiso PAC</option>
              <option value="en_pac_esperando_ruta">En PAC · espera ruta</option>
              <option value="fuera_del_pac">Fuera del PAC</option>
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-marfil cursor-pointer bg-noche/50 border border-linea rounded-lg px-3 py-1.5">
            <input
              type="checkbox"
              className="accent-[#8FA382]"
              checked={soloRutaActiva}
              onChange={(e) => setSoloRutaActiva(e.target.checked)}
            />
            <span>Solo en ruta activa</span>
          </label>

          {(filtroCuadra || filtroZonaPac || filtroEstatus || filtroFideicomiso || soloRutaActiva || busqueda) && (
            <button
              type="button"
              className="text-xs text-oro hover:underline ml-auto"
              onClick={() => {
                setFiltroCuadra('')
                setFiltroZonaPac('')
                setFiltroEstatus('')
                setFiltroFideicomiso('')
                setSoloRutaActiva(false)
                setBusqueda('')
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>

        {mensajeOk && (
          <p role="status" className="text-xs text-salvia bg-noche/60 border border-salvia/50 rounded-xl px-3 py-2">
            {mensajeOk}
          </p>
        )}
        {errorOperacion && (
          <p role="alert" className="text-xs text-ladrillo bg-noche/60 border border-ladrillo/60 rounded-xl px-3 py-2">
            {errorOperacion}
          </p>
        )}

        {/* Formulario Agregar / Editar Predio */}
        <form onSubmit={manejarGuardar} className="bg-elevada border border-linea rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-titulo text-base text-marfil">
              {form.id ? `Editando predio ${form.id}` : 'Registrar predio en padrón privado'}
            </h3>
            {form.id && (
              <button
                type="button"
                className="text-xs text-arena hover:text-marfil underline"
                onClick={() => {
                  setPredioSeleccionadoId('')
                  setForm(formVacio(filtroCuadra))
                }}
              >
                Cancelar edición
              </button>
            )}
          </div>

          <div className="bg-noche/50 border border-linea rounded-xl p-3 space-y-2">
            <label className="block space-y-1">
              <span className="text-xs text-oro flex items-center gap-1.5">
                <Search size={12} /> Buscar dirección, negocio o ID en padrón PAC (80 cuadras) para autorrellenar
              </span>
              <input
                type="search"
                className="campo !py-1.5 !px-3 text-xs"
                placeholder="Ej. Obregón 58, Su Super Burro, El Parián, C34…"
                value={buscaUnidadPac}
                onChange={(e) => setBuscaUnidadPac(e.target.value)}
              />
            </label>
            {sugerenciasPac.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sugerenciasPac.map((u) => (
                  <button
                    key={u.unidad_id}
                    type="button"
                    className="text-[11px] text-left border border-oro/40 hover:border-oro bg-noche/60 text-marfil rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5"
                    onClick={() => { aplicarUnidadAForm(u); setBuscaUnidadPac('') }}
                  >
                    <MapPin size={11} className="text-oro shrink-0" />
                    <span>{u.etiqueta_corta} ({u.cuadra_id})</span>
                    {u.negocios?.[0]?.nombre && (
                      <span className="text-arena">· {u.negocios[0].nombre}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs text-arena">Alias interno</span>
              <input
                type="text"
                className="campo !py-2 !px-3 text-sm"
                placeholder="Ej. Predio esquina norte"
                value={form.alias}
                onChange={(e) => setForm((f) => ({ ...f, alias: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Frente / calle</span>
              <input
                type="text"
                className="campo !py-2 !px-3 text-sm"
                placeholder="Calle y referencia"
                value={form.frente_calle}
                onChange={(e) => setForm((f) => ({ ...f, frente_calle: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Cuadra (C01–C80)</span>
              <select
                className="campo !py-2 !px-3 text-sm"
                value={form.cuadra_id}
                onChange={(e) => setForm((f) => ({ ...f, cuadra_id: e.target.value }))}
              >
                <option value="">Sin asignar</option>
                {(CUADRAS_PAC_80.length ? CUADRAS_PAC_80 : CUADRA_IDS).map((cid) => (
                  <option key={cid} value={cid}>{cid}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Edificio 3D (opcional)</span>
              <input
                type="text"
                className="campo !py-2 !px-3 text-sm"
                placeholder="Ej. D1-08"
                value={form.edificio_id}
                onChange={(e) => setForm((f) => ({ ...f, edificio_id: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Superficie terreno (m²)</span>
              <input
                type="number"
                min="0"
                step="any"
                className="campo !py-2 !px-3 text-sm cifra"
                value={form.m2_terreno}
                onChange={(e) => setForm((f) => ({ ...f, m2_terreno: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Contacto / referencia interna</span>
              <input
                type="text"
                className="campo !py-2 !px-3 text-sm"
                placeholder="Canal o contacto privado"
                value={form.contacto_ref}
                onChange={(e) => setForm((f) => ({ ...f, contacto_ref: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Estatus de negociación</span>
              <select
                className="campo !py-2 !px-3 text-sm"
                value={form.estatus_negociacion}
                onChange={(e) => setForm((f) => ({ ...f, estatus_negociacion: e.target.value }))}
              >
                {ESTATUS_PREDIOS.map((est) => (
                  <option key={est} value={est}>
                    {ETIQUETAS_ESTATUS_PREDIOS[est] || est}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Precio pedido (MXN)</span>
              <input
                type="number"
                min="0"
                step="any"
                className="campo !py-2 !px-3 text-sm cifra"
                value={form.precio_pedido}
                onChange={(e) => setForm((f) => ({ ...f, precio_pedido: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Opinión valor banqueta ($/m²)</span>
              <input
                type="number"
                min="0"
                step="any"
                className="campo !py-2 !px-3 text-sm cifra"
                value={form.valor_banqueta_m2}
                onChange={(e) => setForm((f) => ({ ...f, valor_banqueta_m2: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Valor residual máx. (MXN)</span>
              <input
                type="number"
                min="0"
                step="any"
                className="campo !py-2 !px-3 text-sm cifra"
                value={form.valor_residual_max}
                onChange={(e) => setForm((f) => ({ ...f, valor_residual_max: e.target.value }))}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-arena">Esquema propuesto</span>
              <select
                className="campo !py-2 !px-3 text-sm"
                value={form.esquema_propuesto}
                onChange={(e) => setForm((f) => ({ ...f, esquema_propuesto: e.target.value }))}
              >
                {ESQUEMAS_PROPUESTOS.map((esq) => (
                  <option key={esq.id} value={esq.id}>{esq.etiqueta}</option>
                ))}
              </select>
            </label>

            <label className="flex items-start gap-2.5 sm:col-span-2 lg:col-span-3 bg-noche/50 border border-linea rounded-xl p-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 accent-[#8FA382]"
                checked={Boolean(form.en_ruta_activa)}
                onChange={(e) => setForm((f) => ({ ...f, en_ruta_activa: e.target.checked }))}
              />
              <span className="text-xs text-marfil">
                <strong>Sobre ruta urbanizada activa (habilita adhesión al Fideicomiso PAC)</strong>
                <span className="block text-[11px] text-terciario mt-0.5">
                  Regla 21-oct: aunque el predio esté dentro del PAC, no entra al Fideicomiso si su calle aún no forma parte de una ruta urbanizada activa.
                </span>
              </span>
            </label>

            <div className="sm:col-span-2 lg:col-span-3 rounded-xl bg-noche/60 border border-oro/30 px-3 py-2 text-xs text-arena">
              <strong className="text-oro">Regla operativa: 1 Clave Catastral = 1 Decisor Responsable</strong> · Todo contacto y acuerdo se respalda por correo oficial + minutas de reuniones/videollamadas grabadas (toma de decisiones y votaciones).
            </div>

            <label className="block space-y-1 sm:col-span-2 lg:col-span-3">
              <span className="text-xs text-arena">Notas privadas de negociación</span>
              <textarea
                rows={2}
                className="campo !py-2 !px-3 text-sm"
                placeholder="Correo oficial del decisor, liga a minuta grabada, votaciones, acuerdos preliminares o condiciones de fideicomiso…"
                value={form.notas}
                onChange={(e) => setForm((f) => ({ ...f, notas: e.target.value }))}
              />
            </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button type="submit" className="boton-primario !py-2 !px-4 text-xs" disabled={guardando}>
              {guardando ? 'Guardando…' : form.id ? `Guardar cambios (${form.id})` : 'Guardar predio'}
            </button>
          </div>
        </form>

        {/* Lista del padrón */}
        <div className="space-y-3">
          {prediosFiltrados.length === 0 ? (
            <p className="text-sm text-arena bg-noche/50 border border-linea rounded-xl p-4">
              {cargando
                ? 'Cargando padrón privado de predios…'
                : 'No hay predios que coincidan con el filtro actual.'}
            </p>
          ) : (
            prediosFiltrados.map((p) => {
              const cuadraTrim = String(p.cuadra_id || '').trim().toUpperCase()
              const visorUrl = cuadraTrim
                ? (urlVisorCuadra(cuadraTrim, { base: BASE }) ||
                  (/^C(3[4-9]|[4-7]\d|80)$/.test(cuadraTrim)
                    ? `${BASE}?seccion=mapa&pac=todo&cuadra=${encodeURIComponent(cuadraTrim)}`
                    : null))
                : null
              const zonaPac = cuadraTrim ? resolverZonaPac(cuadraTrim) : null
              const badgeZona = zonaPac ? BADGE_ZONA_PAC[zonaPac.estado] : null
              const claseEstatus = BADGE_ESTATUS[p.estatus_negociacion] || 'border-linea text-arena'
              const { enRutaActiva, notasLimpias } = extraerMarcaRutaActiva(p.notas)
              const elegibilidad = evaluarElegibilidadFideicomiso({
                zonaPac: zonaPac?.estado,
                enRutaActiva,
                estatusAsequibilidad: p.estatus_asequibilidad,
              })
              const badgeFideicomiso =
                BADGE_ELEGIBILIDAD_FIDEICOMISO[elegibilidad.estado] || BADGE_ELEGIBILIDAD_FIDEICOMISO.fuera_del_pac
              const seleccionado = predioSeleccionadoId === p.id
              return (
                <div
                  key={p.id}
                  className={`bg-noche/60 border rounded-xl p-4 space-y-3 ${
                    seleccionado ? 'border-oro' : 'border-linea'
                  }`}
                >
                  <div className="flex flex-wrap items-start gap-2">
                    <span className="cifra text-xs font-semibold text-oro border border-oro/50 rounded-md px-2 py-0.5">
                      {p.id}
                    </span>
                    {p.cuadra_id && (
                      <span className="cifra text-xs text-marfil border border-linea rounded-md px-2 py-0.5">
                        {p.cuadra_id}
                      </span>
                    )}
                    {(() => {
                      const uVinc = p.edificio_id && typeof resolverUnidadPorModeloId === 'function'
                        ? resolverUnidadPorModeloId(unidadesPac, p.edificio_id)
                        : null
                      if (!uVinc) return null
                      return (
                        <span className="text-xs text-oro border border-oro/40 rounded-md px-2 py-0.5 inline-flex items-center gap-1">
                          <Store size={11} />
                          {uVinc.etiqueta_corta}
                          {uVinc.catastro?.claves_catastrales?.length ? ` · Cat. ${uVinc.catastro.claves_catastrales[0]}` : ' · Cat. pendiente'}
                        </span>
                      )
                    })()}
                    {badgeZona && (
                      <span className={`text-xs border rounded-full px-2.5 py-0.5 ${badgeZona.clase}`}>
                        {badgeZona.texto(zonaPac)}
                      </span>
                    )}
                    <span className={`text-xs border rounded-full px-2.5 py-0.5 ${badgeFideicomiso.clase}`}>
                      {badgeFideicomiso.texto}
                    </span>
                    <span className={`text-xs border rounded-full px-2.5 py-0.5 ${claseEstatus}`}>
                      {ETIQUETAS_ESTATUS_PREDIOS[p.estatus_negociacion] || p.estatus_negociacion || 'Sin contacto'}
                    </span>
                    <div className="flex-1 min-w-[160px]">
                      <div className="font-titulo text-base text-marfil break-words">
                        {p.alias || 'Predio sin alias'}
                      </div>
                      {p.frente_calle && (
                        <div className="text-xs text-arena break-words">{p.frente_calle}</div>
                      )}
                    </div>

                    {visorUrl && (
                      <a
                        href={visorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-oro hover:underline inline-flex items-center gap-1 shrink-0 py-1 px-2 border border-oro/40 rounded-lg"
                      >
                        Ver cuadra en 3D <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
                    <div>
                      <dt className="text-terciario">Superficie</dt>
                      <dd className="cifra text-marfil">
                        {p.m2_terreno ? metros2(p.m2_terreno) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-terciario">Precio pedido</dt>
                      <dd className="cifra text-marfil">
                        {p.precio_pedido !== '' && p.precio_pedido !== undefined ? moneda(p.precio_pedido) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-terciario">Banqueta $/m²</dt>
                      <dd className="cifra text-marfil">
                        {p.valor_banqueta_m2 !== '' && p.valor_banqueta_m2 !== undefined ? moneda(p.valor_banqueta_m2) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-terciario">Residual máximo</dt>
                      <dd className="cifra text-ambar">
                        {p.valor_residual_max !== '' && p.valor_residual_max !== undefined ? moneda(p.valor_residual_max) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-terciario">Esquema</dt>
                      <dd className="text-marfil">
                        {ETIQUETA_ESQUEMA[p.esquema_propuesto] || p.esquema_propuesto || 'Por definir'}
                      </dd>
                    </div>
                  </dl>

                  {(p.contacto_ref || notasLimpias) && (
                    <div className="text-xs text-arena space-y-1 border-t border-linea/60 pt-2">
                      {p.contacto_ref && (
                        <div>
                          <span className="text-terciario">Referencia:</span> {p.contacto_ref}
                        </div>
                      )}
                      {notasLimpias && (
                        <div className="break-words">
                          <span className="text-terciario">Notas:</span> {notasLimpias}
                        </div>
                      )}
                    </div>
                  )}

                  <details className="border-t border-linea/60 pt-2">
                    <summary className="cursor-pointer text-xs text-arena hover:text-marfil select-none">
                      Paquete de adhesión al Fideicomiso PAC · mesa de negociación
                    </summary>
                    <div className="mt-2 bg-elevada/70 border border-linea rounded-xl p-3 space-y-2.5 text-xs">
                      <p className="text-marfil">{elegibilidad.etiqueta}</p>
                      <p className="text-[11px] text-terciario">{elegibilidad.detalle}</p>
                      {elegibilidad.advertenciaAntiEspeculacion && (
                        <p className="text-[11px] text-ladrillo" role="alert">
                          {elegibilidad.advertenciaAntiEspeculacion}
                        </p>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-salvia mb-1">
                            Beneficios al adherirse
                          </div>
                          <ul className="space-y-1 text-[11px] text-arena">
                            {PAQUETE_ADHESION_FIDEICOMISO.beneficios.map((b) => (
                              <li key={b.id}>• <strong className="text-marfil">{b.titulo}</strong>: {b.detalle}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-oro mb-1">
                            Contraprestaciones
                          </div>
                          <ul className="space-y-1 text-[11px] text-arena">
                            {PAQUETE_ADHESION_FIDEICOMISO.contraprestaciones.map((c) => (
                              <li key={c.id}>• <strong className="text-marfil">{c.titulo}</strong>: {c.detalle}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </details>

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-linea/60">
                    <span className="text-[11px] text-terciario flex-1 min-w-[160px]">
                      {p.actualizado_por ? `Actualizado por ${p.actualizado_por}` : 'Sin trazabilidad previa'}
                      {p.actualizado_en ? ` · ${fechaHora(p.actualizado_en)}` : ''}
                    </span>
                    <button
                      type="button"
                      className="boton-secundario !py-1.5 !px-3 text-xs flex items-center gap-1"
                      onClick={() => cargarPredioEnCalculadora(p)}
                    >
                      <Calculator size={12} />
                      Cargar en calculadora
                    </button>
                    <button
                      type="button"
                      className="boton-secundario !py-1.5 !px-3 text-xs flex items-center gap-1"
                      onClick={() => seleccionarPredioParaEditar(p)}
                    >
                      <Pencil size={12} />
                      Editar
                    </button>

                    {confirmarEliminarId === p.id ? (
                      <span className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          className="text-xs bg-ladrillo text-noche font-medium rounded-lg px-2.5 py-1.5"
                          onClick={() => manejarEliminar(p.id)}
                          disabled={eliminandoId === p.id}
                        >
                          {eliminandoId === p.id ? 'Eliminando…' : 'Confirmar eliminar'}
                        </button>
                        <button
                          type="button"
                          className="text-xs text-arena hover:text-marfil px-2 py-1.5"
                          onClick={() => setConfirmarEliminarId('')}
                        >
                          Cancelar
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="text-xs text-ladrillo hover:underline inline-flex items-center gap-1 px-2 py-1.5"
                        onClick={() => setConfirmarEliminarId(p.id)}
                      >
                        <Trash2 size={12} />
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </article>
    </section>
  )
}
