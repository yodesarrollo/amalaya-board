// P12–P14. Acabados de Obregón en los paramentos C3-03 y EB-SE.
// Composiciones de color y figuras originales. Sólo se rotulan los textos
// comprobables en varias vistas. La malla se expresa en los ejes de cada paño.
const tinta=0x222739, marfil=0xf6f3dd, azul=0x366ea0, pizarra=0x414d61
const alfabeto={
 A:'0201102122/0121', C:'20000222', E:'20000222/0121', G:'200002222111', H:'0002/2022/0121',
 I:'1012',L:'000222',M:'0200112022',N:'02002220',O:'0002222000',R:'0200202101/1122',S:'200001212202',
 T:'0020/1012',U:'00022220',4:'000121/2022',2:'002021010222'
}
function pintura(g,p){
 function plano(k,d,...xy){
  const a=p(xy[0],xy[1],d)
  for(let i=2;i+3<xy.length;i+=2)g.tri(a,p(xy[i],xy[i+1],d),p(xy[i+2],xy[i+3],d),k)
 }
 const franja=(x,y,X,Y,k,d=0)=>plano(k,d,x,y,x,Y,X,Y,X,y)
 function trazo(k,d,b,...a){
  for(let i=0;i+3<a.length;i+=2){
   const [x,y,X,Y]=a.slice(i,i+4),l=Math.hypot(X-x,Y-y)
   const v=(X-x)*b/(2*l),u=(Y-y)*b/(2*l)
   plano(k,d,x-u-v*.35,y+v-u*.35,x+u-v*.35,y-v-u*.35,X+u+v*.35,Y-v+u*.35,X-u+v*.35,Y+v+u*.35)
  }
 }
 function disco(x,y,w,h,k,d,n=10){
  const xy=[]
  for(let i=0;i<n;i++)xy.push(x+w*Math.cos(i*2*Math.PI/n),y+h*Math.sin(i*2*Math.PI/n))
  plano(k,d,...xy)
 }
 function letras(texto,x,y,w,h,k,d=3,ancho=.185,desnivel=0){
  const a=w/texto.length
  for(const [i,c] of [...texto].entries()){
   if(c===' ')continue
   const l=x+(i+.5)*a,r=y+desnivel*i
   for(const path of alfabeto[c].split('/')){
    const pares=[...path].map((v,j)=>j%2?r+h*(.92-.42*v):l+(v-1)*a*.31)
    trazo(k,d,Math.min(.32*a,ancho*h),...pares)
   }
  }
 }
 return {plano,franja,trazo,disco,letras}
}
// La visual P14 pide bajar el remate, la de P13 lo ve algo bajo.
// Ajuste visual intermedio. Se mantiene la cornisa sobre el muro vecino,
// con menor hueco bajo la banda superior y la cota del zócalo original.
function remate(y){
 const t=Math.min(1,Math.max(0,(y-2.65)/1.33))
 return y-t*.54
}
function esTorre(x,z){return x>=165.599&&x<170.3&&z>=12.719&&z<15.75}
export function ajustar(faces,cara){
 let i=0
 for(const f of faces){
  if(f.lote50==='mural')continue
  if(f.lote50==='torreon'&&[f.a,f.b,f.d].every(([x,,z])=>esTorre(x,z))){
   const m=([x,y,z])=>[x,remate(y),z]
   const t=cara(m(f.a),m(f.b),m(f.d),f.rgb,true)
   t.urbano=false
   t.arquitecturaPAC='C3-03'
   t.lote50='torreon'
   faces[i++]=t
  }else faces[i++]=f
 }
 faces.length=i
}
export function ajustarGL(scene){
 scene.traverse(o=>{
  if(!o.isMesh)return
  if(o.userData?.lote50==='mural')o.visible=false
  if(o.userData?.arquitecturaPAC!=='C3-03')return
  const g=o.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++)if(esTorre(p.getX(i),p.getZ(i)))p.setY(i,remate(p.getY(i)))
  p.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingSphere()
 })
}
function torreon(g){
 // Curvatura inscrita en la misma semielipse de torreonPAC. Las impostas
 // unen los arcos, la pintura continúa de un vano al siguiente por debajo.
 const pt=(u,y,d=0)=>{
  const t=(u-2)*Math.PI/4,r=.026+.007*d
  y=y-.28*Math.min(1,Math.max(0,(y-.55)/2.12))
  return u<2?[165.6+1.208096*u,y,12.72-r]:
   [168.016192+(1.649914+r)*Math.sin(t),y,13.764867-(1.044867+r)*Math.cos(t)]
 }
 const {plano,franja,disco,trazo}=pintura(g,pt)
 const color=[0x9bcddd,0x79b4dc,0x63abde,0x4b91ce,0x529aca,0x6cadd4,0x8fc6d9,0xa6d0dd,0x9dc8d5,0x78afd0]
 for(let i=0;i<30;i++){
  const a=i/6,b=(i+1)/6
  const y=u=>1.45+.21*Math.sin(5*u)
  const v=u=>2.13+.13*Math.sin(6*u+1)
  const k=color[Math.floor(i/3)]
  plano(k,0,a,1.05,a,y(a),b,y(b),b,1.05)
  plano(color[Math.max(0,Math.floor(i/3)-1)],0,a,y(a),a,v(a),b,v(b),b,y(b))
  plano(i<6?color[0]:k,0,a,v(a),a,2.62,b,2.62,b,v(b))
  franja(a,.92,b,1.06,0xded9c3,1)
  franja(a,.91,b,.95,0xada389,2)
 }
 // Unificar el fondo del mural por debajo de los arcos ciegos.
 for(let i=0;i<30;i++){
  const a=i/6,b=(i+1)/6
  franja(a,2.535,b,2.801,color[Math.floor(i/3)],.5)
  if(i%2===0)franja(a,1.18+.06*Math.sin(i),b+.10,1.22+.06*Math.sin(i),0x8ecde3,2)
 }
 // Caídas de las molduras y fondo de los lunetos.
 for(let j=0;j<5;j++){
  const l=j+.5
  for(let i=0;i<4;i++){
   const x=t=>l-.306*Math.cos(t*Math.PI/4)
   const y=t=>2.61+.44*Math.sin(t*Math.PI/4)
   plano(j===0?0x9ec0bf:0x2f6596,1,x(i),2.57,x(i),y(i),x(i+1),y(i+1),x(i+1),2.57)
  }
  for(const s of [-1,1])franja(l+s*.31,2.58,l+s*.399,2.67,0xd3cbb2,2)
 }
 trazo(0x718e8d,2,.02,.28,2.87,.5,2.61,.72,2.87)
 // Dos figuras, una en escorzo y otra con los brazos abiertos.
 function figura(x,y,a,tono,claro){
  plano(tono,4,x-a,y-.55,x-.14,y-.17,x+.09,y-.14,x+a,y-.45,x+.12,y-.6)
  disco(x,y,.17,.245,tono,5)
  disco(x-.02,y-.04,.124,.165,claro,6,8)
  trazo(tono,7,.017,x-.09,y-.01,x-.025,y-.034,x+.05,y)
  trazo(tono,7,.014,x-.054,y-.12,x+.016,y-.11)
 }
 figura(1.79,1.75,.28,0x194778,0xbfdae1)
 trazo(0x224c79,4,.10,1.56,1.27,1.41,1.55,1.29,2.01)
 trazo(0x214d76,4,.11,2,1.35,2.21,1.58,2.32,1.95)
 figura(3.21,2.18,.29,0x658cb7,0xf1dcca)
 trazo(0xbad7db,5,.08,2.72,1.65,2.97,1.99,3.15,1.89,3.47,1.72,3.62,1.82)
 // Jaspeado discontinuo del pretil de piedra.
 function canto(u,y){
  y-=.36
  const t=(u-2)*Math.PI/4
  return u<2?[165.6+1.365606*u,y,12.708]:
   [168.33121+1.877*Math.sin(t),y,14.22878-1.521*Math.cos(t)]
 }
 const tonos=[0x6f7378,0x83878b,0x676467,0x888581,0x606673]
 for(let i=0;i<20;i++){
  const a=i/4,b=(i+1)/4
  const r=x=>4.67+Math.sin(x*3.6)*.086
  g.quad(canto(a,4.45),canto(a,r(i)),canto(b,r(i+1)),canto(b,4.45),tonos[i%5])
  g.quad(canto(a,r(i)),canto(a,4.88),canto(b,4.88),canto(b,r(i+1)),tonos[(i*3+1)%5])
 }
}
// Muro de la bodega. Origen y luz de hojas tomados de paramento-data y C23-50.
const bodega=(u,y,d=0)=>[151.568+.997646*u,y,.776-.068568*u+.037+.006*d]
function norte(g,movil){
 const {plano,franja,trazo,disco,letras}=pintura(g,bodega)
 const lienzo=0xdce3e9,cielo=0x84a9c3,uva=0xb47e97,cobalto=0x608abf,menta=0x75b7b2
 // Testero al estacionamiento. Composición de lomas, cielo y hojas
 // que envuelve el borde alto del paramento, por encima de la arquería.
 const lado=(x,y,d)=>[151.52+.0368*x-.008*d,y,.776+x]
 for(const [p,a,b] of [[lado,-13,0],[bodega,0,2.92]]){
  const f=pintura(g,p)
  f.franja(a,5.59,b,9.43,cielo)
  for(let j=0;j<7;j++){
   const u=a+j*(b-a)/7,v=a+(j+1)*(b-a)/7
   const h=x=>7.09+.46*Math.cos(x*1.7)
   f.plano([0x78ad98,0x95bb8b,0x8fc399][j%3],1,u,5.59,u,h(u),v,h(v),v,5.59)
  }
  for(let j=0;j<4;j++){
   const x=a+(b-a)*(.18+.21*j),v=7.8+.6*Math.sin(j*5),w=Math.min(.62,(b-a)*.15)
   f.trazo(0x436b75,2,.054,x,5.65,x-w*.35,v,x+w*.4,v+.49)
   f.plano(0x356f78,3,x-.08,6.29,x-w,v-.2,x-w*.12,v-.44)
   f.plano(0x568d72,3,x,6.83,x+w,v+.52,x+.06,v-.04)
  }
 }
 // Rejillas, caja y medidor de la mitad poniente.
 function rejilla(x,y,w,h){
  franja(x-.07,y-.08,x+w+.07,y+h+.08,0xcad0cf,7)
  franja(x,y,x+w,y+h,pizarra,8)
  for(let j=1;j<6;j+=movil&&h<.4?2:1)franja(x,y+j*h/6,x+w,y+j*h/6+.038,0xa4aca8,9)
 }
 rejilla(7.36,4.96,1.18,.88)
 rejilla(7.5,7.76,1,.64)
 for(const a of [3.34,4.43])for(const b of [3.89,4.41])rejilla(a,b,.97,.31)
 franja(13.15,1.28,13.87,2.09,0xb4bdbf,1)
 franja(13.2,1.38,13.85,2.04,lienzo,2)
 disco(13.45,1.79,.13,.14,pizarra,3,7)
 // Friso entrelazado de ritmo variable. Paleta deslavada, sin calco.
 const piel=[0xd7d4c8,0xe7dfcb,0xded2c6,0xd6e3df,0xd6cec2],tinte=[menta,0x6499ad,0x9486ab,0x68a69c,cobalto]
 function rombo(x,y,r,k,d){
  plano(k,d,x-r,y,x,y+r*1.18,x+r,y,x,y-r*1.18)
 }
 for(let i=0;i<5;i++){
  const x=9.65+i*3.58,y=7.14+.4*Math.cos(i*3.2),t=tinte[i]
  plano(t,1,x-2.06,5.1,x-1.08,y-.81,x+.44,y-.29,x+1.95,5.39,x+.19,4.96)
  disco(x,y,1.14,1.24,t,2,10)
  disco(x+.11,y-.19,.84,.97,piel[i],3,9)
  plano(i%2?0xccc8c1:0xc5c8c6,3.4,x-.4,y+.46,x-.12,y+.54,x+.1,y-.49,x-.21,y-.32)
  const a=x+(i%2?1:-1)
  trazo(tinte[(i+3)%5],4,.21,a,y+.64,a+.23,y-.37,a+.08,y-.84)
  if(i%2)trazo(piel[i],5,.24,a-.33,5.53,a+.38,6.14,a+.91,7.19)
  plano(t,4,x-1.04,y+.06,x-.56,y+1,x+.56,y+1.05,x+.16,y+.73)
  trazo(0x987f84,4,.05,x-.45,y-.08,x-.08,y-.05,x+.03,y-.43,x+.12,y-.43)
  trazo(0x876e77,4,.056,x+.29,y-.07,x+.61,y+.01)
  trazo(uva,4,.066,x-.09,y-.65,x+.24,y-.61)
  trazo(lienzo,3,.13,x-1.48,5.79,x-.13,5.21,x+1.25,5.96)
  rombo(x+.98,5.7,.42,tinte[(i+2)%5],4)
  rombo(x+.98,5.7,.2,lienzo,5)
 }
 const onda=x=>4.42+.42*Math.cos(x*.8)+Math.min(1.31,(x-7)*.105)
 for(let i=0;i<24;i++){
  const a=6.8+i*.76,b=a+.76
  for(const [y,h,c] of [[.09,.41,0x83acc7],[-.29,.09,uva]]){
   plano(c,5,a,onda(a)+y,a,onda(a)+h,b,onda(b)+h,b,onda(b)+y)
  }
  if(!movil||i%2===0)rombo((a+b)/2,onda((a+b)/2)+.25,.09,azul,6)
 }
 for(let i=0;i<4;i++){
  const x=7.99+i*2.03,y=3.14+.41*Math.cos(.8*x)
  for(const s of [-1,1])for(let j=-1;j<=1;j++){
   const h=y+j*.34,w=j?.45:.72
   plano(cobalto,1,x,h-.24,x,h+.24,x+s*w,h+.19,x+s*(w+.24),h,x+s*w,h-.19)
  }
  rombo(x,y,.54,lienzo,2)
  rombo(x,y,.26,uva,3)
 }
 for(const [x,k] of [[6.82,uva],[14.93,cobalto]]){
  trazo(k,2,.087,x,onda(x),x-.29,3.89,x+.11,3.32,x-.22,2.77)
  plano(k,3,x-.22,2.94,x-.46,2.6,x-.32,2.12,x-.11,2.3,x-.1,2.67)
 }
 // Dos hojas estriadas y puerta central abierta, sin cerrar el paso.
 for(const [a,b,izq] of [[15.3,18.023,true],[20.398,23.3,false]]){
  franja(a,.12,b,4.81,0xa2a9ac,-14)
  for(let x=a+.065;x<b-.04;x+=movil?.16:.105)franja(x,.12,x+.028,4.81,0x879092,-13)
  for(const h of [.21,1.11,2.39,4.14,4.76])franja(a,h,b,h+.047,0x768087,-12)
  franja(a,1.22,b,2.41,0xe2e5e5,-11)
  letras(izq?'NO ESTAC':'IONARSE',a+.02,2.49,b-a-.04,.51,0x1b222c,-10,.21)
  letras(izq?'COCHERA EN US':'O LAS 24 HORAS',a+.05,1.98,b-a-.1,.308,tinta,-10,.21)
  franja(izq?a+1.33:a,1.79,izq?b:b-.76,1.865,0xead156,-10)
  franja(izq?a+1.33:a,1.326,izq?b:b-.76,1.401,0xead156,-10)
  letras(izq?'SE USA':'RA GRUA',izq?a+1.34:a+.03,1.435,izq?1.32:1.91,.31,tinta,-10,.215)
  if(!izq)for(const x of [a+.46,a+1.66])trazo(tinta,-10,.032,x-.035,1.76,x+.03,1.8)
  if(!izq){
   disco(a+.37,.56,.34,.35,0xa63840,-11)
   disco(a+.37,.56,.28,.29,lienzo,-10)
   letras('E',a+.24,.37,.26,.39,tinta,-9)
   trazo(0xa63840,-8,.05,a+.16,.79,a+.57,.34)
  }
 }
 for(let i=0;i<5;i++){
  const a=19.87+.054*i
  franja(a,.19,a+.023,2.36,0x819098,-64)
 }
 franja(18.26,.22,19.98,1.42,0x6e7478,-215)
 franja(18.26,1.43,19.98,3.79,0x50585e,-217)
 for(let i=0;i<8;i++)franja(18.942+i*.136,.22,18.972+i*.136,3.76,0x31383b,-211)
 for(const y of [.37,1.42,1.62,3.38])franja(18.26,y,19.995,y+.037,0x8c959a,-209)
 // Hojas abiertas. Retornos plegados oscuros a los lados de la embocadura
 // de 1,80 m del modelo. El intervalo libre para caminar no cambia.
 for(const s of [-1,1]){
  const x=19.21+s*1.188
  franja(x,.12,x-.326*s,4.813,0x313945,4)
  for(let i=0;i<5;i++){
   const u=x-(.033+i*.054)*s
   franja(u,.168,u+.017,4.753,0x555d65,5)
  }
  franja(x-.041,.12,x+.029,4.833,0x6b727b,7)
 }
 // Canto, paso y umbral al fondo del regreso.
 const v=(u,y,z)=>bodega(u,y,z)
 g.quad(v(20.045,.125,3),v(20.045,4.765,3),v(20.045,4.765,-199),v(20.045,.125,-199),0x404753)
 g.quad(v(18.327,.157,4),v(20.047,.157,4),v(20.047,.157,-207),v(18.327,.157,-207),0x807a6f)
 franja(18.06,4.758,20.37,4.842,0x535a5e,5)
 franja(18.322,1.677,20.09,2.34,0x647077,-121)
 for(let i=0;i<6;i++)franja(18.351+i*.29,1.809,18.546+i*.29,2.21,0x364c53,-116)
 franja(18.327,2.348,20.092,2.38,0xaaa284,-113)
 franja(18.333,.161,19.32,.299,0xa39f94,-129)
}
// Frente turquesa. Abscisa x creciente hacia el este, orden de lectura inverso.
const sur=(x,y,d=0)=>[x,y,12.852-.05715*(x-149.86)-.061-.005*d]
function taller(g,movil){
 const {plano,franja,trazo,disco,letras}=pintura(g,(u,y,d)=>sur(-u,y,d))
 const fondo=0x1c3046,verde=0x569e74,hierro=0x232732
 const fila=(x,X,y,Y,k,d=0)=>franja(-X,y,-x,Y,k,d)
 for(const [a,b] of [[149.87,151.06],[153.41,156.96],[158.44,161.23],[162.3,165.59]]){
  fila(a,b,.1,.91,verde,2)
  fila(a,b,.89,.97,0xd7cfb4,3)
  const n=Math.ceil((b-a)/.76),w=(b-a)/n
  for(let i=0;i<n;i++){
   const x=-b+i*w,h=.51+Math.sin(i*4)*.09
   trazo(0x317c5a,3,.022,x,.4,x+w*.32,h+.14,x+w*.81,h-.13,x+w,.4)
   trazo(0x81b585,3,.026,x+w*.32,h+.16,x+w*.81,h-.11)
   trazo(0x3b8666,3,.025,x+w*.81,h-.13,x+w*.69,i%2?.89:.19)
  }
 }
 // Alero visto en escorzo, con un canto crema desgastado.
 for(const [x,X,y] of [[149.86,157.07,3.37],[157.07,165.59,2.94]]){
  fila(x,X,y,y+.16,0xd0d1c1,48)
  fila(x,X,y-.045,y,0x637e7d,47)
  g.quad(sur(x,y-.045,48),sur(x,y-.045,-12),sur(X,y-.045,-12),sur(X,y-.045,48),0x82aba8)
  for(let i=0;i<14;i+=movil?4:1){
   const a=x+.08+(X-x-.17)*i/14
   fila(a,a+.036+.013*(i%4),y+.01,y+.08*Math.abs(Math.cos(i*5))+.02,0xacb2ab,49)
  }
 }
 // Lámina acanalada de la sastrería, guías y aviso pintado.
 fila(151.09,153.37,.13,3.19,0x302935,0)
 for(let y=.22;y<3.1;y+=movil?.092:.061)fila(151.1,153.36,y,y+.019,0x544755,1)
 for(const x of [151.05,153.33])fila(x,x+.083,.15,3.14,hierro,1)
 fila(151.08,153.38,3.1,3.24,0x223336,2)
 fila(151.09,153.37,.13,.23,0x579b75,2)
 // Texto principal dispuesto sobre el paño entre el cierre y la reja.
 fila(153.62,156.76,1.05,2.45,fondo,0)
 for(const x of [-156.69,-153.68]){
  disco(x,2.24,.16,.2,fondo,0,8)
  disco(x,1.28,.17,.23,fondo,0,8)
  trazo(0xbb9a5d,1,.028,x-.09,1.31,x-.02,1.57,x+.045,2.14,x+.12,2.21)
 }
 fila(153.76,156.59,2.391,2.416,0x938269,1)
 letras('SASTRERIA',-156.36,2.185,2.31,.154,marfil,2,.21)
 letras('THOME',-156.58,1.203,2.82,.804,marfil,2,.139,.032)
 trazo(0xd5ba89,3,.042,-155.36,1.17,-153.81,1.31)
 // Segundo rótulo en el machón junto a la casa blanca.
 fila(150.14,150.92,1.11,2.11,fondo)
 disco(-150.53,2.07,.31,.22,fondo,0,8)
 letras('SASTRERIA',-150.88,1.85,.71,.108,marfil,2)
 for(let j=0;j<4;j++)fila(150.25,150.78-j*.063,1.24+j*.137,1.273+j*.137,0xa5baba,2)
 // Reja oscura con paño de papel en la otra orilla del anuncio.
 fila(156.99,158.42,.14,2.92,0x291f25,0)
 for(const x of [157,157.29,158.12,158.32])fila(x,x+.08,.18,2.95,hierro,1)
 for(const s of [157.16,158.29])for(let i=0;i<6;i+=movil?2:1){
  const v=i*.42+.21
  trazo(0x574a43,2,.04,-s,v,-s-.109,v+.21,-s,v+.42,-s+.104,v+.22,-s,v)
 }
 trazo(0x141c26,1,.029,-158.14,.35,-157.34,1.4,-158.14,1.33,-157.34,.39)
 fila(157.28,158.17,1.38,2.62,0xc6ccac,2)
 plano(0xa7be60,3,-158.11,1.43,-158.1,2.57,-157.63,2.54,-157.39,1.85)
 disco(-157.7,2.29,.22,.179,0x738c46,4,8)
 trazo(0x4f6d44,4,.046,-157.7,2.26,-157.76,2.05,-158.01,2)
 // Puerta y figura de la persiana contigua al torreón.
 fila(161.27,162.24,.16,2.71,0x26212a,-5)
 for(let x=161.31;x<162.24;x+=.15)fila(x,x+.027,.21,2.69,0x4a3b3c,-4)
 for(const y of [.49,2.19])fila(161.27,162.25,y,y+.04,0x42383b,-3)
 fila(162.51,165.5,.95,2.91,0x24425f,-7)
 const tonos=[0x355d7a,0x396b94,0x416c8a,0x417399,0x4785a6,0x4c82a9]
 for(let i=0;i<10;i++){
  const x=-165.25+i*.249
  const n=movil?4:7
  for(let j=0;j<n;j++){
   const y=.98+j*1.65/n,u=(i,j)=>j===0||j===n?0:.08*Math.sin(i*j*3)
   plano(tonos[(i*13+j*5)%6],-6,x,y+u(i,j),x,y+1.65/n+u(i,j+1),x+.249,y+1.65/n+u(i+1,j+1),x+.249,y+u(i+1,j))
  }
 }
 for(let y=1;y<2.65;y+=movil?.145:.075)fila(162.76,165.24,y,y+.008,0x345774,-5)
 const x=-164.69
 disco(x,1.79,.169,.222,tinta,1)
 disco(x+.033,1.769,.116,.159,0xb2bcc3,2)
 plano(0x15263b,1,x-.19,.97,x-.213,1.48,x,1.64,x+.201,1.47,x+.16,.97)
 trazo(0xb6c9d4,2,.046,x-.14,1.46,x,1.32,x+.123,1.46)
 trazo(0x9cb7c5,2,.067,x-.178,1.46,x-.215,1.15,x-.014,1.19,x+.198,1.1,x+.17,1.46)
 fila(160.49,161.04,.98,1.96,fondo)
 letras('THOME',-161.09,2,.7,.17,fondo,2)
 for(let i=0;i<5;i++)fila(160.57,160.91,1.1+i*.164,1.131+i*.164,0xa7b9ae,2)
}
// P12a y P13 muestran el mismo farol al oriente del portón.
// La base se inscribe en el paño de banqueta entre z 3.25 y 4.
function farol(g,movil){
 const p=(y,u=0,v=0)=>[175.35+u,y,3.55+v],k=0x25434c
 g.tubo(p(.085),p(.36),.187,k,movil?5:8,.114)
 g.tubo(p(.36),p(4.71),.078,k,movil?5:8,.055)
 g.tubo(p(5.18),p(5.32),.292,k,movil?6:9,.142)
 for(const [a,b] of [[.218,0],[-.218,0],[0,.218],[0,-.218]]){
  const u=p(4.67),v=p(5.21,a,b)
  if(g.hilo)g.hilo(u,v,.033,k)
  else g.viga(u,v,.033,k)
 }
}
function peaton(g){
 // El punto se estima entre P12 y P12a, sin cambiar la banqueta ni el paso.
 const x=162.46,z=11.746,y=1.93
 const p=(u,v,d=0)=>[x-.77*u-.006*d,y+v,z+.638*u-.007*d]
 const {plano,trazo,disco}=pintura(g,p)
 g.tubo([x,.088,z],[x,2.46,z],.037,0x535d65,6)
 for(const [a,k,d] of [[.55,0x303843,6],[.526,0xf3c238,7]])plano(k,d,-a,0,0,a,a,0,0,-a)
 disco(0,.287,.052,.057,0x202735,8,8)
 trazo(tinta,8,.078,0,.187,-.012,-.064,-.094,-.271)
 trazo(tinta,8,.055,-.014,.16,-.127,.051)
 trazo(tinta,8,.056,.013,.17,.1,.095,.117,-.014)
 trazo(tinta,8,.06,-.018,-.031,.085,-.1,.123,-.257)
}
export function dibujar(g,movil){
 torreon(g)
 norte(g,movil)
 taller(g,movil)
 peaton(g)
 farol(g,movil)
}
