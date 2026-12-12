// Clasificación territorial estricta de las 33 cuadras y 139 edificios
// respecto al contorno PAC (36.6 ha) y Zona Núcleo (6.45 ha).
// Regla aprobada por Dirección: únicamente lo que cae dentro del PAC
// entra al conteo operativo (116 edificios); lo exterior queda como contexto urbano (23).

import { CONTORNO_PAC, CONTORNO_ZONA_NUCLEO, puntoEnAnillo } from './territorio.js'

export const ETIQUETA_ZONA_PAC = Object.freeze({
  zona_nucleo: 'Zona Núcleo',
  pac: 'PAC Amalaya',
  parcial_pac: 'Parcial en PAC',
  contexto_urbano: 'Contexto urbano (fuera del PAC)',
})

export const ZONAS_PAC_FILTRO = Object.freeze([
  { id: 'en_pac', label: 'Dentro del PAC (Núcleo + PAC + Parcial)' },
  { id: 'zona_nucleo', label: 'Zona Núcleo' },
  { id: 'pac', label: 'PAC (fuera de núcleo)' },
  { id: 'parcial_pac', label: 'Parcial en borde PAC' },
  { id: 'contexto_urbano', label: 'Contexto urbano (fuera del PAC)' },
])

/** Convierte coordenadas locales `[x, z]` de Three.js (`-Z` hacia el norte) a `[lng, lat]`. */
export function localAGeo([x, z], refSuelo) {
  return [
    refSuelo.origin.lon + x / refSuelo.metersPerDegree.x,
    refSuelo.origin.lat - z / refSuelo.metersPerDegree.z,
  ]
}

export function resumirTotalesPac(porCuadra) {
  const lista = Object.values(porCuadra || {})
  let cuadrasEnNucleo = 0
  let cuadrasEnPacPuro = 0
  let cuadrasParciales = 0
  let cuadrasConEdificiosEnPac = 0
  let cuadrasContexto = 0
  let totalEdificios = 0
  let enNucleo = 0
  let enPacFueraNucleo = 0
  let enPac = 0
  let fueraPac = 0

  for (const c of lista) {
    totalEdificios += c.total
    enNucleo += c.nucleo
    enPacFueraNucleo += c.pacSolo
    enPac += c.enPac
    fueraPac += c.fueraPac
    if (c.enPac > 0) cuadrasConEdificiosEnPac += 1
    if (c.estado === 'zona_nucleo') cuadrasEnNucleo += 1
    else if (c.estado === 'pac') cuadrasEnPacPuro += 1
    else if (c.estado === 'parcial_pac') cuadrasParciales += 1
    else cuadrasContexto += 1
  }

  return Object.freeze({
    totalCuadras: lista.length,
    cuadrasEnNucleo,
    cuadrasEnPacPuro,
    cuadrasParciales,
    cuadrasConEdificiosEnPac,
    cuadrasContexto,
    totalEdificios,
    enNucleo,
    enPacFueraNucleo,
    enPac,
    fueraPac,
  })
}

/** Recalcula desde `cuadras.json`, `asignaciones.json` y `ground-reference.json` la regla PAC. */
export function clasificarEdificiosEnPac(cuadrasJson, asignacionesJson, refSuelo) {
  const porIdEdificio = new Map((asignacionesJson?.assignments || []).map((a) => [a.buildingId, a]))
  const porCuadra = {}

  for (const b of cuadrasJson?.blocks || []) {
    let nucleo = 0
    let pacSolo = 0
    const edificiosFuera = []

    for (const bid of b.buildingIds || []) {
      const asig = porIdEdificio.get(bid)
      if (!asig || !Array.isArray(asig.pointLocal)) continue
      const ptGeo = localAGeo(asig.pointLocal, refSuelo)
      if (puntoEnAnillo(ptGeo, CONTORNO_ZONA_NUCLEO.anillo)) nucleo += 1
      else if (puntoEnAnillo(ptGeo, CONTORNO_PAC.anillo)) pacSolo += 1
      else edificiosFuera.push(bid)
    }

    const total = (b.buildingIds || []).length
    const enPac = nucleo + pacSolo
    const fueraPac = edificiosFuera.length
    const estado = enPac === 0
      ? 'contexto_urbano'
      : fueraPac > 0
        ? 'parcial_pac'
        : nucleo === total
          ? 'zona_nucleo'
          : 'pac'

    porCuadra[b.id] = {
      id: b.id,
      displayNumber: b.displayNumber,
      total,
      nucleo,
      pacSolo,
      enPac,
      fueraPac,
      estado,
      edificiosFuera,
    }
  }

  return { porCuadra, totales: resumirTotalesPac(porCuadra) }
}

const freezeRegistro = (o) => Object.freeze(
  Object.fromEntries(
    Object.entries(o).map(([k, v]) => [k, Object.freeze({ ...v, edificiosFuera: Object.freeze([...v.edificiosFuera]) })]),
  ),
)

export const RESUMEN_CUADRAS_PAC = freezeRegistro({
  C01: { id: 'C01', displayNumber: 3, total: 3, nucleo: 0, pacSolo: 3, enPac: 3, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C02: { id: 'C02', displayNumber: 4, total: 4, nucleo: 0, pacSolo: 4, enPac: 4, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C03: { id: 'C03', displayNumber: 7, total: 2, nucleo: 0, pacSolo: 2, enPac: 2, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C04: { id: 'C04', displayNumber: 6, total: 5, nucleo: 0, pacSolo: 5, enPac: 5, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C05: { id: 'C05', displayNumber: 5, total: 7, nucleo: 0, pacSolo: 7, enPac: 7, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C06: { id: 'C06', displayNumber: 24, total: 2, nucleo: 0, pacSolo: 2, enPac: 2, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C07: { id: 'C07', displayNumber: 2, total: 1, nucleo: 0, pacSolo: 1, enPac: 1, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C08: { id: 'C08', displayNumber: 1, total: 5, nucleo: 5, pacSolo: 0, enPac: 5, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C09: { id: 'C09', displayNumber: 28, total: 8, nucleo: 8, pacSolo: 0, enPac: 8, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C10: { id: 'C10', displayNumber: 25, total: 6, nucleo: 3, pacSolo: 3, enPac: 6, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C11: { id: 'C11', displayNumber: 26, total: 1, nucleo: 0, pacSolo: 1, enPac: 1, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C12: { id: 'C12', displayNumber: 23, total: 2, nucleo: 0, pacSolo: 2, enPac: 2, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C13: { id: 'C13', displayNumber: 22, total: 3, nucleo: 0, pacSolo: 3, enPac: 3, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C14: { id: 'C14', displayNumber: 27, total: 5, nucleo: 4, pacSolo: 0, enPac: 4, fueraPac: 1, estado: 'parcial_pac', edificiosFuera: ['D2-20'] },
  C15: { id: 'C15', displayNumber: 30, total: 4, nucleo: 4, pacSolo: 0, enPac: 4, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C16: { id: 'C16', displayNumber: 31, total: 2, nucleo: 2, pacSolo: 0, enPac: 2, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C17: { id: 'C17', displayNumber: 32, total: 1, nucleo: 0, pacSolo: 0, enPac: 0, fueraPac: 1, estado: 'contexto_urbano', edificiosFuera: ['D3-18'] },
  C18: { id: 'C18', displayNumber: 33, total: 21, nucleo: 11, pacSolo: 0, enPac: 11, fueraPac: 10, estado: 'parcial_pac', edificiosFuera: ['C3-06', 'C3-07', 'C3-08', 'C3-09', 'D3-10', 'D3-11', 'D3-12', 'D3-13', 'D3-14', 'D3-15'] },
  C19: { id: 'C19', displayNumber: 29, total: 9, nucleo: 9, pacSolo: 0, enPac: 9, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C20: { id: 'C20', displayNumber: 9, total: 5, nucleo: 5, pacSolo: 0, enPac: 5, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C21: { id: 'C21', displayNumber: 10, total: 3, nucleo: 3, pacSolo: 0, enPac: 3, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C22: { id: 'C22', displayNumber: 11, total: 4, nucleo: 4, pacSolo: 0, enPac: 4, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C23: { id: 'C23', displayNumber: 12, total: 4, nucleo: 4, pacSolo: 0, enPac: 4, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C24: { id: 'C24', displayNumber: 18, total: 7, nucleo: 7, pacSolo: 0, enPac: 7, fueraPac: 0, estado: 'zona_nucleo', edificiosFuera: [] },
  C25: { id: 'C25', displayNumber: 17, total: 2, nucleo: 0, pacSolo: 2, enPac: 2, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C26: { id: 'C26', displayNumber: 16, total: 1, nucleo: 0, pacSolo: 1, enPac: 1, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C27: { id: 'C27', displayNumber: 15, total: 2, nucleo: 0, pacSolo: 2, enPac: 2, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C28: { id: 'C28', displayNumber: 13, total: 1, nucleo: 0, pacSolo: 0, enPac: 0, fueraPac: 1, estado: 'contexto_urbano', edificiosFuera: ['B3-05'] },
  C29: { id: 'C29', displayNumber: 14, total: 2, nucleo: 0, pacSolo: 0, enPac: 0, fueraPac: 2, estado: 'contexto_urbano', edificiosFuera: ['C3-10', 'C3-11'] },
  C30: { id: 'C30', displayNumber: 8, total: 7, nucleo: 5, pacSolo: 0, enPac: 5, fueraPac: 2, estado: 'parcial_pac', edificiosFuera: ['CH-YG-BIB', 'CH-YG-BBVA'] },
  C31: { id: 'C31', displayNumber: 19, total: 6, nucleo: 0, pacSolo: 0, enPac: 0, fueraPac: 6, estado: 'contexto_urbano', edificiosFuera: ['SER-BLEY', 'SER-SANT', 'A2-01', 'A2-02', 'A2-03', 'A2-04'] },
  C32: { id: 'C32', displayNumber: 20, total: 2, nucleo: 0, pacSolo: 2, enPac: 2, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
  C33: { id: 'C33', displayNumber: 21, total: 2, nucleo: 0, pacSolo: 2, enPac: 2, fueraPac: 0, estado: 'pac', edificiosFuera: [] },
})

export const TOTALES_PAC = resumirTotalesPac(RESUMEN_CUADRAS_PAC)

export function obtenerZonaPacDeCuadra(cuadraId) {
  const key = String(cuadraId || '').trim().toUpperCase()
  return RESUMEN_CUADRAS_PAC[key] || null
}

export function edificioDentroDePac(cuadraId, buildingId) {
  const cuadra = obtenerZonaPacDeCuadra(cuadraId)
  const bid = String(buildingId || '').trim()
  if (!cuadra || !bid) return false
  return !cuadra.edificiosFuera.includes(bid)
}
