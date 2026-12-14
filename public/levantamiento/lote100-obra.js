// Estaciones R-001/P07 a P10. Apariencia en la fecha de las vistas.
// Perfiles, herrajes y posición de obra estimados. El paramento, la
// cubierta de C3-01, las huellas y las colisiones se conservan.
const hierro=0x24282e, perfil=0x343b43, sombra=0x191e27
function paño(g,m,x,z,X,Z,lado=1,escala=1){
 const l=Math.hypot(X-x,Z-z),c=(X-x)/l,s=(Z-z)/l
 const p=(u,y,d=0)=>[x+c*u-lado*s*d,.1+(y-.1)*escala,z+s*u+lado*c*d]
 const tira=(a,b,y,h,d,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),k)
 const caja=(a,b,y,h,t,d,k)=>g.caja(p((a+b)/2,(y+h)/2,(t+d)/2),b-a,(h-y)*escala,d-t,k,Math.atan2(s,c))
 const rayo=(a,b,w,k)=>m&&g.hilo&&w<=.11?g.hilo(p(...a),p(...b),w,k):g.viga(p(...a),p(...b),w,k)
 function trazo(a,y,b,h,d,w,k){
  if(m&&g.hilo&&w<.105)return g.hilo(p(a,y,d),p(b,h,d),w,k)
  const r=w/2/Math.hypot(b-a,h-y),u=(h-y)*r,v=(a-b)*r
  g.quad(p(a+u,y+v,d),p(b+u,h+v,d),p(b-u,h-v,d),p(a-u,y-v,d),k)
 }
 return {p,l,tira,caja,rayo,trazo}
}
// Letras de palo seco, sólo nombres legibles. El resto del cartel se
// resuelve con bandas de color y motivos propios, sin copiar la gráfica.
const letras={
 A:'002640 1232',B:'000636454433031341403000',C:'4536160501103041',
 D:'00062645412000',F:'000646 0323',G:'45361605011030414323',
 H:'0006 4046 0343',I:'2026',L:'060040',N:'00064046',O:'100105163645413010',
 P:'00063645443303',R:'00063645443303 2340',Z:'06460040',T:'0646 2620',
 'Ó':'100105163645413010 2738'
}
function rotulo(f,t,a,b,y,h,d,k){
 const paso=(b-a)/t.length
 for(let i=0;i<t.length;i++)for(const seg of (letras[t[i]]||'').split(' ')){
  const x=j=>a+(i+.12+.19*Number(seg[j]))*paso
  const v=j=>y+h*Number(seg[j])/6
  for(let j=2;j<seg.length;j+=2)f.trazo(x(j-2),v(j-1),x(j),v(j+1),d,.15*Math.min(Math.abs(paso),h),k)
 }
}

function obra(g,m){
 // La lona se lee desde el vértice de Garmendia hacia el paño salmón
 // de 38. La esquina se acota con las vistas opuestas P07a y P08.
 const f=paño(g,m,65.08,18.57,45.01,20.73,-1,.865),{p,tira,caja,rayo}=f
 const [x,,z]=p(0,0,0),[X,,Z]=p(0,0,10),e=paño(g,m,x,z,X,Z,1,.865)
 const teja=0x894538,gris=0x818388,blanco=0xe4e9eb
 // Lateral de la casa contigua. Se sigue la arista registrada en 38.
 const muro=paño(g,m,45.01,20.73,48.15,33.75,-1)
 muro.tira(0,muro.l,.09,6.94,.05,0xd8d8cf)
 for(let i=1;i<24;i++)muro.trazo(.03,i*.27,muro.l,i*.27,.081,.015,0x93959a)
 for(const u of [.22,5.93,11.1])muro.caja(u-.08,u+.08,.10,6.85,.04,.125,0xc3c6bf)
 // Malla verde en varios lienzos, con postes y cordón superior.
 for(let i=0;i<3;i++){
  const a=11.53+2.85*i,b=Math.min(a+2.85,f.l-.05)
  tira(a,b,.17,1.53,-.015,i===1?0x1f413e:0x274b49)
  for(const y of [.24,.94,1.56]){
   rayo([a,y,-.06],[(a+b)/2,y-.095,-.06],.028,0x889c98)
   rayo([(a+b)/2,y-.095,-.06],[b,y,-.06],.028,0x889c98)
  }
  rayo([b,.09,-.035],[b,i===2?3.45:1.84,-.035],.068,i===2?0x286699:perfil)
 }
 // Materiales acopiados detrás de la malla, sin invadir la acera.
 for(const [u,d,h] of [[16.95,2.56,1.68],[17.23,4.4,1.92],[16.96,6.47,1.71]]){
  const a=p(u,h,d)
  for(let i=0;i<8;i++){
   const v=i*Math.PI/4
   g.tri(a,p(u+1.22*Math.cos(v),.10,d+1.41*Math.sin(v)),p(u+1.22*Math.cos(v+.7853981634),.10,d+1.41*Math.sin(v+.7853981634)),i%2?0x987c63:0x8f7362)
  }
 }
 // Planta baja abierta, fábrica de bloque y huecos detrás del andamio.
 caja(.04,15.7,.025,.13,.09,12.2,0x83807d)
 tira(.12,15.8,.12,4.08,11.94,0x55514f)
 tira(.25,12.11,.13,3.92,7.65,0x868589)
 for(let i=1;i<14;i++)tira(.25,12.11,i*.27,i*.27+.018,7.62,0x63696d)
 for(const [a,b,y] of [[1.04,2.72,.13],[4.24,7.06,1.05],[9.62,10.92,.13]]){
  tira(a,b,y,2.92,7.59,sombra)
  tira(a,b,y,y+.09,7.55,0x54585b)
 }
 // Entrepiso en L sobre pórticos. Sólo hay perfiles en el remate.
 caja(.05,6.38,3.74,3.98,.02,7.12,gris)
 caja(.05,15.89,3.74,3.98,7.12,12.16,gris)
 for(const d of [.16,7.22,11.93]){
  const final=d<1?6.25:15.77
  caja(.06,final,3.55,3.76,d-.09,d+.09,perfil)
  for(const u of d<1?[.14,6.25]:[.14,4.05,8.15,12.08,15.74]){
   caja(u-.09,u+.09,.13,3.66,d-.09,d+.09,teja)
   rayo([u,3.96,d],[u,6.64,d],.089,perfil)
  }
  for(const y of [4.32,5.03,6.58])rayo([.12,y,d],[final,y,d],y>6?.105:.045,perfil)
 }
 for(const u of [.14,3.22,6.25,9.21,12.08,15.74]){
  const t=u<7?.1:7.2
  rayo([u,6.58,t],[u,6.58,12.04],.1,perfil)
  rayo([u,3.62,t],[u,3.62,12.04],.125,hierro)
 }
 for(const d of [2.28,4.53,9.55])rayo([.1,6.57,d],[d<7?6.28:15.8,6.57,d],.072,perfil)
 tira(15.73,18.83,.1,6.32,11.81,0xd1d0c6)
 tira(15.73,18.34,.1,2.09,11.77,0x979489)
 for(const u of [15.86,17.19,18.48])rayo([u,5.6,10.13],[u,6.03,11.81],.071,perfil)
 rayo([15.86,5.6,10.13],[18.48,5.6,10.13],.076,perfil)
 const retorno=paño(g,m,...[p(6.28,0,.11),p(6.28,0,5.95)].flatMap(([x,,z])=>[x,z]),1,.865)
 retorno.tira(0,retorno.l,4.03,6.57,0,0xd8d6cd)
 rotulo(retorno,'BACANORA',.47,5.41,5.12,.96,.02,0x989460)
 // Canto longitudinal y portantes de los cerramientos de obra.
 for(const u of [0,3.8,7.65,11.51])rayo([u,.01,.026],[u,3.21,.026],.069,perfil)
 tira(9.58,11.545,1.066,1.332,-.078,0x6894ad)
 for(const u of [9.62,10.31,11.46]){
  f.trazo(u,.901,u,1.851,-.097,.03,perfil)
  f.trazo(u,2.21,u,2.65,-.097,.03,perfil)
 }
 f.trazo(9.591,1.338,11.524,1.898,-.096,.062,perfil)
 for(const u of [.26,1.72])tira(u,u+.045,2.357,2.618,-.089,0x93abb9)
 // Tramo recto de escalera con zancas y huellas individualizadas.
 for(const u of [13.49,14.89])rayo([u,.12,2.6],[u,3.88,7.17],.145,hierro)
 for(let i=0;i<19;i++){
  const a=2.59+i*.24,y=.135+(i+1)*.202
  g.quad(p(13.43,y,a),p(14.96,y,a),p(14.96,y,a+.256),p(13.43,y,a+.256),0x524c48)
  tira(13.43,14.96,y-.074,y,a,0x352e2b)
 }
 // Anuncio en el frente y vista lateral del bastidor.
 caja(0,11.56,.085,3.21,-.048,.055,blanco)
 tira(0,11.56,.085,.401,-.062,0x262d37)
 tira(9.56,11.56,.36,3.09,-.062,0x76a2b5)
 for(const y of [.6,1.07,1.37,2.32,2.69])tira(9.56,11.56,y,y+.17,-.074,0x37526b)
 for(const [a,y,b,h] of [[6.1,2.06,6.1,2.61],[6.1,2.62,6.47,2.9],[6.47,2.9,6.83,2.62],[6.83,2.62,6.83,2.06],[6.83,2.06,6.11,2.06]])f.trazo(a-2.12,y,b-2.12,h,-.071,.079,0x417867)
 rotulo(f,'ALFA',5.01,7.06,2.26,.55,-.075,0x294c81)
 rotulo(f,'RINCÓN ZAPATA',3.24,7.55,1.43,.35,-.075,0x182735)
 tira(3.9,6.03,1.21,1.25,-.072,perfil)
 tira(.18,1.8,2.26,2.71,-.077,0x274075)
 for(let i=0;i<21;i++){
  const a=i*.447+.03,b=a+.413,h=.55+.104*(i*3%5)
  if(m&&i%3===1)continue
  for(const [u,v,U,V] of [[a,.393,a,h],[a,h,b,h],[b,h,b,.393],[a,h,a+.21,h+.13],[a+.21,h+.13,b,h]])f.trazo(u,v,U,V,-.071,.018,0x445870)
 }
 tira(.08,6.19,4.05,4.92,.054,0x403731)
 rotulo(f,'ZAPATA',.41,5.6,4.16,.63,.04,0xcb6b58)
 // Cierre bajo de lámina horizontal. A través del paño superior se ve
 // el hueco de planta baja. Anuncio alto orientado hacia Garmendia.
 e.tira(.19,6.19,2.19,3.53,2.101,0x2b2b32)
 e.caja(.035,8.07,.1,2.18,-.065,.063,0x97a7b3)
 for(let i=0;i<14;i++){
  const y=.12+.145*i
  e.tira(.037,8.05,y,y+.049,-.082,0x616e7e)
  e.tira(.037,8.05,y+.05,y+.085,-.087,0xe0e6ea)
 }
 e.caja(6.15,12.15,.11,3.62,.078,.28,0x989187)
 e.tira(6.14,8.06,2.18,3.55,-.07,0xa9a49b)
 e.caja(.012,7.95,4.03,6.59,.01,.087,0xf0eeea)
 rotulo(e,'BACANORA',7.01,.81,5.12,1.05,-.018,0x85804b)
 rotulo(e,'HIDALGO',4.95,1.08,4.51,.432,-.018,0xa15a4b)
}

// Barandal en dos direcciones con paños abiertos, barrotes y lámina.
function barandal(f,a,b,n,tipo,d=-.04){
 const {tira,rayo,trazo}=f, mixto=tipo==='chapa'
 const pie=mixto ? .39 : .65,cima=mixto?1.38:1.53
 for(let i=0;i<=n;i++){
  const u=a+(b-a)*i/n
  rayo([u,pie-.04,d],[u,cima+.04,d],.054,hierro)
  if(!i)continue
  const v=a+(b-a)*(i-1)/n
  if(mixto&&i%2){
   // Frente continuo bajo las riostras, de canal horizontal. El
   // pliegue claro queda delante del fondo y detrás de la diagonal.
   tira(v,u,pie,cima,d+.061,0xbccfdf)
   for(let j=0;j<5;j++){
    const y=pie+.027+j*.19
    tira(v,u,y,y+.061,d+.046,0x748999)
    tira(v,u,y+.063,y+.112,d+.032,0xe3edf3)
   }
   trazo(v,i===3?cima:pie,u,i===3?pie:cima,d-.04,.069,hierro)
  }else if(tipo!=='abierto'){
   if(mixto)tira(v,u,pie,.66,d+.05,0x3f4956)
   for(let j=1;j<12;j++){
    const x=v+(u-v)*j/12
    trazo(x,pie,x,cima,d,.038,hierro)
   }
  }
 }
 for(const y of [pie+.024,(pie+cima)/2,cima])rayo([a,y,d],[b,y,d],y===cima?.093:.041,hierro)
}

// P09 y P09a. Los montantes del puesto se leen por delante de las
// diagonales. El bastidor alto se pliega hacia el interior en las puntas.
function puesto(g,f){
 const {p,tira,trazo,rayo,caja}=f
 const aluminio=0xa6b6bd,gris=0x80939c,d=-.241
 for(const [a,b] of [[13.104,14.97],[14.97,16.61]]){
  for(const u of [a,b]){
   if(u===14.97&&u===b)continue
   rayo([u,1.34,d],[u,3.12,d],.051,u===14.97?0xb89f81:gris)
   rayo([u,3.12,d],[u,3.12,.765],.043,gris)
  }
  for(const y of [1.44,2.21,3.11])rayo([a,y,d],[b,y,d],.039,aluminio)
  for(let i=1;i<10;i++){
   const x=a+i*(b-a)/10
   trazo(x,1.39,x,i%3===0?3.11:2.493,d,.024,gris)
  }
 }
 // Mueble claro con entrepaños, vitrina y retorno en el hueco contiguo.
 caja(11.55,12.39,.18,1.57,.385,.967,0x90a2aa)
 tira(11.612,12.334,.689,1.447,.361,0x607786)
 for(const y of [.843,1.24,1.56,2.041,2.48,2.905]){
  caja(11.5,12.43,y,y+.044,.32,.975,aluminio)
  if(y<1.5)tira(11.58,12.356,y,y+.093,.299,0x38505c)
 }
 for(const x of [11.53,12.39])for(const z of [.364,.92])rayo([x,1.57,z],[x,2.937,z],.048,gris)
 // Tablero del puesto bajo el bastidor de dos hojas.
 caja(14.88,16.43,.124,1.26,.761,1.379,0x606b6c)
 caja(14.83,16.49,1.242,1.354,.611,1.44,0xa1a49b)
 for(const y of [1.382,1.895,2.331]){
  g.quad(p(14.96,y,.718),p(16.38,y,.718),p(16.38,y,1.266),p(14.96,y,1.266),0x81888b)
  trazo(14.96,y,16.38,y,.715,.053,aluminio)
 }
 for(const x of [14.96,16.38])rayo([x,1.35,.731],[x,2.362,.731],.045,aluminio)
}

function terraza(g,m){
 // C3-01. Origen en la esquina de 43, aristas 0, 1 y 2. El fondo
 // del local se sugiere con mobiliario y un paño discontinuo de ladrillo.
 const a=[75.3348554,20.9391593],b=[76.2589761,25.8278854]
 const f=paño(g,m,...a,99.947,17.871),{p,tira,caja,rayo,trazo}=f
 const vuelta=paño(g,m,...a,...b,-1),fondo=paño(g,m,...b,80.394,40.754,-1)
 const madera=0x5b4336,acero=0x2b333d,antracita=0x343942
 // Plafón bajo los pliegues. Quedan a la vista los claros y riostras.
 g.quad(p(.21,4.14,.17),p(20.84,4.14,.17),p(20.84,4.14,13.74),p(1.57,4.14,13.74),0x34363c)
 g.quad(p(.25,.126,.17),p(20.84,.126,.17),p(20.84,.126,13.74),p(1.57,.126,13.74),0x695b51)
 for(const u of [1.64,4.37,8.53,12.71,16.84,20.71]){
  rayo([u,4.01,.24],[u,4.01,13.72],.14,madera)
  if(u>4)rayo([u,.12,6.16],[u,4.12,6.16],.134,acero)
 }
 for(const d of [.39,2.24,4.17,6.16,9.78,13.4])rayo([1.15,3.91,d],[20.79,3.91,d],.099,hierro)
 for(const [u,v] of [[1.6,4.19],[4.39,12.48],[12.73,20.68]]){
  tira(u,v,2.95,4.11,6.18,0x624334)
  for(let i=0;i<6;i++)tira(u,v,3.12+i*.154,3.142+i*.154,6.14,0x392e2a)
  tira(u,v,.115,.984,6.17,0x674735)
  tira(u,v,.92,1.05,6.08,perfil)
  for(let x=u+.02;x<v;x+=1.27)trazo(x,.978,x,3.01,6.15,.058,acero)
 }
 for(const [u,v] of [[1.46,4.4],[5.8,9.66],[10.68,14.5],[15.94,20.81]]){
  tira(u,v,.12,4.14,12.63,0x624539)
  tira(u+.51,v-.49,.93,2.93,12.59,0x29252b)
  tira(u+.51,v-.49,1.92,2.45,12.56,0x374653)
 }
 // Mesas con pedestal y asiento a lo largo del vano.
 for(const [x,z] of [[1.56,1.74],[3.28,3.72],[7.49,3.23],[9.41,1.99],[11.16,4.31],[14.61,2.22],[15.8,4.48]]){
  caja(x-.59,x+.59,.91,1,z-.39,z+.39,0x896044)
  rayo([x,.12,z],[x,.92,z],.113,hierro)
  for(const v of [-.75,.75]){
   const t=x+v
   tira(t-.2,t+.2,.52,1.14,z+.22,0x51392f)
   g.quad(p(t-.2,.55,z-.21),p(t+.2,.55,z-.21),p(t+.2,.55,z+.22),p(t-.2,.55,z+.22),0x6f5240)
   for(const w of [-.16,.16])trazo(t+w,.12,t+w,.54,z,.05,hierro)
  }
 }
 // Luz bajo la marquesina. Viguetas en celosía y tensores de borde.
 caja(-.15,4.69,3.68,4.24,-1.14,.35,0x28323e)
 tira(-.15,4.69,4.21,5.07,-.064,0x293542)
 for(const d of [-1.17,.11]){
  for(const y of [3.65,4.19])rayo([-.15,y,d],[4.72,y,d],.061,hierro)
  for(let i=0;i<7;i++)trazo(-.145+.69*i,i%2?4.18:3.69,.545+.69*i,i%2?3.69:4.18,d-.018,.047,0x535f6d)
 }
 for(const x of [.09,2.32,4.48]){
  rayo([x,3.62,-1.12],[x,3.62,4.13],.10,madera)
  rayo([x,3.68,-1.15],[x,1.51,-.045],.038,perfil)
 }
 // Barandales sobre el antepecho existente y cierre retranqueado.
 barandal(vuelta,.04,vuelta.l,3,'abierto')
 barandal(fondo,0,8.94,5,'abierto')
 barandal(f,.012,4.49,3,'abierto')
 barandal(f,4.5,8.46,2,'reja',.36)
 barandal(f,8.49,16.68,5,'chapa',-.205)
 puesto(g,f)
 // Diagonales pintadas de la fachada y apoyos interiores.
 for(const [u,v,h] of [[5.705,7.441,5.089],[14.138,12.649,5.212]]){
  // Envolvente del perfil de la ficha, hasta la cara inferior del pliegue.
  rayo([u,.65,.15],[v,h,.15],.483,0x37434c)
  for(let i=1;i<6;i++){
   const t=i/7,x=u+t*(v-u),y=.65+t*(h-.65)
   trazo(x-.191,y-.12,x+.182,y+.18,-.104,.098,i%2?0x365262:0x435654)
  }
  rayo([u+.33,.12,3.28],[v+.33,4.04,3.28],.277,0x393937)
 }
 for(const u of [4.39,8.53,12.71,16.85]){
  tira(u-.188,u+.188,.642,4.26,-.042,u===12.71?hierro:0xb8b4ac)
  trazo(u,1.54,u,4.63,-.07,.061,perfil)
 }
 for(const y of [1.62,2.47,3.22,4.08])trazo(8.56,y,16.78,y,-.028,.035,acero)
 // Retorno de bar y estantes visibles bajo el toldo.
 caja(.44,3.98,1.13,1.25,4.7,5.21,0x755743)
 tira(.49,3.92,.15,1.13,4.73,0x847662)
 for(let i=0;i<4;i++){
  const u=.55+i*.84
  tira(u,u+.72,.34,1.02,4.705,0x998d76)
 }
 for(let i=0;i<9;i++)trazo(16.88+.442*i,1.001,16.88+.442*i,2.68,-.171,.026,0x76818b)
 tira(16.71,20.99,2.746,3.708,.106,0x1d252c)
 for(const x of [8.49,12.68,16.82]){
  rayo([x,3.81,-.68],[x,4.06,.41],.049,perfil)
  rayo([x,3.81,-.68],[x,1.54,-.053],.037,perfil)
 }
 rayo([8.49,3.81,-.68],[16.82,3.81,-.68],.053,perfil)
 // Remates de chapa, contravientos y quiosco de marcos oscuros.
 for(let i=0;i<4;i++){
  const u=4.402+i*4.08013,v=u+4.08013
  const y=5.121
  g.quad(p(u,4.18,-.026),p(v,4.18,-.026),p(v,y,-.026),p(u+2.04,4.46,-.026),antracita)
  g.tri(p(u,4.18,-.026),p(u+2.04,4.46,-.026),p(u,y,-.026),antracita)
  trazo(u,4.18,v,4.18,-.042,.083,0x523a31)
 }
 tira(16.68,21.08,.122,1.02,-.091,0x666e76)
 tira(16.68,21.08,1.016,2.804,-.094,sombra)
 for(let i=0;i<5;i++){
  const a=16.76+i*.845
  tira(a,a+.795,1.105,2.706,-.117,i%2?0x25303a:0x303842)
  tira(a+.061,a+.11,1.115,2.69,-.132,0x495362)
  trazo(a,1.04,a,4.25,-.157,.063,acero)
 }
 for(const y of [1.03,2.65,4.16])rayo([16.69,y,-.14],[21.05,y,-.14],.083,perfil)
 for(let j=0;j<3;j++)rayo([16.77+j*1.4,2.68,-.14],[16.77+j*1.4,4.18,-.14],.056,perfil)
 tira(16.72,21.06,3.68,4.22,-.172,0x636c73)
}

// Chapa vista en P09a y P10. C3-01 documenta la transición sobre
// la porción occidental del frente provisional OB-21. Acaba en x=107.6.
function lamina(g,m){
 const A=[96.23,18.13],B=[100.45,15.935],C=[107.6,15.4]
 const f=paño(g,m,...A,...B),h=paño(g,m,...B,...C)
 for(const k of [f,h]){
  const n=Math.round(k.l/.155),{p,l,tira,trazo}=k
  tira(0,l,.082,.297,0,0xe6e5de)
  tira(0,l,.283,4.385,0,0xb4c0c9)
  for(let i=0;i<n;i++){
   const a=i*l/n,b=(i+1)*l/n
   g.quad(p(a,.277),p(a+.033,.277,-.039),p(a+.033,4.39,-.039),p(a,4.39),0x8c9fac)
   g.quad(p(a+.033,.277,-.039),p(a+.069,.277),p(a+.069,4.39),p(a+.033,4.39,-.039),0xc5d0d7)
   if(!(i%5))trazo(b-.021,.304,b-.021,4.35,-.012,.018,0x92a3b2)
  }
  tira(0,l,4.354,4.481,-.06,0x8e503f)
  tira(0,l,4.27,4.357,-.062,0x593c36)
 }
 // Remate interior del pequeño cambio de alineación entre edificios.
 g.quad(f.p(0,4.363),f.p(f.l,4.363),[100.63,4.363,17.89],[96.23,4.363,18.41],0x51545a)
 g.quad(h.p(0,4.373),h.p(h.l,4.373),[107.6,4.373,16.04],[100.45,4.373,16.53],0x7b7976)
 for(const u of [1.73,6.416]){
  h.tira(u-.473,u+.473,1.613,2.287,-.063,0x697b87)
  h.tira(u-.41,u+.41,1.654,2.241,-.08,0x354453)
  for(let i=0;i<8;i++)h.trazo(u-.39,1.695+.073*i,u+.39,1.695+.073*i,-.096,.04,0x97a6b0)
 }
 for(const u of [4.19,5.59])h.trazo(u,.25,u,1.643,-.071,.038,perfil)
 h.trazo(4.19,1.643,5.59,1.643,-.071,.045,perfil)
 h.caja(4.21,4.29,1.005,1.129,-.126,-.058,perfil)
}

// Poste y bolardos del andén de Garmendia, vistos desde P08 y P08a.
// La posición se limita a la faja del andén trazada en la planta C22.
function andén(g,m){
 const r=paño(g,m,74.199,16.708,79.404,44.241,-1)
 const {p,rayo}=r
 for(const u of [7.48,11.96]){
  g.tubo(p(u,.092,.31),p(u,.88,.31),.067,hierro,6)
  g.tubo(p(u,.843,.31),p(u,.925,.31),.079,perfil,6)
 }
 const u=11.28
 g.tubo(p(u,.089,.51),p(u,8.57,.51),.148,0x726556,7,.082)
 rayo([u,7.81,-.94],[u,7.81,1.96],.109,0x645746)
 for(const d of [-.83,-.05,1.01,1.84]){
  rayo([u,7.83,d],[u,8.055,d],.081,perfil)
  if(d===-.83||d===1.84)rayo([u,6.98,.51],[u,7.8,d],.054,perfil)
 }
 // Señal vista de canto en la curva del chaflán.
 rayo([3.14,.09,.38],[3.14,2.94,.38],.06,0x60676a)
 r.caja(2.87,3.42,2.27,2.86,.37,.404,0x818992)
}

export function dibujar(g,movil){
 obra(g,movil)
 terraza(g,movil)
 lamina(g,movil)
 andén(g,movil)
}
