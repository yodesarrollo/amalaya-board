// Ejecutar con node scripts/pruebas-gestos360.mjs. Sin descargas ni WebGL.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Quaternion } from 'three'
import { panoramaPixels } from '../public/recorrido/panorama-ligero.js'
import '../public/recorrido/camara360.js'

const { proyeccion, destino, rumbo, gestos } = globalThis.Camara360
const leer = archivo => JSON.parse(readFileSync(new URL('../public/recorrido/'+archivo,import.meta.url),'utf8'))
const { rutas } = leer('red.json')
const nivel = leer('roll.json')
const rad = Math.PI/180
const movil = proyeccion(440,956,92)
assert.ok(Math.abs(movil.vertical-92)<1e-8 && movil.horizontal>50 && movil.horizontal<52)
const escritorio = proyeccion(1280,720,92)
assert.ok(Math.abs(escritorio.horizontal-92)<1e-8 && escritorio.vertical<62)
assert.ok(Math.abs(proyeccion(880,1912,92).foco-2*movil.foco)<1e-8)

let pasos=0
for(const ruta of rutas){
 const ultimo=ruta.puntos.length-1
 assert.equal(rumbo(ruta.puntos,ultimo),rumbo(ruta.puntos,ultimo-1))
 let previo=destino(null,ruta,0)
 for(let i=1;i<=ultimo;i++){
  previo=destino(previo,ruta,i)
  assert.equal(previo.rumbo,null,'Avanzar no gira el rostro')
  assert.equal(destino(previo,ruta,i).igual,true,'Confirmación sin recarga')
  assert.equal(destino(previo,ruta,i-1).rumbo,null,'Retroceder no da media vuelta')
  assert.equal(destino(previo,ruta,i-1,185).rumbo,185*rad)
  pasos++
 }
}

const canvas={clientWidth:440,clientHeight:956,setPointerCapture(){},addEventListener(){}}
let vista={yaw:0,pitch:0,apertura:92}, toques=0
gestos(canvas,()=>vista,v=>vista=v,()=>toques++)
const evento=(id,x,y)=>({type:'pointerup',pointerId:id,clientX:x,clientY:y,button:0})
canvas.onpointerdown(evento(1,100,150))
canvas.onpointermove(evento(1,100,245))
assert.ok(vista.pitch>0 && vista.yaw===0)
canvas.onpointerdown(evento(2,200,245))
canvas.onpointermove(evento(2,290,245))
assert.ok(vista.apertura<92 && vista.apertura>=42)
canvas.onpointerup(evento(2,290,245))
canvas.onpointerup(evento(1,100,245))
assert.equal(toques,0,'Un gesto de pinza no activa flechas')
canvas.onpointerdown(evento(3,110,320))
canvas.onpointerup(evento(3,110,320))
assert.equal(toques,1)

// La proyección de respaldo y la cámara 3D deben usar la misma rotación de horizonte.
const data=new Uint8ClampedArray(360*180*4)
for(let y=0;y<180;y++)for(let x=0;x<360;x++){
 const i=4*(y*360+x)
 data[i]=x%256;data[i+1]=y;data[i+2]=x>>8
}
for(const {roll,eje} of Object.values(nivel)){
 const yaw=1.16,pitch=.21
 const eje3=new Vector3(-Math.sin(eje),0,-Math.cos(eje))
 const dir=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
 dir.applyQuaternion(new Quaternion().setFromAxisAngle(eje3,roll))
 const x=Math.floor(180+Math.atan2(dir.x,-dir.z)/rad)
 const y=Math.floor(90-Math.asin(dir.y)/rad)
 const rgba=panoramaPixels({data,width:360,height:180},1,1,yaw,pitch,88,{roll,eje})
 assert.equal(rgba[0]+256*rgba[2],x)
 assert.equal(rgba[1],y)
}
console.log('360° · proyección móvil y de escritorio, gesto de pinza, '+pasos+' saltos y '+Object.keys(nivel).length+' horizontes verificados.')
