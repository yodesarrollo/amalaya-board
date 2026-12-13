// Cámara en primera persona para equipos sin WebGL. Reutiliza el LOD móvil,
// las caras del levantamiento y su búfer de profundidad. Sin capturas en disco.
import {expandFacePages} from '../levantamiento/delta-caras-v1.js'
import {createDepthFrame,drawDepthFrame} from '../levantamiento/depth-raster.js'

const rad=Math.PI/180
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)))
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
export async function iniciarLigera(c,control,parar){
  const req=async(url,type)=>{
    const res=await fetch(new URL('../levantamiento/'+url,import.meta.url))
    if(!res.ok)throw Error('No se pudo abrir el modelo ligero')
    return res[type]()
  }
  const [m,data]=await Promise.all([req('modelo-ligero.json','json'),req('modelo-ligero-movil.bin','arrayBuffer')])
  const bytes=expandFacePages(new Uint8Array(data),m.triangles,m.mobile.pages)
  const v=new DataView(bytes.buffer), faces=[]
  for(let i=0;i<m.actualTriangles;i++){
    const pts=[0,1,2].map(j=>[0,1,2].map(k=>v.getInt16(i*20+6*j+2*k,true)*m.scale))
    const [a,b,d]=pts
    const u=b.map((x,i)=>x-a[i]),w=d.map((x,i)=>x-a[i])
    const nx=u[1]*w[2]-u[2]*w[1], ny=u[2]*w[0]-u[0]*w[2],nz=u[0]*w[1]-u[1]*w[0]
    const nn=Math.hypot(nx,ny,nz)||1
    const rgb=parseInt(m.palette[v.getUint16(i*20+18,true)].slice(1),16)
    const lit=.84+.26*Math.abs((nx*.54+ny*.73-nz*.42)/nn)
    faces.push({a,b,d,rgb,lit,x:(a[0]+b[0]+d[0])/3,z:(a[2]+b[2]+d[2])/3})
  }
  const ctx=c.getContext('2d',{alpha:false})
  let origin,cam={yaw:0,pitch:-.04,apertura:82},pending=0,idle=0,frame
  const shadow=createDepthFrame(1024,1024)
  let tile=null
  function shadowPos(x,y,z){return [512+(x-.74*y-tile[0])*8,512+(z+.58*y-tile[1])*8,y]}
  function draw(moving){
    if(!origin||!c.clientWidth||!c.clientHeight)return
    const x=(origin.lng+110.9547151)*97200,z=(29.076115-origin.lat)*110950
    const base=control.value==='base',sun=control.value==='calle'
    if(sun&&(!tile||Math.hypot(tile[0]-x,tile[1]-z)>25)){
      tile=[x,z]
      drawDepthFrame(shadow,faces.filter(f=>Math.abs(f.x-x)<95&&Math.abs(f.z-z)<95).map(f=>[f.a,f.b,f.d,0]),a=>shadowPos(...a))
    }
    const scale=Math.min(devicePixelRatio,(moving?500:1296)/Math.max(c.clientWidth,c.clientHeight))
    const W=Math.round(c.clientWidth*scale),H=Math.round(c.clientHeight*scale)
    if(!frame||W!==frame.width||H!==frame.height){c.width=W;c.height=H;frame=createDepthFrame(W,H)}
    const F=Math.max(W,H)/2/Math.tan(cam.apertura*rad/2)
    const cs=Math.cos(cam.yaw),sn=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch)
    function view(p){
      const dx=p[0]-x,dy=p[1]-1.74,dz=p[2]-z,fw=dx*sn-dz*cs
      return [dx*cs+dz*sn,dy*cp-fw*sp,fw*cp+dy*sp]
    }
    const project=p=>[W/2+p[0]*F/p[2],H/2-p[1]*F/p[2],1/p[2]]
    const tris=[]
    for(const t of faces){
      const dx=t.x-x,dz=t.z-z
      if(Math.abs(dx)>185||Math.abs(dz)>185||dx*sn-dz*cs< -25)continue
      const a=view(t.a),b=view(t.b),d=view(t.d)
      if(Math.max(a[2],b[2],d[2])<=.14)continue
      if(Math.min(a[0],b[0],d[0])>Math.max(a[2],b[2],d[2])*W/(2*F)||Math.max(a[0],b[0],d[0])< -Math.max(a[2],b[2],d[2])*W/(2*F))continue
      const points=Math.min(a[2],b[2],d[2])>.14?[a,b,d]:recortar(a,b,d)
      const k=base?1:t.lit
      const rgb=(clamp((t.rgb>>16)*k)<<16)+(clamp(((t.rgb>>8)&255)*k)<<8)+clamp((t.rgb&255)*k)
      for(let j=2;j<points.length;j++)tris.push([points[0],points[j-1],points[j],rgb])
    }
    drawDepthFrame(frame,tris,project)
    const {depth,pixels}=frame
    for(let j=0,n=0;j<H;j++){
      const dy=(H/2-j-.5)/F,vy=dy*cp+sp,vf=cp-dy*sp
      const sky=Math.min(1,Math.max(0,vy*1.5))
      for(let i=0;i<W;i++,n++){
        const b=4*n
        let q=1/depth[n]
        if(q<=0){
          if(vy>=-.0001){pixels[b]=222-144*sky;pixels[b+1]=225-73*sky;pixels[b+2]=220-12*sky;pixels[b+3]=255;continue}
          q=-1.74/vy
          pixels[b]=133;pixels[b+1]=132;pixels[b+2]=126;pixels[b+3]=255
        }
        const vx=(i+.5-W/2)/F
        const wx=x+(vx*cs+vf*sn)*q,wz=z+(vx*sn-vf*cs)*q,y=1.74+vy*q
        let lum=1
        if(sun){
          const sx=512+(wx-.74*y-tile[0])*8,sz=512+(wz+.58*y-tile[1])*8
          if(sx>=0&&sx<1024&&sz>=0&&sz<1024&&shadow.depth[(sz|0)*1024+(sx|0)]>y+.26)lum=.74
        }
        if(!base&&q<42){
          const noise=(((Math.imul((wx+y)*55|0,7517)^Math.imul((wz-y)*53|0,7919))&255)-127)/255
          lum*=1+noise*(y<.2?.09:.035)*(1-q/42)
        }
        const haze=Math.min(.94,Math.max(0,(q-10)*.0036))
        for(let k=0;k<3;k++)pixels[b+k]=pixels[b+k]*lum*(1-haze)+haze*(218+k*3)
      }
    }
    ctx.putImageData(new ImageData(pixels,W,H),0,0)
  }
  function queue(){
    clearTimeout(idle)
    if(!pending)pending=requestAnimationFrame(()=>{pending=0;draw(true)})
    idle=setTimeout(()=>draw(false),140)
  }
  c.addEventListener('pointerdown',parar)
  window.Camara360.gestos(c,()=>cam,next=>{cam=next;queue()})
  addEventListener('resize',queue)
  return (p,h)=>{origin=p;cam.yaw=h*rad;queue()}
}
