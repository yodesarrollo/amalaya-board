#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import {
  ESTADOS_VISTA,
  ESCENAS_PRESENTACION,
  resolveSceneIndex,
  decodePresentationHash,
  encodePresentationHash,
} from '../public/presentacion/datos-presentacion.js'
import { recorrido } from '../public/presentacion/recorrido.js'
import { ILUSTRACIONES_V1, LISTA_V1 } from '../public/presentacion/ilustraciones-v1.js'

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
for (const token of ['36.6 ha', '6.45 ha', '116/139', '47', '37 fuentes', 'amalayasonora.com', '60 días', '2,442 m²', '1,428', '952']) {
  assert.ok(e14Txt.includes(token), `Escena 14 debe incluir el dato verificado «${token}»`)
}
assert.equal(e14Txt.includes('planos/aforo del Foro'), false, 'Escena 14 no debe mencionar planos/aforo del Foro como pendiente')
assert.ok(e14.enlaces.some((l) => l.href === '../?seccion=recintos'), 'Escena 14 debe enlazar a Recintos (Ficha Oficial del Foro)')

// 2b. Verificación de las 13 ilustraciones V1 (26 SVGs) y su mapeo E01..E13
const EXPECTED_V1_IDS = [
  'conjunto',
  'legal',
  'rutas',
  'inventario',
  'anclas',
  'mixto',
  'comercio',
  'itinerante',
  'mesas',
  'temporadas',
  'tablero',
  'cierre',
  'agenda-publica',
]
assert.deepEqual([...LISTA_V1], EXPECTED_V1_IDS, 'LISTA_V1 debe contener los 13 IDs V1 en orden')
assert.ok(Object.isFrozen(LISTA_V1) && Object.isFrozen(ILUSTRACIONES_V1), 'LISTA_V1 e ILUSTRACIONES_V1 deben estar congelados')

const hash16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
const DIGESTS_CARETA = new Set([
  'd5358ec522f20c55', '957e984230c0adf1', 'b1b716da14a18f61', '45614290270f9909',
  '47f6c8c4b34d11e5', '1507e991ed63ae16', 'ccd3fbe81fa3a5a0', 'f2b813e6b9df9b38',
  'ba9ccef5409ef277', 'e9db363b9bbfbc97', 'f6166b45feca480d',
  '8284b92531032782', '74ccf63e6510aade',
])
function afirmarSinCareta(texto, contexto) {
  const lower = String(texto || '').toLowerCase()
  const nums = lower.replace(/(?<=\d),(?=\d)/g, '').match(/\d{4,}/g) || []
  const tokens = lower.match(/[a-z0-9_]+/g) || []
  const words = lower.match(/[a-z]+/g) || []
  const bigrams = words.slice(0, -1).map((w, i) => `${w} ${words[i + 1]}`)
  const urls = (lower.match(/[a-z0-9.-]+\.[a-z]{2,}\/[a-z0-9_/-]+/g) || [])
    .map((u) => u.split('/').slice(0, 2).join('/'))
  for (const c of [...nums, ...tokens, ...bigrams, ...urls]) {
    assert.equal(DIGESTS_CARETA.has(hash16(c)), false, `${contexto} expone dato privado (${hash16(c)})`)
  }
}
const SVG_INSEGURO_RE = /<script|\bon[a-z]+\s*=|javascript:|data:image/i

for (const id of LISTA_V1) {
  const item = ILUSTRACIONES_V1[id]
  assert.ok(item && item.id === id && item.titulo && item.tituloCorte, `Entrada V1 incompleta para «${id}»`)
  assert.ok(item.svgPrincipal.includes('viewBox="0 0 600 450"'), `${id}.svgPrincipal debe tener viewBox="0 0 600 450"`)
  assert.ok(item.svgCorte.includes('viewBox="0 0 600 220"'), `${id}.svgCorte debe tener viewBox="0 0 600 220"`)

  for (const [parte, svg] of [['svgPrincipal', item.svgPrincipal], ['svgCorte', item.svgCorte]]) {
    assert.equal(SVG_INSEGURO_RE.test(svg), false, `${id}.${parte} contiene patrón inseguro`)
    afirmarSinCareta(svg, `${id}.${parte}`)
  }
}

for (const sc of ESCENAS_PRESENTACION.slice(0, 13)) {
  assert.ok(sc.ilustracionV1, `Escena ${sc.id} debe definir ilustracionV1`)
  for (const est of ESTADOS_VISTA) {
    const ref = sc.ilustracionV1[est.id]
    assert.ok(ref, `Escena ${sc.id} falta mapeo ilustracionV1.${est.id}`)
    if (ref !== 'diagrama') {
      const key = ref.endsWith(':cut') ? ref.slice(0, -4) : ref
      assert.ok(ILUSTRACIONES_V1[key], `Escena ${sc.id}.${est.id} apunta a clave V1 inexistente «${ref}»`)
    }
  }
}

// 3. Careta pública obligatoria (cero propietarios privados, precios confidenciales o tokens)
const serial = JSON.stringify(ESCENAS_PRESENTACION)
afirmarSinCareta(serial, 'datos-presentacion.js')
assert.doesNotMatch(serial, /sk-[A-Za-z0-9_-]{20,}/)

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
for (const id of ['btn-mapa', 'btn-guion', 'btn-ensayar', 'btn-modo-arte', 'btn-prev', 'btn-next', 'pres-canvas', 'pres-dots']) {
  assert.ok(html.includes(`id="${id}"`), `index.html debe incluir #${id}`)
}
assert.ok(html.includes('logo-amalaya-tierra-sonora-blanco.webp'))
assert.ok(js.includes('ESCENAS_PRESENTACION') && js.includes('ILUSTRACIONES_V1') && js.includes('arrowright') && js.includes('arrowleft'))
assert.match(e14.estados.corte.kpi, /2,442 m².*1,428 de pie.*952 en butacas/)
assert.match(recorrido(e14, 'corte').html, /foro-fachada-nocturna/)
assert.ok(js.includes('st.kpi') && js.includes('sc.enlaces'))
assert.ok(css.includes('@media print') && css.includes('prefers-reduced-motion') && css.includes('#F8F4EC'))
assert.ok(css.includes('.pres-visual[data-tipo=archivo]') && css.includes('.draft-detail') && css.includes('#btn-modo-arte'))

// Los dibujos y el modo técnico son de acceso público en las 42 vistas.
const croquis = new Set()
for (const sc of ESCENAS_PRESENTACION) {
  for (const {id} of ESTADOS_VISTA) {
    for (const tecnico of [false, true]) {
      const { html, pie, tipo } = recorrido(sc, id, tecnico)
      assert.ok(html.length && tipo, 'Escena sin contenido ' + sc.id + ' ' + id)
      assert.ok(!SVG_INSEGURO_RE.test(html))
      afirmarSinCareta(html.replace(/<[^>]+>/g, ' ') + pie, sc.id + ' ' + id)
      if (tipo === 'portada' || tipo === 'render') {
        const ruta = html.match(/src="\.\.\/([^"]+)"/)?.[1]
        assert.ok(ruta && existsSync('public/' + ruta), 'Falta la imagen de ' + sc.id)
      }
      if (!tecnico && +sc.numero >= 2 && +sc.numero <= 7) croquis.add(hash16(html))
    }
    assert.deepEqual(decodePresentationHash(encodePresentationHash({sceneIdx:+sc.numero-1, stateId:id})), {sceneIdx:+sc.numero-1,stateId:id})
  }
}
assert.equal(croquis.size, 18, 'Cada cambio en la calle debe reflejarse en el dibujo')
assert.match(recorrido(ESCENAS_PRESENTACION[0], 'conjunto').html, /hermosillo-oficial/)
assert.match(recorrido(e14, 'activacion').html, /Día 60/)
assert.ok(html.includes('<dialog') && html.includes('btn-detalles') && html.includes('pres-amplia'))

console.log('Presentación interactiva: 14 escenas, 42 estados reversibles, 26 SVGs V1 saneados, Foro integrado y careta verificados.')
