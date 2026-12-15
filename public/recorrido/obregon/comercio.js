// Avenida Obregón. Las tres instalaciones son independientes y desmontables.
// Coordenadas del piloto en metros. Las alturas aquí se miden desde la banqueta.
export function comercio(capas) {
  const T = globalThis.THREE
  const piso = 0.16, eje = -5.15, lados = [-1, 1]
  const barro = 0xb45032, arena = 0xffe7b8, nogal = 0x69432c, cedro = 0xbf7946
  const verde = 0x21564d, hierro = 0x333630, hueso = 0xfff1d5, cobre = 0xcb914a
  const caja = new T.BoxGeometry()
  const disco = new T.CylinderGeometry(1, 1, 1, 24)
  const tubo = new T.CylinderGeometry(1, 1, 1, 8)
  const rueda = new T.TorusGeometry(0.269, 0.022, 7, 30)
  const material = new T.MeshStandardMaterial({ roughness: 0.79, metalness: 0.035 })
  const yVertical = new T.Vector3(0, 1, 0)
  const objeto = new T.Object3D()
  const textiles = new Map()

  // Se agrupan por geometría y por capa para poder apagarlas individualmente.
  function taller(grupo) {
    const lotes = new Map()
    function pieza(forma, color, x, y, z, ancho, alto, fondo, giroX = 0, giroY = 0) {
      objeto.position.set(x, y + piso, z)
      objeto.scale.set(ancho, alto, fondo)
      if (giroX.isQuaternion) objeto.quaternion.copy(giroX)
      else objeto.rotation.set(giroX, giroY, 0)
      objeto.updateMatrix()
      if (!lotes.has(forma)) lotes.set(forma, [])
      lotes.get(forma).push([objeto.matrix.clone(), new T.Color(color)])
    }
    function viga(color, a, b, radio = 0.023) {
      const inicio = new T.Vector3(...a), final = new T.Vector3(...b)
      const mitad = inicio.clone().lerp(final, 0.5)
      const largo = inicio.distanceTo(final)
      const giro = new T.Quaternion().setFromUnitVectors(yVertical, final.sub(inicio).normalize())
      pieza(tubo, color, mitad.x, mitad.y, mitad.z, radio, largo, radio, giro)
    }
    function cerrar() {
      for (const [geometria, piezas] of lotes) {
        const mesh = new T.InstancedMesh(geometria, material, piezas.length)
        piezas.forEach(([matriz, color], i) => {
          mesh.setMatrixAt(i, matriz)
          mesh.setColorAt(i, color)
        })
        mesh.castShadow = mesh.receiveShadow = true
        grupo.add(mesh)
      }
    }
    const tabla = (...a) => pieza(caja, ...a)
    const cilindro = (c, x, y, z, r, h) => pieza(disco, c, x, y, z, r, h, r)
    return { tabla, cilindro, viga, pieza, cerrar }
  }

  // Letreros pintados sobre tablillas. La orientación de la cara se da en radianes.
  function letrero(grupo, texto, pie, fondo, x, y, z, ancho, alto, giro = 0) {
    const clave = texto + pie + fondo
    if (!textiles.has(clave)) {
      const c = document.createElement('canvas')
      c.width = 768
      c.height = 288
      const ctx = c.getContext('2d')
      ctx.fillStyle = fondo
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.strokeStyle = '#dda969'
      ctx.lineWidth = 5
      ctx.strokeRect(13, 13, 742, 262)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fff1d2'
      ctx.font = 'bold 146px Georgia, serif'
      ctx.fillText(texto, 384, 161, 665)
      ctx.fillStyle = '#ffd38d'
      ctx.font = 'bold 42px sans-serif'
      ctx.fillText(pie, 384, 235, 650)
      const map = new T.CanvasTexture(c)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      textiles.set(clave, new T.MeshStandardMaterial({ map, roughness: 0.84 }))
    }
    const rotulo = new T.Mesh(new T.PlaneGeometry(ancho, alto), textiles.get(clave))
    rotulo.position.set(x, y + piso, z)
    rotulo.rotation.y = giro
    grupo.add(rotulo)
  }

  function toldo(taller, x, z, ancho, fondo, altura, caida, franjas, color) {
    const largo = Math.hypot(fondo, caida)
    const inclinacion = Math.atan2(caida, fondo)
    const paso = ancho / franjas
    for (let i = 0; i < franjas; i++) {
      const u = x - ancho / 2 + (i + 0.5) * paso
      const tela = i % 2 ? arena : color
      taller.tabla(tela, u, altura + caida / 2, z, paso, 0.028, largo, inclinacion)
      taller.tabla(tela, u, altura - 0.079, z + fondo / 2, paso, 0.16, 0.027)
    }
    for (const lado of lados) {
      const h = lado < 0 ? altura + caida : altura
      taller.tabla(nogal, x, h - 0.06, z + lado * (fondo / 2 - 0.06), ancho, 0.09, 0.074)
    }
  }

  const cafe = taller(capas.terrazas)
  function mesa(x, z, tono) {
    cafe.cilindro(hierro, x, 0.024, z, 0.218, 0.048)
    cafe.cilindro(hierro, x, 0.386, z, 0.045, 0.7)
    cafe.cilindro(nogal, x, 0.713, z, 0.362, 0.05)
    cafe.cilindro(cedro, x, 0.749, z, 0.366, 0.025)
    // Dos tazas de barro vidriado y una maceta sobre la mesa.
    cafe.cilindro(barro, x, 0.81, z, 0.062, 0.096)
    for (let i = 0; i < 7; i++) {
      const a = 2 * Math.PI * i / 7
      cafe.viga(0x668450, [x, 0.84, z], [x + Math.cos(a) * 0.07, 0.91 + (i % 2) * 0.045, z + Math.sin(a) * 0.07], 0.019)
    }
    for (const lado of lados) {
      const u = x + lado * 0.20, w = z + lado * 0.09
      cafe.cilindro(hueso, u, 0.77, w, 0.072, 0.015)
      cafe.cilindro(tono, u, 0.815, w, 0.044, 0.078)
      cafe.cilindro(0x402413, u, 0.855, w, 0.037, 0.003)
      const s = x + lado * 0.615
      for (const a of lados) {
        for (const b of lados) {
          cafe.viga(hierro, [s + a * 0.197, 0, z + b * 0.192], [s + a * 0.151, 0.44, z + b * 0.164], 0.018)
        }
        cafe.viga(hierro, [s + lado * 0.15, 0.42, z + a * 0.164], [s + lado * 0.226, 0.865, z + a * 0.164], 0.018)
      }
      for (let i = -2; i <= 2; i++) cafe.tabla(i % 2 ? cedro : 0xc58a56, s + i * 0.08, 0.457, z, 0.074, 0.036, 0.409)
      for (let i = 0; i < 3; i++) cafe.tabla(tono, s + lado * (0.186 + i * 0.014), 0.683 + i * 0.078, z, 0.038, 0.063, 0.428)
    }
  }

  for (const [a, b, n, tono] of [[-6, -1, 2, barro], [1, 6.7, 2, barro], [22, 28, 3, 0x914e34]]) {
    const centro = (a + b) / 2, ancho = b - a, z = eje - 0.18
    toldo(cafe, centro, z, ancho, 1.90, 2.51, 0.46, 2 * Math.floor(ancho / 0.55) + 1, tono)
    for (const x of [a + 0.16, b - 0.16]) {
      for (const lado of lados) {
        const alto = lado < 0 ? 2.92 : 2.46, w = z + lado * 0.89
        cafe.tabla(nogal, x, alto / 2, w, 0.085, alto, 0.085)
        cafe.tabla(hierro, x, 0.095, w, 0.115, 0.19, 0.115)
        cafe.viga(nogal, [x, alto - 0.47, w], [x, alto - (lado < 0 ? 0.14 : -0.065), w - lado * 0.40], 0.037)
      }
      cafe.viga(nogal, [x, 2.90, z - 0.89], [x, 2.46, z + 0.89], 0.042)
    }
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * ancho / n
      mesa(u, eje - (i % 2 ? 0.29 : 0.08), i % 2 ? verde : barro)
      cafe.viga(hierro, [u, 2.68, z], [u, 2.23, z], 0.009)
      cafe.cilindro(cobre, u, 2.197, z, 0.115, 0.103)
      cafe.cilindro(0xffdd89, u, 2.124, z, 0.059, 0.053)
    }
  }
  cafe.cerrar()

  // Carrito de dos ruedas, con patas de apoyo y charolas de pan.
  const venta = taller(capas.venta)
  {
    const x = 20.2, z = eje
    venta.tabla(verde, x, 0.652, z, 1.59, 0.575, 0.85)
    venta.tabla(nogal, x, 0.373, z, 1.65, 0.096, 0.92)
    venta.tabla(cedro, x, 0.97, z, 1.79, 0.088, 1.01)
    venta.viga(hierro, [x - 0.42, 0.291, z - 0.59], [x - 0.42, 0.291, z + 0.59], 0.046)
    for (const lado of lados) {
      const w = z + lado * 0.537
      venta.viga(hierro, [x + 0.62, 0, z + lado * 0.36], [x + 0.62, 0.37, z + lado * 0.36], 0.033)
      venta.pieza(rueda, hierro, x - 0.42, 0.291, w, 1, 1, 1)
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5
        venta.viga(cobre, [x - 0.42, 0.291, w], [x - 0.42 + 0.26 * Math.cos(a), 0.291 + 0.26 * Math.sin(a), w], 0.009)
      }
      venta.viga(nogal, [x + 0.786, 0.813, z + lado * 0.34], [x + 1.24, 1.025, z + lado * 0.34], 0.036)
      for (const d of lados) {
        const alto = lado < 0 ? 2.39 : 2.19
        venta.viga(nogal, [x + d * 0.742, 1, z + lado * 0.39], [x + d * 0.742, alto, z + lado * 0.39], 0.029)
      }
    }
    toldo(venta, x, z, 1.81, 1.36, 2.16, 0.29, 11, verde)
    for (const d of lados) {
      venta.tabla(nogal, x + d * 0.36, 1.035, z, 0.662, 0.045, 0.498)
      for (let i = -1; i <= 1; i++) {
        for (const lado of lados) {
          const h = lado > 0 ? 2 : 1
          for (let j = 0; j < h; j++) venta.cilindro(d > 0 ? 0xde9d49 : 0xb56932, x + d * 0.36 + i * 0.199, 1.082 + j * 0.049, z + lado * 0.119, 0.091, 0.049)
        }
      }
    }
    letrero(capas.venta, 'Coyotas', 'DE SONORA', '#204335', x + 0.18, 0.683, z + 0.428, 1.085, 0.414)
  }
  venta.cerrar()

  const marcas = taller(capas.marcas)
  {
    const x = 18.5, z = eje - 0.05
    // Kiosco de madera con contraventana abierta y exhibidor de recuerdos.
    marcas.tabla(nogal, x, 0.074, z, 1.36, 0.148, 1.195)
    marcas.tabla(verde, x, 0.534, z, 1.322, 0.773, 1.095)
    marcas.tabla(cedro, x, 0.953, z, 1.447, 0.084, 1.246)
    marcas.tabla(0x845030, x, 1.68, z - 0.513, 1.32, 1.46, 0.075)
    for (let i = -6; i <= 6; i++) {
      marcas.tabla(i % 2 ? cedro : 0xad653e, x + i * 0.098, 0.534, z + 0.553, 0.085, 0.763, 0.032)
    }
    for (const d of lados) {
      for (const lado of lados) marcas.tabla(nogal, x + d * 0.618, 1.662, z + lado * 0.498, 0.08, 1.39, 0.08)
      marcas.tabla(verde, x + d * 0.625, 2.153, z, 0.082, 0.381, 1.085)
    }
    marcas.tabla(verde, x, 2.153, z + 0.529, 1.336, 0.381, 0.077)
    marcas.tabla(0x583b2f, x, 2.384, z, 1.472, 0.106, 1.434)
    marcas.tabla(barro, x, 2.453, z, 1.508, 0.052, 1.489)
    letrero(capas.marcas, 'Amalaya', 'COLECCIONABLES', '#204335', x, 2.153, z + 0.571, 1.311, 0.37)
    letrero(capas.marcas, 'Amalaya', 'TIERRA SONORA', '#204335', x - 0.669, 2.153, z, 1.05, 0.37, -Math.PI / 2)
    const esmalte = [barro, verde, arena, 0x487ba0, cobre]
    for (let j = 0; j < 3; j++) {
      const h = 1.011 + j * 0.293
      const w = j ? z - 0.341 : z + 0.324
      marcas.tabla(nogal, x, h, w, 1.21, 0.033, 0.252)
      for (let i = -2; i <= 2; i++) {
        const tono = esmalte[(i + j + 2) % esmalte.length], u = x + i * 0.219
        if (j === 2) {
          marcas.tabla(hueso, u, h + 0.114, w, 0.156, 0.195, 0.034)
          marcas.tabla(tono, u, h + 0.12, w + 0.018, 0.127, 0.133, 0.01)
        } else {
          marcas.cilindro(tono, u, h + 0.084, w, 0.062, 0.136)
          marcas.cilindro(arena, u, h + 0.14, w, 0.064, 0.016)
          marcas.cilindro(0x492f23, u, h + 0.153, w, 0.052, 0.005)
        }
      }
    }
  }

  // Banderola con poste propio, visible en ambos sentidos del recorrido.
  {
    const x = 6.89, z = eje - 0.02
    marcas.tabla(hierro, x, 1.343, z - 0.635, 0.076, 2.686, 0.076)
    marcas.tabla(hierro, x, 0.065, z - 0.635, 0.183, 0.13, 0.185)
    marcas.tabla(hierro, x, 2.619, z, 0.07, 0.072, 1.388)
    marcas.tabla(nogal, x, 2.245, z, 0.081, 0.47, 1.107)
    for (const d of lados) {
      marcas.viga(cobre, [x, 2.47, z + d * 0.396], [x, 2.6, z + d * 0.396], 0.016)
      letrero(capas.marcas, 'Amalaya', 'TIERRA SONORA', '#853b26', x + d * 0.043, 2.245, z, 1.08, 0.442, d * Math.PI / 2)
    }
  }
  marcas.cerrar()
}
