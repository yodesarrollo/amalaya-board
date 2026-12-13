import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {AREAS,STATUS,SECTIONS,PORTAL_REVIEW_DATE,PORTAL_BASE_COMMIT,availableSections,resolveSection,PUBLIC_SECTIONS} from '../src/portal-model.js'
const data={Conocimientos:[],Finanzas_Lineas:[],Metas:[]}
const ids=x=>x.map(s=>s.id)
assert.deepEqual(ids(availableSections({role:'inversionista',data,models:true})),['reporte'],'El inversionista conserva sólo Reporte')
for(const role of ['admin','master','editor'])assert.ok(ids(availableSections({role,data})).includes('plan'))
for(const role of ['visor','demo'])assert.ok(!ids(availableSections({role,data})).includes('plan'))
assert.ok(!ids(availableSections({role:'admin',data})).includes('modelos'))
assert.ok(ids(availableSections({role:'admin',data,models:true})).includes('modelos'))
for(const id of ['recintos','finanzas','plan'])assert.ok(!ids(availableSections({role:'admin',data:{}})).includes(id),'No ofrece una vista sin su contrato de datos')
const publicSections=availableSections({publicMode:true});assert.deepEqual(ids(publicSections),PUBLIC_SECTIONS)
assert.ok(!ids(publicSections).includes('finanzas'));assert.ok(!ids(publicSections).includes('reporte'))
for(const id of ids(publicSections))assert.equal(resolveSection(id,publicSections),id)
assert.equal(resolveSection('recintos',publicSections),'mapa');assert.equal(resolveSection('javascript:alert(1)',publicSections),'mapa')
assert.equal(new Set(AREAS.map(a=>a.id)).size,AREAS.length)
for(const a of AREAS){assert.ok(STATUS[a.status]);assert.ok(a.data.length>0);assert.ok(a.source&&a.source.length>0,`falta fuente en área ${a.id}`);assert.ok(a.ready.length>0);assert.ok(a.next.length>0);assert.ok(SECTIONS.some(s=>s.id===a.section));for(const id of a.connects)assert.ok(AREAS.some(x=>x.id===id))}
assert.equal(AREAS.find(a=>a.id==='conexiones').status,'pending')
assert.equal(PORTAL_REVIEW_DATE,'13 diciembre 2026','PORTAL_REVIEW_DATE debe reflejar el corte 13 diciembre 2026')
assert.equal(PORTAL_BASE_COMMIT,'m8-corte-final-2026-12-11')
assert.equal(SECTIONS.length,14,'SECTIONS debe conservar sus 14 IDs')
const textoAreas=id=>JSON.stringify(AREAS.find(a=>a.id===id))
assert.ok(textoAreas('recintos').includes('2,442 m²')&&textoAreas('recintos').includes('agenda diurna'),'recintos debe incluir ficha del Foro y agenda diurna')
assert.ok(textoAreas('finanzas').includes('+34.9%')&&textoAreas('reporte').includes('+34.9%'),'finanzas y reporte deben incluir impacto por corredor +34.9%')
assert.ok(textoAreas('reporte').includes('26 ilustraciones V1'),'reporte debe incluir presentación con 26 ilustraciones V1')
assert.ok(textoAreas('territorio').includes('Presets')&&textoAreas('plan').includes('Resumen')&&textoAreas('equipo').includes('Ctrl+K'),'AREAS debe reflejar Resumen, Buscador y Presets UX P1')
const sistemaSrc=readFileSync(new URL('../src/componentes/SistemaPortal.jsx',import.meta.url),'utf8')
assert.ok(!sistemaSrc.includes('20 octubre 2026'),'SistemaPortal.jsx no debe conservar la fecha obsoleta')
assert.ok(sistemaSrc.includes('PORTAL_REVIEW_DATE')&&sistemaSrc.includes('area.source'))

const ayudaSrc=readFileSync(new URL('../src/componentes/AyudaPantalla.jsx',import.meta.url),'utf8')
try{
  const esbuild=await import('esbuild')
  const out=esbuild.transformSync(ayudaSrc,{loader:'jsx',jsx:'automatic',format:'esm'})
  assert.ok(out.code&&out.code.length>0,'AyudaPantalla.jsx debe compilar limpio con esbuild')
}catch(err){
  if(err?.code!=='ERR_MODULE_NOT_FOUND'&&err?.code!=='MODULE_NOT_FOUND')throw err
}
const ayudaMatch=ayudaSrc.match(/export const AYUDA_PANTALLA\s*=\s*(\{[\s\S]*?\n\})/)
assert.ok(ayudaMatch,'Debe existir export const AYUDA_PANTALLA en AyudaPantalla.jsx')
const AYUDA_PANTALLA=vm.runInNewContext(`(${ayudaMatch[1]})`,{},{timeout:500})
for(const key of ['resumen','presentacion','predios','mapa','recintos','finanzas','reporte','plan','ayuda']){
  const item=AYUDA_PANTALLA[key]
  assert.ok(item&&typeof item.titulo==='string'&&item.titulo.length>0,`Falta título de ayuda para ${key}`)
  assert.ok(Array.isArray(item.lineas)&&item.lineas.length>=1,`Faltan líneas de ayuda para ${key}`)
}
const textoAyuda=key=>AYUDA_PANTALLA[key].lineas.join(' ')
assert.match(textoAyuda('resumen'),/hitos/i)
assert.match(textoAyuda('resumen'),/pendiente principal/i)
assert.match(textoAyuda('resumen'),/última sección/i)
for(const tok of ['Ilustración V1','Esquema técnico','Conjunto','Corte','Activación','1','2','3','←','→','Mapa','Guion']){
  assert.ok(textoAyuda('presentacion').includes(tok),`Ayuda de presentacion debe mencionar "${tok}"`)
}
assert.match(textoAyuda('predios'),/Calculadora Residual/i)
assert.match(textoAyuda('predios'),/filtr/i)
assert.match(textoAyuda('predios'),/admin.*master/i)
assert.match(textoAyuda('predios'),/público/i)
assert.match(textoAyuda('mapa'),/presets/i)
assert.ok(textoAyuda('mapa').includes('Ctrl+K'),'Ayuda de mapa debe mencionar Ctrl+K')
assert.ok(textoAyuda('recintos').includes('2,442 m² · 1,428/952'),'Ayuda de recintos debe mencionar Ficha Técnica del Foro')
assert.match(textoAyuda('recintos'),/agenda diurna/i)

const portalModelSrc=readFileSync(new URL('../src/portal-model.js',import.meta.url),'utf8')
const hash16=s=>createHash('sha256').update(s).digest('hex').slice(0,16)
const digestsProhibidos=new Set([
  '1507e991ed63ae16','ccd3fbe81fa3a5a0','f2b813e6b9df9b38','ba9ccef5409ef277',
  'e9db363b9bbfbc97','f6166b45feca480d','8284b92531032782','74ccf63e6510aade',
])
for(const [rel,src] of [['AyudaPantalla.jsx',ayudaSrc],['portal-model.js',portalModelSrc]]){
  const lower=src.toLowerCase()
  const tokens=lower.match(/[a-z0-9_]+/g)||[]
  const words=lower.match(/[a-z]+/g)||[]
  const bigrams=words.slice(0,-1).map((w,i)=>`${w} ${words[i+1]}`)
  const urls=(lower.match(/[a-z0-9.-]+\.[a-z]{2,}\/[a-z0-9_/-]+/g)||[]).map(u=>u.split('/').slice(0,2).join('/'))
  for(const c of [...tokens,...bigrams,...urls]){
    assert.equal(digestsProhibidos.has(hash16(c)),false,`${rel} no debe exponer dato privado (${hash16(c)})`)
  }
}
console.log('Portal: roles, disponibilidad por datos/flag, rutas públicas, resolución segura, ayuda contextual UX-27 y mapa con dependencias verificadas.')
