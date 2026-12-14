// El mismo detalle se proyecta en calle y caminata. La versión #188
// permanece disponible sin estas operaciones para repetir el cotejo.
import {esFollaje,materialConHojas,clonarBase} from './follaje-webgl.js'
import {recorrer} from './lote50-geometria.js'
import * as acceso from './lote100-acceso.js'
import * as plaza from './lote100-plaza.js'
import * as obra from './lote100-obra.js'
import * as azul from './lote100-azul.js'
import * as sur from './lote100-sur.js'
import * as mural from './lote100-mural.js'
import * as comercios from './lote100-rey.js'

const zonas={acceso,plaza,obra,azul,sur,mural,comercios}
export function cierreMovil(faces,cara,m,hilos){
 if(m.mobile?.sha256!=='3b34dd76ccdb0df96fa2dc90fd985e607e54ab0ad317b568764d33394c230925')return
 for(const z of Object.values(zonas))z.ajustar?.(faces,cara,hilos)
 for(const [grupo,z] of Object.entries(zonas)){
  recorrer(z.dibujar,(a,b,c,k)=>{
   const f=cara(a,b,c,k,true)
   f.urbano=false
   f.lote100=grupo
   faces.push(f)
  },true,(...tramo)=>hilos.push(tramo))
 }
}
export function cierreWebGL(scene,R){
 let muestra
 scene.traverse(o=>{if(o.userData?.lote50&&o.isMesh)muestra=o})
 if(!muestra)return
 for(const z of Object.values(zonas))z.ajustarGL?.(scene,R)
 const G=muestra.geometry.constructor,A=muestra.geometry.attributes.position.constructor
 const Mesh=muestra.constructor,mat=clonarBase(muestra.material),rgb=mat.color.clone()
 const aplicar=materialConHojas(scene,mat,R?.DataTexture)
 for(const [grupo,z] of Object.entries(zonas)){
  const pos=[],col=[],hojas=[]
  recorrer(z.dibujar,(a,b,c,k)=>{
   if(esFollaje(k))hojas.push(pos.length/3)
   pos.push(...a,...b,...c)
   rgb.setHex(k)
   for(let j=0;j<3;j++)col.push(rgb.r,rgb.g,rgb.b)
  })
  if(!pos.length)continue
  const g=new G()
  g.setAttribute('position',new A(new Float32Array(pos),3))
  g.setAttribute('color',new A(new Float32Array(col),3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const o=new Mesh(g,aplicar(g,hojas))
  o.userData.lote100=grupo
  o.name='PAC · 01–100 · '+grupo
  o.castShadow=o.receiveShadow=true
  scene.add(o)
 }
}
