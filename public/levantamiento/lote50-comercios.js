// Revisión visual R-001. Las aristas proceden de las plantas ajustadas del
// mundo. Los vuelos, la modulación y los perfiles son aproximaciones gráficas.
// No se modifican plantas, aperturas de navegación ni volúmenes de colisión.
export function frente(g,[x,z],[X,Z],lado=1){
 const L=Math.hypot(X-x,Z-z), c=(X-x)/L, s=(Z-z)/L
 const p=(u,y,d)=>[x+c*u-lado*s*d,y,z+s*u+lado*c*d]
 const panel=(a,b,y,h,d,color)=>g.quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),color)
 const caja=(a,b,y,h,atras,d,color)=>g.caja(p((a+b)/2,(y+h)/2,(atras+d)/2),b-a,h-y,d-atras,color,Math.atan2(s,c))
 function trazo(a,y,b,h,w,d,color,apoyo){
  const r=w/(2*Math.hypot(b-a,h-y)),dx=(y-h)*r,dy=(b-a)*r
  const A=p(a+dx,y+dy,d), B=p(b+dx,h+dy,d), C=p(b-dx,h-dy,d), D=p(a-dx,y-dy,d)
  g.quad(A,B,C,D,color)
  if(apoyo!==undefined){
   g.quad(A,B,p(b+dx,h+dy,apoyo),p(a+dx,y+dy,apoyo),color)
   g.quad(D,C,p(b-dx,h-dy,apoyo),p(a-dx,y-dy,apoyo),color)
  }
 }
 return {p,L,panel,caja,trazo}
}

// Tiras caladas de la reja extensible. Recorte de las diagonales en el vano.
function reja(f,a,b,lo,hi,paso,d){
 for(const sentido of [1,-1]){
  const inicio=sentido===1?a:b, l=b-a
  for(let i=-Math.ceil((hi-lo)/paso);i<Math.ceil(l/paso);i++){
   const k=i*paso, m=Math.max(0,k),n=Math.min(l,k+(hi-lo)*.74)
   if(n>m+.03)f.trazo(inicio+sentido*m,lo+(m-k)/.74,inicio+sentido*n,lo+(n-k)/.74,.026,d,0x312e2b)
  }
 }
}

function esquina(g,movil){
 // 35 · C2-04. Fin de la arista 2, vuelta por las aristas casi colineales
 // 3–5 de Juan Álvarez. El paño clásico de Obregón termina en u=7.55.
 const vertice=[-10.4257512332,26.2818641861]
 const norte=frente(g,[1.5995,24.632],vertice)
 const f=frente(g,vertice,[-7.630818901,40.5437308151])
 const crema=0xd4c09e,luz=0xf1e4ce,ocre=0xad8b69,rojo=0x944137,metal=0x483d34
 const {p,caja,panel}=f
 // El plano labrado cubre las cuadrículas grandes de la primera versión.
 // Trapezoides alternos, con el canto inferior rehundido entre dos hileras.
 function celosia(a,b){
  caja(a,b,3.22,7.52,.02,.145,0x5c534a)
  const nx=Math.round((b-a)/(movil?.49:.34)), ny=movil?10:14
  const w=(b-a)/(nx+.5), h=4.3/ny
  for(let j=0;j<ny;j++){
   const y=3.22+j*h
   for(let i=0;i<nx;i++){
    const u=a+(i+(j%2)*.5+.5)*w
    const A=p(u-.34*w,y,.28), B=p(u+.34*w,y,.28)
    const C=p(u+.235*w,y+h,.23), D=p(u-.235*w,y+h,.23)
    g.quad(A,B,C,D,(i+2*j)%5?crema:luz)
    g.quad(A,B,p(u+.34*w,y,.145),p(u-.34*w,y,.145),ocre)
    if(!movil)g.quad(A,D,p(u-.235*w,y+h,.145),p(u-.34*w,y,.145),0xc0a27f)
   }
  }
  for(const x of [a,b])panel(x-.025,x+.025,3.22,7.52,.287,crema)
 }
 // Redibujar el macizo lateral y dejar el acceso enrejado en su sitio.
 caja(0,14.52,3.2,7.54,.01,.118,rojo)
 caja(2.85,6.33,.11,3.2,.01,.12,rojo)
 caja(7.66,14.52,.11,3.2,.01,.12,rojo)
 panel(6.33,7.66,2.74,3.2,.12,rojo)
 for(const [a,b] of [[.025,2.96],[6.33,8.35],[11.52,13.96]])celosia(a,b)
 caja(0,14.52,7.51,7.83,-.03,.33,crema)
 caja(0,14.52,5.25,5.42,.08,.36,crema)
 // Escaparate, zócalo y reflejos simplificados bajo la marquesina.
 panel(.06,2.86,.12,3.18,.13,0x344042)
 panel(.09,1.78,.36,2.72,.143,0x596363)
 panel(.09,1.78,.36,.83,.155,0x915346)
 panel(1.88,2.79,.32,2.72,.143,0x282d2f)
 panel(0,2.86,.11,.34,.205,luz)
 for(const x of [.05,1.82,2.82])caja(x-.04,x+.04,.14,3.2,0,.218,crema)
 panel(.05,2.82,2.67,2.76,.227,luz)
 reja(f,.05,2.82,.31,3.12,movil?.35:.25,.242)
 // Se conserva la orientación del otro escaparate en la vuelta a Obregón.
 reja(norte,8.09,11.59,.16,3.13,movil?.41:.27,.132)
 for(const x of [8.1,9.27,10.44,11.58])norte.caja(x-.04,x+.04,4.25,6.46,0,.166,crema)
 norte.caja(7.62,norte.L,6.45,6.63,0,.42,crema)
 norte.caja(7.62,norte.L,7.51,7.83,0,.33,crema)
 // Perfiles verticales del encuentro.
 caja(0,.086,3.21,7.52,-.045,.33,crema)
 norte.caja(norte.L-.095,norte.L,3.21,7.52,0,.32,crema)
 // Cortinas metálicas, juntas de chapa y herrajes. Sin convertir los
 // paramentos ciegos junto al escaparate en una serie de puertas.
 for(const [a,b,color] of [[8.36,10.85,0x873930],[11.68,13.98,0x4a4240]]){
  panel(a,b,.16,2.91,.147,color)
  for(let y=.22;y<2.88;y+=movil?.17:.115)panel(a,b,y,y+.028,.163,0x392e2b)
  for(const x of [a,b])panel(x-.04,x+.04,.15,3.09,.175,metal)
 }
 for(const x of [3.37,4.85,6.17,7.76,10.99])panel(x-.022,x+.022,.15,3.11,.177,0x813f35)
 // Canto continuo del volado con ménsulas, volviendo la esquina a inglete.
 const m=1.17
 caja(0,14.32,3.09,3.2,0,m,0xc8b89f)
 norte.caja(7.62,norte.L,3.09,3.2,0,m,0xc8b89f)
 // Intersección de los dos cantos exteriores a la distancia m.
 const [xn,,zn]=norte.p(norte.L,0,1), [xo,,zo]=p(0,0,1)
 const giro=(xn-vertice[0])*(xo-vertice[0])+(zn-vertice[1])*(zo-vertice[1])
 const esquinaToldo=(y,d)=>norte.p(norte.L+d*Math.sqrt((1-giro)/(1+giro)),y,d)
 for(const y of [7.51,7.83])g.quad(p(0,y,0),p(0,y,.33),esquinaToldo(y,.33),norte.p(norte.L,y,.33),crema)
 g.quad(p(0,7.51,.33),p(0,7.83,.33),esquinaToldo(7.83,.33),esquinaToldo(7.51,.33),crema)
 g.quad(norte.p(norte.L,7.51,.33),norte.p(norte.L,7.83,.33),esquinaToldo(7.83,.33),esquinaToldo(7.51,.33),crema)
 for(const y of [3.09,3.2])g.quad(p(0,y,0),p(0,y,m),esquinaToldo(y,m),norte.p(norte.L,y,m),0xc8b89f)
 g.quad(p(0,3.08,m),p(0,3.32,m),esquinaToldo(3.32,m),esquinaToldo(3.08,m),luz)
 g.quad(norte.p(norte.L,3.08,m),norte.p(norte.L,3.32,m),esquinaToldo(3.32,m),esquinaToldo(3.08,m),luz)
 panel(0,3.08,3.08,3.32,m+.01,luz)
 norte.panel(7.62,norte.L,3.08,3.32,m+.01,luz)
 for(const x of [2.84,6.24,8.43,11.35,14.2])g.viga(p(x,2.52,.116),p(x,3.1,1.05),.052,metal)
 // Equipos observados sobre la marquesina. Rejilla de ventilador estilizada.
 for(const x of [3.73,7.4,12.48]){
  caja(x-.47,x+.47,3.2,3.94,.16,.65,0xd5d2c7)
  g.tubo(p(x-.09,3.58,.65),p(x-.09,3.58,.675),.248,0x494544,movil?8:12)
  for(let j=-2;j<=2;j++)panel(x-.295,x+.115,3.57+j*.069,3.59+j*.069,.682,0xaca8a2)
 }
}

// 36 · ISC-58, la retícula del ala roja conserva sus cinco ejes existentes.
function alaRoja(g,movil){
 const z=-.166425+(2+56.9592)*(-8.066065+.166425)/(34.54488+56.9592)
 const {p,L,panel,caja,trazo}=frente(g,[2,z],[34.54488,-8.066065])
 const ancho=L/5, blanco=0xdbd7ce, granate=0x9d3940, hierro=0x302c2c
 caja(.07,L-.07,6.09,6.43,0,.26,blanco)
 caja(.07,L-.07,6.67,7.14,0,.225,blanco)
 for(let i=0;i<=5;i++){
  const eje=i*ancho
  const pilastra=(w,b,t,d,color)=>caja(Math.max(.01,eje-w),Math.min(eje+w,L-.01),b,t,0,d,color)
  pilastra(.38,.17,6.12,.236,blanco)
  pilastra(.52,.07,.48,.32,blanco)
  pilastra(.52,5.82,6.14,.324,blanco)
  if(i===5)break
  const x=eje+ancho/2, central=i===2, r=central?1.83:1.335
  const h=central?3.4:2.94, tope=central?6.11:4.96, exterior=central?2.85:2.11
  // Pechinas y marco alto alrededor del arco. Se mantienen el vidrio y la
  // profundidad originales dentro de la curva, con rejería radial al frente.
  for(const lado of [-1,1]){
   panel(x+lado*r,x+lado*exterior,.18,tope,.218,blanco)
   panel(x+lado*exterior,x+lado*(ancho/2-.38),.18,5.87,.12,granate)
  }
  if(!central)panel(x-exterior,x+exterior,.15,.57,.224,blanco)
  const n=movil?10:16
  const punto=(j,radio,d)=>p(x-radio*Math.cos(j*Math.PI/n),h+radio*Math.sin(j*Math.PI/n),d)
  for(let j=0;j<n;j++){
   const a=punto(j,r,.218),b=punto(j+1,r,.218)
   g.quad(a,b,[b[0],tope,b[2]],[a[0],tope,a[2]],blanco)
   g.quad(a,b,punto(j+1,r,-.105),punto(j,r,-.105),0xc5b9a8)
   if(j>0)trazo(x,h,x-r*Math.cos(j*Math.PI/n),h+r*Math.sin(j*Math.PI/n),.052,.195,hierro)
  }
  for(const s of [-1,1]){
   const a=x+s*r
   g.quad(p(a,.18,.218),p(a,h,.218),p(a,h,-.105),p(a,.18,-.105),0xbeaf9d)
  }
  const barras=central?4:movil?6:10
  for(let j=1;j<barras;j++){
   const u=x-r+2*r*j/barras
   panel(u-.033,u+.033,central?.25:.57,h,.19,hierro)
  }
  panel(x-r,x+r,h-.056,h+.043,.205,hierro)
  if(!central)panel(x-r,x+r,1.12,1.18,.206,hierro)
 }
}

// Contornos lineales de los fragmentos legibles en P06 y P06a.
// En el frente sur el eje local avanza hacia la izquierda del espectador.
const letras={
 A:['002440','1131'],C:['44040040'],D:['00043443413000'],E:['44040040','0242'],
 I:['0444','2420','0040'],L:['040040'],O:['0004444000'],P:['0004444202'],
 R:['0004444202','2240'],S:['440402424000'],Z:['04440040']
}
function leyenda(f,texto,x,y,t,d,color,apoyo){
 for(const letra of texto){
  for(const linea of letras[letra]||[]){
   for(let i=0;i<linea.length-2;i+=2){
    const u=j=>x-linea[i+j]*t*.175,v=j=>y+linea[i+j]*t*.25
    f.trazo(u(0),v(1),u(2),v(3),t*.13,d,color,apoyo)
   }
  }
  x-=letra===' '?t*.53:t*1.09
 }
}

function locales(g,movil){
 // 38 · C2-07, arista 0 tras JOIN_REVIEWS. Entre u=4.86 y 16.83 se
 // mantiene libre la casa intermedia de vano de arco y contramarcos.
 const f=frente(g,[21.544,22.551],[45.008,20.731],-1)
 const {p,caja,panel,trazo}=f
 const azul=0x264d84, blanco=0xf3e6cf, piedra=0x574941, hierro=0x272526
 // Tablero sobre la ventanilla corrida y cartel lateral. Se omiten los
 // datos de contacto y el texto menor, parcialmente velado en los panoramas.
 caja(.68,4.18,3.81,4.43,.06,.138,0xeeeae2)
 panel(.68,4.18,3.83,3.866,.152,azul)
 leyenda(f,'CALZADO PARA PIE',4.02,4.048,.185,.157,0x2b454d,movil?undefined:.136)
 caja(.091,.61,2.04,4.45,.055,.16,0xf1e9d6)
 panel(.096,.608,4.04,4.39,.175,0xcba449)
 for(const y of [2.27,2.6,3.05,3.53,3.87])panel(.135,.555,y,y+.064,.174,azul)
 // Bastidor hueco perpendicular a la pared junto al encuentro con la casa.
 const u=4.692
 for(const d of [.16,.98])g.viga(p(u,3.13,d),p(u,4.47,d),.045,hierro)
 for(const y of [3.14,3.71,4.46])g.viga(p(u,y,.04),p(u,y,1.0),.048,hierro)
 g.viga(p(u,2.84,.04),p(u,3.14,.91),.04,hierro)

 // Salmón. Las dos jambas tienen una cenefa azul y crema, con motivos
 // alternos simplificados. Los azulejos no copian un dibujo comercial.
 caja(22.99,23.48,.08,6.08,.01,.179,piedra)
 caja(20.63,22.63,3.07,3.61,.05,.184,piedra)
 caja(20.54,22.72,3.6,3.73,.05,.23,0x443a36)
 for(let j=1;j<7;j++){
  const x=20.81+1.66*j/7
  panel(x-.021,x+.021,.13,2.96,.107,hierro)
 }
 for(const x of [17.53,22.88]){
  caja(x-.193,x+.193,.33,5.94,.02,.19,blanco)
  for(let i=0;i<10;i++){
   const y=.62+i*.554
   const [fondo,tinta]=i%3?[blanco,azul]:[azul,blanco]
   panel(x-.19,x+.19,y-.263,y+.263,.205,fondo)
   if(i%2){
    g.quad(p(x-.155,y,.211),p(x,y+.202,.211),p(x+.155,y,.211),p(x,y-.202,.211),tinta)
    panel(x-.043,x+.043,y-.052,y+.052,.218,i%3?blanco:0xd99542)
   }else{
    for(const s of [-1,1])trazo(x-.122,y-.154*s,x+.122,y+.154*s,.083,.211,tinta)
    panel(x-.047,x+.047,y-.058,y+.058,.217,0xca8742)
   }
   if(!movil)for(const s of [-1,1])trazo(x-.154,y+s*.2,x+.154,y+s*.2,.028,.222,tinta)
  }
 }
 // Dos líneas de letras recortadas y emblema de cerámica junto a ellas.
 leyenda(f,'LA',21.99,5.11,.49,.134,hierro,movil?undefined:.04)
 leyenda(f,'CASA',22.12,4.36,.53,.134,hierro,movil?undefined:.04)
 function vasija(x,y,s){
  const punto=(a,b,d)=>p(x+a*s,y+b*s,d)
  g.quad(punto(-.28,.09,.14),punto(.28,.09,.14),punto(.45,.64,.14),punto(-.45,.64,.14),blanco)
  g.quad(punto(-.45,.64,.14),punto(.45,.64,.14),punto(.24,.89,.14),punto(-.24,.89,.14),blanco)
  for(const h of [.1,.63,.9])panel(x-.36*s,x+.36*s,y+h*s,y+(h+.074)*s,.152,azul)
  for(const j of [-1,0,1]){
   const a=j*.22
   g.quad(punto(a-.103,.4,.15),punto(a,.565,.15),punto(a+.103,.4,.15),punto(a,.235,.15),azul)
  }
 }
 vasija(19.34,4.46,1.21)
 vasija(18.38,4.32,.85)
}

export function dibujar(g,movil){
 esquina(g,movil)
 alaRoja(g,movil)
 locales(g,movil)
}
