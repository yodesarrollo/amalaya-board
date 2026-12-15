import { montarVialidad } from './vialidad-pac.js'
import {montarAlzados} from './entorno-webgl.js'
// La vista aérea y la caminata usan el mismo mundo optimizado. Reproducir
// las correcciones de calle antes de que MapLibre cree la capa de propuesta.
import { montarArquitectura } from './arquitectura-pac.js'
import { cerrarBanquetasWebGL } from './suelo-pac.js'
import { loteWebGL } from './lote50.js'
import { cierreWebGL } from './lote100.js'
import { completarWebGL } from './lote253.js'
import { prepararCallesMapa } from './calles-mapa-pac.js'

const preparados = new WeakSet()
export function montarDetalleMapa(world, { sinAlzados = false } = {}) {
  if (preparados.has(world)) return
  // Reutilizar la clase Mesh del propio levantamiento. Las mallas agrupadas
  // y sus materiales se liberan junto con el mundo en disposeWorld.
  let Mesh, existente = false
  world.traverse(objeto => {
    if (!objeto.isMesh) return
    if (objeto.userData.lote50 || objeto.userData.lote100 || objeto.userData.lote253) existente = true
    if (!Mesh && !objeto.isInstancedMesh && objeto.type === 'Mesh') Mesh = objeto.constructor
  })
  if (!Mesh || existente) return
  const R = { Mesh }
  montarArquitectura(world, R)
  cerrarBanquetasWebGL(world, R)
  loteWebGL(world, R)
  cierreWebGL(world, R)
  completarWebGL(world, R)
  // La caminata incluye Catedral en su escena nativa. El mapa carece de ella.
  if (!sinAlzados) montarAlzados(world,{incluirCatedral:true})
  montarVialidad(world)
  prepararCallesMapa(world, R)
  preparados.add(world)
}
