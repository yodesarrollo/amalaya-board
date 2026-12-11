// Geometría del mundo en coordenadas locales (x este, y altura, z sur).
// La pasada previa a la fusión territorial conserva la identidad de cada dueño.
// La segunda pasada comprueba cada cara con color en el mundo del recorrido.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {exportTriangles, loadWorld} from './sidewalk-real/load-world.mjs';

const ids = ['D2-21', 'D2-22', 'D2-23', 'D2-24'];
const bounds = [-12, 160, 63, 215]; // Sólo para limitar el contexto y la segunda pasada.
const units = {};
const context = [];
const expected = new Map();
const keyOf = t => {
  const vertices = [0, 3, 6].map(i => t.slice(i, i + 3).map(Math.fround).join(','));
  // La fusión conserva las posiciones Float32 y el orden de los vértices.
  return vertices.join('|') + '|' + t[9];
};
if (process.argv[3] === '--verificar-recorrido') {
  const exported = JSON.parse(await readFile(process.argv[2], 'utf8'));
  for (const unit of Object.values(exported.units)) {
    for (const t of unit.triangles) {
      const key = keyOf(t);
      expected.set(key, (expected.get(key) || 0) + 1);
    }
  }
  const walk = await loadWorld({optimized:true});
  const inWalk = exportTriangles(walk.world, walk.R, bounds);
  for (const t of inWalk.triangles) {
    const key = keyOf(t);
    const outstanding = expected.get(key);
    if (outstanding === 1) expected.delete(key);
    else if (outstanding > 1) expected.set(key, outstanding - 1);
  }
  assert.equal(expected.size, 0, 'Caras identificadas ausentes en el mundo con fusión territorial');
  exported.verifiedAgainstWalk = true;
  await writeFile(process.argv[2], JSON.stringify(exported));
  process.exit(0);
}
const {world, R} = await loadWorld();
for (const id of ids) {
  const owner = world.getObjectByName('Planta física · ' + id);
  assert.equal(owner?.userData.buildingId, id);
  const {triangles, meshes} = exportTriangles(owner, R, [-Infinity,-Infinity,Infinity,Infinity]);
  assert(triangles.length > 0, id);
  assert(triangles.every(t => [0,3,6].every(i =>
    t[i] >= bounds[0] && t[i] <= bounds[2] && t[i+2] >= bounds[1] && t[i+2] <= bounds[3])), id);
  for (const t of triangles) {
    t[10] = meshes[t[10]].name;
  }
  units[id] = {owner: owner.name, triangles};
}
world.traverse(m => {
  if (!m.isMesh || !/^Ajuste visual · (road|sidewalk) ·/.test(m.name)) return;
  const {triangles} = exportTriangles(m, R, bounds);
  for (const t of triangles) {
    t[10] = m.name;
    context.push(t);
  }
});
await writeFile(process.argv[2], JSON.stringify({units,context,verifiedAgainstWalk:false}));
