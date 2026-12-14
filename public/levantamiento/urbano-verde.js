// Vegetación propuesta para el recorrido. Metros locales, +Z hacia la calle.
// La estructura y los colores son estables al cambiar de nivel de detalle.
const giro = 2 * Math.PI
const aureo = 2.399963
const radial = ([x,y,z], a, r, h) => [x + Math.cos(a)*r, y+h, z + Math.sin(a)*r]
const tono = (rgb, k) => (Math.round((rgb>>16)*k)<<16) |
  (Math.round((rgb>>8&255)*k)<<8) | Math.round((rgb&255)*k)

export function verde(tipo, semilla, tri, ligero=false) {
  // Dispersar semillas contiguas para no repetir la inclinación de toda la fila.
  let s = Math.imul(semilla ^ 0x3ab9, 0x9e3779b1)
  const azar = () => ((s = Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296
  const unir = (a,b,color) => {
    for (let i=0;i<a.length;i++) {
      const j = (i+1)%a.length
      const c = typeof color==='function' ? color(i) : color
      tri(a[i],b[i],a[j],c)
      tri(a[j],b[i],b[j],c)
    }
  }
  const marco = (x,y,z) => [[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]]
  function tierra(p) {
    tri(p[0],p[2],p[1],0x624b37)
    tri(p[2],p[0],p[3],0x624b37)
  }

  if (tipo==='jardinera') {
    const arena = [0xc59c76,0xb97856,0xc6af94][Math.floor(azar()*3)]
    const borde = marco(.65,.48,.34), dentro = marco(.586,.48,.276)
    if (!ligero) {
      const pie = marco(.59,.06,.283), cuello = marco(.63,.425,.32)
      unir(marco(.575,.002,.27),pie,0x766554)
      unir(pie,cuello,arena)
      unir(cuello,marco(.65,.425,.34),tono(arena,.69))
      unir(marco(.65,.425,.34),borde,tono(arena,1.06))
      const fondo = marco(.586,.417,.276)
      unir(dentro,fondo,tono(arena,.76))
      tierra(fondo)
    } else {
      unir(marco(.58,.002,.28),borde,arena)
      tierra(dentro)
    }
    unir(borde,dentro,tono(arena,1.13))

    // Rosetas en espiral. La nervadura da dos reflejos distintos a cada hoja.
    const lado = azar()<.5 ? 1 : -1
    const agave = (x,z,r,n,color) => {
      const pie = [x,.412,z], fase = giro * azar()
      for (let i=0;i<n;i++) {
        const t = i/n, a = fase + i*aureo
        const largo = r*(1-.88*t)*(.84+.16*azar())
        const h = r*(.36+1.57*t+.2*azar())
        const medio = radial(pie,a,largo*.56,h*.57)
        const punta = radial(pie,a,largo,h)
        const izq = radial(medio,a-1.57,.175*r,0), der = radial(medio,a+1.57,.175*r,0)
        const c = tono(color,.77+.22*t+.19*azar())
        if (ligero) {
          tri(izq,der,punta,c)
          tri(izq,pie,der,c)
        } else {
          const surco = radial(medio,a,.06*r,-.09*r)
          tri(izq,pie,surco,tono(c,.8))
          tri(der,surco,pie,c)
          tri(izq,surco,punta,c)
          tri(der,punta,surco,tono(c,1.14))
        }
      }
    }
    agave(-lado*.273,-.01,.32,19,0x63907b)
    agave(lado*.36,.082,.189,11,0x819949)
    const flor = azar()<.52 ? 0xda633b : 0xe6ac36
    const pie = [lado*.129,.415,-.09]
    for (let i=0;i<24;i++) {
      const a = i*aureo
      const y = .18+azar()*.25
      const punta = radial(pie,a,.1+.118*azar(),y)
      const tallo = tono(0x759045,.68+.47*azar())
      if (ligero && i%2) continue
      tri(radial(pie,a+1.57,.041,0),radial(pie,a-1.57,.041,0),punta,tallo)
      if (i%3===0) {
        const arriba = radial(punta,a,.006,.033)
        tri(radial(punta,a+1.57,.04,-.007),punta,arriba,flor)
        if (!ligero) tri(radial(punta,a-1.57,.042,.025),arriba,punta,tono(flor,.87))
      }
    }
    return
  }
  if (tipo!=='arbol') return

  const cajete = marco(.45,.027,.45), hueco = marco(.383,.027,.383)
  unir(marco(.45,.001,.45),cajete,0x867964)
  unir(cajete,hueco,0xb7ac94)
  if (!ligero) unir(hueco,marco(.383,.008,.383),0x746352)
  tierra(ligero ? hueco : marco(.383,.008,.383))

  // Ramificación alta de porte abierto, con un fuste levemente sinuoso.
  const h = 4.78+azar()*1.49, fase = giro*azar(), vigor = .83+azar()*.27
  const base = [0,.005,0], cruz = radial(base,fase,.07,2.31)
  // Dos portes propuestos, inspirados en mezquite y palo verde. La semilla
  // controla la bifurcación y la floración sin cambiar entre visores.
  const verdeClaro = azar()>=.6
  const corteza = verdeClaro ? 0x79814f : 0x705a48
  const enFlor = verdeClaro && semilla%3!==1
  const anillo = (p,r,n) => Array.from({length:n},(_,i)=>radial(p,fase+giro*i/n,r,0))
  const n = ligero ? 4 : 7
  const vetas = i=>tono(corteza,[.83,1.1,.91,1,.97,.83,1.07][i])
  const bajo = anillo(radial(base,fase-.74,.036,.29),.102*vigor,n)
  const alto = anillo(cruz,.082*vigor,n)
  unir(anillo(base,.148*vigor,n),bajo,vetas)
  if (!ligero) {
    const codo = anillo(radial(base,fase+.72,.067,1.19),.09*vigor,n)
    unir(bajo,codo,vetas)
    unir(codo,alto,vetas)
  } else unir(bajo,alto,vetas)
  const hojas = (verdeClaro ? [0x8a9e55,0x899950] : [0x5d8050,0x6b8559])[Math.floor(azar()*2)]
  const paso = (a,r,y) => [Math.cos(a)*r,verdeClaro ? y : y-.13*Math.max(0,y-3),.8*Math.sin(a)*r+.23]
  const origen = anillo([cruz[0],2.256,cruz[2]],.07*vigor,3)
  const brotes = []
  for (let i=0;i<5;i++) {
    const a = fase+i*1.57+azar()*.41
    const y = i===4 ? h-.49 : .48*(h-4.72)+3.76+azar()*(h-4.3)*.5
    const r = i===4 ? .23 : .76+azar()*.34
    const centro = paso(a,r,y)
    const codo = paso(a-.33,r*.56,2.62+(y-3.1)*.49)
    const medio = anillo(codo,.041*vigor,3)
    const fin = ligero ? origen : medio
    const extremo = radial(centro,a,.01,.416)
    if (!ligero) unir(origen,medio,corteza)
    for (let j=0;j<3;j++) tri(fin[j],extremo,fin[(j+1)%3],corteza)
    brotes.push([centro,.73,.49])
    for (const lado of [-1,1]) {
      const b = a+lado*(.36+.29*azar())
      const punta = paso(b,r+.11+azar()*.18,Math.max(2.85,y-.48-azar()*.66))
      const salir = radial(punta,a,.01,.34)
      if (ligero) {
        const nudo = cruz.map((v,j)=>(.6*v+.4*extremo[j]))
        tri(radial(nudo,b+1.57,.051,0),salir,radial(nudo,b-1.57,.051,0),corteza)
      } else for (let j=0;j<3;j++) tri(medio[j],salir,medio[(j+1)%3],vetas(j))
      brotes.push([punta,.51+.21*azar(),.4])
      const alto = paso(b,r*.73,Math.min(h-.4,y+.21-azar()*.44))
      // Unir el brote al eje que se dibuja en cada nivel de detalle.
      const eje=ligero ? cruz : codo
      const axila=extremo.map((v,j)=>.64*v+.36*eje[j])
      tri(radial(axila,b+1.57,.036,0),alto,radial(axila,b-1.57,.036,0),corteza)
      brotes.push([alto,.49+.17*azar(),.39])
    }
  }
  // Manchas de follaje plegadas y ramillas periféricas. Las puntas traseras
  // se acortan junto a la fachada. Se mantiene libre el paso bajo la copa.
  const podar = ([x,y,z]) => {
    const m = Math.max(1,Math.hypot(x,z)/1.899,-z/1.149)
    return [x/m,Math.max(2.26,y),z/m]
  }
  for (const [p,r,d] of brotes) {
    const a = giro*azar(), color = tono(hojas,.83+.22*azar()+.055*(p[1]-3))
    const extremo = (b,f,y)=>podar(radial(p,a+b,r*f,d*y))
    const centro = extremo(.15,.2,verdeClaro ? .91 : .67)
    const puntas = []
    for (let i=0;i<4;i++) {
      const b = i*giro/4
      const alto = (i%2===0 ? .18 : -.48) + .72*azar()-.39
      const largo = (verdeClaro ? .62 : .78)+.36*azar()
      puntas.push(extremo(b,largo,alto))
    }
    for (let i=0;i<4;i++) {
      const q = puntas[i], t = puntas[(i+1)%4]
      const k = i*giro/4
      const c = tono(color,[1.05,.89,.97,1.13][i])
      tri(q,centro,t,c)
      const flores = enFlor && i===0 && p[1]>3.3
      if (ligero) {
        if (!(i%2)) {
          const punta=extremo(k+.58,1.07,-.74)
          tri(q,t,punta,tono(c,.84))
          if (flores) tri(punta,extremo(k+.39,.96,-.39),extremo(k+.8,1,-.45),0xe7bb4c)
        }
        continue
      }
      // Cada borde termina en dos lóbulos de distinto largo. El entrante
      // deja pasar luz entre ramas y evita dibujar la copa como una esfera.
      const punta = extremo(k+.42,i%2 ? 1.17 : 1.04,-.63)
      const pliegue = extremo(k+.84,.63,-.48)
      const punta2 = extremo(k+1.14,i%2 ? .92 : 1.09,-.84)
      tri(q,t,pliegue,tono(c,.81))
      tri(q,pliegue,punta,tono(c,.96))
      tri(pliegue,t,punta2,tono(c,.88))
      if (flores) {
        const cima = extremo(k+.41,1.06,-.18)
        tri(punta,cima,extremo(k+.62,1.01,-.48),0xe9b638)
        tri(cima,punta,extremo(k+.25,.93,-.55),0xf5d267)
      }
    }
  }
}
