import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {cuerpos} from '../public/levantamiento/entorno-datos.js'
import {emitirEntorno} from '../public/levantamiento/entorno-pac.js'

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
const fuentes=['datos','hitos','pac','webgl','azoteas']
const modulos=await Promise.all(fuentes.map(n=>readFile('public/levantamiento/entorno-'+n+'.js')))
const peso=gzipSync(Buffer.concat(modulos)).length
assert(peso<35000,'Revisar peso de los alzados')
console.log('Entorno PAC ·',peso,'bytes gzip en los cinco módulos fuente')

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
