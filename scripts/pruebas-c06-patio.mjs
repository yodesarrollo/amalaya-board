// M8-45: the gate, roofed parking bay and open yard share one inventory footprint.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Ray, Raycaster, Vector3} from 'three';
import {SHEET_PLANS} from '../public/levantamiento/sheet-plan-data.js';
import {createWorld} from '../public/levantamiento/world.js';
import {blocked, createCollisionIndex, moveSafely} from '../public/levantamiento/walk-navigation.js';

const directory = 'public/levantamiento/';
const plan = SHEET_PLANS.find(b => b.id === 'C1-12').points;
const interpolate = (a, b, t) => a + (b - a) * t;
function station(u, v) {
  const coord = axis => interpolate(
    interpolate(plan[0][axis], plan[1][axis], u),
    interpolate(plan[3][axis], plan[2][axis], u),
    v
  );
  return new Vector3(coord(0), .08, coord(1));
}

const previousFetch = globalThis.fetch;
let world;
try {
  globalThis.fetch = async url => ({ok: true, json: async () => JSON.parse(await readFile(directory + url))});
  world = await createWorld('', undefined, 'pilot', {overview: true});
} finally {
  globalThis.fetch = previousFetch;
}
world.updateMatrixWorld(true);
const index = createCollisionIndex(world.userData.navigationColliders);
const owner = world.getObjectByName('Planta física · C1-12');
assert(owner, 'Falta C1-12 en el mundo');
const meta = JSON.parse(await readFile(directory + 'modelo-ligero.json'));
const data = await readFile(directory + 'modelo-ligero.bin');
const minX = Math.min(...plan.map(p => p[0])), maxX = Math.max(...plan.map(p => p[0]));
const minZ = Math.min(...plan.map(p => p[1])), maxZ = Math.max(...plan.map(p => p[1]));
const triangles = [];
for (let i = 0; i < meta.actualTriangles; i++) {
  const vertices = Array.from({length: 3}, (_, vertex) =>
    new Vector3(...Array.from({length: 3}, (_, axis) =>
      data.readInt16LE(20 * i + 6 * vertex + 2 * axis) * meta.scale)));
  if (vertices.every(p => p.x < minX) || vertices.every(p => p.x > maxX) ||
      vertices.every(p => p.z < minZ) || vertices.every(p => p.z > maxZ)) continue;
  triangles.push(vertices);
}
const down = new Vector3(0, -1, 0);
function probe(u, v) {
  const feet = station(u, v);
  const origin = new Vector3(feet.x, 15, feet.z);
  const full = new Raycaster(origin, down).intersectObject(owner, true)[0];
  const ray = new Ray(origin, down), intersection = new Vector3();
  let lite = -Infinity;
  for (const corners of triangles) {
    if (ray.intersectTriangle(...corners, false, intersection)) lite = Math.max(lite, intersection.y);
  }
  assert(full && Number.isFinite(lite), 'Cada sondeo debe interceptar una superficie');
  return {u, v, full: +full.point.y.toFixed(3), lite: +lite.toFixed(3), free: !blocked(index, feet)};
}
const yard = [.69, .83, .94].flatMap(v => [.18, .50, .79].map(u => probe(u, v)));
assert(yard.every(p => p.full < .20 && p.lite < .20 && p.free), JSON.stringify(yard));
const canopy = [.35, .45, .53].map(v => probe(.5, v));
assert(canopy.every(p => p.full > 3 && p.lite > 3 && p.free), JSON.stringify(canopy));
// The centre support at the canopy eave must still stop the avatar. The gap
// alongside it connects the outside of the gate to the covered parking bay.
const post = station(.5, .60);
assert(blocked(index, post), 'El apoyo central perdió su colisión');
const start = station(.4, 1.12), end = station(.4, .40);
assert(!blocked(index, start), 'Inicio exterior bloqueado');
const reached = moveSafely(index, start, end.x - start.x, end.z - start.z);
assert(Math.hypot(reached.x - end.x, reached.z - end.z) < .001, 'El acceso sur no llega bajo la cubierta');
console.log(JSON.stringify({unit: 'C1-12', units: 'm', yard, canopy,
  centralPost: {point: post.toArray(), blocked: true}, gate: {from: start.toArray(), to: end.toArray(), distance: start.distanceTo(end), reached}}, null, 2));
