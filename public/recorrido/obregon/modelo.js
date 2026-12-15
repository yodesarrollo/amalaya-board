import { situarPasaje, panelLibre } from './modulos-pg.js'
import {caras} from '../calle-ligera.js'
import {pasaje} from './pasaje.js?v=3'
import {arte} from './arte.js'
import {comercio} from './comercio.js?v=3'
import {jardin} from './jardin.js?v=3'
import {servicios} from './servicios.js'

const T=globalThis.THREE
async function contexto(){
  const leer=async (nombre,tipo)=>{
    const r=await fetch('../../levantamiento/'+nombre)
    if(!r.ok)throw Error('No se encontró el levantamiento')
    return r[tipo]()
  }
  const [m,b]=await Promise.all([leer('modelo-ligero.json','json'),leer('modelo-ligero-movil.bin','arrayBuffer')])
  const p=[],c=[],limites=[],color=new T.Color()
  for(const f of caras(m,b)){
    const {a,b,d,x,z,radio,rgb,shade}=f
    limites.push(x,z,radio)
    color.setHex(rgb).multiplyScalar(Math.min(1.75,1/shade**1.65))
    for(const v of [a,b,d]){
      p.push(...v)
      const ao=.67+.33*Math.min(1,Math.max(0,v[1])/1.9)
      c.push(color.r*ao,color.g*ao,color.b*ao)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geometry.computeVertexNormals()
  const malla=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  malla.receiveShadow=malla.castShadow=true
  // Mantener el radio de dibujo del piloto aunque se cambie de calle.
  // Sobrescribir únicamente los índices, sin reconstruir las caras ni los materiales.
  const indices=new T.BufferAttribute(new Uint32Array(p.length/3),1)
  geometry.setIndex(indices)
  const dibujarCerca=([x,z])=>{
    let n=0
    for(let i=0;i<limites.length;i+=3){
      if((limites[i]-x)**2+(limites[i+1]-z)**2>(135+limites[i+2])**2)continue
      indices.array[n++]=i
      indices.array[n++]=i+1
      indices.array[n++]=i+2
    }
    geometry.setDrawRange(0,n)
    indices.needsUpdate=true
  }
  return {malla,dibujarCerca}
}
export async function maqueta(canvas,ids){
  const render=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
  const escena=new T.Scene(), camara=new T.PerspectiveCamera(62,1,.065,250)
  const propuesta=new T.Group(),capas={}
  escena.add(propuesta)
  ids.forEach(id=>{
    const grupo=new T.Group()
    grupo.name=id
    capas[id]=grupo
    propuesta.add(grupo)
  })
  const base=contexto()
  pasaje(capas);jardin(capas);arte(capas);comercio(capas);servicios(capas)
  const {malla,dibujarCerca}=await base
  escena.add(malla)
  const ambiente=new T.HemisphereLight(0xfff7e9,0xe2c4ac,1.78)
  const sol=new T.DirectionalLight(0xffe2b4,2.1)
  escena.add(sol,sol.target,ambiente)
  const cielo=new T.Mesh(new T.SphereGeometry(180,32,24),new T.ShaderMaterial({
    uniforms:{alto:{value:new T.Color()},bajo:{value:new T.Color()}},
    vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p; uniform vec3 alto,bajo;
      void main(){vec3 d=normalize(p);float h=smoothstep(-.09,.77,d.y);
        gl_FragColor=vec4(mix(bajo,alto,sqrt(h)),1.);
        #include <colorspace_fragment>
      }`,side:T.BackSide,depthWrite:false
  }))
  escena.add(cielo)
  escena.fog=new T.FogExp2(0xffeed9,.012)
  render.shadowMap.enabled=true
  render.shadowMap.type=T.PCFShadowMap
  render.shadowMap.autoUpdate=false
  sol.castShadow=true
  const mov=matchMedia('(max-width: 720px)').matches
  const tam=Math.min(render.capabilities.maxTextureSize,mov?1024:1536)
  sol.shadow.mapSize.set(tam,tam)
  Object.assign(sol.shadow.camera,{left:-28,right:28,bottom:-18,top:18,near:1,far:100})
  sol.shadow.camera.updateProjectionMatrix()
  sol.shadow.bias=-.00014
  sol.shadow.normalBias=.028
  let anterior='',ultima='',tramo
  return (p,v,activos,noche,moviendo=false,forzar=false)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const pixel=Math.min(devicePixelRatio,2,Math.sqrt((moviendo ? 360000 : 1900000)/(w*h)))
    if(canvas.width!==Math.floor(w*pixel)||canvas.height!==Math.floor(h*pixel))render.setDrawingBufferSize(w,h,pixel)
    const [x,y,z]=p.xyz
    // Sólo una instancia del proyecto en memoria, con un marco por tramo.
    if(tramo!==p.tramo){
      tramo=p.tramo
      dibujarCerca(tramo.centro)
      situarPasaje(propuesta,tramo)
      for (const o of capas.solar.children) {
        if (o.userData.fotovoltaico) o.visible=panelLibre(tramo,o.position.x,o.position.z)
      }
      ultima=anterior=''
    }
    const estado=p.id+'|'+noche+'|'+[...activos].join(',')
    const toma=[estado,v.yaw,v.pitch,v.apertura,w,h,pixel].join('|')
    if(!forzar&&toma===ultima)return
    ultima=toma
    if(estado!==anterior){
      anterior=estado
      ids.forEach(id=>{
        const capa=capas[id]
        capa.visible=activos.has(id)
        // Bajar las bases al asfalto o la acera al retirar la plataforma.
        capa.position.y=activos.has('piso')||id==='piso'?0:
          ['terrazas','venta','marcas','murales'].includes(id)?-.065:-.11
      })
      capas.luces.getObjectByName('reflejos').visible=noche
      sol.target.position.set(x,0,z)
      sol.position.set(x-20,38,z-12)
      sol.intensity=noche ? .38 : 2.18
      sol.color.setHex(noche?0xff9875:0xffe7c6)
      ambiente.intensity=noche ? .91 : 1.83
      ambiente.color.setHex(noche?0x9cb1ec:0xfffbf7)
      ambiente.groundColor.setHex(noche?0xe99359:0xdac5ad)
      const u=cielo.material.uniforms
      u.alto.value.setHex(noche?0x18284b:0x549ed9)
      u.bajo.value.setHex(noche?0xeaa079:0xfff0d6)
      escena.fog.color.copy(u.bajo.value)
      render.shadowMap.needsUpdate=true
    }
    cielo.position.set(x,0,z)
    camara.position.set(x,y,z)
    camara.rotation.set(v.pitch,-v.yaw,0,'YXZ')
    camara.aspect=w/h
    camara.fov=Camara360.proyeccion(w,h,v.apertura).vertical
    camara.updateProjectionMatrix()
    render.render(escena,camara)
  }
}
