// Compare the walked exterior with the triangles delivered to the phone.
// Pass a server's /levantamiento/ URL to check the actual HTTP payload.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {PerspectiveCamera,Raycaster,Vector2,Vector3} from 'three';
import {expandFacePages} from '../public/levantamiento/delta-caras-v1.js';
import {createWorld} from '../public/levantamiento/world.js';
import {colisiones, firmas, BASE_FIRMAS} from './firmas-colisiones.mjs';

const root='public/levantamiento/';
const endpoint=process.argv[2];
async function asset(name){
  if(!endpoint)return readFile(root+name);
  const response=await fetch(new URL(name,endpoint));
  assert(response.ok,`HTTP ${response.status}: ${name}`);
  return Buffer.from(await response.arrayBuffer());
}
const meta=JSON.parse(await asset('modelo-ligero.json'));
const binary=await asset('modelo-ligero.bin');
const digest=data=>createHash('sha256').update(data).digest('hex');
assert.equal(digest(binary).slice(0,12),meta.version);
assert.equal(binary.length,meta.triangles*20);
if(meta.mobile){
  const packed=await asset(new URL(meta.mobile.url,'http://local/').pathname.split('/').at(-1));
  assert.equal(digest(packed),meta.mobile.sha256);
  assert.equal(Buffer.compare(expandFacePages(packed,meta.triangles,meta.mobile.pages),binary),0);
}
function faceKey(coordinates,color){
  return [0,3,6].map(k=>coordinates.slice(k,k+3).join(',')).sort().join(';')+';'+color;
}
const delivered=new Set();
for(let i=0;i<binary.length;i+=20){
  const q=Array.from({length:9},(_,j)=>binary.readInt16LE(i+2*j));
  // Only 79–81 are compared. Keep this filter outside the matching logic.
  const x=q[0]*meta.scale, z=q[2]*meta.scale;
  if(x>=-180&&x<=-110&&z>=70&&z<=220)
    delivered.add(faceKey(q,meta.palette[binary.readUInt16LE(i+18)]));
}

// Keep each walk owner inspectable by skipping only the final cross-owner merge.
const originals=globalThis.fetch;
let world;
try{
  globalThis.fetch=async name=>({ok:true,json:async()=>JSON.parse(await readFile(root+name))});
  world=await createWorld('',undefined,'pilot',{overview:true});
} finally { globalThis.fetch=originals; }
world.updateMatrixWorld(true);
const frozen=JSON.parse(await readFile(BASE_FIRMAS)).groups;
const collision=firmas(colisiones(world));
const units={
  'D1-03':{
    bandaAzul:['3b6297',4.9,6.3], bandaAmarilla:['d6bd59',4.9,6.3], rejaEste:['3b6297',.7,3.8],
    vidrio1:['526e70'], vidrio2:['46666c'], vidrio3:['607f82'], vidrio4:['789393'],
    perfiles:['b5bdb7'], puerta:['4b676d']
  },
  'D1-04':{
    rejaPorton:['3a4142'], panelAzul:['387b9f'], jambasPorton:['b8b9b0'],
    vanosAltos1:['46504b'], vanosAltos2:['555e53'], jambasAltas:['aaa99b'],
    juntasOeste:['b7b9ae']
  },
  'C1-12':{cubierta:['a4aaa4'],mallaRomboidal:['8d9b94'],pisoPatio:['b0aa99']}
};

// The original quantized faces and baked colours for these 19 features were
// independently enumerated in 0835523. Group hashes also lock the counts.
const baseMobile={
  'D1-03':'6cb08d91bd55571020bf375c98934ebce99f8b989e73342d27a3bac568df868e',
  'D1-04':'c65796b8c404c67fc967c7c6463ff257527a4c20a84a1460acc7c8f8a537a026',
  'C1-12':'34bfda342ecad64afa9a9ea1fd5cbc3fdd744b10c0012cbb2e9b2664ecfd5cb3'
};
const report={binarySha256:digest(binary),mobileSha256:meta.mobile?.sha256,version:meta.version,units:{}};
const glassFaces=new Map();
for(const [id,features] of Object.entries(units)){
  const owner=world.getObjectByName('Planta física · '+id);
  assert.equal(owner?.userData.buildingId,id);
  assert.deepEqual(collision[id],frozen[id],id+': colisiones del recorrido');
  const results={};
  for(const [name,[color,min=-Infinity,max=Infinity]] of Object.entries(features)){
    const keys=new Set();
    owner.traverse(mesh=>{
      if(!mesh.isMesh||mesh.material.color.getHexString()!==color)return;
      const p=mesh.geometry.attributes.position;
      const index=mesh.geometry.index;
      for(let i=0;i<(index?.count??p.count);i+=3){
        const vertices=[0,1,2].map(j=>new Vector3().fromBufferAttribute(p,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld));
        const y=vertices.reduce((s,v)=>s+v.y/3,0);
        if(y<min||y>max)continue;
        const [a,b,c]=vertices;
        const n=b.clone().sub(a).cross(c.clone().sub(a));
        if(n.length()<.005)continue;
        const shade=.68+.32*Math.abs((-.3*n.x+n.y+.25*n.z)/(1.074*n.length()));
        const hex='#'+color.match(/../g).map(channel=>Math.round(parseInt(channel,16)*shade).toString(16).padStart(2,'0')).join('');
        const q=vertices.flatMap(v=>v.toArray().map(x=>Math.round(x/meta.scale)));
        const key=faceKey(q,hex);
        if(delivered.has(key)){
          keys.add(key);
          if(id==='D1-03'&&name.startsWith('vidrio'))glassFaces.set(key,'#'+color);
        }
      }
    });
    results[name]={triangles:keys.size,sha256:digest([...keys].sort().join('\n'))};
    assert(keys.size>=2,id+'/'+name+': hacen falta caras reales con posición y color del rasgo histórico');
  }
  assert.equal(digest(JSON.stringify(results)),baseMobile[id],id+': firma de los rasgos móviles auditados');
  report.units[id]={colliders:collision[id],features:results};
}
// Reproduce Reina's northern camera at the original horizontal FOV and pixel centers.
const viewport=[440,956];
const measurements=JSON.parse(await readFile(root+'evidence/C12/20261209-modelado/mediciones-c12.json'));
const north=measurements.cameras.find(cam=>cam.name==='CAM-79-norte');
const toWorld=([x,y,z])=>new Vector3(x,z,-y);
const aspect=viewport[0]/viewport[1];
const verticalFov=2*Math.atan(Math.tan(north.fov_deg*Math.PI/360)/aspect)*180/Math.PI;
const camera=new PerspectiveCamera(verticalFov,aspect,.1,180);
camera.position.copy(toWorld(north.positionBlender_m));
camera.lookAt(camera.position.clone().add(toWorld(north.directionBlender)));
camera.updateMatrixWorld(true);
const caster=new Raycaster();
const owner79=world.getObjectByName('Planta física · D1-03');
const hit=new Vector3(), points=Array.from({length:3},()=>new Vector3());
const quantized=Array.from({length:meta.actualTriangles},(_,i)=>
  Array.from({length:9},(_,j)=>binary.readInt16LE(i*20+2*j)));
function nearestLite(ray){
  let first=null,depth=Infinity;
  for(const [i,face] of quantized.entries()){
    for(let v=0;v<3;v++)points[v].set(face[v*3],face[v*3+1],face[v*3+2]).multiplyScalar(meta.scale);
    if(!ray.intersectTriangle(...points,false,hit))continue;
    const distance=ray.origin.distanceTo(hit);
    if(distance<camera.near||distance>=depth)continue;
    depth=distance;
    first={i,distance};
  }
  const rgb=meta.palette[binary.readUInt16LE(first.i*20+18)];
  const key=faceKey(quantized[first.i],rgb);
  return {...first,rgb,sourceMaterial:glassFaces.get(key)};
}
const rows=[[455,'#789393'],[469,'#607f82'],[485,'#46666c'],[499,'#526e70']];
report.rays={viewport,camera:north.name,samples:[]};
for(const [y,glass] of rows)for(const x of [278,282,285,289]){
  caster.setFromCamera(new Vector2(2*(x+.5)/viewport[0]-1,1-2*(y+.5)/viewport[1]),camera);
  const detail=caster.intersectObject(owner79,true)[0];
  const detailedMaterial='#'+detail?.object.material.color.getHexString();
  assert.equal(detailedMaterial,glass,`D1-03 detalle, píxel ${x},${y}`);
  const lite=nearestLite(caster.ray);
  assert.equal(lite.sourceMaterial,glass,`D1-03 binario de 5 cm, píxel ${x},${y}`);
  report.rays.samples.push({pixel:[x,y],detailedMaterial,detailedDistance:detail.distance,lite});
}
console.log(JSON.stringify(report,null,2));
