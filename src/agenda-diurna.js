// ============================================================================
// Agenda diurna y uso multipropósito del Foro ("La calle también vive por la
// mañana" · Escena 13 y reunión 21-oct).
// Módulo ESM puro sin dependencias de React ni de sesión; seguro para pruebas
// unitarias en Node y consumo en interfaz pública o privada.
// ============================================================================

export const AGENDA_DIURNA_SEMANAL = Object.freeze([
  Object.freeze({
    id: 'lun_mar',
    dias: 'Lunes y Martes',
    diaAlternativo: null,
    horario: 'Mañana · retiro y limpieza antes de 11:00 AM',
    retiroHoraMax: 11,
    titulo: 'Abasto y mercadito de productos frescos',
    descripcion:
      'Abasto y mercadito de productos frescos en vínculo con Central de Abastos; retiro y limpieza antes de las 11:00 AM. Hipótesis por validar de 4–5 puestos por calle o cuadra.',
    vinculo: 'Central de Abastos',
    hipotesisOperativa: '4–5 puestos por calle/cuadra (hipótesis por validar)',
    estado: 'Hipótesis de estudio · por validar',
  }),
  Object.freeze({
    id: 'jue_mie',
    dias: 'Jueves',
    diaAlternativo: 'Miércoles alternativa',
    horario: '8:00–11:00 AM · antes de la operación vespertina',
    retiroHoraMax: 11,
    titulo: 'Corredor de desayunos y comida local',
    descripcion:
      'Corredor de desayunos y comida local de mañana de 8:00 a 11:00 AM antes de la operación vespertina, con retiro y limpieza antes de las 11:00 AM.',
    vinculo: 'Cocinas locales y comercio de barrio',
    hipotesisOperativa: 'Turno matutino antes de la apertura vespertina',
    estado: 'Hipótesis de estudio · por validar',
  }),
  Object.freeze({
    id: 'sab_vie',
    dias: 'Sábado',
    diaAlternativo: 'Viernes alternativa',
    horario: 'Mañana · galería abierta al paso peatonal',
    retiroHoraMax: null,
    titulo: 'Arte sonorense y galería abierta',
    descripcion:
      'Arte sonorense, exposiciones rotativas y galería abierta al paso peatonal durante la jornada diurna.',
    vinculo: 'Creadores sonorenses y circuito cultural',
    hipotesisOperativa: 'Exposiciones rotativas, talleres y ensayos abiertos',
    estado: 'Hipótesis de estudio · por validar',
  }),
  Object.freeze({
    id: 'dom',
    dias: 'Domingo',
    diaAlternativo: null,
    horario: 'Mañana · convivencia familiar y calendario de la ciudad',
    retiroHoraMax: null,
    titulo: 'Bicicletas, patines y convivencia familiar',
    descripcion:
      'Recorrido de bicicletas, patines y convivencia familiar coordinado con Mercado Municipal y calendario de la ciudad.',
    vinculo: 'Mercado Municipal y calendario de la ciudad',
    hipotesisOperativa: 'Activación comunitaria sin boleto de concierto',
    estado: 'Hipótesis de estudio · por validar',
  }),
])

export const LIMITES_USO_DIURNO = Object.freeze({
  corporativosAnuales: Object.freeze({ min: 0, max: 365 }),
  mercaditosAnuales: Object.freeze({ min: 0, max: 365 }),
  talleresEnsayosAnuales: Object.freeze({ min: 0, max: 365 }),
  comunitariosAnuales: Object.freeze({ min: 0, max: 365 }),
  ingresoNetoPromedioEvento: Object.freeze({ min: 0, max: 2000000 }),
  costoOperativoEvento: Object.freeze({ min: 0, max: 2000000 }),
  fijosForoAnual: Object.freeze({ min: 0, max: 100000000 }),
  capacidadBaseForo: Object.freeze({ min: 0, max: 10000 }),
  periodosNocturnosAnual: Object.freeze({ min: 0, max: 365 }),
  margenNocturnoPorAsistente: Object.freeze({ min: 0, max: 50000 }),
})

export const DEFAULTS_USO_DIURNO = Object.freeze({
  corporativosAnuales: 20,
  mercaditosAnuales: 48,
  talleresEnsayosAnuales: 36,
  comunitariosAnuales: 24,
  ingresoNetoPromedioEvento: 24000,
  costoOperativoEvento: 9000,
  fijosForoAnual: 4800000,
  capacidadBaseForo: 800,
  periodosNocturnosAnual: 50,
  margenNocturnoPorAsistente: 200,
})

const NOTA_REALIDAD_MERCADO =
  'Referencia de mercado: en bares locales se venden ~50 boletos por artista por noche, por lo que la programación diurna multipropósito reduce la dependencia del concierto nocturno para cubrir el costo fijo del Foro.'

const DISCLAIMER_ESTUDIO =
  'Supuestos editables de estudio · sin contratos ni aforos aprobados'

function normalizarNumero(valor, fallback, { min = 0, max = Infinity } = {}) {
  if (valor === undefined) {
    return Math.min(max, Math.max(min, fallback))
  }
  if (valor === null || valor === '' || typeof valor === 'boolean') {
    return min
  }
  const n = typeof valor === 'number' ? valor : Number(String(valor).replace(/,/g, '').trim())
  if (!Number.isFinite(n)) {
    return min
  }
  return Math.min(max, Math.max(min, n))
}

function redondear(n) {
  return Math.round(n * 100) / 100
}

function clampPct(n) {
  if (!Number.isFinite(n)) return 0
  return redondear(Math.min(100, Math.max(0, n)))
}

/**
 * Simula el aporte operativo de la agenda diurna multipropósito del Foro y su
 * efecto sobre la ocupación nocturna de equilibrio.
 */
export function simularUsoDiurnoForo(params = {}) {
  const src = params && typeof params === 'object' ? params : {}
  const parametros = {}
  for (const clave of Object.keys(DEFAULTS_USO_DIURNO)) {
    parametros[clave] = normalizarNumero(
      src[clave],
      DEFAULTS_USO_DIURNO[clave],
      LIMITES_USO_DIURNO[clave],
    )
  }

  const totalEventosDiurnos = redondear(
    parametros.corporativosAnuales +
      parametros.mercaditosAnuales +
      parametros.talleresEnsayosAnuales +
      parametros.comunitariosAnuales,
  )

  const ingresoDiurnoBruto = redondear(totalEventosDiurnos * parametros.ingresoNetoPromedioEvento)
  const costoDiurnoOperativo = redondear(totalEventosDiurnos * parametros.costoOperativoEvento)
  const contribucionNetaDiurna = redondear(ingresoDiurnoBruto - costoDiurnoOperativo)

  const fijoCubiertoRestante = redondear(
    Math.max(0, parametros.fijosForoAnual - contribucionNetaDiurna),
  )

  const coberturaFijosDiurnaPct =
    parametros.fijosForoAnual > 0
      ? clampPct((contribucionNetaDiurna / parametros.fijosForoAnual) * 100)
      : contribucionNetaDiurna > 0
        ? 100
        : 0

  const capacidadMargenNocturnoAnual =
    parametros.capacidadBaseForo *
    parametros.periodosNocturnosAnual *
    parametros.margenNocturnoPorAsistente

  const equilibrioSinRaw =
    capacidadMargenNocturnoAnual > 0
      ? (parametros.fijosForoAnual / capacidadMargenNocturnoAnual) * 100
      : parametros.fijosForoAnual > 0
        ? 100
        : 0

  const equilibrioConRaw =
    capacidadMargenNocturnoAnual > 0
      ? (fijoCubiertoRestante / capacidadMargenNocturnoAnual) * 100
      : fijoCubiertoRestante > 0
        ? 100
        : 0

  const equilibrioNocturnoSinDiurnoPct = clampPct(equilibrioSinRaw)
  const equilibrioNocturnoConDiurnoPct = clampPct(equilibrioConRaw)
  const reduccionPuntosPct = redondear(
    equilibrioNocturnoSinDiurnoPct - equilibrioNocturnoConDiurnoPct,
  )

  const denominadorNoche =
    parametros.periodosNocturnosAnual * parametros.margenNocturnoPorAsistente
  const asistentesNocheSinDiurno =
    denominadorNoche > 0 ? Math.round(parametros.fijosForoAnual / denominadorNoche) : 0
  const asistentesNocheConDiurno =
    denominadorNoche > 0 ? Math.round(fijoCubiertoRestante / denominadorNoche) : 0

  return {
    parametros,
    totalEventosDiurnos,
    ingresoDiurnoBruto,
    costoDiurnoOperativo,
    contribucionNetaDiurna,
    fijoCubiertoRestante,
    coberturaFijosDiurnaPct,
    equilibrioNocturnoSinDiurnoPct,
    equilibrioNocturnoConDiurnoPct,
    reduccionPuntosPct,
    asistentesNocheSinDiurno,
    asistentesNocheConDiurno,
    excedeCapacidadSinDiurno: equilibrioSinRaw > 100,
    excedeCapacidadConDiurno: equilibrioConRaw > 100,
    notaRealidadMercado: NOTA_REALIDAD_MERCADO,
    disclaimer: DISCLAIMER_ESTUDIO,
  }
}

/**
 * Normaliza una capacidad de referencia (p. ej. presets 800 / 952 / 1,428 de
 * src/foro-ficha.js) contra LIMITES_USO_DIURNO.capacidadBaseForo y devuelve una
 * nueva mezcla de parámetros lista para simularUsoDiurnoForo.
 */
export function aplicarCapacidadForo(params = {}, capacidad = DEFAULTS_USO_DIURNO.capacidadBaseForo) {
  const src = params && typeof params === 'object' ? params : {}
  return {
    ...DEFAULTS_USO_DIURNO,
    ...src,
    capacidadBaseForo: normalizarNumero(
      capacidad,
      DEFAULTS_USO_DIURNO.capacidadBaseForo,
      LIMITES_USO_DIURNO.capacidadBaseForo,
    ),
  }
}
