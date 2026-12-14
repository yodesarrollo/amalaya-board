// node scripts/pruebas-pac-lote50.mjs
// Ejecuta en CPU los constructores reales de la escena del visor. No llama al renderizador de GPU.
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {loadWorld} from './sidewalk-real/load-world.mjs'
import {montarArquitectura} from '../public/levantamiento/arquitectura-pac.js'
import {cerrarBanquetasWebGL} from '../public/levantamiento/suelo-pac.js'
import {readFileSync} from 'node:fs'
import {caras as abrir,cara} from '../public/recorrido/calle-ligera.js'
import {mejorarFachadas} from '../public/levantamiento/arquitectura-pac.js'
import {cerrarBanquetas} from '../public/levantamiento/suelo-pac.js'
import {loteMovil,loteWebGL} from '../public/levantamiento/lote50.js'
import {completarMovil,completarWebGL} from '../public/levantamiento/lote253.js'
import {cierreMovil,cierreWebGL} from "../public/levantamiento/lote100.js"
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const hash=s=>createHash('sha256').update(s).digest('hex')
const fails=[]
const check=(test,msg)=>{if(!test)fails.push(msg)}
const cercano=(x,y,eps=1e-5)=>Math.abs(x-y)<=eps
const {world,R}=await loadWorld({optimized:true})
const objetos=()=>{const all=[];world.traverse(o=>all.push(o));return all}
const referencias=world.userData.navigationColliders.slice()
const colliders=()=>hash(JSON.stringify(world.userData.navigationColliders))
const inicial=colliders()
const previo=montarArquitectura(world,R)
const cantos=cerrarBanquetasWebGL(world,R)
world.updateMatrixWorld(true)
check(previo.torreon&&cantos>0,'Montaje previo incompleto')
const intermedio=colliders()
const antes=objetos()
const estados=new Map(antes.map(o=>[o,{visible:o.visible,range:o.geometry&&{...o.geometry.drawRange},parent:o.parent}]))
const torres=antes.filter(o=>o.isMesh&&o.userData.arquitecturaPAC==='C3-03')
if(torres.length!==1)throw Error('Falta el torreón o está duplicado')
const torre=torres[0],vertices=torre.geometry.attributes.position.array.slice()
const fachadas=antes.filter(o=>o.isMesh&&o.parent?.userData?.study?.id==='OB-01')
const plataforma=antes.find(o=>{
 if(o.name!=='Superficies agrupadas para vista territorial'||o.geometry?.index?.count!==72)return false
 const p=o.geometry.attributes.position
 return p.count===48&&cercano(p.getX(24),-53.64649)&&cercano(p.getY(24),.195)&&cercano(p.getZ(28),33.51159)
})
const inicios=plataforma?.geometry.index.array.slice()
const apoyo=plataforma?.geometry.attributes.position.array.slice()
if(plataforma){
 check(inicios.slice(0,36).every(x=>x<24)&&inicios.slice(36).every(x=>x>=24),'La plataforma y el arranque comparten índices')
 const y=j=>Math.round(apoyo[j*3+1]*1000)
 for(let i=0;i<48;i++)check((i<24?[50,150]:[150,195]).includes(y(i)),'Cota de plataforma o junta inesperada')
}
const cerramiento=fachadas.filter(o=>/^Cerramiento blanco|^Remate real del cerramiento|^Arranque del muro/.test(o.name))
check(cerramiento.length===(plataforma?2:3),'Cantidad inesperada de piezas visibles de OB-01')
loteWebGL(world,R)
world.updateMatrixWorld(true)
const despues=objetos(),final=colliders()
const visibles=new Set()
world.traverseVisible(o=>visibles.add(o))
const nuevas=despues.filter(o=>!estados.has(o))
const activadas=antes.filter(o=>!estados.get(o).visible&&o.visible)
const ocultas=antes.filter(o=>estados.get(o).visible&&!o.visible)
const recortadas=antes.filter(o=>o.geometry&&Object.entries(estados.get(o).range).some(([k,v])=>o.geometry.drawRange[k]!==v))
check(!activadas.length,'Se activaron piezas ocultas')
check(ocultas.length===cerramiento.length&&ocultas.every(o=>cerramiento.includes(o)),'Ocultaciones distintas de OB-01')
check(antes.every(o=>o.parent===estados.get(o).parent),'Alguna pieza se retiró de la escena original')
check(recortadas.every(o=>o===plataforma),'Cambió otro rango de dibujo')
if(plataforma){
 const {attributes,index,drawRange}=plataforma.geometry
 const cantidad=Math.min(index.count-drawRange.start,drawRange.count)
 check(visibles.has(plataforma)&&cantidad===36&&drawRange.start===0,'El arranque fusionado debe retirarse conservando 12 caras de plataforma')
 check(inicios.slice(0,36).every((x,i)=>index.getX(i)===x)&&apoyo.slice(0,72).every((x,i)=>attributes.position.array[i]===x),'Se alteró la plataforma')
}
check(referencias.length>0&&referencias.length===world.userData.navigationColliders.length&&referencias.every((r,i)=>r===world.userData.navigationColliders[i]),'Se sustituyeron colisionadores')
check(inicial===intermedio&&intermedio===final,'Cambió la geometría de los colisionadores')
const esperado=['cantera','comercios','estacionamiento','mural','plaza','portales','vias']
check(JSON.stringify(nuevas.map(o=>o.userData.lote50).sort())===JSON.stringify(esperado),'Conjunto incorrecto de grupos del lote')
const caras={}
function validar(o,nombre){
 const {position:p,normal:n,color:c}=o.geometry.attributes
 check(visibles.has(o)&&o.isMesh&&o.material.isMeshStandardMaterial&&o.material.vertexColors&&o.material.side===2,nombre+' visibilidad o material')
 check(!o.geometry.index&&p.count>0&&p.count%3===0&&n?.count===p.count&&c?.count===p.count,nombre+' atributos')
 check([p,n,c].every(a=>a?.array.every(Number.isFinite)),nombre+' coordenada no finita')
 check(c.array.every(x=>x>=0&&x<=1),nombre+' color fuera del dominio lineal')
 let malas=0,areaMin=Infinity,malasNormales=0
 for(let i=0;i<p.count;i+=3){
  const a=new R.Vector3().fromBufferAttribute(p,i)
  const b=new R.Vector3().fromBufferAttribute(p,i+1).sub(a)
  const c=new R.Vector3().fromBufferAttribute(p,i+2).sub(a)
  const dir=b.cross(c),area=dir.length()*.5
  areaMin=Math.min(area,areaMin)
  if(!(area>1e-10))malas++
  dir.normalize()
  for(let k=0;k<3;k++)if(!cercano(dir.dot(new R.Vector3().fromBufferAttribute(n,i+k)),1,1e-4))malasNormales++
 }
 check(!malas&&!malasNormales,nombre+' caras degeneradas o normales inválidas')
 caras[nombre]={n:p.count/3,malas,malasNormales,areaMin}
}
for(const o of nuevas)validar(o,o.userData.lote50)
validar(torre,'torreon')
const actual=torre.geometry.attributes.position.array
let yAntes=-Infinity,yDespues=-Infinity,errores=0,modificados=0
for(let i=0;i<vertices.length;i++){
 const base=vertices[i],esperado=i%3===1&&base>1.05?1.05+(base-1.05)*4.1/4.6:base
 if(i%3===1){
  yAntes=Math.max(yAntes,base);yDespues=Math.max(yDespues,actual[i])
  if(base!==actual[i])modificados++
 }
 if(actual[i]!==Math.fround(esperado))errores++
}
check(!errores&&cercano(yAntes,5.65)&&cercano(yDespues,5.15),'Transformación errónea de torreón')
console.log(JSON.stringify({cantos,caras,ocultas:ocultas.map(o=>o.name),recortadas:recortadas.map(o=>o.name),
 plataforma:plataforma&&{indices:plataforma.geometry.index.count,rango:plataforma.geometry.drawRange},
 torre:{yAntes,yDespues,modificados,errores},colisionadores:{n:referencias.length,inicial,intermedio,final},fails},null,2))

const raiz='public/levantamiento/modelo-ligero'
const modelo=JSON.parse(readFileSync(raiz+'.json'))
const bin=readFileSync(raiz+'-movil.bin')
check(hash(bin)===modelo.mobile.sha256,'El binario móvil cambió')
const movil=abrir(modelo,bin)
mejorarFachadas(movil,cara,modelo)
cerrarBanquetas(movil,cara)
const hilos=[]
check(loteMovil(movil,cara,modelo,(...e)=>hilos.push(e))===36,'La reja no sustituyó la sección de OB-01')
check(hilos.length>50&&hilos.every(([a,b,d])=>d>0&&[...a,...b].every(Number.isFinite)),'Tendido o malla no válidos')
const lotes=new Set()
for(const f of movil)if(f.lote50){
 lotes.add(f.lote50)
 check([...f.a,...f.b,...f.d,f.rgb].every(Number.isFinite)&&Math.hypot(f.nx,f.ny,f.nz)>1e-10,'Cara móvil no válida en '+f.lote50)
}
check(lotes.size===8&&esperado.every(id=>lotes.has(id))&&lotes.has('torreon'),'Grupos ausentes en móvil')
console.log('Móvil',movil.length,'caras y',hilos.length,'tramos finos.')
if(fails.length)throw Error(fails.slice(0,6).join(', '))

// El lote nuevo actúa tras #188. La escena y el binario son los de producción.
const grupos100=['acceso','azul','comercios','mural','obra','plaza','sur']
cierreWebGL(world,R)
visibles.clear()
world.traverseVisible(o=>visibles.add(o))
const extra=objetos().filter(o=>o.userData.lote100)
check(JSON.stringify(extra.map(o=>o.userData.lote100).sort())===JSON.stringify(grupos100),'Grupos del lote 100 en WebGL')
for(const o of extra)validar(o,'100-'+o.userData.lote100)
check(colliders()===inicial&&referencias.every((r,i)=>r===world.userData.navigationColliders[i]),'Cambios de colisión en las 100 vistas')
const antes100=movil.length
cierreMovil(movil,cara,modelo,hilos)
const presentes=new Set()
for(const t of movil)if(t.lote100){
 presentes.add(t.lote100)
 check([...t.a,...t.b,...t.d,t.rgb].every(Number.isFinite)&&Math.hypot(t.nx,t.ny,t.nz)>1e-10,'Cara móvil no válida en '+t.lote100)
}
check(grupos100.every(g=>presentes.has(g))&&presentes.size===7,'Grupos del lote 100 en móvil')
check(hilos.every(([a,b,d,k])=>d>0&&[...a,...b,d,k].every(Number.isFinite)),'Trazos no válidos en el lote 100')
console.log('PAC 100',JSON.stringify({grupos:grupos100.map(g=>[g,caras['100-'+g].n]),antes100,movil:movil.length,hilos:hilos.length,colisionadores:referencias.length,sha:colliders(),fails}))
if(fails.length)throw Error(fails.slice(0,6).join(', '))

// Ampliación desde la toma 101. Comprobar ambos motores y las colisiones heredadas.
const grupos253=['cafe','cruce','merceria','oeste','oriente','plaza','super']
completarWebGL(world,R)
visibles.clear()
world.traverseVisible(o=>visibles.add(o))
const nuevos=objetos().filter(o=>o.userData.lote253)
check(JSON.stringify(nuevos.map(o=>o.userData.lote253).sort())===JSON.stringify(grupos253),'Grupos del lote 253 en WebGL')
for(const o of nuevos)validar(o,'253-'+o.userData.lote253)
check(colliders()===inicial&&referencias.every((r,i)=>r===world.userData.navigationColliders[i]),'Cambios de colisión en la extensión hasta 253')
// El patio es visible al retirar 22 triángulos y volver a cerrar su perímetro.
// La malla de planta de A3-08 sólo conserva 10 caras nativas en el visor.
const patio=world.getObjectByName('Planta física · A3-08')
check(patio?.geometry?.index?.count===30,'El patio de A3-08 no se abrió en la caminata')
const antes253=movil.length
completarMovil(movil,cara,modelo,hilos)
// De los 368 triángulos del alzado repuesto, los 20 de la primera cortina
// quedan en sus coordenadas. Los otros 348 se sustituyen junto con la esquina.
const cortina=movil.filter(t=>t.arquitecturaPAC==='A3-08')
check(cortina.length===20&&cortina.every(t=>[0x95816b,0xaaa08f].includes(t.rgb)),
 'La fachada de A3-08 sigue atravesando el patio en móvil o se perdió su primera cortina')
const sectores=new Set()
for(const t of movil)if(t.lote253){
 sectores.add(t.lote253)
 check([...t.a,...t.b,...t.d,t.rgb].every(Number.isFinite)&&Math.hypot(t.nx,t.ny,t.nz)>1e-10,'Cara móvil no válida en '+t.lote253)
}
check(grupos253.every(g=>sectores.has(g))&&sectores.size===7,'Grupos del lote 253 en móvil')
check(hilos.every(([a,b,d,k])=>d>0&&[...a,...b,d,k].every(Number.isFinite)),'Trazos no válidos en el lote 253')
console.log('PAC 253',JSON.stringify({grupos:grupos253.map(g=>[g,caras['253-'+g]?.n]),antes253,movil:movil.length,hilos:hilos.length,colisionadores:referencias.length,sha:colliders(),fails}))
if(fails.length)throw Error(fails.slice(0,6).join(', '))
