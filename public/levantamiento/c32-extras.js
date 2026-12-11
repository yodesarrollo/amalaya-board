function edgeFrame(points, edge) {
  const a = points[edge];
  const b = points[(edge + 1) % points.length];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  return {
    rotationY: Math.atan2(-u[1], u[0]),
    at: (t, d, y) => [a[0] + t * u[0] + d * u[1], y, a[1] + t * u[1] - d * u[0]],
  };
}

const glyphs = {
  A: [14,17,17,31,17,17,17], C: [14,17,16,16,16,17,14], D: [30,17,17,17,17,17,30],
  E: [31,16,16,30,16,16,31], I: [31,4,4,4,4,4,31], L: [16,16,16,16,16,16,31],
  N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16],
  R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4],
  Y: [17,17,10,4,4,4,4], ' ': [0,0,0,0,0,0,0],
};

function flatMesh(Box, coordinates) {
  const template = new Box(1, 1, 1);
  const geometry = template.toNonIndexed();
  template.dispose();
  const Position = geometry.attributes.position.constructor;
  geometry.clearGroups();
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  geometry.setAttribute('position', new Position(new Float32Array(coordinates), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function addC32Extras(owner, id, plan, { Box, mesh, block, rod }) {
  if (id === 'A1-02') {
    const edge = edgeFrame(plan.points, 1);
    // 11 peldaños de modelado dentro del pórtico. Dimensiones visuales.
    for (let step = 0; step < 11; step++) {
      const h = (step + 1) * .17;
      const [x, y, z] = edge.at(3.82, -.32 - step * .29, .05 + h / 2);
      const stair = block(owner, x, y, z, 5.36, h, .30, '#b3af9e', 'C32 · peldaño de pórtico');
      stair.rotation.y = edge.rotationY;
      stair.geometry.clearGroups();
      stair.userData.lite = 'skip';
    }
  }
  if (id === 'A1-03') {
    const { at } = edgeFrame(plan.points, 3);
    const profile = (t) => .09 + .28 * Math.min(1, (t - .95) / 4.85);
    const high = 6.90;
    for (const [a, b] of [[.95, 5.8], [5.8, high]]) {
      const points = [
        at(a, .09, .05), at(a, 1.33, .05), at(b, 1.33, .05), at(b, .09, .05),
        at(a, .09, profile(a)), at(a, 1.33, profile(a)), at(b, 1.33, profile(b)), at(b, .09, profile(b)),
      ];
      const faces = [0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
      const geometry = flatMesh(Box, faces.flatMap(i => points[i]));
      const ramp = mesh(geometry, '#b0aa9c', owner, 'C32 · losa de rampa estimada');
      ramp.userData.liteStructural = true;
    }
    const color = '#315f88';
    const rail = (a, b, liteMode) => {
      const item = rod(owner, a, b, .066, color, 'C32 · barandal azul');
      // Single material on every face. The lightweight exporter resolves
      // grouped boxes by material index when indices are present.
      item.geometry.clearGroups();
      if (liteMode === 'skip') item.userData.lite = 'skip';
      else item.userData.liteStructural = true;
    };
    for (const y of [.49, .90]) {
      const mode = y === .49 ? 'skip' : undefined;
      rail(at(.95, 1.32, profile(.95) + y), at(5.8, 1.32, profile(5.8) + y), mode);
      rail(at(5.8, 1.32, profile(5.8) + y), at(high, 1.32, profile(high) + y), mode);
      rail(at(high, 1.32, profile(high) + y), at(high, .48, profile(high) + y), mode);
    }
    for (const t of [.95, 2.12, 3.37, 4.62, 5.8, high]) {
      const mode = t === .95 || t === high ? undefined : 'skip';
      rail(at(t, 1.32, profile(t)), at(t, 1.32, profile(t) + .90), mode);
    }
    rail(at(high, .48, profile(high)), at(high, .48, profile(high) + .90));
    // Rótulo observado. Letras trazadas en una malla plana por su lectura móvil.
    const lettering = [];
    const letterWidth = .062, letterHeight = .086;
    for (const [text, start, top] of [
      ['CENTRO DE TRANSPARENCIA', 9.84, 9.04], ['Y CONTROL INTERNO', 8.60, 8.36],
    ]) {
      for (const [letter, char] of [...text].entries()) {
        for (const [row, bits] of glyphs[char].entries()) {
          for (let col = 0; col < 5; col++) {
            if (!(bits & (1 << (4 - col)))) continue;
            const t = start - (letter * 6 + col) * letterWidth;
            const y = top - row * letterHeight;
            const points = [at(t, .027, y), at(t - letterWidth, .027, y),
              at(t - letterWidth, .027, y - letterHeight), at(t, .027, y - letterHeight)];
            lettering.push(...[0, 1, 2, 0, 2, 3].flatMap(index => points[index]));
          }
        }
      }
    }
    const sign = mesh(flatMesh(Box, lettering), '#f2e5cf', owner, 'C32 · rótulo de Transparencia');
    sign.userData.lite = 'skip';
  }
}
