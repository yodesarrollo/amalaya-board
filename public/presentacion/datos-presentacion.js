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
    titulo: 'Amalaya, un distrito para caminar',
    bajada: 'La propuesta conecta comercios, arte y espacios culturales del Centro Histórico de Hermosillo con rutas peatonales.',
    viñetas: [
      'El Polígono de Actuación Concertada (PAC) define el área del proyecto en Hermosillo.',
      'Las rutas peatonales conectan negocios y espacios culturales sin partir ni expropiar lotes al inicio.',
      'El fideicomiso reúne a los participantes de las calles ya habilitadas.',
      'Los comercios participantes comparten los gastos de mantenimiento (CAM).',
    ],
    estados: {
      conjunto: {
        subtitulo: 'El distrito en Hermosillo',
        caption: 'El Centro Histórico a pie',
        resumen: 'Las calles conectan espacios privados. El proyecto puede arrancar sin expropiar ni dividir los predios.',
        kpi: '36.6 ha en total · 6.45 ha en el núcleo',
      },
      corte: {
        subtitulo: 'Calles públicas y predios privados',
        caption: 'Las rutas enlazan los destinos',
        resumen: 'Se puede mejorar cada calle por etapas, sin esperar a que todos los inmuebles estén listos.',
        kpi: '4 rutas temáticas y el eje Guerrero–Mercado–Parián',
      },
      activacion: {
        subtitulo: 'Cómo participar',
        caption: 'La calle se habilita por etapas',
        resumen: 'Solo los comercios de calles ya habilitadas que se suman al fideicomiso acceden a sus beneficios.',
        kpi: 'Los participantes comparten el mantenimiento',
      },
    },
    guion: 'Imaginemos un paseo por el Centro Histórico de Hermosillo. Salimos de un café, cruzamos una plaza y llegamos al Foro. Amalaya propone conectar esos destinos a pie. El proyecto abarca 36.6 hectáreas, con un núcleo de 6.45.',
    diagrama: 'marco_distrito',
    ilustracionV1: { conjunto: 'conjunto', corte: 'conjunto:cut', activacion: 'conjunto' },
  },
  {
    id: 'E02',
    numero: '02',
    bloque: 'ARQUITECTURA DE IDEAS',
    corte: 'Base 21 oct 2026 · Lámina 02',
    titulo: '¿Qué cambia en cada calle?',
    bajada: 'El plan combina espacios para caminar, arte sonorense, servicios digitales y comercio local en cada tramo.',
    viñetas: [
      'El urbanismo aporta sombra, lugares de descanso y espacios accesibles para caminar y reunirse.',
      'El arte sonorense y la agenda cultural dan a cada pasaje una identidad propia.',
      'La tecnología reúne cubierta solar, internet, sensores, códigos QR y enlace con el C5.',
      'Los comercios se complementan para que el visitante encuentre motivos para volver.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Los cuatro componentes',
        caption: 'Cómo se complementan las mejoras',
        resumen: 'La sombra invita a quedarse. El arte, la información y los comercios dan motivos para explorar la siguiente cuadra.',
        kpi: '4 componentes · 17 aspectos por tramo',
      },
      corte: {
        subtitulo: 'Cómo se calcula la obra',
        caption: 'Del piso a la fachada',
        resumen: 'A cada elemento de la calle se le asignan un costo por unidad y un responsable, desde el pavimento hasta la iluminación.',
        kpi: 'Los costos se calculan por metro de calle',
      },
      activacion: {
        subtitulo: 'Cuidado de la calle',
        caption: 'Un presupuesto para los servicios comunes',
        resumen: 'Una misma administración coordina la limpieza, la jardinería, la vigilancia, las actividades y las reparaciones.',
        kpi: 'Cada tarea tiene lugar, responsable y evidencia',
      },
    },
    guion: 'En esta calle se juntan cuatro decisiones. Por dónde caminamos, qué arte encontramos, qué servicios necesitamos y qué negocios nos invitan a quedarnos. Para ver cómo encajan, empecemos por la calle actual.',
    diagrama: 'cuatro_ramas',
    ilustracionV1: { conjunto: 'anclas', corte: 'anclas:cut', activacion: 'anclas' },
  },
  {
    id: 'E03',
    numero: '03',
    bloque: 'DIAGNÓSTICO DE CALLE',
    corte: 'Base 21 oct 2026 · Lámina 03',
    titulo: '¿Qué dificulta caminar por Obregón?',
    bajada: 'El sol, los desniveles y los autos junto a las banquetas hacen difícil caminar de un local a otro.',
    viñetas: [
      'El sol llega directamente a la banqueta gran parte del año.',
      'En temporada de lluvias hay pocos lugares para resguardarse y se forman encharcamientos.',
      'Las banquetas son angostas y cambian de nivel entre predios.',
      'Los autos ocupan los costados de la calle y tienen prioridad sobre el paso a pie.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'La calle hoy',
        caption: 'Los obstáculos entre dos comercios',
        resumen: 'Las banquetas angostas y los encharcamientos de temporada también interrumpen el paso.',
        kpi: 'Referencia de campo · Obregón, frente 21',
      },
      corte: {
        subtitulo: 'La calle antes de la obra',
        caption: 'Escalones, pavimento caliente y poca sombra',
        resumen: 'Los desniveles y las guarniciones irregulares cortan el paso. Sin árboles, el pavimento queda expuesto al sol.',
        kpi: 'Comparación en el tablero · Antes y después',
      },
      activacion: {
        subtitulo: 'Efecto en los comercios',
        caption: 'Una visita a un solo local',
        resumen: 'Sin sombra ni un paso continuo, quien llega en auto por la noche suele irse sin visitar los negocios vecinos.',
        kpi: 'Base para solicitar apoyo verde de NADBank',
      },
    },
    guion: 'Tomemos como referencia el frente 21 de Obregón. Al salir de un local nos encontramos con sol, desniveles y autos junto a la banqueta. Veamos qué cambia si damos continuidad al paso.',
    diagrama: 'calle_actual',
    ilustracionV1: { conjunto: 'rutas', corte: 'diagrama', activacion: 'rutas:cut' },
  },
  {
    id: 'E04',
    numero: '04',
    bloque: 'CORTE 01 · URBANISMO',
    corte: 'Base 21 oct 2026 · Láminas 04–05',
    titulo: 'Piso parejo y sombra para caminar',
    bajada: 'La propuesta nivela el paso, alterna árboles a ambos lados de la calle y capta el agua de lluvia.',
    viñetas: [
      'Piso continuo, paso accesible y carril libre para emergencias.',
      'Árboles en zigzag, con especies de la lista municipal que florecen en distintas épocas.',
      'Captación de lluvia e infiltración del agua a lo largo del recorrido peatonal.',
      'Lugares de descanso a la sombra.',
      'La propuesta atiende cuatro criterios conceptuales de NADBank y EDGE. El financiamiento está por gestionar.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'El arbolado',
        caption: 'Árboles en zigzag y espacio para las copas',
        resumen: 'Alternar los árboles deja espacio para raíces y copas. Combinar especies permite que florezcan en distintas épocas.',
        kpi: '4 criterios de diseño en revisión',
      },
      corte: {
        subtitulo: 'Cómo se recoge la lluvia',
        caption: 'Un piso continuo con drenaje',
        resumen: 'Una pendiente suave llevaría el agua a los puntos de captación. Falta estudiar los niveles del terreno y el flujo de agua.',
        kpi: 'Tramo de referencia · 200 m',
      },
      activacion: {
        subtitulo: 'Posible financiamiento',
        caption: 'Sombra, accesibilidad y manejo del agua',
        resumen: 'Reducir el calor, facilitar el paso y aprovechar la lluvia serviría para solicitar financiamiento verde a NADBank.',
        kpi: 'Los criterios se revisan en Por Capas',
      },
    },
    guion: 'La propuesta nivela el piso, intercala árboles y deja espacio para descansar a la sombra. La lluvia iría a puntos de captación. Antes de construir hay que comprobar el desnivel y el recorrido del agua.',
    diagrama: 'corte_urbanismo',
    ilustracionV1: { conjunto: 'rutas', corte: 'rutas:cut', activacion: 'diagrama' },
  },
  {
    id: 'E05',
    numero: '05',
    bloque: 'CORTE 01 · ENERGÍA',
    corte: 'Base 21 oct 2026 + Actualización dic 2026',
    titulo: 'Una cubierta que da sombra y energía',
    bajada: 'Entre los árboles, una cubierta de vidrio solar podría alimentar las luces, las bocinas y las pantallas.',
    viñetas: [
      'Se propone cubrir entre la mitad y tres cuartas partes del paso, dejando espacio para las copas de los árboles.',
      'El vidrio solar daría sombra y protección contra lluvia ligera, incluso mientras crece el arbolado.',
      'Las baterías se calcularían según el consumo de las luces, las bocinas, las pantallas, el wifi y los equipos del C5.',
      'En Por Capas se pueden comparar la generación diaria y el consumo previsto. El cálculo es preliminar.',
      'Usar o ceder la energía podría reducir el gasto común nocturno. Falta validar la estructura y la conexión eléctrica.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Cómo se acomoda la cubierta',
        caption: 'Claros para que crezcan los árboles',
        resumen: 'El vidrio semitransparente protege del sol y la lluvia ligera sin cerrar por completo el espacio sobre la calle.',
        kpi: 'Cobertura estimada del paso peatonal · 50% a 75%',
      },
      corte: {
        subtitulo: 'Cuánta energía se necesita',
        caption: 'Generación, consumo y baterías',
        resumen: 'La calculadora compara la energía solar diaria con el consumo de los equipos y la capacidad de las baterías.',
        kpi: 'Supuesto · 5.5 horas de sol pico al día',
      },
      activacion: {
        subtitulo: 'Ahorro por confirmar',
        caption: 'Energía para la noche',
        resumen: 'El ahorro nocturno depende del cálculo eléctrico, la revisión estructural y la conexión a la red.',
        kpi: 'Autonomía parcial en estudio',
      },
    },
    guion: 'Mientras crecen los árboles, una cubierta parcial podría dar sombra y generar electricidad. Dejamos claros para las copas. El balance entre generación, consumo y baterías nos dirá cuánta energía podríamos aprovechar de noche.',
    diagrama: 'cubierta_solar',
    ilustracionV1: { conjunto: 'cierre', corte: 'diagrama', activacion: 'cierre:cut' },
  },
  {
    id: 'E06',
    numero: '06',
    bloque: 'CORTE 02 · ARTE E IDENTIDAD',
    corte: 'Base 21 oct 2026 · Láminas 06–07',
    titulo: 'Arte sonorense en cada pasaje',
    bajada: 'Murales, huellas de botas y esculturas cuentan historias locales. Un código QR permite comprar las obras en venta.',
    viñetas: [
      'Se proponen murales de artistas sonorenses con contratos y fechas de renovación.',
      'Las exposiciones cambiarían durante el año. La venta por QR dejaría una comisión propuesta del 10% al 15% para Amalaya.',
      'Las huellas de botas irían al nivel del piso, con placas y relatos accesibles. Se propone buscar patrocinio para las placas.',
      'La selección, la custodia, la conservación y el seguro de las piezas requieren reglas comunes.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Una galería al aire libre',
        caption: 'Las obras cambian durante el año',
        resumen: 'Cada pasaje tendría su propia selección de obras. Las exposiciones temporales darían una razón para volver.',
        kpi: 'Comisión propuesta · 10% a 15% para Amalaya',
      },
      corte: {
        subtitulo: 'El arte y el paso peatonal',
        caption: 'Murales, esculturas y huellas de botas',
        resumen: 'Las huellas de botas quedarían al ras del pavimento para que las personas puedan pasar sin tropezar.',
        kpi: 'Faltan el catálogo y los permisos de fachada',
      },
      activacion: {
        subtitulo: 'Cómo se vende una obra',
        caption: 'Compra por QR y patrocinio de placas',
        resumen: 'Al comprar por QR, el artista recibiría el pago y el fideicomiso, una comisión para seleccionar y asegurar las obras.',
        kpi: 'Simulador de ventas por QR en Por Capas',
      },
    },
    guion: 'Cada pasaje podría contar una historia de Sonora. Un visitante podría ver una pieza, conocer al artista y comprarla mediante un código QR. Se propone una comisión del 10% al 15% para apoyar la gestión de la galería.',
    diagrama: 'corte_arte',
    ilustracionV1: { conjunto: 'itinerante', corte: 'itinerante:cut', activacion: 'diagrama' },
  },
  {
    id: 'E07',
    numero: '07',
    bloque: 'CORTE 03 · TECNOLOGÍA Y C5',
    corte: 'Base 21 oct 2026 · Láminas 08–09',
    titulo: 'Orientación y ayuda en la calle',
    bajada: 'Las pantallas y el wifi ofrecerían un directorio y una agenda. Los botones de auxilio se conectarían al C5.',
    viñetas: [
      'La publicidad de marcas externas ayudaría a pagar las pantallas y bocinas. Los comercios participantes tendrían difusión sin costo adicional.',
      'El portal de wifi gratuito ofrecería el directorio, la agenda cultural y pedidos por QR.',
      'Se proponen cámaras, botones de auxilio conectados al C5 y personal de seguridad que incluya a mujeres.',
      'Los sensores medirían temperatura y consumo de agua y energía. Cada reporte de falla se cerraría con evidencia.',
      'Quedan pendientes los convenios municipales para el enlace con el C5 y la publicidad.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'El equipo en la calle',
        caption: 'Pantallas, audio, conexión y seguridad',
        resumen: 'La cubierta reúne cableado, luces y bocinas por zona. Los puntos de información se pueden distribuir según el tramo.',
        kpi: 'Distancia configurable · 20, 50 o 100 m',
      },
      corte: {
        subtitulo: 'Operación junto a viviendas',
        caption: 'Horarios, reportes y atención de fallas',
        resumen: 'La propuesta prevé horarios de audio y brillo para cuidar el descanso de los vecinos y pide comprobar cada reparación.',
        kpi: 'Lista de revisión de fallas y C5 en Por Capas',
      },
      activacion: {
        subtitulo: 'Cómo pagar los equipos',
        caption: 'Publicidad para cubrir los gastos',
        resumen: 'Las marcas externas pagarían por anunciarse. Los comercios del fideicomiso tendrían la difusión incluida.',
        kpi: 'Convenios municipales pendientes para C5 y anuncios',
      },
    },
    guion: 'En el mismo recorrido, un directorio ayudaría a encontrar comercios y consultar la agenda. La publicidad podría cubrir parte del servicio. El enlace de los botones de auxilio con el C5 todavía requiere un convenio.',
    diagrama: 'corte_servicios',
    ilustracionV1: { conjunto: 'tablero', corte: 'diagrama', activacion: 'tablero:cut' },
  },
  {
    id: 'E08',
    numero: '08',
    bloque: 'MEZCLA COMERCIAL',
    corte: 'Base 21 oct 2026 · Lámina 10',
    titulo: 'Comercios para todo el día',
    bajada: 'Alternar cafés y restaurantes con tiendas de diseño y estudios invita a pasear de la mañana a la noche.',
    viñetas: [
      'Los cafés y restaurantes tendrían mesas junto a su fachada, con paso libre para peatones.',
      'Las tiendas de moda, diseño sonorense y coleccionables alternarían con estudios durante el recorrido.',
      'La mezcla busca evitar que la actividad dependa solo de bares nocturnos.',
      'El plan debe prever entregas, retiro de residuos, baños públicos y acceso de emergencia.',
      'En Predios se analiza un límite a las rentas para que las mejoras de la zona no desplacen a comercios locales.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'La planta baja',
        caption: 'Lugares para visitar y descansar',
        resumen: 'La ubicación de cada negocio depende de sus horarios y servicios. La idea es que el paseo siga activo entre comidas.',
        kpi: 'Comida, tiendas y servicios en un mismo recorrido',
      },
      corte: {
        subtitulo: 'Espacio para mesas y peatones',
        caption: 'Las entregas se hacen en horas de poco flujo',
        resumen: 'Las mesas irían junto al local, con al menos 1.5 m libres para caminar. Las entregas se harían por la mañana.',
        kpi: 'Terrazas · 35% de la vía peatonal, por validar',
      },
      activacion: {
        subtitulo: 'Rentas para negocios locales',
        caption: 'Cómo mantener a los comercios del barrio',
        resumen: 'Se propone limitar la renta según el valor residual del predio para que los negocios locales puedan quedarse.',
        kpi: 'El tablero de Predios permite revisar las rentas',
      },
    },
    guion: 'Un café abre temprano, una tienda de diseño da motivos para seguir caminando y una terraza invita a quedarse. La distribución tiene que dejar libre el paso y prever cómo entran los proveedores.',
    diagrama: 'mezcla_comercial',
    ilustracionV1: { conjunto: 'mixto', corte: 'mixto:cut', activacion: 'mesas' },
  },
  {
    id: 'E09',
    numero: '09',
    bloque: 'FIDEICOMISO VS. PAC',
    corte: 'Base 21 oct 2026 · Lámina 11',
    titulo: '¿Qué comercios podrían poner mesas?',
    bajada: 'El local debe estar en una ruta habilitada, sumarse al fideicomiso y cubrir su parte del mantenimiento común.',
    viñetas: [
      'Venta itinerante con uno o dos vendedores identificados por local, sin cuota adicional.',
      'Mesas frente a la fachada. Se estudia destinarles el 35% de la calle peatonal, sujeto a medición y permisos.',
      'Difusión en las pantallas y el directorio, con posibilidad de colaborar con la marca Amalaya.',
      'El local debe estar en una ruta habilitada, adherirse al fideicomiso, respetar horarios y reglas de orden y cubrir el mantenimiento común (CAM).',
      'La calculadora de valor residual («sistema Walmart») compara venta y aportación del predio. La tasa interna de retorno del 13.5% es un objetivo. Pueden usarla los perfiles admin y master.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Reglas de participación',
        caption: 'El perímetro del proyecto y las rutas habilitadas',
        resumen: 'El polígono define la zona del proyecto. El uso comercial de la calle exige participar en una ruta habilitada.',
        kpi: 'Regla de acceso en Predios y Por Capas',
      },
      corte: {
        subtitulo: 'Beneficios del acuerdo',
        caption: 'Terraza, venta itinerante y difusión',
        resumen: 'Las mesas y la venta itinerante podrían ayudar a cubrir la cuota. El acuerdo también incluye difusión en pantallas.',
        kpi: '3 beneficios sujetos a reglamento y permisos',
      },
      activacion: {
        subtitulo: 'Opciones para el propietario',
        caption: 'Venta o aportación del predio',
        resumen: 'El propietario puede comparar vender dentro del precio máximo o aportar el predio al proyecto.',
        kpi: 'Meta de tasa interna de retorno · 13.5%',
      },
    },
    guion: 'Estar dentro del polígono es solo el primer paso. Para solicitar mesas, venta itinerante y difusión, el local tendría que estar en una ruta habilitada, adherirse al fideicomiso y contribuir al mantenimiento. Cada uso dependerá de los permisos.',
    diagrama: 'fideicomiso_pac',
    ilustracionV1: { conjunto: 'legal', corte: 'legal:cut', activacion: 'comercio' },
  },
  {
    id: 'E10',
    numero: '10',
    bloque: 'MARCAS Y COLECCIONABLES',
    corte: 'Base 21 oct 2026 · Lámina 12',
    titulo: 'Ediciones con artistas locales',
    bajada: 'Artistas y comercios podrían crear prendas, café y otros productos de temporada con el sello de Amalaya.',
    viñetas: [
      'Los comercios y artistas podrían crear café, ropa, cerveza, tacos y otras ediciones con el sello del distrito.',
      'Los coleccionables se organizarían por artista y por temporada.',
      'Las piezas se podrían vender en comercios participantes, en el Foro y por QR durante las actividades.',
      'Las regalías y los márgenes se negociarían por pieza. Cada colaboración requiere contrato con el artista o la marca.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Recuerdos del distrito',
        caption: 'Colecciones de temporada',
        resumen: 'Una edición limitada puede llevar el diseño de un artista o recordar una temporada musical fuera del distrito.',
        kpi: 'Recintos incluye el cálculo de regalías',
      },
      corte: {
        subtitulo: 'Quién hace qué',
        caption: 'Artista, comercio y Amalaya',
        resumen: 'El artista crea la pieza o la música. El comercio vende y Amalaya coordina la selección, la campaña y los derechos.',
        kpi: 'Cada pieza requiere un acuerdo de uso e imagen',
      },
      activacion: {
        subtitulo: 'Destino de las ventas',
        caption: 'Una parte del margen para el mantenimiento',
        resumen: 'Destinar parte del margen al fondo común podría reducir la cuota mensual que pagan los comercios.',
        kpi: 'El supuesto se ajusta en Finanzas y Por Capas',
      },
    },
    guion: 'Pensemos en una colección de temporada. Un artista diseña una pieza, un comercio la vende y Amalaya coordina la campaña. Antes de producir hay que acordar los derechos de imagen, las regalías y el reparto de ingresos.',
    diagrama: 'marcas_coleccionables',
    ilustracionV1: { conjunto: 'temporadas', corte: 'temporadas:cut', activacion: 'temporadas:cut' },
  },
  {
    id: 'E11',
    numero: '11',
    bloque: 'ECONOMÍA DEL CORREDOR',
    corte: 'Base 21 oct 2026 · Lámina 13',
    titulo: '¿Quién paga el cuidado de la calle?',
    bajada: 'La publicidad, las ventas y las cuotas de los comercios ayudarían a pagar la limpieza, la seguridad y la luz.',
    viñetas: [
      'La inversión inicial en la calle se calcula por separado de los gastos diarios y de cada negocio inmobiliario.',
      'El corredor podría recibir ingresos por anuncios, comisiones de galería del 10% al 15%, patrocinios, marcas y terrazas.',
      'El gasto común incluye limpieza, jardinería, seguridad, conexión a internet, energía y reparaciones.',
      'El simulador estima la cuota de cada comercio para cubrir la diferencia entre ingresos y gastos. El servicio de agua de $10 MXN es una opción aún por validar.',
      'Se mide cuánto tiempo se quedan los visitantes, la ocupación de locales, los consumos de agua y energía, el tiempo de respuesta a fallas, los artistas pagados y cuántos creadores permanecen.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'El presupuesto común',
        caption: 'Ingresos y cuotas frente a gastos anuales',
        resumen: 'El costo de construir la calle se calcula por separado. La cuota mensual cubriría lo que falte para mantenerla.',
        kpi: 'Por Capas estima la cuota por local',
      },
      corte: {
        subtitulo: 'Cómo medir el funcionamiento',
        caption: 'Visitas, ocupación, consumo y atención de fallas',
        resumen: 'Se mide cuánto tiempo se queda la gente, cuántos locales se ocupan y cuánta agua y energía se consumen.',
        kpi: '7 indicadores de operación',
      },
      activacion: {
        subtitulo: 'Qué cifras faltan por validar',
        caption: 'Las proyecciones son preliminares',
        resumen: 'Las cifras seguirán como estimaciones hasta recibir cotizaciones de obra y firmar acuerdos con los socios.',
        kpi: 'Reportes para socios con fecha de corte',
      },
    },
    guion: 'La calle necesita limpieza, jardinería, luz y vigilancia todos los meses. El simulador estima cuánto podrían aportar los ingresos propios y cuánto faltaría cubrir con las cuotas de los comercios.',
    diagrama: 'economia_cam',
    ilustracionV1: { conjunto: 'comercio', corte: 'comercio:cut', activacion: 'diagrama' },
  },
  {
    id: 'E12',
    numero: '12',
    bloque: 'MÉTODO DE CONTROL',
    corte: 'Base 21 oct 2026 · Lámina 14',
    titulo: 'Cada mejora tiene un responsable',
    bajada: 'El tablero muestra dónde va cada mejora, cuánto costaría, quién la coordina y qué falta por decidir.',
    viñetas: [
      'Cada mejora se identifica por cuadra, tramo o recinto.',
      'El expediente reúne inversión estimada, gasto anual de operación e ingresos previstos.',
      'Cada tarea incluye responsable, indicador de seguimiento y gestiones necesarias con el municipio, la CFE, el C5 o los propietarios.',
      'El tablero vincula el mapa 3D y las tareas de MOAC con el presupuesto. La información se respalda en Google Drive.',
      'El servidor de Apps Script valida el perfil de acceso. Los reportes para inversionistas mantienen un corte fijo.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Seguimiento del proyecto',
        caption: 'Mapa, obras, recintos, finanzas y predios',
        resumen: 'El mapa 3D conecta cada tramo con las tareas y el presupuesto. El acceso a la información depende del perfil.',
        kpi: 'Ubicación, costo y siguiente decisión',
      },
      corte: {
        subtitulo: 'Cómo revisar cada tramo',
        caption: 'Datos, mediciones y evidencia',
        resumen: 'En Por Capas se pueden copiar los datos de cada mejora o descargar la tabla para revisarla en una reunión.',
        kpi: '17 aspectos · Tabla CSV y resumen financiero',
      },
      activacion: {
        subtitulo: 'Quién ve la información',
        caption: 'Datos privados y reportes para socios',
        resumen: 'El padrón de predios se mantiene separado del portal público. Los inversionistas reciben reportes con fecha de corte.',
        kpi: '5 perfiles de acceso verificados en el servidor',
      },
    },
    guion: 'Tomemos la cubierta solar como ejemplo. En el tablero podemos ubicar el tramo, estimar su costo y señalar quién debe resolver el siguiente permiso. Esa misma ficha permite revisar el avance en la próxima reunión.',
    diagrama: 'matriz_control',
    ilustracionV1: { conjunto: 'inventario', corte: 'inventario:cut', activacion: 'inventario:cut' },
  },
  {
    id: 'E13',
    numero: '13',
    bloque: 'AGENDA PÚBLICA Y FORO',
    corte: 'Escena 13 del 21 oct · Actualizada en Recintos',
    titulo: 'La calle también vive por la mañana',
    bajada: 'Mercados, desayunos, arte y paseos en bici se alternarían durante la semana. El Foro también abriría de día.',
    viñetas: [
      'Lunes y martes por la mañana, mercado de alimentos frescos. Retiro y limpieza antes de las 11:00 AM.',
      'Jueves de 8:00 a 11:00 AM, desayunos y comida local. El miércoles es una alternativa.',
      'Sábado, exposiciones de arte sonorense y actividades en familia. Se considera también el viernes.',
      'Domingo, paseos en bici y patines en coordinación con el Mercado Municipal y el Foro.',
      'Durante el día, el Foro podría recibir congresos, ferias, ensayos y reuniones comunitarias.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Agenda semanal',
        caption: 'Una actividad distinta cada día',
        resumen: 'Los puestos se retirarían antes de las 11 de la mañana para dejar el paso libre y limpio frente a los restaurantes.',
        kpi: 'Propuesta · 4 a 5 puestos por cuadra',
      },
      corte: {
        subtitulo: 'El Foro durante el día',
        caption: 'Más usos para cubrir los costos fijos',
        resumen: 'Algunos conciertos en bares venden unos 50 boletos. Ferias, congresos y ensayos ayudarían a cubrir los gastos del Foro.',
        kpi: 'Simulador de eventos diurnos en Recintos',
      },
      activacion: {
        subtitulo: 'La agenda de Hermosillo',
        caption: 'Actividades coordinadas con el Mercado Municipal',
        resumen: 'Coordinar las actividades con las carreras del domingo, el Mercado Municipal y otros eventos ayuda a evitar traslapes.',
        kpi: 'Agenda y simulador de usos del Foro disponibles',
      },
    },
    guion: 'Una mañana puede haber un mercado y otra, arte o un paseo en bici. Retirar los puestos antes de las once deja libre el frente de los locales. El Foro también podría recibir ferias, ensayos y congresos durante el día.',
    diagrama: 'agenda_manana',
    ilustracionV1: { conjunto: 'agenda-publica', corte: 'agenda-publica:cut', activacion: 'diagrama' },
  },
  {
    id: 'E14',
    numero: '14',
    bloque: 'ACTUALIZACIÓN DIC 2026 · JUNTA',
    corte: 'Corte actualizado al 12 de diciembre de 2026',
    titulo: '¿Dónde iniciamos el piloto?',
    bajada: 'La propuesta es elegir un tramo de Hermosillo, nombrar a quien lo coordine y fijar una fecha de inicio.',
    viñetas: [
      'El mapa 3D cubre el 100% del PAC. De 80 manzanas, 33 son la base inicial (29 dentro del polígono y 4 de contexto) y 47 corresponden a las etapas A, B y C hasta el Mercado, el Parián, la Catedral y el Palacio.',
      'El mapa distingue los edificios validados dentro del polígono (116/139) de los 23 del entorno. De los primeros, 74 están en el núcleo de 6.45 ha.',
      'El Observatorio integra 37 fuentes, 128 nodos y 282 relaciones. Por Capas reúne el mantenimiento, la energía solar, la galería por QR con comisión propuesta del 10% al 15% y el enlace con el C5.',
      'La ficha técnica y de inversión del Foro registra 2,442 m², con espacio para 1,428 personas de pie o 952 en butacas. El estudio estima un 40% de ahorro en el gasto de energía bajo EDGE Advanced.',
      'La ficha también incluye aislamiento masa–resorte–masa y la referencia INAH-02-002, modalidad A.',
      'Queda reunir en Drive los archivos oficiales CAD y KML del polígono y los acuerdos de partida. También se debe mantener alineado amalayasonora.com, el sitio público, con el tablero técnico, financiero y 3D.',
      'Para el piloto de 60 días se propone elegir un tramo en los días 1 a 10, preparar el expediente del día 11 al 45 y decidir el día 60. Plan de Acción permite registrar la elección y revisar su historial.',
    ],
    estados: {
      conjunto: {
        subtitulo: 'Avance a diciembre de 2026',
        caption: '80 manzanas en el mapa 3D',
        resumen: 'El mapa 3D cubre las 36.6 ha del proyecto. De los 139 edificios de la base, 116 están dentro del polígono y 23 fuera.',
        kpi: 'Piloto propuesto · 60 días',
      },
      corte: {
        subtitulo: 'Ficha del Foro',
        caption: 'El Foro y la documentación pendiente',
        resumen: 'La ficha del Foro ya está en Recintos. Falta reunir los archivos oficiales del polígono y los acuerdos de partida.',
        kpi: '2,442 m² · 1,428 de pie o 952 en butacas',
      },
      activacion: {
        subtitulo: 'Tres opciones de ubicación',
        caption: 'Del expediente a la decisión',
        resumen: 'Las opciones son Plaza Hidalgo (25/C10), el eje Guerrero–Mercado–Parián y el tramo Chihuahua–Garmendia.',
        kpi: 'Un solo tramo · Decisión al día 60',
      },
    },
    guion: 'El mapa 3D ya cubre el polígono y la ficha del Foro está disponible en Recintos. Falta reunir los archivos oficiales y mantener alineados el portal público y el tablero. Para iniciar el piloto de 60 días, acordemos un tramo, quién lo coordinará y en qué fecha empieza.',
    diagrama: 'cierre_dic2026',
    enlaces: [
      { label: 'Abrir Mapa 3D (100% PAC)', href: '../?seccion=mapa' },
      { label: 'Abrir Por Capas y Solar/CAM', href: '../?seccion=capas' },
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
