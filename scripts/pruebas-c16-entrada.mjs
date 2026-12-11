import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3} from 'three';
import {c16WalkCamera,enterBoardPoint} from '../public/levantamiento/sector-visor.js';
import {createCollisionIndex,blocked,moveSafely} from '../public/levantamiento/walk-navigation.js';
import {createWorld} from '../public/levantamiento/world.js';

const root='public/levantamiento/';
const cameras=JSON.parse(await readFile(root+'evidence/C16/20261110-modelado/camaras.json','utf8'));
let world;
const originalFetch=globalThis.fetch;
try{
  globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(root+url,'utf8'))});
  world=await createWorld('',undefined,'pilot',{overview:true});
}finally{
  globalThis.fetch=originalFetch;
}
assert.equal(c16WalkCamera('?cuadra=C21'),null);
assert.equal(c16WalkCamera('?cuadra=C16&movement=fly'),null);
const colliders=world.userData.navigationColliders;
const index=createCollisionIndex(colliders);
const entries=[];
for(const [id,expected] of [['D3-16','garmendia'],['D3-17','enrique-quijada'],['','felipe-salido']]){
  const review=c16WalkCamera('?cuadra=C16&movement=walk&edificio='+id);
  const record=cameras.find(([key])=>key===expected);
  assert.deepEqual([review.id,review.lat,review.lon,review.headingDegrees],record.slice(0,4));
  const x=(review.lon+110.9547151)*97200;
  const z=(29.076115-review.lat)*110950;
  const pos={x,y:.08,z};
  assert(!blocked(index,pos),review.name+' empieza en colisión');
  const yaw=-review.headingDegrees*Math.PI/180;
  const camera={position:new Vector3(x,1.74,z)};
  enterBoardPoint({camera,point:pos,previous:new Vector3(),yaw,mode:'walk',colliders,notify:()=>{}});
  assert.equal(camera.position.x,x);
  assert.equal(camera.position.z,z);
  // Both lateral directions move along the street in front of each façade.
  const side=[];
  for(const sign of [-1,1]){
    const dx=Math.cos(yaw)*sign;
    const dz=-Math.sin(yaw)*sign;
    const end=moveSafely(index,pos,dx,dz);
    const error=Math.hypot(end.x-x-dx,end.z-z-dz);
    assert(error<.001,review.name+' tiene el paso lateral bloqueado');
    side.push(Number(Math.hypot(end.x-x,end.z-z).toFixed(5)));
  }
  entries.push({edificio:id||null,camara:review.id,x,z,rumbo:review.headingDegrees,desplazamientosLateralesM:side});
}
console.log(JSON.stringify({colisionadores:colliders.length,entradas:entries},null,2));
