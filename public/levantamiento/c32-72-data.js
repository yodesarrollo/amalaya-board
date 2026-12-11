const fuentes = [
  'cuadras/C32-inventario.jpg', 'ajuste-visual/C32.jpg', 'evidence/A1-02/20261006-01-cierre.json',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=qTXwsE33pxjGL7-w6KO09A',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=4o3HLoojYSAxAY3i8xVxPA',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=xL6NVqlU2v7qi4RHCo4iyA',
];
const zocalo = { y: .24, h: .46, d: .08, color: '#c5bfae' };
const dintel = { y: 3.18, h: .47, d: .40, color: '#d9d6c9' };
const marco = '#b6b09f';
const vidrio = '#526063';
const planoEnrejado = (x, w) => ({
  x, w, h: 2.58, b: .46, rect: true, open: false, frontBars: true, fullBars: true,
  recess: .28, fillColor: vidrio, frameColor: marco, frameWidth: .13,
});
const acceso = {
  x: 18.7, w: 5.6, h: 3.02, b: .04, rect: true, open: false, frontBars: true,
  fullBars: true, door: true, recess: .74, fillColor: '#697571', frameColor: marco, frameWidth: .14,
};
const centroAzotea = [
  { x: -129.04, z: -127.42, w: 2.05, d: 1.40, h: .48 },
  { x: -105.97, z: -131.19, w: .95, d: .62, h: .31 },
  { x: -135.95, z: -112.85, w: 1.1, d: .64, h: .33 },
  { x: -126.96, z: -113.37, w: 1.70, d: 1.05, h: .44 },
  { x: -122.4, z: -115.32, w: 1.10, d: 1.16, h: .34 },
  { x: -108.84, z: -118.05, w: .82, d: .69, h: .30 },
  { x: -123.83, z: -99.46, w: 1.68, d: 1.20, h: .40 },
  { x: -106.36, z: -102.32, w: .84, d: .60, h: .30 },
].map(volume => ({ ...volume, color: '#9f9883' }));
const vanoAlto = (x, w, b = 3.72, h = 2.10) => ({
  ...planoEnrejado(x, w), b, h, recess: .56,
});
const ala = (edge, centros, ciego = -1) => ({
  edge, plain: true, color: '#b78f79',
  bands: [
    { y: .31, h: .45, d: .10, color: '#d5c5ad' },
    { y: 2.94, h: .21, d: .23, color: '#d5c5ad' },
    { y: 5.86, h: .18, d: .22, color: '#d5c5ad' },
    { y: 6.07, h: .20, d: .30, color: '#d5c5ad' },
  ],
  bays: centros.flatMap((x, i) => [
    { x, w: 1.05, h: 1.92, b: .49, rect: true, noBars: true, blind: i === ciego,
      frameColor: '#d5c5ad', fillColor: i === ciego ? '#b8ab95' : '#60656a', frameWidth: .18, lintel: true },
    { x, w: 1.05, h: 1.64, b: 3.54, rect: true, noBars: true,
      frameColor: '#d5c5ad', fillColor: '#60656a', frameWidth: .18, lintel: true },
  ]),
});

// Aristas de la huella de inventario: 1 Yáñez, 2 Aquiles Serdán.
// Los elementos y el ritmo visibles provienen de las tomas de diciembre de 2023.
// Proporciones, número completo de segmentos, cotas y colores son aproximados.
export const C32_72 = {
  block: 'C32',
  evidence: 'C32/M8-41-R2',
  buildings: [{
    id: 'A1-02', height: 6.2, uncertainty: 3, color: '#e6dfca', roofColor: '#e5dfcd',
    liteLod: true, keepDetails: false, keepGrilles: false, surfaceMaterial: { metalness: 0, roughness: .94 },
    sources: fuentes,
    facades: [
      { edge: 0, plain: true, bays: [
        ...[5.3, 16, 27, 37].map(x => ({ x, w: 1.55, h: .40, b: 4.91, rect: true, noBars: true, fillColor: '#545d5c' })),
        { x: 24.7, w: 2.65, h: 2.46, b: .05, rect: true, noBars: true, fillColor: '#535b57' },
      ] },
      { edge: 1, plain: true, reverseBands: true, bands: [
        zocalo, { ...dintel, x: 33, w: 38 }, { x: 50.9, w: .36, y: 5.5, h: 3.24, d: .30, color: '#e4ddcf' },
      ], bays: [
        { x: 3.82, w: 6.24, h: 5.60, b: .04, rect: true, noBars: true, fillColor: '#6e6b56', liteDepth: 3.68,
          storefront: { kind: 'glass', depth: 3.75, walkIn: false, glassHeight: 2.61, panels: 2 } },
        vanoAlto(8.9, 2.95, 3.32, 2.4),
        planoEnrejado(23, 5.4), planoEnrejado(31.45, 7.6), planoEnrejado(42, 11.2),
        planoEnrejado(50.02, 4.28),
        { x: 13.8, w: 1.05, h: 2.25, b: .06, rect: true, open: false, noBars: true, fillColor: '#5a6462', frameColor: marco, frameWidth: .10 },
        vanoAlto(48.65, 3.05),
      ] },
      { edge: 2, plain: true, bands: [zocalo, dintel], bays: [
        planoEnrejado(4.8, 8.5), planoEnrejado(11.95, 4.6), acceso,
        planoEnrejado(26.35, 8.4), planoEnrejado(34.9, 7.2), planoEnrejado(40.9, 3.6),
        vanoAlto(2.65, 3.3),
      ] },
      ala(4, [2.06, 5.32], 0),
      ala(5, [1.08, 2.95, 4.95, 6.88]),
    ],
    roofDetails: centroAzotea,
    fabrica: { fecha: '2026-12-07', tipologia: 'paños enrejados en Serdán y Yáñez', fotoCalle: true },
    hypothesis: {
      observed: 'Cubierta clara, entrante y cuerpo menor al suroeste, patio norte abierto. Serdán: paños inferiores enrejados y acristalados, machones, zócalo, marquesina y acceso retraído. Yáñez: rejas, puerta angosta, hueco alto de esquina y pórtico de escalinata retranqueada. Cara norte: vanos altos horizontales. Ala suroeste: dos ejes de Serdán y cuatro de Pino, molduras y paños rosas.',
      estimated: 'Altura histórica 6.2 m, dimensiones y ubicación de vanos y accesos, colores y profundidad de la banda horizontal, cantidad total de segmentos parcialmente ocultos. Elevación y dimensión de cuerpos de cubierta estimadas. Función de los cuerpos de cubierta desconocida.',
      unchanged: 'Huella histórica y patio norte. Sin ingreso público representado.',
      measured: false, generic: false,
      decision: { by: 'Rey (Claude), coordinación M8', date: '2026-12-07', text: 'Modelar rasgos visibles, declarar dimensiones estimadas y comprobar supervivencia en ligero.' },
    },
    note: '72/A1-02 · Serdán y Yáñez respaldados por foto dic. 2023 en tramos visibles. Altura y dimensiones estimadas. Equipos de cubierta de función desconocida.',
  }],
};
