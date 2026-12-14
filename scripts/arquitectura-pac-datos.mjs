// Reproduce las anclas de fachadas a partir de ambos mundos, sin reescribir el binario.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {crearMundoLigero} from './mundo-ligero.mjs'
import {loadWorld} from './sidewalk-real/load-world.mjs'
import {lodTriangles} from './lod-ligero.mjs'

const root='public/levantamiento/'
const json=async path=>JSON.parse(await readFile(path))
const meta=await json(root+'modelo-ligero.json'), bytes=await readFile(root+'modelo-ligero.bin')
assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,12),meta.version)
const registry=await json(root+'cuadras.json')
const {world:overview,R:lite}=await crearMundoLigero()
const {world,R}=await loadWorld({optimized:true})
const round=x=>+x.toFixed(6), key=v=>v.map(x=>Math.round(x*20)).join(',')
const signature=points=>points.map(key).sort().join(';')
const index=new Map()
for(let i=0;i<meta.actualTriangles;i++){
 const code=signature([0,1,2].map(j=>[0,1,2].map(k=>bytes.readInt16LE(20*i+6*j+2*k)*meta.scale)))
 index.set(code,index.has(code)?null:i)
}
// No basta identificar el color. Las cuatro esquinas de cada panel y de su hueco
// deben estar presentes en la misma unidad del mundo detallado optimizado.
const owners=new Map()
const point=new R.Vector3()
world.traverse(mesh=>{
 if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material?.color===undefined||!mesh.name.startsWith('Paramento · '))return
 let group=mesh
 while(group&&!group.userData.buildingId)group=group.parent
 if(!group)return
 const id=group.userData.buildingId, hex='#'+mesh.material.color.getHexString()
 if(!owners.has(id))owners.set(id,new Map())
 const map=owners.get(id)
 if(!map.has(hex))map.set(hex,[])
 const points=map.get(hex),pos=mesh.geometry.attributes.position
 for(let i=0;i<pos.count;i++)points.push(point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).toArray())
})
const close=(xyz,[x,y,z])=>xyz?.some(v=>Math.abs(x-v[0])<.0001&&Math.abs(y-v[1])<.0001&&Math.abs(z-v[2])<.0001)
const rows=[],taken=new Set(),omitted={}
const skip=(id,why)=>{omitted[why]??={};omitted[why][id]=(omitted[why][id]||0)+1}
function consider(id,w){
 if(!w.bays.length)return
 if(!w.bays.every(v=>v.rect&&!v.liteDepth&&!v.infill))return skip(id,'arco o portal especial')
 if(!owners.has(id))return skip(id,'sin propietario de detalle')
 const e=w.matrix,at=(x,y,d)=>[e[12]+e[0]*x+e[8]*d,e[13]+y,e[14]+e[2]*x+e[10]*d]
 const bays=[...w.bays].sort((a,b)=>a.x-b.x)
 const shell=owners.get(id).get(w.color)
 if(!shell||![[0,0],[w.length,0],[0,w.height],[w.length,w.height]].every(([x,y])=>close(shell,at(x,y,0))))return skip(id,'contorno distinto')
 let end=0
 for(const v of bays){
  if(v.x-v.w/2<end||v.x+v.w/2>w.length||v.b<0||v.b+v.h>w.height)return skip(id,'vano fuera o solapado')
  end=v.x+v.w/2
  const fill=owners.get(id).get(v.color)
  for(const x of [v.x-v.w/2,v.x+v.w/2])for(const y of [v.b,v.b+v.h]){
   // En paramento-refinement.js la cara del cierre está a -.17 + .045.
   if(!close(shell,at(x,y,0))||!close(fill,at(x,y,-.125)))return skip(id,'cierre especial o sin coincidencia')
  }
 }
 const ids=lodTriangles(w,lite.Vector3).filter(v=>['muro','vano'].includes(v.part)).map(({vs})=>index.get(signature(vs.map(p=>p.toArray()))))
 if(ids.some(i=>!Number.isInteger(i)||taken.has(i))||new Set(ids).size!==ids.length)return skip(id,'triángulos ambiguos')
 ids.forEach(i=>taken.add(i))
 const spans=[]
 for(const i of ids.sort((a,b)=>a-b)){
  if(spans.length&&spans.at(-2)+spans.at(-1)===i)spans[spans.length-1]++
  else spans.push(i,1)
 }
 const [x,,z]=at(w.length,0,0)
 rows.push([id,spans,...[e[12],e[14],x,z,e[13],w.height].map(round),parseInt(w.color.slice(1),16),
   bays.map(({x,w,b,h,color})=>[round(x),round(w),round(b),round(h),parseInt(color.slice(1),16)])])
}
overview.traverse(o=>{for(const w of o.userData.liteLod||[])consider(o.userData.buildingId,w)})
const ownersInRows=new Set(rows.map(r=>r[0]))
const blocks=registry.blocks.filter(b=>b.buildingIds.some(id=>ownersInRows.has(id)))
assert(rows.some(r=>r[0]==='C3-09'&&r[8]===0x327fb5&&r[9].length===3))
const text='// Generado por scripts/arquitectura-pac-datos.mjs. Coordenadas del modelo, no cotas de obra.\n'+
 '// [unidad, intervalos de caras, x0,z0,x1,z1,base,alto,color, [[centro,ancho,antepecho,alto,color]…]]\n'+
 'export const version='+JSON.stringify(meta.version)+', total='+meta.actualTriangles+'\n'+
 'export const frentes=[\n'+rows.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n'
const path=root+'arquitectura-pac-datos.js'
if(process.argv.includes('--escribir'))await writeFile(path,text)
else assert.equal(await readFile(path,'utf8'),text,'Cambió la fuente. Revisar y regenerar con --escribir.')
console.log(JSON.stringify({version:meta.version,cuadras:blocks.length,edificios:ownersInRows.size,fachadas:rows.length,vanos:rows.reduce((s,r)=>s+r[9].length,0),omitidos:omitted}))
