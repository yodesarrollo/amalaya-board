// Input to blender-c12.py. Meshes are read after all plan and facade refinements.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {Vector3} from 'three';
import {createWorld} from '../public/levantamiento/world.js';

// In this constructor overview:true skips the final cross-owner merge. No
// overviewExport flag or lightweight packet is passed to the facade factory.
const originalFetch=globalThis.fetch;
let world;
try{
  globalThis.fetch=async name=>({ok:true,json:async()=>JSON.parse(await readFile('public/levantamiento/'+name))});
  world=await createWorld('',undefined,'pilot',{overview:true});
}finally{
  globalThis.fetch=originalFetch;
}
world.updateMatrixWorld(true);
const ids=['D1-03','D1-04'];
const owners={},meshes=[];
world.traverse(owner=>{
  const id=owner.userData.buildingId;
  if(!ids.includes(id)||owner.userData.frontageId!=='cuadra-'+id)return;
  assert(!owners[id],'Duplicate owner '+id);
  owners[id]={name:owner.name,plan:owner.userData.fittedPlan,outline:owner.userData.visualOutline??owner.userData.fittedPlan.points};
});
assert.deepEqual(Object.keys(owners).sort(),ids);
const bounds=ids.flatMap(id=>owners[id].plan.points);
const min=(axis)=>Math.min(...bounds.map(p=>p[axis]))-25;
const max=(axis)=>Math.max(...bounds.map(p=>p[axis]))+25;
const [xmin,xmax,zmin,zmax]=[min(0),max(0),min(1),max(1)];
world.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.geometry?.attributes.position)return;
  let id,ground;
  for(let p=mesh;p;p=p.parent){
    if(!p.visible)return;
    if(p.userData.frontageId==='cuadra-'+p.userData.buildingId&&ids.includes(p.userData.buildingId))id=p.userData.buildingId;
    if(p.userData.visualFit?.kind)ground=p.userData.visualFit;
  }
  if(!id&&!ground)return;
  const g=mesh.geometry,position=g.attributes.position;
  const indices=g.index?.array??Array.from({length:position.count},(_,i)=>i);
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  const instance=mesh.matrixWorld.clone();
  const triangles=[];
  for(let k=0;k<(mesh.isInstancedMesh?mesh.count:1);k++){
    const matrix=mesh.matrixWorld.clone();
    if(mesh.isInstancedMesh){mesh.getMatrixAt(k,instance);matrix.multiply(instance);}
    const pts=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix).toArray());
    for(let i=0;i<indices.length;i+=3){
      const vs=[pts[indices[i]],pts[indices[i+1]],pts[indices[i+2]]];
      if(ground&&!id&&(vs.every(p=>p[0]<xmin)||vs.every(p=>p[0]>xmax)||vs.every(p=>p[2]<zmin)||vs.every(p=>p[2]>zmax)))continue;
      const group=g.groups.find(s=>i>=s.start&&i<s.start+s.count);
      const mat=materials[group?.materialIndex??0];
      if(!mat?.visible)continue;
      triangles.push([...vs.flat(),mat.color.getHexString()]);
    }
  }
  if(triangles.length)meshes.push({owner:id??'Suelo',name:mesh.name,triangles});
});
for(const id of ids)assert(meshes.some(m=>m.owner===id),'Missing meshes: '+id);
await writeFile(process.argv[2],JSON.stringify({owners,meshes}));
