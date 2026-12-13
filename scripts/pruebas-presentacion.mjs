#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ESTADOS_VISTA,
  ESCENAS_PRESENTACION,
  resolveSceneIndex,
  decodePresentationHash,
  encodePresentationHash,
} from '../public/presentacion/datos-presentacion.js'

// 1. Estructura exacta: 14 escenas × 3 estados = 42 estados reversibles (base 13×3=39 + Escena 14)
assert.equal(ESTADOS_VISTA.length, 3)
assert.deepEqual(
  ESTADOS_VISTA.map((e) => e.id),
  ['conjunto', 'corte', 'activacion'],
)
assert.equal(ESCENAS_PRESENTACION.length, 14, 'La presentación debe tener 14 escenas (13 del 21-oct + cierre dic-2026)')

let totalEstados = 0
for (const [i, sc] of ESCENAS_PRESENTACION.entries()) {
  assert.equal(sc.numero, String(i + 1).padStart(2, '0'))
  assert.ok(sc.titulo && sc.bajada && sc.guion, `Falta texto en escena ${sc.id}`)
  assert.ok(Array.isArray(sc.viñetas) && sc.viñetas.length >= 4, `Faltan viñetas en ${sc.id}`)
  for (const est of ESTADOS_VISTA) {
    const sub = sc.estados?.[est.id]
    assert.ok(sub?.subtitulo && sub?.caption && sub?.resumen && sub?.kpi, `Falta estado ${est.id} en ${sc.id}`)
    totalEstados += 1
  }
}
assert.equal(totalEstados, 42)

// 2. Temas clave verificados (Escena 13 "La calle también vive por la mañana" + Escena 14 corte dic-2026)
const e13 = ESCENAS_PRESENTACION[12]
assert.match(e13.titulo, /La calle también vive por la mañana/i)
assert.match(JSON.stringify(e13), /11:00 AM/i)
assert.match(JSON.stringify(e13), /50 boletos/i)

const e14 = ESCENAS_PRESENTACION[13]
const e14Txt = JSON.stringify(e14)
for (const token of ['36.6 ha', '6.45 ha', '116/139', '47', '37 fuentes', 'amalayasonora.com', '60 días']) {
  assert.ok(e14Txt.includes(token), `Escena 14 debe incluir el dato verificado «${token}»`)
}

// 3. Careta pública obligatoria (cero propietarios privados, precios confidenciales o tokens)
const serial = JSON.stringify(ESCENAS_PRESENTACION)
for (const prohibido of ['4269', '4,269', '3351', '3,351', '2929', '2,929', '2681', '2,681', '1484', '1,484', 'Gilio', 'Ladrillos']) {
  assert.equal(serial.includes(prohibido), false, `datos-presentacion.js no debe exponer «${prohibido}»`)
}
assert.doesNotMatch(serial, /docs\.google\.com\/spreadsheets|sk-[A-Za-z0-9_-]{20,}/)

// 4. Navegación y hash URL seguro
assert.equal(resolveSceneIndex(-5), 0)
assert.equal(resolveSceneIndex(99), 13)
assert.equal(resolveSceneIndex('NaN'), 0)
assert.deepEqual(decodePresentationHash('#escena=13&estado=corte'), { sceneIdx: 12, stateId: 'corte' })
assert.deepEqual(decodePresentationHash('#escena=999&estado=<script>'), { sceneIdx: 13, stateId: 'conjunto' })
assert.equal(encodePresentationHash({ sceneIdx: 13, stateId: 'activacion' }), 'escena=14&estado=activacion')

// 5. Verificación HTML / JS / CSS
const html = readFileSync('public/presentacion/index.html', 'utf8')
const js = readFileSync('public/presentacion/presentacion.js', 'utf8')
const css = readFileSync('public/presentacion/presentacion.css', 'utf8')
for (const id of ['btn-mapa', 'btn-guion', 'btn-ensayar', 'btn-prev', 'btn-next', 'pres-canvas', 'pres-dots']) {
  assert.ok(html.includes(`id="${id}"`), `index.html debe incluir #${id}`)
}
assert.ok(html.includes('logo-amalaya-tierra-sonora-blanco.webp'))
assert.ok(js.includes('ESCENAS_PRESENTACION') && js.includes('ArrowRight'))
assert.ok(css.includes('@media print') && css.includes('#F8F4EC'))

console.log('Presentación interactiva: 14 escenas, 42 estados reversibles, corte dic-2026 y careta verificados.')
