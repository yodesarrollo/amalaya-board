#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { areasDisponibles } from '../src/areas-tablero.js'
import { availableSections, SECTIONS } from '../src/portal-model.js'
import { distribuirRotulos } from '../src/rotulos-mapa.js'
import { accesos } from '../src/accesos-calles.js'
import { calles } from '../public/recorrido/obregon/tramos.js'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8')

let aserciones = 0
function verificar(descripcion, fn) {
  fn()
  console.log(`  ✓ ${descripcion}`)
}
function comprobar(condicion, mensaje) {
  aserciones++
  assert.ok(condicion, mensaje)
}
function igual(actual, esperado, mensaje) {
  aserciones++
  assert.equal(actual, esperado, mensaje)
}

function extraerBloqueLlaves(texto, indiceInicio) {
  const apertura = texto.indexOf('{', indiceInicio)
  if (apertura === -1) return ''
  let nivel = 0
  for (let i = apertura; i < texto.length; i++) {
    if (texto[i] === '{') nivel++
    else if (texto[i] === '}') {
      nivel--
      if (nivel === 0) return texto.slice(apertura + 1, i)
    }
  }
  return ''
}

console.log('M9-04 — navegación móvil 3D y desbordamientos')

// 1. RecorridoPortal.jsx acota .tour-progress > i entre 0 y 100 %
const recorridoPortal = leer('src/componentes/RecorridoPortal.jsx')
verificar('RecorridoPortal.jsx acota .tour-progress > i en [0, 100] % (evita 500 % cuando routes está vacío)', () => {
  const match = recorridoPortal.match(/className="tour-progress"[^>]*><i style=\{\{width:`\$\{([^`]+)\}%`\}\}\/>/)
  comprobar(Boolean(match), 'Debe existir la barra .tour-progress > i con ancho porcentual en RecorridoPortal.jsx')
  const expresion = match[1]
  comprobar(expresion.includes('Math.min(100'), 'El cálculo de ancho debe acotar el techo a 100 %')
  comprobar(expresion.includes('Math.max(0'), 'El cálculo de ancho debe acotar el piso a 0 %')

  const calcularAncho = vm.runInNewContext(`(route, index) => (${expresion})`, {}, { timeout: 500 })
  igual(calcularAncho(undefined, 4), 0, 'Con routes vacío (route undefined) e index=4 debe devolver 0 % en lugar de 500 %')
  igual(calcularAncho({ puntos: [] }, 4), 0, 'Con puntos vacío e index=4 debe devolver 0 %')

  const ruta14 = { puntos: Array.from({ length: 14 }, (_, i) => ({ id: `P${i}` })) }
  const anchoInicial = calcularAncho(ruta14, 4)
  comprobar(anchoInicial > 35 && anchoInicial < 36, `En ruta de 14 puntos e index=4 debe quedar ~35.7 %, no ${anchoInicial}`)
  igual(calcularAncho(ruta14, 13), 100, 'En el último punto debe marcar exactamente 100 %')
  igual(calcularAncho(ruta14, 99), 100, 'Con índice fuera de rango superior nunca excede 100 %')
  igual(calcularAncho(ruta14, -5), 0, 'Con índice negativo nunca baja de 0 %')
})

// 2. src/recorrido.css protege .tour-progress y mantiene soporte móvil @media(max-width:760px)
const recorridoCss = leer('src/recorrido.css')
verificar('src/recorrido.css contiene .tour-progress con overflow:hidden y @media(max-width:760px)', () => {
  const reglaProgreso = recorridoCss.match(/\.tour-progress\s*\{([^}]+)\}/)
  comprobar(Boolean(reglaProgreso), 'Debe existir la regla .tour-progress en src/recorrido.css')
  comprobar(/overflow\s*:\s*hidden/i.test(reglaProgreso[1]), '.tour-progress debe declarar overflow:hidden')

  const medias = [...recorridoCss.matchAll(/@media\s*\(\s*max-width\s*:\s*760px\s*\)/g)]
  comprobar(medias.length >= 2, 'src/recorrido.css debe mantener reglas @media(max-width:760px) para tour y barra pública')
  const bloquePrincipal = extraerBloqueLlaves(recorridoCss, medias[0].index)
  comprobar(bloquePrincipal.includes('.tour-controls'), '@media(max-width:760px) debe adaptar .tour-controls en móvil')
  comprobar(recorridoCss.includes('.public-nav'), 'src/recorrido.css debe estilizar .public-nav para el regreso al portal')
})

// 3. public/recorrido/index.html evita recorte en 440 px sin GPU (panorama-ligero.js)
const recorridoHtml = leer('public/recorrido/index.html')
const panoramaLigero = leer('public/recorrido/panorama-ligero.js')
verificar('public/recorrido/index.html adapta .slider en @media (max-width:760px) sin recorte a 440 px', () => {
  const mediaMatch = recorridoHtml.match(/@media\s*\(\s*max-width\s*:\s*760px\s*\)\s*\{/)
  comprobar(Boolean(mediaMatch), 'Debe existir @media (max-width:760px) en public/recorrido/index.html')
  const bloqueMedia = extraerBloqueLlaves(recorridoHtml, mediaMatch.index)

  const reglaSlider = bloqueMedia.match(/\.slider\s*\{([^}]+)\}/)
  comprobar(Boolean(reglaSlider), 'Debe existir .slider dentro de @media (max-width:760px)')
  comprobar(/box-sizing\s*:\s*border-box/i.test(reglaSlider[1]), '.slider móvil debe usar box-sizing:border-box')
  comprobar(/width\s*:\s*calc\(100vw\s*-\s*24px\)/i.test(reglaSlider[1]), '.slider móvil debe usar ancho fluido calc(100vw - 24px)')
  comprobar(/flex-wrap\s*:\s*wrap/i.test(reglaSlider[1]), '.slider móvil debe permitir flex-wrap:wrap')

  const reglaInput = bloqueMedia.match(/\.slider\s+input\s*\{([^}]+)\}/)
  comprobar(Boolean(reglaInput), 'Debe existir .slider input dentro de @media (max-width:760px)')
  comprobar(/min-width\s*:\s*0/i.test(reglaInput[1]), '.slider input móvil debe permitir min-width:0')
  comprobar(/width\s*:\s*80px/i.test(reglaInput[1]), '.slider input móvil debe fijar width:80px')

  const reglaEst = bloqueMedia.match(/\.slider\s+\.est\s*\{([^}]+)\}/)
  comprobar(Boolean(reglaEst), 'Debe existir .slider .est dentro de @media (max-width:760px)')
  comprobar(/white-space\s*:\s*normal/i.test(reglaEst[1]), '.slider .est móvil debe permitir salto de línea (white-space:normal)')
  comprobar(/width\s*:\s*100%/i.test(reglaEst[1]), '.slider .est móvil debe ocupar width:100%')
  comprobar(/text-align\s*:\s*center/i.test(reglaEst[1]), '.slider .est móvil debe centrar el texto')

  comprobar(recorridoHtml.includes('./panorama-ligero.js'), 'public/recorrido/index.html debe cargar panorama-ligero.js sin WebGL')
  comprobar(panoramaLigero.includes('export async function iniciarPanoramaLigero'), 'panorama-ligero.js debe exportar iniciarPanoramaLigero')
})

// 4. Mismas cuatro áreas, controles y permisos en escritorio y móvil.
const portalShell = leer('src/componentes/PortalShell.jsx')
const acceso = leer('src/componentes/Acceso.jsx')
const barra = leer('src/componentes/RecorridoModelo.jsx')
const brandCss = leer('src/brand.css')
const previewRecorrido = leer('src/preview-recorrido.jsx')
const usePortalNav = leer('src/usePortalNavigation.js')
verificar('Las áreas se adaptan al rol y se comparten en ambas barras', () => {
  const publicas = availableSections({publicMode:true})
  const grupos = areasDisponibles(publicas)
  assert.deepEqual(grupos.map(g=>g.titulo), ['Explorar','Amalaya','Proyecto','Gestión'])
  assert.deepEqual(grupos[1].opciones.map(s=>s.id), ['calles','capas'])
  assert.deepEqual(grupos.flatMap(a=>a.opciones.map(s=>s.id)).sort(), [...publicas.map(s=>s.id),'calles'].sort())
  assert.deepEqual(areasDisponibles(SECTIONS).flatMap(a=>a.opciones.map(s=>s.id)).sort(), [...SECTIONS.map(s=>s.id),'calles'].sort())
  assert.deepEqual(areasDisponibles(availableSections({role:'inversionista'})).flatMap(a=>a.opciones.map(s=>s.id)),['reporte'])
  comprobar(portalShell.includes('aria-label="Vistas del tablero">{botones}</nav>'), 'Barra de escritorio compartida')
  comprobar(portalShell.includes('aria-label="Navegación principal">{botones}</nav>'), 'Barra inferior móvil compartida')
  comprobar(leer('src/tablero-simple.css').includes('repeat(4,minmax(0,1fr))'),'La barra móvil reparte las cuatro áreas')
  comprobar(portalShell.includes('Presentar') && portalShell.includes('Trabajar'), 'Ambos modos disponibles')
  comprobar(leer('src/App.jsx').includes('<DatosPublicos><Acceso'), 'Presentar dentro de una sesión usa los datos públicos')
})
verificar('Acceso integrado a las vistas del mapa sin segundo portal', () => {
  comprobar(usePortalNav.includes("||'mapa'"), 'La navegación debe abrir por defecto en el mapa')
  comprobar(acceso.includes('<PortalShell') && acceso.includes("section==='mapa'") && acceso.includes('<Mapa />'), 'Acceso debe montar el mapa del tablero')
  comprobar(!acceso.includes('<PortalRecorrido') && !leer('src/App.jsx').includes('<PortalRecorrido'), 'El recorrido no debe sustituir el tablero')
  for (const label of ['Vista','Escenario','Capas','Buscar','Caminar','Street View','Comparar una calle']) comprobar(barra.includes(label),'Acción en el mapa: '+label)
  comprobar(barra.includes('cambiarModo('), 'El menú de vista cambia de modo dentro del mapa')
  comprobar(brandCss.includes('@media(max-width:560px)'),'Encabezado compacto en teléfonos')
})
verificar('Rótulos de calles y espacios respetan bordes, controles, prioridad y edición', () => {
  const ubicacion = {x:100,y:100,w:100,h:32}
  const entradas = [ { ...ubicacion, el:'a', prioridad:1 }, { ...ubicacion, el:'b', prioridad:3 },
    { ...ubicacion, el:'recortado', x:4, prioridad:9 }, { ...ubicacion, el:'barra', x:300, prioridad:5 } ]
  assert.deepEqual([...distribuirRotulos(entradas,440,770,18,[{izq:220,der:330,arriba:30,abajo:100}])],['b'])
  const editor = { ...ubicacion, el:'editable', fijo:true, prioridad:110 }
  assert.deepEqual([...distribuirRotulos([...entradas,editor],440,770,15)],['editable'])
  assert.deepEqual([...distribuirRotulos(entradas,440,770,15)],['barra'])
})

verificar('Cada acceso de calle abre su estación real del catálogo', () => {
  const indice = new Map(JSON.parse(leer('public/recorrido/camaras-pac.json')).camaras.map(c=>[c.id,c]))
  assert.deepEqual(accesos.map(a=>a.calle).sort(),calles.map(c=>c.id).sort())
  for (const a of accesos) {
    const t = calles.find(c=>c.id===a.calle).tramos.find(t=>t.id===a.tramo)
    const {lng,lat} = indice.get(t.ids[t.inicial])
    assert.deepEqual(a.pos,[lng,lat])
  }
})

verificar('src/preview-recorrido.jsx sigue sin importar datos.jsx y mantiene regreso al portal', () => {
  comprobar(previewRecorrido.includes('RecorridoPortal'), 'preview-recorrido.jsx debe montar RecorridoPortal')
  comprobar(previewRecorrido.includes('href="./">Volver al portal</a>'), 'preview-recorrido.jsx debe conservar el enlace Volver al portal')
  comprobar(!/datos(\.jsx)?/.test(previewRecorrido), 'preview-recorrido.jsx NO debe importar datos.jsx')
  comprobar(!/usarDatos/.test(previewRecorrido), 'preview-recorrido.jsx NO debe depender de usarDatos')
})

console.log(`\nNavegación móvil 3D M9-04: ${aserciones} aserciones verificadas correctamente.`)
