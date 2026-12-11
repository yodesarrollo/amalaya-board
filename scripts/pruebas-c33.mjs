// C33 · comprueba la planta de inventario y los remates en la malla del tablero.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Ray, Raycaster, Vector3} from 'three';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';
import {SHEET_PLANS} from '../public/levantamiento/sheet-plan-data.js';
import {crearMundoLigero} from './mundo-ligero.mjs';

// Firma de [points, holes, heightMeters] del inventario congelado en 0835523.
const footprints = {
  'A1-01':'89b0073fea5f7e12850abc3acd2a3e095a2ccc45d6ea909f0d9f26d442e0df60',
  'A1-04':'4122631b08bf6c48a1f942fee97b2662264305ae1123f9a3884eb8686539438d',
};
const buildings = CUADRA_DETAILS.filter(k => k.block === 'C33').flatMap(k => k.buildings);
assert.deepEqual(buildings.map(b => b.id).sort(), Object.keys(footprints));

const {world} = await crearMundoLigero();
world.updateMatrixWorld(true);
const roofIds = ['H74-R01','H74-R02'];
const prefix = 'Paramento · cubierta H74-R';
let panels = 0;
const ownersById = new Map();
for (const building of buildings) {
  const id = building.id;
  const register = SHEET_PLANS.find(b => b.id === id);
  const signature = createHash('sha256')
    .update(JSON.stringify([register.points, register.holes, register.heightMeters])).digest('hex');
  assert.equal(signature, footprints[id], id + ': inventario 0835523');
  assert.deepEqual(building.points, register.points, id + ': planta del módulo');
  assert.deepEqual(building.holes, register.holes, id + ': vacíos del módulo');
  assert.equal(building.height, register.heightMeters, id + ': altura heredada');

  const owners = [];
  world.traverse(o => { if (o.userData.frontageId && o.userData.buildingId === id) owners.push(o); });
  assert.equal(owners.length, 1, id + ': propietario único del modelo construido');
  const owner = owners[0];
  ownersById.set(id, owner);
  assert.deepEqual(owner.userData.fittedPlan, {points:register.points, holes:register.holes},
    id + ': planta efectiva del propietario');
  const emitted = [];
  owner.traverse(o => { if (o.isMesh && o.name.startsWith(prefix)) emitted.push(o); });
  const caps = building.hippedCaps || [];
  assert.deepEqual(caps.map(r => r.id), id === 'A1-01' ? roofIds : [], id + ': identidad de los remates');
  assert.equal(emitted.length, caps.length * 5, id + ': cuatro faldones y una corona por remate');

  for (const cap of caps) {
    const base = building.height + .05;
    const lower = cap.corners.map(([x,z]) => new Vector3(x,base,z));
    const upper = cap.crown.map(([x,z]) => new Vector3(x,base + cap.rise,z));
    const quads = lower.map((point,i) => {
      const j = (i + 1) % 4;
      return {name:'faldón ' + (i+1), vertices:[point,lower[j],upper[j],upper[i]]};
    });
    quads.push({name:'corona', vertices:upper});
    for (const quad of quads) {
      const label = 'Paramento · cubierta ' + cap.id + ' ' + quad.name;
      const mesh = emitted.find(o => o.name === label);
      assert.ok(mesh, label + ': ausente');
      const {index,attributes:{position}} = mesh.geometry;
      assert.equal(index ? index.count : position.count, 6, label + ': dos triángulos');
      const seen = new Set();
      for (let t = 0; t < 6; t += 3) {
        const [a,b,c] = [0,1,2].map(j => {
          const v = new Vector3().fromBufferAttribute(position,index ? index.getX(t+j) : t+j)
            .applyMatrix4(mesh.matrixWorld);
          const matched = quad.vertices.findIndex(p => p.distanceTo(v) < .0001);
          assert.ok(matched >= 0, label + ': vértice fuera del faldón o de su cota');
          seen.add(matched);
          return v;
        });
        assert.ok(b.sub(a).cross(c.sub(a)).y > .0001, label + ': triángulo degenerado o invertido');
      }
      assert.equal(seen.size, 4, label + ': trapecio completo');
      panels++;
    }
  }
}
// El almacén de caras del teléfono lleva el frente perforado, sus cierres
// retranqueados y los salientes. Intersectar ambas mallas revela oclusiones.
const palace = buildings.find(building => building.id === 'A1-01');
const south = palace.facades.find(face => face.edge === 4);
const [a,b] = palace.points.slice(4,6);
const length = Math.hypot(b[0]-a[0], b[1]-a[1]);
const along = [(b[0]-a[0])/length,(b[1]-a[1])/length];
const out = [along[1],-along[0]];
assert.ok(out[1] > .98, 'Serdán queda al sur de la arista 4');
const position = (x,y,depth) => new Vector3(a[0]+x*along[0]+depth*out[0],
  y+.05,a[1]+x*along[1]+depth*out[1]);
const facingWall = new Vector3(-out[0],0,-out[1]);
const bytes = await readFile('public/levantamiento/modelo-ligero.bin');
const area = {minX:Math.min(a[0],b[0])-2,maxX:Math.max(a[0],b[0])+2,
  minZ:Math.min(a[1],b[1])-2,maxZ:Math.max(a[1],b[1])+2};
const triangles = [];
const meta = JSON.parse(await readFile('public/levantamiento/modelo-ligero.json','utf8'));
for(let offset=0;offset<bytes.length;offset+=20){
  const vertices = [0,6,12].map(v => new Vector3(
    bytes.readInt16LE(offset+v)*meta.scale,
    bytes.readInt16LE(offset+v+2)*meta.scale,
    bytes.readInt16LE(offset+v+4)*meta.scale));
  if(vertices.every(v=>v.x>=area.minX&&v.x<=area.maxX&&v.z>=area.minZ&&v.z<=area.maxZ))
    triangles.push(vertices);
}
function recessed(model, x, y) {
  const origin = position(x,y,2.5);
  if(model==='detallado'){
    const [hit] = new Raycaster(origin,facingWall,0,3.2)
      .intersectObject(ownersById.get('A1-01'),true);
    return hit ? 2.5-hit.distance : null;
  }
  const ray = new Ray(origin,facingWall), hit = new Vector3();
  let nearest = Infinity;
  for(const tri of triangles)
    if(ray.intersectTriangle(...tri,false,hit)) nearest=Math.min(nearest,hit.distanceTo(origin));
  return nearest < 3.2 ? 2.5-nearest : null;
}

const arcade = south.bays.filter(bay => !bay.rect);
const high = south.bays.filter(bay => bay.rect && bay.b > 3);
assert.equal(arcade.length,5);
assert.equal(high.length,7);
const results={};
for(const model of ['detallado','ligero']){
  for(const bay of arcade){
    const centre = recessed(model,bay.x+.22,bay.b+bay.h-.18);
    const shoulder = recessed(model,bay.x+.42*bay.w,bay.b+bay.h-.18);
    assert(centre !== null && centre < -.16, model+': arco con fondo real');
    assert(shoulder !== null && shoulder > -.10, model+': hombro macizo identifica el medio punto');
  }
  for(const bay of high){
    const glass = recessed(model,bay.x+.18,bay.b+bay.h*.45);
    assert(glass !== null && glass < -.06, model+': registro superior con cierre tras el paño');
  }
  const canopy = recessed(model,length/2+1.2,3.07);
  const crown = recessed(model,length/2,6.39);
  const pier = recessed(model,length/2-12.25,6.60);
  assert(canopy > 1.22, model+': marquesina con vuelo');
  assert(crown > .30 && pier > .30, model+': coronamiento y remate de la pilastra');
  results[model]={arcos:arcade.length,vanosSuperiores:high.length,
    vueloMarquesinaM:+canopy.toFixed(3),salienteCoronamientoM:+crown.toFixed(3)};
}
console.log(JSON.stringify({pass:true,edificios:buildings.length,remates:roofIds.length,
  caras:panels,triangulosRemates:panels*2,arista4:results}));
