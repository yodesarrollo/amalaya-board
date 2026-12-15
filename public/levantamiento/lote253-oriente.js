import {mata,mataFlor} from './arriates.js'
// R-002 / P05–P09 · Chihuahua, Garmendia y desembocadura en la plaza.
// Acabados y elementos de calle a partir de las vistas consecutivas.
// Las posiciones en los frentes son las del modelo. Los demás espesores,
// tonalidades y alturas aparentes se interpretan, sin cambiar la planta.
import {colorFollaje} from './follaje.js'

const cal=0xede9df,cantera=0xc7bfb2,hierro=0x282831,oro=0xe5aa30,rojo=0xb44d50
const pi=Math.PI
function frente(g,[x,z],[X,Z],signo=1){
 const a=Math.atan2(Z-z,X-x),u=Math.cos(a),v=Math.sin(a),L=Math.hypot(X-x,Z-z)
 const p=(s,h,d=0)=>[x+s*u-signo*v*d,h,z+s*v+signo*u*d]
 const panel=(s,t,h,H,d,c)=>g.quad(p(s,h,d),p(t,h,d),p(t,H,d),p(s,H,d),c)
 const cara=(s,h,H,d,D,c)=>g.quad(p(s,h,d),p(s,h,D),p(s,H,D),p(s,H,d),c)
 const losa=(s,t,h,d,D,c)=>g.quad(p(s,h,d),p(t,h,d),p(t,h,D),p(s,h,D),c)
 const caja=(s,t,h,H,d,D,c)=>g.caja(p((s+t)/2,(h+H)/2,(d+D)/2),Math.abs(t-s),H-h,Math.abs(D-d),c,a)
 function linea(x,y,X,Y,d,w,c){
  if(g.hilo)return g.hilo(p(x,y,d),p(X,Y,d),w,c)
  const t=w/2/Math.hypot(X-x,Y-y),dx=t*(Y-y),dy=t*(x-X)
  g.quad(p(x+dx,y+dy,d),p(X+dx,Y+dy,d),p(X-dx,Y-dy,d),p(x-dx,y-dy,d),c)
 }
 function marco(x,r,h,H,w,d,c){
  panel(x-r-w,x+r+w,H,H+w,d,c)
  losa(x-r,x+r,H,d-.12,d,0x786b68)
  for(const k of [-1,1]){
   const s=x+k*r
   panel(s,s+k*w,h,H,d,c)
   cara(s,h,H,d-.12,d,c===cal?0xaaa69d:0x655859)
   cara(s+k*w,h,H+w,d-.12,d,c===cal?cantera:0x827571)
  }
 }
 function reja(x,r,h,H,n,d,c=hierro){
  for(let i=0;i<=n;i++){
   const s=x-r+i*2*r/n
   linea(s,h,s,H,d,.026,c)
  }
  for(const t of [h,h+(H-h)*.44,h+(H-h)*.68,H])linea(x-r,t,x+r,t,d+.013,.034,c)
 }
 function sol(x,y,r,d,c,n){
  const v=i=>p(x+r*Math.cos(i*pi/n),y+r*Math.sin(i*pi/n),d)
  for(let i=0;i<n;i++)g.tri(v(i),v(i+1),p(x,y,d),i%2?c:0x191a22)
  for(let i=1;i<n;i++)linea(x,y,x+r*Math.cos(i*pi/n),y+r*Math.sin(i*pi/n),d+.018,.045,c)
 }
 return {p,panel,cara,losa,caja,linea,marco,reja,sol,L}
}

// C21/40. Ejes según redFootprint y sección blanca de B3-01,
// sobre los tres vanos de cada paño, de poniente a oriente.
function chihuahua(g){
 const f=frente(g,[91.8,-39.151],[105,-39.767],-1)
 const madera=0x644e48,borde=0x523e3b
 f.panel(.4,3.5,.18,2.95,.098,0x56626a)
 f.marco(1.95,1.55,.16,2.95,.08,.175,borde)
 f.reja(1.95,1.52,.22,2.92,17,.199)
 for(const x of [1.12,1.95,2.78])f.panel(x-.04,x+.04,.22,2.92,.139,0x323335)
 for(let j=0;j<13;j++){
  const x=.65+.224*j
  g.tri(f.p(x-.143,.194,.149),f.p(x+.09,.194,.149),f.p(x+.204*Math.sin(j*2.4),.87+.35*Math.cos(j*4.7),.146),[0x496046,0x707c42,0x638144][j%3])
 }
 for(const x of [5.05,7.98]){
  f.caja(x-.18,x+.18,2.46,2.88,.01,.254,0x523b31)
  f.panel(x-.184,x+.184,2.53,2.58,.258,0x9d835c)
 }
 f.panel(5.46,7.56,.105,2.14,.10,0x414550)
 f.panel(5.88,7.14,.105,2.14,.115,0x282525)
 f.reja(6.51,1.045,.118,2.12,7,.17,0x5f5351)
 f.sol(6.51,2.1,1.045,.116,0x7a6156,10)
 f.panel(5.45,7.57,2.04,2.127,.185,borde)
 for(const x of [5.48,6.52,7.54])f.panel(x-.033,x+.033,.102,2.09,.19,madera)
 f.panel(8.365,12.215,.11,2.89,.099,borde)
 f.marco(10.29,1.924,.10,2.89,.095,.155,madera)
 f.panel(8.46,12.12,.54,2.18,.131,0x291f23)
 for(let i=0;i<=20;i++){
  const x=8.46+.183*i
  f.linea(x,.53,x,2.18,.17,.056,0x5e5050)
 }
 for(const y of [.535,1.23,1.58,2.18])f.panel(8.405,12.175,y-.043,y+.043,.187,madera)
 f.sol(10.29,2.217,.636,.195,0x775b52,12)
 f.linea(10.29,.105,10.29,2.16,.201,.039,0x34282a)
 for(const x of [6.51,10.29])f.caja(x-.16,x+.16,3.427,3.55,.01,.18,0xa6abac)
 const r=frente(g,[80.62,-38.629],[91.8,-39.151],-1)
 // Dos ventanas más bajas que la puerta. El aplanado salva el canto
 // de los huecos altos de la ficha anterior en las dos representaciones.
 r.panel(0,r.L,.063,4.126,.099,0xb0604f)
 r.cara(0,.063,4.126,0,.099,0x994f43)
 r.cara(r.L,.063,4.126,0,.099,0x994f43)
 r.panel(5.514,6.766,.113,1.045,.129,0x322f31)
 for(const [x,w,b,H,n] of [[2.58,.43,.683,1.834,6],[6.14,.625,.135,2.545,6],[9.44,.889,.587,1.662,12]]){
  const pie=x===6.14?1.04:b
  r.marco(x,w,b,H,.205,.193,0x807779)
  r.panel(x-w,x+w,pie,H,.126,0x515c69)
  r.panel(x-w,x+w,b-.06,b,.19,0x8e8080)
  r.reja(x,w,pie,H,n,.207)
  r.linea(x,pie,x,H,.169,.043,0x1b1a22)
  for(const s of [-1,1]){
   r.linea(x,pie+.13,x+s*w*.56,(pie+H)/2,.214,.018,hierro)
   r.linea(x,H-.13,x+s*w*.56,(pie+H)/2,.214,.018,hierro)
  }
 }
 // Terraza de la ficha. Mantener descubierto el interior.
 r.panel(.4,10.8,4.59,4.87,.024,0xae5342)
 // La reja continúa sobre la baranda existente hasta el alero.
 for(let i=0;i<=44;i++){
  const x=.392+i*10.408/44
  r.linea(x,5.625,x,7.53,-.219,.037,0x443e3e)
 }
 for(const h of [6.827,7.434])r.linea(.392,h,10.8,h,-.186,.049,0x655e56)
 for(const x of [5.68,8.42]){
  r.caja(x-.153,x+.153,4.825,7.582,-.341,-.04,0xbda387)
  r.panel(x-.151,x+.151,4.854,7.528,-.031,0xd3baa0)
 }
 // Sólo el canto frontal, sin cubrir la terraza.
 r.panel(.265,10.97,7.515,7.697,.049,0x5b4339)
 r.losa(.265,10.97,7.515,-.79,.049,0x583e36)
 for(const x of [2.64,3.12,5.98,8.78]){
  r.panel(x-.18,x+.18,4.86,5.109,-.39,0x934936)
  mataFlor(g.tri,r.p(x,5.096,-.44),.207,.32,Math.round(x*10))
 }
 for(const x of [2.58,6.14,9.44])r.linea(x-.85,3.917,x+.81,3.905,.109,.018,0x9a493f)
 r.caja(7.12,7.28,1.32,1.48,.015,.145,cantera)
 g.tubo(r.p(7.2,1.4,.145),r.p(7.2,1.4,.18),.069,0x706663,7)
 r.linea(7.2,1.32,7.2,.24,.117,.035,cantera)
}

// C21/41. La pilastra, los zócalos y las guardas de esquina
// se leen en la secuencia P06–P07a por las dos calles.
function esquina(g){
 const p=[65.48577,-36.82626]
 const f=frente(g,p,[80.48021,-37.82364],-1)
 const t=frente(g,p,[67.88873,-21.97642])
 for(const a of [f,t]){
  a.panel(-.02,a.L,.092,.63,.043,0xe1dccc)
  a.panel(-.13,.666,.105,3.758,.145,cal)
  for(const x of a===f?[3,8,12]:[a.L-12.5,a.L-8.5,a.L-3.5]){
   const r=a===f?.674:.608,H=a===f?2.74:2.7
   a.marco(x,r,.59,H,.169,.139,cal)
   a.reja(x,r,.606,H,11,.181,0x33353f)
   a.panel(x-r-.16,x+r+.16,.515,.599,.142,cal)
   a.losa(x-r,x+r,.6,-.08,.145,0xbdb8ae)
  }
 }
 f.panel(14.82,f.L,.101,3.812,.132,cal)
 f.caja(13.973,14.247,1.12,1.491,.018,.132,cantera)
 f.linea(14.11,1.4,14.11,3.72,.145,.039,0x736b61)
 // La puerta se sitúa entre los huecos interiores de Garmendia.
 t.marco(9.03,.59,.13,2.745,.205,.152,cal)
 t.panel(8.44,9.62,.112,2.75,.051,0x3b2d2d)
 for(const s of [-1,1]){
  const x=9.03+s*.258
  t.panel(x-.219,x+.219,.32,1.05,.077,0x59413a)
  t.panel(x-.219,x+.219,1.18,2.44,.077,0x2b2426)
  for(const k of [-1,1])t.linea(x+k*.069,1.19,x+k*.069,2.43,.111,.028,0x483736)
 }
 t.sol(7.82,1.87,.32,.067,0x403a36,8)
 t.caja(9.41,9.56,2.95,3.21,.016,.17,cantera)
 for(const x of [.60,1.98,3.16,4.55,6.02]){
  g.tubo(f.p(x,.092,1.55),f.p(x,.937,1.55),.059,oro,5)
 }
 // Pasamanos azul sobre el tramo de acera que linda con la entrada.
 const azul=0x1475c7
 for(const x of [5.21,6.69,8.09,9.57,11.03,12.38]){
  t.linea(x,.104,x,.985,.875,.058,azul)
 }
 for(const h of [.565,.98]){
  t.linea(5.21,h,12.38,h,.875,.053,azul)
 }
}

// P05–P07. La acera norte de C24 sigue el segmento interior de
// VISUAL_FIT hasta la vuelta de Garmendia. La malla acaba contra el
// retorno corto de P04a, sin construir un fondo en el estacionamiento.
function solar(g,m){
 const A=[64.083,-44.291],B=[106,-46.085]
 const f=frente(g,A,B),b=frente(g,B,[110,-48.5])
 const gris=0x625950
 function malla(f,a,b,n){
  const paso=(b-a)/n,h=.261,H=1.616
  for(let j=0;j<=n;j++){
   const x=a+paso*j
   f.linea(x,.066,x,H+.09,0,.061,0x4a4b49)
  }
  for(const y of [h,H])f.linea(a,y,b,y,0,.052,gris)
  f.caja(a,b,.013,.248,-.11,.05,0xb8afa0)
  const ancho=.246
  for(let i=0;a+i*ancho<b+H-h;i++){
   const x=a+i*ancho
   const u=Math.max(a,x-(H-h)),v=Math.min(b,x)
   if(v-u<.012)continue
   f.linea(u,h+x-u,v,h+x-v,.012,.013,0x646966)
   f.linea(u,H-x+u,v,H-x+v,.014,.013,0x555d59)
  }
 }
 malla(f,2.73,f.L,15)
 malla(b,.018,b.L,2)
 // Ladrillo aparente de la jardinera del vértice.
 const r=frente(g,A,[63.56,-47.2])
 for(const a of [f,r]){
  a.caja(.003,2.73,.043,.776,-.29,.021,0xa8745c)
  a.caja(.01,2.731,.775,.864,-.309,.048,0xcfc7b8)
  for(let j=1;j<7;j++)a.linea(.01,.066+.099*j,2.71,.066+.099*j,.031,.018,0x705e55)
  a.losa(.17,2.65,.869,-.28,-.041,0x624b37)
  for(let j=0;j<9;j++){
   const pie=a.p(.292+j*.278,.868,-.169)
   const n=j+(a===r?9:0)
   if(n%3===1)mataFlor(g.tri,pie,.185,.404,n,12)
   else mata(g.tri,pie,.19,.294+.086*Math.cos(n*1.67),n,13)
  }
 }
 f.caja(.75,1.286,.02,3.14,-1.53,-.98,0xb78062)
 for(let j=0;j<21;j++)f.linea(.75,.98+.101*j,1.28,.98+.101*j,-.955,.014,0x825640)
 for(const [x,d,H,r,c] of [[.09,.54,7.1,.13,0x99958d],[4.62,.46,6.64,.088,0x534032],[23.42,.86,6.72,.125,0xb1afa7],[36.65,.851,6.84,.079,0x473c37]]){
  g.tubo(f.p(x,.06,d),f.p(x,H,d),r,c,6,r*.79)
 }
 f.caja(.97,1.039,.09,2.37,.615,.674,0x928b84)
 f.panel(.759,1.29,1.95,2.28,.695,0xd0a43b)
 for(const h of [5.14,5.85])for(const [a,d,x,D] of [[4.62,.46,23.42,.86],[23.42,.86,36.65,.851]]){
  const q=(t,e=0)=>f.p(a+t*(x-a),h-.48*Math.sin(t*pi)+e,d+t*(D-d))
  for(let j=0;j<5;j++){
   const u=j/5,v=(j+1)/5
   if(g.hilo)g.hilo(q(u),q(v),.018,0x494543)
   else g.quad(q(u,-.009),q(v,-.009),q(v,.009),q(u,.009),0x494543)
  }
 }
 for(const d of [.22,3.75]){
  r.linea(3.04,.73,7.75,.73,d,.109,oro)
  for(const a of [3.12,5.31,7.63])r.linea(a,.022,a,.75,d,.072,oro)
 }
 // Troncos situados por P05 / P05a y contracampos P06 / P06a.
 let semilla=0
 function copa(x,h,d,w,alto,familia){
  const n=m?6:8,s=++semilla
  // Superponer abanicos a dos alturas, ocultando sus tallos en la copa.
  for(let j=0;j<n;j++){
   const t=2*pi*j/n+s*1.76,r=w*(1+.18*Math.sin(s+j*5.48))
   const sol=1.16+.11*Math.sin(s+j*2.4),dh=.26*Math.cos(s*1.54+j*2.7)
   const punta=(a,y,m=1)=>f.p(x+m*r*Math.cos(t+a),h+alto*y+dh,d+m*r*.84*Math.sin(t+a))
   g.tri(punta(-.66,-.52),punta(.56,.57),punta(0,.26,-.23),colorFollaje(familia,sol-.34))
   g.tri(punta(.69,.85),punta(-.64,.04),punta(0,-.1,-.23),colorFollaje(familia,sol))
  }
 }
 for(const [x,d,w,r,H] of [[1.85,-1.22,1.94,.14,4.8],[7.52,.21,1.52,.098,4.03],[14.63,.2,2.65,.203,3.56],[17.19,.17,2.82,.155,4.35],[25.73,-.18,1.83,.107,4.92],[30.89,.16,1.99,.099,4.25],[32.1,-.24,1.65,.077,4.95],[39.9,-.19,1.54,.08,3.67]]){
  const pie=f.p(x,.019,d),horquilla=f.p(x+.173,1.56,d-.098)
  g.tubo(pie,horquilla,r,gris,5,.86*r)
  const n=w>2?5:3,familia=w>2?0:r<.1?2:3
  for(let j=0;j<n;j++){
   const t=(2*pi*j/n)+x*.239,a=x+.99*w*Math.cos(t),b=d+.84*w*Math.sin(t),h=H+.53*Math.sin(j*4.62+x)
   const fin=f.p(a,h,b)
   g.tubo(horquilla,fin,r*.65,0x55493d,3,r*.25)
   copa(a,h,b,w*.932,w*.637,familia)
  }
  copa(x,H+w*.57,d,w*1.16,w*.69,familia)
 }
}
// Dos plantas separadas. El paño de enlace dibuja sólo lo que se
// ve entre las aristas de EB-NW y EB-SW en P07a y P08. El acceso, la
// cubierta, el lindero y el patio de la malla de inventario se conservan.
function enlace(g){
 const f=frente(g,[67.88873,-21.97642],[69.8,-17.3])
 const verde=0x789465,azul=0x1458b9
 f.panel(0,.94,.055,4.44,0,verde)
 f.panel(.94,f.L,.05,5.74,0,azul)
 f.panel(0,.94,4.19,4.36,.118,cal)
 f.panel(.94,f.L,4.83,5.014,.125,cal)
 f.panel(.94,f.L,5.45,5.64,.1,cal)
 f.panel(.94,f.L,.11,.597,.018,0x164c9e)
 f.linea(.94,.609,1.4,.609,.04,.048,0x5994d5)
 f.linea(3.99,.609,f.L,.609,.04,.048,0x5994d5)
 const x=2.691,r=.94,h=2.837,w=.347
 f.panel(x-r,x+r,.114,h,.033,0x392e2a)
 f.sol(x,h,r,.032,0x474750,14)
 f.reja(x,.917,2.235,h,13,.071)
 f.panel(x-r,x+r,2.14,2.25,.082,0x63473d)
 for(const s of [-1,1]){
  const a=x+s*r,b=a+s*w,m=x+s*.438
  f.panel(a,b,.112,h,.144,cal)
  f.cara(a,.112,h,.038,.144,cantera)
  f.cara(b,.112,h,0,.144,cantera)
  f.panel(a-.04*s,b+.041*s,h-.053,h+.047,.188,cantera)
  f.panel(a-.029*s,b+.043*s,.112,.462,.169,cantera)
  f.panel(m-.39,m+.39,.216,.716,.063,0x594236)
  f.panel(m-.39,m+.39,.796,2.105,.067,0x211d20)
  f.reja(m,.363,.82,2.07,5,.093,0x675343)
  for(const e of [-1,1])f.linea(m,.84,m+e*.265,1.11,.117,.025,0x675343)
  f.linea(x+.067*s,.569,x+.067*s,.87,.117,.032,cantera)
 }
 const punto=(j,R,d)=>f.p(x+R*Math.cos(j*pi/12),h+R*Math.sin(j*pi/12),d)
 for(let j=0;j<12;j++){
  g.quad(punto(j,r,.03),punto(j,r,.144),punto(j+1,r,.144),punto(j+1,r,.03),cantera)
  g.quad(punto(j,r,.144),punto(j,r+w,.144),punto(j+1,r+w,.144),punto(j+1,r,.144),cal)
  for(const k of [.056,.162,.262])(g.hilo||((a,b,t,c)=>g.quad(a,b,punto(j+1,r+k+t,.155),punto(j,r+k+t,.155),c)))(punto(j,r+k,.158),punto(j+1,r+k,.158),.029,0xbdb49e)
 }
 f.panel(x-.098,x+.098,h+r+.018,h+r+w+.079,.179,0xe7dbcb)
 f.caja(x+r+w+.06,x+r+w+.26,.914,1.231,.021,.14,cantera)
 f.losa(x-r,x+r,.151,.025,.39,0x574f47)
 f.panel(x-r,x+r,.065,.151,.39,0x6d6459)
 // Acento de forja en las cinco luces ya restituidas por lote100.
 const t=frente(g,[69.8,-17.3],[72.8,5.45])
 if(g.hilo)g.hilo(t.p(8.62,3.38,.02),t.p(8.62,3.38,.71),.05,hierro)
 else g.viga(t.p(8.62,3.38,.02),t.p(8.62,3.38,.71),.05,hierro)
 g.tubo(t.p(8.59,3.14,.45),t.p(8.65,3.14,.45),.249,hierro,8)
 for(const s of [3,6.8,10.6,14.4,18.2]){
  for(const a of [-1,1]){
   const k=s+a*.34
   t.linea(s,2.99,k,2.69,.071,.034,0x756a58)
   t.linea(k,2.69,k+a*.17,2.86,.071,.03,0x756a58)
  }
  t.linea(s-.705,3.042,s+.705,3.042,.082,.034,0x756a58)
 }
}

// Garmendia. Testero existente del ala este y tramo hasta la reja
// C30-patio-sur-31. La parte baja no prolonga ni cubre el ala este.
// Las cinco arcadas que miran a la plaza permanecen abiertas.
function garmendia(g,m){
 const f=frente(g,[60,-10.27],[57.85,-24])
 const gris=0xb4a893
 f.panel(.164,f.L,.06,5.9,.129,rojo)
 f.panel(.154,f.L,.06,.732,.143,gris)
 f.panel(.154,f.L,.71,.813,.158,0xd4c7bc)
 f.panel(.16,f.L,4.944,5.087,.156,cal)
 f.panel(.146,f.L,5.665,5.817,.178,cantera)
 for(const s of [.304,f.L-.242])f.panel(s-.236,s+.236,.11,5.91,.181,cal)
 // P08 a 271° distingue tres ejes separados por el medidor.
 for(const x of [3.16,7.08,10.84]){
  f.marco(x,.96,.69,3.329,.229,.289,cal)
  f.panel(x-.961,x+.961,.706,3.33,.176,0x32272a)
  f.panel(x-.897,x+.897,1.335,3.21,.192,0x1d2026)
  for(const e of [-1,0,1])f.linea(x+e*.48,1.299,x+e*.48,3.233,.216,.055,0x64534a)
  for(const y of [1.298,1.898,2.51,3.181])f.linea(x-.907,y,x+.907,y,.222,.058,0x65544d)
  f.reja(x,.94,.675,3.314,12,.323,0x322d34)
  f.losa(x-.974,x+.974,.726,.143,.323,cantera)
 }
 for(let j=0;j<3;j++){
  f.linea(.15,.188+j*.191,f.L-.03,.188+j*.191,.161,.02,0x786f66)
  for(let i=0;i<21;i++){
   const x=.34+.639*i+.32*(j%2)
   f.linea(x,.188+j*.191,x,.382+j*.191,.163,.018,0x776863)
  }
 }
 f.caja(4.915,5.304,.061,2.89,.122,.347,0xa84643)
 f.panel(5.01,5.194,1.5,1.697,.358,cantera)
 f.panel(.6,2.009,.22,1.164,.18,0x201e22)
 f.reja(1.31,.709,.24,1.13,9,.204)
 const t=frente(g,[57.85,-24],[54.605,-38.687])
 t.panel(0,t.L,.045,3.921,0,0xae4549)
 t.panel(0,t.L,.073,.865,.014,0x973739)
 for(const [h,d,c] of [[3.741,.065,0xb5a397],[3.84,.114,cal],[3.932,.145,cantera]]){
  t.panel(.025,t.L,h,h+.105,d,c)
  t.losa(.025,t.L,h,d,0,0x887b70)
 }
 for(const x of [3.18,11.72]){
  t.marco(x,.969,.81,3.134,.222,.11,cal)
  for(let i=0;i<7;i++){
   const u=x+(i-3)*.542
   mata(g.tri,t.p(u,.073,.255),.29,.379+.095*Math.sin(i*4.7),i+Math.floor(x),16)
  }
 }
 const x=7.443
 t.panel(x-1.461,x+1.461,.1,3.291,.038,0x3a2520)
 for(let j=0;j<16;j++){
  const a=x-1.381+j*.173
  t.panel(a,a+.158,.146,3.12,.071,[0x735240,0x684738,0x805f4e][j%3])
 }
 t.panel(x-1.45,x+1.45,3.106,3.262,.083,0x846251)
 t.linea(x,.18,x,3.107,.091,.041,hierro)
 for(const s of [-1,1]){
  t.panel(x+s*.07,x+s*.109,.916,1.374,.119,hierro)
  const c=x+s*.768
  for(const k of [-1,1]){
   t.linea(c,1.66,c+.229*k,1.351,.121,.064,hierro)
   t.linea(c,1.04,c+.229*k,1.351,.121,.064,hierro)
  }
  t.caja(x+1.57*s,x+2.02*s,.061,.569,.062,.507,cantera)
  mata(g.tri,t.p(x+1.783*s,.566,.28),.27,.96,4+s,22)
 }
 // Cartela del comercio sin reproducir marcas ni texto.
 const placa=(a,x,h)=>{
  (g.hilo||g.viga)(a.p(x,h+.24,.02),a.p(x,h+.24,.77),.047,hierro)
  g.tubo(a.p(x-.038,h,.473),a.p(x+.038,h,.473),.235,hierro,8)
 }
 placa(t,x-1.071,3.46)
 // Palma del patio, tras el portón calado.
 const c=[53.69,4.012,-41.07]
 g.tubo([53.61,.088,-41.04],c,.278,0x7a6755,m?5:8,.211)
 for(let i=0;i<14;i++){
  const a=2*i*pi/14
  const v=(r,h,e)=>[c[0]+r*Math.cos(a)-e*Math.sin(a),h,c[2]+r*Math.sin(a)+e*Math.cos(a)]
  const h=4.35+.652*Math.cos(i*2.69),r=1.59+.245*Math.sin(i*2.21)
  const l=v(.84,h,-.302),d=v(.84,h,.302)
  g.tri(l,d,c,colorFollaje(2,i%2?1.16:1.01))
  g.tri(d,v(r,h-1.093,0),l,colorFollaje(2,i%2?.87:1.18))
 }
}

// P09. Dos puntos de la misma hilera en el paseo. El de la entrada
// cae en el cruce de las visuales del farol en P08 y P09.
function paseo(g,m){
 const verde=0x274e43
 for(const [x,z] of [[60.62,-5.32],[48.82,5.37]]){
  const t=frente(g,[x,z],[x+1,z-.08]),p=t.p
  g.tubo(p(0,.01),p(0,.713),.16,verde,m?5:7,.109)
  g.tubo(p(0,.706),p(0,5.4),.078,verde,m?5:7,.044)
  for(const s of [-1,1]){
   const a=[[0,4.808],[.38,5.177],[.66,5.23],[.91,5.112],[1.013,4.852]]
   for(let i=1;i<a.length;i++)t.linea(a[i-1][0]*s,a[i-1][1],a[i][0]*s,a[i][1],0,.05,verde)
   t.linea(0,4.97,.501*s,4.91,0,.045,verde)
   t.linea(.501*s,4.91,.427*s,5.167,0,.045,verde)
   g.tubo(p(1.013*s,4.691),p(1.013*s,4.868),.205,verde,5,.05)
   g.tubo(p(1.013*s,4.614),p(1.013*s,4.692),.116,0xf3e9c6,5,.181)
  }
 }
 // Arbotantes entre las luces, bajo la cornisa del ala de la plaza.
 const f=frente(g,[34.5,-8.07],[60,-10.27])
 for(const x of [11.01,16.25,21.03,24.912]){
  f.linea(x,2.323,x,3.733,.253,.077,0x413934)
  f.panel(x-.101,x+.101,2.78,3.27,.263,0xe7d4a5)
  for(const a of [-1,1])f.linea(x+.089*a,2.75,x+.154*a,3.31,.276,.038,hierro)
  f.panel(x-.18,x+.18,3.248,3.349,.281,hierro)
  g.tri(f.p(x-.19,3.349,.281),f.p(x+.19,3.349,.281),f.p(x,3.489,.281),hierro)
 }
 // Carpinterías pares al fondo del portal. Los tres canceles de
 // lote100 siguen en su sitio, a la derecha de cada pareja nueva.
 for(const eje of [13.6,18.9,23]){
  for(const d of [1.621,2.627]){
   const x=eje-d
   f.panel(x-.373,x+.373,.329,3.251,-2.075,0x473a35)
   f.panel(x-.307,x+.307,.38,3.172,-2.058,0x201f23)
   for(const y of [1.071,2.228,2.72])f.linea(x-.322,y,x+.322,y,-2.031,.048,0x534339)
  }
 }
 // La ceja del pliegue en C3-01 visible en P09 y por el cruce.
 // Se limita al frente de la estructura abierta, debajo de su cubierta.
 const t=frente(g,[75.3348554,20.9391593],[99.947,17.871],-1)
 for(let i=0;i<4;i++){
  const a=4.402+i*4.08013
  for(const s of [-1,1]){
   const u=a+2.04,v=u+s*2.04
   t.linea(u,4.49,v,5.115,.057,.154,0xd9cfb8)
  }
 }
}

export function dibujar(g,movil){
 chihuahua(g)
 esquina(g)
 solar(g,movil)
 enlace(g)
 garmendia(g,movil)
 paseo(g,movil)
}
