import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {THEMES,LAYERS,sequence,decode,encode} from '../public/capas/model.js'
import { urlTablero } from '../public/vista-territorio.js'
import { cambiarVista, origenVisor, vistaActual, actualizarEnlace } from '../src/rutasTerritorio.js'
import {scene} from '../public/capas/scene.js'
assert.equal(new Set(LAYERS.map(x=>x.id)).size,17)
const svg=scene()
for(const l of LAYERS){assert.ok(THEMES.some(t=>t.id===l.theme));assert.ok(l.note.length>40);assert.equal(svg.split(`data-layer="${l.id}"`).length,2)}
assert.equal(sequence('arte','tema').length,5)
assert.equal(sequence('arte','acumulativo').length,9)
assert.equal(sequence('todo','tema').length,17)
const s={layers:['piso','arboles','piso','evil'],background:'croquis',theme:'urbanismo',mode:'tema'}
assert.deepEqual(decode('#'+encode(s)),{...s,layers:['piso','arboles']})
assert.deepEqual(decode('#capas=<script>,solar,solar&fondo=javascript:alert(1)&tema=bad'),{layers:['solar'],background:'croquis',theme:'todo',mode:'tema'})
const acceso=readFileSync('src/componentes/Acceso.jsx','utf8')
assert.match(acceso,/section==='capas'\) && <TerritorioTablero/)
assert.match(readFileSync('src/App.jsx','utf8'),/seccion==='capas'\) && <TerritorioTablero/)
// El mapa público reutiliza la experiencia original del tablero, sin un visor alternativo.
assert.match(acceso,/import\('\.\/Mapa\.jsx'\)/)
assert.match(acceso,/section==='mapa'[\s\S]*?<TerritorioTablero[\s\S]*?<Mapa\s*\/>/)
console.log('Capas: independencia, secuencia por tema/acumulativa, URL segura y entrada pública verificados.')
assert.match(svg, /corte transversal vial/i)
assert.match(svg, /assets\/transversal\/base\.png/)
assert.doesNotMatch(svg, /matrix\(|corte-base\.png|assets\/solar\.png/)
assert.equal((svg.match(/data-guide=/g)||[]).length,3)
assert.ok(svg.includes('data-road-object'))

const entryHtml=readFileSync('index.html','utf8')
assert.doesNotMatch(entryHtml, /location\.replace/)
const drawingHtml=readFileSync('public/capas/index.html','utf8')
assert.ok(drawingHtml.includes('class="scene-fallback"'))
assert.ok(drawingHtml.includes('href="../?seccion=mapa"'))
assert.ok(entryHtml.includes('href="/amalaya-board/?seccion=capas"'))

// Las ligas antiguas vuelven al tablero, sin copiar identificadores de sesión.
const url = new URL(urlTablero('calles', 'integrado=1&calle=chihuahua&tramo=foro&p=P04a&h=87.35&vista=doble&t=privado&espacio=E-001'))
assert.equal(vistaActual(url),'calles')
assert.equal(url.search, '?seccion=mapa&pasaje=1&calle=chihuahua&tramo=foro&p=P04a&vista=doble&h=87.35')
assert.equal(new URL(urlTablero('capas','t=privado','#capas=solar&t=privado')).hash,'#capas=solar')
const memoria = {}
function ir(id,punto) {
  cambiarVista(url, id, memoria, punto)
  url.searchParams.set('seccion', id==='calles' ? 'mapa' : id)
  assert.equal(vistaActual(url), id)
}
ir('capas')
assert.deepEqual(decode(url.hash).layers, sequence('todo'))
assert.equal(actualizarEnlace(url,{tipo:'amalaya:vista-calle',query:'calle=otra'}),false)
assert.ok(actualizarEnlace(url,{tipo:'amalaya:vista-corte',hash:'#capas=arboles,solar&tema=todo&t=privado'}))
assert.ok(!url.href.includes('privado'))
ir('calles')
assert.equal(url.searchParams.get('capas'),'arboles,solar')
assert.equal(url.searchParams.get('h'),'87.35')
assert.equal(url.searchParams.get('p'),'P04a')
assert.equal(url.searchParams.get('vista'),'doble')
assert.ok(actualizarEnlace(url,{tipo:'amalaya:vista-calle',query:'p=P05&calle=chihuahua&tramo=foro&capas=&token=privado'}))
ir('mapa')
assert.equal(url.search,'?seccion=mapa')
assert.equal(url.hash,'')
ir('capas')
assert.equal(url.hash.includes('capas=&'), true)
ir('calles')
assert.equal(url.searchParams.get('capas'),'')
assert.equal(url.searchParams.get('p'),'P05')
url.searchParams.set('t','privado')
assert.ok(!origenVisor(url.href,'calles').includes('privado'))
ir('mapa')
ir('calles',{calle:'obregon',tramo:'frente',p:'P10',vista:'doble'})
assert.equal(url.searchParams.get('p'),'P10')
assert.equal(url.searchParams.has('plano'),false)
assert.equal(url.searchParams.has('h'),false)
console.log('Tablero único, enlaces anteriores, estación, cámara y selección de capas verificados.')
