// node scripts/validar-ubicaciones-pac.mjs [--escribir]
// Sólo geometría del modelo. Ningún resultado certifica que exista una foto.
import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {CONTORNO_PAC, puntoEnAnillo} from '../src/territorio.js'
import {createWorld} from '../public/levantamiento/world.js'
import {blocked, clipCamera, createCollisionIndex, moveSafely, safeSpawn} from '../public/levantamiento/walk-navigation.js'

const archivo=path=>new URL('../public/'+path,import.meta.url)
const json=async path=>JSON.parse(await readFile(archivo(path),'utf8'))
const {sitios,miradas,vias,borde}=await json('recorrido/sitios.json')
assert.deepEqual(borde,CONTORNO_PAC.anillo)
assert.deepEqual(borde[0],borde.at(-1))
assert.equal(sitios.length,1165)
assert.equal(miradas.length,127)

// Son la proyección, la cota de entrada y los límites de amalaya:navigate
// una vez cargados ambos manifiestos del visor. No extenderlos con sitios OSM.
const local=([lng,lat])=>({x:(lng+110.9547151)*97200,z:(29.076115-lat)*110950,y:.08})
const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const limites={minX:-340,maxX:215,minZ:-75,maxZ:90}
const {points}=await json('levantamiento/visor/data/amalaya-observations.json')
const {routes}=await json('levantamiento/visor/data/amalaya-routes.json')
assert.equal(points.length,128)
for(const p of [...points,...routes.flatMap(r=>r.points)]){
  const {x,z}=local([p.lng,p.lat])
  limites.minX=Math.min(limites.minX,x-38)
  limites.maxX=Math.max(limites.maxX,x+38)
  limites.minZ=Math.min(limites.minZ,z-38)
  limites.maxZ=Math.max(limites.maxZ,z+38)
}

// La misma escena que en pruebas-red-pac, sin GPU ni solicitudes de red.
const fetchOriginal=globalThis.fetch
let cajas
try {
  globalThis.fetch=async url=>({ok:true,json:()=>json('levantamiento/'+url.split('?')[0])})
  const world=await createWorld('',undefined,'pilot',{overview:true})
  cajas=world.userData.navigationColliders
} finally {
  globalThis.fetch=fetchOriginal
}
assert(cajas.length>0)
const indice=createCollisionIndex(cajas)
// Barrer toda la altura del peatón y del objetivo en primera persona.
// La sección XZ incluye obstáculos bajos que un rayo a la altura del ojo omitiría.
const barrido=createCollisionIndex(cajas.filter(b=>b.max.y>=.08+.17 && b.min.y<=.08+1.70+.16)
  .map(({min,max})=>({min:{...min,y:0},max:{...max,y:2}})))

function estado(p){
  const q=local(p)
  if(!puntoEnAnillo(p,borde) || q.x<limites.minX || q.x>limites.maxX ||
     q.z<limites.minZ || q.z>limites.maxZ)return 'F'
  // Radio cero de búsqueda. Nunca certificar un punto desplazado por safeSpawn.
  return safeSpawn(indice,q,limites,0) && !blocked(barrido,q) ? 'L' : 'B'
}

const contorno=borde.map(local)
const cruz=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
function cruzaBorde(a,b){
  for(let i=1;i<contorno.length;i++){
    const c=contorno[i-1],d=contorno[i]
    if(cruz(a,b,c)*cruz(a,b,d)<=0 && cruz(c,d,a)*cruz(c,d,b)<=0 &&
       Math.max(a.x,b.x)>=Math.min(c.x,d.x) && Math.min(a.x,b.x)<=Math.max(c.x,d.x) &&
       Math.max(a.z,b.z)>=Math.min(c.z,d.z) && Math.min(a.z,b.z)<=Math.max(c.z,d.z))return true
  }
  return false
}

// Sobre la misma recta entre dos vértices de la vía recortada. Se tolera
// 1 cm de redondeo del sitio de origen (7 decimales en sitios.json).
function alternativa(p){
  const linea=vias[p[3]].trazo, origen=local(p)
  const opciones=[]
  for(let i=1;i<linea.length;i++){
    const a=local(linea[i-1]),b=local(linea[i]),l=distancia(a,b)
    if(!l)continue
    const s=((origen.x-a.x)*(b.x-a.x)+(origen.z-a.z)*(b.z-a.z))/l
    if(s<0 || s>l || Math.abs(cruz(a,b,origen))/l>.01)continue
    for(let paso=1;paso<=20;paso++)for(const lado of [-1,1]){
      const t=(s+lado*paso*.25)/l
      if(t<0 || t>1)continue
      const q=linea[i-1].map((v,k)=>+(v+(linea[i][k]-v)*t).toFixed(8))
      const destino=local(q),metros=distancia(origen,destino)
      if(metros>5 || estado(q)!=='L' || cruzaBorde(origen,destino))continue
      opciones.push([...q,metros])
    }
  }
  const mejor=opciones.sort((a,b)=>a[2]-b[2])[0]
  if(mejor)return [mejor[0],mejor[1],+mejor[2].toFixed(2)]
}

// Idas y vueltas directas, sin deslizamiento contra fachadas. clipCamera
// detecta también intersecciones entre dos pasos discretos de moveSafely.
function transitable(p,q){
  if(!p || !q)return false
  const a=local(p),b=local(q),d=distancia(a,b)
  if(d<.01 || d>15 || cruzaBorde(a,b))return false
  return [[a,b],[b,a]].every(([u,v])=>
    distancia(clipCamera(barrido,u,v,.23),v)<1e-7 &&
    distancia(moveSafely(indice,u,v.x-u.x,v.z-u.z,limites),v)<1e-7)
}

// Índices S0001 -> 0 y P001 -> 0. No compactar el hueco de P031.
const S=sitios.map(estado),P=Array(points.length).fill('-'),alternativas={}
for(const p of miradas){
  const i=Number(p[3].slice(1))-1
  assert.equal(P[i],'-')
  assert(points.some(q=>q.id===p[3] && q.lng===p[0] && q.lat===p[1]))
  P[i]=estado(p)
}
assert.equal(P.indexOf('-'),30)
const camaras=sitios.map((p,i)=>{
  if(S[i]==='L')return p
  if(S[i]!=='B')return null
  const q=alternativa(p)
  if(q)alternativas['S'+String(i+1).padStart(4,'0')]=q
  return q
})
// El índice de vía identifica un tramo dentro del PAC. Dos tramos con el
// mismo nombre o incluso el mismo id OSM pueden estar desconectados.
const siguiente=sitios.map((p,i)=>p[3]===sitios[i+1]?.[3] &&
  transitable(camaras[i],camaras[i+1])?'1':'0').join('')
const contar=lista=>Object.fromEntries(['L','B','F'].map(c=>[c,lista.filter(v=>v===c).length]))
const resumen={sitios:contar(S),miradas:contar(P),alternativas:Object.keys(alternativas).length,
  tramos:siguiente.split('1').length-1}
const salida=JSON.stringify({v:1,sitios:S.join(''),miradas:P.join(''),siguiente,alternativas,resumen})+'\n'
const destino=archivo('recorrido/pasos-pac.json')
if(process.argv.includes('--escribir'))await writeFile(destino,salida)
else assert.equal(await readFile(destino,'utf8'),salida,'Regenera pasos-pac.json con --escribir')
console.log({colisionadores:cajas.length,limites,...resumen})

// Guarda sólo identificadores opacos. Un mismo panorama puede servir a
// sitios contiguos. No dar por cubierta una posición sin correspondencia.
const fotos=await json('recorrido/panoramas-pac.json')
assert.equal(Object.keys(fotos).length,991)
assert.equal(new Set(Object.values(fotos)).size,838)
for (const [id,pano] of Object.entries(fotos)) {
  assert.match(id,/^S\d{4}$/)
  assert(sitios[Number(id.slice(1))-1])
  assert.match(pano,/^[\w.-]{1,512}$/)
}
const rumbos=await json('recorrido/encuadres-pac.json')
for(const [id,h] of Object.entries(rumbos)){
  const i=Number(id.slice(1))-1
  assert((id.startsWith('S')?camaras[i]:P[i]==='L') && Number.isInteger(h) && h>=0 && h<360)
}
