// Envolventes externas al catálogo de 139 unidades. Las cotas y el ritmo
// de las fachadas son orientativos. No se alteran inventario ni navegación.
import {detalleAzotea,matiz as modular} from './entorno-azoteas.js'
import {frenteGarcia,pasajeGarcia} from './alzados-garcia.js'
import {poniente} from './poniente.js'
import {tehuantepec} from './tehuantepec.js'
import {guerrero} from './guerrero.js'
import {parque} from './parque.js'
import {arista} from './arista.js'
import {paliza} from './paliza.js'
import {rosa} from './rosa.js'
import {frenteAllende,emitirPatios} from './parqueo.js'
import {escuela} from './escuela-leona-vicario.js'
import {cubiertaCongreso,anexosCongreso} from './congreso-anexos.js'
import {cuerpos} from './entorno-datos.js'
import {azoteaHito,frenteHito,catedral as volumenCatedral} from './entorno-hitos.js'

const matices=[0x9a513a,0x335d61,0x506557,0x805844,0xc18a46,0x485a6a,0x804043]
// Aplanados estimados en las series que repiten los tonos de inventario.
// Las referencias particulares y la piedra de los hitos conservan su color.
const genericos=new Set([0xddd3c2,0xcec0a8,0xd5c8b3,0xe2d9ca,0xcbbba0,0xd9cebc,0xd6c8b5,0xd2c0a4,0xdccfbb])
const estucos=[0xdbb991,0xead9bf,0xd6997a,0xe7d8c6,0xbecac2,0xf3e8d3,0xe3be85,0xd0bfb3,0xe2cdbc,0xbbcfce,0xdda388,0xf4e1c4,0xcebd9c]
const cal=0xf3e6ce,hierro=0x313a40,vidrio=0x58767c

// Coordenadas propias de cada frente. El eje +Z sale hacia la calle.
// El eje +X sigue el borde del anillo, ordenado en sentido horario en XZ.
function plano(emitir,x,z,X,Z){
 const ancho=Math.hypot(X-x,Z-z),u=(X-x)/ancho,v=(Z-z)/ancho
 const punto=([s,y,d])=>[x+s*u-d*v,y,z+s*v+d*u]
 const tri=(a,b,c,k)=>emitir(punto(a),punto(b),punto(c),k)
 function quad(a,b,c,d,k){
  const A=punto(a),B=punto(b),C=punto(c),D=punto(d)
  emitir(A,B,C,k)
  emitir(A,C,D,k)
 }
 function rect(l,b,r,t,d,k){
  if(r-l>.0001&&t-b>.0001)quad([l,b,d],[r,b,d],[r,t,d],[l,t,d],k)
 }
 // Una caja abierta por detrás. La pared ya cierra el sexto lado.
 function caja(l,b,r,t,d,e,k){
  rect(l,b,r,t,e,k)
  quad([l,b,d],[l,b,e],[l,t,e],[l,t,d],k)
  quad([r,b,e],[r,b,d],[r,t,d],[r,t,e],k)
  quad([l,t,e],[r,t,e],[r,t,d],[l,t,d],k)
  quad([l,b,d],[r,b,d],[r,b,e],[l,b,e],modular(k,.7))
 }
 return {ancho,tri,quad,rect,caja,punto}
}

// Toldo inclinado anclado al dintel y rematado con un faldón. Relieve
// máximo de 52 cm en el frente principal y sin apoyos sobre la acera.
function toldo({quad,rect,tri,ligero},l,r,y,acento){
 const d=.52
 quad([l,y,d],[r,y,d],[r,y+.26,0],[l,y+.26,0],modular(acento,1.14))
 rect(l,y-.14,r,y,d,acento)
 if(ligero)return
 for(const x of [l,r])tri([x,y,d],[x,y,0],[x,y+.26,0],modular(acento,.68))
 rect(l,y-.14,r,y-.104,d+.012,cal)
}

function alzado(p,clase,semilla){
 const {ancho:w,base,alto,tono,rect,quad,caja,nombre,ligero}=p
 const comercial=/Mercado|Comercio|comercial|Coppel|Café|Farmacia|Parisina|Terraza|Modatelas|China Loa|Zazueta/i.test(nombre)
 const publico=/Estatal|Congreso|ISAP|Tribunal|Edificio Plaza|SIDUR|Escuela|Museo|Auditorio/.test(nombre)
 const acento=matices[(semilla>>>3)%matices.length]
 const principal=clase===3, acceso=principal||comercial
 const h=alto-base
 const niveles=h>=9.8&&!comercial?3:h>=6.1&&(!comercial||h>7.1)?2:1
 const comercio=comercial||(!publico&&semilla%3===1&&h<7.3)
 // Zócalo, pretil continuo y remate. No abrir vanos en muros colindantes.
 const fondo=alto-.38
 const zoclo=modular(tono,.63)
 if(clase<2||w<2.3){
  rect(0,base,w,alto,0,tono)
  if(clase>0&&w>1){
   rect(0,base,w,base+.45,.018,zoclo)
   rect(0,fondo,w,alto-.16,.018,modular(tono,.76))
  }
  return
 }
 const n=Math.min(14,Math.max(1,Math.round(w/(publico?3.45:comercio?4.25:3.65))))
 const ritmo=w/n,dy=(fondo-base)/niveles
 const puerta=semilla%n
 const ornamento=principal||publico
 const conToldos=principal&&comercio&&dy>=3.35&&(semilla%5!==2||/Mercado|Guerrero/.test(nombre))
 const cantera=!comercio&&ornamento&&semilla%3===2
 const marco=cantera?modular(acento,1.22):cal
 // Dintel y zócalo corridos. Compartir cada machón entre dos vanos
 // evita multiplicar el coste de un muro por la cantidad de ventanas.
 if(ligero)rect(0,base,w,fondo,0,tono)
 if(!acceso)rect(0,base,w,base+.30,.019,zoclo)
 for(let piso=0;piso<niveles;piso++){
  const y=base+piso*dy,techo=y+dy
  const tienda=comercio&&piso===0&&acceso
  const t=y+Math.min(dy-.42,dy*.81,tienda?3.45:2.72)
  let anterior=0
  if(!ligero)rect(0,t,w,techo,0,tono)
  for(let i=0;i<n;i++){
   const abre=acceso&&piso===0&&i===puerta
   const x=i*ritmo,X=x+ritmo,c=(x+X)*.5
   const radio=Math.min(ritmo*(tienda?.397:.323),tienda?2.48:abre?.87:publico?1.04:.59+semilla%4*.084)
   const l=c-radio,r=c+radio
   const b=y+(abre?.05:tienda?.36:Math.min(1.04,dy*.32))
   const d=ligero?0:tienda?-.21:-.145
   if(tienda&&conToldos)toldo(p,x+.115,X-.115,t+.07,acento)
   const cierre=abre?(comercio?hierro:modular(acento,.64)):tienda?vidrio:modular(vidrio,.72+(i+piso+semilla)%4*.09)
   if(abre){
    rect(0,y,l,y+.30,.019,zoclo)
    rect(r,y,w,y+.30,.019,zoclo)
   }
   if(ligero){
    rect(l,b,r,t,.036,cierre)
    if(ornamento)rect(l-.09,t,r+.09,t+.14,.04,marco)
    continue
   }
   rect(anterior,y,l,t,0,tono)
   anterior=r
   if(i===n-1)rect(r,y,w,t,0,tono)
   rect(l,y,r,b,0,tono)
   // Dos reflejos separados por el travesaño, sin coplanares.
   const tragaluz=ornamento||tienda
   if(tragaluz){
    rect(l,b,r,t-.34,d,cierre)
    rect(l,t-.34,r,t,d,abre&&!tienda?0x48585a:0x779195)
   }else rect(l,b,r,t,d,cierre)
   const lateral=modular(tono,.71)
   quad([l,b,0],[l,b,d],[l,t,d],[l,t,0],lateral)
   quad([r,b,d],[r,b,0],[r,t,0],[r,t,d],lateral)
   quad([l,t,0],[r,t,0],[r,t,d],[l,t,d],modular(tono,.49))
   quad([l,b,d],[r,b,d],[r,b,0],[l,b,0],cal)
   if(!abre||tienda)rect(c-.033,b,c+.033,t,d+.016,hierro)
   if(tragaluz)rect(l,t-.37,r,t-.298,d+.02,hierro)
   if(abre&&tienda){
    rect(l+.11,b+.16,r-.11,t-.43,d+.028,modular(vidrio,.87))
    rect(c-.045,b+.13,c+.045,t-.42,d+.053,hierro)
    rect(c+.12,b+.95,c+.165,b+1.39,d+.07,cal)
   }
   if(abre&&!tienda){
    const eje=c+radio*.08
    rect(l+.12,b+.17,r-.12,b+.76,d+.016,acento)
    rect(l+.12,b+.85,eje-.035,t-.51,d+.016,acento)
    rect(eje+.035,b+.85,r-.12,t-.51,d+.016,acento)
    rect(r-.22,b+.86,r-.175,b+1.19,d+.033,cal)
   }
   if(ornamento||tienda){
    rect(l-.106,b,l,t+.06,.024,marco)
    rect(r,b,r+.106,t+.06,.024,marco)
    rect(l-.106,t,r+.106,t+.157,.032,marco)
    if(cantera)rect(l-.156,t+.157,r+.156,t+.23,.064,cal)
    if(!abre)rect(l-.126,b-.08,r+.126,b,.053,cal)
    if(tienda){
     for(let a=l+.92;a<r-.25;a+=1.05)rect(a,b,a+.055,t-.37,d+.011,hierro)
    }else if(!piso&&!abre&&semilla%3===0){
     for(let a=l+.14;a<r;a+=.21)rect(a,b,a+.025,t,.008,hierro)
    }
   }
  }
  if(piso>0)rect(0,y,w,y+.136,.029,modular(tono,.77))
 }
 rect(0,fondo,w,alto,0,tono)
 const moldura=comercio?acento:publico?cal:modular(tono,1.07)
 if(ligero)rect(0,fondo,w,alto-.11,.044,moldura)
 else{
  rect(0,fondo-.13,w,fondo+.02,.022,modular(tono,.56))
  caja(0,fondo,w,alto-.135,0,.145,moldura)
  if(comercio&&acceso&&!conToldos){
   const y=base+Math.min(dy*.81,3.45)+.24
   caja(.09,y,w-.09,y+.135,0,.36,acento)
  }
 }
}

// Tejabanes y pasos cubiertos. El canto y los apoyos son estimados.
// Conservar abierto el nivel peatonal, incluido el piso de las plazas.
function techumbre({pts,techo,base,alto,tono},emitir){
 const superior=pts.map(([x,z])=>[x,alto,z])
 const inferior=pts.map(([x,z])=>[x,base,z])
 for(let i=0;i<techo.length;i+=3){
  const a=techo[i],b=techo[i+1],c=techo[i+2]
  emitir(superior[c],superior[b],superior[a],tono)
  emitir(inferior[a],inferior[b],inferior[c],modular(tono,.68))
 }
 for(let i=0;i<pts.length;i++){
  const p=plano(emitir,...pts[i],...pts[(i+1)%pts.length])
  const L=p.ancho
  p.rect(0,base,L,alto-.09,0,modular(tono,.75))
  p.rect(0,alto-.09,L,alto,0,modular(tono,1.06))
  // Las caras largas reciben apoyos interiores intermedios. Cada
  // esquina corresponde sólo al comienzo de uno de los tramos.
  const n=Math.max(1,Math.ceil(L/8))
  for(let j=0;j<n;j++){
   const s=.22+j*(L-.44)/n
   p.caja(s-.074,0,s+.074,base,-.30,-.15,0x585b56)
   p.rect(s-.074,0,s+.074,base,-.30,0x484d48)
  }
 }
}

const zona=cuerpos.map(([id,nombre,base,alto,tono,xy,techo,frentes])=>{
 const pts=[]
 for(let i=0;i<xy.length;i+=2)pts.push([xy[i]/100,xy[i+1]/100])
 const x=pts.map(p=>p[0]),z=pts.map(p=>p[1])
 return {id,nombre,base,alto,tono,pts,techo,frentes,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)}
})

const jambaGarcia=zona.find(f=>f.id==='C47-17').pts[4]
export function emitirEntorno(tri,{ligero:reducir=false,incluirPatios=false,incluirHitos=false,incluirMercado=false,incluirCatedral=false,centro,radio=Infinity}={}){
 if(incluirPatios)emitirPatios(tri,centro)
 for(const f of zona){
  const {id,nombre,base,alto:cota,tono,pts,techo,frentes}=f
  // La balaustrada de Yáñez ocupa el último tramo sobre la losa.
  const alto=id==='REV-C42-03'?cota-1.12:cota
  if(centro&&(f.x0>centro[0]+radio||f.x1<centro[0]-radio||f.z0>centro[1]+radio||f.z1<centro[1]-radio))continue
  // Distinguir jambas y persianas a pie de calle, conservando el perfil
  // ligero para el horizonte y la vista general del polígono.
  const ligero=reducir&&(!centro||Math.hypot(Math.max(f.x0-centro[0],0,centro[0]-f.x1),Math.max(f.z0-centro[1],0,centro[1]-f.z1))>68)
  const catedral=id.includes('-catedral-'),mercado=id.startsWith('OLA-A-C41-H')
  if(catedral&&!incluirHitos&&!incluirCatedral)continue
  const kiosco=id.endsWith('-kiosco')
  const nuevo=!mercado||incluirHitos||incluirMercado
  const semilla=Array.from(id).reduce((v,l)=>(Math.imul(v,31)+l.charCodeAt(0))>>>0,0)
  const emitir=(a,b,c,k)=>tri(a,b,c,k,id)
  if(parque(f,emitir))continue
  if(cubiertaCongreso(f,emitir))continue
  if((id.startsWith('AER-')||id==='REV-C08-01')&&base>0){techumbre(f,emitir);continue}
  if(id==='C47-16')pasajeGarcia(plano(emitir,...pts[1],...jambaGarcia),ligero)
  if(catedral&&volumenCatedral({id,pts,base,alto,tono,ligero,emitir}))continue
  // Bajar la losa y cerrar el pretil hacia el interior para que la cubierta
  // sea legible en la vista de conjunto, sin aumentar la cota de la huella.
  const singular=mercado||catedral||kiosco||id.startsWith('OLA-A-C39-H')||/^ola_c-C(?:64|67)-palacio-/.test(id)
  const acabado=!singular&&genericos.has(tono)?estucos[semilla%estucos.length]:tono
  const techoPropio=id==='C47-17'||nuevo&&azoteaHito({id,pts,base,alto,tono,ligero,emitir})
  const azotea=!techoPropio&&!ligero&&nuevo&&!mercado&&!catedral&&!kiosco
  const y=alto-(azotea?.21:0)
  const cubierta=pts.map(([x,z])=>[x,y,z])
  const colorTecho=kiosco?0x406658:modular(tono,.85+semilla%5*.03)
  const resuelta=techoPropio||(!singular&&detalleAzotea({pts,techo,semilla,tono,y,alto,ligero,emitir}))
  if(nuevo&&!resuelta)for(let i=0;i<techo.length;i+=3){
   const [a,b,c]=[cubierta[techo[i]],cubierta[techo[i+1]],cubierta[techo[i+2]]]
   emitir(c,b,a,colorTecho)
   if(kiosco)emitir(...[c,b,a].map(([x,,z])=>[x,base,z]),0xad9070)
  }
  for(let i=0;i<pts.length;i++){
   const [x,z]=pts[i],[X,Z]=pts[(i+1)%pts.length],clase=+frentes[i]
   const p=plano(emitir,x,z,X,Z)
   const {ancho:w,rect,quad}=p
   if(azotea){
    quad([0,alto,.035],[w,alto,.035],[w,alto,-.115],[0,alto,-.115],modular(tono,1.11))
    rect(0,y,w,alto,-.115,modular(tono,.68))
   }
   if(kiosco)rect(0,0,w,base,0,0x957455)
   const fachada={...p,indice:i,clase,id,nombre,base,alto,nuevo,ligero,tono:acabado,techoPropio,frente:clase>=2}
   // Fachada cilíndrica en Comonfort. Evita una puerta en cada tramo.
   if(id.startsWith('AER-C54-')&&pts.length===24){
    rect(0,0,w,.58,0,modular(tono,.62))
    rect(0,.58,w,alto-1.04,0,tono)
    rect(0,alto-1.04,w,alto-.46,0,modular(tono,.53))
    rect(0,alto-.46,w,alto,0,modular(tono,1.07))
    continue
   }
   if(frenteAllende(fachada))continue
   if(poniente(fachada,pts,emitir)||tehuantepec(fachada,pts,emitir))continue
   if(guerrero(fachada,pts,emitir)||arista(fachada,pts,emitir))continue
   if(paliza(fachada,pts,emitir)||rosa(fachada,pts,emitir))continue
   if(escuela(fachada,pts,emitir))continue
   if(anexosCongreso(fachada,pts,emitir))continue
   if(frenteGarcia(fachada,pts,emitir))continue
   if(frenteHito(fachada)){
    if(nuevo&&!kiosco&&!fachada.muroPropio)rect(0,base,w,alto,0,tono)
   }else if(catedral||mercado){
    if(nuevo)rect(0,base,w,alto,0,tono)
   }else alzado(fachada,clase,semilla)
  }
 }
}
