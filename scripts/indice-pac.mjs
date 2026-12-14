// Índice de los dos mapas del portal y del plano sin WebGL. Las coordenadas de
// edificios vienen del inventario, no del punto de vista de su fotógrafo.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const json = async path => JSON.parse(await readFile('public/'+path+'.json', 'utf8'))
const [{ unidades, camaras, resumen }, { assignments }, { blocks }] = await Promise.all([
  'recorrido/camaras-pac', 'levantamiento/cuadras/asignaciones', 'levantamiento/cuadras'
].map(json))
const puntos = new Map(assignments.map(a => [a.buildingId, a.pointLocal]))
const porId = new Map(camaras.map(c => [c.id, c]))
const cobertura = c => ({ pano: !!c.pano, modelo: !!c.modelo })
const edificios = unidades.map(({ numero, edificio, cuadra, ordinal, camara }) => {
  assert(blocks.some(b => b.id===cuadra && b.buildingIds.includes(edificio)), edificio)
  const [x,z] = puntos.get(edificio)
  return {
    id: 'U'+numero, numero, edificio, cuadra, ordinal,
    lng: +(-110.9547151+x/97200).toFixed(7), lat: +(29.076115-z/110950).toFixed(7),
    ...cobertura(porId.get(camara))
  }
}).sort((a,b)=>a.numero-b.numero)
const grupo = re => camaras.filter(c => re.test(c.id)).map(c=>({
  id: c.id, lng: c.lng, lat: c.lat, ...cobertura(c)
}))
const sitios = grupo(/^S\d{4}$/), miradas = grupo(/^P\d{3}$/)
const indice = { edificios, sitios, miradas }
assert.equal(edificios.length, resumen.unidades)
assert.equal(new Set(edificios.map(e=>e.cuadra)).size, resumen.cuadras)
assert.equal(new Set(edificios.map(e=>e.edificio)).size, puntos.size)
for (const tipo of ['sitios','miradas']) {
  const recuento = resumen[tipo], grupo = indice[tipo]
  assert.equal(grupo.length, recuento.encuadres)
  assert.equal(grupo.filter(p=>p.pano).length, recuento.ambas + recuento.soloPanorama)
  assert.equal(grupo.filter(p=>p.modelo).length, recuento.ambas + recuento.soloModelo)
}
const todos = Object.values(indice).flat()
assert.equal(new Set(todos.map(v=>v.id)).size, todos.length)
assert(todos.every(v=>v.lng>-111 && v.lng<-110 && v.lat>29 && v.lat<30))
const path = 'public/recorrido/indice-pac.json'
const salida = JSON.stringify(indice)+'\n'
if (process.argv.includes('--escribir')) await writeFile(path, salida)
else assert((await readFile(path,'utf8'))===salida,'Actualizar con node scripts/indice-pac.mjs --escribir')
console.log('Mapa PAC', edificios.length, 'unidades,', sitios.length, 'sitios,', miradas.length, 'miradas.')
