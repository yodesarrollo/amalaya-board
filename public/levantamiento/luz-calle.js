import {montarAlzados} from './entorno-webgl.js'
import {completarWebGL} from './lote253.js'
import {entorno,escucharEntorno} from './urbano-estado.js'
import {cierreWebGL} from './lote100.js'
import {loteWebGL} from './lote50.js'
import {montarArquitectura} from './arquitectura-pac.js'
import {cerrarBanquetasWebGL,ejeAndador,ejeLosa,losa,largo,ancho,tapaP14} from './suelo-pac.js'
import {montarEntorno} from './urbano.js'
import {prepararPasajesCalle} from './pasajes-calle.js'

// Visualización orientativa. La fecha y dirección solar no son un estudio de asoleamiento.
export function iluminarCalle(scene, R, query) {
  if (!scene.isScene || !query || query.get('embed') !== '1' || query.get('clean') !== '1' ||
      query.has('cuadra') || query.get('luz') === 'base') return
  const sun = scene.children.find(o => o.isDirectionalLight && o.castShadow)
  const skyLight = scene.children.find(o => o.isHemisphereLight)
  if (!sun || !skyLight) return

  const previa=query.get('luz')==='previa'
  const conEntorno=!previa&&escucharEntorno(query,()=>prepararPasajesCalle(scene,R))
  let lotes,visible=false
  const previous = scene.onBeforeRender
  let ready = false, x = Infinity, z = Infinity
  scene.onBeforeRender = function(renderer, world, camera, ...rest) {
    previous.call(this, renderer, world, camera, ...rest)
    if (!ready) {
      ready = true
      // The walker already has a contact shadow. It must not leave a silhouette
      // behind in a shadow map which only updates every few metres.
      const moving = new Set()
      for (const actor of scene.children.filter(o => o.userData?.gait)) {
        actor.traverse(o => { o.castShadow = false; moving.add(o) })
      }
      if(!previa){
        montarArquitectura(scene,R)
        cerrarBanquetasWebGL(scene,R)
        if(query.get('luz')!=='v186'){
          loteWebGL(scene,R)
          if(query.get('luz')!=='v188'){
            cierreWebGL(scene,R)
            if(query.get('luz')!=='v189'){
              completarWebGL(scene,R)
              if(query.get('luz')!=='v191')montarAlzados(scene)
            }
          }
        }
      }
      const surfaces = new Map()
      scene.traverse(o => {
        // La ortofoto del visor se incorpora en image.onload, incluso después
        // del primer fotograma. Escuchar sólo al grupo que la carga.
        if(!previa&&o.userData.groundReference){
          if(o.isMesh)sueloReferencia(o)
          else if(!o.userData.groundReference.loaded){
            const alAgregar=({child})=>{
              if(!child.userData.groundReference)return
              o.removeEventListener('childadded',alAgregar)
              sueloReferencia(child)
            }
            o.addEventListener('childadded',alAgregar)
          }
        }
        if (!o.isMesh || moving.has(o) || !o.receiveShadow) return
        for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!mat.isMeshStandardMaterial || mat.transparent || Object.hasOwn(mat,'onBeforeCompile')) continue
          const mineral = ['asphalt','concrete','stone','heritage-plaster'].includes(mat.userData.surface)
          const matte = !mat.map && mat.roughness >= .7 && mat.metalness < .12
          // Some untextured stone exports use the metallic default of 1.
          // Without reflections those facades render almost black.
          const stone = !mat.map && !mat.metalnessMap && !mat.envMap && !scene.environment &&
            mat.userData.surface === 'architectural-stone' && mat.metalness === 1
          if (mineral || matte || stone) {
            const fit=o.userData.visualFit
            const acera=fit?.kind==='sidewalk'
            const adoquin=!previa&&fit?.kind==='path'&&['C08-peatonal','pasos'].includes(fit.id)
            const axis=adoquin?(fit.id==='C08-peatonal'?ejeAndador:ejeLosa):
              acera?(previa||!fit.id?pavingAxis(o):ejeLosa):[0,0]
            // El material de la calzada hereda la plantilla de fachada. Su
            // identidad procede del levantamiento y no del nombre del material.
            const vial = o.userData.visualFit?.kind === 'road'
            const registro=!previa&&acera&&fit.id==='C22'
            const franja=!previa&&acera&&fit.id==='C24'
            const acabado=registro?-.25:franja?-.375:adoquin?-2:vial?(previa?-1:-.75):stone?1:0
            surfaces.set(mat,[...axis,acabado])
          }
        }
      })
      for (const [surface, finish] of surfaces) {
        surface.onBeforeCompile = shader => enliven(shader, finish)
        surface.customProgramCacheKey = streetProgram
        surface.needsUpdate = true
      }
      skyLight.color.set('#d5e9ff')
      skyLight.groundColor.set('#e6c8ab')
      skyLight.intensity = 1.6
      sun.intensity = 2.85
      sun.color.set('#fff1d6')
      if (scene.fog?.isFog) {
        scene.fog.color.set('#e3dfd6')
        scene.fog.near = 16
        scene.fog.far = 230
      }
      sky(scene, R)
      const coarse = matchMedia('(pointer: coarse)').matches
      const pixels = coarse ? 512 : 1024
      sun.shadow.mapSize.set(pixels,pixels)
      Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:5,far:210})
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.bias = -.00032
      sun.shadow.normalBias = .09
      sun.shadow.radius = 1.05
      // PCFShadowMap, computed only for a small area around the walker.
      renderer.shadowMap.type = 1
      renderer.shadowMap.enabled = query.get('luz') !== 'ligera' &&
        !(globalThis.navigator?.deviceMemory <= 2 || globalThis.navigator?.connection?.saveData)
      renderer.shadowMap.autoUpdate = false
    }
    if(conEntorno&&visible!==entorno.visible){
      visible=entorno.visible
      // El comparador PAC permite activar sólo mobiliario y vegetación.
      // En Caminar, la capa completa se montó al recibir la versión.
      if(visible&&query.has('paisaje'))lotes??=montarEntorno(scene,R)
      for(const m of lotes||[])m.visible=visible
      renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled
    }
    const p = camera.position
    if (Math.hypot(p.x-x,p.z-z) > 12) {
      x = p.x
      z = p.z
      sun.position.set(x-73,68,z+55)
      sun.target.position.set(x,0,z)
      sun.updateMatrixWorld()
      sun.target.updateMatrixWorld()
      renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled
    }
  }
}

function sky(scene,R) {
  const ground = scene.children.find(o => o.geometry?.type === 'PlaneGeometry' && o.material?.isMeshStandardMaterial)
  if (!ground) return
  const material = new ground.material.constructor({depthWrite:false,depthTest:false,fog:false})
  material.onBeforeCompile = shader => {
    shader.vertexShader = `
      varying vec3 ray;
      void main(){
        vec2 screen = uv * 2.0 - 1.0;
        vec3 dir = vec3((screen + projectionMatrix[2].xy) / vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.0);
        ray = dir * mat3(viewMatrix);
        gl_Position = vec4(screen,1.0,1.0);
      }`
    shader.fragmentShader = `
      varying vec3 ray;
      void main(){
        vec3 d = normalize(ray);
        float t = 1.0-exp(-3.1*max(0.0,d.y));
        vec3 c = mix(vec3(.89,.875,.84),vec3(.245,.54,.795),t);
        float glow = pow(max(0.,dot(d,normalize(vec3(-73.,68.,55.)))),9.);
        gl_FragColor = vec4(c + vec3(.27,.23,.16)*glow,1.);
      }`
  }
  const dome = new R.Mesh(ground.geometry, material)
  dome.name = 'Cielo procedural · luz de calle'
  dome.renderOrder = -100000
  dome.frustumCulled = false
  scene.add(dome)
}

// Several pavement meshes lack UV coordinates. Reuse one shader for all mineral
// surfaces; the fine grain fades before it can shimmer at oblique angles.
function pavingAxis(mesh) {
  // Orient the finish of each sidewalk to its longest edge, using metres.
  const {index, attributes:{position:p}} = mesh.geometry, m = mesh.matrixWorld.elements
  const count = index?.count ?? p.count
  let axis = [0,0], longest = 0
  for (let k = 0; k < count; k++) {
    const next = k % 3 === 2 ? k-2 : k+1
    const i = index ? index.getX(k) : k, j = index ? index.getX(next) : next
    const x = p.getX(j)-p.getX(i), z = p.getZ(j)-p.getZ(i)
    const dx = x*m[0]+z*m[8], dz = x*m[2]+z*m[10]
    const length = Math.hypot(dx,dz)
    if (length > longest) {
      longest = length
      axis = [dx/length,dz/length]
    }
  }
  return axis
}
// El plano original contiene una ortofoto emisiva sin sombras. En los
// intersticios del modelo reducir su peso a pie de calle y recuperar la
// iluminación del suelo. Conservar el mapa, su atribución y la vista lejana.
function sueloReferencia(o){
  const mat=o.material
  if(mat?.userData.surface!=='georeferenced-ground'||!mat.emissiveMap)return
  o.receiveShadow=true
  mat.onBeforeCompile=shader=>enliven(shader,[0,0,-3])
  mat.customProgramCacheKey=streetProgram
  mat.needsUpdate=true
}

function streetProgram() { return 'amalaya-mineral-v4' }
function enliven(shader, finish) {
  shader.uniforms.streetFinish = { value:finish }
  const varying = 'varying vec3 streetPos;\n'
  shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    streetPos = (modelMatrix * vec4(transformed,1.0)).xyz;
    #ifdef USE_INSTANCING
      streetPos = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
    #endif
  `)
  shader.fragmentShader = varying + `
    uniform vec3 streetFinish;
    float streetHash(vec2 p) {
      vec3 h = fract(p.xyx * vec3(.1031,.1030,.0973));
      h += dot(h,h.yzx + 33.33);
      return fract((h.x + h.y) * h.z) - .5;
    }
    float aggregate(vec2 p) {
      vec2 i=floor(p), a=fract(p);
      a=a*a*(3.-2.*a);
      return mix(mix(streetHash(i), streetHash(i+vec2(1,0)),a.x),
                 mix(streetHash(i+vec2(0,1)),streetHash(i+vec2(1,1)),a.x),a.y);
    }
    // Reparaciones de presentación. Se comparte la distribución en metros
    // con la vista móvil, sin crear paños nuevos ni modificar las cotas.
    float repaved(vec2 local, float grit, float patches, float span) {
      vec2 cell = floor(local / 5.);
      float seed = mod(147.*cell.x + 53.*cell.y + 89.*cell.x*cell.y,256.)/256.;
      if (seed < .62) return 0.;
      vec2 offset = fract(seed * vec2(23.,41.));
      vec2 center = (cell + .27 + .46*offset)*5.;
      vec2 distanceToEdge = abs(local-center)-vec2(.34+.61*offset.y,.29+.68*offset.x);
      float edge = max(distanceToEdge.x,distanceToEdge.y)+.076*grit+.12*patches;
      float aa = .016+span*.6;
      float cut = 1.-smoothstep(-aa,aa,edge);
      float seam = (1.-smoothstep(.005,.016+aa,abs(edge)))*min(1.,.035/aa);
      return (.12+.12*offset.x)*cut+.12*seam;
    }
  ` + shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 face = normalize(cross(dFdx(streetPos),dFdy(streetPos)));
    float wall = 1.0-abs(face.y);
    vec2 facade = abs(face.x) > abs(face.z) ? streetPos.zy : streetPos.xy;
    vec2 road = wall > .5 ? facade : streetPos.xz;
    float span = length(fwidth(streetPos));
    float patches = aggregate(road * mix(vec2(.8),vec2(2.4,.57),wall));
    float grit = aggregate(road*8.);
    float grade = .94 + mix(.22,.13,wall)*patches + .135*grit*(1.-smoothstep(.06,.18,span));
    float visible = 1.-smoothstep(.009,.049,span);
    float grain = streetHash(floor(road*105.));
    grade += mix(.30,.14,wall)*grain*visible;
    if (streetFinish.z < -.5 && streetFinish.z > -1.5) {
      vec2 local = mat2(1.,.106,-.106,1.)*road;
      float nearRoad = 1.-smoothstep(.13,.62,span);
      float wear = aggregate(local*vec2(.31,.48));
      float stoneDust = aggregate(local*36.)*(1.-smoothstep(.015,.068,span));
      float repair = repaved(local,grit,patches,span);
      grade *= 1. + nearRoad*(.19*wear+.23*stoneDust-repair);
      diffuseColor.rgb *= vec3(1.04,1.,.959);
    }
    // Adoquín oscuro en la franja central de R-001 P04–P06.
    if(streetFinish.z==-.75 && road.x> -32. && road.x<41.){
      vec2 metros=vec2(road.x-.08*road.y,road.y+.08*road.x-19.16);
      float mixPave=smoothstep(-32.,-27.,road.x)*(1.-smoothstep(35.,41.,road.x))*
                    (1.-smoothstep(1.55,1.68,abs(metros.y)));
      vec2 uvP=metros*5.;
      vec2 fw=max(fwidth(uvP),vec2(.0001));
      vec2 borde=.5-abs(fract(uvP)-.5);
      vec2 marcas=(1.-smoothstep(vec2(.006),.03+fw,borde))*min(vec2(1.),.06/fw);
      float seed=mod(dot(floor(uvP),vec2(83.,149.)),256.)/255.-.5;
      float tono=1.08+(.28*seed-.54*max(marcas.x,marcas.y))*(1.-smoothstep(.04,.22,span));
      grade=mix(grade,tono+.13*grit,mixPave);
    }
    float tierra=0.;
    if(streetFinish.z==-.375 || streetFinish.z < -2.5){
      float v=road.y+.045*road.x;
      tierra=smoothstep(116.,119.,road.x)*(1.-smoothstep(150.,154.,road.x))*
             smoothstep(-47.,-45.,v)*(1.-smoothstep(-40.3,-39.8,v));
    }
    float base = max(0.,streetPos.y-.09);
    float contact = 1.-.44*exp(-base*2.6)-.19*exp(-base*14.);
    grade *= mix(1.,contact,wall);
    vec2 pavingAxis = streetFinish.xy;
    if (dot(pavingAxis,pavingAxis) > .5) {
      if(streetFinish.z < -1.5){
        vec2 tile=mat2(pavingAxis.x,-pavingAxis.y,pavingAxis.y,pavingAxis.x)*road/vec2(${largo},${ancho});
        // Calcular la huella antes del desfase de las hiladas.
        vec2 width=max(fwidth(tile),vec2(.0001));
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 edge=.5-abs(fract(tile)-.5);
        vec2 joint=(1.-smoothstep(vec2(.005,.01),vec2(.015,.03)+width,edge))*min(vec2(1.),vec2(.03,.06)/width);
        float seed=mod(dot(floor(tile),vec2(83.,149.)),256.)/255.-.5;
        grade*=1.+(.265*seed-.39*max(joint.x,joint.y))*(1.-smoothstep(.1,.6,span));
      }else{
        vec2 tile = mat2(pavingAxis.x,-pavingAxis.y,pavingAxis.y,pavingAxis.x)*road/${losa};
        vec2 width = max(fwidth(tile),vec2(.0001));
        vec2 edge = .5-abs(fract(tile)-.5);
        vec2 joint = (1.-smoothstep(vec2(.002),.006+width,edge))*min(vec2(1.),.013/width);
        grade *= 1.+(.086*streetHash(floor(tile))-.39*max(joint.x,joint.y))*(1.-smoothstep(.1,.6,span));
      }
      if(streetFinish.z==-.25){
        vec2 d=road-vec2(${tapaP14.x},${tapaP14.z});
        float r=length(d)/${tapaP14.r};
        float rim=1.-smoothstep(.0,.046+span,abs(r-.91));
        vec2 pattern=abs(fract(16.*vec2(d.x-d.y,d.x+d.y)+.5)-.5);
        float lid=(1.-smoothstep(.0,.16,abs(pattern.x+pattern.y-.25)))*(1.-smoothstep(.02,.07,span));
        vec3 metal=vec3(.124,.14,.15)*(.84+.5*rim+.28*lid*(1.-smoothstep(.80,.84,r)));
        diffuseColor.rgb=mix(diffuseColor.rgb,metal,1.-smoothstep(.98,1.+span,r));
      }
    }
    if(streetFinish.z==-.375){
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.247,.176)*(1.+.45*grit+.24*grain*visible),tierra);
    }
    diffuseColor.rgb *= grade;
  `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(streetFinish.z < -2.5){
      float nearby=1.-smoothstep(18.,63.,distance(cameraPosition,streetPos));
      vec2 plaza=smoothstep(vec2(168.,10.),vec2(170.,11.),streetPos.xz)*
                 (1.-smoothstep(vec2(178.,17.),vec2(180.,19.),streetPos.xz));
      diffuseColor.rgb=mix(vec3(.322,.298,.258),vec3(.48,.445,.372),plaza.x*plaza.y)*grade*nearby;
      vec3 polvo=vec3(.32,.247,.176)*(.94+.45*grit+.24*grain*visible)*nearby;
      diffuseColor.rgb=mix(diffuseColor.rgb,polvo,tierra);
      totalEmissiveRadiance*=1.-.88*nearby;
    }
  `).replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    if (streetFinish.z > .5) metalnessFactor *= 1.-streetFinish.z;
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    #if defined(USE_SHADOWMAP) && !defined(USE_NORMALMAP) && !defined(USE_BUMPMAP) && !defined(USE_MAP)
      // A few millimetres of relief from the same aggregate. No extra maps.
      float relief = .004*grit + .00055*grain;
      vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
      vec3 rx = cross(sy,normal), ry = cross(normal,sx);
      float det = dot(sx,rx);
      vec3 grad = rx*dFdx(relief)+ry*dFdy(relief);
      normal = normalize(max(abs(det),1e-8)*normal-sign(det)*grad*visible);
    #endif
  `)
}
