// C68. Arcos de Pedro Moreno, rejas de Allende, portada de Paliza y
// entrada al sur. Vanos, colores, retranqueos y repeticiones estimados.
export function paliza({id,indice:i,ancho:w,alto:h,tono,rect,quad,tri,caja,ligero}){
 if(!/^REV-C68-0[1-8]$/.test(id))return false
 const k=+id.slice(-2),cal=0xf3ecd9,cantera=0xb19b82,hierro=0x272729
 const oeste=k===1&&i===9||k===2&&i===3||k===5&&i===7
 const norte=k===3&&i===6||k===1&&i===8
 const sur=k===8&&!i||k===5&&(i===0||i===4)||k===6&&!i||k===7&&i===2
 const este=k===4&&i===4||k===3&&i===5||k===7&&i===3
 const patio=k===4&&i>=6&&i<=8||k===2&&i===5||k===3&&i===4||k===4&&i===10
 rect(0,0,w,h,0,este?0xe4cca7:oeste||norte||sur?0xf2eddf:tono)
 if(patio)for(let x=2;x<w-1;x+=3.55)rect(x-.54,.99,x+.54,2.85,.025,0x52605c)
 if(!este&&!oeste&&!norte&&!sur)return true
 const relieve=(x,y,X,Y,d,c)=>ligero?rect(x,y,X,Y,d,c):caja(x,y,X,Y,0,d,c)
 rect(0,0,w,oeste?.59:.37,.019,oeste?0x967b65:0xc5b69e)
 relieve(0,h-.27,w,h-.095,.094,este?cal:0xd3cabc)
 function vano(l,r,b,t,marco,puerta=false){
  const c=(l+r)/2,R=(r-l)/2,d=este?.242:.14,metal=oeste?0x707171:hierro
  const relleno=puerta?0x392c23:0x555955
  rect(l,b,r,t,.048,relleno)
  for(const x of [l,r])relieve(x-.097,b,x+.097,t,.102,marco)
  if(este){
   const n=ligero?6:10
   const p=(j,v,z)=>[c-v*Math.cos(j*Math.PI/n),t+v*Math.sin(j*Math.PI/n),z]
   for(let j=0;j<n;j++){
    const a=p(j,R,.102),B=p(j+1,R,.102)
    tri([c,t,.048],p(j+1,R,.048),p(j,R,.048),relleno)
    if(!ligero)quad(p(j,R,.048),p(j+1,R,.048),B,a,marco)
    quad(a,B,p(j+1,R+.17,.102),p(j,R+.17,.102),marco)
   }
   rect(l,t-.062,r,t+.024,.12,metal)
  }else relieve(l-.16,t,r+.16,t+.19,.116,marco)
  if(puerta){
   rect(c-.037,b,c+.037,t,.061,0x6f5137)
   if(marco===0x99472b&&!ligero)for(let y=.18;y<t;y+=.168)
    for(const x of [l,r])rect(x-.093,y,x+.093,y+.014,.11,0xe1c6a0)
   return
  }
  relieve(l-.17,b-.108,r+.17,b,d+.018,marco)
  const m=Math.ceil((r-l)/(ligero?.284:.154))
  for(let j=0;j<=m;j++){
   const x=l+j*(r-l)/m
   rect(x-.022,b,x+.022,t,d,metal)
  }
  for(const y of [b+.15,t-.21]){
   rect(l,y,r,y+.045,d+.012,metal)
   if(!ligero)for(const x of [l,r])quad([x,y,.095],[x,y,d],[x,y+.045,d],[x,y+.045,.095],metal)
  }
 }
 if(este){
  const n=4,L=w/n
  for(let j=0;j<=n;j++){
   const x=j*L
   relieve(Math.max(0,x-.134),.05,Math.min(w,x+.134),h-.27,.135,cal)
   if(j===n)break
   const c=x+L/2,puerta=k===4&&j===2,r=puerta?.89:.69
   vano(c-r,c+r,puerta?.05:.73,h-1.95,cal,puerta)
  }
 }else if(oeste){
  const n=Math.round(w/5.5),paso=w/n
  for(let j=0;j<n;j++)vano(j*paso+.63,(j+1)*paso-.63,1.22,2.83,0xd1c8b4)
 }else if(norte){
  if(k===3){
   vano(20.15,22.88,.05,4.02,0x99472b,true)
   for(const x of [3,7,11,16.65,24.8,30.45,36.8])vano(x-.77,x+.77,.29,3.51,0xe2d6be)
  }else vano(3.22,4.94,.36,3.55,0xe2d6be)
 }else if(k===8){
  vano(1.02,2.37,.84,3.05,cantera)
  vano(4.86,6.86,.05,3.36,cantera,true)
 }else for(let x=2;x<w-1;x+=3.68)vano(x-.66,x+.66,.82,3.12,cantera)
 return true
}
