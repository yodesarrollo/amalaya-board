// C47 · Jesús García, lado poniente. S0008 a S0012 muestran
// el orden de los comercios y el acceso. Cotas, remates y fondo estimados.
// Se omiten textos y publicidad. Todas las piezas usan los ejes de planta.
const blanco=0xf3f2ed, rojo=0xd94a3c, acero=0x44474b, gris=0xcacac4
const claro=0xa2a8af, vidrio=0x344250

function cortina(p,l,r,color,panel=0xc4c5c6){
 const {ligero,rect,caja}=p
 const h=2.72,y=.15
 rect(l,y,r,h,.018,panel)
 if(!ligero){
  for(let a=y+.08;a<h;a+=.085)rect(l,a-.019,r,a,.034,0x929598)
  rect(l,y,r,y+.08,.037,acero)
  rect(l,h-.16,r,h,.041,0x777a82)
  caja(l-.105,.05,l,h,0,.20,color)
  caja(r,.05,r+.105,h,0,.20,color)
  caja(l-.115,h,r+.115,h+.155,0,.226,color)
 }
}

function reja({rect,ligero},l,r,y,h,d,k){
 for(let i=l;i<=r-.026;i+=ligero?.26:.137)rect(i,y,i+.026,h,d,k)
 rect(r-.026,y,r,h,d+.002,k)
 for(const b of [y,y+.74*(h-y),h-.05])rect(l,b,r,b+.048,d+.01,k)
}

function locales(p){
 const {ancho:w,alto:h,rect,caja,ligero}=p
 const cambio=w-4.64
 rect(0,0,cambio,h,0,gris)
 rect(cambio,0,w,h,0,rojo)
 rect(0,0,cambio,.32,.011,0x888888)
 // Reja blanca, local gris con una sola cortina y puerta lateral.
 rect(.18,.12,11.78,3.16,.019,0x797b7c)
 reja(p,.17,11.73,.13,2.61,.052,blanco)
 rect(.18,2.83,11.78,2.87,.048,blanco)
 for(let x=.15;x<11.76;x+=1.9)rect(x,.12,x+.077,3.16,.071,blanco)
 rect(.12,3.12,11.81,3.23,.042,blanco)
 cortina(p,12.23,13.71,gris)
 rect(14.13,.125,15.16,2.63,.034,acero)
 rect(14.21,.195,15.08,2.54,.052,0x243135)
 if(!ligero){
  rect(14.19,.22,15.10,.86,.068,0x696c6a)
  rect(14.22,1.96,15.06,2.51,.062,0x444d4d)
  for(let i=0;i<5;i++){
   const x=14.24+i*.175
   rect(x,1.94,x+.025,2.53,.072,0x1c2524)
  }
  rect(14.86,1.04,14.91,1.34,.076,claro)
  caja(.03,h-.09,cambio,h,0,.084,blanco)
  caja(11.75,0,11.89,3.20,0,.106,gris)
 }
 for(let j=0;j<2;j++){
  const a=cambio+2.32*j
  cortina(p,a+.19,a+2.13,rojo)
  rect(a+.02,2.86,a+2.30,h,.028,j?0xcb3832:0xd34939)
  if(ligero)continue
  caja(a+.02,2.86,a+2.29,2.946,0,.138,0x942d26)
  caja(a+.28,2.948,a+2.05,3.02,0,.205,acero)
  rect(a+.34,2.96,a+2,3.012,.209,blanco)
 }
}

// Frente sobre el acceso de vehículos. Se modela el umbral con profundidad
// y media cortina sobre él, sin afirmar la distribución interior.
function porton(p){
 const {ancho:w,alto:h,rect,quad,caja,ligero}=p
 const l=.43,r=w-.45,k=0xd3bda2
 rect(0,0,l,3.27,0,k)
 rect(r,0,w,3.27,0,k)
 rect(0,3.27,w,h,0,k)
 const d=ligero?-.01:-2.65
 rect(l,0,r,3.27,d,0x272b2e)
 if(!ligero){
  for(const x of [l,r])quad([x,0,0],[x,0,d],[x,3.27,d],[x,3.27,0],0x655f55)
  quad([l,.11,0],[l,.11,d],[r,.11,d],[r,.11,0],0x797873)
  quad([l,3.27,0],[l,3.27,d],[r,3.27,d],[r,3.27,0],0x4f4b43)
  rect(l+.17,0,l+.55,3.27,d+.015,0x645e53)
  rect(r-.46,.16,r-.14,3.27,d+.015,0x494740)
  rect(l,2.70,r,3.27,.014,acero)
  for(let y=2.78;y<3.27;y+=.084)rect(l,y,r,y+.065,.018,claro)
 }
 caja(0,3.27,w,3.95,0,.255,blanco)
 rect(.17,4.04,w-.17,6.85,.025,blanco)
 const paso=(w-.54)/6
 for(let i=0;i<6;i++){
  const x=.27+i*paso,a=x+paso-.079
  rect(x,4.16,a,6.74,.045,i%3===1?0x263138:vidrio)
  rect(x,5.89,a,5.973,.07,blanco)
  if(!ligero){
   rect(x+.02,5.98,a,6.73,.055,0x515f6a)
   rect(x,4.18,x+.07,6.74,.063,0x202932)
   rect(x,6.61,a,6.74,.058,0x25292a)
  }
 }
 caja(.015,6.88,w-.015,7.04,0,.415,0xb1aea6)
 if(!ligero)for(let x=.2;x<w;x+=.68)caja(x,6.795,x+.05,6.88,0,.38,acero)
}

export function frenteGarcia(p,pts,emitir){
 const {id,indice,rect,ancho:w,alto:h,tono}=p
 if(id==='C47-16'&&indice===0)locales(p)
 else if(id==='C47-17'&&indice===4)porton(p)
 else if(id==='C47-17'&&indice===5)balcon(p,pts,emitir)
 else if((id==='C47-16'&&indice===1)||(id==='C47-17'&&indice===3)){
  // Testeros del paso de servicio.
  rect(0,0,w,h,0,tono)
  rect(0,0,w,.65,.028,0x817b76)
  rect(.02,2.89,w-.02,3.07,.019,0x908579)
 }else return false
 return true
}

// Dos hojas recogidas y dintel superior. Mantener libre el paso de S0825.
export function pasajeGarcia({ancho:w,caja,rect},ligero){
 caja(0,3.24,w,3.59,-.185,.122,blanco)
 rect(0,3.24,w,3.59,-.185,0xb3aa9a)
 for(const x of [0,w-.20])caja(x,0,x+.20,3.24,-.185,.122,0xb3aa9a)
 reja({rect,ligero},.2,.58,.15,3.2,0,acero)
 reja({rect,ligero},w-1.62,w-.2,.15,3.2,0,acero)
}

// S0011–12. El frente bajo se intercala entre los de dos niveles. El
// retranqueo al fondo es una hipótesis, no se conocen los patios.
function balcon(p,pts,emitir){
 const {rect,caja,quad,tri,ancho:w,alto:h,punto,ligero}=p
 const n=4.84,k=3.95,d=-6
 const [A,B,C,D,E,F]=pts.map(([x,z])=>[x,h,z])
 const G=punto([0,h,d]),H=punto([n,h,d]),I=punto([n,h,0])
 for(const [a,b,c] of [[E,F,D],[F,G,D],[D,G,C],[C,G,B],[B,G,H],[B,H,I],[B,I,A]])emitir(a,b,c,0xccc2b6)
 rect(0,k,n,h,d,gris)
 for(const x of [0,n])quad([x,k,0],[x,k,d],[x,h,d],[x,h,0],gris)
 quad([0,k,0],[n,k,0],[n,k,d],[0,k,d],0xb2a798)
 rect(0,0,w,k,0,blanco)
 rect(n,k,w,h,0,blanco)
 caja(0,3.27,n,k,0,.255,blanco)
 cortina(p,2.1,3.24,gris,0xd9cbb0)
 rect(.48,.92,1.68,2.16,.033,vidrio)
 reja(p,.48,1.68,.92,2.16,.055,0x161a1b)
 caja(.34,.76,1.82,.92,0,.19,blanco)
 const r=(i,z=.034)=>[1.08+.6*Math.cos(i),2.16+.6*Math.sin(i),z]
 for(let j=0;j<12;j++){
  const a=Math.PI*j/12
  tri([1.08,2.16,.034],r(a),r(a+Math.PI/12),j%2?0x243033:vidrio)
  if(j%2)tri([1.08,2.16,.06],r(a,.06),r(a+.058,.06),0x101414)
 }
 rect(6,.14,7.35,2.93,.034,vidrio)
 rect(6.01,2.48,7.35,2.94,.05,claro)
 rect(6.63,.14,6.7,2.48,.06,acero)
 cortina(p,9.38,13.52,gris)
 rect(14.3,.13,15.5,2.71,.022,gris)
 rect(14.4,.2,15.4,2.61,.04,blanco)
 reja(p,14.42,15.37,1.97,2.57,.065,acero)
 if(!ligero)for(const x of [13.63,13.95]){
  rect(x+.09,.12,x+.14,1.63,.042,acero)
  caja(x,1.44,x+.22,1.75,0,.15,claro)
  rect(x+.03,1.55,x+.19,1.70,.157,acero)
  rect(x+.055,1.61,x+.17,1.66,.161,blanco)
 }
 rect(6.09,4.67,7.66,6.24,.03,vidrio)
 caja(5.87,6.24,7.86,6.35,0,.32,blanco)
 for(const x of [9.4,11.85]){
  rect(x,4.12,x+2.36,6.32,.04,0x496281)
  rect(x+1.11,4.12,x+1.18,6.32,.053,acero)
 }
 caja(8.92,3.78,14.58,4,0,.82,blanco)
 reja(p,9,14.5,4,4.92,.763,acero)
 for(const x of [9,14.5]){
  quad([x,4.86,0],[x,4.86,.78],[x,4.92,.78],[x,4.92,0],acero)
  if(!ligero)for(let z=.08;z<.73;z+=.14)quad([x,4,z],[x,4,z+.03],[x,4.86,z+.03],[x,4.86,z],acero)
 }
 caja(n,h-.26,w,h-.09,0,.18,blanco)
}
