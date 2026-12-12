#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mapaConfig, configNum, resumenGlobal } from '../src/calc.js'
import { FUENTE_RECINTO, leerRecintos, consolidarRecintos } from '../src/recintos.js'
import { moneda, metros2 } from '../src/formato.js'

const baseDatos = {
  espacios: [
    { id: 'E-001', nombre: 'Escuela demo', tipo: 'escuela', m2: 400 },
    { id: 'E-002', nombre: 'Venue demo', tipo: 'venue', m2: 1200 },
  ],
  factores: [
    { id: 'F-001', espacio_id: 'E-001', etiqueta: 'Alumnos', valor: 20 },
    { id: 'F-002', espacio_id: 'E-001', etiqueta: 'Mensualidad', valor: 2500 },
  ],
  lineas: [
    { id: 'L-001', espacio_id: 'E-001', escenario_id: '', concepto: 'Colegiaturas', tipo: 'ingreso', monto_anual: '=alumnos * mensualidad * 12' },
    { id: 'L-002', espacio_id: 'E-001', escenario_id: '', concepto: 'Regalías de grabaciones', tipo: 'ingreso', monto_anual: '200000' },
    { id: 'L-003', espacio_id: 'E-001', escenario_id: '', concepto: 'Operación', tipo: 'costo', monto_anual: '300000' },
    { id: 'L-004', espacio_id: 'E-002', escenario_id: '', concepto: 'Renta del venue', tipo: 'ingreso', monto_anual: '900000' },
    { id: 'L-005', espacio_id: 'E-002', escenario_id: '', concepto: 'Operación', tipo: 'costo', monto_anual: '400000' },
  ],
  escenarios: [],
  config: mapaConfig([
    { clave: 'valor_m2_escuela', valor: '15000' },
    { clave: 'valor_m2_venue', valor: '18000' },
    { clave: 'costo_m2_escuela', valor: '9000' },
    { clave: 'costo_m2_venue', valor: '12000' },
    { clave: 'gastos_generales', valor: '1000000' },
    { clave: 'acciones_emitidas', valor: '10000' },
    { clave: 'multiplo_operativo', valor: '6' },
    { clave: 'multiplo_regalias', valor: '4' },
  ]),
}

// 1. split_distrito ausente => retrocompatibilidad al 100%
const sinSplit = resumenGlobal(baseDatos)
assert.equal(sinSplit.splitDistritoPct, 100)
assert.equal(sinSplit.regaliasBrutasTotal, 200000)
assert.equal(sinSplit.regaliasTotal, 200000)
assert.equal(sinSplit.valorPorAccion.regalias, 800000)
assert.equal(sinSplit.valorPorAccion.total, 33200000)
assert.equal(sinSplit.valorPorAccion.porAccion, 3320)

// 2. split_distrito = 30 => multiplica regalías por 0.30 antes de multiplo_regalias sin duplicar en operativo
const conSplit30 = resumenGlobal({
  ...baseDatos,
  config: { ...baseDatos.config, split_distrito: '30' },
})
assert.equal(conSplit30.splitDistritoPct, 30)
assert.equal(conSplit30.regaliasBrutasTotal, 200000)
assert.equal(conSplit30.regaliasTotal, 60000)
assert.equal(conSplit30.valorPorAccion.operativo, 4800000)
assert.equal(conSplit30.valorPorAccion.regalias, 240000)
assert.equal(conSplit30.valorPorAccion.total, 27600000 + 4800000 + 240000)
assert.equal(conSplit30.valorPorAccion.porAccion, 3264)
const esc30 = conSplit30.porEspacio.find((x) => x.espacio.id === 'E-001')
assert.equal(esc30.regaliasValor, 240000)
assert.equal(
  conSplit30.porEspacio.reduce((s, x) => s + x.valor, 0),
  conSplit30.valorPorAccion.total
)
assert.equal(
  conSplit30.porEspacio.reduce((s, x) => s + x.porAccion, 0),
  conSplit30.valorPorAccion.porAccion
)

// 3. split_distrito = 0, vacío, >100 y negativo
const conSplit0 = resumenGlobal({ ...baseDatos, config: { ...baseDatos.config, split_distrito: '0' } })
assert.equal(conSplit0.splitDistritoPct, 0)
assert.equal(conSplit0.regaliasBrutasTotal, 200000)
assert.equal(conSplit0.regaliasTotal, 0)
assert.equal(conSplit0.valorPorAccion.regalias, 0)
assert.equal(conSplit0.porEspacio.find((x) => x.espacio.id === 'E-001').regaliasValor, 0)

const conSplitVacio = resumenGlobal({ ...baseDatos, config: { ...baseDatos.config, split_distrito: '   ' } })
assert.equal(conSplitVacio.splitDistritoPct, 100)
assert.equal(conSplitVacio.regaliasTotal, 200000)

const conSplitClampAlto = resumenGlobal({ ...baseDatos, config: { ...baseDatos.config, split_distrito: '180' } })
assert.equal(conSplitClampAlto.splitDistritoPct, 100)
assert.equal(conSplitClampAlto.regaliasTotal, 200000)

const conSplitClampBajo = resumenGlobal({ ...baseDatos, config: { ...baseDatos.config, split_distrito: '-15' } })
assert.equal(conSplitClampBajo.splitDistritoPct, 0)
assert.equal(conSplitClampBajo.regaliasTotal, 0)

// 4. Blindaje anti-NaN cuando total === 0 o acciones === 0
const ceroAcciones = resumenGlobal({ ...baseDatos, config: { ...baseDatos.config, acciones_emitidas: '0' } })
assert.equal(ceroAcciones.valorPorAccion.porAccion, null)
assert.ok(Number.isFinite(ceroAcciones.valorPorAccion.total))

const compensadoCero = resumenGlobal({
  espacios: [
    { id: 'E-A', nombre: 'Positivo', tipo: 'venue', m2: 100 },
    { id: 'E-B', nombre: 'Negativo', tipo: 'venue', m2: 0 },
  ],
  factores: [],
  lineas: [
    { id: 'L-A', espacio_id: 'E-A', escenario_id: '', concepto: 'Renta', tipo: 'ingreso', monto_anual: '100000' },
    { id: 'L-B', espacio_id: 'E-B', escenario_id: '', concepto: 'Costo', tipo: 'costo', monto_anual: '100000' },
  ],
  escenarios: [],
  config: { acciones_emitidas: '1000', multiplo_operativo: '6', valor_m2_venue: '0', costo_m2_venue: '0' },
})
assert.equal(compensadoCero.valorPorAccion.total, 0)
assert.equal(compensadoCero.valorPorAccion.porAccion, 0)
const accionesEf = configNum({ acciones_emitidas: '1000' }, 'acciones_emitidas', 0)
assert.equal(accionesEf, 1000)
for (const x of compensadoCero.porEspacio) {
  const inmobPorAccion = accionesEf > 0 ? x.inmobiliario / accionesEf : 0
  const opPorAccion = accionesEf > 0 ? x.operativo / accionesEf : 0
  const regPorAccion = accionesEf > 0 ? x.regaliasValor / accionesEf : 0
  assert.ok(Number.isFinite(inmobPorAccion) && !moneda(inmobPorAccion).includes('NaN'))
  assert.ok(Number.isFinite(opPorAccion) && !moneda(opPorAccion).includes('NaN'))
  assert.ok(Number.isFinite(regPorAccion) && !moneda(regPorAccion).includes('NaN'))
}

// 5. Integración leerRecintos + consolidarRecintos sin errores ni NaN
const planConDeuda = {
  version: 1,
  nombre: 'Recinto Norte',
  area: 800,
  activo: 12000000,
  deuda: 4000000,
  inversion: 9000000,
  multiplo: 6,
  multiploRegalias: 4,
  servicioDeuda: 800000,
  unidades: [
    {
      id: 'U-1',
      nombre: 'Foro',
      capacidad: 300,
      periodos: 20,
      ocupacion: 70,
      precio: 500,
      retencion: 30,
      extra: 40,
      variable: 15,
      fijos: 200000,
      renta: 100000,
      regalias: 100000,
      split: 30,
      costoRegalias: 10,
      area: 600,
    },
  ],
}
const planSinDeuda = {
  version: 1,
  nombre: 'Recinto Sur',
  area: 400,
  activo: 5000000,
  deuda: 0,
  inversion: 3500000,
  multiplo: 6,
  multiploRegalias: 4,
  servicioDeuda: 0,
  unidades: [
    {
      id: 'U-2',
      nombre: 'Galería',
      capacidad: 120,
      periodos: 12,
      ocupacion: 60,
      precio: 250,
      retencion: 40,
      extra: 20,
      variable: 10,
      fijos: 80000,
      renta: 40000,
      regalias: 0,
      split: 30,
      costoRegalias: 0,
      area: 300,
    },
  ],
}
const datosRecintos = {
  Config: [{ clave: 'acciones_emitidas', valor: '10000' }],
  Espacios: [
    { id: 'E-001', nombre: 'Recinto Norte' },
    { id: 'E-002', nombre: 'Recinto Sur' },
  ],
  Conocimientos: [
    { id: 'K-1', espacio_id: 'E-001', fuente: FUENTE_RECINTO, texto: JSON.stringify(planConDeuda) },
    { id: 'K-2', espacio_id: 'E-002', fuente: FUENTE_RECINTO, texto: JSON.stringify(planSinDeuda) },
  ],
}
const leidos = leerRecintos(datosRecintos)
assert.equal(leidos.errores.length, 0)
assert.equal(leidos.validos.length, 2)
const planes = leidos.validos.map((x) => x.plan)
const acciones = configNum(mapaConfig(datosRecintos.Config), 'acciones_emitidas', 0)

const consPrudente = consolidarRecintos(planes, acciones, 'prudente')
const consBase = consolidarRecintos(planes, acciones, 'base')
const consImpulso = consolidarRecintos(planes, acciones, 'impulso')
assert.equal(consBase.errores.length, 0)
assert.ok(consPrudente.valor < consBase.valor && consBase.valor < consImpulso.valor)
assert.equal(consBase.activo, 17000000)
assert.equal(consBase.deuda, 4000000)
assert.equal(consBase.servicio, 800000)
assert.equal(consBase.libre, consBase.flujo - consBase.servicio)
const dscr = consBase.servicio > 0 ? consBase.flujo / consBase.servicio : null
assert.ok(Number.isFinite(dscr) && dscr > 0)
assert.equal(consBase.porAccion, consBase.valor / 10000)
assert.equal(consolidarRecintos(planes, 0, 'base').porAccion, null)
assert.equal(consolidarRecintos([planSinDeuda], acciones, 'base').recintos[0].dscr, null)
assert.ok(!metros2(consBase.recintos[0].area).includes('NaN'))

// 6. Verificación de contrato en src/componentes/Reporte.jsx
const reporteSrc = readFileSync('src/componentes/Reporte.jsx', 'utf8')
assert.ok(!reporteSrc.includes('/ (v.total / v.porAccion)'), 'No debe dividir sin guarda contra 0/null')
assert.ok(reporteSrc.includes('accionesEf'))
assert.ok(reporteSrc.includes('totalSeguro'))
assert.ok(reporteSrc.includes("['admin', 'master'].includes(sesion?.rol) && modo !== 'demo'"))
assert.ok(reporteSrc.includes('Editar resumen'))
assert.ok(reporteSrc.includes('Guardar resumen'))
assert.ok(reporteSrc.includes('Editado desde Reporte'))
assert.ok(reporteSrc.includes('leerRecintos'))
assert.ok(reporteSrc.includes('consolidarRecintos'))
assert.ok(reporteSrc.includes('Consolidado de recintos y estructura financiera (Deuda, DSCR y escenarios)'))
for (const esc of ['prudente', 'base', 'impulso']) {
  assert.ok(reporteSrc.includes(`'${esc}'`), `Reporte.jsx debe soportar escenario ${esc}`)
}

console.log('Unificación financiera: split_distrito, blindaje anti-NaN, recintos y editor de resumen verificados.')
