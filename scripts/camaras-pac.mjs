// Desde la raíz del repositorio: node scripts/camaras-pac.mjs [--escribir]
// El registro se calcula sin red. Las vistas de Google conservan sus IDs, sin fotos nuevas.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile, readdir, writeFile} from 'node:fs/promises'
import {Raycaster, Vector3} from 'three'
import {loadWorld} from './sidewalk-real/load-world.mjs'
import {puntoEnAnillo} from '../src/territorio.js'
import {distancia, rumbo} from '../public/recorrido/tramos-pac.js'
import {c18Camaras} from '../public/levantamiento/c18-caminata.js'
import {montarArquitectura} from '../public/levantamiento/arquitectura-pac.js'
import {CUADRA_DETAILS} from '../public/levantamiento/cuadra-detail-data.js'

const salida='public/recorrido/camaras-pac.json'
const hashes={}
async function json(nombre) {
  const datos=await readFile('public/'+nombre+'.json')
  hashes[nombre+'.json']=createHash('sha256').update(datos).digest('hex')
  return JSON.parse(datos)
}
const [{rutas},entradas,mapa,pasos,panos,ajustes,{blocks},{numbers},{assignments},{points},rutasIniciales]=await Promise.all([
  'recorrido/red','recorrido/entradas-360','recorrido/sitios','recorrido/pasos-pac','recorrido/panoramas-pac',
  'recorrido/encuadres-pac','levantamiento/cuadras','levantamiento/identificadores-provisionales',
  'levantamiento/cuadras/asignaciones','levantamiento/data/amalaya-observations','recorrido/rutas'
].map(json))
const rad=Math.PI/180
const altura=1.74
const redondea=(v,n=2)=>Number(v.toFixed(n))
const angulo=h=>(h%360+360)%360
const local=({lng,lat})=>[(lng+110.9547151)*97200,(29.076115-lat)*110950]
const azimut=(dx,dz)=>angulo(Math.atan2(dx,-dz)/rad)
const ids=new Map()
const piloto='R-001/P14', pilotoOrdinal='P014'
const archivoLocal=new Set(await readdir('public/recorrido'))
function agregar(id,p,pano,archivo,heading,estado,datos) {
  assert(!ids.has(id),id)
  assert(p.lat>29 && p.lat<30 && p.lng < -110 && p.lng > -111,id)
  assert(Number.isFinite(heading),id)
  const alt=pasos.alternativas[id]
  const modelo=alt?{lat:alt[1],lng:alt[0],desvioM:alt[2]}:
    estado==='L'?{lat:p.lat,lng:p.lng,desvioM:0}:null
  const c={id,lat:p.lat,lng:p.lng,pano,archivo,heading:redondea(angulo(heading),3),pitch:0,fov:80,altura,
    horizonte:0,fecha:null,modelo,
    cobertura:modelo?pano?'ambas':'soloModelo':pano?'soloPanorama':'sinPar',
    ...datos}
  if(alt)assert(Math.abs(distancia(c,modelo)-alt[2])<.01,id)
  if(!modelo)c.motivo=estado==='F'?'fuera':'obstruido'
  ids.set(id,c)
}
for (const r of rutas) for (const [i,p] of r.puntos.entries()) {
  const id=r.id+'/'+p.clave
  const e=entradas[r.id+'/'+p.id],pano=e.idCercano||p.id
  assert(archivoLocal.has(p.id+'.jpg') && e.url.includes('!1s'+pano+'!'),id)
  const ruta=rumbo(r,i)
  agregar(id,p,pano,p.id,id===piloto?215.5:ruta,'L',{
    orden:p.orden,rumboRuta:redondea(ruta,3),
    ...(mapa.fuera.includes(p.id)?{exterior:true}:{}),
    ...(e.idCercano?{sustitucionM:e.metros}:{})
  })
}
for (const grupo of ['sitios','miradas']) {
  for (const [i,[lng,lat,h,k]] of mapa[grupo].entries()) {
    const sitio=grupo==='sitios'
    const id=sitio?'S'+String(i+1).padStart(4,'0'):k
    // El PAC excluye P031. La tabla de colisiones sigue indexada por número de ID.
    const estado=pasos[grupo][Number(id.slice(1))-1]
    assert(['L','F','B'].includes(estado),id)
    agregar(id,{lat,lng},panos[id]||null,null,ajustes[id]??h,estado,{
      ...(id in ajustes?{rumboOriginal:h}:{}),
      ...(sitio?{calle:mapa.vias[k].calle}:{})
    })
  }
}
const camaras=[...ids.values()]
const original=ids.get(piloto),ordinal=ids.get(pilotoOrdinal)
const catalogo=blocks.flatMap(b=>b.buildingIds)
const cabe=(c,b)=>b.boundaryLocal.coordinates.some(([r,...h])=>
  puntoEnAnillo(local(c),r)&&!h.some(t=>puntoEnAnillo(local(c),t)))
const ficha=c18Camaras.get('C3-09')
const [x,z]=local(original)
assert.equal(original.archivo,'ywXPe_aoOm7HUa9l5NTdfg')
const hito=rutasIniciales.rutas.find(r=>r.id==='R-001').puntos.find(p=>p.orden===14)
assert.deepEqual([hito.id,hito.lat,hito.lng],[original.archivo,original.lat,original.lng])
assert.equal(original.orden,26)
assert.equal(rutas.find(r=>r.id==='R-001').puntos.find(p=>p.orden===14).clave,'P07a')
assert.deepEqual([original.lat,original.lng,original.heading],[29.0760528,-110.9528858,215.5])
assert.deepEqual([ordinal.lat,ordinal.lng,ordinal.heading,ordinal.pano],[29.0769133,-110.9532557,90,null])
assert.deepEqual(blocks.filter(b=>cabe(ordinal,b)).map(b=>[b.id,b.displayNumber]),[['C24',18]])
assert(blocks.some(b=>b.id==='C18'&&b.displayNumber===33&&b.buildingIds.includes(ficha.id)))
assert.equal(numbers[ficha.id],124)
assert.equal(redondea(distancia(original,ordinal)),102.02)
assert.equal(redondea(Math.hypot(x-ficha.x,z-ficha.z)),13.13)
assert.deepEqual(points.filter(p=>!ids.has(p.id)).map(p=>p.id),['P031'])
const excluido=points.find(p=>p.id==='P031')
assert(!puntoEnAnillo([excluido.lng,excluido.lat],mapa.borde))
for (const p of points.filter(p=>p!==excluido)){
  const c=ids.get(p.id)
  assert.deepEqual([c.lat,c.lng,c.rumboOriginal??c.heading],[p.lat,p.lng,p.headingDegrees])
}
assert.equal(ordinal.modelo.desvioM,0)
assert.equal(catalogo.length,139)
assert.equal(new Set(catalogo).size,catalogo.length)
assert.equal(blocks.length,33)
assert.equal(camaras.length,1358)
assert.equal(camaras.filter(c=>c.modelo).length,687)
assert.equal(camaras.filter(c=>c.cobertura==='ambas').length,512)
assert.equal(camaras.filter(c=>c.rumboOriginal!=null).length,74)
assert.equal(camaras.filter(c=>c.sustitucionM).length,2)
assert.equal(camaras.filter(c=>c.modelo?.desvioM).length,6)
assert.equal(Object.keys(panos).length,991)
assert.equal(new Set(camaras.filter(c=>c.pano).map(c=>c.pano)).size,901)
const archivoIds=[...new Set(camaras.map(c=>c.archivo).filter(Boolean))].sort()
assert.equal(archivoIds.length,63)
const catalogoSha=createHash('sha256')
for(const id of archivoIds){
  const bytes=await readFile('public/recorrido/'+id+'.jpg')
  assert.equal(bytes.readUInt16BE(0),0xffd8,'Archivo JPEG ausente o corrupto '+id)
  catalogoSha.update(id+':'+createHash('sha256').update(bytes).digest('hex')+'\n')
}

// Evidencia de calle con mes e identificador trazables. Un ID histórico
// adicional no se convierte en estación navegable ni en foto de otra unidad.
// Guardamos un puntero al encuadre fuente, sin duplicar URLs ni sus parámetros.
const testimonios=new Map()
function agregarFuente(pano,fecha,fuente) {
  assert.match(pano,/^[\w-]{22}$/)
  assert.match(fecha,/^20\d\d-(0[1-9]|1[0-2])$/)
  const fila=testimonios.get(pano)??{pano,fecha,fuentes:[]}
  assert.equal(fila.fecha,fecha,'Conflicto de fecha '+pano)
  fila.fuentes.push(fuente)
  testimonios.set(pano,fila)
}
const antecedentes=[
  ['C05/20261110-modelado/fotos',''],
  ['C1-12/20261028-calidad-r2','sources'],
  ['C1-13/20261029-ola1/manifest','sources'],
  ['C12/20261209-modelado/mediciones-c12','cameras'],
  ...['05','06','07','08'].map(n=>['D1-'+n+'/20261028-seis-pasos','sources']),
  ...['09','12'].map(n=>['D1-'+n+'/20261029-ola1/paquete','sources']),
  ...['08','30'].map(n=>['c'+n+'-cierre-20261008/registro','streetView']),
  ['paramento-20261007/revision','stations']
]
for(const [nombre,clave] of antecedentes) {
  const ruta='levantamiento/evidence/'+nombre,doc=await json(ruta)
  for(const [j,item] of (clave?doc[clave]:doc).entries()){
    const dato=clave==='cameras'?item.source:item
    const pano=dato?.pano??dato?.url?.match(/!1s([\w-]{22})!/)?.[1]
    if(!pano)continue
    const fecha=dato.date==='dic 2023'?'2023-12':dato.date??dato.photoDate
    agregarFuente(pano,fecha,ruta+'.json#'+(clave?'/'+clave:'')+'/'+j)
  }
}
assert.equal(testimonios.size,53)
const secuencia='levantamiento/evidence/EB-NW/sequence'
const textoSecuencia=JSON.stringify(await json(secuencia))
for (const clave of ['P06','P07']){
  assert(textoSecuencia.includes('R-002 '+clave+' resuelve a '))
  assert(textoSecuencia.includes('R-002 P06/P07 (diciembre de 2023)'))
  agregarFuente(ids.get('R-002/'+clave).archivo,'2023-12',secuencia+'.json')
}
agregarFuente(original.archivo,'2023-12','Verificación directa de R-001/P14 en Maps, 22 Av. Obregón')
const fuentesHistoricas=[...testimonios.values()].map(t=>{
  const anclas=camaras.filter(c=>c.pano===t.pano)
  for(const c of anclas)c.fecha=t.fecha
  return {...t,anclas:anclas.map(c=>c.id)}
})
assert.equal(fuentesHistoricas.filter(t=>!t.anclas.length).length,49)

// Corte de la escena a la altura del ojo. Conservamos también todos los
// obstáculos de contexto sin dueño asignado. Sin esta capa se verían fachadas
// a través de edificios no inventariados, postes o del propio terreno.
const unidadesPorId=new Set(catalogo)
const secciones=[],mallas=[],propietarios=new Map()
async function cortarEscena() {
  const {world,R}=await loadWorld()
  const v=[new R.Vector3(),new R.Vector3(),new R.Vector3()]
  const m=new R.Matrix4()
  world.traverseVisible(obj=>{
    if(!obj.isMesh||!obj.geometry?.attributes.position)return
    let unidad=null
    for(let o=obj;o;o=o.parent) {
      if(unidadesPorId.has(o.userData.buildingId)){unidad=o.userData.buildingId;break}
      if(o.name==='Planta física · A3-08')unidad='A3-08'
      if(o.name.startsWith('OB-01 · cubierta'))unidad='OB-01'
      if(o.name.startsWith('OB-02 · fachada'))unidad='OB-02'
      if(o.name.startsWith('21 Av. Obregón'))unidad='OB-21'
    }
    mallas.push(obj)
    propietarios.set(obj,unidad)
    const g=obj.geometry,pos=g.attributes.position,indices=g.index?.array
    const materiales=Array.isArray(obj.material)?obj.material:[obj.material]
    for(let k=0;k<(obj.isInstancedMesh?obj.count:1);k++){
      if(obj.isInstancedMesh){obj.getMatrixAt(k,m);m.premultiply(obj.matrixWorld)}
      else m.copy(obj.matrixWorld)
      for(let t=0;t<(indices?.length??pos.count);t+=3){
        for(let j=0;j<3;j++)v[j].fromBufferAttribute(pos,indices?indices[t+j]:t+j).applyMatrix4(m)
        if(v.every(p=>p.y<altura)||v.every(p=>p.y>=altura))continue
        const material=materiales[g.groups.find(b=>t>=b.start&&t<b.start+b.count)?.materialIndex||0]
        if(material?.visible===false||material?.opacity===0)continue
        const puntos=[]
        for(let j=0;j<3;j++){
          const a=v[j],b=v[(j+1)%3]
          if((a.y<altura)===(b.y<altura))continue
          const s=(altura-a.y)/(b.y-a.y)
          puntos.push([a.x+(b.x-a.x)*s,a.z+(b.z-a.z)*s])
        }
        const [[x1,z1],[x2,z2]]=puntos
        if(Math.abs(x1-x2)+Math.abs(z1-z2)>1e-7)secciones.push({x1,z1,x2,z2,unidad})
      }
    }
  })
  return {world,R}
}
const N=720, paso=360/N
const rayos=Array.from({length:N},(_,i)=>[Math.sin(i*paso*rad),-Math.cos(i*paso*rad)])
// Para cada segmento se examina únicamente el arco entre sus extremos.
// Cada rayo conserva el primer impacto positivo, incluido el de contexto.
function barrido(camara) {
  const [x,z]=local(camara.modelo)
  const d=new Float64Array(N).fill(Infinity),hit=Array(N).fill(null)
  for (const seg of secciones) {
    const ax=seg.x1-x,az=seg.z1-z,bx=seg.x2-x,bz=seg.z2-z
    const a=Math.atan2(ax,-az)/(paso*rad)
    let b=Math.atan2(bx,-bz)/(paso*rad)
    if(b-a>N/2)b-=N
    if(a-b>N/2)b+=N
    const fin=Math.floor(Math.max(a,b)),dx=bx-ax,dz=bz-az
    const cruz=ax*dz-az*dx
    for (let i=Math.ceil(Math.min(a,b));i<=fin;i++) {
      const j=(i+N)%N,[rx,rz]=rayos[j]
      const den=rx*dz-rz*dx
      if(Math.abs(den)<1e-10)continue
      const t=cruz/den
      if(t>.001&&t<=185&&t<d[j]){d[j]=t;hit[j]=seg.unidad}
    }
  }
  return {hit,d}
}
// Tomamos el punto medio de la franja continua más ancha de cada edificio.
// Se puede cruzar el norte sin partir la franja en dos.
function franjas({hit,d}) {
  const elegidas=new Map()
  const inicio=Math.max(0,hit.findIndex((id,j)=>id!==hit[(j+N-1)%N]))
  for(let i=inicio;i<inicio+N;){
    const id=hit[i%N]
    let fin=i+1
    while(fin<inicio+N&&hit[fin%N]===id)fin++
    if(id){
      const centro=Math.floor((i+fin-1)/2)%N,arco=(fin-i)*paso
      const anterior=elegidas.get(id)
      if(!anterior||arco>anterior.arco||arco===anterior.arco&&d[centro]<anterior.distanciaM)
        elegidas.set(id,{heading:centro*paso,arco,distanciaM:redondea(d[centro])})
    }
    i=fin
  }
  return elegidas
}
const {world,R}=await cortarEscena()
const referencias=new Map()
const abiertos=CUADRA_DETAILS.flatMap(b=>b.openLots??[])
for (const b of CUADRA_DETAILS.flatMap(b=>b.buildings).concat(abiertos)){
  const lista=referencias.get(b.id)??new Set()
  for(const src of b.sources??[])if(src.includes('recorrido/')){
    const id=src.split('/').at(-1).replace(/\.jpg$/,'')
    assert(camaras.some(c=>c.archivo===id),src)
    lista.add(id)
  }
  referencias.set(b.id,lista)
}
const candidatos=new Map(catalogo.map(id=>[id,[]]))
const navegables=camaras.filter(c=>c.modelo)
const direcciones=[0,45,90,135,180,225,270,315]
for(const c of [original,ordinal,...navegables.filter(c=>c!==original&&c!==ordinal)]){
  const vista=barrido(c)
  c.octantes=direcciones.map(h=>numbers[vista.hit[h/paso]]??null)
  for(const [id,info] of franjas(vista)){
    const citada=!!c.archivo&&!!referencias.get(id)?.has(c.archivo)
    candidatos.get(id).push({camara:c.id,...info,citada})
  }
}

// Segunda prueba con el raycaster 3D de Three, independiente del corte plano.
// Para aprobar la dirección del modelo se exige tocar primero su propia malla.
function objetivo(c,heading,pitch=0) {
  const [x,z]=local(c.modelo)
  const h=heading*rad,p=pitch*rad
  const r=new Raycaster(new Vector3(x,altura,z),
    new Vector3(Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p)),.001,185)
  const hit=r.intersectObjects(mallas,false).find(a=>{
    const m=a.object.material
    const material=Array.isArray(m)?m[a.face.materialIndex]:m
    return material?.visible!==false&&material?.opacity!==0
  })
  return hit?{id:propietarios.get(hit.object),distanciaM:redondea(hit.distance)}:null
}
const centro=objetivo(original,original.heading)
assert.equal(centro.id,'C3-03')
assert.equal(objetivo(original,213.07).id,'C3-09')
const inspeccion=candidatos.get('C3-09').find(v=>v.camara===piloto)
assert(inspeccion.citada)
inspeccion.heading=213.07
// El relieve y los paños del LOD móvil interceptan siete centros del primer
// barrido. Microajustes de inspección comprobados en detalle y en móvil.
// Se mantienen la ubicación física y el ID de cada estación.
const correcciones=[
  ['D3-12','S0202',161.5,1],['D3-12','S0307',162.5,.8],['D3-12','S0308',162.5,.8],
  ['D3-15','S0202',158.7,1.5],['D3-15','S0308',160.2,1.3],
  ['C1-03','S0963',119.5,2],['C1-03','S0966',243.1,.5]
]
for (const [id,camara,heading,pitch] of correcciones){
  const vista=candidatos.get(id).find(v=>v.camara===camara)
  assert(vista,'Revisar la cámara de '+id+' en '+camara)
  vista.ajusteDesde={heading:vista.heading,pitch:0}
  Object.assign(vista,{heading,pitch})
}

// 64 tenía dos paños desplazados por una transformación repetida. Se toman
// las dos vistas de Chihuahua y una de Abasolo contra la planta nativa.
const vistas64=['R-002/P02','R-002/P01a','S0137'].map((camara,i)=>{
  const vista=candidatos.get('A3-08').find(c=>c.camara===camara)
  assert(vista,camara+' sin línea de vista a 64')
  return {...vista,heading:i===2?270:0}
})
candidatos.set('A3-08',vistas64)

// El recinto 12 carece de paño vertical. Se encuadra su plano de suelo en vez
// de adjudicarle una fachada basándose en la posición anterior a la demolición.
const lote=abiertos.find(v=>v.id==='B1-03')
assert.equal(lote.walls.length,0)
const [lx,lz]=assignments.find(a=>a.buildingId===lote.id).pointLocal
assert(puntoEnAnillo([lx,lz],lote.points))
for(const c of navegables) {
  const [x,z]=local(c.modelo),d=Math.hypot(lx-x,lz-z)
  if(d<=0||d>40)continue
  const heading=redondea(azimut(lx-x,lz-z),3)
  const pitch=redondea(Math.atan2(.11-altura,d)/rad,3)
  candidatos.get(lote.id).push({camara:c.id,heading,pitch,arco:null,distanciaM:d,citada:false})
}
function prioridad(a,b) {
  const ca=ids.get(a.camara),cb=ids.get(b.camara)
  return Number(b.citada)-Number(a.citada)||Number(!!cb.pano)-Number(!!ca.pano)||
    Number(!!ca.sustitucionM)-Number(!!cb.sustitucionM)||
    Number(!!ca.modelo.desvioM)-Number(!!cb.modelo.desvioM)||b.arco-a.arco||a.distanciaM-b.distanciaM
}
function seleccionar(b,edificio) {
  const seleccion=[],usadas=new Set()
  for(const v of edificio==='A3-08'?vistas64:candidatos.get(edificio).sort(prioridad)){
    const c=ids.get(v.camara),clave=c.pano??[c.lat,c.lng].join(',')
    if(usadas.has(clave))continue
    const centro=objetivo(c,v.heading,v.pitch)
    if(centro?.id!==edificio)continue
    seleccion.push({...v,pitch:v.pitch??0,distanciaM:centro.distanciaM})
    usadas.add(clave)
    if(seleccion.length===3)break
  }
  const [preferida,...alternativas]=seleccion
  assert(preferida,'Sin rayo directo para '+edificio)
  return {cuadra:b.id,ordinal:b.displayNumber,numero:numbers[edificio],edificio,
    ...(abiertos.some(l=>l.id===edificio)?{recintoAbierto:true}:{}),
    ...preferida,alternativas,referencias:[...(referencias.get(edificio)??[])]}
}
const bloques=[...blocks].sort((a,b)=>a.id===b.id?0:a.id==='C18'?-1:b.id==='C18'?1:
  a.id==='C24'?-1:b.id==='C24'?1:a.displayNumber-b.displayNumber)
const unidades=bloques.flatMap(b=>b.buildingIds.map(id=>seleccionar(b,id)))
assert.equal(unidades.find(u=>u.numero===124).camara,piloto)
assert.equal(unidades.find(u=>u.numero===64).camara,'R-002/P02')
assert.equal(new Set(unidades.map(u=>u.numero)).size,139)
assert(unidades.every(u=>Number.isInteger(u.numero)&&ids.get(u.camara).modelo))
// Repetir cada dirección sobre las mallas 3D, respetando sus caras visibles.
// El corte horizontal puede incluir el reverso de una superficie con una sola
// cara. El raycaster decide los octantes publicados en las dos versiones.
const octantes=c=>direcciones.map(h=>numbers[objetivo(c,h)?.id]??null)
let rectificaciones=0,cambios=0
for(const c of navegables) {
  const base=octantes(c)
  rectificaciones+=base.filter((id,i)=>id!==c.octantes[i]).length
  c.octantes=base
}
const mejora=montarArquitectura(world,R)
assert(mejora.chihuahua,'No se pudo corregir la transformación del frente de 64')
assert(mejora.torreon,'No se pudo aplicar la revisión del torreón de C22')
world.updateMatrixWorld(true)
mallas.length=0
world.traverseVisible(obj=>{
  if(!obj.isMesh||!obj.geometry?.attributes.position)return
  mallas.push(obj)
  if(!propietarios.has(obj))propietarios.set(obj,obj.userData.arquitecturaPAC??null)
})
const centroMejora=objetivo(original,original.heading)
assert.equal(centroMejora.id,'C3-09')
for(const c of navegables) {
  const actual=octantes(c)
  const n=actual.filter((id,i)=>id!==c.octantes[i]).length
  if(n)c.octantesMejora=actual
  cambios+=n
}
for(const u of unidades)for(const vista of [u,...u.alternativas]){
  const c=ids.get(vista.camara)
  const impacto=objetivo(c,vista.heading,vista.pitch)
  if(vista.heading!==redondea(vista.heading,1)||vista.pitch!==redondea(vista.pitch,1)){
    const pantalla=objetivo(c,redondea(vista.heading,1),redondea(vista.pitch,1))
    assert.equal(pantalla?.id,u.edificio,'El redondeo de pantalla pierde '+u.edificio)
  }
  assert.equal(impacto?.id,u.edificio,'Revisar vista '+vista.camara+' al activar la arquitectura')
  if(impacto.distanciaM!==vista.distanciaM)vista.distanciaMejoraM=impacto.distanciaM
}
const conteo=grupo=>{
  const filas=camaras.filter(c=>c.id.startsWith(grupo))
  return {encuadres:filas.length,ambas:filas.filter(c=>c.cobertura==='ambas').length,
    soloPanorama:filas.filter(c=>c.cobertura==='soloPanorama').length,
    soloModelo:filas.filter(c=>c.cobertura==='soloModelo').length,sinPar:filas.filter(c=>c.cobertura==='sinPar').length,
    idsPanorama:new Set(filas.filter(c=>c.pano).map(c=>c.pano)).size,
    idsConModelo:new Set(filas.filter(c=>c.pano&&c.modelo).map(c=>c.pano)).size}
}
const resumen={rutas:conteo('R-'),sitios:conteo('S'),miradas:conteo('P'),total:conteo(''),
  idsConMesEnPAC:fuentesHistoricas.filter(t=>t.anclas.length).length,
  idsHistoricosAdicionales:fuentesHistoricas.filter(t=>!t.anclas.length).length,
  cuadras:blocks.length,unidades:unidades.length,rayosHorizontales:navegables.length*N,
  octantesPorVersion:navegables.length*direcciones.length,rectificaciones,cambios,
  encuadresUnidad:unidades.reduce((s,u)=>s+1+u.alternativas.length,0),
  conId:unidades.filter(u=>ids.get(u.camara).pano).length,conCita:unidades.filter(u=>u.citada).length,
  conReferencias:unidades.filter(u=>u.referencias.length).length,
  conAlternativa:unidades.filter(u=>u.alternativas.length).length}
assert.equal(unidades.flatMap(u=>[u,...u.alternativas]).filter(u=>u.ajusteDesde).length,correcciones.length)
assert.equal(resumen.conId,139)
assert.equal(resumen.encuadresUnidad,414)
assert.equal(resumen.conAlternativa,138)
assert.equal(resumen.total.idsConModelo,445)
const registro={v:1,piloto,pilotoOrdinal,resumen,
  sha256Archivo360:catalogoSha.digest('hex'),
  comprobacion:{original:{cuadra:'C18',ordinal:33,numero:124,x:redondea(x,4),z:redondea(z,4),
    heading:original.heading,centro,centroMejora,inspeccion:inspeccion.heading,
    laminaHistorica:{heading:207,pitch:0,roll:0,fov:70,ancho:780,alto:490,alturaEstimada:2.5},
    ficha:{x:ficha.x,z:ficha.z,heading:ficha.heading,desvioM:redondea(Math.hypot(x-ficha.x,z-ficha.z))}},
    ordinal:{cuadra:'C24',ordinal:18,interior:true,separacionM:redondea(distancia(original,ordinal))}},
  convenciones:{latLng:'Ancla WGS84 del proyecto. No mide el centro óptico de Google.',
    heading:'Grados desde norte, giro horario',pitch:'Grados positivos hacia arriba',
    fov:'Horizontal en grados',altura:'Ojo virtual sobre cota de referencia, en metros. Altura real sin medir.',
    horizonte:'Giro lateral solicitado en grados. Nivel físico desconocido.',
    fecha:'Mes documentado por ID o por estación en fuentesHistoricas. null si desconocido.',
    pano:'ID documentado para consulta, sin garantía de disponibilidad actual. Sitios por radio de 12 m.',
    archivo:'ID histórico original en red.json. No identifica una licencia de redistribución.',
    modelo:'Posición navegable y desplazamiento desde el ancla, en metros. null si no navegable.',
    octantes:'Primer registro en la malla a la altura del ojo. null sin atribución a una unidad.',
    octantesMejora:'Solo cuando hay diferencias al montar la arquitectura nueva. Sin propuesta urbana.',
    direcciones,pasoAngular:paso,alcanceM:185,
    citada:'La ficha del modelo menciona el archivo. No confirma visibilidad en la fotografía.',
    arco:'Grados de la mayor franja continua del barrido horizontal inicial. null para suelo.',
    ajusteDesde:'Centro de partida a corregir por oclusión en la malla móvil.',
    distanciaM:'Distancia al primer impacto del rayo central 3D. Sin medición de campo.',
    distanciaMejoraM:'Se indica cuando cambia la distancia al activar la arquitectura nueva.',
    proposito:'Plan de comprobación. Sin dictamen de semejanza fotográfica.'},
  fuentesHistoricas,fuentes:Object.fromEntries(Object.keys(hashes).sort().map(k=>[k,hashes[k]])),camaras,unidades}
const texto=JSON.stringify(registro)+'\n'
if(process.argv.includes('--escribir'))await writeFile(salida,texto)
else if(await readFile(salida,'utf8')!==texto)throw Error('Registro desactualizado. Revisar cambios y regenerar con --escribir.')
console.log(JSON.stringify(resumen,null,2))
