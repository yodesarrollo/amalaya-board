// Run the terrain builder from the walking viewer without starting its UI.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {ajustarTerrenoC18} from '../public/levantamiento/c18-terreno.js';
import {parse} from '@babel/parser';
import * as THREE from 'three';

const out = process.argv[2];
if (!out) throw Error('Uso: node scripts/exportar-terreno-c18.mjs DIRECTORIO');
const root = 'public/levantamiento/visor';
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const filename = path.basename(html.match(/data-walk-entry="([^"?]+)/)[1]);
const script = await readFile(path.join(root, 'assets', filename), 'utf8');
const ast = parse(script, {sourceType:'module'});
// Identifiers belong to the bundle pinned by 0835523. A different build must
// resolve these functions again, even when it uses the same elevation tiles.
const functionNames = new Set(['$u','td','ed','Em','Dm','jm','rm','im','am','Fm','Im','Lm','Rm','zm','Mm','Bm']);
const constantNames = new Set(['Xu','Zu','Qu','Tm','ym','bm','xm']);
const pieces = [];
for (const stmt of ast.program.body) {
  if (stmt.type === 'FunctionDeclaration' && functionNames.delete(stmt.id.name)) {
    pieces.push(script.slice(stmt.start, stmt.end));
  }
  if (stmt.type === 'VariableDeclaration') {
    for (const decl of stmt.declarations) {
      if (constantNames.delete(decl.id.name)) pieces.push('const '+script.slice(decl.start,decl.end)+';');
    }
  }
}
assert.equal(functionNames.size + constantNames.size, 0, 'Terrain bindings changed in the viewer bundle');
const osmText = await readFile(path.join(root,'data/osm-context.json'),'utf8');
const demText = await readFile(path.join(root,'data/cerro-elevation.json'),'utf8');
const osm = JSON.parse(osmText), dem = JSON.parse(demText);
const peak = osm.elements.find(e => e.type === 'node' && e.id === dem.peak.nodeId);
assert(peak, 'missing OSM peak');
const materials = Array.from({length:4},()=>new THREE.MeshBasicMaterial());
const scope = {
  Et: THREE.MathUtils, Er: THREE.BufferGeometry, q: THREE.Float32BufferAttribute,
  J: THREE.Mesh, X: THREE.MeshStandardMaterial, eo: THREE.PlaneGeometry,
  Pi: THREE.IcosahedronGeometry, ji: THREE.CylinderGeometry, Y: THREE.BoxGeometry,
  oo: THREE.TubeGeometry, Wi: THREE.CatmullRomCurve3, U: THREE.Vector3,
  lm: materials, cm: materials[0], mm: materials[1], dm: materials[2], sm: materials[3],
  group: new THREE.Group(), osm, dem: process.argv.includes('--sin-dem') ? null : dem, peak
};
vm.runInNewContext(pieces.join('\n')+'\nMm(group); Bm(group,osm,peak,dem);',scope,{timeout:12000});
const base = process.argv.includes('--base');
if (!base) ajustarTerrenoC18(scope.group);
const selected = scope.group.children.filter(m => /^(Plano de suelo regional|Cerro de la Campana · (superficie numérica|malla radial))/.test(m.name));
assert.equal(selected.length, 2);
scope.group.updateMatrixWorld(true);
const meshes = selected.map(mesh => {
  const pos = mesh.geometry.attributes.position, p = new THREE.Vector3();
  const vertices = Array.from({length:pos.count},(_,i)=>p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).toArray());
  return {name:mesh.name, ajuste:mesh.userData.ajusteC18 || null, vertices, indices:Array.from(mesh.geometry.index.array)};
});
const hash = s => createHash('sha256').update(s).digest('hex');
const result = {axis:'Three.js X,Y(up),Z; metres', method:'Mm and Bm from the walking bundle evaluated with Three.js', ajuste:!base, dem:!process.argv.includes('--sin-dem'), constructorTerrenoSha256:hash(pieces.join('\n')), sources:{
  ...(!base ? {'levantamiento/c18-terreno.js':hash(await readFile('public/levantamiento/c18-terreno.js'))} : {}),
  ['levantamiento/visor/assets/'+filename]:hash(script), 'levantamiento/visor/data/cerro-elevation.json':hash(demText),
  'levantamiento/visor/data/osm-context.json':hash(osmText)}, meshes};
await mkdir(out,{recursive:true});
await writeFile(path.join(out, 'superficies'+(process.argv.includes('--sin-dem')?'-sin-dem':'')+(base?'-base':'')+'.json'),JSON.stringify(result)+'\n');
console.log(meshes.map(m=>[m.name,m.indices.length/3]));
