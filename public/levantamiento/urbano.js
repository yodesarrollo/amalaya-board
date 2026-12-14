// Una geometría paramétrica para la caminata WebGL y la vista de baja memoria.
// La capa es propuesta. Ninguna posición se utiliza para medir el levantamiento.
import {esFollaje,materialConHojas} from './follaje-webgl.js'
import {SITIOS,TENDIDOS} from './urbano-sitios.js'
import {verde} from './urbano-verde.js'
import {mueble,tendido} from './urbano-muebles.js'
import {piso} from './urbano-piso.js'

export function dibujarEntorno(tri,ligero=false,centro=null,omitir=null) {
  // La vista móvil sólo genera geometría próxima al observador y conserva
  // un margen entre actualizaciones para no cambiar de detalle a cada paso.
  const cerca=(x,z)=>!centro||(x-centro[0])**2+(z-centro[1])**2<=10000
  for(const sitio of SITIOS) {
    if(omitir?.has(sitio))continue
    const [tipo,x,y,z,angulo,semilla]=sitio
    if(!cerca(x,z))continue
    const c=Math.cos(angulo),s=Math.sin(angulo)
    // En la malla móvil el paso vertical de cuantización es 5 cm.
    const base=ligero?Math.round(y/.05)*.05:y
    const coord=([u,h,v])=>[x+c*u-s*v,base+h,z+s*u+c*v]
    const local=(a,b,d,color)=>tri(coord(a),coord(b),coord(d),color)
    if(tipo==='arbol'||tipo==='jardinera')verde(tipo,semilla,local,ligero)
    else mueble(tipo,semilla,local,ligero)
  }
  for(const [i,j] of TENDIDOS){
    const a=SITIOS[i],b=SITIOS[j]
    if(omitir?.has(a)||omitir?.has(b))continue
    if(cerca(a[1],a[3])||cerca(b[1],b[3]))tendido(a,b,tri,ligero)
  }
  piso(centro?(a,b,d,color)=>{if(cerca(a[0],a[2]))tri(a,b,d,color)}:tri,ligero)
}

// Agrupar por sector permite descartar calles fuera del encuadre. El color
// por vértice y el recorte de hojas comparten un material sin descargas.
const lineal=Array.from({length:256},(_,n)=>{
  const u=n/255
  return u<=.04045?u/12.92:((u+.055)/1.055)**2.4
})
export function montarEntorno(scene,R,omitir=null) {
  let Geometry=R.BufferGeometry,Attribute=R.Float32BufferAttribute,Material=R.MeshStandardMaterial
  scene.traverse(o=>{
    if(!o.isMesh)return
    if(!Geometry&&o.geometry?.type==='BufferGeometry')Geometry=o.geometry.constructor
    const p=o.geometry?.attributes?.position
    if(!Attribute&&p?.array instanceof Float32Array&&p.isBufferAttribute)Attribute=p.constructor
    if(!Material&&o.material?.isMeshStandardMaterial)Material=o.material.constructor
  })
  if(!Geometry||!Attribute||!Material)return []
  const celdas=new Map()
  dibujarEntorno((a,b,c,rgb)=>{
    const k=Math.floor(a[0]/64)+','+Math.floor(a[2]/64)
    let cell=celdas.get(k)
    if(!cell){cell={xyz:[],col:[],hojas:[]};celdas.set(k,cell)}
    if(esFollaje(rgb))cell.hojas.push(cell.xyz.length/3)
    cell.xyz.push(...a,...b,...c)
    const r=lineal[(rgb>>16)&255],v=lineal[(rgb>>8)&255],az=lineal[rgb&255]
    cell.col.push(r,v,az,r,v,az,r,v,az)
  },false,null,omitir)
  const mate=new Material({color:0xffffff,vertexColors:true,side:2,roughness:.88,metalness:0})
  const aplicar=materialConHojas(scene,mate,R.DataTexture)
  const lotes=[]
  for(const [k,{xyz,col,hojas}] of celdas) {
    const g=new Geometry()
    g.setAttribute('position',new Attribute(new Float32Array(xyz),3))
    g.setAttribute('color',new Attribute(new Float32Array(col),3))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh=new R.Mesh(g,aplicar(g,hojas,true))
    mesh.name='Entorno propuesto · '+k
    mesh.castShadow=mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    mesh.userData.propuestaUrbana=true
    scene.add(mesh)
    lotes.push(mesh)
  }
  return lotes
}
