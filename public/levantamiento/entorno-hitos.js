// Siluetas, subdivisiones y cotas de ola-a-norte, ola-a-mercado y ola-c-poniente.
// Alzados estimados por tipología. El relieve no modifica planta ni colisiones.
// Los vanos representan planos de sombra, no accesos transitables.
const piedra=0xedd7b0, sombra=0x806048, vidrio=0x48605e, fondo=0x283334, hierro=0x374441

// Vano semicircular y dovelas sobre el arranque. El extradós no rebasa el módulo.
function arco(p,x,y,a,r,color){
 const {rect,tri,quad,ligero}=p, n=ligero?3:6
 const punto=(i,R,z)=>[x+Math.cos(Math.PI*i/n)*R,a+Math.sin(Math.PI*i/n)*R,z]
 rect(x-r,y,x+r,a,.04,color)
 for(let i=0;i<n;i++){
  tri([x,a,.04],punto(i,r,.04),punto(i+1,r,.04),color)
  if(!ligero)quad(punto(i,r,.085),punto(i,r+.16,.085),punto(i+1,r+.16,.085),punto(i+1,r,.085),piedra)
 }
 if(ligero)return
 for(const lado of [-1,1]){
  const j=x+lado*(r+.08)
  rect(j-.08,y,j+.08,a,.085,piedra)
  rect(j-.13,a-.13,j+.13,a,.1,0xf2e4c8)
 }
 rect(x-.1,a-.02,x+.1,a+r-.08,.07,hierro)
 rect(x-r,a-.06,x+r,a+.04,.08,sombra)
}

function mercado(p){
 const {ancho:w,alto:h,base,ligero,rect,caja,id}=p
 const nave=id.endsWith('H02')
 rect(0,h-.45,w,h-.19,.04,sombra)
 if(!ligero)caja(0,h-.32,w,h-.12,.005,.16,piedra)
 if(w<1)return // Los ochavos pequeños de la nave solo llevan cornisa.
 if(nave){
  // Claraboyas continuas de la nave superior, por encima de la cubierta baja.
  const n=Math.round(w/3),m=w/n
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
 rect(0,.05,w,.72,.02,sombra)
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

function palacio(p){
 const {ancho:w,alto:h,ligero,rect,caja,id}=p
 const municipal=id.includes('palacio-mun')
 const portada=id.includes('palacio-gob-4')&&w>10&&w<12
 const n=portada?3:Math.max(1,Math.round(w/(municipal?5:5.65))),m=w/n
 const y=h*.49
 rect(0,.06,w,.79,.021,sombra)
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
  arco(p,x,puerta ? .09 : .85,y-r-.74,r,puerta?fondo:vidrio)
  // Los dos pisos respetan el ritmo de cada ala, incluidos los retornos al patio.
  rect(x-b,y+.52,x+b,h-1.49,.045,fondo)
  if(ligero)continue
  // Remeter las hojas respecto al marco del arco y distinguir las puertas.
  const zocalo=puerta ? .18 : 1.03
  rect(x-r+.15,zocalo,x+r-.15,y-r-.94,.056,puerta?(municipal?0x54483b:0x644328):0x344a48)
  rect(x-.045,zocalo,x+.045,y-r-.81,.082,hierro)
  if(!municipal)rect(x-r+.15,zocalo+.41,x+r-.15,zocalo+.49,.09,hierro)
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
 rect(0,.06,w,.52,.02,sombra)
 rect(0,h-.48,w,h-.21,.024,piedra)
 const n=frente?4:3,m=w/n
 for(let i=0;i<n;i++){
  const a=i*m+.26,b=(i+1)*m-.26,x=(a+b)/2
  rect(a,.12,b,3.6,.035,fondo)
  rect(a,4.66,b,5.18,.044,vidrio)
  if(ligero)continue
  rect(a+.12,.2,b-.12,3.31,.057,frente?vidrio:0x86796a)
  rect(x-.057,.15,x+.057,3.5,.078,hierro)
  rect(a,.16,b,.56,.079,sombra)
  rect(a,2.86,b,2.98,.081,hierro)
  if(frente){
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
 if(p.id==="ola_c-C65-catedral-nave-1"){portada(p);return true}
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
 rect(0,.07,w,1.01,.014,sombra)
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
 arco(p,x,.07,5.3,3,0x493a30)
 rect(0,9.31,w,9.78,.072,piedra)
 rect(x-.046,.1,x+.046,5.3,.09,hierro)
 for(const dx of [-8.89,-5.1,5.1,8.89]){
  const a=x+dx
  if(ligero)rect(a-.38,.1,a+.38,9.48,.11,piedra)
  else{
   caja(a-.38,.08,a+.38,9.41,0,.24,piedra)
   caja(a-.51,.08,a+.51,.71,0,.32,0xb29272)
   caja(a-.51,9.04,a+.51,9.53,0,.32,piedra)
  }
 }
 for(const dx of [-15.1,15.1]){
  arco(p,x+dx,.13,4.04,1.52,fondo)
  arco(p,x+dx,7.37,8.1,.81,vidrio)
 }
 tri([x-5.66,10,.125],[x+5.66,10,.125],[x,14.03,.125],piedra)
 tri([x-4.6,10.29,.148],[x+4.6,10.29,.148],[x,13.57,.148],0xa88057)
 const n=ligero?8:18
 for(const [r,z,c]of [[1.09,.16,piedra],[.83,.18,fondo]]){
  const a=i=>[x+r*Math.cos(2*Math.PI*i/n),11.55+r*Math.sin(2*Math.PI*i/n),z]
  for(let i=0;i<n;i++)tri([x,11.55,z],a(i),a(i+1),c)
 }
 if(!ligero)caja(x-10,9.31,x+10,9.78,0,.34,piedra)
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
  for(let j=0;j<segmentos;j++){
   const A=arco(j),B=arco(j+1)
   quad(A,B,[B[0],21,B[2]],[A[0],21,A[2]],tono)
  }
 }
 anillo(15.35,.91,15.35,0,sombra)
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
