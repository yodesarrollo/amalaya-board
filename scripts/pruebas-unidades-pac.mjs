import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { cuerpos as CUERPOS_ENTORNO } from '../public/levantamiento/entorno-datos.js'
import {
  buscarUnidadesPac,
  conciliarConCatastro,
  normalizarCalle,
  normalizarTextoDireccion,
  obtenerZonaPacAmpliada,
  resolverUnidadPorModeloId,
  resumirNegociosPac,
  unidadesAGeoJSON,
} from '../src/unidades-pac.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const padron = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/datos/unidades-pac.json'), 'utf8'))
const indicePac = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/recorrido/indice-pac.json'), 'utf8'))

test('1. Cobertura completa de 80 cuadras, 139 edificios Núcleo y 387 cuerpos Entorno sin duplicados ni huérfanos', () => {
  const cuadrasEsperadas = Array.from({ length: 80 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`)
  const cuadrasPadron = (padron.cuadras || []).map((c) => c.cuadra_id).sort()
  assert.deepEqual(cuadrasPadron, cuadrasEsperadas, 'Deben existir exactamente C01..C80')

  const idsUnidades = new Set()
  const keysUnidades = new Set()
  const nucleoEnPadron = []
  const entornoEnPadron = []

  for (const u of padron.unidades) {
    assert.ok(!idsUnidades.has(u.unidad_id), `unidad_id duplicado: ${u.unidad_id}`)
    assert.ok(!keysUnidades.has(u.unidad_key), `unidad_key duplicado: ${u.unidad_key}`)
    idsUnidades.add(u.unidad_id)
    keysUnidades.add(u.unidad_key)
    assert.ok(cuadrasEsperadas.includes(u.cuadra_id), `Cuadra inválida en ${u.unidad_id}: ${u.cuadra_id}`)
    assert.ok(Array.isArray(u.modelo_ids) && u.modelo_ids.length >= 1, `Sin modelo_ids en ${u.unidad_id}`)
    if (u.zona === 'zona_nucleo') nucleoEnPadron.push(...u.modelo_ids)
    else entornoEnPadron.push(...u.modelo_ids)
  }

  const nucleoEsperados = new Set(indicePac.edificios.map((e) => e.edificio))
  const entornoEsperados = new Set(CUERPOS_ENTORNO.map((c) => c[0]))

  assert.equal(nucleoEnPadron.length, nucleoEsperados.size, '139/139 cuerpos Núcleo sin duplicados')
  assert.deepEqual(new Set(nucleoEnPadron), nucleoEsperados, 'Cobertura exacta de los 139 edificios Núcleo')
  assert.equal(entornoEnPadron.length, entornoEsperados.size, '387/387 cuerpos Entorno sin duplicados')
  assert.deepEqual(new Set(entornoEnPadron), entornoEsperados, 'Cobertura exacta de los 387 cuerpos Entorno')
})

test('2. Geometría válida, honestidad de números y limpieza de nombres comerciales', () => {
  const prohibidos = /^(?:sin nombre|sin razon social|puesto semifijo|comercio ambulante|no especificado)$/i
  for (const u of padron.unidades) {
    assert.ok(Number.isFinite(u.lng) && u.lng >= -110.97 && u.lng <= -110.94, `lng fuera de rango: ${u.unidad_id}`)
    assert.ok(Number.isFinite(u.lat) && u.lat >= 29.06 && u.lat <= 29.09, `lat fuera de rango: ${u.unidad_id}`)
    if (u.numero_exterior) {
      assert.ok(Array.isArray(u.fuentes_direccion) && u.fuentes_direccion.length > 0, `Número sin fuentes en ${u.unidad_id}`)
      assert.notEqual(u.confianza, 'solo_esquina_o_sin_numero', `Confianza inconsistente en ${u.unidad_id}`)
      assert.ok(!/^(\d+)–\1$/.test(u.numero_exterior), `Rango repetido inválido en ${u.unidad_id}: ${u.numero_exterior}`)
    }
    for (const n of u.negocios || []) {
      assert.equal(prohibidos.test(String(n.nombre || '').trim()), false, `Nombre genérico prohibido en ${u.unidad_id}: ${n.nombre}`)
    }
  }
})

test('3. Integridad física de fotografías de evidencia y panoramas 360° referenciados', () => {
  const sitiosPano = new Set(indicePac.sitios.filter((s) => s.pano).map((s) => s.id))
  let totalFotos = 0
  let totalComprobadosFoto = 0

  for (const u of padron.unidades) {
    if (u.pano_id) {
      assert.ok(sitiosPano.has(u.pano_id), `pano_id inexistente o sin panorama en ${u.unidad_id}: ${u.pano_id}`)
    }
    for (const n of u.negocios || []) {
      if (n.verificacion_foto === 'comprobado_foto') totalComprobadosFoto++
      if (n.pano_id) {
        assert.ok(sitiosPano.has(n.pano_id), `pano_id inválido en negocio ${n.nombre}: ${n.pano_id}`)
      }
      if (n.foto_evidencia) {
        totalFotos++
        const ruta = path.join(ROOT, 'public', n.foto_evidencia.replace(/^\/+/, ''))
        assert.ok(fs.existsSync(ruta), `Archivo foto_evidencia faltante en disco: ${n.foto_evidencia}`)
        assert.ok(/\.(?:jpg|jpeg|png|webp)$/i.test(ruta), `foto_evidencia no es imagen: ${n.foto_evidencia}`)
      }
    }
  }

  assert.ok(totalComprobadosFoto >= 25, `Debe haber >=25 negocios comprobados con foto (hay ${totalComprobadosFoto})`)
  assert.ok(totalFotos >= 18, `Debe haber >=18 rutas reales de imagen en disco (hay ${totalFotos})`)
})

test('4. Helpers en src/unidades-pac.js (búsqueda, rangos, resolver por modelo y GeoJSON)', () => {
  assert.equal(normalizarCalle('Av. Alvaro Obregon').corta, 'Obregón')
  assert.equal(normalizarCalle('Surfragio Efectivo').calle, 'Calle Sufragio Efectivo')

  const ob58 = buscarUnidadesPac(padron.unidades, 'Obregón 58')
  assert.ok(ob58.some((u) => u.modelo_ids.includes('ISC-58')), 'Debe encontrar ISC-58 al buscar Obregón 58')

  const bbva = buscarUnidadesPac(padron.unidades, 'Aquiles Serdán 141')
  assert.ok(bbva.some((u) => u.modelo_ids.includes('CH-YG-BBVA')), 'Debe encontrar CH-YG-BBVA en Aquiles Serdán 141')

  const burro = buscarUnidadesPac(padron.unidades, 'Su Super Burro')
  assert.ok(burro.some((u) => u.modelo_ids.includes('C1-01')), 'Debe encontrar Su Super Burro en C1-01')

  const parian = resolverUnidadPorModeloId(padron.unidades, 'OLA-A-C39-H03')
  assert.equal(parian?.unidad_key, 'E:GRP-C39-EL-PARIAN', 'Cuerpo H03 del Parián resuelve a su unidad agrupada')

  const buscParian = buscarUnidadesPac(padron.unidades, 'El Parián')
  assert.ok(buscParian.some((u) => u.unidad_key === 'E:GRP-C39-EL-PARIAN'))

  const busMod = buscarUnidadesPac(padron.unidades, 'C2-04')
  assert.ok(busMod.some((u) => u.modelo_ids.includes('C2-04')))

  const busRango = buscarUnidadesPac(padron.unidades, 'Obregón 57')
  assert.ok(busRango.some((u) => u.modelo_ids.includes('C2-04')), 'Obregón 57 debe coincidir dentro del rango 55–59 de C2-04')

  const geojson = unidadesAGeoJSON(padron.unidades)
  assert.equal(geojson.type, 'FeatureCollection')
  assert.equal(geojson.features.length, padron.unidades.length)

  const resumenNeg = resumirNegociosPac(padron.unidades)
  assert.ok(resumenNeg.comprobado_foto >= 25)
  assert.ok(resumenNeg.total >= 300)
})

test('5. Motor Fase 2 Catastro (1:1 exacto, discrepancia con alias, subdivisión 1:N y fusión N:1)', () => {
  const uExacta = padron.unidades.find((u) => u.modelo_ids.includes('ISC-58'))
  const uCambio = padron.unidades.find((u) => u.modelo_ids.includes('C1-01'))
  const uSub = padron.unidades.find((u) => u.modelo_ids.includes('EB-SW'))
  const uFus1 = padron.unidades.find((u) => u.modelo_ids.includes('C1-04'))
  const uFus2 = padron.unidades.find((u) => u.modelo_ids.includes('C1-07'))

  const registrosCatastro = [
    {
      clave_catastral: 'HMO-030-001',
      calle: 'Avenida Álvaro Obregón',
      numero_exterior: uExacta.numero_exterior,
      cuadra_id: uExacta.cuadra_id,
    },
    {
      clave_catastral: 'HMO-005-002',
      unidad_id: uCambio.unidad_id,
      calle: 'Calle Rosales',
      numero_exterior: '101-A',
    },
    {
      clave_catastral: 'HMO-021-SUB-A',
      unidad_id: uSub.unidad_id,
      calle: 'Calle Garmendia',
      numero_exterior: '193',
    },
    {
      clave_catastral: 'HMO-021-SUB-B',
      unidad_id: uSub.unidad_id,
      calle: 'Avenida Álvaro Obregón',
      numero_exterior: '28',
    },
    {
      clave_catastral: 'HMO-005-FUSION',
      modelo_id: 'C1-04',
      calle: 'Calle José María Pino Suárez',
      numero_exterior: '108',
    },
    {
      clave_catastral: 'HMO-005-FUSION',
      modelo_id: 'C1-07',
      calle: 'Calle José María Pino Suárez',
      numero_exterior: '110',
    },
  ]

  const res = conciliarConCatastro(padron, registrosCatastro, {
    archivoFuente: 'catastro-hermosillo-test.csv',
    fechaCruce: '2026-12-20',
  })

  assert.equal(res.resumen.exactos, 1)
  assert.equal(res.resumen.con_cambio, 1)
  assert.equal(res.resumen.subdivididos, 1)
  assert.equal(res.resumen.fusionados, 2)
  assert.equal(res.resumen.sin_emparejar, 0)

  const outExacta = res.padronActualizado.unidades.find((u) => u.unidad_id === uExacta.unidad_id)
  assert.equal(outExacta.catastro.estatus, 'conciliado')
  assert.equal(outExacta.catastro.discrepancia_detectada, false)
  assert.deepEqual(outExacta.catastro.claves_catastrales, ['HMO-030-001'])

  const outCambio = res.padronActualizado.unidades.find((u) => u.unidad_id === uCambio.unidad_id)
  assert.equal(outCambio.unidad_id, uCambio.unidad_id, 'ID interno nunca cambia tras conciliación')
  assert.deepEqual(outCambio.modelo_ids, uCambio.modelo_ids, 'modelo_ids nunca se pierden')
  assert.equal(outCambio.catastro.estatus, 'conciliado_con_cambio')
  assert.equal(outCambio.catastro.discrepancia_detectada, true)
  assert.equal(outCambio.numero_exterior, '101-A')
  assert.ok(outCambio.catastro.alias_anteriores.includes(uCambio.etiqueta_corta), 'La dirección previa queda en alias_anteriores')
  assert.ok(buscarUnidadesPac(res.padronActualizado.unidades, uCambio.etiqueta_corta).some((u) => u.unidad_id === uCambio.unidad_id), 'El buscador sigue encontrando la unidad por su alias anterior')

  const outSub = res.padronActualizado.unidades.find((u) => u.unidad_id === uSub.unidad_id)
  assert.equal(outSub.catastro.estatus, 'subdividido_catastro')
  assert.equal(outSub.catastro.claves_catastrales.length, 2)
  assert.ok(outSub.numeros_locales.includes('193') && outSub.numeros_locales.includes('28'))

  const outFus1 = res.padronActualizado.unidades.find((u) => u.unidad_id === uFus1.unidad_id)
  const outFus2 = res.padronActualizado.unidades.find((u) => u.unidad_id === uFus2.unidad_id)
  assert.equal(outFus1.catastro.estatus, 'fusionado_catastro')
  assert.equal(outFus2.catastro.estatus, 'fusionado_catastro')
  assert.ok(outFus1.catastro.unidades_relacionadas.includes(uFus2.unidad_id))
})

test('6. Higiene estricta, correcciones off-block, cobertura PAC C34–C80 y cero renders 3D en fotos', () => {
  const sinNombreRx = /\bsin\s+nombre\b|\bsin\s+razon\s+social\b|^sanitario\s+publico$/i
  for (const c of padron.cuadras || []) {
    for (const s of c.calles_frente || []) {
      assert.equal(/\b(?:hofer|doctor hoefer)\b/i.test(s), false, `Calle sin normalizar en ${c.cuadra_id}: ${s}`)
    }
  }

  for (const u of padron.unidades) {
    assert.equal(/\b(?:hofer|doctor hoefer)\b/i.test(`${u.calle} ${u.calle_corta} ${u.etiqueta_corta}`), false, `Calle sin normalizar en ${u.unidad_id}`)
    const vistosCompactos = new Set()
    for (const n of u.negocios || []) {
      assert.equal(sinNombreRx.test(String(n.nombre || '').trim()), false, `Nombre genérico detectado en ${u.unidad_id}: ${n.nombre}`)
      const compact = normalizarTextoDireccion(n.nombre).replace(/[\s-]+/g, '')
      assert.equal(vistosCompactos.has(compact), false, `Negocio duplicado en ${u.unidad_id}: ${n.nombre}`)
      vistosCompactos.add(compact)
      if (n.foto_evidencia) {
        assert.equal(/\.png$/i.test(n.foto_evidencia), false, `Captura PNG 3D no permitida como foto_evidencia en ${u.unidad_id}: ${n.foto_evidencia}`)
      }
    }
  }

  const porKey = new Map(padron.unidades.map((u) => [u.unidad_key, u]))
  assert.notEqual(porKey.get('N:CH-GA-OXXO')?.numero_exterior, '1', 'CH-GA-OXXO no debe conservar el 1 hipotético')
  assert.notEqual(porKey.get('N:C1-01')?.etiqueta_corta, 'Obregón 75', 'C1-01 no debe duplicar Obregón 75')
  assert.equal(porKey.get('N:B2-01')?.numero_exterior, '184')
  assert.equal(porKey.get('N:D1-05')?.etiqueta_corta, 'Esc. José Lafontaine · Pedro Moreno 35')
  assert.notEqual(porKey.get('E:OLA-A-C36-L07')?.etiqueta_corta, 'Oaxaca 50')
  assert.notEqual(porKey.get('E:OLA-A-C41-E03')?.etiqueta_corta, 'Morelia 18')
  assert.notEqual(porKey.get('E:OLA-A-C41-L02')?.etiqueta_corta, 'Morelia 18')
  assert.notEqual(porKey.get('E:AER-C54-A03')?.calle_corta, 'Obregón')
  assert.notEqual(porKey.get('E:ola_c-C66-ed-02')?.etiqueta_corta, 'Comonfort 5')
  assert.notEqual(porKey.get('E:ola_c-C72-edificio-bicentenario-1')?.etiqueta_corta, 'Dr. Paliza 50')
  assert.equal(porKey.get('E:GRP-C41-MERCADO')?.etiqueta_corta, 'Mercado Municipal No. 1')

  assert.equal(normalizarCalle('Hofer').corta, 'Dr. Hoeffer')
  assert.equal(normalizarCalle('Calle Doctor Hoefer').calle, 'Calle Dr. Hoeffer')
  assert.equal(obtenerZonaPacAmpliada('C34')?.estado, 'pac')
  assert.equal(obtenerZonaPacAmpliada('C35')?.estado, 'parcial_pac')
  assert.equal(obtenerZonaPacAmpliada('C80')?.estado, 'pac')
  assert.equal(obtenerZonaPacAmpliada('C99'), null)
})

test('7. Cobertura 360° total (497/497) con calibración Street View directa en C34–C37', () => {
  const MX = 111320 * Math.cos((29.0765 * Math.PI) / 180)
  const MZ = 111320
  assert.equal(padron.resumen.con_vista_360, padron.unidades.length, 'Todas las unidades deben tener vista 360°')
  assert.equal(
    padron.resumen.con_pano_360 + padron.resumen.con_street_view_directo,
    padron.unidades.length,
    'Suma pano_360 + street_view_directo debe igualar el total de unidades',
  )

  let countSvDirecto = 0
  for (const u of padron.unidades) {
    assert.ok(Boolean(u.pano_id || u.street_view), `Unidad sin vista 360°: ${u.unidad_id}`)
    if (u.street_view) {
      countSvDirecto++
      assert.equal(u.street_view.fuente, 'street_view_directo', `Fuente inválida en ${u.unidad_id}`)
      assert.ok(u.street_view.calle && typeof u.street_view.calle === 'string', `Falta calle en street_view de ${u.unidad_id}`)
      assert.ok(Number.isFinite(u.street_view.lat) && u.street_view.lat >= 29.06 && u.street_view.lat <= 29.09, `lat street_view fuera de rango en ${u.unidad_id}`)
      assert.ok(Number.isFinite(u.street_view.lng) && u.street_view.lng >= -110.97 && u.street_view.lng <= -110.94, `lng street_view fuera de rango en ${u.unidad_id}`)
      assert.ok(
        Number.isInteger(u.street_view.heading) && u.street_view.heading >= 0 && u.street_view.heading < 360,
        `heading street_view inválido en ${u.unidad_id}: ${u.street_view.heading}`,
      )
      const dist = Math.hypot((u.lng - u.street_view.lng) * MX, (u.lat - u.street_view.lat) * MZ)
      assert.ok(dist <= 40, `street_view a más de 40 m del inmueble ${u.unidad_id}: ${dist.toFixed(1)} m`)
    }
  }
  assert.equal(countSvDirecto, padron.resumen.con_street_view_directo)

  const geojson = unidadesAGeoJSON(padron.unidades)
  assert.ok(geojson.features.every((f) => f.properties.tiene_360 === true), 'Todo feature GeoJSON debe marcar tiene_360')
})
