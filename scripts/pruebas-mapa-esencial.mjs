// npm run build && CHROMIUM_PATH=/ruta/a/chrome node scripts/pruebas-mapa-esencial.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { preview } from 'vite'

const { chromium } = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))('playwright')
const base = '/amalaya-board/'
const app = await preview({configFile:false, base, build:{outDir:resolve(process.argv[2] || 'dist')}, preview:{host:'127.0.0.1',port:0,open:false}})
const origen = 'http://127.0.0.1:' + app.httpServer.address().port
let browser

async function probar(width, height) {
  const p = await browser.newPage({viewport:{width,height},hasTouch:width<640,reducedMotion:'reduce'})
  p.setDefaultTimeout(55000)
  const errores = [], solicitudes = []
  p.on('pageerror', e=>errores.push(e.message))
  await p.route('**/*', r => {
    const u = new URL(r.request().url())
    if (u.origin !== origen) return r.abort()
    if (/\/(indice-pac|unidades-pac)\.json$/.test(u.pathname)) solicitudes.push(u.pathname)
    return r.continue()
  })
  const boton = name => p.getByRole('button',{name,exact:true}).filter({visible:true}).first()
  const pulsar = name => boton(name).click()
  const capa = name => p.getByRole('switch',{name,exact:true}).first()
  const camara = () => p.evaluate(() => {
    const m = window.__amalayaMapa
    return [...m.getCenter().toArray(),m.getZoom(),m.getPitch(),m.getBearing()]
  })
  const marcas = ['pac-sitios','pac-edificios','recorrido-puntos','recorrido-toque','rutas','unidades-pac-puntos','unidades-pac-negocios']
  const revisar = async visible => p.waitForFunction(({marcas,visible})=>{
    const m = window.__amalayaMapa
    return marcas.every(id=>Boolean(m.getLayer(id) && m.getLayoutProperty(id,'visibility') !== 'none') === visible)
  },{marcas,visible})
  const foto = async nombre => {
    if (process.env.CAPTURAS_MAPA) await p.screenshot({path:resolve(process.env.CAPTURAS_MAPA,'nivel-'+width+'-'+nombre+'.jpg'),quality:80})
  }
  await p.goto(origen+base+'?seccion=mapa')
  await boton('Comparar Chihuahua').waitFor()
  await revisar(false)
  assert.deepEqual(solicitudes,[])
  await p.evaluate(()=>window.__amalayaMapa.jumpTo({center:[-110.95339,29.07661],zoom:19.5,pitch:56,bearing:0}) && true)
  const antes = await camara()
  await pulsar('Capas')
  assert.equal(await boton('Esencial').getAttribute('aria-pressed'),'true')
  await foto('panel')
  await pulsar('Completo')
  await revisar(true)
  await p.waitForFunction(()=>window.__amalayaMapa.getSource('pac-inventario') && window.__amalayaMapa.getSource('unidades-pac'))
  await pulsar('Cerrar capas')
  await p.waitForFunction(()=>{
    const m=window.__amalayaMapa
    return m.queryRenderedFeatures({layers:['pac-sitios']}).length>0 && m.queryRenderedFeatures({layers:['unidades-pac-puntos']}).length>0
  })
  await foto('completo')
  assert.deepEqual(antes,await camara())
  await pulsar('Capas')
  await pulsar('Esencial')
  await revisar(false)
  await capa('Rótulos de calles y recintos').click()
  await pulsar('Cerrar capas')
  assert.equal(await p.locator('.calles-del-plano button:visible').count(),0)
  assert.deepEqual(antes,await camara())
  await foto('limpio')
  await pulsar('Capas')
  await capa('Rótulos de calles y recintos').click()
  await p.getByText('Base y edificios',{exact:true}).click()
  await capa('Edificios 3D').waitFor()
  await pulsar('Cerrar capas')
  await foto('esencial')
  await pulsar('Buscar')
  await p.getByRole('searchbox').fill('obregon')
  await p.locator('.buscar-en-mapa .fila-espacio b').first().click()
  await boton('Cerrar ficha de inmueble').waitFor()
  await revisar(false)
  await p.waitForFunction(()=>window.__amalayaMapa.getLayoutProperty('unidades-pac-activa','visibility')==='visible')
  await pulsar('Cerrar ficha de inmueble')
  assert.equal(solicitudes.length,2,solicitudes.join(', '))
  assert.deepEqual(errores,[])
  console.log(width + ' × ' + height + ' · vista despejada, inventarios diferidos, capas completas, cámara y búsqueda verificados')
  await p.close()
}

try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  await probar(440,956)
  await probar(1440,900)
} finally {
  await browser?.close()
  await app.close()
}
