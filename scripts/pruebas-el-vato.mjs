// Ejecutar la clase del visor, con el mismo constructor de avatar y Three.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { installWalkingNavigation, createCollisionIndex } from '../public/levantamiento/walk-navigation.js'
import { entorno } from '../public/levantamiento/urbano-estado.js'
const fuente=readFileSync('public/levantamiento/visor/assets/index-RoPA5goG.js','utf8')
const cuerpo=fuente.slice(fuente.indexOf('function Tg(){'),fuente.indexOf(',Dg=',fuente.indexOf('var Eg=class')))
const tipos={
  G:THREE.Group,X:THREE.MeshStandardMaterial,J:THREE.Mesh,io:THREE.SphereGeometry,ji:THREE.CylinderGeometry,
  Y:THREE.BoxGeometry,ao:THREE.TorusGeometry,Mi:THREE.ConeGeometry,xs:THREE.Raycaster,U:THREE.Vector3,
  Qr:THREE.DataTexture,w:THREE.RGBAFormat,Ie:THREE.SRGBColorSpace,Rr:THREE.MeshBasicMaterial,
  eo:THREE.PlaneGeometry,Jn:THREE.Box3,
}
const Caminante=new Function(...Object.keys(tipos),cuerpo+';return Eg;')(...Object.values(tipos))
const recibos=[],origen='https://ejemplo.invalid'
const padre={postMessage:(m,o)=>{assert.equal(o,origen);recibos.push(m.camara)}}
globalThis.window=new EventTarget()
window.parent=padre
globalThis.location={origin:origen}
const elegir=(camara,source=padre,origin=origen)=>window.dispatchEvent(Object.assign(new Event('message'),
  {data:{type:'amalaya:camara-vato',camara},source,origin}))
installWalkingNavigation(Caminante,{colliders:[]})
const mundo=new THREE.Scene(),camara=new THREE.PerspectiveCamera(63,1.6,.1,1600)
camara.rotation.order='YXZ'
const peatón=new Caminante(mundo,camara,[])
peatón.attach(mundo)
peatón.enter(new THREE.Vector3(0,.08,0),0)
const actor=peatón.actor, rig=actor.userData.vato
assert.ok(rig && actor.name.includes('El Vato'))
let caras=0,mallas=0
const materiales=new Set()
actor.traverse(o=>{
  if(!o.isMesh)return
  mallas++
  materiales.add(o.material)
  for(const a of Object.values(o.geometry.attributes)) assert(a.array.every(Number.isFinite))
  const {position,normal,color}=o.geometry.attributes
  assert.equal(position.count,normal.count)
  assert.equal(position.count,color.count)
  caras+=position.count/3
})
assert.equal(materiales.size,1)
assert(caras<30000 && mallas<=17)
const caja=new THREE.Box3().setFromObject(actor,true)
assert(caja.max.y-caja.min.y>1.78 && caja.max.y-caja.min.y<1.89)
const avanza=(movement=0,fast=false)=>peatón.move(.025,{movement,fast,strafe:0},0,0)
const inicial=peatón.position.clone(),camaraInicial=camara.position.clone()
elegir('frente',{});elegir('primera',padre,'https://otro.invalid');elegir('otra')
assert.deepEqual(recibos,['seguir'])
for(const aspect of [.46,1.6]){
  camara.aspect=aspect;camara.updateProjectionMatrix()
  elegir('frente');avanza()
  assert.equal(recibos.at(-1),'frente')
  assert(rig.saludo && rig.brazos[0].palma.getWorldPosition(new THREE.Vector3()).y>1.45)
  // La cámara se acerca por el lado del seguimiento. Es el cuerpo el
  // que gira para mostrarnos el acordeón, sin cambiar el eje de marcha.
  assert(camara.position.z>0 && camara.position.z<camaraInicial.z)
  const alFrente=new THREE.Vector3(0,0,-1).applyQuaternion(rig.pelvis.parent.getWorldQuaternion(new THREE.Quaternion()))
  assert(alFrente.dot(camara.position.clone().sub(actor.position).setY(0).normalize())>.97)
  assert.equal(actor.rotation.y,0)
  camara.updateMatrixWorld()
  for (const o of [rig.cabeza,rig.caja]){
    const p=o.getWorldPosition(new THREE.Vector3()).project(camara)
    assert(Math.abs(p.x)<.8&&Math.abs(p.y)<.8)
  }
  elegir('primera');avanza()
  assert(!actor.visible && !peatón.shadow.visible)
  assert.equal(rig.pelvis.parent.rotation.y,0)
  elegir('seguir');avanza()
  assert(actor.visible && peatón.shadow.visible)
  assert(camara.position.distanceTo(camaraInicial)<1e-6)
}
assert(peatón.position.equals(inicial))
// El iframe se puede ocultar durante un redimensionado.
elegir('frente')
assert.equal(createCollisionIndex([]).query(-Infinity,0,1,1).size,0)
for (const [aspect,fov] of [[0,63],[NaN,63],[.0001,0],[Infinity,Infinity],[1.6,63]]){
  camara.fov=fov
  camara.aspect=aspect
  avanza()
  assert(camara.position.distanceTo(actor.position)<4)
}
avanza(1)
assert.equal(rig.pelvis.parent.rotation.y,0)
assert.equal(recibos.at(-1),'seguir')
assert(!rig.saludo)
const rodillas=[]
for(let i=0;i<80;i++){
  avanza(1,i>=40)
  rodillas.push(rig.piernas[0].rodilla.rotation.x)
  assert(rig.piernas.every(p=>Number.isFinite(p.rodilla.rotation.x)))
}
assert(Math.max(...rodillas)-Math.min(...rodillas)>.6)
assert(Math.abs(peatón.position.z+1.75*1.025+3.2)<1e-6)
for(let i=0;i<30;i++)avanza()
assert.equal(rig.velocidad,0)
const p=peatón.position.clone()
const poste=new THREE.Box3(new THREE.Vector3(p.x+.98,0,p.z-.05),new THREE.Vector3(p.x+1.02,2,p.z+.05))
entorno.obstaculos=()=>[poste]
entorno.visible=true;avanza()
assert(p.equals(peatón.position))
assert(peatón.blocked(new THREE.Vector3(p.x+1,p.y,p.z)))
entorno.visible=false;avanza()
assert(!peatón.blocked(new THREE.Vector3(p.x+1,p.y,p.z)))
assert(peatón.position.equals(p))
peatón.position.x+=1
entorno.visible=true;avanza()
assert(!peatón.blocked(peatón.position))
assert(peatón.position.distanceTo(p)<1.51)
console.log({caras,mallas,materiales:materiales.size,camaras:recibos,paso:'caminar, correr, detenerse, librar mobiliario'})
