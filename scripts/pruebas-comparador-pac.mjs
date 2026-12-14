// Con Playwright instalado en herramientas/simulador. No solicita datos a Google.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { preview } from 'vite'
const require = createRequire(new URL('../herramientas/simulador/package.json', import.meta.url))
const { chromium } = require('playwright')
const outDir = resolve(process.argv[2] || 'dist')
const base='/amalaya-board/'
const {camaras,unidades,piloto}=JSON.parse(readFileSync(resolve(outDir,'recorrido/camaras-pac.json')))
const centrosFoto=new Map([
  ['S0077','29.0776558,-110.9492855'],
  ['S0303','29.0740415,-110.9557756'],
  ['S0297','29.073868,-110.9560153'],
  ['S0294','29.0736006,-110.9559712'],
  ['S0293','29.0735103,-110.9559369'],
  ['S0266','29.0734951,-110.9557601'],
])
const norte=new Map([
  ['G35-1','sKR9Q0jid_XKpbOKJuGXqg'],['G35-2','jo3ul4W3tW__RHPf9mK7PA'],
  ['G35-3','--e58zPqv6jkX0m_FTvzpg'],['G35-4','CSy69vcS4d-7VLAL2pZf9A']
])
const entrada=camaras.find(c=>c.id===piloto)
const server=await preview({configFile:false,base,build:{outDir},preview:{host:'127.0.0.1',port:0,open:false}})
const origen='http://127.0.0.1:'+server.httpServer.address().port
const ruta=origen+base+'recorrido/'
let b
try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.CHROMIUM_PATH||undefined,args:['--disable-webgl','--no-sandbox']})
  for(const [width,height] of [[440,956],[1280,800],[320,700]]){
    const p=await b.newPage({viewport:{width,height},acceptDownloads:true})
    const errores=[], solicitudes=[]
    p.setDefaultTimeout(20000)
    await p.addInitScript(()=>{
      const put=CanvasRenderingContext2D.prototype.putImageData
      CanvasRenderingContext2D.prototype.putImageData=function(...args){
        const r=put.apply(this,args)
        if(this.canvas.id==='modelo3d')window.ultimoCuadro=performance.now()
        return r
      }
    })
    p.on('pageerror',e=>errores.push(e.message))
    await p.route('**/*',r=>{
      const u=new URL(r.request().url())
      if(u.origin===origen){
        if(u.pathname.endsWith('/embed-web.json'))return r.fulfill({json:{embed:'AIza'+'x'.repeat(35)}})
        return r.continue()
      }
      if(u.origin==='https://www.google.com'&&u.pathname==='/maps/embed/v1/streetview'){
        solicitudes.push(u.searchParams)
        return r.fulfill({contentType:'text/html',body:'<body>Comprobación de URL, sin imagen</body>'})
      }
      return r.abort()
    })
    const url=k=>new URL(p.url()).searchParams.get(k)
    const abrir=async busqueda=>{
      await p.goto(ruta+'comparar.html?'+busqueda)
      await p.waitForSelector('#punto option',{state:'attached'})
    }
    const listo=async()=>{
      await p.waitForFunction(()=>document.querySelector('#sinModelo')?.hidden&&document.querySelector('#sinFoto')?.hidden)
      // El sombreado inicial puede superar 430 ms bajo carga simultánea.
      await p.waitForTimeout(300)
      await p.waitForFunction(()=>{
        const n=document.querySelector('#modelo3d')
        return n.width===n.clientWidth&&n.height===n.clientHeight&&performance.now()-window.ultimoCuadro>185
      })
    }
    const firma=()=>p.evaluate(()=>['pano','modelo3d'].map(id=>{
      const a=document.getElementById(id)
      const d=a.getContext('2d').getImageData(0,0,a.width,a.height).data
      let v=5381
      for(let j=0;j<d.length;j+=401)v=(Math.imul(v,33)^d[j])>>>0
      return v
    }))
    const cabe=async()=>{
      const d=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight])
      assert.ok(d[0]<=width&&d[1]<=height,'desborde '+d+' vs '+[width,height])
    }
    await p.goto(ruta+'sitios.html?vista=3d&r=R-001&p='+entrada.archivo)
    await p.waitForFunction(()=>!!document.querySelector('#cotejo').onclick)
    await cabe()
    await Promise.all([p.waitForURL(u=>u.pathname.endsWith('/comparar.html')),p.click('#cotejo')])
    await listo()
    assert.equal(url('id'),piloto)
    assert.equal(url('grupo'),'R-001')
    assert.equal(+url('h'),entrada.heading)
    await cabe()
    const marcos=await p.locator('.marco').evaluateAll(xs=>xs.map(e=>[e.clientWidth,e.clientHeight]))
    assert.ok(marcos[0].every((n,i)=>Math.abs(n-marcos[1][i])<=1),JSON.stringify(marcos))
    const inicial=await firma()
    for(const n of ['#pano','#modelo3d']){
      const prev=await firma()
      const rect=await p.locator(n).boundingBox()
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2
      await p.mouse.move(x,y);await p.mouse.down()
      await p.mouse.move(x-55,y+18,{steps:3});await p.mouse.up()
      await listo()
      const post=await firma()
      assert.ok(post.every((x,i)=>x!==prev[i]),'Ambas vistas deben reaccionar a '+n)
    }
    const h=url('h')
    await p.click('#alternar');assert.equal(url('vista'),'foto')
    await p.click('#alternar');assert.equal(url('vista'),'modelo')
    assert.equal(url('h'),h)
    await p.click('#doble');await p.click('#centrar');await listo()
    assert.deepEqual(await firma(),inicial)
    await p.selectOption('#version','previa');await listo()
    const anterior=await firma()
    assert.equal(anterior[0],inicial[0]);assert.notEqual(anterior[1],inicial[1])
    await p.selectOption('#version','propuesta');await listo()
    assert.notEqual((await firma())[1],inicial[1])
    await p.selectOption('#version','calle');await listo()
    assert.deepEqual(await firma(),inicial)
    await p.click('#prev');await listo();assert.equal(url('id'),'R-001/P13')
    await p.click('#next');await listo();assert.equal(url('id'),piloto)
    await p.click('#ficha')
    await p.selectOption('#estado','rojo');await p.fill('#nota','Repetir el eje del piloto')
    await p.click('#guardar')
    const [d]=await Promise.all([p.waitForEvent('download'),p.click('#exportar')])
    const [nota]=JSON.parse(readFileSync(await d.path()))
    assert.equal(nota.referencia,entrada.archivo);assert.equal(nota.estado,'rojo');assert.equal(nota.repetir,p.url())
    await p.click('#cerrar');await p.selectOption('#fuente','google')
    await p.waitForFunction(()=>document.querySelector('iframe').src.includes('pano='))
    await p.click('#giroD')
    await p.waitForTimeout(180)
    assert.equal(solicitudes.at(-1).get('pano'),entrada.pano)
    assert.equal(solicitudes.at(-1).get('heading'),url('h'))
    await p.click('#ficha')
    assert.ok(await p.locator('option[value=verde]').evaluate(e=>e.disabled))
    await p.click('#cerrar')
    await Promise.all([p.waitForURL(u=>u.pathname.endsWith('/sitios.html')),p.click('#volver')])
    // La URL cambia antes de que red.json restaure el punto. Navegar a P014
    // en ese intervalo abortaba la petición e impedía comprobar el regreso.
    await p.waitForFunction(()=>!!document.querySelector('#cotejo')?.onclick)
    assert.equal(url('p'),entrada.archivo)
    assert.equal(url('r'),'R-001')
    assert.equal(url('vista'),'3d')
    await abrir('id=P014')
    await p.waitForSelector('#sinFoto:visible')
    await p.click('#ficha')
    assert.ok(await p.locator('option[value=verde]').evaluate(e=>e.disabled))
    await p.click('#cerrar')
    await abrir('id=U124')
    assert.equal(await p.locator('#punto option').count(),unidades.length)
    await listo()
    assert.equal(url('id'),'U124')
    await cabe()
    await p.selectOption('#angulo','1')
    assert.equal(url('toma'),'1')
    await p.reload()
    await p.waitForFunction(()=>document.querySelector('#angulo').value==='1')
    assert.equal(url('id'),'U124')
    await p.selectOption('#angulo','0')
    await listo()
    await p.selectOption('#grupo','pares')
    assert.equal(await p.locator('#punto option').count(),camaras.filter(c=>c.modelo&&c.pano).length)
    await p.goto(ruta+'sitios.html?mapa=sitios&p=S1089')
    await p.waitForFunction(()=>document.querySelector('#calle').textContent==='Fachada 3D')
    await Promise.all([p.waitForURL(u=>u.pathname.endsWith('/comparar.html')),p.click('#calle')])
    await p.waitForFunction(()=>document.querySelector('#sinModelo').hidden)
    assert.equal(url('grupo'),'fachadas')
    assert.equal(url('id'),'S1089')
    assert.equal(url('vista'),'modelo')
    assert.equal(url('h'),'347')
    assert.equal(await p.locator('#punto option').count(),426)
    assert.match(await p.locator('#aviso').innerText(),/Vista fija/)
    await p.click('#doble')
    await listo()
    await p.selectOption('#grupo','sitios')
    await listo()
    assert.equal(url('id'),'S1089')
    assert.equal(await p.locator('#punto option').count(),1165)
    await cabe()
    await abrir('grupo=cuadras&id=S0031&vista=doble&fuente=google')
    await listo()
    assert.equal(await p.locator('#punto option').count(),54)
    assert.equal(url('id'),'S0031')
    for(const [i,[id,h,cuadra,pitch=3]] of [
      ['S0427',32,'C08'],['S0428',335,'C08'],['S0481',126,'C08'],
      ['S0031',83,'C42'],['S0061',355,'C42'],['S0054',266,'C42'],
      ['S0859',264,'C76'],['S0858',239,'C76'],['S0401',86,'C76'],['S0402',72,'C76'],
      ['G35-1',84,'C35',5],['G35-2',84,'C35',7],['G35-3',35,'C35',5],
      ['G35-4',355,'C35',13],['S0048',86,'C44',3],['S0050',115,'C44',3],
      ['S0075',8,'C45',5],['S0077',7,'C45',11],['S0078',7,'C45',3],
      ['S0079',7,'C45',4],['S0082',7,'C45',5],['S0085',311,'C45',5],
      ['S0344',173,'C68',3],['S0914',264,'C68',4],['S0237',354,'C68',3],
      ['S1018',85,'C68',3],['S0339',182,'C69',6],['S0340',219,'C69',7],
      ['S1017',261,'C69',6],['S1019',265,'C69',7],['S1021',265,'C69',10],
      ['S0622',355,'C69',6],['S0303',209,'C74',10],['S0297',98,'C74',14],
      ['S0294',83,'C74',11],['S0293',42,'C74',9],['S0266',11,'C74',10],
      ['S0970',6,'C44',2],['S0973',329,'C44',3],['S0029',261,'C44',3],
      ['S0046',80,'C44',3],['S0232',139,'C70',7],['S1158',174,'C70',7],
      ['S1161',174,'C70',6],['S1163',174,'C70',10],['S0927',264,'C70',6],
      ['S0839',354,'C70',4],['S0840',145,'C73',9],['S0838',174,'C73',4],
      ['S0836',174,'C73',6],['S1022',30,'C73',5],['S1024',354,'C73',4],
      ['S1025',354,'C73',3],['S1028',354,'C73',3],
    ].entries()){
      await p.selectOption('#punto',String(i))
      await listo()
      assert.equal(url('id'),id)
      const mapa=new URL(await p.locator('#maps').getAttribute('href'))
      const fuente=new URL(await p.locator('iframe').getAttribute('src'))
      if(centrosFoto.has(id))assert.equal(mapa.searchParams.get('viewpoint'),centrosFoto.get(id),id)
      for(const vista of [mapa,fuente]){
        assert.equal(vista.searchParams.get('pano'),norte.get(id)||camaras.find(c=>c.id===id).pano)
        assert.equal(vista.searchParams.get('heading'),String(h))
        assert.equal(vista.searchParams.get('pitch'),String(pitch))
        assert.equal(vista.searchParams.get('fov'),'85')
      }
      assert.equal(url('h'),String(h))
      assert.equal(new URL(await p.locator('#volver').getAttribute('href'),p.url()).searchParams.get('cuadra'),cuadra)
      await cabe()
    }
    await p.reload()
    await listo()
    assert.equal(url('grupo'),'cuadras')
    assert.equal(url('id'),'S1028')
    assert.deepEqual(errores,[])
    await p.close()
    console.log(width+'×'+height+' OK · entrada, proyección, arrastres, versiones, retorno, exportación, URL Embed simulada, P014 sin foto, 139 unidades, 512 pares, 426 vistas fijas, 4 referencias al norte y 54 cotejos de calle.')
  }
}finally{await b?.close();await server.close()}
