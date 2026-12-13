#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AGENDA_DIURNA_SEMANAL,
  DEFAULTS_USO_DIURNO,
  LIMITES_USO_DIURNO,
  aplicarCapacidadForo,
  simularUsoDiurnoForo,
} from '../src/agenda-diurna.js'
import { FORO_FICHA_OFICIAL, PRESETS_AFORO_FORO } from '../src/foro-ficha.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')

function afirmarCongeladoProfundo(valor, ruta = 'objeto') {
  if (valor && typeof valor === 'object') {
    assert.equal(Object.isFrozen(valor), true, `${ruta} debe estar congelado con Object.freeze`)
    for (const [k, v] of Object.entries(valor)) {
      afirmarCongeladoProfundo(v, `${ruta}.${k}`)
    }
  }
}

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

// 7. Careta pública y ausencia total de dependencias React en módulos puros ESM
const agendaSrc = readFileSync(join(RAIZ, 'src/agenda-diurna.js'), 'utf8')
const foroFichaSrc = readFileSync(join(RAIZ, 'src/foro-ficha.js'), 'utf8')
const recintosJsxSrc = readFileSync(join(RAIZ, 'src/componentes/Recintos.jsx'), 'utf8')
const recintosCssSrc = readFileSync(join(RAIZ, 'src/componentes/recintos.css'), 'utf8')

assert.equal(/\bfrom\s+['"]react/.test(agendaSrc), false, 'src/agenda-diurna.js debe ser ESM puro sin React')
assert.equal(/\bfrom\s+['"]react/.test(foroFichaSrc), false, 'src/foro-ficha.js debe ser ESM puro sin React')

// 7b. Invariantes de FORO_FICHA_OFICIAL, PRESETS_AFORO_FORO y aplicarCapacidadForo
afirmarCongeladoProfundo(FORO_FICHA_OFICIAL, 'FORO_FICHA_OFICIAL')
afirmarCongeladoProfundo(PRESETS_AFORO_FORO, 'PRESETS_AFORO_FORO')

assert.equal(FORO_FICHA_OFICIAL.titulo, 'Foro Amalaya · El corazón acústico de Hermosillo')
assert.equal(FORO_FICHA_OFICIAL.fuente, 'Informe de Inversión · Foro Amalaya (Puebla Arquitectos, agosto 2026)')
assert.equal(FORO_FICHA_OFICIAL.superficieConstruidaM2, 2442)
assert.equal(FORO_FICHA_OFICIAL.aforoMaximoPie, 1428)
assert.equal(FORO_FICHA_OFICIAL.notaAforoPie, '~1,420 espectadores en planta arquitectónica')
assert.equal(FORO_FICHA_OFICIAL.aforoButacas, 952)
assert.deepEqual(FORO_FICHA_OFICIAL.estacionamiento, {
  healyCajones: 300,
  perifericoCajones: 600,
  resumen: '300 cajones HEALY · 600 periféricos',
})

assert.equal(FORO_FICHA_OFICIAL.programaAreas.length, 5, 'programaAreas debe contener las 5 zonas oficiales')
assert.deepEqual(
  FORO_FICHA_OFICIAL.programaAreas.map((z) => z.zona),
  ['Área pública', 'Área escénica', 'Área de artistas', 'Área de servicio', 'Área administrativa'],
)
const programaTxt = JSON.stringify(FORO_FICHA_OFICIAL.programaAreas)
for (const espacioRequerido of [
  'Vestíbulo', 'Taquilla', 'Paquetería', 'Snack Bar', 'Sanitarios', 'Espectadores', 'Plaza de acceso',
  'Escenario principal de grado industrial', 'Cabina de control acústico', 'Dirección técnica',
  'Camerinos', 'Camerino VIP', 'Camerino grupal', 'Green Room', 'Sala de ensayo',
  'Carga y descarga insonorizados', 'Estación fría', 'Almacenes', 'Taller', 'Áreas técnicas',
  'Recepción', 'Oficinas', 'Sala de juntas',
]) {
  assert.ok(programaTxt.includes(espacioRequerido), `programaAreas debe incluir «${espacioRequerido}»`)
}

const blindajeTxt = JSON.stringify(FORO_FICHA_OFICIAL.blindajeTecnico)
for (const tokenBlindaje of [
  'Masa-Resorte-Masa (MSM)',
  '20 cm',
  '100 mm',
  'losa flotante',
  'EDGE Advanced / LEED',
  '-40% OPEX',
  'IFC / Banco Mundial',
  'Arquitectura Reversible',
  'INAH-02-002 (Modalidad A)',
  '12%',
  'Triple Net (NNN)',
  'tótems interactivos',
]) {
  assert.ok(blindajeTxt.includes(tokenBlindaje), `blindajeTecnico debe incluir «${tokenBlindaje}»`)
}

const tesis = FORO_FICHA_OFICIAL.tesisInversion
assert.match(tesis.avisoEstudio, /Puebla Arquitectos, ago-2026/i)
assert.match(tesis.avisoEstudio, /tesis de estudio, no garantía/i)
assert.equal(tesis.tirApalancada, '19.5% – 23.0%')
assert.equal(tesis.moic, '2.2x – 2.5x (horizonte 5 años)')
assert.equal(tesis.yieldOnCost, '9.5% – 10.5%')
assert.equal(tesis.capRate, '8.5% – 11.5%')
assert.match(tesis.estructuraCapital, /70% Deuda Senior.*DSCR > 1\.25x.*30% Capital Propio/i)
assert.equal(tesis.cascada.length, 4)
assert.match(tesis.cascada[0], /Retorno de Capital.*100%/i)
assert.match(tesis.cascada[1], /Tasa Preferente.*8–10%/i)
assert.match(tesis.cascada[2], /Catch-up/i)
assert.match(tesis.cascada[3], /80\/20/i)
assert.match(tesis.referenciaSuelo, /60%.*12% trimestral/i)

assert.deepEqual(PRESETS_AFORO_FORO, [
  { id: 'conservador', etiqueta: 'Conservador · 800', capacidad: 800 },
  { id: 'butacas', etiqueta: 'Butacas · 952', capacidad: 952 },
  { id: 'pie', etiqueta: 'De pie · 1,428', capacidad: 1428 },
])

// Simulación con los 3 presets de aforo: a mayor aforo base, menor ocupación de equilibrio
const simsPreset = PRESETS_AFORO_FORO.map((p) => {
  const paramsPreset = aplicarCapacidadForo(DEFAULTS_USO_DIURNO, p.capacidad)
  assert.equal(paramsPreset.capacidadBaseForo, p.capacidad)
  const sim = simularUsoDiurnoForo(paramsPreset)
  afirmarTodoFinito(sim, `simPreset_${p.id}`)
  return sim
})
assert.ok(simsPreset[1].equilibrioNocturnoConDiurnoPct < simsPreset[0].equilibrioNocturnoConDiurnoPct)
assert.ok(simsPreset[2].equilibrioNocturnoConDiurnoPct < simsPreset[1].equilibrioNocturnoConDiurnoPct)
assert.equal(aplicarCapacidadForo(null, 999999).capacidadBaseForo, LIMITES_USO_DIURNO.capacidadBaseForo.max)
assert.equal(aplicarCapacidadForo(undefined, -10).capacidadBaseForo, LIMITES_USO_DIURNO.capacidadBaseForo.min)

const serialTodo = [
  JSON.stringify(AGENDA_DIURNA_SEMANAL),
  JSON.stringify(DEFAULTS_USO_DIURNO),
  JSON.stringify(FORO_FICHA_OFICIAL),
  JSON.stringify(PRESETS_AFORO_FORO),
  JSON.stringify(base),
  agendaSrc,
  foroFichaSrc,
  recintosJsxSrc,
  recintosCssSrc,
].join('\n')

const hash16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
const DIGESTS_CARETA = new Set([
  'd5358ec522f20c55', '957e984230c0adf1', 'b1b716da14a18f61', '45614290270f9909',
  '47f6c8c4b34d11e5', '1507e991ed63ae16', 'ccd3fbe81fa3a5a0', 'f2b813e6b9df9b38',
  'ba9ccef5409ef277', 'e9db363b9bbfbc97', 'f6166b45feca480d',
  '8284b92531032782', '74ccf63e6510aade',
])
const lowerTodo = serialTodo.toLowerCase()
const numsTodo = lowerTodo.replace(/(?<=\d),(?=\d)/g, '').match(/\d{4,}/g) || []
const tokensTodo = lowerTodo.match(/[a-z0-9_]+/g) || []
const wordsTodo = lowerTodo.match(/[a-z]+/g) || []
const bigramsTodo = wordsTodo.slice(0, -1).map((w, i) => `${w} ${wordsTodo[i + 1]}`)
const urlsTodo = (lowerTodo.match(/[a-z0-9.-]+\.[a-z]{2,}\/[a-z0-9_/-]+/g) || []).map((u) => u.split('/').slice(0, 2).join('/'))
for (const c of [...numsTodo, ...tokensTodo, ...bigramsTodo, ...urlsTodo]) {
  assert.equal(DIGESTS_CARETA.has(hash16(c)), false, `No debe incluir dato confidencial (${hash16(c)})`)
}
assert.doesNotMatch(serialTodo, /sk-[A-Za-z0-9_-]{20,}/, 'No debe incluir llaves o secretos')

// 8. Integración de Recintos.jsx y recintos.css (sin contaminar Conocimientos)
assert.match(recintosJsxSrc, /from\s+['"]\.\.\/agenda-diurna\.js['"]/)
assert.match(recintosJsxSrc, /from\s+['"]\.\.\/foro-ficha\.js['"]/)
assert.ok(recintosJsxSrc.includes('FORO_FICHA_OFICIAL'))
assert.ok(recintosJsxSrc.includes('PRESETS_AFORO_FORO'))
assert.ok(recintosJsxSrc.includes('AGENDA_DIURNA_SEMANAL'))
assert.ok(recintosJsxSrc.includes('DEFAULTS_USO_DIURNO'))
assert.ok(recintosJsxSrc.includes('simularUsoDiurnoForo'))
assert.ok(recintosJsxSrc.includes('Ficha técnica e inversión oficial · Puebla Arquitectos, ago 2026'))
assert.ok(
  recintosJsxSrc.includes('Agenda diurna y uso multipropósito del Foro («La calle también vive por la mañana»)'),
)
assert.ok(recintosJsxSrc.includes('puedeSimularDiurno'))
assert.ok(recintosJsxSrc.includes('cambiarUsoDiurno'))

const idxFichaOficial = recintosJsxSrc.indexOf('<section className="tarjeta recintos-foro-oficial" aria-labelledby="titulo-ficha-foro">')
const idxAgenda = recintosJsxSrc.indexOf('<section className="tarjeta recintos-agenda" aria-labelledby="titulo-agenda-diurna">')
assert.ok(idxFichaOficial >= 0, 'Recintos.jsx debe incluir la sección recintos-foro-oficial')
assert.ok(idxAgenda > idxFichaOficial, 'recintos-foro-oficial debe ubicarse antes de recintos-agenda')

const bloqueFichaOficial = recintosJsxSrc.slice(idxFichaOficial, idxAgenda)
assert.equal(
  (bloqueFichaOficial.match(/<details className="recintos-foro-details">/g) || []).length,
  3,
  'recintos-foro-oficial debe incluir exactamente 3 bloques colapsables recintos-foro-details',
)
assert.equal(
  (bloqueFichaOficial.match(/<Kpi\b/g) || []).length >= 8,
  true,
  'recintos-foro-oficial debe usar <Kpi> para los 4 KPIs principales y los parámetros de inversión',
)
assert.match(bloqueFichaOficial, /Área construida total/)
assert.match(bloqueFichaOficial, /Aforo máximo de pie/)
assert.match(bloqueFichaOficial, /Aforo en butacas/)
assert.match(bloqueFichaOficial, /Estacionamiento vinculado/)
assert.match(bloqueFichaOficial, /Tesis de estudio, no garantía/)

const idxSim = recintosJsxSrc.indexOf('<div className="recintos-agenda-sim">')
const idxPresets = recintosJsxSrc.indexOf('<div className="recintos-presets"')
const idxCampos = recintosJsxSrc.indexOf('<div className="recintos-campos mt-3"', idxSim)
assert.ok(idxSim >= 0 && idxPresets > idxSim && idxCampos > idxPresets, 'Los presets de aforo deben ir dentro de .recintos-agenda-sim y encima de .recintos-campos')
assert.ok(recintosJsxSrc.includes("cambiarUsoDiurno('capacidadBaseForo', preset.capacidad)"))
assert.ok(recintosJsxSrc.includes('aria-pressed={Number(usoDiurno.capacidadBaseForo) === preset.capacidad}'))

// Verificar que los manejadores de simulación diurna nunca llamen editarFila('Conocimientos'...)
const bloqueFnDiurno = recintosJsxSrc.slice(
  recintosJsxSrc.indexOf('function cambiarUsoDiurno'),
  recintosJsxSrc.indexOf('const estado=actual'),
)
assert.ok(bloqueFnDiurno.length > 0)
assert.equal(bloqueFnDiurno.includes('editarFila'), false, 'La simulación diurna no debe escribir en Conocimientos')

for (const claseCss of [
  '.recintos-foro-oficial',
  '.recintos-foro-details',
  '.recintos-foro-grid',
  '.recintos-foro-aviso',
  '.recintos-presets',
  '.recintos-preset-btn',
  '.recintos-agenda',
  '.recintos-agenda-grid',
  '.recintos-agenda-card',
  '.recintos-agenda-nota-mercado',
  '.recintos-kpi-detalle',
  '@media(max-width:640px)',
  '@media print',
]) {
  assert.ok(recintosCssSrc.includes(claseCss), `recintos.css debe definir ${claseCss}`)
}

// 9. Verificación sintáctica JSX de Recintos.jsx (si esbuild está disponible)
try {
  const esbuild = await import('esbuild')
  const jsxCompiled = esbuild.transformSync(recintosJsxSrc, { loader: 'jsx', jsx: 'automatic' })
  assert.ok(jsxCompiled.code && jsxCompiled.code.length > 0, 'esbuild debe compilar Recintos.jsx sin errores')
} catch (err) {
  if (err?.code !== 'ERR_MODULE_NOT_FOUND') throw err
}

// 10. Contraste WCAG >= 4.5:1 en la paleta cálida usada en recintos.css
for (const [fg, bg, etiqueta] of [
  ['#2C2925', '#FDFAF6', 'charcoal sobre paper'],
  ['#2C2925', '#F4F0E6', 'charcoal sobre cream'],
  ['#2C2925', '#F7EFE4', 'charcoal sobre hover cream'],
  ['#4F473E', '#FDFAF6', 'arena oscuro sobre paper'],
  ['#4F473E', '#F4F0E6', 'solo lectura y presets sobre cream'],
  ['#5E554B', '#F4F0E6', 'meta sobre cream'],
  ['#923A1D', '#FDFAF6', 'eyebrow y títulos sobre paper'],
  ['#923A1D', '#F4F0E6', 'días y summary sobre cream'],
  ['#923A1D', '#F8ECE2', 'preset activo sobre durazno cálido'],
  ['#8D452A', '#FDF3E7', 'horario sobre aviso cálido'],
  ['#255B44', '#EAF4EE', 'estado y destaque sobre fondo salvia'],
  ['#2C2925', '#F8ECE2', 'nota mercado y aviso estudio sobre durazno cálido'],
]) {
  const c = contraste(fg, bg)
  assert.ok(c >= 4.5, `Contraste insuficiente para ${etiqueta}: ${c.toFixed(2)}:1`)
}

console.log('Agenda diurna y ficha oficial del Foro: 4 bloques semanales, ficha técnica/inversión, 3 presets de aforo, simulador anti-NaN/clamps, careta pública, WCAG >= 4.5:1 e integración en Recintos verificados.')
