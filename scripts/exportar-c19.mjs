// M8-50. Preserve owner identity before the walk batches geometry by material.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';
import {loadWorld, exportTriangles} from './sidewalk-real/load-world.mjs';

const output = process.argv[2];
assert(output, 'Uso: node scripts/exportar-c19.mjs /tmp/escena-c19.json');
const root = 'public/levantamiento';
const inventory = JSON.parse(await readFile(root+'/cuadras.json'));
const block = inventory.blocks.find(b => b.id === 'C19');
const profiles = CUADRA_DETAILS.filter(p => p.block === block.id).flatMap(p => p.buildings);
const ficha = JSON.parse(await readFile(root+'/evidence/C19/20261110-modelado/ficha.json'));
// Request the walk's mobile texture resolution; mesh coordinates are unchanged.
globalThis.matchMedia = query => ({matches: query === '(pointer: coarse)'});
const {world, R, source} = await loadWorld();
const buildings = [];
for (const [number, id] of Object.entries(ficha.edificios)) {
  const owners = [];
  world.traverse(o => {
    if (o.userData.buildingId === id && o.userData.blockReview === block.id) owners.push(o);
  });
  assert.equal(owners.length, 1, id+': propietario único en el recorrido');
  const owner = owners[0], profile = profiles.find(b => b.id === id);
  const {meshes, triangles} = exportTriangles(owner, R, [-Infinity, -Infinity, Infinity, Infinity]);
  assert(triangles.length > 0 && triangles.every(t => t.slice(0, 9).every(Number.isFinite)), id);
  buildings.push({
    number: Number(number), id, owner: owner.name, fittedPlan: owner.userData.fittedPlan,
    sections: profile.sections?.map(({part, points, height}) => ({part, points, height})) ||
      [{part: id, points: owner.userData.fittedPlan.points, height: profile.height}],
    meshes: meshes.map(m => ({name: m.name, parent: m.parent, type: m.type})), triangles
  });
  owner.visible = false; // Exclude exactly this owner from the context pass below.
}
assert.deepEqual(buildings.map(b => b.id).sort(), [...block.buildingIds].sort());
// Include adjacent streets and buildings as a separate render-only collection.
const ring = block.boundaryLocal.coordinates.flat(2);
const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), halo = 25;
const bounds = [Math.min(...xs)-halo, Math.min(...zs)-halo, Math.max(...xs)+halo, Math.max(...zs)+halo];
const {triangles} = exportTriangles(world, R, bounds);
const context = {bounds, triangles: triangles.map(t => t.slice(0, 10))};
const worldSha256 = createHash('sha256').update(source).digest('hex');
await writeFile(output, JSON.stringify({block: block.id, worldSha256, buildings, context}));
console.log(buildings.map(b => b.id+' '+b.triangles.length).join(' · '));
