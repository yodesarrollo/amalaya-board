import assert from 'node:assert/strict';
import {mkdir, readdir, readFile, stat, writeFile} from 'node:fs/promises';
import {blockIndex} from '../src/seguimiento3d-cuadras.js';

const FOLIO_CUADRA = {
  C08: 'M8-22', C07: 'M8-23', C01: 'M8-24', C02: 'M8-25', C05: 'M8-26', C04: 'M8-27',
  C03: 'M8-28', C30: 'M8-29', C20: 'M8-30', C21: 'M8-31', C22: 'M8-32', C23: 'M8-33',
  C28: 'M8-34', C29: 'M8-35', C27: 'M8-36', C26: 'M8-37', C25: 'M8-38', C24: 'M8-39',
  C31: 'M8-40', C32: 'M8-41', C33: 'M8-42', C13: 'M8-43', C12: 'M8-44', C06: 'M8-45',
  C10: 'M8-46', C11: 'M8-47', C14: 'M8-48', C09: 'M8-49', C19: 'M8-50', C15: 'M8-51',
  C16: 'M8-52', C17: 'M8-53', C18: 'M8-54',
};

const [cuadrasRaw, asigRaw, idProvRaw, segLigRaw, seg3dRaw, ligeroRaw, groundRaw, provRaw, docFiles] = await Promise.all([
  readFile('public/levantamiento/cuadras.json', 'utf8'),
  readFile('public/levantamiento/cuadras/asignaciones.json', 'utf8'),
  readFile('public/levantamiento/identificadores-provisionales.json', 'utf8'),
  readFile('public/seguimiento-ligero.json', 'utf8'),
  readFile('public/seguimiento-3d.json', 'utf8'),
  readFile('public/levantamiento/modelo-ligero.json', 'utf8'),
  readFile('public/levantamiento/ground-audit.json', 'utf8'),
  readFile('public/levantamiento/sheet-plan-provenance.json', 'utf8'),
  readdir('docs'),
]);

const cuadras = JSON.parse(cuadrasRaw);
const asignaciones = JSON.parse(asigRaw);
const idProv = JSON.parse(idProvRaw);
const segLigero = JSON.parse(segLigRaw);
const seg3d = JSON.parse(seg3dRaw);
const ligero = JSON.parse(ligeroRaw);
const groundAudit = JSON.parse(groundRaw);
const provenance = JSON.parse(provRaw);

assert.equal(cuadras.blocks.length, 33, 'Deben existir exactamente 33 cuadras');
const worldSha = ligero.worldSha256;
assert.equal(groundAudit.worldSha256, worldSha, 'worldSha256 consistente en ground-audit.json');
assert.equal(provenance.hashes.world, worldSha, 'worldSha256 consistente en sheet-plan-provenance.json');
assert.equal(asignaciones.currentWorldSha256, worldSha, 'worldSha256 consistente en asignaciones.json');

const idx = blockIndex(segLigero, cuadras);
assert.equal(idx.blocks.length, 33, 'Índice de 33 cuadras');
assert.equal(idx.unassigned.length, 0, 'Cero inmuebles sin asignar');
assert.equal(idx.publicSpaces.length, 1, 'Un espacio público independiente (PL-GA)');
assert.equal(idx.publicSpaces[0].id, 'PL-GA');

const asigIds = new Set(asignaciones.assignments.map(a => a.buildingId));
assert.equal(asignaciones.assignments.length, 139, '139 asignaciones únicas');
assert.equal(asigIds.size, 139, 'Sin duplicados en asignaciones.json');

const cuadraIds = new Set(cuadras.blocks.flatMap(b => b.buildingIds));
assert.deepEqual(cuadraIds, asigIds, 'cuadras.json y asignaciones.json comparten los 139 inmuebles');

const seg3dBuildings = new Map(seg3d.blocks.flatMap(blk => blk.buildings).map(b => [b.id, b]));
assert.deepEqual(new Set(seg3dBuildings.keys()), asigIds, 'seguimiento-3d.json cubre los 139 inmuebles');

const segLigBuildings = new Map(segLigero.buildings.map(b => [b.id, b]));
assert.equal(segLigBuildings.size, 140, 'seguimiento-ligero.json cubre 139 edificios + PL-GA');

for (const id of asigIds) {
  assert(Number.isInteger(idProv.numbers[id]), `Falta número provisional para ${id}`);
}
assert.equal(Object.keys(idProv.numbers).length, 141, '139 inmuebles + 2 frentes desglosados de EB-SW');

const cvegeoMap = new Map(cuadras.blocks.map(b => [b.cvegeo, b.id]));
for (const a of asignaciones.assignments) {
  assert.equal(cvegeoMap.get(a.cvegeo), cuadras.blocks.find(b => b.buildingIds.includes(a.buildingId))?.id);
}

for (const b of cuadras.blocks) {
  assert(FOLIO_CUADRA[b.id], `Falta folio M8 para ${b.id}`);
  assert(b.membershipComplete, `membershipComplete falso en ${b.id}`);
  const docName = `${b.id}-MODELADO.md`;
  assert(docFiles.includes(docName), `Falta documento docs/${docName}`);
  const docText = await readFile(`docs/${docName}`, 'utf8');
  assert(docText.length > 100 && docText.includes(b.id), `Documento incompleto o sin referencia ${b.id}: docs/${docName}`);
}

const matrizPath = 'docs/MATRIZ-COBERTURA-M8.md';

function renderMatriz() {
  const blocksSorted = [...cuadras.blocks].sort((a, b) => a.displayNumber - b.displayNumber);
  const unitRows = [];
  for (const b of blocksSorted) {
    const members = [...b.buildingIds].sort((x, y) => (idProv.numbers[x] || 999) - (idProv.numbers[y] || 999));
    for (const id of members) {
      const sl = segLigBuildings.get(id);
      const s3 = seg3dBuildings.get(id);
      const asig = asignaciones.assignments.find(x => x.buildingId === id);
      const estado = id === 'B1-03'
        ? 'Recinto abierto tras demolición (planta histórica conservada)'
        : id === 'EB-NE'
          ? 'Recinto abierto documentado (sin cubierta inventada)'
          : `Planta: ${sl?.states?.plan || 'done'}; Fachada: ${sl?.states?.facade || 'pending'}; QA: ${sl?.states?.qa || 'done'}`;
      const rev = asig?.geometryReviewPending ? 'Huella con revisión geométrica marcada (<85% manzana INEGI)' : 'Pertenencia INEGI validada';
      const num = idProv.numbers[id];
      const nombre = (s3?.name || sl?.name || id).replace(/\|/g, '/');
      unitRows.push(`| ${num} | \`${id}\` | ${b.id} (${String(b.displayNumber).padStart(2, '0')}) | ${nombre} | ${estado}; ${rev} |`);
    }
  }

  const blockRows = blocksSorted.map(b => {
    const num = String(b.displayNumber).padStart(2, '0');
    const folio = FOLIO_CUADRA[b.id];
    const visor = `https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=${b.id}`;
    return `| ${num} | ${b.id} | ${folio} | ${b.name} | \`${b.cvegeo}\` | ${b.buildingIds.length} | [${b.id}-MODELADO.md](${b.id}-MODELADO.md) | [Visor ${b.id}](${visor}) | Aprobada en main |`;
  });

  const plga = segLigBuildings.get('PL-GA');
  return `# M8-08 · Matriz de cobertura y conciliación de 33 cuadras

Corte verificado contra \`main\` (\`worldSha256\`: \`${worldSha}\`):

- **Cobertura de cuadras:** **33 / 33** (\`C01\`–\`C33\`, **33 / 33** documentos \`C*-MODELADO.md\`).
- **Cobertura de unidades:** **139 / 139** inmuebles únicos asignados (**0** sin asignar, **0** duplicados) + **1** espacio público independiente (\`PL-GA\`, **140** registros en \`seguimiento-ligero.json\`) + **2** frentes visuales desglosados de \`EB-SW\` (\`EB-SW-CLUB\`, \`EB-SW-COLEGIO\`, **141** claves en \`identificadores-provisionales.json\`).
- **Modelo ligero y móvil:** versión \`${ligero.version}\`, ${ligero.triangles} triángulos (${ligero.mobile?.format || 'delta-caras-v1'}), SHA-256 móvil \`${ligero.mobile?.sha256 || 'n/a'}\`.
- **Reproducibilidad:** \`node scripts/conciliar-cuadras-m8.mjs\`.

## Cuadras del inventario (33 / 33)

| Núm. | Cuadra | Folio M8 | Vialidades de referencia | CVEGEO INEGI | Unidades | Ficha | Visor público | Dictamen |
|---|---|---|---|---|---:|---|---|---|
${blockRows.join('\n')}

## Unidades por cuadra (139 / 139)

<!-- TABLA_UNIDADES_INICIO -->
| # | ID estable | Cuadra | Nombre / referencia | Estado técnico y alcance |
|---:|---|---|---|---|
${unitRows.join('\n')}
<!-- TABLA_UNIDADES_FIN -->

## Espacio público independiente (1 / 1)

<!-- ESPACIO_PUBLICO -->
| ID | Tipo | Nombre | Cobertura y estado |
|---|---|---|---|
| \`PL-GA\` | Espacio público | ${plga?.name || 'Borde de Plaza Hidalgo · Garmendia, Obregón–Chihuahua'} | Integrado en escena (\`Plaza Hidalgo · PH-01\`) sin contarse entre los 139 edificios |

## Exclusiones y límites de alcance

- **\`B1-03\` (Cuadra 04 / C02):** solar abierto tras demolición; se conserva la lámina de suelo y la evidencia histórica (\`evidence/B1-03/20261006-01-cierre.json\`) sin volumen edificado.
- **\`EB-NE\` (Cuadra 12 / C23):** esquina documentada como recinto abierto con mampostería y rejas visibles (\`openLots\`), sin cubierta sólida genérica inventada y con fecha de captura pendiente.
- **\`PL-GA\` (Plaza Hidalgo):** espacio público independiente; no incrementa el conteo de 139 inmuebles.
- **Desglose visual de \`EB-SW\` (\`C21\`):** \`EB-SW-CLUB\` y \`EB-SW-COLEGIO\` comparten el registro padre \`42/EB-SW\` en \`identificadores-provisionales.json\` (\`141\` entradas nominales vs \`139\` edificios).
- **Límites generales de medición:** cotas verticales, vanos, colores y polígonos provienen de interpretación visual sobre panorámicas 360° y fotografía aérea; no constituyen deslinde predial, levantamiento topográfico ni certificación física de accesibilidad.
`;
}

const expectedMatriz = renderMatriz();
if (process.argv.includes('--generar-matriz')) {
  await mkdir('docs', {recursive: true});
  await writeFile(matrizPath, expectedMatriz, 'utf8');
}

const matriz = await readFile(matrizPath, 'utf8');
assert(matriz.length > 500, 'MATRIZ-COBERTURA-M8.md vacía');
assert.equal(matriz, expectedMatriz, 'docs/MATRIZ-COBERTURA-M8.md debe coincidir exactamente con --generar-matriz');
for (const b of cuadras.blocks) {
  assert(matriz.includes(`| ${b.id} |`) && matriz.includes(`${b.id}-MODELADO.md`), `Falta ${b.id} en MATRIZ-COBERTURA-M8.md`);
}
const start = matriz.indexOf('<!-- TABLA_UNIDADES_INICIO -->');
const end = matriz.indexOf('<!-- TABLA_UNIDADES_FIN -->');
assert(start !== -1 && end > start, 'Marcadores de tabla de unidades ausentes en MATRIZ-COBERTURA-M8.md');
const unitSection = matriz.slice(start, end);
for (const id of asigIds) {
  const matches = unitSection.match(new RegExp(`\\|\\s*\\\`${id}\\\`\\s*\\|`, 'g')) || [];
  assert.equal(matches.length, 1, `El ID ${id} debe aparecer exactamente una vez en la tabla de unidades (encontrado ${matches.length})`);
}
assert(matriz.includes('<!-- ESPACIO_PUBLICO -->') && matriz.includes('| `PL-GA` |'), 'Falta PL-GA independiente');
for (const exc of ['`B1-03`', '`EB-NE`', '`PL-GA`']) {
  assert(matriz.includes(exc), `Falta decisión de exclusión documentada para ${exc}`);
}

console.log(JSON.stringify({
  pass: true,
  cuadras: cuadras.blocks.length,
  docsModelado: 33,
  edificiosUnicos: asigIds.size,
  espacioPublico: idx.publicSpaces.map(p => p.id),
  worldSha256: worldSha,
  matrizBytes: Buffer.byteLength(matriz, 'utf8'),
}));
