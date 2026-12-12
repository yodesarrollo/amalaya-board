import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { pinesDeEspacios } from '../src/espacios-mapa.js'
import { pctAGeo, geoAPct, leerGeo, GEO_DEF } from '../src/mapa-geo.js'
import { centroDeZonas, CONTORNO_PAC, CONTORNO_ZONA_NUCLEO, bboxDeAnillo, puntoEnAnillo, clasificarCuadraEnPac } from '../src/territorio.js'
import { clasificarEdificiosEnPac, RESUMEN_CUADRAS_PAC, TOTALES_PAC, obtenerZonaPacDeCuadra, edificioDentroDePac } from '../src/cuadras-pac.js'
const geo=[[-111,30],[-110,30.1],[-109.9,29.1],[-110.9,29]]
const config=[{clave:'mapa_geo',valor:JSON.stringify(geo)}]
const [p]=pinesDeEspacios([{id:'interno-7',nombre:'Espacio <prueba>',pos_x:10,pos_y:20,ancho:20,alto:10}],config)
assert.equal(p.id,'interno-7')
assert.deepEqual(p.coordinates,pctAGeo(geo,20,25))
assert.deepEqual(geoAPct(geo,...p.coordinates),[20,25])
assert.deepEqual(pinesDeEspacios([{id:'E-001',pos_x:99,pos_y:99}],config)[0].coordinates,centroDeZonas(['Z01']))
assert.deepEqual(pinesDeEspacios([{id:'E-001',zona:'Z07'}],config)[0].coordinates,centroDeZonas(['Z07']))
assert.deepEqual(pinesDeEspacios([{id:'E-001',zona:'libre',pos_x:10,pos_y:20,ancho:20,alto:10}],config)[0].coordinates,p.coordinates)
assert.deepEqual(pinesDeEspacios([]),[])
assert.deepEqual(leerGeo([{clave:'mapa_geo',valor:'invalido'}]),GEO_DEF)
for (const c of [CONTORNO_PAC, CONTORNO_ZONA_NUCLEO]) {
  assert(Array.isArray(c.anillo) && c.anillo.length >= 25, `${c.nombre}: al menos 25 vértices`)
  assert.deepEqual(c.anillo[0], c.anillo[c.anillo.length - 1], `${c.nombre}: anillo cerrado`)
  for (const [lng, lat] of c.anillo) {
    assert(Number.isFinite(lng) && lng > -110.97 && lng < -110.94, `${c.nombre}: lng válida ${lng}`)
    assert(Number.isFinite(lat) && lat > 29.065 && lat < 29.09, `${c.nombre}: lat válida ${lat}`)
  }
}
const bPac = bboxDeAnillo(CONTORNO_PAC.anillo), bNuc = bboxDeAnillo(CONTORNO_ZONA_NUCLEO.anillo)
assert(bPac[0][0] <= bNuc[0][0] && bPac[0][1] <= bNuc[0][1] && bPac[1][0] >= bNuc[1][0] && bPac[1][1] >= bNuc[1][1], 'El PAC envuelve completamente a la Zona Núcleo')
const cuadro = ([cx, cy], d = 0.00012) => [[cx - d, cy - d], [cx + d, cy - d], [cx + d, cy + d], [cx - d, cy + d], [cx - d, cy - d]]
assert.equal(puntoEnAnillo([-110.9548, 29.076], CONTORNO_ZONA_NUCLEO.anillo), true, 'Plaza Hidalgo cae dentro de Zona Núcleo')
assert.equal(puntoEnAnillo([-110.9591, 29.0751], CONTORNO_PAC.anillo), true, 'Plaza Zaragoza cae dentro del PAC')
assert.equal(puntoEnAnillo([-110.954, 29.0715], CONTORNO_PAC.anillo), false, 'Punto al sur cae fuera del PAC')
assert.equal(clasificarCuadraEnPac([cuadro([-110.9548, 29.076])]).estado, 'dentro_nucleo')
assert.equal(clasificarCuadraEnPac([cuadro([-110.9591, 29.0751])]).estado, 'dentro_pac')
assert.equal(clasificarCuadraEnPac([cuadro([-110.954, 29.0715])]).estado, 'fuera_pac')

const cuadrasJson = JSON.parse(readFileSync('public/levantamiento/cuadras.json', 'utf8'))
const asignacionesJson = JSON.parse(readFileSync('public/levantamiento/cuadras/asignaciones.json', 'utf8'))
const refSuelo = JSON.parse(readFileSync('public/levantamiento/ground-reference.json', 'utf8'))
const calcPac = clasificarEdificiosEnPac(cuadrasJson, asignacionesJson, refSuelo)
assert.deepEqual(calcPac.porCuadra, RESUMEN_CUADRAS_PAC, 'RESUMEN_CUADRAS_PAC coincide 1:1 con asignaciones reales')
assert.deepEqual(calcPac.totales, TOTALES_PAC, 'TOTALES_PAC coincide con cálculo geométrico')
assert.equal(TOTALES_PAC.totalCuadras, 33)
assert.equal(TOTALES_PAC.enPac, 116)
assert.equal(TOTALES_PAC.enNucleo, 74)
assert.equal(TOTALES_PAC.enPacFueraNucleo, 42)
assert.equal(TOTALES_PAC.fueraPac, 23)
assert.equal(TOTALES_PAC.cuadrasContexto, 4)
assert.equal(TOTALES_PAC.cuadrasParciales, 3)
assert.equal(edificioDentroDePac('C30', 'ISC-58'), true)
assert.equal(edificioDentroDePac('C30', 'CH-YG-BBVA'), false)
assert.equal(edificioDentroDePac('C30', 'CH-YG-BIB'), false)
assert.equal(obtenerZonaPacDeCuadra('C31')?.estado, 'contexto_urbano')

// Pruebas de expansión aditiva PAC (M12 Olas 3–4) en public/expansion-pac/
assert.equal(existsSync('public/levantamiento/expansion'), false, 'public/levantamiento/ debe permanecer libre de carpetas nuevas')
const catFalt = JSON.parse(readFileSync('public/expansion-pac/cuadras-faltantes-pac.json', 'utf8'))
const mzasExp = JSON.parse(readFileSync('public/expansion-pac/manzanas-inegi-pac.geojson', 'utf8'))
assert.equal(mzasExp.features.length, catFalt.totales.totalFaltantes)
assert(catFalt.totales.ola_a > 0 && catFalt.totales.ola_b > 0 && catFalt.totales.ola_c > 0, 'Las 3 olas deben tener manzanas asignadas')
const cveBase = new Set(cuadrasJson.blocks.map((b) => b.cvegeo))
for (const b of catFalt.blocks) {
  assert(!cveBase.has(b.cvegeo), `Manzana faltante ${b.id} no debe duplicar cvegeo base ${b.cvegeo}`)
}
const archivosExp = ['ola-a-mercado.geojson', 'ola-a-norte.geojson', 'ola-b-oriente.geojson', 'ola-c-poniente.geojson']
let totalBytesExp = 0
const nombresExp = []
for (const nombreArchivo of archivosExp) {
  const ruta = `public/expansion-pac/${nombreArchivo}`
  assert(existsSync(ruta), `Falta ${ruta}`)
  totalBytesExp += statSync(ruta).size
  const fc = JSON.parse(readFileSync(ruta, 'utf8'))
  assert(Array.isArray(fc.features) && fc.features.length > 0, `${nombreArchivo} debe tener features`)
  for (const f of fc.features) {
    const p = f.properties || {}
    if (p.nombre) nombresExp.push(String(p.nombre))
    if (f.geometry?.type === 'Polygon') {
      const ring = f.geometry.coordinates?.[0] || []
      assert(ring.length >= 4, `${nombreArchivo}: anillo válido`)
      assert.deepEqual(ring[0], ring[ring.length - 1], `${nombreArchivo}: anillo cerrado`)
      assert(Number.isFinite(p.altura) && p.altura >= 0, `${nombreArchivo}: altura válida en ${p.id}`)
      assert(Number.isFinite(p.base ?? 0) && (p.base ?? 0) >= 0, `${nombreArchivo}: base válida en ${p.id}`)
      const pts = ring.slice(0, -1)
      const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length
      const cy = pts.reduce((a, q) => a + q[1], 0) / pts.length
      assert.equal(puntoEnAnillo([cx, cy], CONTORNO_PAC.anillo), true, `${nombreArchivo}: ${p.id} dentro de CONTORNO_PAC`)
    }
  }
}
assert(totalBytesExp < 800 * 1024, `Peso combinado expansión 3D excede 800 KB: ${totalBytesExp}`)
for (const hito of ['Mercado Municipal', 'Parián', 'Catedral', 'Palacio de Gobierno', 'Palacio Municipal', 'Plaza Zaragoza']) {
  assert(nombresExp.some((n) => n.toLowerCase().includes(hito.toLowerCase())), `Falta hito obligatorio: ${hito}`)
}

console.log('Espacios: IDs preservados, regla PAC (116/139) y expansión 3D Olas A·B·C verificadas.')
