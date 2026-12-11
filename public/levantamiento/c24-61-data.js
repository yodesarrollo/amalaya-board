// 61 / A3-05 / C24 · R2. h7Ur confirma cielo y línea de visión a través del
// pasaje; dhZr muestra la fachada blanca con pilastras y escaparates. Los dos
// cuerpos permanecen dentro del contorno registrado y el vacío queda abierto.
const blanco = '#eeeae0';
const naranja = '#d8783b';
const cafe = '#6a4435';
const gris = '#aaa196';
const plano = [[112.722, -121.646], [131.232, -125.026], [134.1, -97.982], [119.24, -93.041]];
const punto = (a, b, u) => a.map((value, i) => value + (b[i] - value) * u);
const boquilla = [punto(plano[0], plano[1], .33), punto(plano[0], plano[1], .53)];
const fondo = [punto(plano[3], plano[2], .25), punto(plano[3], plano[2], .46)];

const blancoVidrio = (x, w) => ({
  x, w, h: 2.12, b: .44, rect: true, barColor: '#b8b7ad', frontBars: true,
  fillColor: '#475652', frameColor: '#dcd9cc', frameWidth: .14,
});
const blancoAlto = (x, w) => ({
  x, w, h: 1.61, b: 4.42, rect: true, noBars: true, mullion: true, fillColor: '#424746', frameColor: '#c9c7bc',
});

export const C24_61 = {block: 'C24', evidence: 'C24/20261110-modelado', buildings: [{
  id: 'A3-05', height: 7.6, color: blanco, roofColor: '#a5a391', uncertainty: 1.6,
  surfaceMaterial: {metalness: 0, roughness: .95}, liteLod: true, preserveFacadeMeshes: true, keepDetails: true, keepGrilles: true,
  normalizeSections: true, facades: [],
  sources: [
    'recorrido/h7Ur5HsLG4Jz2V7_ePx7zQ.jpg', 'recorrido/dhZr59FbZyCQKcSB4CJb5w.jpg',
    'recorrido/hLX5pkq4RdjBOs5Vqpw-Fw.jpg', 'calco/referencia.webp',
    'evidence/C24/20261110-modelado/ficha.json',
  ],
  sections: [
    {
      part: '61-local-naranja', height: 4.6, color: naranja, roofColor: '#a5a391',
      points: [plano[0], boquilla[0], fondo[0], plano[3]],
      facades: [{
        edge: 0, plain: true, reverseBands: true,
        bays: [
          {x: 1.35, w: 1.71, h: 2.06, b: .48, rect: true, frontBars: true, fillColor: '#4e3932', frameColor: '#574039'},
          {x: 2.92, w: .97, h: 2.56, b: .05, rect: true, noBars: true, mullion: true, fillColor: '#3f302d', frameColor: '#53392f'},
          {x: 4.91, w: 1.73, h: 2.5, b: .05, rect: true, noBars: true, shutter: true, fillColor: '#c9c6bb'},
        ],
        bands: [
          {y: .19, h: .38, d: .14, color: gris},
          {x: 2.96, w: 5.76, y: 2.82, h: .19, d: .93, color: cafe},
          {x: 3.46, w: 4.79, y: 3.65, h: .64, d: .10, color: '#e4d8c7'},
        ],
        canopy: {depth: .94, y: 2.94, color: cafe},
      }],
    },
    {
      part: '61-cuerpo-blanco', height: 7.6, color: blanco, roofColor: '#d8d6cc',
      points: [boquilla[1], plano[1], plano[2], fondo[1]],
      facades: [
        {
          edge: 0, plain: true, reverseBands: true,
          bays: [
            blancoVidrio(1.52, 1.82),
            {x: 3.20, w: .98, h: 2.53, b: .06, rect: true, noBars: true, mullion: true, fillColor: '#454441', frameColor: '#d8d6cc'},
            blancoVidrio(5.01, 1.72), blancoVidrio(7.55, 1.82),
            blancoAlto(1.56, .94), blancoAlto(4.74, .89), blancoAlto(7.64, .88),
          ],
          bands: [
            {y: .22, h: .44, d: .16, color: gris},
            {y: 2.93, h: .63, d: .35, color: '#e8e3d8'},
            {x: 2.3, w: 2.12, y: 2.98, h: .22, d: .36, color: '#516c5c'},
            ...[.24, 2.60, 5.88, 8.64].map(x => ({x, w: .32, y: 5.23, h: 4.03, d: .31, color: '#f4eee0'})),
            {y: 7.10, h: .18, d: .27, color: '#d7cdb9'},
            {y: 7.26, h: .15, d: .40, color: '#e9e1cf'},
            {y: 7.40, h: .12, d: .46, color: '#ded4c1'},
          ],
        },
        {edge: 3, plain: true, reverseBands: true, bays: [],
          bands: [{y: .20, h: .40, d: .15, color: gris}]},
      ],
    },
  ],
  fabrica: {fecha: '2026-11-10', tipologia: 'observada en foto de calle', fotoCalle: true, secciones: 2},
  hypothesis: {
    id: 'H61-02', status: 'R2, dos cuerpos y pasaje exterior abierto', measured: false, photoreal: false, generic: false,
    observed: 'Toldo oscuro sobre local naranja, pasaje a cielo abierto con fondo visible, y cuerpo blanco con escaparates acristalados, retículas, vanos altos, pilastras, cornisa y zócalo.',
    estimated: 'Perímetro de las dos masas interpretado dentro del contorno registrado. Boca y fondo del pasaje aproximados con foto y aérea. Alturas de 4.6 y 7.6 m sin medición, 7.6 m heredados del paquete de octubre.',
    hypotheses: 'Uso interno del pasaje, autorización de circulación y función de equipos de azotea sin acreditar. Las instalaciones, cables y señalización temporal no se modelan como arquitectura.',
    decision: {by: 'Alejandro Puebla (propietario)', date: '2026-11-10', text: 'Una versión aceptable a la realidad según las fotos.'},
    unchanged: 'Contorno de inventario como registro, estacionamiento posterior abierto y vecinos. El acceso de navegación corresponde a Sol.',
  },
  note: '61/A3-05 R2: pasaje sin techo entre cuerpos, toldo naranja, retículas en escaparates blancos, pilastras y cornisa.',
}]};
