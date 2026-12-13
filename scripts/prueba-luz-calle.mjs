import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import * as THREE from 'three'
import { iluminarCalle } from '../public/levantamiento/luz-calle.js'

const dir = new URL('../public/levantamiento/',import.meta.url)
const sha = data => createHash('sha256').update(data).digest('hex').slice(0,12)
const luz = await readFile(new URL('luz-calle.js',dir))
const sector = await readFile(new URL('sector-visor.js',dir),'utf8')
assert(sector.includes('luz-calle.js?v='+sha(luz)), 'Regenera la clave de luz-calle y luego la de navegación')

function fixture(extra, touch) {
  globalThis.matchMedia = () => ({ matches: touch })
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#b7d0de',350,1100)
  const sun = new THREE.DirectionalLight()
  sun.castShadow = true
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(100,100), new THREE.MeshStandardMaterial())
  ground.receiveShadow = true
  const actor = new THREE.Group()
  actor.userData.gait = {}
  const body = new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial())
  body.castShadow = true
  actor.add(body)
  scene.add(sun, new THREE.HemisphereLight(), ground, actor)
  const before = scene.onBeforeRender
  const query = new URLSearchParams('embed=1&clean=1'+extra)
  iluminarCalle(scene,THREE,query)
  return {scene, before, sun, ground, body}
}

for (const extra of ['&cuadra=C29','&luz=base']) {
  const { scene,before } = fixture(extra,true)
  assert.equal(scene.onBeforeRender,before)
}

// In the actual walk the asphalt and sidewalks are both concrete without UVs.
// The sidewalk is identified by visualFit, independently of the surface colour.
for (const indexed of [true,false]) {
  const {scene,ground} = fixture('',false)
  const material = (surface, options={}) => {
    const m = new THREE.MeshStandardMaterial(options)
    m.userData.surface = surface
    return m
  }
  const paving = material('concrete'), road = material('concrete')
  const stone = material('architectural-stone',{metalness:1,color:'#9e5950'})
  const mapped = material('architectural-stone',{metalness:1,map:new THREE.Texture()})
  const steel = material('architectural-painted-steel',{metalness:1})
  const glass = material('concrete',{transparent:true})
  const custom = material('stone')
  const original = custom.onBeforeCompile = () => {}
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, 2,0,1, 4,0,0],3))
  if (indexed) geometry.setIndex([0,1,2])
  const sidewalk = new THREE.Mesh(geometry,paving)
  sidewalk.receiveShadow = true
  sidewalk.userData.visualFit = {kind:'sidewalk'}
  sidewalk.rotation.y = Math.PI/2
  sidewalk.updateMatrixWorld()
  ground.material = [road, stone, mapped, steel, glass, custom]
  scene.add(sidewalk)
  scene.onBeforeRender({shadowMap:{}},scene,{position:new THREE.Vector3()})
  function compile(mat) {
    const shader = {...THREE.ShaderLib.standard, uniforms:{}}
    mat.onBeforeCompile(shader)
    assert(shader.vertexShader.includes('instanceMatrix'))
    assert(shader.fragmentShader.includes('metalnessFactor *= 1.-streetFinish.z'))
    assert(shader.fragmentShader.includes('uniform vec3 streetFinish'))
    assert.deepEqual(Object.keys(shader.uniforms),['streetFinish'])
    return shader.uniforms.streetFinish.value
  }
  const [x,z,flag] = compile(paving)
  assert(Math.abs(x) < 1e-6 && Math.abs(z) === 1)
  assert.equal(flag,0)
  assert.deepEqual(compile(road),[0,0,0])
  assert.deepEqual(compile(stone),[0,0,1])
  assert.equal(paving.customProgramCacheKey(),stone.customProgramCacheKey())
  assert.equal(stone.metalness,1)
  assert.equal(stone.color.getHexString(),'9e5950')
  assert.deepEqual(Object.keys(geometry.attributes),['position'])
  for (const m of [mapped,steel,glass]) assert(!Object.hasOwn(m,'onBeforeCompile'))
  assert.equal(custom.onBeforeCompile,original)
}

for (const [extra, touch] of [['',true],['',false],['&luz=ligera',true]]) {
  const {scene,sun,ground,body} = fixture(extra,touch)
  const position = new THREE.Vector3(0,1.74,0)
  const renderer = { shadowMap:{} }
  const draw = () => scene.onBeforeRender(renderer,scene,{ position })
  const original = ground.geometry.attributes.position.array.slice()
  draw()
  assert.equal(scene.children.length,5)
  assert.equal(scene.children.at(-1).geometry,ground.geometry)
  assert.equal(body.castShadow,false)
  assert.equal(sun.shadow.mapSize.x,touch ? 512 : 1024)
  assert.equal(renderer.shadowMap.autoUpdate,false)
  assert.equal(renderer.shadowMap.needsUpdate, !extra)
  renderer.shadowMap.needsUpdate = false
  position.x += 4
  draw()
  assert.equal(renderer.shadowMap.needsUpdate,false)
  position.x += 10
  draw()
  assert.equal(renderer.shadowMap.needsUpdate,!extra)
  assert.equal(scene.children.length,5)
  assert.deepEqual(ground.geometry.attributes.position.array,original)
}
console.log('Luz de calle · caché, aislamiento de revisión, material, sombras, cámara y geometría correctos.')
