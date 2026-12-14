// C24/64 · control de las dos rutas de WebGL, las caras móviles y la banqueta.
import {Box3,Vector3,Triangle,Ray} from 'three'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {loadWorld} from './sidewalk-real/load-world.mjs'
import {montarArquitectura} from '../public/levantamiento/arquitectura-pac.js'
import {vertices,superficie} from '../public/levantamiento/arquitectura-pac-c24-datos.js'
import {C24_64} from '../public/levantamiento/c24-64-data.js'
const root='public/levantamiento/'
const load=async path=>JSON.parse(await readFile(root+path))
const ring=(await load('ajuste-visual/cuadras.json')).surfaces.find(s=>s.kind==='sidewalk'&&s.id==='C24').polygons[0].holes[0]
const stations=(await load('../recorrido/red.json')).rutas.find(r=>r.id==='R-002').puntos
const rounded=x=>+x.toFixed(6),hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex')
const eye=p=>new Vector3((p.lng+110.9547151)*97200,1.74,(29.076115-p.lat)*110950)
const vec=a=>new Vector3(...a)
const light=superficie.map(([a,b,c,rgb])=>[vertices[a],vertices[b],vertices[c],rgb])
function control(triangles,boxes){
 let margin=Infinity,overlap=0,own=0
 for(const [a,b,c] of triangles){
  for(const [u,,v] of [a,b,c])ring.forEach(([x,z],i)=>{
   const [X,Z]=ring[(i+1)%ring.length]
   margin=Math.min(margin,((X-x)*(v-z)-(Z-z)*(u-x))/Math.hypot(X-x,Z-z))
  })
  const tri=new Triangle(vec(a),vec(b),vec(c))
  for(const box of boxes)if(box.intersectsTriangle(tri)){if(box.owner===C24_64.id)own++;else overlap++}
 }
 assert(margin>0)
 assert.equal(overlap,0)
 return {caras:triangles.length,minimoAlBorde:rounded(margin),crucesConColisionadoresAjenos:overlap,contactosConSuPropioCasco:own}
}
let reference
const report={id:C24_64.id,motores:[]}
for(const optimized of [false,true]){
 const {world,R}=await loadWorld({optimized})
 const id='C24 · A3-08 · frentes',group=world.getObjectByName(id)
 const original=world.getObjectByName('Planta física · A3-08'),position=original.geometry.attributes.position
 const before=hash(position.array),collisionHash=hash(world.userData.navigationColliders)
 assert.equal(original.geometry.parameters.shapes.holes.length,1)
 const neighborhood=new Box3(vec([147,0,-89]),vec([178,4,-49]))
 const boxes=world.userData.navigationColliders
  .map(b=>Object.assign(new Box3().copy(b),{owner:b.buildingId})).filter(b=>b.intersectsBox(neighborhood))
 const merged=new Map(),placed=new Set(),orphan=[]
 const front=group.children[0].matrixWorld.clone()
 world.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return
  if(o.name==='Superficies agrupadas para vista territorial'&&[0x131c22,0xbdc1bb,0xe3e3dc].includes(o.material.color.getHex()))merged.set(o,o.geometry.attributes.position.array.slice())
  if(o.userData.liteStructural!==undefined&&!o.parent.matrixWorld.equals(new R.Matrix4()))placed.add(o.parent)
 })
 const nonIdentity=[...placed].map(p=>p.name).sort()
 assert.equal(nonIdentity.length,5)
 for(const p of placed){
  const b=new R.Box3().setFromObject(p)
  if(p.parent===group)assert(b.min.z< -110)
  else if(p.name.startsWith('Planta física · A3-02'))assert(b.min.x>157&&b.max.x<198&&b.min.z> -175&&b.max.z< -148)
  else if(p.name.startsWith('Planta física · B3-02'))assert(b.min.x>118&&b.max.x<152&&b.min.z> -42&&b.max.z< -5)
  else orphan.push(p.name)
 }
 assert.deepEqual(orphan,[])
 const data=montarArquitectura(world,R)
 assert.equal(data.chihuahua,true)
 assert.equal(hash(position.array),before)
 assert.equal(hash(world.userData.navigationColliders),collisionHash)
 assert.equal(original.geometry.parameters.shapes.holes.length,1)
 const shell=[]
 const append=(mesh,prior)=>{
  const array=mesh.geometry.attributes.position.array
  for(let i=0;i<array.length;i+=9){
   if(prior&&prior[i]===array[i]&&prior[i+2]===array[i+2])continue
   shell.push([...[i,i+3,i+6].map(j=>Array.from(array.slice(j,j+3))),mesh.material.color.getHex()])
  }
 }
 for(const p of group.children){
  assert(p.matrixWorld.equals(new R.Matrix4()))
  for(const obj of p.children)append(obj)
 }
 const own=shell.length
 for(const [mesh,prior] of merged)append(mesh,prior)
 if(!optimized)reference=shell
 const remaining=new Set(reference)
 let error=0
 for(const face of shell){
  const best=[...remaining].find(other=>other[3]===face[3]&&face.slice(0,3).every((pt,i)=>pt.every((x,j)=>Math.abs(x-other[i][j])<.0001)))
  assert(best,'Sin coincidencia entre motores '+JSON.stringify(face))
  face.slice(0,3).forEach((pt,i)=>pt.forEach((x,j)=>{error=Math.max(error,Math.abs(x-best[i][j]))}))
  remaining.delete(best)
 }
 assert.equal(remaining.size,0)
 const values=control(shell,boxes)
 if(!optimized)report.movil=control(light,boxes)
 const compare=C24_64.faces[0].bays.map((bay,i)=>{
  const p=stations.find(p=>p.clave===(i<3?'P02':'P01a')),origin=eye(p)
  const target=vec([bay.x,bay.b+bay.h/2,0]).applyMatrix4(front)
  const ray=new Ray(origin,target.clone().sub(origin).normalize())
  const distances=[shell,light].map(meshes=>{
   let nearest=Infinity
   // El visor ligero ensancha lamas y rejas. Contrastar el mismo plano de cierre.
   for(const [a,b,c,rgb] of meshes){
    if(rgb!==parseInt(bay.fillColor.slice(1),16))continue
    const hit=ray.intersectTriangle(vec(a),vec(b),vec(c),false,new Vector3())
    if(hit)nearest=Math.min(nearest,origin.distanceTo(hit))
   }
   assert(Number.isFinite(nearest))
   return rounded(nearest)
  })
  assert(Math.abs(distances[0]-distances[1])<.0001)
  return {vano:i+1,estacion:p.clave,webgl:distances[0],movil:distances[1]}
 })
 report.motores.push({optimizado:optimized,gruposConTransformacion:nonIdentity,...values,carasCompartidasCorregidas:shell.length-own,errorMaximo:rounded(error),colisiones:world.userData.navigationColliders.length,collisionHash,rayosAlCierre:compare})
}
console.log(JSON.stringify(report,null,2))
if(process.argv[2])await writeFile(process.argv[2]+'/C24-64.json',JSON.stringify(report,null,2)+'\n')
