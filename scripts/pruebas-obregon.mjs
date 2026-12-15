// Tras compilar, con Playwright en herramientas/simulador, ejecutar
// CHROMIUM_PATH=/ruta/a/chrome node scripts/pruebas-obregon.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { preview } from 'vite'
import { LAYERS } from '../public/capas/model.js'

const require=createRequire(new URL('../herramientas/simulador/package.json',import.meta.url))
const { chromium }=require('playwright')
const base='/amalaya-board/'
const server=await preview({configFile:false,base,build:{outDir:resolve(process.argv[2]||'dist')},
  preview:{host:'127.0.0.1',port:0,open:false}})
const host='http://127.0.0.1:'+server.httpServer.address().port+base
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  const page=await browser.newPage({viewport:{width:440,height:956},hasTouch:true,
    permissions:['clipboard-read','clipboard-write']})
  const errores=[]
  page.on('pageerror',err=>errores.push(err.message))
  page.on('response',r=>{if(r.status()>=400)errores.push([r.status(),new URL(r.url()).pathname])})
  page.setDefaultTimeout(120000)
  const calle3d=page.frameLocator('iframe[src*="/recorrido/obregon/"]')
  const corte=page.frameLocator('iframe[src*="/capas/"]')
  const pulsa=id=>calle3d.locator('#'+id).click()
  const query=()=>new URL(page.url()).searchParams
  const esperar=(campo,valor)=>page.waitForFunction(([k,v])=>
    new URLSearchParams(location.search).get(k)===v,[campo,valor])
  const cargada=async()=>{
    await calle3d.locator('#visor').waitFor()
    await calle3d.locator('#espera').waitFor({state:'hidden'})
    await esperar('vista','proyecto')
  }
  const ver=async()=>{
    await calle3d.locator('#visor').evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
    const bytes=await calle3d.locator('#visor').screenshot()
    return createHash('sha256').update(bytes).digest('hex')
  }
  // La liga anterior también debe abrir el tablero y descartar parámetros privados.
  await page.goto(host+'recorrido/obregon/?integrado=1&token=prueba&extra=prueba')
  await cargada()
  assert.equal(new URL(page.url()).pathname,base)
  assert.equal(query().get('seccion'),'mapa')
  assert.equal(query().get('pasaje'),'1')
  for(const k of ['integrado','token','extra'])assert(!query().has(k))
  assert.equal(query().get('p'),'P10')
  assert.equal(await calle3d.locator('#lista input:checked').count(),17)
  assert.equal(await calle3d.locator('header img').count(),0)
  assert(await calle3d.locator('header').evaluate(el=>el.scrollWidth<=el.clientWidth))
  for(const id of ['mapaTablero','elegirCalle','tramo','corte','copiar'])assert(await calle3d.locator('#'+id).isVisible(),id)
  const calle=await ver()
  await pulsa('foto')
  assert.notEqual(await ver(),calle)
  await pulsa('doble')
  await calle3d.locator('#limite').press('ArrowLeft')
  await esperar('corte','49')
  await pulsa('proyecto')
  await pulsa('abrir')
  await calle3d.locator('#opacidad').press('Home')
  await esperar('fondo','0')
  await pulsa('ninguna')
  await pulsa('cerrar')
  const vacia=await ver()
  assert.notEqual(vacia,calle)
  // Las 17 capas activan grupos distintos, incluso al encenderlas por separado.
  // En P10 algunas piezas quedan detrás de la cámara o fuera del campo móvil.
  for(const {id} of LAYERS){
    await calle3d.locator('#lista input[value="'+id+'"]').evaluate(input=>input.click())
    await esperar('capas',id)
    if(['solar','arboles','piso','luces','huellas'].includes(id))assert.notEqual(await ver(),vacia,id)
    await calle3d.locator('#ninguna').evaluate(b=>b.click())
  }
  await pulsa('abrir')
  await pulsa('sombra')
  await pulsa('cerrar')
  const seleccion=query().get('capas')
  assert.equal(seleccion.split(',').length,4)
  for(const id of ['previo','previo','proximo','proximo','proximo','proximo','proximo']){
    await pulsa(id)
    await calle3d.locator('#proximo').waitFor()
  }
  await esperar('p','P11a')
  await pulsa('luz')
  await pulsa('foto')
  await calle3d.locator('#espera').waitFor({state:'hidden'})
  await pulsa('proyecto')
  await esperar('vista','proyecto')
  assert.equal(query().get('luz'),'tarde')
  assert.equal(query().get('capas'),seleccion)
  await pulsa('copiar')
  await calle3d.locator('#mensaje').filter({hasText:'Enlace copiado'}).waitFor()
  const copiada=new URL(await page.evaluate(()=>navigator.clipboard.readText()))
  assert.equal(copiada.pathname,base)
  assert.equal(copiada.searchParams.get('pasaje'),'1')
  assert.equal(copiada.searchParams.get('p'),'P11a')
  assert.equal(copiada.searchParams.get('capas'),seleccion)
  for(const k of ['integrado','token','extra'])assert(!copiada.searchParams.has(k))
  await page.setViewportSize({width:1280,height:800})
  await page.reload()
  await cargada()
  assert.equal(query().get('p'),'P11a')
  assert.equal(await calle3d.locator('#lista input:checked').count(),4)
  const tablero=await page.evaluateHandle(()=>document)
  await pulsa('corte')
  await esperar('seccion','capas')
  await corte.locator('#controls input:checked').first().waitFor({state:'attached'})
  assert.equal(await corte.locator('#controls input:checked').count(),4)
  const regreso=new URL(await corte.locator('#obregon3d').evaluate(a=>a.href))
  assert.equal(regreso.pathname,base)
  assert.equal(regreso.searchParams.get('capas'),seleccion)
  await corte.locator('#obregon3d').click()
  await cargada()
  assert.equal(query().get('p'),'P11a')
  assert.equal(query().get('capas'),seleccion)
  await pulsa('elegirCalle')
  await calle3d.locator('#vias [data-via="garmendia"]').click()
  await esperar('calle','garmendia')
  await calle3d.locator('#tramo').selectOption('plaza')
  await esperar('tramo','plaza')
  assert.equal(query().get('capas'),seleccion)
  await pulsa('mapaTablero')
  await esperar('pasaje',null)
  assert.equal(await tablero.evaluate(doc=>doc===document),true,'Se volvió a cargar el tablero')
  await tablero.dispose()
  assert.deepEqual(errores,[])
  console.log('Tablero · Obregón y Garmendia, móvil, escritorio, 6 puntos, 17 capas, foto y 3D, división, opacidad, enlace y navegación al corte y mapa verificados.')
}finally{
  await browser?.close()
  await server.close()
}
