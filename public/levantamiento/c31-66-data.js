const trim = '#dccabd';
const window = (x, w, options = {}) => ({x, w, h:2.7,b:0.28,rect:true,noBars:true,
  fillColor:'#4e615f',frameColor:trim,...options});
const fascia = [{y:0.26,h:0.40,d:0.19,color:'#ba8e85'}, {y:3.60,h:0.24,d:0.38,color:trim},
  {y:6.08,h:0.12,d:0.17,color:'#e3d9cb'}];

// Propuesta privada M8-40 R1. Coordenadas locales sobre la planta vigente de C31.
// Se conserva la alineación vial de octubre y se recorta la franja de aparcamiento.
export const C31_66 = {
  block: 'C31',
  evidence: 'M8-40-R2/66-aparcamiento-abierto',
  buildings: [{
    id: 'A2-01',
    height: 6.2,
    uncertainty: 3,
    points: [
      [-33.32, -156.10],
      [-34.77, -179.634],
      [-98.70340296997337, -174.80758399291437],
      [-94.87, -146.98],
      [-59.1, -149.90],
    ],
    holes: [[[-35.812, -166.892], [-34.509, -157.271], [-58.755, -152.59], [-59.277, -163.252]]],
    color: '#cecabd',
    roofColor: '#e3dfd3',
    keepDetails: false,
    facades: [
      {edge:1,plain:true,reverseBands:true,
        bays:[window(10.5,6.0,{b:0.12,fillColor:'#858b8a',storefront:{kind:'shutter',depth:0.25}}),
          window(21.6,6.2),window(30.4,6.0),window(41.5,3.8,{rect:false,archFrameColor:trim}),
          window(51.8,3.9,{rect:false,archFrameColor:trim}),window(59.1,3.45,{rect:false,archFrameColor:trim})],
        bands:[...fascia,{x:24,w:19.0,y:3.45,h:0.18,d:0.86,color:'#bdad9c'},
          {x:24,w:8.0,y:3.73,h:0.15,d:0.23,color:'#958175'}]},
      {edge:2,plain:true,reverseBands:true,
        bays:[window(4.4,3.1,{b:0.13,h:2.85}),window(12.0,3.2,{rect:false,archFrameColor:trim}),
          window(20.2,3.5,{rect:false,archFrameColor:trim})],bands:fascia},
    ],
    liteLod: true,
    surfaceMaterial: {metalness: 0, roughness: 0.95},
    sources: [
      'levantamiento/evidence/A2-01/20261006-01-cierre.json',
      'levantamiento/ajuste-visual/C31-modelo.jpg',
      'levantamiento/calco/referencia.webp',
      'Street View GBKIYBMIdleoZRu6yu-VVQ (Plutarco, mayo 2024)',
      'Street View wxpNotf_zSZDqy97O4eyQg (Plutarco/Yáñez, mayo 2024)',
    ],
    hypothesis: {
      observed: 'Cubierta clara, patio y franja abierta en Esri. Plutarco y Yáñez muestran cortina, escaparates, accesos arqueados y zócalo rosado.',
      estimated: 'Contorno y forma/posición de vanos interpretados. Cotas de marquesina, arcos y zócalo estimadas; altura 6.2 m heredada.',
      unchanged: 'Alineación vial del ajuste visual, patio de inventario y volumen principal.',
      measured: false,
      generic: false,
      decision: 'Probar en privado el retiro de masa sobre el estacionamiento. Requiere dictamen e integración.',
    },
    note: 'Recorte interior visual propuesto para liberar la franja abierta; altura heredada sin medición.',
  }],
};
