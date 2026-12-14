// Pino Suárez, Oposura y Bavispe. S0293–S0297, S0266–S0267 y S0303, enero de 2026.
// Radios, cotas, relieves y distribución de los vanos son aproximaciones.
export function rosa({id,indice:i,ancho:w,alto:h,ligero,rect,caja,quad,tri},pts){
 const metal=0x27262b
 if(id==='REV-C74-04'&&(i===5||i===0)){
  const oeste=i===0,amarillo=0xf0cc78,cafe=0x88613d
  // El remate de la pilastra cubre la junta entre fachadas al sur.
  if(oeste){
   caja(w,0,w+.43,h,-1.4,.06,amarillo)
   for(let j=0;j<=7;j++){
    const x=j*w/7
    rect(Math.max(0,x-.26),0,Math.min(w,x+.26),h-.27,.053,amarillo)
   }
  }
  rect(0,0,w,h,0,0xf5f1e8)
  rect(0,0,w,.48,.035,0xc5b9ad)
  caja(0,h-.27,w,h-.12,0,.13,0xdfd9cf)
  for(let j=0;j<7;j++){
   const x=(j+.5)*w/7
   const puerta=j===(oeste?4:3)
   if(oeste){
    const a=x-.76,b=x+.76
    rect(a-.16,puerta?0:.64,b+.16,3,.024,cafe)
    rect(a-.20,2.98,b+.20,3.1,.08,cafe)
    if(!puerta){
     rect(a,.88,b,.93,.15,metal)
     rect(a,2.69,b,2.74,.15,metal)
     const m=ligero?4:7
     for(let k=0;k<=m;k++){
      const l=a+(b-a)*k/m-.024,r=l+.048
      if(ligero)rect(l,.81,r,2.85,.15,metal)
      else{
       quad([l,.81,.15],[r,.81,.15],[r,1.19,.31],[l,1.19,.31],metal)
       quad([l,1.19,.31],[r,1.19,.31],[r,1.70,.15],[l,1.70,.15],metal)
       rect(l,1.70,r,2.85,.15,metal)
      }
     }
    }
    const L=x-1.15,R=x+1.15
    quad([L,6.49,0],[L,6.17,.54],[R,6.17,.54],[R,6.49,0],0xbd5b36)
    rect(L,6.08,R,6.17,.54,0xa04727)
    if(!ligero)for(let k=0;k<9;k++){
     const q=L+.05+.26*k
     quad([q,6.50,0],[q,6.18,.54],[q+.09,6.18,.54],[q+.09,6.50,0],0xd7774d)
    }
   }
   rect(x-.76,puerta?.04:.78,x+.76,2.85,.045,puerta?0x484844:0x485256)
   rect(x-.73,3.54,x+.73,6.09,.04,0x465153)
   rect(x-.027,3.57,x+.027,6.09,.055,0xf7f3ec)
   caja(x-.99,3.35,x+.99,3.55,0,.54,0xddd3c7)
   for(const y of [3.65,4.42])rect(x-.95,y,x+.95,y+.052,.5,metal)
   const n=ligero?7:11
   for(let k=0;k<=n;k++){
    const u=x-.93+1.86*k/n
    rect(u-.022,3.55,u+.022,4.45,.49,metal)
   }
   for(const a of [x-.93,x+.93]){
    quad([a,4.42,0],[a,4.42,.49],[a,4.48,.49],[a,4.48,0],metal)
   }
  }
  return true
 }
 // El tramo curvo de la esquina ocupa los siete paños entre ambos frentes.
 if(id!=='REV-C74-01'||i>8)return false
 const salmon=0xe09686,base=0x67443a,piedra=0xf3c0a9
 rect(0,0,w,h,0,salmon)
 // Encuentro de las molduras sobre la bisectriz de cada giro.
 function giro(j){
  if(j===0||j>8)return 0
  const [a,b]=pts[j-1],[x,z]=pts[j],[A,B]=pts[j+1]
  return Math.tan((Math.atan2(z-b,x-a)-Math.atan2(B-z,A-x))/2)
 }
 const l=giro(i),u=giro(i+1)
 rect(-l*.028,0,w+u*.028,.79,.028,base)
 rect(-l*.051,h-.65,w+u*.051,h-.55,.051,base)
 rect(-l*.146,h-.55,w+u*.146,h-.29,.146,piedra)
 for(const y of [h-.55,h-.29])
  quad([0,y,0],[-l*.146,y,.146],[w+u*.146,y,.146],[w,y,0],piedra)
 if(i>0&&i<8){
  for(let j=0;j<8;j++){
   const y=.79+j*.52
   rect(.01,y+.016,w-.01,y+.51,.052,(i+j)%2?0xe3a08e:0xe7aa97)
  }
  return true
 }
 const oeste=i===0
 for(let j=0;j<8;j++){
  const y=.79+j*.52,ancho=j%2?.61:.99
  rect(oeste?w-ancho:0,y+.016,oeste?w:ancho,y+.51,.052,piedra)
 }
 function arco(x,puerta){
  const r=puerta?1.15:.78,y=puerta?3.15:3.21,b=puerta?.02:.97
  const a=x-r,z=x+r,R=r+.135,t=puerta?.136:.27
  const fondo=puerta?0x62473e:0x526568
  rect(a,b,z,y,.043,fondo)
  for(const X of [a-.135,z])rect(X,b,X+.135,y,.082,piedra)
  const n=ligero?6:10
  let p,q
  for(let k=0;k<=n;k++){
   const ang=Math.PI*(1-k/n)
   const u=Math.cos(ang),m=Math.sin(ang)
   const P=[x+r*u,y+r*m,.043],Q=[x+R*u,y+R*m,.082]
   if(k){
    tri([x,y,.043],P,p,fondo)
    quad(p,P,Q,q,piedra)
   }
   p=P;q=Q
  }
  if(!puerta)caja(a-.12,b-.17,z+.12,b,0,t+.055,piedra)
  const barras=ligero?4:8
  for(let k=0;k<=barras;k++){
   const f=2*k/barras-1,X=x+f*r
   rect(X-.024,b,X+.024,y+r*Math.sqrt(Math.max(0,1-f*f)),t,metal)
  }
  for(const Y of [b+.2,y-.12]){
   rect(a-.05,Y,z+.05,Y+.054,t+.012,metal)
   if(!ligero||Y>b+.21)for(const X of [a-.036,z+.036])
    quad([X,Y,0],[X,Y,t+.012],[X,Y+.054,t+.012],[X,Y+.054,0],metal)
  }
  if(puerta)rect(x-.049,b,x+.049,y,t+.009,metal)
 }
 if(i===0){
  for(let j=0;j<4;j++)arco(1.72+3.32*j,false)
  arco(15.25,true)
 }else for(let j=0;j<8;j++)arco(2.24+j*3.46,false)
 return true
}
