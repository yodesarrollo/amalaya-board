// El mapa y la caminata comparten el dibujo. Sólo se crea la malla al pedir
// Amalaya. Los 17 paños comparten posiciones locales, color, material y atlas.
import { calles } from '../recorrido/obregon/tramos.js'
import { jardineras, terrazas, pergola, situarPasaje, panelLibre } from '../recorrido/obregon/modulos-pg.js'
import { verde } from './urbano-verde.js'
import { mata } from './arriates.js'
import { esFollaje, materialConHojas } from './follaje-webgl.js'

const tramos = calles.flatMap(calle => calle.tramos.map(tramo => ({
  calle, tramo, cos: Math.cos(tramo.giro), sin: Math.sin(tramo.giro),
})))
// Inversa de situarPasaje. El prototipo no es simétrico respecto al eje.
// Reservar la huella para evitar otra fila de postes y jardines bajo el techo.
export function ocupaPasaje(x, z, tipo) {
  return tramos.some(({tramo, cos, sin}) => {
    const dx = x - tramo.centro[0], dz = z - tramo.centro[1]
    const u = (dx*cos - dz*sin) * 76 / tramo.largo
    const v = (dx*sin + dz*cos) * 10.6 / tramo.ancho
    if (u >= -27 && u <= 49 && v >= -6.72 && v <= 3.88) return true
    if (tipo !== 'arbol') return false
    // La copa de otro árbol propuesto junto al borde también puede
    // invadir el techo. Radio máximo de la plantilla de urbano-verde.
    const a = Math.max(0,-26-u,u-48) * tramo.largo / 76
    const b = Math.max(0,-3.7-v,v-2.7) * tramo.ancho / 10.6
    return a*a+b*b < 1.9**2
  })
}

// La cubierta y el piso llevan una trama a escala sin descargar imágenes.
// En el encuentro de Yáñez y Obregón se comparte una sola retícula de piedra
// en coordenadas de mapa. Las juntas se atenúan al alejar la cámara.
function acabados(shader) {
  const datos = 'varying vec3 vPasaje;\n'
  shader.vertexShader = datos + shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    vPasaje = vec3(0.);
    if (abs(normal.y) > .99) {
      if (abs(position.y - .16) < .0001)
        vPasaje = vec3((modelMatrix * vec4(position,1.)).xz, 1.);
      else if (position.y > 4.5 && position.y < 5.1 && abs(normal.y) < .999)
        vPasaje = vec3(position.xz, 2.);
    }
  `)
  shader.fragmentShader = datos + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    if (vPasaje.z > .99) {
      bool solar = vPasaje.z > 1.99;
      vec2 p = vPasaje.xy / (solar ? vec2(.2) : vec2(.95,.475));
      vec2 px = max(fwidth(p),vec2(.0001));
      if (!solar) p.x += .5 * mod(floor(p.y),2.);
      vec2 f = .5 - abs(fract(p) - .5);
      vec2 borde = 1. - smoothstep(vec2(0.),px + vec2(.027),f);
      float marca = max(borde.x,borde.y) * (1. - smoothstep(.08,.64,max(px.x,px.y)));
      diffuseColor.rgb *= solar ? 1. + .95 * marca : 1. - .32 * marca;
    }
  `)
}

function plantilla(mundo, base, obstaculo) {
  const aPie = Boolean(obstaculo)
  const Geometria = base.geometry.constructor, Atributo = base.geometry.attributes.position.constructor
  const Material = base.material.constructor
  const xyz = [], color = [], hojas = []
  const lineal = Array.from({length:256}, (_,i) => {
    const v = i/255
    return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4
  })
  function tri(a,b,c,rgb) {
    if (esFollaje(rgb)) hojas.push(xyz.length/3)
    xyz.push(...a,...b,...c)
    const r=lineal[rgb>>16&255], g=lineal[rgb>>8&255], v=lineal[rgb&255]
    color.push(r,g,v,r,g,v,r,g,v)
  }
  function cara(a,b,c,d,rgb) {
    tri(a,b,c,rgb)
    tri(c,d,a,rgb)
  }
  // Misma convención XYZ que en la maqueta a pie. Para las láminas
  // basta una cara a doble lado en lugar de una caja completa.
  function pieza(rgb,x,y,z,w,h,d,rx=0,rz=0,solido=true) {
    // La misma pieza que se dibuja define el obstáculo en la caminata.
    // Dejar libres la losa, los acabados, las vigas y las cubiertas elevadas.
    if (solido && h && !rx && !rz && y+h/2>.2 && y-h/2<2.1) obstaculo?.(x,y,z,w,h,d)
    const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(rz),s=Math.sin(rz)
    const vertice = (i,j,k) => {
      const u = (i*w*c-j*h*s)/2, v = (i*w*s+j*h*c)/2
      return [x+u,y+v*a-k*d*b/2,z+v*b+k*d*a/2]
    }
    const aro = j => [vertice(-1,j,-1),vertice(-1,j,1),vertice(1,j,1),vertice(1,j,-1)]
    const arriba=aro(1)
    cara(...arriba,rgb)
    if (!h) return
    const pie=aro(-1)
    cara(pie[0],pie[3],pie[2],pie[1],rgb)
    for (let i=0;i<4;i++) {
      const j=(i+1)%4
      cara(pie[i],pie[j],arriba[j],arriba[i],rgb)
    }
  }
  // Los detalles comparten el lote de dibujo y el volumen de colisión
  // de su pieza principal, sin multiplicar obstáculos por cada listón.
  const detalle=(rgb,x,y,z,w,h,d)=>pieza(rgb,x,y,z,w,h,d,0,0,false)
  pieza(0xd6bd9f,11,.085,-1.42,76,.15,10.6)
  for (const z of [-2.06,1.48]) {
    pieza(0x624f3d,11,.165,z,76,0,.12)
    pieza(0xb58456,11,.165,z+.12,76,0,.1)
  }
  for (let i=0;i<21;i++) {
    const x=-24.8+3.45*i
    for (let j=0;j<8;j++) {
      const punto=k=>[x+.23*Math.cos(k*Math.PI/4),.165,.75+.23*Math.sin(k*Math.PI/4)]
      tri([x,.165,.75],punto(j+1),punto(j),0x946639)
    }
  }

  const vidrio=[0x354f61,0x395769,0x416175,0x365065]
  const paneles=[]
  pergola((_,...piezaSolar) => pieza(...piezaSolar), (x,y,z,w,d,ang) => {
    paneles.push({x,z,primero:xyz.length/3})
    pieza(vidrio[(paneles.length-1)%4],x,y,z,w,0,d,ang)
  })

  // Desde arriba se mantienen las ocho aperturas de la pérgola. La
  // vegetación usa el mismo recorte de hojas que el resto de la ciudad.
  for (const [i,[x,z]] of jardineras.entries()) {
    const lado=Math.sign(z), banco=z-lado*.842
    pieza(0xcda38a,x,.289,z,2.95,.258,.98)
    pieza(0x795637,x,.422,z,2.74,0,.76)
    obstaculo?.(x,1.5,z,.34,2.2,.34) // tronco, también para la cámara
    const local=p=>[x+p[0],.4+p[1],z+lado*p[2]]
    verde('arbol',1965+i,(a,b,c,rgb)=>tri(local(a),local(b),local(c),rgb),true)
    for (const j of [-3,-2,-1,1,2,3]) mata(tri,[x+j*.37,.42,z],.24,.32,i*8+j,8)
    if (aPie) {
      obstaculo(x,.78,banco,1.92,.47,.48)
      for(let j=-2;j<=2;j++) detalle(j%2?0xad6b41:0xc48958,x,.605,banco+j*.096,1.92,.07,.085)
      for(let j=-1;j<=1;j++) detalle(0xc48958,x,.86+j*.11,banco+lado*.205,1.92,.091,.05)
      for(const j of [-1,1]) detalle(0x343d34,x+j*.68,.763,banco+lado*.235,.048,.48,.038)
      detalle(0xdaba99,x,.387,z,2.99,.06,1.03)
    } else {
      pieza(0xad6b41,x,.605,banco,1.92,.09,.48)
      pieza(0xc48958,x,.86,banco+lado*.205,1.92,.31,.05)
    }
    for (const j of [-1,1]) pieza(0x343d34,x+j*.68,.37,banco,.08,.42,.46)
  }
  // Escala aérea. Se conservan las franjas, las mesas, el quiosco,
  // los faroles y los paños de exposición. Los textos se leen a pie.
  function toldo(x,z,w,d,h,caida,franjas,tono) {
    const ang=Math.atan2(caida,d)
    for (let i=0;i<franjas;i++) {
      const color=i%2?0xffe7b8:tono, u=x-w/2+(i+.5)*w/franjas
      pieza(color,u,h+caida/2+.16,z,w/franjas,0,Math.hypot(d,caida),ang)
      if (aPie) detalle(color,u,h+.08,z+d/2,w/franjas,.16,.025)
    }
    for (const s of [-1,1]) for (const t of [-1,1]) {
      const alto=h+(t<0?caida:0)
      pieza(0x69432c,x+s*(w/2-.12),.16+alto/2,z+t*(d/2-.06),.08,alto,.08)
    }
  }
  for (const [a,b,n,tono] of terrazas) {
    toldo((a+b)/2,-5.33,b-a,1.9,2.51,.46,2*Math.floor((b-a)/.55)+1,tono)
    for (let i=0;i<n;i++) {
      const x=a+(i+.5)*(b-a)/n,z=-5.15-(i%2?.29:.08)
      pieza(0xbf7946,x,.9,z,.72,.06,.72)
      pieza(0x333630,x,.525,z,.09,.73,.09)
      for (const s of [-1,1]) {
        const u=x+s*.615
        if (!aPie) { pieza(0x8f593b,u,.39,z,.4,.46,.4); continue }
        obstaculo(u,.6,z,.42,.88,.42)
        detalle(0x98542f,u,.615,z,.414,.043,.415)
        for (const lado of [-1,1]) {
          detalle(0x333630,u+s*.17,.562,z+lado*.167,.03,.804,.03)
          detalle(0x333630,u-s*.17,.386,z+lado*.167,.03,.45,.03)
        }
        for (const j of [-1,0,1]) detalle(tono,u+s*.17,.93+j*.08,z,.041,.067,.41)
        detalle(0xffe8c1,x+s*.22,.976,z+s*.09,.076,.09,.076)
      }
    }
  }
  toldo(20.2,-5.15,1.81,1.36,2.16,.29,11,0x21564d)
  pieza(0x21564d,20.2,.66,-5.15,1.59,1,.85)
  if (aPie) {
    obstaculo(18.5,1.36,-5.2,1.36,2.4,1.195)
    detalle(0x286058,18.5,.62,-5.2,1.36,.92,1.19)
    detalle(0xbf7946,18.5,1.11,-5.2,1.45,.08,1.25)
    detalle(0x845030,18.5,1.82,-5.73,1.34,1.46,.074)
    for (const s of [-1,1]) detalle(0x69432c,18.5+s*.625,1.82,-4.69,.08,1.46,.08)
    detalle(0x21564d,18.5,2.31,-4.65,1.33,.41,.08)
    for(let i=-2;i<=2;i++) detalle(i%2?0xf9b15d:0xad562d,18.5+i*.216,1.238,-4.88,.123,.177,.104)
    detalle(0xbf7946,20.2,1.154,-5.15,1.79,.088,1.01)
  } else pieza(0x286058,18.5,1.36,-5.2,1.36,2.4,1.195)
  pieza(0xb45032,18.5,2.61,-5.2,1.508,.08,1.489)
  for (const x of [-18.95,4,24,44]) for (const [u,z] of [[x,2.75],[x+2.7,-3.4]]) {
    pieza(0x293132,u,1.78,z,.11,3.24,.11)
    pieza(0xf5c578,u,3.55,z,.23,.34,.23)
    pieza(0x293132,u,3.73,z,.37,.05,.37)
    if (aPie) {
      detalle(0x1c2421,u,.31,z,.17,.3,.17)
      detalle(0xbf884d,u,.47,z,.16,.036,.16)
      for(const s of [-1,1]) for(const t of [-1,1]) detalle(0x293132,u+s*.111,3.55,z+t*.111,.02,.34,.02)
    }
  }
  for (const x of [8.5,28.5]) {
    pieza(0xab633f,x,1.62,3.745,6.96,2.92,.17)
    pieza(0xa76e3e,x,3.07,3.71,7,.08,.32)
  }
  for (const x of [5.6,25]) {
    pieza(0x453329,x,.58,-3.3,.13,.84,.13)
    pieza(0xbd713e,x,1.43,-3.3,.84,1.33,.1)
  }
  const g=new Geometria()
  g.setAttribute('position',new Atributo(new Float32Array(xyz),3))
  g.setAttribute('color',new Atributo(new Float32Array(color),3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const mat=new Material({color:0xffffff,vertexColors:true,side:2,roughness:.83,metalness:0})
  mat.onBeforeCompile=acabados
  mat.customProgramCacheKey=()=>'amalaya-pasaje-aereo-1'
  return { geometria:g, material:materialConHojas(mundo,mat)(g,hojas,true), paneles }
}

// Sólo los tres paños con arbolado existente reciben un índice propio.
// Las posiciones, normales, colores y UV siguen siendo los de la plantilla.
function abrirClaros(g, paneles, tramo) {
  const omitir=paneles.filter(({x,z})=>!panelLibre(tramo,x,z))
  if (!omitir.length) return {forma:g,cantidad:paneles.length}
  const forma=new g.constructor(), indices=[]
  for (const [nombre,atributo] of Object.entries(g.attributes)) forma.setAttribute(nombre,atributo)
  let i=0
  for (const {primero} of omitir) {
    while (i<primero) indices.push(i++)
    i+=6 // cada panel es un par de triángulos contiguos
  }
  while (i<g.attributes.position.count) indices.push(i++)
  forma.setIndex(indices)
  forma.boundingSphere=g.boundingSphere
  return {forma,cantidad:paneles.length-omitir.length}
}

export function montarPropuestaMapa(mundo, obstaculo) {
  if (!mundo?.isGroup) return null
  let grupo=mundo.children.find(o=>o.userData?.pasajesPG)
  if (!grupo) {
    let base
    mundo.traverse(o=>{
      if (!base && o.isMesh && !o.isInstancedMesh && o.geometry?.type==='BufferGeometry'
        && o.geometry.attributes.position && o.material?.isMeshStandardMaterial) base=o
    })
    if (!base) throw Error('Falta el modelo base de las calles.')
    const {geometria,material,paneles}=plantilla(mundo,base,obstaculo)
    grupo = new mundo.constructor()
    grupo.name='Amalaya · pasajes PG · estudio conceptual'
    grupo.userData={propuestaUrbana:true,pasajesPG:true,calles:calles.length,tramos:tramos.length}
    for (const {calle,tramo} of tramos) {
      const {forma,cantidad}=abrirClaros(geometria,paneles,tramo)
      const malla=new base.constructor(forma,material)
      malla.name='Calle · '+calle.nombre+' · '+tramo.nombre
      malla.userData={calle:calle.id,tramo:tramo.id,paneles:cantidad,jardineras:jardineras.length}
      situarPasaje(malla,tramo)
      malla.updateMatrix()
      malla.matrixAutoUpdate=false
      malla.receiveShadow=malla.castShadow=true
      grupo.add(malla)
    }
    mundo.userData.prepararPropuesta?.(ocupaPasaje)
    mundo.add(grupo)
  }
  for (const o of mundo.children) if (o.userData?.propuestaUrbana) o.visible=true
  return grupo
}
