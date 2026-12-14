// Chihuahua–Abasolo, R-002 P01 a P04a. Relieves estimados en metros según
// los ejes heredados. Los paños pintados son composiciones geométricas propias.
const claro=0xf2efe4, hierro=0x21232a, teja=0x9c674e, ocre=0xd39e47
const pi=Math.PI
function cara(g,[x,z],[X,Z],lado=1){
 const L=Math.hypot(X-x,Z-z),c=(X-x)/L,s=(Z-z)/L
 const p=(u,y,d=0)=>[x+c*u-s*d*lado,y,z+s*u+c*d*lado]
 const pa=(a,b,y,h,d,k)=>g.quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),k)
 const suelo=(a,b,t,v,y,k)=>g.quad(p(a,y,t),p(b,y,t),p(b,y,v),p(a,y,v),k)
 const tr=(a,y,b,h,w,d,k)=>{
  if(g.hilo&&w<.071)return g.hilo(p(a,y,d),p(b,h,d),w,k)
  const f=.5*w/Math.hypot(b-a,h-y),u=f*(y-h),v=f*(b-a)
  g.quad(p(a-u,y-v,d),p(b-u,h-v,d),p(b+u,h+v,d),p(a+u,y+v,d),k)
 }
 function arco(x,y,r,w,d,k,n=12,total=pi){
  for(let i=0;i<n;i++){
   const a=total*i/n,b=total*(i+1)/n
   tr(x+r*Math.cos(a),y+r*Math.sin(a),x+r*Math.cos(b),y+r*Math.sin(b),w,d,k)
  }
 }
 function reja(x,w,y,h,d,k=hierro,n=Math.round(w/.18)){
  for(let i=0;i<=n;i++)tr(x-w/2+i*w/n,y,x-w/2+i*w/n,h,.032,d,k)
  for(const j of [y,y+(h-y)*.36,h-.1,h])tr(x-w/2,j,x+w/2,j,.039,d+.006,k)
 }
 return {L,p,pa,suelo,tr,arco,reja}
}
// Trazos de las inscripciones que se leen desde P01, P02 y P02a.
const letras={6:'400008484404',N:'08004840',O:'0008484000',E:'40000848 0444',S:'400004444808',T:'0040 2028',A:'0802404248 0444',C:'40000848',I:'0040 2028 0848',R:'0800404404 1448',L:'000848',G:'400008484424'}
function rotulo(f,str,x,y,h,d,k){
 const w=h*.67
 for(let j=0;j<str.length;j++){
  const u=x+(j-str.length/2)*w
  for(const curva of (letras[str[j]]||'').split(' ')){
   for(let i=2;i<curva.length;i+=2){
    f.tr(u+curva[i-2]*h/8,y-curva[i-1]*h/8,u+curva[i]*h/8,y-curva[i+1]*h/8,h*.11,d,k)
   }
  }
 }
}
function senal(f,x,y,r,d,k=0xad3431){
 f.arco(x,y,r,.19*r,d,k,14,2*pi)
 rotulo(f,'E',x+.03*r,y+r*.59,r*1.18,d+.005,hierro)
 f.tr(x-r*.69,y+r*.69,x+r*.69,y-r*.69,r*.19,d+.01,k)
}
function manchas(f,x,y,w,h,d,k,n){
 const u=w/n
 for(let i=0;i<n;i++){
  const a=x+u*(i+.13),b=a+u*(.6+.34*Math.sin(i*7)),t=h*(.38+((i*29+4)%23)/36)
  const l=h*(.18*Math.sin(i*4.9)-.06)
  f.tr(a,y+l,b,y+t,u*(.52+.35*Math.cos(i*3.6)),d,k)
  if(i%3)f.tr(b,y+t*.68,b-.25*Math.cos(i*5),y+t*.9,u*.46,d+.003,k)
 }
}
function pinta(f,x,y,w,h,d,colores){
 for(let i=0;i<10;i++){
  const u=x+w*i/10,v=x+w*(i+.82)/10,t=y+h*(.56+.25*Math.cos(i*5.7)),k=colores[i%3]
  f.tr(u,t,v,y+h*.23,.048,d,k)
  f.tr(v,y+h*.23,u+w*.21,t-.18,.036,d+.002,k)
  if(i%2)f.tr(u,y+h*.51,v,y+h*.42,.063,d+.01,k)
 }
}
// En WebGL los cables y perfiles finos son dos cintas perpendiculares.
function linea(g,a,b,w,k){
 if(g.hilo&&w<.075)return g.hilo(a,b,w,k)
 if(w>=.075)return g.viga(a,b,w,k)
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],L=Math.hypot(x,y,z),H=Math.hypot(x,z)
 const cinta=(u,v,t)=>{
  const pt=(p,s)=>[p[0]+s*u*w*.5,p[1]+s*v*w*.5,p[2]+s*t*w*.5]
  g.quad(pt(a,-1),pt(a,1),pt(b,1),pt(b,-1),k)
 }
 if(H>1e-6){
  cinta(-z/H,0,x/H)
  cinta(-x*y/(H*L),H/L,-z*y/(H*L))
 }else{
  cinta(1,0,0)
  cinta(0,0,1)
 }
}
function poste(g,x,z,h,r,k){
 g.tubo([x,.045,z],[x,h,z],r,k,5,r*.73)
}
function tendido(g){
 const madera=0x715242, gris=0x909899
 for(const serie of [[[110.9,-47.4,6.8,madera],[153.02,-47.95,7.5,madera],[178.64,-49.19,8.2,gris],[184.16,-57.24,8.6,gris]],
 [[121.56,-41.4,7.8,gris],[145.79,-42.96,7.3,madera],[179.15,-43.82,8.25,gris]]]){
  for(const [i,[x,z,y,k]] of serie.entries()){
   poste(g,x,z,y,.119,k)
   linea(g,[x,y-.53,z-.51],[x,y-.53,z+.51],.062,k)
   if(!i)continue
   const [a,b,h]=serie[i-1]
   for(const s of [-.4,.38]){
    const u=[(a+x)/2,(h+y)/2-.57-Math.abs(x-a)*.019,(z+b)/2+s]
    linea(g,[a,h-.49,b+s],u,.024,hierro)
    linea(g,u,[x,y-.49,z+s],.024,hierro)
   }
  }
 }
}
// Barda en el extremo del vallado y junto a la arista occidental de A3-08.
function lindero(g){
 const f=cara(g,[110,-48.5],[150.25,-50.08]),{L,p,pa,tr,suelo}=f
 for(const [a,b,k] of [[0,5.6,0xcac4ac],[5.6,11.6,0xedece7],[11.6,24.1,0xb34738],[24.1,30,0x8d8b74],[30,36,0xd2cfae],[36,L,0x739882]]){
  pa(a,b,.035,2.75,0,k)
  if(a==5.6)continue
  pa(a,b,.04,.24,.01,a==11.6?0x74473f:0x767471)
  for(let i=1;i<11;i++)tr(a,.25*i,b,.25*i,.013,.012,0xb39a82)
  g.quad(p(a,2.76,.09),p(b,2.76,.09),p(b,2.76,-.13),p(a,2.76,-.13),0xd3aa85)
  pa(a,b,2.56,2.76,.09,0xc08b65)
  for(let s=a+.18;s<b;s+=.42)tr(s,2.56,s+.014,2.76,.021,.095,0x76584a)
 }
 pa(0,.23,.06,2.82,.1,0xe1dfcc)
 const back=cara(g,[110,-48.5],[109.55,-53])
 back.pa(0,back.L,.03,2.59,0,0xbcae99)
 for(let i=0;i<32;i++){
  const x=5.64+i*.187
  tr(x,.08,x,2.74,i===16?.047:.014,.035,0xa5abb4)
 }
 for(const u of [7.05,10.08])senal(f,u,1.63,.48,.054)
 // Abstracción de los campos turquesa, violeta y verde. Formas originales.
 function ritmo(a,b,m,pal){
  const W=(b-a)/m
  for(let j=0;j<m;j++){
   const u=a+W*j,v=u+W*.8,h=1.93+.32*Math.sin(j*3.6),y=.52+.15*Math.cos(j*2)
   const k=pal[1+j%2]
   const l=j%3===1?v:u,r=j%3===1?u:v
   tr(l,y,r,h,.48*W,.024,pal[0])
   tr(l,y,r,h,.36*W,.032,k)
   tr(u,.99,v,h*.8,.16*W,.041,pal[3])
   tr(v,h*.83,v+.11*W,h-.65,.16*W,.049,k)
   if(j<m-1)tr(v,h-.65,v+.54*W,j%2?h-.78:h+.07,.26*W,.045,pal[1])
   tr(v,h-.59,u+.58*W,y+.02,.095*W,.057,pal[0])
  }
 }
 ritmo(.5,5.23,5,[0x4a4a43,0x81b1a2,0x229e9e,0xdcd079])
 ritmo(12.01,23.75,9,[0xc6ce59,0x383574,0x514392,0x737fac])
 ritmo(24.4,29.65,4,[0x313f43,0xe3ded3,0xf3f1ea,0xafb2b0])
 ritmo(36.25,L-.24,3,[0x627958,0xe9d7bd,0xd0ddd2,0xd9906e])
 // Motivo de coche de perfil en el tramo contiguo al taller.
 const carro=0x50523b
 tr(30.5,.81,35.55,1.04,.54,.029,carro)
 tr(30.45,.98,35.56,1.21,.36,.04,0x94a24e)
 tr(31.22,1,32,1.69,.2,.048,carro)
 tr(32,1.69,33.4,1.76,.17,.048,carro)
 tr(33.4,1.76,34.37,1.22,.2,.048,carro)
 for(const x of [31.44,34.56]){
  const h=.64+(x-31.44)*.042
  f.arco(x,h,.31,.16,.055,0x3b3b35,11,2*pi)
  f.arco(x,h,.17,.13,.06,0xccbc8e,9,2*pi)
 }
 for(let i=0;i<26;i++){
  const a=11.6+1.08*i
  tr(a,2.75,a+.32,3.13,.015,.03,0x6c645d)
  tr(a+.32,3.13,a+.61,3.03,.015,.03,0x6c645d)
  tr(a+.61,3.03,a+.52,2.76,.015,.03,0x6c645d)
 }
 // El borde irregular queda al lado de la barda, fuera del rodamiento.
 for(let i=0;i<18;i++){
  const a=i*L/18,b=(i+1)*L/18,v=3.1-.69*a/L+.33*Math.cos(i*1.6)
  const w=3.1-.69*b/L+.33*Math.cos((i+1)*1.6)
  g.quad(p(a,.12,0),p(b,.12,0),p(b,.12,w),p(a,.12,v),[0xb5a38e,0xb9aa99,0xbcae9d,0xaf9f88][i%4])
  if(i>=5){
   const u=b-.55,k=0x404342
   linea(g,p(u,.11,w-.13),p(u-.14*(i%2),.54+.15*(i%3),w-.12),.062,k)
   g.tri(p(a,.125,v-.14),p(a+.54,.125,v+.08),p(a+.9,.125,v-.36),0x9a8b7c)
   const medio=p(a+.79,.132,v*.52)
   linea(g,p(a+.07,.132,v-.32),medio,.026,0x8a7966)
   linea(g,medio,p(a+.51,.132,.28),.026,0x8a7966)
   linea(g,medio,p(a+1.42,.132,v*.55),.018,0x8a7966)
   g.tri(p(a,.123,.29),p(a+.51,.123,v-.25),p(a+.56,.123,v-.3),0x877968)
  }
 }
 for(let i=0;i<9;i++)matojo(g,p(27.7+i*1.04,.14,2.22+.44*Math.cos(i)),.21+.06*(i%3))
}
function matojo(g,[x,y,z],r){
 for(let a=0;a<6;a++){
  const u=Math.cos(a*5)*r,v=Math.sin(a*5)*r
  g.tri([x-v*.4,y,z+u*.4],[x+v*.4,y,z-u*.4],[x+u,y+r*(.66+a%3*.33),z+v],[0x74713d,0x83914d,0xb39e58][a%3])
 }
}
// C24/64. Sólo en el recorrido 253. La aérea C24 y P01, P01a y P02
// muestran el patio unido a ambas calles. Sus bordes son aproximados.
// No se altera la planta documental ni los límites de circulación.
const planta=[[147.918,-85.24],[170.339,-88.361],[150.264,-49.875],
 [164.343,-65.997],[173.207,-67.557],[166.429,-52.475],[175.032,-54.035],[176.857,-52.735]]
function esquinaSolar([x,y,z]){
 if(Math.abs(y-.05)>.001&&Math.abs(y-3.85)>.001)return -1
 return planta.findIndex(([a,b])=>Math.abs(x-a)<.027&&Math.abs(z-b)<.027)
}
function abrir(a,b,c){
 const i=esquinaSolar(a),j=esquinaSolar(b),k=esquinaSolar(c)
 return Math.min(i,j,k)>=0&&Math.max(i,j,k)>=5
}
export function ajustar(faces){
 const quitar=new Set()
 let n=0
 for(const f of faces){
  if(f.arquitecturaPAC==='A3-08'){
   if(f.rgb!==0x95816b&&f.rgb!==0xaaa08f)quitar.add(f)
  }else if(f.x>=147&&f.x<=177&&f.z>=-89&&f.z<=-49&&abrir(f.a,f.b,f.d)){
   n++
   quitar.add(f)
  }
 }
 if(n!==22||quitar.size!==370)return
 let i=0
 for(const f of faces)if(!quitar.has(f))faces[i++]=f
 faces.length=i
}
export function ajustarGL(scene){
 const base=scene.getObjectByName('Planta física · A3-08')
 const alzado=scene.getObjectByName('C24 · A3-08 · frentes')
 if(!base||alzado?.userData.buildingId!=='A3-08')return
 const p=base.geometry.attributes.position
 if(p.count!==96||base.geometry.index)return
 const v=i=>[p.getX(i),p.getY(i)+base.position.y,p.getZ(i)],indices=[]
 for(let i=0;i<p.count;i+=3)if(!abrir(v(i),v(i+1),v(i+2)))indices.push(i,i+1,i+2)
 if(indices.length!==30)return
 // Índices únicamente de la copia de dibujo. Se conservan los dos muros
 // exteriores, el fondo del patio y las dos losas al norte de ese fondo.
 base.geometry=base.geometry.clone().setIndex(indices)
 alzado.traverse(m=>{
  if(m.isMesh&&![0x95816b,0xaaa08f,0xbdc1bb].includes(m.material.color.getHex()))m.visible=false
 })
 // En el visor compactado cuatro mallas pasan al lote territorial. El
 // ajuste C24 ya las ha situado en el mundo. Conservar la primera cortina.
 scene.traverse(m=>{
  if(!m.isMesh||m.name!=='Superficies agrupadas para vista territorial'||m.geometry.index)return
  const color=m.material.color.getHex()
  if(color!==0x131c22&&color!==0xe3e3dc)return
  const t=m.geometry.attributes.position,idx=[]
  const esFrente=i=>{
   const x=t.getX(i),y=t.getY(i),z=t.getZ(i)
   if(x<150.22||x>177.09||y<.04||y>3.86)return false
   return Math.abs(z+49.875+.10755*(x-150.264))<.42||
    z>=-88.41&&z<=-52.71&&Math.abs(x-176.857-.18296*(z+52.735))<.23
  }
  for(let i=0;i<t.count;i+=3)if(!(esFrente(i)&&esFrente(i+1)&&esFrente(i+2)))idx.push(i,i+1,i+2)
  if(t.count-idx.length===(color===0x131c22?528:120)*3)m.geometry=m.geometry.clone().setIndex(idx)
 })
}
// Recoser el borde del patio con el extremo del taller y las dos esquinas
// de la crujía norte. El mismo contorno se usa en planta y techo.
function taller(g){
 const f=cara(g,[150.28592,-49.671],[176.866,-52.53]),{pa,tr}=f
 // La base de Lite cuantiza los vértices a pasos de 5 cm.
 const [a,b,c,h,e]=g.hilo?planta.map(q=>q.map(v=>Math.round(v*20)/20)):planta
 const fin=17.88,j=[f.p(fin,0)[0],f.p(fin,0)[2]]
 const x=[174.125,-67.719],u=[f.p(0,0)[0],f.p(0,0)[2]]
 const pt=([x,z],y)=>[x,y,z]
 for(const y of [.05,3.85]){
  for(const [p,q,r] of [[a,c,j],[a,j,h],[b,e,x],[c,u,j]])g.tri(pt(p,y),pt(q,y),pt(r,y),0xdeded7)
 }
 const lado=cara(g,j,h),fondo=cara(g,h,x),norte=cara(g,x,b)
 for(const t of [lado,norte]){
  t.pa(0,t.L,.05,3.85,0,0xe3e3dc)
  t.pa(0,t.L,.07,.32,.013,0xb9b29e)
  t.pa(0,t.L,3.54,3.69,.02,0x9fa19a)
  t.pa(0,t.L,3.69,3.83,.02,0xcbc9bb)
 }
 fondo.pa(0,fondo.L,.05,3.85,.024,0xe3e3dc)
 fondo.pa(0,fondo.L,.05,.34,.035,0xaaa79b)
 const canto=cara(g,e,x)
 canto.pa(0,canto.L,.05,3.85,0,0xe3e3dc)
 const remate=cara(g,c,u)
 remate.pa(0,remate.L,.05,3.85,0,0xe3e3dc)
 pa(0,fin,.05,3.85,0,0xe3e3dc)
 pa(0,fin,3.53,3.67,.12,0x333934)
 pa(0,fin,3.68,3.81,.11,0xb9b8aa)
 pa(0,6.54,.05,.33,.018,0xa29378)
 pa(6.54,fin,.07,3.45,.246,0xe9e8df)
 for(const x of [6.54,fin])g.quad(f.p(x,.07),f.p(x,3.45),f.p(x,3.45,.246),f.p(x,.07,.246),0xd6d1c4)
 f.suelo(6.54,fin,0,.25,3.45,claro)
 pa(6.54,fin,.07,.27,.259,0x65747d)
 pa(6.85,8.04,.1,2.32,.266,0x373735)
 for(const u of [8.24,10.61,17.81])pa(u-.07,u+.07,.08,3.54,.284,0x477082)
 for(const [x,w,y,h,k] of [[3.3,4.08,.09,2.84,0xbc9264],[12.84,3.58,.09,2.9,0x42423c]]){
  pa(x-w/2,x+w/2,y,h,.264,k)
  for(let i=1;i<=22;i++){
   const t=x-w/2+w*i/23
   tr(t,y,t,h,i==11?.04:.016,.277,x<10?0x926a4d:0x22231f)
  }
  for(const b of [.7,1.86,2.59])tr(x-w/2,b,x+w/2,b,.033,.289,x<10?0x946949:0x2c2b25)
 }
 rotulo(f,'66',5.92,2.01,.36,.152,0x383329)
 f.arco(3.3,1.61,.28,.053,.302,claro,12,2*pi)
 rotulo(f,'E',3.31,1.77,.31,.313,claro)
 tr(3.11,1.81,3.49,1.41,.044,.321,claro)
 rotulo(f,'NO ESTACIONARSE',3.3,1.2,.286,.314,claro)
 pa(13.25,13.78,1.21,1.91,.3,claro)
 senal(f,13.52,1.61,.193,.311)
 for(const [x,w,y,h] of [[9.39,2.17,2.14,3.2],[16.5,1.48,2.17,3.32]]){
  pa(x-w/2,x+w/2,y,h,.277,0x605d51)
  f.reja(x,w,y,h,.297,hierro)
 }
 pinta(f,15.22,.65,1.85,1.26,.297,[0x495058,0x717c87,0x393e4b])
 pinta(f,8.36,.45,2.13,.97,.299,[0x619595,0x9ab2bb,0x6d8d98])
 // Respiraderos en el retorno, encarados al solar abierto.
 for(const u of [1.21,1.78,2.35,2.92,4.12,4.69,5.26,5.83,6.4])
  lado.pa(u,u+.2,2.09,2.28,.018,0x5b5650)
 const punta=[177.82,-49.44],inicio=[168.46,-48.79]
 const frente=cara(g,inicio,punta),retorno=cara(g,punta,x),union=cara(g,j,inicio)
 g.quad(pt(j,.121),pt(inicio,.121),pt(punta,.121),pt(x,.121),0xa2957d)
 g.tri(pt(j,.121),pt(x,.121),pt(h,.121),0x958973)
 frente.suelo(.04,frente.L-.55,-2.61,-.02,.123,0x998b6f)
 for(const y of [.34,.6,.86,1.12,1.38])union.tr(0,y,union.L,y,.05,.015,0x913e27)
 for(const a of [frente,retorno]){
  const {p,L}=a
  const n=Math.ceil(L/3.2)
  for(let i=a===frente?0:1;i<=n;i++){
   const t=L*i/n
   linea(g,p(t,.1),p(t,1.67),.085,0x824332)
  }
  for(let i=0;i<5;i++){
   const h=.34+.257*i
   a.tr(0,h,L,h,.05,.021,0x913e27)
  }
  a.tr(0,.33,L,1.39,.032,.034,0x773c2a)
 }
 for(let i=0;i<26;i++)matojo(g,frente.p(.21+i*.342,.125,-.26-2.05*((i*3)%7)/7),.36+.15*(i%4))
 for(const u of [1.12,2.21])linea(g,frente.p(u,.125,-1.26),frente.p(u-.31,1.07,-1.4),.065,0x716956)
}
function bloques(g){
 // La ochava y los tres huecos de Chihuahua son los de EB-NE.
 const f=cara(g,[174.931,-41.613],[152.42,-40.053])
 const j=cara(g,[176.673,-40.237],[174.931,-41.613])
 const juntas=(f,a,b)=>{
  const {tr}=f
  for(let i=0;i<11;i++){
   const y=.12+i*.264
   tr(a,y,b,y,.016,.05,0x4f413e)
   for(let u=a+.32+.31*(i%2);u<b-.06;u+=.65)tr(u,y,u,y+.266,.021,.051,0x4e413d)
  }
  f.pa(a,b,.12,.55,.035,0xb5a192)
  for(let u=a+.075;u<b;u+=.22)tr(u,.12,u,.55,.017,.054,0x594639)
 }
 for(const [a,b] of [[0,1.37],[3.64,8.36],[10.64,15.36],[17.64,f.L]])juntas(f,a,b)
 juntas(j,0,j.L)
 for(const t of [f,j]){
  t.pa(0,t.L,2.97,3.08,.059,0xc0a993)
  t.pa(0,t.L,2.92,2.97,.047,0x655046)
 }
 for(const x of [2.5,9.5,16.5]){
  for(const h of [.26,.73,1.26,2.47])f.tr(x-1.13,h,x+1.13,h,.028,.06,hierro)
  for(let a=x-1;a<x+1.1;a+=.17)f.tr(a,2.55,a,2.83,.024,.07,0x614d41)
  for(const s of [-1,1])f.pa(x+s*1.125-.052,x+s*1.125+.052,.18,2.55,.05,0x563f33)
 }
 // Acceso al final del paño en posición visual de P02.
 f.pa(19.42,21.47,.12,2.59,.063,0x534236)
 f.pa(19.6,20.84,.16,2.38,.071,0x976145)
 f.reja(20.45,1.99,.14,2.57,.09)
 for(const u of [.36,2.74,5.95,7.13]){
  const [x,,z]=f.p(u,.1,2.04)
  poste(g,x,z,.98,.068,0xe2a729)
 }
}
// Marca histórica de esquina sobre B3-04. Desgaste irregular, sin pictogramas.
function casaBlanca(g){
 const o=cara(g,[186.25,-49.65],[185.2,-63.2],-1)
 const s=cara(g,[186.25,-49.65],[209.2,-52.55])
 for(const f of [o,s]){
  manchas(f,.38,3.33,8.1,.6,.118,0xb7b1ac,9)
  manchas(f,.15,.22,5.43,1.05,.134,0x817365,12)
  f.pa(.02,2.48,.13,.59,.17,0x375589)
 }
 rotulo(cara(g,[185.2,-63.2],[186.25,-49.65]),'TORTILLAS',10.98,2.99,.44,.138,0x929796)
 rotulo(s,'LOS',1.23,2.12,.36,.155,0x344c7b)
 rotulo(s,'GALLOS',1.47,1.68,.47,.155,0x3b5080)
 pinta(o,.56,.99,1.97,1.21,.167,[0x589698,0x6d909e,0x98b7a9])
}
// P01 y P01a encuadran un frente exterior en una manzana sin ese volumen.
// Sólo se dibujan los dos lados vistos de la esquina, sin cerrar una planta.
function esquina(g){
 const b=cara(g,[185.48,-42.16],[186.31,-31.11])
 const a=cara(g,[185.48,-42.16],[195.62,-42.62],-1)
 for(const f of [a,b]){
  f.pa(0,f.L,.052,3.83,0,0xe0ad54)
  f.pa(0,f.L,3.83,4.65,0,0x913c34)
  f.pa(0,f.L,.05,.38,.04,0xbf893d)
  f.pa(0,f.L,3.69,3.83,.05,0xc39344)
  f.pa(0,f.L,4.58,4.69,.035,0x8a5040)
 }
 a.pa(1.39,2.68,.66,2.58,.08,0x49352a)
 a.pa(4.02,10.09,.07,5.12,.05,ocre)
 a.suelo(1.21,2.8,0,.68,2.66,0xaa7358)
 for(const u of [4.61,5.62,6.49])a.pa(u,u+.37,2.14,4.75,.089,0x674c36)
 a.reja(1.5,2.8,.53,1.65,1.1)
 for(let j=0;j<3;j++)g.caja(a.p(1.54,.18+j*.16,.97-j*.23),2.78,.18,.67,0xb65d3c,-.045)
 b.pa(3.96,5.56,1.24,2.72,.07,0x493d38)
 b.reja(4.76,1.61,1.24,2.72,.096)
 b.pa(1.34,2.67,1.98,2.49,.063,0xe1daca)
 b.pa(6.22,b.L,.07,4.68,.11,0xf7f1e4)
 b.pa(6.79,8.68,.12,2.72,.14,0xbabaac)
}
// B3-02. La casa blanca cubre la parte occidental de la misma arista
// de inventario. Huecos sugeridos por profundidad visual y forja sobrepuesta.
function rosa(g){
 const f=cara(g,[119.25,-38.75],[150.25,-41.1],-1)
 const {p,pa,tr,arco,reja}=f
 const cal=0xe5e3de, gris=0x918980, rosado=0xe9bfae, arena=0xb78e76
 // Remate de la barda en el retranqueo entre los dos extremos existentes.
 // Sólo una cara de enlace, sin prolongar la huella de ninguna finca.
 const enlace=cara(g,[150.25,-41.16],[152.437,-40.09],-1)
 enlace.pa(0,enlace.L,.06,3.05,0,rosado)
 enlace.pa(0,enlace.L,.06,.68,.019,arena)
 enlace.pa(0,enlace.L,.65,.72,.028,0xbba08e)
 enlace.pa(0,enlace.L,2.98,3.09,.025,teja)
 pa(0,13.6,.1,5.65,.066,cal)
 pa(.01,13.6,.1,.81,.08,gris)
 pa(0,13.61,5.48,5.69,.092,claro)
 pa(0,13.61,5.32,5.45,.084,0xb4a99c)
 pa(0,.24,.12,5.49,.094,0xb0aba0)
 manchas(f,.3,.34,12.86,.76,.097,0xb4b1a3,18)
 pinta(f,.62,.91,3.08,1.26,.105,[0x748d90,0x4b626b,0x9d8b9c])
 pinta(f,2.99,1.05,2,.89,.109,[0x83717c,0x778186,0x817395])
 pa(5.34,6.81,1.37,2.99,.098,0x5b5b50)
 pa(5.49,6.71,1.45,2.89,.11,0x75878a)
 reja(6.07,1.54,1.33,3.04,.136)
 for(const [x,w,y,h] of [[9.28,1.82,.12,2.91],[12.18,1.62,.97,2.27]]){
  const r=w*.5
  pa(x-r-.12,x+r+.12,y,h,.103,claro)
  pa(x-r,x+r,y,h,.117,0x35343b)
  pa(x-r+.15,x+r-.15,y+.18,h-.13,.125,0x45444a)
  for(let i=0;i<12;i++){
   const t=pi*i/12,u=t+pi/12
   const at=b=>p(x+r*Math.cos(b),h+r*Math.sin(b),.117)
   g.tri(p(x,h,.117),at(t),at(u),x<10?0xaca497:0x333339)
   if(i%2)tr(x,h,x+r*Math.cos(t),h+r*Math.sin(t),.031,.136,hierro)
  }
  arco(x,h,r+.078,.15,.124,claro)
  reja(x,w,y,h,.141)
 }
 // Antepecho, dos vanos con jambas y respiradero de la franja rosa.
 for(const [a,b,h] of [[13.6,19.4,5.65],[19.4,21.1,5.12],[21.1,23.2,4.83],[23.2,f.L,5.16]]){
  pa(a,b,.07,h,.067,rosado)
  pa(a,b,h-.09,h+.06,.085,teja)
  pa(a,b,.08,.68,.088,arena)
 }
 pa(15.82,16.53,.32,.98,.102,0x473f3c)
 reja(16.175,.61,.34,.59,.119,0x181719,4)
 for(const [x,w,h] of [[20.05,1.85,3.2],[23.28,1.55,3.17],[28.67,1.39,2.99]]){
  pa(x-w*.5-.16,x+w*.5+.16,.13,h+.2,.095,arena)
  pa(x-w*.5,x+w*.5,.15,h,.098,0x513e3a)
  pa(x-w*.5+.08,x+w*.5-.13,.17,h-.15,.102,x>26?0x795249:0x50585c)
  if(x<26){
   pa(x-w*.5+.12,x+w*.5-.18,1.22,2.59,.113,0x495665)
   pa(x-w*.5+.12,x-w*.5+.46,.29,2.61,.115,0x785f55)
  }
  if(x<22)pa(x-.86,x+.8,.24,1.2,.118,0xbd8c77)
  if(x>26){
   pa(x-.6,x+.6,.19,h-.2,.115,0xc29a87)
   pa(x-.55,x+.54,1.15,2.39,.119,0x3d484f)
  }
  reja(x,w,.15,h,.14)
 }
}
// B3-01. Marquesina de la galería sobre el andador lateral.
function ochre(g){
 const f=cara(g,[105,-39.767],[110.23,-40.011],-1)
 const l=cara(g,[110.23,-40.011],[112.17,-24.123],-1)
 for(const [t,x,w,h] of [[f,1.7,1.21,2.24],[l,2.35,2.8,2.06]]){
  const {pa,p,reja,tr,arco}=t
  const r=w/2
  pa(0,x-r,.09,.74,.113,claro)
  pa(x+r,t.L,.09,.74,.113,claro)
  for(const k of [-1,1])pa(x+k*(r+.116)-.111,x+k*(r+.116)+.111,.08,3.75,.15,claro)
  pa(x-r-.24,x+r+.24,3.58,3.78,.15,claro)
  if(t===f){
   pa(x-r,x+r,h,3.31,.151,0xc39343)
  }
  arco(x,h,r+.044,.086,.161,claro)
  reja(x,w,.15,h,.166,0x10151a)
  if(t!==f)for(let i=1;i<9;i++){
   const u=x-r+i*w/9
   tr(u,h,u,h+Math.sqrt(r*r-(u-x)**2),.027,.177,hierro)
  }
 }
 // Discos de los óculos y del medidor, triangulados en el paño.
 const disco=(x,y,r,d,k)=>{
  const borde=j=>f.p(x+r*Math.cos(pi*j/5),y+r*Math.sin(pi*j/5),d)
  for(let j=1;j<9;j++)g.tri(borde(0),borde(j),borde(j+1),k)
 }
 const azul=0x2474b6
 for(const u of [.69,2.72])linea(g,f.p(u,.1,.93),f.p(u,.96,.93),.056,azul)
 for(const h of [.51,.96])linea(g,f.p(.69,h,.93),f.p(2.72,h,.93),.067,azul)
 for(const u of [.68,1.67,2.66,3.66,4.61])disco(u,4.51,.159,.098,0x948c7e)
 disco(3.59,1.31,.157,.113,0x66635f)
 disco(3.59,1.31,.107,.12,0xc5c9c6)
 f.pa(3.52,3.66,1.31,1.35,.124,0x393738)
 f.tr(3.59,.75,3.59,1.23,.03,.092,0xb6aaa1)
 const arcos=[5.28,8.95,12.64]
 const perfil=(u,i,alza=0)=>l.p(u,2.68+1.03*Math.sin(pi*i/8)+alza,.1+i*4.35/8)
 for(const [j,u] of arcos.entries()){
  l.pa(u-.79,u+.79,.13,2.94,.117,claro)
  l.pa(u-.61,u+.61,.21,2.79,.124,0x413933)
  l.reja(u,1.28,.14,2.74,.135)
  l.suelo(u+.84,u+2.18,.14,.57,.53,0x584e44)
  l.pa(u+.84,u+2.18,.56,.93,.19,0x5c5040)
  for(const v of [u+1,u+2.02])linea(g,l.p(v,.11,.43),l.p(v,.53,.43),.052,hierro)
  const A=l.p(u,.085,4.45)
  linea(g,A,l.p(u,2.68,4.45),.077,0x313337)
  for(let i=0;i<8;i++){
   linea(g,perfil(u,i),perfil(u,i+1),.052,0x45494a)
   // Intradós por tramos entre costillas. Los laterales quedan abiertos.
   if(j){
    const v=arcos[j-1],k=[0x898378,0x948e83,0xa19b91,0xb0aca2][Math.min(i,7-i)]
    g.quad(perfil(v,i,.029),perfil(v,i+1,.029),perfil(u,i+1,.029),perfil(u,i,.029),k)
   }
  }
 }
 for(const d of [.1,2.275,4.45]){
  const h=d===2.275?3.71:2.68
  linea(g,l.p(5.28,h,d),l.p(12.64,h,d),.062,hierro)
 }
 // P04a, giro hacia el suelo. Tapa sobre la losa a pie del zócalo.
 const X=109.33,Z=-40.57
 f.suelo(3.66,4.94,.17,1.18,.118,0xb9af9e)
 for(const a of [3.64,4.93])f.suelo(a,a+.026,.17,1.18,.123,0x766e65)
 for(let j=0;j<13;j++){
  const punto=i=>[X+.34*Math.cos(2*pi*i/13),.135,Z+.34*Math.sin(2*pi*i/13)]
  g.tri([X,.135,Z],punto(j),punto(j+1),j%2===1?0x3b3b40:0x343439)
 }
 for(let i=1;i<=6;i++){
  const z=-.3+i*.083,r=Math.sqrt(.08-z*z)
  g.quad([X-r,.141,Z+z],[X+r,.141,Z+z],[X+r,.141,Z+z+.015],[X-r,.141,Z+z+.015],0x53524f)
 }
 for(const [u,v,a,b] of [[110.24,-41.23,110.66,-41.54],[110.66,-41.54,111.41,-41.47],[111.41,-41.47,111.93,-41.84],[110.66,-41.54,110.5,-42.04]]){
  g.quad([u,.074,v],[u+.042,.074,v+.033],[a+.046,.074,b+.031],[a,.074,b],0x333638)
 }
}
export function dibujar(g,movil){
 lindero(g)
 tendido(g)
 taller(g)
 bloques(g)
 casaBlanca(g)
 esquina(g)
 rosa(g)
 ochre(g)
}
