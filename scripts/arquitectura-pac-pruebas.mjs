// Desde la raíz: node scripts/arquitectura-pac-pruebas.mjs [directorio-de-recibos]
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {Vector3,Ray} from 'three'
import {loadWorld} from './sidewalk-real/load-world.mjs'
import {C22_45} from '../public/levantamiento/c22-45-data.js'
import {C18_124} from '../public/levantamiento/c18-124-data.js'
import {mejorarFachadas,montarArquitectura,torreonPAC} from '../public/levantamiento/arquitectura-pac.js'
import {frentes,version,total} from '../public/levantamiento/arquitectura-pac-datos.js'
import {hitos} from '../public/levantamiento/arquitectura-pac-hitos.js'

const out=process.argv[2],dir='public/levantamiento/'
if(out)await mkdir(out,{recursive:true})
const json=async name=>JSON.parse(await readFile(dir+name))
const hash=data=>createHash('sha256').update(data).digest('hex')
const r=x=>+x.toFixed(5)
const origin=p=>[(p.lng+110.9547151)*97200,1.74,(29.076115-p.lat)*110950]
const network=await json('../recorrido/red.json')
const stations=network.rutas.find(r=>r.id==='R-001').puntos
const p13=stations.find(p=>p.clave==='P13'),p14=stations.find(p=>p.clave==='P14')
assert.equal(p14.id,'ywXPe_aoOm7HUa9l5NTdfg')
const meta=await json('modelo-ligero.json'),bin=await readFile(dir+'modelo-ligero.bin')
assert.equal(version,hash(bin).slice(0,12))
assert.equal(total,meta.actualTriangles)
const point=offset=>[0,2,4].map(d=>bin.readInt16LE(offset+d)*meta.scale)
const cara=(a,b,d,rgb)=>({a,b,d,rgb})
const faces=Array.from({length:total},(_,i)=>({...cara(point(i*20),point(i*20+6),point(i*20+12),parseInt(meta.palette[bin.readUInt16LE(i*20+18)].slice(1),16)),i}))
const initial=faces.slice()
assert.equal(mejorarFachadas(faces,cara,{...meta,version:'otra'}),null)
assert.deepEqual(initial,faces)
const start=performance.now()
const mobile=mejorarFachadas(faces,cara,meta)
mobile.ms=r(performance.now()-start)
assert.equal(faces.length,total+mobile.nuevas-mobile.retiradas)
assert.equal(mejorarFachadas(faces,cara,meta),null)
const byId=new Map(),vec=p=>new Vector3(...p),seen=new Set()
for(const {a,b,d,rgb,arquitecturaPAC:id} of faces){
 if(!id)continue
 assert(Number.isInteger(rgb)&&rgb>=0&&rgb<=0xffffff)
 assert([...a,...b,...d].every(Number.isFinite))
 const area=vec(b).sub(vec(a)).cross(vec(d).sub(vec(a))).length()/2
 assert(area>1e-10,id+' cara degenerada '+JSON.stringify([a,b,d]))
 const key=[a,b,d].map(p=>p.map(r).join(',')).sort().join('|')
 assert(!seen.has(key),id+' cara duplicada '+key)
 seen.add(key)
 byId.set(id,(byId.get(id)||0)+1)
}
assert.equal(seen.size,mobile.nuevas)
const report=[]
const inventory=await json('cuadras.json'),numbers=(await json('identificadores-provisionales.json')).numbers
for(const block of inventory.blocks)for(const id of block.buildingIds){
 const rows=frentes.filter(row=>row[0]===id)
 report.push({cuadra:block.id,id,numero:numbers[id],frentes:rows.length,vanos:rows.reduce((sum,row)=>sum+row[9].length,0),
  carasMovilesNuevas:byId.get(id)||0,alcance:id==='A3-08'?'Restitución Chihuahua y retorno Abasolo':id==='C3-03'?'Hipótesis de torreón y vanos':id==='C3-09'?'Piloto P14, retorno y vanos':rows.length?'Profundidad del modelo de detalle':'Conservado sin modificación'})
}
assert.equal(report.length,139)
assert.equal(new Set(report.map(b=>b.id)).size,139)
const building=C18_124.buildings[0],north=building.facades[0],[[x,z],[X,Z]]=building.points,l=Math.hypot(X-x,Z-z)
const testRay=(axis,y,offset=0)=>[x+(X-x)*axis/l-(Z-z)*offset/l,y,z+(Z-z)*axis/l+(X-x)*offset/l]
const objectives=north.bays.map(v=>testRay(v.x,.05+v.b+v.h/2))
const canopy=north.canopy
objectives.push(testRay(canopy.x,canopy.y+.05),testRay(l/2,1.74))
const eye=vec(origin(p14))
function hit(faces,goal){
 const dir=vec(goal).sub(eye).normalize(),ray=new Ray(eye,dir),point=new Vector3()
 let best=null
 for(const {a,b,d,i,arquitecturaPAC:id} of faces){
  if(a[0]<140&&b[0]<140&&d[0]<140)continue
  if(!ray.intersectTriangle(vec(a),vec(b),vec(d),false,point))continue
  const distance=eye.distanceTo(point)
  if(best&&distance>=best.distance)continue
  const owner=id??(i>=31121&&i<31394?'C3-09':i>=40367&&i<40681?'C3-03':i)
  best={id:owner,distance:r(distance)}
 }
 return best
}
const rays=objectives.map((goal,i)=>({objetivo:['ventana poniente','puerta','ventana oriente','visera','centro'][i],antes:hit(initial,goal),despues:hit(faces,goal)}))
assert.deepEqual(rays.map(ray=>ray.antes.id),['C3-03','C3-03','C3-09','C3-03','C3-03'])
assert(rays.every(ray=>ray.despues.id==='C3-09'))
const polygon=C22_45.buildings[0].sections.find(s=>s.part==='c303-torreon').points
function inside(x,z){
 return polygon.every(([x0,z0],i)=>{
  const [x1,z1]=polygon[(i+1)%polygon.length]
  return (x1-x0)*(z-z0)-(z1-z0)*(x-x0)>=-1e-7
 })
}
const walls=[],crown=[]
let towerFaces=0
torreonPAC((a,b,d)=>{
 for(const [x,y,z] of [a,b,d]){
  assert(inside(x,z),'salida de torreón '+[x,y,z])
  assert(y>=.05&&y<=5.65)
  if(y<4.34)walls.push([x,z])
  if(y>4.34)crown.push([x,z])
 }
 towerFaces++
})
const projected=(camera,points)=>{
 const [x,,z]=origin(camera)
 return r(Math.min(...points.map(([X,Z])=>Math.atan2(x-X,Z-z)*1024/Math.PI))+(camera===p13?2048:0))
}
const silhouettes=[p13,p14].map((c,i)=>({punto:c.clave,antes:projected(c,polygon),cuerpo:projected(c,walls),corona:projected(c,crown),observacionAprox:[i?276:1939,i?251:1920]}))
for(const s of silhouettes){
 assert(Math.abs(s.cuerpo-s.observacionAprox[0])<1)
 assert(Math.abs(s.corona-s.observacionAprox[1])<1)
}
const {world,R}=await loadWorld({optimized:true})
const collisionHash=()=>hash(JSON.stringify(world.userData.navigationColliders))
const before=collisionHash(),stamp=performance.now()
const webgl=montarArquitectura(world,R)
const ms=r(performance.now()-stamp)
assert(webgl.chihuahua)
assert.equal(byId.get("A3-08"),368)
assert(webgl.torreon)
assert.deepEqual([...webgl.acabados].sort(),[...new Set(frentes.map(r=>r[0]))].sort())
assert.equal(montarArquitectura(world,R),webgl)
assert.equal(collisionHash(),before)
const meshes=[]
world.traverseVisible(o=>{
 if(!o.isMesh)return
 const a=o.geometry.attributes
 const id=o.userData.arquitecturaPAC
 if(id)meshes.push({id,caras:a.position.count/3})
 if(a.color&&o.material.vertexColors)assert(a.color.array.every(Number.isFinite))
})
assert.equal(meshes.find(b=>b.id==='C3-03').caras,towerFaces)
assert.equal(meshes.find(b=>b.id==='C41').caras,byId.get('C41'))
assert(!meshes.some(b=>b.id==='C65'))
const landmarks=[]
for(const code of ['C41','C65']){
 const rows=hitos.filter(h=>h[0]===code)
 const pts=rows.flatMap(h=>h[5])
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1])
 const bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
 const old=initial.filter(f=>[f.a,f.b,f.d].some(([x,y,z])=>x>=bounds[0]&&x<=bounds[2]&&z>=bounds[1]&&z<=bounds[3]&&y>.3))
 assert.equal(old.length,0)
 landmarks.push({cuadra:code,fuentes:rows.map(h=>h[1]),caras:byId.get(code),limites:bounds})
}
const files=['arquitectura-pac.js','arquitectura-pac-datos.js','arquitectura-pac-hitos.js','modelo-ligero.bin','c22-45-data.js','c18-124-data.js','calco/referencia.webp','../recorrido/'+p13.id+'.jpg','../recorrido/'+p14.id+'.jpg']
const hashes=Object.fromEntries(await Promise.all(files.map(async f=>[f,hash(await readFile(dir+f))])))
const coverage={inventario:report.length,cuadras:new Set(report.filter(v=>v.frentes).map(v=>v.cuadra)).size,edificios:webgl.acabados.length,frentes:frentes.length,vanos:report.reduce((s,v)=>s+v.vanos,0),c18:report.filter(b=>b.cuadra==='C18').reduce((s,v)=>s+v.vanos,0)}
const result={version,cobertura:coverage,rayos:rays,siluetas:silhouettes,ligero:mobile,webgl:{ms,mallas:meshes,colisionadores:world.userData.navigationColliders.length,hashSinCambios:before},hitos:landmarks}
console.log(JSON.stringify(result,null,2))
if(out){
 await writeFile(out+'/arquitectura.json',JSON.stringify({...result,unidades:report,sha256:hashes},null,2)+'\n')
 const csv=[Object.keys(report[0]).join(','),...report.map(row=>Object.values(row).map(v=>JSON.stringify(v)).join(','))]
 await writeFile(out+'/unidades.csv',csv.join('\n')+'\n')
}
