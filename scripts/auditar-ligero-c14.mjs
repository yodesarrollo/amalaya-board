// Desde la raíz: node scripts/auditar-ligero-c14.mjs > c14-binario.json
// Cruza coordenadas y color horneado con el binario de publicación, que no incluye IDs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {Color, ShapeUtils, Vector2, Vector3} from 'three';
import {crearMundoLigero} from './mundo-ligero.mjs';
import {lodTriangles} from './lod-ligero.mjs';
import {C14_94} from '../public/levantamiento/c14-94-data.js';

const base = 'public/levantamiento';
const [bytes, meta, {world}] = await Promise.all([
  readFile(base + '/modelo-ligero.bin'),
  readFile(base + '/modelo-ligero.json', 'utf8').then(JSON.parse),
  crearMundoLigero(base)
]);
const sha256 = createHash('sha256').update(bytes).digest('hex');
assert.equal(sha256.slice(0, 12), meta.version);
assert.equal(bytes.length, meta.triangles * 20);
assert.equal(meta.scale, 0.05);
const index = new Map();
const faces = [];
const signature = (coords, color) => [0, 3, 6]
  .map(i => coords.slice(i, i + 3).join(',')).sort().join(';') + ';' + color;
for (let i = 0; i < meta.actualTriangles; i++) {
  const q = Array.from({length:9}, (_,j) => bytes.readInt16LE(20*i + 2*j));
  const color = meta.palette[bytes.readUInt16LE(20*i + 18)];
  const key = signature(q, color);
  assert(!index.has(key), 'Cara duplicada en el mundo actual');
  index.set(key, i);
  faces.push(q.map(x => x * meta.scale));
}
function lookup(vs, hex) {
  const normal = vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0]));
  const length = normal.length();
  if (length < 0.005) return;
  const shade = 0.68 + 0.32 * Math.abs((-0.3 * normal.x + normal.y + 0.25 * normal.z) / (length * 1.074));
  const color = '#' + [16, 8, 0].map(s => Math.round(((hex >> s) & 255) * shade).toString(16).padStart(2, '0')).join('');
  return index.get(signature(vs.flatMap(p => p.toArray().map(v => Math.round(v / meta.scale))), color));
}
const ids = ['D2-16', 'D2-17', 'D2-18', 'D2-19', 'D2-20'];
const buildings = {};
const windows = [];
const ownerIndices = {};
const decoratedWalls = [];
const ownership = new Map();
const roofFaces = [];
const equipment = C14_94.buildings[0].sections.flatMap(s => s.roofDetails.map(d => ({...d, part:s.part, faces:new Set()})));
const equipmentColors = new Set(equipment.map(e => e.color));
world.updateMatrixWorld(true);
for (const id of ids) {
  const owners = [];
  world.traverse(o => { if (o.userData.buildingId === id && o.userData.liteLod) owners.push(o); });
  assert.equal(owners.length, 1, id);
  const [owner] = owners;
  const stored = new Map();
  let detailedBars = 0, openingCount = 0, matchedOpenings = 0;
  function record(i, category) {
    if (i === undefined) return;
    if (!stored.has(i)) stored.set(i, category);
    if (!ownership.has(i)) ownership.set(i, new Set());
    ownership.get(i).add(id);
  }
  for (const [wallIndex,wall] of owner.userData.liteLod.entries()) {
    if (wall.bays.length) decoratedWalls.push({id,wallIndex,matrix:wall.matrix,length:wall.length});
    const inspect = (face, category) => {
      const i = lookup(face.vs, new Color(face.color).getHex());
      record(i, category);
      return i !== undefined;
    };
    for (const face of lodTriangles({...wall,bays:[]}, Vector3)) inspect(face, 'muro');
    for (const [bayIndex,bay] of wall.bays.entries()) {
      const triangles = lodTriangles({...wall,bays:[bay]}, Vector3);
      const panels = triangles.filter(t => t.part === 'vano');
      openingCount++;
      const matched = panels.map(face => inspect(face, 'panelVano'));
      if (matched.length === 2 && matched.every(Boolean)) matchedOpenings++;
      if (bay.grille) {
        const indices = faces => faces.map(f => lookup(f.vs,new Color(f.color).getHex()));
        const bars = indices(triangles.filter(t=>t.part==='barrote'));
        assert(bars.length===6 && bars.every(i=>i!==undefined),id+': falta una cara de la reja seleccionada');
        bars.forEach(i=>record(i,'reja'));
        windows.push({id,wallIndex,bayIndex,panel:indices(panels),barrotes:[bars.slice(0,2),bars.slice(2,4),bars.slice(4,6)],
          normal:[wall.matrix[8],wall.matrix[10]]});
      }
    }
  }
  for (const mesh of owner.children) {
    if (!mesh.isMesh || mesh.userData.lite === 'skip') continue;
    assert(!mesh.geometry.index && !mesh.isInstancedMesh && !Array.isArray(mesh.material));
    const mode = mesh.userData.lite;
    const color = '#' + mesh.material.color.getHexString();
    // En estos cinco módulos el refinamiento agrupa los barrotes/travesaños con su material #131c22.
    const category = mode === 'top' ? 'cubierta' : color === '#131c22' ? 'reja' :
      equipmentColors.has(color) && mode === 'caras' ? 'equipo' : mode === 'caras' ? 'pretil' : 'otrosDetalles';
    const pos = mesh.geometry.attributes.position;
    if (category === 'reja') detailedBars += pos.count / 3;
    for (let k = 0; k < pos.count; k += 3) {
      const vs = [0,1,2].map(j => new Vector3().fromBufferAttribute(pos,k+j).applyMatrix4(mesh.matrixWorld));
      const i = lookup(vs, mesh.material.color.getHex());
      record(i, category);
      if (i === undefined) continue;
      if (id === 'D2-20' && category === 'cubierta') roofFaces.push(i);
      if (category === 'equipo') {
        const center = vs.reduce((s,p) => s.add(p), new Vector3()).divideScalar(3);
        const matches = equipment.filter(e => e.color === color && Math.abs(center.x-e.x) <= e.w/2+.001 && Math.abs(center.z-e.z) <= e.d/2+.001);
        assert.equal(matches.length, 1, 'Equipo sin atribución unívoca');
        matches[0].faces.add(i);
      }
    }
  }
  ownerIndices[id] = [...stored.keys()].sort((a,b)=>a-b);
  const categories = {};
  for (const cat of stored.values()) categories[cat] = (categories[cat] || 0) + 1;
  buildings[id] = {triangulosUnicos:stored.size,porTipo:categories,vanos:openingCount,vanosConPanelCompleto:matchedOpenings,
    triangulosRejasDetalladas:detailedBars,triangulosRejasEnBinario:categories.reja || 0};
}
// Triangulate the active courtyard outline before clipping. The approved patio 2
// has an irregular concave edge. Report the largest roof fragment and a witness.
const cross = (a,b,p) => (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]);
const area = poly => poly.reduce((s,p,i) => {
  const q = poly[(i+1)%poly.length]; return s + p[0]*q[1]-q[0]*p[1];
}, 0)/2;
function clip(triangle, ring) {
  let out = triangle;
  const sign = Math.sign(area(ring));
  assert(ring.every((p,i) => sign*cross(p,ring[(i+1)%ring.length],ring[(i+2)%ring.length]) > 0));
  for (let i=0; i<ring.length && out.length; i++) {
    const a=ring[i], b=ring[(i+1)%ring.length], input=out;
    out=[];
    for (let j=0; j<input.length; j++) {
      const p=input[j], q=input[(j+1)%input.length];
      const u=sign*cross(a,b,p), v=sign*cross(a,b,q);
      if (u>=0) out.push(p);
      if ((u>=0) !== (v>=0)) out.push([p[0]+u/(u-v)*(q[0]-p[0]),p[1]+u/(u-v)*(q[1]-p[1])]);
    }
  }
  return out;
}
const fittedPlan=world.getObjectByName('Planta física · D2-20').userData.fittedPlan;
const patios = fittedPlan.holes.map((ring, j) => {
  const cells = ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[])
    .map(ids=>ids.map(i=>ring[i])).filter(points=>Math.abs(area(points))>1e-8);
  let best = null;
  for (const i of new Set(roofFaces)) {
    const t = faces[i], points = [0,3,6].map(k => [t[k],t[k+2]]);
    for (const cell of cells) {
      const fragment = clip(points,cell), a = Math.abs(area(fragment));
      if (a <= 1e-8 || (best && a <= best.areaFragmentoM2)) continue;
      const testigoXZ = [0,1].map(k => fragment.reduce((s,p)=>s+p[k],0)/fragment.length);
      assert(Math.abs(t[1]-t[4]) < 1e-7 && Math.abs(t[1]-t[7]) < 1e-7);
      best = {indiceTriangulo:i, altura:t[1], testigoXZ, areaFragmentoM2:a};
    }
  }
  return {patio:j+1,areaPlantaM2:Math.abs(area(ring)),interseccionConTapaPropia:best!==null,testigo:best};
});
const shared = [...ownership.values()].filter(ids => ids.size > 1).length;
if (process.argv[2]==='--atribucion') {
  if (!process.argv[3]) throw Error('Falta el nombre de salida del JSON de atribución');
  await writeFile(process.argv[3],JSON.stringify({sha256,ventanas:windows,indices:ownerIndices,fachadas:decoratedWalls},null,2)+'\n');
}
console.log(JSON.stringify({sha256,triangulosMundoActual:meta.actualTriangles,triangulosTotalesBinario:meta.triangles,
  edificios:buildings,triangulosUnicosC14:ownership.size,carasCompartidasEntreUnidades:shared,
  equipos:equipment.map(({part,x,z,faces}) => ({part,x,z,triangulos:faces.size})),patios,
  metodo:'Firmas de las tres posiciones cuantizadas y color horneado en el tramo actual del binario. Cada cara se cuenta una vez por unidad. El testigo del patio usa el mayor fragmento individual de tapa solapada, no el área total techada ni todas las alturas.'}, null, 2));
