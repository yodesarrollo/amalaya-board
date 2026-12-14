// Reutilizar la cartografía de expansión, con sus mismas cotas interpretativas.
// Sin llamadas externas ni cambios de inventario o de colisión.
import {ShapeUtils,Vector2} from 'three'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const filas=[]
for(const [archivo,cuadra] of [['ola-a-mercado','C41'],['ola-c-poniente','C65']]){
 const source=JSON.parse(await readFile('public/expansion-pac/'+archivo+'.geojson'))
 for(const f of source.features){
  const p=f.properties
  if(p.tipo!=='hito'||p.cuadra!==cuadra||!/Catedral Metropolitana|Mercado Municipal/.test(p.nombre))continue
  assert.equal(f.geometry.type,'Polygon')
  assert.equal(f.geometry.coordinates.length,1)
  const ring=f.geometry.coordinates[0]
  assert.deepEqual(ring.at(-1),ring[0])
  const pts=ring.slice(0,-1).map(([lon,lat])=>[+((lon+110.9547151)*97200).toFixed(5),+((29.076115-lat)*110950).toFixed(5)])
  const triangles=ShapeUtils.triangulateShape(pts.map(([x,z])=>new Vector2(x,z)),[])
  assert.equal(triangles.length,pts.length-2)
  assert(p.altura>p.base)
  filas.push([cuadra,p.id,p.base,p.altura,parseInt(p.color.slice(1),16),pts,triangles])
 }
}
assert.equal(filas.filter(r=>r[0]==='C41').length,2)
assert.equal(filas.filter(r=>r[0]==='C65').length,4)
const text='// Generado por scripts/arquitectura-pac-hitos.mjs con las cotas aproximadas de expansión.\nexport const hitos=[\n'+filas.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n'
const file='public/levantamiento/arquitectura-pac-hitos.js'
if(process.argv.includes('--escribir'))await writeFile(file,text)
else assert.equal(text,await readFile(file,'utf8'))
console.log(filas.map(([id,name,,,c,p,t])=>[id,name,2*p.length+t.length]))
