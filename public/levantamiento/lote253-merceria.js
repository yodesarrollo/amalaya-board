// Serdán en el tramo de C25/58 y C24/65, 59 y 60. Los ejes son los
// de las plantas existentes. Vanos, letreros y vuelos por comparación
// entre cámaras, sin modificar plantas, cubiertas ni navegación.
const hueso=0xf5ecdf, marfil=0xfbf6ec, piedra=0xcdbca4, tinta=0x222730, vino=0xb33732
// Rotulación lineal propia. Cada par describe una coordenada en 4 × 6.
const tipos={
 A:'062046/1434',B:'06003041423202/3244453606',C:'40000646',
 D:'06002041452606',E:'40000646/0333',F:'060040/0333',
 G:'400006464323',H:'0006/4046/0343',I:'2026',J:'40451605',
 L:'000646',M:'0600234046',N:'06004640',O:'100105163645413010',
 P:'06003041423303',R:'06003041423303/2346',S:'400003434606',
 T:'0040/2026',U:'000516364540',V:'002640',W:'0016233640',X:'0046/4006',
 Z:'00400646',4:'000343/3036',1:'022026',0:'100105163645413010',7:'004016'
}
function frente(g,[x,z],[X,Z],lado=-1){
 const L=Math.hypot(X-x,Z-z),c=(X-x)/L,s=(Z-z)/L
 const p=(u,y,d)=>[x+c*u-lado*s*d,y,z+s*u+lado*c*d]
 const plano=(a,b,y,h,d,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),k)
 const largo=(a,b,y,d,e,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,y,e),p(a,y,e),k)
 const ladoV=(u,y,h,d,e,k)=>g.quad(p(u,y,d),p(u,y,e),p(u,h,e),p(u,h,d),k)
 function vuelo(a,b,y,h,d,e,k){
  plano(a,b,y,h,e,k)
  largo(a,b,y,d,e,k)
  largo(a,b,h,d,e,k)
  ladoV(a,y,h,d,e,k)
  ladoV(b,y,h,d,e,k)
 }
 function trazo(u,y,v,h,d,w,k){
  if(g.hilo&&w<.075){g.hilo(p(u,y,d),p(v,h,d),w,k);return}
  const t=w*.5/Math.hypot(v-u,h-y),a=(h-y)*t,b=(u-v)*t
  g.quad(p(u+a+.5*b,y+b-.5*a,d),p(v+a-.5*b,h+b+.5*a,d),
         p(v-a-.5*b,h-b+.5*a,d),p(u-a+.5*b,y-b-.5*a,d),k)
 }
 function texto(str,a,b,y,h,d,k,f=.145){
  const w=(b-a)/str.length,grueso=Math.min(w*.24,h*f)
  for(let i=0;i<str.length;i++){
   if(str[i]===' ')continue
   const x=v=>(lado>0?a:b)+lado*(i+.155+.173*v)*w,Y=v=>y+h*(.93-v*.143)
   for(const l of tipos[str[i]].split('/'))for(let j=2;j<l.length;j+=2){
    trazo(x(l[j-2]),Y(l[j-1]),x(l[j]),Y(l[j+1]),d,grueso,k)
   }
  }
 }
 function cortina(a,b,y,h,d,base,ranura,brillo,paso=.156){
  plano(a,b,y,h,d,base)
  for(let v=y+.085;v<h-.04;v+=paso){
   trazo(a,v,b,v,d+.016,.022,ranura)
   if(!g.hilo||d===.175||d===.181||d===.195)trazo(a,v+.03,b,v+.03,d+.018,.018,brillo)
  }
 }
 return {p,L,plano,largo,ladoV,vuelo,trazo,texto,cortina}
}
// C25, arista 2 de SER-HSBC y vuelta al poniente por las aristas 3 y 4.
// #189 conserva letras y algunas lamas en WebGL. Se restituyen en el LOD.
function miguel(g,movil){
 const A=[47.74348,-149.5189],B=[51.27184,-130.646305],C=[56.08324,-127.43985],D=[85.9042,-132.243985]
 const f=frente(g,C,D,1),w=frente(g,A,B,1),ch=frente(g,B,C,1)
 const azul=0x303d5e
 function letras(u,a,d){
  u.texto('FANTASIAS',a+1.1,a+7.8,5.52,.54,d,azul,.18)
  u.trazo(a+6.53,6.09,a+6.65,6.21,d+.01,.062,azul)
  u.texto('MIGUEL',a+.45,a+8.42,4.59,.87,d+.01,0xbf3d32,.19)
 }
 if(movil)letras(f,13.65,.926)
 f.texto('MANUALIDADES',15.1,21.36,4.26,.24,.92,azul,.18)
 // Pliegues del metal en los huecos rematados por alfeizar de piedra.
 const persiana=(u,a,b,y,h,d)=>u.cortina(a,b,y,h,d,0xc2c2b4,0x777b75,0xd5d4c7,.138)
 if(movil){
  persiana(ch,ch.L*.25,ch.L*.85,.55,3.28,-.34)
  persiana(f,1.98,8.68,.59,3.32,-.34)
  persiana(f,9.47,12.84,.55,3.31,-.34)
 }
 // P02 mira por detrás de la cabina. Un machón con aviso separa
 // la persiana corta del paso protegido con cancela negra.
 f.vuelo(13.35,15.18,.1,3.56,-.91,.075,hueso)
 f.plano(13.35,15.18,.13,.53,.085,piedra)
 f.plano(13.85,14.58,1.73,2.24,.09,0xe6d452)
 persiana(f,15.18,19.34,.12,3.53,-.71)
 for(const u of [15.2,16.2,18.23,19.23])f.trazo(u,.13,u,2.21,-.13,.073,tinta)
 for(const y of [.21,2.07])f.trazo(15.2,y,19.23,y,-.13,.063,tinta)
 if(movil)for(const x of [3.95,7.25,11.2,15.67,19.3,22.65,25.08]){
  f.largo(x-.115,x+.115,6.718,.72,.92,0xfff2c9)
 }
 // Persiana de Garmendia al lado del Boletín Oficial (P01a y P02).
 w.vuelo(.15,4.94,.11,6.56,0,.25,0xe9ddca)
 w.plano(.48,4.49,.12,3.94,.27,0x242a31)
 w.cortina(.63,4.33,.14,3.78,.29,0x8393a0,0x465460,0xb0b8b9,.14)
 for(const a of [.11,4.51])w.vuelo(a,a+.41,.1,6.61,.17,.58,hueso)
 w.vuelo(.1,4.98,3.9,4.31,.24,.57,piedra)
 w.vuelo(5.03,15.3,3.47,6.69,.02,.29,piedra)
 w.plano(5.29,15.04,3.68,6.48,.309,marfil)
 letras(w,5.77,.343)
 w.texto('MANUALIDADES',7.22,13.04,4.02,.32,.35,azul)
 for(let i=5.2;i<19;i+=.86)w.trazo(i,.53,i,3.45,.134,.017,0xbeb39e)
 // El frente de Serdán queda oculto por la descarga en P03. Se contrasta
 // con el acceso despejado de julio de 2022 y con enero de 2026.
 // Las cortinas de la mercería se muestran bajas como en el archivo.
 f.vuelo(19.43,30.02,.12,3.53,.062,.563,0xc7b5a4)
 f.vuelo(19.5,30.05,3.53,6.85,.058,.584,0xd2c2b4)
 for(const u of [19.72,25.02]){
  f.plano(u,u+4.78,.616,3.348,.588,0x594f47)
  persiana(f,u+.088,u+4.693,.698,3.265,.609)
  f.vuelo(u-.03,u+4.81,.565,.695,.57,.645,0x917e71)
 }
 for(const [x,k] of [[22.8,0x789c9c],[26.38,0xd89a77]]){
  f.plano(x,x+3.29,3.71,6.63,.598,k)
  f.plano(x+.46,x+2.72,5.96,6.24,.617,marfil)
  for(let i=0;i<3;i++)f.plano(x+.84,x+2.45-i*.23,5.63-i*.29,5.769-i*.29,.616,i===2?azul:marfil)
  f.plano(x+.19,x+1.57,3.91,4.992,.613,x<25?0xe3b5bd:0x7c999e)
  f.plano(x+1.68,x+2.96,4.03,4.66,.614,hueso)
 }
 for(const x of [20.62,23.67,26.72,29.64])f.largo(x-.115,x+.115,3.526,.562,.583,0xfff2c9)
 // Dos hojas de vidrio sobre umbral bajo entre dos vitrinas con zócalo.
 // El rótulo superior es el de la referencia de la serie, no el de 2026.
 const l=frente(g,D,[90.822,-134.127],1)
 l.vuelo(.01,l.L,.12,5.99,-.13,.09,0xece6d3)
 l.plano(.58,l.L-.51,.12,3.04,.113,0x5f584c)
 const negro=0x302e2d
 l.plano(.548,l.L-.505,.096,2.913,.136,negro)
 l.vuelo(1.717,3.594,.092,.174,.121,.269,0xcac5ba)
 for(const [a,b,lado] of [[.622,1.662,1],[1.809,2.584,0],[2.678,3.474,0],[3.629,4.651,1]]){
  const pie=lado ? .7 : .236
  if(lado)l.vuelo(a-.071,b+.052,.102,pie,.128,.236,0xa69c8a)
  l.plano(a,b,pie,2.753,.155,lado?0x444c46:0x3e4648)
  l.plano(a,b,pie+.025,pie+.241,.162,0x75837f)
  l.trazo(a+.048,pie+.687,b-.02,pie+1.096,.17,.032,0x8e9d95)
  l.plano(a,b,1.23,1.278,.186,lado?0x5b5b50:negro)
  if(lado){
   l.plano(a+.176,b-.118,1.281,2.442,.198,marfil)
   l.plano(a+.192,b-.152,2.19,2.43,.211,azul)
   l.plano(a+.217,b-.189,1.59,1.776,.212,0x97af53)
  }
 }
 for(const u of [2.562,2.698])l.trazo(u,1.07,u,1.37,.238,.037,0xb9ab8f)
 l.vuelo(.52,l.L-.498,2.761,3.026,.133,.37,0x304273)
 l.plano(.69,1.94,2.85,2.939,.379,hueso)
 l.plano(2.2,4.388,2.855,2.903,.381,0xa7b36a)
 l.plano(.168,.459,1.84,2.184,.146,0x4d4941)
 l.plano(.231,.398,1.92,2.087,.158,0xd0ccbb)
 for(const [i,c] of [...'104'].entries())l.texto(c,.178,.454,1.49-i*.305,.256,.161,negro)
 l.plano(2.362,4.373,3.665,3.812,.15,0x37559a)
 l.trazo(2.036,3.926,2.254,3.761,.174,.068,0x9fc64f)
 l.trazo(2.036,3.598,2.254,3.761,.174,.068,0x9fc64f)
 l.vuelo(.06,l.L-.05,3.03,3.28,.08,.65,hueso)
 l.texto('FINLAG',.55,4.64,4.18,.76,.137,0x37559a,.22)
 l.plano(1.29,1.59,4.94,5.17,.141,0x9fc64f)
}
// Del chaflán de la papelería al quiebre del local 65. Las cotas del
// corredor alto coinciden con las del retorno sobre Garmendia.
function balcones(g){
 const f=frente(g,[56.12256,-109.79264],[67.35888,-112.111495])
 const {plano,vuelo,trazo,texto,largo,ladoV,p}=f
 const cal=0xe5ded0,cemento=0xd9d3ca,puerta=0x564d46,metal=0x988778
 plano(0,f.L,5.52,10.85,0,cal)
 ladoV(f.L,5.55,10.85,-6.5,0,cal)
 for(const y of [3.95,7.15]){
  for(const [a,b] of [[.37,3.15],[3.64,6.47],[7.13,10.9]]){
   plano(a,b,y+.97,y+2.75,.05,puerta)
   plano(a+.1,b-.07,y+1.05,y+2.69,.06,0x6a6056)
   for(let i=1;i<4;i++)trazo(a+(b-a)*i/4,y+1,a+(b-a)*i/4,y+2.74,.075,.045,metal)
   trazo(a,y+2.24,b,y+2.24,.08,.044,metal)
  }
  vuelo(0,10.39,y,y+.17,.005,1.2,cemento)
  vuelo(0,10.39,y+.17,y+1.24,1.07,1.2,cemento)
  plano(0,10.39,y+.17,y+1.24,1.07,0xbbb4aa)
  ladoV(10.39,y+.17,y+1.24,.005,1.07,cemento)
  plano(.11,4.85,y+.15,y+1.2,1.215,0xc7beb1)
  for(const x of [1.49,4.83,8.17])largo(x-.099,x+.099,y-.007,.54,.77,0x766963)
 }
 vuelo(0,10.39,10.55,10.85,0,1.2,cal)
 // Papelería. Expositor bajo el letrero y travesaño del montante alto.
 plano(.14,4.34,.19,3.92,.266,0x544a41)
 plano(.23,4.25,.53,2.35,.279,0x393734)
 plano(.16,4.31,.1,.56,.31,piedra)
 plano(.2,4.23,2.06,2.4,.293,0x8c3e2e)
 texto('PAPELERIA',.53,3.98,2.1,.27,.307,hueso)
 for(const x of [.39,1.34,2.32,3.29])plano(x,x+.81,3.44,3.79,.309,0x857562)
 for(let i=0;i<8;i++){
  let a=.24+i*.493
  plano(a,a+.466,.56,1.08,.306,[0x9b3530,0xc54446,0xc47652][i%3])
  plano(a+.09,a+.421,1.21,1.61-i%3*.085,.316,[0x9ba08e,0xb39f83,0xb0b9c4][i%3])
 }
 texto('GUTIERREZ',.48,3.91,2.61,.46,.345,0x9b99cc,.19)
 trazo(1.78,3.08,1.69,3.19,.349,.052,0x9b99cc)
 for(let i=.29;i<4.28;i+=.279)trazo(i,.53,i,2.45,.349,.027,0x282221)
 for(const y of [.62,1.16,1.89])trazo(.24,y,4.24,y,.353,.022,0x312829)
 // Casa de los Marcos. Fondo, perfiles vidriados, herrería de dos hojas.
 plano(4.35,10.27,.13,3.93,.275,marfil)
 plano(4.74,9.86,.14,3.69,.29,0x443c31)
 for(const a of [4.81,6.54,8.23]){
  plano(a,a+1.55,2.81,3.64,.317,a<5?0x888574:0x54616a)
  plano(a+.12,a+1.45,.44,2.28,.31,0x5f615b)
  plano(a+.24,a+1.35,.58,2.17,.339,a<7?0x3a3e3b:0x464336)
 }
 for(const x of [5.12,6.63,8.56]){
  plano(x,x+.71,.64,1.84,.346,0x948575)
  plano(x+.055,x+.664,.71,1.78,.351,0x655e50)
  plano(x+.09,x+.644,.78,1.7,.358,0x78817d)
  trazo(x+.16,1.47,x+.47,1.62,.362,.036,0x9aaba9)
 }
 plano(4.73,9.85,.15,.42,.382,piedra)
 plano(4.72,9.89,2.47,2.86,.37,hueso)
 texto('CASA DE LOS MARCOS',4.8,9.77,2.5,.33,.395,0x36251c,.19)
 texto('CM',6.62,8.02,2.91,.68,.371,hueso,.11)
 for(let i=0;i<=24;i++){
  const x=4.72+i*.215,d=.435+Math.abs(i-12)*.022
  trazo(x,.16,x,2.47,d,i%6?.025:.047,marfil)
  if(i===24)break
  const q=.435+Math.abs(i-11)*.022
  for(const y of [.18,.41,2.21,2.44])g.quad(p(x,y,d),p(x+.215,y,q),p(x+.215,y+.037,q),p(x,y+.037,d),hueso)
  for(const y of [.21,2.24]){
   const m=(q+d)/2
   trazo(x,y,x+.107,y+.18,m,.019,hueso)
   trazo(x+.107,y+.18,x+.215,y,m,.019,hueso)
  }
 }
 for(const x of [4.3,9.95])vuelo(x,x+.33,.1,.56,.27,.42,0x322a29)
 vuelo(4.22,4.36,2.69,3.53,.29,1.54,hueso)
 for(const x of [4.21,4.37]){
  ladoV(x,2.75,3.47,.37,1.48,vino)
  const [X,,Z]=p(x,0,.37),[x1,,z1]=p(x,0,1.48)
  const cartel=frente(g,[X,Z],[x1,z1],x>4.3?1:-1)
  cartel.texto('MARCOS',.07,1.04,3.14,.229,.012,hueso)
  cartel.plano(.21,.91,2.9,2.977,.012,hueso)
 }
 vuelo(5.78,9.48,4.18,5.04,1.2,1.37,hueso)
 texto('MARCOS',6.18,9.12,4.44,.37,1.39,0x867b70)
}
// Escaparate hueco. Las vitrinas se sitúan delante del plano de
// fondo de #189, a varias profundidades tras los perfiles del escaparate.
function tienda(g,movil){
 const f=frente(g,[66.099,-112.787],[73.51,-115.231])
 const {p,plano,trazo,largo,vuelo}=f, aluminio=0xb8b6af
 largo(.64,7.16,.157,-.55,1.09,0xc1b5a3)
 plano(.64,7.16,.055,.158,1.09,0xe3d6c3)
 for(let x=.65;x<7.16;x+=.786)largo(x,x+.013,.161,-.04,1.08,0x84735e)
 plano(.76,7.04,.21,2.61,-.477,0x282d29)
 for(const [a,b] of [[.88,2.61],[4.76,6.88]]){
  for(let j=0;j<4;j++){
   const y=.35+j*.48
   largo(a,b,y,-.46,-.21,0x9e9082)
   plano(a,b,y-.046,y,-.2,aluminio)
   for(let i=0;i<6;i++){
    const x=a+i*(b-a)/6+.017
    plano(x,x+(b-a)/6-.04,y,y+.26+.067*((j+i)%3),-.32,[0xb07842,0x928965,0x7d392e,0x818876,0xb4b29a][(i+j*3)%5])
   }
  }
 }
 // El umbral devuelve la luz interior. Estructuras y existencias
 // visibles entre hojas, estimadas a partir de P02 y P02a.
 plano(2.73,4.69,.21,2.53,-.447,0x544f45)
 plano(2.79,4.64,.2,.53,-.432,0xb8ae9c)
 for(let j=0;j<3;j++){
  const y=.82+.41*j
  for(let i=0;i<5;i++)plano(3.74+i*.15,3.855+i*.15,y,y+.275,-.417,[0x95754f,0x89907e,0xd09b74][(i+j)%3])
  plano(3.62,4.56,y-.048,y,-.406,0xb6b490)
 }
 plano(3.01,3.54,1.09,1.92,-.412,0x638374)
 plano(3.08,3.44,1.19,1.53,-.402,hueso)
 vuelo(2.69,3.62,.2,.96,-.425,-.309,0x91968a)
 vuelo(2.66,3.65,.95,1.055,-.43,-.29,0x3d3b32)
 plano(3.47,4.5,2.32,2.44,-.424,0xf8ebc0)
 vuelo(.87,1.79,.17,.94,-.45,-.088,0xd09a3e)
 for(const [x,y,w,h,k] of [[1.51,1.25,.62,.98,hueso],[2.18,.26,.67,.96,vino],[2.18,1.41,.64,.8,0x699581],[4.4,1.5,.64,.83,vino],[5.52,1.19,.73,1.05,hueso],[6.31,1.28,.43,.69,0xca8d49]]){
  plano(x,x+w,y,y+h,-.09,k)
  plano(x+.037,x+w-.037,y+.08,y+.2,-.08,k===hueso?vino:hueso)
  plano(x+.079,x+w-.079,y+h*.41,y+h*.64,-.077,k===vino?0xe9b77a:0xac6236)
 }
 // Los claros entre montantes quedan libres para ver los expositores.
 for(const x of [.76,1.9,3.01,3.93,4.85,5.89,7.03]){
  plano(x-.034,x+.034,.16,2.64,-.052,aluminio)
  trazo(x-.029,.22,x-.029,2.61,-.04,.016,marfil)
 }
 for(const y of [.24,2.4,2.59])plano(.73,7.04,y-.031,y+.031,-.031,aluminio)
 for(const x of [3.12,4.08,5.13]){
  trazo(x,1.56,x+.396,2.275,-.018,.054,0x969f94)
  trazo(x+.09,1.55,x+.319,1.961,-.017,.019,0xd8d8cf)
 }
 for(const x of [3.83,4.04])g.viga(p(x,.94,.061),p(x,1.47,.061),.038,0xc8bfac)
 for(const x of [1.28,2.79,4.66,6.37])largo(x-.08,x+.08,2.706,-.3,-.1,0xffefb4)
 g.tubo(p(6.53,.15,.26),p(6.53,.92,.26),.235,0x4d4a42,6)
 g.tubo(p(6.53,.88,.26),p(6.53,1,.26),.258,0x322f2c,6)
 // Farol a pie de banqueta. Se conserva el paso frente a la tienda.
 const x=6.46,d=2.04
 for(const [a,b,r,s,k] of [[.06,.18,.304,.304,0x403e35],[.18,.29,.26,.164,0x5a5548],[.29,.63,.139,.077,0x46483e],[.63,6.05,.069,.048,0x344640],[6.04,6.21,.09,.21,0x2d382f],[6.21,6.61,.188,.24,0xe4dfc8],[6.61,6.78,.32,.041,0x28332c]]){
  g.tubo(p(x,a,d),p(x,b,d),r,k,movil?5:8,s)
 }
}
// Arco, dos cortinas de Serdán 107 y anuncios del frente contiguo.
function locales(g,movil){
 const A=[74.136,-113.844], B=[90.04,-117.225], C=[92.386,-118.265]
 const f=frente(g,A,B),{p,plano,vuelo,cortina,texto,trazo}=f
 // La vuelta clara de la jamba remata el bisel en P02a.
 const j=frente(g,[73.510,-115.231],A)
 j.plano(0,j.L,.09,4.67,.008,0xe2dac5)
 j.plano(0,j.L,.09,.54,.026,0x5d4133)
 const rosa=0xe28d96,rojo=0xb95a6a
 // Remoldurado continuo por fuera de los escalones de la versión previa.
 plano(.86,6.17,2.8,4.4,.204,marfil)
 plano(.86,6.17,4.13,4.4,.216,rosa)
 for(const a of [.91,5.75]){
  vuelo(a,a+.44,.08,4.23,.09,.245,rosa)
  vuelo(a-.04,a+.48,.08,.31,.17,.311,rojo)
  vuelo(a-.04,a+.48,2.76,2.88,.2,.31,rojo)
 }
 const n=movil?19:30
 function arco(rx,ry,dx,dy,k,d){
  const pt=(i,l,h)=>p(3.55+(rx-l)*Math.cos(i*Math.PI/n),2.81+(ry-h)*Math.sin(i*Math.PI/n),d)
  for(let i=0;i<n;i++)g.quad(pt(i,0,0),pt(i+1,0,0),pt(i+1,dx,dy),pt(i,dx,dy),k)
 }
 arco(2.51,1.47,.52,.33,rosa,.247)
 arco(2.54,1.5,.045,.045,rojo,.252)
 arco(2.32,1.36,.044,.046,rojo,.256)
 arco(2.03,1.18,.07,.06,rojo,.259)
 for(const [y,h,k] of [[4.12,4.18,rojo],[4.39,4.47,rojo],[4.93,5.04,rosa],[5.04,5.15,rojo]])plano(.34,6.25,y,h,.266,k)
 cortina(1.57,5.53,.12,.87,.181,0xd5cabe,0x978d84,0xead8c6,.131)
 cortina(1.57,5.53,.87,2.72,.181,0xce704b,0x753831,0xf69062,.133)
 trazo(1.11,.29,1.11,2.84,.288,.031,0x6b5e53)
 trazo(1.11,2.84,1.11,4.29,.292,.021,0x595855)
 trazo(1.11,2.29,1.48,2.29,.32,.019,0x636356)
 for(const x of [1.13,1.46])g.tubo(p(x,1.77,.241),p(x,1.77,.392),.109,0x998778,6)
 for(const [x,y] of [[3.41,3.48],[3.55,3.58],[3.69,3.48]])g.tubo(p(x,y,.204),p(x,y,.345),.073,0x8c7e6a,6)
 plano(3.52,3.58,.11,2.73,.211,0x975448)
 plano(1.57,5.53,2.63,2.73,.23,0x453633)
 // Dos anuncios sobre el par de persianas contiguas. Sólo los
 // fragmentos de texto legibles, sin calcar ilustraciones o emblemas.
 cortina(6.61,10.76,.12,2.89,.175,0xdcd4bf,0x7e7262,0xf2e6d0,.127)
 cortina(11.51,15.73,.12,2.91,.175,0x38312d,0x090907,0x7c6e61,.124)
 for(const a of [6.64,13.62]){
  plano(a,a+.063,.14,1.35,.204,tinta)
  plano(a+.75,a+.813,.14,1.35,.204,tinta)
  plano(a,a+.813,1.33,1.404,.204,tinta)
 }
 texto('107',6.7,7.52,1.9,.32,.199,0x4c392e)
 vuelo(6.32,11.12,2.91,3.93,.13,.59,0x555548)
 vuelo(11.12,15.97,2.91,4.11,.13,.69,0x544c3e)
 for(const [a,b,d] of [[6.32,11.12,.61],[11.12,15.97,.705]]){
  plano(a,b,2.94,2.976,d,hueso)
  plano(a,b,3.87,3.91,d,0xc1b69e)
  for(let x=a+.12;x<b;x+=.32)trazo(x,3.05,x+.15,3.8,d+.005,.044,0x656450)
 }
 texto('SERDAN 107',7.68,10.84,3.15,.322,.627,hueso)
 trazo(9.408,3.5,9.35,3.59,.63,.039,hueso)
 // Silueta original de un hombre barbado, separada de la dirección.
 // Los trazos no reproducen el distintivo comercial de las persianas.
 const centro=14.39
 const marca=(x,y,z=.737)=>p(centro+x,y,z)
 for(const lado of [-1,1]){
  const v=(x,y,d)=>marca(x*lado,y,d)
  g.quad(v(0,3.04),v(.345,3.32),v(.37,3.62),v(0,3.79),0xe6d7af)
  g.tri(v(.37,3.62),v(0,3.91),v(0,3.73),0xe6d7af)
  g.quad(v(0,3.084,.744),v(.302,3.328,.744),v(.342,3.579,.744),v(0,3.482,.744),0x49362c)
  g.tri(v(.342,3.579,.745),v(.271,3.737,.745),v(.261,3.493,.745),0x49362c)
  g.tri(v(.06,3.637,.747),v(.238,3.68,.747),v(.175,3.594,.747),0x49362c)
  g.tri(v(0,3.525,.751),v(.14,3.506,.751),v(.193,3.438,.751),0xe6d7af)
 }
 trazo(14.325,3.383,14.456,3.383,.752,.024,marfil)
 texto('MISTER',11.45,13.816,3.376,.39,.727,0xf7efd9)
 for(let i=0;i<5;i++)trazo(11.53+i*.402,3.223,11.83+i*.402,3.223,.729,.046,0xcfbd9c)
 // En las vistas de P03 y P03a no se separan los extremos de 59 y 60.
 // El plano superficial queda limitado por sus dos aristas de inventario.
 const junta=frente(g,B,C)
 junta.plano(0,junta.L,.13,3.82,0,0xd4c4a1)
 junta.plano(0,junta.L,.13,.58,.05,0x877a68)
 junta.plano(.29,.76,.16,2.89,.02,0x3e392e)
 // Los vuelos cubren la vuelta en chaflán de ambos anuncios.
 junta.vuelo(0,.87,2.91,4.11,.025,.521,0x544c3e)
 junta.plano(.02,.87,2.94,2.976,.531,hueso)
 junta.vuelo(.87,1.67,2.84,4.01,.025,.421,0xe4d6b5)
 junta.vuelo(1.67,junta.L,2.84,4.01,.025,.32,0xd15e5e)
 const t=frente(g,C,[108.55,-121.646])
 for(const [a,b] of [[.39,2.06],[2.95,5.17],[5.36,8.13]])t.cortina(a,b,.12,2.79,.195,0xa69d89,0x574d42,0xbeb4a1,.131)
 t.vuelo(0,8.48,2.81,4.02,.05,.269,0xe3d0a9)
 t.plano(2.46,8.17,2.84,4,.281,0xd15e5e)
 t.texto('COM CHINA',3.74,7.2,3.449,.339,.3,0x37262a,.205)
 t.plano(2.31,2.93,.12,2.87,.212,0xdabc86)
 t.plano(2.31,2.93,.12,.65,.217,0x978575)
 t.plano(.03,2.31,2.84,4,.28,0xd15e5e)
 for(let i=0;i<3;i++){
  const a=.049+i*.747
  t.plano(a,a+.731,2.88,3.32,.29,[0x804d47,0x607c71,0x8a5b4a][i])
  g.quad(t.p(a+.075,3.12,.31),t.p(a+.632,3.12,.31),t.p(a+.5,2.94,.31),t.p(a+.2,2.94,.31),hueso)
  g.tri(t.p(a+.111,3.11,.32),t.p(a+.375,3.267,.32),t.p(a+.585,3.11,.32),0xcba657)
 }
 for(const u of [2.45,2.71]){
  t.plano(u,u+.19,1.08,1.33,.215,0x493c30)
  t.plano(u+.033,u+.158,1.166,1.296,.223,0x817564)
 }
 for(let i=0;i<7;i++){
  const x=2.49+i*.81
  t.plano(x,x+.797,2.862,3.31,.304,[0x5f4445,0x5c7184,0x76504c][i%3])
  g.quad(t.p(x+.09,3.1,.32),t.p(x+.72,3.1,.32),t.p(x+.55,2.933,.32),t.p(x+.23,2.933,.32),hueso)
  g.tri(t.p(x+.126,3.1,.32),t.p(x+.36,3.28,.32),t.p(x+.678,3.1,.32),[0xd7aa59,0x99ab6d,0xebd3b5][i%3])
  t.trazo(x+.174,3.055,x+.64,3.055,.33,.029,0xb57949)
  for(let j=0;j<4;j++){
   const u=x+.185+.097*j,h=3.09+((i+j)%3)*.022
   t.trazo(u,h,u+.05,h+.096,.34,.061,[0xbc5635,0xe0ab6f,0x768d4b][(i+j)%3])
  }
 }
}
export function dibujar(g,movil){miguel(g,movil);balcones(g);tienda(g,movil);locales(g,movil)}
