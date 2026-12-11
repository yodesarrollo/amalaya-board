// SER-BLEY, frente sur de Serdán y costado oriental de Garmendia.
// Ubicaciones dentro del paño, altura y espesores son aproximaciones visuales.
const pale = '#e4e0d3';
const stone = '#c6aa7d';
const shadow = '#a08b6a';
const metal = '#858b87';
const iron = '#444844';

const band = (x, y, w, h, color, d = 0.18) => ({x, y, w, h, color, d});
const window = (x, w, b, h, options = {}) => ({x, w, b, h, rect: true, frontBars: true,
  frameColor: stone, fillColor: iron, ...options});
const shutter = (x, w) => ({x, w, b: 0.12, h: 2.58, rect: true, noBars: true, lintel: true,
  fillColor: metal, frameColor: pale, storefront: {kind: 'shutter', depth: 0.22}});
const pilaster = (x, width) => [band(x, 1.82, width, 3.4, pale), band(x, 5.83, width, 3.4, stone),
  band(x, 0.22, width + 0.14, 0.30, '#b3a89a'), band(x, 3.55, width + 0.16, 0.18, stone),
  band(x, 7.45, width + 0.16, 0.14, stone)];

// Moldura sobre un vano rectangular. Dos piezas por hilada dejan libre la luneta.
function lunettes(x, baseline, radius, rasgo = 'luneta') {
  return Array.from({length: 11}, (_, index) => {
    const step = radius / 11;
    const y = (index + 0.5) * step;
    const outer = Math.sqrt(Math.max(0, (radius + 0.12) ** 2 - y ** 2));
    const inner = Math.sqrt(Math.max(0, (radius - 0.10) ** 2 - y ** 2));
    const w = outer - inner + 0.025;
    const center = (outer + inner) / 2;
    return [-1, 1].map(side => ({...band(x + side * center, baseline + y, w, step + 0.009, stone, 0.19),rasgo}));
  }).flat();
}

const sill = x => band(x, 4.91, 1.84, 0.13, stone);
const upper = [4, 10, 16].map(x => window(x, 1.55, 5, 1.83, {lintel: true}));
const plinth = {y: 0.19, h: 0.27, d: 0.15, color: '#aaa296'};
const facadeTrim = [plinth,
  {y: 3.76, h: 0.15, d: 0.20, color: shadow},
  {y: 3.96, h: 0.20, d: 0.28, color: stone},
  {y: 4.13, h: 0.10, d: 0.22, color: pale},
  {y: 7.74, h: 0.12, d: 0.22, color: pale},
  {y: 7.91, h: 0.15, d: 0.31, color: stone},
  {y: 8.04, h: 0.09, d: 0.25, color: shadow},
];

export const C31_70 = {
  block: 'C31',
  evidence: 'M8-40-R2/70-frentes-serdan-garmendia',
  buildings: [{
    id: 'SER-BLEY',
    height: 8.1,
    uncertainty: 2.5,
    color: '#d9d3c5',
    roofColor: '#e1dfd7',
    // El recorrido conserva cavidades y lamas. El ligero conserva siluetas de vano, rejas y molduras.
    liteLod: true,
    keepDetails: false,
    keepGrilles: false,
    surfaceMaterial: {metalness: 0, roughness: 0.95},
    sources: ['recorrido/jq7F20HIPyBLBgfSjH6baQ.jpg', 'recorrido/2MNg6Xk9_yV3lqEALqRg4Q.jpg',
      'recorrido/0c9XB0mGl_CMcjUub6TyIA.jpg'],
    facades: [
      // Garmendia: shutters by the southern corner, small barred windows farther north.
      {edge: 3, plain: true, reverseBands: true,
        bands: [...facadeTrim, ...pilaster(0.30, 0.42), ...pilaster(12.92, 0.55), ...pilaster(20.30, 0.47),
          ...upper.map(bay => sill(bay.x)), ...lunettes(3.45, 2.07, .55, 'molduraGarmendia'),
          ...lunettes(9.40, 2.25, .89, 'molduraGarmendia')],
        bays: [window(3.45, 0.95, 1.03, 1.40, {rect: false, archFrameColor: stone}),
          window(9.40, 1.60, 1.58, 1.27, {rect: false, archFrameColor: stone}),
          shutter(15.25, 2.65), shutter(18.56, 2.65), ...upper]},
      // Serdán: broad gated entrance with flanking grilles, roll-down shutters and a blind arch.
      {edge: 4, plain: true, reverseBands: true,
        bands: [...facadeTrim, ...pilaster(0.30, 0.47), ...pilaster(6.88, 0.37), ...pilaster(20.85, 0.45),
          ...upper.map(bay => sill(bay.x)), ...lunettes(3.97, 2.63, 1.09), ...lunettes(10.42, 2.72, 0.72)],
        bays: [window(2.23, 0.83, 0.24, 2.02), window(3.97, 2.35, 0.12, 2.46, {door: true}),
          window(5.68, 0.79, 0.24, 2.02), shutter(10.42, 2.72), shutter(16.41, 3.0), ...upper]},
    ],
    hypothesis: {
      observed: 'Dos plantas. En Garmendia, cornisas, dos cortinas hacia la esquina y vanos menores con reja y remate curvo. En Serdán, acceso ancho enrejado, paños laterales, cortinas, arcos ciegos, pilastras y zócalo visible.',
      estimated: 'Dimensiones, posición de los elementos, altura heredada de 8.1 m, color y perfil de molduras. Los vanos curvos inferiores son una aproximación geométrica al perfil observado.',
      unchanged: 'Huella, límite vial y referencia histórica de inventario.',
      measured: false,
      generic: false,
      decision: 'Modelar el ritmo asimétrico, rejas y elementos principales visibles. Los rótulos comerciales y el patrón fino de herrería quedan pendientes de una toma calibrada.',
    },
    note: 'Frentes históricos cotejados; fecha exacta de captura sin verificar. Asociación predial y ocupación por confirmar.',
  }],
};
