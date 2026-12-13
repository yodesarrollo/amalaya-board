// Datos estructurados de la Presentación Interactiva Amalaya.
// Unifica la entrega base del 21 de octubre de 2026 (13 escenas · 39 estados)
// con el corte actualizado al 12 de diciembre de 2026 (Escena 14 · 42 estados totales).
// Libre de datos privados de propietarios, montos confidenciales o ligas internas.

export const ESTADOS_VISTA = Object.freeze([
  { id: 'conjunto', label: 'Conjunto', nota: 'Visión general de distrito y propósito espacial' },
  { id: 'corte', label: 'Corte', nota: 'Sección técnica, piezas y criterios urbanos' },
  { id: 'activacion', label: 'Activación', nota: 'Operación diaria, reglas y modelo económico' },
])

export const ESCENAS_PRESENTACION = Object.freeze([
  {
    id: 'E01',
    numero: '01',
    bloque: 'AMALAYA · MARCO',
    corte: 'Base 21 oct 2026 · Vigente',
    titulo: 'Un distrito. Una experiencia compartida.',
    bajada: 'El valor aparece cuando el territorio, los acuerdos y la actividad funcionan juntos.',
    viñetas: [
      'El polígono delimita.',
      'El fideicomiso integra.',
      'Las rutas conectan.',
      'Los espacios y negocios activan.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'POLÍGONO DE ACTUACIÓN CONCERTADA · HERMOSILLO',
        caption: 'DEL TERRITORIO A UNA EXPERIENCIA COMÚN',
        resumen: 'Cuatro capas trabajan sobre el mismo suelo del Centro Histórico sin depender de expropiar ni romper lotes privados al arranque.',
        kpi: '36.6 ha de polígono · 6.45 ha Zona Núcleo',
      },
      corte: {
        subtitulo: 'SEPARACIÓN DE INTERÉS PÚBLICO Y PRIVADO',
        caption: 'LA CALLE CONECTA · EL LOTE PRODUCE',
        resumen: 'Urbanizar rutas peatonales independientes de cada inmueble permite encender anclas atractores de flujo por etapas.',
        kpi: '4 rutas temáticas + eje Guerrero–Mercado–Parián',
      },
      activacion: {
        subtitulo: 'VEHÍCULO DE OPERACIÓN Y ADHESIÓN',
        caption: 'SOLO ENTRA AL FIDEICOMISO QUIEN ESTÁ EN RUTA ACTIVA',
        resumen: 'La pertenencia al polígono abre la puerta normativamente, pero los beneficios comerciales exclusivos se activan por calle urbanizada.',
        kpi: 'Regla de adhesión · Mantenimiento CAM compartido',
      },
    },
    guion: 'Abrimos recordando la idea central: Amalaya no es un edificio aislado ni un concierto suelto; es un distrito cultural y comercial en el Centro Histórico de Hermosillo donde la calle vivible conecta anclas privadas bajo reglas comunes.',
    diagrama: 'marco_distrito',
    ilustracionV1: { conjunto: 'conjunto', corte: 'conjunto:cut', activacion: 'conjunto' },
  },
  {
    id: 'E02',
    numero: '02',
    bloque: 'ARQUITECTURA DE IDEAS',
    corte: 'Base 21 oct 2026 · Lámina 02',
    titulo: 'Cuatro ramas que funcionan juntas.',
    bajada: 'Urbanismo, ambientación, tecnología y comercio se sostienen con una operación común.',
    viñetas: [
      'Urbanismo: caminar, permanecer y encontrarse con sombra y accesibilidad.',
      'Ambientación: arte sonorense, programación cultural e identidad por pasaje.',
      'Tecnología: cubierta solar, conectividad, sensores, QR y seguridad C5.',
      'Comercio: mezcla curada de giros y productos con razones para volver.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'LAS CUATRO RAMAS DEL CORREDOR',
        caption: 'MATRIZ TRANSVERSAL DE ATRIBUTOS',
        resumen: 'Ninguna mejora suelta sostiene el distrito; la calle cómoda, la identidad artística, los servicios digitales y el comercio se refuerzan entre sí.',
        kpi: '4 ramas · 17 capas medibles por tramo',
      },
      corte: {
        subtitulo: 'ORDEN DE INTERVENCIÓN EN CALLE',
        caption: 'PISO · SOMBRA · ARTE · SERVICIOS · FACHADA',
        resumen: 'Cada rama aterriza en una capa concreta sobre la sección transversal de la vialidad, con costo unitario y responsable asignado.',
        kpi: 'Estándar paramétrico «1 metro lineal de Amalaya»',
      },
      activacion: {
        subtitulo: 'OPERACIÓN Y MANTENIMIENTO CONTINUO',
        caption: 'SIN PRESUPUESTO COMÚN EL DISTRITO SE DETERIORA',
        resumen: 'Limpieza, jardinería, vigilancia, programación y fallas atraviesan las cuatro ramas bajo una administración común (CAM).',
        kpi: 'Cada atributo liga lugar, evidencia y responsable',
      },
    },
    guion: 'Aquí mostramos cómo las cuatro ramas trabajan en sistema. Cuando falta una —por ejemplo urbanismo sin operación, o tecnología sin mantenimiento— la calle pierde vida al cabo de meses.',
    diagrama: 'cuatro_ramas',
    ilustracionV1: { conjunto: 'anclas', corte: 'anclas:cut', activacion: 'anclas' },
  },
  {
    id: 'E03',
    numero: '03',
    bloque: 'DIAGNÓSTICO DE CALLE',
    corte: 'Base 21 oct 2026 · Lámina 03',
    titulo: 'La calle actual expulsa al peatón.',
    bajada: 'Exposición solar extrema, banquetas rotas e invasión vehicular frenan la permanencia.',
    viñetas: [
      'Exposición directa al sol gran parte del año.',
      'Poco refugio y encharcamientos ante lluvia de temporada.',
      'Banquetas angostas con desniveles continuos.',
      'Laterales ocupados por autos con prioridad vehicular.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'ESTADO ACTUAL · REFERENCIA OBREGÓN',
        caption: 'BARRERA FÍSICA AL RECORRIDO PEATONAL',
        resumen: 'Hoy la experiencia termina en la puerta de cada local porque caminar entre una cuadra y otra resulta incómodo e inseguro.',
        kpi: 'Referencia medida en campo: Obregón frente 21',
      },
      corte: {
        subtitulo: 'SECCIÓN ACTUAL SIN INTERVENCIÓN',
        caption: 'ESCALONES · CALZADA CALIENTE · SIN SOMBRA',
        resumen: 'Los cambios de nivel entre predios, las guarniciones irregulares y la falta de arbolado elevan la temperatura superficial y aíslan comercios.',
        kpi: 'Base de comparación «Antes vs. Después» en tablero',
      },
      activacion: {
        subtitulo: 'COSTO DE NO TRANSFORMAR LA CALLE',
        caption: 'ESTANCIAS CORTAS · BAJO TICKET DE RECORRIDO',
        resumen: 'Sin sombra ni continuidad peatonal, el visitante llega en auto a un solo punto nocturno y se retira sin recorrer pasajes ni comercios vecinos.',
        kpi: 'Diagnóstico base para gestionar fondo verde NADBank',
      },
    },
    guion: 'Antes de proponer renders bonitos partimos de la calle real: banquetas angostas, escalones peligrosos en horario nocturno y calor extremo. Con eso justificamos cada peso de infraestructura.',
    diagrama: 'calle_actual',
    ilustracionV1: { conjunto: 'rutas', corte: 'diagrama', activacion: 'rutas:cut' },
  },
  {
    id: 'E04',
    numero: '04',
    bloque: 'CORTE 01 · URBANISMO',
    corte: 'Base 21 oct 2026 · Láminas 04–05',
    titulo: 'Piso continuo, sombra en zigzag y captación pluvial.',
    bajada: 'Una calle vivible de día y de noche como argumento de financiamiento sustentable.',
    viñetas: [
      'Piso continuo sin tropiezos, paso accesible y carril libre para emergencias.',
      'Arbolado alternado en zigzag con paleta municipal y floraciones escalonadas.',
      'Captación de lluvia e infiltración conectada al arroyo peatonal.',
      'Mobiliario de descanso ubicado estratégicamente bajo sombra.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'ESTRUCTURA VERDE DEL CORREDOR',
        caption: 'ARBOLADO EN ZIGZAG + CLAROS PARA COPAS',
        resumen: 'Alternar los árboles de acera en acera evita túneles cerrados, respeta raíces y combina especies para tener floración durante el año.',
        kpi: '4 / 4 criterios conceptuales NADBank / EDGE',
      },
      corte: {
        subtitulo: 'CORTE TRANSVERSAL 01 · ESPACIO Y AGUA',
        caption: 'NIVEL ÚNICO + DRENAJE PLUVIAL + MOBILIARIO',
        resumen: 'Se propone sección sin escalones longitudinales con pendiente controlada hacia captación pluvial; requiere topografía e hidrología de obra.',
        kpi: 'Estándar paramétrico de tramo tipo 200 m',
      },
      activacion: {
        subtitulo: 'ELEGIBILIDAD PARA FINANCIAMIENTO VERDE',
        caption: 'SUSTENTABILIDAD COMO LLAVE FINANCIERA',
        resumen: 'Integrar mitigación de isla de calor, accesibilidad y manejo de agua pluvial habilita la conversación de deuda verde (esquema BDAN / NADBank).',
        kpi: 'Verificador en vivo en sección Por Capas',
      },
    },
    guion: 'En el Corte 01 resolvemos el desierto: piso parejo para que nadie tropiece, agua pluvial captada y árboles nativos en zigzag para que haya floración escalonada más allá de las tres semanas del palo verde.',
    diagrama: 'corte_urbanismo',
    ilustracionV1: { conjunto: 'rutas', corte: 'rutas:cut', activacion: 'diagrama' },
  },
  {
    id: 'E05',
    numero: '05',
    bloque: 'CORTE 01 · ENERGÍA',
    corte: 'Base 21 oct 2026 + Actualización dic 2026',
    titulo: 'Cubierta solar con meta de autonomía energética.',
    bajada: 'Vidrio fotovoltaico semitransparente entre copas de árboles para alimentar iluminación, audio y pantallas.',
    viñetas: [
      'Cubierta fotovoltaica parcial (½ a ¾ del ancho de calle) respetando claros arbóreos.',
      'Banco de baterías dimensionado contra la demanda de tótems, bocinas y luz nocturna.',
      'Protección contra sol y lluvia ligera para extender horarios de uso.',
      'Cálculo preliminar paramétrico integrado al tablero para evitar supuestos sin balance.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'MICRO-RED SOLAR DEL CORREDOR',
        caption: 'GENERACIÓN EN CUBIERTA LIGERA',
        resumen: 'La cubierta no pretende encajonar la calle; combina áreas sombreadas con claros abiertos al cielo donde crecen los árboles en zigzag.',
        kpi: 'Cobertura estimada 50%–75% del claro peatonal',
      },
      corte: {
        subtitulo: 'BALANCE KWH / DÍA VS. BATERÍAS',
        caption: 'LUCES + BOCINAS + PANTALLAS + WI-FI + C5',
        resumen: 'Al prender capas eléctricas en el tablero se compara la generación diaria con 5.5 HSP de Hermosillo frente al consumo y respaldo en baterías.',
        kpi: 'Calculadora solar/baterías activa en Por Capas',
      },
      activacion: {
        subtitulo: 'AUTONOMÍA PARCIAL Y MEMORIA DE OBRA',
        caption: 'REDUCCIÓN DE GASTO ELÉCTRICO EN CAM',
        resumen: 'El ahorro o cesión energética amortigua el costo operativo nocturno del distrito, sujeto a memoria estructural e interconexión eléctrica.',
        kpi: 'Supuesto auditado como preliminar hasta cálculo eléctrico',
      },
    },
    guion: 'La cubierta solar cumple doble función: da sombra inmediata mientras crecen los árboles y alimenta luces, bocinas y tótems. Desde diciembre 2026 el tablero ya calcula si esa generación cubre o no el consumo real.',
    diagrama: 'cubierta_solar',
    ilustracionV1: { conjunto: 'cierre', corte: 'diagrama', activacion: 'cierre:cut' },
  },
  {
    id: 'E06',
    numero: '06',
    bloque: 'CORTE 02 · ARTE E IDENTIDAD',
    corte: 'Base 21 oct 2026 · Láminas 06–07',
    titulo: 'Pasajes con identidad y arte sonorense a la venta.',
    bajada: 'Cada calle cuenta una historia local mediante murales, esculturas con QR y recorrido de botas al ras.',
    viñetas: [
      'Murales de autoría sonorense por pasaje con contratos y renovación programada.',
      'Exposiciones y esculturas rotativas a la venta por QR con comisión 10%–15%.',
      'Improntas o botas al ras del piso con placas y relatos accesibles sin tropiezos.',
      'Reglas claras de curaduría, custodia, conservación y seguro de obra.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'GALERÍA A CIELO ABIERTO POR PASAJE',
        caption: 'ARTE VIVO QUE ROTA DURANTE EL AÑO',
        resumen: 'Convertir los pasajes en galería abierta da identidad propia a cada calle y genera motivos frecuentes para regresar en familia.',
        kpi: 'Comisión de venta propuesta: 10% a 15% para Amalaya',
      },
      corte: {
        subtitulo: 'CORTE TRANSVERSAL 02 · ARTE Y PISO',
        caption: 'MURAL EN MURO · ESCULTURA · BOTAS AL RAS',
        resumen: 'Las botas conmemorativas se integran completamente al nivel del pavimento para preservar accesibilidad universal.',
        kpi: 'Requiere catálogo curatorial y anuencia de fachadas',
      },
      activacion: {
        subtitulo: 'ECONOMÍA DEL ARTE EN VÍA PÚBLICA',
        caption: 'QR DE COMPRA + PATROCINIO DE PLACAS',
        resumen: 'Las fichas por QR permiten comprar piezas directamente en el recorrido, repartiendo ingreso al artista y comisión operativa al fideicomiso.',
        kpi: 'Simulador de galería QR integrado en Por Capas',
      },
    },
    guion: 'En lugar de poner esculturas decorativas estáticas, proponemos una galería rotativa con QR donde el visitante pueda comprar la obra y Amalaya reciba entre 10% y 15% para financiar curaduría y seguro.',
    diagrama: 'corte_arte',
    ilustracionV1: { conjunto: 'itinerante', corte: 'itinerante:cut', activacion: 'diagrama' },
  },
  {
    id: 'E07',
    numero: '07',
    bloque: 'CORTE 03 · TECNOLOGÍA Y C5',
    corte: 'Base 21 oct 2026 · Láminas 08–09',
    titulo: 'Tecnología que orienta, protege y se paga sola.',
    bajada: 'Audio, pantallas con publicidad programada, Wi-Fi cautivo, directorio QR, sensores y enlace C5.',
    viñetas: [
      'Pantallas y bocinas sostenidas por renta de pauta comercial (gratis para adherentes).',
      'Wi-Fi gratuito con portal cautivo para directorio, agenda cultural y pedidos QR.',
      'Cámaras, botones de auxilio conectados a C5 y presencia de seguridad (incluidas mujeres).',
      'Sensores de temperatura/agua/energía y centro de reporte de fallas con cierre por evidencia.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'SOPORTE DIGITAL SOBRE LA CUBIERTA',
        caption: 'PANTALLAS · AUDIO · WI-FI · SEGURIDAD',
        resumen: 'La misma estructura superior ordena cableado, luminarias escénicas, altavoces zonificados y tótems de información.',
        kpi: 'Separación configurable cada 20, 50 o 100 m',
      },
      corte: {
        subtitulo: 'CORTE TRANSVERSAL 03 · SERVICIOS',
        caption: 'CENTRO DE OPERACIÓN + BOTÓN C5 + QR',
        resumen: 'Cada servicio define horarios de audio y brillo frente a vivienda vecina, más protocolos de respuesta con evidencia.',
        kpi: 'Checklist operativo de fallas y C5 en Por Capas',
      },
      activacion: {
        subtitulo: 'MODELO DE INGRESO PUBLICITARIO Y CONFIANZA',
        caption: 'LA PAUTA COMERCIAL COBRE EL OPEX DIGITAL',
        resumen: 'Rentar espacios digitales a marcas y comercios convierte la tecnología en centro de ingreso, mientras la presencia femenina y C5 refuerzan seguridad.',
        kpi: 'Convenios municipales de C5 y anuncios pendientes',
      },
    },
    guion: 'Todo tótem o pantalla tiene que pagar su operación: proponemos pauta comercial pagada para marcas externas y difusión incluida para comercios dentro del fideicomiso, junto con botones de auxilio y centro real de atención de fallas.',
    diagrama: 'corte_servicios',
    ilustracionV1: { conjunto: 'tablero', corte: 'diagrama', activacion: 'tablero:cut' },
  },
  {
    id: 'E08',
    numero: '08',
    bloque: 'MEZCLA COMERCIAL',
    corte: 'Base 21 oct 2026 · Lámina 10',
    titulo: 'Cada local tiene un papel en el conjunto.',
    bajada: 'Equilibrar comida de estancia con giros de recorrido diurno y resolver logística urbana invisible.',
    viñetas: [
      'Comida, café y bebidas vinculados a terrazas frente a fachada.',
      'Moda, diseño sonorense, coleccionables y estudios en secuencia de paseo.',
      'Evitar saturar el corredor como zona nocturna única de bares.',
      'Resolver carga y descarga, residuos, baños públicos y acceso de emergencia.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'ARQUITECTURA DE VOCACIONES DE PLANTA BAJA',
        caption: 'ANCLAS DE DESTINO + TEJIDO INTERMEDIO',
        resumen: 'La mezcla diseñada reparte giros por horario e infraestructura para sostener flujo desde la mañana hasta la noche.',
        kpi: 'Estancia + Recorrido + Servicios básicos',
      },
      corte: {
        subtitulo: 'FRANJA DE TERRAZA Y LOGÍSTICA OCULTA',
        caption: 'CIRCULACIÓN LIBRE ≥ 1.5 M + CARGA HORARIO VALLE',
        resumen: 'Las mesas se acotan al frente del local respetando paso continuo y rutas de servicio en horarios matutinos.',
        kpi: 'Hipótesis 35% de calle peatonal por medir en sitio',
      },
      activacion: {
        subtitulo: 'BLINDAJE CONTRA ESPECULACIÓN DE RENTAS',
        caption: 'TECHO DE RENTA ACCESIBLE PARA TALENTO LOCAL',
        resumen: 'Evitar que la plusvalía expulse a tacos, cafés y creadores locales mediante techos de renta accesibles ligados al valor residual.',
        kpi: 'Termómetro anti-especulación activo en Predios',
      },
    },
    guion: 'Si todo el distrito se vuelve bares caros, el proyecto muere por falta de flujo diario y expulsión de locales. Por eso diseñamos una mezcla diurna-nocturna con logística ordenada y candado contra rentas especulativas.',
    diagrama: 'mezcla_comercial',
    ilustracionV1: { conjunto: 'mixto', corte: 'mixto:cut', activacion: 'mesas' },
  },
  {
    id: 'E09',
    numero: '09',
    bloque: 'FIDEICOMISO VS. PAC',
    corte: 'Base 21 oct 2026 · Lámina 11',
    titulo: 'Beneficios exclusivos para comercios en ruta activa.',
    bajada: 'Estar en el polígono no basta: el fideicomiso premia a quien está en calle urbanizada y aporta al CAM.',
    viñetas: [
      '01 · Venta itinerante tipo estadio: 1 a 2 vendedores identificados del local, sin cuota extra.',
      '02 · Mesas frente a fachada: franja exterior delimitada (hipótesis 35% de calle peatonal).',
      '03 · Colaboración y pauta en pantallas, directorio y marca Amalaya.',
      'Contraprestación: estar en ruta activa, cumplir horario/orden y cubrir cuota CAM.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'DOS CÍRCULOS DISTINTOS DE DERECHOS',
        caption: 'POLÍGONO PAC ≠ FIDEICOMISO ACTIVO',
        resumen: 'El PAC da el marco territorial general, pero los beneficios de vía pública solo aplican a locales adheridos en las rutas ya intervenidas.',
        kpi: 'Regla estricta integrada en Predios y Por Capas',
      },
      corte: {
        subtitulo: 'EL PAQUETE DE ADHESIÓN AL COMERCIANTE',
        caption: '+TERRAZA · +VENDEDORES · +PAUTA VS. CUOTA CAM',
        resumen: 'Un restaurante o local adherido recupera su cuota operativa con más mesas exteriores y venta ambulante regulada dentro del pasaje.',
        kpi: '3 beneficios concretos sujetos a reglamento y permiso',
      },
      activacion: {
        subtitulo: 'SISTEMA DE APORTACIÓN DE SUELO',
        caption: 'COMPRA DIRECTA VS. APORTACIÓN AL FIDEICOMISO',
        resumen: 'Usando la calculadora residual («sistema Walmart» a 13.5% TIR objetivo), el propietario compara vender dentro de tope vs. aportar al PAC.',
        kpi: 'Calculadora residual operativa en rol admin/master',
      },
    },
    guion: 'Este punto es clave en negociación: quien no esté en ruta activa ni aporte al mantenimiento común no puede aprovechar mesas ni vendedores en la calle de Amalaya. Así alineamos incentivos entre propietarios y locatarios.',
    diagrama: 'fideicomiso_pac',
    ilustracionV1: { conjunto: 'legal', corte: 'legal:cut', activacion: 'comercio' },
  },
  {
    id: 'E10',
    numero: '10',
    bloque: 'MARCAS Y COLECCIONABLES',
    corte: 'Base 21 oct 2026 · Lámina 12',
    titulo: 'Marcas propias y ediciones coleccionables.',
    bajada: 'Café, ropa, cerveza, tacos y piezas de temporada en alianza con artistas y comercios adheridos.',
    viñetas: [
      'Líneas conjuntas de café, prenda, bebida y gastronomía con sello del distrito.',
      'Coleccionables de edición limitada por artista participante y temporada.',
      'Venta directa en comercios adheridos, foro y puntos de activación por QR.',
      'Regalías y márgenes acordados caso por caso (ningún artista o marca comprometido sin contrato).',
    ],
    estados: {
      conjunto: {
        subtitulo: 'ECOSISTEMA DE PRODUCTO PROPIO',
        caption: 'IDENTIDAD QUE VIAJA FUERA DEL DISTRITO',
        resumen: 'El distrito se vuelve marca cultural exportable: cada visita puede convertirse en objeto coleccionable ligado a la temporada musical.',
        kpi: 'Regalías integradas en el motor de Recintos',
      },
      corte: {
        subtitulo: 'COLABORACIÓN TRIPARTITA',
        caption: 'COMERCIO ADHERIDO + ARTISTA + AMALAYA',
        resumen: 'El comercio aporta operación y punto de venta; el artista aporta diseño o música; Amalaya coordina campaña, derechos y curaduría.',
        kpi: 'Derechos e imagen sujetos a convenio por pieza',
      },
      activacion: {
        subtitulo: 'INGRESO ADICIONAL AL PRESUPUESTO COMÚN',
        caption: 'REGALÍAS COMO SOPORTE DE MANTENIMIENTO',
        resumen: 'Parte del margen de coleccionables alimenta el fondo operativo CAM y reduce la presión sobre la cuota fija mensual de locatarios.',
        kpi: 'Línea paramétrica editable en Finanzas y Capas',
      },
    },
    guion: 'No vendemos solo renta de metros cuadrados: igual que los parques o distritos culturales consolidados, las ediciones limitadas con comercios y artistas de temporada multiplican recordación e ingresos propios.',
    diagrama: 'marcas_coleccionables',
    ilustracionV1: { conjunto: 'temporadas', corte: 'temporadas:cut', activacion: 'temporadas:cut' },
  },
  {
    id: 'E11',
    numero: '11',
    bloque: 'ECONOMÍA DEL CORREDOR',
    corte: 'Base 21 oct 2026 · Lámina 13',
    titulo: 'Un presupuesto común que sostiene la experiencia.',
    bajada: 'Cruzar CAPEX de calle, OPEX CAM mensual e ingresos propios del corredor antes de prometer retornos.',
    viñetas: [
      'Ingresos propios: publicidad en pantallas, galería QR 10–15%, patrocinios, marcas y terrazas.',
      'Gastos comunes (CAM): limpieza, jardinería, seguridad, conectividad, energía y fallas.',
      'Cálculo automático de cuota de equilibrio mensual por local adherido.',
      'Idea abierta de servicio de agua de $10 MXN (opcional en simulador, por validar operación).',
    ],
    estados: {
      conjunto: {
        subtitulo: 'ADMINISTRACIÓN COMÚN (CAM) DEL CORREDOR',
        caption: 'INGRESOS PROPIOS + CUOTAS VS. OPEX ANUAL',
        resumen: 'Separamos el negocio inmobiliario de cada predio del presupuesto operativo diario que mantiene limpia, segura y viva la calle.',
        kpi: 'Simulador CAM en vivo en Por Capas',
      },
      corte: {
        subtitulo: 'KPIS DE OPERACIÓN DEL DISTRITO',
        caption: 'AFLUENCIA · OCUPACIÓN · MARGEN · AGUA/LUZ · FALLAS',
        resumen: 'Medimos permanencia peatonal, ocupación comercial, consumo energético/hídrico, tiempo de respuesta a fallas, artistas pagados y retención de creadores.',
        kpi: '7 indicadores operativos definidos en sistema',
      },
      activacion: {
        subtitulo: 'TRANSPARENCIA FINANCIERA POR FUENTES',
        caption: 'SUPUESTOS DE ESTUDIO ≠ RENTABILIDAD APROBADA',
        resumen: 'Cada cifra en el tablero se marca como hipótesis editable hasta contar con cotización formal de obra y acuerdos firmados con socios.',
        kpi: 'Reporte congelable por versión para socios',
      },
    },
    guion: 'Uno de los aprendizajes más importantes es que la calle también tiene nómina y recibos. Si no modelamos quién paga limpieza, seguridad, luz y Wi-Fi, el proyecto pierde mantenimiento al segundo año.',
    diagrama: 'economia_cam',
    ilustracionV1: { conjunto: 'comercio', corte: 'comercio:cut', activacion: 'diagrama' },
  },
  {
    id: 'E12',
    numero: '12',
    bloque: 'MÉTODO DE CONTROL',
    corte: 'Base 21 oct 2026 · Lámina 14',
    titulo: 'Cada idea tendrá lugar, responsable y siguiente decisión.',
    bajada: 'Conectar el corte de calle, el mapa 3D, las tareas MOAC y los números en una sola matriz.',
    viñetas: [
      'Atributo + ubicación exacta (cuadra, tramo o recinto).',
      'CAPEX paramétrico + OPEX anual + ingreso propio estimado.',
      'Responsable, dependencias institucionales (municipio, CFE, C5, dueños) y métrica KPI.',
      'Base viva en Amalaya Board con permisos por rol y respaldo en Google Drive.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'ECOSISTEMA INTEGRADO DE CONTROL',
        caption: 'MAPA 3D · CAPAS · RECINTOS · FINANZAS · PREDIOS',
        resumen: 'Cada módulo del tablero resuelve una conversación distinta sin perder trazabilidad ni mezclar datos privados con vistas públicas.',
        kpi: '13 secciones conectadas en el portal',
      },
      corte: {
        subtitulo: 'MATRIZ DE ATRIBUTOS EXPORTABLE',
        caption: 'CRUCE POR CAPA CON MÉTRICA Y EVIDENCIA',
        resumen: 'Desde la vista Por Capas se genera la matriz operativa de los 17 atributos lista para copiar o exportar a CSV en junta.',
        kpi: 'Exportación CSV + Resumen financiero listos',
      },
      activacion: {
        subtitulo: 'CANDADOS DE PRIVACIDAD Y ROLES',
        caption: 'RESPETO ESTRICTO A INFORMACIÓN CONFIDENCIAL',
        resumen: 'El padrón privado de predios vive separado del portal público; los inversionistas reciben versiones congeladas sin ruido operativo.',
        kpi: '5 roles validados en servidor (Apps Script)',
      },
    },
    guion: 'Así cerramos la promesa de la Lámina 14 del 21 de octubre: ninguna idea queda suelta en una diapositiva; cada una ya tiene módulo, fórmula editable, responsable y prueba.',
    diagrama: 'matriz_control',
    ilustracionV1: { conjunto: 'inventario', corte: 'inventario:cut', activacion: 'inventario:cut' },
  },
  {
    id: 'E13',
    numero: '13',
    bloque: 'AGENDA PÚBLICA Y FORO',
    corte: 'Escena 13 del 21 oct · Actualizada en Recintos',
    titulo: 'La calle también vive por la mañana.',
    bajada: 'Agenda semanal diurna (4–5 puestos por cuadra con retiro < 11:00 AM) + uso multipropósito del Foro.',
    viñetas: [
      'Lun / Mar (mañana): Abasto y mercadito fresco con retiro y limpieza antes de 11:00 AM.',
      'Jue 8:00–11:00 AM (Mié alt.): Desayunos y comida local de mañana en pasaje.',
      'Sáb (Vie alt.): Arte sonorense, exposiciones y activación familiar de día.',
      'Dom: Bici, patines, convivencia coordinada con Mercado Municipal y Foro multipropósito.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'ACTIVACIÓN DIURNA SEMANAL DEL CORREDOR',
        caption: 'ROTACIÓN DE DÍAS PARA SOSTENER FLUJO DIARIO',
        resumen: 'Mientras se consolida la oferta nocturna, la mañana convierte las rutas peatonales en mercado de proximidad, arte y deporte sin chocar con restaurantes.',
        kpi: 'Hipótesis: 4–5 puestos por cuadra · retiro < 11 AM',
      },
      corte: {
        subtitulo: 'RESPUESTA A LA REALIDAD DE DEMANDA LOCAL',
        caption: 'CONCIERTOS DE ~50 BOLETOS → FORO MULTIUSO',
        resumen: 'Dado que en bares locales varios artistas venden ~50 boletos, el Foro necesita eventos diurnos (congresos, ferias, ensayos, comunidad) para equilibrar sus costos fijos.',
        kpi: 'Simulador diurno integrado en sección Recintos',
      },
      activacion: {
        subtitulo: 'COORDINACIÓN CON CALENDARIO DE HERMOSILLO',
        caption: 'EVITAR CHOQUES Y CAPITALIZAR FLUJO EXISTENTE',
        resumen: 'Sincronizar agendas con carreras dominicales, Mercado Municipal y eventos culturales evita repetir tropiezos de convocatoria aislada.',
        kpi: 'Agenda y simulador multipropósito probados en portal',
      },
    },
    guion: 'Esta es la diapositiva final que añadimos el 21 de octubre: la calle y el Foro no pueden esperar solo al sábado por la noche. Al sumar abasto, desayunos, arte y domingos familiares con uso diurno del Foro, el punto de equilibrio baja de verdad.',
    diagrama: 'agenda_manana',
    ilustracionV1: { conjunto: 'agenda-publica', corte: 'agenda-publica:cut', activacion: 'diagrama' },
  },
  {
    id: 'E14',
    numero: '14',
    bloque: 'ACTUALIZACIÓN DIC 2026 · JUNTA',
    corte: 'Corte actualizado al 12 de diciembre de 2026',
    titulo: 'Lo ya cerrado en diciembre 2026 y la decisión de hoy.',
    bajada: '100% del PAC (36.6 ha) en 3D, Observatorio de 37 fuentes, conciliación de portales y piloto de 60 días.',
    viñetas: [
      'Territorio 3D al 100% del PAC: 80 manzanas (33 base — 29 en PAC con 116/139 edificios y 4 contexto — + 47 Olas A·B·C hasta Mercado/Parián, Catedral y Palacio).',
      'Observatorio 37 fuentes (128 nodos / 282 relaciones) + Por Capas con CAM, solar, galería QR 10–15% y C5.',
      'Conciliación clara: amalayasonora.com (cara pública/marca) vs. amalaya-board (control técnico, financiero y 3D).',
      'Foro integrado (2,442 m² · 1,428 de pie / 952 butacas · EDGE Advanced estimación -40% OPEX energético); acuerdos hoy: recabar CAD/KML del PAC en Drive y elegir el 1er Nodo Piloto (60 días).',
    ],
    estados: {
      conjunto: {
        subtitulo: 'SALTO TERRITORIAL DICIEMBRE 2026',
        caption: '80 MANZANAS · 36.6 ha PAC · 6.45 ha NÚCLEO',
        resumen: 'Pasamos de bloques parciales a la cobertura 3D completa del PAC: 116 edificios validados dentro del polígono (74 en Zona Núcleo de 6.45 ha, 23 contexto exterior) más 47 manzanas en Olas A, B y C.',
        kpi: '100% PAC visible en vivo en el Mapa 3D',
      },
      corte: {
        subtitulo: 'ARQUITECTURA DE PORTALES, FORO Y CARPETA DRIVE',
        caption: 'DOS PORTALES ALINEADOS + FORO INTEGRADO',
        resumen: 'La ficha técnica e inversión oficial del Foro (2,442 m², 1,428 de pie / 952 butacas, EDGE Advanced estimación -40% OPEX energético, aislamiento Masa-Resorte-Masa e INAH-02-002 Mod. A) ya quedó integrada; en Drive quedan por recabar CAD/KML oficiales del PAC y acuerdos base sin duplicar cifras.',
        kpi: 'Foro 2,442 m² integrado + Observatorio 37 fuentes',
      },
      activacion: {
        subtitulo: 'ARRANQUE DEL PILOTO DE 60 DÍAS',
        caption: 'DÍAS 1–10 NODO · DÍAS 11–45 EXPEDIENTE · DÍA 60 DECISIÓN',
        resumen: 'Elegir hoy 1 primer nodo piloto (Cuadra 25/C10 Plaza Hidalgo, Eje Guerrero Mercado–Parián o Tramo Chihuahua–Garmendia), nombrar interlocutor y fijar fecha de arranque.',
        kpi: 'Selector e historial de piloto listos en Plan de Acción',
      },
    },
    guion: 'Cerramos trayendo la conversación del 21 de octubre a hoy 12 de diciembre: el 100% del polígono ya está en 3D, las 17 capas ya calculan CAPEX, CAM, energía solar y galería QR, el Foro ya tiene ficha oficial de 2,442 m² (1,428 de pie / 952 butacas) y el Observatorio suma 37 fuentes. Lo que pedimos hoy en la junta son tres acuerdos simples: recabar CAD/KML base en Drive, alinear amalayasonora.com con el tablero, y elegir un solo nodo piloto de 60 días para demostrar tracción real.',
    diagrama: 'cierre_dic2026',
    enlaces: [
      { label: 'Abrir Mapa 3D (100% PAC)', href: '../?seccion=mapa' },
      { label: 'Abrir Por Capas y Solar/CAM', href: '../capas/index.html' },
      { label: 'Abrir Observatorio (37 fuentes)', href: '../observatorio.html' },
      { label: 'Abrir Ficha del Foro en Recintos (con sesión)', href: '../?seccion=recintos' },
    ],
  },
])

export function resolveSceneIndex(rawIndex, total = ESCENAS_PRESENTACION.length) {
  const n = Number(rawIndex)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(total - 1, Math.trunc(n)))
}

export function decodePresentationHash(hash) {
  const q = new URLSearchParams(String(hash || '').replace(/^#/, ''))
  const escParam = q.get('escena') || q.get('e') || '1'
  const parsed = Number.parseInt(escParam, 10)
  const sceneIdx = Number.isFinite(parsed) ? resolveSceneIndex(parsed - 1) : 0
  const estParam = String(q.get('estado') || 'conjunto').toLowerCase()
  const stateId = ESTADOS_VISTA.some((e) => e.id === estParam) ? estParam : 'conjunto'
  return { sceneIdx, stateId }
}

export function encodePresentationHash({ sceneIdx, stateId }) {
  const idx = resolveSceneIndex(sceneIdx) + 1
  const st = ESTADOS_VISTA.some((e) => e.id === stateId) ? stateId : 'conjunto'
  return `escena=${String(idx).padStart(2, '0')}&estado=${st}`
}
