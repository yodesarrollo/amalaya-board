// 60 / A3-04 / C24 · R2. tpv4 muestra las tres ventanas altas y dos cortinas
// de Comida China. hLX5p distingue el escaparate rojo y la cortina bajo el toldo.
const muro = '#e9e4d9';
const rojo = '#c8352e';
const plano = [[92.386, -118.265], [108.55, -121.646], [114.808, -92.781], [97.601, -87.58]];
const punto = (a, b, u) => a.map((value, i) => value + (b[i] - value) * u);
const paño = (part, desde, hasta, height, color, fachada) => ({
  part, height, color, roofColor: '#d7d6c8',
  points: [punto(plano[0], plano[1], desde), punto(plano[0], plano[1], hasta),
    punto(plano[3], plano[2], hasta), punto(plano[3], plano[2], desde)],
  facades: [{edge: 0, plain: true, reverseBands: true, ...fachada}],
});
const cortina = (x, w, fillColor) => ({x, w, h: 2.68, b: .06, rect: true, noBars: true, shutter: true, fillColor});
const ventana = x => ({
  x, w: 1.11, h: 1.41, b: 4.58, rect: true, noBars: true, mullion: true,
  fillColor: '#606660', frameColor: '#b5aea0', frameWidth: .09,
});

export const C24_60 = {block: 'C24', evidence: 'C24/20261110-modelado', buildings: [{
  id: 'A3-04', height: 7.2, color: muro, roofColor: '#d7d6c8', uncertainty: 1.4,
  surfaceMaterial: {metalness: 0, roughness: .95}, liteLod: true, preserveFacadeMeshes: true,
  keepDetails: true, normalizeSections: true, facades: [],
  sources: [
    'recorrido/tpv4y1ErCEndgDHFQBOV6w.jpg', 'recorrido/hLX5pkq4RdjBOs5Vqpw-Fw.jpg',
    'recorrido/h7Ur5HsLG4Jz2V7_ePx7zQ.jpg', 'calco/referencia.webp',
    'evidence/C24/20261110-modelado/ficha.json',
  ],
  sections: [
    paño('60-poniente', 0, .145, 3.85, '#e2d4b4', {
      bays: [cortina(1.22, 1.65, '#929089')],
      bands: [{y: 3.25, h: .41, d: .19, color: '#a98152'}, {y: 3.8, h: .12, d: .27, color: '#7b6a55'}],
    }),
    paño('60-comida-china', .145, .515, 7.2, muro, {
      bays: [cortina(1.65, 2.25, '#a8a79c'), cortina(4.33, 2.80, '#98988c'),
        ventana(1.05), ventana(2.98), ventana(4.93)],
      bands: [
        {x: 3.01, y: 3.38, w: 5.27, h: .87, d: .14, color: '#a95350'},
        {x: 3.04, y: 4.04, w: 5.8, h: .18, d: .23, color: '#dfd1ae'},
        {x: .32, y: 1.48, w: .52, h: 2.96, d: .15, color: '#e4d3a6'},
        {x: .31, y: .22, w: .55, h: .44, d: .21, color: '#918575'},
        {x: 3, y: 7.1, w: 5.95, h: .15, d: .18, color: '#ccc3af'},
      ],
    }),
    paño('60-dona-mia', .515, .77, 4.65, rojo, {
      bays: [
        {x: .84, w: .97, h: 2.20, b: .32, rect: true, noBars: true, fillColor: '#51413a', frameColor: '#552f2c'},
        {x: 2.14, w: 1.21, h: 2.49, b: .05, rect: true, noBars: true, mullion: true, fillColor: '#302e2e', frameColor: '#4b322d'},
        {x: 3.45, w: .96, h: 2.20, b: .32, rect: true, noBars: true, fillColor: '#4b3734', frameColor: '#552f2c'},
      ],
      bands: [
        {y: 2.72, h: .23, d: .32, color: '#a42b28'},
        {y: 4.55, h: .12, d: .29, color: '#932b28'},
        {y: .19, h: .38, d: .17, color: '#a88775'},
      ],
    }),
    paño('60-cortina-contigua', .77, 1, 4.35, '#e6e5dc', {
      bays: [cortina(1.96, 3.12, '#ddd8cd')],
      bands: [
        {y: 2.90, h: .29, d: .76, color: '#594238'},
        {y: 3.54, h: .72, d: .08, color: '#efeee7'},
        {y: 4.25, h: .15, d: .22, color: '#c7bbab'},
      ],
    }),
  ],
  fabrica: {fecha: '2026-11-10', tipologia: 'observada en foto de calle', fotoCalle: true, secciones: 4},
  hypothesis: {
    id: 'H60-02', status: 'R2, frente y cuerpos diferenciados', measured: false, photoreal: false, generic: false,
    observed: 'Comida China tiene tres vanos altos y dos cortinas bajas bajo un rótulo. Doña Mía tiene frente rojo con escaparate y acceso acristalado. El local contiguo muestra cortina clara y toldo oscuro.',
    estimated: 'Altura máxima de 7.2 m heredada del paquete de octubre. Secciones de 3.85, 4.65 y 4.35 m ajustadas visualmente; partición de cubiertas dentro de la planta y dimensiones aproximadas.',
    hypotheses: 'Destinos y equipos de cubierta no se atribuyen a partir de manchas aéreas. El cuerpo naranja del extremo pertenece al conjunto próximo a 61.',
    decision: {by: 'Alejandro Puebla (propietario)', date: '2026-11-10', text: 'Una versión aceptable a la realidad según las fotos.'},
    unchanged: 'Contorno registrado, estacionamiento exterior y vecinos.',
  },
  note: '60/A3-04 R2: Comida China de dos niveles, tres ventanas y dos cortinas, acceso de Doña Mía y cortina bajo toldo.',
}]};
