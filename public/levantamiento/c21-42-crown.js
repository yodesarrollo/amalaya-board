// 42 · EB-SW · La Barra Hidalgo. P08 shows a stepped pale crest over the
// chamfered entrance, with a central cartouche and a round terminal. The model
// proportions below are visual estimates anchored to the existing door and
// roof edge. They are not survey dimensions or a reconstruction of the emblem.
export const C21_BARRA_CROWN = {
  edge: 4,
  width: 2.40,
  height: 2.40,
  widthSensitivity: 0.35,
  heightSensitivity: 0.65,
  inset: 0.34,
  depth: 0.20,
  evidence: 'R-001-P08 · mxEvNEtgLgOSxKsRFwCiHg.jpg',
};

export function addC21BarraCrown(owner, record, { Group, Shape, extrude, mesh }) {
  if (record.id !== 'EB-SW' || record.part !== 'barra') {
    throw new Error('C21: crest must attach to the La Barra Hidalgo frontage');
  }
  const c = C21_BARRA_CROWN;
  const [ax, az] = record.points[c.edge];
  const [bx, bz] = record.points[(c.edge + 1) % record.points.length];
  const door = record.facades.find(face => face.edge === c.edge).bays.find(bay => bay.door);
  const length = Math.hypot(bx - ax, bz - az);
  const ux = (bx - ax) / length;
  const uz = (bz - az) / length;
  if (door.x < c.width / 2 || length - door.x < c.width / 2) {
    throw new Error('C21: crest exceeds the chamfered entrance');
  }

  const ornament = new Group();
  ornament.name = 'EB-SW · La Barra Hidalgo · coronamiento ornamental P08';
  ornament.userData.photoEvidence = c.evidence;
  ornament.userData.heightStatus = 'estimación visual, sin cota levantada';
  ornament.position.set(ax + ux * door.x + uz * c.inset, record.height - 0.06, az + uz * door.x - ux * c.inset);
  ornament.rotation.y = Math.atan2(-uz, ux);
  owner.add(ornament);

  const outline = new Shape();
  const half = c.width / 2;
  outline.moveTo(-half, 0);
  outline.lineTo(half, 0);
  outline.lineTo(half, 1.32);
  outline.bezierCurveTo(1.01, 1.35, 1.02, 1.49, 0.89, 1.50);
  outline.bezierCurveTo(0.78, 1.50, 0.77, 1.34, 0.65, 1.46);
  outline.bezierCurveTo(0.62, 1.56, 0.88, 1.65, 0.84, 1.82);
  outline.bezierCurveTo(0.80, 2.00, 0.47, 1.91, 0.32, 2.05);
  outline.bezierCurveTo(0.23, 2.16, 0.25, c.height, 0, c.height);
  outline.bezierCurveTo(-0.25, c.height, -0.23, 2.16, -0.32, 2.05);
  outline.bezierCurveTo(-0.47, 1.91, -0.80, 2.00, -0.84, 1.82);
  outline.bezierCurveTo(-0.88, 1.65, -0.62, 1.56, -0.65, 1.46);
  outline.bezierCurveTo(-0.77, 1.34, -0.78, 1.50, -0.89, 1.50);
  outline.bezierCurveTo(-1.02, 1.49, -1.01, 1.35, -half, 1.32);
  outline.closePath();
  const body = mesh(extrude(outline, c.depth), '#ded9c8', ornament, 'Paramento · muro coronamiento de la ochava');
  body.userData.lite = 'caras';

  const cartouche = new Shape();
  cartouche.moveTo(0, 0.53);
  cartouche.bezierCurveTo(0.25, 0.71, 0.45, 0.79, 0.44, 1.16);
  cartouche.bezierCurveTo(0.44, 1.32, 0.25, 1.42, 0, 1.47);
  cartouche.bezierCurveTo(-0.25, 1.42, -0.44, 1.32, -0.44, 1.16);
  cartouche.bezierCurveTo(-0.45, 0.79, -0.25, 0.71, 0, 0.53);
  cartouche.closePath();
  const relief = mesh(extrude(cartouche, 0.045), '#a9a491', ornament, 'Paramento · muro relieve de cartela');
  relief.position.z = c.depth;
  relief.userData.lite = 'caras';

  const disc = new Shape();
  disc.absarc(0, 2.15, 0.19, 0, 2 * Math.PI, false);
  disc.closePath();
  const finial = mesh(extrude(disc, 0.035), '#aaa28c', ornament, 'Paramento · muro remate circular');
  finial.position.z = c.depth;
  finial.userData.lite = 'caras';
  return ornament;
}
