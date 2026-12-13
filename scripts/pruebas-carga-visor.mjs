// Prueba local opcional. Reutiliza Playwright y pngjs de herramientas/simulador.
// Tras npm run build y npm --prefix herramientas/simulador ci:
// CHROMIUM=/ruta/a/chromium node scripts/pruebas-carga-visor.mjs [dist]
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))
const { chromium } = require('playwright')
const { PNG } = require('pngjs')
const root = fileURLToPath(new URL('../', import.meta.url))
const dist = resolve(root, process.argv[2] || 'dist')
const prefix = '/amalaya-board/'
const delay = 160
const mime = { js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', woff2: 'font/woff2', html: 'text/html' }
const shell = Buffer.from(`<meta name="viewport" content="width=device-width,initial-scale=1">
<body style="margin:0"><iframe style="border:0" width="440" height="956"
src="./levantamiento/visor/index.html?embed=1&character=sonora&route=R-001&waypoint=3&view=street&movement=walk&clean=1&heading=108"></iframe>
<script>
window.ready=0;window.scenes=0;
addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==document.querySelector('iframe').contentWindow)return;
  if(e.data?.type==='amalaya:scene-ready'){
    window.ready=performance.now();window.scenes++;
    e.source.postMessage({type:'amalaya:walk-view',firstPerson:true},location.origin);
    e.source.postMessage({type:'amalaya:navigate',lat:29.0759089,lng:-110.9551769,heading:84},location.origin);
  }
  if(e.data?.type==='amalaya:failed')window.ready=-1;
});
</script>`)

async function run(browser, name, dir, broken) {
  const requests = [], errors = []
  const server = createServer(async (req, res) => {
    const {pathname,searchParams} = new URL(req.url, 'http://localhost')
    const file = pathname.slice(prefix.length)
    if (!pathname.startsWith(prefix) || (file && !/^levantamiento\/[\w./-]+$/.test(file))) {
      res.writeHead(404).end()
      return
    }
    try {
      const fake = broken?.test(file)
      const data = fake ? Buffer.from('<html>404</html>') : file ? await readFile(join(dir, file)) : shell
      const ext = !file || fake ? 'html' : file.split('.').pop()
      if (!mime[ext]) throw Error('Tipo de recurso desconocido')
      if (file && !fake && searchParams.has('v')) {
        const hash = createHash('sha256').update(data).digest('hex').slice(0,12)
        if (name === 'dist' && searchParams.get('v') !== hash) errors.push('Versión incorrecta en ' + file)
      }
      requests.push({file, bytes:data.length})
      res.writeHead(200, {'Content-Type':mime[ext], 'Cache-Control':'no-store'})
      setTimeout(() => res.end(data), delay)
    } catch {
      errors.push('Recurso ausente ' + file)
      res.writeHead(404).end()
    }
  })
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  const page = await browser.newPage({viewport:{width:440,height:956}, isMobile:true})
  try {
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('http://127.0.0.1:' + server.address().port + prefix, {waitUntil:'domcontentloaded'})
    await page.waitForFunction(() => window.ready !== 0, null, {timeout:50000})
    const ms = await page.evaluate(() => window.ready)
    if (broken) {
      assert(requests.some(r => broken.test(r.file)), 'No se solicitó el recurso de prueba')
      assert.equal(ms, -1, 'Una respuesta HTML 200 pasó como recurso del visor')
      assert.equal(await page.evaluate(() => window.scenes), 0)
      console.log(name, '· fallo de carga detectado')
      return
    }
    assert(ms > 0, name + ' no pudo iniciar')
    const frame = page.frames()[1]
    await frame.waitForFunction(() => performance.getEntriesByType('resource').some(r => r.name.includes('/ground-reference.jpg?') && r.decodedBodySize > 0))
    console.log(name, Math.round(ms), 'ms ·', requests.length, 'peticiones ·', requests.reduce((n,r) => n+r.bytes,0), 'bytes')
    const png = PNG.sync.read(await page.screenshot({path:process.env.CAPTURAS && join(process.env.CAPTURAS,name+'.png')}))
    // Detectar una escena plana o vacía tanto en fachadas como en el suelo.
    for (const [y0,y1] of [[350,470],[600,890]]) {
      const colors = new Set()
      for (let y=y0; y<y1; y+=3) for (let x=0; x<png.width; x+=3) colors.add(png.data.readUInt32BE(4*(png.width*y+x)))
      assert(colors.size > 20, 'Escena sin detalle en y=' + y0)
    }
    if (name === 'dist') {
      assert.equal(requests.filter(r => r.file.endsWith('.js')).length, 2, 'Se esperaba sólo el cargador y la entrada')
      const ort = (await readdir(join(dist,'levantamiento/visor/assets'))).find(f => /^ort\..+\.js$/.test(f))
      assert(await frame.evaluate(async file => Object.keys(await import('./assets/' + file)).length, ort))
      assert.equal(await page.evaluate(() => window.scenes), 1)
      assert.equal(requests.filter(r => /\/index-[\w-]+\.js$/.test(r.file)).length, 1)
      assert.equal(requests.filter(r => r.file.endsWith('.json')).length, 5)
      assert.equal(new Set(requests.map(r => r.file)).size, requests.length, 'Se pidió dos veces el mismo recurso')
    }
    assert.deepEqual(errors,[])
  } finally {
    await page.close()
    server.close()
    server.closeAllConnections()
  }
}

const browser = await chromium.launch({executablePath:process.env.CHROMIUM, args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
try {
  await run(browser,'dist',dist)
  await run(browser,'JS 200 HTML',dist,/\/assets\/index-.*\.js$/)
  await run(browser,'JSON 200 HTML',dist,/\/osm-context\.json$/)
  await run(browser,'public',join(root,'public'))
} finally {
  await browser.close()
}
