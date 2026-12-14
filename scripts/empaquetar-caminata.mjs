// Vite copia public/ tal cual. Compactar las entradas de calle y el detalle
// del mapa sin alterar el modelo, las fuentes auditadas ni el editor.
import { build } from 'esbuild'
import { generadorMateriales, laminaPorPartes, paramentoPorPartes } from './agilizar-mapa.mjs'
import { cara, caras } from '../public/recorrido/calle-ligera.js'
import { mejorarFachadas } from '../public/levantamiento/arquitectura-pac.js'
import { cerrarBanquetas } from '../public/levantamiento/suelo-pac.js'
import { createHash } from 'node:crypto'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = join(root, 'public/levantamiento')
const out = await realpath(resolve(root, process.argv[2] || process.env.AMALAYA_DIST || 'dist', 'levantamiento'))
const assets = join(out, 'visor/assets')
const htmlFile = join(out, 'visor/index.html')
const digest = data => createHash('sha256').update(data).digest('hex').slice(0, 12)
const html = await readFile(join(source, 'visor/index.html'), 'utf8')
const match = html.match(/data-walk-entry="\.\/visor\/assets\/(index-[\w-]+\.js)\?v=([a-f0-9]{12})"/)
assert(match, 'No se identificó la entrada del visor')
const [, entry, version] = match
const entrySource = join(source, 'visor/assets', entry)
const entryOut = join(assets, entry)
assert.notEqual(await realpath(entryOut), await realpath(entrySource), 'La salida debe ser un build independiente')
assert.notEqual(await realpath(htmlFile), await realpath(join(source, 'visor/index.html')))
assert.equal(digest(await readFile(entrySource)), version, 'Ejecuta node scripts/preparar-navegacion.mjs antes de compilar')

// Los datos de terreno se pedían en serie después de evaluar todos los
// módulos. Precargar exactamente las mismas URL y credenciales que fetch.
const data = new Map()
for (const name of ['osm-plaza-hidalgo', 'osm-context', 'cerro-elevation', 'amalaya-observations', 'amalaya-routes']) {
  const file = './data/' + name + '.json'
  const bytes = await readFile(join(out, 'visor', file))
  JSON.parse(bytes.toString('utf8'))
  data.set(file, file + '?v=' + digest(bytes))
}

// El mapa del portal y Explorar comparten una sola entrada. Las importaciones
// encadenadas y las tres descargas de JSON eran puntos de fallo independientes
// en Pages. Conservar también el módulo original y ambas copias de los datos.
assert.notEqual(out, await realpath(source), 'La salida del mapa debe ser un build independiente')
const datosMapa = {}
for (const nombre of ['osm-plaza-hidalgo', 'osm-context', 'amalaya-routes']) {
  const ruta = join('data', nombre + '.json')
  const original = await readFile(join(source, ruta))
  assert((await readFile(join(out, ruta))).equals(original), 'Falta el dato de mapa ' + ruta)
  assert((await readFile(join(out, 'visor', ruta))).equals(original), 'El respaldo del mapa difiere en ' + ruta)
  datosMapa[nombre] = original.toString('utf8')
}
const archivoMundo = join(source, 'world.js')
const originalMundo = await readFile(archivoMundo, 'utf8')
assert.equal(await readFile(join(out,'world.js'),'utf8'), originalMundo)
const lector = /let i = async \(n\) => \{\s*let r = await fetch\(`\$\{e\}data\/\$\{n\}\.json`, \{ signal: t \}\);\s*if \(!r\.ok\) throw Error\([^\n]+\);\s*return r\.json\(\);\s*\}/g
assert.equal(originalMundo.match(lector)?.length, 1, 'Revisar la carga de datos de createWorld')
// Cada instancia obtiene su propia copia de los datos, igual que response.json().
// Sólo la entrada territorial se prepara por partes. Conservar los mismos
// materiales y detalle del mundo original, y ceder el hilo entre sus lotes.
const partesMapa = [
  // Reservar los datos de textura sólo para esta escena y esperar a los
  // píxeles antes de entregarla. El resto del mundo puede armarse ya.
  ['function ld(e, t, n = 1024)', 'function ld(e, t, n = 1024, pendientes)'],
  ['let r = cd(e, n),', "let r = pendientes?.get(e + ':' + n) || cd(e, n),"],
  ['function Ap(e = 1024)', 'function Ap(e, ld)'],
  ['function Pp(e = 1024)', 'function Pp(e, ld)'],
  ['let e = Ap(d);', 'await r.pausa?.(c); let e = Ap(d, materialMapa);'],
  ['let l = r.ob01 !== !1,', 'const materialMapa = (tipo, color, n) => ld(tipo, color, n, r.texturas?.enCurso); let l = r.ob01 !== !1,'],
  ['let p = Pp(d);', 'await r.pausa?.(c); let p = Pp(d, materialMapa);'],
  ['applyIsc58Refinement(c,', 'await r.pausa?.(c), applyIsc58Refinement(c,'],
  ['applyEbSwRefinement(c,', 'await r.pausa?.(c), applyEbSwRefinement(c,'],
  ['applySheetPlanRefinement(c,f,{', 'await r.pausa?.(c), await applySheetPlanRefinement(c,f,{pausa:r.pausa,'],
  // La ortofoto ya está gestionada por MapLibre. Marcarla antes de ceder
  // el hilo o el visor a pie la solicitaría también en el siguiente turno.
  ['Ip(c, n), r.overview', 'c.userData.groundReference && (c.userData.groundReference.mapOwnsGround = true), await r.texturas?.completar(r.pausa, c), await r.pausa?.(c), Ip(c, n), r.overview'],
  ['i.visible = e === "amalaya";', `i.visible = e === "amalaya";
    if(s)s.shadowMap.needsUpdate=true
    if(i.visible)t.userData.prepararPropuesta?.()
    for(const objeto of t.children) if(objeto.userData.propuestaUrbana) objeto.visible = i.visible;`],
  ['id: "amalaya-levantamiento",', `id: "amalaya-levantamiento",
    actualizarSombras(){if(s)s.shadowMap.needsUpdate=true},`],
]
let originalMapa = originalMundo.replace(lector, 'let i = leerDatoMapa')
for (const [antes, despues] of partesMapa) {
  assert.equal(originalMapa.split(antes).length, 2, 'Revisar integración territorial de ' + antes)
  originalMapa = originalMapa.replace(antes, despues)
}
const entradaMapa = originalMapa + `
const datosMapa = ${JSON.stringify(datosMapa)}
const leerDatoMapa = nombre => JSON.parse(datosMapa[nombre])
import { precalcular } from '../../src/materiales-mapa.js'
export const precargarMateriales = signal => precalcular(${JSON.stringify(await generadorMateriales(originalMundo))}, nd, sd, cd, signal)
export const contextoMapa = () => leerDatoMapa('osm-context')
export { montarDetalleMapa } from './detalle-mapa-pac.js'
import { montarAlzados } from './entorno-webgl.js'
export function crearEntornoMapa(){
  const grupo = new Ot()
  const geometria = new An()
  geometria.setAttribute('position', new J([], 3))
  const plantilla = new Y(geometria, new Z({color:0xffffff, vertexColors:true, side:2, roughness:.95, metalness:0}))
  const listo = montarAlzados(grupo, {incluirCatedral:true, plantilla, DataTexture:nr})
  plantilla.material.dispose()
  geometria.dispose()
  return listo ? grupo : null
}
`
const paqueteMapa = await build({
  stdin: {contents: entradaMapa, resolveDir: source, sourcefile: 'mapa-pac.js'},
  platform: 'browser', format: 'esm', bundle: true, minify: true,
  legalComments: 'inline', metafile: true, write: false,
  plugins: [{
    name: 'modulos-de-mapa',
    setup(b) {
      b.onLoad({ filter: /[\\/](sheet-plan|paramento)-refinement\.js$/ }, async ({ path }) => {
        const cambio = basename(path) === 'sheet-plan-refinement.js' ? laminaPorPartes : paramentoPorPartes
        return { contents: cambio(await readFile(path, 'utf8')) }
      })
      b.onResolve({ filter: /^\.{1,2}\/[^?#]+\.js\?v=[a-f0-9]+$/ }, ({path, resolveDir}) =>
        ({ path: resolve(resolveDir, path.split('?')[0]) }))
    }
  }]
})
const [moduloMapa] = Object.values(paqueteMapa.metafile.outputs)
assert.equal(paqueteMapa.outputFiles.length, 1)
assert.equal(moduloMapa.imports.length, 0)
for (const nombre of ['createWorld', 'createMapLayer', 'disposeWorld', 'montarDetalleMapa', 'contextoMapa']) {
  assert(moduloMapa.exports.includes(nombre), 'Falta la función ' + nombre)
}
for (const lote of ['lote50.js', 'lote100.js', 'lote253.js', 'ground-reference-refinement.js']) {
  assert(Object.entries(moduloMapa.inputs).some(([ruta, dato]) => basename(ruta) === lote && dato.bytesInOutput > 0), 'Falta en el mapa ' + lote)
}
// Conservar este nivel de directorio para la ortofoto relativa a import.meta.url.
await writeFile(join(out, 'mapa-pac.js'), paqueteMapa.outputFiles[0].contents)
console.log('Mapa 3D · %d bytes en una entrada, incluidas fachadas y contexto', moduloMapa.bytes)

const result = await build({
  entryPoints: [entrySource], platform: 'browser', format: 'esm', bundle: true,
  external: ['./ort.*'], minify: true, legalComments: 'inline', metafile: true, write: false,
  plugins: [{
    name: 'recursos-de-calle',
    setup(b) {
      // Dos módulos comparten walk-navigation con y sin versión en la URL.
      b.onResolve({ filter: /^\.{1,2}\/[^?#]+\.js\?v=[a-f0-9]+$/ }, ({path, resolveDir}) =>
        ({ path: resolve(resolveDir, path.split('?')[0]) }))
      b.onLoad({ filter: /\.js$/ }, async ({path}) => {
        let contents = await readFile(path, 'utf8')
        if (path === entrySource) {
          for (const [file, url] of data) {
            assert(contents.includes(file), 'Precarga sin petición correspondiente: ' + file)
            contents = contents.replaceAll(file, url)
          }
        } else if (path === join(source,'luz-calle.js')) {
          // El mapa de hojas es blanco sobre los muros del mismo lote.
          // Mantener allí el grano de calle sin tocar las texturas de otros paños.
          const opaco='const matte = !mat.map &&'
          assert.equal(contents.split(opaco).length,2,'Revisar material mate de calle')
          contents=contents.replace(opaco,'const matte = (!mat.map || mat.map.userData?.follajePAC) &&')
        } else if (contents.includes('import.meta.url')) {
          // La ortofoto y los enlaces de fachada nacen en levantamiento/,
          // dos directorios por encima del nuevo módulo agrupado.
          assert.equal(path, join(source, basename(path)), 'Revisar la base de recursos de ' + path)
          contents = contents.replaceAll('import.meta.url', `new URL('../../${basename(path)}',import.meta.url).href`)
        }
        return { contents, loader: 'js' }
      })
    }
  }]
})
assert.equal(result.outputFiles.length, 1)
const js = result.outputFiles[0].contents
const output = Object.values(result.metafile.outputs)[0]
assert(output.exports.includes('t'), 'Falta el enlace del módulo de análisis opcional')
assert.equal(output.imports.length, 1)
const [optional] = output.imports
assert.equal(optional.kind, 'dynamic-import')
assert.match(optional.path, /^\.\/ort\.[\w.-]+\.js$/)
assert((await readFile(join(assets, optional.path), 'utf8')).includes('./' + entry))
const href = './assets/' + entry
const versioned = href + '?v=' + digest(js)
// ORT tiene una referencia de vuelta al visor sin ?v=. El mapa de
// importaciones evita instanciar la escena dos veces al abrir ese módulo.
const tags = [
  '<script type="importmap">' + JSON.stringify({imports: {[href]:versioned}}) + '</script>',
  '<link rel="modulepreload" crossorigin href="' + versioned + '">',
  ...Array.from(data.values(), url => '<link rel="preload" as="fetch" crossorigin href="' + url + '">')
]
const next = html.replace('</title>', '</title>\n    ' + tags.join('\n    '))
  .replace(match[0], 'data-walk-entry="./visor/' + versioned.slice(2) + '"')
assert(next.includes('rel="modulepreload"'))
await writeFile(entryOut, js)
await writeFile(htmlFile, next)
console.log('Caminata · %d módulos en una entrada de %d bytes · %s', Object.keys(result.metafile.inputs).length, js.length, digest(js))

// Solo Embed es una configuración de cliente. Nunca enviar la clave de
// consultas de metadatos al cliente, incluirla en el código o en el build.
const embed = process.env.AMALAYA_MAPS_EMBED || ''
assert(!embed || /^AIza[\w-]{35}$/.test(embed), 'Variable de Maps Embed inválida')
await writeFile(join(out, '../recorrido/embed-web.json'), JSON.stringify({embed}) + '\n')

// En móvil el usuario descarga una sola entrada con los dos niveles de
// detalle del paisaje. La geometría se genera únicamente cerca de la cámara.
const recorrido = join(out, '../recorrido')
const origenRecorrido = join(source, '../recorrido')
const original = nombre => readFile(join(origenRecorrido, nombre), 'utf8')
const datosMoviles = []
let entrada = await original('calle-ligera.js')
for (const archivo of ['modelo-ligero.json', 'modelo-ligero-movil.bin']) {
  const ruta = archivo + '?v=' + digest(await readFile(join(out, archivo)))
  assert(entrada.includes(archivo), 'No se encontró el recurso móvil ' + archivo)
  entrada = entrada.replaceAll(archivo, ruta)
  datosMoviles.push('../levantamiento/' + ruta)
}
// Guardar dos referencias de vértice por canto en vez de repetir la búsqueda
// espacial de todos los apoyos en cada teléfono. Comparar el resultado entero
// contra la construcción directa antes de incluirlo en el paquete.
function precalcularCantos(modelo, binario) {
  const faces = caras(modelo, binario)
  mejorarFachadas(faces, cara, modelo)
  const vertices = new Map()
  for (const [i, t] of faces.entries()) {
    vertices.set(t.a, i*3)
    vertices.set(t.b, i*3+1)
    vertices.set(t.d, i*3+2)
  }
  const inicio = faces.length
  const n = cerrarBanquetas(faces, cara)
  const agregadas = faces.splice(inicio)
  const indices = []
  for (let i = 0; i < n; i++) {
    const { a, b } = agregadas[2*i]
    assert(vertices.has(a) && vertices.has(b), 'Canto sin vértices del modelo')
    indices.push(vertices.get(a), vertices.get(b))
  }
  const datos = { indices, poste: agregadas.some(t => t.posteP14) }
  cerrarBanquetas(faces, cara, datos)
  assert.deepEqual(faces.slice(inicio), agregadas, 'El precálculo cambió la malla')
  console.log('Cantos móviles · %d tramos comprobados', n)
  return datos
}
const cantos = precalcularCantos(JSON.parse(await readFile(join(out, 'modelo-ligero.json'))),
  await readFile(join(out, 'modelo-ligero-movil.bin')))
const ligera = await build({
  define: { __CANTOS_PAC__: JSON.stringify(cantos) },
  stdin: { contents: entrada, sourcefile: 'calle-ligera.js', resolveDir: origenRecorrido },
  platform: 'browser', format: 'esm', bundle: true, minify: true, legalComments: 'inline', metafile: true, write: false
})
assert.equal(ligera.outputFiles.length, 1)
// Una importación eliminada por esbuild no es una pieza disponible en el
// recorrido. Verificar las contribuciones finales de ambas entradas.
const entradas = [output, Object.values(ligera.metafile.outputs)[0]]
const componentes = ['poniente.js', 'tehuantepec.js', 'plaza.js', 'suelo.js',
  'guerrero.js', 'parque.js', 'arista.js', 'paliza.js', 'parqueo.js', 'rosa.js',
  'calle-frentes.js', 'alzados-garcia.js', 'escuela-leona-vicario.js', 'acceso-leona.js', 'congreso-anexos.js', 'entorno-pac.js', 'entorno-hitos.js', 'entorno-datos.js', 'arquitectura-pac.js', 'arquitectura-pac-datos.js', 'arquitectura-pac-hitos.js',
  'arquitectura-pac-c24.js', 'arquitectura-pac-c24-datos.js',
  'suelo-pac.js', 'poste-p14.js', 'urbano-muebles.js', 'urbano-verde.js', 'arquitectura-pac-relieve.js',
  'lote253.js', ...['oeste', 'oriente', 'plaza', 'cafe', 'merceria', 'super', 'cruce'].map(x=>'lote253-'+x+'.js'),
  'lote100.js', ...['acceso','azul','rey','mural','obra','plaza','sur'].map(x=>'lote100-'+x+'.js')]
for (const nombre of componentes) {
  const pesos = entradas.map(({ inputs }) => Object.entries(inputs)
    .filter(([ruta]) => basename(ruta) === nombre)
    .reduce((suma, [, dato]) => suma + dato.bytesInOutput, 0))
  // El visor WebGL usa las cotas y la fachada C24 nativas. Las mallas
  // reducidas se necesitan únicamente en el motor móvil.
  const soloMovil = ['arquitectura-pac-relieve.js', 'arquitectura-pac-c24-datos.js'].includes(nombre)
  assert(pesos[1] > 0 && (soloMovil || pesos[0] > 0),
    'Falta el componente ' + nombre + ' en un motor')
  console.log('%s · WebGL %d B · móvil %d B', nombre, ...pesos)
}
const codigo = ligera.outputFiles[0].contents
await writeFile(join(recorrido, 'calle-ligera.js'), codigo)
console.log('Calle móvil · %d bytes en una entrada', codigo.length)

// En la apertura sin filtros se conoce de antemano que habrá una escena.
// Adelantar los dos fetch a la selección de cámara y al import dinámico.
// Las rutas filtradas, el mapa y el ahorro de datos conservan su carga bajo demanda.
const precarga = `// PAC: inicio de precarga
if (!location.search && !navigator.connection?.saveData) {
  const motor = document.createElement('link')
  Object.assign(motor, {rel:'modulepreload', crossOrigin:'anonymous', href:'./calle-ligera.js?v=${digest(codigo)}'})
  document.head.append(motor)
  for (const href of ${JSON.stringify(datosMoviles)}) {
    const link = document.createElement('link')
    Object.assign(link, {rel:'preload', as:'fetch', crossOrigin:'anonymous', href})
    document.head.append(link)
  }
}
// PAC: fin de precarga
`

// Los dos controladores comparten una única URL versionada. Generar desde los
// originales evita encadenar sufijos si se repite el postbuild.
async function versionar(nombre, recursos, inicio = '', etiquetas = '') {
  let contenido = await original(nombre)
  if (etiquetas) {
    assert(contenido.includes('</title>'))
    contenido = contenido.replace('</title>', '</title>\n' + etiquetas)
  }
  for (const recurso of recursos) {
    const hash = digest(await readFile(join(recorrido, recurso)))
    const ruta = './' + recurso
    assert(contenido.includes(ruta), 'Falta ' + ruta + ' en ' + nombre)
    contenido = contenido.replaceAll(ruta, ruta + '?v=' + hash)
  }
  await writeFile(join(recorrido, nombre), inicio + contenido)
}
await versionar('escena-pac.js', ['calle-ligera.js'])
await versionar('sitios.js', ['escena-pac.js', 'fachadas-pac.js'])
await versionar('sitios.html', ['sitios.css', 'sitios.js'])
// El registro y la proyección sí se solicitan en todas las
// aperturas. La configuración de Embed se mantiene fuera del código.
const etiquetas = [
  '<!-- PAC: inicio de precarga -->',
  '<link rel="modulepreload" crossorigin href="./panorama-ligero.js">',
  '<link rel="preload" as="fetch" crossorigin href="./camaras-pac.json">',
  '<link rel="preload" as="fetch" crossorigin href="./embed-web.json">',
  '<!-- PAC: fin de precarga -->'
].join('\n')
const comunes = ['panorama-ligero.js', 'camaras-pac.json']
await versionar('comparar.js', ['calle-ligera.js', 'fachadas-pac.js', ...comunes], precarga)
await versionar('comparar.html', ['comparar.css', 'comparar.js', 'camara360.js', ...comunes], '', etiquetas)
// Informe independiente de la carga inicial del recorrido.
await versionar('informe-pac.js', ['camaras-pac.json','auditoria-pac.json'])
await versionar('informe-pac.html', ['informe-pac.css','informe-pac.js'])
