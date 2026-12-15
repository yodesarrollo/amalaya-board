import { dibujarCalle } from './calle.js?v=lectura-2'

// Las ilustraciones de contexto no fijan linderos ni comprometen obra.
function imagen(src, alt, pie, portada = false) {
  return { html: `<img src="../${src}" alt="${alt}" decoding="async" />`, pie, tipo: portada ? 'portada' : 'render' }
}

function tabla(titulo, filas) {
  return {
    html: `<div class="pres-lista"><p>${titulo}</p><dl>${filas.map(([dia, accion]) =>
      `<div><dt>${dia}</dt><dd>${accion}</dd></div>`).join('')}</dl></div>`,
    pie: '', tipo: 'lista',
  }
}

function dibujo(html, pie = '') {
  return { html, pie, tipo: 'croquis' }
}

// Cada esquema conserva la escala de la tipografía y un orden de lectura vertical.
const esquemas = {
  marco_distrito: ['Cómo se organiza el distrito', ['Polígono', '36.6 ha de actuación'], ['Núcleo', '6.45 ha centrales'], ['Conexión', 'Rutas peatonales']],
  cuatro_ramas: ['Cuatro componentes', ['Espacio', 'Piso, agua y sombra'], ['Identidad', 'Arte sonorense'], ['Tecnología', 'Energía y conexión'], ['Comercio', 'Tiendas y terrazas']],
  mezcla_comercial: ['Cómo se reparte la calle', ['Fachada', 'Locales y terrazas'], ['Paso libre', 'Mínimo propuesto de 1.5 m'], ['Entregas', 'Horario de mañana']],
  fideicomiso_pac: ['Beneficios sujetos a permiso', ['Frente', 'Mesas junto al local'], ['En la calle', 'Venta itinerante'], ['Difusión', 'Directorio y pantallas']],
  marcas_coleccionables: ['Quién participa', ['Artista', 'Diseña la pieza'], ['Comercio', 'Ofrece la edición'], ['Amalaya', 'Coordina los derechos']],
  economia_cam: ['Presupuesto de mantenimiento', ['Gastos', 'Limpieza, luz y cuidado'], ['Ingresos', 'Anuncios, arte y marcas'], ['Diferencia', 'Cuotas de los comercios']],
  matriz_control: ['Ficha de cada mejora', ['Dónde', 'Tramo o recinto'], ['Cuánto', 'Inversión y gasto anual'], ['Quién', 'Responsable y permisos'], ['Seguimiento', 'Avance y evidencia']],
  agenda_manana: ['Agenda propuesta', ['Lun y mar', 'Mercado de alimentos'], ['Jue · 8 a 11 h', 'Desayunos locales'], ['Sáb', 'Arte sonorense'], ['Dom', 'Bicicletas y patines']],
  cierre_dic2026: ['Calendario propuesto', ['Días 1 a 10', 'Elegir el tramo'], ['Días 11 a 45', 'Preparar el expediente'], ['Día 60', 'Tomar una decisión']],
}

function esquema(sc) {
  const filas = esquemas[sc.diagrama]
  return filas ? tabla(filas[0], filas.slice(1)) : dibujo(dibujarCalle(+sc.numero, 'corte'), 'Sección conceptual')
}

// Correspondencia entre la fachada, el área de mesas y la circulación.
function terraza() {
  return dibujo(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 442" role="img" aria-label="Planta conceptual con mesas junto al comercio y un paso peatonal continuo.">
    <g stroke="#544335" stroke-width="2" stroke-linejoin="round">
      <path d="M44 112V34H616V112" fill="#eadfcd"/>
      <path d="M38 112H231M429 112H622" stroke-width="9"/>
      <path d="M44 122H616V258H44Z" fill="#efe6d1" stroke="none"/>
      <path d="M44 258H616" stroke="#a64b25" stroke-dasharray="7 6"/>
      <path d="M44 384H616" stroke-width="4"/>
      <path d="M76 352H580l-14-7m14 7-14 7" stroke="#23604d" stroke-width="3" fill="none"/>
      ${[144,330,516].map(x=>`<g transform="translate(${x} 187)">
        <circle r="34" fill="#fffdf8"/><circle r="6" fill="#829672"/>
        <g fill="#ce794d"><path d="M-42-16q-18-6-18 16t18 16Z"/><path d="M42-16q18-6 18 16t-18 16Z"/></g>
      </g>`).join('')}
    </g>
    <g text-anchor="middle" font-family="inherit" font-size="24" font-weight="600">
      <text x="330" y="83" fill="#453728">Frente del local</text>
      <text x="330" y="319" fill="#235542">Paso peatonal libre</text>
    </g>
  </svg>`, 'Terraza propuesta · Distribución sin escala')
}

function edicion() {
  return dibujo(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 450" role="img" aria-label="Ejemplo de una bolsa y una taza con el mismo paisaje sonorense.">
    <ellipse cx="344" cy="390" rx="277" ry="19" fill="#e9ddca"/>
    <g stroke="#453a2e" stroke-width="2.4" stroke-linejoin="round">
      <path d="M196 154C190-21 348-12 336 152" fill="none" stroke="#9b7652" stroke-width="16"/>
      <path d="M109 126L154 110H425L442 365L407 393H99Z" fill="#d9be92"/>
      <path d="M109 126H406L407 393H99Z" fill="#f1dfba"/>
      <path d="M125 142H390L391 378H116Z" fill="none" stroke-dasharray="5 5" stroke-width="1.5" stroke="#aa8659"/>
      <path d="M184 160C179-1 332 2 326 160" fill="none" stroke="#473525" stroke-width="17"/>
      <path d="M184 160C179-1 332 2 326 160" fill="none" stroke="#c18854" stroke-width="14"/>
      <path d="M509 292Q601 253 590 319Q584 358 527 364" fill="none" stroke-width="23"/>
      <path d="M509 292Q601 253 590 319Q584 358 527 364" fill="none" stroke="#f2e5ca" stroke-width="18"/>
      <path d="M370 270L378 374Q380 404 458 404Q535 404 539 376L546 270Z" fill="#fff6df"/>
      <ellipse cx="458" cy="269" rx="88" ry="18" fill="#ede0c8"/>
      <ellipse cx="458" cy="271" rx="77" ry="12" fill="#663d2a"/>
    </g>
    ${['translate(147 179)','translate(396 294) scale(.58)'].map(tr=>`<g transform="${tr}">
      <circle cx="131" cy="57" r="41" fill="#d07240"/>
      <path d="M0 114L42 91L76 96L123 69L152 85L207 72V150H0Z" fill="#c99259"/>
      <path d="M0 92L47 106L81 85L161 125L207 113V151H0Z" fill="#a3462a"/>
      <path d="M0 126Q83 105 207 140V151H0Z" fill="#365849"/>
      <path d="M44 139V38M44 97Q20 96 20 78V60M44 74Q65 74 65 57V48" stroke="#365849" stroke-width="10" stroke-linecap="round" fill="none"/>
    </g>`).join('')}
  </svg>`, 'Ejemplo de una colección de temporada')
}

export function recorrido(sc, vista, tecnico = false) {
  const n = +sc.numero
  const corte = vista === 'corte'
  const uso = vista === 'activacion'
  if (tecnico) return esquema(sc)
  if (n === 1) {
    if (corte) return imagen('foro/zona-nucleo-axonometrico.jpg', 'Proyecto de la zona núcleo alrededor de Plaza Hidalgo', 'Propuesta para la zona núcleo')
    if (uso) return imagen('foro/foro-plaza-comercio.jpg', 'Paso entre el Foro y los locales de la plaza', 'Propuesta de plaza comercial')
    return imagen('brand/hermosillo-oficial.webp', 'Vista ilustrada del centro de Hermosillo y el Cerro de la Campana', '', true)
  }
  if (n <= 8) {
    if (n === 8 && uso) return imagen('foro/foro-plaza-comercio.jpg', 'Locales y plaza junto al Foro', 'Propuesta de plaza comercial')
    return dibujo(dibujarCalle(n, vista), n === 3 ? 'Calle actual · Esquema de referencia' : 'Propuesta conceptual')
  }
  if (n === 9 && !corte && !uso) return terraza()
  if (n === 9 && uso) return tabla('Opciones del propietario', [['Venta', 'Revisar el precio máximo'], ['Aportación', 'Comparar escenarios'], ['Evaluación', 'Revisar el rendimiento']])
  if (n === 10 && !corte && !uso) return edicion()
  if (n === 10 && uso) return esquema({ diagrama: 'economia_cam' })
  if (n === 11 && corte) return tabla('Indicadores de la calle', [['Visitas', 'Tiempo de estancia'], ['Comercio', 'Locales ocupados'], ['Consumo', 'Agua y electricidad'], ['Servicio', 'Tiempo de respuesta']])
  if (n === 11 && uso) return tabla('Qué falta validar', [['Obra', 'Cotizaciones'], ['Operación', 'Gasto mensual'], ['Socios', 'Acuerdos firmados']])
  if (n === 12 && !corte && !uso) return imagen('foro/zona-nucleo-axonometrico.jpg', 'Ubicación conceptual de los espacios junto a Plaza Hidalgo', 'Zona núcleo · Propuesta de usos')
  if (n === 12 && uso) return tabla('Acceso por perfil', [['Público', 'Recorrido del distrito'], ['Equipo', 'Datos según permisos'], ['Socios', 'Reportes con fecha de corte']])
  if (n === 13 && corte) return imagen('foro/foro-patio-bioclimatico.jpg', 'Patio del Foro en horario diurno', 'Foro Amalaya · Propuesta de patio')
  if (n === 13 && uso) return imagen('foro/foro-plaza-comercio.jpg', 'Plaza entre comercios y el Foro', 'Propuesta de conexión con la plaza')
  if (n === 14 && corte) return imagen('foro/foro-fachada-nocturna.jpg', 'Vista nocturna propuesta del Foro y su plaza', 'Foro Amalaya · Vista conceptual')
  if (n === 14 && !uso) return tabla('Tramos en consideración', [['01', 'Plaza Hidalgo'], ['02', 'Guerrero–Mercado–Parián'], ['03', 'Chihuahua–Garmendia']])
  return esquema(sc)
}
