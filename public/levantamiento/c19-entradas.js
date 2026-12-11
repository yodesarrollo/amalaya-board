// Cámaras de inspección en X/Z locales. Los puntos y rumbos son estimados en
// planta; el anexo 111 se mira desde Felipe Salido, al otro lado del espacio abierto.
const starts = new Map([
  ['C2-09', [103, -5, 77, 90, 'Juan Álvarez']],
  ['C2-10', [104, 14, 65.5, 165, 'Sufragio Efectivo']],
  ['C2-11', [105, 21.5, 63.5, 165, 'Sufragio Efectivo']],
  ['C2-12', [106, 85.5, 75.5, 286, 'Garmendia']],
  ['D2-11', [107, -5, 94, 90, 'Juan Álvarez']],
  ['D2-12', [108, -4, 107, 90, 'Juan Álvarez']],
  ['D2-13', [109, -3, 123, 90, 'Juan Álvarez']],
  ['D2-14', [110, -2, 136, 90, 'Juan Álvarez']],
  ['D2-15', [111, 18, 173, 0, 'Felipe Salido']],
]);

export function c19WalkLink(block, building) {
  if (block !== 'C19' && !starts.has(building)) return null;
  const query = new URLSearchParams({cuadra:'C19', movement:'walk', clean:'1', embed:'1'});
  if (starts.has(building)) query.set('edificio', building);
  return 'levantamiento/visor/?' + query;
}

export function c19WalkEntry(search) {
  const query = new URLSearchParams(search);
  if (query.get('cuadra') !== 'C19' || query.get('movement') !== 'walk') return null;
  const id = query.get('edificio');
  const [number, x, z, headingDegrees, street] = starts.get(id) || starts.get('C2-09');
  const name = 'C19 · ' + (starts.has(id) ? number + ' · ' + id + ' · ' : '') + street;
  return {x, z, headingDegrees, name, label:name+' · vista estimada'};
}
