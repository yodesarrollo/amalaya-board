// Serialize the detailed, unmerged walk geometry while the owner hierarchy still exists.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {loadWorld} from './sidewalk-real/load-world.mjs';

const {world, R} = await loadWorld();
const root = 'public/levantamiento';
const registry = JSON.parse(await readFile(root + '/cuadras.json'));
const numbers = JSON.parse(await readFile(root + '/identificadores-provisionales.json')).numbers;
const block = registry.blocks.find(b => b.id === 'C13');
const surfaces = JSON.parse(await readFile(root + '/ajuste-visual/cuadras.json'));
const buildings = [];

for (const id of block.buildingIds) {
  const owner = world.getObjectByName('Planta física · ' + id);
  assert(owner && owner.userData.buildingId === id, 'Propietario ausente ' + id);
  const meshes = [];
  owner.traverseVisible(m => {
    if (!m.isMesh) return;
    const position = m.geometry.getAttribute('position');
    const indices = m.geometry.index?.array ?? Array.from({length: position.count}, (_, i) => i);
    const materials = Array.isArray(m.material) ? m.material : [m.material];
    const instances = m.isInstancedMesh ? m.count : 1;
    for (let instance = 0; instance < instances; instance++) {
      const matrix = m.matrixWorld.clone();
      if (m.isInstancedMesh) {
        const local = new R.Matrix4();
        m.getMatrixAt(instance, local);
        matrix.multiply(local);
      }
      const vertices = Array.from({length: position.count}, (_, i) =>
        new R.Vector3().fromBufferAttribute(position, i).applyMatrix4(matrix).toArray());
      const faces = [];
      for (let i = 0; i < indices.length; i += 3) {
        const group = m.geometry.groups.find(g => i >= g.start && i < g.start + g.count);
        const material = materials[group?.materialIndex ?? 0];
        if (material && material.visible !== false) {
          faces.push([indices[i], indices[i + 1], indices[i + 2], material.color.getHexString()]);
        }
      }
      if (faces.length) meshes.push({name: m.name || m.parent.name, vertices, faces});
    }
  });
  assert(meshes.length);
  buildings.push({id, number: numbers[id], meshes});
}

const sidewalk = surfaces.surfaces.find(s => s.kind === 'sidewalk' && s.id === 'C13');
const lot = surfaces.independentBlockBoundaries.C13;
const roads = [];
for (const surface of surfaces.surfaces.filter(s => s.kind === 'road')) {
  for (let i = 0; i < surface.triangles.length; i += 6) {
    const t = surface.triangles.slice(i, i + 6);
    // Include only the near streets in the review scene.
    if (t.some((v, j) => j % 2 === 0 && v >= -265 && v <= -160)
        && t.some((v, j) => j % 2 === 1 && v >= 130 && v <= 270)) roads.push(t);
  }
}
await writeFile(process.argv[2], JSON.stringify({buildings, sidewalk, lot, roads}));
