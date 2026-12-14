// Ajustes visuales del primer lote. No modifican huellas ni colisionadores.
// Los dibujos comunes alimentan el rasterizador móvil y el recorrido WebGL.
import {esFollaje,materialConHojas} from './follaje-webgl.js'
import {recorrer} from './lote50-geometria.js'
import {altura,estacionamiento,mural} from './lote50-obregon.js'
import {dibujar as vias} from './lote50-vias.js'
import {dibujar as portales} from './lote50-portales.js'
import {dibujar as plaza} from './lote50-plaza.js'
import {dibujar as cantera} from './lote50-cantera.js'
import {dibujar as comercios} from './lote50-comercios.js'

const zonas={vias,portales,plaza,cantera,comercios,estacionamiento,mural}
export function loteMovil(faces,cara,m,hilo){
 if(m.mobile?.sha256!=='3b34dd76ccdb0df96fa2dc90fd985e607e54ab0ad317b568764d33394c230925')return
 // En el binario móvil la base, albardilla y muro conservan sus 36 caras.
 // Identificarlas por sus extremos tras los recortes del visor anterior.
 const fuera=new Set()
 for(const f of faces){
  if(f.x< -86||f.x> -53||f.z<30||f.z>34)continue
  if([f.a,f.b,f.d].every(([x,y,z])=>
   (Math.abs(x+85.22)<.05&&Math.abs(z-33.6)<.13||Math.abs(x+53.63)<.05&&Math.abs(z-30.2)<.13)&&
   [.15,.2,2,2.05].some(h=>Math.abs(y-h)<.001)))fuera.add(f)
 }
 const corregir=([x,y,z])=>[x,altura(y),z]
 function generar(a,b,c,k,grupo){
  const t=cara(a,b,c,k,true)
  t.urbano=false
  t.lote50=grupo
  return t
 }
 let i=0
 for(const f of faces){
  if(fuera.size===36&&fuera.has(f))continue
  if(f.arquitecturaPAC==='C3-03'){
   const t=generar(corregir(f.a),corregir(f.b),corregir(f.d),f.rgb,'torreon')
   t.arquitecturaPAC=f.arquitecturaPAC
   faces[i++]=t
  }else faces[i++]=f
 }
 faces.length=i
 for(const [grupo,dibujar] of Object.entries(zonas)){
  if(dibujar===estacionamiento&&fuera.size!==36)continue
  recorrer(dibujar,(a,b,c,k)=>faces.push(generar(a,b,c,k,grupo)),true,hilo)
 }
 return fuera.size
}

export function loteWebGL(scene,R){
 let torre,sample,plataforma
 const muro=[]
 scene.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.material?.isMeshStandardMaterial)return
  if(o.userData.arquitecturaPAC==='C3-03')torre=o
  // La optimización de WebGL une el arranque del muro con la plataforma.
  // Validar la firma de ambos sólidos antes de acotar los índices visibles.
  if(o.name==='Superficies agrupadas para vista territorial'&&o.material.color.getHex()===0xa5a198){
   const g=o.geometry,p=g.attributes.position,idx=g.index
   if(p.count===48&&idx?.count===72&&Math.abs(p.getX(24)+53.64649)<.001&&
    Math.abs(p.getY(24)-.195)<.001&&Math.abs(p.getZ(24)-30.30088)<.001&&
    Math.abs(p.getX(28)+85.22527)<.001&&Math.abs(p.getZ(28)-33.51159)<.001&&
    idx.array.every((v,i)=>i<36?v<24:v>=24))plataforma=g
  }
  if(o.parent?.userData?.study?.id==='OB-01'&&/^(Cerramiento blanco|Remate real del cerramiento|Arranque del muro)/.test(o.name))muro.push(o)
  if(!sample&&!o.geometry.index&&o.geometry.attributes.position)sample=o
 })
 if(!sample)return
 // La placa genérica de arranque del visor cubre la plaza a y=.11.
 // Retirar sólo su malla identificada, sin alterar el suelo ni el resto del visor.
 const placas=scene.children.filter(o=>{
  const d=o.geometry?.parameters,p=o.position
  return o.isMesh&&!o.name&&o.geometry.type==='BoxGeometry'&&
   d?.width===100&&d.height===.11&&d.depth===30&&p.x===5&&p.y===.055&&p.z===0
 })
 if(placas.length===1)placas[0].visible=false
 if(torre){
  const g=torre.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,altura(p.getY(i)))
  p.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingSphere()
 }
 const abrir=muro.length===3||muro.length===2&&plataforma&&muro.every(o=>!o.name.startsWith('Arranque'))
 if(abrir){
  for(const o of muro)o.visible=false
  if(muro.length===2)plataforma.setDrawRange(0,36)
 }
 const G=R?.BufferGeometry||sample.geometry.constructor,A=R?.Float32BufferAttribute||sample.geometry.attributes.position.constructor
 const M=R?.MeshStandardMaterial||sample.material.constructor,Mesh=R?.Mesh||sample.constructor
 const mat=new M({color:0xffffff,vertexColors:true,side:2,roughness:.95,metalness:0})
 const rgb=sample.material.color.clone()
 const aplicar=materialConHojas(scene,mat,R?.DataTexture)
 for(const [grupo,dibujar] of Object.entries(zonas)){
  if(dibujar===estacionamiento&&!abrir||dibujar===mural&&!torre)continue
  const pos=[],col=[],hojas=[]
  recorrer(dibujar,(a,b,c,k)=>{
   if(esFollaje(k))hojas.push(pos.length/3)
   pos.push(...a,...b,...c)
   rgb.setHex(k)
   for(let i=0;i<3;i++)col.push(rgb.r,rgb.g,rgb.b)
  })
  const g=new G()
  g.setAttribute('position',new A(new Float32Array(pos),3))
  g.setAttribute('color',new A(new Float32Array(col),3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const o=new Mesh(g,aplicar(g,hojas))
  o.name='PAC · 01–50 · '+grupo
  o.userData.lote50=grupo
  o.castShadow=o.receiveShadow=true
  scene.add(o)
 }
}
