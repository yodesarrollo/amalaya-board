#!/usr/bin/env node
// Pruebas de M13-05:
// Piloto de 60 días (primer nodo), candidatos careta-safe, elegibilidad al
// Fideicomiso PAC (regla 21-oct + alerta anti-especulación), helpers de marca
// [RUTA_ACTIVA] en notas y generador de minuta de arranque del Día 1.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  CLAVE_BORRADOR_PILOTO_60,
  FASES_PILOTO_60_DIAS,
  MARCA_RUTA_ACTIVA,
  NODOS_CANDIDATOS_PILOTO,
  PAQUETE_ADHESION_FIDEICOMISO,
  aplicarMarcaRutaActiva,
  evaluarElegibilidadFideicomiso,
  extraerMarcaRutaActiva,
  generarActaArranquePiloto,
} from '../src/piloto-nodo.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC_PILOTO = readFileSync(join(RAIZ, 'src/piloto-nodo.js'), 'utf8')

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
