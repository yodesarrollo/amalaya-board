import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  CUADRA_IDS,
  normalizarIdCuadra,
  urlIdentificar3D,
  urlVisorCuadra,
  urlVisorEdificio,
  urlCaminarCuadra,
  resolverVinculo3DEspacio,
} from '../src/ficha-cuadra.js'

const [cuadrasRaw, asignacionesRaw, identificadoresRaw, demoRaw, fichaCuadraSrc, fichaEspacioSrc] = await Promise.all([
  readFile('public/levantamiento/cuadras.json', 'utf8'),
  readFile('public/levantamiento/cuadras/asignaciones.json', 'utf8'),
  readFile('public/levantamiento/identificadores-provisionales.json', 'utf8'),
  readFile('public/data.json', 'utf8'),
  readFile('src/ficha-cuadra.js', 'utf8'),
  readFile('src/componentes/FichaEspacio.jsx', 'utf8'),
])

const cuadras = JSON.parse(cuadrasRaw)
const asignaciones = JSON.parse(asignacionesRaw)
const identificadores = JSON.parse(identificadoresRaw)
const demo = JSON.parse(demoRaw)

// 1. Integridad de cuadras.json (33/33 cuadras C01..C33)
assert.equal(cuadras.totalPhysicalBlocks, 33)
assert.equal(cuadras.blocks.length, 33)
const idsCuadras = cuadras.blocks.map((b) => b.id)
assert.equal(new Set(idsCuadras).size, 33, 'Sin cuadras duplicadas')
assert.deepEqual([...idsCuadras].sort(), [...CUADRA_IDS], 'Exactamente C01..C33')
assert.equal(new Set(cuadras.blocks.map((b) => b.cvegeo)).size, 33, '33 CVEGEO únicos')
assert(cuadras.blocks.every((b) => b.membershipComplete === true), 'Todas las cuadras con membresía completa')

// 2. Integridad de asignaciones.json (139 edificios únicos sin duplicados ni huérfanos)
assert.equal(asignaciones.assignments.length, 139)
const idsAsignados = asignaciones.assignments.map((a) => a.buildingId)
assert.equal(new Set(idsAsignados).size, 139, '139 edificios únicos sin duplicados')

const idsDesdeCuadras = cuadras.blocks.flatMap((b) => b.buildingIds)
assert.equal(idsDesdeCuadras.length, 139)
assert.equal(new Set(idsDesdeCuadras).size, 139, '139 buildingIds únicos en cuadras.json')
assert.deepEqual(new Set(idsAsignados), new Set(idsDesdeCuadras), 'asignaciones.json y cuadras.json coinciden 139/139')

const cvegeoACuadra = new Map(cuadras.blocks.map((b) => [b.cvegeo, b]))
for (const a of asignaciones.assignments) {
  const bloque = cvegeoACuadra.get(a.cvegeo)
  assert.ok(bloque, `Sin huérfanos fuera de las 33 cuadras: ${a.buildingId} (${a.cvegeo})`)
  assert.ok(bloque.buildingIds.includes(a.buildingId), `${a.buildingId} pertenece a ${bloque.id}`)
}
assert.equal(Object.keys(identificadores.numbers).length, 141, '139 edificios + 2 frentes de EB-SW')

// 3. Aislamiento puro de src/ficha-cuadra.js (sin imports ni referencias a datos.jsx, config.js o React)
assert.doesNotMatch(fichaCuadraSrc, /^\s*import\b/m, 'src/ficha-cuadra.js no debe tener imports externos')
assert.doesNotMatch(fichaCuadraSrc, /datos\.jsx|config\.js|from\s+['"]react['"]/i, 'src/ficha-cuadra.js no debe importar datos.jsx, config.js ni React')

// 4. Normalización de identificadores de cuadra
assert.equal(normalizarIdCuadra('c10'), 'C10')
assert.equal(normalizarIdCuadra('C10'), 'C10')
assert.equal(normalizarIdCuadra('Cuadra C10'), 'C10')
assert.equal(normalizarIdCuadra('cuadra 10'), 'C10')
assert.equal(normalizarIdCuadra(10), 'C10')
assert.equal(normalizarIdCuadra('1'), 'C01')
assert.equal(normalizarIdCuadra(1), 'C01')
assert.equal(normalizarIdCuadra(33), 'C33')
assert.equal(normalizarIdCuadra('c33'), 'C33')

for (const invalido of [0, '0', 'C00', 34, 'C34', -1, 10.5, null, undefined, '', '   ', 'C1-01', 'C-10', 'E-010', 'E-001', 'Foro 10']) {
  assert.equal(normalizarIdCuadra(invalido), null, `Valor inválido no debe normalizar: ${String(invalido)}`)
}

// 5. Constructores de URL
assert.equal(urlIdentificar3D(), '/amalaya-board/modelo-completo.html?identificar=1')
assert.equal(urlVisorCuadra('C10'), '/amalaya-board/modelo-completo.html?cuadra=C10')
assert.equal(urlVisorCuadra('c25', { identificar: 1 }), '/amalaya-board/modelo-completo.html?cuadra=C25&identificar=1')
assert.equal(
  urlVisorCuadra('C32', { base: '/sub', edificio: 'A1-02', identificar: true }),
  '/sub/modelo-completo.html?cuadra=C32&edificio=A1-02&identificar=1'
)
assert.equal(urlVisorCuadra(null, { identificar: 1 }), '/amalaya-board/modelo-completo.html?identificar=1')
assert.equal(urlVisorCuadra('C99'), null)

assert.equal(urlVisorEdificio('D1-08'), '/amalaya-board/modelo-completo.html?edificio=D1-08')
assert.equal(urlVisorEdificio('SER-HSBC', 'C25'), '/amalaya-board/modelo-completo.html?edificio=SER-HSBC&cuadra=C25')
assert.equal(urlVisorEdificio('A1-02', 32, '/sub/'), '/sub/modelo-completo.html?edificio=A1-02&cuadra=C32')
assert.equal(urlVisorEdificio(''), null)

assert.equal(urlCaminarCuadra('C10'), '/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1')
assert.equal(urlCaminarCuadra('c25'), '/amalaya-board/levantamiento/visor/?cuadra=C25&movement=walk&clean=1')
assert.equal(urlCaminarCuadra(32, '/sub'), '/sub/levantamiento/visor/?cuadra=C32&movement=walk&clean=1')
assert.equal(urlCaminarCuadra('C00'), null)

// 6. Casos piloto C10, C25 y C32
const catalogo = { cuadras, asignaciones }

const pilotoC10 = resolverVinculo3DEspacio({ id: 'E-101', nombre: 'Predio Mina', cuadra_id: 'c10' }, catalogo)
assert.deepEqual(pilotoC10, {
  cuadraId: 'C10',
  edificioId: null,
  modo: 'cuadra',
  urlModelo: '/amalaya-board/modelo-completo.html?cuadra=C10',
  urlIdentificar: '/amalaya-board/modelo-completo.html?cuadra=C10&identificar=1',
  urlCaminar: '/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1',
})

const pilotoC10Edificio = resolverVinculo3DEspacio({ id: 'E-102', edificio_id: 'd1-08' }, catalogo)
assert.deepEqual(pilotoC10Edificio, {
  cuadraId: 'C10',
  edificioId: 'D1-08',
  modo: 'edificio',
  urlModelo: '/amalaya-board/modelo-completo.html?edificio=D1-08&cuadra=C10',
  urlIdentificar: '/amalaya-board/modelo-completo.html?edificio=D1-08&cuadra=C10&identificar=1',
  urlCaminar: '/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1',
})

const pilotoC25 = resolverVinculo3DEspacio({ id: 'E-201', nombre: 'Esquina HSBC', inmueble_id: 'SER-HSBC' }, catalogo)
assert.equal(pilotoC25.cuadraId, 'C25')
assert.equal(pilotoC25.edificioId, 'SER-HSBC')
assert.equal(pilotoC25.modo, 'edificio')
assert.equal(pilotoC25.urlModelo, '/amalaya-board/modelo-completo.html?edificio=SER-HSBC&cuadra=C25')
assert.equal(pilotoC25.urlCaminar, '/amalaya-board/levantamiento/visor/?cuadra=C25&movement=walk&clean=1')

const pilotoC25Cuadra = resolverVinculo3DEspacio({ id: 'E-202', cuadra: 'Cuadra C25' })
assert.equal(pilotoC25Cuadra.cuadraId, 'C25')
assert.equal(pilotoC25Cuadra.urlModelo, '/amalaya-board/modelo-completo.html?cuadra=C25')
assert.equal(pilotoC25Cuadra.urlCaminar, '/amalaya-board/levantamiento/visor/?cuadra=C25&movement=walk&clean=1')

const pilotoC32 = resolverVinculo3DEspacio({ id: 'E-301', clave_catastral: '2603000013352006' }, catalogo)
assert.equal(pilotoC32.cuadraId, 'C32')
assert.equal(pilotoC32.edificioId, null)
assert.equal(pilotoC32.modo, 'cuadra')
assert.equal(pilotoC32.urlModelo, '/amalaya-board/modelo-completo.html?cuadra=C32')
assert.equal(pilotoC32.urlCaminar, '/amalaya-board/levantamiento/visor/?cuadra=C32&movement=walk&clean=1')

const pilotoC32Edificio = resolverVinculo3DEspacio({ id: 'E-302', nota: 'Cuadra C32 · edificio: A1-02' }, catalogo)
assert.equal(pilotoC32Edificio.cuadraId, 'C32')
assert.equal(pilotoC32Edificio.edificioId, 'A1-02')
assert.equal(pilotoC32Edificio.urlModelo, '/amalaya-board/modelo-completo.html?edificio=A1-02&cuadra=C32')
assert.equal(pilotoC32Edificio.urlCaminar, '/amalaya-board/levantamiento/visor/?cuadra=C32&movement=walk&clean=1')

// 7. Sin falsos positivos ni IDs fabricados
for (const espacioDemo of demo.datos.Espacios) {
  assert.equal(
    resolverVinculo3DEspacio(espacioDemo, catalogo),
    null,
    `Espacio demo ${espacioDemo.id} no debe fabricar vínculo 3D`
  )
}
assert.equal(resolverVinculo3DEspacio(null, catalogo), null)
assert.equal(resolverVinculo3DEspacio({}, catalogo), null)
assert.equal(
  resolverVinculo3DEspacio({ id: 'E-010', nombre: 'Foro 10', notas: 'Local 2 · 10 m2 · PAC Valores del suelo' }, catalogo),
  null
)
assert.equal(resolverVinculo3DEspacio({ id: 'E-099', nombre: 'Cuadra 10' }, catalogo), null)
assert.equal(resolverVinculo3DEspacio({ id: 'E-099', cuadra: 'C99', edificio_id: 'NO-EXISTE' }, catalogo), null)
// Regresiones PR #170: no confundir prefijo de edificio/lote ("Cuadra C1-01") ni ID numérico desnudo ("10") con cuadra
assert.equal(resolverVinculo3DEspacio({ id: 'E-099', nombre: 'Cuadra C1-01', notas: 'Cuadra C1-01' }, catalogo), null)
assert.equal(resolverVinculo3DEspacio({ id: '10', nombre: 'Lote diez' }, catalogo), null)
assert.equal(resolverVinculo3DEspacio({ id: 10, nombre: 'Lote diez' }, catalogo), null)

// Contradicción explícita en catálogo: conserva cuadra válida y no empareja edificio de otra cuadra
const contradiccion = resolverVinculo3DEspacio({ id: 'E-401', cuadra_id: 'C25', edificio_id: 'D1-08' }, catalogo)
assert.equal(contradiccion.cuadraId, 'C25')
assert.equal(contradiccion.edificioId, null)
assert.equal(contradiccion.modo, 'cuadra')
assert.equal(contradiccion.urlModelo, '/amalaya-board/modelo-completo.html?cuadra=C25')

// 8. Contrato básico en FichaEspacio.jsx
assert.match(fichaEspacioSrc, /resolverVinculo3DEspacio\(espacio\)/, 'FichaEspacio debe invocar resolverVinculo3DEspacio(espacio)')
assert.match(fichaEspacioSrc, /Identificar en 3D/, 'FichaEspacio debe ofrecer fallback "Identificar en 3D"')
assert.match(fichaEspacioSrc, /target="_blank"\s+rel="noreferrer"/, 'Los enlaces 3D deben abrir en pestaña nueva segura')
for (const clave of ['negocio', 'factores', 'fotos', 'documentos', 'conocimientos', 'tareas', 'historial']) {
  assert.match(fichaEspacioSrc, new RegExp(`clave:\\s*'${clave}'`), `PESTANAS debe conservar '${clave}'`)
}

console.log('Contrato Ficha ↔ Cuadra OK: 33/33 cuadras, 139/139 edificios, pilotos C10/C25/C32 y cero falsos positivos.')
