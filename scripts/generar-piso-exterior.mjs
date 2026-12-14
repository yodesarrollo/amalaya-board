// Generar con --escribir después de generar-vista-ligera y generar-entorno-pac.
// Sólo representación gráfica. No añade colisiones ni cambia la red transitable.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {caras} from '../public/recorrido/calle-ligera.js'
import {cuerpos} from '../public/levantamiento/entorno-datos.js'

const base='public/levantamiento/'
const sitios=JSON.parse(await readFile('public/recorrido/sitios.json'))
const {camaras}=JSON.parse(await readFile('public/recorrido/camaras-pac.json'))
const local=([lng,lat])=>[(lng+110.9547151)*97200,(29.076115-lat)*110950]
const puntos=camaras.filter(c=>c.motivo==='fuera'&&c.pano&&c.id.startsWith('S')).map(c=>local([c.lng,c.lat]))
const campo=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
// Núcleo del modelo actual, Plutarco Elías Calles y frente al parque de Jesús García.
const ocupados=[campo(-340,-190,257,182),campo(147,-233,236,-201),campo(600,-163,660,-87)]
for(const [,,piso,,,xy] of cuerpos){
  if(piso>.1)continue
  const planta=[]
  for(let i=0;i<xy.length;i+=2)planta.push([xy[i]/100,xy[i+1]/100])
  ocupados.push(planta)
}
const bin=await readFile(base+'modelo-ligero-movil.bin')
const meta=JSON.parse(await readFile(base+'modelo-ligero.json'))
for(const {a,b,d} of caras(meta,bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))){
  if(Math.min(a[1],b[1],d[1])>.18||Math.max(a[1],b[1],d[1])<.01)continue
  if([a,b,d].every(([x,,z])=>x>=-340&&x<=257&&z>=-190&&z<=182))continue
  ocupados.push([a,b,d].map(([x,,z])=>[x,z]))
}

// Las franjas nuevas se recortan en el sistema propio de cada segmento.
// La proyección de una huella sobre la franja excluye todo su intervalo,
// incluso junto a retranqueos. Dejar holgura para la cuantización a 10 cm.
function cortar(puntos,distancia){
  if(!puntos.length)return []
  let a=puntos.at(-1),u=distancia(a)
  const salida=[]
  for(const b of puntos){
    const v=distancia(b)
    if(u*v<0)salida.push(a.map((p,i)=>p+(b[i]-p)*u/(u-v)))
    if(v>=0)salida.push(b)
    a=b;u=v
  }
  return salida
}
function libre(eje,min,max,reservas){
  const {x,z,u,v,l}=eje
  let libres=[[0,l]]
  for(const planta of reservas){
    const perfil=planta.map(([a,b])=>[(a-x)*u+(b-z)*v,(b-z)*u-(a-x)*v])
    if(perfil.every(([s])=>s<-.09)||perfil.every(([s])=>s>l+.09))continue
    const cruce=cortar(cortar(perfil,([,t])=>t-min+.09),([,t])=>max-t+.09)
    if(!cruce.length)continue
    const ss=cruce.map(p=>p[0]),a=Math.min(...ss)-.09,b=Math.max(...ss)+.09
    libres=libres.flatMap(([p,q])=>[[p,Math.min(q,a)],[Math.max(p,b),q]]).filter(([p,q])=>q-p>1)
    if(!libres.length)break
  }
  return libres.map(([p,q])=>campo(p,min,q,max).map(([s,t])=>[x+s*u-t*v,z+s*v+t*u]))
}

// Semianchos gráficos según la clasificación OSM. Las vías peatonales
// reciben un acabado de piso propio y no se rodean de nuevas banquetas.
const ejes=[]
for(const {trazo,tipo,osm} of sitios.vias){
  const r=({primary:4.35,tertiary:3.5,residential:3.02,service:1.94,footway:.92,path:.78,pedestrian:1.52})[tipo]
  if(!r)continue
  const pts=trazo.map(local)
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[X,Z]=pts[i],l=Math.hypot(X-x,Z-z)
    if(l<.1||osm===25677819||(osm===1293795350&&i===1))continue
    if(!puntos.some(([a,b])=>Math.hypot(a-(x+X)/2,b-(z+Z)/2)<l*.5+60))continue
    ejes.push({x,z,u:(X-x)/l,v:(Z-z)/l,l,r,tipo,pie:r<1.9})
  }
}

// Preferencia a la calzada en los cruces. Sustraer lo ya dibujado, sin
// interrumpir una calle principal por una lateral ni superponer sus caras.
ejes.sort((a,b)=>b.r-a.r||b.l-a.l)
const asfalto=[],senderos=[],aceras=[]
for(const e of ejes){
  const franjas=e.pie?senderos:asfalto
  let partes=libre(e,-e.r,e.r,ocupados)
  // Si la sección estimada corta una fachada, recuperar sólo el centro
  // del trazo donde el espacio disponible aún admite una franja menor.
  if(!e.pie){
    const menos=e.tipo==='service'?1.4:1.95
    const parcial=libre(e,-menos,menos,ocupados)
    for(const p of parcial)partes.push(...partes.reduce((a,q)=>a.flatMap(k=>restar(k,q)),[p]))
  }
  const existentes=e.pie?[...asfalto,...senderos]:asfalto
  for(const q of existentes){
    partes=partes.flatMap(p=>restar(p,q))
    if(!partes.length)break
  }
  franjas.push(...partes)
}
function area(p){
  return Math.abs(p.reduce((a,[x,z],i)=>a+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0))*.5
}
function restar(p,q){
  const resultado=[]
  let dentro=p
  for(let i=0;i<q.length;i++){
    const [x,z]=q[i],[X,Z]=q[(i+1)%q.length]
    const lado=([a,b])=>(b-z)*(X-x)-(a-x)*(Z-z)
    if(dentro.every(t=>lado(t)<=1e-6))return [p]
    const fuera=cortar(dentro,t=>-lado(t))
    if(area(fuera)>.02)resultado.push(fuera)
    dentro=cortar(dentro,lado)
    if(area(dentro)<1e-6)return [p]
  }
  return resultado
}

for(const e of ejes){
  if(e.tipo==='service'||e.pie)continue
  for(const lado of [-1,1]){
    const r=e.r,a=lado===1?r:-r-1.34
    const tramos=libre(e,a,a+1.34,[...ocupados,...aceras])
    for(const p of tramos){
      // Interrumpir la guarnición ante una intersección.
      const [A,B]=p,l=Math.hypot(A[0]-B[0],A[1]-B[1])
      const cruces=asfalto.filter(pol=>!pol.every(([x,z])=>((z-e.z)*e.u-(x-e.x)*e.v)*lado<=r+.001)).concat(senderos)
      aceras.push(...libre({...e,x:A[0],z:A[1],l},0,1.34,cruces))
    }
  }
}
// Cuantizar a 10 cm. Tras el redondeo, eliminar aristas redundantes y
// asegurar que se puede triangular en abanico sin caras degeneradas.
function simplificar(pol){
  const q=pol.map(p=>p.map(Math.round))
  for(let i=q.length-1;i>=0&&q.length>2;){
    const [x,z]=q[i],[a,b]=q[(i+1)%q.length],[c,d]=q[(i+2)%q.length]
    if((a-x)*(d-z)<=(b-z)*(c-x)){
      q.splice((i+1)%q.length,1)
      i=q.length-1
    }else i--
  }
  return q
}

// Si la cuantización estrecha un encuentro, desplazar sólo su borde
// invadido un paso de la rejilla, sin reducir el ancho del resto de la vía.
function separar(p,q){
  if(!p.length)return []
  let dentro=p,corte
  for(let i=0;i<q.length;i++){
    const [x,z]=q[i],[X,Z]=q[(i+1)%q.length]
    const l=Math.hypot(X-x,Z-z)
    const lado=([a,b])=>((b-z)*(X-x)-(a-x)*(Z-z))/l
    dentro=cortar(dentro,lado)
    if(area(dentro)<1e-6)return p
    const fuera=cortar(p,t=>-lado(t)-.72)
    const a=area(fuera)
    if(!corte||a>corte.a)corte={a,fuera}
  }
  return simplificar(corte.fuera)
}
function ajustar(lista,reservas){
  const limpio=[]
  for(const pol of lista){
    let p=simplificar(pol.map(t=>t.map(a=>a*10)))
    if(p.length<3)continue
    const X=p.map(t=>t[0]),Z=p.map(t=>t[1])
    const x=Math.min(...X)-2,z=Math.min(...Z)-2,u=Math.max(...X)+2,v=Math.max(...Z)+2
    const cercanas=reservas.filter(q=>!q.every(([a])=>a<x)&&!q.every(([a])=>a>u)&&
      !q.every(([,b])=>b<z)&&!q.every(([,b])=>b>v))
    // La corrección de una esquina puede rozar un borde anterior.
    // Reexaminar los vecinos hasta estabilizar la pieza en la rejilla.
    for(let k=0;k<8&&p.length>=3;k++){
      const antes=p
      for(const q of cercanas){
        p=separar(p,q)
        if(p.length<3)break
      }
      if(p===antes)break
    }
    if(p.length<3||area(p)<7)continue
    reservas.push(p)
    limpio.push(p.flatMap(([x,z],i)=>i?[x-p[i-1][0],z-p[i-1][1]]:[x,z]))
  }
  return limpio
}
const reservas=[]
const camino=Object.entries({asfalto,senderos,aceras}).map(([k,v])=>[k,ajustar(v,reservas)])
const ruta=base+'piso-exterior-datos.js'
const texto='// OSM · public/recorrido/sitios.json. Acabados estimados. Primer punto y desplazamientos en dm. scripts/generar-piso-exterior.mjs.\n'+
  camino.map(([k,v])=>'export const '+k+'=[\n'+v.map(a=>JSON.stringify(a)).join(',\n')+'\n]\n').join('')
// Verificar el dato realmente distribuido. La intersección convexa de
// cada paño con las huellas, malla previa y áreas reservadas debe ser vacía.
const trazos=camino.flatMap(([,v])=>v.map(fila=>{
  const pol=[]
  let a=0,b=0
  for(let i=0;i<fila.length;i+=2){
    a+=fila[i];b+=fila[i+1]
    pol.push([a/10,b/10])
  }
  return pol
}))
for(const [i,pol] of trazos.entries()){
  assert(area(pol)>.01)
  const X=pol.map(p=>p[0]),Z=pol.map(p=>p[1])
  const x=Math.min(...X),z=Math.min(...Z),u=Math.max(...X),v=Math.max(...Z)
  let vecinas=ocupados.filter(p=>!p.every(([a])=>a<x)&&!p.every(([a])=>a>u)&&
    !p.every(([,b])=>b<z)&&!p.every(([,b])=>b>v))
  pol.forEach(([a,b],i)=>{
    const [c,d]=pol[(i+1)%pol.length]
    vecinas=vecinas.map(q=>cortar(q,([r,s])=>(c-a)*(s-b)-(d-b)*(r-a))).filter(q=>q.length)
  })
  assert.equal(vecinas.length,0,'Cruce en '+JSON.stringify(pol))
  for(const otro of trazos.slice(0,i)){
    if(otro.every(([a])=>a<=x)||otro.every(([a])=>a>=u)||
        otro.every(([,b])=>b<=z)||otro.every(([,b])=>b>=v))continue
    let cruce=otro
    for(const [j,[a,b]] of pol.entries()){
      const [c,d]=pol[(j+1)%pol.length]
      cruce=cortar(cruce,([r,s])=>(c-a)*(s-b)-(d-b)*(r-a))
    }
    assert(area(cruce)<1e-6,'Superposición tras cuantizar '+JSON.stringify(pol))
  }
}
const peso=gzipSync(texto).length
assert(peso<9000,'Revisar peso de franjas exteriores')
if(process.argv.includes('--escribir'))await writeFile(ruta,texto)
else assert.equal(texto,await readFile(ruta,'utf8'),'Regenerar franjas de contexto')
console.log('Piso exterior ·',camino.map(([k,v])=>k+' '+v.length).join(' · '),peso,'bytes gzip')
