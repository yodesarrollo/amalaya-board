// Los vértices de compact() ya son mundiales. Para el modelo móvil se
// empaquetan una sola vez, antes de volver a aplicar la matriz del paño.
import assert from 'node:assert/strict'
import {writeFile,readFile} from 'node:fs/promises'
import {crearMundoLigero} from './mundo-ligero.mjs'
const {world,R}=await crearMundoLigero()
const group=world.getObjectByName('C24 · A3-08 · frentes')
const points=[],lookup=new Map(),faces=[]
assert.equal(group.children.length,2)
for(const face of group.children){
 assert.equal(face.parent.userData.buildingId,'A3-08')
 face.traverse(o=>{
  if(!o.isMesh||!o.visible||o.userData.lite==='skip')return
  const g=o.geometry,front=o.userData.liteFront,p=g.attributes.position
  assert(!g.index&&!o.isInstancedMesh)
  for(let i=0;i<p.count;i+=3){
   const v=[i,i+1,i+2].map(j=>new R.Vector3().fromBufferAttribute(p,j))
   const n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])),size=n.length()
   if(size<.005||front&&n.x*front[0]+n.z*front[1]<size*.70)continue
   const ids=v.map(pt=>{
    const xyz=pt.toArray().map(x=>+x.toFixed(5)),key=xyz.join(',')
    assert(xyz[0]>147&&xyz[0]<178&&xyz[2]>-89&&xyz[2]<-49)
    if(!lookup.has(key)){lookup.set(key,points.length);points.push(xyz)}
    return lookup.get(key)
   })
   faces.push([...ids,o.material.color.getHex()])
  }
 })
}
const path='public/levantamiento/arquitectura-pac-c24-datos.js'
const text='// Generado por scripts/arquitectura-pac-c24.mjs. Paños de C24/64 ya en coordenadas mundiales.\nexport const vertices='+JSON.stringify(points)+'\nexport const superficie='+JSON.stringify(faces)+'\n'
if(process.argv.includes('--escribir'))await writeFile(path,text)
else assert.equal(await readFile(path,'utf8'),text)
console.log({vertices:points.length,caras:faces.length})
