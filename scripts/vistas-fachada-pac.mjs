// Vistas estáticas, independientes del registro de cámaras transitables.
// Se reutilizan puntos y panoramas del inventario. No se solicita ninguna foto.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {cuerpos} from '../public/levantamiento/entorno-datos.js'
import {loadWorld} from './sidewalk-real/load-world.mjs'
import {blocked,createCollisionIndex} from '../public/levantamiento/walk-navigation.js'
import {obstaculosUrbanos} from '../public/levantamiento/urbano-estado.js'

const {camaras}=JSON.parse(await readFile('public/recorrido/camaras-pac.json'))
const {world}=await loadWorld({optimized:true})
const indice=createCollisionIndex([...world.userData.navigationColliders,...obstaculosUrbanos()])
const aristas=[]
const plantas=[]
for(const [id,nombre,b,h,,xy,,frentes] of cuerpos){
 if(b>1.74)continue
 const planta=[]
 for(let i=0;i<xy.length;i+=2){
  const x=xy[i]/100,z=xy[i+1]/100,u=xy[(i+2)%xy.length]/100-x,v=xy[(i+3)%xy.length]/100-z
  const l=Math.hypot(u,v)
  const e={x,z,u,v,l,id,nombre,h,frente:+frentes[i/2]}
  planta.push(e);aristas.push(e)
 }
 plantas.push(planta)
}
function libre(X,Z){
 if(blocked(indice,{x:X,y:0,z:Z},1.2))return false
 for(const planta of plantas){
  let dentro=false
  for(const {x,z,u,v,l} of planta){
   if((z>Z)!==(z+v>Z)&&X<x+(Z-z)*u/v)dentro=!dentro
   const k=Math.max(0,Math.min(1,((X-x)*u+(Z-z)*v)/(l*l)))
   if((X-x-k*u)**2+(Z-z-k*v)**2 < 2**2)return false
  }
  if(dentro)return false
 }
 return true
}
// Desde el ancla exigir un paño legible y que no lo tape otra envolvente.
// Muestrear también las dos jambas del encuadre, evitando mirar de canto.
// Conservar estaciones del recorrido anterior que ahora miran una
// explanada despejada o un frente curvo. Comprobar el paso y la línea
// de vista hacia la nueva envolvente aunque sea más corta u oblicua.
const conservar=new Set('S0054 S0322 S0389 S0394 S0396 S0405 S0408 S0416 S0707 S0862 S0920 S0933 S0028 S0057 S0861 S0921 S0922 S0235 S0622 S0524 S0555 S0556'.split(' '))
function orientar(c){
 // El punto interior S0792 comparte la panorámica de S0858 tomada en
 // Pedro Moreno. Conservar el punto del mapa, sin ofrecer un falso frente.
 if(c.id==='S0792')return
 const X=(c.lng+110.9547151)*97200,Z=(29.076115-c.lat)*110950
 if(!libre(X,Z))return
 // La cubierta abierta del parque no tiene muros a nivel de la mirada.
 // Las dos vistas de Pino Suárez apuntan a las cerchas bajo la bóveda.
 if(c.id==='S0048'||c.id==='S0050')return [c.id,'C44 · Parque Leona Vicario',c.id==='S0048'?86:115,3,85]
 const cerca=aristas.filter(e=>Math.abs(e.x-X)<e.l+42&&Math.abs(e.z-Z)<e.l+42)
 function visible(dx,dz){
  for(const {x,z,u,v} of cerca){
   const det=dx*v-dz*u
   if(Math.abs(det)<1e-7)continue
   const t=((x-X)*v-(z-Z)*u)/det,k=((x-X)*dz-(z-Z)*dx)/det
   if(t>.001&&t<.997&&k>=0&&k<=1)return false
  }
  const d=Math.hypot(dx,dz)
  for(let r=1;r<d-1;r+=.6)if(blocked(indice,{x:X+dx*r/d,y:0,z:Z+dz*r/d},.31))return false
  return true
 }
 const validos=[]
 for(const e of cerca){
  const {x,z,u,v,l,frente}=e
  const lateral=frente<2||l<4
  if(lateral&&(!conservar.has(c.id)||l<1.9))continue
  const t=Math.min(.72,Math.max(.28,((X-x)*u+(Z-z)*v)/(l*l)))
  const dx=x+t*u-X,dz=z+t*v-Z,d=Math.hypot(dx,dz),cos=(v*dx-u*dz)/(d*l)
  const abierto=lateral||d<5||d>37||cos<.65||l/d<.45
  if(abierto&&(!conservar.has(c.id)||d<2.8||d>62||cos<.36))continue
  const r=Math.min(.21,3/l)
  if(![0,-r,r].every(f=>visible(dx+f*u,dz+f*v)))continue
  validos.push({...e,d,dx,dz,puntos:(abierto?-100:0)+cos*4+Math.min(1.8,l/d)+frente*.4-Math.abs(d-13)/19})
 }
 const f=validos.sort((a,b)=>b.puntos-a.puntos)[0]
 if(!f)return
 const dir=Math.round(Math.atan2(f.dx,-f.dz)*180/Math.PI+360)%360
 const pitch=Math.round(Math.atan2(.5*f.h-1.74,f.d)*180/Math.PI)
 const cuadra=f.id.match(/C\d\d/)[0]
 const nombre=/Mercado Municipal|El Parián|Palacio Municipal|Palacio de Gobierno|Catedral/.test(f.nombre)?f.nombre:cuadra+' · '+c.calle
 if(c.id==='S1089'){
  assert.equal(f.id,'OLA-A-C41-H01')
  return [c.id,'Mercado Municipal',347,10,88]
 }
 // Referencias cotejadas desde el eje de Jesús García. Conservar el
 // ángulo abierto de la calle y los dos frentes del comercio y el acceso.
 if(c.id==='S0008')return [c.id,nombre,334,4,80]
 if(c.id==='S0009')return [c.id,nombre,262,7,96]
 if(c.id==='S0010')return [c.id,nombre,269,9,96]
 if(c.id==='S0011')return [c.id,nombre,273,8,94]
 if(c.id==='S0012')return [c.id,nombre,264,8,96]
 // Encuadre estimado hacia la torre lateral para evitar el muro en primer plano.
 if(c.id==='S0353')return [c.id,nombre,134,14,76]
 // A mayor distancia, encuadrar el alzado con un tamaño legible sin
 // mover la estación. Se usa el mismo campo horizontal en ambos paneles.
 const fov=Math.max(40,Math.min(80,Math.round(Math.atan(1.74*f.h/f.d)*360/Math.PI)))
 return [c.id,nombre,dir,Math.max(2,Math.min(18,pitch)),fov]
}
const resultado=camaras.filter(c=>c.pano&&c.motivo==='fuera'&&c.id.startsWith('S')).map(orientar).filter(Boolean)
for(const id of conservar)assert(resultado.some(c=>c[0]===id),'Recuperar el encuadre de '+id)
const primero=resultado.findIndex(c=>c[0]==='S1089')
assert(primero>=0)
resultado.unshift(...resultado.splice(primero,1))
// Puntos de observación independientes al norte del trazado de sitios.
// Se conservan fuera de la caminata y del listado de pares certificados.
const guerrero=[
 ['G35-1',29.0805322,-110.9535017,'sKR9Q0jid_XKpbOKJuGXqg'],
 ['G35-2',29.0803501,-110.9534814,'jo3ul4W3tW__RHPf9mK7PA'],
 ['G35-3',29.0801226,-110.9534982,'--e58zPqv6jkX0m_FTvzpg'],
 ['G35-4',29.080143,-110.9531921,'CSy69vcS4d-7VLAL2pZf9A']
]
for(const [id,lat,lng] of guerrero)assert(libre((lng+110.9547151)*97200,(29.076115-lat)*110950),id)
const archivo='public/recorrido/fachadas-pac.js'
const texto='// Generado por scripts/vistas-fachada-pac.mjs. Vistas fijas de referencia, fuera de la caminata.\nexport const vistasFachada=[\n'+resultado.map(a=>JSON.stringify(a)).join(',\n')+'\n]\n'
 + 'export const referenciasGuerrero=[\n'+guerrero.map(a=>JSON.stringify(a)).join(',\n')+'\n]\n'
if(process.argv.includes('--escribir'))await writeFile(archivo,texto)
else assert.equal(texto,await readFile(archivo,'utf8'),'Regenerar vistas fijas del entorno')
console.log(resultado.length,'vistas con ángulo estimado. Primera vista',resultado[0])
