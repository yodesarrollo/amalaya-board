// Envolventes de las 80 manzanas del corte #194, en metros de la maqueta.
// Centro X al este, Z al sur, ancho y fondo. Incluye las cuadras de borde.
const cuadros = {
  C01: [-120.4, -30.4, 65.8, 105.2],
  C02: [-187.1, -19.9, 59.9, 96.4],
  C03: [-239.5, -6.6, 42.9, 85.4],
  C04: [-226.5, 96.4, 50.8, 104.1],
  C05: [-174.5, 99.5, 54.4, 122.9],
  C06: [-116.1, 86.2, 39.8, 42.5],
  C07: [-118.4, 54, 41.1, 44.2],
  C08: [-52.4, 60, 85.9, 71],
  C09: [-28.6, 125.4, 56.1, 97.4],
  C10: [-95.7, 135.6, 78.1, 90.7],
  C11: [-96.8, 204.3, 62.2, 49.9],
  C12: [-155.1, 186.6, 49.9, 133.4],
  C13: [-210.3, 205.1, 60.6, 108.6],
  C14: [-31, 208.6, 60.1, 64.8],
  C15: [26.1, 211.4, 44.2, 77.4],
  C16: [68, 214.8, 49.8, 88.8],
  C17: [133.8, 248.2, 102.7, 150.6],
  C18: [119.7, 122.4, 114, 190.4],
  C19: [43.5, 111.1, 87.8, 118],
  C20: [31.5, 43, 85.7, 52.6],
  C21: [90.3, -15.9, 52.7, 50.7],
  C22: [139, 26.8, 129.6, 35],
  C23: [149.7, -18.7, 66, 51.3],
  C24: [114.8, -90.3, 128.7, 94.3],
  C25: [93.9, -163.4, 114.4, 85.8],
  C26: [192.7, -178.4, 78.6, 73.3],
  C27: [277.3, -112.8, 203.4, 130.1],
  C28: [238.5, -22.2, 108.8, 51.3],
  C29: [272.4, 34.9, 198.7, 60.7],
  C30: [-11.1, -43.8, 151.6, 130.8],
  C31: [-28.7, -140.9, 141, 98.7],
  C32: [-134.8, -130.1, 70.8, 99],
  C33: [-204.3, -120.3, 63.1, 101.5],
  C34: [103.9, -478, 26.9, 65.5],
  C35: [143.1, -479.7, 48.4, 62.6],
  C36: [158.5, -396.1, 64.4, 92.2],
  C37: [108.1, -393.2, 41.8, 90.2],
  C38: [117.3, -310.2, 38.6, 66.9],
  C39: [165.3, -313.1, 56.7, 67.7],
  C40: [252.3, -251.1, 43.9, 58.1],
  C41: [157.6, -241.9, 138.2, 70.6],
  C42: [-80.3, -220, 62.4, 68],
  C43: [-36.4, -224.6, 17.2, 63],
  C44: [-146.7, -214, 71.5, 68.6],
  C45: [557.5, -187.7, 103.8, 52.9],
  C46: [443, -120.3, 126.3, 137.9],
  C47: [563.3, -110.5, 116.2, 118.7],
  C48: [334.6, -45.7, 80, 9.2],
  C49: [406, -47.5, 49, 7.5],
  C50: [471.2, -47.5, 73.4, 7.5],
  C51: [564.5, -35.8, 96, 25.4],
  C52: [-216.9, -188.7, 50.3, 31.8],
  C53: [-263.7, -114.4, 60.1, 155.3],
  C54: [-415.4, -74.6, 54.7, 59.9],
  C55: [-330.6, -94.3, 106.3, 128.7],
  C56: [-409.9, -28.5, 42.4, 33],
  C57: [-323.7, -1.2, 116.4, 46.6],
  C58: [-431, 11.1, 85.7, 41.3],
  C59: [-352.3, 36.6, 56.5, 26.5],
  C60: [-289.8, 30.3, 56.2, 25.5],
  C61: [-429.3, 44.4, 82.2, 29.6],
  C62: [-499.3, 51.6, 47.2, 26.3],
  C63: [-283.9, 72.8, 63.1, 50.8],
  C64: [-348.4, 76.5, 58.8, 48.3],
  C65: [-443.1, 117.1, 138.4, 115.5],
  C66: [-278.5, 126.8, 63.9, 57.5],
  C67: [-341.6, 132.9, 60, 60.9],
  C68: [-272.6, 182.1, 61.8, 56.6],
  C69: [-335.8, 190.1, 59.4, 56.1],
  C70: [-410.7, 200.9, 86.7, 57.1],
  C71: [-267.3, 237.5, 62.3, 59.2],
  C72: [-330.2, 245.5, 59.5, 57.8],
  C73: [-403.9, 253.1, 83.8, 56.5],
  C74: [-95.2, 261.3, 53.7, 55.4],
  C75: [-140.8, 294.1, 42.2, 77.9],
  C76: [-260.2, 312.4, 65.9, 93],
  C77: [-182.6, 306.4, 91.5, 93.8],
  C78: [-90.2, 310.9, 47.3, 39.8],
  C79: [-395.5, 326.2, 83.5, 89.8],
  C80: [-322.6, 319.1, 63.2, 90.4],
}

export const IDS_CUADRAS = Object.keys(cuadros)

const geo = (x, z) => [-110.9547151 + x / 97200, 29.076115 - z / 110950]

// El eje del módulo de PG va de −27 a +49 en la plantilla de 76 m.
// Incluir los dos extremos de cada tramo, con espacio para las cubiertas.
export function limitesPasajes(calles) {
  const puntos = calles.flatMap(c => c.tramos.flatMap(t => [-27, 49].map(u => {
    const d = u * t.largo / 76
    return [t.centro[0] + d * Math.cos(t.giro), t.centro[1] - d * Math.sin(t.giro)]
  })))
  const xs = puntos.map(p => p[0]), zs = puntos.map(p => p[1])
  return [geo(Math.min(...xs) - 14, Math.max(...zs) + 14), geo(Math.max(...xs) + 14, Math.min(...zs) - 14)]
}

export function enlaceEarth(id) {
  const [x, z, ancho, fondo] = cuadros[id]
  const [lng, lat] = geo(x, z)
  const distancia = Math.ceil(Math.max(ancho, fondo) * 2)
  return `https://earth.google.com/web/@${lat.toFixed(7)},${lng.toFixed(7)},207a,${distancia}d,35y,0h,0t,0r`
}

export function encuadrarCuadra(mapa, id, duracion, conLeyenda) {
  const [x, z, ancho, fondo] = cuadros[id]
  const { clientWidth: w, clientHeight: h } = mapa.getContainer()
  if (!w || !h) return
  const limites = [
    geo(x - ancho / 2, z + fondo / 2),
    geo(x + ancho / 2, z - fondo / 2),
  ]
  // Cámara norte arriba. Reservar espacio para controles y para el borde
  // sur, que se ensancha al pasar de la planta a la perspectiva.
  const lateral = conLeyenda ? 370 : Math.min(60, w * .08)
  const vertical = Math.min(h * .24, 112)
  const camara = mapa.cameraForBounds(limites, {
    bearing: 0, padding: { left: lateral, right: lateral, top: vertical, bottom: vertical },
  })
  if (!camara) return
  // Las franjas de un solo frente al sur de Chihuahua se leen con su calle
  // y la fachada opuesta. Evitar que la perspectiva centre el reverso del predio.
  const frente = ['C48','C49','C50'].includes(id)
  mapa.easeTo({
    center: geo(x, frente ? z - fondo / 2 - 8 : z), zoom: Math.min(frente ? 19.7 : 20.4, camara.zoom - .24),
    pitch: 42, bearing: 0, duration: duracion,
  })
}
