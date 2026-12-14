// R-001, estado actual. Los rumbos se cruzan en las coordenadas del
// comparador. Estaciones de proyecto y proporciones gráficas, sin topografía.
// Los acabados se apoyan en las aristas de VISUAL_FIT. No cambian su planta.
export function dibujar(g,movil) {
  const acera=movil?.10:.09, calzada=movil?.05:.025, plaza=movil?0:-.025
  const lados=movil?7:12
  const metal=0x343637
  function bolardo(x,z,y,h=.8,r=.119){
    const punto=dy=>[x,y+dy,z]
    g.tubo(punto(0),punto(h),r,0x2e3132,lados)
    g.tubo(punto(h-.15),punto(h-.119),r+.004,0x827f76,lados)
    if(!movil)g.tubo(punto(0),punto(.048),r+.017,metal,lados)
  }

  // P01 y P01a. El poste cercano (columnas 190 y 345 sobre 2048)
  // se ajusta al interior de C08. El apoyo opuesto (995 y 924) a C01.
  // Sólo el vano visible, sin continuar la línea tras esos dos apoyos.
  const sur=[-88.53,30.62], norte=[-89.30,-19.25]
  const gris=0x979793, hierro=0x535a60
  for(const [x,z] of [sur,norte]){
    const p=(h,d=0)=>[x+d,h,z]
    g.tubo(p(acera),p(8.85),.164,gris,lados,.088)
    g.caja(p(8.18,.35),2.16,.10,.11,hierro)
    g.viga(p(7.83),p(8.17,.93),.055,hierro)
    g.tubo(p(6.78),p(6.97),.127,hierro,lados)
    for(const d of [-.56,.35,1.26])g.tubo(p(8.22,d),p(8.40,d),.052,0x6d6f6c,5)
    if(z>0){
      g.tubo(p(1.14),p(1.32),.166,0x8b806a,lados)
      g.tubo(p(4.65),p(4.74),.149,hierro,lados)
      g.viga(p(4.7),[x,4.84,z-.64],.072,hierro)
      g.viga([x,4.84,z-.64],[x,5.36,z-1.62],.072,hierro)
      g.viga([x,5.36,z-1.62],[x,5.36,z-2.08],.072,hierro)
      g.elipse([x,5.36,z-2.26],.16,.075,.35,0x4a5155,8,3)
      g.elipse([x,5.319,z-2.26],.121,.053,.29,0xcac7ae,6,3)
      if(!movil)for(let i=0;i<6;i++)g.caja(p(6.55+i*.085,.132),.092,.038,.33,metal)
    }
  }
  function vano(d,h,caida,ancho,color){
    const pasos=movil?10:17
    const p=t=>[sur[0]+d+(norte[0]-sur[0])*t,h-4*t*(1-t)*caida,sur[1]+(norte[1]-sur[1])*t]
    for(let i=0;i<pasos;i++){
      const a=p(i/pasos),b=p((i+1)/pasos)
      if(g.hilo){g.hilo(a,b,ancho,color);continue}
      // Dos cintas cruzadas evitan juntas oscuras y tapas interiores.
      for(const eje of [0,1]){
        const lado=(p,s)=>p.map((u,j)=>j===eje?u+s*ancho*.5:u)
        g.quad(lado(a,-1),lado(a,1),lado(b,1),lado(b,-1),color)
      }
    }
  }
  for(const d of [-.56,.35,1.26])vano(d,8.393,.76,.023,0x595d5e)
  vano(.095,6.92,1.03,.047,metal)
  vano(.112,6.77,1.26,.028,0x444549)

  // P04/P05, rumbos 56.8° y 314.65°. Peana clara escalonada con
  // molduras y silueta de bronce. Sin atribuir identidad ni inscripciones.
  const giro=-.076, c=Math.cos(giro), s=Math.sin(giro)
  const local=(u,h,v)=>[-4.88+u*c-v*s,plaza+h,7.72+u*s+v*c]
  const piedra=0xdad9d2
  function pieza(ancho,b,t,color){
    g.caja(local(0,(b+t)/2,0),ancho,t-b,ancho,color,giro)
  }
  pieza(5.26,0,.28,0xbdbdb8)
  pieza(5.32,.28,.34,piedra)
  pieza(2.95,.34,.55,0xbdbdb9)
  pieza(2.44,.55,.77,piedra)
  pieza(1.96,.77,.98,0xc9cac5)
  pieza(1.56,.98,1.19,piedra)
  pieza(1.24,1.19,1.3,0xb5b6b6)
  pieza(1.04,1.30,3.52,piedra)
  pieza(1.18,3.52,3.65,0xb0b3b1)
  pieza(1.10,3.65,3.78,piedra)
  pieza(1.31,3.78,3.95,0xc6c9c6)
  pieza(1.39,3.95,4.04,0xe5e3da)
  pieza(.81,4.04,4.12,0x515453)
  for(const j of [-1,1]){
    g.caja(local(j*.537,2.43,0),.044,1.96,.61,0xbfc2bf,giro)
    g.caja(local(0,2.43,j*.537),.61,1.96,.044,0xbfc2bf,giro)
    if(!movil){
      for(let i=-2;i<=2;i++){
        g.caja(local(i*.92,.14,j*2.631),.012,.275,.005,0x848984,giro)
        g.caja(local(j*2.631,.14,i*.92),.005,.275,.012,0x848984,giro)
      }
    }
  }
  const bronce=0x37474b, oscuro=0x263638
  for(const j of [-1,1]){
    g.elipse(local(j*.155,4.18,j*.085+.054),.109,.083,.199,oscuro,6,3)
    g.tubo(local(j*.155,4.20,j*.085),local(j*.12,4.72,0),.082,bronce,lados,.12)
  }
  // Perfil en secciones ovaladas de la levita, con el faldón abierto.
  let previo
  for(const [h,rx,rz,v] of [[4.46,.46,.335,-.064],[4.59,.43,.34,-.071],[5.35,.296,.19,0],
    [5.61,.283,.21,0],[5.93,.369,.205,.025],[6.02,.267,.188,.025],[6.08,.125,.13,.031]]){
    const n=movil?10:16
    const aro=Array.from({length:n},(_,i)=>{
      const a=2*Math.PI*i/n,pliegue=1+(i%2?1:-1)*(h<5?.078:.018)
      return local(rx*Math.cos(a)*pliegue,h,v+rz*Math.sin(a)*pliegue)
    })
    if(previo)for(let i=0;i<n;i++){
      const j=(i+1)%n
      g.quad(previo[i],aro[i],aro[j],previo[j],i%3===1?0x3f5051:bronce)
    }
    previo=aro
  }
  g.tubo(local(0,6,.03),local(-.018,6.25,.05),.105,oscuro,lados)
  g.elipse(local(-.044,6.32,.067),.165,.219,.178,bronce,lados,5)
  g.elipse(local(-.018,6.422,.015),.166,.126,.174,oscuro,lados,4)
  for(const j of [-1,1]){
    const hombro=local(j*.303,5.88,.032)
    const codo=local(j*.427,5.48,j>0?-.026:.122)
    const mano=local(j*(j>0?.395:.29),j>0?5.15:5.32,j>0?.103:.261)
    g.tubo(hombro,codo,.119,bronce,lados,.093)
    g.tubo(codo,mano,.094,bronce,lados,.078)
    g.elipse(mano,.081,.097,.073,oscuro,6,3)
  }
  for(const x of [-3,3]){
    const [u,y,v]=local(x,0,3.1)
    bolardo(u,v,y,.91,.096)
  }

  acabados(g,acera,calzada,bolardo)
}

// Láminas de acabado con separaciones milimétricas para evitar parpadeos
// sobre los dos niveles de detalle. El eje v=0 sigue la arista de banqueta.
function acabados(g,acera,calzada,bolardo){
  const paño=(eje,x1,x2,v1,v2,y,k)=>{
    const p=(x,v)=>[x,y,eje(x)+v]
    g.quad(p(x1,v1),p(x1,v2),p(x2,v2),p(x2,v1),k)
  }
  function canto(eje,a,b,k){
    paño(eje,a,b,-.019,.114,acera+.007,k)
    g.quad([a,acera+.007,eje(a)-.019],[b,acera+.007,eje(b)-.019],
           [b,calzada,eje(b)-.019],[a,calzada,eje(a)-.019],k)
  }
  // Cruce de P01a. Pieza oscura antes del asfalto liso, brocal
  // circular y canto rojizo de P01 al pie del poste. Bordes C08.
  const oeste=x=>29.877-.07278*(x+92.492)
  canto(oeste,-92.42,-87.7,0x945850)
  canto(oeste,-87.7,-86.2,0x91665c)
  const cruce=x=>25.24-.073*(x+78)
  paño(cruce,-81.6,-76.35,-3.52,3.52,calzada+.006,0x6c6866)
  for(let j=-14;j<=13;j++){
    paño(cruce,-81.6,-76.35,j*.25-.008,j*.25+.008,calzada+.009,0x575657)
    const x=-81.6+.25*((j*13+189)%21)
    paño(cruce,x,x+.25,j*.25+.009,j*.25+.24,calzada+.008,j%2?0x646262:0x746f6a)
  }
  for(let j=0;j<=21;j++)paño(cruce,-81.6+j*.25,-81.587+j*.25,-3.52,3.52,calzada+.010,0x525151)
  // Registro visto en columnas 1630 de P01 y 250 de P01a.
  const tapa=y=>[-80.018,y,28.087]
  g.tubo(tapa(calzada+.008),tapa(calzada+.016),.422,0x565554,14)
  g.tubo(tapa(calzada+.016),tapa(calzada+.021),.344,0x70716d,14)
  g.tubo(tapa(calzada+.021),tapa(calzada+.024),.286,0x626460,14)
  for(let i=-2;i<=2;i++){
    const a=-80.018+i*.084,b=.22-.022*Math.abs(i)
    paño(()=>28.087,a-.008,a+.008,-b,b,calzada+.026,0x494b49)
  }

  // Salida de Juan Álvarez, P04a. Dos aristas contiguas, acera C08
  // y andador C08-peatonal. El paño de concreto y la hilera negra
  // siguen el quiebre real de la malla, sin escalón en la boca.
  const paso=x=>24.517-.14393*(x+18.842)
  for(const [eje,a,b] of [[oeste,-24.1,-18.842],[paso,-18.842,-11.5]]){
    paño(eje,a,b,.03,1.32,acera+.007,0xd3cdbf)
    paño(eje,a,b,.034,.182,acera+.010,0xbab5a8)
    paño(eje,a,b,1.059,1.103,acera+.010,0xa39d91)
    for(let i=Math.ceil(a);i<b;i++)paño(eje,i,i+.015,.03,1.32,acera+.012,0xa9a599)
  }
  for(const x of [-20.54,-19.47,-18.53,-17.57,-16.43,-15.31,-14.23,-13.15,-12.07]){
    bolardo(x,(x< -18.842?oeste:paso)(x)+.308,acera+.007,.776,.115)
  }

  // Obregón, frente de C2-04 y encuentro con C2-06. En P05 se ve el
  // canto amarillo; en P05a la banda ocre de la acera hacia el este.
  const este=x=>22.512-.08294*(x+.217)
  canto(este,-7.05,1.16,0xe2ab26)
  canto(este,1.16,2.92,0xd19e2d)
  paño(este,3.17,16.7,.081,1.76,acera+.007,0xb08e72)
  for(let i=0;i<=4;i++)paño(este,3.17,16.7,.10+.41*i,.12+.41*i,acera+.010,0x826e5f)
  for(let x=3.29;x<16.65;x+=.46)paño(este,x,x+.018,.081,1.76,acera+.012,0x887561)
  // Banda central ya modulada en suelo-pac. Sólo se marca su cambio
  // a la franja de rodadura y el enlace adoquinado que cruza P05a.
  const centro=x=>19.16-.08*x
  paño(centro,-4.1,20.5,1.649,1.72,calzada+.006,0x535457)
  paño(centro,11.38,17.92,1.72,3.18,calzada+.006,0x6e706e)
  for(let i=0;i<7;i++)paño(centro,11.38,17.92,1.74+.235*i,1.756+.235*i,calzada+.010,0x5a5b5a)
  for(let x=11.4;x<17.92;x+=.26)paño(centro,x,x+.017,1.72,3.18,calzada+.012,0x565755)
}
