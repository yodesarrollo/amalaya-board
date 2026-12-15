// node scripts/pruebas-pasajes-calle.mjs
// Usar las mismas clases y la información de calles que consume el visor.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as THREE from 'three'
import { calles } from '../public/recorrido/obregon/tramos.js'
import { iluminarCalle } from '../public/levantamiento/luz-calle.js'
import { entorno } from '../public/levantamiento/urbano-estado.js'
import { createCollisionIndex, blocked, safeSpawn, moveSafely, clipCamera } from '../public/levantamiento/walk-navigation.js'
import { reservasEntorno } from '../public/levantamiento/calles-mapa-pac.js'
import { ocupaPasaje } from '../src/propuesta-mapa.js'

const origen='https://ejemplo.invalid'
const emisor={}
let mensaje
globalThis.location={origin:origen}
globalThis.window={parent:emisor,addEventListener(tipo,fn,captura){
  if (tipo==='message') {
    assert(captura,'El escenario debe estar montado antes de situar al personaje')
    mensaje=fn
  }
}}
const cambiar=(version,extra={})=>mensaje({origin:origen,source:emisor,data:{type:'amalaya:version',version},...extra})

const escena=new THREE.Scene(), prototipo=new THREE.Group()
prototipo.name='Amalaya · ensayo conceptual de sombra y estancia · no aprobado'
const sol=new THREE.DirectionalLight()
sol.castShadow=true
const soporte=new THREE.BufferGeometry()
soporte.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,0,1],3))
const actual=new THREE.Mesh(soporte,new THREE.MeshStandardMaterial({map:new THREE.DataTexture()}))
escena.add(sol,new THREE.HemisphereLight(),actual,prototipo)
const R={Mesh:THREE.Mesh}
const consulta=new URLSearchParams('embed=1&clean=1&character=sonora')
iluminarCalle(escena,R,consulta)
assert(!prototipo.parent)
const originales=escena.children.slice()
for (const extra of [{origin:'https://otro.invalid'},{source:{}},{data:{type:'otro',version:'amalaya'}}]) {
  cambiar('amalaya',extra)
  assert(!entorno.visible)
  assert.deepEqual(escena.children,originales)
}
// El prototipo podría haberse agregado al resolver otra tarea de arranque.
escena.add(prototipo)
cambiar('amalaya')
assert(!prototipo.parent)
assert(entorno.visible)
const capa=escena.children.at(-1), pasajes=capa.children.find(o=>o.userData.pasajesPG)
assert.equal(pasajes.children.length,17)
assert.equal(new Set(pasajes.children.map(m=>m.material)).size,1)
assert.equal(new Set(pasajes.children.map(m=>m.geometry.attributes.position)).size,1)
assert(pasajes.children.every(m=>m.material.map.userData.follajePAC))
assert.equal(reservasEntorno(ocupaPasaje).size,127)
const cajas=entorno.obstaculos()
const indice=createCollisionIndex(cajas)
for(const calle of calles) for(const tramo of calle.tramos) {
  const malla=pasajes.children.find(o=>o.userData.calle===calle.id && o.userData.tramo===tramo.id)
  assert.deepEqual(malla.position.toArray(),[tramo.centro[0],0,tramo.centro[1]])
  assert.equal(malla.rotation.y,tramo.giro)
  const posicion=(x,z,y=.175)=>new THREE.Vector3(x,y,z).applyMatrix4(malla.matrixWorld)
  const inicio=posicion(-27,0),fin=posicion(49,0)
  const destino=moveSafely(indice,inicio,fin.x-inicio.x,fin.z-inicio.z)
  assert(Math.hypot(destino.x-fin.x,destino.z-fin.z)<1e-6,'Eje libre '+malla.name)
  for (const [x,z] of [[-26,2.68],[-23,2.5],[20.2,-5.15],[8.5,3.745]]) {
    assert(blocked(indice,posicion(x,z)),'Apoyo, jardinera, quiosco o muro sin barrera '+malla.name)
  }
  const inicioCamara=posicion(8.5,0,1.5), finCamara=posicion(8.5,4.5,1.5)
  const vista=clipCamera(indice,inicioCamara,finCamara)
  assert(Math.hypot(vista.x-finCamara.x,vista.z-finCamara.z)>.2,'La cámara cruzó el muro')
}
const {rutas}=JSON.parse(await readFile('public/recorrido/red.json','utf8'))
let total=0, ajustes=0
for(const ruta of rutas) for(const punto of ruta.puntos) {
  const p={x:(punto.lng+110.9547151)*97200,y:.08,z:(29.076115-punto.lat)*110950}
  const libre=safeSpawn(indice,p)
  assert(libre && !blocked(indice,libre))
  const ajuste=Math.hypot(p.x-libre.x,p.z-libre.z)
  assert(ajuste<=.250001)
  if(ajuste>0)ajustes++
  total++
}
// Three consulta también objetos ocultos. Al volver a Actual debe
// desaparecer la elevación de la losa tanto del dibujo como del raycaster.
const sonda=new THREE.Raycaster(new THREE.Vector3(106.96,.85,11.57),new THREE.Vector3(0,-1,0),0,1)
const suelo=()=>sonda.intersectObject(escena,true)[0]?.point.y
assert(Math.abs(suelo()-.16)<1e-6)
for (let i=0;i<3;i++) {
  cambiar('actual')
  assert(!entorno.visible && !entorno.obstaculos)
  assert.deepEqual(escena.children,originales)
  assert.equal(suelo(),undefined)
  cambiar('amalaya',{data:{type:'amalaya:navigate',version:'amalaya'}})
  cambiar('amalaya')
  assert.equal(entorno.obstaculos(),cajas)
  assert.equal(escena.children.length,originales.length+1)
  assert.equal(escena.children.at(-1),capa)
  assert(Math.abs(suelo()-.16)<1e-6)
}
cambiar('actual')
consulta.set('paisaje','1')
iluminarCalle(escena,R,consulta)
assert(entorno.visible)
cambiar('actual',{data:{type:'amalaya:version',version:'actual',entorno:false}})
assert(!entorno.visible)
cambiar('amalaya')
assert(!entorno.visible && !capa.parent,'El comparador PAC conserva su estado independiente')
console.log('Pasajes a pie · 17 tramos, %d anclas (%d ajustes de 25 cm por mobiliario), %d barreras de proyecto, suelo reversible y comparador aislado.',total,ajustes,cajas.length)
