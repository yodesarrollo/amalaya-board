import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3} from 'three';
import {C17_WALK_START, enterBoardPoint} from '../public/levantamiento/sector-visor.js';
import {blocked, createCollisionIndex, moveSafely} from '../public/levantamiento/walk-navigation.js';
import {createWorld} from '../public/levantamiento/world.js';

const cameras=JSON.parse(await readFile('public/levantamiento/evidence/C17/20261110-modelado/camaras.json'));
const entry=C17_WALK_START;
assert.deepEqual([entry.id,entry.lat,entry.lon,entry.headingDegrees],cameras.find(c=>c[0]===entry.id).slice(0,4));
const previousFetch=globalThis.fetch;
let world;
try {
  globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile('public/levantamiento/'+url))});
  world=await createWorld('',undefined,'pilot',{overview:true});
} finally { globalThis.fetch=previousFetch; }
const colliders=world.userData.navigationColliders;
const index=createCollisionIndex(colliders);
const anchor={x:(entry.lon+110.9547151)*97200,y:.08,z:(29.076115-entry.lat)*110950};
const camera={position:new Vector3(anchor.x,1.74,anchor.z)};
const previous=new Vector3(0,1.74,0);
enterBoardPoint({camera,point:anchor,previous,yaw:-entry.headingDegrees*Math.PI/180,mode:'walk',colliders,notify:()=>{}});
assert.equal(camera.position.x,anchor.x);
assert.equal(camera.position.z,anchor.z);
assert(!blocked(index,anchor));
const angle=entry.headingDegrees*Math.PI/180;
const vectors={avance:[Math.sin(angle),-Math.cos(angle)],retroceso:[-Math.sin(angle),Math.cos(angle)],izquierda:[-Math.cos(angle),-Math.sin(angle)],derecha:[Math.cos(angle),Math.sin(angle)]};
const testWalk=[];
for(const [direction,[dx,dz]] of Object.entries(vectors)) {
  const to=moveSafely(index,anchor,dx,dz);
  assert(Math.hypot(to.x-anchor.x-dx,to.z-anchor.z-dz)<1e-7,direction);
  const back=moveSafely(index,to,-dx,-dz);
  assert(Math.hypot(back.x-anchor.x,back.z-anchor.z)<1e-7,direction+' · regreso');
  testWalk.push({direction,metres:Math.hypot(to.x-anchor.x,to.z-anchor.z),roundTripError:Math.hypot(back.x-anchor.x,back.z-anchor.z)});
}
console.log(JSON.stringify({building:'D3-18',entry,anchor,colliders:colliders.length,adjustmentMetres:0,testWalk},null,2));
