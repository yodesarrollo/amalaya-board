import {corregirC24,reponerC24} from './arquitectura-pac-c24.js'
// Ajuste de presentación. Las cotas pertenecen al modelo de referencia.
// El torreón de C22 es una hipótesis reversible, no un cambio de deslinde.
import {frentes,total,version} from './arquitectura-pac-datos.js'
import {hitos} from './arquitectura-pac-hitos.js'
import {relieve} from './arquitectura-pac-relieve.js'

const azul=0x327fb5
const retorno=r=>r[0]==='C3-09'&&r[2]===169&&r[3]===37.5
const colorMuro=r=>retorno(r)?azul:r[8]
const porUnidad=new Map()
for(const row of frentes){
 if(!porUnidad.has(row[0]))porUnidad.set(row[0],[])
 porUnidad.get(row[0]).push(row)
}

function tono(hex,f){
 return (Math.round((hex>>16)*f)<<16)|(Math.round(((hex>>8)&255)*f)<<8)|Math.round((hex&255)*f)
}

function vanoMovil(r,tri){
 const [id,,x,z,X,Z,base,h,,bays]=r,l=Math.hypot(X-x,Z-z),ux=(X-x)/l,uz=(Z-z)/l
 const wall=colorMuro(r)
 // Empatar los extremos y las losas con la cuadrícula de 5 cm del móvil.
 // En el interior del paño se conserva la posición no cuantizada del hueco.
 const q=v=>Math.round(v*20)/20
 function p(a,y,d=0){
  const end=a===0||a===l
  const u=x+a*ux-d*uz,v=z+a*uz+d*ux
  return [end?q(u):u,y===0||y===h?q(y+base):y+base,end?q(v):v]
 }
 const panel=(a,b,c,d,color)=>{tri(a,b,c,color,id);tri(a,c,d,color,id)}
 function rect(x0,y0,x1,y1,c,d=0){
  if(x1>x0&&y1>y0)panel(p(x0,y0,d),p(x1,y0,d),p(x1,y1,d),p(x0,y1,d),c)
 }
 let last=0
 for(const [axis,w,b,height,fill] of bays){
  const left=axis-w/2,right=axis+w/2,top=b+height
  rect(last,0,left,h,wall)
  rect(left,0,right,b,wall)
  rect(left,top,right,h,wall)
  // Cierre, dos jambas, derrame superior y antepecho del mundo detallado.
  const d=-.125,sides=tono(wall,.79)
  rect(left,b,right,top,fill,d)
  for(const u of [left,right])panel(p(u,b),p(u,b,d),p(u,top,d),p(u,top),sides)
  for(const v of [b,top])panel(p(left,v),p(right,v),p(right,v,d),p(left,v,d),v===top?tono(wall,.61):wall)
  last=right
 }
 rect(last,0,l,h,wall)
}

// Semielipse inscrita en el contorno del torreón anterior, sujeta a su
// encuentro NO. Las escalas satisfacen simultáneamente ambas tangencias de
// la panorámica, por separado para el cuerpo y la terraza. Ver memoria.
export function torreonPAC(tri){
 const verde=0x4f9a5a,crema=0xe4dcc2,piedra=0x86796a,pared=0x86c9c6,mural=0x3a78bf
 const cuerpo=[.69034058,.43718265],vuelo=[.78034618,.63128748]
 const face=(a,b,c,color)=>tri(a,b,c,color,'C3-03')
 function quad(a,b,c,d,color){face(a,b,c,color);face(a,c,d,color)}
 // La sección base de c22-45-data.js arranca en 165.6,12.72.
 // Dos paños rectos y cuatro curvos con los seis arcos ciegos de su ficha.
 function pt(u,y,escala=cuerpo){
  const t=(u-2)*Math.PI/4
  const a=u<2?1.75*u:3.5+2.39*Math.sin(t),b=u<2?0:2.39*(1-Math.cos(t))
  return [165.6+escala[0]*a,y,12.72+escala[1]*b]
 }
 function strip(a,b,lo,hi,color,s=cuerpo){
  quad(pt(a,lo,s),pt(a,hi,s),pt(b,hi,s),pt(b,lo,s),color)
 }
 function cap(s,y,c){
  const o=[165.6,y,12.72+s[1]*2.39]
  for(let j=0;j<24;j++)face(o,pt(j/4,y,s),pt((j+1)/4,y,s),c)
  face(o,pt(6,y,s),[165.6,y,12.72+s[1]*4.78],c)
 }
 // La anchura de los arcos corresponde a las seis bandas de la ficha
 // 45, expresada ahora como fracción del paño al curvar la esquina.
 for(let j=0;j<6;j++){
  const width=j<2?[1.05,1.15][j]/1.75:1.1/Math.hypot(1.69,.7)
  const center=j+.5,half=width/2,trim=j<2?.17/1.75:.17/Math.hypot(1.69,.7)
  const edge=half+trim
  for(const [a,b] of [[j,center-edge],[center+edge,j+1]]){
   strip(a,b,1.05,4.34,pared)
   strip(a,b,.05,.97,verde)
   strip(a,b,.97,1.05,crema)
  }
  for(const sign of [-1,1]){
   const a=center+sign*half,b=center+sign*edge
   strip(a,b,1.05,2.8,crema)
   strip(a,b,.05,.97,verde)
   strip(a,b,.97,1.05,crema)
  }
  const arch=(k,d)=>pt(center-(half+d*trim)*Math.cos(Math.PI*k/10),2.8+(.55+d*.17)*Math.sin(Math.PI*k/10))
  for(let k=0;k<10;k++){
   const a=arch(k,0),b=arch(k+1,0),c=arch(k+1,1),d=arch(k,1)
   const u=center-half*Math.cos(Math.PI*k/10),v=center-half*Math.cos(Math.PI*(k+1)/10)
   const l=center-edge*Math.cos(Math.PI*k/10),r=center-edge*Math.cos(Math.PI*(k+1)/10)
   strip(u,v,.05,.97,verde)
   strip(u,v,.97,1.05,crema)
   quad(pt(u,1.05),a,b,pt(v,1.05),mural)
   quad(a,d,c,b,crema)
   quad(d,pt(l,4.34),pt(r,4.34),c,pared)
  }
 }
 // Techo volado, huecos bajo la banda de piedra y coronamiento.
 for(let j=0;j<24;j++){
  const a=j/4,b=(j+1)/4
  strip(a,b,4.34,4.6,crema,vuelo)
  strip(a,b,5.05,5.545,tono(piedra,[.98,.91,1,.94][j%4]),vuelo)
  strip(a,b,5.545,5.65,0xddd6c2,vuelo)
 }
 // Retornos hasta la medianera en el costado sur.
 for(const [s,lo,hi,c] of [[cuerpo,.05,.97,verde],[cuerpo,.97,4.34,pared],[vuelo,4.34,4.6,crema],[vuelo,5.05,5.545,piedra],[vuelo,5.545,5.65,0xddd6c2]]){
  const a=pt(6,lo,s),b=pt(6,hi,s)
  quad(a,b,[165.6,hi,b[2]],[165.6,lo,a[2]],c)
 }
 // Cerrar los costados sobre la cubierta de menor altura del vecino.
 for(const [s,lo,hi,c] of [[cuerpo,4.05,4.34,pared],[vuelo,4.34,4.6,crema],[vuelo,5.05,5.545,piedra],[vuelo,5.545,5.65,0xddd6c2]]){
  const z=pt(6,lo,s)[2]
  quad(pt(0,lo,s),[165.6,lo,z],[165.6,hi,z],pt(0,hi,s),c)
 }
 cap(vuelo,4.34,0xa69879)
 cap(vuelo,4.6,0xd5d1b9)
 cap(vuelo,5.05,0x62574b)
 cap(vuelo,5.65,0xd5d1b9)
 for(let j=0;j<=6;j++){
  const a=Math.max(j-.05,0),b=Math.min(j+.05,6)
  strip(a,b,4.6,5.05,crema,vuelo)
 }
}

// Segunda reja observada desde P14. Se adapta al ancho y al alto del
// vano poniente existente. El patrón de la oriental es sólo una estimación.
function rejaPoniente(tri){
 const row=porUnidad.get('C3-09').find(r=>r[8]===azul)
 const [,,x,z,X,Z,base,,,bays]=row,l=Math.hypot(X-x,Z-z)
 const [axis,w,b,h]=bays[2]
 const point=(a,y,d)=>[x+((X-x)*a-(Z-z)*d)/l,base+y,z+((Z-z)*a+(X-x)*d)/l]
 const iron=0x131c22
 function ribbon(u,v,t,w,d){
  const a=point(u,v,d),b=point(t,v,d),c=point(t,w,d),e=point(u,w,d)
  tri(a,b,c,iron,'C3-09')
  tri(a,c,e,iron,'C3-09')
 }
 // Reproducir la pauta del constructor de paramentos en el interior del vano.
 for(let u=axis-w/2+.13;u<axis+w/2;u+=.23)ribbon(u-.025,b,u+.025,b+h,-.08)
 for(let y=b+.4;y<b+h;y+=.45)ribbon(axis-w/2,y-.025,axis+w/2,y+.025,-.065)
}

export function dibujarHito(id,tri){
 for(const [cuadra,,base,top,color,points,roof] of hitos){
  if(cuadra!==id)continue
  const ring=y=>points.map(([x,z])=>[x,y,z])
  const lo=ring(base),hi=ring(top)
  for(let j=0;j<lo.length;j++){
   const k=(j+1)%lo.length
   tri(lo[j],hi[j],hi[k],color,id)
   tri(lo[j],hi[k],lo[k],color,id)
  }
  for(const [a,b,c] of roof)tri(hi[a],hi[b],hi[c],color,id)
 }
}

// LOD del cerro. Misma malla de 24 anillos y corte bajo la vivienda 136.
// El color de la roca es interpretativo. Las alturas provienen del visor.
export function cerroPAC(tri){
 const {cx,cz,n,m,edge,ring,cuts,extra,blocks}=relieve
 const pts=ring.map((y,i)=>{
  if(!i)return [cx,y/1000,cz]
  const t=Math.ceil(i/n)/m,[x,z]=edge[(i-1)%n]
  return [cx+t*(x-cx),y/1000,cz+t*(z-cz)]
 })
 let index=0,cut=0
 function emit(a,b,c){
  const grade=.8+.15*Math.min(1,(a[1]+b[1]+c[1])/180)+.045*Math.cos(a[0]*.9+b[2]*.3)
  tri(a,b,c,tono(0x938573,grade),'cerro')
 }
 function face(a,b,c){
  if(index++!==cuts[cut])emit(pts[a],pts[b],pts[c])
  else{
   const ids=blocks[cut++]
   for(let j=0;j<ids.length;j+=3)emit(extra[ids[j]],extra[ids[j+1]],extra[ids[j+2]])
  }
 }
 for(let k=0;k<n;k++)face(0,1+k,1+(k+1)%n)
 for(let i=1;i<m;i++){
  const a=1+(i-1)*n,b=a+n
  for(let k=0;k<n;k++){
   const j=(k+1)%n
   face(a+k,b+k,a+j)
   face(a+j,b+k,b+j)
  }
 }
}

function fondoCerro(mesh){
 const mat=mesh.material.clone()
 mat.fog=false
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
    'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.82,.84,.87),.11+.5*smoothstep(40.,720.,length(vViewPosition)));')
 }
 mat.customProgramCacheKey=()=> 'amalaya-relieve-pac-1'
 mesh.material=mat
}

// Cada lote pertenece al modelo de partida validado por el generador.
// Si cambia el binario, se conserva íntegro hasta regenerar y verificar.
export function mejorarFachadas(faces,cara,m){
 if(m?.version!==version||m.actualTriangles!==total||faces.length!==total)return null
 const omit=new Uint8Array(total),added=[]
 function add(a,b,c,rgb,id){
  const t=cara(a,b,c,rgb,true)
  t.arquitecturaPAC=id
  t.urbano=false
  t.shade=1
  added.push(t)
 }
 for(const r of frentes){
  const indices=r[1]
  for(let i=0;i<indices.length;i+=2)omit.fill(1,indices[i],indices[i]+indices[i+1])
  vanoMovil(r,add)
 }
 // Atribución de generar-vista-ligera --atribucion, filtrada por sección.
 if(version==='d0717097b621'){
  // La franja del retorno continúa con el azul de la esquina. Mantener
  // exactamente la topología y la cuantización del zócalo de la fábrica.
  for(let i=31268;i<31272;i++){
   const {a,b,d}=faces[i]
   add(a,b,d,azul,'C3-09')
   omit[i]=1
  }
  omit.fill(1,40432,40499)
  omit.fill(1,40602,40626)
  omit.fill(1,40644,40681)
  torreonPAC(add)
  reponerC24(omit,add)
 }
 rejaPoniente(add)
 dibujarHito('C41',add)
 dibujarHito('C65',add)
 cerroPAC(add)
 let n=0
 for(let i=0;i<total;i++)if(!omit[i])faces[n++]=faces[i]
 faces.length=n
 for(const t of added)faces.push(t)
 return {retiradas:total-n,nuevas:added.length}
}

const materialesTorre=new Set([0x86c9c6,0x4f9a5a,0xd5d1b9,0xe4dcc2,0x86796a,0xddd6c2,0x3a78bf])
function prepararTorre(mesh,hex){
 if(!materialesTorre.has(hex))return
 const pos=mesh.geometry.attributes.position,keep=[]
 const inSection=i=>pos.getX(i)>=165.5999&&pos.getX(i)<172&&pos.getZ(i)>=12.5&&pos.getZ(i)<=17.7
 for(let i=0;i<pos.count;i+=3)if(!inSection(i)||!inSection(i+1)||!inSection(i+2))keep.push(i,i+1,i+2)
 if(keep.length!==pos.count)return {mesh,keep,removed:(pos.count-keep.length)/3}
}

function detalleTorre(scene,R,parts,mercado){
 // No modificar otra revisión si el empaquetado o la sección cambian.
 if(parts.reduce((n,p)=>n+p.removed,0)!==3392)return false
 const sample=parts[0].mesh
 const G=R?.BufferGeometry||sample.geometry.constructor,A=R?.Float32BufferAttribute||sample.geometry.attributes.position.constructor
 const M=R?.MeshStandardMaterial||sample.material.constructor,Mesh=R?.Mesh||sample.constructor
 function lote(name,id,draw){
  const pos=[],col=[]
  draw((a,b,c,hex)=>{
   pos.push(...a,...b,...c)
   const rgb=sample.material.color.clone().setHex(hex)
   for(let j=0;j<3;j++)col.push(rgb.r,rgb.g,rgb.b)
  })
  const g=new G()
  g.setAttribute('position',new A(new Float32Array(pos),3))
  g.setAttribute('color',new A(new Float32Array(col),3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const mesh=new Mesh(g,new M({color:0xffffff,vertexColors:true,side:2,roughness:.95,metalness:0}))
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.arquitecturaPAC=id
  scene.add(mesh)
 }
 for(const {mesh,keep} of parts){
  if(keep.length)mesh.geometry.setIndex(keep)
  else mesh.visible=false
 }
 lote('Torreón C22 · ajuste visual P13 y P14','C3-03',torreonPAC)
 lote('C18 · reja poniente estimada','C3-09',rejaPoniente)
 // La Catedral del visor WebGL ya cuenta con geometría propia.
 if(!mercado)lote('Mercado Municipal · C41, expansión estimada','C41',tri=>dibujarHito('C41',tri))
 return true
}

// La malla WebGL ya contiene los huecos. Señalar el retorno visible en P14
// y la oclusión ambiental de los bordes interiores, sin duplicar paños.
function acabado(mesh,rows,hex){
 const g=mesh.geometry,p=g.attributes.position
 let rgb
 for(const r of rows){
  const [,,x,z,X,Z,base,h,wall,bays]=r
  const zoclo=hex===0xa59a86&&retorno(r)
  if(hex!==wall&&!zoclo)continue
  const l=Math.hypot(X-x,Z-z),ux=(X-x)/l,uz=(Z-z)/l,paint=retorno(r)
  const tint=mesh.material.color.clone().setHex(colorMuro(r))
  for(let i=0;i<p.count;i+=3){
   const a=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3-x,b=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3-z
   const v=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3-base
   const u=a*ux+b*uz,d=b*ux-a*uz
   if(d<-.221||d>(zoclo?.04:.001)||u<0||u>l||v<0||v>h)continue
   let k=1
   if(d<-.001&&d>-.219){
    for(const [axis,w,y,height] of bays){
     const du=Math.abs(u-axis)
     if(du>w/2+.001||v<y-.001||v>y+height+.001)continue
     if(Math.abs(du-w/2)<.001)k=.58
     else if(Math.abs(v-y-height)<.001)k=.36
    }
   }
   if(!paint&&k===1)continue
   if(!rgb)rgb=new Float32Array(p.count*3).fill(1)
   const original=mesh.material.color
   for(let j=0;j<3;j++){
    rgb[3*(i+j)]=tint.r*k/original.r
    rgb[3*(i+j)+1]=tint.g*k/original.g
    rgb[3*(i+j)+2]=tint.b*k/original.b
   }
  }
 }
 if(!rgb)return false
 const src=mesh.material,mat=src.clone()
 if(Object.hasOwn(src,'onBeforeCompile'))mat.onBeforeCompile=src.onBeforeCompile
 if(Object.hasOwn(src,'customProgramCacheKey'))mat.customProgramCacheKey=src.customProgramCacheKey
 mat.vertexColors=true
 mesh.material=mat
 g.setAttribute('color',new p.constructor(rgb,3))
 return true
}

const montadas=new WeakMap()
export function montarArquitectura(scene,R){
 if(montadas.has(scene))return montadas.get(scene)
 const parts=[],changed=[]
 let mercado=false
 scene.traverse(mesh=>{
  if(/Mercado Municipal/i.test(mesh.name))mercado=true
  if(mesh.name?.startsWith('Cerro de la Campana · superficie numérica')&&mesh.material?.isMeshStandardMaterial)fondoCerro(mesh)
  const g=mesh.geometry,mat=mesh.material
  if(!mesh.isMesh||mesh.isInstancedMesh||!mat?.isMeshStandardMaterial||!g?.attributes?.position||g.index||g.attributes.color)return
  let group=mesh
  while(group&&!group.userData.buildingId)group=group.parent
  const id=group?.userData.buildingId,rows=porUnidad.get(id)
  if(!rows)return
  const hex=mat.color.getHex()
  if(id==='C3-03'){
   const part=prepararTorre(mesh,hex)
   if(part)parts.push(part)
  }
  const trim=id==='C3-09'&&hex===0xa59a86&&mesh.name==='Cuadra · detalle agrupado'
  if((trim||mesh.name==='Paramento · muro y cubierta agrupados')&&acabado(mesh,rows,hex))changed.push(id)
 })
 const report={chihuahua:corregirC24(scene),torreon:detalleTorre(scene,R,parts,mercado),acabados:[...new Set(changed)]}
 montadas.set(scene,report)
 return report
}
