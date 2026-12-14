// Láminas del propio modelo. Después del build, requiere Chromium y Playwright.
// No se cargan fotos, iframes ni recursos de terceros.
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../herramientas/simulador/package.json',import.meta.url))('playwright')
const outDir=resolve(process.argv[2]||'dist')
const destino=resolve(process.argv[3]||'tmp/pac/laminas')
const {unidades,camaras,piloto,pilotoOrdinal}=JSON.parse(await readFile(join(outDir,'recorrido/camaras-pac.json')))
const indice=new Map(camaras.map(c=>[c.id,c]))
const casos=[{clave:'piloto',...indice.get(piloto)},{clave:'ordinal',...indice.get(pilotoOrdinal)},
 ...unidades.map(u=>({...indice.get(u.camara),clave:'U'+u.numero,heading:u.heading,pitch:u.pitch}))]
await mkdir(destino,{recursive:true})
const server=await preview({configFile:false,base:'/',build:{outDir},preview:{host:'127.0.0.1',port:0,open:false}})
const origen='http://127.0.0.1:'+server.httpServer.address().port
let b
try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-webgl','--no-sandbox']})
 const p=await b.newPage({viewport:{width:960,height:940}})
 const errores=[]
 p.on('pageerror',e=>errores.push(e.message))
 await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!==origen)return r.abort()
   if(u.pathname==='/recorrido/laminas.html')return r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><style>body{margin:0}canvas{display:block}</style>'})
   if(/\.jpg|embed-web|panorama/.test(u.pathname))throw Error('No se solicitó fotografía')
   return r.continue()
 })
 await p.goto(origen+'/recorrido/laminas.html')
 await p.evaluate(async()=>{
   const {iniciarLigera}=await import('./calle-ligera.js')
   globalThis.capas=[]
   for(const value of ['previa','calle']){
     const c=document.createElement('canvas')
     document.body.append(c)
     const paint=c.getContext('2d',{alpha:false}),put=paint.putImageData.bind(paint)
     const capa={c,value,go:await iniciarLigera(c,{value},()=>{},new AbortController().signal,true)}
     paint.putImageData=(...args)=>{put(...args);capa.pintado?.()}
     globalThis.capas.push(capa)
   }
 })
 for(const cam of casos){
   assert.ok(cam.modelo,cam.clave)
   const items=await p.evaluate(async c=>{
     const ancho=c.clave.startsWith('U')?512:960,alto=c.clave.startsWith('U')?320:540
     return Promise.all(globalThis.capas.map(async capa=>{
       const n=capa.c
       n.style.width=ancho+'px';n.style.height=alto+'px'
       await new Promise((ok,fail)=>{
         const timer=setTimeout(()=>fail(Error('Dibujo incompleto '+c.clave)),12000)
         capa.pintado=()=>{
           if(n.width===ancho&&n.height===alto){clearTimeout(timer);capa.pintado=null;ok()}
         }
         capa.go(c.modelo,c.heading,c)
       })
       return [capa.value,n.toDataURL('image/webp',.84).split(',')[1]]
     }))
   },cam)
   for(const [id,d] of items)await writeFile(join(destino,cam.clave+'-'+id+'.webp'),Buffer.from(d,'base64'))
   if(!cam.clave.startsWith('U')||Number(cam.clave.slice(1))%20===0)console.log(cam.clave,cam.id,cam.heading,cam.pitch,cam.fov)
 }
 assert.deepEqual(errores,[])
 await writeFile(join(destino,'poses.json'),JSON.stringify(casos.map(({clave,id,modelo,heading,pitch,fov})=>({clave,id,modelo,heading,pitch,fov})),null,2))
 console.log(casos.length+' pares de modelos reproducidos sin fotografía')
}finally{await b?.close();await server.close()}
