// Obregón y Abasolo, cámaras P13 y P14. Ejes y tamaños de los vanos de
// B3-05 y C3-10 en las fichas de C28/C29. Acabados y especies estimados.
function panel(g, p) {
 return (x,y,w,h,k,d=0)=>g.quad(p(x,y,d),p(x+w,y,d),p(x+w,y+h,d),p(x,y+h,d),k)
}
const claro=0xe8e7dc, noche=0x283039, acero=0x2a3e40
function abasolo(g,movil) {
 const at=(s,y,d=0)=>[188.42-.06379*s-.136-d,y,2-.99796*s+.0638*d]
 const rect=panel(g,at)
 const blanco=0xe2e0d9
 for(const s of [7.7,15,22.3]){
  rect(s-.785,1.015,1.57,2.09,blanco,.024)
  rect(s-.627,1.12,1.254,1.80,0x58626a,.041)
  rect(s-.58,1.17,.535,1.64,0x374451,.048)
  for(let i=-4;i<=4;i++)rect(s+i*.149-.018,1.03,.035,1.95,0xc6ceca,.067)
  for(const y of [1.06,1.36,2.44,2.86])rect(s-.65,y,1.3,.053,blanco,.071)
  g.viga(at(s-.8,1,.103),at(s+.8,1,.103),.09,0xbcc1bc)
 }
 // Dintel corrido y dos jambas de piedra. La retícula de cantera no se
 // extiende sobre la hoja. Los barrotes cubren sólo la mirilla superior.
 const tonos=[0x858584,0x94908c,0xaca7a2,0x9c9994,0xb6afa9,0x74797b]
 for(let i=0;i<12;i++){
  const y=.094+i*.26
  for(let j=0;j<8;j++){
   if(i<10&&j>=2&&j<6)continue
   const x=1.35+j*.2625
   rect(x,y,.265,.265,0x55585c,.113)
   rect(x+.008,y+.012,.246,.238,tonos[(i*11+j*7+(i*j)%5)%6],.128+.003*((i+j)%2))
  }
 }
 rect(1.875,.108,1.05,2.455,0x7faad3,.028)
 rect(1.968,1.19,.856,.908,0x202f3e,.046)
 for(let i=0;i<5;i++)rect(2.052+i*.168,1.19,.034,.908,0x78929a,.055)
 rect(1.93,1.118,.94,.066,0xabc2de,.056)
 rect(1.94,2.19,.92,.243,0x91b4da,.04)
 rect(2.762,.965,.086,.134,0x8d7956,.081)
 rect(4.96,2.25,.42,.515,0x2e7563,.02)
 for(let i=0;i<3;i++)rect(5.02,2.35+.113*i,.27-i*.04,.049,claro,.032)
 for(const x of [1.18,3.64,7.7,14.93]){
  g.viga(at(x,3.21,.02),at(x,3.28,.33),.045,noche)
  g.tubo(at(x,3.28,.33),at(x,3.13,.33),.039,noche,6,.128)
  g.elipse(at(x,3.11,.33),.071,.08,.071,0xf9e5bc,5,2)
 }
 rect(.08,.095,1.11,.67,0x6f7572,.02)
 rect(3.47,.095,17,.39,0x515955,.02)
 const wire=g.hilo||g.viga
 for(const x of [188,204.35])g.tubo([x,4.11,-1.518],[x,5.764,-1.518],.034,acero,5)
 for(const y of [5.56,5.72]){
  const a=[188,y,-1.518], b=[204.35,y,-1.518], c=[196.2,y-.324,-1.518]
  wire(a,c,.022,0x484742)
  wire(c,b,.022,0x484742)
 }
}
// La fachada amarilla se apoya en el extremo oriental de C3-10. El
// tramo salmón de contexto sigue la banqueta y no ocupa el patio.
function frente(g){
 const v=(s,y,d=0)=>[189.893+.97477*s-.228*d,y,23.071-.22317*s-.12-d]
 const r=panel(g,v)
 // s crece hacia el este en este paramento (fachada vista desde el norte).
 const fondo=0xdbc16b
 r(-7.44,1.28,1.86,1.33,0x667078,.01)
 for(let j=0;j<6;j++)r(-7.41+j*.341,1.29,.052,1.3,noche,.04)
 for(let j=0;j<3;j++)r(-7.43,1.32+j*.59,1.84,.053,noche,.04)
 r(-5.3,.1,5.24,4.72,fondo)
 r(-5.3,.1,5.24,.8,0xa4947a,.014)
 r(-5.25,3.47,5.14,.086,0xceac57,.052)
 r(-4.73,4.23,4.19,.53,0x908469,.018)
 for(let i=0;i<10;i++)r(-4.7+i*.425,4.26,.048,.48,0xb79e6c,.037)
 r(-4.68,.13,1.23,3.12,0x503a31,.03)
 r(-4.55,.34,.96,2.86,0x643d39,.052)
 for(let i=0;i<3;i++)r(-4.73,.11+i*.111,1.32,.11,0xad7059,.15-i*.042)
 r(-3.21,1.06,2.68,2.16,0x522f2b,.024)
 for(let i=0;i<7;i++)r(-3.13+i*.36,1.12,.315,2.03,i%2?0x724237:0x603839,.047)
 for(let i=0;i<9;i++)r(-3.12+i*.3,1.13,.04,2,noche,.062)
 for(const y of [1.2,1.94,3.08])r(-3.18,y,2.6,.05,noche,.069)
 for(let i=0;i<4;i++)r(-3.33+i*.9,.28,.87,.46,i%2?0x847a66:0x948878,.028)
 r(.03,.1,3.64,4.7,0xd69872)
 r(.12,.11,3.12,2.46,0x364746,.03)
 for(let i=0;i<4;i++){
  r(.27+i*.73,.23,.65,2.17,i%2?0x76959a:0x556b73,.054)
  r(.3+i*.73,1.17,.57,.066,claro,.066)
 }
 for(const s of [3.73,7.22,10.02]){
  r(s,.1,3.04,3.92,s===7.22?0xc49b75:0xc0b1a0)
  r(s+.51,.12,1.96,2.71,noche,.02)
  for(let i=0;i<4;i++)r(s+.61+.45*i,.18,.38,2.5,0x61605b,.038)
  r(s+.29,2.89,2.43,.17,0xe4dac8,.084)
 }
}
// Isla entre los dos cordones. La luz de paso y el pavimento se conservan.
function isla(g,movil){
 const p=(x,y,z)=>[186.94+x,y,10.727+z],k=0x64534a
 const rama=(a,b,r)=>g.tubo(a,b,r,k,movil?5:7,r*.62)
 const horqueta=p(.06,1.53,.02)
 rama(p(0,.098,0),horqueta,.174)
 let semilla=30387
 const azar=()=>((semilla=semilla*16807%2147483647)/2147483647)
 const tonos=[0x37513c,0x566b44,0x637947,0x455e3f,0x59794e,0x627952]
 for(let i=0;i<6;i++){
  const a=i*2.4,r=1.1+azar()*.7,y=3.12+azar()*.9
  const punta=p(Math.sin(a)*r,y,Math.cos(a)*r)
  const codo=p(.51*Math.sin(a),2.43,.48*Math.cos(a))
  rama(horqueta,codo,.087)
  rama(codo,punta,.06)
  for(let j=0;j<(movil?4:7);j++){
   const b=j*2.9+i,ax=punta[0]+Math.cos(b)*.82,az=punta[2]+Math.sin(b)*.76
   const ay=y+.36+azar()*.91
   if(j<3)rama(punta,[ax,ay,az],.03)
   g.elipse([ax,ay,az],.71+azar()*.54,.54+azar()*.38,.76+azar()*.49,tonos[(j+2*i)%6],movil?5:7,movil?3:4)
  }
 }
 g.elipse(p(0,4.48,0),1.6,.98,1.52,0x536e45,7,3)
 // Palma al fondo, separada del volumen de esquina.
 const cima=[200.28,7.86,23.5]
 g.tubo([199.83,.09,23.6],cima,.196,0x735b43,6,.112)
 for(let j=0;j<15;j++){
  const a=j*2.4,h=.2+.79*azar(),l=1.2+azar()*1.08
  const u=(r,y,d)=>[cima[0]+Math.cos(a)*r-Math.sin(a)*d,cima[1]+y,cima[2]+Math.sin(a)*r+Math.cos(a)*d]
  const punta=u(l,h-1.23,0),iz=u(l*.54,h,.24),de=u(l*.54,h,-.24)
  g.tri(cima,iz,de,tonos[j%6])
  g.tri(iz,de,punta,tonos[(j+2)%6])
 }
 // Pequeños ramillos y planos inclinados rompen el perfil de la copa
 // sin añadir una textura ni transparencias.
 for(let i=0;i<(movil?73:112);i++){
  const a=i*2.4,r=1.22+azar()*1.925,h=3.62+azar()*1.94-.1*r
  const dir=Math.sin(a),cz=Math.cos(a)
  const q=(x,y,d)=>p(dir*(r+x)+cz*d,h+y,cz*(r+x)-dir*d)
  const hoja=tonos[i%6]
  const linea=g.hilo||g.viga
  linea(p(0,2.71,0),q(0,0,0),.024,0x544430)
  for(let j=0;j<3;j++){
   const b=.23*azar()-.115,dx=.35-.065*j,dy=.33*azar()
   const centro=q(-.048*j,b,0),u=q(dx,dy,-.12+j*.13)
   g.tri(centro,q(.24,b+dy+.093,-.198),u,hoja)
   g.tri(centro,u,q(.18,b+dy+.065,.22),tonos[(i+j)%6])
   g.tri(centro,q(.15,b-.148,.12),u,tonos[(i+1)%6])
  }
 }
 for(const [x,z] of [[-.77,.29],[.86,-.31],[1.36,2.49]]){
  g.tubo(p(x,.096,z),p(x,.959,z),.076,0xe4b333,6)
  g.tubo(p(x,.811,z),p(x,.899,z),.078,0xf6d979,6)
 }
 const cubo=y=>p(.47,y,.27)
 g.tubo(cubo(.121),cubo(1.07),.232,acero,8,.26)
 g.tubo(cubo(.99),cubo(1.079),.292,0x23332e,8)
 g.tubo(cubo(1.081),cubo(1.09),.198,0x171f20,8)
 for(const x of [-.36,1.12]){
  for(const z of [2.35,2.73])g.viga(p(x,.09,z),p(x,.53,z),.058,acero)
  g.viga(p(x,.53,2.72),p(x,1.076,2.84),.047,acero)
 }
 for(let i=0;i<4;i++){
  g.viga(p(-.59,.54,2.304+i*.13),p(1.28,.54,2.304+i*.13),.087,acero)
  g.viga(p(-.59,.689+i*.119,2.76+i*.024),p(1.28,.689+i*.119,2.76+i*.024),.079,acero)
 }
 // Adoquín alrededor del alcorque y pencas al pie de la banca.
 g.caja(p(.39,.069,1.39),3.21,.069,2.49,0xb5afa1,-.136)
 for(let i=0;i<13;i++){
  const a=i*2.4,c=Math.cos(a),s=Math.sin(a)
  g.tri(p(-.71-.11*s,.106,1.34+.11*c),p(-.71+.11*s,.106,1.34-.11*c),p(-.71+.45*c,.29+.46*azar(),1.34+.45*s),i%2?0x5d8077:0x779787)
 }
}
// Acercar la rotulación a los extremos exteriores de las dos hojas.
// La decoración pertenece exclusivamente a la capa de lectura de #189.
// No se desplaza el vano levantado ni se cambia la colisión del portón.
function chapa([x,y,z]){
 const u=(x-151.568)/.997646
 const d=z-.813+.068568*u
 if(d<-.09||d>-.041||u<15.28||u>23.32||y>4.82)return
 const delta=u<18.04?-.097*(u-15.3):u>20.37?.094*(23.3-u):0
 if(delta)return [x+.997646*delta,y,z-.068568*delta]
}
export function ajustar(faces,cara){
 for(let i=0;i<faces.length;i++){
  const f=faces[i]
  if(f.lote100!=='mural')continue
  const a=chapa(f.a),b=chapa(f.b),d=chapa(f.d)
  if(a||b||d)faces[i]=Object.assign(cara(a||f.a,b||f.b,d||f.d,f.rgb,true),{lote100:'mural',urbano:false})
 }
}
export function ajustarGL(scene){
 scene.traverse(o=>{
  if(o.userData?.lote100!=='mural'||!o.isMesh)return
  const g=o.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const v=chapa([p.getX(i),p.getY(i),p.getZ(i)])
   if(v)p.setXYZ(i,...v)
  }
  p.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingSphere()
 })
}
// Cajón interior del acceso de la bodega. Las hojas y el paso mantienen
// la geometría de C23. Se indica la lona y la sombra tras el umbral.
function bodega(g){
 const p=(s,y,d=0)=>[151.568+.997646*s,y,.813-.068568*s+d]
 const r=panel(g,p)
 // Las hojas se repliegan en los extremos interiores de la chapa.
 // La sombra cubre los antiguos retornos. La luz física no cambia.
 for(const x of [17.752,20.051]){
  r(x,.135,.632,4.632,0x202430,.078)
  r(x+.017,.14,.026,4.613,0x343844,.079)
  r(x+.595,.14,.022,4.613,0x181a26,.08)
 }
 r(18.318,1.242,1.786,3.496,0x1b1f2b,-1.158)
 // Dorso de la hoja plegada visto desde P13.
 for(let i=0;i<8;i++){
  const a=p(19.997,.148,-.03-.13*i),b=p(19.997,4.61,-.03-.13*i)
  g.quad(a,b,p(19.997,4.61,-.16-.13*i),p(19.997,.148,-.16-.13*i),i%2?0x354052:0x465063)
 }
 // El aviso y los bultos de P14 son temporales. Se colocan al fondo
 // sobre el bastidor izquierdo, dejando libre la vista desde P13.
 r(18.332,1.825,1.036,.627,0xc79b39,-.539)
 r(18.371,1.904,.963,.419,0x252d33,-.524)
 for(let i=0;i<4;i++)r(18.479,2.227-i*.071,.746-.061*i,.029,0xe4d9b3,-.509)
 const wire=g.hilo||g.viga
 for(const x of [18.365,19.347])wire(p(x,2.451,-.533),p(x,4.542,-.533),.016,0x48403a)
 // Volúmenes al fondo. Se ve el canto del pliegue y parte del umbral.
 for(let side=0;side<2;side++){
  for(let j=0;j<[6,4][side];j++){
   const x=18.359+side*.366+.064*Math.cos(j*5+side),y=.187+j*.258
   const d=-.851-side*.142+.059*Math.sin(j*8+side)
   const color=[0x57494a,0x493a39,0x364260,0x354664,0x683234,0x847462][(j+side*3)%6]
   g.caja(p(x+.18,y+.118,d),.364,.242,.498,color,-.069+.19*Math.sin(j*6+side))
   r(x+.07,.056+y,.19,.101,(j+side)%3===0?0xa39688:0x484944,d+.291)
  }
 }

}
export function dibujar(g,movil){
 abasolo(g,movil)
 frente(g)
 isla(g,movil)
 bodega(g)
}
