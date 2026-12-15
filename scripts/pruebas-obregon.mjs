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
  const page=await browser.newPage({viewport:{width:440,height:956},hasTouch:true})
  const errores=[]
  page.on('pageerror',err=>errores.push(err.message))
  page.on('response',r=>{if(r.status()>=400)errores.push([r.status(),new URL(r.url()).pathname])})
  page.setDefaultTimeout(120000)
  const pulsa=id=>page.locator('#'+id).click()
  const query=()=>new URL(page.url()).searchParams
  const ver=async()=>{
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
    const bytes=await page.screenshot({clip:{x:0,y:175,width:440,height:600}})
    return createHash('sha256').update(bytes).digest('hex')
  }
  await page.goto(host+'recorrido/obregon/')
  await page.waitForSelector('#espera',{state:'hidden'})
  assert.equal(query().get('p'),'P10')
  assert.equal(query().get('vista'),'proyecto')
  assert.equal(await page.locator('#lista input:checked').count(),17)
  const calle=await ver()
  await pulsa('foto')
  assert.notEqual(await ver(),calle)
  await pulsa('doble')
  await page.locator('#limite').press('ArrowLeft')
  assert.equal(query().get('corte'),'49')
  await pulsa('proyecto')
  await pulsa('abrir')
  await page.locator('#opacidad').press('Home')
  assert.equal(query().get('fondo'),'0')
  await pulsa('ninguna')
  await pulsa('cerrar')
  const vacia=await ver()
  assert.notEqual(vacia,calle)
  // Las 17 capas activan grupos distintos, incluso al encenderlas por separado.
  // En P10 algunas piezas quedan detrás de la cámara o fuera del campo móvil.
  for(const {id} of LAYERS){
    await page.evaluate(id=>{
      const input=document.querySelector('input[value="'+id+'"]')
      input.click()
    },id)
    assert.equal(query().get('capas'),id)
    if(['solar','arboles','piso','luces','huellas'].includes(id))assert.notEqual(await ver(),vacia,id)
    await page.evaluate(()=>document.getElementById('ninguna').click())
  }
  await pulsa('abrir')
  await pulsa('sombra')
  await pulsa('cerrar')
  const seleccion=query().get('capas')
  assert.equal(seleccion.split(',').length,4)
  for(const id of ['previo','previo','proximo','proximo','proximo','proximo','proximo']){
    await pulsa(id)
    await page.waitForFunction(()=>!document.querySelector('#proximo').hidden)
  }
  assert.equal(query().get('p'),'P11a')
  await pulsa('luz')
  await pulsa('foto')
  await page.waitForSelector('#espera',{state:'hidden'})
  await pulsa('proyecto')
  assert.equal(query().get('luz'),'tarde')
  assert.equal(query().get('capas'),seleccion)
  await page.setViewportSize({width:1280,height:800})
  await page.reload()
  await page.waitForSelector('#espera',{state:'hidden'})
  assert.equal(query().get('p'),'P11a')
  assert.equal(await page.locator('#lista input:checked').count(),4)
  await pulsa('corte')
  await page.waitForSelector('#controls input:checked',{state:'attached'})
  assert.equal(await page.locator('#controls input:checked').count(),4)
  assert.equal(new URL(await page.locator('#obregon3d').evaluate(a=>a.href)).searchParams.get('capas'),seleccion)
  assert.deepEqual(errores,[])
  console.log('Obregón · móvil, escritorio, 6 puntos, 17 capas, foto y 3D, división, opacidad y enlace al corte verificados.')
}finally{
  await browser?.close()
  await server.close()
}
