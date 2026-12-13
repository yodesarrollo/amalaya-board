// ============================================================================
// Ficha técnica e inversión oficial del Foro Amalaya basada en
// Foro_Amalaya_Investment.pdf (Puebla Arquitectos, agosto 2026).
// Módulo ESM puro sin dependencias de React ni datos privados de propietarios.
// ============================================================================

function congelarProfundo(valor) {
  if (valor && typeof valor === 'object') {
    Object.freeze(valor)
    for (const clave of Object.keys(valor)) {
      congelarProfundo(valor[clave])
    }
  }
  return valor
}

export const FORO_FICHA_OFICIAL = congelarProfundo({
  titulo: 'Foro Amalaya · El corazón acústico de Hermosillo',
  fuente: 'Informe de Inversión · Foro Amalaya (Puebla Arquitectos, agosto 2026)',
  superficieConstruidaM2: 2442,
  aforoMaximoPie: 1428,
  notaAforoPie: '~1,420 espectadores en planta arquitectónica',
  aforoButacas: 952,
  estacionamiento: {
    healyCajones: 300,
    perifericoCajones: 600,
    resumen: '300 cajones HEALY · 600 periféricos',
  },
  programaAreas: [
    {
      id: 'publica',
      zona: 'Área pública',
      espacios: [
        'Vestíbulo',
        'Taquilla',
        'Paquetería',
        'Snack Bar',
        'Sanitarios',
        'Espectadores',
        'Plaza de acceso',
      ],
    },
    {
      id: 'escenica',
      zona: 'Área escénica',
      espacios: [
        'Escenario principal de grado industrial',
        'Cabina de control acústico',
        'Dirección técnica',
      ],
    },
    {
      id: 'artistas',
      zona: 'Área de artistas',
      espacios: [
        'Camerinos',
        'Camerino VIP',
        'Camerino grupal',
        'Green Room',
        'Sala de ensayo',
      ],
    },
    {
      id: 'servicio',
      zona: 'Área de servicio',
      espacios: [
        'Carga y descarga insonorizados',
        'Estación fría',
        'Almacenes',
        'Taller',
        'Áreas técnicas',
      ],
    },
    {
      id: 'administrativa',
      zona: 'Área administrativa',
      espacios: [
        'Recepción',
        'Oficinas',
        'Sala de juntas',
      ],
    },
  ],
  blindajeTecnico: {
    acustica: {
      titulo: 'Acústica',
      resumen: 'Sistema Masa-Resorte-Masa (MSM)',
      detalle:
        'Pared de bloque/concreto 20 cm + lana de roca 100 mm + losa flotante; desacoplamiento de bajas frecuencias para coexistencia con vivienda colindante.',
    },
    sustentabilidad: {
      titulo: 'Sustentabilidad',
      resumen: 'Certificación EDGE Advanced / LEED (estimación -40% OPEX energético)',
      detalle:
        'EDGE Advanced acredita 40% de ahorro energético; estimación del estudio de hasta -40% OPEX en energía/agua (no garantía); acceso a deuda verde institucional IFC / Banco Mundial.',
    },
    normativo: {
      titulo: 'Normativo',
      resumen: 'Arquitectura Reversible · INAH-02-002 (Modalidad A) · Reserva 12%',
      detalle:
        'Arquitectura Reversible + trámite INAH-02-002 (Modalidad A) + Reserva de Contingencia de Hard Cost del 12%.',
    },
    contratosUso: {
      titulo: 'Contratos y uso',
      resumen: 'Arrendamientos institucionales Triple Net (NNN)',
      detalle:
        'Arrendamientos institucionales Triple Net (NNN), mezcla diversificada (Foro, Flex, Oficinas, Comercio) y fachadas activas con tótems interactivos.',
    },
  },
  tesisInversion: {
    avisoEstudio:
      'Parámetros del Informe de Inversión · Puebla Arquitectos, ago-2026 · tesis de estudio, no garantía',
    tirApalancada: '19.5% – 23.0%',
    moic: '2.2x – 2.5x (horizonte 5 años)',
    yieldOnCost: '9.5% – 10.5%',
    capRate: '8.5% – 11.5%',
    estructuraCapital:
      '70% Deuda Senior (LTV, DSCR > 1.25x) / 30% Capital Propio (Equity)',
    cascada: [
      '1. Retorno de Capital: 100% flujos iniciales hacia LPs',
      '2. Tasa Preferente: rendimiento garantizado 8–10% para LPs',
      '3. Tramo Nivelación (Catch-up): igualación histórica para GPs',
      '4. Interés Ganado: split 80/20 sobre superutilidades',
    ],
    referenciaSuelo:
      'Descuento suelo intraurbano histórico hasta 60% vs. periferia · plusvalía de referencia zona núcleo 12% trimestral (tesis del informe)',
  },
})

export const PRESETS_AFORO_FORO = congelarProfundo([
  { id: 'conservador', etiqueta: 'Conservador · 800', capacidad: 800 },
  { id: 'butacas', etiqueta: 'Butacas · 952', capacidad: 952 },
  { id: 'pie', etiqueta: 'De pie · 1,428', capacidad: 1428 },
])
