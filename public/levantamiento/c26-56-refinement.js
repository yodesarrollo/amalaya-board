// 56/A3-02, esquina visible desde R-000/P05 y P06.
// Los perfiles normalizados son interpretaciones de foto sobre una huella y una
// altura estimadas. Conservan la cubierta, las caras ocultas y el suelo existentes.
const id = 'A3-02';
const points = [[157.825, -169.753], [193.803, -173.913], [196.932, -155.451], [164.082, -148.69]];
const height = 6.2;
const front = {
  from: points[0], to: points[3], normalSide: 1,
  color: '#bdb19e',
  openings: [
    { type: 'Vano de aparador frente', left: .055, right: .299, bottom: .24, top: 2.10 },
    { type: 'Vano de cortina', left: .384, right: .744, bottom: .05, top: 2.15 }
  ]
};
const flank = {
  from: points[3], to: points[2], normalSide: 1,
  color: '#d7d3c9',
  openings: [
    { type: 'Vano de aparador retorno', left: .087, right: .372, bottom: .28, top: 2.03 }
  ]
};

function faceFrame(face) {
  const dx = face.to[0] - face.from[0];
  const dz = face.to[1] - face.from[1];
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  return { ...face, length, ux, uz, nx: -uz * face.normalSide, nz: ux * face.normalSide };
}

export function applyC26Facade(world) {
  const owner = world.getObjectByName('Planta física · ' + id);
  if (!owner?.isMesh || owner.geometry.type !== 'ExtrudeGeometry' || owner.geometry.index) {
    throw Error('C26 · falta el propietario de la planta física de 56');
  }
  if (owner.userData.c26Facade) return;
  const geometry = owner.geometry;
  if (Math.abs(owner.position.y - .05) > .0001 || owner.position.x || owner.position.z ||
      owner.rotation.x || owner.rotation.y || owner.rotation.z || geometry.parameters.options.depth !== height) {
    throw Error('C26 · el ancla o la altura base cambiaron; cotejar antes de insertar el frente');
  }
  const walls = [front, flank].map(faceFrame);
  const vertex = geometry.attributes.position;
  const oldGroups = geometry.groups.slice();
  const oldMaterials = Array.isArray(owner.material) ? owner.material : [owner.material, owner.material];
  const kept = [];
  const groups = [];
  const removed = walls.map(() => 0);
  for (const { start, count, materialIndex } of oldGroups) {
    const nextStart = kept.length;
    for (let i = start; i < start + count; i += 3) {
      const indices = [i, i + 1, i + 2];
      const side = walls.findIndex(wall => materialIndex === 1 && indices.every(index => {
        const x = vertex.getX(index) - wall.from[0];
        const z = vertex.getZ(index) - wall.from[1];
        const across = x * wall.ux + z * wall.uz;
        return Math.abs(x * wall.nx + z * wall.nz) < .001 && across > -.001 && across < wall.length + .001;
      }));
      if (side >= 0) removed[side]++;
      else kept.push(...indices);
    }
    groups.push([nextStart, kept.length - nextStart, materialIndex]);
  }
  if (removed.some(count => count !== 2)) throw Error('C26 · caras base esperadas ausentes');
  for (const [name, data] of Object.entries(geometry.attributes)) {
    const values = new data.array.constructor(kept.length * data.itemSize);
    kept.forEach((index, i) => {
      const start = index * data.itemSize;
      values.set(data.array.subarray(start, start + data.itemSize), i * data.itemSize);
    });
    geometry.setAttribute(name, new data.constructor(values, data.itemSize, data.normalized));
  }
  geometry.clearGroups();
  for (const group of groups) geometry.addGroup(...group);
  owner.material = oldMaterials;

  const Mesh = owner.constructor;
  const BufferGeometry = Object.getPrototypeOf(geometry.constructor.prototype).constructor;
  const Position = vertex.constructor;
  const materials = new Map();
  function material(color) {
    if (!materials.has(color)) {
      const item = oldMaterials[0].clone();
      for (const key of Object.keys(item)) if (item[key]?.isTexture) item[key] = null;
      item.color.set(color);
      item.side = 2;
      item.roughness = .87;
      item.metalness = 0;
      materials.set(color, item);
    }
    return materials.get(color);
  }

  function piece(wall, name, left, right, bottom, top, near, far, color) {
    const corners = [
      [left, bottom, near], [right, bottom, near], [right, top, near], [left, top, near],
      [left, bottom, far], [right, bottom, far], [right, top, far], [left, top, far]
    ];
    // Put the street-facing quad first to keep its surface independently testable.
    const indices = [0,1,2,0,2,3, 5,4,7,5,7,6, 4,0,3,4,3,7, 1,5,6,1,6,2, 3,2,6,3,6,7, 4,5,1,4,1,0];
    const positions = indices.flatMap(index => {
      const [u, y, d] = corners[index];
      return [wall.from[0] + wall.ux * wall.length * u + wall.nx * d, y,
        wall.from[1] + wall.uz * wall.length * u + wall.nz * d];
    });
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Position(positions, 3));
    shape.computeVertexNormals();
    const mesh = new Mesh(shape, material(color));
    mesh.name = 'C26 · ' + name;
    mesh.userData = { liteStructural: true, facadeFeature: name, buildingId: id, dimensions: 'estimated' };
    mesh.castShadow = mesh.receiveShadow = true;
    owner.add(mesh);
  }

  function shell(wall) {
    const xs = [0, ...wall.openings.flatMap(item => [item.left, item.right]), 1];
    const ys = [...new Set([0, height, ...wall.openings.flatMap(item => [item.bottom, item.top])])].sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) {
      for (let j = 1; j < ys.length; j++) {
        const [l, r, b, t] = [xs[i - 1], xs[i], ys[j - 1], ys[j]];
        const u = (l + r) / 2;
        const y = (b + t) / 2;
        if (wall.openings.some(item => u > item.left && u < item.right && y > item.bottom && y < item.top)) continue;
        piece(wall, 'Paño de fachada', l, r, b, t, -.20, -.32, wall.color);
      }
    }
  }

  function storefront(wall, opening, segments) {
    const { type, left, right, bottom, top } = opening;
    const trim = .10 / wall.length;
    piece(wall, type, left, right, bottom, top, -.44, -.50, '#494942');
    for (const x of [left, right - trim]) {
      piece(wall, 'Jambas y perfiles de vano', x, x + trim, bottom, top, -.092, -.45, '#665d53');
    }
    piece(wall, 'Dintel de vano', left, right, top - .08, top + .08, -.08, -.45, '#766a5a');
    if (type === 'Vano de cortina') {
      piece(wall, 'Cortina metálica', left + trim, right - trim, bottom + .08, top - .10, -.30, -.34, '#8a8981');
      for (let y = bottom + .16; y < top - .16; y += .135) {
        piece(wall, 'Lamas de cortina', left + trim, right - trim, y, y + .058, -.265, -.305, '#686b63');
      }
      return;
    }
    piece(wall, 'Vidrio de escaparate', left + trim, right - trim, bottom, top - .08, -.31, -.35, '#4f5750');
    for (let i = 1; i < segments; i++) {
      const x = left + (right - left) * i / segments;
      piece(wall, 'Perfilería y trama visible', x - trim / 2, x + trim / 2, bottom, top - .08, -.135, -.33, '#aaa395');
    }
    for (const y of [.79, 1.39]) {
      piece(wall, 'Perfilería y trama visible', left, right, y, y + .082, -.135, -.33, '#8b8577');
    }
  }
  for (const wall of walls) {
    shell(wall);
    for (const opening of wall.openings) storefront(wall, opening, wall === walls[0] ? 5 : 4);
  }

  const [face, side] = walls;
  piece(face, 'Paño alto central', .290, .816, 2.18, 6.01, -.075, -.21, '#cabbab');
  piece(face, 'Pilastras y quiebres', .301, .374, .25, 2.19, -.055, -.22, '#b7a88e');
  piece(face, 'Pilastras y quiebres', .747, .817, .24, 2.19, -.045, -.22, '#b5a797');
  piece(face, 'Cornisa y coronamiento', .286, .820, 5.97, 6.16, -.035, -.23, '#d5c8b8');
  piece(face, 'Cornisa y coronamiento', .029, .286, 5.83, 6.02, -.065, -.23, '#c2b39f');
  piece(face, 'Dintel de vano', .286, .816, 2.09, 2.22, -.055, -.22, '#827666');
  for (const [wall, ranges] of [[face, [[0, .384], [.744, 1]]], [side, [[0, 1]]]]) {
    for (const [left, right] of ranges) {
      piece(wall, 'Zócalo', left, right, 0, .23, -.065, -.21, '#80796c');
    }
  }
  piece(side, 'Cornisa y coronamiento', 0, .53, 5.71, 5.90, -.07, -.22, '#e5e0d4');
  piece(side, 'Paño alto de retorno', 0, .42, 2.06, 5.73, -.09, -.22, '#e3dfd4');
  piece(face, 'Placa de rótulo histórico', .416, .711, 4.22, 4.82, -.038, -.11, '#a83931');
  const glyphs = {
    M: ['101','111','111','101','101'], A: ['010','101','111','101','101'],
    L: ['100','100','100','100','111'], C: ['111','100','100','100','111'],
    H: ['101','101','111','101','101'], I: ['111','010','010','010','111'],
    N: ['101','111','111','111','101'], O: ['111','101','101','101','111']
  };
  const label = 'MALL CHINO';
  for (let index = 0; index < label.length; index++) {
    const glyph = glyphs[label[index]];
    if (!glyph) continue;
    glyph.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel === '0') return;
      const left = .435 + (index * 4 + x) * .00655;
      const lower = 4.34 + (4 - y) * .072;
      piece(face, 'Letras del rótulo histórico', left, left + .0055, lower, lower + .061, -.012, -.041, '#eee2d4');
    }));
  }

  owner.userData.c26Facade = {
    revision: 'M8-37-R2', evidence: ['R-000/P06', 'R-000/P05', 'C26-inventario'],
    observed: 'Aparadores y perfilería visible, cortina, jambas, dintel, zócalo, quiebre y coronamiento, rótulo histórico.',
    estimated: 'Posición, sección, colores y alturas aproximadas. Altura histórica de 6.2 m sin medir.',
    hypotheses: 'Funciones de equipos de cubierta y elementos ocultos desconocidas; sin representación nueva.',
    coveredWallTriangles: removed
  };
}
