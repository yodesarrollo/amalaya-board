// A/B local sobre el mismo build. En la variante de control se omite solamente
// el bloque de precarga del postbuild. Ningún recurso se envía al exterior.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { setTimeout as esperar } from 'node:timers/promises'
import { preview } from 'vite'

const require = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))
const { chromium } = require('playwright')
const outDir = resolve(process.argv[2] || 'dist')
const carpeta = resolve(process.argv[3] || 'qa-pac')
await mkdir(carpeta, { recursive: true })
const base = '/amalaya-board/'
const viewport = { width: 440, height: 956 }
const demoraMs = 160
const bloque = /^\/\/ PAC: inicio de precarga\n[\s\S]+?\/\/ PAC: fin de precarga\n/
const codigo = await readFile(join(outDir, 'recorrido/comparar.js'), 'utf8')
assert.match(codigo, bloque)
const etiquetas = /<!-- PAC: inicio de precarga -->[\s\S]+?<!-- PAC: fin de precarga -->/
const html = await readFile(join(outDir, 'recorrido/comparar.html'), 'utf8')
assert.match(html, etiquetas)
const muestras = []
let diferida
const server = await preview({ configFile: false, base, build: { outDir },
  preview: { host: '127.0.0.1', port: 0, open: false } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
let browser

async function prueba(precarga) {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true })
  const cliente = await page.context().newCDPSession(page)
  const errores = [], recursos = []
  page.on('pageerror', e => errores.push(e.message))
  page.on('response', r => { if (!r.ok()) errores.push(r.status() + ' ' + new URL(r.url()).pathname) })
  await page.route('**/*', async r => {
    const url = new URL(r.request().url())
    if (url.origin !== origin) return r.abort()
    const nombre = url.pathname.slice(base.length)
    if (!url.pathname.startsWith(base) || !/^(recorrido|levantamiento)\/[\w./-]+$/.test(nombre)) return r.abort()
    const datos = await readFile(join(outDir, nombre))
    if (url.searchParams.has('v')) {
      const hash = createHash('sha256').update(datos).digest('hex').slice(0, 12)
      if (url.searchParams.get('v') !== hash) errores.push('Versión incorrecta ' + nombre)
    }
    const body = !precarga && nombre === 'recorrido/comparar.html' ? html.replace(etiquetas, '')
      : !precarga && nombre === 'recorrido/comparar.js' ? codigo.replace(bloque, '') : null
    recursos.push({ nombre, bytes: body ? Buffer.byteLength(body) : datos.length })
    await esperar(demoraMs)
    if (!precarga && nombre === 'recorrido/comparar.html') {
      return r.fulfill({ contentType: 'text/html', body })
    }
    if (!precarga && nombre === 'recorrido/comparar.js') {
      return r.fulfill({ contentType: 'text/javascript', body })
    }
    return r.continue()
  })
  await page.addInitScript(() => {
    window.cuadros = {}
    const original = CanvasRenderingContext2D.prototype.putImageData
    CanvasRenderingContext2D.prototype.putImageData = function (...args) {
      const r = original.apply(this, args)
      if (this.canvas.isConnected && this.canvas.clientHeight > 0) {
        const id = this.canvas.id || this.canvas.className
        const ms = performance.now()
        const info = window.cuadros[id] ??= { primeroMs: ms }
        if (this.canvas.width >= this.canvas.clientWidth && this.canvas.height >= this.canvas.clientHeight) {
          info.completoMs ??= ms
        }
      }
      return r
    }
  })
  try {
    await page.goto(origin + base + 'recorrido/comparar.html', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => Object.keys(window.cuadros).length >= 2, null, { timeout: 15000 })
    await esperar(500)
    const { cuadros, desborde } = await page.evaluate(() => ({
      cuadros: window.cuadros,
      desborde: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight
    }))
    assert(!desborde, 'El comparador desborda el área móvil')
    for (const nombre of ['calle-ligera.js', 'modelo-ligero.json', 'modelo-ligero-movil.bin', 'camaras-pac.json', 'panorama-ligero.js', 'embed-web.json']) {
      assert.equal(recursos.filter(r => r.nombre.endsWith('/' + nombre)).length, 1, nombre + ' duplicado o ausente')
    }
    assert.deepEqual(errores, [])
    await cliente.send('HeapProfiler.collectGarbage')
    const memoria = await cliente.send('Runtime.getHeapUsage')
    const ambosMs = Math.max(...Object.values(cuadros).map(c => c.primeroMs))
    console.log(precarga ? 'con precarga' : 'sin precarga', Math.round(ambosMs), 'ms', recursos.length, 'peticiones')
    return { precarga, ambosMs, cuadros, memoria, recursos, errores }
  } finally {
    await page.close()
  }
}
// En un enlace a una foto concreta no se debe descargar la malla antes de
// que la persona pida ver el modelo. Comprobar además la conservación del giro.
async function verificarCargaDiferida() {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true })
  const solicitudes = []
  const modelo = /\/(calle-ligera\.js|modelo-ligero\.json|modelo-ligero-movil\.bin)$/
  await page.route('**/*', r => {
    const url = new URL(r.request().url())
    if (url.origin !== origin) return r.abort()
    if (modelo.test(url.pathname)) solicitudes.push(url.pathname)
    return r.continue()
  })
  try {
    await page.goto(origin + base + 'recorrido/comparar.html?id=R-001%2FP14&vista=foto')
    await page.locator('#sinFoto').waitFor({ state: 'hidden' })
    assert.equal(solicitudes.length, 0, 'Una vista solo de foto descargó el modelo')
    const pose = () => {
      const parametros = new URL(page.url()).searchParams
      return ['id', 'h', 'pitch', 'fov'].map(k => parametros.get(k))
    }
    await page.tap('#giroD')
    const giro = pose()
    assert.equal(giro[0], 'R-001/P14')
    assert.equal(+giro[1], 230.5)
    await page.tap('#modelo')
    await page.locator('#sinModelo').waitFor({ state: 'hidden' })
    assert.deepEqual(pose(), giro)
    await page.tap('#doble')
    assert.deepEqual(pose(), giro)
    assert.equal(solicitudes.length, 3)
    assert.equal(new Set(solicitudes).size, 3)
    return { giro, solicitudes }
  } finally {
    await page.close()
  }
}
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--disable-webgl'] })
  for (let i = 0; i < 3; i++) {
    for (const precarga of i % 2 ? [true, false] : [false, true]) muestras.push(await prueba(precarga))
  }
  diferida = await verificarCargaDiferida()
} finally {
  await writeFile(join(carpeta, 'comparador.json'), JSON.stringify({ viewport, demoraMs, muestras, diferida }, null, 2) + '\n')
  await browser?.close()
  await server.close()
}
