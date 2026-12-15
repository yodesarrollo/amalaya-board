import { usarDatos } from '../datos.jsx'
import LineaAmalaya from './LineaAmalaya.jsx'
import { BASE } from '../config.js'
import { Bato } from './AyudaPantalla.jsx'

// ============================================================
// Ayuda — la guía de una página para el equipo.
// ============================================================

const SECCIONES = [
  {
    titulo: 'Cómo funciona el board',
    lineas: [
      'Todo lo que ves sale del Sheet maestro "AMALAYA - Control", y todo lo que muevas aquí queda escrito allá en segundos. El Sheet siempre manda: si algo se ve raro, se puede corregir a mano directamente en la hoja.',
      'El botón Actualizar (arriba) trae lo más reciente; además el board se refresca solo cada 10 minutos.',
      'Si estás sin internet, verás tu última copia local marcada como "copia local". Nada se pierde: al volver la conexión, Actualizar te pone al día.',
    ],
  },
  {
    titulo: 'El mapa (Espacios)',
    lineas: [
      'En «Capas», elige «Esencial» para ver la maqueta o «Completo» para ver los datos de trabajo. Los dos conservan el encuadre. Apaga «Rótulos de calles y recintos» si quieres ver la maqueta sin nombres.',
      'Activa «Amalaya» para comparar la propuesta en el mismo encuadre. La flecha a su lado permite ver todos los pasajes desde arriba. En «Capas» puedes mostrar los rótulos por separado en cada escenario.',
      'Toca una calle para comparar el estado actual con Amalaya. «Buscar» encuentra calles, inmuebles y recintos aunque sus puntos estén ocultos.',
      'Activa «Recorrido y puntos 360°» para elegir una toma. En Street View puedes avanzar y retroceder con las flechas del teclado.',
      '«Base y edificios» reúne el satélite, los límites y las construcciones. «Opciones del mapa» conserva las vistas, la guía y la «Entrada 3D animada», que respeta el movimiento reducido.',
      'En «Editar mapa» puedes crear y mover espacios si tienes permisos de edición.',
    ],
  },
  {
    titulo: 'La ficha de un espacio',
    lineas: [
      'Factores: los sliders y contadores del modelo (¿cuántos alumnos? ¿de cuánto la mensualidad?). Muévelos y las cuentas se rehacen al instante. "Guardado" aparece solo cuando el servidor confirmó.',
      'Fotos: se guardan en el Drive de Amalaya, en la carpeta del espacio. Documentos: quedan privados; solo admin y editor pueden abrirlos.',
      'Conocimientos: lo que ya sabemos y lo que nos falta averiguar. Tareas: pendientes del espacio con responsable y palomita.',
    ],
  },
  {
    titulo: 'Las rutas',
    lineas: [
      'En la capa Rutas creas una ruta con su color, homenaje y muralista, y la trazas tocando el mapa punto por punto. Las paradas se colocan igual: un toque.',
      'Tocar una ruta inicia el recorrido: viaja parada por parada, con la cortina Hoy/Visión (arrastra el divisor o toca la foto para alternar) y los elementos deseados con su semáforo.',
      'El botón Peticiones junta todo lo que las rutas le piden al municipio, agrupado por estado.',
    ],
  },
  {
    titulo: 'Finanzas y el valor por acción',
    lineas: [
      'Cada espacio tiene sus líneas de ingreso y costo anuales. El monto puede ser un número o una fórmula que empieza con = y usa los factores de la ficha: =alumnos * mensualidad * 12.',
      'Los escenarios se prenden y apagan para comparar (escuela con 20 o con 50 alumnos). Solo cuentan los prendidos.',
      'El valor por acción vive en el panel dorado: inmobiliario + operativo + regalías, entre el número de acciones. En teléfono es la barra de abajo; tócala para ver el desglose.',
      'Una línea cuyo concepto diga "regalías" alimenta el componente de regalías automáticamente.',
    ],
  },
  {
    titulo: 'El Reporte',
    lineas: [
      'Es el plan de negocios en vivo, listo para banco e inversionistas. "Exportar a PDF" lo imprime en claro, elegante.',
      'Quien entra con rol inversionista ve únicamente el Reporte — el servidor no le entrega nada más.',
    ],
  },
  {
    titulo: 'Compartir y lo público',
    lineas: [
      'El botoncito de compartir en cada espacio y cada parada genera una card vertical con la estética Amalaya, lista para tu historia o para mandar por WhatsApp. Sin cifras privadas.',
      'En la puerta del board, "Peticiones a la ciudad" enseña públicamente qué se le pide al municipio, agrupado por ruta, con su detalle. Los números siguen protegidos.',
      'Tocar el número del valor por acción abre su explicación en corto: de dónde sale y qué significa una acción.',
    ],
  },
  {
    titulo: 'Tu código y la seguridad',
    lineas: [
      'Tu código de acceso es personal: no lo compartas ni lo mandes por canales abiertos. Si crees que alguien lo vio, pídele al admin uno nuevo (el viejo muere al instante).',
      'La forma más fácil de entrar es «Continuar con Google» con el correo que el admin registró. '+
      'También puedes entrar con tu liga personal (una dirección que abre el board directo) o pedir que te llegue al correo registrado desde la pantalla de entrada. La liga es tan personal como el código; el admin puede revocarla cuando quiera.',
      'Los datos del proyecto viven protegidos en Google (Sheet privado + servidor que valida tu acceso en cada llamada). El sitio público solo lleva la careta.',
      'La Chinche (📌, abajo a la derecha, para admin, máster, editor y visor): señala algo que quieras cambiar —también sobre el mapa, el Street View o la caminata 3D, donde guarda la captura y ubicación de lo que tocaste—, escríbelo o toca «Dictar» y dilo en voz alta, y se envía automáticamente al servidor (pestaña Chinches) para su seguimiento y revisión.',
    ],
  },
  {
    titulo: 'Amalaya por capas',
    lineas: [
      'Comparador público en corte transversal («Por tema» o «Acumulativo») para activar 17 propuestas urbanas una a la vez sobre la foto de referencia o el croquis dibujado.',
      'Incluye estimación paramétrica preliminar del tramo (longitud, separación de tótems y criterios verdes), exportación de lámina, impresión y enlace compartido sin modificar los datos del tablero ni el modelo 3D.',
    ],
  },
  {
    titulo: 'Levantamiento por cuadras',
    lineas: [
      'Seguimiento público del inventario digital: 33 cuadras (C01–C33) y 139 edificios vinculados, más espacio público, organizados en 11 etapas por cuadra.',
      'Desde cada cuadra o edificio puedes abrir su comparación antes/después, el calco 2D y su evidencia fotográfica; las sesiones autorizadas (admin, máster, editor y visor) pueden dejar indicaciones o fotos de campo en Chinches.',
    ],
  },
  {
    titulo: 'Recintos y negocios',
    lineas: [
      'Modela la operación de cada recinto por unidades de negocio (capacidad, ocupación, precios, costos y regalías) y calcula su contribución patrimonial, flujo libre y cobertura de deuda.',
      'Compara escenarios Prudente, Base e Impulso sin alterar el borrador base y registra decisiones de socios; todas las cifras son supuestos de trabajo y no sustituyen el Reporte congelado.',
    ],
  },
  {
    titulo: 'Plan de acción',
    lineas: [
      'Tablero de coordinación (para editor, máster y admin) organizado como Metas → objetivos → acciones sobre la pestaña Tareas.',
      'Cada acción tiene responsable, fecha, semáforo (rojo vencida, ámbar esta semana, verde a tiempo, sin fecha o hecha), filtros, edición y vínculo opcional a un espacio o petición a la ciudad; el contador superior cuida que ninguna acción quede sin objetivo.',
    ],
  },
  {
    titulo: 'Observatorio',
    lineas: [
      'Archivo público de publicaciones y red interactiva de actores, medios y temas alrededor de Amalaya.',
      'Permite capturar publicaciones y métricas observadas localmente en tu navegador, además de exportar e importar respaldos en JSON.',
    ],
  },
  {
    titulo: 'Editor del portal',
    lineas: [
      'Botón en el encabezado para editor, máster y admin que permite preparar borradores de los textos y enlaces públicos del portal con vista previa en escritorio y celular.',
      'Aplica regla de dos personas: quien redacta envía a revisión, y un máster o admin distinto aprueba, publica o restaura versiones anteriores sin tocar finanzas, predios ni usuarios.',
    ],
  },
  {
    titulo: 'Predios y suelo (dirección/master)',
    lineas: [
      'Espacio reservado a dirección (admin) y máster para dar seguimiento a predios de interés, su estatus de negociación (Sin contacto, Negociando, Carta de intención, Aportado a PAC o Descartado) y la calculadora residual de suelo.',
      'Separa el NOI inmobiliario del margen operativo, calcula el valor residual máximo pagable por tierra, modela deuda y DSCR, y compara compra directa contra aportación al fideicomiso / PAC.',
    ],
  },
]

const EJEMPLOS_RAPIDOS = [
  'Girar maqueta 3D',
  'Volver a vista planta',
  'Abrir ficha del espacio',
  'Consultar leyenda semántica',
  'Trazar ruta punto a punto',
  'Comparar escenarios rápidos',
]

export default function Ayuda() {
  const { sesion } = usarDatos()
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h2 className="font-cartel font-normal uppercase tracking-wide text-3xl">Ayuda</h2>
      <p className="text-arena mt-2">
        La guía corta de Amalaya Board. Cualquier duda que no esté aquí:
        pregúntale al admin.
      </p>
      <LineaAmalaya className="my-6" />

      <section className="mb-8" aria-label="Ejemplos rápidos orientados a tarea">
        <div className="flex items-center gap-3 mb-3">
          <Bato />
          <div>
            <h3 className="font-titulo text-xl">Así se hace</h3>
            <p className="etiqueta-legible text-terciario">
              Preferencias persistentes: «Entrada 3D animada» opcional en Capas y estado del Bato guardado en tu navegador.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          {EJEMPLOS_RAPIDOS.map((ej) => (
            <span key={ej} className="etiqueta-legible px-3 py-1 rounded-full border border-linea bg-superficie text-marfil">
              {ej}
            </span>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[['mover-espacio.gif', 'Mover un espacio'], ['trazar-ruta.gif', 'Trazar una ruta'], ['escribir-formula.gif', 'Escribir una fórmula']].map(([a, t]) => (
            <figure key={a}>
              <img src={`${BASE}ayuda/${a}`} alt={t} loading="lazy" className="w-full rounded-lg border border-linea" />
              <figcaption className="text-terciario text-xs mt-1">{t}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <div className="space-y-7">
        {SECCIONES.map((s) => (
          <section key={s.titulo}>
            <h3 className="font-titulo text-xl mb-2">{s.titulo}</h3>
            <ul className="space-y-2">
              {s.lineas.map((l, i) => (
                <li key={i} className="text-arena text-sm leading-relaxed pl-4 relative">
                  <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-oro" />
                  {l}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="text-terciario text-xs mt-10">
        Estás dentro como <b>{sesion?.nombre}</b> ({sesion?.rol}).
      </p>
    </div>
  )
}
