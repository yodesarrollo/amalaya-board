import assert from 'node:assert/strict'
import * as THREE from 'three'
import { COLOR_AZOTEA_MAQUETA, ajustarSombrasEscena, homologarAzoteasCrema } from '../src/homologar-maqueta3d.js'

// 1. Tolerancia defensiva con mocks mínimos (como pruebas-levantamiento-mapa.mjs)
assert.equal(ajustarSombrasEscena(null), false)
assert.equal(ajustarSombrasEscena({}), false)
assert.deepEqual(homologarAzoteasCrema(null), { pureRoofs: 0, extrudeCaps: 0, mixedMeshes: 0 })
assert.deepEqual(homologarAzoteasCrema({}), { pureRoofs: 0, extrudeCaps: 0, mixedMeshes: 0 })

const esperado = new THREE.Color(COLOR_AZOTEA_MAQUETA)
const cercano = (a, b, tol = 0.01) => Math.abs(a - b) <= tol

// 2. Luces direccionales y materiales side=2
const light = new THREE.DirectionalLight('#fff8e1', 3)
light.shadow.camera.left = -185
light.shadow.camera.right = 185
light.shadow.camera.top = 140
light.shadow.camera.bottom = -140

const escena = new THREE.Scene()
const world = new THREE.Group()
escena.add(light, world)

const matDoble = new THREE.MeshStandardMaterial({ color: '#403929', side: THREE.DoubleSide })
const mallaPura = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 10), matDoble)
mallaPura.name = 'Paramento · cubierta prueba'
world.add(mallaPura)

// 3. ExtrudeGeometry [tapa, muros]
const matTapa = new THREE.MeshStandardMaterial({ color: '#8d6a59', side: THREE.FrontSide })
const matMuro = new THREE.MeshStandardMaterial({ color: '#b94441', side: THREE.DoubleSide })
const shape = new THREE.Shape([
  new THREE.Vector2(0, 0),
  new THREE.Vector2(8, 0),
  new THREE.Vector2(8, 8),
  new THREE.Vector2(0, 8),
])
const extrude = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false })
extrude.rotateX(-Math.PI / 2)
const mallaExtrude = new THREE.Mesh(extrude, [matTapa, matMuro])
mallaExtrude.name = 'Planta física · C01-01'
world.add(mallaExtrude)

// 4. BufferGeometry mixta Uint8Array normalizado (Entorno · C41): techo + muro + piso
const posArr = new Float32Array([
  // Tri 0: azotea horizontal +Y en y=6m
  0, 6, 0,   0, 6, 10,  10, 6, 0,
  // Tri 1: muro vertical ny=0 en x=0
  0, 0, 0,   0, 0, 10,  0, 6, 0,
  // Tri 2: piso horizontal y=0.1m (no debe cambiar)
  0, 0.1, 0, 0, 0.1, 10, 10, 0.1, 0,
])
const normArr = new Float32Array([
  0, 1, 0,  0, 1, 0,  0, 1, 0,
  -1, 0, 0, -1, 0, 0, -1, 0, 0,
  0, 1, 0,  0, 1, 0,  0, 1, 0,
])
const colMuro = new THREE.Color('#313a40')
const colTechoViejo = new THREE.Color('#5c6565')
const colPiso = new THREE.Color('#998877')
const colBytes = new Uint8Array([
  Math.round(colTechoViejo.r * 255), Math.round(colTechoViejo.g * 255), Math.round(colTechoViejo.b * 255),
  Math.round(colTechoViejo.r * 255), Math.round(colTechoViejo.g * 255), Math.round(colTechoViejo.b * 255),
  Math.round(colTechoViejo.r * 255), Math.round(colTechoViejo.g * 255), Math.round(colTechoViejo.b * 255),
  Math.round(colMuro.r * 255), Math.round(colMuro.g * 255), Math.round(colMuro.b * 255),
  Math.round(colMuro.r * 255), Math.round(colMuro.g * 255), Math.round(colMuro.b * 255),
  Math.round(colMuro.r * 255), Math.round(colMuro.g * 255), Math.round(colMuro.b * 255),
  Math.round(colPiso.r * 255), Math.round(colPiso.g * 255), Math.round(colPiso.b * 255),
  Math.round(colPiso.r * 255), Math.round(colPiso.g * 255), Math.round(colPiso.b * 255),
  Math.round(colPiso.r * 255), Math.round(colPiso.g * 255), Math.round(colPiso.b * 255),
])
const geomEntorno = new THREE.BufferGeometry()
geomEntorno.setAttribute('position', new THREE.BufferAttribute(posArr, 3))
geomEntorno.setAttribute('normal', new THREE.BufferAttribute(normArr, 3))
geomEntorno.setAttribute('color', new THREE.BufferAttribute(colBytes, 3, true))
const matEntorno = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide })
const mallaEntorno = new THREE.Mesh(geomEntorno, matEntorno)
mallaEntorno.name = 'Entorno · C41 · fachadas estimadas'
world.add(mallaEntorno)

// 5. BufferGeometry Float32 sin vertexColors previo
const geomFloat = new THREE.BufferGeometry()
geomFloat.setAttribute('position', new THREE.BufferAttribute(posArr.slice(), 3))
geomFloat.setAttribute('normal', new THREE.BufferAttribute(normArr.slice(), 3))
const mallaMixtaFloat = new THREE.Mesh(geomFloat, new THREE.MeshStandardMaterial({ color: '#695d4c', side: THREE.DoubleSide }))
mallaMixtaFloat.name = 'Superficies agrupadas para vista territorial'
world.add(mallaMixtaFloat)

// 6. Mallas excluidas (paneles solares, árboles y sombras)
const matSolar = new THREE.MeshStandardMaterial({ color: '#536464', side: THREE.DoubleSide })
const mallaSolar = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 4), matSolar)
mallaSolar.name = 'C30 · hileras de azotea poniente'
mallaSolar.position.y = 8
world.add(mallaSolar)

const matArbol = new THREE.MeshStandardMaterial({ color: '#567b4d', side: THREE.DoubleSide })
const mallaArbol = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), matArbol)
mallaArbol.name = 'Árbol copa PH-01'
mallaArbol.position.y = 4
world.add(mallaArbol)

const stats = homologarAzoteasCrema(world)
const adjusted = ajustarSombrasEscena(world)

assert.equal(adjusted, true)
assert(light.shadow.camera.right >= 500)
assert(light.shadow.camera.top >= 480)
assert.equal(stats.pureRoofs, 1)
assert.equal(stats.extrudeCaps, 1)
assert.equal(stats.mixedMeshes, 2)

// Verificar materiales
assert(cercano(mallaPura.material.color.r, esperado.r))
assert(cercano(mallaPura.material.color.g, esperado.g))
assert(cercano(mallaPura.material.color.b, esperado.b))
assert.equal(mallaPura.material.shadowSide, THREE.BackSide)

assert(cercano(mallaExtrude.material[0].color.r, esperado.r))
assert.equal(mallaExtrude.material[1].color.getHexString(), 'b94441')
assert.equal(mallaExtrude.material[1].shadowSide, THREE.BackSide)

// Paneles solares y árbol mantienen color intacto, pero paneles reciben shadowSide=BackSide
assert.equal(mallaSolar.material.color.getHexString(), '536464')
assert.equal(mallaSolar.material.shadowSide, THREE.BackSide)
assert.equal(mallaArbol.material.color.getHexString(), '567b4d')

// Verificar Entorno Uint8Array normalizado
const cEnt = mallaEntorno.geometry.attributes.color
assert(cercano(cEnt.getX(0), esperado.r))
assert(cercano(cEnt.getY(0), esperado.g))
assert(cercano(cEnt.getZ(0), esperado.b))
assert(cercano(cEnt.getX(3), colMuro.r)) // muro intacto
assert(cercano(cEnt.getX(6), colPiso.r)) // piso intacto

// Verificar Float32 mixto sin vertexColors previo
assert.equal(mallaMixtaFloat.material.vertexColors, true)
const cFl = mallaMixtaFloat.geometry.attributes.color
const colOrig = new THREE.Color('#695d4c')
assert(cercano(cFl.getX(0), esperado.r))
assert(cercano(cFl.getX(3), colOrig.r))
assert(cercano(cFl.getX(6), colOrig.r))

// Idempotencia en segunda pasada
const stats2 = homologarAzoteasCrema(world)
assert.deepEqual(stats2, { pureRoofs: 0, extrudeCaps: 0, mixedMeshes: 0 })

console.log('Homologación 3D · techos crema/arena, sombras BackSide y frustum amplio verificados OK.')
