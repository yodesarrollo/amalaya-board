// Geometría del constructor público antes de combinar materiales entre propietarios.
// Ejecutar desde la raíz del repo: node scripts/exportar-c11-revision.mjs /tmp/c11.json
import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Vector3, Matrix4} from 'three';
import {createWorld} from '../public/levantamiento/world.js';
import {lodTriangles} from './lod-ligero.mjs';

const output = process.argv[2];
assert(output, 'Falta la ruta de salida');
const root = 'public/levantamiento/';
const readJSON = async path => JSON.parse(await readFile(root + path, 'utf8'));
const registry = await readJSON('cuadras.json');
const block = registry.blocks.find(b => b.id === 'C11');
const points = block.boundaryLocal.coordinates.flat(2);
const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
const bbox = [Math.min(...xs)-35, Math.min(...zs)-35, Math.max(...xs)+35, Math.max(...zs)+35];
const previous = globalThis.fetch;
let world;
try {
  globalThis.fetch = async path => ({ok: true, json: () => readJSON(path)});
  console.log('Construyendo mundo');
  world = await createWorld('', undefined, 'pilot', {overview: true});
} finally {
  globalThis.fetch = previous;
}
console.log('Transformando el recorte');
world.updateMatrixWorld(true);
const building = world.getObjectByName('Planta física · D1-12');
assert(building?.userData.fittedPlan);
const tracking = JSON.parse(await readFile('public/seguimiento-3d.json', 'utf8'));
const owners = tracking.blocks.flatMap(b => b.buildings).filter(b => !b.publicSpace)
  .flatMap(b => (b.modelReference?.owners || [b.modelReference?.owner]).filter(Boolean)
    .map(prefix => ({prefix, id:b.id})));
const meshes = [];
const vector = new Vector3(), instance = new Matrix4(), matrix = new Matrix4();
world.traverseVisible(mesh => {
  const geom = mesh.geometry, attr = geom?.attributes.position;
  if (!mesh.isMesh || !attr) return;
  const path = [];
  let owner = null;
  for (let p = mesh; p; p = p.parent) {
    path.unshift(p.name);
    owner ??= p.userData.buildingId || owners.find(ref => p.name.startsWith(ref.prefix))?.id;
  }
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const indices = geom.index?.array;
  const length = indices ? indices.length : attr.count;
  for (let copy = 0; copy < (mesh.isInstancedMesh ? mesh.count : 1); copy++) {
    matrix.copy(mesh.matrixWorld);
    if (mesh.isInstancedMesh) {
      mesh.getMatrixAt(copy, instance);
      matrix.multiply(instance);
    }
    const vertices = [], faces = [], colors = [], mapping = new Map();
    const positions = Array.from({length: attr.count}, (_, i) => vector.fromBufferAttribute(attr, i).applyMatrix4(matrix).toArray());
    const start = geom.drawRange.start, end = Math.min(length, start + geom.drawRange.count);
    for (let offset = start; offset + 2 < end; offset += 3) {
      const ids = [offset, offset+1, offset+2].map(i => indices ? indices[i] : i);
      const pts = ids.map(i => positions[i]);
      if (pts.every(p => p[0]<bbox[0]) || pts.every(p => p[2]<bbox[1]) ||
          pts.every(p => p[0]>bbox[2]) || pts.every(p => p[2]>bbox[3])) continue;
      const groups = Array.isArray(mesh.material) ? geom.groups.filter(g => offset>=g.start && offset<g.start+g.count) : [null];
      for (const group of groups) {
        const material = materials[group?.materialIndex || 0];
        if (!material?.visible || (material.transparent && material.opacity===0)) continue;
        faces.push(ids.map(i => {
          if (!mapping.has(i)) { mapping.set(i, vertices.length); vertices.push(positions[i]); }
          return mapping.get(i);
        }));
        colors.push(material.color?.getHexString() || 'bbbbbb');
      }
    }
    if (faces.length) meshes.push({owner:owner ?? null, name:mesh.name, path, vertices, faces, colors});
  }
});
assert(meshes.some(m => m.owner === 'D1-12'), 'Mallas de 89 ausentes');
const colliders = world.userData.navigationColliders.filter(c => c.max.x>=bbox[0] && c.min.x<=bbox[2] && c.max.z>=bbox[1] && c.min.z<=bbox[3])
  .map(c => ({owner:c.buildingId ?? null,min:c.min.toArray(),max:c.max.toArray()}));
const worldSha256 = createHash('sha256').update(await readFile(root+'world.js')).digest('hex');
const plan = building.userData.fittedPlan;
const observedWall = building.userData.liteLod.find(wall => wall.bays.some(bay => bay.cage));
assert(observedWall, 'Falta el paño observado de Bavispe');
const observedStreet = {
  matrix: observedWall.matrix,
  bays: observedWall.bays.filter(bay => Math.abs(bay.x-18.92) < 3.55),
  grilleFaces: lodTriangles(observedWall,Vector3).filter(t => t.part.startsWith('reja-')).map(t => ({
    part:t.part, coordinates:t.vs.map(v => v.toArray().map(x => Math.round(x/.05)))
  }))
};
await writeFile(output, JSON.stringify({worldSha256,plan,bbox,meshes,colliders,observedStreet}));
console.log('D1-12: '+meshes.filter(m => m.owner==='D1-12').reduce((n,m)=>n+m.faces.length,0)+' triángulos; '+meshes.length+' mallas en el recorte C11.');
