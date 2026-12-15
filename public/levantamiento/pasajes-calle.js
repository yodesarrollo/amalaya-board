// El visor embebido y el mapa usan distintas instancias de Three. Tomar
// tipos de la propia escena, sin descargar un segundo motor ni otro mundo.
import { montarPropuestaMapa, ocupaPasaje } from './pasajes-pg.js'
import { reservasEntorno } from './calles-mapa-pac.js'
import { montarEntorno } from './urbano.js'
import { SITIOS } from './urbano-sitios.js'
import { obstaculosUrbanos } from './urbano-estado.js'
import { desierto, lamina, medallon } from '../recorrido/obregon/arte.js'

// Cajas en el marco local de la plantilla, transformadas por la matriz
// exacta de cada tramo. Dividir bancos y paneles largos en calles oblicuas
// para evitar barreras invisibles a varios pasos de la pieza.
function proyectar(cajas, malla, piezas) {
  const m = malla.matrix.elements
  const c = Math.abs(m[0]), s = Math.abs(m[2])
  for (const [u,y,v,w,h,d] of piezas) {
    const n = Math.max(1, Math.ceil(w*Math.min(c,s)/.18))
    const dx = (w*c/n + d*Math.abs(m[8]))/2
    const dz = (w*s/n + d*Math.abs(m[10]))/2
    for (let i=0;i<n;i++) {
      const a=u+w*((i+.5)/n-.5)
      const x=m[12]+m[0]*a+m[8]*v, z=m[14]+m[2]*a+m[10]*v
      cajas.push({min:{x:x-dx,y:y-h/2,z:z-dz},max:{x:x+dx,y:y+h/2,z:z+dz}})
    }
  }
}

export function prepararPasajesCalle(scene,R) {
  // La entrada histórica del visor aún conmuta su ensayo de dos pérgolas.
  // Desacoplarlo también del raycaster, que ignora el atributo visible.
  let Grupo=R.Group, grupo, cajas
  function retirarEnsayo() {
    const ensayo=scene.children.find(o=>o.name==='Amalaya · ensayo conceptual de sombra y estancia · no aprobado')
    if (!ensayo) return
    Grupo ??= ensayo.constructor
    scene.remove(ensayo)
  }
  retirarEnsayo()
  return visible => {
    retirarEnsayo()
    if (!visible) {
      if (grupo) scene.remove(grupo)
      return
    }
    if (!grupo) {
      Grupo ??= scene.children.find(o=>o.isGroup).constructor
      grupo=new Grupo()
      grupo.name='Amalaya · proyecto a pie'
      const omitir=reservasEntorno(ocupaPasaje)
      const lotes=montarEntorno(scene,R,omitir)
      grupo.add(...lotes)
      const piezas=[]
      const pasajes=montarPropuestaMapa(grupo,(...pieza)=>piezas.push(pieza))
      galeria(pasajes)
      cajas=obstaculosUrbanos(SITIOS.filter(sitio=>!omitir.has(sitio)))
      for (const malla of pasajes.children) proyectar(cajas,malla,piezas)
    }
    if (!grupo.parent) {
      scene.add(grupo)
      grupo.updateMatrixWorld(true)
    }
    return cajas
  }
}

// Reutilizar los dos murales, las láminas y las huellas del estudio de
// Obregón en un atlas local. Una sola textura y geometría para las 17 calles.
function galeria(pasajes) {
  const base=pasajes.children[0]
  if (typeof document==='undefined' || !globalThis.Path2D || !base.material.map?.isDataTexture) return
  const lado=1024, lienzo=document.createElement('canvas')
  lienzo.width=lienzo.height=lado
  const g=lienzo.getContext('2d')
  if (!g) return
  const xyz=[],uv=[]
  function cartel(x,y,z,w,h,u,v,a,b,cara) {
    // Cara -1 hacia el norte del pasaje, +1 hacia el sur, 0 para el suelo.
    for (const [i,j] of [[0,1],[1,1],[1,0],[1,0],[0,0],[0,1]]) {
      if (cara) xyz.push(x+(i-.5)*w*cara,y+(.5-j)*h,z)
      else xyz.push(x+(i-.5)*w,y,z+(j-.5)*h)
      uv.push((u+1+i*(a-2))/lado,(v+1+j*(b-2))/lado)
    }
  }
  for(let i=0;i<2;i++) {
    const imagen=desierto(i===1)
    g.drawImage(imagen,0,i*384,1024,384)
    g.drawImage(lamina(imagen,i===1),i*156,768,156,256)
    cartel(i?28.5:8.5,1.706,3.65,6.79,2.55,0,i*384,1024,384,-1)
    for(const s of [-1,1]) cartel(i?25:5.6,1.43,-3.3+s*.055,.78,1.265,i*156,768,156,256,s)
  }
  g.drawImage(medallon(),312,768,256,256)
  for(let i=0;i<21;i++) cartel(-24.8+i*3.45,.168,.75,.46,.46,312,768,256,256,0)
  for(const [i,nombre] of ['Amalaya','Coyotas'].entries()) {
    g.fillStyle='#204335'
    g.fillRect(568,768+128*i,456,128)
    g.strokeStyle='#dda969'
    g.lineWidth=4
    g.strokeRect(574,774+128*i,444,116)
    g.fillStyle='#fff1d2'
    g.textAlign='center'
    g.font='bold 89px Georgia, serif'
    g.fillText(nombre,796,856+128*i,409)
    cartel(i?20.2:18.5,i?.68:2.31,i?-4.716:-4.603,i?1.12:1.29,.37,568,768+i*128,456,128,1)
  }
  const bytes=new Uint8Array(g.getImageData(0,0,lado,lado).data.buffer)
  const mapa=new base.material.map.constructor(bytes,lado,lado)
  mapa.colorSpace='srgb'
  mapa.magFilter=1006
  mapa.minFilter=1008
  mapa.generateMipmaps=true
  mapa.anisotropy=4
  mapa.needsUpdate=true
  const geom=new base.geometry.constructor(), Atributo=base.geometry.attributes.position.constructor
  geom.setAttribute('position',new Atributo(new Float32Array(xyz),3))
  geom.setAttribute('uv',new Atributo(new Float32Array(uv),2))
  geom.computeVertexNormals()
  const mat=new base.material.constructor({map:mapa,alphaTest:.5,roughness:.88})
  for(const tramo of pasajes.children) {
    const obras=new base.constructor(geom,mat)
    obras.name='Obras de calle · Amalaya'
    obras.receiveShadow=true
    obras.matrixAutoUpdate=false
    tramo.add(obras)
  }
}
