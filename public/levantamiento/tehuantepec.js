// Hofer y Tehuantepec. Ritmo de vanos, colores y profundidad estimados.
export function tehuantepec({id,indice:i,ancho:w,alto:h,ligero:L,rect:r,caja:c,quad:q,tri:t}){
 if(id==='ola_c-C73-osm-1-1'&&i===3){
  r(0,0,w,h,0,0xf9f6ec)
  for(let j=0;j<6;j++)r(j*w/6,.55,(j+1)*w/6,1.3+.56*(j%3),.038,0x154d9a)
  return true
 }
 if(!id.startsWith('REV-C73-'))return false
 const k=+id.slice(-2),B=0xfcf7e9,M=0x2d3033,P=0xe2ab99,G=0x43525a,T=0xb7613d
 if(i!==[0,5,-1,1,7,5,3,1,-1,3][k])return false
 const pared=(a,b,color)=>r(a,0,b,h,0,color)
 function vano(x,y,a,b,marco=B,metal=M,fondo=G){
  const l=x-a,u=x+a
  r(l-.16,Math.max(0,y-.16),u+.16,b+.16,.04,marco)
  r(l,y,u,b,.059,fondo)
  if(!metal)return
  c(l-.16,y-.13,u+.16,y,0,.24,marco)
  const n=L?4:8
  for(let j=0;j<=n;j++){
   const s=l+2*a*j/n
   r(s-.027,y,s+.027,b,.19,metal)
  }
  for(const d of [y+.22,b-.2])r(l,d,u,d+.055,.20,metal)
 }
 if(k===1){
  pared(0,w,0xe2e1da)
  c(0,h-.49,w,h-.24,0,.29,B)
  for(let j=0;j<7;j++){
   const x=(j+.5)*w/7
   r(x-1.97,0,x-1.68,h-.42,.082,B)
   if(j!==3)vano(x,.94,.87,3.42,B,B)
   else{
    for(const [d,a,u]of [[.04,1.36,B],[.07,1.13,0x684532]]){
     r(x-a,0,x+a,3,d,u)
     for(let m=0;m<10;m++){
      const p=z=>[x+a*Math.cos(z*.314159),3+a*Math.sin(z*.314159),d]
      t([x,3,d],p(m),p(m+1),u)
     }
    }
   }
  }
 }else if(k===3){
  const a=w-7.8,b=w-2.4
  pared(0,a,P);pared(b,w,P)
  vano(4.9,1.35,1.81,2.56,P)
  r(a,0,b,3.08,-3,0x835e52)
  q([a,0,0],[a,0,-3],[a,3.08,-3],[a,3.08,0],P)
  q([b,0,-3],[b,0,0],[b,3.08,0],[b,3.08,-3],P)
  c(a,3.08,b,3.2,-3,.37,0x9ea39d)
  r(a,3.2,b,h,0,P)
  if(!L)for(let x=a;x<b;x+=.22)r(x,3.06,x+.039,3.23,.38,B)
 }else if(k===4||k===9){
  pared(0,w,k===4?0xd9c5a6:B)
  c(0,h-.58,w,h-.37,0,.38,T)
  vano(w*.5,1,.91,2.9,B,k===4?0:M)
  if(k===4)vano(1.9,0,.69,2.97,B,0,0x684532)
 }else if(k===5){
  pared(0,7.3,0x88a1ac);pared(7.3,w,0xc0ce8a)
  vano(3.4,0,1,3.01,B,0)
  for(const x of [1.7,5.1]){
   c(x-.13,2.06,x+.13,2.47,0,.22,M)
   r(x-.09,2.14,x+.09,2.39,.23,0xffdf98)
  }
  vano(11,0,.84,2.97,B,0,0xc68a32)
  vano(14.9,1,.97,2.97)
  if(!L)for(let j=0;j<6;j++){
   const z=-4.4-1.66*j
   q([14.1,h-.16,z],[16.9,h-.16,z],[16.9,h-.04,z-1.54],[14.1,h-.04,z-1.54],0x2c4967)
  }
 }else if(k===6){
  const x=w/2,l=x-1.1,u=x+1.1
  pared(0,l,B);pared(u,w,B)
  r(l,3.26,u,h,0,B)
  r(l,0,u,3.05,-.6,G)
  q([l,0,0],[l,0,-.6],[l,3.1,-.6],[l,3.1,0],B)
  q([u,0,-.6],[u,0,0],[u,3.1,0],[u,3.1,-.6],B)
  for(const s of [1.63,w-1.63])for(const y of [.82,4.1])vano(s,y,.9,y+1.91)
  r(l,3.26,u,6.1,.04,G)
  c(l,3.05,u,3.26,-.6,.52,B)
  for(let s=l;s<u;s+=.19)r(s,3.26,s+.067,4.15,.5,B)
  for(let y=3.4;y<4.15;y+=.18)r(l,y,u,y+.052,.51,B)
  c(l,6.06,u,6.25,0,.52,M)
 }else{
  pared(0,w,0xb4ab9e)
  for(const x of [2.1,w-2.1])vano(x,.89,.89,3.07,0xcfc4ad,0x754a36)
 }
 return true
}
