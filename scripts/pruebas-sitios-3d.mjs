// Prueba local de la publicación. Reutiliza Playwright de herramientas/simulador.
// Tras npm run build y npm --prefix herramientas/simulador ci:
// CHROMIUM=/ruta/a/chromium node scripts/pruebas-sitios-3d.mjs [dist]
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))
const { chromium } = require('playwright')
const dist = resolve(fileURLToPath(new URL('../', import.meta.url)), process.argv[2] || 'dist')
const json = async file => JSON.parse(await readFile(join(dist,'recorrido',file+'.json'),'utf8'))
const [{sitios,miradas},pasos,encuadres] = await Promise.all(['sitios','pasos-pac','encuadres-pac'].map(json))
const panos = await json('panoramas-pac')
const norte = miradas.find(p => p[3] === 'P096')
assert(norte && norte[2] !== 0)
assert.equal(encuadres.P096,0)
assert.equal(pasos.siguiente[245],'1')
assert.equal(pasos.sitios[0],'F')

const base = '/amalaya-board/'
const mime = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json',
  '.bin':'application/octet-stream','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png'}
const server = createServer(async (req,res) => {
  const path = new URL(req.url,'http://localhost').pathname
  if (!path.startsWith(base) || !/^(recorrido|levantamiento)\/[\w./-]+$/.test(path.slice(base.length)) || !mime[extname(path)]) {
    res.writeHead(404).end()
    return
  }
  try {
    const body = await readFile(join(dist,path.slice(base.length)))
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':'no-store'}).end(body)
  } catch { res.writeHead(404).end() }
})

async function exercise(browser,width,height,url) {
  const mobile = width < 600
  const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  const errors = [], requests = []
  page.on('pageerror',e => errors.push(e.message))
  page.on('response',r => { if (!r.ok()) errors.push(r.status()+' '+r.url()) })
  page.on('request',r => requests.push(r.url()))
  const el = selector => page.locator(selector)
  const tap = selector => mobile ? el(selector).tap() : el(selector).click()
  const waitForPoint = async id => {
    await page.waitForFunction(id => new URL(location.href).searchParams.get('p') === id &&
      document.querySelector('#pasos option:checked')?.textContent.startsWith(id), id)
  }
  async function checkPoint(id,[lng,lat,heading],view) {
    await waitForPoint(id)
    const query = new URL(page.url()).searchParams
    if (view === 'mapa') {
      assert.equal(query.get('mapa'), id.startsWith('P') ? 'miradas' : 'sitios')
      assert.equal(await el('#capa').inputValue(),query.get('mapa'))
      assert((await el('#aviso').textContent()).includes(id))
      assert(await el('#mapa').isVisible())
      assert.equal(await el('#visor').getAttribute('src'),null)
    } else {
      assert.equal(query.get('vista'),'3d')
      assert(await el('#escena').isVisible())
    }
    const google = new URL(await el('#google').getAttribute('href'))
    assert.equal(google.origin,'https://www.google.com')
    assert.equal(google.searchParams.get('map_action'),'pano')
    assert.equal(google.searchParams.get('viewpoint'),[lat,lng].join(','))
    assert.equal(Number(google.searchParams.get('heading')),Math.round(heading+360)%360)
    assert.equal(google.searchParams.get('pano'),panos[id]??null)
    assert(await el('#google').isVisible())
  }
  async function layout() {
    const issues = await page.evaluate(async () => {
      await document.fonts.ready
      const issues = []
      if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) issues.push('desbordamiento')
      for (const item of document.querySelectorAll('header,main,footer,button,select,#google,#aviso,#compatible,#dibujo')) {
        if (!item.getClientRects().length) continue
        const r = item.getBoundingClientRect()
        const name = item.id || item.tagName
        if (r.left < -1 || r.top < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 || !r.width || !r.height) issues.push(name+' fuera de pantalla')
        if (item.matches('button,select,#google') && !item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) issues.push(name+' tapado')
      }
      return issues
    })
    assert.deepEqual(issues,[],width+'×'+height+' '+page.url()+' '+issues.join(', '))
  }
  const light = async () => {
    await page.waitForFunction(() => {
      const c = document.getElementById('compatible')
      if (c.hidden || !document.getElementById('espera').hidden) return false
      const {data} = c.getContext('2d').getImageData(0,0,c.width,c.height)
      const colors = new Set()
      for (let i=0;i<data.length;i+=128) colors.add((data[i]<<16)|(data[i+1]<<8)|data[i+2])
      return colors.size>20
    })
    assert.match(await el('#indicacion').textContent(),/Modelo ligero/)
    assert.equal(await el('#visor').getAttribute('src'),null)
  }
  try {
    // Observar la orden real enviada al visor 3D, sin sustituir su renderizador.
    await page.addInitScript(() => {
      if (location.pathname.endsWith('/visor/index.html')) addEventListener('message',e => {
        if (e.source === parent && e.origin === location.origin && e.data?.type === 'amalaya:navigate') window.lastNavigation = e.data
      })
    })
    await page.goto(url+'?mapa=sitios')
    await checkPoint('S0001',sitios[0],'mapa')
    assert(await el('#calle').isDisabled())
    assert.match(await el('#detalle').textContent(),/Fuera del modelo 3D/)
    await layout()
    if (mobile) {
      assert.equal(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')),false)
      await page.goto(url+'?mapa=sitios&p=S0246')
      await checkPoint('S0246',sitios[245],'mapa')
      assert(await el('#calle').isEnabled())
      await tap('#calle')
      await light()
      await checkPoint('S0246',sitios[245],'3d')
      await layout()
      assert.equal(await el('#play').textContent(),'Recorrer')
      await tap('#play')
      await checkPoint('S0247',sitios[246],'3d')
      assert.equal(await el('#play').textContent(),'Pausar')
      await tap('#play')
      assert.equal(await el('#play').textContent(),'Recorrer')
      await tap('#plano')
      await checkPoint('S0247',sitios[246],'mapa')
      await layout()
    }
    await page.goto(url+'?vista=3d&p=P096')
    if (mobile) {
      await light()
      assert(!requests.some(path => path.includes('/levantamiento/visor/index.html')))
    } else {
      await el('#visor[src]').waitFor({state:'attached'})
      const frame = await el('#visor').elementHandle().then(iframe => iframe.contentFrame())
      await frame.waitForFunction(() => !!window.lastNavigation, null, {timeout:35000})
      const nav = await frame.evaluate(() => window.lastNavigation)
      assert.deepEqual([nav.lng,nav.lat,nav.heading],[norte[0],norte[1],0])
      assert(await el('#visor').isVisible())
    }
    await checkPoint('P096',norte,'3d')
    await layout()
    for(const activo of [false,true]){
      await tap('#ambiente')
      assert.equal(await el('#ambiente').getAttribute('aria-pressed'),String(activo))
      assert.equal(new URL(page.url()).searchParams.get('paisaje'),activo?null:'0')
      await checkPoint('P096',norte,'3d')
    }
    await tap('#plano')
    await checkPoint('P096',norte,'mapa')
    await layout()
    if (width===440) {
      // Ninguna llamada real a Google. Validamos las URL y el cambio de vista.
      await page.route('**/recorrido/embed-web.json',r=>r.fulfill({json:{embed:'AIza'+'x'.repeat(35)}}))
      await page.route('https://www.google.com/maps/embed/**',r=>r.fulfill({contentType:'text/html',body:'<p>Google</p>'}))
      await page.goto(url+'?vista=360&p=S0246')
      await el('#insercion[src]').waitFor({state:'visible'})
      const actual = async()=>new URL(await el('#insercion').getAttribute('src'))
      const google = await actual()
      assert.equal(google.origin+google.pathname,'https://www.google.com/maps/embed/v1/streetview')
      assert.equal(google.searchParams.get('radius'),'12')
      assert.equal(google.searchParams.get('pano'),panos.S0246)
      assert.equal(google.searchParams.get('location'),[sitios[245][1],sitios[245][0]].join(','))
      await layout()
      await tap('#sig360')
      assert.equal((await actual()).searchParams.get('pano'),panos.S0247)
      await tap('#comparar')
      await light()
      await checkPoint('S0247',sitios[246],'3d')
      await tap('#foto')
      await el('#entradas').selectOption('0')
      assert(await el('#sinToma').isVisible())
      assert.equal(await el('#insercion').getAttribute('src'),null)
      await tap('#proxima')
      assert((await actual()).searchParams.get('pano'))
      await el('#entradas').selectOption('13')
      await tap('#sig360')
      assert.notEqual((await actual()).searchParams.get('pano'),panos.S0014)
      await tap('#plano')
      assert.equal(await el('#capa').inputValue(),'sitios')
    }
    assert.deepEqual(errors,[])
    console.log(width+'×'+height, mobile ? 'sin WebGL · S0246 → S0247' : 'WebGL · P096 al norte', '· mapa, selección y enlaces correctos')
  } finally { await page.close() }
}

await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
try {
  const url='http://127.0.0.1:'+server.address().port+base+'recorrido/sitios.html'
  for (const mobile of [true,false]) {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-dev-shm-usage',
      ...(mobile ? ['--disable-webgl'] : ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])]})
    try {
      for (const [width,height] of mobile ? [[440,956],[320,700]] : [[1280,800]]) await exercise(browser,width,height,url)
    } finally { await browser.close() }
  }
} finally { server.close();server.closeAllConnections() }
