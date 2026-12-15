// Ensayo de arbolado alternado en Obregón. Las copas y especies son ilustrativas.
// En el eje peatonal sólo hay follaje alto. Los asientos tienen estructura propia.
export function jardin(capas) {
  const T = globalThis.THREE, TAU = 2 * Math.PI, piso = .16
  let seed = 1965
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const pick = a => a[Math.floor(a.length * rnd())]
  const v = (x,y,z) => new T.Vector3(x,y,z)
  const color = (hex, luz=1) => new T.Color(hex).multiplyScalar(luz)
  const cubo = new T.BoxGeometry(), mate = new T.MeshLambertMaterial()
  const muebles = [], bordes = [], grava = [], follaje = []
  const caja = (lista, c, x,y,z, a,h,b, giro=0) =>
    lista.push([v(x,y,z), new T.Quaternion().setFromAxisAngle(v(1,0,0),giro), v(a,h,b), c])
  function lote(grupo, geometria, material, lista) {
    const mesh = new T.InstancedMesh(geometria, material, lista.length)
    const m = new T.Matrix4()
    lista.forEach(([p,q,s,c], i) => {
      mesh.setMatrixAt(i,m.compose(p,q,s))
      mesh.setColorAt(i,c)
    })
    mesh.receiveShadow = mesh.castShadow = true
    grupo.add(mesh)
  }

  // Una ramilla recortada, con hojas en pares y brotes de distintos tamaños.
  // La máscara de corte también sirve para la sombra, sin ordenar transparencias.
  function ramilla() {
    const lienzo = document.createElement('canvas')
    lienzo.width = lienzo.height = 256
    const g = lienzo.getContext('2d')
    g.lineCap = 'round'
    function tallo(x,y,l,ang,n) {
      const dx = Math.sin(ang), dy = -Math.cos(ang)
      g.strokeStyle = n===2 ? '#987960' : '#ad9a73'
      g.lineWidth = n===2 ? 3.5 : n===1 ? 2.2 : 1.4
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+dx*l,y+dy*l); g.stroke()
      const pares = n===2 ? 5 : n===1 ? 3 : 5
      for(let i=1;i<=pares;i++) for(const lado of [-1,1]) {
        const t = (i-rnd()*.42)/pares, a = ang+lado*(.55+rnd()*.57)
        const u = x+dx*l*t, w = y+dy*l*t
        if(n) tallo(u,w,(n===2 ? 102 : 38)*(1.15-.54*t)*(.78+.31*rnd()),a,n-1)
        else {
          const r = 4+rnd()*4
          g.fillStyle = pick(['#c2caac','#f3efc5','#fffbe8','#97aa8d','#dce0ba'])
          g.beginPath()
          g.ellipse(u+Math.sin(a)*r,w-Math.cos(a)*r,r*.43,r,a,0,TAU); g.fill()
        }
      }
    }
    // El extremo de cada foliolo se queda dentro de la máscara.
    g.setTransform(.92,0,0,.83,10.24,43.35)
    tallo(128,255,203,.02,2)
    const tex = new T.CanvasTexture(lienzo)
    tex.colorSpace = T.SRGBColorSpace
    return tex
  }
  const hojas = new T.MeshLambertMaterial({
    map:ramilla(), side:T.DoubleSide, alphaTest:.39, emissive:0x2d320d
  })
  const puntos = [], tonos = []
  function tri(a,b,c,col) {
    puntos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
    for(let j=0;j<3;j++) tonos.push(col.r,col.g,col.b)
  }
  function rama(a,b,r1,r2,c,n=5) {
    const eje = b.clone().sub(a).normalize()
    const u = v(0,0,1).cross(eje).normalize(), w = eje.clone().cross(u)
    const radial = i => u.clone().multiplyScalar(Math.cos(i*TAU/n)).addScaledVector(w, Math.sin(i*TAU/n))
    for(let i=0;i<n;i++) {
      const d = radial(i), e = radial(i+1), tono = color(c,.8+rnd()*.43)
      const p=a.clone().addScaledVector(d,r1), q=a.clone().addScaledVector(e,r1)
      const s=b.clone().addScaledVector(e,r2), t=b.clone().addScaledVector(d,r2)
      tri(p,q,s,tono); tri(s,t,p,tono)
    }
  }
  function arbol(x,z) {
    const h = 5.3+rnd()*1.03, fase=rnd()*TAU
    const corteza = pick([0x6d5741,0x685742,0x646441,0x7b7750])
    const verdes = pick([[0x7d963f,0xa4af4b,0x607d3e],[0x66873f,0x96a952,0x59764a],[0x88933c,0xc2ba4b,0x809447]])
    const pie=v(x,.32,z), codo=v(x+.08,1.07,z-.05), cruz=v(x-.08,1.86,z+.06)
    rama(pie,codo,.185,.12,corteza,10)
    rama(codo,cruz,.124,.108,corteza,9)
    const horquillas = []
    for(let i=0;i<4;i++) {
      const union = polar(fase+i*TAU/4,.32+.19*rnd(),2.33+.48*rnd())
      rama(cruz,union,.079,.061,corteza,7)
      horquillas.push(union)
    }
    function polar(a,r,y) { return v(x+Math.cos(a)*r,y,z+Math.sin(a)*r) }
    for(let i=0;i<12;i++) {
      const ang = fase+i*2.4, radio = i<8 ? .92+.28*rnd() : .25+.37*rnd()
      const alto = i<8 ? 3.55+.8*rnd() : h-1.3+.24*rnd()
      const nudo = polar(ang+.32,radio*.81,2.79+.38*rnd())
      const base = polar(ang,radio,alto-.48)
      rama(horquillas[Math.round(i*2.4*4/TAU)%4],nudo,.035+rnd()*.019,.034,corteza,6)
      rama(nudo,base,.04,.022,corteza)
      for(let j=0;j<6;j++) {
        const az = ang+j*TAU/6, r = .23+.2*rnd()
        const punta = base.clone().add(v(r*Math.cos(az),.24+.52*rnd(),r*Math.sin(az)))
        rama(base,punta,.018,.008,corteza,4)
        const luz = .98+rnd()*.40+(punta.y-3)*.19
        for(let k=0;k<3;k++) {
          const theta = az+k*TAU/3, altura = -.31+rnd()*1.68
          const dir = v(Math.cos(theta)*Math.cos(altura),Math.sin(altura),Math.sin(theta)*Math.cos(altura))
          const q = new T.Quaternion().setFromUnitVectors(v(0,1,0),dir)
          q.multiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),TAU*rnd()))
          const l=.62+rnd()*.41
          // Acotar las esquinas de la rama para dejar libres los claros de la pérgola.
          let escala = 1
          for(const lado of [-.51,.51]) {
            const delta = v(lado*l,l,0).applyQuaternion(q)
            const px = punta.x-x, pz=punta.z-z
            const a=delta.x**2+delta.z**2, b=px*delta.x+pz*delta.z
            if(a>1e-6) escala = Math.min(escala,(Math.sqrt(b*b+a*(2.25**2-px**2-pz**2))-b)/a)
            if(delta.y>0) escala=Math.min(escala,(h-punta.y)/delta.y)
            if(delta.y<0) escala=Math.min(escala,(punta.y-2.46)/-delta.y)
          }
          follaje.push([punta,q,v(l*escala,l*escala,1),color(pick(verdes),luz)])
        }
      }
    }
  }

  function roseta(x,z,r,agave) {
    const paleta = agave ? [0x478679,0x79a699,0x68917a] : [0xadad4c,0x8a983b,0x687d43]
    for(let i=0;i<24;i++) {
      const a=i*2.4, d=v(Math.cos(a),0,Math.sin(a)), u=v(-d.z,0,d.x)
      const m = v(x,.387,z), t=i/24, ancho=r*(agave ? .104 : .048)
      const centro=m.clone().addScaledVector(d,r*(.56-.45*t))
      centro.y+=r*(.4+t*.36)
      const p=centro.clone().addScaledVector(u,ancho), q=centro.clone().addScaledVector(u,-ancho)
      centro.y-=.035
      const fin=m.clone().addScaledVector(d,r*(1-.88*t))
      fin.y+=r*(.16+1.36*t+rnd()*.21)
      const c=color(pick(paleta),.73+t*.47)
      tri(m,p,centro,c); tri(centro,p,fin,c)
      const luz=c.clone().multiplyScalar(1.29)
      tri(m,centro,q,luz); tri(q,centro,fin,luz)
    }
  }
  function jardinera(x,z) {
    const piedra=color(0xcda38a), canto=color(0xe2c0a4)
    caja(bordes,color(0x715441),x,.265,z,2.95,.21,.98)
    caja(bordes,color(0x786040),x,.378,z,2.78,.025,.78)
    for(const s of [-1,1]) {
      for(let i=-1;i<=1;i++) {
        caja(bordes,piedra,x+i,.297,z+s*.45,.994,.19,.105)
        caja(bordes,canto,x+i,.412,z+s*.45,.995,.045,.126)
      }
      caja(bordes,piedra,x+s*1.44,.297,z,.118,.19,.79)
      caja(bordes,canto,x+s*1.44,.412,z,.124,.045,.78)
      roseta(x+s*.91,z,.336,true)
      for(const u of [.33,.58,1.19]) roseta(x+s*u,z+.14*s,.184,false)
    }
    for(let i=0;i<68;i++){
      const r=.036+.046*rnd()
      grava.push([v(x+2.62*(rnd()-.5),.393,z+.72*(rnd()-.5)),new T.Quaternion(),v(r,r*.47,r*.85),
        color(pick([0xab825b,0xa8946d,0xc8a682,0xe0c299,0x8a7153]))])
    }
  }
  function banca(x,z) {
    const s=Math.sign(z), centro=z-s*.842, metal=color(0x37362e)
    const madera = () => color(pick([0xaa6336,0xb97444,0xac6934,0xb96e39]))
    for(const a of [-.68,.68]) {
      caja(muebles,metal,x+a,piso+.024,centro,.108,.048,.485)
      caja(muebles,metal,x+a,piso+.21,centro,.068,.39,.284)
      caja(muebles,metal,x+a,piso+.4,centro,.074,.052,.481)
      caja(muebles,metal,x+a,piso+.634,centro+s*.219,.052,.52,.043,.106*s)
    }
    for(let i=-2;i<=2;i++) caja(muebles,madera(),x,piso+.449,centro+s*i*.098,1.92,.046,.088)
    for(let i=0;i<3;i++) caja(muebles,madera(),x,piso+.613+.107*i,centro+s*(.17+.012*i),1.92,.097,.037,.106*s)
  }
  for(const [x,z] of [[-23,2.5],[-13,-3.25],[-3,2.5],[2,-3.25],[17,2.5],[22,-3.25],[37,2.5],[42,-3.25]]) {
    arbol(x,z)
    jardinera(x,z)
    banca(x,z)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(puntos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tonos,3))
  geo.computeVertexNormals()
  const plantas = new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide}))
  plantas.receiveShadow=plantas.castShadow=true
  capas.arboles.add(plantas)
  lote(capas.arboles,cubo,mate,bordes)
  lote(capas.arboles,new T.OctahedronGeometry(1,0),mate,grava)
  lote(capas.arboles,new T.PlaneGeometry(1,1).translate(0,.5,0),hojas,follaje)
  lote(capas.bancas,cubo,mate,muebles)
}
