import {
  ESTADOS_VISTA, ESCENAS_PRESENTACION as escenas, resolveSceneIndex,
  decodePresentationHash, encodePresentationHash,
} from './datos-presentacion.js?v=lectura-2'
import { recorrido } from './recorrido.js?v=lectura-2'

const $ = s => document.querySelector(s)
const panel = $('#pres-panel')
const lista = $('#pres-map-list')
const menuArte = $('#btn-modo-arte')
const escenario = $('#pres-stage')
const integrado = window.self !== window.top
const temas = [
  'Hermosillo, Sonora', 'El distrito', 'La calle actual', 'La propuesta peatonal',
  'Energía solar', 'Identidad local', 'Servicios', 'Vida comercial', 'Participación',
  'Arte y comercio', 'Mantenimiento', 'Seguimiento', 'Agenda diurna', 'El primer tramo',
]
const grupos = new Map([[0, 'El distrito'], [2, 'La calle'], [7, 'Comercio y gestión'], [12, 'Agenda y piloto']])
const titulos = { mapa: 'Índice', detalle: 'Detalles', guion: 'Guion de exposición', herramientas: 'Herramientas' }
const boton = id => $('#btn-' + id)
const entrada = () => new URLSearchParams(location.hash.slice(1))
const modoInicial = () => ['esquema', 'v1'].includes(entrada().get('estilo')) ? entrada().get('estilo') : 'recorrido'
let { sceneIdx, stateId } = decodePresentationHash(location.hash)
let modo = modoInicial()
let revision = 0
let ensayando = false
let focoOriginal
const ultimo = () => sceneIdx === escenas.length - 1
const actual = () => escenas[sceneIdx]
const nombreVista = id => ESTADOS_VISTA.find(v => v.id === id).label

document.body.classList.toggle('pres-integrado', integrado)
$('#pres-amplia').hidden = !integrado

function crear(tag, texto, padre) {
  const el = document.createElement(tag)
  el.textContent = texto
  padre.append(el)
  return el
}

// Construir una sola vez para no perder el foco en el control activo.
function dibujarIndice() {
  let grupo
  escenas.forEach((sc, idx) => {
    if (grupos.has(idx)) {
      grupo = crear('section', '', lista)
      crear('h3', grupos.get(idx), grupo)
    }
    const item = crear('button', '', grupo)
    item.dataset.jump = idx
    crear('span', sc.numero, item)
    crear('strong', sc.titulo, item)
    const paso = crear('button', '', $('#pres-dots'))
    paso.dataset.jump = idx
    paso.title = `${sc.numero} · ${sc.titulo}`
    paso.setAttribute('aria-label', 'Escena ' + paso.title)
  })
}

function dibujarVisual({ html, tipo, pie }) {
  $('#pres-visual').dataset.tipo = tipo
  escenario.classList.toggle('es-portada', tipo === 'portada')
  // El HTML sólo viene de los dibujos propios y del catálogo SVG saneado.
  $('#pres-canvas').innerHTML = html
  $('#pres-caption').textContent = pie
}

async function ilustrar(sc, solicitud) {
  const ref = sc.ilustracionV1?.[stateId]
  if (modo !== 'v1' || !ref || ref === 'diagrama') {
    dibujarVisual(recorrido(sc, stateId, modo !== 'recorrido'))
    return
  }
  // No cargar el catálogo de ilustraciones históricas hasta que se solicite.
  dibujarVisual({ html: '', tipo: 'croquis', pie: 'Abriendo ilustración…' })
  try {
    const { ILUSTRACIONES_V1 } = await import('./ilustraciones-v1.js?v=m14-1')
    if (solicitud !== revision) return
    const art = ILUSTRACIONES_V1[ref.replace(/:cut$/, '')]
    const corte = ref.endsWith(':cut')
    dibujarVisual({
      html: corte ? art.svgCorte : art.svgPrincipal,
      tipo: 'archivo', pie: corte ? art.tituloCorte : art.titulo,
    })
  } catch {
    if (solicitud !== revision) return
    dibujarVisual({ ...recorrido(sc, stateId, true), pie: 'Ilustración no disponible. Se muestra el esquema técnico.' })
  }
}

function enlaceActual() {
  const url = new URL(location.pathname, location.origin)
  url.hash = encodePresentationHash({ sceneIdx, stateId }) + (modo === 'recorrido' ? '' : '&estilo=' + modo)
  return url
}

function render() {
  const sc = actual()
  const st = sc.estados[stateId]
  const general = stateId === 'conjunto'
  $('#pres-kicker').textContent = general ? temas[sceneIdx] : st.subtitulo
  $('#pres-headline').textContent = sc.titulo
  $('#pres-subtitle').textContent = general ? sc.bajada : st.resumen
  $('#pres-state-kpi').textContent = st.kpi
  $('#pres-corte').textContent = sc.corte
  $('#pres-state-subtitulo').textContent = general ? st.subtitulo : st.caption
  $('#pres-state-resumen').textContent = general ? st.resumen : sc.bajada
  $('#pres-bullets').replaceChildren()
  sc.viñetas.forEach(v => crear('li', v, $('#pres-bullets')))
  $('#pres-links').replaceChildren()
  for (const { label, href } of sc.enlaces || []) {
    const a = crear('a', label, $('#pres-links'))
    a.href = href
    a.target = '_top'
  }
  $('#pres-guion-titulo').textContent = sc.titulo
  $('#pres-guion-texto').textContent = sc.guion
  $('#pres-track-label').textContent = sc.numero + ' / ' + escenas.length
  for (const b of document.querySelectorAll('[data-estado]')) {
    b.setAttribute('aria-pressed', String(b.dataset.estado === stateId))
  }
  for (const b of document.querySelectorAll('[data-jump]')) {
    if (+b.dataset.jump === sceneIdx) b.setAttribute('aria-current', 'step')
    else b.removeAttribute('aria-current')
  }
  boton('prev').disabled = sceneIdx === 0
  $('#btn-next span').textContent = ultimo() ? 'Inicio' : 'Siguiente'
  boton('next').setAttribute('aria-label', ultimo() ? 'Volver a la primera escena' : 'Siguiente escena')
  $('#btn-detalles span').textContent = ultimo() ? 'Ver acuerdos y enlaces' : 'Ver detalles'
  menuArte.value = modo
  const referencia = sc.ilustracionV1?.[stateId]
  const original = menuArte.querySelector('[value="v1"]')
  original.disabled = !referencia || referencia === 'diagrama'
  original.textContent = original.disabled ? 'Ilustración V1 (sin lámina en esta vista)' : 'Ilustración V1'
  if (modo !== 'recorrido') $('#pres-kicker').textContent += modo === 'v1' && !original.disabled ? ' · V1' : ' · Esquema'
  ilustrar(sc, ++revision)
  escenario.scrollTop = 0
  const url = enlaceActual()
  $('#pres-amplia').href = url.href
  history.replaceState(null, '', url.hash)
  document.title = `${sc.titulo} · ${nombreVista(stateId)} · Amalaya`
}

function abrir(id) {
  if (!panel.open) focoOriginal = document.activeElement
  panel.dataset.panel = id
  $('#pres-panel-title').textContent = id === 'detalle' ? actual().titulo : titulos[id]
  $('#pres-notice').textContent = ''
  for (const seccion of document.querySelectorAll('.pres-panel-body > section')) {
    seccion.hidden = seccion.id !== 'drawer-' + id
  }
  if (!panel.open) panel.showModal()
  boton('cerrar').focus()
  $('.pres-panel-body').scrollTop = 0
  if (id === 'mapa') lista.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
}

function ir(idx) {
  if (panel.open) panel.close()
  sceneIdx = resolveSceneIndex(idx)
  render()
}

function ensayar(activo) {
  if (panel.open) panel.close()
  ensayando = activo
  document.body.classList.toggle('pres-ensayar', activo)
  boton('salir').hidden = !activo
  if (!activo) boton('mas').focus()
}

async function copiar(texto, aviso) {
  try {
    await navigator.clipboard.writeText(texto)
    $('#pres-notice').textContent = aviso
  } catch {
    $('#pres-notice').textContent = 'Selecciona y copia el texto manualmente.'
    const campo = crear('textarea', texto, $('#pres-notice'))
    campo.readOnly = true
    campo.setAttribute('aria-label', 'Texto para copiar')
    campo.select()
  }
}

panel.addEventListener('close', () => {
  if (focoOriginal?.isConnected && !ensayando) focoOriginal.focus({ preventScroll: true })
})
panel.addEventListener('click', ev => {
  if (ev.target !== panel) return
  const r = panel.getBoundingClientRect()
  if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) panel.close()
})
document.addEventListener('click', ev => {
  const b = ev.target.closest('button')
  if (!b) return
  if (b.dataset.jump !== undefined) ir(b.dataset.jump)
  else if (b.dataset.estado) { stateId = b.dataset.estado; render() }
  else if (b.dataset.panel) abrir(b.dataset.panel)
})
menuArte.addEventListener('change', () => { modo = menuArte.value; panel.close(); render() })
boton('cerrar').onclick = () => panel.close()
boton('ensayar').onclick = () => ensayar(true)
boton('salir').onclick = () => ensayar(false)
boton('prev').onclick = () => ir(sceneIdx - 1)
boton('next').onclick = () => ir(ultimo() ? 0 : sceneIdx + 1)
boton('imprimir').onclick = () => { panel.close(); window.print() }
boton('compartir').onclick = () => copiar(enlaceActual().href, 'Enlace de esta escena copiado.')
boton('copiar-guion').onclick = () => copiar(`${actual().titulo}\n\n${actual().guion}`, 'Guion copiado.')

document.addEventListener('keydown', ev => {
  if (ev.altKey || ev.metaKey || ev.ctrlKey || ev.target.closest('select, textarea, input')) return
  const k = ev.key.toLowerCase()
  if (panel.open) {
    if ((k === 'm' && panel.dataset.panel === 'mapa') || (k === 'g' && panel.dataset.panel === 'guion')) panel.close()
    return
  }
  if (k === 'arrowright' && !ultimo()) ir(sceneIdx + 1)
  else if (k === 'arrowleft' && sceneIdx > 0) ir(sceneIdx - 1)
  else if (k === 'home') ir(0)
  else if (k === 'end') ir(escenas.length - 1)
  else if (['1', '2', '3'].includes(k)) { stateId = ESTADOS_VISTA[+k - 1].id; render() }
  else if (k === 'm') abrir('mapa')
  else if (k === 'g') abrir('guion')
  else if (k === 'e' || (k === 'escape' && ensayando)) ensayar(!ensayando)
  else return
  ev.preventDefault()
})

// Un deslizamiento horizontal cambia una escena. El desplazamiento vertical y el zoom siguen libres.
let inicio
escenario.addEventListener('pointerdown', ev => {
  inicio = ev.isPrimary && ev.pointerType === 'touch' && !ev.target.closest('button,a') ? ev : null
})
escenario.addEventListener('pointercancel', () => { inicio = null })
escenario.addEventListener('pointerup', ev => {
  if (!inicio || ev.pointerId !== inicio.pointerId) return
  const dx = ev.clientX - inicio.clientX
  const dy = ev.clientY - inicio.clientY
  inicio = null
  if (Math.abs(dx) > Math.max(52, Math.abs(dy) * 1.7)) ir(sceneIdx - Math.sign(dx))
})
window.addEventListener('hashchange', () => {
  ;({ sceneIdx, stateId } = decodePresentationHash(location.hash))
  modo = modoInicial()
  ir(sceneIdx)
})

dibujarIndice()
render()
