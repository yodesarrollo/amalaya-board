import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js';
import {notaC18} from '../public/levantamiento/c18-evidencia.js';

const base = new URL('../public/levantamiento/', import.meta.url);
const seriales = JSON.parse(await readFile(new URL('identificadores-provisionales.json', base))).numbers;
const edificios = CUADRA_DETAILS.filter(p => p.block === 'C18').flatMap(p => p.buildings);
const rutas = JSON.parse(await readFile(new URL('../recorrido/rutas.json', base))).rutas;
const p14 = rutas.find(r => r.id === 'R-001').puntos.find(p => p.orden === 14);
const fotoCalle = '../recorrido/' + p14.id + '.jpg';
const filas = [];
const funcionAsignada = /tinaco|calentador/i;
for (const edificio of edificios) {
  const {id, height, uncertainty, fabrica, hypothesis, roofDetails, sources} = edificio;
  assert.equal(fabrica.fotoCalle, id === 'C3-09', id);
  assert.equal(hypothesis.measured, false, id);
  assert.equal(height, 4, id);
  assert.equal(uncertainty, 0.7, id);
  assert.ok(hypothesis.observed && hypothesis.estimated && hypothesis.terrain, id);
  assert.ok(sources.includes('calco/referencia.webp') && sources.includes('ajuste-visual/C18.jpg'), id);
  for (const source of sources) await access(new URL(source, base));
  assert.doesNotMatch(hypothesis.observed, funcionAsignada, id);
  const nota = notaC18(id);
  assert.match(nota, /Aérea:/, id);
  if (fabrica.fotoCalle) {
    assert.ok(sources.includes(fotoCalle), id);
    assert.match(hypothesis.observed, /R-001\/P14.*paño azul.*dos ventanas/, id);
    assert.match(nota, /R-001\/P14.*Resto de fachadas.*estimad/, id);
  } else {
    assert.match(nota, /Fachada estimada/, id);
  }
  if (roofDetails.length) {
    assert.match(hypothesis.interpretation, /posible/i, id);
    assert.match(nota, /Hipótesis de uso/, id);
  }
  filas.push({
    numero: seriales[id], id, fotoCalle: fabrica.fotoCalle, piezasDeAzotea: roofDetails.length,
    observado: hypothesis.observed, estimado: hypothesis.estimated,
    interpretacion: hypothesis.interpretation ?? null, nota, fuentes: sources
  });
}
filas.sort((a,b) => a.numero - b.numero);
assert.deepEqual(filas.map(f => f.numero), Array.from({length: 21}, (_, i) => i + 119));
assert.deepEqual(filas.filter(f => f.piezasDeAzotea).map(f => [f.numero, f.piezasDeAzotea]),
  [[119, 2], [122, 3], [123, 2], [124, 3], [139, 2]]);
assert.equal(notaC18('D3-16'), '');
assert.match(notaC18('C18'), /otros 20 edificios/);
console.log(JSON.stringify({cuadra:'C18', fichas:filas.length,
  piezasDeAzotea:filas.reduce((s, f) => s + f.piezasDeAzotea, 0), unidades:filas}, null, 2));
