// node scripts/ubicaciones-urbanas.mjs [--escribir]
// Ambientación propuesta, en metros del modelo, sin inferir posiciones ni
// anchos de campo. No modifica banquetas, colisionadores o evidencia.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createWorld} from '../public/levantamiento/world.js'
import {createCollisionIndex} from '../public/levantamiento/walk-navigation.js'
import {camino3D} from '../public/recorrido/tramos-pac.js'
import {VISUAL_FIT} from '../public/levantamiento/ajuste-visual-data.js'
import {CRUCES,TAPAS,SENDERO} from '../public/levantamiento/urbano-cruces.js'
import {verde} from '../public/levantamiento/urbano-verde.js'
import {mueble,tendido} from '../public/levantamiento/urbano-muebles.js'
import {puntoEnAnillo} from '../src/territorio.js'

const path=file=>new URL('../public/'+file,import.meta.url)
const json=async file=>JSON.parse(await readFile(path(file),'utf8'))
const {rutas}=await json('recorrido/red.json')
const {sitios,borde,miradas}=await json('recorrido/sitios.json')
const pasos=await json('recorrido/pasos-pac.json')
const local=([lng,lat])=>[(lng+110.9547151)*97200,(29.076115-lat)*110950]
const punto=({lng,lat})=>local([lng,lat])
const adentro=([x,z])=>puntoEnAnillo([x/97200-110.9547151,29.076115-z/110950],borde)
const camaras=[...miradas,...sitios,...Object.values(pasos.alternativas)].map(local)
const red=[]
for(const ruta of rutas)for(let i=1;i<ruta.puntos.length;i++){
  const tramo=camino3D(ruta,i-1,i).map(punto)
  for(let j=1;j<tramo.length;j++)red.push([tramo[j-1],tramo[j],ruta.id])
}
const ajustado=sitios.map((p,i)=>local(pasos.alternativas['S'+String(i+1).padStart(4,'0')]||p))
const guias=[...red]
for(let i=0;i<ajustado.length;i++)if(pasos.siguiente[i]==='1')guias.push([ajustado[i],ajustado[i+1]])
const rebajes=CRUCES.flatMap(([x,z,u,v])=>[[x,z],[u,v]])
const distancia=([x,z],[u,v])=>Math.hypot(x-u,z-v)
function aTramo([x,z],[a,b],[c,d]){
  const dx=c-a,dz=d-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(a+dx*t-x,b+dz*t-z)
}
const cruz=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x)
function cubre(p,{a,b,c}){
  const t=cruz(a,b,c)
  if(Math.abs(t)<1e-9)return false
  return [cruz(a,b,p),cruz(b,c,p),cruz(c,a,p)].every(k=>k*t>=-1e-9)
}
// La huella del elemento y el espacio de paso se prueban en los triángulos
// que usa el ajuste de planta. Se descartan rampas y zonas sin firme.
const losas=[]
for(const e of VISUAL_FIT.surfaces){
  const t=e.triangles
  for(let i=0;i<t.length;i+=6){
    const a=t.slice(i,i+2),b=t.slice(i+2,i+4),c=t.slice(i+4,i+6)
    losas.push({a,b,c,e,min:{x:Math.min(a[0],b[0],c[0]),z:Math.min(a[1],b[1],c[1])},
      max:{x:Math.max(a[0],b[0],c[0]),z:Math.max(a[1],b[1],c[1])}})
  }
}
const suelos=createCollisionIndex(losas,3)
const piso=([x,z])=>{
  for(const t of suelos.query(x,z,x,z))if(cubre([x,z],t))return t.e
}
const fetchPrevio=globalThis.fetch
let mundo
try{
  globalThis.fetch=async url=>({ok:true,json:()=>json('levantamiento/'+url.split('?')[0])})
  mundo=await createWorld('',undefined,'pilot',{overview:true})
}finally{globalThis.fetch=fetchPrevio}
mundo.updateMatrixWorld(true)
const cajas=mundo.userData.navigationColliders
assert(cajas.length>0)
const indice=createCollisionIndex(cajas,3)
// Considerar vuelos y elementos sin colisionador peatonal. El índice
// secundario conserva las proyecciones de los triángulos visibles.
const detalles=[],entradas=[]
mundo.traverseVisible(o=>{
  if(!o.isMesh||o.userData.visualFit||!o.geometry.attributes.position)return
  const g=o.geometry,attr=g.attributes.position
  const leer=g.index?i=>g.index.getX(i):i=>i
  const matrix=o.matrixWorld.clone(),instancia=matrix.clone()
  const entrada=/puerta|portón|cortina|cancel|acceso|entrada|peldaño|umbral|rampa|escalón|garaje/.test(o.name.toLowerCase())
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
    if(o.isInstancedMesh){
      o.getMatrixAt(i,instancia)
      matrix.multiplyMatrices(o.matrixWorld,instancia)
    }
    const m=matrix.elements
    const puntos=Array.from({length:attr.count},(_,k)=>{
      const a=attr.getX(k),b=attr.getY(k),c=attr.getZ(k)
      return [m[0]*a+m[4]*b+m[8]*c+m[12],m[2]*a+m[6]*b+m[10]*c+m[14],m[1]*a+m[5]*b+m[9]*c+m[13]]
    })
    for(let j=0;j<(g.index?.count??attr.count);j+=3){
      const a=puntos[leer(j)],b=puntos[leer(j+1)],c=puntos[leer(j+2)]
      const h=Math.max(a[2],b[2],c[2]),y=Math.min(a[2],b[2],c[2])
      if(h<.135||y>8.5)continue
      const t={a,b,c,min:{x:Math.min(a[0],b[0],c[0]),z:Math.min(a[1],b[1],c[1]),y},
        max:{x:Math.max(a[0],b[0],c[0]),z:Math.max(a[1],b[1],c[1]),y:h}}
      detalles.push(t)
      if(entrada&&y<2.2)entradas.push(t)
    }
  }
})
const fachadas=createCollisionIndex(detalles,2)
const accesos=createCollisionIndex(entradas,2)
function hayCara(p,radio,y,h,filtro=fachadas){
  const [x,z]=p
  for(const t of filtro.query(x-radio,z-radio,x+radio,z+radio)){
    const {min,max}=t
    if(max.y<y||min.y>h||min.x>x+radio||max.x<x-radio||min.z>z+radio||max.z<z-radio)continue
    if(cubre(p,t)||aTramo(p,t.a,t.b)<radio||aTramo(p,t.b,t.c)<radio||aTramo(p,t.c,t.a)<radio)return true
  }
  return false
}
function libre([x,z],radio,fondo=.10,alto=6){
  for(const b of indice.query(x-radio,z-radio,x+radio,z+radio)){
    const {min,max}=b
    if(min.y>alto||max.y<fondo)continue
    if(Math.hypot(Math.max(0,min.x-x,x-max.x),Math.max(0,min.z-z,z-max.z))<radio)return false
  }
  return !hayCara([x,z],radio,fondo,alto)
}
const dec=(n,p=3)=>Number(n.toFixed(p))
const centros=[]
// Son propuestas junto al borde externo de una banqueta, nunca sobre el
// carril. +X es tangente, +Z mira a la calle o al eje del andador.
for(const s of VISUAL_FIT.surfaces){
  const paseo=s.id==='C08-peatonal'
  if(s.kind!=='sidewalk'&&!paseo)continue
  for(const {points} of s.polygons)for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],l=distancia(a,b)
    if(l<3.5)continue
    const n=Math.floor((l-2.6)/1.15)+1
    for(let j=0;j<n;j++){
      const t=(.5+(j-.5*(n-1))*1.15/l)
      const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
      if(!adentro(p))continue
      for(const signo of [1,-1]){
        const dx=signo*(b[0]-a[0])/l,dz=signo*(b[1]-a[1])/l
        const pos=(u,v)=>[p[0]+u*dx-v*dz,p[1]+u*dz+v*dx]
        if(paseo){
          if(l<10||piso(pos(0,2))!==s||piso(pos(0,-.1))===s)continue
        }else if(piso(pos(0,-.1))!==s||piso(pos(0,.3))?.kind!=='road')continue
        const distanciaRuta=Math.min(...red.map(([a,b])=>aTramo(p,a,b)))
        centros.push({p,s,paseo,pos,angle:dec(Math.atan2(dz,dx),5),tramo:a,esquina:Math.min(l*t,l*(1-t)),distanciaRuta})
      }
    }
  }
}
// Huellas máximas (tangente, normal) y distancia de separación entre
// unidades iguales para evitar hileras demasiado densas.
const medidas={
  arbol:[.90,.90,5.7],jardinera:[1.30,.68,5.2],farola:[.35,.35,26],
  poste:[.40,.40,18],banca:[1.50,.56,11],bolardo:[.20,.20,8],rejilla:[.65,.35,29]
}
const puestosJs=[],tendidos=[],puestos=[]
function situar(tipo,c,retirada=0){
  const {pos,paseo,s,angle}=c
  const [ancho,fondo]=medidas[tipo],radio=Math.hypot(ancho,fondo)/2
  const rejilla=tipo==='rejilla'
  if(paseo&&['poste','rejilla'].includes(tipo))return
  const off=paseo?retirada:rejilla ? .3 : -fondo/2-.03
  const p=pos(0,off).map(x=>dec(x))
  if(paseo&&aTramo(p,SENDERO.slice(0,2),SENDERO.slice(2))<1.98+fondo/2)return
  if(rejilla&&TAPAS.some(q=>distancia(p,q)<1.2))return
  if(rebajes.some(q=>distancia(p,q)<2.15+radio))return
  if(!adentro(p)||!libre(p,radio+.035))return
  if(!rejilla){
    for(let k=.4;k<=2.5;k+=.4)
      if(hayCara(pos(0,off-k),ancho/2+.31,.1,2.1,accesos))return
  }
  if(tipo==='arbol'){
    // Copa de hasta 1.90 m de radio, recortada hacia atrás a 1.15.
    for(let k=-1.15;k<2.01;k+=.20){
      const r=Math.sqrt(Math.max(0,1.91**2-k*k))
      for(let u=-r;u<=r+.01;u+=.2)if(!libre(pos(u,off+k),.155,1.95,7))return
    }
  }
  if(tipo==='poste'&&!libre(p,.94,7.1,8.4))return
  if(tipo==='farola'&&(!libre(pos(0,off+.76),.86,4.7,5.7)
      ||!libre(pos(0,off+.44),.44,2.6,3.7)))return
  if(!rejilla){
    if(camaras.some(q=>distancia(p,q)<radio+1.1))return
    if(guias.some(([a,b])=>aTramo(p,a,b)<radio+.60))return
  }
  const suelo=piso(p)
  if(rejilla?suelo?.kind!=='road':suelo!==s)return
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5])
    if(piso(pos(u*ancho,off+v*fondo))!==suelo)return
  // Dejar una banda lateral continua en el modelo. En el andador se
  // reserva el centro y en la banqueta, el lado de los edificios.
  if(!rejilla){
    const banda=tipo==='poste'||tipo==='farola' ? .65 : tipo==='bolardo' ? .84 : 1
    for(const u of [-.5,0,.5]){
      const v=off+(paseo?1:-1)*(fondo/2+banda)
      if(piso(pos(u*ancho,v))!==s||!libre(pos(u*ancho,v),.085,.2,2.1))return
    }
  }
  return {tipo,c,p,radio,angle,y:suelo.elevation}
}
function aceptar(d){
  if(!d)return
  const {tipo,p,c,angle,y}=d
  for(const otro of puestos){
    const tipos=[tipo,otro.tipo]
    const altas=tipos.every(t=>['arbol','farola','poste'].includes(t))
    const juntos=tipo==='bolardo'&&otro.tipo===tipo&&c.tramo===otro.c.tramo&&distancia(p,otro.p)<1.5
    const min=juntos?1.1:tipo===otro.tipo?medidas[tipo][2]
      :tipos.includes('rejilla')?2:altas?7.8
      :tipos.includes('arbol')?2.17:tipos.includes('banca')?2.25:3.2
    if(distancia(p,otro.p)<min)return
  }
  const seed=Math.abs(Math.round((p[0]*199+p[1]*173)*23))%65535
  puestos.push(d);puestosJs.push([tipo,p[0],y,p[1],angle,seed])
  return true
}
const prioridad=c=>Math.min(c.distanciaRuta,c.paseo?0:30)+Math.cos(c.p[0]*21+c.p[1]*17)*.8
centros.sort((a,b)=>prioridad(a)-prioridad(b))
for(const tipo of ['arbol','banca','jardinera','poste','farola','bolardo','rejilla']){
  for(const c of centros){
    // Priorizar pares cerca de esquinas en itinerarios con cruces.
    if(tipo==='bolardo'&&(c.esquina>3.6||c.paseo||
        !rebajes.some(q=>distancia(q,c.p)<=50)))continue
    if(tipo==='poste'&&c.paseo)continue
    if(tipo==='poste'&&Math.hypot(...c.p)>214)continue
    if(c.paseo){
      for(const off of tipo==='arbol'?[1.28,1.17,1.05]:[.72,1.25])if(aceptar(situar(tipo,c,off)))break
    }else aceptar(situar(tipo,c))
  }
}
for(let i=0;i<puestos.length;i++){
  const a=puestos[i]
  if(a.tipo!=='poste')continue
  let mejor=35,vecino
  for(let j=0;j<puestos.length;j++){
    const b=puestos[j]
    if(b.tipo!=='poste'||a.c.tramo!==b.c.tramo||a.angle!==b.angle)continue
    const vx=b.p[0]-a.p[0],vz=b.p[1]-a.p[1],l=Math.hypot(vx,vz)
    if(l<6||l>34||l>mejor||vx*Math.cos(a.angle)+vz*Math.sin(a.angle)<0)continue
    let ok=true
    for(let k=0;k<=Math.ceil(l*4);k++){
      const t=k/Math.ceil(l*4),p=[a.p[0]+vx*t,a.p[1]+vz*t]
      if(piso(p)!==a.c.s||!libre(p,.8,7,8.5)){ok=false;break}
    }
    if(ok){mejor=l;vecino=j}
  }
  if(vecino!==undefined)tendidos.push([i,vecino])
}
// Evitar postes sin continuidad. Los que quedan se verificaron en pares.
const conectados=new Set(tendidos.flat())
const indices=new Map(),sitiosFinales=[]
for(let i=0;i<puestos.length;i++){
  if(puestos[i].tipo==='poste'&&!conectados.has(i))continue
  if(puestos[i].tipo==='bolardo'&&!puestos.some((p,j)=>i!==j&&p.tipo==='bolardo'&&distancia(p.p,puestos[i].p)<1.5))continue
  indices.set(i,sitiosFinales.length)
  sitiosFinales.push(puestosJs[i])
}
const final=puestos.filter((d,i)=>indices.has(i))
const cables=tendidos.map(([a,b])=>[indices.get(a),indices.get(b)])
// Pruebas sobre los datos redondeados que consume el visor.
assert.equal(new Set(sitiosFinales.map(([,x,,z])=>x+','+z)).size,sitiosFinales.length)
for(const tipo of Object.keys(medidas))assert(final.some(q=>q.tipo===tipo),tipo)
for(const ruta of rutas)assert(final.some(q=>q.tipo==='farola'&&red.some(([a,b,id])=>
  id===ruta.id&&aTramo(q.p,a,b)<12)),ruta.id)
let margenCamara=Infinity,margenPaso=Infinity
for (const [tipo,x,y,z,a] of sitiosFinales){
  const [l,f]=medidas[tipo],radio=Math.hypot(l,f)/2
  assert([x,y,z,a].every(Number.isFinite))
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
    const suelo=piso([x+Math.cos(a)*u*l-Math.sin(a)*v*f,z+Math.sin(a)*u*l+Math.cos(a)*v*f])
    assert(suelo&&suelo.elevation===y&&(tipo==='rejilla'?suelo.kind==='road':
      suelo.kind==='sidewalk'||suelo.id==='C08-peatonal'))
  }
  if(tipo==='rejilla')continue
  for(const p of camaras)margenCamara=Math.min(margenCamara,distancia(p,[x,z])-radio)
  for(const [b,c] of guias)margenPaso=Math.min(margenPaso,aTramo([x,z],b,c)-radio)
}
assert(margenCamara>1.099&&margenPaso>.599)
for(const [i,j] of cables){
  const a=final[i],b=final[j],d=distancia(a.p,b.p)
  assert(a.tipo==='poste'&&b.tipo==='poste'&&a.c.tramo===b.c.tramo&&a.angle===b.angle&&d>=6&&d<=34)
}
assert(cables.length>0)
// Comprobar también los vértices emitidos en las dos variantes. Así los
// cambios de copa, brazo de luz, maceta o flecha del cable se vuelven a
// contrastar con los vuelos del modelo aun cuando no cambia su anclaje.
function comprobar([x,h,z],id){
  assert(libre([x,z],.018,h-.02,h+.02), 'Revisar interferencia en '+id)
}
for(const ligero of [false,true]){
  for(const [i,[tipo,x,y,z,a,semilla]] of sitiosFinales.entries()){
    if(tipo==='rejilla')continue
    const c=Math.cos(a),s=Math.sin(a),base=ligero?Math.round(y/.05)*.05:y
    const crear=['arbol','jardinera'].includes(tipo)?verde:mueble
    crear(tipo,semilla,(p,q,r)=>{
      for(const [u,h,v] of [p,q,r])if(h>.12)
        comprobar([x+c*u-s*v,base+h,z+s*u+c*v],i)
    },ligero)
  }
  for(const [i,j] of cables)tendido(sitiosFinales[i],sitiosFinales[j],(p,q,r)=>{
    for(const v of [p,q,r])comprobar(v,i+'-'+j)
  },ligero)
}
const hash=s=>createHash('sha256').update(s).digest('hex')
const contenido='// Propuesta visual de calle · coordenadas locales, orientación en radianes y semilla.\n'+
 'export const SITIOS=[\n'+sitiosFinales.map(a=>JSON.stringify(a)).join(',\n')+'\n]\nexport const TENDIDOS='+JSON.stringify(cables)+'\n'
const salida=path('levantamiento/urbano-sitios.js')
if(process.argv.includes('--escribir'))await writeFile(salida,contenido)
else assert.equal(hash(await readFile(salida)),hash(contenido),'Revisar emplazamientos urbanos')
const conteo=lista=>Object.fromEntries(Object.keys(medidas).map(t=>[t,lista.filter(q=>q.tipo===t).length]))
console.log({margenCamara:dec(margenCamara),margenPaso:dec(margenPaso),total:sitiosFinales.length,porTipo:conteo(final),tendidos:tendidos.length,superficies:new Set(final.map(q=>q.c.s.id)).size,sha256:hash(contenido)})
for(const r of rutas)console.log(r.id,conteo(final.filter(q=>red.some(([a,b,id])=>id===r.id&&aTramo(q.p,a,b)<12))))
