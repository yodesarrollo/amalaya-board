// CHROMIUM=/ruta/a/chromium node scripts/rendimiento-pac.mjs dist /tmp/pac
// Cronometra los motores del build, sin descargar mapas ni usar un proveedor externo.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { preview } from 'vite'

const require = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))
const { chromium } = require('playwright')
const { PNG } = require('pngjs')
const sha = data => createHash('sha256').update(data).digest('hex')
const outDir = resolve(process.argv[2] || 'dist')
const carpeta = resolve(process.argv[3] || 'qa-pac')
const basePng = process.env.BASE_PAC && resolve(process.env.BASE_PAC)
assert.notEqual(basePng, carpeta, 'Elegir otra carpeta para preservar la base')
await mkdir(carpeta, { recursive: true })
const archivo = nombre => readFile(join(outDir, 'recorrido', nombre))
const { rutas } = JSON.parse(await archivo('red.json'))
const puntos = rutas.find(r => r.id === 'R-001').puntos
const piloto = puntos.find(p => p.clave === 'P14')
const previo = puntos.find(p => p.clave === 'P13')
assert.deepEqual([piloto.id, piloto.orden, piloto.lat, piloto.lng],
  ['ywXPe_aoOm7HUa9l5NTdfg', 26, 29.0760528, -110.9528858])
assert.equal(previo.orden, piloto.orden - 1)
const viewport = { width: 440, height: 956 }
const rumbo = 215.5
const version = process.env.PREVIA === '185' ? 'previa' : 'calle'
const base = '/amalaya-board/'
let browser
const casos = []
async function preparar(outDir, carpeta, basePng) {
  await mkdir(carpeta, { recursive: true })
  const local = nombre => readFile(join(outDir, 'recorrido', nombre))
  assert.deepEqual(JSON.parse(await local('red.json')).rutas, rutas)
  const movil = './calle-ligera.js?v=' + sha(await local('calle-ligera.js')).slice(0, 12)
  assert((await local('escena-pac.js')).includes(movil))
  const server = await preview({ configFile: false, base, build: { outDir },
    preview: { host: '127.0.0.1', port: 0, open: false } })
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  const url = origin + base + 'recorrido/medicion.html'
  const informe = { protocolo: 'pac-2', chromium: browser.version(), viewport, piloto, previo, rumbo, movil, version, muestras: [] }
  casos.push({ server, origin, url, movil, carpeta, basePng, informe })
}

async function medir(motor, vuelta, { origin, url, movil, carpeta, basePng }) {
  const esMovil = motor === 'ligero'
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: true, isMobile: true })
  const cliente = await page.context().newCDPSession(page)
  const recursos = [], errores = [], capturas = []
  const resultado = { motor, vuelta, recursos, errores, capturas }
  page.on('pageerror', e => errores.push(e.message))
  page.on('response', r => { if (!r.ok()) errores.push(r.status() + ' ' + new URL(r.url()).pathname) })
  await page.route('**/*', r => {
    const destino = new URL(r.request().url())
    if (destino.origin !== origin) return r.abort()
    if (destino.href !== url) return r.continue()
    const escena = esMovil
      ? '<canvas style="touch-action:none"></canvas><script src="./camara360.js"></script>'
      : '<iframe src="../levantamiento/visor/index.html?embed=1&character=sonora&route=R-001&waypoint=3&view=street&movement=walk&clean=1&paisaje=0&heading=215.5&luz=' + version + '"></iframe>'
    return r.fulfill({ contentType: 'text/html', body:
      '<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;border:0}iframe,canvas{display:block;width:100vw;height:100vh}</style>' + escena })
  })
  // Observar la entrega de píxeles y el envío de trabajo WebGL. No se sustituye
  // la escena. El reloj no incluye la presentación física de la pantalla.
  await page.addInitScript(() => {
    window.dibujos = 0
    window.navegaciones = 0
    window.estado = ''
    addEventListener('message', e => {
      if (e.origin === location.origin && e.source === parent && e.data?.type === 'amalaya:navigate') {
        window.navegaciones++
        window.dibujos = 0
      }
      if (e.origin === location.origin && e.source === document.querySelector('iframe')?.contentWindow &&
          ['amalaya:scene-ready', 'amalaya:failed'].includes(e.data?.type)) window.estado = e.data.type
    })
    for (const [proto, nombres] of [[CanvasRenderingContext2D.prototype, ['putImageData']],
      [WebGL2RenderingContext.prototype, ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']]]) {
      for (const nombre of nombres) {
        const original = proto[nombre]
        proto[nombre] = function (...args) {
          const r = original.apply(this, args)
          if (this.canvas.id === 'game' || this.canvas === document.querySelector('body > canvas')) window.dibujos++
          return r
        }
      }
    }
  })
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    if (!esMovil) {
      await page.waitForFunction(() => window.estado, null, { timeout: 55000 })
      assert.equal(await page.evaluate(() => window.estado), 'amalaya:scene-ready')
    }
    resultado.preparadoMs = await page.evaluate(async ({ esMovil, movil, version }) => {
      const iframe = document.querySelector('iframe')?.contentWindow
      const enviar = msg => iframe.postMessage(msg, location.origin)
      if (esMovil) {
        const { iniciarLigera } = await import(movil)
        const controller = new AbortController()
        window.ir = await iniciarLigera(document.querySelector('canvas'), { value: version }, () => {}, controller.signal)
      } else {
        enviar({ type: 'amalaya:walk-view', firstPerson: true })
        enviar({ type: 'amalaya:version', version: 'actual', entorno: false })
        window.ir = (p, heading) => enviar({ type: 'amalaya:navigate', lng: p.lng, lat: p.lat, heading })
      }
      window.cambiar = async (p, h) => {
        const origen = iframe || window
        const antes = origen.dibujos
        const recibidas = origen.navegaciones
        const inicio = performance.now()
        window.ir(p, h)
        do {
          await new Promise(requestAnimationFrame)
          if (performance.now() - inicio > 15000) throw Error('Sin nuevo dibujo ' + h)
        } while (iframe ? origen.navegaciones === recibidas || !origen.dibujos : origen.dibujos === antes)
        return performance.now() - inicio
      }
      return performance.now()
    }, { esMovil, movil, version })
    const cambiar = (p, h) => page.evaluate(([p, h]) => window.cambiar(p, h), [p, h])
    const estabilizar = async () => {
      if (esMovil) await page.waitForFunction(() => document.querySelector('canvas').height === innerHeight)
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
    }
    const captura = async nombre => {
      if (vuelta !== 1) return
      const fichero = motor + '-' + nombre + '.png'
      const bytes = await page.screenshot({ path: join(carpeta, fichero) })
      const { width, height, data } = PNG.sync.read(bytes)
      assert.deepEqual({ width, height }, viewport)
      const colores = new Set()
      for (let i = 0; i < data.length; i += 128) colores.add(data.readUInt32BE(i))
      assert(colores.size > 20, 'Captura vacía ' + fichero)
      const info = { fichero, sha256: sha(bytes), colores: colores.size }
      if (basePng) {
        const referencia = await readFile(join(basePng, fichero))
        const antes = PNG.sync.read(referencia)
        assert.deepEqual([antes.width, antes.height], [width, height])
        let pixeles = 0, deltaMaximo = 0
        for (let i = 0; i < data.length; i += 4) {
          const diferencia = Math.max(Math.abs(data[i] - antes.data[i]),
            Math.abs(data[i+1] - antes.data[i+1]), Math.abs(data[i+2] - antes.data[i+2]))
          if (diferencia) pixeles++
          deltaMaximo = Math.max(deltaMaximo, diferencia)
        }
        info.comparacionRGB = { referencia: sha(referencia), pixeles, deltaMaximo }
      }
      capturas.push(info)
    }
    resultado.primerDibujoMs = await page.evaluate(async ([p, h]) => {
      await window.cambiar(p, h)
      return performance.now()
    }, [piloto, rumbo])
    await estabilizar()
    resultado.estableMs = await page.evaluate(() => performance.now())
    const memoria = async () => {
      await cliente.send('HeapProfiler.collectGarbage')
      return cliente.send('Runtime.getHeapUsage')
    }
    resultado.memoriaInicial = await memoria()
    await captura('P14-' + rumbo)
    resultado.giroMs = []
    for (let i = 1; i <= 12; i++) resultado.giroMs.push(await cambiar(piloto, (rumbo + 30 * i) % 360))
    await estabilizar()
    resultado.p13Ms = await cambiar(previo, rumbo)
    await estabilizar()
    await captura('P13-' + rumbo)
    resultado.retornoMs = await cambiar(piloto, rumbo)
    await estabilizar()
    await captura('retorno')
    resultado.memoriaFinal = await memoria()
    if (vuelta === 1) {
      for (const h of [0, 90, 180, 270]) {
        await cambiar(piloto, h)
        await estabilizar()
        await captura('P14-' + h)
      }
      assert.equal(new Set(capturas.slice(-4).map(c => c.sha256)).size, 4)
      assert.notEqual(capturas[0].sha256, capturas[1].sha256)
      resultado.retornoIdentico = capturas[0].sha256 === capturas[2].sha256
    }
    for (const frame of page.frames()) {
      recursos.push(...await frame.evaluate(() => performance.getEntriesByType('resource')
        .map(({name, decodedBodySize}) => ({ ruta: new URL(name).pathname, bytes: decodedBodySize }))))
    }
    resultado.bytes = recursos.reduce((n, r) => n + r.bytes, 0)
    assert.equal(recursos.filter(r => /\/(calle-ligera|index-[\w-]+)\.js$/.test(r.ruta)).length, 1)
    assert.deepEqual(errores, [])
    return resultado
  } finally {
    await page.close()
  }
}

try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage'] })
  let referencia = basePng
  if (process.env.BASE_DIST) {
    assert.equal(version, 'calle', 'Usar PREVIA=185 con BASE_PAC y sin BASE_DIST')
    referencia = join(carpeta, 'base')
    await preparar(resolve(process.env.BASE_DIST), referencia)
  }
  await preparar(outDir, carpeta, referencia)
  for (let i = 1; i <= Number(process.env.VUELTAS || 1); i++) {
    for (const motor of (i % 2 ? ['ligero', 'webgl'] : ['webgl', 'ligero'])) {
      if (motor === 'webgl' && process.env.SOLO_MOVIL === '1') continue
      for (const caso of i % 2 ? casos : [...casos].reverse()) {
        const muestra = await medir(motor, i, caso)
        caso.informe.muestras.push(muestra)
        console.log(caso.movil, motor, i, 'primer dibujo', Math.round(muestra.primerDibujoMs), 'ms', muestra.bytes, 'bytes')
        await writeFile(join(caso.carpeta, 'medicion.json'), JSON.stringify(caso.informe, null, 2) + '\n')
      }
    }
  }
} finally {
  await browser?.close()
  for (const { server } of casos) await server.close()
}
