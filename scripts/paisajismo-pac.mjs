// Control local de la propuesta. Sin escritura, acceso a red ni prebuild.
import assert from 'node:assert/strict'
import {verde} from '../public/levantamiento/urbano-verde.js'
import {mueble} from '../public/levantamiento/urbano-muebles.js'
import {SITIOS,TENDIDOS} from '../public/levantamiento/urbano-sitios.js'
import {entorno} from '../public/levantamiento/urbano-estado.js'
import {dibujarEntorno} from '../public/levantamiento/urbano.js'

assert.equal(entorno.visible,false,'La propuesta debe estar apagada de inicio')
// R-001/P14. La cámara de la caminata de C3-09 está en otro lugar.
const x=(-110.9528858+110.9547151)*97200, z=(29.076115-29.0760528)*110950
const piloto=SITIOS.flatMap(([tipo,u,,v],i)=>{
  const d=Math.hypot(u-x,v-z), rumbo=(Math.atan2(u-x,z-v)*180/Math.PI+360)%360
  return d<20 && Math.abs(rumbo-215.5)<35 ? [{i,tipo,d:+d.toFixed(2),rumbo:+rumbo.toFixed(1)}] : []
}).sort((a,b)=>a.d-b.d)
assert.deepEqual(piloto.map(p=>p.i),[210,221,242,244])
console.log('P14 · apoyos en el sector de control de 70° (sin prueba de visibilidad)',piloto)

const conectados=new Set(TENDIDOS.flat())
const equipamiento=[]
for (const ligero of [false,true]) {
  const placas=[], transformadores=[], flores=[]
  let apoyos=0, total=0, local=0
  for (const [i,[tipo,,,,,semilla]] of SITIOS.entries()) {
    const generar=tipo==='arbol'||tipo==='jardinera'?verde:mueble
    const caras=[]
    generar(tipo,semilla,(a,b,c,color)=>caras.push([a,b,c,color]),ligero)
    assert(caras.length>0)
    let j=0
    generar(tipo,semilla,(...cara)=>assert.deepEqual(cara,caras[j++]),ligero)
    assert.equal(j,caras.length)
    apoyos+=j
    const colores=new Set(caras.map(c=>c[3]))
    if (tipo==='poste' && colores.has(0xaeb7ac)) {
      assert(conectados.has(i))
      transformadores.push(i)
      for(const [a,b,c,color] of caras) if (color===0xaeb7ac) {
        for(const [u,y,v] of [a,b,c]) assert(Math.abs(u)<.27 && y>=5.5 && v>0 && v<.72)
      }
    }
    if (tipo==='farola' && colores.has(0x196578)) {
      placas.push(i)
      for(const [a,b,c,color] of caras) if (color===0x196578)
        for(const [u,y,v] of [a,b,c]) assert(Math.abs(u)<.2 && y>2.35 && y<2.88 && v>0 && v<.12)
    }
    if (tipo==='arbol') {
      if (colores.has(ligero ? 0xe7bb4c : 0xe9b638)) flores.push(i)
      for(const [a,b,c] of caras) for(const [u,y,v] of [a,b,c]) {
        assert(Math.hypot(u,v)<1.9 && v>=-1.15)
        if (y>.03 && y<2.25) assert(Math.hypot(u,v)<.2)
      }
    }
  }
  dibujarEntorno(()=>total++,ligero)
  dibujarEntorno(()=>local++,ligero,[x,z])
  assert(total<(ligero?35000:70000) && local>0 && local<total)
  assert.deepEqual([placas.length,transformadores.length,flores.length],[18,5,6])
  equipamiento.push({placas,transformadores,flores})
  console.log({ligero,apoyos,total,local})
}
assert.deepEqual(equipamiento[0],equipamiento[1])
console.log('Índices propuestos en SITIOS (base cero)',equipamiento[0])
