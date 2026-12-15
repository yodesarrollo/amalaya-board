import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {cuerpos} from '../public/levantamiento/entorno-datos.js'
import {emitirEntorno} from '../public/levantamiento/entorno-pac.js'
import {camellones} from '../public/levantamiento/camellones.js'
import {emitirFrentes} from '../public/levantamiento/calle-frentes.js'
import {vistasFachada,referenciasGuerrero} from '../public/recorrido/fachadas-pac.js'

const piezas=new Map(cuerpos.map(c=>[c[0],c]))
const cambios=JSON.parse(await readFile('public/expansion-pac/cubiertas-aereas.geojson','utf8'))
const cantidad=387
assert.equal(cambios.features.length,129)
assert.equal(cambios.retirar.length,132)
assert.equal(new Set(cambios.retirar).size,132)
for(const id of cambios.retirar)assert(!piezas.has(id),id)
const abiertas=new Set()
// Cotejar por identificador. El orden de las sustituciones en el informe
// de trabajo puede variar al integrar otra tanda de cubiertas.
const registro=await readFile('docs/REVISION-CENITAL-PAC.md','utf8')
const filas=registro.split('\n').filter(l=>l.startsWith('| [C'))
const cuadras=new Map(Array.from({length:80},(_,i)=>['C'+String(i+1).padStart(2,'0'),[0,0,0,0]]))
for(const id of cambios.retirar)cuadras.get(id.match(/(?:^|-)(C\d\d)-/)[1])[2]++
for(const {properties:p,geometry:g} of cambios.features){
 const fila=piezas.get(p.id)
 assert(fila&&fila[1]===p.nombre&&fila[2]===p.base&&fila[3]===p.altura,p.id)
 assert(cambios.fuentes[p.fuente]&&p.nota&&g.type==='Polygon'&&p.superficieEstimadaM2>0,p.id)
 assert.equal(p.id.split('-')[1],p.cuadra,p.id)
 const puntos=fila[5]
 let dobleArea=0
 for(let i=0;i<puntos.length;i+=2){
  const j=(i+2)%puntos.length
  dobleArea+=puntos[i]*puntos[j+1]-puntos[i+1]*puntos[j]
 }
 const area=Math.abs(dobleArea)/20000 // coordenadas del modelo en cm
 assert.equal(p.superficieEstimadaM2,Math.round(Math.abs(dobleArea)/200)/100,p.id+' área de la cubierta')
 const resumen=cuadras.get(p.cuadra)
 const sustituye=resumen[2]>0&&!['AER-C54-A01','AER-C42-A01'].includes(p.id) // retorno y anexo previos
 assert.equal(p.ajuste,sustituye?'sustitución':'alta',p.id)
 resumen[sustituye?1:0]++
 resumen[3]+=area
 if(p.estructura==='marquesina')abiertas.add(p.id)
}
assert.equal(filas.length,cuadras.size)
for(const linea of filas){
 const [,enlace,...datos]=linea.split('|').map(x=>x.trim())
 const id=enlace.slice(1,4)
 assert(enlace.endsWith('&cuadra='+id+')')&&cuadras.has(id),id)
 const [altas,sustituciones,retiros,area]=cuadras.get(id)
 assert.deepEqual(datos.slice(0,4).map(Number),[altas,sustituciones,retiros,Math.round(area)],id)
 cuadras.delete(id)
}
assert.equal(cuadras.size,0)
assert.equal(abiertas.size,11)
assert(piezas.has('ola_c-C80-osm-1-1'))
assert.equal(cuerpos.filter(([k])=>k.includes('-C71-')).length,1)
assert.equal(piezas.size,cantidad)
assert.equal(cuerpos.length,cantidad)
const nuevas=cuerpos.filter(c=>c[0].startsWith('PAC-C'))
assert.equal(nuevas.length,76)
const lote=nuevas.filter(c=>/-R\d+$/.test(c[0]))
assert.equal(lote.length,44)
assert.equal(new Set(lote.map(c=>c[0].slice(4,7))).size,13)
assert(lote.every(c=>c.at(-1).includes('3')))
const fuentes=['datos','hitos','pac','webgl','azoteas'].map(n=>'entorno-'+n)
fuentes.push('alzados-garcia','calle-frentes')
const modulos=await Promise.all(fuentes.map(n=>readFile('public/levantamiento/'+n+'.js')))
const peso=gzipSync(Buffer.concat(modulos)).length
// #199 daba 41,848 bytes. Reservar hasta 1.2 kB para los nuevos
// perímetros, y medir por separado los seis módulos y el conjunto.
assert(peso<43000,'Revisar peso de los alzados')
const hitos=await Promise.all(['escuela-leona-vicario','congreso-anexos'].map(n=>readFile('public/levantamiento/'+n+'.js')))
const conHitos=gzipSync(Buffer.concat([...modulos,...hitos])).length
assert(conHitos-peso<3800,'Revisar peso de las dos fachadas específicas')
const acceso=await readFile('public/levantamiento/acceso-leona.js')
const conjunto=gzipSync(Buffer.concat([...modulos,...hitos,acceso])).length
assert(gzipSync(acceso).length<1500,'Revisar peso de la portada de Yáñez')
const frentes=await Promise.all(['guerrero','parque','arista','paliza','parqueo','rosa'].map(n=>readFile('public/levantamiento/'+n+'.js')))
const actualizado=gzipSync(Buffer.concat([...modulos,...hitos,acceso,...frentes])).length
assert(actualizado-conjunto<8500&&actualizado<57000,'Revisar presupuesto de los seis frentes')
const exteriores=await Promise.all(['poniente','tehuantepec','plaza','suelo'].map(n=>readFile('public/levantamiento/'+n+'.js')))
const totalFuentes=gzipSync(Buffer.concat([...modulos,...hitos,acceso,...frentes,...exteriores])).length
assert(totalFuentes-actualizado<8000&&totalFuentes<63000,'Revisar el peso de parque, vialidades y poniente')
console.log('Fachadas y espacios exteriores ·',totalFuentes,'bytes gzip')
console.log('Seis frentes ·',actualizado-conjunto,'bytes gzip adicionales y',actualizado,'en conjunto')
console.log('Entorno PAC ·',peso,'bytes gzip en siete módulos fuente y',conjunto,'con escuela, acceso y Congreso')

function probar(opciones,esperados,max){
 const colores=new Map()
 let total=0
 emitirEntorno((a,b,c,color,id)=>{
  total++
  const [,,base,h]=piezas.get(id)
  const piso=id.endsWith('-kiosco')||abiertas.has(id)?0:base
  assert(Number.isInteger(color)&&color>=0&&color<=0xffffff,id)
  for(const p of [a,b,c]){
   assert(p.every(Number.isFinite),id)
   assert(p[1]>=piso-.001&&p[1]<=h+.001,id)
  }
  const [x,y,z]=a.map((v,i)=>v-b[i]),[u,v,w]=a.map((r,i)=>r-c[i])
  assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-7,'Cara degenerada '+id)
  if(!colores.has(id))colores.set(id,new Set())
  colores.get(id).add(color)
 },opciones)
 if(esperados!=null)assert.equal(colores.size,esperados)
 for(const [id,paleta] of colores)assert(paleta.size>=3,'Fachada plana '+id)
 assert(total<max,'Revisar presupuesto de detalle')
 return total
}
const alta=probar({incluirHitos:true},cantidad,195000)
const ligera=probar({incluirHitos:true,ligero:true},cantidad,46000)
assert(alta>ligera)
probar({incluirCatedral:true},cantidad,alta+1)
probar({},cantidad-4,alta) // En la caminata WebGL se conserva la Catedral propia.
console.log(cantidad,'cuerpos ·',alta,'triángulos de detalle y',ligera,'en vista ligera')

// Distancia firmada a la arista más cercana para cada cámara visitable.
function margen(x,z,xy){
 let dentro=false,d=Infinity
 for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
  const a=xy[i]/100,b=xy[i+1]/100,u=xy[j]/100,v=xy[j+1]/100
  if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))dentro=!dentro
  const dx=u-a,dz=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  d=Math.min(d,Math.hypot(x-a-dx*t,z-b-dz*t))
 }
 return dentro?-d:d
}
// Las copas, los bordes y las matas deben caber en su propia plaza,
// incluida la separación entre Zaragoza y el atrio de Catedral.
const plazas=new Map()
const poniente=JSON.parse(await readFile('public/expansion-pac/ola-c-poniente.geojson','utf8'))
for(const {properties:p,geometry:g} of poniente.features){
 if(p.tipo!=='plaza'||p.id.endsWith('catedral'))continue
 const cm=g.coordinates[0].slice(0,-1).flatMap(([x,y])=>[(x+110.9547151)*9720000,(29.076115-y)*11095000])
 plazas.set(p.cuadra+'-verde',cm)
}
const ajardinadas=new Set()
let carasPlaza=0
const ponienteVerde=new Map()
camellones((a,b,c,k,id)=>{
 const xy=plazas.get(id)
 assert(xy,id)
 for(const [x,,z] of [a,b,c])assert(margen(x,z,xy)<-1.5,'Margen de '+id)
 ajardinadas.add(id)
 if(id==='C61-verde'||id==='C62-verde'){
  ponienteVerde.set(id,(ponienteVerde.get(id)||0)+1)
  // Reservar tres metros en el eje longitudinal hasta 2.2 m de altura.
  const eje=id==='C62-verde'?57.825:50.55
  for(const [x,y,z] of [a,b,c])if(y<=2.2)assert(Math.abs(z+.108*(x+(id==='C62-verde'?517.5:460.5))-eje)>1.5,id)
 }else carasPlaza++
})
assert.deepEqual([...ajardinadas].sort(),[57,59,60,61,62,65,72].map(n=>'C'+n+'-verde'))
assert(carasPlaza<4612) // Conservar el tope anterior menos las 688 caras sustituidas.
assert(ponienteVerde.get('C61-verde')<1450&&ponienteVerde.get('C62-verde')<850)
camellones(()=>assert.fail('Se generó vegetación fuera de alcance'),[0,-400])

// Patios y pasos de servicio contrastados en ortofoto y desde la calle.
// Guardar además el espacio libre delante de la reja y al pie del árbol.
for(const [cuadra,centros] of [
 ['C35',[[131.35,-473.4]]],
 ['C45',[[514,-183],[534,-182]]],
 ['C68',[[-278.88,175.12],[-260.13,176.75],[-282.3,199.7],[-290.99,178.71]]],
 ['C69',[[-318,173],[-314,168]]],
 ['C70',[[-425.15,198.22],[-409.32,197.31],[-395.64,213.32],[-390.46,186.16],[-394.97,200.39]]],
 ['C73',[[-396.26,246.04],[-424.58,266.79]]],
 ['C74',[[-96.2,274.3],[-100.5,260.2]]]
]){
 const manzana=cuerpos.filter(c=>c[0].split('-').includes(cuadra))
 assert(manzana.length>0)
 for(const [x,z] of centros)for(const [id,,,,,xy] of manzana)assert(margen(x,z,xy)>1,'Patio tapado por '+id)
}
assert.equal(referenciasGuerrero.length,4)
for(const [id,lat,lng,pano] of referenciasGuerrero){
 assert.match(pano,/^[a-zA-Z0-9_-]{22}$/)
 for(const [nombre,,,,,xy] of cuerpos)assert(margen((lng+110.9547151)*97200,(29.076115-lat)*110950,xy)>=2,id+' frente a '+nombre)
}
for(const [id,poligono] of Object.entries(cambios.recortes)){
 const cm=poligono.slice(0,-1).flatMap(([x,y])=>[Math.round((x+110.9547151)*9720000),Math.round((29.076115-y)*11095000)])
 assert.deepEqual(cm,piezas.get(id)[5],id+' debe coincidir en MapLibre y 3D')
}
// Mantener las cuatro aperturas de la escuela y los dos pasos del estacionamiento.
const escuela=cuerpos.filter(c=>c[0].includes('-C42-'))
assert.equal(escuela.length,9)
for(const [x,z] of [[-86.5,-226.8],[-68,-230.4],[-66.8,-215.1],[-84,-213.7]]){
 for(const [id,,,,,xy] of escuela)assert(margen(x,z,xy)>1.75,'Patio tapado por '+id)
}
// El frente exento debe sobrevivir en los dos modelos sin invadir
// el límite oeste de la manzana ni cerrar el vano del acceso escolar.
for(const ligero of [false,true]){
 const [x,z,X,Z]=piezas.get('REV-C42-03')[5].slice(0,4).map(n=>n/100)
 const L=Math.hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L
 const acceso=new Map()
 emitirEntorno((a,b,c,k,id)=>{
  if(id!=='REV-C42-03')return
  const local=[a,b,c].map(([A,y,B])=>[(A-x)*u+(B-z)*v,y,(B-z)*u-(A-x)*v])
  assert(local.every(([s,y,d])=>d<11.7),'Revisar retiro hacia Yáñez')
  if(local.some(([s,y,d])=>d<1))return
  if(local.some(([s,y,d])=>d>11&&y<2.6)){
   const xs=local.map(q=>q[0])
   assert(Math.max(...xs)<6.3||Math.min(...xs)>9.7,'Ingreso escolar obstruido')
  }
  acceso.set(k,(acceso.get(k)||0)+1)
 },{ligero,incluirHitos:true})
 assert(acceso.get(0x878f8c)>145&&acceso.get(0x482921)>100&&acceso.size>25,'Reja, letras y arbolado de la primaria')
}
const {vias}=JSON.parse(await readFile('public/recorrido/sitios.json','utf8'))
const paso=vias.find(v=>v.osm===953702941).trazo.map(([lng,lat])=>[(lng+110.9547151)*97200,(29.076115-lat)*110950])
const congreso=cuerpos.filter(c=>c[0].includes('-C76-'))
assert.equal(congreso.length,7)
for(let i=1;i<paso.length;i++){
 const [a,b]=paso[i-1],[c,d]=paso[i]
 const n=Math.ceil(Math.hypot(c-a,d-b)*10)
 for(let j=0;j<=n;j++)for(const [id,,,,,xy] of congreso){
  assert(margen(a+(c-a)*j/n,b+(d-b)*j/n,xy)>1.94,'Paso de servicio ocupado por '+id)
 }
}
const {camaras}=JSON.parse(await readFile('public/recorrido/camaras-pac.json','utf8'))
const ubicaciones=camaras.filter(c=>c.modelo)
let minimo=Infinity
for(const {id,modelo,altura} of ubicaciones){
 const x=(modelo.lng+110.9547151)*97200,z=(29.076115-modelo.lat)*110950
 for(const [nombre,,b,h,,xy] of cuerpos){
  if(b>=altura||h<=altura)continue
  const d=margen(x,z,xy)
  assert(d>=2,id+' · revisar paso frente a '+nombre)
  minimo=Math.min(minimo,d)
 }
}
assert.equal(ubicaciones.length,687)
console.log(ubicaciones.length,'cámaras despejadas · distancia mínima a las plantas del entorno',minimo.toFixed(3),'m')

const vistas=new Map(vistasFachada.map(([id,,...angulos])=>[id,angulos]))
assert.equal(vistas.size,426)
assert.equal(vistas.size,vistasFachada.length)
for(const id of ['S0048','S0050','S0078','S0235','S0622','S0524','S0555','S0556','S0553'])assert(vistas.has(id),id)
for(const [id,[rumbo,inclinacion,apertura]] of vistas){
 assert(rumbo>=0&&rumbo<360&&inclinacion>=0&&inclinacion<=18&&apertura>=40&&apertura<=96,id)
}
for(const [id,...pose] of [
 ['S1089',347,10,88],['S0008',334,4,80],['S0009',262,7,96],['S0010',269,9,96],
 ['S0011',273,8,94],['S0012',264,8,96],['S0353',134,14,76]
])assert.deepEqual(vistas.get(id),pose,id)

for(const cables of [false,true]){
 const calles=new Map()
 let hilos=0
 emitirFrentes((a,b,c,color,id)=>{
  assert(Number.isInteger(color)&&color>=0&&color<=0xffffff,id)
  assert([...a,...b,...c].every(Number.isFinite),id)
  const [x,y,z]=a.map((n,i)=>n-b[i]),[u,v,w]=a.map((n,i)=>n-c[i])
  assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-7,'Cara degenerada '+id)
  calles.set(id,(calles.get(id)||0)+1)
 },null,cables?(a,b,r)=>{assert([...a,...b,r].every(Number.isFinite)&&r>0);hilos++}:undefined)
 assert(calles.get('C08-calle')>=90)
 assert(calles.get('C41-calle')>100&&calles.get('C47-calle')>1000)
 assert.equal(hilos>0,cables)
 const patios=new Map(),verdes=new Map()
 emitirEntorno((a,b,c,k,id)=>{
  if(id.endsWith('-verde'))verdes.set(id,(verdes.get(id)||0)+1)
  if(id.endsWith('-calle')||id.endsWith('-piso'))patios.set(id,(patios.get(id)||0)+1)
 },{ligero:true,incluirPatios:true})
 // Las áreas verdes comparten geometría. El frente de Jesús García sólo
 // se dibuja desde la calle. Mantener intactos los topes de pisos y fachadas.
 assert.equal(verdes.size,17)
 for(const [id,n] of verdes)assert.equal(calles.get(id),n,id)
 assert(!verdes.has('C47-verde'))
 assert(calles.get('C47-verde')>0&&calles.get('C47-verde')<500)
 verdes.set('C47-verde',calles.get('C47-verde'))
 for(const [id,n] of ponienteVerde)assert.equal(verdes.get(id),n)
 assert([...verdes.values()].reduce((a,b)=>a+b,0)-[...ponienteVerde.values()].reduce((a,b)=>a+b,0)<8200-688)
 for(const id of verdes.keys())calles.delete(id)
 assert.equal(patios.size,7)
 for(const [id,limite] of [['C35-piso',170],['C45-piso',340],['C44-calle',4500],['C70-calle',260],['C73-calle',520]]){
  assert(patios.get(id)>100&&patios.get(id)<limite,id)
  assert.equal(patios.get(id),calles.get(id))
  calles.delete(id)
  patios.delete(id)
 }
 for(const id of ['C35-calle','C69-calle']){
  assert(patios.get(id)>200)
  assert.equal(patios.get(id),calles.get(id))
  calles.delete(id)
 }
 assert([...patios.values()].reduce((a,b)=>a+b,0)<1100)
 assert([...calles.values()].reduce((a,b)=>a+b,0)<6000)
}
// En las vistas fijas solo añadir el piso de la zona próxima y los
// tramos sin asfalto. Comprobar también los triángulos del cruce de Arista.
for(const [centro,id] of [[[135,-475],'C35-piso'],[[542,-167],'C45-piso'],[[-161,-211],'C44-calle']]){
 const ids=new Set()
 emitirFrentes((a,b,c,k,nombre)=>{
  ids.add(nombre)
  assert([...a,...b,...c].every(Number.isFinite))
  const [x,y,z]=a.map((n,i)=>n-b[i]),[u,v,w]=a.map((n,i)=>n-c[i])
  assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-7,nombre)
 },centro)
 assert(ids.has(id))
 assert.equal([...ids].filter(k=>k.endsWith('-piso')).length,id.endsWith('-piso')?1:0)
}
console.log(vistas.size,'vistas fijas · Mercado, Jesús García y Catedral verificados en el modelo')

// La geometría de respaldo también debe sustituir los cuerpos anteriores.
const {montarExpansionPac}=await import('../src/mapa-conjunto-pac.js')
const {IDS_CUADRAS,enlaceEarth}=await import('../src/encuadres-cuadras.js')
assert.equal(new Set(IDS_CUADRAS).size,80)
for(const id of IDS_CUADRAS){
 const url=new URL(enlaceEarth(id))
 assert.equal(url.hostname,'earth.google.com')
 assert.match(url.pathname,/^\/web\/@29\.07\d+,-110\.9\d+,207a,\d+d,35y,0h,0t,0r$|^\/web\/@29\.08\d+,-110\.9\d+,207a,\d+d,35y,0h,0t,0r$/)
}
const fetchOriginal=globalThis.fetch
try{
 for(const parcial of [false,true]){
  let capa
  const map={addSource(){},addLayer(){},getSource(){return {setData:datos=>{capa=datos.features}}}}
  globalThis.fetch=async ruta=>{
   if(parcial&&ruta.endsWith('cubiertas-aereas.geojson'))return {ok:false}
   return {ok:true,json:async()=>JSON.parse(await readFile(ruta,'utf8'))}
  }
  const res=await montarExpansionPac({map,base:'public/'})
  assert.equal(res.faltantes,parcial?1:0)
  const ids=capa.map(f=>f.properties.id)
  assert.equal(ids.length,new Set(ids).size)
  assert.equal(capa.filter(f=>f.properties.tipo==='plaza').length,9)
  for(const id of cambios.retirar)assert.equal(ids.includes(id),parcial,id)
  if(!parcial){
   for(const id of piezas.keys())assert(ids.includes(id),id)
   for(const [id,contorno] of Object.entries(cambios.recortes))
    assert.deepEqual(capa[ids.indexOf(id)].geometry.coordinates,[contorno])
  }
 }
}finally{globalThis.fetch=fetchOriginal}
for(const ligero of [false,true]){
 const apoyos=new Set()
 emitirEntorno((a,b,c,k,id)=>{
  if(!abiertas.has(id))return
  const base=piezas.get(id)[2]
  if(Math.min(a[1],b[1],c[1])>=base)return
  assert(Math.hypot(a[0]-c[0],a[2]-c[2])<.25,'Cierre lateral en '+id)
  apoyos.add(id)
 },{incluirHitos:true,ligero})
 assert.deepEqual(apoyos,abiertas)
}
console.log('80 encuadres · once techumbres abiertas y respaldo sin duplicar plantas')
