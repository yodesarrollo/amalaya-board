// R-001 · vistas oblicuas desde Obregón. Apliques de presentación sobre
// los ejes existentes. Las profundidades y tonos son interpretaciones.
// No se añaden recintos, cierres entre edificios ni geometría de colisión.
const cal=0xf1e7d2,marfil=0xe4d8bb,cantera=0xbba994,forja=0x534f46
function frente(g,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L
 const p=(x,y,d)=>[a[0]+x*ux-d*uz,y,a[1]+x*uz+d*ux]
 const plano=(x,X,y,Y,d,c)=>g.quad(p(x,y,d),p(X,y,d),p(X,Y,d),p(x,Y,d),c)
 const bloque=(x,w,y,Y,d,D,c)=>g.caja(p(x,(y+Y)/2,(d+D)/2),w,Y-y,D-d,c,Math.atan2(dz,dx))
 // Moldura curva de medio punto con intradós. La parte interior se deja abierta.
 function arco(x,y,r,w,d,D,color,n){
  const v=(i,R,z)=>p(x-R*Math.cos(i*Math.PI/n),y+R*Math.sin(i*Math.PI/n),z)
  for(let j=0;j<n;j++){
   const a=v(j,r,D),b=v(j+1,r,D)
   g.quad(a,b,v(j+1,r+w,D),v(j,r+w,D),color)
   g.quad(a,v(j,r,d),v(j+1,r,d),b,cantera)
   if(w>.1)g.quad(v(j,r+w,D),v(j+1,r+w,D),v(j+1,r+w,0),v(j,r+w,0),marfil)
  }
 }
 return {L,p,plano,bloque,arco}
}

// B1-07 · c01-09-data.js, tres secciones de casetas alrededor de la entrada.
// El LOD lleva los paños ciegos, pero pierde las rejas y el contraste del acceso.
function caseta(g,movil){
 const salmon=0xcd9179,rosa=0xb47860
 const sur=frente(g,[-97.4,9],[-89.4,8.9])
 const este=frente(g,[-89.4,8.9],[-89.4,1.6])
 const corta=frente(g,[-100,9.2],[-97.4,9])
 // Al otro lado de la entrada, prolongar el acabado del acceso hasta
 // las dos aristas de la caseta poniente. No tender cubierta sobre el paso.
 const pon=frente(g,[-111,11.6],[-106.6,11.3])
 const vuelta=frente(g,[-106.6,11.3],[-106.7,8.6])
 const puerta=pon.L/2
 pon.plano(0,puerta-.51,.05,4.05,.037,salmon)
 pon.plano(puerta+.51,pon.L,.05,4.05,.037,salmon)
 pon.plano(puerta-.51,puerta+.51,2.46,4.05,.037,salmon)
 pon.arco(puerta,2.06,.50,.105,0,.14,cal,movil?6:10)
 for(const s of [-1,1])pon.bloque(puerta+s*.552,.105,.08,2.06,0,.14,cal)
 vuelta.plano(0,vuelta.L,.05,4.05,.04,rosa)
 for(const paño of [pon,vuelta])paño.bloque(paño.L/2,paño.L,3.87,4.05,0,.17,cal)
 // P01 y P01a. Trabe entre las jambas existentes, sin losa sobre el patio.
 const paso=frente(g,[-106.70,9.31],[-99.96,9.19])
 paso.bloque(paso.L/2,paso.L,3.12,3.87,-.36,.12,salmon)
 paso.bloque(paso.L/2,paso.L,3.87,4.05,-.37,.17,cal)
 vuelta.bloque(1.05,2.1,3.12,3.23,.04,.2,rosa)
 // El vano de la caseta corta conserva su ancho y un único hueco de sombra.
 const x=corta.L/2
 corta.plano(0,x-.58,.05,4.05,.04,salmon)
 corta.plano(x+.58,corta.L,.05,4.05,.04,salmon)
 corta.plano(x-.58,x+.58,2.58,4.05,.04,salmon)
 corta.plano(x-.58,x+.58,.05,1.02,.04,rosa)
 corta.arco(x,2.17,.54,.115,.04,.16,cal,movil?6:10)
 for(const s of [-1,1])corta.bloque(x+s*.605,.13,.09,2.17,0,.16,cal)
 corta.plano(x-.54,x+.54,1.02,1.16,.07,marfil)
 corta.bloque(x,corta.L,3.87,4.05,0,.17,cal)
 // Bajo el dintel salmón corrido, dos paños altos y tres cortos (P01).
 sur.bloque(2.49,4.98,3.04,3.86,.05,.28,salmon)
 sur.plano(.04,2.66,1.97,3.04,.105,rosa)
 sur.plano(.04,.79,.1,1.97,.105,rosa)
 sur.plano(1.21,2.66,.1,1.97,.105,rosa)
 for(const [e,w,Y] of [[1.46,.83,2.95],[2.52,.69,2.95],[3.36,.54,2.77],[4.12,.54,2.77],[5.02,.54,2.77]]){
  const c=sur.L-e,r=w/2
  sur.arco(c,Y-r,r,.075,.09,.156,salmon,movil?4:7)
  for(const s of [-1,1])sur.plano(c+s*r,c+s*(r+.075),e>3?.93:.11,Y-r,.156,salmon)
 }
 sur.plano(2.67,4.96,.82,.925,.114,rosa)
 // Coser los paños que en la simplificación quedaban del color de la
 // base, respetando los intervalos de los cinco arcos ciegos.
 if(movil){
  const l=sur.L
  sur.plano(4.96,l,3.02,3.9,.108,salmon)
  for(const [a,b] of [[0,1.04],[1.88,2.17],[2.87,3.08],[3.64,3.84],[4.4,4.74]]){
   sur.plano(l-b,l-a,a<2.87?.06:.93,3.02,.11,a<2.87?salmon:rosa)
  }
 }
 // El hueco inferior cambia entre P01 y P01a. Conservar el cierre de la ficha.
 sur.bloque(sur.L/2,sur.L,3.9,4.05,.035,.17,cal)
 este.bloque(este.L/2,este.L,3.9,4.05,.035,.17,cal)
 // Sólo los cinco vanos ya anclados en el costado. No extender la barda
 // sobre la franja incierta que se ve al fondo del estacionamiento.
 for(const c of [.61,1.72,3.08,4.46,5.93]){
  const hierro=0x726f63
  if(movil){
   for(const j of [-1,0,1])este.plano(c+j*.175-.021,c+j*.175+.021,.17,2.82,.119,hierro)
   for(let j=0;j<8;j++)este.plano(c-.34,c+.34,.38+j*.32,.425+j*.32,.13,hierro)
  }
  este.arco(c,2.55,.34,.085,.097,.155,salmon,movil?4:8)
  for(const s of [-1,1])este.plano(c+s*.34,c+s*.425,.17,2.55,.155,salmon)
 }
}

// ISC-58 · los dos tramos de cuadra-detail-data.js. La hilera alta del
// poniente se conserva de la ficha, aunque en estas tomas queda tras las copas.
function instituto(g,movil){
 const z=x=>-.166425-(x+56.9592)*7.89964/91.50408
 const o=frente(g,[-56.9592,z(-56.9592)],[-25,z(-25)])
 const m=frente(g,[-25,z(-25)],[2,z(2)])
 const n=movil?8:14
 for(let i=0;i<5;i++){
  const x=o.L*(i+.5)/5
  // Arranque y radio del muro original. Antepecho bajo, herrería en
  // abanico y rejas verticales separadas del cierre oscuro que ya existe.
  o.arco(x,2.65,1.70,.245,0,.22,cal,movil?6:n)
  for(const s of [-1,1]){
   o.bloque(x+s*1.83,.26,.09,2.65,0,.22,cal)
   o.plano(x+s*1.61,x+s*1.99,2.49,2.68,.235,marfil)
  }
  if(i>=3){
   o.bloque(x,3.4,.25,.94,-.05,.09,0xd59f82)
   o.bloque(x,3.47,.94,1.1,-.05,.15,cal)
  }
  o.plano(x-1.7,x+1.7,2.6,2.71,.146,cantera)
  if(movil)for(let k=-4;k<=4;k++){
   const u=x+k*.355
   o.plano(u-.027,u+.027,i>=3?1.1:.25,2.63,.14,0xa39980)
  }
  for(let k=1;k<8;k++){
   const t=k*Math.PI/8,dx=Math.cos(t),dy=Math.sin(t)
   const q=(r,s)=>o.p(x+r*dx-s*dy,2.65+r*dy+s*dx,.15)
   g.quad(q(.1,-.028),q(1.69,-.028),q(1.69,.028),q(.1,.028),0xb2a487)
  }
  // C30, Obregón 58. Segundo nivel con barandal y dos fondos
  // claros al oriente. Aplicar el color detrás del barandal ya existente.
  const t=movil?6:12,tono=i===3?0xd29c82:cal
  const v=(j,r,d)=>o.p(x-r*Math.cos(j*Math.PI/t),7.25+r*Math.sin(j*Math.PI/t),d)
  for(let j=0;j<t;j++){
   g.quad(v(j,1.7,.115),v(j+1,1.7,.115),v(j+1,1.88,.115),v(j,1.88,.115),cal)
   if(i>=3)g.tri(o.p(x,7.25,-.06),v(j,1.7,-.06),v(j+1,1.7,-.06),tono)
  }
  for(const s of [-1,1])o.plano(x+s*1.70,x+s*1.88,6.65,7.25,.115,cal)
  if(i>=3)o.plano(x-1.7,x+1.7,6.65,7.25,-.06,tono)
  // La balaustrada está en la malla completa del modelo.
  if(movil)for(let k=-4;k<=4;k++){
   const u=x+.37*k
   o.plano(u-.045,u+.045,6.65,7.19,.14,cal)
  }
 }
 o.bloque(o.L/2,o.L,6.47,6.65,0,.26,cal)
 o.bloque(o.L/2,o.L,7.13,7.26,0,.22,marfil)
 o.bloque(o.L/2,o.L,4.91,5.04,0,.17,marfil)
 // Centro. Aros, jambas con retorno y espesor de la arquería, sin tapar
 // el fondo a 2.45 m, los capiteles ni la rampa que ya conserva el modelo.
 const paso=(m.L-4)/5
 for(let i=0;i<5;i++){
  const x=2+(i+.5)*paso
  m.arco(x,3.60,1.836,.25,-.44,.19,cal,n)
  for(const s of [-1,1]){
   const u=x+s*1.836
   g.quad(m.p(u,.25,.19),m.p(u,.25,-.44),m.p(u,3.6,-.44),m.p(u,3.6,.19),cantera)
   m.plano(u,u+s*.19,3.26,3.6,.19,cal)
  }
  // Marcos de las cuatro ventanas y puerta de la pared del fondo.
  const r=i===2?1.05:.875,b=i===2?.18:.56,h=i===2?3.83:3.46
  for(const s of [-1,1])m.plano(x+s*r,x+s*(r+.19),b,h,-2.319,marfil)
  m.plano(x-r-.19,x+r+.19,h,h+.22,-2.319,marfil)
  m.plano(x-r,x+r,b,b+.53,-2.50,0x654733)
 }
 for(let i=0;i<=5;i++){
  const x=2+i*paso
  m.bloque(x,.68,.24,.64,-.44,.46,0x837060)
  m.bloque(x,.62,3.42,3.63,-.44,.38,marfil)
 }
 m.bloque(m.L/2,m.L,6.22,6.34,0,.28,marfil)
}

// ISC-58 · ala-este, paramento-data.js. P06, P06a y P07 muestran arcos
// claros, canceles retirados y parasoles color vino. Posiciones estimadas.
function cafe(g,movil){
 const f=frente(g,[34.5,-8.07],[60,-10.27])
 const ejes=[3,8.3,13.6,18.9,23]
 let anterior=.15
 for(const x of ejes){
  const a=x-1.30,b=x+1.30
  // Conservar abiertos los cinco arcos y los dos del retorno oriente.
  f.arco(x,3.45,1.288,.245,-.22,.21,cal,movil?8:14)
  f.plano(anterior,a,.055,4.99,.047,cal)
  for(const s of [-1,1]){
   const u=x+s*1.288
   f.bloque(u+s*.118,.236,.055,3.45,-.22,.21,cal)
   f.plano(u,u+s*.36,3.29,3.45,.23,marfil)
  }
  if(x!==ejes.at(-1)){
   // Enjutas que enlazan los dos apoyos sin cortar el arco.
   for(let j=0;j<8;j++){
    const v=k=>[x-1.30*Math.cos(k*Math.PI/8),3.45+1.30*Math.sin(k*Math.PI/8)]
    const [u,y]=v(j),[U,Y]=v(j+1)
    g.quad(f.p(u,y,.047),f.p(U,Y,.047),f.p(U,4.99,.047),f.p(u,4.99,.047),cal)
   }
  }
  anterior=b
 }
 f.plano(anterior,f.L,.055,4.99,.047,cal)
 f.bloque(f.L/2,f.L,4.99,5.13,0,.2,marfil)
 // Divisiones visibles desde la plaza. Se apoyan en la cara interior
 // del muro trasero de la sección, sin interponer un nuevo muro.
 const fondo=frente(g,[32.95,-21],[57.85,-24])
 fondo.plano(.25,fondo.L-.25,.06,5.9,.28,0xd6c6ad)
 for(const x of ejes){
  fondo.plano(x-1.4,x+1.4,.18,3.45,.34,0x504338)
  for(const s of [-1,1])fondo.plano(x+s*.73,x+s*.79,.18,3.45,.365,0x9a8062)
  fondo.plano(x-1.4,x+1.4,2.55,2.65,.375,0xa38c70)
 }
 // Sombrillas y mesas puntuales en el borde de la terraza. No atribuir
 // a la foto número actual de mesas, dimensiones o marca del local.
 for(const x of [3,8.3]){
  const centro=y=>f.p(x,y,2.48)
  const borde=(i,y)=>f.p(x+1.58*Math.cos(i*Math.PI/4),y,2.48+1.58*Math.sin(i*Math.PI/4))
  for(let j=0;j<8;j++){
   g.tri(centro(2.69),borde(j+1,2.29),borde(j,2.29),j%2?0xa52742:0xc0314d)
   g.quad(borde(j,2.29),borde(j+1,2.29),borde(j+1,2.15),borde(j,2.15),0x88213c)
  }
  g.tubo(centro(.055),centro(2.69),.047,forja,5)
  g.tubo(centro(.78),centro(.86),.71,0x684638,8)
  g.tubo(centro(.06),centro(.17),.34,forja,6)
 }
}

export function dibujar(g,movil){
 caseta(g,movil)
 instituto(g,movil)
 cafe(g,movil)
}
