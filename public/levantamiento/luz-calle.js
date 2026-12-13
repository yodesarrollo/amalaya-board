// Visualización orientativa. La fecha y dirección solar no son un estudio de asoleamiento.
export function iluminarCalle(scene, R, query) {
  if (!scene.isScene || !query || query.get('embed') !== '1' || query.get('clean') !== '1' ||
      query.has('cuadra') || query.get('luz') === 'base') return
  const sun = scene.children.find(o => o.isDirectionalLight && o.castShadow)
  const skyLight = scene.children.find(o => o.isHemisphereLight)
  if (!sun || !skyLight) return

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
      const surfaces = new Set()
      scene.traverse(o => {
        if (!o.isMesh || moving.has(o) || !o.receiveShadow) return
        for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
          if (!mat.isMeshStandardMaterial || mat.transparent || Object.hasOwn(mat,'onBeforeCompile')) continue
          const mineral = ['asphalt','concrete','stone','heritage-plaster'].includes(mat.userData.surface)
          const matte = !mat.map && mat.roughness >= .7 && mat.metalness < .12
          if (mineral || matte) surfaces.add(mat)
        }
      })
      for (const surface of surfaces) {
        surface.onBeforeCompile = enliven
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
function streetProgram() { return 'amalaya-mineral-v1' }
function enliven(shader) {
  const varying = 'varying vec3 streetPos;\n'
  shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    streetPos = (modelMatrix * vec4(transformed,1.0)).xyz;
    #ifdef USE_INSTANCING
      streetPos = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
    #endif
  `)
  shader.fragmentShader = varying + `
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
  ` + shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 face = normalize(cross(dFdx(streetPos),dFdy(streetPos)));
    float wall = 1.0-abs(face.y);
    vec2 facade = abs(face.x) > abs(face.z) ? streetPos.zy : streetPos.xy;
    vec2 road = wall > .5 ? facade : streetPos.xz;
    float grade = .95 + (.165*aggregate(road*1.2) + .10*aggregate(road*6.))*(1.-.42*wall);
    float contact = mix(.61,1.,smoothstep(.09,.85,streetPos.y));
    float visible = 1.0 - smoothstep(.012,.045,length(fwidth(streetPos)));
    float grain = streetHash(floor(road*83.));
    diffuseColor.rgb *= (grade + .19*visible*grain) * mix(1.0,contact,wall);
  `)
}
