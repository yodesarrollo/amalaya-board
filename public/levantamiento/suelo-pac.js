// Las juntas y el tono son una interpretación gráfica, no un levantamiento.
// Módulos comunes a los dos motores. Eje de Juan Álvarez según SENDERO.
import {posteP14} from './poste-p14.js'
import {SENDERO} from './urbano-cruces.js'
const dx=SENDERO[2]-SENDERO[0],dz=SENDERO[3]-SENDERO[1],longitud=Math.hypot(dx,dz)
export const ejeAndador=[dx/longitud,dz/longitud]
export const ejeLosa=[1/Math.hypot(1,.106),-.106/Math.hypot(1,.106)]
export const losa=1.65,largo=.40,ancho=.20
const unit=x=>Math.max(0,Math.min(x,1))
const junta=x=>Math.abs(x-Math.round(x))

// Huella plana, sin volumen. Centro y radio de presentación estimados
// por proyección local desde P14. Prueba y límites en docs/SUELO-PAC.md.
export const tapaP14=Object.freeze({x:176.56,z:11.416,r:.445,estado:'estimada',frente:'C22'})
function tapa(x,z,q,moving){
  const dx=x-tapaP14.x,dz=z-tapaP14.z
  if(Math.abs(dx)>.49||Math.abs(dz)>.49)return 1
  const r=Math.sqrt(dx*dx+dz*dz)/tapaP14.r
  const aro=unit(1-Math.abs(r-.91)*23)
  const relieve=!moving&&q<9&&r<.83?unit(1-Math.abs(junta(16*(dx-dz))+junta(16*(dx+dz))-.25)*6):0
  return 1-unit((1-r)*22)*(.50-.14*aro-.09*relieve)
}

// El color coincide con la paleta ya iluminada de generar-vista-ligera.
// Acotar la cota evita aplicar acabados de suelo a techos o fachadas.
export function acabadoSuelo(rgb,x,y,z,q,moving,irregular){
  // R-001 P04–P06. Pieza central oscura, con márgenes lisos de rodadura.
  // Se desvanece hacia los extremos, donde la foto deja de dar respaldo.
  if(rgb===0x636665&&Math.abs(y-.05)<.001){
    const v=z+.08*x-19.16
    if(x< -32||x>41||Math.abs(v)>1.68||q>20)return 1
    const u=x-.08*z
    const celda=((Math.floor(u*5)*83+Math.floor(v*5)*149)&255)/255-.5
    const radio=.006+q*q*(moving?.0009:.00037)
    const d=Math.min(junta(u*5),junta(v*5))*.20
    const trama=celda*.15-.36*unit(1-d/radio)*(.006/radio)
    const mezcla=unit(Math.min((x+32)/5,(41-x)/6,(1.68-Math.abs(v))/.13))
    return 1+mezcla*(.075+trama*unit(1.6-q/10))*unit(2-q/10)
  }
  // R-002 P03/P04. La franja clara de terreno suelto está al norte.
  if(x>116&&x<154&&z< -44&&z> -54&&((rgb===0xc7bfaa&&Math.abs(y-.1)<.001)||
     (rgb===0x85847e&&Math.abs(y)<.001))){
    const v=z+.045*x
    const tierra=unit(Math.min((x-116)/3,(154-x)/4,(v+47)/2,(-39.8-v)*2))
    if(tierra>0)return 1+tierra*((rgb===0xc7bfaa?-.25:.07)+.0011*irregular)
  }
  const paseo=rgb===0xc4beb0&&Math.abs(y-.10)<.001||rgb===0xa9a18b&&Math.abs(y-.05)<.001
  const acera=rgb===0xc7bfaa&&Math.abs(y-.10)<.001
  // Pavimento claro entre las dos franjas de C22. Sólo se tiñe el
  // plano de fondo, bajo la luminaria documentada en P13 y P14.
  const plaza=rgb===0x85847e&&Math.abs(y)<.001&&x>168&&x<180&&z>10&&z<19
  if(plaza){
    const mezcla=unit(Math.min((x-168)*.5,(180-x)*.5,z-10,(19-z)*.5))
    return 1+.29*mezcla
  }
  if(!(acera||paseo)||q>22)return 1
  const eje=rgb===0xc4beb0?ejeAndador:ejeLosa
  const v=(z*eje[0]-x*eje[1])/(paseo?ancho:losa)
  const u=(x*eje[0]+z*eje[1])/(paseo?largo:losa)+(paseo?(Math.floor(v)&1)*.5:0)
  const celda=((Math.floor(u)*83+Math.floor(v)*149)&255)/255-.5
  const mm=(paseo?.006:.009),radio=mm+q*q*(moving?.00098:.00044)
  const distancia=Math.min(junta(u)*(paseo?largo:losa),junta(v)*(paseo?ancho:losa))
  const borde=unit(1-distancia/radio)*(mm/radio)
  const grado=1+(celda*(paseo?.135:.069)-.31*borde+irregular*.0001)*unit(1.5-q/(paseo?9:14))
  return acera?grado*tapa(x,z,q,moving):grado
}

// Aristas exteriores de la triangulación, sin diagonales internas.
// Se mantienen los vértices originales incluso en el LOD de 5 cm.
function clave(a,b){
  return a[0]<b[0]||a[0]===b[0]&&a[2]<b[2] ?
    a[0]+','+a[2]+'|'+b[0]+','+b[2] : b[0]+','+b[2]+'|'+a[0]+','+a[2]
}
function arista(set,a,b){
  const k=clave(a,b)
  if(!set.delete(k))set.set(k,[a,b])
}
function borde(set,a,b,c){
  // El mismo corte que generar-vista-ligera excluye las caras casi
  // colineales. En C23 una de ellas duplicaría un tramo de 0.616 m.
  if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))<.005)return
  arista(set,a,b)
  arista(set,b,c)
  arista(set,c,a)
}

// La calzada y la banqueta están separadas por 2 cm en el modelo de
// ajuste visual. En el móvil cada extremo puede redondear hasta media celda.
// No continuar por la cara de los predios, rampas ni pasos al mismo nivel.
function cerrar(vial,aceras,existentes,emitir,movil){
  // Índice espacial transitorio. La cara debe estar dentro de una única
  // arista de calzada, con tolerancia sólo para el redondeo de los extremos.
  const celda=x=>Math.floor(x/12)
  const tol=movil?.092:.021
  const tramos=new Map()
  for(const [a,b] of vial.values()){
    const x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z)
    if(l<.5)continue
    const tramo={a,l,c:x/l,s:z/l}
    const margen=2*tol
    const x1=celda(Math.max(a[0],b[0])+margen),z1=celda(Math.max(a[2],b[2])+margen)
    for(let i=celda(Math.min(a[0],b[0])-margen);i<=x1;i++){
      for(let j=celda(Math.min(a[2],b[2])-margen);j<=z1;j++){
        const k=i+','+j
        if(!tramos.has(k))tramos.set(k,[])
        tramos.get(k).push(tramo)
      }
    }
  }
  let n=0
  for(const [k,[p,q]] of aceras){
    if(existentes.has(k)||Math.hypot(q[0]-p[0],q[2]-p[2])<.5)continue
    const cerca=tramos.get(celda(p[0])+','+celda(p[2]))
    if(!cerca)continue
    for(const {a,l,c,s} of cerca){
      const x=p[0]-a[0],z=p[2]-a[2]
      if(Math.abs(x*s-z*c)>tol)continue
      const u=q[0]-a[0],v=q[2]-a[2]
      if(Math.abs(u*s-v*c)>tol)continue
      const i=x*c+z*s,j=u*c+v*s
      if(Math.min(i,j)<-tol||Math.max(i,j)>l+tol)continue
      // Cerrar sólo el espesor bajo la losa. No se mueve el límite XZ.
      const bajoP=[p[0],a[1],p[2]],bajoQ=[q[0],a[1],q[2]]
      emitir(p,q,bajoQ)
      emitir(p,bajoQ,bajoP)
      n++
      break
    }
  }
  return n
}

export function cerrarBanquetas(faces,cara,precalculo){
  // El postbuild verifica los índices contra las caras generadas abajo.
  // La malla móvil usa y=.05 para la calzada y y=.10 en las aceras.
  if(precalculo){
    const vertice=i=>{
      const t=faces[Math.floor(i/3)]
      return i%3===0?t.a:i%3===1?t.b:t.d
    }
    const {indices,poste}=precalculo
    for(let i=0;i<indices.length;i+=2){
      const p=vertice(indices[i]),q=vertice(indices[i+1])
      const bajoP=[p[0],.05,p[2]],bajoQ=[q[0],.05,q[2]]
      faces.push(cara(p,q,bajoQ,0x97938a,true),cara(p,bajoQ,bajoP,0x97938a,true))
    }
    if(poste)agregarPoste(faces,cara)
    return indices.length/2
  }
  const vial=new Map(),aceras=new Map(),existentes=new Set()
  for(const t of faces){
    if(t.a[1]!==.05&&t.a[1]!==.1)continue
    const {a,b,d,rgb}=t
    if(a[1]===.05&&b[1]===.05&&d[1]===.05&&rgb===0x636665)borde(vial,a,b,d)
    else if(a[1]===.1&&b[1]===.1&&d[1]===.1&&rgb===0xc7bfaa)borde(aceras,a,b,d)
    else if(Math.min(a[1],b[1],d[1])===.05&&Math.max(a[1],b[1],d[1])===.1){
      existentes.add(clave(a,b));existentes.add(clave(b,d));existentes.add(clave(d,a))
    }
  }
  const n=cerrar(vial,aceras,existentes,(a,b,c)=>faces.push(cara(a,b,c,0x97938a,true)),true)
  if(n&&[...aceras.values()].some(([a,b])=>frenteP14(a,b)))agregarPoste(faces,cara)
  return n
}
function agregarPoste(faces,cara){
  posteP14((a,b,c,rgb)=>{
    const t=cara(a,b,c,rgb,true)
    t.posteP14=true
    faces.push(t)
  },true)
}

// Las dos caras largas del primer plano pertenecen a la banqueta
// recortada de C22. Evitar montar el poste en ensayos de otra cuadra.
function frenteP14(a,b){
  if((a[0]-tapaP14.x)*(b[0]-tapaP14.x)>=0)return false
  const z=a[2]+(b[2]-a[2])*(tapaP14.x-a[0])/(b[0]-a[0])
  return Math.abs(z-tapaP14.z)<.6
}

function luminaria(vial,R){
  const xyz=[],rgb=[]
  const color=vial.material.color.clone()
  posteP14((a,b,c,tinte)=>{
    xyz.push(...a,...b,...c)
    color.setHex(tinte)
    for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b)
  })
  const g=new vial.geometry.constructor(),attr=vial.geometry.attributes.position.constructor
  g.setAttribute('position',new attr(xyz,3))
  g.setAttribute('color',new attr(rgb,3))
  g.computeVertexNormals()
  const mat=vial.material.clone()
  mat.color.set('#ffffff');mat.side=2;mat.vertexColors=true
  const poste=new R.Mesh(g,mat)
  poste.castShadow=poste.receiveShadow=true
  poste.name='Luminaria P13/P14 · posición y dimensiones estimadas'
  poste.userData.approximate=true
  poste.userData.posteP14=true
  vial.add(poste)
}

export function cerrarBanquetasWebGL(scene,R){
  let vialMesh
  const vial=new Map(),aceras=new Map()
  scene.traverse(o=>{
    const fit=o.userData?.visualFit
    if(!o.isMesh||!fit||fit.id==='C08')return // C08 ya contiene su propia guarnición.
    const set=fit.kind==='road'?vial:fit.kind==='sidewalk'?aceras:null
    if(!set)return
    if(fit.kind==='road')vialMesh=o
    const {index,attributes:{position:p}}=o.geometry
    const punto=i=>{
      const j=index?index.getX(i):i
      return [p.getX(j),p.getY(j),p.getZ(j)]
    }
    for(let i=0;i<(index?.count??p.count);i+=3)borde(set,punto(i),punto(i+1),punto(i+2))
  })
  if(!vialMesh||vialMesh.userData.cantoPAC)return 0
  const xyz=[]
  const n=cerrar(vial,aceras,new Set(),(a,b,c)=>xyz.push(...a,...b,...c),false)
  if(!n)return 0
  const g=new vialMesh.geometry.constructor(),attr=vialMesh.geometry.attributes.position.constructor
  g.setAttribute('position',new attr(xyz,3))
  g.computeVertexNormals()
  const mat=vialMesh.material.clone()
  mat.color.set('#a9a59b');mat.side=2
  const mesh=new R.Mesh(g,mat)
  mesh.receiveShadow=true
  mesh.name='Cantos de banquetas · espesor del modelo'
  mesh.userData.approximate=true
  if([...aceras.values()].some(([a,b])=>frenteP14(a,b)))luminaria(vialMesh,R)
  vialMesh.add(mesh)
  vialMesh.userData.cantoPAC=true
  return n
}
