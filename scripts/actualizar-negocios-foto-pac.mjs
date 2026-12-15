import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizarCalle, normalizarTextoDireccion, resolverUnidadPorModeloId } from '../src/unidades-pac.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const rutaPadron = path.join(ROOT, 'public/datos/unidades-pac.json')
const rutaFoto = path.join(ROOT, 'datos-fuente/negocios-comprobados-pac.json')
const rutaIndice = path.join(ROOT, 'public/recorrido/indice-pac.json')
const rutaDoc = path.join(ROOT, 'docs/PADRON-DIRECCIONES-PAC.md')

const padron = JSON.parse(fs.readFileSync(rutaPadron, 'utf8'))
const fotoCatalogo = JSON.parse(fs.readFileSync(rutaFoto, 'utf8'))
const indicePac = JSON.parse(fs.readFileSync(rutaIndice, 'utf8'))
const sitiosPanoValidos = new Set((indicePac.sitios || []).filter((s) => s.pano).map((s) => s.id))

const stopwords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'en', 'con', 'suc', 'sucursal', 'hermosillo', 'hmo', 'centro', 'mexico'])
function tokensClave(nombre) {
  return normalizarTextoDireccion(nombre)
    .split(' ')
    .filter((t) => t.length >= 3 && !stopwords.has(t))
}

function coincideNegocio(aNombre, bNombre) {
  const a = normalizarTextoDireccion(aNombre)
  const b = normalizarTextoDireccion(bNombre)
  if (!a || !b) return false
  if (a === b) return true
  if ((a.length >= 5 && b.includes(a)) || (b.length >= 5 && a.includes(b))) return true
  const ta = tokensClave(aNombre)
  const tb = new Set(tokensClave(bNombre))
  if (!ta.length || !tb.size) return false
  const comunes = ta.filter((t) => tb.has(t))
  return comunes.length >= Math.min(2, ta.length, tb.size) && comunes.some((t) => t.length >= 5)
}

// 1. Corregir variantes menores de calle (ej. "Doctor Hoefer" -> "Dr. Hoeffer")
for (const u of padron.unidades || []) {
  if (/hoef+er/i.test(`${u.calle || ''} ${u.calle_corta || ''}`)) {
    const info = normalizarCalle(u.calle || u.calle_corta)
    u.calle = info.calle
    u.calle_corta = info.corta
    if (u.numero_exterior) {
      u.etiqueta_corta = `${u.calle_corta} ${u.numero_exterior}`
      u.direccion_completa = `${u.calle} ${u.numero_exterior}, Centro, C.P. 83000, Hermosillo, Son.`
    } else if (/Doctor Hoefer/i.test(u.etiqueta_corta || '')) {
      u.etiqueta_corta = `${u.cuadra_id} · ${u.calle_corta}`
      u.direccion_completa = `${u.calle} S/N (${u.cuadra_id}), Centro, C.P. 83000, Hermosillo, Son.`
    }
  }
}

// 2. Promover / fusionar negocios comprobados con foto desde datos-fuente/negocios-comprobados-pac.json
let promovidos = 0
for (const item of fotoCatalogo.negocios || []) {
  const u =
    (padron.unidades || []).find((x) => x.unidad_key === item.unidad_key) ||
    resolverUnidadPorModeloId(padron.unidades, String(item.unidad_key || '').replace(/^N:|^E:/, ''))
  if (!u) {
    throw new Error(`No se encontró unidad para negocio comprobado: ${item.unidad_key} (${item.nombre})`)
  }
  const panoSeguro = item.pano_id && sitiosPanoValidos.has(item.pano_id) ? item.pano_id : null
  if (!u.pano_id && panoSeguro) u.pano_id = panoSeguro

  u.negocios = Array.isArray(u.negocios) ? u.negocios : []
  const candidatosExistentes = u.negocios.filter((n) => coincideNegocio(n.nombre, item.nombre))
  const fuentesCombinadas = new Set([item.fuente_foto || 'foto_repo'])
  for (const prev of candidatosExistentes) {
    for (const f of prev.fuentes || []) fuentesCombinadas.add(f)
  }

  // Retirar versiones previas de menor nivel para ese mismo negocio (sin duplicar ni perder fuentes)
  u.negocios = u.negocios.filter((n) => n.verificacion_foto === 'comprobado_foto' || !coincideNegocio(n.nombre, item.nombre))
  const yaFoto = u.negocios.find((n) => n.verificacion_foto === 'comprobado_foto' && coincideNegocio(n.nombre, item.nombre))
  if (yaFoto) {
    yaFoto.fuentes = [...new Set([...(yaFoto.fuentes || []), ...fuentesCombinadas])]
    if (!yaFoto.foto_evidencia && item.foto_evidencia) yaFoto.foto_evidencia = item.foto_evidencia
    if (!yaFoto.pano_id && panoSeguro) yaFoto.pano_id = panoSeguro
    if (!yaFoto.nota_visual && item.nota_visual) yaFoto.nota_visual = item.nota_visual
  } else {
    u.negocios.push({
      nombre: item.nombre,
      categoria: item.categoria || 'comercio',
      verificacion_foto: 'comprobado_foto',
      fuente_foto: item.fuente_foto || 'foto_repo',
      foto_evidencia: item.foto_evidencia || null,
      pano_id: panoSeguro,
      nota_visual: item.nota_visual || null,
      fuentes: [...fuentesCombinadas],
    })
    promovidos++
  }

  const rango = { comprobado_foto: 3, consolidado_multifuente: 2, registrado_denue: 1 }
  u.negocios.sort((a, b) => (rango[b.verificacion_foto] || 0) - (rango[a.verificacion_foto] || 0) || a.nombre.localeCompare(b.nombre, 'es'))
}

// 3. Recalcular contadores por cuadra y resumen global
const porCuadra = new Map()
for (const u of padron.unidades || []) {
  if (!porCuadra.has(u.cuadra_id)) porCuadra.set(u.cuadra_id, [])
  porCuadra.get(u.cuadra_id).push(u)
}
for (const c of padron.cuadras || []) {
  const units = porCuadra.get(c.cuadra_id) || []
  c.con_numero = units.filter((u) => Boolean(u.numero_exterior)).length
  c.con_negocios = units.filter((u) => (u.negocios || []).length > 0).length
  c.negocios_comprobados_foto = units.reduce(
    (s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'comprobado_foto').length,
    0,
  )
}

const resumenNeg = {
  unidades_con_negocio: (padron.unidades || []).filter((u) => (u.negocios || []).length > 0).length,
  total_negocios: (padron.unidades || []).reduce((s, u) => s + (u.negocios || []).length, 0),
  comprobado_foto: (padron.unidades || []).reduce((s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'comprobado_foto').length, 0),
  consolidado_multifuente: (padron.unidades || []).reduce((s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'consolidado_multifuente').length, 0),
  registrado_denue: (padron.unidades || []).reduce((s, u) => s + (u.negocios || []).filter((n) => n.verificacion_foto === 'registrado_denue').length, 0),
}
padron.generado_en = new Date().toISOString().slice(0, 10)
padron.resumen.negocios = resumenNeg
padron.resumen.con_pano_360 = (padron.unidades || []).filter((u) => Boolean(u.pano_id)).length

fs.writeFileSync(rutaPadron, JSON.stringify(padron, null, 2))
const sizeKb = Math.round(fs.statSync(rutaPadron).size / 1024)

const fotosList = (padron.unidades || [])
  .flatMap((u) => (u.negocios || []).filter((n) => n.verificacion_foto === 'comprobado_foto').map((n) => ({ u, n })))

const resumen = padron.resumen
const docMd = `# Padrón Maestro de Direcciones y Negocios Consolidados — PAC Amalaya (80 cuadras)

Generado: ${padron.generado_en}  
Archivo de datos: \`public/datos/unidades-pac.json\` (${sizeKb} KB)

## Cobertura real alcanzada (sin números inventados)

| Indicador | Conteo real |
| --- | ---: |
| Cuadras cubiertas (\`C01\`–\`C80\`) | **${resumen.total_cuadras} / 80** |
| Unidades lógicas totales | **${resumen.total_unidades}** (${resumen.unidades_nucleo} Zona Núcleo + ${resumen.unidades_entorno} Entorno PAC) |
| Cuerpos del modelo 3D vinculados | **${resumen.cuerpos_modelo_nucleo}** Núcleo + **${resumen.cuerpos_modelo_entorno}** Entorno (0 huérfanos) |
| Unidades con número exterior real | **${resumen.con_numero_exterior} / ${resumen.total_unidades}** (${Math.round((resumen.con_numero_exterior / resumen.total_unidades) * 1000) / 10}%) |
| Confianza \`confirmada_multifuente\` | **${resumen.confirmada_multifuente}** |
| Confianza \`referencia_fuente_unica\` | **${resumen.referencia_fuente_unica}** |
| Solo esquina / referencia de frente sin número | **${resumen.solo_esquina_o_sin_numero}** |
| Unidades con notas/discrepancias detectadas | **${resumen.con_discrepancias}** |
| Unidades con vista 360° (\`pano_id\`) | **${resumen.con_pano_360}** |
| Inmuebles con negocios/locales mapeados | **${resumenNeg.unidades_con_negocio}** (**${resumenNeg.total_negocios}** establecimientos) |
| Negocios \`comprobado_foto\` (verificados con foto) | **${resumenNeg.comprobado_foto}** |
| Negocios \`consolidado_multifuente\` (2+ fuentes) | **${resumenNeg.consolidado_multifuente}** |
| Negocios \`registrado_denue\` (INEGI DENUE Nov 2026) | **${resumenNeg.registrado_denue}** |

## Fuentes trianguladas

1. **INEGI DENUE Noviembre 2026** (ajustado espacialmente dentro de cada manzana \`<= 5 m\` y polígono de edificio \`<= 15 m\`; \`${resumen.denue_emparejados}\` establecimientos enlazados).
2. **INEGI Marco Geoestadístico** (\`26fm\` Frentes de Manzana para los 80 \`cvegeo\`).
3. **Esri ArcGIS World Geocoder** (\`PointAddress\` deduplicado 1:1 por predio + \`POI\`).
4. **OpenStreetMap** (traza vial y comercios del Centro de Hermosillo).
5. **Google Maps, Google Street View y evidencia fotográfica real** del levantamiento Amalaya (\`datos-fuente/verificacion-google-maps-pac.json\` y \`datos-fuente/negocios-comprobados-pac.json\`).
6. **Referencias documentales previas del proyecto** (\`public/levantamiento/direcciones-referencias.json\`).

## Negocios comprobados visualmente mediante fotografía (${resumenNeg.comprobado_foto})

| Cuadra | Unidad | Dirección | Negocio / institución | Evidencia |
| --- | --- | --- | --- | --- |
${fotosList.map(({ u, n }) => `| ${u.cuadra_id} | \`${u.unidad_id}\` | ${u.etiqueta_corta} | **${n.nombre}** | ${n.fuente_foto}${n.foto_evidencia ? ` (\`${n.foto_evidencia}\`)` : ''}${n.pano_id ? ` · 360° ${n.pano_id}` : ''} |`).join('\n')}

## Fase 2 — Cómo conciliar cuando llegue el padrón de Catastro

Los IDs internos \`unidad_id\` (\`PAC-C30-06\`, etc.) y \`modelo_ids\` (\`ISC-58\`, \`EB-SW\`, etc.) son estables y nunca se sobreescriben. Cuando recibas el archivo de Catastro (JSON, GeoJSON o CSV con columnas como \`clave_catastral\`, \`calle\`, \`numero_exterior\`, \`cuadra_id\`, \`lng\`, \`lat\`):

1. Previsualizar cambios sin modificar el padrón:
\`\`\`bash
node scripts/conciliar-catastro-pac.mjs --entrada ruta/catastro.csv --dry-run
\`\`\`
2. Aplicar oficialmente (promueve la dirección catastral, preserva la anterior en \`catastro.alias_anteriores\` y soporta cruces 1:1, 1:N subdividido y N:1 fusionado):
\`\`\`bash
node scripts/conciliar-catastro-pac.mjs --entrada ruta/catastro.csv --aplicar
\`\`\`
`

fs.writeFileSync(rutaDoc, docMd)
console.log(JSON.stringify({ promovidos, ...resumenNeg, sizeKb }, null, 2))
