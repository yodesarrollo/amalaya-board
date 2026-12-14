// La caminata y el mapa disponen de su propio Three. No importar otro motor.
// La misma textura opaca con recorte alfa sirve para el color y la sombra.
import {atlasFollaje} from './follaje.js'
export {esFollaje} from './follaje.js'

const texturas = new WeakMap()
function textura(scene,DataTexture) {
  if(texturas.has(scene))return texturas.get(scene)
  if(!DataTexture)scene.traverse(o=>{
    if(!DataTexture && o.material?.map?.isDataTexture)DataTexture=o.material.map.constructor
  })
  if(!DataTexture)return null
  const pixeles=atlasFollaje().slice()
  // Evitar el halo negro al promediar recortes transparentes en los mipmaps.
  for(let i=0;i<pixeles.length;i+=4)if(!pixeles[i+3])pixeles.fill(118,i,i+3)
  // El margen superior izquierdo está fuera del triángulo. Todos los
  // elementos opacos del mismo lote toman una muestra blanca en (0,1).
  for(let y=124;y<128;y++)pixeles.fill(255,512*y,512*y+16)
  const mapa=new DataTexture(pixeles,128,128)
  mapa.userData.follajePAC=true
  mapa.magFilter=1006 // LinearFilter
  mapa.minFilter=1008 // LinearMipmapLinearFilter
  mapa.anisotropy=2
  mapa.generateMipmaps=true
  mapa.needsUpdate=true
  texturas.set(scene,mapa)
  return mapa
}

// Otros lotes reutilizan el material de la última malla como plantilla.
export function clonarBase(material) {
  const copia=material.clone()
  if(copia.map?.userData?.follajePAC){
    copia.map=null
    copia.alphaTest=0
  }
  return copia
}

// Cada entrada de hojas es el primer vértice de una cara sin índice.
// En la propuesta se conserva un solo material para todas las celdas.
export function materialConHojas(scene,base,DataTexture) {
  let mixto
  return (g,hojas,compartido=false)=>{
    if(!hojas.length&&!compartido)return base
    if(!mixto){
      const mapa=textura(scene,DataTexture)
      if(!mapa)return base
      mixto=compartido?base:base.clone()
      if(Object.hasOwn(base,'onBeforeCompile'))mixto.onBeforeCompile=base.onBeforeCompile
      mixto.map=mapa
      // La última reducción del atlas conserva aproximadamente un 30% de alfa.
      mixto.alphaTest=.27
    }
    const {color,normal}=g.attributes
    const uv=new Uint8Array(color.count*2)
    for(let i=1;i<uv.length;i+=2)uv[i]=255
    const luz=v=>Math.min(1,v*1.8)
    for(const i of hojas){
      uv[2*i+1]=0
      uv[2*i+2]=255
      uv[2*i+3]=0
      uv[2*i+4]=128
      for(let j=i;j<i+3;j++)color.setXYZ(j,luz(color.getX(j)),luz(color.getY(j)),luz(color.getZ(j)))
    }
    // Dos bytes por vértice; ninguna malla ni llamada de dibujo adicional.
    g.setAttribute('uv',new normal.constructor(uv,2,true))
    return mixto
  }
}
