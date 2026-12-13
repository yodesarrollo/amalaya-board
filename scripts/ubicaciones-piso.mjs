// Coordenadas locales del visor, en metros. Propuesta para la capa opcional.
// Sección medida sobre ambas mallas sin modificar la banqueta ni su evaluación.
// node scripts/ubicaciones-piso.mjs [--escribir]
import assert from 'node:assert/strict'
import {expandFacePages} from '../public/levantamiento/delta-caras-v1.js'
import {VISUAL_FIT} from '../public/levantamiento/ajuste-visual-data.js'
import fs from 'node:fs'
const {vias}=JSON.parse(fs.readFileSync('public/recorrido/sitios.json'))
const surfaces=VISUAL_FIT.surfaces
const tracks=vias.map(v=>v.trazo.map(([x,z])=>[(x+110.9547151)*97200,(29.076115-z)*110950]))
const norm=([x,z])=>Math.hypot(x,z)
const dist=(a,b)=>norm(diff(a,b))
const diff=([x,z],[u,w])=>[x-u,z-w]
const add=([x,z],[u,w],s=1)=>[x+s*u,z+s*w]
const unit=([x,z])=>[x/norm([x,z]),z/norm([x,z])]
const perp=([x,z])=>[-z,x]
const round=([x,z])=>[+x.toFixed(2),+z.toFixed(2)]
const within=([x,z],poly)=>{
 let yes=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  let [a,b]=poly[i],[c,d]=poly[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes
 }
 return yes
}
const planes=surfaces.flatMap(s=>s.polygons.map(p=>{
 let X=p.points.map(a=>a[0]),Z=p.points.map(a=>a[1])
 let xmin=Math.min(...X),xmax=Math.max(...X),zmin=Math.min(...Z),zmax=Math.max(...Z)
 return {id:s.id,has:q=>q[0]>=xmin&&q[0]<=xmax&&q[1]>=zmin&&q[1]<=zmax&&within(q,p.points)&&!p.holes.some(h=>within(q,h))}
}))
const surface=q=>planes.find(p=>p.has(q))?.id

// Desde el centro de cada vía recortada, hallar la frontera del asfalto
// dibujado con resolución mejor que un milímetro en el modelo.
function endAt(c,r) {
 for(let v=.08;v<=13;v+=.08){
   if(surface(add(c,r,v))==='vial')continue
   let l=v-.08,h=v
   for(let i=0;i<9;i++){let m=(l+h)/2;if(surface(add(c,r,m))==='vial')l=m;else h=m}
   return add(c,r,h)
 }
}
function cross(k,i,d,offset=0){
 let a=tracks[k][i-1],b=tracks[k][i],dir=unit(diff(b,a)),normal=perp(dir)
 const c=add(add(d<0?b:a,dir,d),normal,offset)
 if(surface(c)!=='vial')return null
 const p=endAt(c,normal.map(v=>-v)),q=endAt(c,normal)
 if(!p||!q||dist(p,q)<3.5||dist(p,q)>20)return null

 for(let [v,side] of [[p,-1],[q,1]]){
  let tag
  for(let along=-10;along<=10;along++){
   const x=add(v,dir,along/10)
   if(surface(add(x,normal,-.13*side))!=='vial')return null
   if(Math.abs(along)>8)continue
   for(let s of [.16,.35,.54]){
    const id=surface(add(x,normal,s*side))
    if(!id||id==='vial'||id.includes('rampa')||id==='C08'||(tag&&tag!==id))return null
    tag=id
   }
  }

 }
 const w=dist(p,q)
 for(let u=-.86;u<1;u+=.4)for(let v=.5;v<w-.25;v+=.35)if(surface(add(add(p,dir,u),normal,v))!=='vial')return null
 return [...round(p),...round(q)]
}

// Sitios de proyecto elegidos en torno a las intersecciones. Columnas:
// vía, segmento, distancia a inicio (positiva) o fin (negativa), ajuste lateral.
// Se excluyen los paños con muro de guarnición del sector C08.
const patrones=[
 [1,2,-11],[1,4,9],[1,5,-8],
 [10,7,-8,-.6],[10,7,7,-.6],
 [15,4,7],[15,4,-10],[15,5,9],[15,5,-8],
 [33,1,8],[33,1,-9],[33,2,6],[33,4,-9],
 [119,4,-13],[130,3,-11],[122,1,-14],[122,2,12],[134,3,-7],
 [26,2,-9],[26,2,17]
]
const cruces=patrones.map(([k,i,d,s])=>cross(k,i,d,s))
assert(cruces.every(Boolean),'No hay espacio libre para un cruce')
const altos=patrones.flatMap(([k,i,d],j)=>d<0&&k!==26?[j]:[])
// Guías de carril sólo en sentidos únicos. Los datos OSM indican cuatro
// carriles en Pino Suárez. Las divisiones del resto son una propuesta.

const spans=[
 [1,2,4,35,2],[1,4,15,39,2],[1,5,2,57,2],
 [33,1,14,40,2],[33,3,1,16,2],[33,4,1,28,2],
 [119,3,7,29,4],[119,4,5,25,4],
 [130,1,13,26,4],[130,2,2,38,4],[130,3,2,24,4],[130,4,14,79,4],
 [122,1,4,47,2],[122,2,18,41,2],
 [134,2,4,34,2]
]
const tramos=spans.map(([k,i,inicio,fin,carriles])=>{
  const a=tracks[k][i-1],b=tracks[k][i],u=unit(diff(b,a)),n=perp(u)
  const centro=d=>{
    const p=add(a,u,d)
    const left=endAt(p,n.map(v=>-v)),right=endAt(p,n)
    return [...round(add(left,diff(right,left),.5)),+dist(left,right).toFixed(2)]
  }
  const [x,z,w]=centro(inicio),[y,r,h]=centro(fin)
  return [x,z,y,r,carriles,Math.min(w,h)]
})
const centros=[
 [1,2,25],[1,4,28],[1,5,14],[1,5,53],[10,7,34],[10,7,92],
 [11,3,14],[15,3,21],[15,3,45],[15,4,26],[15,4,57],[15,5,38],[15,5,83],
 [33,1,21],[33,1,35],[33,3,9],[33,4,14],[119,4,17],[130,3,17],
 [122,1,26],[134,2,20],[26,2,32],[26,2,86]
]
const tapas=centros.map(([k,i,d],j)=>{
  const a=tracks[k][i-1],b=tracks[k][i],u=unit(diff(b,a)),n=perp(u)
  const p=add(add(a,u,d),n,k===11?1:k===10?-.25:k===26?-2:0)
  const left=endAt(p,n.map(v=>-v)),right=endAt(p,n)
  const r=j===17 ? .62 : j===19 ? .34 : .5+((j*37)%7-3)*.082
  return round(add(left,diff(right,left),r))
})

const peatonal=surfaces.find(s=>s.id==='C08-peatonal').polygons[0].points
const medio=(a,b)=>round(add(a,diff(b,a),.5))
const sendero=[...medio(...peatonal),...medio(...peatonal.slice(-2))]
const fuente='// Capa de propuesta. En metros sobre las mallas, sin cambiar el levantamiento.\n'+
 Object.entries({CRUCES:cruces,ALTOS:altos,TRAMOS:tramos,TAPAS:tapas,SENDERO:sendero}).map(([k,v])=>
 'export const '+k+'='+JSON.stringify(v)).join('\n')+'\n'
const destino='public/levantamiento/urbano-cruces.js'
if(process.argv.includes('--escribir'))fs.writeFileSync(destino,fuente)
else assert.equal(fs.readFileSync(destino,'utf8'),fuente,'Regenerar con --escribir')

// Ensayo de soporte sobre la triangulación usada en cámara y la LOD
// cuantizada en 5 cm. No certifica anchos ni pendientes de la vía real.
const {piso}=await import('../public/levantamiento/urbano-piso.js')


const m=JSON.parse(fs.readFileSync('public/levantamiento/modelo-ligero.json'))
const data=fs.readFileSync('public/levantamiento/modelo-ligero-movil.bin')
const buf=Buffer.from(expandFacePages(new Uint8Array(data),m.triangles,m.mobile.pages))
function mallas(ligero){
 const faces=[]
 const rect=(a,b,c,y,color)=>{
  if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<.00001)return
  faces.push({x0:Math.min(a[0],b[0],c[0]),x1:Math.max(a[0],b[0],c[0]),z0:Math.min(a[1],b[1],c[1]),z1:Math.max(a[1],b[1],c[1]),poly:[a,b,c],y,color})
 }
 if(ligero)for(let i=0;i<m.actualTriangles*20;i+=20){
  let y=buf.readInt16LE(i+2)
  if(y!==buf.readInt16LE(i+8)||y!==buf.readInt16LE(i+14)||y>2||y<1)continue
  const pt=k=>[buf.readInt16LE(i+k)*m.scale,buf.readInt16LE(i+k+4)*m.scale]
  rect(pt(0),pt(6),pt(12),y*m.scale,m.palette[buf.readUInt16LE(i+18)])
 }
 else for(const s of surfaces){
  if(s.elevations)continue
  const t=s.triangles
  for(let i=0;i<t.length;i+=6)rect(t.slice(i,i+2),t.slice(i+2,i+4),t.slice(i+4,i+6),s.elevation,s.id)
 }
 return q=>faces.find(t=>t.x0<=q[0]&&q[0]<=t.x1&&t.z0<=q[1]&&q[1]<=t.z1&&within(q,t.poly))
}
// El concreto de las rampas tiene desnivel. Se comprueban sus apoyos aparte.
const rampas=new Set([0xbeb9ac,0xb0ac9f,0x99958a,0xc1bbaa])

function overlap(a,b){
 for(const vs of [a.v,b.v])for(let i=0;i<3;i++){
  const [x,,z]=vs[i], [x1,,z1]=vs[(i+1)%3]
  const dot=([u,,v])=>(u-x)*(z1-z)-(v-z)*(x1-x)
  const aa=a.v.map(dot), bb=b.v.map(dot)
  if(Math.max(...aa)<=Math.min(...bb)+1e-7||Math.max(...bb)<=Math.min(...aa)+1e-7)return false
 }
 return true
}

for(const lite of [false,true]){
 const at=mallas(lite),all=[]
 let n=0,hits=0,apoyos=0
 piso((a,b,c,rgb)=>{
  n++
  assert([...a,...b,...c].every(Number.isFinite))
  if(a[1]===b[1]&&a[1]===c[1]){
   all.push({v:[a,b,c],x0:Math.min(a[0],b[0],c[0]),x1:Math.max(a[0],b[0],c[0]),y:a[1],n})
  }
  if(rampas.has(rgb))return
  for(let i=0;i<=4;i++)for(let j=0;j<=4-i;j++){
   const f=[0,1,2].map(k=>a[k]+(b[k]-a[k])*i/4+(c[k]-a[k])*j/4)
   const t=at([f[0],f[2]])
   hits++
   assert(t&&f[1]-t.y>=.001&&f[1]-t.y<=.011,'Sin soporte para marca '+n)
  }
 },lite)
 assert(n>0&&n<=(lite?3000:6000))
 all.sort((a,b)=>a.x0-b.x0)
 for(let i=0;i<all.length;i++){
  const a=all[i]
  for(let j=i+1;j<all.length&&all[j].x0<a.x1;j++){
   const b=all[j]
   assert(Math.abs(a.y-b.y)>=.0002||!overlap(a,b),'Marcas superpuestas '+a.n+'/'+b.n)
  }
 }
 let rebajes=0
 for(const [x,z,a,b] of cruces){
  if(Math.hypot(a-x,b-z)<=5)continue
  for(const [p,q] of [[[x,z],[a,b]],[[a,b],[x,z]]]){
   const u=unit(diff(q,p)),v=perp(u)
   rebajes++
   for(let j=-20;j<=20;j++)for(const dx of [-.51,-.24,.15,.45,.81]){
    const pos=add(add(p,v,j/20*(dx<0 ? .97 : .715)),u,dx)
    const t=at(pos)
    const expected=dx<0 ? (lite ? .1 : .09) : (lite ? .05 : .025)
    apoyos++
    assert(t&&Math.abs(t.y-expected)<.0001,'Falta apoyo en rebaje '+rebajes)
   }
  }
 }
 console.log({ligero:lite,triangulos:n,muestras:hits,apoyos,rebajes,cruces:cruces.length,altos:altos.length,tramos:tramos.length,tapas:tapas.length+2})
}
