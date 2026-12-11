// Exporta el mismo constructor del recorrido antes de fusionar superficies por material.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Matrix4, Vector3} from 'three';
import {createWorld} from '../public/levantamiento/world.js';

const root = 'public/levantamiento/';
const json = async path => JSON.parse(await readFile(root + path, 'utf8'));
const block = (await json('cuadras.json')).blocks.find(b => b.id === 'C09');
assert.equal(block.boundaryLocal.coordinates.length, 1);
assert.equal(block.boundaryLocal.coordinates[0].length, 1);
const blockRing = block.boundaryLocal.coordinates[0][0];
const xs = blockRing.map(p => p[0]), zs = blockRing.map(p => p[1]);
const pad = 9;
const bounds = [Math.min(...xs)-pad, Math.min(...zs)-pad, Math.max(...xs)+pad, Math.max(...zs)+pad];
const ids = Array.from({length:8}, (_,i) => 'D2-' + String(i+3).padStart(2,'0'));
const previous = globalThis.fetch;
let world;
try {
  globalThis.fetch = async path => ({ok:true, json:() => json(path)});
  // overview:true conserva los nombres y las geometrías del recorrido antes de Up().
  // No activa overviewExport del LOD.
  world = await createWorld('', undefined, 'pilot', {overview:true});
} finally {
  globalThis.fetch = previous;
}
world.updateMatrixWorld(true);
const plans = Object.fromEntries(ids.map(id => {
  const obj = world.getObjectByName('Planta física · ' + id);
  assert(obj?.userData.fittedPlan, id + ': falta la planta aplicada');
  return [id, obj.userData.fittedPlan];
}));
const meshes = [];
const v = new Vector3(), mat = new Matrix4(), instance = new Matrix4();
world.traverseVisible(mesh => {
  if (!mesh.isMesh || !mesh.geometry?.attributes.position) return;
  const geometry = mesh.geometry, pos = geometry.attributes.position;
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const grouped = Array.isArray(mesh.material);
  const index = geometry.index?.array, length = index?.length ?? pos.count;
  const path = [];
  let owner = null;
  for (let p=mesh; p; p=p.parent) {
    path.unshift(p.name);
    if (!owner && ids.includes(p.userData.buildingId)) owner = p.userData.buildingId;
  }
  const role = mesh.name === 'Ajuste visual · sidewalk · C09' ? 'sidewalk' : owner ? 'building' : 'context';
  const start = geometry.drawRange.start, end = Math.min(length, start+geometry.drawRange.count);
  for (let copy=0; copy<(mesh.isInstancedMesh?mesh.count:1); copy++) {
    mat.copy(mesh.matrixWorld);
    if (mesh.isInstancedMesh) { mesh.getMatrixAt(copy, instance); mat.multiply(instance); }
    if (!owner) {
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      v.copy(geometry.boundingSphere.center).applyMatrix4(mat);
      const r = geometry.boundingSphere.radius * mat.getMaxScaleOnAxis();
      if (v.x+r<bounds[0] || v.z+r<bounds[1] || v.x-r>bounds[2] || v.z-r>bounds[3]) continue;
    }
    const vertices = [], faces = [], colors = [], mapping = new Map();
    const worldVertex = i => v.fromBufferAttribute(pos,i).applyMatrix4(mat).toArray();
    for (let k=start; k+2<end; k+=3) {
      const ids3 = [k,k+1,k+2].map(i=>index ? index[i] : i);
      const pts = ids3.map(worldVertex);
      if (!owner && (pts.every(p=>p[0]<bounds[0]) || pts.every(p=>p[0]>bounds[2]) ||
                     pts.every(p=>p[2]<bounds[1]) || pts.every(p=>p[2]>bounds[3]))) continue;
      const groups = grouped ? geometry.groups.filter(g=>g.start<=k && k<g.start+g.count) : [null];
      for (const group of groups) {
        const material = materials[group?.materialIndex ?? 0];
        if (!material?.visible || (material.transparent && material.opacity===0)) continue;
        const face = ids3.map((i,j) => {
          if (!mapping.has(i)) { mapping.set(i,vertices.length); vertices.push(pts[j]); }
          return mapping.get(i);
        });
        faces.push(face);
        colors.push(material.color?.getHexString() ?? 'bbbbbb');
      }
    }
    if (faces.length) meshes.push({owner,role,name:mesh.name,path,vertices,faces,colors});
  }
});
for (const id of ids) assert(meshes.some(m=>m.owner===id),id+': sin mallas');
assert(meshes.some(m=>m.role==='sidewalk'),'Banqueta ausente');
const sha = async path => createHash('sha256').update(await readFile(root+path)).digest('hex');
const result = {worldSha256:await sha('world.js'),blockRing,bounds,plans,meshes};
await writeFile(process.argv[2],JSON.stringify(result));
console.log(JSON.stringify(Object.fromEntries(ids.map(id=>[id,meshes.filter(m=>m.owner===id).reduce((s,m)=>s+m.faces.length,0)]))));
