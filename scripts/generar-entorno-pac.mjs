// Obtener frentes probables con las mismas huellas de la expansión y los
// ejes de calle del plano. No añadir edificios en los espacios libres.
import {ajustarPlanta} from './recortar-entorno.mjs'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {ShapeUtils,Vector2} from 'three'
const leer=async path=>JSON.parse(await readFile('public/'+path,'utf8'))
const local=([lon,lat])=>[Math.round((lon+110.9547151)*9720000),Math.round((29.076115-lat)*11095000)]
const lineas=pts=>pts.slice(1).map((b,i)=>[pts[i],b])
const calles=(await leer('recorrido/sitios.json')).vias.flatMap(v=>lineas(v.trazo.map(local)))
const registros=[]
// Aplicar los cambios como un lote para que sigan disponibles las fuentes originales.
const ajuste=await leer('expansion-pac/cubiertas-aereas.geojson')
const retirar=new Set(ajuste.retirar)
assert.equal(retirar.size,132)
assert.equal(ajuste.features.length,129)
const fuentes=['ola-a-mercado','ola-a-norte','ola-b-oriente','ola-c-poniente','cubiertas-estimadas','cubiertas-contexto']
for(const archivo of [...fuentes,null]){
 const datos=archivo?await leer('expansion-pac/'+archivo+'.geojson'):ajuste
 for(const {properties:p,geometry:g} of datos.features){
  if(archivo&&retirar.delete(p.id))continue
  if(!['edificio','hito'].includes(p.tipo))continue
  assert.equal(g.type,'Polygon')
  assert.equal(g.coordinates.length,1)
  let puntos=g.coordinates[0].map(local)
  assert.deepEqual(puntos.pop(),puntos[0])
  puntos=ajustarPlanta(p.id,puntos)
  // Vértices repetidos y subdivisiones colineales al recortar manzanas.
  for(let i=puntos.length-1;i>=0&&puntos.length>3;i--){
   const [x,y]=puntos[i],[a,b]=puntos[(i+puntos.length-1)%puntos.length],[c,d]=puntos[(i+1)%puntos.length]
   if((x-a)*(d-b)===(y-b)*(c-a))puntos.splice(i,1)
  }
  const area=puntos.reduce((v,[x,y],i)=>{
   const [X,Y]=puntos[(i+1)%puntos.length]
   return v+x*Y-X*y
  },0)
  if(area>0)puntos.reverse()
  const techo=ShapeUtils.triangulateShape(puntos.map(v=>new Vector2(...v)),[])
  assert.equal(techo.length,puntos.length-2,p.id)
  assert(p.altura>(p.base||0)&&/^#[0-9a-f]{6}$/i.test(p.color),p.id)
  registros.push({p,puntos,techo,bordes:lineas([...puntos,puntos[0]])})
 }
}
// Distancia desde el centro de un paño hasta el primer corte de un rayo
// perpendicular. Ignorar las paredes ocultas por la siguiente edificación.
function distancia(x,y,u,v,segmentos){
 let mejor=Infinity
 for(const [[a,b],[c,d]] of segmentos){
  const dx=c-a,dy=d-b,det=u*dy-v*dx
  if(Math.abs(det)<.001)continue
  const k=((a-x)*v-(b-y)*u)/det
  if(k<0||k>1)continue
  const t=((a-x)*dy-(b-y)*dx)/det
  if(t>=0&&t<mejor)mejor=t
 }
 return mejor
}
const filas=[]
for(const {p,puntos,techo,bordes} of registros){
 const vecinos=registros.filter(r=>r.p.id!==p.id&&r.p.altura>(p.base||0)&&r.p.base<p.altura).flatMap(r=>r.bordes)
 const frentes=bordes.map(([[a,b],[c,d]])=>{
  const l=Math.hypot(c-a,d-b),u=(b-d)/l,v=(c-a)/l
  assert(l>0,p.id)
  const x=(a+c)/2-u*2,y=(b+d)/2-v*2
  const otro=distancia(x,y,u,v,vecinos)
  const via=distancia(x,y,u,v,calles)
  const visible=otro>via&&via<3500
  const puntaje=(visible?200:0)+Math.min(30,l/100)+Math.min(10,otro/200)-Math.min(via/95,40)
  return {l,otro,via,visible,puntaje}
 })
 const principal=frentes.filter(f=>f.l>=235&&f.otro>175).sort((a,b)=>b.puntaje-a.puntaje)[0]
 const clase=frentes.map(f=>f===principal?3:f.otro<=85?0:f.l>=270&&(f.visible||f.otro>800)?2:1)
 filas.push([p.id,p.nombre,p.base||0,p.altura,parseInt(p.color.slice(1),16),puntos.flat(),techo.flat(),clase.join('')])
}
assert.equal(retirar.size,0,'Retiro sin correspondencia en el modelo original')
assert.equal(filas.length,390-ajuste.retirar.length+ajuste.features.length)
assert.equal(new Set(filas.map(f=>f[0])).size,filas.length)
const archivo='public/levantamiento/entorno-datos.js'
const texto='// Generado por scripts/generar-entorno-pac.mjs. Coordenadas locales en cm. Alturas y frentes estimados.\nexport const cuerpos=[\n'+filas.map(f=>JSON.stringify(f)).join(',\n')+'\n]\n'
if(process.argv.includes('--escribir'))await writeFile(archivo,texto)
else assert.equal(texto,await readFile(archivo,'utf8'),'Regenerar con node scripts/generar-entorno-pac.mjs --escribir')
console.log(filas.length,'cuerpos de expansión,',Buffer.byteLength(texto),'B, sin frente principal',filas.filter(f=>!f.at(-1).includes(3)).map(f=>f[0]))
