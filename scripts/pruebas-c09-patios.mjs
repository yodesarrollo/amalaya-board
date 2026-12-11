// M8-49: check the ACTUAL overview triangles, excluding the optional project overlay.
// From repository root: node scripts/pruebas-c09-patios.mjs [URL of public root]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {SHEET_PLANS} from '../public/levantamiento/sheet-plan-data.js';
import {C09_95} from '../public/levantamiento/c09-95-data.js';

const base = process.argv[2];
async function get(path) {
  if (!base) return readFile('public/' + path.split('?')[0]);
  const response = await fetch(new URL(path, base.endsWith('/') ? base : base + '/'));
  assert(response.ok, response.status + ' ' + path);
  return Buffer.from(await response.arrayBuffer());
}
const meta = JSON.parse(await get('levantamiento/modelo-ligero.json'));
const bin = await get(meta.url);
const sha256 = createHash('sha256').update(bin).digest('hex');
assert.equal(sha256.slice(0, 12), meta.version);
assert.equal(bin.length, meta.triangles * 20);
const pool = C09_95.buildings[0];
const patios = [pool, ...SHEET_PLANS.filter(p => ['D2-06', 'D2-07', 'D2-10'].includes(p.id))];
assert.equal(patios.length, 4);
const cross = ([ax, az], [bx, bz]) => ax * bz - az * bx;
const signedArea = ring => ring.reduce((s, p, i) => s + cross(p, ring[(i + 1) % ring.length]), 0) / 2;
const area = ring => Math.abs(signedArea(ring));
// Sutherland–Hodgman. Positive margin keeps each edge inside the declared patio.
// The audit leaves 20 cm around the perimeter for wall faces and 5 cm quantization.
function clip(subject, convexRing, margin = 0) {
  let result = subject;
  const orientation = Math.sign(signedArea(convexRing));
  for (let i = 0; i < convexRing.length && result.length; ++i) {
    const a = convexRing[i], b = convexRing[(i + 1) % convexRing.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    const side = p => orientation * (dx * (p[1] - a[1]) - dz * (p[0] - a[0])) / length - margin;
    const next = [];
    let p = result.at(-1), d = side(p);
    for (const q of result) {
      const e = side(q);
      if ((d < 0) !== (e < 0)) {
        const f = d / (d - e);
        next.push([p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]);
      }
      if (e >= 0) next.push(q);
      p = q; d = e;
    }
    result = next;
  }
  return result;
}
const water = pool.yardSurface.points;
const top = 0.10; // 0.05 m slab base + 0.035 m depth, rounded to the 5 cm grid.
const shade = 0.68 + 0.32 / 1.074;
const rgb = pool.yardSurface.color.slice(1).match(/../g);
const waterColor = '#' + rgb.map(c => Math.round(parseInt(c, 16) * shade).toString(16).padStart(2, '0')).join('');
const margin = 0.20;
const inspected = patios.map(p => {
  assert.equal(p.holes.length, 1, p.id);
  const ring = p.holes[0];
  return {id:p.id, ring, areaInterior_m2:area(clip(ring, ring, margin)), carasSuperiores:0, coberturaSumada_m2:0};
});
let waterArea = 0;
const waterPolygons = [];
for (let i = 0; i < meta.actualTriangles; ++i) {
  const off = i * 20;
  const v = Array.from({length:3}, (_, j) => Array.from({length:3}, (_, k) =>
    meta.scale * bin.readInt16LE(off + j * 6 + k * 2)));
  const flat = v.map(([x, , z]) => [x, z]);
  if (area(flat) < 1e-8) continue;
  const color = meta.palette[bin.readUInt16LE(off + 18)];
  if (color === waterColor && v.every(p => Math.abs(p[1] - top) < 1e-7)) {
    const clipped = clip(flat, water);
    const areaWater = area(clipped);
    if (areaWater > 1e-7) {waterArea += areaWater; waterPolygons.push(clipped); }
  }
  if (Math.max(...v.map(p => p[1])) <= 1) continue;
  for (const p of inspected) {
    const enclosed = area(clip(flat, p.ring, margin));
    if (enclosed > 1e-7) {p.carasSuperiores++; p.coberturaSumada_m2 += enclosed;}
  }
}
for (const p of inspected) assert.equal(p.carasSuperiores, 0, p.id + ': área de patio interceptada por superficie elevada');
assert.equal(waterPolygons.length, 2, 'Dos caras en la tapa de agua con el color y la altura del modelo');
const overlapWater = area(clip(waterPolygons[0], waterPolygons[1]));
assert(overlapWater < 1e-6, 'Las dos caras de la alberca no se solapan');
assert(Math.abs(waterArea - overlapWater - area(water)) < 1e-6, 'Área completa de la superficie azul');
console.log(JSON.stringify({
  fuente:base || 'copia local', sha256, mundoActual:meta.actualTriangles, conProyecto:meta.triangles,
  margenInterior_m:margin, alturaDeCorte_m:1, patios:inspected.map(({ring, ...p}) => p),
  alberca:{id:pool.id, color:waterColor, alturaCuantizada_m:top, triangulosSuperiores:waterPolygons.length, superficie_m2:waterArea}
}, null, 2));
