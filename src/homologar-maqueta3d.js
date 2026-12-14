// Homologación visual de maqueta crema/arena y ajuste de sombras en la vista 3D territorial.

export const COLOR_AZOTEA_MAQUETA = '#D8CEBC'

const RE_EXCLUIDO = /hileras de azotea|solar|fotovolt|árbol|arbol|copa|tronco|jardinera|teja|tejadillo|bolardo|auto|estacionado|poste|farola|luminaria|banca|calle|banqueta|guarnici[oó]n|pavimento|piso|calzada|sombras orientativas|ensayo conceptual|oclusi[oó]n|tinaco|ventila|tablero|tirante|barandal|malla|rótulo|rotulo|catedral|kiosco|mercado/i
const RE_AZOTEA_PURA = /^(Paramento · cubierta|C30 · cubierta|OB-01 · cubierta|ISC-58 · cierre superior|Remate plegado de cumbrera|Azotea|Cuadra · cubierta|Lámina acanalada)/i
const RE_CONTENEDOR_MIXTO = /^(Entorno|Paramento · muro y cubierta agrupados|Superficies agrupadas|Huella del Instituto Sonorense|Planta física|Huella OSM|PAC · |C2\d · |C3\d · |B3-02 · |Frente aproximado · |Módulo \d+|Masa continua|Paño terracota|Cuadra · equipamiento)/i

const yaHomologado = new WeakSet()
const hojasIluminadas = new WeakSet()

function corregirMaterialSombra(mat) {
  if (!mat || typeof mat !== 'object') return
  // Luz transmitida al envés de las hojas. En los paños opacos del mismo
  // lote la coordenada U es siempre cero. Se conserva el acabado de fachada.
  if (mat.map?.userData?.follajePAC && !hojasIluminadas.has(mat)) {
    const previo = mat.onBeforeCompile
    const clave = mat.customProgramCacheKey?.() || ''
    mat.onBeforeCompile = function (shader, renderer) {
      previo?.call(this, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * (.29 * step(.001, vMapUv.x));
      `)
    }
    mat.customProgramCacheKey = () => clave + '-follaje'
    hojasIluminadas.add(mat)
    mat.needsUpdate = true
  }
  // Las losas a doble cara generan auto-sombra dentro del cuadro del sol si shadowSide queda en null.
  if (mat.side === 2 && mat.shadowSide !== 1) {
    mat.shadowSide = 1
    mat.needsUpdate = true
  }
}

function clonarMaterialAzotea(mat, hex) {
  if (!mat || typeof mat.clone !== 'function') return mat
  const m = mat.clone()
  if ('map' in m) m.map = null
  if ('normalMap' in m) m.normalMap = null
  if ('roughnessMap' in m) m.roughnessMap = null
  if (m.userData) m.userData = { ...m.userData, homologadoAzotea: true }
  m.color?.set?.(hex)
  if (typeof m.roughness === 'number') m.roughness = 0.96
  if (typeof m.metalness === 'number') m.metalness = 0
  if (m.side === 2) m.shadowSide = 1
  m.needsUpdate = true
  return m
}

function puntoEnMundo(x, y, z, e) {
  if (!e) return [x, y, z]
  return [
    e[0] * x + e[4] * y + e[8] * z + e[12],
    e[1] * x + e[5] * y + e[9] * z + e[13],
    e[2] * x + e[6] * y + e[10] * z + e[14],
  ]
}

function esColorExcluido(r, g, b) {
  // Evita tocar follaje verde saturado o azul vivo; los grises fríos de azoteas (#5c6565, etc.) sí se homologan.
  const esFollaje = g > r * 1.35 && g > b * 1.35 && (g - r) > 0.05
  const esAzulVivo = b > r * 1.45 && (b - r) > 0.07
  return esFollaje || esAzulVivo
}

function leerRGB(attr, idx) {
  return [attr.getX(idx), attr.getY(idx), attr.getZ(idx)]
}

function escribirRGB(attr, idx, r, g, b) {
  attr.setXYZ(idx, r, g, b)
}

function recolectarTriangulosAzotea(geom, mat, e, soloGrandes) {
  const pos = geom.attributes?.position
  const norm = geom.attributes?.normal
  if (!pos || !norm || pos.count < 3) return []
  const idxArr = geom.index?.array
  const totalTris = idxArr ? Math.floor(idxArr.length / 3) : Math.floor(pos.count / 3)
  const colorAttr = geom.attributes?.color
  // En estos lotes el margen blanco (0,1) representa la geometría opaca.
  const hojas = mat?.map?.userData?.follajePAC && geom.attributes?.uv
  const res = []

  for (let t = 0; t < totalTris; t++) {
    const i0 = idxArr ? idxArr[t * 3] : t * 3
    const i1 = idxArr ? idxArr[t * 3 + 1] : t * 3 + 1
    const i2 = idxArr ? idxArr[t * 3 + 2] : t * 3 + 2

    if (hojas && hojas.getY(i0) === 0) continue
    const A = puntoEnMundo(pos.getX(i0), pos.getY(i0), pos.getZ(i0), e)
    const B = puntoEnMundo(pos.getX(i1), pos.getY(i1), pos.getZ(i1), e)
    const C = puntoEnMundo(pos.getX(i2), pos.getY(i2), pos.getZ(i2), e)
    const minY = Math.min(A[1], B[1], C[1])
    if (minY < 2.25) continue

    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2]
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2]
    const cx = uy * vz - uz * vy
    const cy = uz * vx - ux * vz
    const cz = ux * vy - uy * vx
    const len = Math.hypot(cx, cy, cz)
    if (len < 1e-6) continue
    // Exige cara horizontal apuntando hacia arriba (+Y) — descarta muros, faldones, toldos inclinados y sofítos.
    if (cy / len <= 0.96) continue
    if (soloGrandes && 0.5 * len < 0.8) continue

    if (colorAttr) {
      const [r, g, b] = leerRGB(colorAttr, i0)
      if (esColorExcluido(r, g, b)) continue
    } else if (mat?.color) {
      if (esColorExcluido(mat.color.r, mat.color.g, mat.color.b)) continue
    }
    res.push(t)
  }
  return res
}

function pintarGeometriaMixta(mesh, hex) {
  const matOriginal = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
  if (!matOriginal?.color) return false
  let geom = mesh.geometry
  if (!geom?.attributes?.position) return false

  const ud = mesh.userData || {}
  const soloGrandes = Boolean(ud.lote50 || ud.lote100 || ud.lote253) || /^(C2\d|C3\d|B3-02|Frente aproximado) · /i.test(mesh.name || '')
  const e = mesh.matrixWorld?.elements
  const tris = recolectarTriangulosAzotea(geom, matOriginal, e, soloGrandes)
  if (!tris.length) return false

  if (geom.index && typeof geom.toNonIndexed === 'function') {
    const noIdx = geom.toNonIndexed()
    geom.dispose?.()
    mesh.geometry = noIdx
    geom = noIdx
  }

  const pos = geom.attributes.position
  const roofColor = matOriginal.color.clone()
  roofColor.set(hex)

  let colorAttr = geom.attributes.color
  if (!colorAttr) {
    const Attr = pos.constructor
    const base = matOriginal.color
    const arr = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      arr[i * 3] = base.r
      arr[i * 3 + 1] = base.g
      arr[i * 3 + 2] = base.b
    }
    colorAttr = new Attr(arr, 3)
    geom.setAttribute('color', colorAttr)
  } else {
    // Clonar el búfer por seguridad si la geometría se compartía.
    const nextAttr = colorAttr.clone()
    geom.setAttribute('color', nextAttr)
    colorAttr = nextAttr
  }

  for (const t of tris) {
    const baseIdx = t * 3
    escribirRGB(colorAttr, baseIdx, roofColor.r, roofColor.g, roofColor.b)
    escribirRGB(colorAttr, baseIdx + 1, roofColor.r, roofColor.g, roofColor.b)
    escribirRGB(colorAttr, baseIdx + 2, roofColor.r, roofColor.g, roofColor.b)
  }
  colorAttr.needsUpdate = true

  const mat = matOriginal.vertexColors ? matOriginal : matOriginal.clone()
  if (!matOriginal.vertexColors) {
    if ('map' in mat) mat.map = null
    mat.vertexColors = true
    mat.color.set('#ffffff')
    if (typeof mat.roughness === 'number') mat.roughness = 0.96
    if (typeof mat.metalness === 'number') mat.metalness = 0
    if (mat.userData) mat.userData = { ...mat.userData, homologadoAzotea: true }
  } else if ('map' in mat && mat.map && !mat.map.userData?.follajePAC) {
    const m = mat.clone()
    m.map = null
    if (m.side === 2) m.shadowSide = 1
    m.needsUpdate = true
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map((it, i) => (i === 0 ? m : it)) : m
    return true
  }
  if (mat.side === 2) mat.shadowSide = 1
  mat.needsUpdate = true
  if (mat !== matOriginal) {
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map((it, i) => (i === 0 ? mat : it)) : mat
  }
  return true
}

export function ajustarSombrasEscena(world) {
  if (!world) return false
  let luces = 0
  const hijos = world.parent?.children || world.children
  if (Array.isArray(hijos)) {
    for (const child of hijos) {
      if (!child?.isDirectionalLight) continue
      luces++
      // Mantiene el vector de sol original (-130, 190, 100) centrado sobre Núcleo + Entorno.
      child.target?.position?.set?.(70, 0, -70)
      child.target?.updateMatrixWorld?.(true)
      child.position?.set?.(-125, 285, 80)
      if (child.shadow) {
        child.shadow.bias = -0.0008
        child.shadow.normalBias = 0.18
        const cam = child.shadow.camera
        if (cam) {
          cam.left = -720
          cam.right = 720
          cam.top = 640
          cam.bottom = -640
          cam.near = 10
          cam.far = 1600
          cam.updateProjectionMatrix?.()
        }
      }
    }
  }
  if (typeof world.traverse === 'function') {
    world.traverse((obj) => {
      if (!obj?.isMesh || !obj.material) return
      if (Array.isArray(obj.material)) obj.material.forEach(corregirMaterialSombra)
      else corregirMaterialSombra(obj.material)
    })
  }
  return luces > 0
}

export function homologarAzoteasCrema(root, hex = COLOR_AZOTEA_MAQUETA) {
  if (!root || typeof root.traverse !== 'function') return { pureRoofs: 0, extrudeCaps: 0, mixedMeshes: 0 }
  root.updateMatrixWorld?.(true)
  let pureRoofs = 0, extrudeCaps = 0, mixedMeshes = 0

  root.traverse((mesh) => {
    if (!mesh?.isMesh || !mesh.material || mesh.isInstancedMesh) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    mats.forEach(corregirMaterialSombra)

    if (yaHomologado.has(mesh)) return
    const name = mesh.name || ''
    if (RE_EXCLUIDO.test(name)) {
      yaHomologado.add(mesh)
      return
    }

    // Caso A: malla exclusiva de azotea o cubierta por nombre
    if (RE_AZOTEA_PURA.test(name)) {
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map((m) => clonarMaterialAzotea(m, hex))
        : clonarMaterialAzotea(mesh.material, hex)
      pureRoofs++
      yaHomologado.add(mesh)
      return
    }

    // Caso B: ExtrudeGeometry con arreglo [tapa superior, muros laterales]
    if (mesh.geometry?.type === 'ExtrudeGeometry' && Array.isArray(mesh.material) && mesh.material.length >= 2) {
      mesh.material = [clonarMaterialAzotea(mesh.material[0], hex), ...mesh.material.slice(1)]
      extrudeCaps++
      yaHomologado.add(mesh)
      return
    }

    // Caso C: BufferGeometry / ExtrudeGeometry mixto de muros + cubiertas
    if (RE_CONTENEDOR_MIXTO.test(name) || mesh.geometry?.type === 'ExtrudeGeometry') {
      if (pintarGeometriaMixta(mesh, hex)) mixedMeshes++
      yaHomologado.add(mesh)
    }
  })

  return { pureRoofs, extrudeCaps, mixedMeshes }
}
