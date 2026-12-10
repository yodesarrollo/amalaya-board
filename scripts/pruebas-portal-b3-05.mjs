// Inspect the decoded phone geometry from the Abasolo side. All dimensions and
// colours below are expectations for the model; the panorama supplies no survey.
import assert from 'node:assert/strict';
import {Ray, Vector3} from 'three';
import {C28_51} from '../public/levantamiento/c28-51-data.js';

export function comprobarPortalC28(bytes, meta) {
  const section = C28_51.buildings[0].sections.find(s => s.part === '51-esquina');
  const [a, b] = section.points;
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tangent = new Vector3((b[0] - a[0]) / length, 0, (b[1] - a[1]) / length);
  const outward = new Vector3(tangent.z, 0, -tangent.x);
  const localPoint = (along, height, depth) => new Vector3(a[0], .05 + height, a[1])
    .addScaledVector(tangent, along).addScaledVector(outward, depth);

  // Keep triangles from all objects in the area so nearer walls can hide a detail.
  const ends = [localPoint(2.4, 2, 0), localPoint(15, 2, 0)];
  const nearby = [];
  for (let offset = 0; offset < bytes.length; offset += 20) {
    const coords = Array.from({length: 9}, (_, k) => bytes.readInt16LE(offset + 2 * k) * meta.scale);
    if ([0, 2].some(axis => {
      const bounds = ends.map(p => axis === 0 ? p.x : p.z);
      const values = [coords[axis], coords[3 + axis], coords[6 + axis]];
      return Math.max(...values) < Math.min(...bounds) - 3 || Math.min(...values) > Math.max(...bounds) + 3;
    })) continue;
    const points = [0, 3, 6].map(i => new Vector3().fromArray(coords, i));
    nearby.push({points, color: meta.palette[bytes.readUInt16LE(offset + 18)]});
  }

  const ray = new Ray(new Vector3(), outward.clone().negate());
  const hit = new Vector3();
  function firstSurface(x, y) {
    ray.origin.copy(localPoint(x, y, 1.0));
    let distance = 1.5, color;
    for (const triangle of nearby) {
      if (!ray.intersectTriangle(...triangle.points, false, hit)) continue;
      const depth = hit.distanceTo(ray.origin);
      if (depth < distance) { distance = depth; color = triangle.color; }
    }
    assert(color, `B3-05: sin superficie frente a Abasolo en ${x}, ${y}`);
    return {color, depth: 1 - distance};
  }
  const firstColor = (x, y) => firstSurface(x, y).color;

  // The binary stores palette colours after directional shading of each face.
  const shade = .68 + .32 * Math.abs((outward.x * -.3 + outward.z * .25) / 1.074);
  const shaded = hex => '#' + [16, 8, 0].map(shift =>
    Math.round(((hex >> shift) & 255) * shade).toString(16).padStart(2, '0')).join('');
  const stone = shaded(0x948a7b), blue = shaded(0x86b4dd);
  const backing = shaded(0x26333b), iron = shaded(0x79898e);

  for (const y of [2.60, 2.88, 3.16]) {
    for (let i = 0; i <= 100; i++) {
      const x = 1.41 + 1.98 * i / 100;
      assert.equal(firstColor(x, y), stone, `B3-05: interrupción del dintel de Abasolo en ${x}, ${y}`);
    }
  }
  assert.equal(firstColor(2.4, .85), blue, 'B3-05: puerta azul bajo el paño enrejado');

  // Two rows through the inset must show five separate strips of iron and open
  // intervals over the darker backing; a solid panel of either colour fails.
  for (const y of [1.41, 1.82]) {
    const runs = [];
    for (let i = 0; i <= 96; i++) {
      const x = 2.02 + .76 * i / 96;
      const color = firstColor(x, y);
      assert([iron, backing].includes(color), `B3-05: paño de la puerta tapado en ${x}, ${y}`);
      if (runs.at(-1)?.color !== color) runs.push({color, from: x, to: x});
      else runs.at(-1).to = x;
    }
    assert.equal(runs.length, 11, 'B3-05: la reja conserva cinco barrotes separados');
    for (const [index, run] of runs.entries()) {
      assert.equal(run.color, index % 2 ? iron : backing);
      assert(run.to - run.from >= .023, 'B3-05: banda de la reja sin ancho frontal legible');
    }
  }

  // Four sides of each frame, one rail, three upright bars and four exposed
  // cells: probe the exported bands from the street independently at each bay.
  const frameColor = shaded(0xdcdbd5), grilleColor = shaded(0xacb5b5), paneColor = shaded(0x2d3336);
  for (const x of [7.7, 15]) {
    const check = (dx, y, color, depth) => {
      const seen = firstSurface(x + dx, y);
      assert.equal(seen.color, color, `B3-05: color de ventana ${x} desplazado en ${dx}, ${y}`);
      // 5 cm world grid; the facade-normal projection moves by at most ~2.7 cm.
      assert(Math.abs(seen.depth - depth) < .029, `B3-05: relieve de ventana ${x} en ${dx}, ${y}: ${seen.depth}`);
    };
    for (const dx of [-.48, 0, .48]) {
      check(dx, 1.03, frameColor, .015);
      check(dx, 3.02, frameColor, .015);
    }
    for (const y of [1.32, 2.05, 2.76]) {
      check(-.72, y, frameColor, .015);
      check(.72, y, frameColor, .015);
    }
    for (const dx of [-.325, 0, .325]) {
      check(dx, 1.52, grilleColor, .14);
      check(dx, 2.67, grilleColor, .14);
    }
    for (const dx of [-.49, -.16, .16, .49]) {
      check(dx, 1.52, paneColor, .06);
      check(dx, 2.28, grilleColor, .145);
      check(dx, 2.67, paneColor, .06);
    }
  }
  console.log('B3-05: ambas ventanas observadas de Abasolo conservan marco, tres barrotes, travesaño y fondo en el binario ligero.');
  console.log('B3-05: dintel continuo, puerta azul y cinco barrotes separados en el binario ligero.');
}
