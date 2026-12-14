// Recorre el PAC real en Chromium a 440 × 956 sin WebGL ni servicios externos.
// CHROMIUM=/ruta/a/chromium node scripts/rendimiento-pac-rutas.mjs dist /tmp/pac
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { preview } from 'vite'

const require = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))
const { chromium } = require('playwright')
const outDir = resolve(process.argv[2] || 'dist')
const carpeta = resolve(process.argv[3] || 'qa-pac')
await mkdir(carpeta, { recursive: true })
const { rutas } = JSON.parse(await readFile(join(outDir, 'recorrido/red.json')))
const base = '/amalaya-board/'
const server = await preview({ configFile: false, base, build: { outDir },
  preview: { host: '127.0.0.1', port: 0, open: false } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
const viewport = { width: 440, height: 956 }
const puntos = [], errores = [], peticiones = []
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--disable-webgl'] })
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => errores.push(e.message))
  page.on('request', r => peticiones.push(new URL(r.url()).pathname))
  page.on('response', r => { if (!r.ok()) errores.push(r.status() + ' ' + new URL(r.url()).pathname) })
  await page.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort())
  await page.addInitScript(() => {
    window.fotogramas = 0
    const original = CanvasRenderingContext2D.prototype.putImageData
    CanvasRenderingContext2D.prototype.putImageData = function (...args) {
      const r = original.apply(this, args)
      if (this.canvas.id === 'compatible' && this.canvas.height === this.canvas.clientHeight) window.fotogramas++
      return r
    }
  })
  await page.goto(origin + base + 'recorrido/sitios.html?vista=3d&paisaje=0&r=R-001&p=' + rutas[0].puntos[0].id)
  await page.waitForFunction(() => window.fotogramas > 0)
  let anterior = 0
  for (const ruta of rutas) {
    await page.selectOption('#rutas', ruta.id)
    await page.selectOption('#pasos', '0')
    for (const [i, p] of ruta.puntos.entries()) {
      if (i) await page.tap('#sig')
      const punto = { ruta: ruta.id, clave: p.clave, id: p.id }
      for (const ambiente of [false, true]) {
        const boton = page.locator('#ambiente')
        if (await boton.getAttribute('aria-pressed') !== String(ambiente)) await boton.tap()
        assert.equal(await boton.getAttribute('aria-pressed'), String(ambiente))
        await page.waitForFunction(anterior => window.fotogramas > anterior &&
          document.querySelector('#compatible').height === document.querySelector('#compatible').clientHeight, anterior)
        const actual = await page.evaluate(async () => {
          const c = document.querySelector('#compatible')
          const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
          const hash = await crypto.subtle.digest('SHA-256', data)
          const colores = new Set()
          for (let i = 0; i < data.length; i += 128) colores.add((data[i] << 16) + (data[i + 1] << 8) + data[i + 2])
          return { fotogramas: window.fotogramas, ancho: c.width, alto: c.height, colores: colores.size,
            sha256: Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('') }
        })
        anterior = actual.fotogramas
        const url = new URL(page.url())
        assert.deepEqual(['r', 'p', 'vista', 'paisaje'].map(k => url.searchParams.get(k)),
          [ruta.id, p.id, '3d', ambiente ? null : '0'])
        assert(actual.colores > 20, 'Lienzo sin detalle ' + p.id)
        punto[ambiente ? 'propuesta' : 'existente'] = actual
      }
      puntos.push(punto)
      await page.tap('#ambiente')
      await page.waitForFunction(n => window.fotogramas > n, anterior)
      anterior = await page.evaluate(() => window.fotogramas)
    }
    console.log(ruta.id, ruta.puntos.length, 'pasos completos')
  }
  assert.equal(puntos.length, 66)
  assert.equal(new Set(puntos.map(p => p.id)).size, 63)
  assert.equal(peticiones.filter(p => p.endsWith('/calle-ligera.js')).length, 1)
  assert.equal(peticiones.filter(p => p.endsWith('/modelo-ligero-movil.bin')).length, 1)
  assert(!peticiones.some(p => p.includes('/visor/index.html') || p.includes('/visor/assets/')))
  assert.deepEqual(errores, [])
} finally {
  await writeFile(join(carpeta, 'rutas.json'), JSON.stringify({ viewport, puntos, errores, peticiones }, null, 2) + '\n')
  await browser?.close()
  await server.close()
}
