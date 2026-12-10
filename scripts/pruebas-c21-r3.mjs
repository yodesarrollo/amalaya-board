// Regression checks for M8-31 / C21 R3 in the exact published phone binary.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {crearMundoLigero} from './mundo-ligero.mjs';

const root='public/levantamiento/';
const bytes=await readFile(root+'modelo-ligero.bin');
const meta=JSON.parse(await readFile(root+'modelo-ligero.json'));
assert.equal(bytes.length,meta.triangles*20,'Binary length matches metadata');

const triangleKey=(xyz,color)=>[
 xyz.slice(0,3).join(','),xyz.slice(3,6).join(','),xyz.slice(6,9).join(','),
].sort().join(';')+';'+color;
const actual=new Set();
const triangles=[];
for(let offset=0;offset<bytes.length;offset+=20){
 const xyz=Array.from({length:9},(_,i)=>bytes.readInt16LE(offset+i*2));
 actual.add(triangleKey(xyz,meta.palette[bytes.readUInt16LE(offset+18)]));
 triangles.push(Array.from({length:3},(_,i)=>[xyz[i*3]*meta.scale,xyz[i*3+1]*meta.scale,xyz[i*3+2]*meta.scale]));
}

// Repeat the generator's exact front-face, shading and quantization rules.
function exactKeys(mesh){
 const p=mesh.geometry.attributes.position,idx=mesh.geometry.index?.array||Array.from({length:p.count},(_,i)=>i);
 const keys=[];mesh.updateMatrixWorld(true);
 for(let i=0;i<idx.length;i+=3){
  const vs=[0,1,2].map(j=>{
   const k=idx[i+j],v={x:p.getX(k),y:p.getY(k),z:p.getZ(k)};
   const e=mesh.matrixWorld.elements,x=v.x,y=v.y,z=v.z;
   return {x:e[0]*x+e[4]*y+e[8]*z+e[12],y:e[1]*x+e[5]*y+e[9]*z+e[13],z:e[2]*x+e[6]*y+e[10]*z+e[14]};
  });
  const ab={x:vs[1].x-vs[0].x,y:vs[1].y-vs[0].y,z:vs[1].z-vs[0].z};
  const ac={x:vs[2].x-vs[0].x,y:vs[2].y-vs[0].y,z:vs[2].z-vs[0].z};
  const n={x:ab.y*ac.z-ab.z*ac.y,y:ab.z*ac.x-ab.x*ac.z,z:ab.x*ac.y-ab.y*ac.x};
  const size=Math.hypot(n.x,n.y,n.z);if(size<.005)continue;
  const front=mesh.userData.liteFront;if(!front||n.x*front[0]+n.z*front[1]<size*.70)continue;
  const shade=.68+.32*Math.abs((n.x*-.3+n.y+n.z*.25)/(size*1.074));
  const color=mesh.material.color.getHex();
  const hex='#'+[(color>>16)&255,(color>>8)&255,color&255].map(v=>Math.round(v*shade).toString(16).padStart(2,'0')).join('');
  const xyz=vs.flatMap(v=>[v.x,v.y,v.z].map(x=>Math.round(x/meta.scale)));
  const a=[0,1,2].map(j=>xyz[3+j]-xyz[j]),b=[0,1,2].map(j=>xyz[6+j]-xyz[j]);
  if(a[1]*b[2]===a[2]*b[1]&&a[2]*b[0]===a[0]*b[2]&&a[0]*b[1]===a[1]*b[0])continue;
  keys.push(triangleKey(xyz,hex));
 }
 return keys;
}

const {world}=await crearMundoLigero('public/levantamiento');world.updateMatrixWorld(true);
const featureReport={};
for(const prefix of [
 'B3-01/1/Paramento · moldura de arco','B3-01/1/Paramento · reja',
 'EB-NW/0/Paramento · marco rectangular','EB-NW/0/Paramento · reja',
 'EB-NW/3/Paramento · marco rectangular','EB-NW/3/Paramento · reja',
]){
 let mesh;world.traverse(o=>{if(o.isMesh&&o.userData.liteFeature===prefix)mesh=o;});
 assert(mesh,prefix+': feature exists in detailed world');
 const keys=exactKeys(mesh);assert(keys.length>0,prefix+': has quantized front faces');
 const present=keys.filter(k=>actual.has(k)).length;
 assert.equal(present,keys.length,prefix+': every visible face survives in phone binary');
 featureReport[prefix]={faces:keys.length,present};
}

// The 45 terrace posts are checked by spatial rhythm, not by color or mesh label.
const west=[80.62,-38.629],east=[91.8,-39.151],dx=east[0]-west[0],dz=east[1]-west[1];
const length=Math.hypot(dx,dz),inset=.22,postHits=[];
for(let i=0;i<45;i++){
 const f=.035+.93*i/44;
 const center=[west[0]+dx*f-dz/length*inset,west[1]+dz*f+dx/length*inset];
 const hits=triangles.filter(t=>t.some(v=>Math.hypot(v[0]-center[0],v[2]-center[1])<.085&&v[1]>=4.5&&v[1]<=6.5)).length;
 assert(hits>0,`B3-01 railing post ${i+1}/45 absent from phone binary`);postHits.push(hits);
}

console.log(JSON.stringify({pass:true,binary:{triangles:meta.triangles,bytes:bytes.length,version:meta.version},railing:{posts:`${postHits.length}/45`,minFaces:Math.min(...postHits)},features:featureReport},null,2));
