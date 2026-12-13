#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AGENDA_DIURNA_SEMANAL,
  DEFAULTS_USO_DIURNO,
  LIMITES_USO_DIURNO,
  simularUsoDiurnoForo,
} from '../src/agenda-diurna.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')

function afirmarTodoFinito(obj, ruta = 'resultado') {
  if (typeof obj === 'number') {
    assert.equal(Number.isNaN(obj), false, `${ruta} no debe ser NaN`)
    assert.equal(Number.isFinite(obj), true, `${ruta} debe ser finito (observado: ${obj})`)
    return
  }
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => afirmarTodoFinito(v, `${ruta}[${i}]`))
    return
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      afirmarTodoFinito(v, `${ruta}.${k}`)
    }
  }
}

function luminancia(hex) {
  const n = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

// 1. Invariantes de AGENDA_DIURNA_SEMANAL
assert.equal(Object.isFrozen(AGENDA_DIURNA_SEMANAL), true, 'AGENDA_DIURNA_SEMANAL debe estar congelada')
assert.equal(AGENDA_DIURNA_SEMANAL.length, 4, 'Debe incluir los 4 bloques de la Escena 13')
assert.deepEqual(
  AGENDA_DIURNA_SEMANAL.map((b) => b.id),
  ['lun_mar', 'jue_mie', 'sab_vie', 'dom'],
)
for (const bloque of AGENDA_DIURNA_SEMANAL) {
  assert.equal(Object.isFrozen(bloque), true, `Bloque ${bloque.id} debe estar congelado`)
  assert.ok(bloque.dias && bloque.titulo && bloque.descripcion && bloque.horario && bloque.vinculo)
}

const lunMar = AGENDA_DIURNA_SEMANAL[0]
assert.match(lunMar.dias, /Lunes.*Martes/i)
assert.match(lunMar.horario, /11:00\s*AM/i)
assert.ok(lunMar.retiroHoraMax !== null && lunMar.retiroHoraMax <= 11, 'lun_mar debe exigir retiro <= 11:00 AM')
assert.match(lunMar.descripcion, /Central de Abastos/i)
assert.match(lunMar.descripcion, /4[–-]5 puestos/i)
assert.match(lunMar.descripcion, /11:00\s*AM/i)

const jueMie = AGENDA_DIURNA_SEMANAL[1]
assert.match(jueMie.dias, /Jueves/i)
assert.match(jueMie.diaAlternativo, /Miércoles/i)
assert.match(jueMie.horario, /8:00[–-]11:00\s*AM/i)
assert.ok(jueMie.retiroHoraMax !== null && jueMie.retiroHoraMax <= 11, 'jue_mie debe retirar antes de las 11:00 AM')
assert.match(jueMie.descripcion, /desayunos/i)
assert.match(jueMie.descripcion, /vespertina/i)

const sabVie = AGENDA_DIURNA_SEMANAL[2]
assert.match(sabVie.dias, /Sábado/i)
assert.match(sabVie.diaAlternativo, /Viernes/i)
assert.match(sabVie.descripcion, /Arte sonorense/i)
assert.match(sabVie.descripcion, /exposiciones rotativas/i)
assert.match(sabVie.descripcion, /galería abierta/i)

const dom = AGENDA_DIURNA_SEMANAL[3]
assert.match(dom.dias, /Domingo/i)
assert.match(dom.descripcion, /bicicletas/i)
assert.match(dom.descripcion, /patines/i)
assert.match(dom.descripcion, /Mercado Municipal/i)
assert.match(dom.descripcion, /calendario de la ciudad/i)

// 2. Defaults conservadores y simulación base
assert.equal(Object.isFrozen(DEFAULTS_USO_DIURNO), true)
for (const clave of [
  'corporativosAnuales',
  'mercaditosAnuales',
  'talleresEnsayosAnuales',
  'comunitariosAnuales',
  'ingresoNetoPromedioEvento',
  'costoOperativoEvento',
  'fijosForoAnual',
  'capacidadBaseForo',
  'periodosNocturnosAnual',
  'margenNocturnoPorAsistente',
]) {
  assert.ok(Number.isFinite(DEFAULTS_USO_DIURNO[clave]) && DEFAULTS_USO_DIURNO[clave] > 0, `Falta default válido ${clave}`)
}

const base = simularUsoDiurnoForo()
afirmarTodoFinito(base)
const sumaEventosDefault =
  DEFAULTS_USO_DIURNO.corporativosAnuales +
  DEFAULTS_USO_DIURNO.mercaditosAnuales +
  DEFAULTS_USO_DIURNO.talleresEnsayosAnuales +
  DEFAULTS_USO_DIURNO.comunitariosAnuales
assert.equal(base.totalEventosDiurnos, sumaEventosDefault)
assert.equal(base.ingresoDiurnoBruto, sumaEventosDefault * DEFAULTS_USO_DIURNO.ingresoNetoPromedioEvento)
assert.equal(base.costoDiurnoOperativo, sumaEventosDefault * DEFAULTS_USO_DIURNO.costoOperativoEvento)
assert.equal(base.contribucionNetaDiurna, base.ingresoDiurnoBruto - base.costoDiurnoOperativo)
assert.ok(base.contribucionNetaDiurna > 0)
assert.equal(base.fijoCubiertoRestante, DEFAULTS_USO_DIURNO.fijosForoAnual - base.contribucionNetaDiurna)
assert.ok(base.equilibrioNocturnoConDiurnoPct < base.equilibrioNocturnoSinDiurnoPct)
assert.ok(base.reduccionPuntosPct > 0)
assert.equal(
  base.reduccionPuntosPct,
  Math.round((base.equilibrioNocturnoSinDiurnoPct - base.equilibrioNocturnoConDiurnoPct) * 100) / 100,
)
assert.match(base.notaRealidadMercado, /50 boletos/i)
assert.match(base.notaRealidadMercado, /bares locales/i)
assert.match(base.notaRealidadMercado, /diurna multipropósito/i)
assert.match(base.notaRealidadMercado, /concierto nocturno/i)
assert.equal(base.disclaimer, 'Supuestos editables de estudio · sin contratos ni aforos aprobados')

// 3. Cero eventos -> 0 reducción
const sinDiurno = simularUsoDiurnoForo({
  corporativosAnuales: 0,
  mercaditosAnuales: 0,
  talleresEnsayosAnuales: 0,
  comunitariosAnuales: 0,
})
afirmarTodoFinito(sinDiurno)
assert.equal(sinDiurno.totalEventosDiurnos, 0)
assert.equal(sinDiurno.ingresoDiurnoBruto, 0)
assert.equal(sinDiurno.costoDiurnoOperativo, 0)
assert.equal(sinDiurno.contribucionNetaDiurna, 0)
assert.equal(sinDiurno.fijoCubiertoRestante, DEFAULTS_USO_DIURNO.fijosForoAnual)
assert.equal(sinDiurno.equilibrioNocturnoConDiurnoPct, sinDiurno.equilibrioNocturnoSinDiurnoPct)
assert.equal(sinDiurno.reduccionPuntosPct, 0)

// 4. Suma de eventos reduce progresivamente la ocupación de equilibrio nocturno
const pocosEventos = simularUsoDiurnoForo({
  corporativosAnuales: 10,
  mercaditosAnuales: 15,
  talleresEnsayosAnuales: 10,
  comunitariosAnuales: 5,
})
const muchosEventos = simularUsoDiurnoForo({
  corporativosAnuales: 40,
  mercaditosAnuales: 60,
  talleresEnsayosAnuales: 50,
  comunitariosAnuales: 30,
})
assert.ok(pocosEventos.equilibrioNocturnoConDiurnoPct < sinDiurno.equilibrioNocturnoConDiurnoPct)
assert.ok(muchosEventos.equilibrioNocturnoConDiurnoPct < pocosEventos.equilibrioNocturnoConDiurnoPct)
assert.ok(muchosEventos.reduccionPuntosPct > pocosEventos.reduccionPuntosPct)

// 5. Saneamiento anti-NaN, negativos, tipos inválidos y denominadores en cero
for (const casoSucio of [
  null,
  'invalido',
  {
    corporativosAnuales: Number.NaN,
    mercaditosAnuales: -12,
    talleresEnsayosAnuales: '',
    comunitariosAnuales: null,
    ingresoNetoPromedioEvento: 'texto',
    costoOperativoEvento: -500,
    fijosForoAnual: Number.POSITIVE_INFINITY,
    capacidadBaseForo: 0,
    periodosNocturnosAnual: -3,
    margenNocturnoPorAsistente: Number.NaN,
  },
  {
    capacidadBaseForo: 0,
    periodosNocturnosAnual: 0,
    margenNocturnoPorAsistente: 0,
    fijosForoAnual: 1000000,
  },
]) {
  const res = simularUsoDiurnoForo(casoSucio)
  afirmarTodoFinito(res)
  assert.ok(res.totalEventosDiurnos >= 0)
  assert.ok(res.fijoCubiertoRestante >= 0)
  assert.ok(res.equilibrioNocturnoSinDiurnoPct >= 0 && res.equilibrioNocturnoSinDiurnoPct <= 100)
  assert.ok(res.equilibrioNocturnoConDiurnoPct >= 0 && res.equilibrioNocturnoConDiurnoPct <= 100)
}

// 6. Clamps razonables (eventos máximos, excedente sobre fijos, fijos extremos y margen negativo)
const clampEventosMax = simularUsoDiurnoForo({
  corporativosAnuales: 999999,
  mercaditosAnuales: 999999,
  talleresEnsayosAnuales: 999999,
  comunitariosAnuales: 999999,
})
afirmarTodoFinito(clampEventosMax)
assert.equal(clampEventosMax.parametros.corporativosAnuales, LIMITES_USO_DIURNO.corporativosAnuales.max)
assert.equal(clampEventosMax.totalEventosDiurnos, LIMITES_USO_DIURNO.corporativosAnuales.max * 4)
assert.equal(clampEventosMax.fijoCubiertoRestante, 0)
assert.equal(clampEventosMax.equilibrioNocturnoConDiurnoPct, 0)

const fijosExtremos = simularUsoDiurnoForo({
  fijosForoAnual: 95000000,
  capacidadBaseForo: 500,
  periodosNocturnosAnual: 30,
  margenNocturnoPorAsistente: 100,
})
afirmarTodoFinito(fijosExtremos)
assert.equal(fijosExtremos.equilibrioNocturnoSinDiurnoPct, 100)
assert.equal(fijosExtremos.excedeCapacidadSinDiurno, true)

const costoMayorIngreso = simularUsoDiurnoForo({
  corporativosAnuales: 20,
  mercaditosAnuales: 0,
  talleresEnsayosAnuales: 0,
  comunitariosAnuales: 0,
  ingresoNetoPromedioEvento: 5000,
  costoOperativoEvento: 15000,
})
afirmarTodoFinito(costoMayorIngreso)
assert.equal(costoMayorIngreso.contribucionNetaDiurna, -200000)
assert.ok(costoMayorIngreso.equilibrioNocturnoConDiurnoPct >= costoMayorIngreso.equilibrioNocturnoSinDiurnoPct)

// 7. Careta pública y ausencia total de dependencias React en src/agenda-diurna.js
const agendaSrc = readFileSync(join(RAIZ, 'src/agenda-diurna.js'), 'utf8')
const recintosJsxSrc = readFileSync(join(RAIZ, 'src/componentes/Recintos.jsx'), 'utf8')
const recintosCssSrc = readFileSync(join(RAIZ, 'src/componentes/recintos.css'), 'utf8')

assert.equal(/\bfrom\s+['"]react/.test(agendaSrc), false, 'src/agenda-diurna.js debe ser ESM puro sin React')

const serialTodo = [
  JSON.stringify(AGENDA_DIURNA_SEMANAL),
  JSON.stringify(DEFAULTS_USO_DIURNO),
  JSON.stringify(base),
  agendaSrc,
  recintosJsxSrc,
  recintosCssSrc,
].join('\n')

for (const prohibido of [
  '4269', '4,269', '3351', '3,351', '2929', '2,929', '2681', '2,681', '1484', '1,484',
  'Gilio', 'IMPLAN', 'Ladrillos', 'Ortiz Tirado', 'codigo_acceso', 'docs.google.com/spreadsheets',
]) {
  assert.equal(serialTodo.includes(prohibido), false, `No debe incluir dato confidencial «${prohibido}»`)
}

// 8. Integración de Recintos.jsx y recintos.css (sin contaminar Conocimientos)
assert.match(recintosJsxSrc, /from\s+['"]\.\.\/agenda-diurna\.js['"]/)
assert.ok(recintosJsxSrc.includes('AGENDA_DIURNA_SEMANAL'))
assert.ok(recintosJsxSrc.includes('DEFAULTS_USO_DIURNO'))
assert.ok(recintosJsxSrc.includes('simularUsoDiurnoForo'))
assert.ok(
  recintosJsxSrc.includes('Agenda diurna y uso multipropósito del Foro («La calle también vive por la mañana»)'),
)
assert.ok(recintosJsxSrc.includes('puedeSimularDiurno'))
assert.ok(recintosJsxSrc.includes('cambiarUsoDiurno'))

// Verificar que los manejadores de simulación diurna nunca llamen editarFila('Conocimientos'...)
const bloqueFnDiurno = recintosJsxSrc.slice(
  recintosJsxSrc.indexOf('function cambiarUsoDiurno'),
  recintosJsxSrc.indexOf('const estado=actual'),
)
assert.ok(bloqueFnDiurno.length > 0)
assert.equal(bloqueFnDiurno.includes('editarFila'), false, 'La simulación diurna no debe escribir en Conocimientos')

for (const claseCss of [
  '.recintos-agenda',
  '.recintos-agenda-grid',
  '.recintos-agenda-card',
  '.recintos-agenda-nota-mercado',
  '.recintos-kpi-detalle',
]) {
  assert.ok(recintosCssSrc.includes(claseCss), `recintos.css debe definir ${claseCss}`)
}

// 9. Verificación sintáctica JSX de Recintos.jsx (si esbuild está disponible)
try {
  const esbuild = await import('esbuild')
  esbuild.transformSync(recintosJsxSrc, { loader: 'jsx', jsx: 'automatic' })
} catch (err) {
  if (err?.code !== 'ERR_MODULE_NOT_FOUND') throw err
}

// 10. Contraste WCAG >= 4.5:1 en la paleta cálida usada en recintos.css
for (const [fg, bg, etiqueta] of [
  ['#2C2925', '#FDFAF6', 'charcoal sobre paper'],
  ['#2C2925', '#F4F0E6', 'charcoal sobre cream'],
  ['#4F473E', '#FDFAF6', 'arena oscuro sobre paper'],
  ['#4F473E', '#F4F0E6', 'solo lectura sobre cream'],
  ['#5E554B', '#F4F0E6', 'meta sobre cream'],
  ['#923A1D', '#FDFAF6', 'eyebrow sobre paper'],
  ['#923A1D', '#F4F0E6', 'días sobre cream'],
  ['#8D452A', '#FDF3E7', 'horario sobre aviso cálido'],
  ['#255B44', '#EAF4EE', 'estado sobre fondo salvia'],
  ['#2C2925', '#F8ECE2', 'nota mercado sobre durazno cálido'],
]) {
  const c = contraste(fg, bg)
  assert.ok(c >= 4.5, `Contraste insuficiente para ${etiqueta}: ${c.toFixed(2)}:1`)
}

console.log('Agenda diurna: 4 bloques semanales, simulador anti-NaN/clamps, careta pública, WCAG >= 4.5:1 e integración en Recintos verificados.')
