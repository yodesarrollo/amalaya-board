// 52 / C3-10. Distancias x desde el vértice noroeste por la arista 0 del inventario.
// El constructor hereda points y holes del dueño ajustado; la cubierta rodea el patio.
export const C29_52 = {
  block: 'C29',
  evidence: 'C3-10/20261006-01-cierre.json',
  buildings: [{
    id: 'C3-10',
    height: 4.8,
    uncertainty: 1.2,
    color: '#ddd9ca',
    roofColor: '#d0d3c6',
    parapet: true,
    parapetColor: '#c7ccca',
    liteLod: true,
    keepPlanColliders: true,
    keepDetails: true,
    keepGrilles: true,
    surfaceMaterial: {metalness: 0, roughness: 0.94},
    facades: [
      {edge: 0, plain: true, bays: [
        {x: 3.71, w: 1.18, h: 1.48, b: 0.89, rect: true, frontBars: true,
          frameColor: '#b9c0c1', fillColor: '#624637'},
        {x: 7.72, w: 0.98, h: 2.28, b: 0.07, rect: true, noBars: true,
          frameColor: '#c2b499', fillColor: '#513d32'}
      ]},
      // bays explícito evita generar un portón tipológico en el lateral sin foto atribuible.
      {edge: 3, tipo: 'muro', ciega: true, plain: true, bays: []}
    ],
    sources: [
      'recorrido/c_zMMTJvaks8XyIRT6mJCQ.jpg', 'recorrido/ywXPe_aoOm7HUa9l5NTdfg.jpg',
      'calco/referencia.webp', 'ajuste-visual/C29.jpg',
      'cuadras/C29-inventario.jpg', 'evidence/C3-10/20261006-01-cierre.json'
    ],
    fabrica: {fecha: '2026-12-09', tipologia: 'casa', fotoCalle: true},
    hypothesis: {
      id: 'M8-35-C3-10', status: 'fachada norte cotejada con R-001/P13 y P14',
      measured: false, photoreal: false, generic: false,
      observed: 'Tras la camioneta se distinguen una ventana rectangular enrejada en un paño claro y una puerta oscura en el paño crema. La aérea aporta el tono de la parte expuesta de la cubierta y el inventario registra el patio.',
      estimated: 'Se adopta la cota visual de 4.8 m de la R2 en lugar de los 6.2 m provisionales del inventario. Los paños claro y crema se simplifican con un color de muro y la coronación irregular con un pretil continuo. El espesor del pretil, las medidas y posiciones de los vanos y el número de barrotes son aproximaciones. El lateral oeste se representa liso. La vegetación oculta parte de la azotea; no se pudo identificar equipo.',
      unchanged: 'El sólido toma del inventario los cuatro vértices del contorno y los cuatro del patio. La incertidumbre publicada para el trazo de la planta es de ±3 m.',
      decision: {
        by: 'Alfil M8-35, según el criterio de Dirección del 10 de noviembre de 2026',
        date: '2026-12-09',
        text: 'Conservar los dos vanos atribuibles de la R2 y representar la reja delante del panel ligero. Mantener el patio abierto y las caras sin referencia como estimadas.'
      }
    },
    note: '52/C3-10 · Ventana enrejada y puerta observadas sobre el frente norte. Altura de 4.8 m y remate estimados. Patio abierto.'
  }]
};
