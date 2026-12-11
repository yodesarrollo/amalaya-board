// Desde la raíz: node scripts/c11-juntas-marcha.mjs escena-C11.json recibo.json
// La escena se extrae con scripts/exportar-c11-revision.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {blocked, createCollisionIndex, moveSafely} from '../public/levantamiento/walk-navigation.js';
const [scenePath, output] = process.argv.slice(2);
assert(scenePath && output, 'Indica escena C11 y archivo de recibo');
const bytes = await readFile(scenePath);
const scene = JSON.parse(bytes);
const point = ([x, y, z]) => ({x, y, z});
const colliders = scene.colliders.map(c => ({min:point(c.min), max:point(c.max), owner:c.owner}));
const index = createCollisionIndex(colliders);
const [x0,z0,x1,z1] = scene.bbox;
const radius = .23;
const walkHeights = [.025, .09]; // cubre niveles de calzada y banqueta
const photo = JSON.parse(await readFile('public/levantamiento/evidence/D1-12/20261029-ola1/paquete.json'));
const streetView = photo.sources.find(s => s.panoId === 'wCAjZTaNz6Qt4POhDordqw' || JSON.stringify(s).includes('wCAjZTaNz6Qt4POhDordqw'));
assert(streetView && JSON.stringify(streetView).includes('29.0740423') && JSON.stringify(streetView).includes('-110.9557832'));
const anchor = [(-110.9557832 + 110.9547151) * 97200, (29.076115 - 29.0740423) * 110950];
const route = [[-90,176.95],[-90,182.32],[-68,180.11],[-63,180.11],[-63,203],[-64.7,229.2],anchor];
assert(route.every(([x,z]) => x>=x0+radius && x<=x1-radius && z>=z0+radius && z<=z1-radius));

// Exact intersection of a segment with a closed axis-aligned rectangle including contact.
function intersectsSegment(a, b, c) {
  let enter = 0, exit = 1;
  for (const [i, axis] of ['x','z'].entries()) {
    const lo = c.min[axis] - radius, hi = c.max[axis] + radius, delta = b[i] - a[i];
    if (Math.abs(delta)<1e-12) {
      if (a[i]<lo || a[i]>hi) return false;
    } else {
      const t = (lo - a[i]) / delta, u = (hi - a[i]) / delta;
      enter = Math.max(enter, Math.min(t,u));
      exit = Math.min(exit, Math.max(t,u));
      if (enter>exit) return false;
    }
  }
  return true;
}
function walk(points) {
  let actor = {x:points[0][0], y:.08, z:points[0][1]};
  assert(!blocked(index,actor));
  const legs = [];
  for (const [i,b] of points.slice(1).entries()) {
    const a = points[i], length = Math.hypot(b[0]-a[0],b[1]-a[1]);
    const swept = colliders.filter(c => c.max.y>=walkHeights[0]+.17 && c.min.y<=walkHeights[1]+1.74
      && intersectsSegment(a,b,c));
    const next = moveSafely(index, actor, b[0]-a[0], b[1]-a[1]);
    const error = Math.hypot(b[0]-next.x,b[1]-next.z);
    assert.equal(swept.length,0,'El corredor continuo toca un colisionador');
    assert(error<1e-6, 'moveSafely desvió al caminante');
    legs.push({desde:a,hasta:b,longitud_m:length,subpasos_moveSafely:Math.ceil(length/.1),
      bloqueos_barrido:swept.length,error_final_m:error});
    actor = next;
  }
  return {tramos:legs,longitud_m:legs.reduce((n,x)=>n+x.longitud_m,0),
    error_llegada_m:legs.at(-1).error_final_m};
}
const receipt = {origen:'Banqueta del borde sur de 25/C10',
  destino:'Ancla histórica del frente Bavispe de 89/D1-12; calzada de 26/C11',
  itinerario_xz:route, fuente:'createWorld / navigationColliders. Recorte bbox en metros', bbox:scene.bbox,
  escena_sha256:createHash('sha256').update(bytes).digest('hex'),world_sha256:scene.worldSha256,
  colisionadores_en_recorte:colliders.length,radio_m:radius, altura_pies_moveSafely_m:.08,
  altura_pies_barrido_continuo_m:walkHeights,intervalo_personaje_sobre_pies_m:[.17,1.74],
  ida:walk(route),vuelta:walk([...route].reverse()),
  limites:'Simulación de marcha con el controlador del mundo. El tramo comienza en la banqueta de C10. P113 queda fuera del recorte. No mide tránsito, rampas ni condiciones actuales de campo.'};
await writeFile(output,JSON.stringify(receipt,null,2)+'\n');
console.log('Recorridos completos por sentido, metros:',receipt.ida.longitud_m,receipt.vuelta.longitud_m);
