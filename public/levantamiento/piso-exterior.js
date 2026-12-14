// Paños de presentación para las vistas fijas exteriores. La traza procede
// de OSM. Ni el ancho ni la presencia de banqueta están verificados en campo.
import {asfalto,senderos,aceras} from './piso-exterior-datos.js'

export function emitirPisoExterior(tri,[x,z]){
  const cara=(a,b,c,color)=>tri(a,b,c,color,'vialidad')
  // El sector se reutiliza al moverse. Dejar margen para el siguiente cambio.
  function dibujar(paño,y,color){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,a=0,b=0
    for(let i=0;i<paño.length;i+=2){
      a+=paño[i]/10;b+=paño[i+1]/10
      x0=Math.min(x0,a);x1=Math.max(x1,a)
      z0=Math.min(z0,b);z1=Math.max(z1,b)
    }
    if(x0>x+150||x1<x-150||z0>z+150||z1<z-150)return
    const pts=[]
    a=0;b=0
    for(let i=0;i<paño.length;i+=2){
      a+=paño[i];b+=paño[i+1]
      pts.push([a/10,y,b/10])
    }
    for(let i=2;i<pts.length;i++)cara(pts[0],pts[i-1],pts[i],color)
    if(y===.1){
      let p=pts.at(-1),u=[p[0],0,p[2]]
      for(const c of pts){
        const v=[c[0],0,c[2]]
        cara(p,c,u,0x9c937f)
        cara(u,c,v,0x9c937f)
        p=c;u=v
      }
    }
  }
  for(const p of asfalto)dibujar(p,.05,0x636665)
  for(const p of senderos)dibujar(p,.05,0xa9a18b)
  for(const p of aceras)dibujar(p,.1,0xc7bfaa)
}
