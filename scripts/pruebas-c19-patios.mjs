// Sondeos verticales localizados sobre la aérea Esri de C19, en metros del visor.
// Se comprueba la capa «actual» completa del binario, incluidos los volúmenes OSM.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';

const dir = 'public/levantamiento';
const meta = JSON.parse(await readFile(dir + '/modelo-ligero.json', 'utf8'));
const binary = await readFile(dir + '/modelo-ligero.bin');
const version = createHash('sha256').update(binary).digest('hex').slice(0, 12);
assert.equal(version, meta.version);
assert.equal(binary.length, meta.triangles * 20);
assert(meta.actualTriangles > 0 && meta.actualTriangles <= meta.triangles);

const probes = [
  ['Patio arbolado de 106', 61, 74],
  ['Patio oscuro de 106', 52.5, 85.6],
  ['Pozo de luz de 106', 45.5, 80.7],
  ['Carril al poniente de 106', 30, 73],
  ['Jardín detrás de 104', 21, 88],
  ['Patio oscuro entre 103 y 107', 12, 87],
  ['Explanada al sur de 106', 57, 106],
  ['Estacionamiento sur', 45, 147],
];
const controls = [
  ['Ala oeste de 106', 44.5, 74],
  ['Crujía norte de 106', 52, 62],
];

// La interpolación en XZ encuentra la altura incluso en cubiertas inclinadas.
// Las caras verticales tienen proyección de área cero.
function highestHit(x, z) {
  let height = null;
  for (let i = 0; i < meta.actualTriangles; i++) {
    const coord = k => binary.readInt16LE(i * 20 + k * 2) * meta.scale;
    const ax = coord(0), az = coord(2), bx = coord(3), bz = coord(5), cx = coord(6), cz = coord(8);
    if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx)
        || z < Math.min(az, bz, cz) || z > Math.max(az, bz, cz)) continue;
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-8) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
    const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
    if (Math.min(u, v, 1 - u - v) < -1e-8) continue;
    const y = u * coord(1) + v * coord(4) + (1 - u - v) * coord(7);
    if (height === null || y > height) height = y;
  }
  return height === null ? null : +height.toFixed(4);
}
const offsets = [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]];
function sample(entries, roof) {
  return entries.map(([label, x, z]) => {
    const heights = offsets.map(([dx, dz]) => highestHit(x + dx, z + dz));
    if (roof) assert(heights.every(y => y !== null && y >= 3.3 && y <= 4.7), label + ': ' + heights);
    else assert(heights.every(y => y === null || y <= .5), label + ': ' + heights);
    return {label, x, z, heights};
  });
}
// Comprueba la tapa del volumen representado, independientemente de su uso real.
// Cinco rayos por tapa evitan contar como equipo un pretil que cruza sólo su centro.
const equipment = [];
const c19 = CUADRA_DETAILS.filter(packet => packet.block === 'C19').flatMap(packet => packet.buildings);
for (const building of c19) {
  for (const section of building.sections || [building]) {
    for (const detail of section.roofDetails || []) {
      const expectedHeight = section.height + detail.h;
      const heights = offsets.map(([dx, dz]) => highestHit(detail.x + dx * detail.w, detail.z + dz * detail.d));
      assert(heights.every(y => y !== null && Math.abs(y - expectedHeight) <= meta.scale),
        `${building.id} · equipo en (${detail.x}, ${detail.z}): ${heights}`);
      equipment.push({id: building.id, x: detail.x, z: detail.z, expectedHeight, heights});
    }
  }
}
assert.deepEqual(equipment.reduce((counts, item) => {
  counts[item.id] = (counts[item.id] || 0) + 1;
  return counts;
}, {}), {'C2-12': 15, 'D2-11': 1, 'D2-12': 3});
console.log(JSON.stringify({version, actualTriangles: meta.actualTriangles, offsets, equipment,
  open: sample(probes, false), roofControls: sample(controls, true)}, null, 2));
