// Envolventes externas al catálogo de 139 unidades. Las cotas y el ritmo
// de las fachadas son orientativos. No se alteran inventario ni navegación.
import {cuerpos} from './entorno-datos.js'
import {frenteHito,catedral as volumenCatedral} from './entorno-hitos.js'

const matices=[0x9a513a,0x335d61,0x506557,0x805844,0xc18a46,0x485a6a,0x804043]
const cal=0xf3e6ce,hierro=0x313a40,vidrio=0x4e666a,sombra=0x252f32
const modular=(c,k)=>[16,8,0].reduce((v,b)=>v|(Math.min(255,Math.round(((c>>b)&255)*k))<<b),0)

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
 return {ancho,tri,quad,rect,caja}
}

function alzado(p,clase,semilla){
 const {ancho:w,base,alto,tono,rect,quad,caja,nombre,ligero}=p
 const comercial=/Mercado|Comercio|comercial|Coppel|Café|Farmacia|Parisina|Terraza|Modatelas|China Loa|Zazueta/i.test(nombre)
 const publico=/Estatal|Congreso|ISAP|Tribunal|Edificio Plaza|SIDUR|Escuela|Museo|Auditorio/.test(nombre)
 const acento=matices[semilla%matices.length]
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
 for(let piso=0;piso<niveles;piso++){
  const y=base+piso*dy,techo=y+dy
  const tienda=comercio&&piso===0&&acceso
  for(let i=0;i<n;i++){
   const abre=acceso&&piso===0&&i===puerta
   const x=i*ritmo,X=x+ritmo,c=(x+X)*.5
   const radio=Math.min(ritmo*(tienda?.397:.323),tienda?2.48:abre?.87:publico?1.04:.59+semilla%4*.084)
   const l=c-radio,r=c+radio
   const b=y+(abre?.05:tienda?.36:Math.min(1.04,dy*.32)),t=y+Math.min(dy-.42,dy*.81,tienda?3.45:2.72)
   const d=ligero?0:tienda?-.21:-.145
   const cierre=abre?(comercio?hierro:modular(acento,.64)):tienda?vidrio:modular(vidrio,.72+(i+piso+semilla)%4*.09)
   if(ligero){
    rect(x,y,X,techo,0,tono)
    rect(l,b,r,t,.036,cierre)
    if(!piso&&!abre)rect(x,y,X,y+.32,.019,zoclo)
    if(ornamento)rect(l-.09,t,r+.09,t+.14,.04,cal)
    continue
   }
   // Dintel, jambas, alféizar y carpintería dentro del hueco real.
   rect(x,y,l,techo,0,tono)
   rect(r,y,X,techo,0,tono)
   rect(l,y,r,b,0,tono)
   rect(l,t,r,techo,0,tono)
   rect(l,b,r,t,d,cierre)
   const lateral=modular(tono,.71)
   quad([l,b,0],[l,b,d],[l,t,d],[l,t,0],lateral)
   quad([r,b,d],[r,b,0],[r,t,0],[r,t,d],lateral)
   quad([l,t,0],[r,t,0],[r,t,d],[l,t,d],modular(tono,.49))
   quad([l,b,d],[r,b,d],[r,b,0],[l,b,0],cal)
   if(!piso){
    if(!abre)rect(x,y,X,y+.3,.015,zoclo)
    else{
     rect(x,y,l,y+.3,.015,zoclo)
     rect(r,y,X,y+.3,.015,zoclo)
    }
   }
   if(!abre||tienda)rect(c-.033,b,c+.033,t,d+.016,hierro)
   rect(l,t-.37,r,t-.298,d+.02,hierro)
   if(abre&&tienda){
    rect(l+.11,b+.16,r-.11,t-.43,d+.028,modular(vidrio,.87))
    rect(c-.045,b+.13,c+.045,t-.42,d+.053,hierro)
    rect(c+.12,b+.95,c+.165,b+1.39,d+.07,cal)
   }
   if(abre&&!tienda){
    rect(l+.12,b+.19,r-.12,t-.51,d+.01,acento)
    rect(r-.22,b+.86,r-.175,b+1.19,d+.033,cal)
   }
   if(ornamento||tienda){
    rect(l-.106,b,l,t+.06,.024,cal)
    rect(r,b,r+.106,t+.06,.024,cal)
    rect(l-.106,t,r+.106,t+.157,.032,cal)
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
  if(comercio&&acceso){
   const y=base+Math.min(dy*.81,3.45)+.24
   caja(.09,y,w-.09,y+.135,0,.36,acento)
  }
 }
}

const zona=cuerpos.map(([id,nombre,base,alto,tono,xy,techo,frentes])=>{
 const pts=[]
 for(let i=0;i<xy.length;i+=2)pts.push([xy[i]/100,xy[i+1]/100])
 const x=pts.map(p=>p[0]),z=pts.map(p=>p[1])
 return {id,nombre,base,alto,tono,pts,techo,frentes,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)}
})

export function emitirEntorno(tri,{ligero:reducir=false,incluirHitos=false,incluirMercado=false,incluirCatedral=false,centro,radio=Infinity}={}){
 for(const f of zona){
  const {id,nombre,base,alto,tono,pts,techo,frentes}=f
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
  if(catedral&&volumenCatedral({id,pts,base,alto,tono,ligero,emitir}))continue
  // Bajar la losa y cerrar el pretil hacia el interior para que la cubierta
  // sea legible en la vista de conjunto, sin aumentar la cota de la huella.
  const azotea=!ligero&&nuevo&&!mercado&&!catedral&&!kiosco
  const y=alto-(azotea?.21:0)
  const cubierta=pts.map(([x,z])=>[x,y,z])
  const colorTecho=kiosco?0x406658:modular(tono,.85+semilla%5*.03)
  if(nuevo)for(let i=0;i<techo.length;i+=3){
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
   const fachada={...p,indice:i,clase,id,nombre,base,alto,ligero,tono,frente:clase>=2}
   if(frenteHito(fachada)){
    if(nuevo&&!kiosco)rect(0,base,w,alto,0,tono)
   }else if(catedral||mercado){
    if(nuevo)rect(0,base,w,alto,0,tono)
   }else alzado(fachada,clase,semilla)
  }
 }
}
