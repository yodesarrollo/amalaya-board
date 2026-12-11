// La captura instrumentada del visor se incluye en la entrega. Usar su JSON de cajas y entrada.
// Desde la raíz: node scripts/c11-juntas-p113.mjs cajas.json entrada-bavispe.json recuento-cajas-tramo.txt marcha-ida-vuelta.json salida.json
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {createCollisionIndex, moveSafely, blocked, safeSpawn} from '../public/levantamiento/walk-navigation.js';

const [colliderPath, entryPath, countPath, continuationPath, output] = process.argv.slice(2);
assert(colliderPath && entryPath && countPath && continuationPath && output);
const bytes = readFileSync(colliderPath);
const raw = JSON.parse(bytes);
const entry = JSON.parse(readFileSync(entryPath));
const {bounds} = entry;
const expected = Number(readFileSync(countPath,"utf8"));
assert.equal(raw.length,expected);
assert(expected > 0 && expected <= entry.colliders);
const point = a => ({x:a[0],y:a[1],z:a[2]});
const colliders = raw.map(([lo,hi])=>({min:point(lo),max:point(hi)}));
const index = createCollisionIndex(colliders);
const observation = JSON.parse(readFileSync('public/levantamiento/visor/data/amalaya-observations.json')).points.find(p=>p.id==='P113');
const original = {x:(observation.lng+110.9547151)*97200, y:.08, z:(29.076115-observation.lat)*110950};
const start = safeSpawn(index, original, bounds);
assert(start && !blocked(index,start));
const route = [[start.x,start.z],[-100.56,102.84],[-131.92,112.12],[-134.48,114.68],
  [-134.48,115.96],[-128.4,180.92],[-90.32,177.4],[-90,176.95]];

// The capture includes all AABBs touching the rectangular area and the full camera/actor height range.
// Require the swept 0.23 m body to remain inside that window and the actual navigation bounds.
const windowXZ = [-148,81,-42,237], radius = .23;
assert(route.every(([x,z])=>x>=windowXZ[0]+radius && x<=windowXZ[2]-radius &&
  z>=windowXZ[1]+radius && z<=windowXZ[3]-radius &&
  x>=bounds.minX && x<=bounds.maxX && z>=bounds.minZ && z<=bounds.maxZ));
function intersectsSegment(a,b,c) {
  if(c.max.y<.10 || c.min.y>1.86) return false;
  let enter=0,exit=1;
  for(const [i,axis] of ['x','z'].entries()){
    const low=c.min[axis]-radius, high=c.max[axis]+radius, delta=b[i]-a[i];
    if(Math.abs(delta)<1e-12){
      if(a[i]<low || a[i]>high) return false;
    }else{
      const t1=(low-a[i])/delta,t2=(high-a[i])/delta;
      enter=Math.max(enter,Math.min(t1,t2));
      exit=Math.min(exit,Math.max(t1,t2));
      if(enter>exit) return false;
    }
  }
  return true;
}
function walk(waypoints){
  let actor={x:waypoints[0][0],y:.08,z:waypoints[0][1]};
  assert(!blocked(index,actor));
  const legs=[];
  for (const [i,b] of waypoints.slice(1).entries()){
    const a=waypoints[i];
    const dx=b[0]-actor.x, dz=b[1]-actor.z;
    const next=moveSafely(index,actor,dx,dz,bounds);
    const error=Math.hypot(next.x-b[0],next.z-b[1]);
    const hits=colliders.filter(c=>intersectsSegment(a,b,c)).length;
    assert(error<1e-6 && hits===0, 'Segmento bloqueado '+i);
    legs.push({longitud_m:Math.hypot(dx,dz),subpasos:Math.ceil(Math.hypot(dx,dz)/.1),
      desvio_m:error,bloqueos_barrido:hits});
    actor=next;
  }
  return {tramos:legs,llegada_xz:[actor.x,actor.z],longitud_m:legs.reduce((n,l)=>n+l.longitud_m,0)};
}
const continued = JSON.parse(readFileSync(continuationPath));
assert.deepEqual(continued.itinerario_xz[0],route.at(-1));
const endToEnd = [...route, ...continued.itinerario_xz.slice(1)];
assert(endToEnd.every(([x,z])=>x>=windowXZ[0]+radius && x<=windowXZ[2]-radius && z>=windowXZ[1]+radius && z<=windowXZ[3]-radius));
const h = p=>createHash('sha256').update(p).digest('hex');
const result = {fuente:'AABB del visor servido. P113 de su catálogo y safeSpawn/moveSafely del repositorio.',
  ancla:observation,referencia_xz:[original.x,original.z],referencia_en_colision:blocked(index,original),
  llegada_segura_xz:[start.x,start.z],ajuste_entrada_m:Math.hypot(start.x-original.x,start.z-original.z),
  entrada_bavispe_sha256:h(readFileSync(entryPath)),colisiones_capturadas:raw.length,
  colisiones_totales_visor:entry.colliders, colisiones_sha256:h(bytes),
  ventana_xz:windowXZ, intervalo_y:[.10,1.86], radio_barrido_m:radius, limites_visor:bounds,
  itinerario_xz:route,ida:walk(route),vuelta:walk([...route].reverse()),
  P113_Bavispe:{itinerario_xz:endToEnd,ida:walk(endToEnd),vuelta:walk([...endToEnd].reverse())},
  alcance:'Movimiento simulado sobre los colisionadores reales del visor. Inicia y regresa al pie libre de P113. El punto de foto queda dentro de una colisión. La distinción entre pavimentos y suelo sin clasificar se calcula por separado; la salida de la manzana no constituye un acceso acreditado en campo.'};
writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log('P113 y borde C10, longitud por sentido:',result.ida.longitud_m);
