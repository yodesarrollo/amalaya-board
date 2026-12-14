// Luminaria observada en R-001/P13 y P14. Cruce estimado de dos rumbos
// sobre el suelo de la explanada de C22. No se prolonga el cable visible
// sin ancla en el extremo opuesto. Medidas de dibujo, sin escala de campo.
export const apoyoP14=Object.freeze({x:174.436,z:12.411})
export function posteP14(tri,ligero=false) {
  const {x,z}=apoyoP14, y=ligero ? 0 : -.025
  const punto=(u,h,v)=>[x+.99837*u+.05706*v,y+h,z-.05706*u+.99837*v]
  const bloque=(r,h)=>[punto(-r,h,-r),punto(r,h,-r),punto(r,h,r),punto(-r,h,r)]
  const lados=ligero?6:10
  const aro=(r,h)=>Array.from({length:lados},(_,i)=>{
    const a=i*2*Math.PI/lados
    return punto(Math.cos(a)*r,h,Math.sin(a)*r)
  })
  function tramo(a,b,color){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      tri(a[i],b[i],b[j],color)
      tri(a[i],b[j],a[j],color)
    }
  }
  function tapa(a,color){
    for(let j=2;j<a.length;j++)tri(a[0],a[j],a[j-1],color)
  }
  const coronacion=bloque(.163,.156),placa=bloque(.117,.177)
  tramo(bloque(.19,0),coronacion,0x898780)
  tapa(coronacion,0xb1aea5)
  tramo(bloque(.117,.156),placa,0x47545a)
  tapa(placa,0x596970)
  let previo=aro(.059,.177)
  for(const [h,r,color] of [[.26,.059,0x55636a],[.79,.055,0x778995],[.86,.055,0xbec4bf],
    [1.22,.054,0x617580],[1.31,.054,0xb3b9ba],[3.21,.049,0x788793],[3.27,.052,0x53616a],[5.72,.046,0x647584],[5.81,.058,0x53626c]]){
    const siguiente=aro(r,h)
    tramo(previo,siguiente,color)
    previo=siguiente
  }
  tapa(previo,0x51616a)
  // Horquilla arqueada y plato circular visibles en las dos panorámicas.
  for(const lado of [-1,1]){
    const seccion=(u,h,r)=>bloque(r,h).map(([a,b,c])=>[a+lado*u,b,c])
    const codo=seccion(.148,5.94,.017)
    tramo(seccion(.026,5.78,.021),codo,0x495962)
    tramo(codo,seccion(.199,6.122,.016),0x42515a)
  }
  const lente=aro(.212,6.095), alero=aro(.294,6.145), corona=aro(.177,6.219)
  tapa([...lente].reverse(),0xadbec4)
  tramo(lente,alero,0x43515b)
  tramo(alero,corona,0x354854)
  tapa(corona,0x445866)
}
