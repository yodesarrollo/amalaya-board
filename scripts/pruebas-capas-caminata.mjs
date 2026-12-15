// Ejercita las acciones del JSX y los mensajes al visor sin GPU.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import * as recorrido from '../src/recorrido-state.js'

const fuente = readFileSync(new URL('../src/componentes/RecorridoModelo.jsx', import.meta.url), 'utf8')
const { code } = transformSync(fuente, { loader: 'jsx', format: 'cjs', jsxFactory: 'h', jsxFragment: 'fragment' })
const red = JSON.parse(readFileSync(new URL('../public/recorrido/red.json', import.meta.url)))
const ventana = new EventTarget(), origen = 'https://example.test'
const tablero = { panel: null, abrir: id => { tablero.panel = id }, cerrar: () => { tablero.panel = null } }
const mensajes = [], focos = []
const marco = {
  focus: opciones => focos.push(opciones),
  contentWindow: { postMessage(data, destino) { assert.equal(destino, origen); mensajes.push(data) } },
}
let listo = false
function recibir(data, source = marco.contentWindow, origin = origen) {
  ventana.dispatchEvent(Object.assign(new Event('message'), { data, source, origin }))
}

// Persistir estado y efectos entre pulsaciones. Usamos las rutas, el cálculo
// de rumbo y el JSX del tablero, sustituyendo sólo el marco y sus servicios.
const hooks = [], efectos = []
let i, nodos
const react = {
  useContext: () => null,
  useRef: valor => hooks[i++] ??= { current: valor },
  useCallback: fn => hooks[i++] ??= fn,
  useState(inicial) {
    const k = i++
    if (!(k in hooks)) hooks[k] = typeof inicial === 'function' ? inicial() : inicial
    return [hooks[k], valor => { hooks[k] = typeof valor === 'function' ? valor(hooks[k]) : valor }]
  },
  useEffect(fn, deps) {
    const k = i++
    if (!hooks[k] || deps.some((d, j) => d !== hooks[k][j])) efectos.push(fn)
    hooks[k] = deps
  },
}
const servicios = {
  react, '../recorrido-state.js': recorrido, '../datos.jsx': { usarDatos: () => ({ modo: 'demo' }) },
  '../config.js': { BASE: '/' }, '../red-recorrido.js': { cargarRed: async () => red },
  '../usarEstadoCaminata.js': { usarEstadoCaminata: () => listo ? 'ready' : 'loading' },
  '../controles-mapa.js': { useControlesMapa: () => tablero, escenarioDeEntrada: () => 'actual' },
  '../chinche-contexto.js': { registrarRepintadoChinche() {}, registrarContextoChinche() {} },
}
function h(type, props, ...children) {
  if (typeof type === 'function') return type(props)
  if (type === 'iframe') props.ref.current = marco
  const texto = children.flat().map(c => typeof c === 'string' ? c : c?.texto).join('').trim()
  const nodo = { type, props, texto }
  nodos.push(nodo)
  return nodo
}
const modulo = {}, ubicacion = { origin: origen, search: '' }
const modos = []
ventana.addEventListener('amalaya:recorrido-mode', e => modos.push(e.detail.mode))
new Function('module','require','h','fragment','window','location','AbortController','CustomEvent',code)(
  modulo, id => servicios[id] || {}, h, 'fragment', ventana, ubicacion, AbortController,
  class extends Event { constructor(tipo, datos) { super(tipo); this.detail = datos.detail } })
function pintar() {
  i = 0
  nodos = []
  modulo.exports.default()
  efectos.splice(0).forEach(fn => fn())
}
const boton = nombre => nodos.find(n => n.type === 'button' && (n.props['aria-label'] || n.texto) === nombre)?.props
const pulsar = nombre => { assert.ok(boton(nombre) && !boton(nombre).disabled, nombre); boton(nombre).onClick(); pintar() }
const visor = () => nodos.find(n => n.type === 'iframe')?.props
pintar()
await Promise.resolve()
pintar()
pulsar('Vista')
pulsar('Caminar')
const inicio = visor()
pulsar('Capas')
assert.equal(tablero.panel, 'capas-caminata')
assert.ok(boton('De frente').disabled)
listo = true
recibir({ type: 'amalaya:scene-ready' })
pintar()
assert.equal(mensajes.shift().type, 'amalaya:navigate')
pulsar('Amalaya')
assert.equal(tablero.panel, null)
assert.equal(boton('Propuesta Amalaya')['aria-checked'], true)
pulsar('Propuesta Amalaya')
assert.deepEqual(mensajes.splice(0), ['amalaya', 'actual'].map(version => ({ type: 'amalaya:version', version })))
for (const [nombre, camara] of [['De frente', 'frente'], ['Primera persona', 'primera'], ['Seguir', 'seguir']]) {
  pulsar('Capas')
  pulsar(nombre)
  const mensaje = { type: 'amalaya:camara-vato', camara }
  assert.deepEqual(mensajes.splice(0), [mensaje])
  recibir(mensaje, {})
  recibir(mensaje, marco.contentWindow, 'https://otro.test')
  pintar()
  assert.equal(boton(nombre)['aria-pressed'], false)
  recibir(mensaje)
  pintar()
  assert.equal(boton(nombre)['aria-pressed'], true)
  assert.equal(visor().key, inicio.key)
  assert.equal(visor().src, inicio.src)
}
assert.equal(focos.length, 5)
pulsar('Capas')
pulsar('Volver a las capas del mapa')
assert.equal(tablero.panel, 'capas')
assert.equal(visor(), undefined)
console.log('Caminata · Capas en el mismo visor, escenarios sin reposicionar, tres cámaras, origen y foco verificados.')

assert.deepEqual(modos, ['modelo', 'caminar', 'modelo'])
// El enlace directo debe preparar primero la calle sin reservar las mallas
// aéreas. Un enlace a un espacio o al PAC conserva la entrada original.
for (const [search, directo] of [['?caminar=1&propuesta=amalaya',true],['?caminar=1&espacio=ABC',false],['?caminar=1&pac=S0246',false]]) {
  ubicacion.search=search
  hooks.length=0
  pintar()
  assert.equal(Boolean(visor()),directo)
  assert.equal(modos.at(-1),directo?'caminar':'modelo')
}
