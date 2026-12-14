import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {cuerpos} from '../public/levantamiento/entorno-datos.js'
import {emitirEntorno} from '../public/levantamiento/entorno-pac.js'
import {emitirFrentes} from '../public/levantamiento/calle-frentes.js'
import {vistasFachada} from '../public/recorrido/fachadas-pac.js'

const piezas=new Map(cuerpos.map(c=>[c[0],c]))
const cantidad=390
assert.equal(piezas.size,cantidad)
assert.equal(cuerpos.length,cantidad)
const nuevas=cuerpos.filter(c=>c[0].startsWith('PAC-C'))
assert.equal(nuevas.length,76)
const lote=nuevas.filter(c=>/-R\d+$/.test(c[0]))
assert.equal(lote.length,44)
assert.equal(new Set(lote.map(c=>c[0].slice(4,7))).size,13)
assert(lote.every(c=>c.at(-1).includes('3')))
const fuentes=['datos','hitos','pac','webgl','azoteas'].map(n=>'entorno-'+n)
fuentes.push('alzados-garcia','calle-frentes')
const modulos=await Promise.all(fuentes.map(n=>readFile('public/levantamiento/'+n+'.js')))
const peso=gzipSync(Buffer.concat(modulos)).length
// #193 dio 34,865 B en cinco módulos. El nuevo límite incluye ambos
// alzados, las aceras, el mobiliario y la vegetación de los dos frentes.
assert(peso<41000,'Revisar peso de los alzados')
console.log('Entorno PAC ·',peso,'bytes gzip en siete módulos fuente')

function probar(opciones,esperados,max){
 const colores=new Map()
 let total=0
 emitirEntorno((a,b,c,color,id)=>{
  total++
  const [,,base,h]=piezas.get(id)
  const piso=id.endsWith('-kiosco')?0:base
  assert(Number.isInteger(color)&&color>=0&&color<=0xffffff,id)
  for(const p of [a,b,c]){
   assert(p.every(Number.isFinite),id)
   assert(p[1]>=piso-.001&&p[1]<=h+.001,id)
  }
  const [x,y,z]=a.map((v,i)=>v-b[i]),[u,v,w]=a.map((r,i)=>r-c[i])
  assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-7,'Cara degenerada '+id)
  if(!colores.has(id))colores.set(id,new Set())
  colores.get(id).add(color)
 },opciones)
 if(esperados!=null)assert.equal(colores.size,esperados)
 for(const [id,paleta] of colores)assert(paleta.size>=3,'Fachada plana '+id)
 assert(total<max,'Revisar presupuesto de detalle')
 return total
}
const alta=probar({incluirHitos:true},cantidad,195000)
const ligera=probar({incluirHitos:true,ligero:true},cantidad,46000)
assert(alta>ligera)
probar({incluirCatedral:true},cantidad,alta+1)
probar({},cantidad-4,alta) // En la caminata WebGL se conserva la Catedral propia.
console.log(cantidad,'cuerpos ·',alta,'triángulos de detalle y',ligera,'en vista ligera')

// Distancia firmada a la arista más cercana para cada cámara visitable.
function margen(x,z,xy){
 let dentro=false,d=Infinity
 for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
  const a=xy[i]/100,b=xy[i+1]/100,u=xy[j]/100,v=xy[j+1]/100
  if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))dentro=!dentro
  const dx=u-a,dz=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t))
 }
 return dentro?-d:d
}
const {camaras}=JSON.parse(await readFile('public/recorrido/camaras-pac.json','utf8'))
const ubicaciones=camaras.filter(c=>c.modelo)
let minimo=Infinity
for(const {id,modelo,altura} of ubicaciones){
 const x=(modelo.lng+110.9547151)*97200,z=(29.076115-modelo.lat)*110950
 for(const [nombre,,b,h,,xy] of cuerpos){
  if(b>=altura||h<=altura)continue
  const d=margen(x,z,xy)
  assert(d>=2,id+' · revisar paso frente a '+nombre)
  minimo=Math.min(minimo,d)
 }
}
assert.equal(ubicaciones.length,687)
console.log(ubicaciones.length,'cámaras despejadas · distancia mínima a las plantas del entorno',minimo.toFixed(3),'m')

const vistas=new Map(vistasFachada.map(([id,,...angulos])=>[id,angulos]))
assert.equal(vistas.size,408)
assert.equal(vistas.size,vistasFachada.length)
for(const [id,[rumbo,inclinacion,apertura]] of vistas){
 assert(rumbo>=0&&rumbo<360&&inclinacion>=0&&inclinacion<=18&&apertura>=40&&apertura<=96,id)
}
for(const [id,...pose] of [
 ['S1089',347,10,88],['S0008',334,4,80],['S0009',262,7,96],['S0010',269,9,96],
 ['S0011',273,8,94],['S0012',264,8,96],['S0353',134,14,76]
])assert.deepEqual(vistas.get(id),pose,id)

for(const cables of [false,true]){
 const calles=new Map()
 let hilos=0
 emitirFrentes((a,b,c,color,id)=>{
  assert(Number.isInteger(color)&&color>=0&&color<=0xffffff,id)
  assert([...a,...b,...c].every(Number.isFinite),id)
  const [x,y,z]=a.map((n,i)=>n-b[i]),[u,v,w]=a.map((n,i)=>n-c[i])
  assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-7,'Cara degenerada '+id)
  calles.set(id,(calles.get(id)||0)+1)
 },null,cables?(a,b,r)=>{assert([...a,...b,r].every(Number.isFinite)&&r>0);hilos++}:undefined)
 assert(calles.get('C41-calle')>100&&calles.get('C47-calle')>1000)
 assert.equal(hilos>0,cables)
 assert([...calles.values()].reduce((a,b)=>a+b,0)<6000)
}
console.log(vistas.size,'vistas fijas · Mercado, Jesús García y Catedral verificados en el modelo')
