import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {Box3, PerspectiveCamera, Raycaster, Vector3} from 'three';
import {createWorld} from '../public/levantamiento/world.js';
import {C23_48} from '../public/levantamiento/c23-48-data.js';
import {FRONT_BUILDINGS} from '../public/levantamiento/paramento-data.js';
import {intersectionArea} from './encaje-geometry-checks.mjs';
import {colisiones, firmas} from './firmas-colisiones.mjs';

const root = 'public/levantamiento/';
const originalFetch = globalThis.fetch;
let world;
try {
  globalThis.fetch = async url => ({ok: true, json: async () => JSON.parse(await readFile(root + String(url).split('?')[0], 'utf8'))});
  world = await createWorld('', undefined, 'pilot', {overview: true});
} finally {
  globalThis.fetch = originalFetch;
}
world.updateMatrixWorld(true);

const building48 = C23_48.buildings.find(b => b.id === 'B3-03');
const building50 = FRONT_BUILDINGS.find(b => b.id === 'EB-SE' && b.part === 'almacen-esquina');
const end48 = building48.sections.find(s => s.part === '48-oriente').points[1];
const end50 = building50.points[0];
assert.deepEqual(end48, [151.35, .791]);
assert.deepEqual(end50, [151.568, .776]);
const sections = building48.sections.map(s => ({part: s.part, overlap: intersectionArea(s.points, building50.points)}));
assert(sections.every(s => s.overlap < .00001), 'Las secciones de 48 deben quedar fuera de la huella de 50');
const collider50 = firmas(colisiones(world))['EB-SE'];
assert.deepEqual(collider50, {count: 125, sha256: 'ccea5081608b881dec75d6d9292c78c596f26466d43cc6dffad0ae58eae9f405'});

// Camera definitions and targets are fixed by the bilateral review. P13 is
// the northwest-facing inspection, distinct from its north-facing gate photo.
const cameras = [
  {station: 12, lat: 29.0760353, lon: -110.9531972, heading: 50, fov: 70, pitch: 12, eye: 2.45,
    inFrame: [false, false, true, true], depths: [8.5295, 10.3835, 9.0167, 11.8988]},
  {station: 13, lat: 29.076045, lon: -110.9529906, heading: 305, fov: 75, pitch: 10, eye: 2.45,
    inFrame: [true, true, true, true], depths: [25.0860, 21.5023, 17.5095, 13.7171]},
];
const targets = [
  {name: 'puerta48', owner: 'B3-03', point: [143.6, 1.8, 1.3304]},
  {name: 'ventanal48', owner: 'B3-03', point: [148.7, 2.4, .97555]},
  {name: 'canto50', owner: 'EB-SE', point: [151.568, 2.4, .776]},
  {name: 'sondeoHipotetico156', owner: 'EB-SE', point: [156, 2.4, .467632]},
];
const routes = JSON.parse(await readFile('public/recorrido/rutas.json', 'utf8')).rutas;
const stations = routes.find(r => r.id === 'R-001').puntos;
const materials = mesh => Array.isArray(mesh.material) ? mesh.material : [mesh.material];
const objects = [];
world.traverseVisible(mesh => {
  if (mesh.isMesh && materials(mesh).some(m => m.visible && m.opacity > 0)) {
    objects.push({mesh, bounds: new Box3().setFromObject(mesh)});
  }
});
function firstHit(eye, target) {
  const ray = new Raycaster(eye, target.clone().sub(eye).normalize(), .01, 150);
  const hits = [];
  for (const {mesh, bounds} of objects) {
    if (ray.ray.intersectsBox(bounds)) ray.intersectObject(mesh, false, hits);
  }
  return hits.filter(h => {
    const material = materials(h.object)[h.face.materialIndex];
    return material.visible && material.opacity > 0;
  }).sort((a, b) => a.distance - b.distance)[0];
}
const rad = degrees => degrees * Math.PI / 180;
const shots = [];
for (const pose of cameras) {
  const source = stations.find(p => p.orden === pose.station);
  assert.equal(source.lat, pose.lat);
  assert.equal(source.lng, pose.lon);
  const eye = new Vector3((source.lng + 110.9547151) * 97200, pose.eye, (29.076115 - source.lat) * 110950);
  const aspect = 440 / 956;
  const verticalFov = 2 * Math.atan(Math.tan(rad(pose.fov) / 2) / aspect) * 180 / Math.PI;
  const camera = new PerspectiveCamera(verticalFov, aspect, .1, 150);
  camera.position.copy(eye);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(rad(pose.pitch), -rad(pose.heading), 0);
  camera.updateMatrixWorld();
  for (const [index, target] of targets.entries()) {
    const point = new Vector3(...target.point);
    const hit = firstHit(eye, point);
    assert(hit, 'El rayo debe encontrar una superficie: ' + target.name);
    let owner = hit.object;
    while (owner && !owner.userData.buildingId) owner = owner.parent;
    assert.equal(owner?.userData.buildingId, target.owner, 'Primera superficie en ' + target.name);
    assert(Math.abs(hit.distance - pose.depths[index]) < .02, 'Profundidad R7 en ' + target.name);
    const ndc = point.clone().project(camera);
    const framed = Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) <= 1;
    assert.equal(framed, pose.inFrame[index], 'Cobertura del encuadre en ' + target.name);
    shots.push({station: pose.station, heading: pose.heading, target: target.name, eye: eye.toArray(), point: target.point,
      pixel: [(ndc.x + 1) * 220, (1 - ndc.y) * 478], inFrame: framed, owner: owner.userData.buildingId,
      mesh: hit.object.name, face: hit.faceIndex, firstPoint: hit.point.toArray(), depth: hit.distance,
      offsetFromTarget: hit.distance - eye.distanceTo(point)});
  }
}
const joint48_50 = {cameraFrame: [440, 956], cameras, targets, end48, end50,
  modeledSeparation: Math.hypot(end50[0] - end48[0], end50[1] - end48[1]), sections, collider50, shots};
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(joint48_50, null, 2) + '\n');
console.log('Junta 48/50: seis dianas bilaterales, dos sondas x=156, encuadres P12/P13, huellas y 125 colisiones de EB-SE verificados.');
