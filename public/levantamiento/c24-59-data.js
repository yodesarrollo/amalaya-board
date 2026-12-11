// 59 / A3-03 / C24 · R2. Oeste → este en la arista de Serdán.
// Cf-Fao (29 m) distingue la moldura del vano rectangular; xKQN (39 m)
// y tpv4 (49 m) separan las cortinas de Serdán #107 del arco rosa.
const muro = '#e7dfcf';
const rosa = '#cf8190';
const rosaOscuro = '#a45666';
const crema = '#eee2ce';
const ocre = '#937247';

function molduraArco(x, base, radio, flecha, color) {
  const paso = radio * 2 / 21;
  return Array.from({length: 21}, (_, index) => {
    const offset = (index - 10) * paso;
    const y = base + flecha * Math.sqrt(1 - (offset / radio) ** 2);
    return {x: x + offset, y, w: paso + .025, h: .16, d: .19, color};
  });
}

const pilastras = [1.14, 5.95].flatMap(x => [
  {x, y: 1.75, w: .34, h: 3.5, d: .24, color: rosa},
  {x, y: .19, w: .48, h: .38, d: .29, color: rosaOscuro},
  {x, y: 3.47, w: .48, h: .21, d: .31, color: rosaOscuro},
]);

export const C24_59 = {block: 'C24', evidence: 'C24/20261110-modelado', buildings: [{
  id: 'A3-03', height: 5.2, color: muro, roofColor: '#e1ded1', uncertainty: 1.2,
  surfaceMaterial: {metalness: 0, roughness: .95}, liteLod: true, preserveFacadeMeshes: true, keepDetails: true,
  sources: [
    'recorrido/Cf-Fao4eemggYJRuetSx3w.jpg', 'recorrido/xKQNROLj9VMiBGpjotie5A.jpg',
    'recorrido/tpv4y1ErCEndgDHFQBOV6w.jpg', 'calco/referencia.webp',
    'evidence/C24/20261110-modelado/ficha.json',
  ],
  facades: [{
    edge: 0, plain: true, reverseBands: true,
    bays: [
      {x: 3.55, w: 3.95, h: 2.62, b: .06, rect: true, noBars: true, shutter: true, fillColor: '#d78b52', frameColor: crema, frameWidth: .14},
      {x: 8.68, w: 4.15, h: 2.78, b: .05, rect: true, noBars: true, shutter: true, fillColor: '#d8d2c4', frameColor: '#ad9d83', frameWidth: .12},
      {x: 13.62, w: 4.22, h: 2.82, b: .04, rect: true, noBars: true, shutter: true, fillColor: '#363434', frameColor: '#877c68', frameWidth: .12},
    ],
    bands: [
      ...molduraArco(3.55, 2.94, 2.34, 1.13, rosaOscuro),
      ...molduraArco(3.55, 2.89, 2.15, .99, rosa),
      ...pilastras,
      {x: 3.55, y: 4.42, w: 5.48, h: .17, d: .30, color: rosa},
      {x: 3.55, y: 4.61, w: 5.58, h: .15, d: .35, color: rosaOscuro},
      {x: 3.55, y: 4.75, w: 5.66, h: .10, d: .38, color: rosa},
      {x: 11.15, y: 3.33, w: 9.56, h: .78, d: .22, color: '#6b5d49'},
      {x: 11.15, y: 3.94, w: 9.8, h: .14, d: .28, color: ocre},
      {x: 11.15, y: 4.65, w: 9.8, h: .18, d: .29, color: ocre},
      {x: 11.15, y: 4.84, w: 9.92, h: .12, d: .34, color: '#a68659'},
      {x: 6.18, y: 1.56, w: .28, h: 3.12, d: .19, color: '#b5a58e'},
      {x: 10.99, y: 1.55, w: .23, h: 3.10, d: .19, color: '#978876'},
    ],
  }],
  fabrica: {fecha: '2026-11-10', tipologia: 'observada en foto de calle', fotoCalle: true},
  hypothesis: {
    id: 'H59-02', status: 'R2, frente modelado sobre la planta registrada', measured: false, photoreal: false, generic: false,
    observed: 'Moldura rosa curva sobre una cortina de borde rectangular, pilastras con basas y remate escalonado. Cortinas clara y oscura contiguas bajo faldón continuo y cornisa ocre.',
    estimated: 'Cota de 5.2 m heredada del paquete de octubre. Anchos, ubicación, flechas de las molduras y colores interpretados con la foto y su rectificación, ±2 m de paralaje en los vanos.',
    hypotheses: 'Función y dimensiones de elementos de azotea sin respaldo. Segunda moldura rosa no atribuida individualmente a esta unidad.',
    decision: {by: 'Alejandro Puebla (propietario)', date: '2026-11-10', text: 'Una versión aceptable a la realidad según las fotos.'},
    unchanged: 'Planta de inventario, vecinos y estacionamiento posterior abierto. El arco es de la moldura, no de la cortina.',
  },
  note: '59/A3-03 R2: moldura curva de relieve, pilastras y basas, tres cortinas de vano rectangular y cornisas escalonadas.',
}]};
