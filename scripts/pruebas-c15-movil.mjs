// M8-51: check the exact HTTP asset served by the built site. Project each
// registered opening into the archived C15 review cameras and test the first
// visible triangle at the centre of a real 440 × 956 pixel.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Ray, Vector3} from 'three';
import {lodTriangles} from './lod-ligero.mjs';
import {expandFacePages} from '../public/levantamiento/delta-caras-v1.js';
import {crearMundoLigero} from './mundo-ligero.mjs';

const site = process.argv[2];
if (!site) throw Error('Uso: node scripts/pruebas-c15-movil.mjs http://localhost:8080/amalaya-board/');
const root = new URL(site.endsWith('/') ? site : site + '/');
const assets = new URL('levantamiento/', root);
async function get(name) {
  const response = await fetch(new URL(name, assets));
  assert.equal(response.status, 200, name);
  return response;
}
const meta = await (await get('modelo-ligero.json')).json();
const bytes = Buffer.from(await (await get('modelo-ligero.bin?v=' + meta.version)).arrayBuffer());
const sha256 = createHash('sha256').update(bytes).digest('hex');
assert.equal(sha256.slice(0, 12), meta.version);
assert.equal(bytes.length, meta.triangles * 20);
assert.equal(meta.mobile.format, 'delta-caras-v1');
const payload = new Uint8Array(await (await get(new URL(meta.mobile.url, root))).arrayBuffer());
const mobileSha256 = createHash('sha256').update(payload).digest('hex');
assert.equal(mobileSha256, meta.mobile.sha256);
assert.equal(Buffer.compare(expandFacePages(payload, meta.triangles, meta.mobile.pages), bytes), 0,
  'La transferencia HTTP elegida por el visor debe reproducir el binario canónico.');
const frames = await (await get('evidence/C15/20261110-modelado/camaras.json')).json();
const W = 440, H = 956;
const rad = degrees => degrees * Math.PI / 180;
const cameras = frames.filter(([name]) => !name.startsWith('aerea')).map(([name, lat, lon, heading, fov, pitch, height]) => {
  const hr = rad(heading), pr = rad(pitch);
  const forward = new Vector3(Math.sin(hr) * Math.cos(pr), Math.sin(pr), -Math.cos(hr) * Math.cos(pr));
  const right = new Vector3(Math.cos(hr), 0, Math.sin(hr));
  return {
    name, eye: new Vector3((lon + 110.9547151) * 97200, height, (29.076115 - lat) * 110950),
    forward, right, up: right.clone().cross(forward), focal: W / (2 * Math.tan(rad(fov) / 2)),
  };
});
const expectedBays = {'D2-21': 7, 'D2-22': 4, 'D2-23': 4, 'D2-24': 2};
const ids = Object.keys(expectedBays);
const openings = Object.fromEntries(ids.map(id => [id, []]));
const keys = new Map();
const triangleKey = vertices => vertices.map(v => v.join(',')).sort().join(';');
const {world} = await crearMundoLigero('public/levantamiento');
world.traverse(owner => {
  const id = owner.userData.buildingId;
  if (!ids.includes(id) || !owner.userData.liteLod) return;
  owner.userData.liteLod.forEach((wall, wi) => {
    wall.bays.forEach((bay, bi) => {
      const opening = {wall: wi + 1, bay: bi + 1, indices: [], hits: []};
      openings[id].push(opening);
      const panels = lodTriangles({...wall, bays: [bay]}, Vector3).filter(t => t.part === 'vano');
      for (const {vs} of panels) {
        const q = vs.map(v => v.toArray().map(x => Math.round(x / meta.scale)));
        const key = triangleKey(q);
        assert(!keys.has(key), 'Panel LOD ambiguo: ' + key);
        keys.set(key, opening);
      }
    });
  });
});
const triangles = [];
const expected = new Set(keys.keys());
// The metadata separates the existing site from the optional concept overlay.
for (let i = 0; i < meta.actualTriangles; i++) {
  const start = i * 20;
  const q = [0, 1, 2].map(j => [0, 1, 2].map(k => bytes.readInt16LE(start + j * 6 + k * 2)));
  const triangle = q.map(v => new Vector3(...v).multiplyScalar(meta.scale));
  triangles.push(triangle);
  const key = triangleKey(q);
  const opening = keys.get(key);
  if (opening) {
    opening.indices.push(i);
    expected.delete(key);
  }
}
assert.equal(expected.size, 0, 'Faltan triángulos LOD de vano en el binario HTTP');
function visiblePixel(camera, triangleIndex, panelIndices) {
  const triangle = triangles[triangleIndex];
  const center = triangle[0].clone().add(triangle[1]).add(triangle[2]).multiplyScalar(1 / 3);
  const delta = center.sub(camera.eye), depth = delta.dot(camera.forward);
  if (depth < .15) return;
  const x = Math.floor(W / 2 + camera.focal * delta.dot(camera.right) / depth);
  const y = Math.floor(H / 2 - camera.focal * delta.dot(camera.up) / depth);
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const direction = camera.forward.clone()
    .addScaledVector(camera.right, (x + .5 - W / 2) / camera.focal)
    .addScaledVector(camera.up, (H / 2 - y - .5) / camera.focal).normalize();
  const ray = new Ray(camera.eye, direction), hit = new Vector3();
  let nearest = Infinity, winner = -1;
  for (let i = 0; i < triangles.length; i++) {
    const [a, b, c] = triangles[i];
    if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
    const distance = hit.distanceToSquared(camera.eye);
    if (distance < nearest) {
      nearest = distance;
      winner = i;
    }
  }
  if (panelIndices.includes(winner)) return {camera: camera.name, x, y};
}
const summary = {};
for (const [id, bays] of Object.entries(openings)) {
  for (const opening of bays) {
    for (const camera of cameras) {
      for (const i of opening.indices) {
        const hit = visiblePixel(camera, i, opening.indices);
        if (hit) {
          opening.hits.push(hit);
          break;
        }
      }
    }
  }
  const visible = bays.filter(b => b.hits.length).length;
  assert.equal(bays.length, expectedBays[id], id + ': número de vanos registrados');
  assert.equal(visible, bays.length, id + ': vano ocluido en todas las cámaras archivadas');
  summary[id] = {vanos: bays.length, visibles: visible, triangulosEnBinario: bays.reduce((n, b) => n + b.indices.length, 0)};
}
console.log(JSON.stringify({sha256, bytes: bytes.length, mobileSha256, mobileBytes: payload.length, viewport: [W, H], cameras: cameras.map(camera => camera.name),
  summary, openings, limits: 'Primer impacto a centro de píxel desde cámaras de revisión modeladas. Las fachadas son tipológicas.'}, null, 2));
