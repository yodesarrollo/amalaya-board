// C20, unidad 37. Las posiciones a lo largo de la arista 0 son estimaciones.
const trim = '#ebe8df';
const body = '#cecdc6';
const opening = x => ({
  x, w: 2.05, h: 2.66, b: 0.55, rect: true, frameColor: trim,
  frameWidth: 0.22, fillColor: '#343a3c', frontBars: true,
});
const pediment = x => ({ x, b: 3.57, h: 0.80, w: 2.77, d: 0.23, color: trim });
const pilaster = x => [
  { x, b: 0, h: 5.52, w: 0.56, d: 0.17, color: trim, label: 'pilastra' },
  { x, b: 0.05, h: 0.70, w: 0.69, d: 0.24, color: trim, label: 'basa de pilastra' },
  { x, b: 5.22, h: 0.35, w: 0.70, d: 0.23, color: trim, label: 'capitel de pilastra' },
];

export const C20_37 = {
  block: 'C20',
  evidence: 'C2-06',
  buildings: [{
    id: 'C2-06',
    height: 7.8,
    color: body,
    roofColor: '#899486',
    surfaceMaterial: { metalness: 0, roughness: 0.95 },
    liteLod: true,
    keepDetails: true,
    keepGrilles: true,
    sources: [
      'recorrido/133OIriRrcYkbV0Y2VCPng.jpg',
      'recorrido/rgjklAAPPcOxEB4RX95K1w.jpg',
      'calco/referencia.webp',
      'evidence/C2-06/20261006-01-cierre.json',
    ],
    facades: [{
      edge: 0, plain: true, liteExact: true, reverseBands: true, reverseFins: true,
      bays: [opening(5.4), opening(14.15)],
      bands: [
        { y: 0.26, h: 0.52, d: 0.07, color: '#b7b5ab', label: 'zócalo' },
        { y: 5.57, h: 0.23, d: 0.13, color: trim, label: 'entablamento' },
        { y: 6.47, h: 0.22, d: 0.27, color: trim, label: 'cornisa' },
        { y: 6.76, h: 0.18, d: 0.36, color: trim, label: 'cornisa' },
        { x: 5.22, w: 9.72, y: 7.69, h: 0.15, d: 0.18, color: trim, label: 'remate de pretil' },
        { x: 14.96, w: 9.73, y: 7.38, h: 0.15, d: 0.18, color: trim, label: 'remate de pretil' },
      ],
      fins: [...pilaster(0.56), ...pilaster(10.16), ...pilaster(19.46)],
      pediments: [pediment(5.4), pediment(14.15)],
    }],
    fabrica: { fecha: '2026-12-07', tipologia: 'frente observado, volumen estimado', fotoCalle: true },
    hypothesis: {
      id: 'H20-37', status: 'foto de calle y forma estimada', measured: false, generic: false,
      unchanged: 'Huella y patio de inventario, con las juntas compartidas conservadas.',
      decision: { by: 'Alejandro Puebla', date: '2026-11-10', text: 'Con foto se modelan los rasgos reconocibles y se declara lo estimado.' },
      observed: 'P05 y P06: frente clásico de un nivel, dos ventanas con frontón y reja, pilastras, entablamento claro y junta; en aérea, cubierta gris verdosa y dos formas o manchas oscuras registradas.',
      estimated: 'Pretil nominal 7.8 m por lectura angular, ritmo y dimensiones de vanos y molduras. Geometría y escala visual de los frontones triangulares. Se mantienen huella y patio registrados.',
      hypothesis: 'Las caras interiores permanecen neutras. Función de los volúmenes oscuros sin verificar (posibles depósitos). Se documentan sin fijar coordenadas de colocación.',
    },
    note: '37/C2-06: frente clásico de Obregón (P05/P06), altura visual de 7.8 m y patio conservado.',
  }],
};
