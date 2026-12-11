import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Raycaster, Vector3} from 'three';
import {createWorld} from '../public/levantamiento/world.js';
import {blocked, createCollisionIndex, moveSafely} from '../public/levantamiento/walk-navigation.js';

const root = 'public/levantamiento/';
const originalFetch = globalThis.fetch;
let world;
try {
  globalThis.fetch = async url => ({
    ok: true,
    json: async () => JSON.parse(await readFile(root + String(url).split('?')[0], 'utf8')),
  });
  world = await createWorld('', undefined, 'pilot', {overview: true});
} finally {
  globalThis.fetch = originalFetch;
}
world.updateMatrixWorld(true);

const index = createCollisionIndex(world.userData.navigationColliders);
const groundMeshes = [];
const sidewalkMeshes = [];
const sidewalks = new Set();
let plazaMesh = null;
world.traverse(o => {
  if (o.name.startsWith('Plaza Hidalgo · PH-01')) plazaMesh = o;
  if (!o.isMesh) return;
  const swMatch = o.name.match(/^Ajuste visual · sidewalk · (C\d{2})$/);
  if (swMatch) {
    sidewalks.add(swMatch[1]);
    sidewalkMeshes.push(o);
  }
  if (/Ajuste visual|Banqueta|Calzada|Plaza Hidalgo|Ronda 0[23]|Suelo|pasos|recinto abierto/i.test(o.name)) {
    groundMeshes.push(o);
  }
});

const cuadras = JSON.parse(await readFile(root + 'cuadras.json', 'utf8')).blocks;
assert.equal(sidewalks.size, 33, 'Las 33 banquetas C01–C33 deben existir en createWorld');
for (const b of cuadras) assert(sidewalks.has(b.id), `Falta banqueta de ${b.id}`);
assert(plazaMesh, 'Debe existir la malla Plaza Hidalgo · PH-01 (PL-GA)');

const rc = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 5);
function groundHit(x, z) {
  assert(Number.isFinite(x) && Number.isFinite(z), 'Coordenada no finita en groundHit');
  rc.ray.origin.set(x, 2, z);
  const hit = rc.intersectObjects(groundMeshes, false).find(h => h.face && h.face.normal.y > 0.5);
  return hit && Number.isFinite(hit.point.y) ? {name: hit.object.name, y: hit.point.y} : null;
}

const swRc = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 5);
function sidewalkAt(x, z) {
  assert(Number.isFinite(x) && Number.isFinite(z), 'Coordenada no finita en sidewalkAt');
  swRc.ray.origin.set(x, 2, z);
  const hit = swRc.intersectObjects(sidewalkMeshes, false).find(h => h.face && h.face.normal.y > 0.5);
  return hit && Number.isFinite(hit.point.y) ? hit.object.name.slice(-3) : null;
}

const baseRc = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.8);
function worldSupport(x, z) {
  assert(Number.isFinite(x) && Number.isFinite(z), 'Coordenada no finita en worldSupport');
  baseRc.ray.origin.set(x, 0.5, z);
  const hit = baseRc.intersectObject(world, true).find(h => h.face && h.face.normal.y > 0.65);
  return hit && Number.isFinite(hit.point.y) ? {name: hit.object.name, y: hit.point.y} : null;
}

// 1. Verificar 4 rutas oficiales R-000..R-003 (37 puntos, 33 tramos). Usar `lng` real de amalaya-routes.json.
const routesJson = JSON.parse(await readFile(root + 'visor/data/amalaya-routes.json', 'utf8'));
assert.equal(routesJson.routes.length, 4, 'Deben existir 4 rutas oficiales');
let routePoints = 0;
let routeSegmentsTested = 0;
for (const r of routesJson.routes) {
  const pts = r.points.map(p => {
    const lon = p.lng ?? p.lon;
    assert(Number.isFinite(lon) && Number.isFinite(p.lat), `Coordenadas inválidas en ${r.id}/${p.id}`);
    const x = (lon + 110.9547151) * 97200;
    const z = (29.076115 - p.lat) * 110950;
    assert(Number.isFinite(x) && Number.isFinite(z), `Proyección no finita en ${r.id}/${p.id}`);
    return {id: p.id, x, z};
  });
  routePoints += pts.length;
  for (const p of pts) {
    assert(!blocked(index, {x: p.x, y: 0.09, z: p.z}), `Punto de ruta bloqueado: ${r.id}/${p.id}`);
    assert(groundHit(p.x, p.z) || worldSupport(p.x, p.z), `Punto de ruta sin soporte: ${r.id}/${p.id}`);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z);
    if (d > 80) continue;
    routeSegmentsTested++;
    const steps = Math.max(4, Math.ceil(d / 0.5));
    let actor = {x: a.x, y: 0.09, z: a.z};
    for (let k = 1; k <= steps; k++) {
      const tx = a.x + (b.x - a.x) * k / steps, tz = a.z + (b.z - a.z) * k / steps;
      const nxt = moveSafely(index, actor, tx - actor.x, tz - actor.z);
      assert(Number.isFinite(nxt.x) && Number.isFinite(nxt.z), `Posición no finita en ${a.id}->${b.id}`);
      assert(Math.hypot(nxt.x - tx, nxt.z - tz) <= 0.25, `Bloqueo en tramo ${a.id}->${b.id}`);
      actor = nxt;
    }
  }
}
assert.equal(routePoints, 37, 'Deben recorrerse exactamente 37 puntos oficiales');
assert.equal(routeSegmentsTested, 33, 'Deben recorrerse exactamente 33 tramos consecutivos reales con moveSafely');

// 2. Cierre explícito de M8-40 en [-23, -96.8] sobre banqueta de C30 + entradas directas Lote 4b.
const c30Probe = groundHit(-23, -96.8);
assert(c30Probe && c30Probe.name === 'Ajuste visual · sidewalk · C30' && Math.abs(c30Probe.y - 0.09) < 0.005,
  'La sonda histórica de M8-40 en [-23, -96.8] debe apoyar sobre sidewalk C30');
assert(!blocked(index, {x: -23, y: 0.09, z: -96.8}), '[-23, -96.8] sin colisión');

for (const [label, x, z, expectBlock] of [
  ['C32-P01', -127.2346, -86.52, 'C32'],
  ['C25-B58', 69.736, -125.087, 'C25'],
  ['C25-B57', 117.165, -134.37, 'C25'],
]) {
  assert(!blocked(index, {x, y: 0.09, z}), `Entrada directa bloqueada: ${label}`);
  assert.equal(sidewalkAt(x, z), expectBlock, `Entrada directa ${label} debe apoyar sobre sidewalk ${expectBlock}`);
}

let globalMaxStep = 0;
let seamSamples = 0;
function verifyWalkPath(label, fromBlock, toBlock, a, b) {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  assert(Number.isFinite(dist) && dist > 0.5, `Distancia inválida en ${label}`);
  assert.equal(sidewalkAt(a[0], a[1]), fromBlock, `Inicio de ${label} debe pisar banqueta ${fromBlock}`);
  assert.equal(sidewalkAt(b[0], b[1]), toBlock, `Destino de ${label} debe pisar banqueta ${toBlock}`);
  const dx = (b[0] - a[0]) / dist, dz = (b[1] - a[1]) / dist;
  const steps = Math.max(8, Math.ceil(dist / 0.25));
  let actor = {x: a[0], y: 0.09, z: a[1]};
  let prevY = null;
  for (let i = 0; i <= steps; i++) {
    const x = a[0] + (b[0] - a[0]) * i / steps, z = a[1] + (b[1] - a[1]) * i / steps;
    assert(Number.isFinite(x) && Number.isFinite(z), `Muestra no finita en ${label}`);
    assert(!blocked(index, {x, y: 0.09, z}), `Colisión en ${label} @ [${x.toFixed(2)}, ${z.toFixed(2)}]`);
    let hit = groundHit(x, z) || worldSupport(x, z);
    if (!hit) {
      const before = groundHit(x - 0.2 * dx, z - 0.2 * dz) || worldSupport(x - 0.2 * dx, z - 0.2 * dz);
      const after = groundHit(x + 0.2 * dx, z + 0.2 * dz) || worldSupport(x + 0.2 * dx, z + 0.2 * dz);
      assert(before && after, `Hueco de suelo sin soporte vecino en ${label} @ [${x.toFixed(2)}, ${z.toFixed(2)}]`);
      hit = {name: 'junta', y: 0.08};
      seamSamples++;
    }
    assert(Number.isFinite(hit.y), `Altura no finita en ${label}`);
    if (prevY !== null) {
      const step = Math.abs(hit.y - prevY);
      globalMaxStep = Math.max(globalMaxStep, step);
      assert(step <= 0.12, `Desnivel excesivo (${step.toFixed(3)} m) en ${label}`);
    }
    prevY = hit.y;
    if (i > 0) {
      const nxt = moveSafely(index, actor, x - actor.x, z - actor.z);
      assert(Number.isFinite(nxt.x) && Number.isFinite(nxt.z), `moveSafely no finito en ${label}`);
      assert(Math.hypot(nxt.x - x, nxt.z - z) <= 0.05, `moveSafely bloqueado en ${label}`);
      actor = nxt;
    }
  }
}

// 3. Cruces inter-cuadra distintos (21) con verificación explícita de banqueta origen -> destino.
const interBlockTransitions = [
  ['C31', 'C30', [-23, -105.4], [-23, -96.3]],
  ['C31', 'C25', [40.009, -125.68], [47.955, -129.252]],
  ['C31', 'C32', [-96.565, -157.336], [-107.904, -157.192]],
  ['C32', 'C01', [-103.163, -91.473], [-101.304, -81.912]],
  ['C32', 'C02', [-154.596, -81.413], [-170.906, -67.545]],
  ['C32', 'C30', [-99.955, -91.902], [-86.421, -84.654]],
  ['C25', 'C24', [133.714, -137.487], [136.781, -129.882]],
  ['C30', 'C20', [19.239, 13.974], [15.375, 21.581]],
  ['C20', 'C22', [73.996, 35.267], [78.163, 35.377]],
  ['C24', 'C26', [169.459, -136.412], [170.107, -144.577]],
  ['C26', 'C27', [210.666, -152.635], [210.479, -144.77]],
  ['C27', 'C28', [246.891, -50.213], [255.697, -46.008]],
  ['C04', 'C05', [-203.455, 133.847], [-190.114, 131.047]],
  ['C05', 'C06', [-148.666, 103.049], [-134.129, 102.816]],
  ['C06', 'C08', [-96.813, 94.294], [-92.167, 95.035]],
  ['C08', 'C09', [-37.475, 78.381], [-32.295, 84.685]],
  ['C09', 'C10', [-54.422, 145.439], [-63.14, 149.582]],
  ['C14', 'C15', [-1.353, 218.944], [4.955, 219.955]],
  ['C15', 'C16', [40.105, 224.189], [49.047, 223.159]],
  ['C16', 'C17', [83.565, 246.264], [87.712, 246.477]],
  ['C18', 'C29', [170.462, 39.397], [176.642, 36.466]],
];
for (const [from, to, a, b] of interBlockTransitions) {
  verifyWalkPath(`${from}<->${to}`, from, to, a, b);
}

// 4. Recorrido longitudinal intra-cuadra sobre la acera de Serdán C25 (58 -> 57, ~48.3 m).
const intraBlockWalks = [
  ['C25', 'C25-acera-Serdan', [69.736, -125.087], [117.165, -134.37]],
];
for (const [block, label, a, b] of intraBlockWalks) {
  verifyWalkPath(label, block, block, a, b);
}

console.log(JSON.stringify({
  pass: true,
  sidewalks: sidewalks.size,
  routes: routesJson.routes.length,
  routePoints,
  routeSegmentsTested,
  c30Probe: {x: -23, z: -96.8, surface: c30Probe.name, y: +c30Probe.y.toFixed(4)},
  plazaPresent: Boolean(plazaMesh),
  interBlockTransitionsVerified: interBlockTransitions.length,
  intraBlockWalksVerified: intraBlockWalks.length,
  seamSamples,
  maxStepMeters: +globalMaxStep.toFixed(4),
}));
