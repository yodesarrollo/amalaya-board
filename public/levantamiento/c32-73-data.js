const piedra = '#d9c4a8';
const sombraPiedra = '#cbb798';
const rosa = '#ad806e';
const vidrio = '#52616b';
const fuentes = [
  'cuadras/C32-inventario.jpg', 'ajuste-visual/C32.jpg', 'evidence/A1-03/20261006-01-cierre.json',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=rrrRYO1Z1uCtkhRJOnbVlw',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=ydtR09gOt1ln-8jpQRRzLw',
  'https://www.google.com/maps/@?api=1&map_action=pano&pano=YTWODD3LeoYtGYZYLthtTw',
];
const bandas = [
  { y: .32, h: .60, d: .10, color: piedra },
  { y: 4.21, h: .23, d: .24, color: sombraPiedra },
  { y: 4.43, h: .21, d: .33, color: piedra },
  { y: 9.11, h: .18, d: .18, color: sombraPiedra },
  { y: 9.30, h: .16, d: .24, color: piedra },
  { y: 9.50, h: .18, d: .33, color: piedra },
];
const ventana = (x, b, ciega) => ({
  x, w: 1.68, h: b === .57 ? 2.51 : 2.21, b, rect: true, open: false,
  noBars: true, blind: ciega, fillColor: ciega ? '#b9ab93' : vidrio,
  recess: .22, frameColor: piedra, frameWidth: .33, lintel: true,
});
const frente = (edge, largo, centros, puerta, ciego) => ({
  edge, plain: true, reverseBands: true,
  bands: [...bandas, ...[0.27, largo - .27].map(x => ({ x, w: .47, y: 4.66, h: 9.2, d: .14, color: piedra }))],
  bays: centros.flatMap((x, i) => [
    puerta && i === 1 ? {
      x, w: 1.88, h: 3.09, b: .28, rect: true, open: false, door: true,
      noBars: true, fillColor: '#4b5959', recess: .27, frameColor: piedra, frameWidth: .37, lintel: true,
    } : ventana(x, .57, i === ciego),
    ventana(x, 5.11, i === ciego),
  ]),
});

// Oeste: tres ejes acristalados. Norte: dos vanos cegados en el eje oriental.
export const C32_73 = {
  block: 'C32',
  evidence: 'C32/M8-41-R2',
  buildings: [{
    id: 'A1-03', height: 9.6, uncertainty: 3, color: rosa, roofColor: '#dedccd',
    liteLod: true, keepDetails: false, surfaceMaterial: { metalness: 0, roughness: .94 },
    sources: fuentes,
    facades: [
      frente(3, 11.68, [2.27, 5.87, 9.36], true, -1),
      frente(0, 13.76, [2.85, 6.77, 10.78], false, 2),
      { edge: 1, plain: true, color: '#ddd7cb', bays: [] },
    ],
    fabrica: { fecha: '2026-12-07', tipologia: 'dos niveles con recercados y pilastras', fotoCalle: true },
    hypothesis: {
      observed: 'Centro de Transparencia y Control Interno. Frente rosa con tres ejes y dos niveles, puerta central, pilastras, cornisas, recercados, zócalo y rampa con barandal azul. Dos vanos cegados al oriente en la cara norte.',
      estimated: 'Altura de 9.6 m por proporción visual sobre ancho de huella aproximado de 11.68 m. Vanos, recercados, rampa, barandal y colores estimados. Cara oriental blanca en la vista disponible.',
      unchanged: 'Huella histórica, cubierta independiente y solar abierto al este y al sur.',
      measured: false, generic: false,
      decision: { by: 'Rey (Claude), coordinación M8', date: '2026-12-07', text: 'Modelar rasgos visibles y declarar dimensiones estimadas.' },
    },
    note: '73/A1-03 · Centro de Transparencia y Control Interno. Rasgos de Pino Suárez y Plutarco observados. Altura 9.6 m y cotas estimadas.',
  }],
};
