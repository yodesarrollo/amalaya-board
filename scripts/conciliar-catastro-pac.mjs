import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { conciliarConCatastro } from '../src/unidades-pac.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

function parseArgs(argv) {
  const args = {
    entrada: '',
    padron: path.join(ROOT, 'public/datos/unidades-pac.json'),
    reporte: '',
    aplicar: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--entrada' && argv[i + 1]) args.entrada = path.resolve(argv[++i])
    else if (a === '--padron' && argv[i + 1]) args.padron = path.resolve(argv[++i])
    else if (a === '--reporte' && argv[i + 1]) args.reporte = path.resolve(argv[++i])
    else if (a === '--aplicar') args.aplicar = true
    else if (a === '--dry-run') args.aplicar = false
  }
  return args
}

function parseCsvLinea(linea, sep) {
  const res = []
  let cur = ''
  let enComillas = false
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i]
    if (c === '"') {
      if (enComillas && linea[i + 1] === '"') {
        cur += '"'
        i++
      } else {
        enComillas = !enComillas
      }
    } else if (c === sep && !enComillas) {
      res.push(cur.trim())
      cur = ''
    } else {
      cur += c
    }
  }
  res.push(cur.trim())
  return res
}

function leerRegistrosEntrada(ruta) {
  const raw = fs.readFileSync(ruta, 'utf8')
  if (/\.geojson$/i.test(ruta)) {
    const g = JSON.parse(raw)
    return (g.features || []).map((f) => {
      const p = f.properties || {}
      let lng = p.lng
      let lat = p.lat
      if (f.geometry?.type === 'Point' && Array.isArray(f.geometry.coordinates)) {
        [lng, lat] = f.geometry.coordinates
      }
      return { ...p, lng, lat }
    })
  }
  if (/\.json$/i.test(ruta)) {
    const j = JSON.parse(raw)
    return Array.isArray(j) ? j : j.registros || j.predios || j.features || []
  }
  const lineas = raw.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lineas.length < 2) return []
  const sep = (lineas[0].match(/;/g)?.length || 0) > (lineas[0].match(/,/g)?.length || 0) ? ';' : ','
  const headers = parseCsvLinea(lineas[0], sep).map((h) => h.replace(/^\uFEFF/, '').trim())
  return lineas.slice(1).map((l) => {
    const cols = parseCsvLinea(l, sep)
    const obj = {}
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? ''
    })
    return obj
  })
}

const args = parseArgs(process.argv.slice(2))
if (!args.entrada) {
  console.error('Uso: node scripts/conciliar-catastro-pac.mjs --entrada <ruta.(csv|json|geojson)> [--dry-run | --aplicar] [--reporte <ruta.json>]')
  process.exit(1)
}

const padron = JSON.parse(fs.readFileSync(args.padron, 'utf8'))
const registros = leerRegistrosEntrada(args.entrada)
const resultado = conciliarConCatastro(padron, registros, {
  archivoFuente: path.basename(args.entrada),
})

console.log(JSON.stringify({ modo: args.aplicar ? 'APLICADO' : 'DRY-RUN', ...resultado.resumen }, null, 2))

if (args.reporte) {
  fs.mkdirSync(path.dirname(args.reporte), { recursive: true })
  fs.writeFileSync(args.reporte, JSON.stringify({ resumen: resultado.resumen, detalles: resultado.detalles }, null, 2))
}

if (args.aplicar) {
  fs.writeFileSync(args.padron, JSON.stringify(resultado.padronActualizado, null, 2))
  console.log(`Padrón actualizado: ${args.padron}`)
}
