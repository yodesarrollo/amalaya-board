// npm run build && CHROMIUM_PATH=/ruta/a/chrome node scripts/pruebas-vista-aerea.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { calles } from '../public/recorrido/obregon/tramos.js'

const { chromium } = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))('playwright')
const base = '/amalaya-board/'
const app = await preview({configFile:false, base, build:{outDir:resolve(process.argv[2] || 'dist')}, preview:{host:'127.0.0.1',port:0,open:false}})
const origen = 'http://127.0.0.1:' + app.httpServer.address().port
let browser

async function probar(width, height, directo) {
  const p = await browser.newPage({viewport:{width,height},hasTouch:width<640,reducedMotion:'reduce'})
  p.setDefaultTimeout(65000)
  const errores = [], pedidos = []
  p.on('pageerror', e=>errores.push(e.message))
  p.on('console', m=>{ if (/Shader Error|VALIDATE_STATUS|No se pudo montar|Error de programa/.test(m.text())) errores.push(m.text().slice(0,250)) })
  await p.route('**/*', r => {
    const u = new URL(r.request().url())
    if (u.origin !== origen) return r.abort()
    if (u.pathname.includes('/propuesta-mapa-')) pedidos.push(u.pathname)
    return r.continue()
  })
  const interruptor = p.getByRole('switch',{name:'Propuesta Amalaya'})
  const pulsar = name => p.getByRole('button',{name,exact:true}).filter({visible:true}).first().click()
  const camara = () => p.evaluate(() => {
    const m = window.__amalayaMapa
    return [...m.getCenter().toArray(),m.getZoom(),m.getPitch(),m.getBearing()]
  })
  async function estable() {
    await p.waitForFunction(()=> {
      const m = window.__amalayaMapa
      return m?.getLayer('amalaya-levantamiento') && !m.isMoving() &&
        m.getLayoutProperty('espacios-3d','visibility') === 'none' && !document.querySelector('.mapa-pac-aviso')
    })
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
    assert.deepEqual(errores,[])
  }
  const foto = async id => {
    if (process.env.CAPTURAS_MAPA) await p.screenshot({path:resolve(process.env.CAPTURAS_MAPA,'aerea-'+width+'-'+id+'.jpg'),quality:90})
  }
  async function encuadre() {
    const fuera = await p.evaluate(calles=>{
      const m = window.__amalayaMapa, caja=m.getContainer().getBoundingClientRect()
      const puntos=[]
      for (const c of calles) for (const t of c.tramos) for (const u of [-27,49]) {
        const d=u*t.largo/76
        const {x,y}=m.project([-110.9547151+(t.centro[0]+d*Math.cos(t.giro))/97200,29.076115-(t.centro[1]-d*Math.sin(t.giro))/110950])
        if (x<0 || y<62 || x>caja.width || y>caja.height-35) puntos.push([c.id,t.id,x,y])
      }
      return puntos
    },calles)
    assert.deepEqual(fuera,[])
  }
  await p.goto(origen+base+'?seccion=mapa'+(directo?'&propuesta=amalaya':'&cuadra=C49'))
  await interruptor.waitFor()
  await estable()
  assert.equal(await interruptor.getAttribute('aria-checked'),String(directo))
  assert.equal(pedidos.length,directo?1:0)
  await foto('entrada')
  if(directo) await encuadre()
  if (!directo) {
    await p.evaluate(()=>{window.__amalayaMapa.jumpTo({center:[-110.95059,29.076667],zoom:19.67,pitch:37,bearing:0})})
    await estable()
    await foto('cruce')
  }
  await pulsar('Escenario')
  await foto('panel')
  await pulsar('Ver propuesta desde arriba')
  await estable()
  assert.equal(await interruptor.getAttribute('aria-checked'),'true')
  assert.equal(await p.locator('.calles-del-plano button:visible').count(),0)
  await foto('conjunto')
  await encuadre()
  await p.evaluate(()=>{window.__amalayaMapa.jumpTo({center:[-110.95362,29.0765],zoom:19.4,pitch:52,bearing:0})})
  await estable()
  const antes = await camara()
  await foto('foro')
  await interruptor.click()
  await estable()
  assert.equal(await interruptor.getAttribute('aria-checked'),'false')
  assert.deepEqual(await camara(),antes)
  // La barra y los rótulos se sincronizan al cambiar el escenario del mapa.
  await p.getByRole('button',{name:'Comparar Chihuahua',exact:true}).waitFor({state:'visible'})
  await foto('actual')
  await interruptor.click()
  await estable()
  await foto('reactivado')
  assert.deepEqual(await camara(),antes)
  assert.equal(pedidos.length,1)
  assert.equal(p.frames().length,1)
  await pulsar('Vista')
  await pulsar('Planta')
  await estable()
  assert.equal((await camara())[3],0)
  assert.equal(await interruptor.getAttribute('aria-checked'),'true')
  await foto('planta')
  await p.close()
  console.log(width, '×',height,'· propuesta en una sola carga, cámara estable, 17 tramos en el lienzo y vista en planta.')
}
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  await probar(1440,900,false)
  await probar(440,956,true)
} finally {
  await browser?.close()
  await app.close()
}
