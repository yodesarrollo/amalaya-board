// La ruta histórica documenta 29 paradas intermedias. Conservar esta fuente de
// datos independiente de los 37 hitos oficiales de los expedientes M8.
// Blob e698e5d621305ca31d05976ceb430af01705f21a, 359d27a / public/recorrido/rutas.json
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {CONTORNO_PAC,puntoEnAnillo} from '../src/territorio.js'
import assert from 'node:assert/strict'

const base = new URL('../public/recorrido/', import.meta.url)
const read = name => JSON.parse(readFileSync(new URL(name,base)))
const save = (name,data) => writeFileSync(new URL(name,base),JSON.stringify(data)+'\n')
const official = read('rutas.json').rutas
const {rutas} = read('red.json')
const files = name => readdirSync(new URL(name,base)).filter(x=>x.endsWith('.jpg')).map(x=>x.slice(0,-4)).sort()
const renders = files('despues/')
const stations = rutas.flatMap(r=>r.puntos)
const ids = new Set(stations.map(p=>p.id))
assert.deepEqual([...ids].sort(),files('./'))
assert.equal(ids.size,63)
for (const r of official) {
  const full = rutas.find(a=>a.id===r.id).puntos
  const anchors = full.filter(p=>!p.clave.endsWith('a'))
  assert.deepEqual(anchors.map(p=>[p.id,p.lat,p.lng,p.clave]),r.puntos.map(p=>[p.id,p.lat,p.lng,'P'+String(p.orden).padStart(2,'0')]))
  full.forEach((p,i)=>assert.equal(p.orden,i+1))
}
assert(renders.every(id=>ids.has(id)))
save('red.json',{rutas,renders})

// Corte exacto de cada segmento OSM contra el PAC, incluido aquel con ambos
// extremos fuera. Los cortes no son centros ópticos de Street View.
const borde=CONTORNO_PAC.anillo
const within = p=>puntoEnAnillo(p,borde)
const delta=(a,b)=>[b[0]-a[0],b[1]-a[1]]
const cross=([x,y],[u,v])=>x*v-y*u
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const distance=(a,b)=>Math.hypot((a[0]-b[0])*97200,(a[1]-b[1])*110950)
const xy=p=>[p.lng,p.lat]
function clip(a,b){
  const d=delta(a,b), cuts=[0,1], out=[]
  for(let i=1;i<borde.length;i++){
    const v=delta(borde[i-1],borde[i]), w=delta(a,borde[i-1]), denom=cross(d,v)
    if(Math.abs(denom)<1e-18)continue
    const t=cross(w,v)/denom,u=cross(w,d)/denom
    if(t>0 && t<1 && u>=0 && u<=1)cuts.push(t)
  }
  cuts.sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
    const s=cuts[i-1],t=cuts[i]
    if(t-s>1e-7 && within(lerp(a,b,(s+t)/2)))out.push([lerp(a,b,s),lerp(a,b,t)])
  }
  return out
}
const osm=read('../levantamiento/data/osm-context.json')
const areas=[read('../levantamiento/cuadras/manzanas-inegi.geojson'),read('../expansion-pac/manzanas-inegi-pac.geojson')]
const blocks=new Map()
for(const geo of areas)for(const f of geo.features){
 const ring=f.geometry.type==='MultiPolygon'?f.geometry.coordinates[0][0]:f.geometry.coordinates[0]
 if(ring?.some(p=>within(p)))blocks.set(f.properties.cvegeo,ring.map(p=>p.map(n=>+n.toFixed(6))))
}
const vias=[],sitios=[]
for(const way of osm.elements){
 const t=way.tags
 if(!t?.highway || !way.geometry || ['no','private'].includes(t.access) || ['driveway','parking_aisle'].includes(t.service))continue
 const path=way.geometry.map(p=>[p.lon,p.lat])
 const calle=t.name || (['footway','path','pedestrian'].includes(t.highway)?'Paso peatonal':'Vía sin nombre')
 let last=null,grupo=null
 for(let k=1;k<path.length;k++)for(const [a,b] of clip(path[k-1],path[k])){
   const d=distance(a,b)
   if(d<.03)continue
   if(!last || distance(last,a)>.01){
     grupo={osm:way.id,calle,trazo:[a],tipo:t.highway}
     vias.push(grupo)
   }
   grupo.trazo.push(b)
   last=b
 }
}
// Sugerencias sobre ejes independientes de Google. No se buscan ni se almacenan
// fotos, coordenadas de respuesta o metadatos de Google.
const conocidos=[...new Map(stations.map(p=>[p.id,p])).values()].filter(p=>within(xy(p)))
for(const [vi,v] of vias.entries()){
 const line=v.trazo,lengths=line.slice(1).map((p,i)=>distance(p,line[i]))
 const total=lengths.reduce((a,b)=>a+b,0)
 const steps=Math.max(1,Math.ceil(total/10))
 for(let n=0;n<steps;n++){
   let s=total*(n+.5)/steps,i=0
   while(i<lengths.length-1&&s>lengths[i]){s-=lengths[i];i++}
   const a=line[i],b=line[i+1],pt=lerp(a,b,s/lengths[i]).map(z=>+z.toFixed(7))
   if(!within(pt)||conocidos.some(q=>distance(pt,xy(q))<5)||sitios.some(q=>distance(pt,xy(q))<4))continue
   const heading=Math.round(Math.atan2((b[0]-a[0])*97200,(b[1]-a[1])*110950)*180/Math.PI+360)%360
   sitios.push([pt[0],pt[1],heading,vi])
 }
}
const miradas=read('../levantamiento/data/amalaya-observations.json').points.filter(p=>within(xy(p))).map(p=>[p.lng,p.lat,p.headingDegrees,p.id,p.name])
save('sitios.json',{borde,manzanas:[...blocks.values()],vias,sitios,miradas,fuera:[...new Set(stations.filter(p=>!within(xy(p))).map(p=>p.id))]})
console.log({vias:vias.length,manzanas:blocks.size,sitios:sitios.length,referencias:miradas.length,confirmadosEnCatalogo:conocidos.length})
