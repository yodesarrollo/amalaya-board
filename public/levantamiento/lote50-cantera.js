// Obregón, acera sur. P02a–P06a de R-001. Coordenadas de las aristas y
// dimensiones de los huecos del modelo. Perfiles, despieces y tonos estimados.
// El eje u sigue la arista, d apunta a la calle. Las caras son de doble vista.
function frente(g,x,z,X,Z){
 const l=Math.hypot(X-x,Z-z),c=(X-x)/l,s=(Z-z)/l
 const p=(u,y,d)=>[x+c*u+s*d,y,z+s*u-c*d]
 const paño=(a,b,y,h,d,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),k)
 const canto=(a,b,y,d,e,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,y,e),p(a,y,e),k)
 const lateral=(u,y,h,d,e,k)=>g.quad(p(u,y,d),p(u,h,d),p(u,h,e),p(u,y,e),k)
 function faja(a,b,y,h,d,e,k){
  paño(a,b,y,h,e,k)
  canto(a,b,y,d,e,k)
  canto(a,b,h,d,e,k)
  lateral(a,y,h,d,e,k)
  lateral(b,y,h,d,e,k)
 }
 return {p,l,paño,canto,lateral,faja}
}

// OB-02. Reproducción reducida de la sección torneada de world.js.
// El móvil conserva pasamanos y plinto, pero pierde las piezas instanciadas.
function balaustres(g,{p,l},pilastras){
 const n=Math.floor(l/.52)
 for(let j=0;j<n;j++){
  const u=l*(j+.5)/n
  if(pilastras.some(x=>Math.abs(x-u)<.285))continue
  let prev
  for(const [y,r] of [[4.85,.07],[5,.117],[5.17,.047],[5.31,.082]]){
   const aro=[[1,.53],[-1,.53],[0,-1]].map(([a,b])=>p(u+a*r,y,-.12+b*r))
   if(prev)for(let i=0;i<3;i++)g.quad(prev[i],aro[i],aro[(i+1)%3],prev[(i+1)%3],0xe4dbc8)
   prev=aro
  }
 }
}

function cantera(g,movil){
 // Proyección en OB-W a 4.48 del eje, ya aplicada en obregon-ob02-frontage.
 const f=frente(g,-53.66963973,30.08612304,-37.15808945,28.30637145)
 const {paño,canto,p,l}=f
 const piedra=0xd6cbb7,junta=0x6f6459,hierro=0x505a67
 // P02a/P03a. Remates esféricos visibles sobre las tapas de los extremos.
 for(const u of [0,l])g.elipse(p(u,5.59,-.12),.102,.115,.102,piedra,5,3)
 const anchos=[.95,1.9,.95,2.65,.95,1.9,.95]
 const claro=(l-anchos.reduce((a,b)=>a+b,0))/anchos.length
 const pilastras=[0]
 let borde=0
 for(const w of anchos){
  const r=w/2,u=borde+claro/2+r,a=u-r,b=u+r
  borde+=w+claro
  pilastras.push(borde)
  // Carpintería tras la reja. En el móvil los barrotes redondeados a
  // la cuadrícula se interrumpen. El cierre queda detrás del plano del muro.
  const d=movil?-.039:-.21
  paño(a,b,.37,2.56,d,0x493232)
  paño(a+.065,b-.065,.78,2.14,d+.006,0x283039)
  paño(u-.034,u+.034,.38,2.55,d+.012,0x65443a)
  for(const y of [.69,2.16,2.42])paño(a,b,y,y+.05,d+.014,0x604137)
  if(movil){
   // Cierre del luneto sólo en el LOD. Oculta tramos de barrote del
   // binario que la cuantización deja sueltos en lo alto del hueco.
   const luneto=i=>p(u+r*Math.cos(Math.PI*i/10),2.56+r*Math.sin(Math.PI*i/10),d)
   for(let i=0;i<10;i++)g.tri(p(u,2.56,d),luneto(i),luneto(i+1),0x272a35)
   const n=Math.floor(w/.17)
   for(let i=0;i<=n;i++){
    const x=a+w*i/n
    paño(x-.019,x+.019,.38,2.56+Math.sqrt(Math.max(0,r*r-(x-u)**2)),.077,hierro)
   }
   for(const y of [.65,1.75,2.45])paño(a,b,y,y+.038,.081,0x647281)
  }
  // Trama diagonal visible en el luneto del portón. Los extremos se
  // calculan contra el semicírculo, sin atravesar las dovelas.
  if(w===2.65)for(const signo of [-1,1])for(let i=-4;i<=6;i++){
   const k=i*.265,limite=Math.sqrt(2*r*r-k*k)
   const extremo=(t,dr)=>p(u+signo*((k-t)/2+dr),2.56+(k+t)/2,.091+signo*.004)
   const inicio=Math.max(-limite,-k)
   g.quad(extremo(inicio,-.016),extremo(limite,-.016),extremo(limite,.016),extremo(inicio,.016),0x5b6270)
  }
  // Imposta y arista de las dovelas, apoyadas en el arranque existente.
  for(const x of [a-.09,b+.09]){
   paño(x-.126,x+.126,2.48,2.56,.211,piedra)
   canto(x-.126,x+.126,2.48,.14,.211,junta)
  }
  const arco=(i,t)=>p(u+(r+t)*Math.cos(Math.PI*i/10),2.56+(r+t)*Math.sin(Math.PI*i/10),.19)
  for(let i=0;i<10;i++)g.quad(arco(i,.113),arco(i+1,.113),arco(i+1,.166),arco(i,.166),piedra)
 }
 if(movil){
  balaustres(g,f,pilastras)
  // Hiladas de world.js. Se interrumpen sólo alrededor del arco mayor.
  for(const y of [3.76,4.08]){
   const hueco=y<4?Math.sqrt(1.325**2-(y-2.56)**2):0
   for(const [a,b] of [[0,l/2-hueco],[l/2+hueco,l]])paño(a,b,y,y+.022,.031,0x6f6c68)
  }
  for(let x=.55;x<l-.12;x+=.76){
   if(pilastras.some(a=>Math.abs(a-x)<.3)||Math.abs(x-l/2)<.68)continue
   paño(x,x+.023,3.78,4.079,.033,0x6f6c68)
  }
 }
 for(const x of pilastras){
  if(x>.01&&x<l-.01){
   // Machones intermedios sobre los ejes de las pilastras de P03.
   f.faja(x-.197,x+.197,4.863,5.416,-.315,.077,piedra)
   f.faja(x-.239,x+.239,5.416,5.49,-.35,.104,0xc1b6a4)
  }
  // Ritmo de sillares del constructor detallado, omitido al simplificar.
  if(movil)for(let i=0;i<13;i++){
   const y=.64+i*.27
   paño(x-.193,x+.193,y,y+.027,.254,0x897d6c)
  }
  paño(x-.267,x+.267,.44,.525,.304,piedra)
  paño(x-.26,x+.26,3.956,4.01,.305,junta)
 }
 for(const [y,d] of [[4.21,.245],[4.38,.286],[4.716,.383],[5.306,.064]]){
  paño(-.12,l+.12,y,y+.036,d,junta)
  canto(-.12,l+.12,y,d-.12,d,piedra)
 }
}

// El barandal de cuadra-detail-data / paramento-refinement está completo
// en el mundo detallado. Su retorno sólo cierra el descanso superior.
function barandal(g){
 const a=[-20.9522,28.3762],dx=-19.3874-a[0],dz=35.2414-a[1]
 const escala=1.05/Math.hypot(dx,dz),azul=0x4084b5
 const p=(t,h)=>[a[0]+dx*t+dz*escala,.30-.21*t+h,a[1]+dz*t-dx*escala]
 for(const h of [.48,.92])g.viga(p(0,h),p(1,h),.049,azul)
 // El primer apoyo cae sobre la banqueta y=.10 en la rampa cuantizada.
 for(let i=0;i<=6;i++)g.viga(p(i/6,i===0?-.20:0),p(i/6,.92),.045,azul)
 g.viga([a[0],1.22,a[1]],p(0,.92),.049,azul)
}

function esquina(g,movil){
 // C2-01. Aristas de c08-01-data en su orden original, base y=0.05.
 const o=frente(g,-36.89248,27.94785,-21.213,27.232)
 const j=frente(g,-21.213,27.232,-18.605,38.674)
 const marco=0xad7660,madera=0x836040,metal=0x181a22
 function vano({paño,lateral,canto},u,w,y,h,antepecho,puerta=false){
  const a=u-w/2,b=u+w/2
  if(movil){
   for(const x of [a-.20,b])paño(x,x+.20,y,h,.094,marco)
   paño(a-.20,b+.20,h,h+.20,.094,marco)
  }
  for(const x of [a,b])lateral(x,y,h,-.024,.094,0x825140)
  canto(a,b,h,-.024,.094,0x744333)
  // Antepecho visible bajo las tres ventanas de Obregón.
  if(antepecho){
   paño(a-.20,b+.20,.055,y,.096,marco)
   canto(a-.20,b+.20,y,-.02,.096,0xc08d74)
  }
  // Dos hojas al fondo y reja ligeramente saliente con retornos.
  paño(a,b,y,h,-.019,puerta?0x523936:0x454c58)
  paño(u-.04,u+.04,y,h,-.01,madera)
  for(const t of [.13,.8])paño(a,b,y+t*(h-y),y+t*(h-y)+.062,-.009,madera)
  for(let i=0;i<=8;i++){
   const x=a+w*i/8
   paño(x-.016,x+.016,y,h,.173,puerta?0x5d5751:metal)
   if(!movil||i===0||i===8)lateral(x,y,h,.138,.173,0x404753)
  }
  for(const t of [0,.28,.7,1]){
   const v=y+t*(h-y)
   paño(a,b,v-.017,v+.017,.179,0x626570)
   for(const x of [a,b])lateral(x,v-.017,v+.017,.09,.179,metal)
  }
 }
 for(const u of [4.1,8.3,12.5])vano(o,u,1.25,.51,2.77,true)
 vano(j,2.4,1.4,.33,2.88,false,true)
 vano(j,7.1,1.3,.15,2.75,false,true)
 vano(j,10.2,1.15,1.10,2.65,false)
 for(const {l,paño,canto} of [o,j]){
  paño(0,l,4.335,4.407,.29,0x714538)
  canto(0,l,4.335,.02,.29,0x9a5b43)
 }
 if(movil)barandal(g)
}

// C2-06, ejes y arranques de c20-37-data. Se conserva el calado de las rejas.
function frontones(g){
 const {paño,canto,lateral,p,faja,l}=frente(g,1.5995,24.632,21.544,22.551)
 const cal=0xfbf8ef,sombra=0x9e9d94
 for(const u of [5.4,14.15]){
  faja(u-1.29,u+1.29,3.29,3.53,.065,.196,cal)
  faja(u-1.41,u+1.41,3.55,3.646,.16,.314,cal)
  paño(u-1.32,u+1.32,3.523,3.553,.212,sombra)
  faja(u-1.24,u+1.24,.45,.61,.04,.239,cal)
  for(const signo of [-1,1]){
   const x=u+signo*1.025
   lateral(x,.61,3.264,.04,.205,cal)
   const a=x+signo*.042
   paño(a-.025,a+.025,.61,3.286,.205,cal)
   for(const [ancho,altura,d] of [[1.385,4.42,.273],[1.185,4.244,.22]]){
    const v=u+signo*ancho
    g.quad(p(v,3.65,d),p(u,altura,d),p(u,altura+.067,d),p(v,3.717,d),cal)
    g.quad(p(v,3.65,d),p(u,altura,d),p(u,altura,.11),p(v,3.65,.11),sombra)
   }
  }
 }
 for(const x of [.56,10.16,19.46]){
  faja(x-.368,x+.368,5.454,5.568,.155,.278,cal)
  faja(x-.36,x+.36,.76,.841,.16,.27,cal)
 }
 for(const [y,d] of [[5.503,.193],[6.39,.313],[6.71,.41]]){
  paño(0,l,y,y+.055,d,cal)
  canto(0,l,y,.096,d,sombra)
 }
}

// C2-07, sólo la casa ocre entre los paños del garaje y la casa salmón.
// El tímpano sobre la puerta es opaco en P06 y P06a.
function portal(g,movil){
 const {paño,p,lateral,canto,faja}=frente(g,21.544,22.551,45.008,20.731)
 const u=10.83,r=1.91/2,y=.10+3.54-r
 const cal=0xfff9ec,perfil=0xe3ddcf,sombra=0xb9ab98
 const n=movil?14:24
 const punto=(i,dr,d)=>p(u+Math.cos(Math.PI*i/n)*(r+dr),y+Math.sin(Math.PI*i/n)*(r+dr),d)
 function vuelta(a,b,d,e,k){
  for(let i=0;i<n;i++)g.quad(punto(i,a,d),punto(i+1,a,d),punto(i+1,b,e),punto(i,b,e),k)
 }
 vuelta(-.016,-.016,-.03,.236,perfil)
 vuelta(-.016,.247,.236,.236,cal)
 vuelta(.247,.275,.236,.176,perfil)
 vuelta(.275,.275,.176,.023,sombra)
 for(const s of [-1,1]){
  const x=u+s*r,a=x+(s<0?-.247:0)
  faja(a,a+.247,.113,y,.032,.235,cal)
  faja(a-.074,a+.321,y-.055,y+.033,.143,.31,perfil)
  faja(a-.05,a+.297,y-.123,y-.058,.111,.269,cal)
  lateral(x,.11,y,-.07,.032,perfil)
 }
 for(const v of [.51,1.64,2.43,2.606]){
  paño(u-r,u+r,v,v+.044,.191,0x252629)
  canto(u-r,u+r,v,.13,.191,0x48423c)
 }
 paño(u-.026,u+.026,.11,y-.033,.197,0x28232a)
 for(const x of [7.26,14.4]){
  faja(x-1.035,x+1.035,3.795,3.879,.161,.313,cal)
  faja(x-.92,x+.92,.58,.71,.071,.226,perfil)
 }
}

export function dibujar(g,movil){
 cantera(g,movil)
 esquina(g,movil)
 frontones(g)
 portal(g,movil)
}
