import {montarVialidad} from './vialidad-pac.js'
import {esFollaje,materialConHojas,clonarBase} from './follaje-webgl.js'
import {emitirFrentes} from './calle-frentes.js'
import {emitirEntorno} from './entorno-pac.js'
import {cuerpos} from './entorno-datos.js'

// Color lineal en bytes. Oscurecer los encuentros con el suelo.
function almacen(){
 let pos=new Float32Array(4608),col=new Uint8Array(4608),n=0
 function vertice([x,y,z],rgb){
  const luz=y<1.2?.72+.233*y:1
  pos[n]=x;pos[n+1]=y;pos[n+2]=z
  col[n++]=Math.round(rgb[0]*luz)
  col[n++]=Math.round(rgb[1]*luz)
  col[n++]=Math.round(rgb[2]*luz)
 }
 return {
  hojas:[],
  cara(a,b,c,rgb,hex){
   if(esFollaje(hex))this.hojas.push(n/3)
   if(n===pos.length){
    const p=new Float32Array(2*n),k=new Uint8Array(2*n)
    p.set(pos);k.set(col);pos=p;col=k
   }
   vertice(a,rgb);vertice(b,rgb);vertice(c,rgb)
  },
  geometria(G,A){
   const g=new G()
   g.setAttribute('position',new A(pos.subarray(0,n),3))
   g.computeVertexNormals()
   // computeVertexNormals crea un BufferAttribute nativo del Three de la escena.
   const Attr=g.attributes.normal.constructor
   g.setAttribute('color',new Attr(col.slice(0,n),3,true))
   g.computeBoundingSphere()
   return g
  }
 }
}

// Proyección auxiliar sobre la calle según el sol (-130,190,100).
function sombras(G,A,Mesh,material){
 const pos=[]
 for(const [id,,base,h,,xy] of cuerpos){
  if(base>0||id.includes('catedral')||id.includes('palacio-mun'))continue
  const dx=h*130/190,dz=-h*100/190
  for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
   const x=xy[j]/100,z=xy[j+1]/100,X=xy[i]/100,Z=xy[i+1]/100
   if((X-x)*dz-(Z-z)*dx<=0)continue
   const y=.105
   pos.push(x,y,z,X,y,Z,X+dx,y,Z+dz,x,y,z,X+dx,y,Z+dz,x+dx,y,z+dz)
  }
 }
 const g=new G()
 g.setAttribute('position',new A(pos,3))
 g.computeVertexNormals()
 const m=material.clone()
 m.color.setHex(0x22293c)
 m.transparent=true
 m.vertexColors=false
 m.opacity=.27
 m.depthWrite=false
 m.side=2
 m.forceSinglePass=true
 const sombra=new Mesh(g,m)
 sombra.name='Entorno · sombras orientativas'
 sombra.userData.alzadoPAC='sombras'
 return sombra
}

// Grano en coordenadas locales, filtrado según la distancia.
function acabadoMapa(shader){
 const vary='varying vec3 alzadoPos; varying vec3 alzadoNormal;\n'
 shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   alzadoPos = position;
   alzadoNormal = abs(normal);
 `)
 shader.fragmentShader=vary+`
   float veta(vec2 p){
     vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
     a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z)-.5;
   }
   float estuco(vec2 p){
     vec2 i=floor(p),a=fract(p);
     a=a*a*(3.-2.*a);
     return mix(mix(veta(i),veta(i+vec2(1.,0.)),a.x),
                mix(veta(i+vec2(0.,1.)),veta(i+1.),a.x),a.y);
   }
 `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 m=alzadoNormal.y>.7?alzadoPos.xz:(alzadoNormal.x>alzadoNormal.z?alzadoPos.zy:alzadoPos.xy);
   float px=length(fwidth(m));
   float cerca=1.-smoothstep(.08,.45,px);
   float fino=1.-smoothstep(.035,.11,px);
   float patina=estuco(.71*m)*.17+estuco(m*2.8)*.15*cerca+veta(floor(m*14.))*.16*fino;
   vec3 c=diffuseColor.rgb;
   float vidrio=step(c.r*1.35,c.b)*step(.04,c.b)*step(.85,alzadoNormal.x+alzadoNormal.z);
   float cielo=smoothstep(.38,2.76,mod(alzadoPos.y,3.42));
   diffuseColor.rgb=c*(1.+patina*(1.-vidrio)) + vidrio*vec3(.028,.051,.083)*(.28+cielo);
 `)
}

// Una malla por cuadra. Los lotes con hojas comparten el material con recorte.
export function montarAlzados(scene,{incluirCatedral=false,plantilla,DataTexture}={}){
 if(scene.userData.entornoPAC)return true
 let muestra=plantilla,mercado
 scene.traverse(o=>{
  if(o.isMesh&&o.userData?.lote253)muestra=o
  if(o.userData?.arquitecturaPAC==='C41')mercado=o
 })
 if(!muestra)return false
 const G=muestra.geometry.constructor,A=muestra.geometry.attributes.position.constructor
 const Mesh=muestra.constructor,material=clonarBase(muestra.material),rgb=material.color.clone()
 if(incluirCatedral)material.onBeforeCompile=acabadoMapa
 const aplicar=materialConHojas(scene,material,DataTexture)
 const lotes=new Map(),colores=new Map()
 let anterior,lote
 const guardar=(a,b,c,k,id)=>{
  if(id!==anterior){
   const cuadra=id.match(/C\d\d/)?.[0]||'PAC'
   if(!lotes.has(cuadra))lotes.set(cuadra,almacen())
   lote=lotes.get(cuadra)
   anterior=id
  }
  let color=colores.get(k)
  if(!color){
   rgb.setHex(k)
   color=[rgb.r*255,rgb.g*255,rgb.b*255]
   colores.set(k,color)
  }
  lote.cara(a,b,c,color,k)
 }
 emitirEntorno(guardar,{incluirMercado:true,incluirCatedral})
 emitirFrentes(guardar)
 const mallas=[]
 for(const [cuadra,datos] of lotes){
  const g=datos.geometria(G,A)
  const m=new Mesh(g,aplicar(g,datos.hojas))
  m.name='Entorno · '+cuadra+' · fachadas estimadas'
  m.userData.alzadoPAC=cuadra
  m.castShadow=m.receiveShadow=true
  mallas.push(m)
 }
 if(incluirCatedral)mallas.push(sombras(G,A,Mesh,material))
 // La nave con faldones sustituye al prisma de reserva.
 if(mercado){
  mercado.removeFromParent()
  mercado.geometry.dispose()
  mercado.material.dispose()
 }
 scene.add(...mallas)
 // En la caminata el suelo ya está disponible. El mapa lo carga después.
 if(!incluirCatedral)montarVialidad(scene)
 scene.userData.entornoPAC=true
 return true
}
