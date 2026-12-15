// Complemento común a los tres visores. El generador ya restó calzadas,
// aceras, frentes y edificios. No añade colisiones ni modifica la cámara.
import { pisos } from './vialidad-pac-datos.js'

const clases = ['road', 'path', 'sidewalk', 'curb']
const tonos = [0x656867, 0xada58e, 0xcbc3ae, 0xa9a59b]
const ligeros = [0x636665, 0xa9a18b, 0xc7bfaa, 0x97938a]
const cotas = [.025, .045, .09]

// Las aristas compartidas se cancelan por índice. Los anillos interiores
// tienen su propio sentido y no llevan diagonales ni tapas sobre los patios.
function contornos(indices, puntos, cara, base) {
  const expuestos = new Map()
  const n = puntos.length
  for (let i = 0; i < indices.length; i++) {
    const a = indices[i], b = indices[i % 3 === 2 ? i - 2 : i + 1]
    if (!expuestos.delete(b * n + a)) expuestos.set(a * n + b, i)
  }
  for (const k of expuestos.keys()) {
    const p = puntos[Math.floor(k / n)], q = puntos[k % n]
    const u = [p[0], base, p[2]], v = [q[0], base, q[2]]
    cara(p, q, v, 3)
    cara(p, v, u, 3)
  }
}

function emitir(cara, movil, centro) {
  // La cámara ligera reutiliza el entorno al avanzar. Recortar por cara,
  // pues un solo paño puede recorrer varias manzanas y rodear un cruce.
  const bajo = movil ? .05 : cotas[0]
  const ver = centro ? (a, b, c, k) => {
    if (Math.min(a[0], b[0], c[0]) > centro[0] + 150 || Math.max(a[0], b[0], c[0]) < centro[0] - 150 ||
        Math.min(a[2], b[2], c[2]) > centro[1] + 150 || Math.max(a[2], b[2], c[2]) < centro[1] - 150) return
    cara(a, b, c, k)
  } : cara
  for (let k = 0; k < pisos.length; k++) {
    const h = movil ? (k === 2 ? .1 : bajo) : cotas[k]
    for (const [deltas, indices] of pisos[k]) {
      const puntos = []
      let x = 0, z = 0
      for (let i = 0; i < deltas.length; i += 2) {
        x += deltas[i]
        z += deltas[i + 1]
        puntos.push([x / 100, h, z / 100])
      }
      for (let i = 0; i < indices.length; i += 3) {
        ver(puntos[indices[i]], puntos[indices[i + 2]], puntos[indices[i + 1]], k)
      }
      if (k === 2) contornos(indices, puntos, ver, bajo)
    }
  }
}

export function emitirVialidad(cara, centro) {
  emitir((a, b, c, k) => cara(a, b, c, ligeros[k], 'vialidad'), true, centro)
}

// Cuatro lotes para todo el mapa. Crear mallas con las clases nativas
// del propio visor y dejar que su rutina de pavimento aplique los acabados.
export function montarVialidad(scene) {
  let vial
  scene.traverse(o => {
    if (o.isMesh && o.userData?.visualFit?.id === 'vial') vial = o
  })
  if (!vial || vial.userData.continuidadPAC) return
  const posiciones = clases.map(() => [])
  emitir((a, b, c, k) => posiciones[k].push(...a, ...b, ...c), false)
  const A = vial.geometry.attributes.position.constructor
  for (const [k, kind] of clases.entries()) {
    const g = new vial.geometry.constructor()
    g.setAttribute('position', new A(posiciones[k], 3))
    g.computeVertexNormals()
    const m = vial.material.clone()
    m.color.setHex(tonos[k])
    if (kind === 'curb') m.side = 2
    const mesh = new vial.constructor(g, m)
    mesh.name = 'Continuidad vial PAC · ' + kind
    mesh.receiveShadow = true
    mesh.userData.visualFit = { id: kind === 'path' ? 'pasos' : 'PAC-' + kind, kind, approximate: true }
    vial.parent.add(mesh)
  }
  vial.userData.continuidadPAC = true
}
