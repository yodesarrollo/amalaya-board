// Control geométrico del relieve. Cada rayo parte 1 cm delante del paño y
// termina en el plano de su cierre, con independencia de la cámara de calle.
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'
import {loadWorld} from './sidewalk-real/load-world.mjs'
import {mejorarFachadas,montarArquitectura} from '../public/levantamiento/arquitectura-pac.js'
import {frentes,version,total} from '../public/levantamiento/arquitectura-pac-datos.js'
const prefix='public/levantamiento/modelo-ligero.'
const meta=JSON.parse(await readFile(prefix+'json')),bin=await readFile(prefix+'bin')
assert.equal(version,createHash('sha256').update(bin).digest('hex').slice(0,12))
const p=i=>[0,2,4].map(j=>bin.readInt16LE(i+j)*meta.scale)
const point=xyz=>new Vector3(...xyz)
const cara=(a,b,d,rgb)=>({a,b,d,rgb})
const faces=Array.from({length:total},(_,i)=>({...cara(p(i*20),p(i*20+6),p(i*20+12),parseInt(meta.palette[bin.readUInt16LE(i*20+18)].slice(1),16)),i}))
assert(mejorarFachadas(faces,cara,meta))
const boxes=faces.map(({a,b,d,rgb,i,arquitecturaPAC:id})=>({
 a:point(a),b:point(b),c:point(d),rgb,id:id??i,
 x0:Math.min(a[0],b[0],d[0]),x1:Math.max(a[0],b[0],d[0]),
 y0:Math.min(a[1],b[1],d[1]),y1:Math.max(a[1],b[1],d[1]),
 z0:Math.min(a[2],b[2],d[2]),z1:Math.max(a[2],b[2],d[2])
}))
const {world}=await loadWorld({optimized:true})
assert(montarArquitectura(world).torreon)
const planes=new Map()
world.traverseVisible(o=>{
 if(!o.isMesh||o.isInstancedMesh||o.name!=='Paramento · muro y cubierta agrupados')return
 let group=o
 while(group&&!group.userData.buildingId)group=group.parent
 if(!group)return
 const id=group.userData.buildingId,hex=o.material.color.getHex()
 const key=id+'-'+hex
 if(!planes.has(key))planes.set(key,[])
 const pos=o.geometry.attributes.position,index=o.geometry.index,faces=planes.get(key)
 const get=i=>new Vector3().fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(o.matrixWorld)
 for(let i=0;i<(index?.count??pos.count);i+=3)faces.push([get(i),get(i+1),get(i+2)])
})
const depth=.125,offset=.01,target=depth+offset
const points=[[0,0],[-.3,-.3],[-.3,.3],[.3,-.3],[.3,.3]],detalles=[]
let ns=0,err=0,worst=0
for(const [j,[id,,x,z,X,Z,base,,,bays]] of frentes.entries()){
 const len=Math.hypot(X-x,Z-z),ux=(X-x)/len,uz=(Z-z)/len
 const direction=new Vector3(uz,0,-ux),pt=new Vector3()
 for(const [index,[axis,w,sill,h,color]] of bays.entries()){
  const range=Math.max(w,h)/2+.15,cx=x+axis*ux,cz=z+axis*uz,y=base+sill+h/2
  const candidates=boxes.filter(t=>!(t.x0>cx+range||t.x1<cx-range||t.y0>y+range||t.y1<y-range||t.z0>cz+range||t.z1<cz-range))
  const occluded=[]
  const source=planes.get(id+'-'+color)
  assert(source?.length,id+' falta plano de cierre en WebGL')
  for(const [i,[u,v]] of points.entries()){
   const origin=new Vector3(cx+u*w*ux-offset*uz,y+v*h,cz+u*w*uz+offset*ux),ray=new Ray(origin,direction)
   let closure=false,near=null
   for(const f of candidates){
    if(!ray.intersectTriangle(f.a,f.b,f.c,false,pt))continue
    const d=origin.distanceTo(pt)
    if(f.id===id&&f.rgb===color&&Math.abs(d-target)<1e-5){
     closure=true
     err=Math.max(err,Math.abs(d-target))
    }else if(d<target-1e-5&&(!near||near.d>d))near={i,d:+d.toFixed(6),id:f.id,rgb:f.rgb.toString(16)}
   }
   assert(closure,id+' sin cierre '+j+'/'+index+'/'+i)
   let nearest=Infinity
   for(const [a,b,c] of source)if(ray.intersectTriangle(a,b,c,false,pt))nearest=Math.min(nearest,origin.distanceTo(pt))
   assert(Math.abs(nearest-target)<.0001,id+' cierre WebGL fuera de plano '+nearest)
   worst=Math.max(worst,Math.abs(nearest-target))
   ns++
   if(near)occluded.push(near)
  }
  if(occluded.length)detalles.push({id,frente:j,vano:index,occluded})
 }
}
const report={version,vanos:ns/points.length,rayosPorMotor:ns,desvioMovil:err,desvioWebgl:worst,interposicion:detalles.length,interposicionTotal:detalles.filter(row=>row.occluded.length===points.length).length}
assert.equal(report.vanos,457)
assert.equal(report.interposicion,0)
console.log(report)
if(process.argv[2]){
 await mkdir(process.argv[2],{recursive:true})
 await writeFile(process.argv[2]+'/vanos.json',JSON.stringify({...report,offset,depth,points,detalles},null,2)+'\n')
}
