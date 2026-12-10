// C20, unidad 38. Tres paños en la arista de Obregón, con un único patio registrado.
const white = '#e8e4d9';
const camel = '#b9926a';
const salmon = '#c78067';
const stone = '#544c48';
const trim = '#e0ccae';
const paleMetal = '#c8cecb';
const blue = '#315d88';
const rect = (x, w, h, b, fillColor, extras = {}) => ({
  x, w, h, b, fillColor, rect: true, ...extras,
});
const band = (left, right, bottom, top, color, depth = 0.055, label) => ({
  x: (left + right) / 2, w: right - left, y: (bottom + top) / 2,
  h: top - bottom, d: depth, color, label,
});
const relief = (label, x, b, h, w, d, color) => ({ label, x, b, h, w, d, color });
const housePilaster = x => [
  relief('pilastra camello', x, 0.31, 5.12, 0.39, 0.18, trim),
  relief('basamento camello', x, 0.02, 0.24, 0.56, 0.23, '#c9b9a4'),
  relief('capitel camello', x, 5.38, 0.27, 0.61, 0.25, trim),
  relief('coronamiento camello', x, 6.62, 0.27, 0.43, 0.18, trim),
  relief('coronamiento camello', x, 6.85, 0.21, 0.19, 0.17, trim),
];
const houseWindowRelief = x => [
  relief('tablero de ventana camello', x, 3.02, 0.64, 1.84, 0.15, trim),
  relief('cruz de ventana camello', x, 3.19, 0.32, 0.07, 0.20, '#a69883'),
  relief('cruz de ventana camello', x, 3.31, 0.07, 0.31, 0.20, '#a69883'),
  relief('dintel camello', x, 3.62, 0.15, 1.98, 0.23, trim),
  relief('dintel camello', x, 3.75, 0.09, 2.07, 0.27, '#cfbea4'),
];
// Reconocible como franja cerámica, con un patrón abstracto sin reproducir el dibujo original.
const tileStrip = x => [
  relief('talavera salmón', x, 0.28, 5.60, 0.34, 0.13, '#e6e1d7'),
  ...Array.from({ length: 9 }, (_, i) =>
    relief('talavera salmón', x, 0.43 + i * 0.59, 0.35, i % 2 ? 0.25 : 0.18, 0.16,
      i % 3 === 0 ? '#5b83a5' : blue)),
];

export const C20_38 = {
  block: 'C20',
  evidence: 'C2-07',
  buildings: [{
    id: 'C2-07',
    height: 6.9,
    uncertainty: 0.7,
    color: camel,
    roofColor: '#eeebdf',
    surfaceMaterial: { metalness: 0, roughness: 0.95 },
    liteLod: true,
    keepDetails: true,
    keepGrilles: true,
    sources: [
      'recorrido/rgjklAAPPcOxEB4RX95K1w.jpg',
      'recorrido/kvThuvZHnPY0bB-quNNqWg.jpg',
      'calco/referencia.webp',
      'evidence/C2-07/20261006-01-cierre.json',
    ],
    facades: [{
      edge: 0, plain: true, reverseBands: true, reverseFins: true, liteExact: true,
      bays: [
        rect(2.39, 3.08, 2.62, 0.08, paleMetal, {
          noBars: true, frameColor: '#b3b9b5', frameWidth: 0.13,
          panelGrid: { columns: [0.5], rows: [0.36, 0.79], color: '#9da8aa', width: 0.07 },
        }),
        rect(2.39, 3.10, 0.68, 3.00, '#626f73', {
          noBars: true, frameColor: paleMetal, frameWidth: 0.09,
          panelGrid: { columns: [0.2, 0.4, 0.6, 0.8], rows: [], color: paleMetal, width: 0.07 },
        }),
        rect(7.26, 1.48, 2.26, 0.64, '#404144', { frameColor: trim, frameWidth: 0.20, frontBars: true }),
        {
          x: 10.83, w: 1.91, h: 3.54, b: 0.05, door: true, frontBars: true, fillColor: '#313531',
          archFrameColor: trim, archUpperFill: camel,
        },
        rect(14.40, 1.48, 2.26, 0.64, '#404144', { frameColor: trim, frameWidth: 0.20, frontBars: true }),
        rect(18.86, 2.10, 2.02, 0.66, '#424344', { frameColor: stone, frameWidth: 0.12, frontBars: true }),
        rect(21.64, 1.66, 2.88, 0.05, '#4c4140', {
          noBars: true, frameColor: stone, frameWidth: 0.27, lintel: true,
          panelGrid: { columns: [0.5], rows: [], color: '#796961', width: 0.07 },
        }),
      ],
      bands: [
        band(0.03, 4.86, 0.01, 2.68, white),
        band(0.03, 4.86, 2.68, 3.03, white),
        band(0.03, 4.86, 3.03, 3.69, white),
        band(0.03, 4.86, 3.69, 6.76, white),
        band(0.05, 4.81, 0.02, 0.35, '#c6c7be', 0.08, 'zócalo local blanco'),
        band(0.19, 4.69, 4.47, 4.68, '#995c4e', 0.25, 'remate rojizo local blanco'),
        band(0.70, 4.12, 3.79, 4.36, '#d7d5cd', 0.11, 'tablero local blanco'),
        band(4.92, 16.79, 0.02, 0.34, '#ad9b86', 0.10, 'zócalo camello'),
        band(4.92, 16.79, 5.61, 5.84, trim, 0.20, 'cornisa camello'),
        band(4.92, 16.79, 6.16, 6.26, '#cebba0', 0.19, 'cornisa camello'),
        band(4.92, 16.79, 6.27, 6.47, trim, 0.29, 'cornisa camello'),
        band(4.92, 16.79, 6.51, 6.63, trim, 0.31, 'cornisa camello'),
        band(16.83, 23.50, 0.01, 2.94, salmon),
        band(16.83, 23.50, 2.94, 6.75, salmon),
        band(16.85, 23.49, 5.90, 6.06, stone, 0.22, 'cornisa salmón'),
        band(16.85, 23.49, 6.05, 6.21, '#454046', 0.30, 'cornisa salmón'),
      ],
      fins: [
        ...[5.19, 9.05, 12.60, 16.53].flatMap(housePilaster),
        ...houseWindowRelief(7.26), ...houseWindowRelief(14.40),
        relief('pilastra de piedra salmón', 17.06, 0.04, 5.99, 0.36, 0.16, stone),
        ...tileStrip(17.53),
      ],
    }],
    fabrica: { fecha: '2026-12-07', tipologia: 'frente observado, volumen estimado', fotoCalle: true },
    hypothesis: {
      id: 'H20-38', status: 'foto de calle y forma estimada', measured: false, generic: false,
      unchanged: 'Huella y patio de inventario, con las juntas compartidas conservadas.',
      decision: { by: 'Alejandro Puebla', date: '2026-11-10', text: 'Con foto se modelan los rasgos reconocibles y se declara lo estimado.' },
      observed: 'P06: portón blanco panelado con franja superior acristalada multipaño, tablero claro y remate rojizo. P06/P07: casa camello con moldura de arco, tímpano opaco sobre el acceso, dos ventanas enrejadas con tablero, cruz y dintel, pilastras, cornisa escalonada y coronamientos. P07: paño salmón con ventana enrejada, portal rectangular con moldura pétrea, cornisa oscura y franja azul/blanca de talavera junto al encuentro con la casa. En aérea se ve cubierta clara y patio.',
      estimated: 'Altura de modelo 6.9 m y rango visual histórico 6.2–7.5 m, sin levantamiento. Cortes de paños a 4.87 y 16.81 m sobre arista de inventario. Dimensiones, profundidad de vanos, juntas del portón, repertorio de molduras, modulación de barrotes, patrón abstracto de talavera y continuidad del zócalo con vehículos delante.',
      hypothesis: 'Un solo volumen de cubierta sobre la planta registrada, con patio abierto. La sombra de aérea sugiere un cuerpo elevado cuya forma, posición precisa y función no tienen evidencia suficiente.',
    },
    note: '38/C2-07: tres paños oeste–este de Obregón (P06/P07), 6.9 m nominales y patio conservado.',
  }],
};
