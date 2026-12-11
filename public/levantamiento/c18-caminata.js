// Puestos en los ejes viales de data/osm-context.json, en metros locales X este,
// Z sur. El rumbo mira al punto interior de la huella. Son cámaras del modelo.
const suf = 'Sufragio Efectivo', gar = 'Garmendia', fel = 'Felipe Salido';
// Para C3-09 se encuadra en escorzo el paño azul de P14 y sus tres vanos.
// Para D3-07 el puesto se desliza por Felipe Salido para ver entre D3-08 y D3-10.
const rows = [
  ['C3-04',gar,80.510,68.568,75.17], ['C3-05',suf,100.329,38.875,165.30],
  ['C3-06',suf,109.660,36.426,165.30], ['C3-07',suf,122.536,33.048,165.30],
  ['C3-08',suf,136.293,29.437,165.30], ['C3-09',suf,173.440,19.285,232.00],
  ['D3-01',gar,85.655,99.472,104.91], ['D3-02',gar,79.652,112.396,116.11],
  ['D3-03',gar,75.492,120.885,116.11], ['D3-04',gar,71.246,129.549,116.11],
  ['D3-05',gar,66.799,138.625,116.11], ['D3-06',gar,58.655,155.245,116.11],
  ['D3-07',fel,94.557,172.768,349.428], ['D3-08',fel,86.102,171.765,4.02],
  ['D3-09',fel,82.173,171.597,356.95], ['D3-10',fel,95.183,172.874,9.67],
  ['D3-11',fel,98.174,173.881,40.52], ['D3-12',fel,104.916,178.676,44.92],
  ['D3-13',fel,108.795,183.754,55.82], ['D3-14',fel,113.994,191.409,55.82],
  ['D3-15',fel,118.321,198.856,60.27],
];

export const c18Camaras = new Map(rows.map(([id,calle,x,z,heading],i) =>
  [id, {id,numero:119+i,calle,x,z,heading}]));

export function enlaceC18(block,id) {
  if (!c18Camaras.has(id) && block !== 'C18') return null;
  const query = new URLSearchParams({cuadra:'C18'});
  if (c18Camaras.has(id)) query.set('edificio',id);
  query.set('movement','walk');
  query.set('clean','1');
  query.set('embed','1');
  return 'levantamiento/visor/?'+query;
}
