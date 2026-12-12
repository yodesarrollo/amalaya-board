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
// digitalizados y calibrados sobre la red vial OSM del Centro Histórico.
// Referencia visual/técnica; no sustituye un deslinde catastral oficial.
export const CONTORNO_PAC = {
  nombre: 'Polígono PAC Amalaya',
  fuente: 'Foro Amalaya · Informe de inversión (Puebla Arquitectos, ago 2026, lám. 3)',
  superficieHa: 32.7,
  perimetroM: 4602,
  anillo: [
    [-110.953709, 29.080185], [-110.953379, 29.080131], [-110.953352, 29.0798], [-110.95322, 29.079801],
    [-110.953178, 29.07899], [-110.95298, 29.078969], [-110.952938, 29.078364], [-110.952226, 29.078416],
    [-110.952159, 29.078246], [-110.952185, 29.078143], [-110.952251, 29.078131], [-110.952224, 29.077902],
    [-110.952554, 29.077842], [-110.952473, 29.077329], [-110.950455, 29.077678], [-110.950414, 29.077245],
    [-110.95015, 29.07719], [-110.950137, 29.077247], [-110.949873, 29.077284], [-110.949888, 29.077786],
    [-110.949624, 29.077823], [-110.94961, 29.07772], [-110.949505, 29.077698], [-110.949492, 29.077847],
    [-110.949426, 29.077859], [-110.949399, 29.077711], [-110.949241, 29.077701], [-110.949228, 29.077884],
    [-110.949122, 29.077896], [-110.949135, 29.07769], [-110.948831, 29.07759], [-110.948738, 29.0775],
    [-110.94858, 29.077478], [-110.948593, 29.077433], [-110.948698, 29.07742], [-110.948605, 29.076987],
    [-110.948695, 29.076324], [-110.94888, 29.076299], [-110.948894, 29.076459], [-110.950359, 29.076492],
    [-110.952933, 29.0764], [-110.952852, 29.075887], [-110.953788, 29.07565], [-110.953708, 29.075194],
    [-110.953891, 29.074838], [-110.953916, 29.074358], [-110.955526, 29.074286], [-110.955484, 29.073213],
    [-110.956038, 29.073174], [-110.956315, 29.073034], [-110.959112, 29.072804], [-110.959329, 29.074526],
    [-110.95983, 29.074545], [-110.959939, 29.075606], [-110.959596, 29.075654], [-110.959464, 29.075758],
    [-110.959491, 29.075941], [-110.959056, 29.075991], [-110.958991, 29.07622], [-110.958872, 29.076358],
    [-110.958872, 29.076426], [-110.958978, 29.076471], [-110.958926, 29.076711], [-110.959098, 29.076778],
    [-110.959059, 29.076893], [-110.958596, 29.076657], [-110.958147, 29.076558], [-110.958015, 29.076731],
    [-110.95762, 29.076803], [-110.957767, 29.077544], [-110.956685, 29.077737], [-110.956699, 29.078056],
    [-110.955129, 29.078173], [-110.955061, 29.077603], [-110.95584, 29.077481], [-110.955665, 29.076352],
    [-110.95519, 29.076391], [-110.954702, 29.076578], [-110.954742, 29.076897], [-110.954347, 29.076981],
    [-110.954387, 29.077289], [-110.954097, 29.077372], [-110.954018, 29.077464], [-110.954045, 29.077715],
    [-110.953887, 29.077739], [-110.953955, 29.078298], [-110.953704, 29.078323], [-110.953704, 29.078426],
    [-110.953757, 29.078448], [-110.953731, 29.078643], [-110.95385, 29.078664], [-110.953878, 29.07903],
    [-110.953944, 29.079052], [-110.953971, 29.079246], [-110.953971, 29.079406], [-110.953892, 29.079418],
    [-110.953921, 29.080171], [-110.953709, 29.080185],
  ],
}

export const CONTORNO_ZONA_NUCLEO = {
  nombre: 'Zona Núcleo Amalaya',
  fuente: 'Foro Amalaya · Informe de inversión (Puebla Arquitectos, ago 2026, lám. 3)',
  superficieHa: 5.85,
  perimetroM: 1124,
  anillo: [
    [-110.953252, 29.077151], [-110.953172, 29.077151], [-110.953132, 29.077049], [-110.952905, 29.075886],
    [-110.953801, 29.075627], [-110.953721, 29.075182], [-110.953891, 29.074838], [-110.953943, 29.074369],
    [-110.955131, 29.074336], [-110.955144, 29.074404], [-110.955434, 29.074413], [-110.955462, 29.074732],
    [-110.95566, 29.074799], [-110.955911, 29.074728], [-110.956109, 29.074738], [-110.956123, 29.075046],
    [-110.955833, 29.075117], [-110.955688, 29.075221], [-110.955729, 29.075666], [-110.955663, 29.07585],
    [-110.955664, 29.076284], [-110.95486, 29.076451], [-110.954649, 29.076578], [-110.95465, 29.076864],
    [-110.954597, 29.07691], [-110.954346, 29.076901], [-110.954307, 29.076981], [-110.953911, 29.077008],
    [-110.953647, 29.077101], [-110.953252, 29.077151],
  ],
}

export function bboxDeAnillo(anillo) {
  const xs = anillo.map((p) => p[0])
  const ys = anillo.map((p) => p[1])
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]]
}
