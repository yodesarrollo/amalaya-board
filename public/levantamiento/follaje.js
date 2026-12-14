// Frondas de doble cara. El lado AB es el borde de la copa y C la inserción
// en la rama. La paleta reservada viaja intacta por los emisores de triángulos
// (incluidos los lotes anteriores) sin añadir un atributo por cara a la ciudad.
const tintas=new Set()
const familias=[[91,116,66],[128,142,75],[104,125,64],[73,103,67]].map(base=>
  Array.from({length:16},(_,i)=>{
    const canal=c=>Math.round(c*(.68+i*.045))
    const k=canal(base[0])*65536+canal(base[1])*256+canal(base[2])
    tintas.add(k)
    return k
  }))
export const colorFollaje=(familia,brillo)=>familias[familia][Math.max(0,Math.min(15,Math.round((brillo-.68)/.045)))]
export const esFollaje=k=>tintas.has(k)

// Una rama en 128 × 128 para todas las especies. El dibujo es determinista,
// sin lienzos ni imágenes externas. El interior queda más oscuro que las puntas.
let atlas
export function atlasFollaje(){
  if(atlas)return atlas
  atlas=new Uint8Array(128*128*4)
  let s=358
  const azar=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296
  function hoja(x,y,a,r,w,luz){
    const u=Math.cos(a),v=Math.sin(a)
    const X=Math.abs(r*u)+Math.abs(w*v),Y=Math.abs(r*v)+Math.abs(w*u)
    for(let j=Math.max(0,Math.floor(y-Y));j<=Math.min(127,y+Y);j++){
      for(let i=Math.max(0,Math.floor(x-X));i<=Math.min(127,x+X);i++){
        const dx=i+.5-x,dy=j+.5-y
        const l=(u*dx+v*dy)/r,h=(v*dx-u*dy)/w
        if(l*l+h*h>.99)continue
        const k=4*(j*128+i),t=Math.min(255,Math.round(luz*(h>0?1.10:.86)))
        atlas[k]=atlas[k+1]=atlas[k+2]=t
        atlas[k+3]=255
      }
    }
  }
  function ramilla(x,y,X,Y,w){
    hoja((x+X)/2,(y+Y)/2,Math.atan2(Y-y,X-x),.52*Math.hypot(X-x,Y-y),w,53)
  }
  // Bifurcaciones, brotes secundarios y folíolos ovales de diferente porte.
  for(let i=0;i<9;i++){
    const x=17+i*11.75,y=9+azar()*16+(i-4)**2*1.53,fx=64+(x-64)*.39+azar()*4-2,fy=66+azar()*12
    ramilla(64,127,fx,fy,1.17)
    ramilla(fx,fy,x,y,.79)
    for(let j=0;j<11;j++){
      const t=.045+j*.084,u=x+(fx-x)*t,v=y+(fy-y)*t
      const a=-1.57+(j%2?1:-1)*(.55+azar()*.98)
      const X=u+Math.cos(a)*11,Y=v+Math.sin(a)*10
      ramilla(u,v,X,Y,.58)
      const sol=59+azar()*118+33*(1-t)
      for(let k=0;k<5;k++){
        const m=azar(),b=a+(k%2?1:-1)*(.18+azar())
        hoja(u+(X-u)*m+2.5*Math.cos(b),v+(Y-v)*m+2.5*Math.sin(b),b,
          2.1+azar()*3.35,.94+azar()*1.25,sol*(.72+azar()*.53))
      }
    }
  }
  return atlas
}

// Para la vista sin WebGL, prefiltrar la cobertura y la luz de cada hoja.
// Cero abre un hueco en profundidad. Los demás valores modulan la luz.
const niveles=[]
function nivel(n){
  if(niveles[n])return niveles[n]
  const rgba=atlasFollaje(),l=128>>n,b=1<<n
  const datos=new Uint8Array(l*l)
  for(let y=0;y<l;y++)for(let x=0;x<l;x++){
    let suma=0,ocupados=0
    for(let j=0;j<b;j++)for(let i=0;i<b;i++){
      const p=((y*b+j)*128+x*b+i)*4
      if(rgba[p+3]){suma+=rgba[p];ocupados++}
    }
    if(ocupados>.38*b*b)datos[y*l+x]=Math.round(suma/ocupados)
  }
  return niveles[n]={l,datos}
}

// Para la cámara de calle, interpolar u/z, v/z y 1/z antes de dividir.
// La textura se queda anclada incluso al recortar por el plano cercano.
function preparar(area,invertido,tri,perspectiva){
  const {l,datos}=nivel(area>4400?0:area>1100?1:area>270?2:area>66?3:area>16?4:5)
  const a=tri[0],b=tri[invertido?2:1],c=tri[invertido?1:2]
  if(!perspectiva){
    const f=l/area
    return invertido?(_,u,v)=>datos[((u*f)|0)*l+(((v+.5*u)*f)|0)]:
      (_,u,v)=>datos[((v*f)|0)*l+(((u+.5*v)*f)|0)]
  }
  if(a.length===3){
    // Sin recorte A=(0,0), B=(1,0), C=(.5,1).
    const B=l/(tri[1][2]*area),C=l/(tri[2][2]*area)
    return invertido?(_,u,v,z)=>datos[((u*C/z)|0)*l+(((v*B+.5*u*C)/z)|0)]:
      (_,u,v,z)=>datos[((v*C/z)|0)*l+(((u*B+.5*v*C)/z)|0)]
  }
  const fx=p=>p[3]*l/(p[2]*area),fy=p=>p[4]*l/(p[2]*area)
  const x=fx(a),y=fy(a),X=fx(b),Y=fy(b),s=fx(c),t=fy(c)
  return (u,v,w,z)=>datos[(((u*y+v*Y+w*t)/z)|0)*l+(((u*x+v*X+w*s)/z)|0)]
}
export const ramaCalle={preparar,perspectiva:true}
export const ramaPlanta={preparar,perspectiva:false}
