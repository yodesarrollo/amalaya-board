import assert from 'node:assert/strict'
import { pinesDeEspacios } from '../src/espacios-mapa.js'
import { pctAGeo, geoAPct, leerGeo, GEO_DEF } from '../src/mapa-geo.js'
import { centroDeZonas, CONTORNO_PAC, CONTORNO_ZONA_NUCLEO, bboxDeAnillo } from '../src/territorio.js'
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
console.log('Espacios: IDs preservados, anclas y calibración compartidas, zona explícita, modo libre y contornos PAC/Zona Núcleo verificados.')
