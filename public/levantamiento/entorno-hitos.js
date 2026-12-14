// Siluetas, subdivisiones y cotas de ola-a-norte, ola-a-mercado y ola-c-poniente.
// Alzados estimados por tipología. El relieve no modifica planta ni colisiones.
// Las arcadas y vitrinas de presentación conservan sus cierres. No son pasos.
const piedra=0xedd7b0, sombra=0x806048, vidrio=0x48605e, fondo=0x283334, hierro=0x374441

// Vano semicircular y dovelas sobre el arranque. El extradós no rebasa el módulo.
function arco(p,x,y,a,r,color,prof=0,escala=1,pasos){
 const {rect,tri,quad,ligero}=p, n=pasos||(ligero?3:r>=2.9?12:6)
 const punto=(i,R,z)=>[x+Math.cos(Math.PI*i/n)*R,a+Math.sin(Math.PI*i/n)*R*escala,z]
 const z=prof?-prof:.04
 rect(x-r,y,x+r,a,z,color)
 if(prof){
  // Intradós, dos jambas y umbral continuos hasta la hoja del fondo.
  for(const b of [x-r,x+r])quad([b,y,z],[b,y,.084],[b,a,.084],[b,a,z],sombra)
  quad([x-r,y,z],[x+r,y,z],[x+r,y,.084],[x-r,y,.084],0xaa8f72)
 }
 for(let i=0;i<n;i++){
  tri([x,a,z],punto(i,r,z),punto(i+1,r,z),color)
  if(prof){
   const A=punto(i,r,0),B=punto(i+1,r,0)
   quad(B,A,[A[0],a+r*escala+.03,0],[B[0],a+r*escala+.03,0],p.tono)
   quad(punto(i,r,z),punto(i+1,r,z),punto(i+1,r,.085),punto(i,r,.085),sombra)
  }
  if(!ligero)quad(punto(i,r,.085),punto(i,r+.16,.085),punto(i+1,r+.16,.085),punto(i+1,r,.085),i%2?piedra:0xe4cca2)
 }
 if(ligero)return
 for(const lado of [-1,1]){
  const j=x+lado*(r+.08)
  rect(j-.08,y,j+.08,a,.085,piedra)
  rect(j-.13,a-.13,j+.13,a,.1,0xf2e4c8)
 }
 rect(x-.1,a-.02,x+.1,a+r*escala-.08,.07-prof,hierro)
 rect(x-r,a-.06,x+r,a+.04,.08-prof,sombra)
}

// S1089, rumbo 347°, inclinación +10°. La entrada y los dos tríos
// contiguos se interpretan a ojo. Se prolonga el ritmo a los extremos.
const cantera=0x82766a
function accesoMercado(p){
 const {ancho:w,ligero,caja,rect,nuevo}=p
 const cal=0xfff1d9,arena=0xf6e5c6,ancho=(w-8)/4
 const prof=nuevo&&!ligero?.26:0,d=prof?0:.018
 p.muroPropio=true
 p.tono=cal
 // El cuerpo nativo de la caminata admite únicamente relieve hacia fuera.
 rect(0,prof?4.16:0,w,6.2,nuevo?0:.009,cal)
 const moldura=(l,y,r,Y,d,k)=>ligero?rect(l,y,r,Y,d,k):caja(l,y,r,Y,0,d,k)
 let l=0
 for(const n of [3,3,1,3,3]){
  const puerta=n===1,m=puerta?8:ancho/n,r=puerta?3.328:1.28
  const b=l+n*m
  for(let j=0;j<n;j++){
   const a=l+m*j,x=a+m/2
   for(const [u,v] of [[a,x-r],[x+r,a+m]]){
    rect(u,0,v,1.98,d,cantera)
    rect(u,1.98,v,4.16,d,cal)
   }
   const z=.058-prof
   arco(p,x,0,2.85,r,puerta?0x191d1b:fondo,prof,1.28/r,ligero?6:12)
   if(!ligero){
    for(const signo of [-1,1]){
     const t=x+signo*r*.72
     rect(t-r*.27,.03,t+r*.27,2.79,z,puerta?0x52473b:vidrio)
    }
    const c=puerta?12:3
    for(let i=-c;i<=c;i++){
     const u=i/(c+1),t=x+u*r
     rect(t-.029,.02,t+.029,2.81+1.28*Math.sqrt(1-u*u),z+.029,hierro)
    }
    rect(x-r,.05,x+r,.34,z+.03,0x4b4540)
   }
  }
  rect(l+.5,4.35,b-.5,4.91,.028,0xaa9478)
  rect(l+.56,4.37,b-.56,4.84,.039,0xf1dfc3)
  rect(l,5.4,b,6.2,.016,0x9f8d73)
  const mallas=Math.round((b-l)/.43)
  for(let i=0;i<mallas;i++){
   const x=l+(i+.5)*(b-l)/mallas
   rect(x-.086,5.4,x+.086,5.91,.093,arena)
   if(!ligero)rect(x-.12,5.5,x+.12,5.7,.106,cal)
  }
  l=b
 }
 moldura(0,5.01,w,5.19,.089,piedra)
 moldura(0,5.19,w,5.4,.149,arena)
 moldura(0,5.88,w,6.04,.129,arena)
 for(const x of [0,ancho,2*ancho,w-2*ancho,w-ancho,w]){
  const u=Math.max(.35,Math.min(w-.35,x))
  moldura(u-.24,.01,u+.24,5.01,.126,cal)
  moldura(u-.34,0,u+.34,.52,.18,cantera)
  moldura(u-.34,4.76,u+.34,5.08,.174,arena)
  moldura(u-.25,5.4,u+.25,6.06,.149,cal)
  moldura(u-.32,6.06,u+.32,6.2,.185,arena)
 }
}

function mercado(p){
 if(p.id==='OLA-A-C41-H01'&&p.indice===3)return accesoMercado(p)
 const {ancho:w,base,ligero,rect,caja,id}=p
 const nave=id.endsWith('H02'),h=nave&&p.techoPropio?alero:p.alto
 if(nave&&p.techoPropio){
  p.muroPropio=true
  rect(0,base,w,h,0,p.tono)
 }
 rect(0,h-.45,w,h-.19,.04,sombra)
 if(!ligero)caja(0,h-.32,w,h-.12,.005,.16,piedra)
 if(w<1)return // Los ochavos pequeños de la nave solo llevan cornisa.
 if(nave){
  // Claraboyas continuas de la nave superior, por encima de la cubierta baja.
  const n=Math.max(1,Math.round(w/3)),m=w/n
  rect(0,base+.29,w,base+.58,.016,sombra)
  for(let i=0;i<n;i++){
   const x=m*i
   rect(x+.18,base+.82,x+m-.18,h-.85,.03,fondo)
   if(ligero)continue
   rect(x+.23,base+.92,x+m-.23,h-1.33,.055,vidrio)
   rect(x+m/2-.05,base+.82,x+m/2+.05,h-.85,.076,hierro)
   rect(x+.18,h-1.35,x+m-.18,h-1.24,.07,hierro)
   caja(x+.03,base+.55,x+.16,h-.4,.005,.11,0xb57752)
  }
  return
 }
 const n=Math.max(1,Math.round(w/5)),m=w/n
 rect(0,.05,w,1.98,.02,cantera)
 for(let i=0;i<n;i++){
  const x=m*(i+.5),r=Math.min(1.69,.36*m)
  arco(p,x,.1,3.14,r,fondo)
  if(ligero)continue
  rect(x-r+.11,.13,x+r-.11,2.85,.06,i%3===1?0x997c5f:vidrio)
  for(let j=-1;j<=1;j++){
   const b=x+j*r*.47
   rect(b-.04,.11,b+.04,3.15,.082,hierro)
  }
  rect(x-r,.12,x+r,.54,.094,0x4b4540)
  rect(x-.17,3.1+r,x+.17,3.46+r,.102,piedra)
 }
}

// Subpaño del borde norte, conservando el origen y el sentido de su arista.
function tramo(p,x,w){
 const t=([a,b,c])=>[a+x,b,c]
 return {...p,ancho:w,techoPropio:false,muroPropio:false,
  rect:(a,b,c,...r)=>p.rect(x+a,b,x+c,...r),
  caja:(a,b,c,...r)=>p.caja(x+a,b,x+c,...r),
  tri:(a,b,c,k)=>p.tri(t(a),t(b),t(c),k),
  quad:(a,b,c,d,k)=>p.quad(t(a),t(b),t(c),t(d),k)}
}
function palacio(p){
 const {ancho:w,alto:h,ligero,rect,caja,id}=p
 const municipal=id.includes('palacio-mun')
 const portada=id.includes('palacio-gob-4')&&w>10&&w<12
 if(municipal&&p.techoPropio&&p.indice===3){
  p.muroPropio=true
  for(const x of [0,patioB*w]){
   const a=tramo(p,x,w*patioA)
   palacio(a)
   if(!a.muroPropio)a.rect(0,0,a.ancho,h,0,p.tono)
  }
  return
 }
 const n=portada?3:Math.max(1,Math.round(w/(municipal?5:5.65))),m=w/n
 const y=h*.49
 const prof=ligero ? 0 : portada ? .55 : municipal ? .42 : 0
 if(prof)p.muroPropio=true
 else rect(0,.06,w,.79,.021,sombra)
 rect(0,y-.24,w,y+.08,.025,piedra)
 rect(0,h-.55,w,h-.18,.03,sombra)
 if(!ligero){
  rect(0,y-.44,w,y-.24,.034,sombra)
  caja(0,y-.14,w,y+.03,.004,.15,0xf6e7cc)
  caja(0,h-.49,w,h-.14,.004,.18,piedra)
 }
 // C67, resalto entre los dos ochavos del ala oeste. Los ejes del pórtico
 // y la balaustrada se ajustan al ancho de este paño, sin prolongarlo al patio.
 if(portada){
  rect(0,y+.29,w,y+.57,.116,piedra)
  p.tri([.03,h-1.34,.115],[w-.03,h-1.34,.115],[w/2,h-.56,.115],piedra)
  if(!ligero){
   p.tri([1,h-1.24,.131],[w-1,h-1.24,.131],[w/2,h-.68,.131],0xb39474)
   caja(.05,y+.21,w-.05,y+.48,.006,.18,piedra)
   for(let j=0;j<=n;j++){
    const u=.23+j*(w-.46)/n
    caja(u-.14,.18,u+.14,y-.14,.005,.107,piedra)
    caja(u-.2,.06,u+.2,.64,.005,.139,0xb69875)
    caja(u-.19,y-.69,u+.19,y-.43,.005,.13,piedra)
    caja(u-.12,y+.48,u+.12,h-1.34,.005,.11,piedra)
   }
  }
 }
 for(let i=0;i<n;i++){
  const x=m*(i+.5),r=Math.min(m*.33,1.65),b=municipal?r*.81:.85
  const puerta=(portada||municipal||i*2+1===n)
  if(prof){
   const l=i*m,u=l+m
   rect(l,0,x-r,h,0,p.tono)
   rect(x+r,0,u,h,0,p.tono)
   rect(x-r,y-.71,x+r,h,0,p.tono)
   rect(x-r,0,x+r,.09,0,sombra)
   for(const [L,R] of [[l,x-r],[x+r,u]])rect(L,.09,R,.76,.018,sombra)
  }
  arco(p,x,puerta ? .09 : .85,y-r-.74,r,puerta?fondo:vidrio,prof)
  // Los dos pisos respetan el ritmo de cada ala, incluidos los retornos al patio.
  rect(x-b,y+.52,x+b,h-1.49,.045,fondo)
  if(ligero)continue
  // Remeter las hojas respecto al marco del arco y distinguir las puertas.
  const zocalo=puerta ? .18 : 1.03
  rect(x-r+.15,zocalo,x+r-.15,y-r-.94,.056-prof,puerta?(municipal?0x54483b:0x644328):0x344a48)
  rect(x-.045,zocalo,x+.045,y-r-.81,.082-prof,hierro)
  if(!municipal)rect(x-r+.15,zocalo+.41,x+r-.15,zocalo+.49,.09-prof,hierro)
  rect(x-b-.13,h-1.5,x+b+.13,h-1.29,.066,piedra)
  rect(x-b+.11,y+.67,x+b-.11,h-1.98,.065,vidrio)
  rect(x-.05,y+.56,x+.05,h-1.5,.085,hierro)
  rect(x-b-.16,y+.33,x+b+.16,y+.58,.089,piedra)
  rect(x-b-.09,y+1.3,x+b+.09,y+1.4,.094,hierro)
  for(let j=-1;j<=1;j++){
   const u=x+b*j*.81
   rect(u-.026,y+.56,u+.026,y+1.31,.102,hierro)
  }
 }
}

// El Parián conserva sus diez módulos y las separaciones entre puestos.
function parian(p){
 const {ancho:w,alto:h,ligero,frente,rect,caja,quad,id}=p
 const c=[0x4b786b,0x985747,0x826849][Number(id.slice(-2))%3]
 const prof=frente&&!ligero ? .24 : 0
 if(prof)p.muroPropio=true
 else rect(0,.06,w,.52,.02,sombra)
 rect(0,h-.48,w,h-.21,.024,piedra)
 const n=frente?4:3,m=w/n
 for(let i=0;i<n;i++){
  const a=i*m+.26,b=(i+1)*m-.26,x=(a+b)/2
  if(prof){
   rect(a,3.6,b,h,0,p.tono)
   rect(a,0,b,.12,0,sombra)
   rect(i*m,0,a,h,0,p.tono)
   rect(b,0,(i+1)*m,h,0,p.tono)
   for(const u of [a,b])quad([u,.12,0],[u,.12,-prof],[u,3.6,-prof],[u,3.6,0],sombra)
   for(const y of [.12,3.6])quad([a,y,0],[b,y,0],[b,y,-prof],[a,y,-prof],0x9c8369)
  }
  rect(a,.12,b,3.6,.035-prof,fondo)
  rect(a,4.66,b,5.18,.044,vidrio)
  if(ligero)continue
  rect(a+.12,.2,b-.12,3.31,.057-prof,frente?vidrio:0x86796a)
  rect(x-.057,.15,x+.057,3.5,.078-prof,hierro)
  rect(a,.16,frente?x:b,.56,.079-prof,sombra)
  rect(a,2.86,b,2.98,.081-prof,hierro)
  if(frente){
   for(const u of [a,b])p.tri([u,3.57,.341],[u,4.04,.014],[u,3.57,0],c)
   rect(a+.14,.24,x-.12,2.7,.075-prof,(i+Number(id.slice(-2)))%2?0x64756e:0x3c5553)
   rect(a+.14,2.7,b-.14,2.81,.076-prof,0xccaf89)
   rect(x+.12,.21,b-.14,.35,.081-prof,hierro)
   rect(x+.16,1.08,x+.24,1.51,.095-prof,0xd0ae77)
   quad([a,3.57,.341],[b,3.57,.341],[b,4.04,.014],[a,4.04,.014],c)
   rect(a,3.38,b,3.57,.341,c)
   rect(a+.08,3.4,b-.08,3.43,.35,piedra)
   rect(a+.1,4.85,b-.1,4.914,.064,hierro)
   caja(a-.2,.12,a-.04,4.04,.009,.11,piedra)
   caja(b+.04,.12,b+.2,4.04,.009,.11,piedra)
  }else{
   for(let j=1;j<6;j++)rect(a+.12,.18+j*.5,b-.12,.24+j*.5,.091,0x685e55)
  }
 }
 if(!ligero)caja(0,4.04,w,4.35,.005,.12,piedra)
 else rect(0,3.6,w,4.12,.048,c)
}

// Anillo de 19 paños de Plaza Zaragoza. Plataforma y cubierta comunes en el casco.
function kiosco({ancho:w,alto:h,base:b,indice:i,rect,caja,ligero}){
 const verde=0x345c50
 rect(0,h-.94,w,h,.018,verde)
 rect(0,h-.9,w,h-.76,.05,0xd5aa5c)
 if(i%2===0&&i!==18){
  // Las columnas quedan a la vista también desde el interior del kiosco.
  caja(.01,b,.16,h,-.12,.09,verde)
  rect(.01,b,.16,h,-.12,verde)
  if(!ligero){
   caja(0,b,.2,b+.44,-.16,.14,sombra)
   caja(0,h-1.17,.2,h-.91,-.16,.14,piedra)
   rect(0,b,.2,b+.44,-.16,sombra)
   rect(0,h-1.17,.2,h-.91,-.16,piedra)
  }
 }
 if(i===4||i===13)return
 rect(0,b+.94,w,b+1.04,.042,verde)
 rect(0,b+.12,w,b+.22,.042,verde)
 const n=ligero?4:8
 for(let j=0;j<n;j++){
  const x=(j+.5)*w/n
  rect(x-.024,b,x+.024,b+1,.034,hierro)
 }
}

export function frenteHito(p){
 if(p.id==='ola_c-C65-catedral-nave-1'){portada(p);return true}
 if(p.id==='ola_c-C65-kiosco')kiosco(p)
 else if(p.clase===0)return false
 else if(p.id.startsWith('OLA-A-C39-H'))parian(p)
 else if(p.id.startsWith('OLA-A-C41-H'))mercado(p)
 else if(/^ola_c-C(?:64|67)-palacio-/.test(p.id))palacio(p)
 else return false
 return true
}

// C65. La función Hm del visor original sirve de referencia tipológica para
// el pórtico, las cuatro columnas, el óculo y los remates. Se respetan aquí
// las cotas de ola-c-poniente, no las alturas del boceto del visor.
function portada(p){
 const {ancho:w,alto:h,indice,ligero,rect,caja,tri}=p
 if(indice!==1||ligero)rect(0,.07,w,1.01,.014,sombra)
 rect(0,h-.54,w,h-.16,.026,piedra)
 // Arista oriental de la nave, frente a la plaza. La arista más larga
 // corresponde al muro posterior. No se usa como eje del pórtico.
 if(indice!==1){
  if(w<5)return
  const n=Math.max(1,Math.round(w/8.5)),d=w/n
  for(let i=0;i<n;i++){
   const x=(i+.5)*d
   arco(p,x,6.6,9.7,1.03,vidrio)
   if(!ligero)caja(i*d+.04,.14,i*d+.48,h-.55,0,.13,0xb49772)
  }
  return
 }
 // Ejes de torre proyectados sobre este paño a 11.36 y 29.14 m.
 const x=20.25
 // Tres huecos con umbrales y jambas. La hoja queda hacia dentro de la nave.
 const d=ligero?0:.66
 if(d){
  p.muroPropio=true
  let l=0
  for(const [e,a,r,b] of [[x-15.1,4.04,1.52,.13],[x,5.3,3,.07],[x+15.1,4.04,1.52,.13]]){
   rect(l,0,e-r,h,0,p.tono)
   rect(l,.07,e-r,1.01,.014,sombra)
   rect(e-r,0,e+r,b,0,sombra)
   rect(e-r,a+r+.03,e+r,h,0,p.tono)
   l=e+r
  }
  rect(l,0,w,h,0,p.tono)
  rect(l,.07,w,1.01,.014,sombra)
  for(const lado of [-1,1]){
   const e=x+lado*1.5
   for(let j=0;j<3;j++){
    rect(e-1.31,.24+1.63*j,e+1.31,1.69+1.63*j,.018-d,0x6d4730)
    rect(e-1.18,.36+1.63*j,e+1.18,1.56+1.63*j,.032-d,0x523323)
   }
  }
  // Friso y cornisa dan sombra sobre los accesos laterales.
  rect(0,8.97,w,9.33,.035,0xa78d70)
  caja(0,9.31,w,9.78,0,.34,piedra)
  caja(0,9.76,w,9.92,.01,.35,0xf3e1bc)
  caja(0,h-.56,w,h-.2,0,.18,piedra)
 }else rect(0,9.31,w,9.78,.072,piedra)
 arco(p,x,.07,5.3,3,0x493a30,d)
 rect(x-.046,.1,x+.046,5.3,.09-d,hierro)
 for(const dx of [-8.89,-5.1,5.1,8.89]){
  const a=x+dx
  if(ligero)rect(a-.38,.1,a+.38,9.48,.11,piedra)
  else{
   // Medias columnas troncocónicas como las de la portada del visor.
   const col=(i,y,r)=>[a+r*Math.cos(Math.PI*i/8),y,r*Math.sin(Math.PI*i/8)]
   for(let j=0;j<8;j++)p.quad(col(j+1,.86,.35),col(j,.86,.35),col(j,8.9,.31),col(j+1,8.9,.31),piedra)
   caja(a-.51,.08,a+.51,.71,0,.32,0xb29272)
   caja(a-.45,.7,a+.45,.86,0,.35,piedra)
   caja(a-.44,8.88,a+.44,9.07,0,.315,0x997959)
   caja(a-.51,9.04,a+.51,9.53,0,.32,piedra)
  }
 }
 for(const dx of [-15.1,15.1]){
  arco(p,x+dx,.13,4.04,1.52,fondo,d)
  arco(p,x+dx,7.37,8.1,.81,vidrio)
 }
 tri([x-5.66,10,.125],[x+5.66,10,.125],[x,14.03,.125],piedra)
 tri([x-4.6,10.29,.148],[x+4.6,10.29,.148],[x,13.57,.148],0xa88057)
 const n=ligero?8:18
 for(const [r,z,c]of [[1.09,.16,piedra],[.83,.18,fondo]]){
  const a=i=>[x+r*Math.cos(2*Math.PI*i/n),11.55+r*Math.sin(2*Math.PI*i/n),z]
  for(let i=0;i<n;i++)tri([x,11.55,z],a(i),a(i+1),c)
 }
 if(!ligero){
  // Nervios del óculo y vierteaguas al pie del frontón.
  rect(x-.046,10.74,x+.046,12.36,.195,0xa68a64)
  rect(x-.81,11.5,x+.81,11.6,.2,0xa68a64)
  caja(x-5.75,9.93,x+5.75,10.14,0,.21,piedra)
 }
}

// Las anillas se escalan sobre las ocho esquinas del tambor o las cuatro
// de la torre. Así toda la geometría queda dentro de su polígono original.
export function catedral({id,pts,base,alto,tono,ligero,emitir}){
 const torre=id.includes('-catedral-torre-')
 if(!torre&&!id.includes('-catedral-cupula-'))return false
 const n=pts.length
 const [cx,cz]=pts.reduce(([x,z],[a,b])=>[x+a/n,z+b/n],[0,0])
 const pos=(i,y,k=1)=>[cx+(pts[i%n][0]-cx)*k,y,cz+(pts[i%n][1]-cz)*k]
 const quad=(a,b,c,d,k)=>{emitir(a,b,c,k);emitir(a,c,d,k)}
 function anillo(y,r,Y,R,col){
  for(let i=0;i<n;i++){
   const a=pos(i,y,r),b=pos(i+1,y,r)
   if(R===0)emitir(a,b,[cx,Y,cz],col)
   else quad(a,b,pos(i+1,Y,R),pos(i,Y,R),col)
  }
 }
 if(!torre){
  anillo(base,1,16.1,1,tono)
  anillo(16.1,1,16.44,1,piedra)
  let r=1,y=16.44
  const pasos=ligero?3:7
  for(let j=1;j<=pasos;j++){
   const t=1.41*j/pasos,R=Math.cos(t),Y=16.44+4.44*Math.sin(t)
   anillo(y,r,Y,R,0xa76a4b)
   if(!ligero)for(let i=0;i<n;i++){
    const nervio=(j,H,s)=>{
     const [x,,z]=pos(i,H,s),[X,,Z]=pos((i+n+j)%n,H,s)
     return [x+.025*(X-x),H+.025,z+.025*(Z-z)]
    }
    quad(nervio(-1,y,r),nervio(1,y,r),nervio(1,Y,R),nervio(-1,Y,R),0xd3a77e)
   }
   r=R;y=Y
  }
  anillo(y,r,alto-.43,r,piedra)
  anillo(alto-.43,r,alto,0,sombra)
  return true
 }
 anillo(base,1,15.1,1,piedra)
 anillo(15.1,1,15.35,.91,sombra)
 // Arcos abiertos del campanario. Las jambas siguen el vértice del torreón.
 for(let i=0;i<n;i++){
  const a=pos(i,0,.91),b=pos(i+1,0,.91)
  const p=(u,y)=>[a[0]+(b[0]-a[0])*u,y,a[2]+(b[2]-a[2])*u]
  const muro=(u,U)=>quad(p(u,15.35),p(U,15.35),p(U,21),p(u,21),tono)
  muro(0,.29);muro(.71,1)
  const segmentos=ligero?4:8
  const arco=j=>p(.5-.21*Math.cos(Math.PI*j/segmentos),18.62+1.15*Math.sin(Math.PI*j/segmentos))
  const interior=([x,y,z])=>[x+.082*(cx-x),y,z+.082*(cz-z)]
  if(!ligero)for(const u of [.29,.71]){
   const A=p(u,15.35),B=p(u,18.62)
   quad(A,B,interior(B),interior(A),sombra)
  }
  for(let j=0;j<segmentos;j++){
   const A=arco(j),B=arco(j+1)
   quad(A,B,[B[0],21,B[2]],[A[0],21,A[2]],tono)
   if(!ligero)quad(A,B,interior(B),interior(A),sombra)
  }
 }
 anillo(15.35,.91,15.35,0,sombra)
 if(!ligero){
  anillo(20.41,.91,20.53,.963,piedra)
  anillo(20.53,.963,20.69,.963,0xbda07e)
  anillo(20.69,.963,20.79,.91,piedra)
 }
 anillo(21,.91,21.22,1,sombra)
 anillo(21.22,1,21.67,1,piedra)
 anillo(21.67,1,21.67,0,tono)
 // Pirámide de ocho paños con los vértices inscritos en el cuadrado.
 const ring=pts.flatMap((_,i)=>{
  const a=pos(i,21.67,.63),b=pos(i+1,21.67,.63),c=pos(i,21.67,.9),d=pos(i+1,21.67,.9)
  return [a,[(c[0]+d[0])/2,21.67,(c[2]+d[2])/2]]
 })
 for(let i=0;i<ring.length;i++)emitir(ring[i],ring[(i+1)%ring.length],[cx,alto,cz],i%2?0x926350:0xb87c5b)
 return true
}

// Referencia de cubierta: ground-reference.jpg, Esri World Imagery, z18,
// consulta 07-oct-2026, fecha de toma no verificada. La proyección de la
// cubierta está desplazada al este respecto al pie de los muros. Estimar
// proporciones relativas dentro de la huella, sin trasladar la huella.
const patioA=.355,patioB=1-patioA,fondoPatio=.34
const alero=8.88
export function azoteaHito({id,pts,alto:h,ligero,emitir}){
 const municipal=id.includes('C64-palacio-mun')
 const parian=id.startsWith('OLA-A-C39-H')
 const quad=(a,b,c,d,k)=>{emitir(a,b,c,k);emitir(a,c,d,k)}
 if(id==='OLA-A-C41-H02'){
  // Dos faldones y limatesas de la nave, con los ochavos del contorno.
  const a=pts.map(([x,z])=>[x,alero,z])
  const cumbrera=(i,j)=>[0,1,2].map(t=>t===1?h:.37*(a[i][t]+a[j][t])+.13*(a[(i+3)%6][t]+a[(j+3)%6][t]))
  const o=cumbrera(1,2),e=cumbrera(4,5)
  quad(a[2],a[3],e,o,0x677778)
  quad(a[5],a[0],o,e,0x465960)
  for(const i of [0,1,3,4])emitir(a[i],a[i+1],i<2?o:e,0x85918c)
  return true
 }
 if(!municipal&&!parian)return false
 // Orden local: NO, NE, SO, SE. Los paños son casi rectangulares.
 const filas=[...pts].sort((a,b)=>a[1]-b[1])
 const [a,b,c,d]=[0,2].flatMap(i=>filas.slice(i,i+2).sort((p,q)=>p[0]-q[0]))
 function p(u,v,y){
  const coord=i=>(1-v)*(a[i]*(1-u)+b[i]*u)+v*(c[i]*(1-u)+d[i]*u)
  return [coord(0),y,coord(1)]
 }
 const plano=(x,z,X,Z,y,k)=>quad(p(x,z,y),p(x,Z,y),p(X,Z,y),p(X,z,y),k)
 const nivel=h-.21
 if(municipal){
  // U abierta al norte. El patio y su boca conservan el suelo de la escena.
  const A=patioA,B=patioB,V=fondoPatio
  plano(0,0,A,1,nivel,0x5f6461)
  plano(B,0,1,1,nivel,0x696e69)
  plano(A,V,B,1,nivel,0x686965)
  for(const [x,z,X,Z] of [[A,0,A,V],[A,V,B,V],[B,V,B,0]]){
   // Acabados a ras en el patio. Los tres paños terminan en la boca norte.
   const q=(u,y)=>p(x+u*(X-x),z+u*(Z-z),y)
   const banda=(l,r,y,Y,k)=>quad(q(l,y),q(r,y),q(r,Y),q(l,Y),k)
   for(const y of [0,h*.5]){
    banda(0,1,y,y+.38,piedra)
    if(ligero){banda(0,1,y+.38,y+h*.5,0x9f896b);continue}
    banda(0,1,y+.38,y+1,0x9f896b)
    banda(0,1,y+4,y+h*.5,0x9f896b)
    const cortes=[0,.08,.22,.43,.57,.78,.92,1]
    for(let i=0;i<7;i++)banda(cortes[i],cortes[i+1],y+1,y+4,i%2?fondo:0x9f896b)
   }
  }
  // Franjas claras, separadas del borde libre del patio.
  plano(0,.97,1,1,nivel+.012,piedra)
  plano(.01,0,.032,.97,nivel+.012,0xcbba9e)
  plano(.966,0,.99,.97,nivel+.012,0xcbba9e)
  return true
 }
 // C39. Solo las franjas azules distinguibles en la ortofoto, sin
 // identificar equipos ni tender piezas entre un módulo y el siguiente.
 const n=Number(id.slice(-2))
 plano(0,0,1,1,nivel,n>6?0xabaaa1:0xbcb7a9)
 if(n!==1&&n!==5){
  const x=n>6?.49:.12,X=n>6?.88:.67
  const z=n===4||n===6?.51:.06,Z=n===7?.41:.94
  const cols=ligero?1:2,filas=ligero?1:4
  plano(x-.019,z-.022,X+.015,Z+.03,nivel+.012,0x53595e)
  for(let i=0;i<cols;i++)for(let j=0;j<filas;j++){
   const w=(X-x)/cols,l=(Z-z)/filas
   plano(x+i*w,z+j*l,x+(i+1)*w-.009,z+(j+1)*l-.009,nivel+.036,(i+j)%2?0x435f79:0x506984)
  }
 }
 return true
}
