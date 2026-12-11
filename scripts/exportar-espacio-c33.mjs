// Mallas visibles antes de la fusión de materiales del recorrido, en metros del mundo.
import {Box3, Matrix4, Vector3} from 'three';
import {loadWorld} from './sidewalk-real/load-world.mjs';
import {SHEET_PLANS} from '../public/levantamiento/sheet-plan-data.js';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';

const ids = ['A1-01', 'A1-04'];
const planes = SHEET_PLANS.map(({id, points, holes, uncertaintyMeters}) =>
  ({id, points, holes, uncertaintyMeters}));
const plantas = planes.filter(plan => ids.includes(plan.id));
const limite = new Box3().setFromPoints(plantas.flatMap(plan =>
  plan.points.map(([x, z]) => new Vector3(x, 0, z)))).expandByScalar(45);
const {world} = await loadWorld();
world.updateMatrixWorld(true);
const mallas = [];
const cercanasSinDueno = new Set();
const contexto = new Set();
const owners = new Map();
world.traverseVisible(object => {
  if (!object.isMesh || !object.geometry?.attributes.position) return;
  let owner = null;
  for (let p = object; p && !owner; p = p.parent) {
    const d = p.userData;
    if (d.frontageId || d.buildingId || d.sheetPlanId || d.osmWayId)
      owner = p;
  }
  let ownerId = owner && (owner.userData.buildingId || owner.userData.sheetPlanId ||
    owner.userData.frontageId || 'osm-' + owner.userData.osmWayId);
  const box = new Box3().setFromObject(object);
  if (!ids.includes(ownerId) && (box.max.x < limite.min.x || box.max.z < limite.min.z ||
      box.min.x > limite.max.x || box.min.z > limite.max.z)) return;
  if (!owner) {
    // Superficies geográficas y escenografía no son cuerpos vecinos. Deja rastro.
    const label = object.name || object.parent?.name || '(sin nombre)';
    cercanasSinDueno.add(label);
    const surface = object.userData.visualFit;
    if (surface?.kind === 'sidewalk' && surface.id === 'C33') {
      ownerId = 'banqueta/C33';
    } else if (['road', 'sidewalk'].includes(surface?.kind)) {
      return;
    } else {
      ownerId = 'sin-etiqueta/' + label;
    }
  }
  contexto.add(ownerId);
  if (ids.includes(ownerId)) {
    if (!owner.userData.frontageId || !owner.userData.fittedPlan)
      throw Error('Se esperaba el propietario de fábrica de ' + ownerId);
    if (owners.has(ownerId) && owners.get(ownerId) !== owner)
      throw Error('Hay dos propietarios físicos para ' + ownerId);
    owners.set(ownerId, owner);
  }
  const {position} = object.geometry.attributes;
  const index = object.geometry.index;
  const count = index?.count ?? position.count;
  const draw = object.geometry.drawRange;
  const first = draw?.start || 0;
  const last = Math.min(count, first + (draw?.count ?? Infinity));
  const numInstances = object.isInstancedMesh ? object.count : 1;
  for (let n = 0; n < numInstances; n++) {
    const matrix = new Matrix4();
    if (object.isInstancedMesh) object.getMatrixAt(n, matrix);
    matrix.premultiply(object.matrixWorld);
    const projected = [], triangleY = [];
    let minY = Infinity, maxY = -Infinity;
    for (let i = first; i + 2 < last; i += 3) {
      const group = object.geometry.groups.find(g => i >= g.start && i < g.start + g.count);
      const mat = Array.isArray(object.material)
        ? object.material[group?.materialIndex ?? 0] : object.material;
      if (mat?.visible === false) continue;
      const tri = [], heights = [];
      for (let j = i; j < i + 3; j++) {
        const v = new Vector3().fromBufferAttribute(position, index ? index.getX(j) : j)
          .applyMatrix4(matrix);
        minY = Math.min(minY, v.y);
        maxY = Math.max(maxY, v.y);
        tri.push([v.x, v.z]);
        heights.push(v.y);
      }
      projected.push(tri);
      if (ids.includes(ownerId)) triangleY.push([Math.min(...heights), Math.max(...heights)]);
    }
    if (projected.length)
      mallas.push({ownerId, name: object.name, lite: object.userData.lite, minY, maxY, projected, triangleY});
  }
});
if (owners.size !== ids.length) throw Error('Faltan propietarios de fábrica C33');
const fichas = CUADRA_DETAILS.find(b => b.block === 'C33')?.buildings;
if (!fichas || fichas.length !== 2) throw Error('Registro C33 incompleto');
console.log(JSON.stringify({planes, mallas, contexto: [...contexto].sort(),
  sinDueno: [...cercanasSinDueno].sort(), fichas, margenM: 45}));
