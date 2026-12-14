#!/usr/bin/env node
// Pruebas de M13-05:
// Piloto de 60 días (primer nodo), candidatos careta-safe, elegibilidad al
// Fideicomiso PAC (regla 21-oct + alerta anti-especulación), helpers de marca
// [RUTA_ACTIVA] en notas y generador de minuta de arranque del Día 1.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { transformSync } from 'esbuild'

import * as pilotoModulo from '../src/piloto-nodo.js'

const {
  CLAVE_BORRADOR_PILOTO_60,
  FASES_PILOTO_60_DIAS,
  MARCA_RUTA_ACTIVA,
  NODOS_CANDIDATOS_PILOTO,
  PAQUETE_ADHESION_FIDEICOMISO,
  MATRIZ_ATRIBUTOS_LAMINA_14,
  KPIS_PILOTO_60_DIAS,
  aplicarMarcaRutaActiva,
  evaluarElegibilidadFideicomiso,
  extraerMarcaRutaActiva,
  generarActaArranquePiloto,
  resumirMatrizPiloto,
  exportarMatrizPilotoCsv,
} = pilotoModulo

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC_PILOTO = readFileSync(join(RAIZ, 'src/piloto-nodo.js'), 'utf8')
const SRC_PLAN_ACCION = readFileSync(join(RAIZ, 'src/componentes/PlanAccion.jsx'), 'utf8')

const casos = []
const test = (nombre, fn) => casos.push({ nombre, fn })

test('FASES_PILOTO_60_DIAS define las 3 fases congeladas y todos sus entregables', () => {
  assert.equal(Object.isFrozen(FASES_PILOTO_60_DIAS), true)
  assert.equal(FASES_PILOTO_60_DIAS.length, 3)

  const [f1, f2, f3] = FASES_PILOTO_60_DIAS
  assert.equal(f1.ventana, 'Días 1–10')
  assert.equal(f1.titulo, 'Elegir nodo y línea base')
  assert.match(f1.resumen, /nodo elegido/i)
  assert.match(f1.resumen, /interlocutor de Amalaya/i)
  assert.match(f1.resumen, /datos críticos con fuente, fecha y responsable/i)

  assert.equal(f2.ventana, 'Días 11–45')
  assert.equal(f2.titulo, 'Expediente integrado y validación semanal')
  for (const rubro of ['tenencia', 'operador propuesto', 'demanda', 'inversión', 'operación CAM', 'acuerdos', 'escenarios comparables']) {
    assert.equal(f2.resumen.toLowerCase().includes(rubro.toLowerCase()), true, `Fase 2 debe incluir «${rubro}»`)
  }

  assert.equal(f3.ventana, 'Día 60')
  assert.equal(f3.titulo, 'Decisión registrada')
  assert.match(f3.resumen, /avanzar, ajustar o pausar/i)
  assert.match(f3.resumen, /razones, evidencia y siguiente responsable/i)

  const faseIds = new Set()
  const entregableIds = new Set()
  for (const fase of FASES_PILOTO_60_DIAS) {
    assert.equal(Object.isFrozen(fase), true)
    assert.equal(Object.isFrozen(fase.entregables), true)
    assert.ok(fase.id && !faseIds.has(fase.id))
    faseIds.add(fase.id)
    assert.ok(fase.entregables.length >= 3)
    for (const ent of fase.entregables) {
      assert.equal(Object.isFrozen(ent), true)
      assert.ok(ent.id && ent.etiqueta)
      assert.equal(entregableIds.has(ent.id), false, `ID duplicado: ${ent.id}`)
      entregableIds.add(ent.id)
    }
  }
  assert.equal(CLAVE_BORRADOR_PILOTO_60, 'amalaya.piloto60.v1')
})

test('NODOS_CANDIDATOS_PILOTO y src/piloto-nodo.js cumplen careta pública estricta', () => {
  assert.equal(Object.isFrozen(NODOS_CANDIDATOS_PILOTO), true)
  assert.equal(NODOS_CANDIDATOS_PILOTO.length, 3)

  const ids = NODOS_CANDIDATOS_PILOTO.map((n) => n.id)
  assert.deepEqual(ids, ['NODO-A', 'NODO-B', 'NODO-C'])

  const [a, b, c] = NODOS_CANDIDATOS_PILOTO
  assert.equal(a.cuadraId, 'C10')
  assert.match(a.nombre, /25.*C10/i)
  assert.match(a.resumen, /3D/i)
  assert.match(b.nombre, /Guerrero/i)
  assert.match(b.resumen, /Ola A/i)
  assert.match(c.nombre, /Chihuahua.*Garmendia/i)
  assert.match(c.resumen, /200 m/i)

  for (const nodo of NODOS_CANDIDATOS_PILOTO) {
    assert.equal(Object.isFrozen(nodo), true)
    assert.ok(nodo.nombre && nodo.resumen && nodo.zonaPac)
  }

  // Careta pública estricta sobre todo src/piloto-nodo.js
  const prohibidos = [
    '4269', '4,269', '3351', '3,351', '2929', '2,929', '2681', '2,681', '1484', '1,484',
    'Gilio', 'IMPLAN', 'Ladrillos', 'Ortiz Tirado',
    'codigo_acceso', 'docs.google.com/spreadsheets', 'drive.google.com',
  ]
  const textoCombinado = `${SRC_PILOTO}\n${JSON.stringify({ FASES_PILOTO_60_DIAS, NODOS_CANDIDATOS_PILOTO, PAQUETE_ADHESION_FIDEICOMISO })}`
  for (const p of prohibidos) {
    assert.equal(textoCombinado.includes(p), false, `src/piloto-nodo.js no debe contener «${p}»`)
  }
})

test('PAQUETE_ADHESION_FIDEICOMISO resume beneficios y contraprestaciones del 21-oct', () => {
  assert.equal(Object.isFrozen(PAQUETE_ADHESION_FIDEICOMISO), true)
  assert.equal(Object.isFrozen(PAQUETE_ADHESION_FIDEICOMISO.beneficios), true)
  assert.equal(Object.isFrozen(PAQUETE_ADHESION_FIDEICOMISO.contraprestaciones), true)

  const titulosBenef = PAQUETE_ADHESION_FIDEICOMISO.beneficios.map((x) => x.titulo).join(' | ')
  assert.match(titulosBenef, /\+35%.*mesas/i)
  assert.match(titulosBenef, /1–2 vendedores itinerantes/i)
  assert.match(titulosBenef, /pantallas\/directorio/i)

  const titulosContra = PAQUETE_ADHESION_FIDEICOMISO.contraprestaciones.map((x) => x.titulo).join(' | ')
  assert.match(titulosContra, /Ruta urbanizada activa/i)
  assert.match(titulosContra, /Cuota CAM/i)
  assert.match(titulosContra, /Candado anti-especulación/i)
})

test('evaluarElegibilidadFideicomiso aplica los 3 estados de la regla 21-oct y alertaRenta', () => {
  // Fuera del PAC (sin zona o contexto_urbano), incluso si enRutaActiva es true
  for (const zonaPac of [undefined, null, '', 'sin_cuadra', 'contexto_urbano']) {
    const r = evaluarElegibilidadFideicomiso({ zonaPac, enRutaActiva: true })
    assert.equal(r.estado, 'fuera_del_pac')
    assert.equal(r.elegible, false)
    assert.equal(r.dentroDelPac, false)
    assert.deepEqual(r.beneficiosHabilitados, [])
    assert.equal(r.alertaRenta, false)
    assert.equal(r.advertenciaAntiEspeculacion, null)
  }

  // En PAC pero esperando ruta urbanizada activa
  for (const zonaPac of ['zona_nucleo', 'pac', 'parcial_pac']) {
    for (const enRutaActiva of [false, undefined, null, 'true', 1]) {
      const r = evaluarElegibilidadFideicomiso({ zonaPac, enRutaActiva })
      assert.equal(r.estado, 'en_pac_esperando_ruta')
      assert.equal(r.elegible, false)
      assert.equal(r.dentroDelPac, true)
      assert.equal(r.enRutaActiva, false)
      assert.deepEqual(r.beneficiosHabilitados, [])
    }
  }

  // En PAC + ruta urbanizada activa === true -> elegible
  for (const zonaPac of ['zona_nucleo', 'pac', 'parcial_pac']) {
    const r = evaluarElegibilidadFideicomiso({ zonaPac, enRutaActiva: true, estatusAsequibilidad: 'accesible' })
    assert.equal(r.estado, 'elegible_fideicomiso')
    assert.equal(r.elegible, true)
    assert.equal(r.dentroDelPac, true)
    assert.equal(r.enRutaActiva, true)
    assert.equal(r.beneficiosHabilitados.length, 3)
    assert.equal(r.alertaRenta, false)
    assert.equal(r.advertenciaAntiEspeculacion, null)
  }

  // Alerta anti-especulación cuando estatusAsequibilidad === 'riesgo_desplazamiento'
  const alertaElegible = evaluarElegibilidadFideicomiso({
    zonaPac: 'pac',
    enRutaActiva: true,
    estatusAsequibilidad: 'riesgo_desplazamiento',
  })
  assert.equal(alertaElegible.estado, 'elegible_fideicomiso')
  assert.equal(alertaElegible.alertaRenta, true)
  assert.match(alertaElegible.advertenciaAntiEspeculacion, /anti-especulación/i)

  const alertaFuera = evaluarElegibilidadFideicomiso({
    zonaPac: 'contexto_urbano',
    enRutaActiva: false,
    estatusAsequibilidad: 'riesgo_desplazamiento',
  })
  assert.equal(alertaFuera.estado, 'fuera_del_pac')
  assert.equal(alertaFuera.alertaRenta, true)
  assert.ok(alertaFuera.advertenciaAntiEspeculacion)
})

test('extraerMarcaRutaActiva y aplicarMarcaRutaActiva son idempotentes y limpian el token', () => {
  assert.equal(MARCA_RUTA_ACTIVA, '[RUTA_ACTIVA]')
  assert.deepEqual(extraerMarcaRutaActiva(undefined), { enRutaActiva: false, notasLimpias: '' })
  assert.deepEqual(extraerMarcaRutaActiva(null), { enRutaActiva: false, notasLimpias: '' })
  assert.deepEqual(extraerMarcaRutaActiva(''), { enRutaActiva: false, notasLimpias: '' })
  assert.deepEqual(extraerMarcaRutaActiva('[RUTA_ACTIVA]'), { enRutaActiva: true, notasLimpias: '' })

  // Idempotencia al activar sobre texto vacío y con contenido
  const soloMarca1 = aplicarMarcaRutaActiva('', true)
  const soloMarca2 = aplicarMarcaRutaActiva(soloMarca1, true)
  assert.equal(soloMarca1, '[RUTA_ACTIVA]')
  assert.equal(soloMarca2, soloMarca1)
  assert.deepEqual(extraerMarcaRutaActiva(soloMarca2), { enRutaActiva: true, notasLimpias: '' })

  const conNota1 = aplicarMarcaRutaActiva('Frente sobre corredor Norte', true)
  const conNota2 = aplicarMarcaRutaActiva(conNota1, true)
  assert.equal(conNota1, 'Frente sobre corredor Norte [RUTA_ACTIVA]')
  assert.equal(conNota2, conNota1)
  assert.deepEqual(extraerMarcaRutaActiva(conNota2), {
    enRutaActiva: true,
    notasLimpias: 'Frente sobre corredor Norte',
  })

  // Limpieza de tokens duplicados y saltos de línea
  const sucia = 'Línea 1\n[RUTA_ACTIVA]\nLínea 2 [RUTA_ACTIVA]  [RUTA_ACTIVA]'
  const extraida = extraerMarcaRutaActiva(sucia)
  assert.deepEqual(extraida, { enRutaActiva: true, notasLimpias: 'Línea 1\nLínea 2' })

  // Idempotencia al desactivar y preservación de prefijos tipo fórmula
  const desactivada1 = aplicarMarcaRutaActiva(sucia, false)
  const desactivada2 = aplicarMarcaRutaActiva(desactivada1, false)
  assert.equal(desactivada1, 'Línea 1\nLínea 2')
  assert.equal(desactivada2, desactivada1)

  const formula = aplicarMarcaRutaActiva('+cmd|test', true)
  assert.deepEqual(extraerMarcaRutaActiva(formula), { enRutaActiva: true, notasLimpias: '+cmd|test' })
  assert.equal(aplicarMarcaRutaActiva(formula, false), '+cmd|test')
})

test('generarActaArranquePiloto produce minuta limpia con los datos del Día 1 y defaults seguros', () => {
  const actaA = generarActaArranquePiloto({
    nodoId: 'NODO-A',
    interlocutor: 'Coordinación Amalaya',
    fechaInicio: '2026-10-21',
    criteriosExito: 'Cerrar línea base en 10 días\nValidar modelo CAM al día 45',
  })
  assert.match(actaA, /Propuesta YoDesarrollo para Amalaya/)
  assert.match(actaA, /NODO-A · Cuadra piloto 25 \/ C10/)
  assert.match(actaA, /Coordinación Amalaya/)
  assert.match(actaA, /2026-10-21/)
  assert.match(actaA, /- Cerrar línea base en 10 días/)
  assert.match(actaA, /- Validar modelo CAM al día 45/)
  assert.match(actaA, /Días 1–10/)
  assert.match(actaA, /Días 11–45/)
  assert.match(actaA, /Día 60/)
  assert.equal(/<[^>]+>/.test(actaA), false, 'La minuta debe ser texto plano sin HTML')

  const actaDefault = generarActaArranquePiloto()
  assert.match(actaDefault, /Nodo seleccionado: Por definir/)
  assert.match(actaDefault, /Interlocutor de Amalaya: Por confirmar/)
  assert.equal(actaDefault.includes('undefined'), false)
  assert.equal(actaDefault.includes('null'), false)
})

function parseCsvRfc4180(csv) {
  const filas = []
  let fila = []
  let celda = ''
  let enComillas = false
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i]
    if (enComillas) {
      if (ch === '"') {
        if (csv[i + 1] === '"') {
          celda += '"'
          i++
        } else {
          enComillas = false
        }
      } else {
        celda += ch
      }
      continue
    }
    if (ch === '"') {
      enComillas = true
    } else if (ch === ',') {
      fila.push(celda)
      celda = ''
    } else if (ch === '\r' && csv[i + 1] === '\n') {
      fila.push(celda)
      filas.push(fila)
      fila = []
      celda = ''
      i++
    } else if (ch === '\n') {
      fila.push(celda)
      filas.push(fila)
      fila = []
      celda = ''
    } else {
      celda += ch
    }
  }
  fila.push(celda)
  filas.push(fila)
  assert.equal(enComillas, false, 'Todas las comillas RFC-4180 deben quedar cerradas')
  return filas
}

test('MATRIZ_ATRIBUTOS_LAMINA_14 define 14 atributos únicos congelados y completos', () => {
  assert.equal(Object.isFrozen(MATRIZ_ATRIBUTOS_LAMINA_14), true)
  assert.equal(MATRIZ_ATRIBUTOS_LAMINA_14.length, 14)

  const ids = new Set()
  const numeros = []
  const atributos = new Set()
  for (const item of MATRIZ_ATRIBUTOS_LAMINA_14) {
    assert.equal(Object.isFrozen(item), true)
    for (const campo of ['id', 'categoria', 'atributo', 'lineaBase', 'meta60d', 'metrica', 'vistaPortal']) {
      assert.equal(typeof item[campo], 'string', `Campo ${campo} debe ser string`)
      assert.ok(item[campo].trim().length > 0, `Campo ${campo} no debe estar vacío en ${item.id}`)
    }
    assert.equal(Number.isInteger(item.numero), true)
    assert.equal(ids.has(item.id), false, `ID duplicado en matriz: ${item.id}`)
    assert.equal(atributos.has(item.atributo), false, `Atributo duplicado en matriz: ${item.atributo}`)
    ids.add(item.id)
    atributos.add(item.atributo)
    numeros.push(item.numero)
  }
  assert.deepEqual(numeros, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])
})

test('KPIS_PILOTO_60_DIAS y resumirMatrizPiloto resumen métricas del piloto a 60 días', () => {
  assert.equal(Object.isFrozen(KPIS_PILOTO_60_DIAS), true)
  assert.ok(KPIS_PILOTO_60_DIAS.length >= 6)

  const kpiIds = new Set()
  for (const kpi of KPIS_PILOTO_60_DIAS) {
    assert.equal(Object.isFrozen(kpi), true)
    for (const campo of ['id', 'indicador', 'lineaBase', 'meta60d', 'frecuencia', 'responsable']) {
      assert.equal(typeof kpi[campo], 'string')
      assert.ok(kpi[campo].trim().length > 0, `KPI ${kpi.id} requiere ${campo}`)
    }
    assert.equal(kpiIds.has(kpi.id), false, `KPI duplicado: ${kpi.id}`)
    kpiIds.add(kpi.id)
  }

  const resumen = resumirMatrizPiloto()
  assert.equal(resumen.totalAtributos, 14)
  assert.equal(resumen.totalKpis, KPIS_PILOTO_60_DIAS.length)
  assert.equal(resumen.totalFases, 3)
  assert.equal(resumen.totalHitos, 14)
  assert.equal(resumen.horizonteDias, 60)
  assert.ok(resumen.categorias.length >= 4)
  assert.equal(resumen.categorias.reduce((acc, c) => acc + c.cantidad, 0), 14)
  assert.ok(resumen.vistasPortal.length >= 4)
  assert.match(resumen.resumenTexto, /14 atributos/i)
  assert.match(resumen.resumenTexto, /60 días/i)

  const resumenVacio = resumirMatrizPiloto([], [])
  assert.equal(resumenVacio.totalAtributos, 0)
  assert.equal(resumenVacio.totalKpis, 0)
  assert.deepEqual(resumenVacio.categorias, [])
})

test('exportarMatrizPilotoCsv aplica RFC-4180 y neutraliza inyección de fórmulas (=, +, -, @, tab, CR)', () => {
  const csvDefault = exportarMatrizPilotoCsv()
  const filasDefault = parseCsvRfc4180(csvDefault)
  assert.equal(filasDefault.length, 15, 'Debe incluir encabezado + 14 atributos')
  assert.deepEqual(filasDefault[0], [
    'ID', 'Número', 'Categoría', 'Atributo', 'Línea base', 'Meta 60 días', 'Métrica', 'Vista en portal',
  ])
  assert.equal(csvDefault.includes('\r\n'), true, 'Debe usar fin de línea CRLF RFC-4180')

  const csvVacio = exportarMatrizPilotoCsv([])
  const filasVacio = parseCsvRfc4180(csvVacio)
  assert.equal(filasVacio.length, 1)

  const listaPeligrosa = [
    {
      id: '=SUM(A1:A2)',
      numero: -1,
      categoria: '+1',
      atributo: '-1+cmd|calc',
      lineaBase: '@CMD("hola", 1)',
      meta60d: '\t=HYPERLINK("https://ejemplo.com")',
      metrica: '\r=1+1',
      vistaPortal: 'Texto con "comillas", coma y\nsalto de línea',
    },
  ]
  const csvSeguro = exportarMatrizPilotoCsv(listaPeligrosa)
  const filasSeguras = parseCsvRfc4180(csvSeguro)
  assert.equal(filasSeguras.length, 2)

  assert.deepEqual(filasSeguras[1], [
    "'=SUM(A1:A2)",
    "'-1",
    "'+1",
    "'-1+cmd|calc",
    "'@CMD(\"hola\", 1)",
    "'\t=HYPERLINK(\"https://ejemplo.com\")",
    "'\r=1+1",
    'Texto con "comillas", coma y\nsalto de línea',
  ])
  assert.ok(csvSeguro.includes('"\'=SUM(A1:A2)"'))
  assert.ok(csvSeguro.includes('"\'+1"'))
  assert.ok(csvSeguro.includes('"\'-1"'))
  assert.ok(csvSeguro.includes('"\'@CMD(""hola"", 1)"'))
  assert.ok(csvSeguro.includes('"\'\t=HYPERLINK(""https://ejemplo.com"")"'))
  assert.ok(csvSeguro.includes('"\'\r=1+1"'))
  for (const celda of filasSeguras[1]) {
    assert.equal(/^[=+\-@\t\r]/.test(celda), false, `Celda no neutralizada: ${JSON.stringify(celda)}`)
  }
})

test('PlanAccion.jsx integra sección plegable Matriz de 14 atributos y Piloto 60 días con descarga CSV', () => {
  assert.match(SRC_PLAN_ACCION, /Matriz de 14 atributos y Piloto 60 días/)
  assert.match(SRC_PLAN_ACCION, /exportarMatrizPilotoCsv/)
  assert.match(SRC_PLAN_ACCION, /resumirMatrizPiloto/)

  const hookStore = new Map()
  let path = 'root'
  let idx = 0
  const h = (type, props, ...children) => ({
    type,
    props: props || {},
    children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== true),
  })
  const Fragment = Symbol('Fragment')
  const api = {
    useState: (init) => {
      const k = `${path}:${idx++}`
      if (!hookStore.has(k)) hookStore.set(k, typeof init === 'function' ? init() : init)
      return [hookStore.get(k), (v) => hookStore.set(k, typeof v === 'function' ? v(hookStore.get(k)) : v)]
    },
    useEffect: () => {},
    useMemo: (fn) => fn(),
    Fragment,
  }
  const renderArbol = (node, nodePath = 'root') => {
    if (node == null || typeof node !== 'object') return node
    if (Array.isArray(node)) return node.map((c, i) => renderArbol(c, `${nodePath}[${i}]`))
    if (typeof node.type === 'function') {
      const prevPath = path
      const prevIdx = idx
      const compPath = `${nodePath}/${node.type.name || 'anon'}`
      path = compPath
      idx = 0
      const out = node.type({ ...(node.props || {}), children: node.children })
      path = prevPath
      idx = prevIdx
      return renderArbol(out, compPath)
    }
    return { ...node, children: (node.children || []).map((c, i) => renderArbol(c, `${nodePath}.${i}`)) }
  }
  const nodosDe = (el) => (!el || typeof el !== 'object')
    ? []
    : (Array.isArray(el) ? el.flatMap(nodosDe) : [el, ...nodosDe(el.children || el.props?.children)])
  const textoDe = (el) => {
    if (el == null || typeof el === 'boolean') return ''
    if (typeof el === 'string' || typeof el === 'number') return String(el)
    if (Array.isArray(el)) return el.map(textoDe).join('')
    return textoDe(el.children) + (el.props?.children ? textoDe(el.props.children) : '')
  }

  const { code } = transformSync(SRC_PLAN_ACCION, {
    loader: 'jsx',
    jsxFactory: '__h',
    jsxFragment: '__Frag',
    format: 'cjs',
    sourcefile: 'src/componentes/PlanAccion.jsx',
  })

  const blobs = []
  const clicks = []
  const revokes = []
  const mod = { exports: {} }
  const icono = new Proxy({}, { get: (_t, prop) => () => ({ type: String(prop), props: {}, children: [] }) })
  const datosMock = {
    Espacios: [{ id: 'E-001', nombre: 'Foro Amalaya' }],
    Metas: [{ id: 'M-1', texto: 'Meta piloto', responsable: 'Socio' }],
    Objetivos: [{ id: 'O-1', meta: 'M-1', texto: 'Objetivo 1' }],
    Tareas: [{ id: 'T-1', objetivo_id: 'O-1', espacio_id: 'E-001', texto: 'Validar nodo', responsable: 'Socio', fecha: '2026-12-20', hecho: 'no' }],
    Rutas: [],
    Paradas: [],
  }
  const mocks = {
    react: api,
    'lucide-react': icono,
    '../datos.jsx': { usarDatos: () => ({ sesion: { rol: 'editor', nombre: 'Socio' }, datos: datosMock, modo: 'vivo', crearFila: async () => ({}), editarFila: async () => ({}), borrarFila: async () => true }) },
    '../roles.js': { puedeEditarRol: () => true },
    './Rutas.jsx': { leerElementos: () => [] },
    '../moac.js': {
      semaforo: () => 'verde',
      accionesSinObjetivo: () => [],
      peticionesDe: () => [],
      avanceObjetivo: () => ({ total: 1, hechas: 0 }),
      filtrarTareasMoac: (t) => t,
      contarAlertasMoac: () => ({ sinObjetivo: 0, sinResponsable: 0, vencidas: 0, mias: 1 }),
    },
    '../ux-vistas.js': { MAX_LOTE_TAREAS: 25, resumirLoteTareas: () => null },
    '../piloto-nodo.js': pilotoModulo,
  }
  class BlobMock {
    constructor(parts, opts) { this.parts = parts; this.type = opts?.type || '' }
  }
  const urlMock = {
    createObjectURL(blob) { blobs.push(blob); return 'blob:matriz-14' },
    revokeObjectURL(u) { revokes.push(u) },
  }
  const docMock = {
    createElement(tag) {
      return { tag, href: '', download: '', click() { clicks.push({ href: this.href, download: this.download }) } }
    },
  }
  vm.runInNewContext(code, {
    module: mod,
    exports: mod.exports,
    require: (id) => mocks[id] || {},
    __h: h,
    __Frag: Fragment,
    Blob: BlobMock,
    URL: urlMock,
    document: docMock,
    setTimeout,
    clearTimeout,
    Promise,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Error,
    RegExp,
    JSON,
    Date,
    Math,
    Intl: globalThis.Intl,
  }, { timeout: 2000 })

  const PlanAccion = mod.exports.default
  let tree = renderArbol(h(PlanAccion, {}), 'root')
  let nodos = nodosDe(tree)

  const secMatriz = nodos.find((n) => n.type === 'section' && n.props?.['aria-label'] === 'Matriz de 14 atributos y Piloto 60 días')
  assert.ok(secMatriz, 'Debe renderizar sección Matriz de 14 atributos y Piloto 60 días')
  assert.match(textoDe(secMatriz), /14 atributos/i)
  assert.match(textoDe(secMatriz), /KPIs piloto 60 días/i)

  const btnToggle = nodosDe(secMatriz).find((n) => n.type === 'button' && n.props?.['aria-controls'] === 'panel-matriz-piloto')
  assert.ok(btnToggle, 'Debe existir botón plegable de matriz y KPIs')
  assert.equal(btnToggle.props['aria-expanded'], false, 'Debe arrancar plegada')
  assert.equal(nodosDe(secMatriz).some((n) => n.props?.id === 'panel-matriz-piloto'), false, 'Tabla oculta cuando está plegada')

  // Desplegar sección
  btnToggle.props.onClick()
  tree = renderArbol(h(PlanAccion, {}), 'root')
  nodos = nodosDe(tree)
  const secAbierta = nodos.find((n) => n.type === 'section' && n.props?.['aria-label'] === 'Matriz de 14 atributos y Piloto 60 días')
  const btnAbierto = nodosDe(secAbierta).find((n) => n.type === 'button' && n.props?.['aria-controls'] === 'panel-matriz-piloto')
  assert.equal(btnAbierto.props['aria-expanded'], true)
  const panel = nodosDe(secAbierta).find((n) => n.props?.id === 'panel-matriz-piloto')
  assert.ok(panel, 'Debe mostrar el detalle al desplegar')
  const txtPanel = textoDe(panel)
  for (const attr of MATRIZ_ATRIBUTOS_LAMINA_14) {
    assert.equal(txtPanel.includes(attr.atributo), true, `Falta atributo en tabla: ${attr.atributo}`)
  }
  for (const kpi of KPIS_PILOTO_60_DIAS) {
    assert.equal(txtPanel.includes(kpi.id) && txtPanel.includes(kpi.indicador), true, `Falta KPI en tabla: ${kpi.id}`)
  }

  // Descargar CSV
  const btnCsv = nodosDe(secAbierta).find((n) => n.type === 'button' && textoDe(n).includes('Descargar CSV'))
  assert.ok(btnCsv, 'Debe existir botón Descargar CSV')
  btnCsv.props.onClick()
  assert.equal(blobs.length, 1)
  assert.equal(clicks.length, 1)
  assert.equal(clicks[0].download, 'amalaya-matriz-14-atributos-piloto60.csv')
  const csvDescargado = blobs[0].parts.join('')
  assert.equal(csvDescargado, exportarMatrizPilotoCsv(MATRIZ_ATRIBUTOS_LAMINA_14))
})

test('Careta estricta y ausencia de jerga prohibida en piloto-nodo.js y PlanAccion.jsx', () => {
  const jergaProhibida = [
    ['chat', 'gpt'].join(''),
    ['open', 'ai'].join(''),
    ['anthro', 'pic'].join(''),
    ['clau', 'de'].join(''),
    ['gemi', 'ni'].join(''),
    ['co', 'dex'].join(''),
    ['her', 'mes'].join(''),
    ['l', 'l', 'm'].join(''),
    ['inteligencia ', 'artificial'].join(''),
    ['chat', 'bot'].join(''),
    ['co', 'pilot'].join(''),
  ]
  const datosProhibidos = [
    '4269', '4,269', '3351', '3,351', '2929', '2,929', '2681', '2,681', '1484', '1,484',
    'Gilio', 'IMPLAN', 'Ladrillos', 'Ortiz Tirado',
    'codigo_acceso', 'docs.google.com/spreadsheets', 'drive.google.com',
  ]
  const cuerpos = [
    { nombre: 'src/piloto-nodo.js', texto: SRC_PILOTO },
    { nombre: 'src/componentes/PlanAccion.jsx', texto: SRC_PLAN_ACCION },
  ]
  for (const { nombre, texto } of cuerpos) {
    const lower = texto.toLowerCase()
    for (const j of jergaProhibida) {
      assert.equal(lower.includes(j), false, `${nombre} no debe mencionar jerga prohibida (${j})`)
    }
    for (const d of datosProhibidos) {
      assert.equal(texto.includes(d), false, `${nombre} no debe contener dato prohibido (${d})`)
    }
  }
})

let fallos = 0
for (const c of casos) {
  try {
    c.fn()
    console.log(`  ✓ ${c.nombre}`)
  } catch (err) {
    fallos++
    console.error(`  ✗ ${c.nombre}\n    ${err.stack || err.message}`)
  }
}

console.log(`\nResultado pruebas Piloto de Nodo: ${casos.length - fallos}/${casos.length} bloques aprobados.`)
if (fallos > 0) process.exit(1)
