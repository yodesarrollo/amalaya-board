// Ambientación propuesta. Medidas de dibujo en metros, no de levantamiento.
// El origen es el apoyo, x sigue la banqueta y +z apunta a la calzada.
const TAU = Math.PI * 2
const brazo = .72, cableY = 8.07

function unir(tri, a, b, color) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    tri(a[i], b[i], b[j], color)
    tri(a[i], b[j], a[j], color)
  }
}

function tapa(tri, aro, color, arriba = true) {
  for (let i = 2; i < aro.length; i++) {
    if (arriba) tri(aro[0], aro[i], aro[i-1], color)
    else tri(aro[0], aro[i-1], aro[i], color)
  }
}

// Corona elíptica en un plano normal al eje del fuste o de su brazo curvo.
function aro(n, y, z, rx, rz = rx, giro = 0) {
  const v = [], c = Math.cos(giro), s = Math.sin(giro)
  for (let i = 0; i < n; i++) {
    const a = (i + .5) * TAU / n, d = Math.sin(a) * rz
    v.push([Math.cos(a) * rx, y - d*s, z + d*c])
  }
  return v
}

function fuste(tri, n, base, secciones, cierre) {
  let anillo = aro(n, 0, 0, base)
  for (const [y, radio, color, z = 0, giro = 0] of secciones) {
    const otro = aro(n, y, z, radio, radio, giro)
    unir(tri, anillo, otro, color)
    anillo = otro
  }
  if (cierre) tapa(tri, anillo, cierre)
}

function rect(x, y, z, w, d) {
  const l = x-w/2, r = x+w/2, a = z-d/2, b = z+d/2
  return [[l,y,a], [r,y,a], [r,y,b], [l,y,b]]
}

// El último desplazamiento inclina montantes y tirantes. Las tapas pueden
// omitirse donde el perfil termina dentro de una pieza de unión.
function pieza(tri, color, x, y0, y1, z, w, d, dz = 0, tapas = 3) {
  const a = rect(x, y0, z, w, d), b = rect(x, y1, z+dz, w, d)
  unir(tri, a, b, color)
  if (tapas & 1) tapa(tri, a, color, false)
  if (tapas & 2) tapa(tri, b, color)
}

function farola(tri, leve, acero) {
  const perfil = leve ? [
    [.46,.082,0x52615f], [4.73,.057,acero],
  ] : [
    [.082,.173,0x36403e], [.155,.118,acero], [.365,.11,acero],
    [.408,.112,0x997754], [.466,.079,acero], [4.73,.052,acero],
  ]
  perfil.push([5.01,.055,acero,.045,.37], [5.245,.05,acero,.24,1.02],
    [5.36,.046,acero,.535,1.4], [5.4,.042,acero,1.02,1.57])
  if (leve) perfil.splice(-2,1) // La curva del brazo pierde un anillo en móvil.
  fuste(tri, leve ? 4 : 6, .175, perfil)
  const n = leve ? 5 : 7
  const lente = aro(n,5.327,1.21,.128,.241)
  const borde = aro(n,5.384,1.21,.178,.35)
  const techo = aro(n,5.463,1.21,.114,.228)
  tapa(tri,lente,0xfff6d3,false)
  unir(tri,lente,borde,0xbac1bc)
  unir(tri,borde,techo,acero)
  tapa(tri,techo,0x52615f)
}

// Canastilla de la propuesta. El soporte sale del fuste unos 40 cm hacia
// la calzada. La vegetación cuelga por fuera del borde de chapa doblada.
function canastilla(tri, leve, s, acero) {
  const z = .44, fase = s*2.39996 % TAU
  pieza(tri,acero,0,3.425,3.46,.25,.045,.43,0,leve?1:3)
  // Tirantes con perfil angular para que sigan visibles al rodear la pieza.
  const amarre = leve ? .132 : .165
  for (const lado of [-1,1]) for (const ala of [-.011,.011]) {
    const a = [0,3.44,z], b = [ala,3.44,z+.013*lado]
    const c = [ala,3.06,z+(amarre+.013)*lado], d = [0,3.06,z+amarre*lado]
    tri(a,b,c,acero)
    tri(a,c,d,acero)
  }
  const n = leve ? 4 : 6
  const base = aro(n,2.89,z,leve ? .133 : .115)
  const borde = aro(n,leve ? 3.08 : 3.05,z,leve ? .211 : .192)
  tapa(tri,base,0x313b37,false)
  unir(tri,base,borde,0x536059)
  if (!leve) unir(tri,borde,aro(n,3.08,z,.205),0x997453)
  const hojas = [0x4d7437,0x73973c,0x688946,0x365a37]
  const picos = leve ? 7 : 10, anillo = []
  for (let i=0;i<picos;i++) {
    const a = fase+i*TAU/picos, r = .255+.038*Math.sin(3*a+.9)
    anillo.push([r*Math.cos(a),3.104+.057*Math.cos(5*a),z+r*Math.sin(a)])
  }
  for (let i=0;i<picos;i++) {
    const a = anillo[i], b = anillo[(i+1)%picos]
    tri(a,[.029,3.27,z],b,hojas[(i+s)%4])
    tri(a,b,[0,3.035,z],hojas[(i+2)%4])
    if (!leve && i%5) {
      const punta = [a[0]*1.15,2.932+.068*Math.sin(8*i+fase),z+(a[2]-z)*1.15]
      const centro = [a[0]*1.25,3.075,z+(a[2]-z)*1.25]
      tri(a,b,centro,hojas[(i+1)%4])
      tri(centro,b,punta,hojas[i%4])
    }
  }
  const flores = leve ? 2 : 4
  for (let i=0;i<flores;i++) {
    const a = fase+i*TAU/flores, x = .216*Math.cos(a), y = 3.135+.04*Math.cos(3*a), w = z+.216*Math.sin(a)
    const petalos = [[x-.064,y,w],[x+.047,y-.026,w-.05],[x+.045,y-.036,w+.058]]
    const punta = [x+.009,y+.067,w+.02]
    for (let j=0;j<3;j++) tri(petalos[j],punta,petalos[(j+1)%3],j===1?0xee5986:0xd22b64)
    tapa(tri,petalos,0x9d254e,false)
  }
}

// Placa peatonal de información sobre el mismo apoyo, sin imponer destinos,
// sentidos de circulación ni nombres de calle inexistentes en el inventario.
function placa(tri, leve) {
  pieza(tri,0x355052,0,2.38,2.87,.072,.39,.068)
  const panel=(l,r,b,t,z,color)=>{
    const a=[l,b,z], c=[r,t,z]
    tri(a,[r,b,z],c,color)
    tri(a,c,[l,t,z],color)
  }
  panel(-.178,.178,2.398,2.852,.108,0x196578)
  panel(-.024,.024,2.506,2.659,.111,0xfff7d9)
  panel(-.028,.028,2.699,2.755,.111,0xfff7d9)
  if (!leve) {
    panel(-.072,.072,2.482,2.51,.113,0xfff7d9)
    panel(-.058,-.024,2.63,2.659,.111,0xfff7d9)
    panel(-.178,.178,2.398,2.433,.111,0xe5ac4e)
  }
}

// Transformador de propuesta con ménsula orientada a calzada. Todo el
// conjunto queda entre el poste y la vertical de la punta de la cruceta.
function transformador(tri, leve) {
  const n=leve?5:8, z=.402
  pieza(tri,0x59635f,0,5.46,5.56,.285,.22,.54)
  if (!leve) pieza(tri,0x495454,0,5.14,5.47,.09,.074,.075,.32,0)
  const fondo=aro(n,5.552,z,.233), cuerpo=aro(n,6.2,z,.233)
  tapa(tri,fondo,0x616b68,false)
  unir(tri,fondo,cuerpo,0xaeb7ac)
  const tapaAlta=aro(n,6.264,z,.26)
  unir(tri,cuerpo,tapaAlta,0x737f78)
  tapa(tri,tapaAlta,0x75817d)
  if (!leve) {
    pieza(tri,0x47544f,0,5.82,5.917,z+.217,.135,.018)
  }
  for(const lado of [-1,1]) {
    const apoyo=z+lado*.126
    unir(tri,aro(4,6.26,apoyo,.06),aro(4,6.43,apoyo,.041),0x374c48)
    const punta=lado<0 ? .18 : brazo
    // La bajada se limita a la misma cara del poste.
    pieza(tri,0x363e3c,.016,6.41,6.68,apoyo,.031,.03,.035*lado,0)
    pieza(tri,0x363e3c,.016,6.68,7.65,apoyo+.035*lado,.031,.03,punta-apoyo-.035*lado,0)
  }
}

function poste(tri, leve, semilla) {
  if (semilla%5===0) transformador(tri,leve)
  const hormigon = [0xb1aa99,0xb4aea2,0xaaa59a][semilla%3]
  fuste(tri,leve ? 5 : 8,.2,[[.43,.191,0x847f73],[8.18,.095,hormigon]],0x9c9a92)
  pieza(tri,0x736256,0,7.63,7.77,0,.143,1.79)
  if (!leve) {
    pieza(tri,0x5b6261,0,7.04,7.13,0,.235,.23)
    pieza(tri,0x788181,0,2.32,2.58,.16,.14,.056)
  }
  for (const lado of [-1,1]) {
    if (!leve) pieza(tri,0x545b5b,0,7.08,7.645,.09*lado,.048,.044,.52*lado,0)
    const z = lado*brazo
    const formas = leve ? [[7.905,.044],[7.962,.106],[8.1,.059]] :
      [[7.88,.043],[7.92,.099],[7.969,.065],[8.018,.096],[8.1,.055]]
    let anterior = aro(4,7.765,z,.056)
    for (const [y,r] of formas) {
      const siguiente = aro(4,y,z,r)
      unir(tri,anterior,siguiente,y<7.91?0x777c76:r>.09?0x516764:0x344746)
      anterior = siguiente
    }
    tapa(tri,anterior,0x394341)
  }
}

function banca(tri, leve, semilla, acero) {
  const tonos = [0xa16b45,0xaf7551,0xa36843,0x965f41]
  const madera = i => tonos[(i+semilla)%4]
  const cantidad = leve ? 3 : 4
  const paso = .452/cantidad
  for (let i=0;i<cantidad;i++) {
    pieza(tri,madera(i),0,.397,.439,-.172+paso*(i+.5),1.5,paso-.013,0,2)
  }
  for (let i=0;i<cantidad-1;i++) {
    const medida = .348/(cantidad-1), y = .49+medida*i
    pieza(tri,madera(i+1),0,y,y+medida-.018,-.142-.223*medida*i,1.5,.043,-.223*(medida-.018),2)
  }
  for (const x of [-.556,.556]) {
    if (leve) {
      pieza(tri,acero,x,0,.407,.211,.063,.058,-.036,0)
      pieza(tri,acero,x,0,.809,-.084,.058,.046,-.172,2)
      pieza(tri,acero,x,.354,.404,.023,.064,.457,0,0)
      continue
    }
    pieza(tri,acero,x,0,.353,.211,.063,.058,-.036,0)
    pieza(tri,acero,x,.348,.405,.023,.064,.457,0,0)
    pieza(tri,acero,x,0,.351,-.206,.063,.058,.06,0)
    pieza(tri,acero,x,.38,.809,-.160,.058,.046,-.096,2)
    pieza(tri,acero,x,.424,.63,.167,.038,.04,-.014,0)
    pieza(tri,acero,x,.616,.649,-.016,.052,.395)
    pieza(tri,madera(1),x,.645,.673,-.016,.066,.398,0,2)
  }
}

function bolardo(tri, leve, acero) {
  const perfil = leve ? [[.65,.078,acero],[.712,.074,0xffcd65],[.784,.065,acero]] :
    [[.09,.078,0x515d5a],[.65,.075,acero],
     [.712,.071,0xffcd65],[.763,.076,acero],[.79,.054,0x4f5b59]]
  // La banda retrorreflectante queda remetida entre dos aros oscuros.
  fuste(tri, leve ? 5 : 7, .1, perfil, 0x56605d)
}

function rejilla(tri, leve) {
  // Metal y ranuras comparten aristas. No hay caras superpuestas al asfalto.
  const n = leve ? 6 : 10, paso = .59/n
  const borde = rect(0,.012,0,.65,.35)
  unir(tri,rect(0,.002,0,.65,.35),borde,0x333839)
  unir(tri,borde,rect(0,.012,0,.59,.29),0x565958)
  for (let i=0;i<n;i++) {
    const a = -.295+i*paso
    tapa(tri,rect(a+paso*.215,.012,0,paso*.43,.29),0x4c5050)
    tapa(tri,rect(a+paso*.715,.012,0,paso*.57,.29),0x202524)
  }
}

export function mueble(tipo, semilla, tri, ligero = false) {
  const s = semilla >>> 0
  const acero = [0x334642,0x3b4649,0x404c4a][s%3]
  switch (tipo) {
    case 'farola':
      farola(tri,ligero,acero)
      if (s%3===0) canastilla(tri,ligero,s,acero)
      else if (s%5===0) placa(tri,ligero)
      return
    case 'poste': return poste(tri,ligero,s)
    case 'banca': return banca(tri,ligero,s,acero)
    case 'bolardo': return bolardo(tri,ligero,acero)
    case 'rejilla': return rejilla(tri,ligero)
  }
}

// Sólo para pares de postes de una misma alineación despejada. Los dos
// conductores son tubos en coordenadas mundo y tocan sus propios aisladores.
function terminal([,x,y,z,angulo], lado) {
  return [x-Math.sin(angulo)*brazo*lado, y+cableY, z+Math.cos(angulo)*brazo*lado]
}

export function tendido(a, b, tri, ligero = false) {
  if (a[0]!=='poste'||b[0]!=='poste') return
  const dx=b[1]-a[1], dz=b[3]-a[3], l=Math.hypot(dx,dz)
  if (l<6 || l>34 || [a,b].some(p=>Math.abs(dx*Math.cos(p[4])+dz*Math.sin(p[4]))<l*.94)) return
  const signo = Math.cos(a[4]-b[4])<0 ? -1 : 1
  const pasos = Math.ceil(l/(ligero?6:4))+1
  const n = ligero ? 3 : 4, radio = ligero ? .021 : .016
  for (const lado of [-1,1]) {
    const p=terminal(a,lado), q=terminal(b,lado*signo)
    const u=q[0]-p[0], v=q[2]-p[2], largo=Math.hypot(u,v)
    const c = 4.2*largo, borde = Math.cosh(.5*largo/c)
    let anterior
    for (let i=0;i<=pasos;i++) {
      const t=i/pasos, aro=[]
      const y=p[1]+t*(q[1]-p[1])+c*(Math.cosh((t-.5)*largo/c)-borde)
      for (let j=0;j<n;j++) {
        const ang=(j+.5)*TAU/n, r=radio*Math.cos(ang)/largo
        aro.push([p[0]+u*t-v*r,y+Math.sin(ang)*radio,p[2]+v*t+u*r])
      }
      if (anterior) unir(tri,anterior,aro,0x393c3c)
      anterior=aro
    }
  }
}
