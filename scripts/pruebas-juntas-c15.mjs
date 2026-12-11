// M8-51 · Pasos virtuales entre la banqueta de C15 y sus cinco vecinas de inventario.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Ray, Raycaster, Vector3} from 'three';
import {VISUAL_FIT} from '../public/levantamiento/ajuste-visual-data.js';
import {createWorld} from '../public/levantamiento/world.js';
import {blocked, createCollisionIndex, moveSafely} from '../public/levantamiento/walk-navigation.js';

const root = 'public/levantamiento/';
const registry = JSON.parse(await readFile(root+'cuadras.json'));
const crossings = [
  {to:'C09', start:[5.2,176], end:[-1.5,170]},
  {to:'C14', start:[5,206], end:[-1.5,206]},
  {to:'C16', start:[41.25,219], end:[50.25,219]},
  {to:'C18', start:[47.25,174], end:[65.25,166.75]},
  {to:'C19', start:[28,174], end:[28,168.95]},
];
assert.deepEqual(crossings.map(c=>c.to), registry.blocks.find(b=>b.id==='C15').adjacentBlocks);

const fetchOriginal = globalThis.fetch;
let world;
try {
  globalThis.fetch = async url => ({ok:true,json:async()=>JSON.parse(await readFile(root+url))});
  world = await createWorld('', undefined, 'pilot', {overview:true});
} finally {
  globalThis.fetch = fetchOriginal;
}
world.updateMatrixWorld(true);
const index = createCollisionIndex(world.userData.navigationColliders);

// Triángulos de suelo usados por applyVisualFit, con la misma precisión del BufferAttribute.
const faces = [];
for (const {id,triangles,elevation,elevations} of VISUAL_FIT.surfaces) {
  for (let i=0; i<triangles.length; i+=6) {
    const vertices = [0,2,4].map(k=>new Vector3(
      Math.fround(triangles[i+k]), Math.fround(elevations?.[(i+k)/2]??elevation),
      Math.fround(triangles[i+k+1])
    ));
    const xs=vertices.map(v=>v.x), zs=vertices.map(v=>v.z);
    if (Math.max(...xs)<-2 || Math.min(...xs)>66 || Math.max(...zs)<165 || Math.min(...zs)>220) continue;
    faces.push({id,vertices});
  }
}
const ray = new Ray(new Vector3(), new Vector3(0,-1,0)), hit=new Vector3();
function groundAt(x,z) {
  ray.origin.set(x,2,z);
  let highest=null;
  for (const face of faces) {
    if (ray.intersectTriangle(...face.vertices,false,hit) && (!highest || hit.y>highest.y))
      highest={id:face.id,y:hit.y};
  }
  return highest;
}

// En las juntas, la calzada y la banqueta de ajuste visual pueden dejar al descubierto
// su base. En esos puntos verifica soporte físico en las mallas finales de createWorld.
const baseProbe=new Raycaster(new Vector3(), new Vector3(0,-1,0), 0, .65);
function underlyingSupport(x,z) {
  baseProbe.ray.origin.set(x,.35,z);
  const hit=baseProbe.intersectObject(world,true).find(h=>h.face && h.face.normal.y>.65);
  return hit ? {id:'base', y:hit.point.y,mesh:hit.object.name} : null;
}

function cross(from,to,start,end) {
  const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
  const steps=Math.ceil(length/.02), surfaces=[], uncovered=[];
  const dx=(end[0]-start[0])/length,dz=(end[1]-start[1])/length;
  let actor=null, maxStep=0;
  for (let i=0; i<=steps; i++) {
    const x=start[0]+(end[0]-start[0])*i/steps, z=start[1]+(end[1]-start[1])*i/steps;
    let ground=groundAt(x,z) || underlyingSupport(x,z);
    if (!ground) {
      // generar-ajuste-visual.py conserva una separación de 0.02 m junto al vial.
      // La caminata usa y=.08 como respaldo cuando su rayo central no toca suelo.
      // Comprueba las dos superficies de apoyo próximas y registra cada caso.
      const before=groundAt(x-.12*dx,z-.12*dz), after=groundAt(x+.12*dx,z+.12*dz);
      assert(before && after && before.id!==after.id, 'Hueco ajeno a la junta en '+[x,z]);
      ground={id:'junta',y:.08,mesh:null};
    }
    if(ground.id==='base' || ground.id==='junta') uncovered.push({tipo:ground.id,x:+x.toFixed(4),z:+z.toFixed(4),y:+ground.y.toFixed(4),mesh:ground.mesh});
    if (ground.id!==surfaces.at(-1)) surfaces.push(ground.id);
    const point={x,y:ground.y,z};
    assert(!blocked(index,point),from+' → '+to+' en colisión en '+[x,z]);
    if (actor) {
      const next=moveSafely(index,actor,x-actor.x,z-actor.z);
      assert(Math.hypot(next.x-x,next.z-z)<1e-6, 'desvío respecto al paso');
      maxStep=Math.max(maxStep,Math.abs(actor.y-point.y));
    }
    actor=point;
  }
  assert.equal(surfaces[0],from);
  assert.equal(surfaces.at(-1),to);
  assert(surfaces.includes('vial'));
  assert(maxStep<=.28,'escalón superior al admitido por caminata');
  return {from,to,start,end,meters:+length.toFixed(3),samples:steps+1,surfaces,muestrasDeJunta:uncovered,maxStepMeters:+maxStep.toFixed(4)};
}
const results=crossings.flatMap(({to,start,end})=>[cross('C15',to,start,end),cross(to,'C15',end,start)]);
console.log(JSON.stringify({coordinateSystem:'X este, Z sur, metros locales',results},null,2));
