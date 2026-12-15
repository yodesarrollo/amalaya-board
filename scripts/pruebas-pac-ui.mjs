// Tras npm run build y con Playwright instalado en herramientas/simulador:
// node scripts/pruebas-pac-ui.mjs [directorio-de-build]
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { preview } from 'vite'

const require = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))
const { chromium } = require('playwright')
const outDir = resolve(process.argv[2] || 'dist')
const { rutas } = JSON.parse(readFileSync(resolve(outDir, 'recorrido/red.json'), 'utf8'))
const inicio = rutas.find(r => r.id === 'R-001').puntos.find(p => p.clave === 'P03')
const segunda = rutas.find(r => r.id === 'R-002')
const base = '/amalaya-board/'
const servidor = await preview({
  configFile: false, base, build: { outDir },
  preview: { host: '127.0.0.1', port: 0, open: false },
})
const origen = 'http://127.0.0.1:' + servidor.httpServer.address().port
let browser

async function prueba(visor) {
  const mapa = visor === 'mapa'
  const pagina = await browser.newPage({ viewport: { width: mapa ? 390 : 1280, height: 820 } })
  pagina.setDefaultTimeout(25000)
  const errores = []
  pagina.on('pageerror', e => errores.push(e.message))
  // La prueba usa únicamente los archivos del build local.
  await pagina.route('**/*', r => new URL(r.request().url()).origin === origen ? r.continue() : r.abort())
  const entrada = mapa ? '?seccion=mapa' :
    `explorar.html?integrado=1&vista=360&ruta=R-001&punto=${inicio.id}`
  await pagina.goto(origen + base + entrada, { waitUntil: 'domcontentloaded' })

  const abrir = pagina.getByRole('link', { name: 'Mapa PAC y recorrido 360°' })
  const dialogo = pagina.getByRole('dialog', { name: 'Sitios del PAC' })
  const cerrar = dialogo.getByRole('button', { name: 'Volver al recorrido' })
  const pac = pagina.frameLocator('.pac-dialogo iframe')
  const comprobarEnlace = async (ruta, punto) => {
    const url = new URL(await abrir.getAttribute('href'), origen)
    assert.equal(url.pathname, base + 'recorrido/sitios.html')
    assert.equal(url.searchParams.get('r'), ruta)
    assert.equal(url.searchParams.get('p'), punto)
    assert.equal(url.searchParams.get('mapa'), 'todo')
  }
  const comprobarCierre = async () => {
    await pagina.locator('.pac-dialogo iframe').waitFor({ state: 'detached' })
    assert(await abrir.evaluate(el => document.activeElement === el), 'Foco devuelto al acceso PAC')
    assert.equal(pagina.context().pages().length, 1, 'El recorrido sigue en la misma pestaña')
  }
  const vista = pagina.getByRole('button', { name: 'Vista', exact: true })
  if (mapa) {
    await vista.click()
    assert.equal(await vista.getAttribute('aria-expanded'), 'true')
  }
  await comprobarEnlace('R-001', inicio.id)
  if (mapa) {
    await pagina.getByRole('button', { name: 'Street View', exact: true }).click()
    assert.equal(await vista.getAttribute('aria-expanded'), 'false')
    await vista.click()
  }
  const visorActivo = pagina.locator(mapa ? '.recorrido-unico__visor' : '.tour-frame')
  await visorActivo.waitFor()
  await abrir.click()
  await pac.locator('#dibujo polygon').first().waitFor({ state: 'attached' })
  assert.equal(await pac.locator('#capa').inputValue(), 'todo')
  for (const [capa, total] of Object.entries({ anclas:66, sitios:1165, miradas:127, edificios:139 })) {
    assert.equal(await pac.locator('#dibujo [data-capa="'+capa+'"]').count(), total, capa+' debe estar visible desde la entrada')
  }
  assert.equal(await visorActivo.count(), 0, 'Se liberó el visor anterior')
  assert.equal(await pac.locator('#visor').getAttribute('src'), null, 'El plano no arranca el modelo 3D')
  assert.equal(await pac.locator('#rutas').inputValue(), 'R-001')
  assert.match(await pac.locator('#pasos option:checked').innerText(), /^P03 /)
  await pagina.setViewportSize({ width: 320, height: 700 })
  const boton = await cerrar.boundingBox()
  assert(boton && boton.x >= 0 && boton.x + boton.width <= 320 && boton.height >= 44)
  assert.equal(await pac.locator('#dibujo').evaluate(el=>getComputedStyle(el).touchAction),'none')
  await pac.locator('#foto').click()
  assert((await pac.locator('#insercion').getAttribute('src')).includes('!1s'+inicio.id+'!'))
  await pac.locator('#sig360').click()
  const siguiente = rutas[0].puntos.find(p=>p.clave==='P03a')
  assert.equal(new URL(await pac.locator('#externo').getAttribute('href')).searchParams.get('pano'), siguiente.id)
  assert((await pac.locator('#insercion').getAttribute('src')).includes('!1s'+siguiente.id+'!'))
  await pac.locator('#plano').click()
  assert.equal(await pac.locator('#pasos option:checked').innerText().then(t=>t.split(' ')[0]), 'P03a')
  await pac.locator('#rutas').selectOption(segunda.id)
  await pac.locator('#pasos').selectOption('0')
  await pac.locator('#sig').click()
  await cerrar.click()
  await comprobarCierre()
  await comprobarEnlace(segunda.id, segunda.puntos[1].id)
  await visorActivo.waitFor()
  const actual = new URL(await visorActivo.getAttribute('src'), origen)
  assert.equal(actual.searchParams.get('r'), segunda.id)
  assert.equal(actual.searchParams.get('p'), segunda.puntos[1].id)
  if (!mapa) await pagina.locator('.tour-loading').waitFor({ state: 'hidden' })
  assert(await abrir.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.left >= 0 && rect.right <= innerWidth
  }), 'El acceso es visible incluso a 320 px')
  await abrir.click()
  await pac.locator('#dibujo polygon').first().waitFor({ state: 'attached' })
  await pac.locator('#foto').click()
  await cerrar.focus()
  await pagina.keyboard.press('Escape')
  await comprobarCierre()
  await comprobarEnlace(segunda.id, segunda.puntos[1].id)
  if (!mapa) {
    const observaciones = pagina.locator('.tour-controls select').last()
    await observaciones.selectOption('P001')
    await abrir.click()
    await pac.locator('#dibujo [data-capa="miradas"][data-id="P001"]').waitFor({ state: 'attached' })
    await pac.locator('#capa option[value="todo"]:checked').waitFor({ state: 'attached' })
    assert.match(await pac.locator('#pasos option:checked').innerText(), /^P001 /)
    await cerrar.click()
    await comprobarCierre()
    assert.equal(await observaciones.inputValue(), 'P001')
    await observaciones.selectOption('P031')
    assert.equal(await abrir.count(), 0, 'No se reasigna una observación fuera del PAC')
  }
  assert.deepEqual(errores, [])
  await pagina.close()
  console.log(`PAC en ${visor} · diálogo, foco, cambio de estación y retorno 360 verificados`)
}

try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  })
  await prueba('mapa')
  await prueba('explorar')
} finally {
  await browser?.close()
  await servidor.close()
}
