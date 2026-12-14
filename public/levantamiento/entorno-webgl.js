import {emitirEntorno} from './entorno-pac.js'

// Una malla por cuadra y un material compartido. Descartar en la GPU los
// sectores fuera de cámara sin crear objetos por puerta, alféizar o cristal.
export function montarAlzados(scene,{incluirCatedral=false}={}){
 if(scene.userData.entornoPAC)return true
 let muestra,mercado
 scene.traverse(o=>{
  if(o.isMesh&&o.userData?.lote253)muestra=o
  if(o.userData?.arquitecturaPAC==='C41')mercado=o
 })
 if(!muestra)return false
 const G=muestra.geometry.constructor,A=muestra.geometry.attributes.position.constructor
 const Mesh=muestra.constructor,material=muestra.material.clone(),rgb=material.color.clone()
 const lotes=new Map(),colores=new Map()
 let anterior,lote
 emitirEntorno((a,b,c,k,id)=>{
  if(id!==anterior){
   const cuadra=id.match(/C\d\d/)?.[0]||'PAC'
   if(!lotes.has(cuadra))lotes.set(cuadra,{pos:[],col:[]})
   lote=lotes.get(cuadra)
   anterior=id
  }
  let color=colores.get(k)
  if(!color){
   rgb.setHex(k)
   color=[rgb.r,rgb.g,rgb.b]
   colores.set(k,color)
  }
  lote.pos.push(...a,...b,...c)
  lote.col.push(...color,...color,...color)
 },{incluirMercado:!mercado,incluirCatedral})
 const mallas=[]
 for(const [cuadra,{pos,col}] of lotes){
  const g=new G()
  g.setAttribute('position',new A(new Float32Array(pos),3))
  g.setAttribute('color',new A(new Float32Array(col),3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const m=new Mesh(g,material)
  m.name='Entorno · '+cuadra+' · fachadas estimadas'
  m.userData.alzadoPAC=cuadra
  m.castShadow=m.receiveShadow=true
  mallas.push(m)
 }
 scene.add(...mallas)
 scene.userData.entornoPAC=true
 return true
}
