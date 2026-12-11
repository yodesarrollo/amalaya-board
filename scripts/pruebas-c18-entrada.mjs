// node scripts/pruebas-c18-entrada.mjs (desde la raíz)
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PerspectiveCamera,Raycaster,Vector3} from 'three';
import {c18Camaras,enlaceC18} from '../public/levantamiento/c18-caminata.js';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';
import {SHEET_PLANS} from '../public/levantamiento/sheet-plan-data.js';
import {createWorld} from '../public/levantamiento/world.js';
import {enterBoardPoint} from '../public/levantamiento/sector-visor.js';
import {blocked,createCollisionIndex,moveSafely} from '../public/levantamiento/walk-navigation.js';

const root='public/levantamiento/';
const load=async path=>JSON.parse(await readFile(root+path,'utf8'));
const blocks=CUADRA_DETAILS.filter(b=>b.block==='C18').flatMap(b=>b.buildings);
const actual=new Map(blocks.map(b=>[b.id,b.points||SHEET_PLANS.find(p=>p.id===b.id).points]));
assert.equal(actual.size,21);
assert.deepEqual(new Set(c18Camaras.keys()),new Set(actual.keys()));
const local=p=>[(p.lon+110.9547151)*97200,(29.076115-p.lat)*110950];
function box(points){
 return [0,1].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]);
}
function distanceToSegment(point,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 const t=Math.max(0,Math.min(1,((point.x-a[0])*dx+(point.z-a[1])*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(a[0]+t*dx-point.x,a[1]+t*dz-point.z);
}
const streets=[], overlapCandidates=[], sources={}, distinctWays=new Set();
for (const source of ['data/osm-context.json','data/osm-plaza-hidalgo.json']){
 const data=await load(source);
 assert.deepEqual(data,await load('visor/'+source),'OSM distinto entre visor y mundo de cálculo');
 const ways=data.elements.filter(w=>w.type==='way'&&w.tags?.building);
 sources[source]=ways.length;
 for (const way of ways){
  distinctWays.add(way.id);
  assert(way.geometry?.length>=3,'Falta la geometría de la huella OSM '+way.id);
  const bounds=box(way.geometry.map(local));
  for (const [id,points] of actual){
   const extent=box(points);
   if (extent.every(([low,high],i)=>high>=bounds[i][0]&&low<=bounds[i][1])) overlapCandidates.push([id,way.id]);
  }
 }
 if (source.endsWith('osm-context.json')) streets.push(...data.elements.filter(w=>w.type==='way'&&w.tags?.highway&&w.geometry));
}
// In this revision even the axis-aligned bounding boxes are strictly disjoint.
assert.deepEqual(overlapCandidates,[],'Hay candidatos OSM: comparar ahora las huellas exactas.');
let world;
const originalFetch=globalThis.fetch;
try{
 globalThis.fetch=async url=>({ok:true,json:async()=>load(url)});
 world=await createWorld('',undefined,'pilot',{overview:true});
}finally{globalThis.fetch=originalFetch;}
const colliders=world.userData.navigationColliders,index=createCollisionIndex(colliders);
// Centro óptico en reposo, mismos yaw/pitch y altura que el visor. Sólo se
// pregunta cuál es la primera malla propietaria entre las 21 unidades.
world.updateMatrixWorld(true);
const owners = new Map();
for (const id of actual.keys()) {
 const group=world.getObjectByName('Planta física · '+id);
 assert(group,id+' sin grupo físico');
 group.traverseVisible(mesh=>{if(mesh.isMesh) owners.set(mesh,id);});
}
const meshes=[...owners.keys()];
const pitch=-.035;
const entries=[];
for(const [id,entry] of c18Camaras){
 const roads=streets.filter(w=>w.tags.name?.replace('Surfragio','Sufragio')===entry.calle);
 const distances=roads.map(w=>{
  const line=w.geometry.map(local);
  return [Math.min(...line.slice(1).map((b,i)=>distanceToSegment(entry,line[i],b))),w.id];
 }).sort((a,b)=>a[0]-b[0]);
 assert(distances[0][0]<.001,'La cámara sale del eje vial de '+id);
 const point={x:entry.x,y:.08,z:entry.z};
 assert(!blocked(index,point),id+' inicia en colisión');
 const camera={position:new Vector3(entry.x,1.74,entry.z)};
 const yaw=-entry.heading*Math.PI/180, warn=[];
 enterBoardPoint({camera,point,previous:new Vector3(),yaw,mode:'walk',colliders,notify:x=>warn.push(x)});
 assert.deepEqual(camera.position.toArray(),[entry.x,1.74,entry.z],id+' requería ajuste');
 assert.equal(warn.length,0);
 const lateral=[];
 for (const sign of [-1,1]){
  const dx=Math.cos(yaw)*sign,dz=-Math.sin(yaw)*sign;
  const end=moveSafely(index,point,dx,dz);
  assert(Math.hypot(end.x-point.x-dx,end.z-point.z-dz)<.001,id+' paso lateral interrumpido');
  lateral.push(+Math.hypot(end.x-point.x,end.z-point.z).toFixed(5));
 }
 const query=new URL(enlaceC18('C18',id),'https://example.invalid/').searchParams;
 assert.equal(query.get('edificio'),id);assert.equal(query.get('movement'),'walk');
 const sight = new Vector3(-Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch));
 let vanosP14=null;
 if(id==='C3-09'){
  const modelCamera=new PerspectiveCamera(63,440/956,.1,1600);
  modelCamera.position.copy(camera.position);
  modelCamera.rotation.set(pitch,yaw,0,'YXZ');
  modelCamera.updateMatrixWorld();
  const record=blocks.find(b=>b.id===id);
  const facade=record.facades.find(f=>f.edge===0);
  const [a,b]=record.points, length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  vanosP14=facade.bays.map(bay=>{
   const corners=[];
   for(const dx of [-bay.w/2,bay.w/2]){
    const t=(bay.x+dx)/length;
    for(const h of [bay.b,bay.b+bay.h]){
     const p=new Vector3(a[0]+t*(b[0]-a[0]),h,a[1]+t*(b[1]-a[1])).project(modelCamera);
     assert(p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1,'Vano P14 fuera de cuadro vertical');
     corners.push([Math.round((p.x+1)*220),Math.round((1-p.y)*478)]);
    }
   }
   return corners;
  });
 }
 const ray=new Raycaster(new Vector3(entry.x,1.74,entry.z),sight,0,300);
 const hits=ray.intersectObjects(meshes,false);
 const first=hits.find(hit=>owners.has(hit.object));
 assert.equal(first&&owners.get(first.object),id,'El encuadre de '+id+' mira primero a otro edificio');
 entries.push({...entry,...(vanosP14?{vanosP14px:vanosP14}:{}),primerEdificioEnRayoCentral:first?owners.get(first.object):null,
  primerImpactoM:first?.distance??null,objetivoEsPrimerEdificio:first?owners.get(first.object)===id:false,osmWay:distances[0][1],distanciaEjeM:distances[0][0],pasoLateralM:lateral});
}
console.log(JSON.stringify({sources,waysOSMUnicos:distinctWays.size,comparacionesOSM:Object.values(sources).reduce((a,b)=>a+b,0)*actual.size,
 coincidenciasDeEnvolventes:overlapCandidates,colliders:colliders.length,entries},null,2));
