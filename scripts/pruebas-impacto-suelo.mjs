#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transformSync } from 'esbuild'

import {
  RESUMEN_PLUSVALIA_PAC,
  CORREDORES_SUELO_PAC,
  INDICADORES_MACRO_HOJA3,
  calcularDeltaEscenario,
  formatoValorM2,
  formatoDeltaTexto,
} from '../src/impacto-suelo.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8')

let aprobadas = 0
function test(nombre, fn) {
  fn()
  aprobadas++
  console.log(`  ✓ ${nombre}`)
}

console.log('Impacto suelo PAC y UX-21 — pruebas unitarias, careta y JSX')

// 1. Pureza ESM de src/impacto-suelo.js
test('src/impacto-suelo.js es ESM puro sin React ni dependencias de sesión/DOM', () => {
  const src = leer('src/impacto-suelo.js')
  assert.doesNotMatch(src, /from\s+['"]react(?:-dom)?['"]/i)
  assert.doesNotMatch(src, /require\(['"]react/i)
  assert.doesNotMatch(src, /datos\.jsx|config\.js/i)
  assert.doesNotMatch(src, /\b(window|document|localStorage|sessionStorage)\b/)
})

// 2. Fórmula exacta +34.9%, resumen y 5 corredores congelados
test('RESUMEN_PLUSVALIA_PAC, CORREDORES_SUELO_PAC e INDICADORES_MACRO_HOJA3 cumplen cifras y congelado', () => {
  assert.equal(Object.isFrozen(RESUMEN_PLUSVALIA_PAC), true)
  assert.equal(RESUMEN_PLUSVALIA_PAC.valorActualM2, 5919.54)
  assert.equal(RESUMEN_PLUSVALIA_PAC.valorAmalayaM2, 7985.46)
  assert.equal(RESUMEN_PLUSVALIA_PAC.incrementoM2, 2065.92)
  const pctCalculado = Number(
    (((RESUMEN_PLUSVALIA_PAC.valorAmalayaM2 - RESUMEN_PLUSVALIA_PAC.valorActualM2) / RESUMEN_PLUSVALIA_PAC.valorActualM2) * 100).toFixed(1),
  )
  assert.equal(pctCalculado, 34.9)
  assert.equal(RESUMEN_PLUSVALIA_PAC.incrementoPct, 34.9)
  assert.match(RESUMEN_PLUSVALIA_PAC.fuente, /sin lotes individuales/i)

  assert.equal(Object.isFrozen(CORREDORES_SUELO_PAC), true)
  assert.equal(CORREDORES_SUELO_PAC.length, 5)
  assert.deepEqual(
    CORREDORES_SUELO_PAC.map((c) => c.id),
    ['chihuahua', 'serdan', 'garmendia', 'obregon', 'sufragio'],
  )

  const nombresEsperados = [
    'Chihuahua y ZH Centro',
    'Serdán',
    'Garmendia',
    'Álvaro Obregón',
    'Sufragio Efectivo',
  ]
  assert.deepEqual(CORREDORES_SUELO_PAC.map((c) => c.nombre), nombresEsperados)

  for (const c of CORREDORES_SUELO_PAC) {
    assert.equal(Object.isFrozen(c), true, `Corredor ${c.id} debe estar congelado`)
    for (const campo of ['cat2013', 'cat2023', 'cat2027', 'tcm13_27Pct', 'com2027Base', 'amalayaConservador', 'amalayaBase', 'amalayaAlto']) {
      assert.ok(Number.isFinite(c[campo]) && c[campo] > 0, `${c.id}.${campo} debe ser finito y positivo`)
    }
    assert.ok(
      c.cat2013 < c.cat2023 && c.cat2023 < c.cat2027 && c.cat2027 < c.com2027Base &&
      c.com2027Base < c.amalayaConservador && c.amalayaConservador < c.amalayaBase && c.amalayaBase < c.amalayaAlto,
      `${c.id} debe mantener progresión ordenada de valores`,
    )
  }

  assert.equal(Object.isFrozen(INDICADORES_MACRO_HOJA3), true)
  assert.equal(INDICADORES_MACRO_HOJA3.length, 7)
  for (const ind of INDICADORES_MACRO_HOJA3) {
    assert.equal(Object.isFrozen(ind), true)
  }
  assert.equal(INDICADORES_MACRO_HOJA3[0].estado, 'calculado')
  assert.equal(INDICADORES_MACRO_HOJA3[0].nombre, 'Valor promedio del suelo (zona de influencia)')
  assert.equal(INDICADORES_MACRO_HOJA3[0].actual, '$5,919.54 / m²')
  assert.equal(INDICADORES_MACRO_HOJA3[0].amalaya, '$7,985.46 / m² (+34.9%)')

  const pendientes = INDICADORES_MACRO_HOJA3.slice(1)
  assert.equal(pendientes.length, 6)
  assert.deepEqual(
    pendientes.map((p) => p.nombre),
    [
      'Valor total del patrimonio inmobiliario del polígono',
      'Recaudación potencial de predial',
      'Nuevas inversiones inducidas',
      'Empleos permanentes',
      'Flujo diario de visitantes',
      'Ocupación de locales comerciales',
    ],
  )
  for (const p of pendientes) {
    assert.equal(p.estado, 'pendiente_censo')
    assert.equal(p.actual, null)
    assert.equal(p.amalaya, null)
  }
})

// 3. calcularDeltaEscenario ante 0, negativos, NaN, strings y valores válidos
test('calcularDeltaEscenario maneja 0, negativos, NaN, strings y valores válidos sin NaN ni Infinity', () => {
  // Válidos positivos
  assert.deepEqual(calcularDeltaEscenario(1000, 1250), { deltaAbs: 250, deltaPct: 25 })
  assert.deepEqual(calcularDeltaEscenario(1000, 800), { deltaAbs: -200, deltaPct: -20 })
  const dPac = calcularDeltaEscenario(RESUMEN_PLUSVALIA_PAC.valorActualM2, RESUMEN_PLUSVALIA_PAC.valorAmalayaM2)
  assert.ok(Math.abs(dPac.deltaAbs - 2065.92) < 1e-6)
  assert.equal(Number(dPac.deltaPct.toFixed(1)), 34.9)

  // Iguales (sin -0)
  const eq = calcularDeltaEscenario(100, 100)
  assert.equal(Object.is(eq.deltaAbs, 0), true)
  assert.equal(Object.is(eq.deltaPct, 0), true)

  // Base cero => deltaPct null, deltaAbs seguro
  assert.deepEqual(calcularDeltaEscenario(0, 500), { deltaAbs: 500, deltaPct: null })
  assert.deepEqual(calcularDeltaEscenario(0, -250), { deltaAbs: -250, deltaPct: null })
  const ceroCero = calcularDeltaEscenario(0, 0)
  assert.equal(Object.is(ceroCero.deltaAbs, 0), true)
  assert.equal(ceroCero.deltaPct, null)
  const negCero = calcularDeltaEscenario(-0, 0)
  assert.equal(Object.is(negCero.deltaAbs, 0), true)
  assert.equal(negCero.deltaPct, null)

  // Negativos
  assert.deepEqual(calcularDeltaEscenario(-100, -50), { deltaAbs: 50, deltaPct: 50 })
  assert.deepEqual(calcularDeltaEscenario(-100, -150), { deltaAbs: -50, deltaPct: -50 })
  assert.deepEqual(calcularDeltaEscenario(-100, 100), { deltaAbs: 200, deltaPct: 200 })
  assert.deepEqual(calcularDeltaEscenario(100, -50), { deltaAbs: -150, deltaPct: -150 })

  // NaN / Infinity / desbordamiento
  for (const [b, a] of [
    [NaN, 100],
    [100, NaN],
    [NaN, NaN],
    [Infinity, 100],
    [100, -Infinity],
    [Number.MAX_VALUE, -Number.MAX_VALUE],
  ]) {
    const r = calcularDeltaEscenario(b, a)
    assert.equal(Number.isFinite(r.deltaAbs), true)
    assert.equal(r.deltaAbs, 0)
    assert.equal(r.deltaPct, null)
  }

  // Strings numéricos e inválidos
  assert.deepEqual(calcularDeltaEscenario('1000', '1250'), { deltaAbs: 250, deltaPct: 25 })
  assert.deepEqual(calcularDeltaEscenario('$1,000', '$1,500'), { deltaAbs: 500, deltaPct: 50 })
  for (const [b, a] of [
    ['abc', 100],
    [100, 'xyz'],
    ['', ''],
    [null, undefined],
    [true, false],
  ]) {
    const r = calcularDeltaEscenario(b, a)
    assert.equal(r.deltaAbs, 0)
    assert.equal(r.deltaPct, null)
  }

  // Formateadores auxiliares
  assert.equal(formatoValorM2(5919.54), '$5,919.54')
  assert.equal(formatoValorM2(1200, 0), '$1,200')
  assert.equal(formatoValorM2(NaN), '—')
  assert.equal(formatoDeltaTexto(250, 25, (n) => `$${n}`), '+$250 (+25.0%)')
  assert.equal(formatoDeltaTexto(-200, -20, (n) => (n < 0 ? `-$${Math.abs(n)}` : `$${n}`)), '-$200 (-20.0%)')
  assert.equal(formatoDeltaTexto(500, null, (n) => `$${n}`), '+$500')
})

// 4. Contratos UX-21 en Financiero.jsx y sección ejecutiva en Reporte.jsx
test('Financiero.jsx implementa UX-21 sin escribir al Sheet y bloque colapsable careta-safe', () => {
  const src = leer('src/componentes/Financiero.jsx')
  assert.ok(src.includes("from '../impacto-suelo.js'"))
  assert.ok(src.includes('calcularDeltaEscenario'))
  assert.ok(src.includes('RESUMEN_PLUSVALIA_PAC'))
  assert.ok(src.includes('CORREDORES_SUELO_PAC'))
  assert.ok(src.includes('Escenario vigente'))
  assert.ok(src.includes('Simulación temporal'))
  assert.ok(src.includes('Restablecer simulación'))
  assert.ok(src.includes('¿Y si…?'))
  assert.ok(src.includes('<details'))
  assert.ok(src.includes('Referencia agregada de valor de suelo por corredor (+34.9%)'))
  assert.ok(src.includes('sin lotes individuales') || src.includes('RESUMEN_PLUSVALIA_PAC.fuente'))
  // Verifica que el estado temporal de simulación no se pase a editarFila/crearFila
  assert.doesNotMatch(src, /(editarFila|crearFila)\([^)]*ajuste/)
})

test('Reporte.jsx incluye sección ejecutiva careta-safe y preserva vista imprimible e inversionista', () => {
  const src = leer('src/componentes/Reporte.jsx')
  assert.ok(src.includes("from '../impacto-suelo.js'"))
  assert.ok(src.includes('RESUMEN_PLUSVALIA_PAC'))
  assert.ok(src.includes('CORREDORES_SUELO_PAC'))
  assert.ok(src.includes('INDICADORES_MACRO_HOJA3'))
  assert.ok(src.includes('Impacto territorial agregado por corredor (estudio PAC)'))
  assert.ok(src.includes('$5,919.54 → $7,985.46 / m² (+34.9%)'))
  assert.ok(src.includes('Catastral 2013–2027'))
  assert.ok(src.includes('Comercial 2027'))
  assert.ok(src.includes('Amalaya Conservador'))
  assert.ok(src.includes('Amalaya Base'))
  assert.ok(src.includes('Amalaya Alto'))
  assert.ok(src.includes('Pendiente de censo'))
  // Preservación de vista imprimible e inversionista
  assert.ok(src.includes('imp-seccion'))
  assert.ok(src.includes('modo-papel'))
  assert.ok(src.includes('Exportar a PDF'))
  assert.ok(src.includes("['admin', 'master'].includes(sesion?.rol) && modo !== 'demo'"))
})

// 5. Careta pública estricta en src/impacto-suelo.js, Financiero.jsx y Reporte.jsx
test('Careta estricta: cero propietarios privados, lotes individuales ni secretos (verificado por digest)', () => {
  const hash16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
  const archivos = [
    'src/impacto-suelo.js',
    'src/componentes/Financiero.jsx',
    'src/componentes/Reporte.jsx',
  ]
  const digestsProhibidos = new Set([
    'd5358ec522f20c55', '957e984230c0adf1', 'b1b716da14a18f61', '45614290270f9909',
    '47f6c8c4b34d11e5', 'f946ec75008dd601', 'ac1964eb089654e0', '9ecd60ff3bca4fec',
    'cfc9f9d59644d2c7', '3921a7d7066d4666', 'cfe0815a32292cc3',
    '1507e991ed63ae16', 'ccd3fbe81fa3a5a0', 'f2b813e6b9df9b38', 'ba9ccef5409ef277',
    'e9db363b9bbfbc97', 'f6166b45feca480d', '8284b92531032782', '74ccf63e6510aade',
  ])

  for (const rel of archivos) {
    const lower = leer(rel).toLowerCase()
    const nums = lower.replace(/(?<=\d),(?=\d)/g, '').match(/\d{4,}/g) || []
    const tokens = lower.match(/[a-z0-9_]+/g) || []
    const words = lower.match(/[a-z]+/g) || []
    const bigrams = words.slice(0, -1).map((w, i) => `${w} ${words[i + 1]}`)
    const urls = (lower.match(/[a-z0-9.-]+\.[a-z]{2,}\/[a-z0-9_/-]+/g) || [])
      .map((u) => u.split('/').slice(0, 2).join('/'))
    for (const candidato of [...nums, ...tokens, ...bigrams, ...urls]) {
      assert.equal(digestsProhibidos.has(hash16(candidato)), false, `${rel} no debe exponer dato privado (${hash16(candidato)})`)
    }
  }

  const reporteSrc = leer('src/componentes/Reporte.jsx')
  assert.match(reporteSrc, /versionMostrada[\s\S]*r-impacto-suelo/, 'El índice histórico debe excluir r-impacto-suelo')
  assert.match(reporteSrc, /!versionMostrada\s*&&\s*<ImpactoTerritorialPAC\s*\/>/, 'Snapshots históricos no deben montar ImpactoTerritorialPAC')
})

// 6. Compilación JSX limpia con esbuild.transformSync
test('Financiero.jsx y Reporte.jsx compilan JSX limpio con esbuild.transformSync', () => {
  for (const rel of ['src/componentes/Financiero.jsx', 'src/componentes/Reporte.jsx']) {
    const src = leer(rel)
    const out = transformSync(src, {
      loader: 'jsx',
      jsx: 'automatic',
      format: 'esm',
      sourcefile: rel,
    })
    assert.ok(out.code && out.code.length > 0, `${rel} debe generar JS válido`)
    assert.equal(out.warnings.length, 0, `${rel} no debe producir advertencias JSX`)
  }
})

console.log(`\nImpacto suelo PAC y UX-21: ${aprobadas} bloque(s) de prueba verificados correctamente.`)
