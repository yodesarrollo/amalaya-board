// ============================================================================
// Piloto de 60 días · Primer nodo y reglas de elegibilidad al Fideicomiso PAC.
// Módulo ESM puro sin dependencias de React ni datos privados/confidenciales
// (careta pública estricta).
// ============================================================================

export const MARCA_RUTA_ACTIVA = '[RUTA_ACTIVA]'
export const CLAVE_BORRADOR_PILOTO_60 = 'amalaya.piloto60.v1'

const ZONAS_DENTRO_PAC = new Set(['zona_nucleo', 'pac', 'parcial_pac'])

/**
 * Tres fases de la Propuesta YoDesarrollo para Amalaya (piloto de 60 días
 * para validar el primer nodo antes de escalar al resto del polígono).
 */
export const FASES_PILOTO_60_DIAS = Object.freeze([
  Object.freeze({
    id: 'fase-1',
    orden: 1,
    ventana: 'Días 1–10',
    titulo: 'Elegir nodo y línea base',
    resumen:
      'Nodo elegido, interlocutor de Amalaya, lista de datos críticos con fuente, fecha y responsable.',
    entregables: Object.freeze([
      Object.freeze({ id: 'f1-nodo', etiqueta: 'Nodo elegido entre candidatos del piloto' }),
      Object.freeze({ id: 'f1-interlocutor', etiqueta: 'Interlocutor único de Amalaya designado' }),
      Object.freeze({
        id: 'f1-datos-criticos',
        etiqueta: 'Lista de datos críticos con fuente, fecha y responsable',
      }),
    ]),
  }),
  Object.freeze({
    id: 'fase-2',
    orden: 2,
    ventana: 'Días 11–45',
    titulo: 'Expediente integrado y validación semanal',
    resumen:
      'Tenencia, operador propuesto, demanda, inversión, operación CAM, acuerdos y escenarios comparables.',
    entregables: Object.freeze([
      Object.freeze({ id: 'f2-tenencia', etiqueta: 'Tenencia y estatus jurídico de predios clave' }),
      Object.freeze({ id: 'f2-operador', etiqueta: 'Operador propuesto y modelo de gestión' }),
      Object.freeze({ id: 'f2-demanda', etiqueta: 'Demanda estimada, flujos y mezcla comercial' }),
      Object.freeze({ id: 'f2-inversion', etiqueta: 'Inversión (CAPEX) y estructura financiera' }),
      Object.freeze({ id: 'f2-cam', etiqueta: 'Operación CAM (mantenimiento, seguridad y cuota)' }),
      Object.freeze({ id: 'f2-acuerdos', etiqueta: 'Acuerdos preliminares con propietarios y ciudad' }),
      Object.freeze({
        id: 'f2-escenarios',
        etiqueta: 'Escenarios comparables (compra directa vs. aportación PAC)',
      }),
    ]),
  }),
  Object.freeze({
    id: 'fase-3',
    orden: 3,
    ventana: 'Día 60',
    titulo: 'Decisión registrada',
    resumen:
      'Avanzar, ajustar o pausar el nodo con razones, evidencia y siguiente responsable.',
    entregables: Object.freeze([
      Object.freeze({ id: 'f3-resolucion', etiqueta: 'Resolución formal: avanzar, ajustar o pausar el nodo' }),
      Object.freeze({ id: 'f3-razones', etiqueta: 'Razones técnicas y financieras documentadas' }),
      Object.freeze({ id: 'f3-evidencia', etiqueta: 'Evidencia integrada y actas semanales de soporte' }),
      Object.freeze({ id: 'f3-responsable', etiqueta: 'Siguiente responsable y fecha de arranque o ajuste' }),
    ]),
  }),
])

/**
 * Candidatos 100% careta-safe para el primer nodo piloto de 60 días.
 */
export const NODOS_CANDIDATOS_PILOTO = Object.freeze([
  Object.freeze({
    id: 'NODO-A',
    nombre: 'Cuadra piloto 25 / C10 (Obregón · Plaza Hidalgo)',
    cuadraId: 'C10',
    zonaPac: 'pac',
    resumen: 'Base 3D detallada y ensayo de sombra/corte de referencia disponibles.',
    ventajaPiloto: 'Menor fricción técnica para arrancar de inmediato con modelo 3D y cortes listos.',
  }),
  Object.freeze({
    id: 'NODO-B',
    nombre: 'Eje Guerrero (Mercado Municipal No. 1 · El Parián)',
    cuadraId: null,
    zonaPac: 'pac',
    resumen: 'Polo de flujo diurno existente conectado al tramo norte del PAC (Ola A).',
    ventajaPiloto: 'Demanda peatonal diurna consolidada para validar activación comercial temprana.',
  }),
  Object.freeze({
    id: 'NODO-C',
    nombre: 'Corredor Chihuahua – Garmendia (Zona Núcleo)',
    cuadraId: null,
    zonaPac: 'zona_nucleo',
    resumen: 'Tramo tipo de 200 m para calibrar CAPEX, CAM y reglas del Fideicomiso.',
    ventajaPiloto: 'Referencia replicable en Zona Núcleo para fijar costos unitarios y cuota CAM.',
  }),
])

/**
 * Resumen de beneficios y contraprestaciones del Fideicomiso PAC (sesión 21-oct).
 */
export const PAQUETE_ADHESION_FIDEICOMISO = Object.freeze({
  reglaMadre:
    'No se habilitan beneficios del Fideicomiso aunque el predio esté dentro del PAC si su calle aún no forma parte de una ruta urbanizada activa.',
  beneficios: Object.freeze([
    Object.freeze({
      id: 'mesas_35',
      titulo: '+35% franja de mesas frente a fachada',
      detalle: 'Ampliación autorizada de operación en banqueta frente al comercio adherido.',
    }),
    Object.freeze({
      id: 'vendedores_itinerantes',
      titulo: '1–2 vendedores itinerantes tipo estadio sin cuota extra',
      detalle: 'Venta móvil vinculada al predio adherido dentro de la ruta urbanizada activa.',
    }),
    Object.freeze({
      id: 'pauta_pantallas',
      titulo: 'Pauta en pantallas/directorio',
      detalle: 'Visibilidad en señalética digital, directorio del corredor y agenda cultural.',
    }),
  ]),
  contraprestaciones: Object.freeze([
    Object.freeze({
      id: 'ruta_urbanizada_activa',
      titulo: 'Ruta urbanizada activa',
      detalle: 'Ubicarse dentro del polígono PAC sobre un frente urbanizado y en operación.',
    }),
    Object.freeze({
      id: 'cuota_cam',
      titulo: 'Cuota CAM',
      detalle: 'Contribución periódica al mantenimiento común, limpieza, sombra y operación del corredor.',
    }),
    Object.freeze({
      id: 'candado_anti_especulacion',
      titulo: 'Candado anti-especulación',
      detalle: 'Respeto al tope de renta accesible para proteger talento y comercio local.',
    }),
  ]),
})

/**
 * Evalúa la elegibilidad al Fideicomiso PAC aplicando la regla estricta del 21-oct:
 * estar en el PAC no basta si el frente aún no pertenece a una ruta urbanizada activa.
 */
export function evaluarElegibilidadFideicomiso({
  zonaPac,
  enRutaActiva,
  estatusAsequibilidad,
} = {}) {
  const zona = typeof zonaPac === 'string' ? zonaPac.trim() : ''
  const dentroDelPac = Boolean(zona && zona !== 'contexto_urbano' && ZONAS_DENTRO_PAC.has(zona))
  const rutaActiva = enRutaActiva === true
  const alertaRenta = estatusAsequibilidad === 'riesgo_desplazamiento'
  const advertenciaAntiEspeculacion = alertaRenta
    ? 'Alerta anti-especulación: la renta requerida supera el tope accesible (>35%); aplica candado de renta accesible o subsidio cruzado antes de formalizar el Fideicomiso.'
    : null

  if (!dentroDelPac) {
    return {
      estado: 'fuera_del_pac',
      elegible: false,
      dentroDelPac: false,
      enRutaActiva: rutaActiva,
      etiqueta: 'Fuera del PAC · sin elegibilidad al Fideicomiso',
      etiquetaCorta: 'Fuera del PAC',
      detalle:
        'El predio cae fuera del polígono operativo del PAC; no accede a beneficios comerciales del Fideicomiso.',
      beneficiosHabilitados: [],
      alertaRenta,
      advertenciaAntiEspeculacion,
    }
  }

  if (!rutaActiva) {
    return {
      estado: 'en_pac_esperando_ruta',
      elegible: false,
      dentroDelPac: true,
      enRutaActiva: false,
      etiqueta: 'En PAC · pendiente de ruta urbanizada activa',
      etiquetaCorta: 'En PAC · espera ruta',
      detalle:
        'Predio dentro del PAC, pero sin ruta urbanizada activa: aún no entra al Fideicomiso ni habilita beneficios comerciales.',
      beneficiosHabilitados: [],
      alertaRenta,
      advertenciaAntiEspeculacion,
    }
  }

  return {
    estado: 'elegible_fideicomiso',
    elegible: true,
    dentroDelPac: true,
    enRutaActiva: true,
    etiqueta: 'Elegible Fideicomiso PAC · habilita mesas 35%, vendedores itinerantes y pauta',
    etiquetaCorta: 'Elegible Fideicomiso PAC',
    detalle:
      'Cumple doble condición (dentro del PAC + ruta urbanizada activa), sujeto a cuota CAM y candado anti-especulación.',
    beneficiosHabilitados: PAQUETE_ADHESION_FIDEICOMISO.beneficios,
    alertaRenta,
    advertenciaAntiEspeculacion,
  }
}

/**
 * Extrae de manera limpia e idempotente el token discreto `[RUTA_ACTIVA]`
 * desde el campo `notas` de Predios, devolviendo `{ enRutaActiva, notasLimpias }`.
 */
export function extraerMarcaRutaActiva(notas) {
  const texto = notas == null ? '' : String(notas)
  const enRutaActiva = /\[RUTA_ACTIVA\]/.test(texto)
  if (!enRutaActiva) {
    return { enRutaActiva: false, notasLimpias: texto.trim() }
  }

  const notasLimpias = texto
    .split(/\r?\n/)
    .reduce((acc, linea) => {
      const teniaMarca = /\[RUTA_ACTIVA\]/.test(linea)
      if (!teniaMarca) {
        acc.push(linea)
        return acc
      }
      const limpia = linea
        .replace(/[ \t]*\[RUTA_ACTIVA\][ \t]*/g, ' ')
        .replace(/[ \t]{2,}/g, ' ')
        .trim()
      if (limpia !== '') acc.push(limpia)
      return acc
    }, [])
    .join('\n')
    .trim()

  return { enRutaActiva: true, notasLimpias }
}

/**
 * Serializa limpiamente e idempotentemente el token `[RUTA_ACTIVA]` en `notas`
 * para mantener retrocompatibilidad con las 15 columnas actuales de Predios en Code.gs.
 */
export function aplicarMarcaRutaActiva(notas, activo) {
  const { notasLimpias } = extraerMarcaRutaActiva(notas)
  if (activo !== true) return notasLimpias
  return notasLimpias ? `${notasLimpias} ${MARCA_RUTA_ACTIVA}` : MARCA_RUTA_ACTIVA
}

/**
 * Genera el texto limpio de la minuta / acta de arranque del Día 1 para el
 * piloto de 60 días, listo para copiar al portapapeles.
 */
export function generarActaArranquePiloto({
  nodoId,
  interlocutor,
  fechaInicio,
  criteriosExito,
} = {}) {
  const idNormalizado = typeof nodoId === 'string' ? nodoId.trim().toUpperCase() : ''
  const nodo = NODOS_CANDIDATOS_PILOTO.find((n) => n.id === idNormalizado) || null
  const etiquetaNodo = nodo
    ? `${nodo.id} · ${nodo.nombre}`
    : (typeof nodoId === 'string' && nodoId.trim() ? nodoId.trim() : 'Por definir')
  const detalleNodo = nodo ? nodo.resumen : 'Pendiente seleccionar nodo candidato del piloto.'

  const interlocutorTxt =
    typeof interlocutor === 'string' && interlocutor.trim()
      ? interlocutor.trim()
      : 'Por confirmar (Amalaya)'
  const fechaTxt =
    typeof fechaInicio === 'string' && fechaInicio.trim()
      ? fechaInicio.trim()
      : 'Por definir'

  let criteriosLista = []
  if (Array.isArray(criteriosExito)) {
    criteriosLista = criteriosExito.map((c) => String(c || '').trim()).filter(Boolean)
  } else if (typeof criteriosExito === 'string' && criteriosExito.trim()) {
    criteriosLista = criteriosExito
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean)
  }

  if (criteriosLista.length === 0) {
    criteriosLista = [
      'Días 1–10: nodo elegido, interlocutor único y lista de datos críticos con fuente, fecha y responsable.',
      'Días 11–45: expediente integrado (tenencia, operador, demanda, inversión, operación CAM, acuerdos y escenarios comparables).',
      'Día 60: decisión registrada (avanzar, ajustar o pausar) con razones, evidencia y siguiente responsable.',
    ]
  }

  const lineasFases = FASES_PILOTO_60_DIAS.map(
    (f) => `- ${f.ventana} (${f.titulo}): ${f.resumen}`,
  )
  const lineasCriterios = criteriosLista.map((c) => `- ${c}`)

  return [
    'MINUTA DE ARRANQUE · DÍA 1 — PILOTO DE 60 DÍAS (PRIMER NODO)',
    'Propuesta YoDesarrollo para Amalaya',
    '',
    `Nodo seleccionado: ${etiquetaNodo}`,
    `Base de referencia: ${detalleNodo}`,
    `Interlocutor de Amalaya: ${interlocutorTxt}`,
    `Fecha de arranque: ${fechaTxt}`,
    '',
    'Criterios de éxito del piloto:',
    ...lineasCriterios,
    '',
    'Fases y compromisos (60 días):',
    ...lineasFases,
    '',
    `Regla Fideicomiso PAC: ${PAQUETE_ADHESION_FIDEICOMISO.reglaMadre}`,
  ].join('\n')
}
