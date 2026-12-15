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

export const ACTIVOS_VISUALES_FORO = congelarProfundo([
  {
    id: 'fachada-nocturna',
    titulo: 'Foro Amalaya · Fachada con arcadas y plaza',
    archivo: 'foro/foro-fachada-nocturna.jpg',
    lamina: 'Lámina 1',
    categoria: 'Arquitectura',
    pie: 'Vista aérea del Foro Musical Amalaya (2,442 m² construidos) integrado al tejido histórico.',
  },
  {
    id: 'zona-nucleo',
    titulo: 'Zona Núcleo · Conjunto 24/7',
    archivo: 'foro/zona-nucleo-axonometrico.jpg',
    lamina: 'Lámina 4',
    categoria: 'Master Plan',
    pie: 'Foro Musical, Plaza Hidalgo, Museo José Alberto Healy, 2 estacionamientos con techo solar y edificios mixtos.',
  },
  {
    id: 'planta-2442',
    titulo: 'Planta arquitectónica · 2,442 m² y 5 zonas',
    archivo: 'foro/foro-planta-2442m2.jpg',
    lamina: 'Lámina 5',
    categoria: 'Programa',
    pie: 'Distribución de planta: aforo 1,428 de pie / 952 butacas, escenario, artistas, carga insonorizada y plaza de acceso.',
  },
  {
    id: 'plaza-comercio',
    titulo: 'Plaza comercial, espejo de agua y terrazas',
    archivo: 'foro/foro-plaza-comercio.jpg',
    lamina: 'Lámina 2',
    categoria: 'Comercio',
    pie: 'Integración de planta baja gastronómica/comercial con el acceso al Foro para capturar derrama pre y post evento.',
  },
  {
    id: 'masa-resorte-masa',
    titulo: 'Sistema acústico Masa-Resorte-Masa (MSM)',
    archivo: 'foro/foro-masa-resorte-masa.jpg',
    lamina: 'Lámina 8',
    categoria: 'Ingeniería',
    pie: 'Desacoplamiento estructural (bloque 20 cm + lana de roca 100 mm + losa flotante) para coexistencia con vivienda.',
  },
  {
    id: 'edge-verde',
    titulo: 'Cubiertas solares y certificación EDGE Advanced',
    archivo: 'foro/foro-edge-verde.jpg',
    lamina: 'Lámina 9',
    categoria: 'Sustentabilidad',
    pie: 'Diseño bioclimático y generación fotovoltaica para acceder a deuda verde institucional (IFC / BDAN).',
  },
])

export const LINEAMIENTOS_MINIMOS_NEGOCIO = congelarProfundo([
  {
    recinto: 'Foro Musical Amalaya (E-001)',
    capexObjetivo: '$76.1 MDP (+$12M equip. vía leasing/patrocinio)',
    minimos:
      '60 noches/año (20 shows ~950 pax @ $850 + 40 shows ~450 pax @ $450, 18% taquilla + $95–115 F&B neto), 24 eventos corporativos ($85k), 48 jornadas diurnas ($20k), $2.4M/año patrocinio y fijos <= $2.6M con ahorro EDGE.',
    yocObjetivo: '10.9%',
  },
  {
    recinto: 'Estudios, Escuela y Sala Flex (E-002)',
    capexObjetivo: '$67.6 MDP (rehabilitación $12,500/m²)',
    minimos:
      '4 cabinas a 55% oc. ($1,100/h), 220 cupo academia a 75% oc. ($2,800/mes), 500 m² PB NNN @ $260/m²/mes y 60 fechas en Sala Flex ($32k netos).',
    yocObjetivo: '10.4%',
  },
  {
    recinto: 'Plaza de Usos Mixtos y Vivienda (E-004)',
    capexObjetivo: '$113.6 MDP ($68.1M netos con preventa N3)',
    minimos:
      'PB comercio/terrazas 1,400 m² NNN @ $320/m²/mes, N2 oficinas creativas protegidas @ $230/m²/mes, N3 28 lofts @ $14,500/mes (o preventa a $42,000/m² = $2.0M/loft).',
    yocObjetivo: '10.1% (11.6% preventa)',
  },
  {
    recinto: 'Estacionamientos Norte y HEALY (E-003 y E-005 · 600 caj.)',
    capexObjetivo: '$65.2M / $68.8M ($52.4M con suelo concesionado)',
    minimos:
      'Estructura abierta 24 m²/cajón ($6,500/m²), 150 pensiones diurnas ($1,400/mes), rotación diaria ($25/h), 60 noches evento ($120), 400 m² PB comercial ($280/m²) y techo solar ($600k/año).',
    yocObjetivo: '12.9% – 13.6%',
  },
  {
    recinto: 'Corredor Urbano CAM (Tramo piloto 200 m)',
    capexObjetivo: '$12.5 MDP (80% BDAN verde / 20% Fideicomiso)',
    minimos:
      'OPEX $190k/mes (seguridad femenina/C5, limpieza, Wi-Fi/solar, agenda) cubierto por 20 comercios adheridos @ $35/m²/mes ($84k) + 4 pantallas ($60k) + galería QR 10–15% ($20k) + patrocinios ($45k) = $209k/mes.',
    yocObjetivo: '+10% reserva CAM',
  },
])

export const MATRIZ_BLINDAJE_TRAMITES = congelarProfundo([
  {
    id: 'inah',
    frente: 'Riesgo Normativo e INAH',
    instrumento: 'Trámite INAH-02-002 (Modalidad A) · Arquitectura Reversible',
    mitigacion: 'Intervención estructural reversible en Centro Histórico + 12% de contingencia Hard Cost fondeada sobre obra.',
    responsable: 'Arquitectura / Chito',
  },
  {
    id: 'edge',
    frente: 'Fondeo Verde y Eficiencia OPEX',
    instrumento: 'Certificación EDGE Advanced / LEED · Crédito IFC / BDAN',
    mitigacion: 'Meta -40% en consumo de agua y energía; habilita tasa verde (~9.5%) frente a banca comercial (~11.0%+).',
    responsable: 'Dirección / Ingeniería',
  },
  {
    id: 'nnn',
    frente: 'Riesgo Inflacionario y Rentas',
    instrumento: 'Contratos institucionales Triple Net (NNN) + Candado Creativo',
    mitigacion: 'Inquilino absorbe predial, seguro y mantenimiento con indexación INPC; N2 mantiene techo accesible para talento local.',
    responsable: 'Comercial / Fideicomiso',
  },
  {
    id: 'fideicomiso',
    frente: 'Vehículo Jurídico y Cascada',
    instrumento: 'SAPI + Fideicomiso Mixto aislado (Cascada 4 tramos LP/GP)',
    mitigacion: 'Blinda tierra y flujos; preferencia 8–10% a LPs y split 80/20 tras catch-up; admite aportación de tierra sobre $8,000/m².',
    responsable: 'Alejandro / Legal / Luis',
  },
  {
    id: 'ciudad',
    frente: 'Operación Urbana y Seguridad',
    instrumento: 'Anclaje Gobierno Estatal / Ayuntamiento / Planeación Urbana + C5',
    mitigacion: 'Franja de mesas 35%, horario nocturno, 600 cajones periféricos, enlace C5 y personal femenino de vigilancia.',
    responsable: 'Chito / Etel / Comité Técnico',
  },
])

