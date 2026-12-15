// Mobiliario de la prueba en Obregón. Cada grupo incluye su propio soporte.
export function servicios(capas) {
  const T = globalThis.THREE
  const grafito = 0x293132, carbon = 0x141d1f, metal = 0x64706f
  const cobre = 0xbf884d, marfil = 0xf5e9d3, piso = 0.16
  const caja = new T.BoxGeometry()
  const tubo = new T.CylinderGeometry(1, 1, 1, 12)
  const esfera = new T.SphereGeometry(1, 12, 8)
  const base = new T.MeshStandardMaterial({ metalness: 0.19, roughness: 0.62 })
  const ambar = new T.MeshStandardMaterial({ color: 0xe5aa61, emissive: 0xff9a3d, emissiveIntensity: 1.42 })
  const vertical = new T.Vector3(0, 1, 0)
  const lotes = new Map(), transformacion = new T.Object3D()

  function pieza(grupo, forma, color, x, y, z, w, h, d, giro = 0) {
    if (!lotes.has(grupo)) lotes.set(grupo, new Map())
    const lote = lotes.get(grupo)
    const id = forma.id + (color === ambar ? 'luz' : 'base')
    if (!lote.has(id)) lote.set(id, { forma, material: color === ambar ? ambar : base, partes: [] })
    transformacion.position.set(x, y, z)
    transformacion.scale.set(w, h, d)
    if (giro.isQuaternion) transformacion.quaternion.copy(giro)
    else transformacion.rotation.set(0, giro, 0)
    transformacion.updateMatrix()
    lote.get(id).partes.push([transformacion.matrix.clone(), new T.Color(color === ambar ? 0xffffff : color)])
  }
  function barra(grupo, a, b, radio, color = grafito) {
    const u = new T.Vector3(...a), v = new T.Vector3(...b)
    const centro = u.clone().lerp(v, 0.5), largo = v.distanceTo(u)
    const giro = new T.Quaternion().setFromUnitVectors(vertical, v.sub(u).normalize())
    pieza(grupo, tubo, color, centro.x, centro.y, centro.z, radio, largo, radio, giro)
  }
  function poste(grupo, x, z, alto, radio = 0.049) {
    const cilindro = (r, h, y, c) => pieza(grupo, tubo, c, x, y, z, r, h, r)
    cilindro(radio, alto - piso, (alto + piso) / 2, grafito)
    cilindro(radio * 2.2, 0.059, piso + 0.0295, carbon)
    cilindro(radio * 1.42, 0.31, piso + 0.161, grafito)
    cilindro(radio * 1.48, 0.021, piso + 0.318, cobre)
  }
  function lienzo(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d')
  }
  function textura(ctx) {
    const map = new T.CanvasTexture(ctx.canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }

  // El arco del cable es una catenaria muestreada entre dos postes.
  const luz = capas.luces, faroles = [], focos = []
  for (const x of [-18.95, 4, 24, 44]) {
    for (const [u, z] of [[x, 2.75], [x + 2.7, -3.4]]) {
      poste(luz, u, z, 3.396, 0.054)
      for (const [y, r, h, tono] of [[3.346, 0.078, 0.098, cobre], [3.394, 0.145, 0.048, grafito],
        [3.55, 0.112, 0.27, ambar], [3.704, 0.186, 0.046, grafito], [3.745, 0.107, 0.041, cobre]]) {
        pieza(luz, tubo, tono, u, y, z, r, h, r)
      }
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        pieza(luz, caja, grafito, u + s * 0.086, 3.55, z + t * 0.086, 0.018, 0.28, 0.018)
      }
      faroles.push(u, 3.55, z)
    }
    const largo = Math.hypot(2.7, 6.15), a = 14.2
    const punto = t => [x + 2.7 * t, 3.33 + a * (Math.cosh((t - 0.5) * largo / a) - Math.cosh(0.5 * largo / a)), 2.75 - 6.15 * t]
    let previo = punto(0)
    for (let i = 1; i <= 18; i++) {
      const actual = punto(i / 18)
      barra(luz, previo, actual, 0.009, carbon)
      previo = actual
      if (i % 2 === 0) continue
      const [u, y, z] = actual
      pieza(luz, tubo, carbon, u, y - 0.036, z, 0.021, 0.074, 0.021)
      pieza(luz, esfera, ambar, u, y - 0.104, z, 0.043, 0.052, 0.043)
      focos.push(u, y - 0.104, z)
    }
  }

  // Dos grupos de puntos para que el resplandor sea sutil y no añada luces a la escena.
  const halo = lienzo(128, 128)
  const brillo = halo.createRadialGradient(64, 64, 0, 64, 64, 64)
  brillo.addColorStop(0, 'rgba(255,231,165,1)')
  brillo.addColorStop(0.34, 'rgba(255,180,78,.43)')
  brillo.addColorStop(1, 'rgba(255,123,24,0)')
  halo.fillStyle = brillo
  halo.fillRect(0, 0, 128, 128)
  const mapaHalo = textura(halo)
  for (const [datos, size] of [[faroles, 1.39], [focos, 0.58]]) {
    const puntos = new T.BufferGeometry()
    puntos.setAttribute('position', new T.Float32BufferAttribute(datos, 3))
    const material = new T.PointsMaterial({ map: mapaHalo, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, opacity: 0.41, size, sizeAttenuation: true })
    luz.add(new T.Points(puntos, material))
  }

  // Pozas de luz sobre la piedra al atardecer. Se encienden con los faroles.
  const reflejos = new T.InstancedMesh(new T.PlaneGeometry(5.8,5.8),
    new T.MeshBasicMaterial({map:mapaHalo,transparent:true,depthWrite:false,
      opacity:.5,blending:T.AdditiveBlending}), faroles.length/3)
  for(let i=0;i<faroles.length;i+=3){
    const z=faroles[i+2]
    reflejos.setMatrixAt(i/3,new T.Matrix4().makeRotationX(-Math.PI/2)
      .setPosition(faroles[i],.171,z-Math.sign(z)*.7))
  }
  reflejos.name='reflejos'
  luz.add(reflejos)

  // Cartel del ciclo cultural y placas de orientación, pintados localmente.
  function grafica(tipo) {
    const ctx = lienzo(512, tipo === 'arte' ? 880 : 576)
    const alto = ctx.canvas.height
    function tinta(color, x, y, w, h) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    function texto(t, fuente, y, color = '#fff0cc') {
      ctx.fillStyle = color
      ctx.font = fuente
      ctx.textAlign = 'center'
      ctx.fillText(t, 256, y, 462)
    }
    tinta('#163c39', 0, 0, 512, alto)
    if (tipo === 'arte') {
      tinta('#e9804e', 0, 0, 512, 574)
      ctx.beginPath()
      ctx.arc(314, 207, 126, 0, 2 * Math.PI)
      ctx.fillStyle = '#ffd47e'
      ctx.fill()
      for (const [c, ruta] of [
        ['#bc4d35', 'M0 260 L86 215 L214 337 L330 245 L400 299 L512 170 V574 H0Z'],
        ['#7f3635', 'M0 308 Q193 284 278 375 L512 263 V574 H0Z'],
        ['#163c39', 'M0 376 Q220 425 512 345 V574 H0Z']
      ]) {
        ctx.fillStyle = c
        ctx.fill(new Path2D(ruta))
      }
      ctx.strokeStyle = '#163c39'
      ctx.lineWidth = 27
      ctx.lineCap = 'round'
      ctx.stroke(new Path2D('M107 409V116 M107 263Q51 263 51 214V187 M107 220Q164 221 164 177V154'))
      texto('Amalaya', 'bold 101px Georgia, serif', 557)
      tinta('#dfac67', 67, 612, 378, 5)
      texto('ARTE', 'bold 96px sans-serif', 739)
      texto('SONORENSE', 'bold 63px sans-serif', 816)
    } else if (tipo === 'red') {
      ctx.lineWidth = 29
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#ffd687'
      for (const r of [13, 76, 139, 202]) {
        ctx.beginPath()
        ctx.arc(256, 259, r, Math.PI * 1.22, Math.PI * 1.78)
        ctx.stroke()
      }
      texto('Wi-Fi', 'bold 125px sans-serif', 402)
      texto('DIRECTORIO', 'bold 65px sans-serif', 516)
    } else {
      tinta('#ae442c', 0, 0, 512, alto)
      tinta('#fff2d6', 215, 62, 82, 281)
      tinta('#fff2d6', 115, 162, 282, 82)
      texto('AUXILIO', 'bold 98px sans-serif', 497)
    }
    return new T.MeshBasicMaterial({ map: textura(ctx), toneMapped: false })
  }

  // Los carteles cuentan con dos caras legibles, incluso mirando hacia el poniente.
  function placa(grupo, material, x, y, z, ancho, alto, rotacion, caras = 1) {
    pieza(grupo, caja, grafito, x, y, z, ancho + 0.065, alto + 0.078, 0.106, rotacion)
    pieza(grupo, caja, cobre, x, y + alto / 2 + 0.045, z, ancho + 0.077, 0.02, 0.119, rotacion)
    const plano = new T.PlaneGeometry(ancho, alto)
    for (let i = 0; i < caras; i++) {
      const giro = rotacion + Math.PI * i
      const m = new T.Mesh(plano, material)
      m.position.set(x + 0.055 * Math.sin(giro), y, z + 0.055 * Math.cos(giro))
      m.rotation.y = giro
      grupo.add(m)
    }
  }

  const arte = grafica('arte'), red = grafica('red'), ayuda = grafica('ayuda')
  for (const x of [-9.2, 7.25, 27.25]) {
    const g = capas.pantallas, z = -3.25
    poste(g, x, z, 0.86, 0.079)
    placa(g, arte, x, 1.502, z, 0.77, 1.335, -1.102, 2)
  }
  for (const x of [10.1, 30.1]) {
    const g = capas.conectividad, z = 2.95
    poste(g, x, z, 1.32)
    placa(g, red, x, 1.506, z, 0.481, 0.542, -2.025, 2)
    pieza(g, tubo, marfil, x, 1.883, z, 0.083, 0.089, 0.083)
  }
  for (const x of [6.3, 26.3]) {
    const g = capas.seguridad, z = 2.95
    poste(g, x, z, 2.905)
    placa(g, ayuda, x, 1.577, z, 0.294, 0.331, -2.19, 2)
    pieza(g, caja, metal, x, 1.234, z, 0.226, 0.279, 0.153, -2.19)
    pieza(g, esfera, 0xd96038, x - 0.063, 1.208, z - 0.045, 0.05, 0.05, 0.05)
    barra(g, [x, 2.87, z], [x, 2.87, z - 0.245], 0.03)
    pieza(g, tubo, marfil, x, 2.831, z - 0.245, 0.105, 0.089, 0.105)
    pieza(g, esfera, carbon, x, 2.792, z - 0.245, 0.088, 0.09, 0.088)
  }
  for (const x of [4.5, 24.5]) {
    const g = capas.bocinas, z = -3.2, angulo = -0.56
    poste(g, x, z, 2.823)
    pieza(g, caja, grafito, x, 2.69, z, 0.279, 0.422, 0.225, angulo)
    for (const [y, r] of [[2.625, 0.092], [2.801, 0.049]]) {
      const punto = d => [x + Math.sin(angulo) * d, y, z + Math.cos(angulo) * d]
      barra(g, punto(0.106), punto(0.124), r, metal)
      barra(g, punto(0.123), punto(0.129), r * 0.89, carbon)
    }
  }
  for (const [grupo, tipos] of lotes) {
    for (const { forma, material, partes } of tipos.values()) {
      const mesh = new T.InstancedMesh(forma, material, partes.length)
      partes.forEach(([matriz, color], i) => {
        mesh.setMatrixAt(i, matriz)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = mesh.receiveShadow = material !== ambar
      grupo.add(mesh)
    }
  }
}
