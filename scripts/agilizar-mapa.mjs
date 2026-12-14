// Sólo para el paquete territorial. El visor a pie y sus datos auditados
// mantienen sus originales. Fallar en la compilación si cambia una firma.
import assert from 'node:assert/strict'
import { transform } from 'esbuild'

function sustituir(codigo, antes, despues, veces = 1) {
  assert.equal(codigo.split(antes).length, veces + 1, 'Revisar el montaje de ' + antes)
  return codigo.replaceAll(antes, () => despues)
}

// La lámina ya está anclada sobre el terreno gestionado por MapLibre.
// Reclamarlo antes de los turnos intermedios para no pedir otra ortofoto.
export function laminaPorPartes(codigo) {
  codigo = sustituir(codigo, 'export function applySheetPlan(', 'export async function applySheetPlan(')
  return sustituir(codigo, 'applyParamento(world, colliders, R);', `
    world.userData.groundReference.mapOwnsGround = true
    await R.pausa?.(world)
    await applyParamento(world, colliders, R);
  `)
}

export function paramentoPorPartes(codigo) {
  codigo = sustituir(codigo, 'export function applyParamento(', 'export async function applyParamento(')
  // Antes se desplazaban miles de referencias por cada celda retirada.
  // Conservar el orden y las mismas instancias en el arreglo compartido.
  codigo = sustituir(codigo, 'for(let i=colliders.length-1;i>=0;i--){const c=colliders[i];if(', `
    let quedan = 0
    for (const c of colliders) if (`)
  codigo = sustituir(codigo, 'colliders.splice(i,1);result.replacedColliderCount++;}}', `
      result.replacedColliderCount++
    } else colliders[quedan++] = c
    colliders.length = quedan
  `)
  // Una sola transformación por vértice. Expandir el índice al escribir
  // en destino, sin instanciar ni clonar geometrías desechables por pieza.
  codigo = sustituir(codigo, `const b=buckets.get(bucketKey),g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);
   b.positions.push(...g.attributes.position.array);b.normals.push(...g.attributes.normal.array);g.dispose();`, `
    const b = buckets.get(bucketKey), g = m.geometry
    const pos = g.attributes.position.clone().applyMatrix4(m.matrixWorld).array
    const nor = g.attributes.normal.clone().applyNormalMatrix(m.normalMatrix.getNormalMatrix(m.matrixWorld)).array
    const index = g.index?.array
    const total = index ? index.length : pos.length / 3
    for (let i = 0; i < total; i++) {
      const j = 3 * (index ? index[i] : i)
      b.positions.push(pos[j], pos[j+1], pos[j+2])
      b.normals.push(nor[j], nor[j+1], nor[j+2])
    }
  `)
  codigo = sustituir(codigo, "let base;world.traverse(m=>{if(!base&&m.geometry?.type==='BufferGeometry')base=m.geometry});", "const base=bufferTemplate;")
  codigo = sustituir(codigo, 'for(const packet of CUADRA_DETAILS){', `
    let turno = performance.now()
    for (const packet of CUADRA_DETAILS) {
  `)
  return sustituir(codigo, 'for(const item of packet.buildings){', `
    for (const item of packet.buildings) {
      if (R.pausa && performance.now() - turno > 20) {
        await R.pausa(world)
        turno = performance.now()
      }
  `)
}

// Empaquetar sólo las fórmulas de ruido y materiales del mundo original.
// El hilo auxiliar devuelve los canales RGBA por transferencia, sin copiar.
// Las texturas de Three se construyen en el hilo dueño del contexto WebGL.
export async function generadorMateriales(mundo) {
  function fragmento(inicio, fin) {
    const i = mundo.indexOf(inicio), j = mundo.indexOf(fin, i)
    assert(i >= 0 && j > i, 'Revisar materiales del mapa ' + inicio)
    return mundo.slice(i, j)
  }
  const { code } = await transform(`
    ${fragmento('function B(e, t, n) {','function pe(')}
    ${fragmento('function ge(e, t, n) {','function _e(')}
    const Ne = {clamp:B, lerp:ge}
    ${fragmento('var td = {','function sd(')}
    function sd(datos) { return datos }
    ${fragmento('function cd(e, t = 1024)', 'function ld(')}
    self.onmessage = ({data}) => {
      for (const [tipo, lado] of data) {
        const canales = cd(tipo, lado)
        self.postMessage([tipo, lado, canales], Object.values(canales).map(x => x.buffer))
      }
    }
  `, {minify: true})
  return code
}
