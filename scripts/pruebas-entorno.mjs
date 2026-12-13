// La ambientación no puede quitarle al recorrido un solo paso ya habilitado.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as THREE from 'three'
import {dibujarEntorno,montarEntorno} from '../public/levantamiento/urbano.js'
import {SITIOS,TENDIDOS} from '../public/levantamiento/urbano-sitios.js'
import {entorno,obstaculosUrbanos} from '../public/levantamiento/urbano-estado.js'
import {blocked,clipCamera,createCollisionIndex,installWalkingNavigation} from '../public/levantamiento/walk-navigation.js'
import {camino3D} from '../public/recorrido/tramos-pac.js'

function contar(ligero,centro=null){
  let n=0
  dibujarEntorno((a,b,c,color)=>{
    assert(Number.isInteger(color)&&color>=0&&color<=0xffffff)
    const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((d,i)=>d-a[i])
    const dobleArea=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)
    assert(Number.isFinite(dobleArea)&&dobleArea>1e-10)
    n++
  },ligero,centro)
  return n
}
const completo=contar(false),ligero=contar(true)
assert(completo>ligero&&completo<70000&&ligero<35000)
const scene=new THREE.Scene()
const lotes=montarEntorno(scene,THREE)
assert(lotes.length>1&&lotes.every(o=>o.userData.propuestaUrbana&&o.material===lotes[0].material))
assert.equal(lotes.reduce((sum,o)=>sum+o.geometry.getAttribute('position').count/3,0),completo)
assert.equal(SITIOS.length,407)
assert.equal(TENDIDOS.length,21)
const urbano=obstaculosUrbanos()
assert.equal(urbano.length,SITIOS.filter(([tipo])=>tipo!=='rejilla').length)
const indice=createCollisionIndex(urbano)
const leer=async nombre=>JSON.parse(await readFile(new URL('../public/recorrido/'+nombre+'.json',import.meta.url),'utf8'))
const {sitios,miradas}=await leer('sitios')
const pasos=await leer('pasos-pac')
const {rutas}=await leer('red')
const local=([lng,lat])=>({x:(lng+110.9547151)*97200,y:.08,z:(29.076115-lat)*110950})
const camaras=sitios.map((p,i)=>pasos.sitios[i]==='L'?p:pasos.alternativas['S'+String(i+1).padStart(4,'0')])
const fijas=miradas.filter(p=>pasos.miradas[Number(p[3].slice(1))-1]==='L')
assert.equal(camaras.filter(Boolean).length+fijas.length,621)
for(const p of [...camaras.filter(Boolean),...fijas])assert(!blocked(indice,local(p)))
const q=local(camaras[245]),cercanas=contar(true,[q.x,q.z])
assert(cercanas>0&&cercanas<ligero)
function despejado(a,b){
  const c=clipCamera(indice,a,b,.23)
  assert(Math.hypot(b.x-c.x,b.z-c.z)<1e-5)
}
let tramos=0,anclas=0
for(let i=0;i<camaras.length;i++)if(pasos.siguiente[i]==='1'){
  despejado(local(camaras[i]),local(camaras[i+1]))
  tramos++
}
for(const ruta of rutas){
  anclas+=ruta.puntos.length
  for(let i=1;i<ruta.puntos.length;i++){
    const tramo=camino3D(ruta,i-1,i).map(({lng,lat})=>local([lng,lat]))
    for(let j=1;j<tramo.length;j++)despejado(tramo[j-1],tramo[j])
  }
}
assert.equal(tramos,452)
assert.equal(anclas,66)

// El índice permanente de un personaje no debe retener barreras al apagar.
class Peaton {}
const base=[]
installWalkingNavigation(Peaton,{colliders:base})
const cuerpo=new Peaton()
const [,x,y,z]=SITIOS.find(([tipo])=>tipo==='poste')
for(const visible of [false,true,false]){
  entorno.visible=visible
  assert.equal(cuerpo.blocked({x,y,z}),visible)
}
assert.equal(base.length,0)
console.log({completo,ligero,cercanas,lotes:lotes.length,obstaculos:urbano.length,tramos,anclas})
