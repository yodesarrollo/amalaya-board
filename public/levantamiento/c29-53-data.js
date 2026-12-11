// 53 / C3-11. Se heredan los cinco vértices de VISUAL_FIT.planCorrections.
// Las aristas se numeran sobre esa planta efectiva, ya recortada en el borde vial.
export const C29_53 = {
  block: 'C29',
  evidence: 'C3-11/20261006-01-cierre.json',
  buildings: [{
    id: 'C3-11',
    height: 4.0,
    uncertainty: 1.5,
    color: '#c1b9a6',
    roofColor: '#938e77',
    parapet: false,
    liteLod: true,
    surfaceMaterial: {metalness: 0, roughness: 0.96},
    // Paños estimados. bays vacío conserva la tipología de muro sin añadir portones.
    facades: [
      {edge: 2, tipo: 'muro', ciega: true, plain: true, bays: []},
      {edge: 3, tipo: 'muro', ciega: true, plain: true, bays: []}
    ],
    sources: [
      'calco/referencia.webp', 'ajuste-visual/C29.jpg', 'cuadras/C29-inventario.jpg',
      'evidence/C3-11/20261006-01-cierre.json',
      'recorrido/5FAUCdPN0bi6PQuYj_IQOA.jpg', 'recorrido/c_zMMTJvaks8XyIRT6mJCQ.jpg',
      'recorrido/ywXPe_aoOm7HUa9l5NTdfg.jpg'
    ],
    fabrica: {fecha: '2026-12-09', tipologia: 'muro', fotoCalle: false},
    hypothesis: {
      id: 'M8-35-C3-11', status: 'cubierta cotejada con la aérea; fachadas estimadas',
      measured: false, photoreal: false, generic: false,
      observed: 'La aérea muestra una cubierta gris terrosa en el cuerpo posterior. Las tomas R-001/P12–P14 están obstruidas en dirección al 53. P14 documenta el frente del 52.',
      estimated: 'Se adoptan 4.0 m por tipología en lugar de los 6.2 m provisionales del inventario. Se representan paños continuos al oeste y al sur hasta disponer de una foto atribuible. Color del muro, material y altura quedan por confirmar. No hay detalle de pretil ni equipo identificable.',
      unchanged: 'El constructor conserva la planta efectiva de cinco vértices y sin huecos de ajuste-visual-data.js. Los cuatro vértices originales de sheet-plan-data.js documentan el trazo anterior al ajuste vial.',
      decision: {
        by: 'Alfil M8-35, según el criterio de Dirección del 10 de noviembre de 2026',
        date: '2026-12-09',
        text: 'Usar la cubierta visible y las caras de calle de la planta ajustada. Mantener los paños como estimados. La cámara oeste sirve para inspeccionar el modelo.'
      }
    },
    note: '53/C3-11 · Cubierta cotejada en la aérea; altura de 4.0 m, acabado y paños oeste y sur estimados. Falta una toma atribuible de esas caras.'
  }]
};
