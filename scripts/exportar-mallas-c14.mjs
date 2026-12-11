// Export the walk's named geometry before the territorial material merge.
// No clipping by XY: projections such as grilles and parapets belong to their owner.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {loadWorld, exportTriangles} from './sidewalk-real/load-world.mjs';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';

const output = process.argv[2];
assert(output, 'Uso: node scripts/exportar-mallas-c14.mjs mallas-c14.json');
const {world, R} = await loadWorld();
const catalog = CUADRA_DETAILS.filter(packet => packet.block === 'C14').flatMap(packet => packet.buildings);
const ids = ['D2-16', 'D2-17', 'D2-18', 'D2-19', 'D2-20'];

function meshesOf(owner) {
  const all = [-Infinity, -Infinity, Infinity, Infinity];
  const {meshes, triangles} = exportTriangles(owner, R, all);
  const groups = meshes.map(mesh => ({name: mesh.name, triangles: []}));
  for (const triangle of triangles) {
    const index = triangle.pop();
    groups[index].triangles.push(triangle);
  }
  assert(triangles.length > 0, owner.name + ' sin triángulos');
  return groups;
}

const buildings = ids.map(id => {
  const owner = world.getObjectByName('Planta física · ' + id);
  const record = catalog.find(record => record.id === id);
  assert.equal(owner?.userData.buildingId, id);
  assert.equal(owner?.userData.blockReview, 'C14');
  const plan = owner.userData.fittedPlan;
  const colliders = world.userData.navigationColliders.filter(box => box.buildingId === id);
  return {
    id, owner: owner.name, points: plan.points, holes: plan.holes || [], height: record.height,
    sections: (record.sections || []).map(({part, points, height}) => ({part, points, height})),
    colliders: colliders.map(box => ({min: box.min.toArray(), max: box.max.toArray()})),
    meshes: meshesOf(owner)
  };
});
const sidewalk = world.getObjectByName('Ajuste visual · sidewalk · C14');
assert(sidewalk, 'Falta la banqueta C14 del mundo');
await writeFile(output, JSON.stringify({block: 'C14', axes: 'x east, y up, z south', buildings, sidewalk: meshesOf(sidewalk)}));
