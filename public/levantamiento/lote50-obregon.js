// OB-01. La cubierta y la plataforma permanecen en su posición de proyecto.
// El límite del anuncio se estima entre las visuales de P01, P01a y P02.
const largo=31.73, inicio=9.55, angulo=Math.atan2(-3.4,31.55)
const p=(u,y,v=0)=>[-85.22+u*Math.cos(angulo)-v*Math.sin(angulo),y,33.51+u*Math.sin(angulo)+v*Math.cos(angulo)]
const azul=0x1e65a2,tinta=0x283e58,claro=0xf4f5ef
// Abecedario lineal propio. Sólo la cabecera legible, sin copiar los carteles.
const letras={
 E:'0123/0/012/0123',L:'0/0/0/0123',I:'012/1/1/012',M:'03/0123/03/03',P:'012/03/012/0',
 A:'12/03/0123/03',R:'012/03/012/03',C:'123/0/0/123'
}
function anuncio(g,u,ancho,variante){
 const pt=(x,y,z=0)=>p(u+x*ancho,y,-.014-z*.003)
 function banda(a,b,l,h,k,z=0){g.quad(pt(a,l,z),pt(a,h,z),pt(b,h,z),pt(b,l,z),k)}
 function disco(x,y,r,k,z=1){
  const a=i=>pt(x+Math.cos(i*Math.PI/4)*r/ancho,y+Math.sin(i*Math.PI/4)*r,z)
  for(let i=1;i<7;i++)g.tri(a(0),a(i),a(i+1),k)
 }
 banda(0,1,.19,1.99,claro)
 let col=0
 for(const letra of 'EL IMPARCIAL'){
  if(letra===' '){col+=3;continue}
  for(const [j,fila] of letras[letra].split('/').entries()){
   const y=(variante?1.65:1.48)-j*.056
   const xs=[...fila].map(Number)
   for(let i=0;i<xs.length;i++){
    const a=xs[i]
    while(xs[i+1]===xs[i]+1)i++
    banda(.449-(col+xs[i]+1)*.0066,.449-(col+a)*.0066,y-.05,y,azul,1)
   }
  }
  col+=5
 }
 if(!variante)for(let i=0;i<7;i++)disco(.115+i*.043,1.76,.087,[azul,0xb85d58,0x966991,tinta,0x6e9c62,0x5fa6bd,0x99beca][i])
 for(let i=0;i<3;i++)banda(.08+i*.021,.418-i*.024,.97-i*.19,1.065-i*.19,i===2?azul:tinta,1)
 // Composición esquemática original con masas de color, pantallas y silueta.
 banda(.57,.89,.68,1.65,tinta,1)
 banda(.585,.875,.76,1.54,variante?0xc5dbe0:0x5683a2,2)
 banda(.59,.87,1.16,1.39,variante?azul:0x91b9c9,3)
 banda(.54,.69,.88,1.73,azul,4)
 banda(.556,.68,.95,1.65,0x528aaf,5)
 banda(.62,.94,.27,.48,azul,4)
 const x=variante?.85:.72
 disco(x,1.56,.215,tinta,6)
 disco(x+.006,1.52,.157,0xc89476,7)
 g.quad(pt(x-.037,.35,8),pt(x-.026,1.35,8),pt(x+.022,1.36,8),pt(x+.039,.35,8),variante?0x65889d:0xded3b6)
}
export function estacionamiento(g,movil){
 const n=largo-inicio, metal=0x48575b
 g.caja(p(inicio+n/2,1.075,.09),n,1.85,.18,claro,angulo)
 g.caja(p(inicio+n/2,2.035,.09),n+.04,.07,.23,0xd7dedb,angulo)
 g.caja(p(inicio+n/2,.18,.09),n,.06,.19,0x99978e,angulo)
 for(const u of [.06,2.79,6.14,inicio-.04])g.caja(p(u,1.21,.08),.088,2.16,.088,metal,angulo)
 for(const y of [.27,.86,2.13])g.viga(p(2.79,y,.08),p(inicio,y,.08),.05,metal)
 // Malla abierta. Juntas finas sin lámina ni planos transparentes.
 for(const s of [-1,1]){
  const paso=movil?.38:.21
  for(let t=-1.86;t<9.45;t+=paso){
   const a=Math.max(0,-t),b=Math.min(1.86,9.45-t)
   if(b-a<.03)continue
   const v=h=>p(.06+t+h,s>0?.27+h:2.13-h,.077)
   const A=v(a),B=v(b),d=movil?.025:.009
   if(g.hilo){g.hilo(A,B,.011,0x657474);continue}
   const alta=([x,y,z])=>[x,y+d,z]
   g.quad(A,alta(A),alta(B),B,0x768681)
  }
 }
 g.caja(p(1.4,.24,.08),2.8,.18,.18,0xcaccc6,angulo)
 for(const [u,w,v] of [[9.6,8.5,false],[21.15,9.4,true]])anuncio(g,u,w,v)
 // Nervio más oscuro en el borde del faldón, separado del rótulo.
 g.viga([-79.52,3.25,33.08],[-56.19,3.25,31.0],.117,0x656b6c)
}
export function altura(y){return y<=1.05?y:1.05+(y-1.05)*4.1/4.6}
// C22. Interpretación cromática del conjunto, no una réplica del mural.
// Cada banda sigue la curvatura del paño. El zócalo y los vanos se conservan.
export function mural(g){
 for(let j=0;j<6;j++){
  function pt(x,y,d=0){
   if(j<2)return [165.6+.69034058*1.75*(j+.5+x),altura(y),12.71-.006*d]
   const t=(j+.5+x-2)*Math.PI/4
   return [165.6+.69034058*3.5+(2.39*.69034058+.018+.006*d)*Math.sin(t),altura(y),
    12.72+2.39*.43718265-(2.39*.43718265+.018+.006*d)*Math.cos(t)]
  }
  for(let k=0;k<7;k++){
   const x=k*.084-.294,l=x+.084
   const h=u=>1.65+.28*Math.sin(4*(u+j))
   g.quad(pt(x,1.07),pt(x,h(x)),pt(l,h(l)),pt(l,1.07),0x338caa)
   g.quad(pt(x,h(x)),pt(x,h(x)+.18),pt(l,h(l)+.18),pt(l,h(l)),0x89c4cb)
  }
  const x=j%2?.085:-.04,y=j%2?2.37:1.83
  for(const [r,c,d] of [[.22,0x235588,1],[.163,j%2?0xb7cecf:0x82b8c7,2]]){
   const v=i=>pt(x+r*.73*Math.cos(i*Math.PI/5),y+r*1.21*Math.sin(i*Math.PI/5),d)
   for(let i=1;i<9;i++)g.tri(v(0),v(i),v(i+1),c)
  }
  g.quad(pt(-.19,y-.51,3),pt(x-.09,y-.145,3),pt(x+.08,y-.155,3),pt(.21,y-.52,3),0x6eaab7)
 }
}
