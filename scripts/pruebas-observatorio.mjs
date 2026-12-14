import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build as esbuild } from 'esbuild'
import {mergePublications,parseImport,ordered,buildGraph,engagement,validatePublication,hasMetrics,safeUrl,actorName} from '../src/observatorio-model.js'
import { LLAVE_SESION, listarObservatorio, guardarObservatorio } from '../src/api.js'
import { SESION_DIAS } from '../src/config.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const dataset=JSON.parse(fs.readFileSync('public/observatorio/publicaciones.json','utf8'))
const pubs=parseImport(JSON.stringify(dataset))
assert.ok(pubs.length>=37)
assert.equal(new Set(pubs.map(p=>p.id)).size,pubs.length)
let withMetrics=0
for(const p of pubs){
  assert.ok(p.url.startsWith('https://'))
  if(p.image&&!safeUrl(p.image))assert.ok(fs.existsSync('public/observatorio/portadas/'+p.image))
  if(hasMetrics(p)){
    withMetrics++
    assert.ok(p.metrics.observedAt, `Métrica sin fecha de observación en ${p.id}`)
    assert.ok(Array.isArray(p.metricHistory)&&p.metricHistory.length>=1, `Falta metricHistory en ${p.id}`)
  }
}
assert.ok(withMetrics>=4, `Se esperaban al menos 4 fuentes con métricas observadas (hay ${withMetrics})`)
const sample=pubs[0],old={...sample,date:'2026-01-02'},undated={...pubs[1],date:null},recent={...pubs[2],date:'2026-10-20'}
assert.deepEqual(ordered([undated,recent,old]).map(p=>p.date),['2026-01-02','2026-10-20',null])
assert.deepEqual(ordered([undated,recent,old],'new').map(p=>p.date),['2026-10-20','2026-01-02',null])
const merged=mergePublications([sample],[{...sample,id:'capture',url:sample.url+'?utm_source=test',title:'Updated'}]);assert.equal(merged.length,1);assert.equal(merged[0].id,sample.id);assert.equal(merged[0].title,'Updated')
assert.equal(engagement(sample),null)
assert.equal(engagement({...sample,metrics:{views:100,likes:0,comments:0,shares:0}}),0)
assert.equal(engagement({...sample,metrics:{views:100,likes:2,comments:null,shares:0}}),null)
assert.equal(hasMetrics({...sample,metrics:{likes:0}}),true)
assert.equal(safeUrl('javascript:alert(1)'), '')
assert.throws(()=>parseImport('{"publications":[{"title":"Invalid","url":"javascript:x"}]}'))
assert.throws(()=>parseImport('{"publications":[null]}'))
const graph=buildGraph(pubs), ids=new Set(graph.nodes.map(n=>n.id));for(const e of graph.edges){assert.ok(ids.has(e.source));assert.ok(ids.has(e.target));assert.ok(pubs.some(p=>p.id===e.publicationId))}
const normalized=validatePublication({...sample,metrics:{views:-2,likes:null,shares:0}});assert.equal(normalized.metrics.views,null);assert.equal(normalized.metrics.shares,0)
console.log(`Observatorio: ${pubs.length} registros (${withMetrics} con métricas observadas), portadas presentes, importación segura, deduplicación, fechas y ${graph.edges.length} relaciones con fuente verificados.`)

const first={...sample,metrics:{views:100,likes:0,comments:null,shares:null,observedAt:'2026-10-20T12:00:00Z'}};const second={...sample,metrics:{views:200,likes:4,comments:null,shares:null,observedAt:'2026-10-21T12:00:00Z'}};const tracked=mergePublications([first],[second])[0];assert.equal(tracked.metricHistory.length,2);assert.equal(tracked.metrics.views,200);assert.equal(mergePublications([tracked],[sample])[0].metricHistory.length,2);
assert.equal(actorName('Eter Ayvar'),'Etel Ayvar');assert.equal(actorName('Luis Puebla'),'Luis Fernando Puebla Corella');assert.equal(actorName('Luis Fernando Puebla'),'Luis Fernando Puebla Corella');assert.notEqual(actorName('Florencio Díaz Romero'),actorName('Carlos Díaz Romero'));

// --- Pruebas de api.js (listarObservatorio y guardarObservatorio) ---
function crearLocalStorageMock(inicial = {}) {
  const map = new Map(Object.entries(inicial))
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)) },
    removeItem: (k) => { map.delete(k) },
    clear: () => { map.clear() },
    _dump: () => Object.fromEntries(map.entries()),
  }
}

{
  assert.equal(LLAVE_SESION, 'amalaya_sesion')
  assert.equal(typeof listarObservatorio, 'function')
  assert.equal(typeof guardarObservatorio, 'function')

  const apiSrc = fs.readFileSync(join(RAIZ, 'src/api.js'), 'utf8')
  const idempMatch = apiSrc.match(/const\s+IDEMPOTENTES\s*=\s*new\s+Set\(\[([^\]]*)\]\)/)
  assert.ok(idempMatch, 'Debe existir el Set IDEMPOTENTES en src/api.js')
  assert.equal(idempMatch[1].includes('guardarObservatorio'), false, 'guardarObservatorio NO debe estar en IDEMPOTENTES')

  const prevFetch = globalThis.fetch
  const prevStorage = globalThis.localStorage
  try {
    // 1. Fail-closed sin sesión o con sesión vencida / corrupta
    let fetchCalls = 0
    globalThis.fetch = async () => {
      fetchCalls++
      return { text: async () => JSON.stringify({ ok: true, items: [], total: 0 }) }
    }
    globalThis.localStorage = crearLocalStorageMock()
    await assert.rejects(() => listarObservatorio(), /sesión/i)
    await assert.rejects(() => guardarObservatorio({ title: 'X', url: 'https://ejemplo.local/x' }), /sesión/i)
    assert.equal(fetchCalls, 0)

    globalThis.localStorage = crearLocalStorageMock({ [LLAVE_SESION]: '{json-corrupto' })
    await assert.rejects(() => listarObservatorio(), /sesión/i)
    assert.equal(fetchCalls, 0)

    const vencidaTs = Date.now() - (SESION_DIAS + 1) * 24 * 3600 * 1000
    globalThis.localStorage = crearLocalStorageMock({
      [LLAVE_SESION]: JSON.stringify({ codigo: 'EDI4004XYZ', rol: 'editor', ts: vencidaTs }),
    })
    await assert.rejects(() => listarObservatorio(), /sesión/i)
    assert.equal(fetchCalls, 0)

    // 2. Sesión válida: listarObservatorio y guardarObservatorio envían acción y credencial correctas
    const peticiones = []
    globalThis.localStorage = crearLocalStorageMock({
      [LLAVE_SESION]: JSON.stringify({ codigo: 'EDI4004XYZ', rol: 'editor', ts: Date.now() }),
    })
    globalThis.fetch = async (_url, opts) => {
      peticiones.push(JSON.parse(opts.body))
      if (peticiones.at(-1).action === 'listarObservatorio') {
        return { text: async () => JSON.stringify({ ok: true, items: [{ id: 'OB-001', url_canonica: 'https://ejemplo.local/1' }], total: 1 }) }
      }
      return { text: async () => JSON.stringify({ ok: true, id: 'OB-002', item: { id: 'OB-002' } }) }
    }
    const rList = await listarObservatorio()
    assert.equal(rList.ok, true)
    assert.equal(rList.total, 1)
    assert.deepEqual(peticiones[0], { action: 'listarObservatorio', codigo: 'EDI4004XYZ' })

    const rSave = await guardarObservatorio({ title: 'Nota', url: 'https://ejemplo.local/n', codigo: 'NO_PASAR', token: 'NO_PASAR' })
    assert.equal(rSave.ok, true)
    assert.equal(peticiones[1].action, 'guardarObservatorio')
    assert.equal(peticiones[1].codigo, 'EDI4004XYZ')
    assert.deepEqual(peticiones[1].entrada, { title: 'Nota', url: 'https://ejemplo.local/n' })

    // 3. guardarObservatorio NO reintenta automáticamente ante fallo de red (no es idempotente)
    let intentosGuardar = 0
    globalThis.fetch = async () => {
      intentosGuardar++
      throw new TypeError('Failed to fetch')
    }
    await assert.rejects(() => guardarObservatorio({ title: 'Nota', url: 'https://ejemplo.local/n' }), /Sin conexión/)
    assert.equal(intentosGuardar, 1, 'guardarObservatorio jamás debe reintentar automáticamente')
  } finally {
    globalThis.fetch = prevFetch
    globalThis.localStorage = prevStorage
  }
}

// --- Pruebas frontend de src/observatorio.jsx ---
function crearMiniReactObservatorio() {
  const hookStore = new Map()
  let path = 'root'
  let idx = 0
  let pendingEffects = []
  let mountedEffects = false

  const h = (type, props, ...children) => ({
    type,
    props: props || {},
    children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== true),
  })
  const Fragment = Symbol('Fragment')

  const useState = (init) => {
    const key = `${path}:${idx++}`
    if (!hookStore.has(key)) hookStore.set(key, typeof init === 'function' ? init() : init)
    const set = (v) => {
      const prev = hookStore.get(key)
      const next = typeof v === 'function' ? v(prev) : v
      hookStore.set(key, next)
    }
    return [hookStore.get(key), set]
  }
  const useEffect = (fn, deps) => {
    const key = `${path}:eff:${idx++}`
    const prev = hookStore.get(key)
    const changed = !prev || !deps || deps.length !== prev.deps?.length || deps.some((d, i) => d !== prev.deps[i])
    if (changed) {
      hookStore.set(key, { deps })
      pendingEffects.push(fn)
    }
  }
  const useRef = (init) => {
    const key = `${path}:${idx++}`
    if (!hookStore.has(key)) hookStore.set(key, { current: init })
    return hookStore.get(key)
  }
  const useMemo = (fn) => fn()

  const renderNode = (node, nodePath = 'root') => {
    if (node === null || node === undefined || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') return node
    if (Array.isArray(node)) return node.map((c, i) => renderNode(c, `${nodePath}[${i}]`))
    if (typeof node.type === 'function') {
      const prevPath = path
      const prevIdx = idx
      const compPath = `${nodePath}/${node.type.name || 'anon'}`
      path = compPath
      idx = 0
      const out = node.type({ ...(node.props || {}), children: node.children })
      path = prevPath
      idx = prevIdx
      return renderNode(out, compPath)
    }
    const ch = (node.children || []).map((c, i) => renderNode(c, `${nodePath}.${i}`))
    return { ...node, children: ch }
  }

  const render = (Comp, props = {}) => {
    path = 'root'
    idx = 0
    mountedEffects = true
    return renderNode(h(Comp, props), 'root')
  }

  const flushEffects = async () => {
    while (pendingEffects.length > 0) {
      const fns = pendingEffects
      pendingEffects = []
      for (const fn of fns) fn()
    }
    await new Promise((r) => setTimeout(r, 15))
  }

  const reset = () => {
    hookStore.clear()
    pendingEffects = []
    mountedEffects = false
  }

  return {
    reactMock: {
      default: { createElement: h, Fragment },
      createElement: h,
      Fragment,
      useState,
      useEffect,
      useMemo,
      useRef,
    },
    render,
    flushEffects,
    reset,
    isMounted: () => mountedEffects,
  }
}

function nodosArbol(el) {
  if (!el || typeof el !== 'object') return []
  if (Array.isArray(el)) return el.flatMap(nodosArbol)
  const ch = el.children || el.props?.children
  return [el].concat(nodosArbol(ch))
}

function textoArbol(el) {
  if (el === null || el === undefined || typeof el === 'boolean') return ''
  if (typeof el === 'string' || typeof el === 'number') return String(el)
  if (Array.isArray(el)) return el.map(textoArbol).join('')
  if (typeof el === 'object') return textoArbol(el.children) + (el.props?.children ? textoArbol(el.props.children) : '')
  return ''
}

{
  const iconos = [
    'Search', 'ArrowUpRight', 'ArrowLeft', 'Network', 'LayoutGrid', 'Plus',
    'Download', 'Upload', 'X', 'SlidersHorizontal', 'Focus', 'ZoomIn',
    'ZoomOut', 'FileText', 'Clock', 'Link', 'Check', 'BarChart3',
  ]
  const stubPlugin = {
    name: 'obs-test-stubs',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^(react|react-dom\/client|lucide-react)$/ }, (args) => ({
        path: args.path,
        namespace: 'obs-stub',
      }))
      pluginBuild.onResolve({ filter: /\.css$/ }, (args) => ({
        path: args.path,
        namespace: 'obs-css',
      }))
      pluginBuild.onLoad({ filter: /.*/, namespace: 'obs-css' }, () => ({ contents: '', loader: 'js' }))
      pluginBuild.onLoad({ filter: /^react$/, namespace: 'obs-stub' }, () => ({
        contents: `
          const R = globalThis.__OBS_REACT__;
          export default R.default;
          export const useState = R.useState;
          export const useEffect = R.useEffect;
          export const useMemo = R.useMemo;
          export const useRef = R.useRef;
          export const Fragment = R.Fragment;
        `,
        loader: 'js',
      }))
      pluginBuild.onLoad({ filter: /^react-dom\/client$/, namespace: 'obs-stub' }, () => ({
        contents: `export function createRoot() { return { render() {} } }`,
        loader: 'js',
      }))
      pluginBuild.onLoad({ filter: /^lucide-react$/, namespace: 'obs-stub' }, () => ({
        contents: iconos.map((n) => `export function ${n}() { return null }`).join('\n'),
        loader: 'js',
      }))
    },
  }

  const bundleRes = await esbuild({
    entryPoints: [join(RAIZ, 'src/observatorio.jsx')],
    bundle: true,
    write: false,
    format: 'esm',
    jsx: 'transform',
    define: {
      'import.meta.env.BASE_URL': '"/amalaya-board/"',
      'import.meta.env': '{"BASE_URL":"/amalaya-board/"}',
    },
    plugins: [stubPlugin],
  })
  const b64Code = Buffer.from(bundleRes.outputFiles[0].text, 'utf8').toString('base64')
  const mini = crearMiniReactObservatorio()
  globalThis.__OBS_REACT__ = mini.reactMock
  const obsMod = await import(`data:text/javascript;base64,${b64Code}`)

  const prevFetch = globalThis.fetch
  const prevStorage = globalThis.localStorage
  try {
    // Pruebas unitarias de helpers en observatorio.jsx
    globalThis.localStorage = crearLocalStorageMock({ [LLAVE_SESION]: '{roto' })
    assert.equal(obsMod.leerSesionObservatorio(), null)
    globalThis.localStorage = crearLocalStorageMock({
      [LLAVE_SESION]: JSON.stringify({ codigo: 'TOK-1', rol: 'Editor', ts: Date.now() }),
    })
    const sesOk = obsMod.leerSesionObservatorio()
    assert.equal(sesOk.token, 'TOK-1')
    assert.equal(sesOk.rol, 'editor')
    assert.equal(obsMod.etiquetaEstadoObservatorio('servidor'), 'Sincronizado en servidor')
    assert.equal(obsMod.etiquetaEstadoObservatorio('solo_lectura'), 'Solo lectura')
    assert.equal(obsMod.etiquetaEstadoObservatorio('publico'), 'Modo local público')

    const norm = obsMod.normalizarItemsServidor([
      { id: 'OB-001', url_canonica: 'https://ejemplo.local/srv-1', payload_json: JSON.stringify({ title: 'Nota Servidor', url: 'https://ejemplo.local/srv-1', medium: 'NORO' }) },
      { id: 'OB-BAD', url_canonica: 'https://ejemplo.local/bad', payload_json: '{corrupto' },
    ])
    assert.equal(norm.length, 1)
    assert.equal(norm[0].title, 'Nota Servidor')

    const correrEscenario = async ({ sesionObj, localInit, backendHandler }) => {
      mini.reset()
      const llamadasBackend = []
      const storage = crearLocalStorageMock({
        ...(sesionObj ? { [LLAVE_SESION]: sesionObj } : {}),
        ...(localInit ? { 'amalaya.observatorio.v1': JSON.stringify({ publications: localInit }) } : {}),
      })
      globalThis.localStorage = storage
      globalThis.fetch = async (url, opts) => {
        if (String(url).includes('observatorio/publicaciones.json')) {
          return { ok: true, json: async () => dataset }
        }
        const payload = JSON.parse(opts.body)
        llamadasBackend.push(payload)
        return backendHandler(payload)
      }
      let tree = mini.render(obsMod.App)
      await mini.flushEffects()
      tree = mini.render(obsMod.App)
      const limite = Date.now() + 3500
      while (textoArbol(tree).includes('Sincronizando…') && Date.now() < limite) {
        await new Promise((r) => setTimeout(r, 25))
        await mini.flushEffects()
        tree = mini.render(obsMod.App)
      }
      return { tree, llamadasBackend, storage, rerender: () => mini.render(obsMod.App) }
    }

    // Escenario A: Público anónimo (sin sesión) -> no llama backend, carga respaldo + localStorage y muestra "Modo local público"
    const escAnon = await correrEscenario({
      sesionObj: null,
      localInit: [{ id: 'loc-1', title: 'Local Anónimo', url: 'https://ejemplo.local/anon', medium: 'Local' }],
      backendHandler: () => { throw new Error('No debe llamar backend sin sesión') },
    })
    assert.equal(escAnon.llamadasBackend.length, 0)
    const txtAnon = textoArbol(escAnon.tree)
    assert.ok(txtAnon.includes('Modo local público'))
    assert.equal(txtAnon.includes('Sincronizado en servidor'), false)
    assert.ok(txtAnon.includes('Local Anónimo'))

    // Escenario B: Sesión visor -> llama listarObservatorio, combina publicaciones, muestra "Solo lectura", no escribe en servidor
    const escVisor = await correrEscenario({
      sesionObj: JSON.stringify({ codigo: 'VIS5005XYZ', rol: 'visor', ts: Date.now() }),
      backendHandler: (payload) => {
        assert.equal(payload.action, 'listarObservatorio')
        return {
          text: async () => JSON.stringify({
            ok: true,
            items: [{
              id: 'OB-010',
              url_canonica: 'https://ejemplo.local/visor-srv',
              payload: { id: 'OB-010', title: 'Nota Visible Visor', url: 'https://ejemplo.local/visor-srv', medium: 'Prensa' },
            }],
            total: 1,
          }),
        }
      },
    })
    assert.equal(escVisor.llamadasBackend.length, 1)
    const txtVisor = textoArbol(escVisor.tree)
    assert.ok(txtVisor.includes('Solo lectura'))
    assert.ok(txtVisor.includes('Nota Visible Visor'))

    // Escenario C: Sesión editor con red OK -> sincroniza al montar, guarda publicación e importa JSON hacia servidor
    const guardadosSrv = []
    const escEditor = await correrEscenario({
      sesionObj: JSON.stringify({ codigo: 'EDI4004XYZ', rol: 'editor', ts: Date.now() }),
      backendHandler: (payload) => {
        if (payload.action === 'listarObservatorio') {
          return {
            text: async () => JSON.stringify({
              ok: true,
              items: [{
                id: 'OB-020',
                url_canonica: 'https://ejemplo.local/srv-inicial',
                payload: { id: 'OB-020', title: 'Inicial Servidor', url: 'https://ejemplo.local/srv-inicial', medium: 'NORO' },
              }],
              total: 1,
            }),
          }
        }
        if (payload.action === 'guardarObservatorio') {
          guardadosSrv.push(payload.entrada)
          return {
            text: async () => JSON.stringify({
              ok: true,
              id: `OB-10${guardadosSrv.length}`,
              item: {
                id: `OB-10${guardadosSrv.length}`,
                url_canonica: payload.entrada.url,
                payload: payload.entrada,
              },
            }),
          }
        }
        throw new Error('Acción inesperada')
      },
    })
    let txtEditor = textoArbol(escEditor.tree)
    assert.ok(txtEditor.includes('Sincronizado en servidor'))
    assert.ok(txtEditor.includes('Inicial Servidor'))

    // Abrir formulario "Añadir publicación", llenar y enviar
    const btnAdd = nodosArbol(escEditor.tree).find((n) => n.type === 'button' && textoArbol(n).includes('Añadir publicación'))
    btnAdd.props.onClick()
    let treeModal = escEditor.rerender()
    const form = nodosArbol(treeModal).find((n) => n.type === 'form')
    const inputs = nodosArbol(form).filter((n) => n.type === 'input')
    // Orden en PublicationForm: title, url, date, medium, account, author, speaker, actors, topics, image
    inputs[0].props.onChange({ target: { value: 'Nota Nueva Editor' } })
    inputs[1].props.onChange({ target: { value: 'https://ejemplo.local/nueva-editor' } })
    inputs[3].props.onChange({ target: { value: 'Expreso' } })
    treeModal = escEditor.rerender()
    const form2 = nodosArbol(treeModal).find((n) => n.type === 'form')
    await form2.props.onSubmit({ preventDefault: () => {} })
    const treeTrasGuardar = escEditor.rerender()
    txtEditor = textoArbol(treeTrasGuardar)
    assert.equal(guardadosSrv.length, 1)
    assert.equal(guardadosSrv[0].title, 'Nota Nueva Editor')
    assert.ok(txtEditor.includes('Sincronizado en servidor'))
    assert.ok(txtEditor.includes('Nota Nueva Editor'))

    // Importar JSON con sesión editor también llama guardarObservatorio
    const fileInput = nodosArbol(treeTrasGuardar).find((n) => n.type === 'input' && n.props?.type === 'file')
    await fileInput.props.onChange({
      target: {
        files: [{
          size: 200,
          text: async () => JSON.stringify({ publications: [{ title: 'Importada Servidor', url: 'https://ejemplo.local/importada', medium: 'Radio' }] }),
        }],
        value: 'x.json',
      },
    })
    const treeTrasImport = escEditor.rerender()
    assert.equal(guardadosSrv.length, 2)
    assert.equal(guardadosSrv[1].title, 'Importada Servidor')
    assert.ok(textoArbol(treeTrasImport).includes('Sincronizado en servidor'))
    assert.ok(textoArbol(treeTrasImport).includes('Importada Servidor'))

    // Escenario D: Sesión editor cuando falla la red en listarObservatorio al montar -> cae limpiamente a respaldo + localStorage
    const escCaido = await correrEscenario({
      sesionObj: JSON.stringify({ codigo: 'EDI4004XYZ', rol: 'editor', ts: Date.now() }),
      localInit: [{ id: 'loc-caido', title: 'Local Respaldo', url: 'https://ejemplo.local/loc-caido', medium: 'Local' }],
      backendHandler: () => { throw new TypeError('Network down') },
    })
    const txtCaido = textoArbol(escCaido.tree)
    assert.ok(txtCaido.includes('Modo local público'))
    assert.equal(txtCaido.includes('Sincronizado en servidor'), false)
    assert.ok(txtCaido.includes('Local Respaldo'))

    // Escenario E: Sesión editor cuando falla guardarObservatorio -> jamás finge éxito, muestra alerta real y no dice Sincronizado en servidor
    const escFalloGuardar = await correrEscenario({
      sesionObj: JSON.stringify({ codigo: 'EDI4004XYZ', rol: 'editor', ts: Date.now() }),
      backendHandler: (payload) => {
        if (payload.action === 'listarObservatorio') {
          return { text: async () => JSON.stringify({ ok: true, items: [], total: 0 }) }
        }
        return { text: async () => JSON.stringify({ ok: false, error: 'Permiso o límite rechazado en servidor' }) }
      },
    })
    const btnAddFail = nodosArbol(escFalloGuardar.tree).find((n) => n.type === 'button' && textoArbol(n).includes('Añadir publicación'))
    btnAddFail.props.onClick()
    let treeFailModal = escFalloGuardar.rerender()
    const inputsFail = nodosArbol(nodosArbol(treeFailModal).find((n) => n.type === 'form')).filter((n) => n.type === 'input')
    inputsFail[0].props.onChange({ target: { value: 'Falla al Guardar' } })
    inputsFail[1].props.onChange({ target: { value: 'https://ejemplo.local/falla-guardar' } })
    inputsFail[3].props.onChange({ target: { value: 'Prensa' } })
    treeFailModal = escFalloGuardar.rerender()
    await nodosArbol(treeFailModal).find((n) => n.type === 'form').props.onSubmit({ preventDefault: () => {} })
    const treeTrasFallo = escFalloGuardar.rerender()
    const txtFallo = textoArbol(treeTrasFallo)
    assert.equal(txtFallo.includes('Sincronizado en servidor'), false, 'Jamás debe fingir sincronización si guardarObservatorio falla')
    assert.ok(txtFallo.includes('Permiso o límite rechazado en servidor'))
    assert.ok(txtFallo.includes('Modo local público'))

    console.log('Observatorio frontend + API (anónimo, visor solo lectura, editor/importación en servidor y fallos fail-closed) verificados.')
  } finally {
    delete globalThis.__OBS_REACT__
    globalThis.fetch = prevFetch
    globalThis.localStorage = prevStorage
  }
}
