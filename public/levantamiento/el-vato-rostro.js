// El Bato del manual de Amalaya. Secciones en mm, frente hacia −Z.
// La cabeza completa comparte el material y la llamada de dibujo del personaje.
export function rostro(g) {
  const {sin,cos,abs,sqrt,PI,max,min,exp} = Math
  const tau = 2*PI
  const clip = x => min(1,max(0,x))
  const sub = (a,b) => a.map((x,i)=>x-b[i])
  const cruz = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a]
  const unit = a => {const d=Math.hypot(...a)||1;return a.map(x=>x/d)}
  function mezcla(a,b,t) {
    return [16,8,0].reduce((rgb,n)=>rgb | Math.round((a>>n&255)*(1-t)+(b>>n&255)*t)<<n,0)
  }
  const tono = (hex,f) => [16,8,0].reduce((h,n)=>h | min(255,max(0,Math.round(((hex>>n)&255)*f)))<<n,0)
  function leer(tabla, y) {
    let i=1
    while(i<tabla.length-1 && tabla[i][0]<y)i++
    const a=tabla[i-1], b=tabla[i], f=clip((y-a[0])/(b[0]-a[0]))
    return a.slice(1).map((v,j)=>v+f*(b[j+1]-v))
  }
  // Las superficies cerradas comparten normales en la costura. La orientación
  // de cada parche se determina desde el exterior, incluso en el lado reflejado.
  function malla(n,m,pos,color,exterior,cerrada=false) {
    const filas=[]
    for (let j=0;j<=m;j++) {
      const fila=[]
      for (let i=0;i<=n;i++) {
        const u=i/n,v=j/m,p=pos(u,v)
        // Cuantizar antes de calcular las normales evita caras de área cero al subir la malla.
        fila.push({p:p.map(x=>Math.fround(x*.001)),c:typeof color==='function'?color(u,v,p):color})
      }
      filas.push(fila)
    }
    for (let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const fila=filas[j], a=fila[i]
      const dx=sub(fila[i===n&&cerrada?1:min(n,i+1)].p,fila[i===0&&cerrada?n-1:max(i-1,0)].p)
      const dy=sub(filas[min(m,j+1)][i].p,filas[max(j-1,0)][i].p)
      let normal=unit(cruz(dx,dy))
      const fuera=typeof exterior==='function'?exterior(i/n,j/m,a.p):exterior
      if(!normal.some(Boolean))normal=unit(fuera)
      if(normal.reduce((s,x,k)=>s+x*fuera[k],0)<0)normal=normal.map(x=>-x)
      a.normal=normal
    }
    function cara(a,b,c) {
      const n=cruz(sub(b.p,a.p),sub(c.p,a.p))
      if(Math.hypot(...n)<1e-12)return
      if(n.reduce((s,x,k)=>s+x*(a.normal[k]+b.normal[k]+c.normal[k]),0)<0)[b,c]=[c,b]
      g.tri(a.p,b.p,c.p,[a.c,b.c,c.c],a.normal,b.normal,c.normal)
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=filas[j],b=filas[j+1]
      cara(a[i],a[i+1],b[i]);cara(b[i],a[i+1],b[i+1])
    }
  }
  const frente=[0,0,-1]
  function ovo(x,y,z,w,h,d,color,n=10,m=6) {
    malla(n,m,(u,v)=>{
      const a=v*PI-PI/2,t=u*tau
      return [x+w*cos(a)*sin(t),y+h*sin(a),z-d*cos(a)*cos(t)]
    },color,(u,v)=>[sin(u*tau)*sin(PI*v),-cos(PI*v),-cos(u*tau)*sin(PI*v)],true)
  }
  const craneo=[
    [-116,.01,-69,-68.99],[-114,18,-80,-49],[-108,32,-87,-24],
    [-98,48,-89,7],[-82,63,-88,41],[-65,71,-92,61],
    [-46,74,-92,76],[-30,77,-92,88],[-17,78,-87,96],
    [-4,77,-85,100],[9,77,-88,102],[20,77,-92,103],
    [41,78,-91,102],[62,77,-85,98],[78,72,-73,88],
    [95,60,-59,74],[109,39,-36,53],[117,.01,6,6.01]
  ]
  function piel(x,y) {
    const [r,z,b]=leer(craneo,y),c=(z+b)*.5*clip((-y-48)/34)
    const ojo=exp(-(((abs(x)-33)/22)**2+((y+2)/13)**2))
    return c+(z-c)*sqrt(max(0,1-abs(x/r)**2.52))+2.5*ojo
  }
  function casco(t,y) {
    const [w,z,f]=leer(craneo,y),x=w*sin(t),c=(z+f)*.5*clip((-y-48)/34)
    return [x,y,cos(t)>0?piel(x,y):c-cos(t)*(f-c)]
  }
  const exteriorCabeza=(u,v,p)=>[p[0],p[1]*.66,p[2]]
  malla(40,craneo.length-1,(u,v)=>casco((u-.5)*tau,craneo[Math.round(v*(craneo.length-1))][0]),(u,v,[x,y,z])=>{
    const rubor=z<0?exp(-(((abs(x)-43)/24)**2+((y+30)/18)**2)):0
    const sombra=z<0?exp(-(((abs(x)-33)/23)**2+((y-3)/10)**2)):0
    return tono(mezcla(0xf2ae79,0xf9916a,rubor),1-.16*sombra-.22*clip((y-40)/38)-.22*clip((z+35)/90)-.06*clip((-y-83)/35))
  },exteriorCabeza,true)

  for (const s of [-1,1]) {
    // Hélix, concha y lóbulo
    ovo(s*78,-13,1,15,24,12,(u,v)=>tono(0xe49663,.92+.13*abs(sin(u*tau))+.04*sin(v*PI)),12,8)
    malla(15,3,(u,v)=>{
      const a=PI*(u*1.41-.34),r=1-v*.44
      return [s*(78+r*14*cos(a)),-11+r*21*sin(a),6+6*sin(v*PI*.74)]
    },(u,v)=>tono(0xef9e6a,1.02-.14*v),[0,0,1])
    ovo(s*81,-12,-7.5,9,16,4,0xb05d40)
    ovo(s*78,-17,-10.8,5,7,3.7,0xe5935f,7,5)
    malla(13,3,(u,v)=>{
      const a=PI*(u*1.54-.44),r=1-v*.34
      return [s*(78+r*13*cos(a)),-10+r*19*sin(a),-8-4*sin(v*PI)]
    },0xf0a973,frente)
    // Cejas arqueadas y párpados que siguen la convexidad del pómulo
    malla(12,4,(u,v)=>{
      const x=s*(12+50*u), h=(1-u**2)**.5
      const y=17.8+sin(PI*u)*7.3-6*u+11*(v-.5)*h*(.4+.6*clip(10*u))+s*1.4
      return [x,y,piel(x,y)-1.3-3*sin(PI*v)*h]
    },(u,v)=>tono(0x382019,1+.22*v),frente)
    const borde=(t,alto)=>-4.3+t*1.1+(alto?7.8:-4.45)*(1-t*t)
    const ojoZ=(x,y)=>piel(x,y)-1.25-3.45*max(0,1-((abs(x)-32)/18)**2-((y+5)/13)**2)
    malla(14,5,(u,v)=>{
      const x=s*(14+36*u),t=u*2-1,y=borde(t,false)+(borde(t,true)-borde(t,false))*v
      return [x,y,ojoZ(x,y)]
    },(u,v)=>tono(0xffeed4,.82+.18*sin(PI*u)*sin(PI*v)),frente)
    for (const alto of [true,false]) {
      malla(14,5,(u,v)=>{
        const x=s*(14+36*u),t=2*u-1,y0=borde(t,alto)
        const y=y0+(alto?9:-10)*v*(1-t*t)
        return [x,y,piel(x,y)+(1-v)**(alto?1:2.2)*(ojoZ(x,y0)-piel(x,y0)-.3)-(alto?1.15:.32)*sin(PI*v)-.1]
      },(u,v)=>alto&&v<.12?0x48211b:tono(0xf2ad79,1-.17*v*(alto?1:0)+.04*(alto?0:1)*(1-v)),frente)
    }
    malla(16,5,(u,v)=>{
      const r=[.01,.4,.59,.73,.86,1][Math.round(v*5)]
      const x=s*(31+7.3*r*cos(tau*u)), y=-3.1+7.2*r*sin(tau*u)
      return [x,max(borde((abs(x)-32)/18,false),min(y,borde((abs(x)-32)/18,true))),ojoZ(x,y)-1.15+.8*r*r]
    },(u,v)=>v<.55?0x211516:v>.9?0x3a1f1b:tono(0x754223,1-.42*sin(tau*u)),frente,true)
    const x=31*s+2.15
    ovo(x,-1.5,ojoZ(x,-1.5)-1.2,1.47,1.52,.85,0xfff3d9,7,4)
  }
  // Dorso nasal y alas
  const nariz=[[-47,7,-92],[-44,10,-101],[-40,12,-110],[-36,13,-113],[-32,13,-112],[-27,12,-108],[-15,13,-100],[0,14,-94],[10,16,-91],[15,17,-90]]
  malla(12,nariz.length-1,(u,v)=>{
    const [y,w,z]=nariz[Math.round(v*(nariz.length-1))],t=2*u-1,x=t*w
    return [x,y,z+(piel(x,y)-z)*(1-cos(PI*t))*.5+.18]
  },(u,v)=>tono(0xf3ac76,.76+.24*clip(v*4)-.15*clip((v-.73)/.27)),frente)
  for(const s of [-1,1]){
    ovo(10*s,-39,-95.5,6.4,5.8,7.6,0xe69a68,9,5)
    ovo(8*s,-42.6,-102,3.3,1.58,2.3,0x8e432b,8,4)
  }

  // Sonrisa en arcos sobre la mandíbula, con comisuras elevadas.
  malla(22,9,(u,v)=>{
    const t=2*u-1,h=(1-t*t)**.8,x=32*t
    const y=-58+1.5*t-h*[24,22,19,16,13,11,10,5,3,.4][Math.round(v*9)]
    return [x,y,piel(x,y)-.5-[0,3,3.6,2,2,2,2,2,3,0][Math.round(v*9)]*h]
  },(u,v)=>[0xecaa71,0xcd7656,0xaf5442,0x80342c,0x481b19,0x411a18,0xfbe9cd,0xffefd7,0xa54f39,0xe29b6a][Math.round(v*9)],frente)

  for(const s of [-1,1]) {
    malla(8,2,(u,v)=>{
      const x=s*(29+6*sin(u*2.14)+1.45*v*sin(u*PI)),y=-54-11*u
      return [x,y,piel(x,y)-.42]
    },(u,v)=>mezcla(0xf2ae79,0xb76242,sin(PI*v)*sin(PI*u)),frente)
  }

  // Degradado corto en la nuca, recorte sobre la oreja y raya lateral.
  // La línea de implantación pasa por las sienes hasta el remolino de la coronilla.
  const linea=[
    [0,60],[.45,65],[.68,74],[.98,61],[1.12,50],[1.2,31],
    [1.29,-14],[1.38,-11],[1.46,11],[1.61,15],[1.76,9],
    [1.85,-8],[1.97,-33],[2.15,-48],[2.6,-51],[PI,-55]
  ]
  function pelo(t,v,extra=0){
    const [raiz]=leer(linea,abs(t)),inicio=raiz-(t<0?7:0)*clip((1.27-abs(t))*2)
    const y=inicio+(117-inicio)*v
    const [x,,z]=casco(t,y)
    const f=clip((y-17)/88)
    const relieve=sin(t*15+v*6)+.5*sin(t*23+v*11)
    const ancho=.85+clip(v*9)*(3.3+6*f+.65*relieve*f)+extra
    const r=1+ancho/78
    return [x*r-7*f*f,y+f*f*(14-.12*z)+.5*relieve*f+extra*f,z*r]
  }
  function tinte(t,v,y){
    const f=clip((y-18)/70)
    const mechon=.8*sin(t*15+v*6)+.45*sin(t*23+v*11)+.19*cos(t*37+v*13)
    const base=mezcla(0xaa6c4b,0x301814,clip((y+56)/65)**.74)
    return tono(base,1+.38*f+.13*mechon*(.52+.48*f))
  }
  const angulos=[0,.21,.45,.62,.68,.85,.98,1.12,1.2,1.24,1.29,1.34,1.38,1.46,1.61,1.76,1.85,1.97,2.15,2.34,2.53,2.7,2.84,2.99,PI]
  const vuelta=[...angulos.slice(1).reverse().map(x=>-x),...angulos]
  const tDe=u=>vuelta[Math.round(u*(vuelta.length-1))]
  const altura=[0,.04,.1,.17,.26,.36,.46,.56,.65,.73,.80,.86,.91,.95,.98,1]
  const vDe=v=>altura[Math.round(v*(altura.length-1))]
  malla(vuelta.length-1,altura.length-1,(u,v)=>pelo(tDe(u),vDe(v)),
    (u,v,[,y])=>tinte(tDe(u),vDe(v),y),exteriorCabeza,true)

  // Los mechones principales tienen volumen incluso vistos desde arriba.
  // Cada sección indica x, y, z, altura y profundidad de media elipse.
  function onda(tabla,col,n=14) {
    malla(n,tabla.length-1,(u,v)=>{
      const [x,y,z,h,d]=tabla[Math.round(v*(tabla.length-1))],a=tau*u+.7*v
      const r=1+.036*sin(tau*7*u+v*.5)*sin(PI*v)
      return [x,y+r*h*sin(a),z-r*d*cos(a)]
    },(u,v)=>tono(col,.98+.17*sin(tau*u+.7*v)+.15*sin(7*tau*u+v*.5)+.11*v),
    (u,v)=>[2*v-1,sin(tau*u+.7*v),-cos(tau*u+.7*v)],true)
  }
  onda([
    [-86,63,-21,.2,.2],[-85,67,-22,11,15],[-83,71,-24,17,24],[-76,81,-30,26,38],
    [-60,91,-35,35,49],[-32,101,-37,39,54],[-7,111,-37,39,53],
    [16,116,-36,37,52],[32,115,-35,34,47],[49,108,-34,27,39],
    [58,100,-37,15,23],[61,89,-38,1,1]
  ],0x3c211b,28)
  onda([
    [-81,65,-39,.2,.2],[-78,69,-45,11,15],[-73,71,-51,16,25],[-55,78,-59,23,30],
    [-34,86,-66,27,33],[-8,95,-70,29,34],[16,105,-69,33,35],
    [33,112,-66,36,37],[44,115,-63,32,34],[54,115,-59,26,28],
    [63,111,-56,16,19],[66,108,-53,10,13],[67,105,-50,.2,.2]
  ],0x43251f,30)
  onda([
    [-64,65,-58,1,1],[-52,68,-70,10,17],[-30,70,-81,14,19],
    [-10,75,-87,16,20],[12,82,-88,18,19],[27,90,-86,19,18],
    [39,97,-83,17,17],[46,101,-80,11,11],[51,108,-77,1,1]
  ],0x38201a,24)
  onda([
    [37,82,-56,.2,.2],[52,80,-50,17,24],[66,76,-41,22,30],
    [77,70,-31,23,29],[83,65,-23,18,24],[87,61,-21,9,13],[88,58,-20,.2,.2]
  ],0x382019,20)
  onda([
    [-63,92,-28,1,1],[-47,102,-28,23,35],[-18,119,-32,30,41],
    [3,126,-36,31,43],[23,130,-41,31,42],[39,128,-45,28,39],
    [55,118,-45,20,32],[61,103,-45,1,1]
  ],0x41251e,24)

  // Grupos cortos peinados hacia atrás, visibles desde la cámara de caminata.
  for (const s of [-1,1]) for(let i=0;i<11;i++){
    const base=1.19+i*.182, longitud=.43*sin((base-1.12)*1.58)+.14*s
    malla(4,9,(u,v)=>{
      const t=s*(base+sin(v*2.7)*longitud+(u-.5)*.21*sin(v*PI)**.55)
      const f=.26+.048*cos(i*2.6)+.63*v
      return pelo(t>PI?t-tau:t<-PI?t+tau:t,f,(.4+3.1*sin(PI*u))*sin(PI*v)**.74)
    },(u,v,p)=>tono(0x3b221d,.72+.28*sin(PI*u)+.19*sin(PI*v)+.075*sin(i*5)+.15*clip((p[1]-90)/31)+.16*clip((10-p[1])/18)),exteriorCabeza)
  }
}
