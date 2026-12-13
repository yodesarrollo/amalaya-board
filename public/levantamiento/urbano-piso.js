// Ambientación de proyecto. Coordenadas y rasantes del modelo, no de obra.
import {CRUCES, ALTOS, TRAMOS, TAPAS, SENDERO} from './urbano-cruces.js'

// Marco ortogonal local. X de A a B, Z a la izquierda mirando de A a B.
// Un quad orientado +X/+Z en este marco mira hacia arriba en el visor.
function marco(ax,az,bx,bz){
  const l=Math.hypot(bx-ax,bz-az), c=(bx-ax)/l, s=(bz-az)/l
  return {l, p:(x,z,y)=>[ax+x*c+z*s,y,az+x*s-z*c]}
}

export function piso(tri,ligero=false){
  const calle=ligero ? .05 : .025, acera=ligero ? .10 : .09, pintura=calle+.004
  const quad=(a,b,c,d,rgb)=>{tri(a,b,c,rgb);tri(a,c,d,rgb)}
  const paño=(p,x,z,w,h,y,rgb)=>quad(p(x,z,y),p(x+w,z,y),p(x+w,z+h,y),p(x,z+h,y),rgb)
  // Los matices siguen cada aplicación de pintura, no cada triángulo.
  const blanco=[0xe0dcd0,0xdad6ca,0xd2cfc2,0xe3dfd2,0xd9d6cb]
  function rampa(p){
    // Extensión corta sobre el borde vial. El descanso cubre el desnivel y
    // la boca baja hasta la rasante. Las alas cierran las caras laterales.
    const alto=acera+.003, bajo=calle+.002
    paño(p,-.52,-.98,.65,1.96,alto,0xc1bbaa)
    quad(p(.13,-.72,alto),p(.82,-.72,bajo),p(.82,.72,bajo),p(.13,.72,alto),0xbeb9ac)
    for(const lado of [-1,1]){
      const a=p(.13,lado*.72,alto),b=p(.82,lado*.72,bajo),c=p(.13,lado*.98,alto)
      tri(a,b,c,0xb0ac9f)
      tri(c,b,p(.13,lado*.98,bajo),0x99958a)
      quad(p(-.52,lado*.98,alto),c,p(.13,lado*.98,bajo),p(-.52,lado*.98,bajo),0x99958a)
    }
    // Banda de piezas ocres, junta central y botones de relieve sugeridos.
    const modulos=ligero?2:4
    for(let i=0;i<modulos;i++){
      const dz=1.32/modulos
      paño(p,-.49,-.66+i*dz,.296,dz-.012,alto+.003,i%2?0xd09b48:0xc8923f)
    }
    if(!ligero)for(let i=0;i<12;i++)for(const x of [-.42,-.28]){
      const z=(i-5.5)*.11
      tri(p(x-.023,z-.023,alto+.006),p(x+.025,z,alto+.006),p(x-.023,z+.023,alto+.006),0xecd09a)
    }
  }
  CRUCES.forEach(([ax,az,bx,bz],k)=>{
    const {p,l}=marco(ax,az,bx,bz)
    // En las dos calzadas angostas se conserva el ancho libre del modelo.
    const amplio=l>5
    if(amplio){rampa(p);rampa(marco(bx,bz,ax,az).p)}
    const borde=amplio ? .92 : .19, n=Math.max(3,Math.round((l-2*borde)/.86)),paso=(l-2*borde)/n
    for(let i=0;i<n;i++){
      const x=borde+(i+.24)*paso, w=.52*paso, h=1.10-.006*((i*7+k)%5)
      const color=blanco[(3*i+k)%blanco.length]
      if(ligero)paño(p,x,-h,w,h*2,pintura,color)
      else{
        // Bordes irregulares y huellas de rodadura en el propio material.
        const u=.085+.012*(i%4)
        paño(p,x,-h,w,h-u,pintura,color)
        paño(p,x+.018,-u,w-.028,u*2,pintura,0xbcb9b1)
        paño(p,x,u,w,h-u,pintura,blanco[(3*i+k+1)%blanco.length])
      }
    }
    if(ALTOS.includes(k))paño(p,.42,-2.1,l-.84,.28,pintura,0xdad7cc)
  })

  for(const [ax,az,bx,bz,n,w] of TRAMOS){
    const {p,l}=marco(ax,az,bx,bz)
    const largo=l/Math.max(1,Math.round(l/6.4))
    for(let i=1;i<n;i++)for(let x=largo*.21;x<l;x+=largo){
      const z=(i/n-.5)*w-.054
      paño(p,x,z,largo*.45,.108,pintura,0xc6c4ba)
    }
  }

  function tapa(x,z,y){
    const n=ligero?8:14,h=y+.005
    const punto=(i,r)=>[x+r*Math.cos(i*2*Math.PI/n),h,z-r*Math.sin(i*2*Math.PI/n)]
    for(let i=0;i<n;i++){
      const a=punto(i,.31),b=punto(i+1,.31)
      tri([x,h,z],a,b,0x484a45)
      if(!ligero)quad(a,punto(i,.355),punto(i+1,.355),b,i<n/2?0x76746a:0x605e56)
    }
    const {p}=marco(x,z,x+.94,z-.33)
    for(let i=-2;i<=2;i++){
      const w=.42-Math.abs(i)*.052
      paño(p,-w/2,i*.085-.009,w,.018,h+.002,0x797872)
    }
  }
  for(const [x,z] of TAPAS)tapa(x,z,calle)

  // Andador de Juan Álvarez. Sin rayas de circulación vehicular.
  // Dos cenefas de piedra en tonos arena siguen el eje real de C08.
  const {p,l}=marco(...SENDERO)
  for(const lado of [-1,1]){
    const z=lado*1.81-.13
    paño(p,1,z,l-2,.26,acera+.003,0xa08e74)
    paño(p,1,z+.036,l-2,.188,acera+.005,0xb49f80)
    for(let i=0;i<27;i++){
      const x=1+i*(l-2)/27
      paño(p,x,z+.025,.03,.21,acera+.007,0x746952)
      if(!ligero&&i%3===1)paño(p,x+.035,z+.038,.49,.183,acera+.007,0xc6b492)
    }
  }
  for(let i=0;i<=27;i++)paño(p,1+i*(l-2)/27,-1.68,.025,3.36,acera+.003,0x968f81)
  for(const d of [14,33]){
    const [x,,z]=p(d,-.96,acera)
    tapa(x,z,acera)
  }
}
