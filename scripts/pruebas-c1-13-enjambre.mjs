// Baseline: ef89166. Checks preservation and actual triangle presence, not visibility or visual fidelity.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applySheetPlan} from '../public/levantamiento/sheet-plan-refinement.js';
import {applyPlanReview} from '../public/levantamiento/plan-review-refinement.js';
import {applyIsc58} from '../public/levantamiento/isc58-refinement.js';
import {applyEbSw} from '../public/levantamiento/ebsw-refinement.js';
import {applyPlanRound} from '../public/levantamiento/plantas-refinement.js';
import {applySidewalkRound} from '../public/levantamiento/banquetas-refinement.js';
import {intersectionArea} from './encaje-geometry-checks.mjs';
import {firmas,BASE_FIRMAS} from './firmas-colisiones.mjs';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';
import {VISUAL_FIT} from '../public/levantamiento/ajuste-visual-data.js';
import {applyStreetRound} from '../public/levantamiento/calzadas-refinement.js';
const root='public/levantamiento', source=await readFile(root+'/world.js','utf8');
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const raw=source.replace(/^import[^\n]*\n/gm,'').replace(/\nimport[^\n]*\n/gm,'').replace(/export \{[^\n]+\};/,'').replace('Up(c), c;','c;');
const R=new Function('applyIsc58Refinement','applyEbSwRefinement','applyPlanRoundRefinement','applyStreetRoundRefinement','applySidewalkRoundRefinement','applyPlanReviewRefinement','applySheetPlanRefinement',raw+'\nreturn {createWorld:Fp,Vector3:U,Box3:Zt};')(applyIsc58,applyEbSw,applyPlanRound,applyStreetRound,applySidewalkRound,applyPlanReview,applySheetPlan);
const originalFetch=globalThis.fetch;let world;try{globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(root+'/'+url))});world=await R.createWorld('',undefined,'pilot');}finally{globalThis.fetch=originalFetch;}
world.updateMatrixWorld(true);
const serials=JSON.parse(await readFile(root+'/identificadores-provisionales.json'));
const tracking=JSON.parse(await readFile('public/seguimiento-3d.json'));
const buildings=tracking.blocks.flatMap(b=>b.buildings);
const owners={};for(const n of [76,77,78,79,80,81,82,83]){const id=Object.keys(serials.numbers).find(id=>serials.numbers[id]===n);const b=buildings.find(b=>b.id===id);assert(b?.modelReference?.owner,`Falta identidad ${n}`);let found=[];world.traverse(o=>{if(o.name.startsWith(b.modelReference.owner))found.push(o)});assert.equal(found.length,1,`Propietario ${n}`);owners[n]={id,object:found[0]};}
function signature(owner,omit=new Set()){const records=[];owner.traverse(o=>{const p=o.geometry?.attributes?.position;if(!p||omit.has(o.name))return;const mats=(Array.isArray(o.material)?o.material:[o.material]).map(m=>({color:m?.color?.getHex(),visible:m?.visible,opacity:m?.opacity}));records.push({name:o.name,matrix:o.matrixWorld.elements,positions:Array.from(p.array),index:o.geometry.index?Array.from(o.geometry.index.array):null,groups:o.geometry.groups,material:mats});});const box=new R.Box3().setFromObject(owner);return {meshes:records.length,bounds:[box.min.toArray(),box.max.toArray()],sha256:hash(records)};}
const navigationColliders=world.userData.navigationColliders;
const colliders=navigationColliders.map(c=>({min:c.min.toArray(),max:c.max.toArray(),buildingId:c.buildingId,blockDetail:c.blockDetail}));
const summary={worldSha256:hash(source),colliders:{count:colliders.length,sha256:hash(colliders)},otherColliders:{count:colliders.filter(c=>c.buildingId!=='C1-13').length,sha256:hash(colliders.filter(c=>c.buildingId!=='C1-13'))},owners:Object.fromEntries(Object.entries(owners).map(([n,v])=>[n,{id:v.id,...signature(v.object)}]))};
if(process.argv.includes('--baseline')){console.log(JSON.stringify(summary,null,2));process.exit(0);}
const BASELINE={"worldSha256":"401a29332e4b6335df2246d744593c6d1adea67dba9efb8d39be8e394cebf91b","colliders":{"count":16919,"sha256":"b2447a0999f36a50d8e163f5895965608c560e55e4c3ae940c65e757064901be"},"otherColliders":{"count":16831,"sha256":"3bf307ff85d11dadb283941c5fe477fbb15a133e8847bbb1a5d587a54102f325"},"owners":{"76":{"id":"D1-05","meshes":9,"bounds":[[-237.45587158203125,0.04999999701976776,153.6443634033203],[-201.1259002685547,6.199999809265137,180.0780029296875]],"sha256":"c35f334e5894333a9f32a89a0ed8034aad92e0e29224fafc839b4aa46a8f5902"},"77":{"id":"D1-06","meshes":9,"bounds":[[-235.33981323242188,0.05000000074505806,179.65834045410156],[-196.70791625976562,6.25,191.30406188964844]],"sha256":"2c227daf96994b3067b65321b7e89aea4de71a2664f560ee959d52f48b395245"},"78":{"id":"D1-07","meshes":10,"bounds":[[-229.24839782714844,0.05000000074505806,194.63999938964844],[-198.94700622558594,4.050000190734863,233.7707977294922]],"sha256":"30c8e3e823ebf52df7391a1eb0b59ae379a938ed3c600ac91a347ce0c99e8b39"},"79":{"id":"D1-03","meshes":13,"bounds":[[-166.91616821289062,0.05000000074505806,132.63076782226562],[-141.6908416748047,6.25,155.8919677734375]],"sha256":"1a41d2f62245957f7ea3184400f1b5893e82e3caec4707db8271616b0f42d5aa"},"80":{"id":"D1-04","meshes":19,"bounds":[[-177.667236328125,0.05000000074505806,172.8686981201172],[-165.9884490966797,6.25,214.1553497314453]],"sha256":"dd0a3f45832b966cedcb78eb8037bf84733faf67a7f9e4dc0a0b1e853d04f763"},"81":{"id":"C1-12","meshes":19,"bounds":[[-133.0115203857422,0.05000000074505806,76.79690551757812],[-114.44850158691406,3.6710000038146973,97.20950317382812]],"sha256":"ef383ab43373c9ab3ff10102739532307f62bd61a342603887a849c04491c80c"},"82":{"id":"C1-13","meshes":1,"bounds":[[-115.25800323486328,0.04999999999999423,72.21900177001953],[-97.03714752197266,6.2499998092651365,94.3219985961914]],"sha256":"706c6be78475f6288fbd91593004768c41dc3620174062ad5d54269ea50faece"},"83":{"id":"D1-08","meshes":13,"bounds":[[-134.42384338378906,0.04999999329447746,110.21308898925781],[-110.56500244140625,6.206179618835449,133.94960021972656]],"sha256":"4be03db76d75bd9bf204daacf3690250b189463a72844cfe5c0751545ad7397b"}}};
// C10/84 and 89/D1-12 changes are reviewed separately (89: scripts/pruebas-modelo89.mjs).
// Freeze every other collider from the real 99a0490 scene. Without 89 the same frozen
// set measured at 7b68582 is 16,142 boxes (with 89's 564 native boxes it was 16,706).
// Since C14 the freeze is per building (scripts/firmas-colisiones-base.json, main@c5ea33d,
// whose legacy union reproduces the 16,142-box hash). Buildings of the facade factory
// are reviewed by their own tests; every other building keeps its exact boxes.
const base=JSON.parse(await readFile(BASE_FIRMAS,'utf8'));
assert.deepEqual(base.legacy,{count:16142,sha256:'194713b1ecadadd8269b7c492c5242909a897a47f57fe4e8d6b988b0d77be98d'},'La base por edificio reproduce el congelado de 99a0490');
const reviewed=new Set(['C1-13','D1-09','D1-12',...CUADRA_DETAILS.flatMap(k=>k.buildings).filter(b=>b.fabrica).map(b=>b.id)]);
const current=firmas(colliders);
// The R2 façade relief is visual only. These signatures freeze R1's 221 boxes in order.
for(const [id,count,sha256] of [
 ['C1-12',107,'be9163cffa227a9799235c20b689c9fad932b7adcd792f4ca235c852c7d17569'],
 ['C1-13',114,'049b50ea74b169cd9a8f9302caf68b8e42f289e767cdd42aee9af13976e411a4'],
])assert.deepEqual(current[id],{count,sha256},`${id} conserva cada colisionador de R1`);

// B1-03 conserva sus 118 cajas en la referencia histórica. El predio actual debe quedar libre.
assert.deepEqual(base.groups['B1-03'], {
  count:118, sha256:'054944591d5b8d6c498e69ba3300e185eaea73cfdb72c7a01fb6d30cfa73d663'
});
assert.equal(current['B1-03'], undefined, 'El predio despejado de Rosales y Obregón conserva colisiones');
reviewed.add('B1-03');
// On Hidalgo the two original footprints remain checkable against the old freeze.
// The blue shop has three new canopy supports and a lowered roof behind its crest.
// The white shop preserves its party wall and adds the low grille in front of the windows.
const blue=colliders.filter(c=>c.buildingId==='C1-08');
const blueFootprint=blue.filter(c=>Math.abs(c.max[1]-(3.34+.05))<.001).map(c=>({
 ...c,max:[c.max[0],3.8+.05,c.max[2]]
}));
assert.deepEqual(firmas(blueFootprint)['C1-08'],base.groups['C1-08'],'21 conserva las cajas históricas en planta');
assert.deepEqual(current['C1-08'],{count:47,sha256:'57b416c609c86187698fa466c38500f90d3bca5a22e2a6d1de2b32e78a494395'},'21 conserva la cubierta baja y sus tres apoyos cotejados');
const white=colliders.filter(c=>c.buildingId==='C1-09');
const whiteFootprint=white.filter(c=>Math.abs(c.max[1]-1.38)>.001);
assert.deepEqual(firmas(whiteFootprint)['C1-09'],base.groups['C1-09'],'22 conserva el cuerpo y el murete lateral históricos');
assert.deepEqual(current['C1-09'],{count:64,sha256:'cd353bbf118eaa839d230817be09f6b75c6adb4878453da0c11b5be18fc2cda0'},'22 conserva la verja cotejada frente a las ventanas');
reviewed.add('C1-08');reviewed.add('C1-09');

// Five arches replace four on the same alignment; the adjacent roofless yard now
// has a thin gate. The filmed Serdán frontage also joins 28 and 33.
for(const [group,count,sha256] of [
 ['CH-YG-BBVA',315,'5d236000954a286c140a0fe9ce6680627e8eb3997fdf45baf1defa22dcc4eb80'],
 ['detalle:C30-ISC-center',10,'c9dbb4978198571c52e7d40603877c244b13dea7cef58a778b2969e6fdd03bfa'],
 ['detalle:C30-Serdan-28-33',7,'0da038c4677e7be3140631f5606219750930c19418decb30e2f2270e845f632e'],
 ['detalle:C30-patio-sur-31',15,'fb856ebdbdc33a579f594df36f4990f0c24fa2fdc01019fa49c9f1305593383a'],
 // M8-40 C31 R2: A2-01..04 y SER-SANT sustituyen la masa heredada por plantas y patios/cercos revisados.
 ['A2-01',376,'1e0a7b37936938f4591a760c32fb431b161a3c9ba42c0adba2bde61415fe5b27'],
 ['A2-02',183,'af360124058dd4a2d52638bc8952f21bbda292c28a7b0ba0aaf773b799d4cae0'],
 ['A2-03',170,'3c92b2d6c3a46b9abfb63c82c902dfe230cc79a55e9971e3c730226c7e476691'],
 ['A2-04',216,'074e5bf69861e87f8f5616dc20ccce05fbd759d3247cb1f1e4e066b80efbf00a'],
 ['SER-SANT',203,'249d20a07f4acb82ac41346a29a3fed1477194aa80ee18d9b3a8183c968cc4d1']
]){
 assert.deepEqual(current[group],{count,sha256},'Colisión revisada de '+group);
 reviewed.add(group);
}
for(const [label,x,z,expected] of [['estacionamiento abierto',-78,-142,false],['bajo techumbre',-76,-165,true],['patio abierto',-48,-161,false]]){
 const hit=colliders.some(c=>x>=c.min[0]&&x<=c.max[0]&&z>=c.min[2]&&z<=c.max[2]);
 assert.equal(hit,expected,`Sonda A2-01 (${label}) en [${x}, ${z}]`);
}
// Rosales: el cerco de C13 incorpora sus propias cajas. La firma histórica
// sigue verificando el cuerpo escolar de D1-06 con sus 57 cajas.
const d106Body=colliders.filter((c,i)=>c.buildingId==='D1-06'&&navigationColliders[i].fenceIndex===undefined);
assert.deepEqual(firmas(d106Body)['D1-06'],base.groups['D1-06'],'D1-06 conserva las cajas históricas del cuerpo');
assert.deepEqual(current['D1-06'],{count:100,sha256:'e06ed6373921e1eb53532d9c97bc037e5511bacbef7fa8093907822b00fc3817'},
 'D1-06 conserva las 57 cajas históricas y las 43 del cerco de Rosales');
reviewed.add('D1-06');
for(const [k,v] of Object.entries(base.groups))if(!reviewed.has(k))assert.deepEqual(current[k],v,'Los colisionadores ajenos al 82/84/89 y a la fábrica difieren de 99a0490: '+k);
for(const k of Object.keys(current))assert(k in base.groups||reviewed.has(k),'Grupo de colisión nuevo sin revisión: '+k);
for(const [x,y,z] of [[-123,1.6,96],[-123,1.6,91],[-124,1.6,86.5]])assert(!world.userData.navigationColliders.some(c=>c.containsPoint(new R.Vector3(x,y,z))),`El acceso o patio del 81 queda bloqueado: ${x},${z}`);
// Firmas del expediente R2 de C13. Los demás vecinos conservan la revisión de referencia.
const c13R2={
 76:{"id":"D1-05","meshes":11,"bounds":[[-237.45587158203125,0.04999999701976776,153.6443634033203],[-201.1259002685547,6.199999809265137,180.0780029296875]],"sha256":"87a5a9732243fe9469c7b32c7ad411d2a9591b82f8517185fd3894ab32d3bbfb"},
 77:{"id":"D1-06","meshes":19,"bounds":[[-235.33981323242188,0.05000000074505806,179.65834045410156],[-196.47486877441406,6.25,191.30406188964844]],"sha256":"5499f64a152acbb67260bc83ba0855b65953f9e581bb1b048b41e8fdb7b48f51"},
 78:{"id":"D1-07","meshes":14,"bounds":[[-229.68402099609375,0.05000000074505806,194.63999938964844],[-198.94700622558594,4.050000190734863,233.7707977294922]],"sha256":"707f24c9608011e98e479272590c5da6d5549a22fcef3deaf227a58d7e9db724"},
};
for(const n of [76,77,78,79,80,83])assert.deepEqual(summary.owners[n],c13R2[n]??BASELINE.owners[n],`Geometría o materiales del edificio ${n} cambiaron`);
const northFeatures=new Set(['Parteluz norte','Caja adosada norte','Conducto norte']);
assert.deepEqual({id:owners[81].id,...signature(owners[81].object,northFeatures)},BASELINE.owners[81],
 'C1-12 conserva su malla histórica fuera del relieve añadido al norte');
// Project actual 82 faces onto the independently recorded road triangles. This
// checks footprint overlaps, not curb clearance, measured dimensions or walkability.
const roads=VISUAL_FIT.surfaces.filter(s=>s.kind==='road').flatMap(s=>Array.from({length:s.triangles.length/6},(_,i)=>Array.from({length:3},(_,j)=>s.triangles.slice(i*6+j*2,i*6+j*2+2))));
let tested=0,roadOverlap=0;owners[82].object.traverse(m=>{if(!m.isMesh||!m.geometry?.attributes.position)return;const p=m.geometry.attributes.position,idx=m.geometry.index?.array||Array.from({length:p.count},(_,i)=>i);for(let i=0;i<idx.length;i+=3){const v=[0,1,2].map(j=>new R.Vector3().fromBufferAttribute(p,idx[i+j]).applyMatrix4(m.matrixWorld));if(v.every(q=>q.y<.2))continue;const t=v.map(q=>[q.x,q.z]);if(Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]))<1e-6)continue;tested++;for(const road of roads){const [a,b,c]=road;if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<1e-9)continue;roadOverlap+=intersectionArea(t,road);}}});assert(tested>0,'No se inspeccionaron caras del 82');assert(roadOverlap<.01,`Caras del 82 invaden la calzada registrada: ${roadOverlap} m² acumulados`);console.log(`82: ${tested} caras proyectadas; suma de intersecciones proyectadas con calzada (no área única) ${roadOverlap.toFixed(6)} m².`);
const meta=JSON.parse(await readFile(root+'/modelo-ligero.json')),bytes=await readFile(root+'/modelo-ligero.bin');assert.equal(meta.worldSha256,hash(source),'Regenerar el ligero del mundo actual');assert.equal(bytes.length,meta.triangles*20);assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,12),meta.version,'Binario ligero incoherente');
const key=xyz=>[xyz.slice(0,3).join(','),xyz.slice(3,6).join(','),xyz.slice(6,9).join(',')].sort().join(';');
const lite=new Set();for(let i=0;i<meta.triangles;i++)lite.add(key(Array.from({length:9},(_,j)=>bytes.readInt16LE(i*20+j*2))));
function detail(owner,pattern){let meshes=0,total=0,found=0;owner.traverse(m=>{if(!m.isMesh||!pattern.test(m.name)||!m.geometry?.attributes.position)return;meshes++;const p=m.geometry.attributes.position,idx=m.geometry.index?.array||Array.from({length:p.count},(_,i)=>i);for(let i=0;i<idx.length;i+=3){const xyz=[0,1,2].flatMap(j=>new R.Vector3().fromBufferAttribute(p,idx[i+j]).applyMatrix4(m.matrixWorld).toArray().map(x=>Math.round(x/meta.scale)));const a=[0,1,2].map(j=>xyz[3+j]-xyz[j]),b=[0,1,2].map(j=>xyz[6+j]-xyz[j]);if(a[1]*b[2]===a[2]*b[1]&&a[2]*b[0]===a[0]*b[2]&&a[0]*b[1]===a[1]*b[0])continue;total++;if(lite.has(key(xyz)))found++;}});return {meshes,total,found};}
// Names are intentionally explicit; change only when the 82 producer supplies stable names.
if(process.argv.includes('--detalles'))for(const [name,pattern] of [['barandal',/barandal/i],['reja sur',/reja.*sur/i],['reja este',/reja.*este/i],['arco este',/arco este/i],['arco pintado sur',/arco pintado sur/i],['pilastra este',/pilastra este/i]]){const result=detail(owners[82].object,pattern);assert(result.meshes>0&&result.total>0&&result.found>0,`${name}: no se encontró geometría real en el ligero: ${JSON.stringify(result)}`);console.log(name,result);}
if(process.argv.includes('--detalles')){
 const r2=[...Array.from(northFeatures,name=>[owners[81].object,name]),
  ...['Molduras de jambas este','Coronación de pilastra este'].map(name=>[owners[82].object,name])];
 for(const [owner,name] of r2){
  const result=detail(owner,new RegExp('^'+name+'$'));
  assert(result.meshes>0&&result.total>0&&result.found===result.total,`${name}: relieve incompleto en el ligero: ${JSON.stringify(result)}`);
  console.log(name,result);
 }
}
console.log('Colisionadores y geometría de referencia cotejados; revisar también las vistas de calle, esquina y aérea.');
