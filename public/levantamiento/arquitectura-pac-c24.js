// El constructor de C24/64 agrupa cada paño por separado. compact ya
// incorpora su transformación mundial, que se aplicaba otra vez al dibujar.
// La corrección sólo se activa en el modo mejorado y conserva el cuerpo nativo.
import {vertices,superficie} from './arquitectura-pac-c24-datos.js'

export function reponerC24(omit,add){
 // Los 364 triángulos desplazados de d0717097b621 pertenecen a los dos paños,
 // no a la planta, al patio ni a la cubierta del edificio.
 omit.fill(1,65489,65853)
 for(const [a,b,c,rgb] of superficie)add(vertices[a],vertices[b],vertices[c],rgb,'A3-08')
}

export function corregirC24(scene){
 const owner=scene.getObjectByName?.('C24 · A3-08 · frentes')
 if(!owner||owner.userData.buildingId!=='A3-08'||owner.children.length!==2)return false
 const [front,side]=owner.children
 if(!front.name.endsWith('Chihuahua')||!side.name.endsWith('Abasolo estimada')||
   Math.abs(front.position.x-150.28592)>.001||Math.abs(side.position.x-177.05865)>.001)return false
 owner.updateMatrixWorld(true)
 const inverse=[front,side].map(group=>group.matrixWorld.clone().invert())
 const Vec=front.position.constructor,v=new Vec()
 // La optimización territorial traslada cuatro lotes a mallas compartidas.
 // Recuperar sólo las caras de los paños, nunca mover el lote completo.
 const plan=[],counts=[0,0,0,0]
 scene.traverse(mesh=>{
  if(!mesh.isMesh||mesh.name!=='Superficies agrupadas para vista territorial'||mesh.geometry.index)return
  const mat=mesh.material?.color?.getHex()
  if(![0x131c22,0xbdc1bb,0xe3e3dc].includes(mat))return
  const {position:p,normal:n}=mesh.geometry.attributes
  const picks=[]
  for(let i=0;i<p.count;i+=3){
   const x=p.getX(i),z=p.getZ(i)
   const k=x>293&&x<322&&z< -114&&z> -122?0:x>57&&x<100&&z< -180&&z> -219?1:-1
   if(k===-1||k===1&&mat!==0xe3e3dc)continue
   let matches=true
   for(let j=i;j<i+3;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(inverse[k])
    if(v.x<=147||v.x>=178||v.z<=-89||v.z>=-49||v.y<=0||v.y>=4)matches=false
   }
   if(!matches)continue
   counts[k?3:mat===0x131c22?0:mat===0xbdc1bb?1:2]++
   picks.push([i,k])
  }
  if(picks.length)plan.push({mesh,p,n,picks})
 })
 // La versión sin optimizar mantiene las cuatro mallas dentro de sus paños.
 const direct=[front,front,front,side].map((group,k)=>group.children
  .filter(m=>m.material?.color?.getHex()===[0x131c22,0xbdc1bb,0xe3e3dc,0xe3e3dc][k])
  .reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0))
 if(counts.some((n,k)=>n+direct[k]!==[528,192,108,12][k]))return false
 for(const {mesh,p,n,picks} of plan){
  for(const [i,k] of picks)for(let j=i;j<i+3;j++){
   v.fromBufferAttribute(p,j).applyMatrix4(inverse[k])
   p.setXYZ(j,v.x,v.y,v.z)
   v.fromBufferAttribute(n,j).transformDirection(inverse[k])
   n.setXYZ(j,v.x,v.y,v.z)
  }
  p.needsUpdate=n.needsUpdate=true
  mesh.geometry.computeBoundingBox()
  mesh.geometry.computeBoundingSphere()
 }
 for(const group of [front,side]){
  group.position.set(0,0,0)
  group.quaternion.identity()
  group.updateMatrixWorld(true)
 }
 return true
}
