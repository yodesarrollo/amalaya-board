// Precompute the overview once at publication; phones never construct the detailed world.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Color} from 'three';
import {PAGE_FACES,packFacePages} from './compactar-paginas-ligeras.mjs';
import {lodTriangles} from './lod-ligero.mjs';
import {columns,cellInfo} from '../src/seguimiento3d-model.js';
import {crearMundoLigero} from './mundo-ligero.mjs';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';
const root='public/levantamiento',{R,world,source}=await crearMundoLigero(root);
const data=JSON.parse(await readFile('public/seguimiento-3d.json','utf8'));
const buildingOwners=data.blocks.flatMap(b=>b.buildings).filter(b=>!b.publicSpace).flatMap(b=>b.modelReference?.owners||[b.modelReference?.owner]).filter(Boolean).concat('OB-01 · cubierta');
world.updateMatrixWorld(true);const faces=[],palette=[],colors=new Map();let originalTriangles=0;const faceKeys=new Set();let collapsedTriangles=0,duplicateTriangles=0;
const visibleChain=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const packedBuildings=new Set(['C3-01','C3-02','C3-03','B3-02','B3-03','EB-NE','EB-SE','A1-01','A1-04','A3-02','A3-03','A3-04','A3-05','A3-06','A3-07','A3-08','A3-09','B3-04','CH-GA-OXXO','A3-01','SER-HSBC','A2-01','A2-02','A2-03','A2-04','SER-BLEY','SER-SANT','A1-02','A1-03']);
const deltaPages=new Set();let packFace=false;
const collect=m=>{
 packFace=false;
 for(let p=m;p;p=p.parent)if(packedBuildings.has(p.userData.buildingId)){packFace=true;break;}
 if(m.userData.liteLod&&visibleChain(m))lodFaces(m);
 if(m.userData.lite==='skip')return;
 if(!m.isMesh||!m.geometry?.attributes.position||/Icosahedron|Sphere|Torus|Tube|Cylinder/.test(m.geometry.type))return;
 let buildingFace=false,reviewedFrontage=false,ownerId;
 for(let p=m;p;p=p.parent){if(!p.visible)return;ownerId??=p.userData.buildingId;if(p.userData.frontageId)reviewedFrontage=true;if(buildingOwners.some(name=>p.name.startsWith(name)))buildingFace=true;}
 // Structural surfaces keep every triangle; grilles and trim may simplify in the overview.
 if(reviewedFrontage)buildingFace=/^Paramento · (muro|cubierta|base|cierre)/.test(m.name);
 buildingFace=(buildingFace||m.userData.liteStructural===true)&&!m.isInstancedMesh;
 // Sample the ordinary arches on the 5 cm overview grid. The walk uses the
 // original curves; the crown is a separate mesh and retains its own profile.
 let geometry=m.geometry;
 if(ownerId==='EB-SW'&&geometry.type==='ExtrudeGeometry'&&
    (m.name==='Paramento · muro con vanos reales'||m.name==='Paramento · cierre retranqueado')){
  const {shapes,options}=geometry.parameters;
  geometry=new geometry.constructor(shapes,{...options,curveSegments:5});
 }
 const p=geometry.attributes.position;if(p.count>15000)return;
 const idx=geometry.index?.array||Array.from({length:p.count},(_,i)=>i),mats=Array.isArray(m.material)?m.material:[m.material],mat=m.matrixWorld.clone(),instance=mat.clone();
 for(let k=0;k<(m.isInstancedMesh?m.count:1);k++){
  if(m.isInstancedMesh){m.getMatrixAt(k,instance);mat.multiplyMatrices(m.matrixWorld,instance);}else mat.copy(m.matrixWorld);
  const pts=[];for(let i=0;i<p.count;i++)pts.push(new R.Vector3().fromBufferAttribute(p,i).applyMatrix4(mat));
  for(let i=0;i<idx.length;i+=3){const vs=[pts[idx[i]],pts[idx[i+1]],pts[idx[i+2]]];if(vs.some(v=>!v.toArray().every(Number.isFinite))||(!buildingFace&&vs.every(v=>v.y>35))||vs.every(v=>v.y<-.2))continue;
   const n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])),size=n.length();if(size<.005)continue;originalTriangles++;
   // Only the underside where the four EB-SW groups rest on the ground.
   // Their visible plinth edges and recessed entrances remain in the overview.
   if(ownerId==='EB-SW'&&(m.name==='Paramento · muro con vanos reales'||m.name.startsWith('Paramento · base '))&&
      n.y/size<-.999&&vs.every(v=>v.y<.051))continue;
   // Facade ornaments in a 5 cm overview need their street-facing surface.
   // The close-up walk uses their full mesh with its sides, reveals and backs.
   const front=m.userData.liteFront;
   if(front&&n.x*front[0]+n.z*front[1]<size*.70)continue;
   // Overview LOD roof: only the upward cap; its underside and edges hide behind the walls.
   if(m.userData.lite==='top'&&n.y/size<.999)continue;
   // Overview LOD boxes (parapets, rooftop equipment): no underside, no sliver ends.
   if(m.userData.lite==='caras'&&(n.y/size<-.999||size<.05))continue;
   // Keep building wall/roof faces even when small: dropping these opens holes.
   // Only unrelated/instanced decoration may use the area simplification.
   if(!buildingFace&&!m.name.startsWith('Planta física · ')&&!m.userData.visualFit&&size<1)continue;
   const group=geometry.groups.find(g=>i>=g.start&&i<g.start+g.count),material=mats[group?.materialIndex||0];if(material?.visible===false)continue;
   store(vs,n,size,material?.color?.getHex()??0xc3bcab);
  }
 }
};
function store(vs,n,size,c){
 const shade=.68+.32*Math.abs((n.x*-.3+n.y+n.z*.25)/(size*1.074));
 const hex='#'+[((c>>16)&255),(c>>8)&255,c&255].map(v=>Math.round(v*shade).toString(16).padStart(2,'0')).join('');
 if(!colors.has(hex)){colors.set(hex,palette.length);palette.push(hex);}
 const xyz=vs.flatMap(v=>v.toArray().map(x=>Math.round(x/.05)));if(xyz.some(x=>x<-32768||x>32767))throw Error('Overview coordinate out of bounds');
 // Quantization can collapse sub-5cm triangles; removing zero-area faces
 // changes no visible surface and avoids paying for invisible geometry.
 const a=[0,1,2].map(j=>xyz[3+j]-xyz[j]),b=[0,1,2].map(j=>xyz[6+j]-xyz[j]);
 if(a[1]*b[2]===a[2]*b[1]&&a[2]*b[0]===a[0]*b[2]&&a[0]*b[1]===a[1]*b[0]){collapsedTriangles++;return;}
 const key=[xyz.slice(0,3).join(','),xyz.slice(3,6).join(','),xyz.slice(6,9).join(',')].sort().join(';')+';'+colors.get(hex);
 if(faceKeys.has(key)){duplicateTriangles++;return;}faceKeys.add(key);
 if(packFace)deltaPages.add(Math.floor(faces.length/PAGE_FACES));
 faces.push([...xyz,colors.get(hex)]);
}
// Opt-in overview LOD (paramento wall() with liteLod): see scripts/lod-ligero.mjs.
let lodWalls=0,lodOpenings=0;
function lodFaces(o){
 for(const w of o.userData.liteLod){
  for(const {vs,color,part} of lodTriangles(w,R.Vector3)){
   if(vs.some(v=>!v.toArray().every(Number.isFinite)))continue;
   const n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])),size=n.length();
   if(size<(part?.startsWith('reja-')?1e-6:.005))continue;
   originalTriangles++;store(vs,n,size,new Color(color).getHex());
  }
  lodWalls++;lodOpenings+=w.bays.length;
 }
}
// Optional provenance for the packed faces. Only the audit pays for tracking.
const auditPath=process.argv[2]==='--atribucion'?process.argv[3]:null;
if(process.argv[2]==='--atribucion'&&!auditPath)throw Error('Falta la ruta para la atribución');
const spans=[],plans={};
function collectWithOwner(mesh){
 if(mesh.userData.buildingId&&mesh.userData.fittedPlan?.points)plans[mesh.userData.buildingId]=mesh.userData.fittedPlan.points;
 const first=faces.length;
 collect(mesh);
 if(first===faces.length)return;
 let owner=mesh;
 while(owner&&!owner.userData.buildingId)owner=owner.parent;
 if(owner)spans.push({id:owner.userData.buildingId,part:mesh.name,feature:mesh.userData.liteFeature,first,count:faces.length-first});
}
const collector=auditPath?collectWithOwner:collect;
world.traverse(collector);
const actualTriangles=faces.length,concept=R.createConcept();world.add(concept);world.updateMatrixWorld(true);concept.traverse(collector);
// Consecutive triangles often share vertices. Keep a shared vertex in the
// same byte slots to improve transfer compression. Cyclic rotations preserve
// winding, face order, quantized coordinates and already-baked lighting.
const bytes=Buffer.alloc(faces.length*20);
let previous=null;
for(let i=0;i<faces.length;i++){
 const face=faces[i];
 let offset=0,best=0;
 if(previous){
  for(const rotation of [0,3,6]){
   let matches=0;
   for(const j of [0,3,6]){
    const k=(rotation+j)%9;
    if(previous[j]===face[k]&&previous[j+1]===face[k+1]&&previous[j+2]===face[k+2])matches++;
   }
   if(matches>best){best=matches;offset=rotation;}
  }
 }
 const ordered=Array.from({length:9},(_,j)=>face[(offset+j)%9]);
 for(let j=0;j<9;j++)bytes.writeInt16LE(ordered[j],i*20+j*2);
 bytes.writeUInt16LE(face[9],i*20+18);
 previous=ordered;
}
const version=createHash('sha256').update(bytes).digest('hex').slice(0,12);
if(auditPath){
 const released=await readFile(root+'/modelo-ligero.bin');
 if(!bytes.equals(released))throw Error('La geometría regenerada difiere del binario servido');
 await writeFile(auditPath,JSON.stringify({version,spans,plans}));
 process.exit(0);
}
await writeFile(root+'/modelo-ligero.bin',bytes);
// Keep the original published URL for existing readers of the 20-byte format.
// The current viewer fetches one payload, choosing the reversible page format.
const packed=packFacePages(bytes,deltaPages);
const packedHash=createHash('sha256').update(packed.bytes).digest('hex');
const mobileFile='modelo-ligero-movil.bin';
await writeFile(root+'/'+mobileFile,packed.bytes);
const mobile={format:'delta-caras-v1',url:'levantamiento/'+mobileFile+'?v='+packedHash.slice(0,12),sha256:packedHash,pages:packed.pages};

await writeFile(root+'/modelo-ligero.json',JSON.stringify({version,mobile,scale:.05,triangles:faces.length,actualTriangles,originalTriangles,collapsedTriangles,duplicateTriangles,lod:{walls:lodWalls,openings:lodOpenings},palette,url:'levantamiento/modelo-ligero.bin?v='+version,worldSha256:createHash('sha256').update(source).digest('hex'),limits:'Vista simplificada; las plantas y sus patios se conservan. El detalle permanece en el recorrido 3D.'}));
const c19Evidence=new Map(CUADRA_DETAILS.filter(packet=>packet.block==='C19').flatMap(packet=>
 packet.buildings.map(({id,hypothesis:{observed,estimated,interpretation}})=>
  [id,{observed,estimated,interpretation}])
));
const buildings=[];for(const col of columns(data)){
 const b=col.building,progress=b.visualProgress;let camera=null;
 if(progress?.manifest){const rec=JSON.parse(await readFile('public/'+progress.manifest));const cam=rec.camera||rec.current?.camera;camera=cam?{target:cam.target||cam.center,span:cam.span}:null;}
 buildings.push({id:b.id,name:b.name,block:col.block.id,zone:col.block.name,publicSpace:!!b.publicSpace,states:Object.fromEntries(Object.keys(data.taskDefinitions).map(t=>[t,cellInfo(col,t).state])),image:progress?.current?.url||progress?.baseline?.url,record:progress?.manifest,camera,evidence:c19Evidence.get(b.id)});
}
const compact={updatedAt:data.updatedAt,taskDefinitions:data.taskDefinitions,buildings};
await writeFile('public/seguimiento-ligero.json',JSON.stringify(compact));
console.log(`Vista ligera: ${faces.length}/${originalTriangles} caras, ${bytes.length} bytes; índice ${Buffer.byteLength(JSON.stringify(compact))} bytes, ${buildings.length} entradas.`);
