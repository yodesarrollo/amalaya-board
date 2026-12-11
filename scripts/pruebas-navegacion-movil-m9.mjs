#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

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

// 4. PortalShell.jsx, Acceso.jsx, PortalRecorrido.jsx y preview-recorrido.jsx
const portalShell = leer('src/componentes/PortalShell.jsx')
const acceso = leer('src/componentes/Acceso.jsx')
const portalRecorrido = leer('src/componentes/PortalRecorrido.jsx')
const brandCss = leer('src/brand.css')
const previewRecorrido = leer('src/preview-recorrido.jsx')
const usePortalNav = leer('src/usePortalNavigation.js')

verificar('PortalShell.jsx expone entrada móvil y escritorio (Mapa 3D, Por capas, Sistema)', () => {
  const escritorio = portalShell.match(/<nav aria-label="Vistas del tablero">([\s\S]*?)<\/nav>/)
  comprobar(Boolean(escritorio), 'PortalShell.jsx debe renderizar la barra de escritorio')
  comprobar(escritorio[1].includes("go('mapa')") && escritorio[1].includes('Mapa 3D'), 'Barra escritorio debe incluir Mapa 3D')
  comprobar(escritorio[1].includes("go('capas')") && escritorio[1].includes('Por capas'), 'Barra escritorio debe incluir Por capas')
  comprobar(escritorio[1].includes("go('sistema')") && escritorio[1].includes('Mapa del sistema'), 'Barra escritorio debe incluir acceso a Sistema')

  const movil = portalShell.match(/<nav className="portal-mobile-nav[^"]*" aria-label="Navegación principal">([\s\S]*?)<\/nav>/)
  comprobar(Boolean(movil), 'PortalShell.jsx debe renderizar la barra inferior móvil')
  comprobar(movil[1].includes("['mapa','Mapa 3D'"), 'Barra móvil debe incluir Mapa 3D')
  comprobar(movil[1].includes("['capas','Por capas'"), 'Barra móvil debe incluir Por capas')
  comprobar(movil[1].includes("['sistema','Sistema'"), 'Barra móvil debe incluir Sistema')
})

verificar('Acceso.jsx + PortalRecorrido.jsx permiten ir al recorrido 3D y volver en <= 2 clics', () => {
  comprobar(usePortalNav.includes("||'mapa'"), 'La navegación del portal debe abrir por defecto en Mapa 3D (0 clics al mapa)')
  comprobar(acceso.includes('<PortalRecorrido'), 'Acceso.jsx debe montar PortalRecorrido en el encabezado público')
  comprobar(acceso.includes('<PortalShell'), 'Acceso.jsx debe montar PortalShell')
  comprobar(acceso.includes("section==='mapa'") && acceso.includes('<Mapa />'), 'Acceso.jsx debe renderizar Mapa en la sección mapa')

  comprobar(portalRecorrido.includes('`${BASE}explorar.html`'), 'PortalRecorrido.jsx debe apuntar a explorar.html')
  comprobar(portalRecorrido.includes('Recorrido 3D'), 'PortalRecorrido.jsx debe mostrar el botón/enlace Recorrido 3D')
  comprobar(portalRecorrido.includes('showModal') && portalRecorrido.includes('dialogo.current.close()'), 'PortalRecorrido.jsx debe abrir diálogo en 1 clic y regresar al portal en 1 clic')
  comprobar(portalRecorrido.includes('Volver al portal'), 'El diálogo de Recorrido 3D debe incluir el botón Volver al portal')

  const mediaMovilBrand = brandCss.match(/@media\(max-width:560px\)\s*\{([^}]+)\}/)
  comprobar(Boolean(mediaMovilBrand), 'brand.css debe definir estilos compactos <= 560 px')
  comprobar(!/\.portal-recorrido-enlace[^{]*\{[^}]*display\s*:\s*none/.test(mediaMovilBrand[1]), 'Recorrido 3D no debe ocultarse en móvil <= 560 px')
})

verificar('src/preview-recorrido.jsx sigue sin importar datos.jsx y mantiene regreso al portal', () => {
  comprobar(previewRecorrido.includes('RecorridoPortal'), 'preview-recorrido.jsx debe montar RecorridoPortal')
  comprobar(previewRecorrido.includes('href="./">Volver al portal</a>'), 'preview-recorrido.jsx debe conservar el enlace Volver al portal')
  comprobar(!/datos(\.jsx)?/.test(previewRecorrido), 'preview-recorrido.jsx NO debe importar datos.jsx')
  comprobar(!/usarDatos/.test(previewRecorrido), 'preview-recorrido.jsx NO debe depender de usarDatos')
})

console.log(`\nNavegación móvil 3D M9-04: ${aserciones} aserciones verificadas correctamente.`)
