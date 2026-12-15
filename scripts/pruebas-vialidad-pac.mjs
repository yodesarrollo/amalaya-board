// Desde la raíz. Usar también generar-vialidad-pac.py para la comparación
// exhaustiva con ejes OSM, suelo original y plantas de todo el conjunto.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { loadWorld } from './sidewalk-real/load-world.mjs'
import { montarDetalleMapa } from '../public/levantamiento/detalle-mapa-pac.js'
import { emitirVialidad, montarVialidad } from '../public/levantamiento/vialidad-pac.js'

const {world} = await loadWorld({optimized:true})
montarDetalleMapa(world, {sinAlzados:true})
montarVialidad(world)
const mallas = []
world.traverse(o => {
  if (o.name.startsWith('Continuidad vial PAC')) mallas.push(o)
})
assert.equal(mallas.length, 4)
const caras = []
emitirVialidad((a,b,c,k) => caras.push([a,b,c,k]))
const tipos = [0x636665, 0xa9a18b, 0xc7bfaa, 0x97938a]
for (const [k, mesh] of mallas.entries()) {
  const {position:p, normal:n} = mesh.geometry.attributes
  const moviles = caras.filter(t => t[3] === tipos[k])
  assert.equal(p.count, moviles.length * 3)
  assert(mesh.visible && mesh.receiveShadow && mesh.userData.visualFit.approximate)
  if (k !== 3) assert.match(mesh.material.customProgramCacheKey(), /pac-pavimento/)
  for (let i = 0; i < p.count; i++) {
    const [x,h,z] = moviles[Math.floor(i/3)][i%3]
    assert.equal(p.getX(i), Math.fround(x))
    assert.equal(p.getZ(i), Math.fround(z))
    assert.equal(p.getY(i), Math.fround(h === .1 ? .09 : k === 1 ? .045 : .025))
    assert(n.getY(i) === (k === 3 ? 0 : 1))
  }
}

// El ramal de Juárez se cortaba poco antes de No Reelección y Chihuahua
// quedaba sin piso al este de la bocacalle. Muestrear ambas banquetas.
const local = []
emitirVialidad((a,b,c,k) => local.push({a,b,c,k}), [490,-52])
assert(local.length < caras.length/3)
const lado = (a,b,x,z) => (x-a[0])*(b[2]-a[2]) - (z-a[2])*(b[0]-a[0])
function paño(x,z,k) {
  return local.some(t => t.k === k && lado(t.a,t.b,x,z) >= 0 &&
    lado(t.b,t.c,x,z) >= 0 && lado(t.c,t.a,x,z) >= 0)
}
for (const [x,z] of [[378,-31],[434,-53],[509,-51],[619,-47],[620,-65]]) {
  assert(paño(x,z,tipos[0]), 'Falta calzada en ' + [x,z])
}
for (const x of [399,420,455,478,530,560,590,600]) {
  const corte = Array.from({length:161}, (_,i) => -59+i/10)
  const centro = corte.filter(z => paño(x,z,tipos[0]))
  assert(centro.length > 30, 'Falta asfalto en ' + x)
  for (const lado of [-1,1]) {
    const borde = lado < 0 ? centro[0] : centro.at(-1)
    assert(paño(x,borde+lado*.36,tipos[2]), 'Falta banqueta en ' + [x,lado])
  }
}
const bytes = gzipSync(readFileSync('public/levantamiento/vialidad-pac-datos.js')).length
assert(bytes < 24000)
console.log('Vialidad PAC ·', mallas.length, 'mallas,', caras.length, 'triángulos en cada motor,',
  local.length,'en el sector oriental ligero,',bytes,'bytes gzip de datos.')
