import {esFollaje,ramaPlanta,ramaCalle} from '../levantamiento/follaje.js'
import {esTronco} from '../levantamiento/urbano-verde.js'
import {emitirPisoExterior} from '../levantamiento/piso-exterior.js'
import {emitirFrentes} from '../levantamiento/calle-frentes.js'
import {completarMovil} from '../levantamiento/lote253.js'
import {emitirEntorno} from '../levantamiento/entorno-pac.js'
// Cámara en primera persona sin WebGL. Reutiliza las caras del LOD móvil.
// Coordenadas en metros. Misma dirección de luz que en luz-calle.js.
import {cierreMovil} from '../levantamiento/lote100.js'
import {loteMovil} from '../levantamiento/lote50.js'
import {mejorarFachadas} from '../levantamiento/arquitectura-pac.js'
import {acabadoSuelo,cerrarBanquetas} from '../levantamiento/suelo-pac.js'
import {dibujarEntorno} from '../levantamiento/urbano.js'
import {expandFacePages} from '../levantamiento/delta-caras-v1.js'
import {createDepthFrame,drawDepthFrame} from '../levantamiento/depth-raster.js'

const rad=Math.PI/180,eye=1.74,sx=-73/68,sz=55/68,sl=1/Math.hypot(sx,1,sz)
const unit=v=>Math.max(0,Math.min(1,v))
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v))
function recortar(p,q,r) {
  const out=[]
  let a=r
  for(const b of [p,q,r]){
    if((a[2]>.14)!==(b[2]>.14))out.push(mix(a,b,(.14-a[2])/(b[2]-a[2])))
    if(b[2]>.14)out.push(b)
    a=b
  }
  return out
}

// Ruido periódico interpolado, estable al girar y avanzar. Se genera una sola vez.
const grano=new Int8Array(256*256)
for(let i=0,seed=21;i<grano.length;i++){
  seed=Math.imul(seed,1664525)+1013904223|0
  grano[i]=seed>>24
}
function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
  const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8
  return (1-v)*((1-u)*grano[c+a]+u*grano[c+b])+v*((1-u)*grano[d+a]+u*grano[d+b])
}

// Las profundidades inversas de un plano tienen pendiente constante.
// Sólo los encuentros cóncavos cercanos reducen la luz ambiente.
function contacto(depth,k,p,inv){
  const a=depth[k-p]-inv,b=depth[k+p]-inv
  const escala=inv*inv
  if(Math.max(Math.abs(a),Math.abs(b))>escala*1.5)return 0
  return unit((a+b)/(.22*escala))
}

function cielo(pixels,b,rx,vy,rz,base,actual){
  pixels[b+3]=255
  if(base){
    const azul=unit(vy*1.5)
    pixels[b]=222-144*azul
    pixels[b+1]=225-73*azul
    pixels[b+2]=220-12*azul
    return
  }
  const inv=1/Math.sqrt(rx*rx+vy*vy+rz*rz),up=Math.max(0,vy*inv)
  const sol=unit((sx*rx+vy+sz*rz)*sl*inv)
  const s2=sol*sol,s4=s2*s2,halo=s4*s4*sol
  const u=rx*inv/(up+.18),v=rz*inv/(up+.18)
  if(actual){
    // Cielo seco, con luz cálida sólo en torno al vector solar. El campo
    // de nubes depende del rayo de cámara, nunca de la posición en pantalla.
    const h=1-1/(1+up*(4.7+up*5))
    const s16=s4*s4*s4*s4,s64=s16*s16*s16*s16,s256=s64*s64*s64*s64
    const luz=halo*59+s64*66+s256*102+unit((sol-.99988)*13000)*170
    const velo=unit(.0036*noise(2*u,5*v)+.002*noise(8*u,19*v)+.00085*noise(37*u,60*v)-.09)*unit(up*6)
    pixels[b]=228-208*h+luz+89*velo
    pixels[b+1]=226-124*h+.91*luz+58*velo
    pixels[b+2]=214-21*h+.63*luz+25*velo
    return
  }
  const azul=1-1/(1+up*(3.1+up*5))
  const nube=unit(.003*noise(4*u,4*v)+.0019*noise(19*u,19*v)+.001*noise(58*u,58*v)-.05)*unit(up*6)
  pixels[b]=227-198*azul+125*halo+70*nube
  pixels[b+1]=223-107*azul+107*halo+45*nube
  pixels[b+2]=214-12*azul+70*halo+20*nube
}

// Oclusión en los encuentros con el suelo. Se hornean sólo los bordes de
// apoyo de las caras, en la misma zona que la sombra solar. 256 KiB por visor.
function apoyos(mapa,caras,cx,cz){
  mapa.fill(0)
  for(const t of caras){
    const {a,b,d}=t
    if(t.plano||Math.max(a[1],b[1],d[1])<.36)continue
    const p=a[1]<.25?a:b,r=d[1]<.25?d:b
    if(p===r||p[1]>=.25||r[1]>=.25)continue
    const x=256+(p[0]-cx)*6,z=256+(p[2]-cz)*6
    const u=(r[0]-p[0])*6,v=(r[2]-p[2])*6
    const pasos=Math.max(1,Math.ceil(Math.max(Math.abs(u),Math.abs(v))))
    for(let n=0;n<=pasos;n++){
      const i=Math.round(x+u*n/pasos),j=Math.round(z+v*n/pasos)
      if(i<2||j<2||i>509||j>509)continue
      for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
        const k=(j+dz)*512+i+dx
        mapa[k]=Math.max(mapa[k],255/(1+dx*dx+dz*dz)-20)
      }
    }
  }
}

function apoyo(mapa,x,z){
  if(x<0||z<0||x>=511||z>=511)return 0
  const i=x|0,j=z|0,k=i+512*j,u=x-i,v=z-j
  return (1-v)*((1-u)*mapa[k]+u*mapa[k+1])+v*((1-u)*mapa[k+512]+u*mapa[k+513])
}

// Conservar el relieve de los aplanados claros en las fachadas orientadas al sol.
const exponer=v=>v<209?v:209+46*(v-209)/(v-163)

// Asfalto del paño vial a y=.025 m, cuantizado a .05 m en el modelo móvil.
// Los parches son una textura estimada en coordenadas de la calle. La misma
// distribución se evalúa en repaved() para el visor WebGL.
function calzada(x,z,q,moving,irregular){
  const a=x-.106*z,b=z+.106*x
  const i=Math.floor(a/5),j=Math.floor(b/5),seed=(147*i+53*j+89*i*j)&255
  const desgaste=noise(a*.31,b*.48)*.0004
  const arido=moving||q>9?0:noise(a*36,b*36)*.0005*unit(1.5-q/6)
  let parche=0
  if(seed>=159){
    const u=((seed*23)&255)/256,v=((seed*41)&255)/256
    const dx=Math.abs(a-(i+.27+.46*u)*5)-.34-.61*v
    const dz=Math.abs(b-(j+.27+.46*v)*5)-.29-.68*u
    const filo=Math.max(dx,dz)+irregular*.00044
    const ancho=.018+q*q*(moving?.0014:.0006)
    const borde=unit(1-Math.abs(filo)/ancho)*Math.min(1,.035/ancho)
    parche=(.061+.062*u)*unit(.5-.5*filo/ancho)+.065*borde
  }
  return 1+(desgaste+arido-parche)*unit(1.5-q/20)
}

function material(t,rgb,wx,y,wz,q,moving,previa,actual){
  const plano=!t||t.plano
  const u=plano?wx:Math.abs(t.nx)>Math.abs(t.nz)?wz:wx,v=plano?wz:y
  const asfalto=plano&&rgb===0x636665&&Math.abs(y-.05)<.001
  const irregular=noise(u*1.1,v*1.1)+(moving?0:noise(u*4.9,v*4.9)*.7)
  const fino=grano[(Math.floor(u*87)&255)+((Math.floor(v*87)&255)<<8)]
  const terreno=actual&&!t
  const detalle=irregular*(asfalto ? .00059 : terreno ? .00072 : .00034)+fino*(asfalto||terreno ? (moving ? .0004 : .001) : .00042)*unit(1-q/14)
  let grade=1+detalle*unit(2-q/22)
  // Grava y parches de cubresuelo con el mismo ruido en coordenadas
  // de mundo que el pavimento. Sin muestreo adicional durante el giro.
  if(plano&&actual&&y<.9&&(rgb===0x76604a||rgb===0x624b37||rgb===0x886e50||
    rgb===0x746454||rgb===0xa69772||rgb===0x827d57||rgb===0x797653||
    rgb===0x77744d||rgb===0x86805a||rgb===0x868553||rgb===0x737649||
    rgb===0x848056||rgb===0x787c50)){
    grade+=.0013*irregular+.0021*fino*unit(1-q/9)
    if(!moving&&q<14)grade+=noise(u*31,v*31)*.0025*unit(1-q/14)
  }
  if(!plano)grade*=.71+.29*unit((y-.09)/.8)
  if(asfalto)grade*=(.92+.18*unit((q-3)/27))*calzada(u,v,q,moving,irregular)
  // Sólo el material de banqueta del LOD recibe juntas de dilatación.
  if(!previa&&plano)grade*=acabadoSuelo(rgb,wx,y,wz,q,moving,irregular)
  else if(plano&&rgb===0xc7bfaa){
    const a=(wx-.106*wz)/1.25,d=(wz+.106*wx)/1.25
    const borde=Math.min(Math.abs(a-Math.round(a)),Math.abs(d-Math.round(d)))
    grade*=1-.20*unit(1-borde*72)*unit(1-q/16)
  }
  return grade
}

export function cara(a,b,d,rgb,urbano){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=d[0]-a[0],wy=d[1]-a[1],wz=d[2]-a[2]
  const nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx
  const nn=Math.sqrt(nx*nx+ny*ny+nz*nz)||1
  // Deshacer la luz cenital de generar-vista-ligera antes de iluminar la calle.
  const shade=urbano?1:.68+.32*Math.abs((nx*-.3+ny+nz*.25)/(nn*1.074))
  const x=(a[0]+b[0]+d[0])/3,z=(a[2]+b[2]+d[2])/3
  const radio=Math.max(Math.abs(a[0]-x),Math.abs(a[2]-z),Math.abs(b[0]-x),Math.abs(b[2]-z),Math.abs(d[0]-x),Math.abs(d[2]-z))
  const alto=Math.max(Math.abs(a[1]-eye),Math.abs(b[1]-eye),Math.abs(d[1]-eye))
  return {a,b,d,urbano,x,z,radio,alto,nx,ny,nz,rgb,shade,follaje:urbano&&esFollaje(rgb),tronco:urbano&&esTronco(rgb),plano:Math.abs(ny)>.85*nn,
    luz:(sx*nx+ny+sz*nz)*sl/nn,directa:0}
}

export function caras(m,data){
  const bytes=expandFacePages(new Uint8Array(data),m.triangles,m.mobile.pages)
  const v=new DataView(bytes.buffer),faces=[]
  const paleta=m.palette.map(hex=>parseInt(hex.slice(1),16))
  const punto=i=>[v.getInt16(i,true)*m.scale,v.getInt16(i+2,true)*m.scale,v.getInt16(i+4,true)*m.scale]
  for(let i=0;i<m.actualTriangles*20;i+=20){
    const a=punto(i),b=punto(i+6),d=punto(i+12)
    const rgb=paleta[v.getUint16(i+18,true)]
    faces.push(cara(a,b,d,rgb,false))
  }
  return faces
}

// Comparar antes de interpolar evita sombras dentadas en los bordes de la banqueta.
function oclusion(depth,x,z,y){
  if(x<0||z<0||x>=1023||z>=1023)return 0
  const i=x|0,j=z|0,k=i+1024*j,u=x-i,v=z-j
  const a=(1-u)*(depth[k]>y)+u*(depth[k+1]>y)
  const b=(1-u)*(depth[k+1024]>y)+u*(depth[k+1025]>y)
  return (a+v*(b-a))*unit(Math.min(x,1023-x,z,1023-z)/80)
}

export async function iniciarLigera(c,control,parar,signal,compartida=false){
  const req=async(url,type)=>{
    const res=await fetch(new URL('../levantamiento/'+url,import.meta.url),{signal})
    if(!res.ok)throw Error('No se pudo abrir el modelo ligero')
    return res[type]()
  }
  const [m,data]=await Promise.all([req('modelo-ligero.json','json'),req('modelo-ligero-movil.bin','arrayBuffer')])
  if(signal?.aborted)throw signal.reason??new DOMException('Carga cancelada','AbortError')
  const ctx=c.getContext('2d',{alpha:false})
  const hilos=[]
  let grupos=null,faces=[],cantidadBase=0,mejorada,entorno=false,centro=null
  const horizonte=400,pasoEntorno=32
  let finNucleo=0,centroPac=null,exterior=false,hilosBase=0
  function prepararModelo(){
    const aplicar=control.value!=='base'&&control.value!=='previa'
    const edicion=aplicar?control.value==='v186'?1:control.value==='v188'?2:control.value==='v189'?3:control.value==='v191'?4:5:0
    if(edicion===mejorada)return
    mejorada=edicion
    faces=caras(m,data)
    if(aplicar){
      mejorarFachadas(faces,cara,m)
      // El desarrollo calcula los cantos y la entrada empaquetada recibe
      // índices comprobados para su mismo binario versionado.
      cerrarBanquetas(faces,cara,typeof __CANTOS_PAC__==='undefined'?null:__CANTOS_PAC__)
    }
    hilos.length=0
    if(edicion>=2)loteMovil(faces,cara,m,(...tramo)=>hilos.push(tramo))
    if(edicion>=3)cierreMovil(faces,cara,m,hilos)
    if(edicion>=4)completarMovil(faces,cara,m,hilos)
    // Las cubiertas nuevas de Catedral y Mercado sustituyen los prismas
    // originales. Las ediciones de archivo siguen usando sus mallas.
    if(edicion===5)faces=faces.filter(f=>f.arquitecturaPAC!=='C65'&&f.arquitecturaPAC!=='C41')
    grupos=null
    hilosBase=hilos.length
    cantidadBase=finNucleo=faces.length
    centroPac=centro=tile=null
  }
  // Los edificios existentes siguen en pantalla aunque el usuario apague
  // el mobiliario propuesto. Reutilizar el sector al girar y al dar pasos.
  function actualizarEdificios(x,z){
    const fija=Boolean(compartida&&origin.fija)
    if(mejorada!==5||centroPac&&exterior===fija&&Math.hypot(x-centroPac[0],z-centroPac[1])<pasoEntorno)return
    faces.length=finNucleo
    centroPac=[x,z]
    const agregar=(a,b,d,hex,id)=>{
      const f=cara(a,b,d,hex,true)
      f.urbano=false
      f.arquitecturaPAC=id
      faces.push(f)
    }
    emitirEntorno(agregar,{ligero:true,incluirCatedral:true,incluirMercado:true,centro:centroPac,radio:horizonte+pasoEntorno})
    hilos.length=hilosBase
    emitirFrentes(agregar,centroPac,(...tramo)=>hilos.push(tramo))
    exterior=fija
    if(exterior)emitirPisoExterior(agregar,centroPac)
    cantidadBase=faces.length
    centro=tile=grupos=null
  }
  function actualizarEntorno(x,z,visible){
    if(!visible&&!centro)return
    if(visible&&centro&&Math.hypot(x-centro[0],z-centro[1])<28)return
    tile=null
    grupos=null
    faces.length=cantidadBase
    centro=visible?[x,z]:null
    if(centro)dibujarEntorno((a,b,d,rgb)=>faces.push(cara(a,b,d,rgb,true)),true,centro)
  }
  // Conservar el orden original para resolver empates de profundidad. Cada
  // grupo encierra incluso los márgenes que usa la prueba de cada triángulo.
  function agrupar(){
    const bloques=[]
    for(let i=0;i<faces.length;i+=32){
      let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity,alto=0,cerro=false
      const fin=Math.min(i+32,faces.length)
      for(let j=i;j<fin;j++){
        const t=faces[j],r=t.radio*1.42
        a=Math.min(a,t.x-r);b=Math.max(b,t.x+r)
        c=Math.min(c,t.z-r);d=Math.max(d,t.z+r)
        alto=Math.max(alto,t.alto)
        cerro||=t.arquitecturaPAC==='cerro'
      }
      bloques.push({i,fin,x:(a+b)*.5,z:(c+d)*.5,r:Math.hypot(b-a,d-c)*.5+.001,alto,cerro})
    }
    return bloques
  }
  let origin,cam={yaw:0,pitch:-.04,apertura:82},pending=0,idle=0,frame,shadow,tile,contactos
  function shadowPos(p){return [512+(p[0]-sx*p[1]-tile[0])*12,512+(p[2]-sz*p[1]-tile[1])*12,p[1]]}
  function draw(moving){
    if(!origin||!c.clientWidth||!c.clientHeight)return
    const x=(origin.lng+110.9547151)*97200,z=(29.076115-origin.lat)*110950
    prepararModelo()
    actualizarEdificios(x,z)
    const alcance=mejorada===5?horizonte:185
    const actual=control.value==='calle',base=control.value==='base',previa=control.value==='previa'
    const sun=actual||previa||control.value==='v186'||control.value==='v188'||control.value==='v189'||control.value==='v191'||control.value==='v192'
    actualizarEntorno(x,z,entorno&&!base&&!previa)
    if(sun&&(!tile||Math.hypot(tile[0]-x,tile[1]-z)>13)){
      tile=[Math.round(x),Math.round(z)]
      shadow??=createDepthFrame(1024,1024)
      const cerca=faces.filter(f=>Math.max(Math.abs(f.x-x),Math.abs(f.z-z))<68+f.radio)
      drawDepthFrame(shadow,cerca.map(f=>f.follaje?[f.a,f.b,f.d,0,ramaPlanta]:[f.a,f.b,f.d,0]),shadowPos)
      if(mejorada===5)apoyos(contactos??=new Uint8Array(512*512),cerca,tile[0],tile[1])
    }
    const scale=Math.min(devicePixelRatio,(moving?(mejorada>=3?384:448):1296)/Math.max(c.clientWidth,c.clientHeight))
    const W=Math.max(1,Math.round(c.clientWidth*scale)),H=Math.max(1,Math.round(c.clientHeight*scale))
    if(!frame||W!==frame.width||H!==frame.height){c.width=W;c.height=H;frame=createDepthFrame(W,H)}
    // En doble vista la apertura horizontal es idéntica en ambos paneles.
    const F=(compartida?W:Math.max(W,H))/2/Math.tan(cam.apertura*rad/2)
    const cs=Math.cos(cam.yaw),sn=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch)
    function view(p){
      const dx=p[0]-x,dy=p[1]-eye,dz=p[2]-z,fw=dx*sn-dz*cs
      return [dx*cs+dz*sn,dy*cp-fw*sp,fw*cp+dy*sp]
    }
    const project=p=>[W/2+p[0]*F/p[2],H/2-p[1]*F/p[2],1/p[2]]
    const tris=[],tan=W/(2*F),tanY=H/(2*F),slope=Math.abs(sp)
    grupos??=agrupar()
    for(const g of grupos){
      const gx=g.x-x,gz=g.z-z
      if(!g.cerro&&Math.max(Math.abs(gx),Math.abs(gz))>alcance+g.r)continue
      const lejos=(gx*sn-gz*cs)*cp+g.r*Math.abs(cp)+slope*g.alto
      if(lejos<=.14||Math.abs(gx*cs+gz*sn)>g.r+lejos*tan)continue
      for(let index=g.i;index<g.fin;index++){
        const t=faces[index],dx=t.x-x,dz=t.z-z
        if(Math.max(Math.abs(dx),Math.abs(dz))>alcance+t.radio&&t.arquitecturaPAC!=='cerro')continue
        // Descartar sólo si el volumen completo queda fuera del cono de visión.
        const margin=1.42*t.radio,limit=(dx*sn-dz*cs+margin)*cp+slope*t.alto
        if(limit<=.14||Math.abs(dx*cs+dz*sn)>margin+limit*tan)continue
        const a=view(t.a),b=view(t.b),d=view(t.d),far=Math.max(a[2],b[2],d[2])
        if(far<=.14)continue
        const half=far*tan
        if(Math.min(a[0],b[0],d[0])>half||Math.max(a[0],b[0],d[0])< -half)continue
        if(Math.min(a[1],b[1],d[1])>far*tanY||Math.max(a[1],b[1],d[1])< -far*tanY)continue
        // El LOD tiene caras de doble lado. Orientar la normal hacia el observador.
        const frente=t.nx*(x-t.a[0])+t.ny*(eye-t.a[1])+t.nz*(z-t.a[2])
        t.directa=Math.max(0,frente>=0?t.luz:-t.luz)
        // Guardar el índice de la cara en RGB para recuperar material y luz por píxel.
        if(Math.min(a[2],b[2],d[2])>.14){
          tris.push(t.follaje?[a,b,d,index,ramaCalle]:[a,b,d,index])
        }else{
          // Solo los recortes necesitan coordenadas de textura explícitas.
          if(t.follaje){a.push(0,0);b.push(1,0);d.push(.5,1)}
          const points=recortar(a,b,d)
          for(let j=2;j<points.length;j++){
            const tri=[points[0],points[j-1],points[j],index]
            if(t.follaje)tri.push(ramaCalle)
            tris.push(tri)
          }
        }
      }
    }
    drawDepthFrame(frame,tris,project)
    const {depth,pixels}=frame
    for(let j=0,n=0;j<H;j++){
      const dy=(H/2-j-.5)/F,vy=dy*cp+sp,vf=cp-dy*sp
      for(let i=0;i<W;i++,n++){
        const b=4*n,vx=(i+.5-W/2)/F,rx=vx*cs+vf*sn,rz=vx*sn-vf*cs
        const hit=depth[n]>0
        if(!hit&&vy>=-.0001){
          cielo(pixels,b,rx,vy,rz,base,actual)
          continue
        }
        const q=hit?1/depth[n]:-eye/vy
        const t=hit?faces[pixels[b]*65536+pixels[b+1]*256+pixels[b+2]]:null
        const rgb=hit?t.rgb:actual?0x8d887f:0x85847e
        // La distancia radial conserva la bruma y el grano al girar la cámara.
        const dist=base?q:q*Math.sqrt(1+vx*vx+dy*dy)
        const haze=base?Math.min(.94,Math.max(0,(q-10)*.0036)):t?.arquitecturaPAC==='cerro'?
          .11+.5*unit((dist-40)/680):mejorada===5&&dist>80?
          .3038+.6962*unit((dist-80)/(horizonte-80)):unit((dist-10)*(.0033+dist*.000013))
        let lum=actual?1:1-haze,r=1,g=1,blue=1
        if(!base){
          const wx=x+rx*q,wz=z+rz*q,y=eye+vy*q
          const luz=hit?t.directa:sl
          let sol=luz
          if(sun&&luz>0){
            const sesgo=actual&&(!t||t.plano) ? .065 : .14
            sol*=1-oclusion(shadow.depth,511.5+(wx-sx*y-tile[0])*12,511.5+(wz-sz*y-tile[1])*12,y+sesgo)
          }
          lum/=hit?t.shade:1
          if(actual){
            // Luz difusa del cielo más fría, rebote cálido a pie de muro.
            const rebote=t&&!t.plano ? .074*unit(1-y*.43) : 0
            r=.578+.909*sol+rebote
            g=.643+.745*sol+.61*rebote
            blue=.748+.519*sol+.33*rebote
          }else{
            r=.653+.704*sol
            g=.686+.630*sol
            blue=.748+.514*sol
          }
          if(t?.follaje){
            // Translucidez difusa. Una fronda iluminada al trasluz conserva
            // parte del verde y no revela los planos que forman la copa.
            const luz=pixels[b+3]/128
            lum=(.34+.75*luz)*(.83+.28*sol)
            r=.95+.12*sol;g=1.02;blue=.93+.1*(1-sol)
          }else if(dist<44){
            if(t?.tronco&&dist<21){
              // Vetas verticales y anillos de la palma en coordenadas de mundo.
              const u=Math.abs(t.nx)>Math.abs(t.nz)?wz:wx
              const v=noise(u*8,y*3)
              const veta=rgb===0x80694d?noise(u*3,y*14+v*.002):noise(u*27+v*.006,y*2)
              lum*=1+(.0026*veta+.0011*v)*unit((21-dist)/9)
            }else if(!t?.urbano||rgb===0x624b37)lum*=material(t,rgb,wx,y,wz,dist,moving,previa,actual)
            if(actual&&dist<30&&y<.32&&(!t||t.plano)){
              const sombra=apoyo(contactos,256+(wx-tile[0])*6,256+(wz-tile[1])*6)
              lum*=1-.0015*unit((30-dist)/6)*sombra
            }
            if(hit&&!moving&&dist<34){
              // Tres radios intercalados para suavizar la penumbra al detenerse.
              const radio=Math.min(32,.16*F/q)/3
              const inicio=.5+grano[n&65535]/256
              const fuerza=.072*unit((34-dist)/12)
              for(let paso=0;paso<3;paso++){
                const d=1+Math.floor(radio*(inicio+paso))
                if(i>=d&&i<W-d)lum*=1-fuerza*contacto(depth,n,d,depth[n])
                if(j>=d&&j<H-d)lum*=1-fuerza*contacto(depth,n,d*W,depth[n])
              }
            }
          }
        }
        pixels[b+3]=255
        if(actual){
          // La bruma se aplica después de exponer para no quemar los muros lejanos.
          pixels[b]=exponer((rgb>>16)*lum*r)*(1-haze)+haze*228
          pixels[b+1]=exponer(((rgb>>8)&255)*lum*g)*(1-haze)+haze*226
          pixels[b+2]=exponer((rgb&255)*lum*blue)*(1-haze)+haze*214
          continue
        }
        pixels[b]=(rgb>>16)*lum*r+haze*(base?218:227)
        pixels[b+1]=((rgb>>8)&255)*lum*g+haze*(base?221:223)
        pixels[b+2]=(rgb&255)*lum*blue+haze*(base?224:214)
      }
    }
    if(hilos.length)dibujarHilos(hilos,view,project,F,frame)
    ctx.putImageData(new ImageData(pixels,W,H),0,0)
  }
  function queue(){
    clearTimeout(idle)
    if(!pending)pending=requestAnimationFrame(()=>{
      pending=0
      draw(true)
      // Contar el reposo tras entregar el primer cuadro. Si crear sombras
      // tarda 140 ms, un temporizador previo bloquea el siguiente gesto.
      idle=setTimeout(()=>draw(false),140)
    })
  }
  // Camara360 combina propiedades onpointer* y wheel. Agrupar sus escuchas
  // permite retirar sólo las del visor cuando se recupera WebGL.
  const life=new AbortController(),options={signal:life.signal}
  if(!compartida){
  const surface={
    get clientWidth(){return c.clientWidth},get clientHeight(){return c.clientHeight},
    setPointerCapture:id=>c.setPointerCapture(id),
    addEventListener:(name,fn,opts)=>c.addEventListener(name,fn,{...opts,...options})
  }
  c.addEventListener('pointerdown',parar,options)
  window.Camara360.gestos(surface,()=>cam,next=>{cam=next;queue()})
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
    c.addEventListener(name,surface['on'+name],options)
  }
  }
  addEventListener('resize',queue,options)
  const goTo=(p,h,pose)=>{
    if(life.signal.aborted)return
    origin=p
    if(Number.isFinite(h))cam.yaw=h*rad
    if(compartida&&pose){cam.pitch=pose.pitch*rad;cam.apertura=pose.fov}
    queue()
  }
  goTo.ambiente=activo=>{
    if(life.signal.aborted||activo===entorno)return
    entorno=activo
    if(origin)queue()
  }
  goTo.dispose=()=>{
    if(life.signal.aborted)return
    signal?.removeEventListener('abort',goTo.dispose)
    life.abort()
    clearTimeout(idle)
    cancelAnimationFrame(pending)
    grupos=null
    faces.length=0
    origin=frame=shadow=contactos=null
    c.width=c.height=1
  }
  signal?.addEventListener('abort',goTo.dispose,{once:true})
  return goTo
}

// Los hilos son más finos que un texel de sombra (8.3 cm). Trazarlos por
// cobertura después de iluminar evita las filas de puntos sobre la calle.
// La profundidad inversa permite que los tapen postes, árboles y fachadas.
function dibujarHilos(hilos,view,project,F,{width:W,height:H,depth,pixels}){
 const cerca=.14
 const corte=(a,b)=>a.map((v,j)=>v+(b[j]-v)*(cerca-a[2])/(b[2]-a[2]))
 for(const [u,v,ancho,color] of hilos){
  let a=view(u),b=view(v)
  if(a[2]<=cerca&&b[2]<=cerca)continue
  if(a[2]<cerca)a=corte(a,b)
  if(b[2]<cerca)b=corte(b,a)
  let [x,y,z]=project(a),[X,Y,Z]=project(b)
  if(Math.max(x,X)<-ancho*F*Math.max(z,Z)-1||Math.min(x,X)>W+ancho*F*Math.max(z,Z)+1||Math.max(y,Y)<-ancho*F*Math.max(z,Z)-1||Math.min(y,Y)>H+ancho*F*Math.max(z,Z)+1)continue
  const vertical=Math.abs(Y-y)>Math.abs(X-x)
  if(vertical){[x,y]=[y,x];[X,Y]=[Y,X]}
  if(X<x){[x,X]=[X,x];[y,Y]=[Y,y];[z,Z]=[Z,z]}
  const desde=Math.max(0,Math.floor(x)),fin=Math.min(vertical?H:W,Math.ceil(X))
  const largo=Math.max(1e-5,X-x),factor=Math.hypot(1,(Y-y)/largo)
  for(let i=desde;i<fin;i++){
   const t=unit((i+.5-x)/largo),q=z+t*(Z-z),centro=y+t*(Y-y)
   const diam=F*q*ancho,radio=Math.max(.49,diam*factor*.5)
   const opacidad=Math.min(1,diam+.21)*Math.min(1,q*90)
   const lo=Math.max(0,Math.floor(centro-radio)),hi=Math.min(vertical?W:H,Math.ceil(centro+radio))
   for(let j=lo;j<hi;j++){
    const n=vertical?i*W+j:j*W+i
    if(q<depth[n])continue
    const k=opacidad*unit(Math.min(j+1,centro+radio)-Math.max(j,centro-radio))
    for(let c=0;c<3;c++)pixels[4*n+c]=pixels[4*n+c]*(1-k)+((color>>(16-8*c))&255)*k
   }
  }
 }
}
