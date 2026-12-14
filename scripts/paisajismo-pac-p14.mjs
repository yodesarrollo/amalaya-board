// Cruce de dos direcciones horizontales de las panorámicas locales. No
// requiere copiar, descargar ni publicar las fotografías.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {apoyoP14,posteP14} from '../public/levantamiento/poste-p14.js'
import {SITIOS} from '../public/levantamiento/urbano-sitios.js'
import {camino3D} from '../public/recorrido/tramos-pac.js'

const leer=async nombre=>JSON.parse(await readFile(new URL('../public/recorrido/'+nombre+'.json',import.meta.url),'utf8'))
const {rutas}=await leer('red')
const ruta=rutas.find(r=>r.id==='R-001')
const local=([lng,lat])=>[(lng+110.9547151)*97200,(29.076115-lat)*110950]
const punto=({lng,lat})=>local([lng,lat])
const estacion=clave=>punto(ruta.puntos.find(p=>p.clave===clave))
const a=estacion('P13'), b=estacion('P14')
const rayo=col=>{
  const rumbo=Math.PI*(1+col/1024)
  return [Math.sin(rumbo),-Math.cos(rumbo)]
}
const cruz=([u,v],[w,t])=>u*t-v*w
const resta=([u,v],[w,t])=>[u-w,v-t]
const distancia=(p,q)=>Math.hypot(...resta(p,q))
function corte(c13,c14) {
  const u=rayo(c13),v=rayo(c14)
  const k=cruz(resta(b,a),v)/cruz(u,v)
  assert(k>0)
  const p=[a[0]+k*u[0],a[1]+k*u[1]]
  assert((p[0]-b[0])*v[0]+(p[1]-b[1])*v[1]>0)
  return p
}
const p=[apoyoP14.x,apoyoP14.z]
assert(distancia(p,corte(1731,179))<.001)
const extremos=[-2,2].flatMap(i=>[-2,2].map(j=>corte(1731+i,179+j)))
const sensibilidad=Math.max(...extremos.map(q=>distancia(p,q)))
assert(SITIOS.every(([,x,,z])=>distancia([x,z],p)>1))

const {sitios,miradas}=await leer('sitios'), pasos=await leer('pasos-pac')
const camaras=[...miradas,...sitios,...Object.values(pasos.alternativas)].map(local)
const tramos=[]
for(const r of rutas) for(let i=1;i<r.puntos.length;i++){
  const t=camino3D(r,i-1,i).map(punto)
  for(let j=1;j<t.length;j++)tramos.push([t[j-1],t[j]])
}
const ajustado=sitios.map((q,i)=>local(pasos.alternativas['S'+String(i+1).padStart(4,'0')]||q))
for(let i=0;i<ajustado.length;i++)if(pasos.siguiente[i]==='1')tramos.push([ajustado[i],ajustado[i+1]])
function aTramo([q,r]){
  const [u,v]=resta(r,q),[x,z]=resta(p,q)
  const k=Math.min(1,Math.max(0,(u*x+v*z)/(u*u+v*v||1)))
  return Math.hypot(x-k*u,z-k*v)
}
const radio=Math.hypot(.19,.19)
const margenCamara=Math.min(...camaras.map(q=>distancia(p,q)))-radio
const margenPaso=Math.min(...tramos.map(aTramo))-radio
assert(margenCamara>1.1&&margenPaso>.6)
for(const ligero of [false,true]){
  let n=0, min=Infinity,max=-Infinity
  posteP14((a,b,c,rgb)=>{
    assert(Number.isInteger(rgb)&&rgb>=0&&rgb<=0xffffff)
    const [x,y,z]=a.map((v,i)=>v-b[i]),[u,v,w]=c.map((v,i)=>v-b[i])
    assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-10)
    for(const [x,h,z] of [a,b,c]){
      assert(distancia([x,z],p)<.3)
      min=Math.min(min,h)
      max=Math.max(max,h)
    }
    n++
  },ligero)
  assert.equal(min,ligero?0:-.025)
  assert(Math.abs(max-min-6.219)<1e-6)
  console.log({ligero,n,min,max})
}
console.log({p,sensibilidad,margenCamara,margenPaso})
