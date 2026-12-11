// ============================================================================
// portal-contenido-default.js — Contrato estático y validación fail-closed
// del contenido editorial del portal principal (portal-contenido-v1).
//
// Reglas críticas:
// - JS ESM puro: cero dependencias React ni del proveedor privado de negocio.
// - Sincronizado 1:1 con docs/ESQUEMA-PORTAL-CONTENIDO-V1.json (36 campos).
// - Cero HTML/JS interpretable y lista blanca estricta de URLs/imágenes.
// ============================================================================

export const MAX_PORTAL_PAYLOAD_BYTES = 16384

export const PATRON_URL_PERMITIDA =
  '^(/amalaya-board/|\\./|https://yodesarrollo\\.github\\.io/amalaya-board/)[^\\s<>"\'\\\\]*$'

export const PATRON_IMAGEN_PERMITIDA =
  '^(/amalaya-board/|\\./|https://yodesarrollo\\.github\\.io/amalaya-board/)[a-zA-Z0-9_./-]+\\.(webp|jpg|jpeg|png)$'

const RE_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
const RE_URL_PERMITIDA = new RegExp(PATRON_URL_PERMITIDA)
const RE_IMAGEN_PERMITIDA = new RegExp(PATRON_IMAGEN_PERMITIDA)
const LLAVES_PROTOTIPO = new Set(['__proto__', 'constructor', 'prototype'])

export const ESQUEMA_PORTAL_V1 = {
  cabecera_subtitulo_titulo: {
    tipo: 'texto_plano',
    maxLength: 60,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Tablero del proyecto',
  },
  cabecera_subtitulo_ubicacion: {
    tipo: 'texto_plano',
    maxLength: 60,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Hermosillo · Sonora',
  },
  cabecera_boton_recorrido: {
    tipo: 'texto_plano',
    maxLength: 32,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Recorrido 3D',
  },
  cabecera_boton_acceso: {
    tipo: 'texto_plano',
    maxLength: 32,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Mi espacio',
  },
  acceso_eyebrow: {
    tipo: 'texto_plano',
    maxLength: 40,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Acceso personal',
  },
  acceso_titulo: {
    tipo: 'texto_plano',
    maxLength: 60,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Tu espacio de trabajo.',
  },
  acceso_intro: {
    tipo: 'texto_plano',
    maxLength: 180,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'Retoma el proyecto con tus herramientas, tus permisos y la información de tu equipo.',
  },
  acceso_aviso_privacidad: {
    tipo: 'texto_plano',
    maxLength: 200,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'La información de trabajo conserva sus permisos. Tu liga y tu código son personales; no los compartas.',
  },
  aviso_demo: {
    tipo: 'texto_plano',
    maxLength: 240,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'Demostración: los datos de negocio son ficticios y no se guardan cambios. El Observatorio y el seguimiento conservan sus fuentes públicas.',
  },
  sistema_cabecera_eyebrow: {
    tipo: 'texto_plano',
    maxLength: 60,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'El tablero, visto desde la raíz',
  },
  sistema_cabecera_titulo: {
    tipo: 'texto_plano',
    maxLength: 80,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Así se conecta Amalaya.',
  },
  sistema_cabecera_descripcion: {
    tipo: 'texto_plano',
    maxLength: 220,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'Diez áreas, una misma visión. Selecciona una para entender su función, sus dependencias y el trabajo que sigue.',
  },
  sistema_fecha_revision: {
    tipo: 'texto_plano',
    maxLength: 40,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: '11 diciembre 2026',
  },
  sistema_nota_alcance: {
    tipo: 'texto_plano',
    maxLength: 420,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'El color evalúa la herramienta, no la aprobación del proyecto. Verde: base funcional. Naranja: trabajo por completar. Rojo: conexión pendiente. La información de cada área se evalúa por separado; no se han auditado aquí los datos privados ni se asigna un porcentaje global.',
  },
  recorrido_kicker: {
    tipo: 'texto_plano',
    maxLength: 80,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'HERMOSILLO, SONORA · DISTRITO CULTURAL Y MUSICAL',
  },
  recorrido_titulo: {
    tipo: 'texto_plano',
    maxLength: 80,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Aquí empieza Amalaya.',
  },
  recorrido_subtitulo: {
    tipo: 'texto_plano',
    maxLength: 200,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'La memoria del centro. El pulso de lo que viene. Recorre sus calles y descubre el proyecto desde el mismo lugar.',
  },
  recorrido_nota_alcance: {
    tipo: 'texto_plano',
    maxLength: 280,
    obligatorio: true,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'Hoy puedes explorar el levantamiento y un ensayo de sombra en Plaza Hidalgo. Las fachadas son provisionales y la transformación completa se incorporará con el proyecto aprobado.',
  },
  inicio_bienvenida_eyebrow: {
    tipo: 'texto_plano',
    maxLength: 60,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Amalaya · Tierra Sonora',
  },
  inicio_ubicacion_publica: {
    tipo: 'texto_plano',
    maxLength: 60,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Centro de Hermosillo',
  },
  inicio_hero_kicker: {
    tipo: 'texto_plano',
    maxLength: 60,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Tu punto de partida',
  },
  inicio_hero_titulo: {
    tipo: 'texto_plano',
    maxLength: 80,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Un distrito. Todo conectado.',
  },
  inicio_hero_descripcion: {
    tipo: 'texto_plano',
    maxLength: 240,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'Explora el territorio, da forma al proyecto y sigue la conversación. Cada herramienta tiene un lugar; cada decisión, su contexto.',
  },
  inicio_hero_cta_primario: {
    tipo: 'texto_plano',
    maxLength: 40,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Explorar territorio',
  },
  inicio_hero_cta_secundario: {
    tipo: 'texto_plano',
    maxLength: 40,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Entender el tablero',
  },
  inicio_hero_tarjeta_etiqueta: {
    tipo: 'texto_plano',
    maxLength: 40,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: '01 / Territorio',
  },
  inicio_hero_tarjeta_imagen_url: {
    tipo: 'imagen_url_permitida',
    maxLength: 160,
    obligatorio: false,
    patronUrlSiAplica: PATRON_IMAGEN_PERMITIDA,
    valorPorDefecto: '/amalaya-board/lamina-zona-nucleo.jpg',
  },
  inicio_hero_tarjeta_imagen_alt: {
    tipo: 'texto_plano',
    maxLength: 120,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Lámina conceptual de la zona núcleo de Amalaya',
  },
  inicio_hero_tarjeta_titulo: {
    tipo: 'texto_plano',
    maxLength: 80,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Centro histórico, Hermosillo',
  },
  inicio_hero_tarjeta_descargo: {
    tipo: 'texto_plano',
    maxLength: 120,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Visión conceptual · no representa obra ejecutada',
  },
  inicio_acceso_nota: {
    tipo: 'texto_plano',
    maxLength: 240,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'Las áreas de trabajo conservan el acceso personal. Puedes explorar el territorio, el Observatorio y el mapa del sistema sin entrar.',
  },
  inicio_pie_texto: {
    tipo: 'texto_plano',
    maxLength: 100,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: 'Amalaya · Territorio, cultura y comunidad.',
  },
  tarjetas_destacadas: {
    tipo: 'lista_tarjetas_destacadas',
    maxItems: 4,
    maxLength: 1600,
    obligatorio: true,
    patronUrlSiAplica: PATRON_URL_PERMITIDA,
    subcampos: {
      id: { tipo: 'texto_plano', maxLength: 24, obligatorio: true },
      eyebrow: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
      titulo: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
      descripcion: { tipo: 'texto_plano', maxLength: 180, obligatorio: true },
      url: {
        tipo: 'url_permitida',
        maxLength: 160,
        obligatorio: true,
        patronUrlSiAplica: PATRON_URL_PERMITIDA,
      },
    },
    valorPorDefecto: [
      {
        id: 'observatorio',
        eyebrow: 'La conversación pública',
        titulo: 'Observatorio',
        descripcion: 'Portadas, publicaciones y relaciones con evidencia.',
        url: '/amalaya-board/?seccion=observatorio',
      },
      {
        id: 'sistema',
        eyebrow: 'La vista completa',
        titulo: 'Mapa del sistema',
        descripcion: 'Qué existe, cómo se conecta y cuál es el siguiente paso.',
        url: '/amalaya-board/?seccion=sistema',
      },
    ],
  },
  enlaces_destacados: {
    tipo: 'lista_enlaces_destacados',
    maxItems: 6,
    maxLength: 1200,
    obligatorio: true,
    patronUrlSiAplica: PATRON_URL_PERMITIDA,
    subcampos: {
      id: { tipo: 'texto_plano', maxLength: 32, obligatorio: true },
      etiqueta: { tipo: 'texto_plano', maxLength: 60, obligatorio: true },
      url: {
        tipo: 'url_permitida',
        maxLength: 160,
        obligatorio: true,
        patronUrlSiAplica: PATRON_URL_PERMITIDA,
      },
    },
    valorPorDefecto: [
      {
        id: 'recorrido-ligero',
        etiqueta: 'Abrir recorrido 3D →',
        url: '/amalaya-board/explorar.html?ligero=1&integrado=1',
      },
      {
        id: 'corte-capas',
        etiqueta: 'Abrir el corte por capas →',
        url: '/amalaya-board/capas/index.html',
      },
      {
        id: 'seguimiento-cuadras',
        etiqueta: 'Revisar cuadras',
        url: './seguimiento-3d.html',
      },
    ],
  },
  ayuda_editorial_mapa: {
    tipo: 'lista_textos_planos',
    maxItems: 8,
    maxLength: 1400,
    itemMaxLength: 180,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto: [
      'Entra en 2D y se levanta en 3D; toca en cualquier parte para saltar la entrada.',
      'Las 5 rayitas de cada espacio son su avance: idea, negociación, proyecto, obra, operando.',
      '«Espacios» abre la lista con buscador; toca uno para volar hacia él y abrir su ficha.',
      '«Mover espacios» (editor en adelante): arrastra un rótulo a su lugar y se guarda al soltar.',
      '«Rutas» → elige una → «Trazar (toca el mapa)» y ve tocando el mapa punto por punto.',
    ],
  },
  ayuda_editorial_portal: {
    tipo: 'texto_plano',
    maxLength: 200,
    obligatorio: false,
    patronUrlSiAplica: null,
    valorPorDefecto:
      'Aquí está la guía completa. En cada sección, el «?» explica solo esa pantalla.',
  },
}

export const GRUPOS_EDITOR_PORTAL = [
  {
    id: 'cabecera',
    titulo: 'Cabecera y acceso',
    descripcion:
      'Textos de la barra superior pública, la ventana de acceso personal y el aviso de demostración.',
    campos: [
      'cabecera_subtitulo_titulo',
      'cabecera_subtitulo_ubicacion',
      'cabecera_boton_recorrido',
      'cabecera_boton_acceso',
      'acceso_eyebrow',
      'acceso_titulo',
      'acceso_intro',
      'acceso_aviso_privacidad',
      'aviso_demo',
    ],
  },
  {
    id: 'sistema',
    titulo: 'Mapa del sistema',
    descripcion:
      'Cabecera, fecha de revisión funcional y nota metodológica de colores.',
    campos: [
      'sistema_cabecera_eyebrow',
      'sistema_cabecera_titulo',
      'sistema_cabecera_descripcion',
      'sistema_fecha_revision',
      'sistema_nota_alcance',
    ],
  },
  {
    id: 'recorrido',
    titulo: 'Recorrido 3D público',
    descripcion:
      'Encabezado y descargo de alcance mostrados en la vista pública del recorrido.',
    campos: [
      'recorrido_kicker',
      'recorrido_titulo',
      'recorrido_subtitulo',
      'recorrido_nota_alcance',
    ],
  },
  {
    id: 'colecciones',
    titulo: 'Tarjetas y enlaces destacados',
    descripcion:
      'Colecciones acotadas con rutas internas o del sitio oficial de Amalaya.',
    campos: ['tarjetas_destacadas', 'enlaces_destacados'],
  },
  {
    id: 'ayuda',
    titulo: 'Ayuda pública',
    descripcion:
      'Líneas editoriales en la ayuda rápida del mapa y de la sección de guía.',
    campos: ['ayuda_editorial_mapa', 'ayuda_editorial_portal'],
  },
  {
    id: 'reserva',
    titulo: 'Portada en reserva (PortalInicio)',
    descripcion:
      'Decisión PM10-01 (Opción A): el portal entra directo al mapa territorial. Estos 14 campos permanecen en reserva sin montarse en la portada pública.',
    enReserva: true,
    campos: [
      'inicio_bienvenida_eyebrow',
      'inicio_ubicacion_publica',
      'inicio_hero_kicker',
      'inicio_hero_titulo',
      'inicio_hero_descripcion',
      'inicio_hero_cta_primario',
      'inicio_hero_cta_secundario',
      'inicio_hero_tarjeta_etiqueta',
      'inicio_hero_tarjeta_imagen_url',
      'inicio_hero_tarjeta_imagen_alt',
      'inicio_hero_tarjeta_titulo',
      'inicio_hero_tarjeta_descargo',
      'inicio_acceso_nota',
      'inicio_pie_texto',
    ],
  },
]

function clonarValor(valor) {
  if (Array.isArray(valor)) return valor.map(clonarValor)
  if (valor && typeof valor === 'object') {
    const copia = {}
    for (const [k, v] of Object.entries(valor)) copia[k] = clonarValor(v)
    return copia
  }
  return valor
}

export const PORTAL_CONTENIDO_DEFAULT = Object.freeze(
  Object.fromEntries(
    Object.entries(ESQUEMA_PORTAL_V1).map(([clave, def]) => [
      clave,
      clonarValor(def.valorPorDefecto),
    ]),
  ),
)

function esObjetoPlano(valor) {
  return (
    valor !== null &&
    typeof valor === 'object' &&
    !Array.isArray(valor) &&
    Object.prototype.toString.call(valor) === '[object Object]'
  )
}

function bytesUtf8(texto) {
  return new TextEncoder().encode(texto).length
}

function validarUrlPermitida(url, esImagen) {
  if (url.includes('..') || /%2e%2e|%2e\.|\.%2e/i.test(url)) {
    return 'No se permiten saltos de ruta ("..") en las URLs.'
  }
  if (/^(javascript:|data:|vbscript:|file:|\/\/|http:\/\/)/i.test(url)) {
    return 'Esquema de URL prohibido.'
  }
  const patron = esImagen ? RE_IMAGEN_PERMITIDA : RE_URL_PERMITIDA
  if (!patron.test(url)) {
    return esImagen
      ? 'La imagen debe usar /amalaya-board/, ./ o https://yodesarrollo.github.io/amalaya-board/ y terminar en .webp, .jpg, .jpeg o .png.'
      : 'La URL debe usar /amalaya-board/, ./ o https://yodesarrollo.github.io/amalaya-board/ sin espacios ni comillas.'
  }
  return null
}

/**
 * Devuelve una copia canónica ordenada con las 36 llaves oficiales del esquema
 * y cadenas recortadas con trim(). Completa llaves ausentes desde los defaults.
 */
export function canonizarContenidoPortal(raw) {
  if (!esObjetoPlano(raw)) return clonarValor(PORTAL_CONTENIDO_DEFAULT)

  const salida = {}
  for (const [campo, def] of Object.entries(ESQUEMA_PORTAL_V1)) {
    const presente =
      Object.prototype.hasOwnProperty.call(raw, campo) && raw[campo] !== undefined

    if (!presente) {
      salida[campo] = clonarValor(PORTAL_CONTENIDO_DEFAULT[campo])
      continue
    }

    const val = raw[campo]
    if (def.tipo === 'texto_plano' || def.tipo === 'imagen_url_permitida') {
      salida[campo] = typeof val === 'string' ? val.trim() : val
      continue
    }

    if (def.tipo === 'lista_textos_planos') {
      salida[campo] = Array.isArray(val)
        ? val.map((item) => (typeof item === 'string' ? item.trim() : item))
        : val
      continue
    }

    if (
      def.tipo === 'lista_tarjetas_destacadas' ||
      def.tipo === 'lista_enlaces_destacados'
    ) {
      if (!Array.isArray(val)) {
        salida[campo] = val
        continue
      }
      salida[campo] = val.map((item) => {
        if (!esObjetoPlano(item)) return item
        const itemCanon = {}
        for (const subclave of Object.keys(def.subcampos)) {
          const subVal = Object.prototype.hasOwnProperty.call(item, subclave)
            ? item[subclave]
            : undefined
          itemCanon[subclave] = typeof subVal === 'string' ? subVal.trim() : subVal
        }
        return itemCanon
      })
      continue
    }

    salida[campo] = clonarValor(val)
  }

  return salida
}

/**
 * Validación fail-closed equivalente al contrato del servidor (Code.gs).
 * Rechaza llaves fuera del esquema, caracteres de control, URLs fuera de
 * lista blanca, saltos '..' y payloads mayores a 16384 bytes UTF-8.
 */
export function validarContenidoPortal(raw) {
  const errores = []
  if (!esObjetoPlano(raw)) {
    return {
      ok: false,
      contenido: null,
      errores: ['El contenido debe ser un objeto JSON válido.'],
    }
  }

  for (const llave of Object.getOwnPropertyNames(raw)) {
    if (
      LLAVES_PROTOTIPO.has(llave) ||
      !Object.prototype.hasOwnProperty.call(ESQUEMA_PORTAL_V1, llave)
    ) {
      errores.push(`Campo no permitido en el esquema: "${llave}".`)
    }
  }

  const canonico = {}

  for (const [campo, def] of Object.entries(ESQUEMA_PORTAL_V1)) {
    const presente =
      Object.prototype.hasOwnProperty.call(raw, campo) && raw[campo] !== undefined

    if (!presente) {
      if (def.obligatorio) {
        errores.push(`Falta el campo obligatorio "${campo}".`)
      } else {
        canonico[campo] = clonarValor(PORTAL_CONTENIDO_DEFAULT[campo])
      }
      continue
    }

    const val = raw[campo]

    if (def.tipo === 'texto_plano' || def.tipo === 'imagen_url_permitida') {
      if (typeof val !== 'string') {
        errores.push(`El campo "${campo}" debe ser texto plano.`)
        continue
      }
      if (RE_CONTROL_CHARS.test(val)) {
        errores.push(
          `El campo "${campo}" contiene caracteres de control no permitidos.`,
        )
        continue
      }
      const limpio = val.trim()
      if (def.obligatorio && limpio.length < 1) {
        errores.push(`El campo "${campo}" es obligatorio.`)
        continue
      }
      if (limpio.length > def.maxLength) {
        errores.push(
          `El campo "${campo}" excede el máximo de ${def.maxLength} caracteres (${limpio.length}).`,
        )
        continue
      }
      if (def.tipo === 'imagen_url_permitida' && limpio.length > 0) {
        const errUrl = validarUrlPermitida(limpio, true)
        if (errUrl) {
          errores.push(`En "${campo}": ${errUrl}`)
          continue
        }
      }
      canonico[campo] = limpio
      continue
    }

    if (def.tipo === 'lista_textos_planos') {
      if (!Array.isArray(val)) {
        errores.push(`El campo "${campo}" debe ser una lista de líneas de texto.`)
        continue
      }
      if (val.length > def.maxItems) {
        errores.push(
          `El campo "${campo}" admite máximo ${def.maxItems} líneas (${val.length}).`,
        )
        continue
      }
      const lista = []
      let itemInvalido = false
      for (let i = 0; i < val.length; i++) {
        const linea = val[i]
        if (typeof linea !== 'string') {
          errores.push(`La línea ${i + 1} de "${campo}" debe ser texto plano.`)
          itemInvalido = true
          continue
        }
        if (RE_CONTROL_CHARS.test(linea)) {
          errores.push(
            `La línea ${i + 1} de "${campo}" contiene caracteres de control no permitidos.`,
          )
          itemInvalido = true
          continue
        }
        const limpia = linea.trim()
        if (limpia.length < 1) {
          errores.push(`La línea ${i + 1} de "${campo}" no puede estar vacía.`)
          itemInvalido = true
          continue
        }
        if (limpia.length > def.itemMaxLength) {
          errores.push(
            `La línea ${i + 1} de "${campo}" supera ${def.itemMaxLength} caracteres (${limpia.length}).`,
          )
          itemInvalido = true
          continue
        }
        lista.push(limpia)
      }
      if (!itemInvalido) {
        const serializado = JSON.stringify(lista)
        if (serializado.length > def.maxLength) {
          errores.push(
            `El campo "${campo}" supera el límite serializado de ${def.maxLength} caracteres.`,
          )
          continue
        }
        canonico[campo] = lista
      }
      continue
    }

    if (
      def.tipo === 'lista_tarjetas_destacadas' ||
      def.tipo === 'lista_enlaces_destacados'
    ) {
      if (!Array.isArray(val)) {
        errores.push(`El campo "${campo}" debe ser una lista.`)
        continue
      }
      if (def.obligatorio && val.length < 1) {
        errores.push(
          `El campo obligatorio "${campo}" debe tener al menos un elemento.`,
        )
        continue
      }
      if (val.length > def.maxItems) {
        errores.push(
          `El campo "${campo}" admite máximo ${def.maxItems} elementos (${val.length}).`,
        )
        continue
      }
      const lista = []
      let errorItem = false
      for (let i = 0; i < val.length; i++) {
        const item = val[i]
        if (!esObjetoPlano(item)) {
          errores.push(`El elemento ${i + 1} de "${campo}" debe ser un objeto.`)
          errorItem = true
          continue
        }
        for (const llaveItem of Object.getOwnPropertyNames(item)) {
          if (
            LLAVES_PROTOTIPO.has(llaveItem) ||
            !Object.prototype.hasOwnProperty.call(def.subcampos, llaveItem)
          ) {
            errores.push(
              `El elemento ${i + 1} de "${campo}" contiene un subcampo no permitido: "${llaveItem}".`,
            )
            errorItem = true
          }
        }
        const itemCanon = {}
        for (const [subcampo, subdef] of Object.entries(def.subcampos)) {
          const subPresente =
            Object.prototype.hasOwnProperty.call(item, subcampo) &&
            item[subcampo] !== undefined
          if (!subPresente) {
            if (subdef.obligatorio) {
              errores.push(
                `Falta "${subcampo}" en el elemento ${i + 1} de "${campo}".`,
              )
              errorItem = true
            }
            continue
          }
          const subVal = item[subcampo]
          if (typeof subVal !== 'string') {
            errores.push(
              `El subcampo "${subcampo}" en el elemento ${i + 1} de "${campo}" debe ser texto.`,
            )
            errorItem = true
            continue
          }
          if (RE_CONTROL_CHARS.test(subVal)) {
            errores.push(
              `El subcampo "${subcampo}" en el elemento ${i + 1} de "${campo}" contiene caracteres de control prohibidos.`,
            )
            errorItem = true
            continue
          }
          const subLimpio = subVal.trim()
          if (subdef.obligatorio && subLimpio.length < 1) {
            errores.push(
              `El subcampo "${subcampo}" en el elemento ${i + 1} de "${campo}" es obligatorio.`,
            )
            errorItem = true
            continue
          }
          if (subLimpio.length > subdef.maxLength) {
            errores.push(
              `El subcampo "${subcampo}" en el elemento ${i + 1} de "${campo}" supera ${subdef.maxLength} caracteres (${subLimpio.length}).`,
            )
            errorItem = true
            continue
          }
          if (subdef.tipo === 'url_permitida') {
            const errUrl = validarUrlPermitida(subLimpio, false)
            if (errUrl) {
              errores.push(
                `En "${campo}[${i}].${subcampo}": ${errUrl}`,
              )
              errorItem = true
              continue
            }
          }
          itemCanon[subcampo] = subLimpio
        }
        lista.push(itemCanon)
      }
      if (!errorItem) {
        const serializado = JSON.stringify(lista)
        if (serializado.length > def.maxLength) {
          errores.push(
            `El campo "${campo}" supera el límite serializado de ${def.maxLength} caracteres.`,
          )
          continue
        }
        canonico[campo] = lista
      }
    }
  }

  if (errores.length === 0) {
    const bytes = bytesUtf8(JSON.stringify(canonico))
    if (bytes > MAX_PORTAL_PAYLOAD_BYTES) {
      errores.push(
        `El contenido completo supera ${MAX_PORTAL_PAYLOAD_BYTES} bytes UTF-8 (${bytes} bytes).`,
      )
    }
  }

  return {
    ok: errores.length === 0,
    contenido: errores.length === 0 ? canonico : null,
    errores,
  }
}
