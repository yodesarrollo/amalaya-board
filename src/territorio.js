// La lámina «Zona Núcleo» puesta en su sitio.
// Fuente: paquete Amalaya_Integracion › Amalaya_Territorio (26-sep-2026):
//   · datos/propuesta_hipotesis.geojson → contornos Z01–Z10 en WGS84, registrados
//     sobre OpenStreetMap por las cuatro esquinas de la Plaza Hidalgo;
//   · datos/colocacion_modulos.json → centro (UTM 12N → lng/lat), escala y giro de
//     cada módulo 3D.
// Relación espacio ↔ zona: por las calles de cada predio en «PAC Valores del
// suelo» (Garmendia/Chihuahua/Serdán = foro; Healy en Yáñez y Sufragio Efectivo =
// plaza de usos mixtos; «Estacionamiento Multinivel HEALY 300» de la lámina =
// Estacionamiento 2). Todo es HIPÓTESIS de maqueta: ni predios ni levantamiento.

export const ZONAS = {
  Z01: { nombre: "Foro musical Amalaya", color: '#bd668b', espacio: "E-001", anillo: [[-110.95404, 29.076975], [-110.95347, 29.077027], [-110.953426, 29.076473], [-110.954034, 29.076364], [-110.95404, 29.076975]] },
  Z02: { nombre: "Plaza Hidalgo", color: '#61a86a', espacio: null, anillo: [[-110.954561, 29.07615], [-110.954071, 29.076187], [-110.954055, 29.076023], [-110.955481, 29.075915], [-110.955498, 29.07608], [-110.954561, 29.07615]] },
  Z03: { nombre: "Locales y oficinas", color: '#ef9939', espacio: "E-004", anillo: [[-110.955537, 29.075887], [-110.954949, 29.075924], [-110.954933, 29.075601], [-110.955609, 29.075406], [-110.955537, 29.075887]] },
  Z04: { nombre: "Vivienda y estudios de ensayo", color: '#e8c853', espacio: "E-004", anillo: [[-110.95609, 29.075205], [-110.95535, 29.07542], [-110.955259, 29.075169], [-110.955383, 29.074951], [-110.955755, 29.074896], [-110.955937, 29.075034], [-110.956124, 29.07508], [-110.95609, 29.075205]] },
  Z05: { nombre: "Volumen azul / referencia al museo", color: '#52aebe', espacio: "E-004", anillo: [[-110.955164, 29.075463], [-110.954739, 29.075569], [-110.954751, 29.075298], [-110.955209, 29.075177], [-110.955164, 29.075463]] },
  Z06: { nombre: "Tiendas y talleres creativos", color: '#ee8052', espacio: "E-004", anillo: [[-110.955197, 29.075196], [-110.954784, 29.075303], [-110.954761, 29.074963], [-110.955244, 29.074817], [-110.955197, 29.075196]] },
  Z07: { nombre: "Estacionamiento frontal HEALY", color: '#7687ba', espacio: "E-005", anillo: [[-110.954574, 29.075423], [-110.954062, 29.075534], [-110.954177, 29.075035], [-110.954707, 29.074842], [-110.954574, 29.075423]] },
  Z08: { nombre: "Estacionamiento posterior aparente", color: '#8e93b4', espacio: "E-003", anillo: [[-110.953508, 29.076556], [-110.953055, 29.07664], [-110.95315, 29.076084], [-110.953622, 29.076014], [-110.953508, 29.076556]] },
  Z09: { nombre: "Conjunto amarillo recortado", color: '#cfb951', espacio: null, anillo: [[-110.952948, 29.076946], [-110.952498, 29.076936], [-110.952752, 29.076421], [-110.953057, 29.076379], [-110.952948, 29.076946]] },
  Z10: { nombre: "Volúmenes posteriores / transición", color: '#c88c76', espacio: "E-002", anillo: [[-110.953353, 29.077021], [-110.95316, 29.077098], [-110.953137, 29.076835], [-110.953373, 29.076699], [-110.953353, 29.077021]] },
}

// Módulos GLB (public/activos3d/modulos/NN/modelo.glb). ancla = centro de su caja,
// para que el centro del módulo caiga en el centro de su zona.
export const MODULOS = [
  { modulo: '01', zona: 'Z01', espacio: "E-001", lng: -110.9537518, lat: 29.0766956, escala: 1.5114, giro: 4.934, anclaX: 17.0, anclaZ: -14.55 },
  { modulo: '02', zona: 'Z03', espacio: "E-004", lng: -110.9552798, lat: 29.0756687, escala: 1.9171, giro: 4.934, anclaX: 14.55, anclaZ: -11.55 },
  { modulo: '03', zona: 'Z04', espacio: "E-004", lng: -110.9556941, lat: 29.0751474, escala: 1.931, giro: 4.934, anclaX: 9.45, anclaZ: -7.95 },
  { modulo: '04', zona: 'Z05', espacio: "E-004", lng: -110.9549741, lat: 29.0753732, escala: 1.7318, giro: 4.934, anclaX: 11.5, anclaZ: -5.0 },
  { modulo: '05', zona: 'Z06', espacio: "E-004", lng: -110.955014, lat: 29.0750599, escala: 1.4756, giro: 4.934, anclaX: 14.05, anclaZ: -12.55 },
  { modulo: '06', zona: 'Z07', espacio: "E-005", lng: -110.9543846, lat: 29.0751882, escala: 2.0995, giro: 4.934, anclaX: 14.0, anclaZ: -11.0 },
  { modulo: '07', zona: 'Z08', espacio: "E-003", lng: -110.9533381, lat: 29.0763272, escala: 1.8494, giro: 4.934, anclaX: 14.0, anclaZ: -11.0 },
  { modulo: '08', zona: 'Z09', espacio: null, lng: -110.9527797, lat: 29.0766793, escala: 1.6162, giro: 4.934, anclaX: 15.55, anclaZ: -11.55 },
]

// Zonas de un espacio: la columna opcional «zona» del Sheet (ej. «Z03,Z04») manda;
// si no hay, la relación por id de arriba.
export function zonasDeEspacio(e) {
  if (/^libre$/i.test(String(e?.zona || '').trim())) return [] // fuera de la lámina: se mueve a mano
  const propia = String(e?.zona || '').split(/[,\s]+/).filter((z) => ZONAS[z])
  if (propia.length) return propia
  return Object.keys(ZONAS).filter((z) => ZONAS[z].espacio === String(e?.id))
}

export function centroDeZonas(zonas) {
  const pts = zonas.flatMap((z) => ZONAS[z].anillo.slice(0, -1))
  if (!pts.length) return null
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length]
}

// Filas para CapaModelos3D (un id único por módulo: un espacio puede tener varios).
export function filasModelos(base) {
  return MODULOS.map((m) => ({
    espacio_id: `${m.espacio || 'contexto'}:${m.modulo}`, modulo_id: m.modulo, estado: 'validado', activo: 'si',
    longitud: m.lng, latitud: m.lat, altitud_m: 0, giro_y_deg: m.giro, escala_m_por_unidad: m.escala,
    ancla_local_x: m.anclaX, ancla_local_z: m.anclaZ, url: `${base}activos3d/modulos/${m.modulo}/modelo.glb`,
  }))
}

// Contornos territoriales tomados de «Foro Amalaya · Informe de inversión»
// (Puebla Arquitectos, ago 2026, lámina 3 "Capitalizando el suelo histórico"),
// calibrados mediante homografía proyectiva plana contra la ortofoto Esri y red OSM.
// Referencia visual/técnica; no sustituye un deslinde catastral oficial.
export const CONTORNO_PAC = {
  nombre: 'Polígono PAC Amalaya',
  fuente: 'Foro Amalaya · Informe de inversión (Puebla Arquitectos, ago 2026, lám. 3)',
  superficieHa: 36.6,
  perimetroM: 4934,
  anillo: [
    [-110.953524, 29.080721], [-110.953423, 29.08072], [-110.95338, 29.080653], [-110.953164, 29.080652],
    [-110.953139, 29.080265], [-110.952996, 29.080264], [-110.952965, 29.079329], [-110.952753, 29.079302],
    [-110.952721, 29.078617], [-110.951959, 29.078666], [-110.951948, 29.078512], [-110.951893, 29.078473],
    [-110.951924, 29.078358], [-110.951994, 29.078346], [-110.951972, 29.078091], [-110.952324, 29.078028],
    [-110.952252, 29.077461], [-110.950111, 29.077821], [-110.95009, 29.077345], [-110.949816, 29.077282],
    [-110.9498, 29.077344], [-110.949521, 29.077381], [-110.949508, 29.077933], [-110.949228, 29.077971],
    [-110.94922, 29.077857], [-110.94911, 29.077832], [-110.949088, 29.077996], [-110.949018, 29.078008],
    [-110.948999, 29.077844], [-110.948833, 29.077831], [-110.948808, 29.078033], [-110.948696, 29.078045],
    [-110.948723, 29.077818], [-110.948411, 29.077705], [-110.94832, 29.077604], [-110.948156, 29.077579],
    [-110.948173, 29.077529], [-110.948284, 29.077516], [-110.948217, 29.077044], [-110.948358, 29.076332],
    [-110.94855, 29.076307], [-110.948554, 29.076478], [-110.950071, 29.076528], [-110.952756, 29.076456],
    [-110.952748, 29.076101], [-110.952682, 29.075906], [-110.953658, 29.075664], [-110.95358, 29.075182],
    [-110.953773, 29.074812], [-110.953803, 29.074316], [-110.955454, 29.074254], [-110.9554, 29.073161],
    [-110.955963, 29.073125], [-110.956242, 29.072986], [-110.959082, 29.07277], [-110.959393, 29.07453],
    [-110.959916, 29.074553], [-110.960095, 29.075673], [-110.959736, 29.075722], [-110.959603, 29.075832],
    [-110.959642, 29.076028], [-110.959184, 29.076077], [-110.959127, 29.076323], [-110.959009, 29.076471],
    [-110.959012, 29.076546], [-110.959127, 29.076595], [-110.959084, 29.076857], [-110.95927, 29.076932],
    [-110.959235, 29.077057], [-110.959034, 29.076982], [-110.958988, 29.076906], [-110.958847, 29.076894],
    [-110.95873, 29.076794], [-110.958248, 29.076682], [-110.958116, 29.076868], [-110.957698, 29.076943],
    [-110.957882, 29.077761], [-110.956729, 29.077962], [-110.956752, 29.07832], [-110.955067, 29.078431],
    [-110.954992, 29.077793], [-110.95509, 29.077743], [-110.955217, 29.077768], [-110.95582, 29.077668],
    [-110.95562, 29.076433], [-110.955121, 29.076469], [-110.954609, 29.076667], [-110.954652, 29.077014],
    [-110.954234, 29.077101], [-110.954234, 29.077251], [-110.954289, 29.077276], [-110.954303, 29.077376],
    [-110.954275, 29.077439], [-110.953968, 29.077526], [-110.953883, 29.077627], [-110.95391, 29.077905],
    [-110.953742, 29.07793], [-110.953809, 29.078556], [-110.95354, 29.078581], [-110.953539, 29.078696],
    [-110.953596, 29.078722], [-110.953553, 29.078735], [-110.953566, 29.078942], [-110.953693, 29.078968],
    [-110.953719, 29.079384], [-110.95379, 29.079411], [-110.953818, 29.079634], [-110.953817, 29.079818],
    [-110.953731, 29.079831], [-110.953785, 29.080428], [-110.953727, 29.080454], [-110.953755, 29.080709],
    [-110.953524, 29.080721],
  ],
}

export const CONTORNO_ZONA_NUCLEO = {
  nombre: 'Zona Núcleo Amalaya',
  fuente: 'Foro Amalaya · Informe de inversión (Puebla Arquitectos, ago 2026, lám. 3)',
  superficieHa: 6.45,
  perimetroM: 1186,
  anillo: [
    [-110.953076, 29.077274], [-110.952993, 29.077274], [-110.952953, 29.077162], [-110.952737, 29.075906],
    [-110.953452, 29.075736], [-110.953672, 29.075639], [-110.953593, 29.07517], [-110.953773, 29.074812],
    [-110.953829, 29.074328], [-110.955048, 29.074302], [-110.955062, 29.074372], [-110.955361, 29.074384],
    [-110.955392, 29.074715], [-110.955597, 29.074786], [-110.955855, 29.074714], [-110.95606, 29.074726],
    [-110.95608, 29.075048], [-110.95578, 29.07512], [-110.955631, 29.075228], [-110.955679, 29.075699],
    [-110.955613, 29.075894], [-110.955619, 29.076359], [-110.954775, 29.076531], [-110.954761, 29.07658],
    [-110.954553, 29.076666], [-110.954554, 29.076977], [-110.954498, 29.077026], [-110.954234, 29.077014],
    [-110.954192, 29.077101], [-110.953774, 29.077125], [-110.95376, 29.077163], [-110.953565, 29.077162],
    [-110.953495, 29.077225], [-110.953076, 29.077274],
  ],
}

export function bboxDeAnillo(anillo) {
  const xs = anillo.map((p) => p[0])
  const ys = anillo.map((p) => p[1])
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]]
}

/** Comprueba si `[lng, lat]` cae dentro de un anillo cerrado 2D. */
export function puntoEnAnillo([x, y], anillo) {
  let dentro = false
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i]
    const [xj, yj] = anillo[j]
    if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) {
      dentro = !dentro
    }
  }
  return dentro
}

/** Clasifica una cuadra (anillos `[lng, lat]`) respecto a Zona Núcleo y PAC completo. */
export function clasificarCuadraEnPac(anillosGeo, contornoPac = CONTORNO_PAC.anillo, contornoNucleo = CONTORNO_ZONA_NUCLEO.anillo) {
  const pts = (anillosGeo || []).flat()
  if (!pts.length) return { estado: 'fuera_pac', pctNucleo: 0, pctPac: 0 }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x
    if (y < minY) minY = y; if (y > maxY) maxY = y
  }
  const muestras = []
  const pasos = 12
  for (let i = 0; i < pasos; i++) {
    const x = minX + ((i + 0.5) / pasos) * (maxX - minX)
    for (let j = 0; j < pasos; j++) {
      const y = minY + ((j + 0.5) / pasos) * (maxY - minY)
      if (anillosGeo.some((anillo) => puntoEnAnillo([x, y], anillo))) muestras.push([x, y])
    }
  }
  if (!muestras.length) {
    muestras.push([pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length])
  }
  const enNucleo = muestras.filter((p) => puntoEnAnillo(p, contornoNucleo)).length
  const enPac = muestras.filter((p) => puntoEnAnillo(p, contornoPac)).length
  const pctNucleo = Number(((100 * enNucleo) / muestras.length).toFixed(1))
  const pctPac = Number(((100 * enPac) / muestras.length).toFixed(1))
  const estado = pctNucleo >= 80 ? 'dentro_nucleo'
    : pctNucleo >= 15 ? 'parcial_nucleo'
      : pctPac >= 80 ? 'dentro_pac'
        : pctPac >= 15 ? 'parcial_pac'
          : 'fuera_pac'
  return { estado, pctNucleo, pctPac }
}
