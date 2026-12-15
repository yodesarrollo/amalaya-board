// Arte conceptual para Obregón. Cada familia se apaga con su grupo del corte.
function lienzo(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}

// Dos serigrafías originales del desierto, con paletas de tarde y de noche.
export function desierto(noche) {
  const g = lienzo(1536, 576)
  const tinta = noche ? '#102f3b' : '#173d39'
  const jade = noche ? '#348785' : '#417e6d'
  const arcilla = noche ? '#a94235' : '#cb5632'
  const arena = '#f8dfab'
  const ocre = noche ? '#dc9143' : '#f1ac42'
  const trazo = (color, d) => {
    g.fillStyle = color
    g.fill(new Path2D(d))
  }
  const circulo = (x, y, r, color) => {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  g.fillStyle = noche ? '#215766' : '#f7cb83'
  g.fillRect(0, 0, 1536, 576)
  const sol = noche ? 1035 : 515
  g.save()
  g.translate(sol, 213)
  for (let i = 0; i < 32; i++) {
    g.rotate(Math.PI / 16)
    trazo(noche ? '#296270' : '#f9d690', 'M0 0 L-32 -350 L32 -350Z')
  }
  g.restore()
  circulo(sol, 213, 169, noche ? '#58968a' : '#efaa48')
  circulo(sol, 213, 141, noche ? '#f9deaa' : '#dc582e')
  if (noche) circulo(sol - 48, 174, 116, '#255766')
  for (const [x,y] of [[101,85],[289,128],[667,55],[841,143],[1289,95],[1471,123]]) {
    g.save()
    g.translate(x,y)
    trazo(arena,'M0 -21 L4 -4 L16 0 L4 4 L0 21 L-4 4 L-16 0 L-4 -4Z')
    g.restore()
  }
  trazo(ocre,'M0 136 L161 248 228 203 401 322 649 177 726 228 799 195 968 295 1180 171 1308 266 1536 173 V576 H0Z')
  trazo(arcilla,'M0 254 L187 158 238 159 342 278 555 368 720 263 763 268 893 182 942 182 1184 359 1350 252 1502 206 1536 241 V576 H0Z')
  trazo(noche ? '#573347' : '#8d3930','M0 383 L182 165 114 330 244 308 223 175 337 291 488 407 890 184 821 339 955 273 943 191 1179 365 1472 222 1376 369 1536 292 V576 H0Z')
  trazo(jade, 'M0 299 Q179 412 291 361 T639 371 Q818 425 957 347 T1242 337 Q1390 387 1536 290 V576 H0Z')
  trazo(noche ? '#1c5052' : '#255c50','M0 369 Q189 306 384 422 T817 422 Q1037 319 1208 398 T1536 369 V576 H0Z')
  trazo(ocre,'M420 576 Q935 475 757 429 Q612 387 863 366 Q688 391 848 427 Q1060 486 777 576Z')
  function sahuaro(x, y, s, reflejo) {
    g.save()
    g.translate(x, y)
    g.scale(reflejo ? -s : s, s)
    g.lineCap = 'round'
    for (const [ancho, d] of [[43,'M0 0V-332'],[32,'M0 -140 Q-76 -130 -76 -182 V-256 M0 -84 Q69 -85 69 -137 V-192']]) {
      g.lineWidth = ancho
      g.strokeStyle = tinta
      g.stroke(new Path2D(d))
      g.lineWidth = ancho / 6
      g.translate(-ancho * .23,0)
      g.strokeStyle = '#73a06a'
      g.stroke(new Path2D(d))
      g.translate(ancho * .23,0)
    }
    trazo(arena, 'M-7 -352 L-20 -371 -4 -366 0 -380 7 -365 19 -372 9 -352Z')
    g.restore()
  }
  sahuaro(335, 412, .44, true)
  sahuaro(1114, 443, .42, false)
  sahuaro(noche ? 514 : 1283, 489, .98, false)
  sahuaro(noche ? 1390 : 170, 472, 1.12, true)
  trazo(tinta, 'M0 401 Q215 375 526 532 L673 576 H0Z M850 576 Q1190 504 1351 426 L1536 372 V576Z')
  for (const [x,y,s] of [[56,533,.86],[296,581,1.07],[466,579,.54],[1171,574,.73],[1432,552,1.25]]) {
    g.save()
    g.translate(x,y)
    g.scale(s,s)
    g.rotate(-1.2)
    for(let i=0; i<9; i++) {
      trazo(i%2 ? jade : '#8eae73', 'M0 0 Q-33 -76 0 -145 Q26 -57 0 0')
      trazo('#275346', 'M0 0 L0 -145 Q23 -75 0 0')
      g.rotate(.3)
    }
    g.restore()
  }
  for (const [x, y, s] of [[800,73,1],[859,47,.55],[755,114,.62]]) {
    g.save()
    g.translate(x,y)
    g.scale(s,s)
    trazo(tinta,'M-48 -8 Q-24 -15 0 3 Q17 -19 47 -16 Q17 -9 1 15 Q-19 -4 -48 -8Z')
    g.restore()
  }
  // Trama de pigmento reproducible para que el mural no cambie al volver.
  let seed = 71
  const azar = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
  for (let i=0; i<42000; i++) {
    g.fillStyle = i%2 ? '#28161517' : '#fff4cb26'
    g.fillRect(azar()*1536, azar()*576, 1 + azar()*3, 1.8)
  }
  return g.canvas
}

export function lamina(imagen, noche) {
  const g = lienzo(512, 832)
  g.fillStyle = '#fbefd5'
  g.fillRect(0, 0, 512, 832)
  g.fillStyle = '#9d492e'
  g.font = 'bold 18px sans-serif'
  g.fillText('A M A L A Y A    /    G A L E R Í A', 34, 45)
  g.fillText(noche ? '02' : '01', 450, 45)
  g.drawImage(imagen, noche ? 935 : 117, 0, 514, 576, 32, 80, 448, 502)
  g.fillStyle = '#193c38'
  g.font = 'italic 65px Georgia, serif'
  g.fillText(noche ? 'Luna de cobre' : 'Sol de pitaya', 30, 666)
  g.fillRect(34,704,444,3)
  g.font = 'bold 19px sans-serif'
  g.fillText('OBREGÓN     /     HERMOSILLO', 34, 766)
  return g.canvas
}

export function medallon() {
  const g = lienzo(384, 384)
  g.translate(192,192)
  for(const [r, color] of [[191,'#453329'],[184,'#d2a361'],[175,'#725539'],[170,'#b7894c'],[140,'#584934'],[136,'#c8995b']]) {
    g.fillStyle=color
    g.beginPath()
    g.arc(0,0,r,0,Math.PI*2)
    g.fill()
  }
  for(let i=0; i<36; i++) {
    g.fillStyle = '#624b34'
    g.fillRect(-2,148,4,12)
    g.rotate(Math.PI/18)
  }
  for(const sign of [-1,1]) {
    g.save()
    g.translate(49*sign,9*sign)
    g.rotate(.12*sign)
    g.fillStyle = '#594630'
    g.fill(new Path2D('M-23 34 Q-49 -65 -29 -89 Q0 -112 29 -89 Q49 -65 23 34 Q0 25 -23 34Z M-24 42 Q0 34 24 42 L27 88 Q0 107 -27 88Z'))
    g.restore()
  }
  return g.canvas
}

// Cinta de sección elíptica y torsión variable, fundida en bronce.
function bronce(T, variante) {
  const verts=[], indices=[], colores=[]
  const pasos=100, anillo=12
  const p = t => new T.Vector3(.125*Math.sin(3*t+variante), .94*Math.cos(t), .44*Math.sin(t) + .18*Math.sin(2*t+variante))
  const eje = new T.Vector3(1,0,0)
  for(let i=0; i<pasos; i++) {
    const t=i*Math.PI*2/pasos, centro=p(t)
    const tangente=p(t+.001).sub(p(t-.001)).normalize()
    const a=tangente.clone().cross(eje).normalize().applyAxisAngle(tangente,t+variante)
    const b=tangente.clone().cross(a)
    for(let j=0; j<anillo; j++) {
      const ang=j*Math.PI*2/anillo
      const q=centro.clone().addScaledVector(a,.183*Math.cos(ang)).addScaledVector(b,.068*Math.sin(ang))
      verts.push(q.x,q.y,q.z)
      const col = new T.Color('#96582f').lerp(new T.Color('#306e62'),Math.max(0,.77*Math.sin(t*3+ang)))
      colores.push(col.r,col.g,col.b)
      const l=i*anillo+j, n=i*anillo+(j+1)%anillo
      const r=(l+anillo)%(pasos*anillo), m=(n+anillo)%(pasos*anillo)
      indices.push(l,n,r, n,m,r)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colores,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function arte(capas) {
  const T = globalThis.THREE
  const suelo = .16
  const caja = new T.BoxGeometry()
  const planos = new T.PlaneGeometry()
  const lotes = new Map()
  function pieza(grupo,x,y,z,w,h,d,color,angulo=0) {
    if(!lotes.has(grupo)) lotes.set(grupo,[])
    const m = new T.Matrix4().makeRotationY(angulo)
    m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    lotes.get(grupo).push([m, new T.Color(color)])
  }
  function obra(grupo, canvas, x,y,z,w,h,angulo, doble=false) {
    const mapa = new T.CanvasTexture(canvas)
    mapa.colorSpace = T.SRGBColorSpace
    mapa.anisotropy = 8
    const mat = new T.MeshLambertMaterial({map:mapa})
    const frente = new T.Mesh(planos,mat)
    frente.scale.set(w,h,1)
    frente.position.set(x,y,z)
    frente.rotation.y=angulo
    frente.receiveShadow = true
    grupo.add(frente)
    if(doble) {
      const dorso = frente.clone()
      dorso.rotation.y += Math.PI
      dorso.position.x -= Math.sin(angulo)*.105
      dorso.position.z -= Math.cos(angulo)*.105
      grupo.add(dorso)
    }
  }
  const oscuro = '#362d26', cobre = '#ac6840', cantera = '#c7ab84'
  for(let i=0; i<2; i++) {
    const imagen = desierto(i===1)
    const m=capas.murales, x=i ? 28.5 : 8.5, z=3.65
    pieza(m,x,1.63,z+.095,6.96,2.79,.17,oscuro)
    pieza(m,x,.285,z+.065,7,.25,.36,cantera)
    pieza(m,x,3.05,z+.06,7,.075,.32,cobre)
    for(const lado of [-1,1]) pieza(m,x+3.44*lado,1.7,z,.075,2.63,.095,cobre)
    obra(m,imagen,x,1.706,z,6.79,2.55,Math.PI)

    const e=capas.exposiciones, ex=i ? 25 : 5.6, ez=-3.3, a=-1.15
    pieza(e,ex,.217,ez,.44,.114,.80,oscuro)
    pieza(e,ex,.52,ez,.12,.62,.38,oscuro)
    pieza(e,ex,1.43,ez,.84,1.33,.10,oscuro,a)
    pieza(e,ex,2.11,ez,.84,.035,.125,cobre,a)
    obra(e,lamina(imagen,i===1),ex+Math.sin(a)*.0525,1.43,ez+Math.cos(a)*.0525,.78,1.265,a,true)

    const s=capas.esculturas, sx=i ? -10.45 : 18.7
    pieza(s,sx,.215,ez,.93,.11,.84,oscuro)
    pieza(s,sx,.445,ez,.79,.35,.77,cantera)
    pieza(s,sx,.64,ez,.58,.045,.54,cobre)
    const escultura = new T.Mesh(bronce(T,i*.87),new T.MeshStandardMaterial({vertexColors:true,metalness:.51,roughness:.34}))
    escultura.position.set(sx,1.68,ez)
    escultura.scale.set(1,1,.51)
    escultura.rotation.y = i ? .125 : -.15
    escultura.castShadow=escultura.receiveShadow=true
    s.add(escultura)
  }
  for(const [grupo,partes] of lotes) {
    const conjunto = new T.InstancedMesh(caja,new T.MeshStandardMaterial({roughness:.67}),partes.length)
    partes.forEach(([m,c],i)=>{conjunto.setMatrixAt(i,m); conjunto.setColorAt(i,c)})
    conjunto.castShadow=conjunto.receiveShadow=true
    grupo.add(conjunto)
  }
  const mapa = new T.CanvasTexture(medallon())
  mapa.colorSpace=T.SRGBColorSpace
  mapa.anisotropy=8
  const discos = new T.InstancedMesh(planos,new T.MeshStandardMaterial({
    map:mapa,alphaTest:.55,roughness:.58,metalness:.36,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  }),21)
  for(let i=0; i<21; i++) {
    const m = new T.Matrix4().makeRotationY(-Math.PI/2).multiply(new T.Matrix4().makeRotationX(-Math.PI/2))
    m.scale(new T.Vector3(.46,.46,1)).setPosition(-24.8+3.45*i,suelo+.003,.75)
    discos.setMatrixAt(i,m)
  }
  discos.receiveShadow=true
  capas.huellas.add(discos)
}
