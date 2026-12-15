import { useState } from 'react'
import { createPortal } from 'react-dom'
import { usarDialogo } from '../usarDialogo.js'
import { HelpCircle, X } from 'lucide-react'
import { BASE } from '../config.js'
import { usarContenidoPortal } from '../portal-contenido-cliente.js'

// ============================================================
// «?» por sección: explica SOLO la pantalla en que estás, con su GIF
// cuando lo hay (grabados con el simulador: npm run gifs).
// El Bato es la mascota: simple y opcional (se apaga con un toque y
// no vuelve; si estorba, se quita borrando <Bato />).
// ============================================================

export const AYUDA_PANTALLA = {
  resumen: {
    titulo: 'Resumen',
    ejemplos: ['Abrir mi pendiente', 'Buscar cualquier sección', 'Ir al mapa 3D'],
    lineas: [
      'Consulta en un vistazo «Tu pendiente principal» (ordenado por semáforo y fecha) y «Próximos hitos y metas» según los permisos de tu rol.',
      'Usa «Atender» o «Ver espacio» para ir directo al Plan de acción o a la ficha del espacio, y «Buscar» (Ctrl+K) para saltar a cualquier sección.',
      'El tablero recuerda automáticamente tu última sección visitada al volver (salvo vistas públicas o inversionista).',
    ],
  },
  presentacion: {
    titulo: 'Presentación',
    ejemplos: ['Abrir el índice', 'Ver detalles de la escena', 'Consultar el guion'],
    lineas: [
      'Avanza con ← y → o desliza el dibujo. El Índice (M) abre el mapa de las 13 escenas. «Ver detalles» reúne los datos y las condiciones de la propuesta.',
      'Conjunto muestra la idea, Corte explica las piezas y Activación muestra su uso. También puedes cambiar de vista con 1, 2 y 3.',
      'En el menú de tres puntos puedes abrir el Guion (G), ensayar, copiar el enlace o imprimir. En «Estilo de la vista» encontrarás Recorrido visual, Ilustración V1 y Esquema técnico.',
      'Vista amplia abre la misma escena en otra pestaña. Para regresar al Mapa del tablero, usa Explorar.',
    ],
  },
  recintos: {
    titulo: 'Recintos y negocios',
    ejemplos: ['Comparar escenario Prudente', 'Consultar ficha del Foro', 'Probar agenda diurna'],
    lineas: [
      'Selecciona un recinto y abre sus unidades; compara Prudente, Base e Impulso sin alterar el borrador guardado (supuestos de trabajo, no sustituyen el Reporte congelado).',
      'Editar supuestos y decisiones guarda en tu borrador privado según permisos; el valor por acción suma los recintos después de deuda.',
      'Consulta la Ficha Técnica Oficial del Foro (2,442 m² · 1,428/952 de pie/butacas, programa en 5 zonas y blindaje) en modo solo lectura.',
      'Usa el simulador de agenda diurna y sus presets de aforo para medir cuánto costo fijo anual cubre la programación de mañana sin tocar Conocimientos.',
    ],
    gifs: [],
  },
  mapa: {
    titulo: 'El mapa',
    ejemplos: ['Girar maqueta 3D', 'Volver a planta', 'Abrir ficha', 'Consultar leyenda semántica'],
    lineas: [
      'En «Explorar», abre «Vista» para elegir planta, 3D, caminar o Street View. Activa «Amalaya» en el mapa para ver los pasajes sin mover la cámara. Usa la flecha junto al interruptor y elige «Ver propuesta desde arriba» para encuadrarlos todos.',
      'En el menú «Amalaya» del tablero elige una calle para compararla. En la calle, «Ver corte» conserva las intervenciones seleccionadas.',
      'En «Capas», «Esencial» despeja el mapa y «Completo» muestra puntos, rutas y direcciones. También puedes elegir cada capa, consultar la leyenda y cambiar los presets.',
      'Abre el buscador global con Ctrl+K (o Cmd+K) para ir directo a espacios, rutas o documentos autorizados, o usa «Buscar» para localizar una calle, un edificio o un recinto.',
      'Las 5 rayitas de cada espacio muestran su avance: idea, negociación, proyecto, obra, operando.',
      '«Mover espacios» (editor en adelante): arrastra rótulos en vista previa y guarda con «Aplicar» (o descarta con «Cancelar»).',
      '«Rutas» → elige una → «Trazar (toca el mapa)» y ve tocando el mapa punto por punto.',
      'Preferencias: activa o apaga «Entrada 3D animada» en «Capas»; la guía inicial no se reinicia sola al volver.',
    ],
    gifs: [['mover-espacio.gif', 'Mover un espacio'], ['trazar-ruta.gif', 'Trazar una ruta']],
  },
  finanzas: {
    titulo: 'Finanzas',
    ejemplos: ['Abrir líneas del espacio', 'Escribir fórmula con =', 'Comparar dos escenarios'],
    lineas: [
      'Las tarjetas nacen cerradas: toca un espacio para ver sus líneas.',
      'El monto acepta un número o una fórmula con =; al escribir te sugiere los factores del espacio.',
      'Bajo cada línea va su supuesto; si falta, se marca con una línea punteada.',
      'Con 2 escenarios o más, «Comparar dos escenarios» los pone lado a lado.',
      '«¿Y si…?» (en el panel dorado) mueve ocupación y precios sin guardar nada.',
    ],
    gifs: [['escribir-formula.gif', 'Escribir una fórmula']],
  },
  reporte: {
    titulo: 'El Reporte',
    ejemplos: ['Abrir vista previa PDF', 'Ver desglose por acción', 'Consultar versión congelada'],
    lineas: [
      'Es el plan de negocios en vivo; el índice de arriba te lleva a cada parte.',
      '«Qué parte de cada acción es cada espacio» reparte el valor por acción entre los espacios.',
      '«Vista previa» enseña cómo sale en papel antes de exportar a PDF.',
      'Admin y máster congelan versiones; el inversionista ve la última congelada.',
    ],
  },
  plan: {
    titulo: 'Plan de acción',
    ejemplos: ['Filtrar tareas vencidas', 'Asignar objetivo pendiente', 'Abrir espacio ligado'],
    lineas: [
      'Metas → objetivos → acciones. Cada acción lleva responsable, fecha y semáforo.',
      'Rojo: vencida · ámbar: vence esta semana · verde: a tiempo.',
      'Toda acción cierra un objetivo: el contador de arriba tiene que quedar en 0.',
      'Una acción se puede ligar a un espacio o a una petición a la ciudad.',
    ],
  },
  predios: {
    titulo: 'Predios y suelo',
    ejemplos: ['Filtrar por cuadra PAC', 'Ajustar calculadora residual', 'Revisar termómetro de renta'],
    lineas: [
      'Uso exclusivo de Administración (admin) y Máster (master): el padrón privado nunca se expone al portal público ni a otros roles.',
      'En la Calculadora Residual ajusta primero los 5 campos clave (y Ajustes financieros avanzados si calibras obra, TIR o deuda) y aplica el tope calculado al predio seleccionado.',
      'El Termómetro anti-especulación alerta si la renta requerida rebasa el tope accesible para talento local al comparar compra directa contra aportación al PAC.',
      'Filtra los predios privados por cuadra (C01–C33), zona PAC, estatus, elegibilidad de Fideicomiso PAC, ruta activa o texto en el buscador.',
    ],
  },
  ayuda: {
    titulo: 'La ayuda',
    ejemplos: ['Consultar guía del módulo', 'Revisar ejemplos rápidos'],
    lineas: ['Aquí está la guía completa. En cada sección, el «?» explica solo esa pantalla.'],
  },
}

const LLAVE_BATO = 'amalaya_bato_off'
const batoApagado = () => { try { return localStorage.getItem(LLAVE_BATO) === 'si' } catch { return false } }

export function Bato({ tamano = 44 }) {
  // Un bato con sombrero y guitarra, en trazo simple de la paleta Amalaya.
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="15" rx="17" ry="4" fill="#C9A45C" />
      <path d="M15 15c1-7 17-7 18 0z" fill="#C9A45C" />
      <circle cx="24" cy="21" r="7" fill="#E8C9A0" />
      <circle cx="21.5" cy="20.5" r="1" fill="#141010" /><circle cx="26.5" cy="20.5" r="1" fill="#141010" />
      <path d="M21 24c2 1.5 4 1.5 6 0" stroke="#141010" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M16 44c0-8 3-13 8-13s8 5 8 13z" fill="#B85C38" />
      <ellipse cx="31" cy="37" rx="5" ry="6" fill="#8F6E2E" /><rect x="33" y="27" width="2" height="9" rx="1" fill="#8F6E2E" transform="rotate(25 34 31)" />
      <circle cx="31" cy="37" r="1.6" fill="#141010" />
    </svg>
  )
}

export default function AyudaPantalla({ seccion }) {
  const { contenido } = usarContenidoPortal()
  const [abierta, setAbierta] = useState(false)
  const refAyuda = usarDialogo(abierta, () => setAbierta(false))
  const [conBato, setConBato] = useState(() => !batoApagado())
  const a = AYUDA_PANTALLA[seccion]
  if (!a) return null
  let lineas = a.lineas
  if (
    seccion === 'mapa' &&
    Array.isArray(contenido?.ayuda_editorial_mapa) &&
    contenido.ayuda_editorial_mapa.length > 0
  ) {
    lineas = contenido.ayuda_editorial_mapa
  } else if (
    seccion === 'ayuda' &&
    typeof contenido?.ayuda_editorial_portal === 'string' &&
    contenido.ayuda_editorial_portal.trim().length > 0
  ) {
    lineas = [contenido.ayuda_editorial_portal.trim(), ...a.lineas.slice(1)]
  }
  return (
    <>
      <button
        className="text-terciario hover:text-arena p-1.5 rounded-full"
        onClick={() => setAbierta(true)}
        aria-label={`Ayuda de ${a.titulo}`}
        title={`¿Cómo funciona ${a.titulo.toLowerCase()}?`}
      >
        <HelpCircle size={16} />Ayuda de esta pantalla
      </button>
      {abierta && createPortal(
        <div className="fixed inset-0 z-[70] bg-noche/70 flex items-end sm:items-center justify-center p-4" onClick={() => setAbierta(false)}>
          <div className="tarjeta bg-elevada w-full max-w-md max-h-[85dvh] overflow-y-auto p-5" ref={refAyuda} role="dialog" aria-modal="true" aria-label={`Ayuda: ${a.titulo}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              {conBato && <Bato />}
              <div className="flex-1">
                <div className="etiqueta-legible text-terciario">Ayuda de esta pantalla</div>
                <h3 className="font-titulo text-xl">{a.titulo}</h3>
              </div>
              <button className="text-arena hover:text-marfil p-1" onClick={() => setAbierta(false)} aria-label="Cerrar ayuda"><X size={18} /></button>
            </div>
            {Array.isArray(a.ejemplos) && a.ejemplos.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Ejemplos breves orientados a tarea">
                {a.ejemplos.map((ej) => (
                  <span key={ej} className="etiqueta-legible px-2.5 py-0.5 rounded-full border border-linea text-marfil bg-noche/60">
                    {ej}
                  </span>
                ))}
              </div>
            )}
            <ul className="mt-3 space-y-1.5">
              {lineas.map((l, i) => (
                <li key={i} className="text-arena text-sm leading-relaxed pl-4 relative">
                  <span className="absolute left-0 top-2 w-1.5 h-1.5 rounded-full bg-oro" />{l}
                </li>
              ))}
            </ul>
            {(a.gifs || []).map(([archivo, titulo]) => (
              <figure key={archivo} className="mt-4">
                <img src={`${BASE}ayuda/${archivo}`} alt={titulo} loading="lazy" className="w-full rounded-lg border border-linea" />
                <figcaption className="text-terciario text-xs mt-1">{titulo}</figcaption>
              </figure>
            ))}
            <p className="text-terciario etiqueta-legible mt-4">
              La entrada 3D animada es opcional desde «Capas»; quitar al Bato se conserva en este navegador.
            </p>
            {conBato && (
              <button className="text-terciario etiqueta-legible underline mt-2" onClick={() => { try { localStorage.setItem(LLAVE_BATO, 'si') } catch { /* nada */ } setConBato(false) }}>
                Quitar al Bato
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
