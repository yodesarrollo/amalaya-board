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
