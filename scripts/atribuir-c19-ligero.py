"""Contabiliza la contribución real de cada dueño en el binario de 20 bytes/cara.

Ejecutar desde la raíz del repo, después de npm run build:
    python3 scripts/atribuir-c19-ligero.py /ruta/binario-c19.json
El observador rodea collect() sin modificar el filtrado, el LOD ni la codificación.
La salida sólo se publica después de comparar el binario regenerado byte por byte.
"""
from pathlib import Path
import subprocess
import sys
import tempfile

scripts = Path('scripts')
generator = (scripts / 'generar-vista-ligera.mjs').read_text()


def replace_once(source, marker, replacement):
    if source.count(marker) != 1:
        raise ValueError('Revisar contrato del generador: ' + marker[:80])
    return source.replace(marker, replacement, 1)


instrumented = replace_once(generator, 'world.traverse(collect);', """
const c19Ids = ['C2-09', 'C2-10', 'C2-11', 'C2-12', 'D2-11', 'D2-12', 'D2-13', 'D2-14', 'D2-15'];
const c19 = Object.fromEntries(c19Ids.map(id => [id, {triangles: 0, spans: []}]));
world.traverse(object => {
  const start = faces.length;
  collect(object);
  const count = faces.length - start;
  if (!count) return;
  let owner = object;
  while (owner && !owner.userData.buildingId) owner = owner.parent;
  const unit = c19[owner?.userData.buildingId];
  if (!unit) return;
  const tail = unit.spans.at(-1);
  if (tail && tail[0] + tail[1] === start) tail[1] += count;
  else unit.spans.push([start, count]);
  unit.triangles += count;
});
""")
# Prevent writes to public/. Retain the official generator up to and including
# assembly of the bytes, then require identity with the file used by the viewer.
cut = "await writeFile(root+'/modelo-ligero.bin',bytes);"
if instrumented.count(cut) != 1:
    raise ValueError('Revisar ubicación de escritura oficial')
instrumented = instrumented.split(cut)[0] + """
const served = await readFile(root + '/modelo-ligero.bin');
if (!served.equals(bytes)) throw new Error('El binario reconstruido difiere del servido.');
const metadata = JSON.parse(await readFile(root + '/modelo-ligero.json'));
if (metadata.version !== version || metadata.triangles * 20 !== bytes.length) throw new Error('Metadatos incompatibles.');
for (const id of c19Ids) if (!c19[id].triangles) throw new Error('Unidad sin caras ' + id);
await writeFile(process.argv[2], JSON.stringify({
  sha256: createHash('sha256').update(bytes).digest('hex'),
  bytes: bytes.length,
  totalTriangles: faces.length,
  presentDayTriangles: actualTriangles,
  bytesPerTriangle: 20,
  interpretation: 'spans=[primer índice de triángulo 0-based, cantidad consecutiva]; geometría válida después de cuantización y deduplicación; sin concepto',
  buildings: c19,
  c19Triangles: Object.values(c19).reduce((total, unit) => total + unit.triangles, 0)
}, null, 2) + '\\n');
"""
output = Path(sys.argv[1]).resolve()
with tempfile.NamedTemporaryFile(mode='w', suffix='.mjs', prefix='.auditoria-c19-', dir=scripts) as temporary:
    temporary.write(instrumented)
    temporary.flush()
    subprocess.run(['node', temporary.name, str(output)], check=True)
