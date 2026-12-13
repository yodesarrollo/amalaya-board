// Vite copia public/ tal cual. Compactar sólo la entrada que sirve el visor
// de calle, sin tocar el modelo, las fuentes auditadas ni el editor del mapa.
import { build } from 'esbuild'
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
const movil = join(out, '../recorrido/calle-ligera.js')
const ligera = await build({
  entryPoints:[join(source,'../recorrido/calle-ligera.js')],platform:'browser',format:'esm',
  bundle:true,minify:true,legalComments:'inline',write:false
})
assert.equal(ligera.outputFiles.length,1)
const codigo = ligera.outputFiles[0].contents
await writeFile(movil,codigo)
const controlador = join(out,'../recorrido/escena-pac.js')
const jsPac=await readFile(join(source,'../recorrido/escena-pac.js'),'utf8')
assert(jsPac.includes("import('./calle-ligera.js')"))
await writeFile(controlador,jsPac.replace("import('./calle-ligera.js')","import('./calle-ligera.js?v="+digest(codigo)+"')"))
console.log('Calle móvil · %d bytes en una entrada',codigo.length)

// Un visitante que ya tenía el visor abierto debe recibir los controles y
// el motor de la misma entrega después de recargar la página.
const recorrido=join(out,'../recorrido')
const original=nombre=>readFile(join(source,'../recorrido',nombre),'utf8')
async function versionar(nombre,recursos){
  let contenido=await original(nombre)
  for(const recurso of recursos){
    const hash=digest(await readFile(join(recorrido,recurso)))
    assert(contenido.includes('./'+recurso))
    contenido=contenido.replace('./'+recurso,'./'+recurso+'?v='+hash)
  }
  await writeFile(join(recorrido,nombre),contenido)
}
await versionar('sitios.js',['escena-pac.js'])
await versionar('sitios.html',['sitios.css','sitios.js'])
