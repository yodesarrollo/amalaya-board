// Reproduce la malla Terrarium del visor y la transición local bajo D3-12.
// Se almacenan las cotas por anillo, no otra textura ni una elevación sintética.
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const dir=await mkdtemp(join(tmpdir(),'amalaya-relieve-'))
let d
try{
 execFileSync(process.execPath,['scripts/exportar-terreno-c18.mjs',dir])
 d=JSON.parse(await readFile(join(dir,'superficies.json')))
}finally{await rm(dir,{recursive:true,force:true})}
const {vertices,indices,ajuste}=d.meshes.find(m=>m.name.includes('Terrarium'))
assert.equal(ajuste.edificio,'D3-12')
const n=100,m=24,count=n*m+1
const edge=vertices.slice(count-n,count).map(([x,,z])=>[x,z])
const [cx,,cz]=vertices[0]
const ring=vertices.slice(0,count).map(([x,y,z],i)=>{
 if(i){
  const [u,v]=edge[(i-1)%n],t=Math.ceil(i/n)/m
  assert(Math.abs(cx+t*(u-cx)-x)<.0001&&Math.abs(cz+t*(v-cz)-z)<.0001)
 }
 return Math.round(y*1000)
})
const cuts=ajuste.particiones.map(([index])=>index)
const extra=[],lookup=new Map()
const blocks=[]
let shift=0
for(const [at,qty] of ajuste.particiones){
 const i=(at+shift)*3
 const list=indices.slice(i,i+3*qty).map(k=>{
  assert(k>=count)
  const p=vertices[k],key=p.join(',')
  if(!lookup.has(key)){lookup.set(key,extra.length);extra.push(p)}
  return lookup.get(key)
 })
 blocks.push(list)
 shift+=qty-1
}
assert.equal(indices.length,3*((2*m-1)*n+shift))
const data=JSON.stringify({cx,cz,n,m,edge,ring,cuts,extra,blocks})
const text='// Generado por scripts/arquitectura-pac-cerro.mjs. Terrarium, INEGI 2016.\n'+
 '// Malla con ajuste de C18. SHA256 del DEM '+d.sources['levantamiento/visor/data/cerro-elevation.json']+'\n'+
 'export const relieve='+data+'\n'
const path='public/levantamiento/arquitectura-pac-relieve.js'
if(process.argv.includes('--escribir'))await writeFile(path,text)
else assert.equal(text,await readFile(path,'utf8'))
const {cerroPAC}=await import('../public/levantamiento/arquitectura-pac.js')
let max=0,cursor=0
cerroPAC((a,b,c)=>{
 for(const p of [a,b,c]){
  const origin=vertices[indices[cursor++]]
  max=Math.max(max,...p.map((v,j)=>Math.abs(v-origin[j])))
 }
})
assert.equal(cursor,indices.length)
assert(max<=.000501)
console.log(JSON.stringify({fuente:d.sources,triangulos:indices.length/3,errorMaximoModeloM:max}))
