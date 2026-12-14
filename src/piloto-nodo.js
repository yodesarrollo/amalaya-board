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

/**
 * Matriz de 14 atributos concretos del corredor y primer nodo piloto
 * (Lámina 14 · cada atributo con línea base, meta 60 días, métrica y vista).
 * Careta pública estricta: cero datos privados de predios o credenciales.
 */
export const MATRIZ_ATRIBUTOS_LAMINA_14 = Object.freeze([
  Object.freeze({
    id: 'ATR-01',
    numero: 1,
    categoria: 'Espacio y sombra',
    atributo: 'Piso peatonal continuo y accesible',
    lineaBase: 'Banquetas irregulares con escalones y desniveles entre frentes.',
    meta60d: 'Trazo nivelado del tramo piloto (≥ 1.5 m libres) con paso de emergencia y dictamen de accesibilidad.',
    metrica: 'Metros lineales continuos sin resaltos y ancho libre (≥ 1.5 m)',
    vistaPortal: 'Amalaya por capas',
  }),
  Object.freeze({
    id: 'ATR-02',
    numero: 2,
    categoria: 'Espacio y sombra',
    atributo: 'Arbolado en zigzag y mitigación de calor',
    lineaBase: 'Exposición solar directa sin cobertura vegetal continua ni riego común.',
    meta60d: 'Paleta vegetal municipal validada, patrón alternado por acera y red de riego definida para el nodo.',
    metrica: '% de sombra peatonal proyectada y reducción de temperatura superficial (°C)',
    vistaPortal: 'Amalaya por capas',
  }),
  Object.freeze({
    id: 'ATR-03',
    numero: 3,
    categoria: 'Espacio y sombra',
    atributo: 'Captación pluvial e infiltración',
    lineaBase: 'Escurrimiento superficial sin retención y encharcamientos en lluvia de temporada.',
    meta60d: 'Evaluación preliminar de cuenca, pendientes y puntos de captación elegibles a deuda verde BDAN.',
    metrica: 'Criterios ambientales cubiertos (4/4) y puntos de captación sin encharcamiento',
    vistaPortal: 'Amalaya por capas',
  }),
  Object.freeze({
    id: 'ATR-04',
    numero: 4,
    categoria: 'Espacio y sombra',
    atributo: 'Cubierta solar y balance energético',
    lineaBase: 'Sin sombreado estructural ni generación limpia en el tramo piloto.',
    meta60d: 'Balance kWh/día (cargas nocturnas vs. cubierta solar a 5.5 HSP) y predimensionamiento de respaldo.',
    metrica: '% de cobertura solar sobre cargas del tramo y respaldo en baterías (kWh)',
    vistaPortal: 'Amalaya por capas',
  }),
  Object.freeze({
    id: 'ATR-05',
    numero: 5,
    categoria: 'Arte y ambiente',
    atributo: 'Murales, esculturas y galería abierta QR',
    lineaBase: 'Pasajes sin curaduría unificada ni canal comercial trazable para artistas locales.',
    meta60d: 'Catálogo piloto de creadores sonorenses con contrato de custodia, seguro y venta QR (10–15%).',
    metrica: 'Obras instaladas pagadas, escaneos QR y ventas locales registradas',
    vistaPortal: 'Amalaya por capas',
  }),
  Object.freeze({
    id: 'ATR-06',
    numero: 6,
    categoria: 'Arte y ambiente',
    atributo: 'Recorrido de botas al ras e iluminación ambiental',
    lineaBase: 'Alumbrado heterogéneo por fachada y ausencia de placas identitarias al nivel del piso.',
    meta60d: 'Detalle constructivo al ras sin tropiezos y esquema fotométrico nocturno acordado para el tramo.',
    metrica: 'Uniformidad lumínica nocturna y recorridos completados sin tropiezos',
    vistaPortal: 'Territorio',
  }),
  Object.freeze({
    id: 'ATR-07',
    numero: 7,
    categoria: 'Tecnología y operación',
    atributo: 'Pantallas, audio zonificado y directorio QR',
    lineaBase: 'Señalética aislada sin agenda cultural común ni inventario de pauta.',
    meta60d: 'Reglas de decibeles/brillo acordadas y directorio QR activo con reserva gratuita a adherentes.',
    metrica: '% de ocupación de pauta comercial y consultas al directorio QR',
    vistaPortal: 'Amalaya por capas',
  }),
  Object.freeze({
    id: 'ATR-08',
    numero: 8,
    categoria: 'Tecnología y operación',
    atributo: 'Wi-Fi público, sensores y centro de fallas',
    lineaBase: 'Sin conectividad común ni bitácora única de mantenimiento con cierre fotográfico.',
    meta60d: 'Mesa de fallas con folio y evidencia de cierre operando junto con línea base térmica, hídrica y eléctrica.',
    metrica: 'Horas promedio de cierre de fallas con evidencia y disponibilidad de red (%)',
    vistaPortal: 'Plan de acción',
  }),
  Object.freeze({
    id: 'ATR-09',
    numero: 9,
    categoria: 'Tecnología y operación',
    atributo: 'Seguridad de proximidad y enlace C5',
    lineaBase: 'Vigilancia fragmentada por comercio sin botones de auxilio ni protocolo común.',
    meta60d: 'Rol de personal de seguridad (incluyendo mujeres) y expediente de enlace C5 y privacidad integrado.',
    metrica: 'Tiempo de atención ante incidentes (min) y cobertura operativa de turnos',
    vistaPortal: 'Plan de acción',
  }),
  Object.freeze({
    id: 'ATR-10',
    numero: 10,
    categoria: 'Comercio y economía',
    atributo: 'Logística de abasto, residuos y baños públicos',
    lineaBase: 'Carga/descarga en horario pico sin separación de residuos ni sanitarios señalizados.',
    meta60d: 'Ventanas horarias valle de abasto, puntos de residuos y convenio de sanitarios públicos para el nodo.',
    metrica: '% de cumplimiento horario de carga/descarga y disponibilidad sanitaria',
    vistaPortal: 'Recintos y negocios',
  }),
  Object.freeze({
    id: 'ATR-11',
    numero: 11,
    categoria: 'Comercio y economía',
    atributo: 'Mezcla comercial y agenda diurna (7 días)',
    lineaBase: 'Actividad concentrada en fines de semana nocturnos con baja tracción matutina.',
    meta60d: 'Calendario piloto diurno (4–5 puestos con retiro antes de 11:00 AM) y programación multiuso del Foro.',
    metrica: 'Afluencia peatonal por franja (visitas/día) y tiempo promedio de estancia',
    vistaPortal: 'Recintos y negocios',
  }),
  Object.freeze({
    id: 'ATR-12',
    numero: 12,
    categoria: 'Comercio y economía',
    atributo: 'Presupuesto común CAM y marcas propias',
    lineaBase: 'Sin fondo operativo común que cubra limpieza, riego, seguridad y programación.',
    meta60d: 'Balance anual CAM cerrado combinando cuotas, pauta, galería QR, terrazas y coleccionables.',
    metrica: '% de cobertura de OPEX CAM y cuota de equilibrio mensual por local',
    vistaPortal: 'Finanzas',
  }),
  Object.freeze({
    id: 'ATR-13',
    numero: 13,
    categoria: 'Gobernanza y suelo',
    atributo: 'Adhesión al Fideicomiso PAC por ruta activa',
    lineaBase: 'Predios dentro del polígono sin reglamento firmado de beneficios y contraprestaciones.',
    meta60d: 'Regla de ruta activa aplicada (+35% franja de mesas, 1–2 vendedores y pauta contra cuota CAM).',
    metrica: 'Comercios adheridos en ruta activa al corriente en cuota CAM',
    vistaPortal: 'Predios y suelo',
  }),
  Object.freeze({
    id: 'ATR-14',
    numero: 14,
    categoria: 'Gobernanza y suelo',
    atributo: 'Candado anti-especulación y techo de renta creativa',
    lineaBase: 'Riesgo de alza especulativa de rentas que desplace comercios locales y creadores.',
    meta60d: 'Filtro residual objetivo (13.5% TIR) y cláusula de renta accesible (≤ 35%) validados para el nodo.',
    metrica: '% de retención de creadores/locales y relación renta sobre ventas (≤ 35%)',
    vistaPortal: 'Predios y suelo',
  }),
])

/**
 * KPIs cuantificables del piloto de 60 días para revisión semanal en junta.
 */
export const KPIS_PILOTO_60_DIAS = Object.freeze([
  Object.freeze({
    id: 'KPI-01',
    indicador: 'Nodo seleccionado, interlocutor único y línea base de datos críticos',
    lineaBase: '3 nodos candidatos definidos; fuentes dispersas',
    meta60d: '1 nodo elegido, 1 interlocutor designado y 100% de datos críticos con fuente y fecha (Día 10)',
    frecuencia: 'Hito Día 10',
    responsable: 'Dirección y Coordinación Amalaya',
  }),
  Object.freeze({
    id: 'KPI-02',
    indicador: 'Afluencia y permanencia peatonal en franjas diurna y nocturna',
    lineaBase: 'Sin conteo continuo por horario en el tramo piloto',
    meta60d: 'Conteo base en 4 franjas horarias y ≥ +20% en estancia promedio hacia la semana 8',
    frecuencia: 'Semanal',
    responsable: 'Operación de Campo y Recintos',
  }),
  Object.freeze({
    id: 'KPI-03',
    indicador: 'Comercios en ruta activa con adhesión preliminar al Fideicomiso PAC',
    lineaBase: '0 comercios adheridos con paquete mesas +35% / vendedores',
    meta60d: '≥ 8 comercios del tramo con carta de adhesión y reglas de banqueta/CAM aceptadas',
    frecuencia: 'Quincenal',
    responsable: 'Estructuración y Enlace Comercial',
  }),
  Object.freeze({
    id: 'KPI-04',
    indicador: 'Cobertura operativa CAM del tramo (ingresos propios + cuotas)',
    lineaBase: '0% de OPEX común fondeado en el corredor',
    meta60d: 'Modelo CAM con ≥ 100% de cobertura sobre OPEX proyectado y cuota de equilibrio validada (Día 45)',
    frecuencia: 'Semanal',
    responsable: 'Finanzas y Fideicomiso PAC',
  }),
  Object.freeze({
    id: 'KPI-05',
    indicador: 'Elegibilidad verde BDAN / EDGE y balance energético del tramo',
    lineaBase: 'Diagnóstico preliminar por integrar por cuadra',
    meta60d: '4 / 4 criterios ambientales documentados y balance solar diario (kWh/día) verificado',
    frecuencia: 'Quincenal',
    responsable: 'Arquitectura e Ingeniería Urbana',
  }),
  Object.freeze({
    id: 'KPI-06',
    indicador: 'Cierre de fallas operativas con evidencia y protocolo C5 / seguridad',
    lineaBase: 'Sin bitácora única ni tiempo promedio de resolución medido',
    meta60d: '100% de incidentes con folio y foto cerrados en < 24 h; expediente C5 y turnos listos',
    frecuencia: 'Semanal',
    responsable: 'Coordinación Operativa CAM',
  }),
  Object.freeze({
    id: 'KPI-07',
    indicador: 'Creadores pagados y retención local bajo tope de renta accesible',
    lineaBase: 'Activaciones aisladas sin cláusula anti-especulación activa',
    meta60d: '≥ 4 activaciones con artistas pagados (QR 10–15%) y 100% de locales piloto bajo tope ≤ 35%',
    frecuencia: 'Mensual / Día 60',
    responsable: 'Curaduría Cultural y Comité PAC',
  }),
  Object.freeze({
    id: 'KPI-08',
    indicador: 'Cierre de expediente integrado y resolución de escalamiento',
    lineaBase: 'Pendiente validación completa de los 7 rubros de la Fase 2',
    meta60d: '7/7 rubros documentados y acta firmada al Día 60 (avanzar, ajustar o pausar nodo)',
    frecuencia: 'Hito Día 60',
    responsable: 'Comité de Socios Amalaya',
  }),
])

/**
 * Resume la matriz de 14 atributos, los KPIs del piloto y las fases de 60 días.
 */
export function resumirMatrizPiloto(
  listaAtributos = MATRIZ_ATRIBUTOS_LAMINA_14,
  listaKpis = KPIS_PILOTO_60_DIAS,
) {
  const atributos = Array.isArray(listaAtributos)
    ? listaAtributos.filter((item) => item && typeof item === 'object')
    : []
  const kpis = Array.isArray(listaKpis)
    ? listaKpis.filter((item) => item && typeof item === 'object')
    : []

  const conteoCategorias = new Map()
  const vistasSet = new Set()
  for (const attr of atributos) {
    const cat = String(attr.categoria || 'Sin categoría').trim() || 'Sin categoría'
    conteoCategorias.set(cat, (conteoCategorias.get(cat) || 0) + 1)
    const vista = String(attr.vistaPortal || '').trim()
    if (vista) vistasSet.add(vista)
  }

  const categorias = Array.from(conteoCategorias, ([categoria, cantidad]) => ({
    categoria,
    cantidad,
  }))
  const vistasPortal = [...vistasSet]
  const totalFases = FASES_PILOTO_60_DIAS.length
  const totalHitos = FASES_PILOTO_60_DIAS.reduce(
    (acc, fase) => acc + (Array.isArray(fase.entregables) ? fase.entregables.length : 0),
    0,
  )

  return {
    totalAtributos: atributos.length,
    totalKpis: kpis.length,
    totalFases,
    totalHitos,
    horizonteDias: 60,
    categorias,
    vistasPortal,
    resumenTexto: `${atributos.length} atributos en ${categorias.length} categorías · ${kpis.length} KPIs del piloto a 60 días · ${totalFases} fases (${totalHitos} hitos)`,
  }
}

function neutralizarCeldaCsv(valor) {
  const texto = valor == null ? '' : String(valor)
  return /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto
}

function escaparCeldaRfc4180(valor) {
  const segura = neutralizarCeldaCsv(valor)
  return `"${segura.replace(/"/g, '""')}"`
}

/**
 * Exporta la matriz de atributos a CSV compatible con RFC-4180 y
 * neutralización estricta anti-inyección de fórmulas (`^[=+\-@\t\r]` → `'`).
 */
export function exportarMatrizPilotoCsv(lista = MATRIZ_ATRIBUTOS_LAMINA_14) {
  const fuente = lista === undefined || lista === null
    ? MATRIZ_ATRIBUTOS_LAMINA_14
    : (Array.isArray(lista) ? lista : [])

  const encabezados = [
    'ID',
    'Número',
    'Categoría',
    'Atributo',
    'Línea base',
    'Meta 60 días',
    'Métrica',
    'Vista en portal',
  ]

  const filas = fuente.map((item) => {
    const fila = item && typeof item === 'object' ? item : {}
    return [
      fila.id ?? '',
      fila.numero ?? '',
      fila.categoria ?? '',
      fila.atributo ?? '',
      fila.lineaBase ?? fila.linea_base ?? '',
      fila.meta60d ?? fila.meta_60d ?? '',
      fila.metrica ?? '',
      fila.vistaPortal ?? fila.vista_portal ?? '',
    ]
  })

  return [encabezados, ...filas]
    .map((fila) => fila.map(escaparCeldaRfc4180).join(','))
    .join('\r\n')
}
