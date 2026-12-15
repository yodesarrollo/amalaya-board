// Comprobar el recorte en los dos proyectores y el presupuesto por ejemplar.
import assert from 'node:assert/strict'
import {createDepthFrame,drawDepthFrame} from '../public/levantamiento/depth-raster.js'
import {atlasFollaje,esFollaje,ramaCalle,ramaPlanta} from '../public/levantamiento/follaje.js'
import {mueble} from '../public/levantamiento/urbano-muebles.js'
import {verde,esTronco} from '../public/levantamiento/urbano-verde.js'

const mapa=atlasFollaje()
assert.equal(mapa,atlasFollaje())
assert.equal(mapa.byteLength,65536)
const cobertura=mapa.filter((x,i)=>i%4===3&&x).length/16384
assert.ok(cobertura>.27&&cobertura<.5,'Conservar la copa y sus huecos al alejarse')

for(const reverso of [false,true]){
  const A=[reverso?128:0,0,1,0,0],B=[reverso?0:128,0,1,1,0],C=[64,128,1,.5,1]
  const fondo=[A.slice(0,2).concat(.5),B.slice(0,2).concat(.5),[64,128,.5],0x894021]
  const calle=[A,B,C,0x010203,ramaCalle]
  const planta=[A,B,C,0x5c713e,ramaPlanta]
  const dibujar=(...caras)=>drawDepthFrame(createDepthFrame(128,128),caras,p=>p)
  const delante=dibujar(calle,fondo)
  const directa=[A.slice(0,3),B.slice(0,3),C.slice(0,3),0x010203,ramaCalle]
  assert.deepEqual(delante,dibujar(directa,fondo),'UV implícitas y explícitas')
  assert.deepEqual(delante,dibujar(fondo,calle),'El orden no debe tapar el fondo')
  assert.deepEqual(delante.depth,dibujar(planta,fondo).depth,'Debe proyectarse la misma silueta')
  const n=delante.depth.filter(z=>z===1).length
  assert.ok(n>3000&&n<6000)
  let huecos=0
  for(const [i,z] of delante.depth.entries()){
    if(z===.5){
      assert.equal(delante.pixels[i*4],0x89)
      assert.equal(delante.pixels[i*4+3],255)
      huecos++
    }else if(z===1){
      assert.equal(delante.pixels[i*4+2],3)
      assert.ok(delante.pixels[i*4+3]>0)
    }
  }
  assert.equal(huecos+n,8192)
}

for(const ligero of [true,false]){
  for(const semilla of [0,1,3,5]){
    const hojas=[]
    mueble('farola',semilla,(a,b,c,k)=>{if(esFollaje(k))hojas.push(a,b,c)},ligero)
    assert.equal(hojas.length,semilla%3?0:3*(ligero?33:40))
    assert(hojas.every(([x,y,z])=>y>2.8&&y<3.4&&Math.hypot(x,z-.44)<.33))
  }
  for(const tipo of ['arbol','jardinera']){
    const generar=semilla=>{
      const caras=[]
      verde(tipo,semilla,(...c)=>caras.push(c),ligero)
      return caras
    }
    const arbol=tipo==='arbol'
    for(let i=0;i<32;i++){
      const caras=generar(i)
      assert.ok(caras.length<=(ligero?265:420),tipo+' excede presupuesto')
      assert.equal(caras.filter(t=>esFollaje(t[3])).length,arbol?(ligero?125:200):(ligero?66:82))
      assert.ok(caras.every(t=>!(esFollaje(t[3])&&esTronco(t[3]))))
    }
    assert.deepEqual(generar(1),generar(1))
    assert.notDeepEqual(generar(1),generar(2))
  }
}
console.log('Follaje · recorte, profundidad, sombra, variación y geometría correctos')
