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
const sidewalks = new Set();
let plazaMesh = null;
world.traverse(o => {
  if (o.name.startsWith('Plaza Hidalgo · PH-01')) plazaMesh = o;
  if (!o.isMesh) return;
  const swMatch = o.name.match(/^Ajuste visual · sidewalk · (C\d{2})$/);
  if (swMatch) sidewalks.add(swMatch[1]);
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
  rc.ray.origin.set(x, 2, z);
  const hit = rc.intersectObjects(groundMeshes, false).find(h => h.face && h.face.normal.y > 0.5);
  return hit ? {name: hit.object.name, y: hit.point.y} : null;
}

const baseRc = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.8);
function worldSupport(x, z) {
  baseRc.ray.origin.set(x, 0.5, z);
  const hit = baseRc.intersectObject(world, true).find(h => h.face && h.face.normal.y > 0.65);
  return hit ? {name: hit.object.name, y: hit.point.y} : null;
}

// 1. Verificar 4 rutas oficiales R-000..R-003 (37 puntos).
const routesJson = JSON.parse(await readFile(root + 'visor/data/amalaya-routes.json', 'utf8'));
assert.equal(routesJson.routes.length, 4, 'Deben existir 4 rutas oficiales');
let routePoints = 0;
for (const r of routesJson.routes) {
  const pts = r.points.map(p => ({
    id: p.id,
    x: (p.lon + 110.9547151) * 97200,
    z: (29.076115 - p.lat) * 110950,
  }));
  routePoints += pts.length;
  for (const p of pts) {
    assert(!blocked(index, {x: p.x, y: 0.09, z: p.z}), `Punto de ruta bloqueado: ${r.id}/${p.id}`);
    assert(groundHit(p.x, p.z) || worldSupport(p.x, p.z), `Punto de ruta sin soporte: ${r.id}/${p.id}`);
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z);
    if (d > 80) continue;
    const steps = Math.max(4, Math.ceil(d / 0.5));
    let actor = {x: a.x, y: 0.09, z: a.z};
    for (let k = 1; k <= steps; k++) {
      const tx = a.x + (b.x - a.x) * k / steps, tz = a.z + (b.z - a.z) * k / steps;
      const nxt = moveSafely(index, actor, tx - actor.x, tz - actor.z);
      assert(Math.hypot(nxt.x - tx, nxt.z - tz) <= 0.25, `Bloqueo en tramo ${a.id}->${b.id}`);
      actor = nxt;
    }
  }
}

// 2. Cierre explícito de M8-40 en [-23, -96.8] sobre banqueta de C30 + entradas directas Lote 4b.
const c30Probe = groundHit(-23, -96.8);
assert(c30Probe && c30Probe.name === 'Ajuste visual · sidewalk · C30' && Math.abs(c30Probe.y - 0.09) < 0.005,
  'La sonda histórica de M8-40 en [-23, -96.8] debe apoyar sobre sidewalk C30');
assert(!blocked(index, {x: -23, y: 0.09, z: -96.8}), '[-23, -96.8] sin colisión');

for (const [label, x, z, expectPrefix] of [
  ['C32-P01', -127.2346, -86.52, 'Ajuste visual · sidewalk · C32'],
  ['C25-B58', 69.736, -125.087, 'Ajuste visual · sidewalk · C25'],
  ['C25-B57', 117.165, -134.37, 'Ajuste visual · sidewalk · C25'],
]) {
  assert(!blocked(index, {x, y: 0.09, z}), `Entrada directa bloqueada: ${label}`);
  const hit = groundHit(x, z);
  assert(hit && hit.name === expectPrefix, `Entrada directa ${label} sin soporte esperado (${hit?.name})`);
}

// 3. Red de transiciones inter-cuadra aprobadas y entorno de PL-GA.
const transitions = [
  ['C31<->C30', [-23, -105.4], [-23, -96.3]],
  ['C31<->C25', [35, -155], [44, -155]],
  ['C31<->C32', [-93.6, -136], [-105, -136]],
  ['C32<->C01', [-111.636, -89.584], [-109.594, -80.062]],
  ['C32<->C02', [-154.596, -81.413], [-170.906, -67.545]],
  ['C32<->C30', [-99.955, -91.902], [-86.421, -84.654]],
  ['C25<->C24', [151.112, -140.526], [152.537, -133.397]],
  ['C25-acera-Serdan', [69.736, -125.087], [117.165, -134.37]],
  ['C30<->C20', [25, 13.2], [25, 21.0]],
  ['C20<->C22', [69.8, 16.7], [74.2, 16.7]],
  ['C21<->C23', [116.6, 7.4], [122.9, 6.9]],
  ['C23<->C24', [179.0, -44.6], [179.1, -48.1]],
  ['C23<->C28', [182.7, 3.9], [187.2, 3.4]],
  ['C24<->C26', [163.5, -135.6], [157.9, -141.8]],
  ['C26<->C27', [232, -156.5], [231.1, -149.3]],
  ['C04<->C05', [-206.8, 108.6], [-193.6, 111]],
  ['C05<->C06', [-147.0, 111.6], [-134.5, 107.6]],
  ['C06<->C08', [-99, 65], [-95.3, 64]],
  ['C08<->C09', [-10, 71.3], [-7, 76.8]],
  ['C09<->C10', [-51.1, 89.3], [-56.7, 90.3]],
  ['C14<->C15', [-1, 241], [4.1, 242.5]],
  ['C15<->C16', [37.1, 250], [43.1, 249.9]],
  ['C16<->C17', [81, 259.1], [85.1, 261]],
  ['C18<->C29', [167.7, 26.1], [173.1, 25.3]],
];

let globalMaxStep = 0;
let seamSamples = 0;
for (const [name, a, b] of transitions) {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / dist, dz = (b[1] - a[1]) / dist;
  const steps = Math.max(8, Math.ceil(dist / 0.25));
  let actor = {x: a[0], y: 0.09, z: a[1]};
  let prevY = null;
  for (let i = 0; i <= steps; i++) {
    const x = a[0] + (b[0] - a[0]) * i / steps, z = a[1] + (b[1] - a[1]) * i / steps;
    assert(!blocked(index, {x, y: 0.09, z}), `Colisión en transición ${name} @ [${x.toFixed(2)}, ${z.toFixed(2)}]`);
    let hit = groundHit(x, z) || worldSupport(x, z);
    if (!hit) {
      const before = groundHit(x - 0.2 * dx, z - 0.2 * dz) || worldSupport(x - 0.2 * dx, z - 0.2 * dz);
      const after = groundHit(x + 0.2 * dx, z + 0.2 * dz) || worldSupport(x + 0.2 * dx, z + 0.2 * dz);
      assert(before && after, `Hueco de suelo sin soporte vecino en ${name} @ [${x.toFixed(2)}, ${z.toFixed(2)}]`);
      hit = {name: 'junta', y: 0.08};
      seamSamples++;
    }
    if (prevY !== null) {
      const step = Math.abs(hit.y - prevY);
      globalMaxStep = Math.max(globalMaxStep, step);
      assert(step <= 0.12, `Desnivel excesivo (${step.toFixed(3)} m) en ${name}`);
    }
    prevY = hit.y;
    if (i > 0) {
      const nxt = moveSafely(index, actor, x - actor.x, z - actor.z);
      assert(Math.hypot(nxt.x - x, nxt.z - z) <= 0.05, `moveSafely bloqueado en ${name}`);
      actor = nxt;
    }
  }
}

console.log(JSON.stringify({
  pass: true,
  sidewalks: sidewalks.size,
  routes: routesJson.routes.length,
  routePoints,
  c30Probe: {x: -23, z: -96.8, surface: c30Probe.name, y: +c30Probe.y.toFixed(4)},
  plazaPresent: Boolean(plazaMesh),
  transitionsVerified: transitions.length,
  seamSamples,
  maxStepMeters: +globalMaxStep.toFixed(4),
}));
