// Geometría del recorrido, con el propietario y la transformación de cada triángulo.
// Ejecutar desde la raíz del repositorio.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {exportTriangles, loadWorld} from './sidewalk-real/load-world.mjs';

const output = process.argv[2];
assert(output, 'Uso: node scripts/exportar-mallas-c18.mjs salida.json');
// La fase final fusiona mallas por material y pierde el nombre del edificio. Verifica
// el multiconjunto de caras en el mundo optimizado antes de atribuirle los conteos.
if (process.argv[3] === '--comprobar-recorrido') {
  const data = JSON.parse(await readFile(output, 'utf8'));
  const keyOf = t => t.slice(0, 9).map(Math.fround).join(',') + '|' + t[9];
  const needed = new Map();
  let count = 0;
  for (const building of data.buildings) for (const mesh of building.meshes) {
    for (const triangle of mesh.triangles) {
      const key = keyOf(triangle);
      needed.set(key, (needed.get(key) || 0) + 1);
      count++;
    }
  }
  const {world, R} = await loadWorld({optimized: true});
  const {triangles} = exportTriangles(world, R, data.context.bounds);
  for (const triangle of triangles) {
    const key = keyOf(triangle);
    const n = needed.get(key);
    if (n > 1) needed.set(key, n - 1);
    else if (n === 1) needed.delete(key);
  }
  const missing = [...needed.values()].reduce((n, value) => n + value, 0);
  console.log(JSON.stringify({triangulos_con_propietario: count, ausentes_en_recorrido: missing,
    metodo: 'Multiconjunto de triángulos, posición Float32 mundial y color del material.'}));
  assert.equal(missing, 0, 'Faltan caras identificadas en el recorrido fusionado');
  process.exit(0);
}
const root = 'public/levantamiento/';
const readJson = async path => JSON.parse(await readFile(root + path, 'utf8'));
const blocks = await readJson('cuadras.json');
const block = blocks.blocks.find(b => b.id === 'C18');
const fit = await readJson('ajuste-visual/cuadras.json');
const sidewalkPlan = fit.surfaces.find(s => s.id === 'C18' && s.kind === 'sidewalk');
assert.equal(block?.cvegeo, '2603000013371069');
assert(sidewalkPlan);
const {world, R} = await loadWorld();
const all = [-Infinity, -Infinity, Infinity, Infinity];
function meshesOf(object, bounds=all) {
  const {meshes, triangles} = exportTriangles(object, R, bounds);
  assert(triangles.length > 0, object.name);
  const groups = meshes.map(({name,parent}) => ({name, parent, triangles: []}));
  for (const triangle of triangles) {
    const meshIndex = triangle.pop();
    groups[meshIndex].triangles.push(triangle);
  }
  return groups.filter(m => m.triangles.length);
}

const packets = await Promise.all(block.buildingIds.map(async (_, i) => {
  const number = 119 + i;
  const module = await import(`../public/levantamiento/c18-${number}-data.js`);
  return module[`C18_${number}`];
}));
assert.equal(packets.length, 21);
const buildings = packets.map(packet => {
  const [record] = packet.buildings;
  const owner = world.getObjectByName('Planta física · ' + record.id);
  assert.equal(owner?.userData.buildingId, record.id);
  assert.equal(owner.userData.blockReview, block.id);
  const plan = owner.userData.fittedPlan;
  const colliders = world.userData.navigationColliders.filter(c => c.buildingId === record.id);
  assert(colliders.length > 0, record.id + ': sin colisión');
  const meshes = meshesOf(owner);
  owner.visible = false; // El contexto se extrae tras separar los 21 propietarios.
  return {
    id: record.id, owner: owner.name, points: plan.points, height: record.height,
    holes: record.holes || plan.holes || [], sections: record.sections || [],
    colliders: colliders.map(c => ({min: c.min.toArray(), max: c.max.toArray()})), meshes
  };
});
assert.deepEqual(buildings.map(b => b.id), block.buildingIds);
const pavement = world.getObjectByName('Ajuste visual · sidewalk · C18');
assert(pavement);
const sidewalk = meshesOf(pavement);
pavement.visible = false;
const ring = block.boundaryLocal.coordinates.flat(2);
const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
const bounds = [Math.min(...xs)-25, Math.min(...zs)-25, Math.max(...xs)+25, Math.max(...zs)+25];
const contextMeshes = meshesOf(world, bounds);
await writeFile(output, JSON.stringify({block: block.id, axes: 'x east, y up, z south',
  inegi: {id: block.id, cvegeo: block.cvegeo, geometry: block.boundaryLocal},
  buildings, sidewalk, sidewalkPlan, context: {bounds, meshes: contextMeshes}}));
