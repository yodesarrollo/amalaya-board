// Ejecutar desde la raíz. Comprueba los cinco puntos virtuales contra el mundo vivo y
// las dos capas OSM que carga el visor. Un primer descarte por envolventes disjuntas
// es concluyente: si aparece un candidato, exigir la intersección poligonal antes de decidir.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {crearMundoLigero} from './mundo-ligero.mjs';
import {c14WalkReview} from '../public/levantamiento/sector-visor.js';
import {createCollisionIndex,blocked,moveSafely} from '../public/levantamiento/walk-navigation.js';
const root='public/levantamiento';
const readJson=async name=>JSON.parse(await readFile(root+'/'+name));
const {blocks}=await readJson('cuadras.json');
const block=blocks.find(block=>block.id==='C14');
const bounds=points=>({
 minX:Math.min(...points.map(p=>p[0])), maxX:Math.max(...points.map(p=>p[0])),
 minZ:Math.min(...points.map(p=>p[1])), maxZ:Math.max(...points.map(p=>p[1])),
});
const lot=bounds(block.boundaryLocal.coordinates.flat(2)),osm=[];
for(const layer of ['osm-context','osm-plaza-hidalgo']){
 const file='data/'+layer+'.json';
 assert.deepEqual(await readFile(root+'/visor/'+file),await readFile(root+'/'+file));
 const elements=(await readJson(file)).elements.filter(o=>o.tags?.building || o.tags?.['building:part']);
 const candidates=[];
 for(const item of elements){
  assert(item.geometry?.length,'Revisar geometría OSM '+item.id);
  const envelope=bounds(item.geometry.map(p=>[(p.lon+110.9547151)*97200,(29.076115-p.lat)*110950]));
  if(envelope.maxX>=lot.minX && envelope.maxZ>=lot.minZ && envelope.minX<=lot.maxX && envelope.minZ<=lot.maxZ)candidates.push(item.id);
 }
 assert.deepEqual(candidates,[],'Revisar candidato OSM en C14');
 osm.push({layer,edificiosOPartes:elements.length,candidates});
}
const {world}=await crearMundoLigero(root);
const index=createCollisionIndex(world.userData.navigationColliders);
const entries=[];
for(const id of block.buildingIds){
 const cam=c14WalkReview('?cuadra=C14&edificio='+id);
 assert.equal(cam.id,id);
 const start={x:cam.x,y:.08,z:cam.z};
 assert(!blocked(index,start),'Inicio: '+id);
 const heading=cam.headingDegrees*Math.PI/180,dx=Math.sin(heading),dz=-Math.cos(heading);
 const step=moveSafely(index,start,dx,dz);
 assert(Math.hypot(step.x-start.x-dx,step.z-start.z-dz)<1e-5,'Primer metro hacia el frente: '+id);
 entries.push({id,x:start.x,z:start.z,rumbo:cam.headingDegrees,pasoLibre_m:1});
}
assert.equal(c14WalkReview('?cuadra=C14').id,'C14');
assert.equal(c14WalkReview('?cuadra=C21&edificio=D2-16'),null);
console.log(JSON.stringify({entradas:entries,envolventeINEGI:lot,capasOSM:osm},null,2));
