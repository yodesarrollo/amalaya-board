// Ajustes de presentación, en cm locales. Los retiros son hipótesis para
// despejar los ejes de recorrido, no nuevas mediciones catastrales.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const {vias}=JSON.parse(readFileSync(new URL('../public/recorrido/sitios.json',import.meta.url),'utf8'))
function eje(osm,tipo='service'){
 const via=vias.find(v=>v.osm===osm)
 assert.equal(via?.tipo,tipo,'Revisar trazo OSM '+osm)
 return via.trazo.map(([x,z])=>[(x+110.9547151)*9720000,(29.076115-z)*11095000])
}

// Línea de apoyo exterior al trazo completo. Una esquina puede conservar
// las dos alas de una L, sin generar islas a mitad del acceso.
function apoyo(pts,[dx,dz],retiro=201){
 const l=Math.hypot(dx,dz),u=dx/l,v=dz/l
 const d=Math.max(...pts.map(([x,z])=>x*u+z*v))+retiro
 return {u,v,d,dist:([x,z])=>x*u+z*v-d}
}
function borde(pts,i=0,lado=1,retiro=201){
 const [x,z]=pts[i],[X,Z]=pts[i+1]
 return apoyo(pts,[lado*(Z-z),lado*(x-X)],retiro)
}
function cabecera(pts){
 const [[x,z],[X,Z]]=pts
 return apoyo(pts,[x-X,z-Z])
}

const patio=eje(773807949),entrada=eje(953707895)
const oeste=borde(patio,4),sur=borde(patio,2),norte=borde(patio,7)
const este=borde([...patio,...entrada])
const pasaje=eje(953626555),acceso=eje(953269111)
const andador=borde(eje(499754582,'footway'),0,1,175)
// C69. Reserva de Paliza al sur de su eje y del lindero oriental de
// INEGI en Allende. Se conservan las otras aristas y las claves originales.
const paliza=borde(eje(258733178,'tertiary').slice(0,2),0,-1,528)
const allende=borde([[-30733.668,19904.43],[-30607.308,21135.975]],0,-1,78)
const cortes=new Map([
 ['ola_c-C69-osm-2-1',[allende]],['ola_c-C69-osm-3-1',[paliza]],
 ['ola_c-C53-ed-07',[oeste,sur]],['ola_c-C53-ed-08',[oeste,norte]],
 ['ola_c-C53-ed-15',[este,sur]],['ola_c-C53-ed-16',[este]],
 ['ola_c-C55-ed-09',[borde(pasaje,0,-1),cabecera(pasaje)]],
 ['ola_c-C55-ed-12',[borde(pasaje,0,-1)]],
 ['ola_c-C66-ed-04',[cabecera(acceso)]],
 ['ola_c-C66-ed-06',[borde(acceso,0,-1)]],
 ['ola_c-C66-ed-08',[borde(eje(953269110))]],
 ['OLA-A-C41-L01',[andador]],['OLA-A-C41-L02',[andador]]
])

export function ajustarPlanta(id,puntos){
 const limites=cortes.get(id)
 if(!limites)return puntos
 const fuera=p=>limites.every(l=>l.dist(p)<0)
 const ini=puntos.findIndex(p=>!fuera(p))
 assert(ini>=0,'El retiro eliminaría '+id)
 const resultado=[]
 let entrada,cruces=0
 for(let i=ini;i<ini+puntos.length;i++){
  const a=puntos[i%puntos.length],b=puntos[(i+1)%puntos.length]
  if(!fuera(a))resultado.push(a)
  if(fuera(a)===fuera(b))continue
  cruces++
  const [p,q]=fuera(a)?[b,a]:[a,b]
  // Avanzando desde el exterior hasta el interior del área a despejar,
  // la última intersección es la que deja atrás los dos semiplanos.
  let t=-1,lado
  for(const l of limites){
   if(l.dist(p)<0)continue
   const s=l.dist(p)/(l.dist(p)-l.dist(q))
   if(s>t){t=s;lado=l}
  }
  if(fuera(b))entrada=lado
  else if(entrada!==lado){
   const {u,v,d}=entrada,det=u*lado.v-v*lado.u
   resultado.push([(d*lado.v-v*lado.d)/det,(u*lado.d-d*lado.u)/det])
  }
  resultado.push(p.map((x,k)=>x+t*(q[k]-x)))
 }
 assert.equal(cruces,2,'Revisar continuidad de '+id)
 return resultado.map(p=>p.map(Math.round))
}
