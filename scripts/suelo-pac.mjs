// node scripts/suelo-pac.mjs [--piloto]     Sin escritura ni transformación del modelo.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import * as R from 'three'
import {apoyoP14} from '../public/levantamiento/poste-p14.js'
import {tapaP14,cerrarBanquetas,cerrarBanquetasWebGL,acabadoSuelo} from '../public/levantamiento/suelo-pac.js'
import {VISUAL_FIT} from '../public/levantamiento/ajuste-visual-data.js'
import {PARAMENTO_SIDEWALKS} from '../public/levantamiento/paramento-sidewalks.js'
import {SHEET_PLANS} from '../public/levantamiento/sheet-plan-data.js'
import {expandFacePages} from '../public/levantamiento/delta-caras-v1.js'
import {CRUCES} from '../public/levantamiento/urbano-cruces.js'

const leer=nombre=>fs.readFileSync(new URL('../public/'+nombre,import.meta.url))
const sha=buf=>createHash('sha256').update(buf).digest('hex')
const piloto=process.argv.includes('--piloto')
const estudiar=id=>!piloto||id==='C18'||id==='C22'
const ruta=JSON.parse(leer('recorrido/rutas.json')).rutas.find(r=>r.id==='R-001')
const punto=ruta.puntos.find(p=>p.orden===14)
assert.equal(punto.id,'ywXPe_aoOm7HUa9l5NTdfg')
const x=(punto.lng+110.9547151)*97200,z=(29.076115-punto.lat)*110950
const norte=SHEET_PLANS.find(p=>p.id==='C3-09').points.slice(0,2)
const rumbos=norte.map(([a,b])=>180+Math.atan2(x-a,b-z)*180/Math.PI)
assert(Math.min(...rumbos)<215.5&&Math.max(...rumbos)>215.5)
const superficies=VISUAL_FIT.surfaces.map(s=>({...s,...PARAMENTO_SIDEWALKS.find(c=>c.id===s.id)}))
const banquetas=superficies.filter(s=>s.kind==='sidewalk')
assert.equal(banquetas.length,33)
const escena=new R.Scene(),registro={},dueño=new Map()
const redondo=(p,ligero)=>[p[0],p[2]].map(v=>ligero?Math.round(Math.fround(v)/.05):Math.fround(v))
const clave=(a,b,ligero)=>[redondo(a,ligero),redondo(b,ligero)].sort().join('|')
const inicial=sha(JSON.stringify(superficies))
for(const s of superficies){
  const xyz=[]
  for(let k=0;k<s.triangles.length;k+=2)
    xyz.push(s.triangles[k],s.elevations?.[k/2]??s.elevation,s.triangles[k+1])
  if(s.kind==='sidewalk'){
    registro[s.id]={webgl:0,movil:0,previos:s.curbEdges?.length||0}
    for(let i=0;i<xyz.length;i+=9)for(let j=0;j<9;j+=3){
      const a=xyz.slice(i+j,i+j+3),h=i+(j+3)%9,b=xyz.slice(h,h+3)
      for(const ligero of [true,false])dueño.set(clave(a,b,ligero),s.id)
    }
  }
  if(!estudiar(s.id)&&s.kind!=='road')continue
  const g=new R.BufferGeometry()
  g.setAttribute('position',new R.Float32BufferAttribute(xyz,3))
  const mesh=new R.Mesh(g,new R.MeshStandardMaterial())
  mesh.name=s.id
  mesh.userData.visualFit={id:s.id,kind:s.kind}
  escena.add(mesh)
}
const {palette,scale,mobile,triangles,actualTriangles}=JSON.parse(leer('levantamiento/modelo-ligero.json'))
const entrada=leer('levantamiento/modelo-ligero-movil.bin')
const datos=new DataView(expandFacePages(entrada,triangles,mobile.pages).buffer)
const cara=(a,b,d,rgb,urbano)=>({a,b,d,rgb,urbano})
const faces=[]
for(let i=0;i<actualTriangles*20;i+=20){
  const pos=k=>[k,k+2,k+4].map(j=>datos.getInt16(i+j,true)*scale)
  const rgb=parseInt(palette[datos.getUint16(i+18,true)].slice(1),16)
  const a=pos(0),b=pos(6),d=pos(12)
  if(piloto&&rgb!==0x636665&&!estudiar(dueño.get(clave(a,b,true))))continue
  faces.push(cara(a,b,d,rgb,false))
}
const antes=faces.length
const t0=performance.now(),webgl=cerrarBanquetasWebGL(escena,R)
const t1=performance.now(),movil=cerrarBanquetas(faces,cara),t2=performance.now()
const geo=escena.getObjectByName('vial').children.at(-1).geometry
assert.equal(geo.attributes.position.count,6*webgl)
const poste=faces.filter(t=>t.posteP14)
assert.equal(faces.length,antes+2*movil+poste.length)
assert(poste.length>0)
const luminarias=escena.getObjectByName('vial').children.filter(t=>t.userData.posteP14)
assert.equal(luminarias.length,1)
const triPoste={webgl:luminarias[0].geometry.attributes.position.count/3,movil:poste.length}
assert.equal(cerrarBanquetasWebGL(escena,R),0)
assert.equal(cerrarBanquetas(faces,cara),0)
const adyacentes=[],pares=new Map()
for(const ligero of [false,true]){
  const conjunto=new Set()
  for(let i=0;i<(ligero?movil:webgl);i++){
    const puntos=ligero?[faces[antes+2*i],faces[antes+2*i+1]].flatMap(t=>[t.a,t.b,t.d]):
      Array.from({length:6},(_,j)=>new R.Vector3().fromBufferAttribute(geo.attributes.position,6*i+j).toArray())
    const [a,b,c,d,e,f]=puntos
    const k=clave(a,b,ligero),id=dueño.get(k)
    assert(id&&id!=='C08','Guarnición ajena o duplicada '+id+' '+k)
    assert(!conjunto.has(k))
    conjunto.add(k)
    registro[id][ligero?'movil':'webgl']++
    const par=clave(a,b,true)
    pares.set(par,(pares.get(par)||0)+1)
    assert.deepEqual(a,d)
    assert.deepEqual(c,e)
    for(const [p,q] of [[a,f],[b,c]]){
      assert(p[0]===q[0]&&p[2]===q[2],'La cara amplió el contorno')
      assert(Math.abs(p[1]-(ligero?.10:.09))<1e-6)
      assert(Math.abs(q[1]-(ligero?.05:.025))<1e-6)
    }
    adyacentes.push({a,b,ligero})
  }
}
// Las alas de la rampa empiezan a +0.13 hacia la calzada y llegan a +0.82.
// Ninguna pared vertical puede invadir ese intervalo en el ancho de rampa.
for(const [ax,az,bx,bz] of CRUCES){
  const l=Math.hypot(bx-ax,bz-az)
  if(l<=5)continue
  for(const [x,z,u,v] of [[ax,az,bx,bz],[bx,bz,ax,az]]){
    const c=(u-x)/l,s=(v-z)/l
    for(const {a,b} of adyacentes){
      const coord=p=>[(p[0]-x)*c+(p[2]-z)*s,(p[2]-z)*c-(p[0]-x)*s]
      const [i,j]=coord(a),[h,k]=coord(b)
      let min=0,max=1
      for(const [a0,a1,f0,f1] of [[i,h,.13,.82],[j,k,-.98,.98]]){
        if(a0===a1){if(a0<f0||a0>f1)min=2;continue}
        const p=(f0-a0)/(a1-a0),q=(f1-a0)/(a1-a0)
        min=Math.max(min,Math.min(p,q))
        max=Math.min(max,Math.max(p,q))
      }
      assert(min>max,'Interferencia en rampa '+[x,z,a,b])
    }
  }
}
assert.equal(pares.size,webgl)
for(const [k,n] of pares)assert.equal(n,2,'Los motores difieren en la arista '+k)
assert.equal(sha(JSON.stringify(superficies)),inicial)
for(const [id,r] of Object.entries(registro)){
  if(id==='C08'||!estudiar(id))continue
  assert(r.webgl>0&&r.movil>0,'Sin borde comprobable '+id)
}
for(const [rgb,y] of [[0xc7bfaa,.1],[0xa9a18b,.05],[0xc4beb0,.1]]){
  assert.equal(acabadoSuelo(rgb,0,3.2,0,2,false,0),1)
  assert.equal(acabadoSuelo(rgb,0,y,0,40,false,0),1)
  assert(acabadoSuelo(rgb,0,y,0,1,false,0)<.8)
}
// P14, píxeles de referencia en la proyección equirectangular de 2048 × 1024.
// Se calcula una escala visual local con el pie de la luminaria como control.
// Esta proyección no presupone conocer la altura de la cámara de Google.
const rad=Math.PI/1024
const alturaAparente=Math.hypot(x-apoyoP14.x,z-apoyoP14.z)*Math.tan((604-512)*rad)
const alcance=alturaAparente/Math.tan((636-512)*rad)
const radio=alcance*Math.sin(31*rad)
assert(Math.hypot(x-alcance*Math.sin(88*rad)-tapaP14.x,z+alcance*Math.cos(88*rad)-tapaP14.z)<.003)
assert(Math.abs(tapaP14.r-radio)<.001)
assert.equal(tapaP14.estado,'estimada')
const en=(x,z,a,b,c)=>{
  const k=(p,q)=>(q[0]-p[0])*(z-p[2])-(q[2]-p[2])*(x-p[0])
  const l=k(a,b),m=k(b,c),n=k(c,a)
  return Math.max(l,m,n)<=0||Math.min(l,m,n)>=0
}
const cerca=faces.slice(0,antes).filter(t=>t.rgb===0xc7bfaa&&dueño.get(clave(t.a,t.b,true))==='C22')
const c22=escena.getObjectByName('C22').geometry.attributes.position
const caras=[]
for(let i=0;i<c22.count;i+=3)caras.push([0,1,2].map(j=>[c22.getX(i+j),0,c22.getZ(i+j)]))
let apoyos=0
for(let i=0;i<128;i++)for(const r of [0,.5,1]){
  const a=i*Math.PI/64
  const u=tapaP14.x+tapaP14.r*r*Math.cos(a),v=tapaP14.z+tapaP14.r*r*Math.sin(a)
  assert(cerca.some(t=>en(u,v,t.a,t.b,t.d)), 'Fuera de banqueta móvil')
  assert(caras.some(t=>en(u,v,...t)), 'Fuera de banqueta WebGL')
  apoyos++
}
assert(acabadoSuelo(0xc7bfaa,tapaP14.x,.10,tapaP14.z,5,false,0)<.7)
assert.notEqual(acabadoSuelo(0x636665,25.4,.05,16.4,3,false,0),1)
assert.equal(acabadoSuelo(0x636665,25.4,.05,23,3,false,0),1)
assert(acabadoSuelo(0xc7bfaa,137.8,.10,-46.8,3,false,0)<.85)
const js=leer('levantamiento/suelo-pac.js')
console.log(JSON.stringify({piloto,punto,x,z,rumbos,webgl,movil,pares:pares.size,triPoste,tapaP14,apoyos,
  ms:{webgl:+(t1-t0).toFixed(2),movil:+(t2-t1).toFixed(2)},bytes:js.length,gzip:gzipSync(js).length,
  superficiesSHA:inicial,binarioSHA:sha(entrada),cantos:piloto?{C18:registro.C18,C22:registro.C22}:registro},null,2))
