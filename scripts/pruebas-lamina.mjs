import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {removeSheetHook,refineSheet,sheetHash,SHEET_BASE} from './preparar-lamina.mjs';
import {SHEET_PLANS} from '../public/levantamiento/sheet-plan-data.js';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';
import {applySheetPlan} from '../public/levantamiento/sheet-plan-refinement.js';
import {applyPlanReview} from '../public/levantamiento/plan-review-refinement.js';
import {applyIsc58} from '../public/levantamiento/isc58-refinement.js';
import {applyEbSw} from '../public/levantamiento/ebsw-refinement.js';
import {applyPlanRound} from '../public/levantamiento/plantas-refinement.js';
import {applySidewalkRound} from '../public/levantamiento/banquetas-refinement.js';
import {applyStreetRound} from '../public/levantamiento/calzadas-refinement.js';
const root='public/levantamiento',source=await readFile(root+'/world.js','utf8'),runtime=await readFile(root+'/sheet-plan-refinement.js');
for(const [kind,path] of [['world','world.js'],['visor','visor/assets/index-RoPA5goG.js']]){const s=await readFile(root+'/'+path,'utf8');assert.equal(sheetHash(removeSheetHook(s,kind)),SHEET_BASE[kind]);assert.equal(refineSheet(s,kind,sheetHash(runtime)),s);}
const raw=source.replace(/^import[^\n]*\n/gm,'').replace(/\nimport[^\n]*\n/gm,'').replace(/export \{[^\n]+\};/,'');
const R=new Function('applyIsc58Refinement','applyEbSwRefinement','applyPlanRoundRefinement','applyStreetRoundRefinement','applySidewalkRoundRefinement','applyPlanReviewRefinement','applySheetPlanRefinement',raw+'\nreturn {createWorld:Fp,Vector3:U,Box3:Zt};')(applyIsc58,applyEbSw,applyPlanRound,applyStreetRound,applySidewalkRound,applyPlanReview,applySheetPlan);
const originalFetch=globalThis.fetch;let world;try{globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(root+'/'+url))});world=await R.createWorld('',undefined,'pilot',{overview:true});}finally{globalThis.fetch=originalFetch;}
// Facade-factory buildings (fabrica:{...}) carry bounded parapets and rooftop
// equipment above their highest section; their roof caps may sit at each section.
const factory=new Map(CUADRA_DETAILS.flatMap(k=>k.buildings).filter(b=>b.fabrica).map(b=>[b.id,[b.height,...(b.sections||[]).map(s=>s.height)]]));
function checkRooftopSign(owner, sign, roofHeight, bounds) {
 const distanceToSegment = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x-a[0])*dx + (z-a[1])*dz) / (dx*dx + dz*dz)));
  return Math.hypot(x-a[0]-t*dx, z-a[1]-t*dz);
 };
 assert(Math.abs(bounds.max.y-sign.top)<.01, 'El tablero de esquina define la altura máxima documentada');
 const foot = [sign.braceFoot[0], sign.braceFoot[2]];
 let highVertices = 0;
 owner.traverse(m => {
  if (!m.isMesh) return;
  const positions = m.geometry.attributes.position;
  for (let i=0; i<positions.count; i++) {
   const v = new R.Vector3().fromBufferAttribute(positions,i).applyMatrix4(m.matrixWorld);
   if (v.y <= roofHeight + .05 + 1.3) continue;
   highVertices++;
   const distance = Math.min(distanceToSegment(v.x,v.z,sign.a,sign.b), distanceToSegment(v.x,v.z,sign.b,foot));
   assert(distance<.10,'Sólo el tablero y su tirante sobresalen del límite de equipos');
  }
 });
 assert(highVertices>0,'El tablero fotografiado sobresale de la cubierta');
}
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2);
function inside(p,poly){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;}
assert.equal(new Set(SHEET_PLANS.map(p=>p.id)).size,SHEET_PLANS.length);
assert.equal(world.userData.sheetPlan.entries.length,SHEET_PLANS.length);assert.equal(world.userData.sheetPlan.replacedGenericFront.removedColliders,1);
assert.equal(applySheetPlan(world,world.userData.navigationColliders,R),world.userData.sheetPlan);
const data=JSON.parse(await readFile('public/seguimiento-3d.json')),buildings=data.blocks.flatMap(b=>b.buildings);
assert(data.activeReview.inventoryComplete&&data.activeReview.readyForNextRound);assert.equal(data.activeReview.coverageSectors.filter(s=>s.state==='done').length,12);assert.deepEqual(data.activeReview.pendingBuildings,[]);
for(const p of SHEET_PLANS){
 assert(p.points.flat().every(Number.isFinite));assert(area(p.points)>1);for(const h of p.holes||[])assert(h.every(pt=>inside(pt,p.points)),p.id+' patio contenido');
 if(p.id==='B1-03'){
  const lot=world.getObjectByName('Planta física · B1-03 · recinto abierto');
  assert(lot?.userData.openLot,'El estado posterior a la demolición debe mostrar una superficie abierta');
  assert.deepEqual(lot.userData.fittedPlan.points,p.points,'La referencia conserva la huella documentada');
  const box=new R.Box3().setFromObject(lot);
  assert(Math.abs(box.min.y-.05)<.001&&Math.abs(box.max.y-.11)<.001,'Se conserva sólo la lámina de suelo');
  const historical=JSON.parse(await readFile(root+'/evidence/B1-03/20261006-01-cierre.json'));
  assert.deepEqual(historical.source.points,p.points);assert(historical.triangles>0);
  continue;
 }
 const mesh=world.getObjectByName('Planta física · '+p.id);assert(mesh&&(mesh.isMesh||mesh.userData.frontageId)&&!mesh.isInstancedMesh);
 const expectedHeight=mesh.userData.heightMeters||p.heightMeters;
	 if(mesh.userData.frontageId){let roofArea=0;const roofHeights=p.id==='C1-08'?[3.34]:factory.get(p.id)||[expectedHeight];mesh.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position,ix=m.geometry.index?.array||Array.from({length:p.count},(_,i)=>i);for(let i=0;i<ix.length;i+=3){const v=[0,1,2].map(j=>new R.Vector3().fromBufferAttribute(p,ix[i+j]).applyMatrix4(m.matrixWorld));if(v.every(q=>roofHeights.some(h=>Math.abs(q.y-(h+.05))<.001)))roofArea+=area(v.map(q=>[q.x,q.z]));}});assert(roofArea>1,p.id+': la sustitución mantiene triángulos de cubierta física, incluso agrupados por material');const box=new R.Box3().setFromObject(mesh);assert(Math.abs(box.min.y-.05)<.001);if(p.id==='D1-08')assert(box.max.y>6.1&&box.max.y<6.3,'83 remate acotado sobre cubierta baja');else if(p.id==='C1-12')assert(box.max.y>=expectedHeight+.05-.001&&box.max.y<=expectedHeight+.08,'81 nervaduras de lámina acotadas a3cm sobre cubierta nominal');else if(p.id==='D1-05')assert(Math.abs(box.max.y-6.20)<.001,'76 conserva el remate nominal de la balaustrada sin elevar toda la cubierta');else if(p.id==='C1-13'){assert.equal(expectedHeight,6.2,'82 conserva altura nominal estimada de la cubierta');const rail=mesh.children.find(m=>m.name==='C1-13 · barandal');assert(rail,'82 conserva la geometría del barandal');const railBox=new R.Box3().setFromObject(rail);assert(Math.abs(railBox.max.y-(expectedHeight+.05+1.12))<.001,'82: barandal superior de 1.12 m sobre cubierta');assert(Math.abs(box.max.y-railBox.max.y)<.001,'82: el barandal define la altura máxima');}else if(p.id==='C1-01'){
   const sign=CUADRA_DETAILS.flatMap(k=>k.buildings).find(b=>b.id===p.id)?.roofSign;
   assert(sign&&Math.abs(sign.top-5.08)<.01&&Math.abs(expectedHeight-3.5)<.01,'14 conserva la cubierta y el remate cotejado en W1/W2');
   checkRooftopSign(mesh,sign,expectedHeight,box);
  }else if(mesh.userData.blockReview==='C02'||p.id==='D1-12')assert(box.max.y>=expectedHeight+.05-.001&&box.max.y<=expectedHeight+1,'Los pretiles y equipos de cubierta son de escala acotada');else if(factory.has(p.id)){const top=Math.max(...factory.get(p.id));assert(box.max.y>=top+.05-.001&&box.max.y<=top+.05+1.3,p.id+': pretiles y equipos de azotea acotados sobre la sección más alta');}else if(p.id==='A3-01')assert(Math.abs(box.max.y-(expectedHeight+.55))<.001,'57 conserva el pretil escalonado de +0.50 m sobre la cubierta de 8.20 m');else assert(Math.abs(box.max.y-(expectedHeight+.05))<.001);continue;}
 // ExtrudeGeometry uses group 0 for caps and group 1 for vertical walls.
 // A one-entry material array silently drops every wall at render time.
 for(const group of mesh.geometry.groups){const material=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;assert(material?.visible!==false&&material,p.id+' material visible en cada cara (incluidos muros)');}
 mesh.geometry.computeBoundingBox();
 assert(Math.abs(mesh.geometry.boundingBox.min.y+mesh.position.y-.05)<.001,p.id+' base sobre el mapa');
 assert(Math.abs(mesh.geometry.boundingBox.max.y-mesh.geometry.boundingBox.min.y-expectedHeight)<.001,p.id+' conserva altura existente');
 const fitted=mesh.userData.fittedPlan||p;
 const pos=mesh.geometry.attributes.position;let roof=0;
 for(let i=0;i<pos.count;i+=3){const v=[i,i+1,i+2].map(k=>new R.Vector3().fromBufferAttribute(pos,k).applyMatrix4(mesh.matrixWorld));if(v.every(q=>Math.abs(q.y-(expectedHeight+.05))<.001))roof+=area(v.map(q=>[q.x,q.z]));}
 assert(Math.abs(roof-(area(fitted.points)-(fitted.holes||[]).reduce((s,h)=>s+area(h),0)))<.1,p.id+' área de cubierta real');
 const b=buildings.find(b=>b.id===p.id);assert(b);const rec=JSON.parse(await readFile('public/'+b.visualProgress.manifest));assert.deepEqual(rec.source.points,p.points);assert.deepEqual(rec.source.holes,p.holes);assert.equal(rec.heightMeasured,false);assert(rec.triangles>0);
}
for(const b of buildings){assert.equal(b.tasks.plan,'done',b.id);assert.equal(b.reviewTasks?.plan||'done','done');assert(b.visualProgress?.manifest);const p=b.visualProgress.current,bytes=await readFile('public/'+p.url);assert.equal(sheetHash(bytes),p.sha256,b.id+' imagen actual');assert.equal(bytes.readUInt32BE(16),960);assert.equal(bytes.readUInt32BE(20),600);assert(b.modelReference?.modelUrl?.includes('modelo-completo.html'));}
for(const name of ['OB-01 · cubierta del estacionamiento · piloto de detalle','OB-02 · fachada gris con arcos y rejas · exterior interpretado'])assert(world.getObjectByName(name));
console.log(`Lámina: ${buildings.length} plantas cerradas; ${SHEET_PLANS.length} contornos individualizados; 12 sectores; geometría, patios, imágenes, registros y reversibilidad verificados.`);
