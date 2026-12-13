// Perspective sampling of the existing equirectangular photographs, without WebGL.
export function panoramaPixels(source,width,height,yaw=0,pitch=-.16,fov=100,nivel={}){
 const out=new Uint8ClampedArray(width*height*4),f=width/(2*Math.tan(fov*Math.PI/360)),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 // Inversa de la corrección de horizonte del visor 3D con el mismo eje.
 const roll=nivel.roll||0,eje=nivel.eje||0,ex=-Math.sin(eje),ez=-Math.cos(eje),c=Math.cos(roll),s=Math.sin(roll);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const vx=(x+.5-width/2)/f,vy=(height/2-y-.5)/f,py=vy*cp+sp,pz=vy*sp-cp;
  const px=vx*cy-pz*sy,pzz=vx*sy+pz*cy,n=Math.hypot(vx,vy,1);
  const dot=(ex*px+ez*pzz)*(1-c),x1=px*c-ez*py*s+ex*dot,y1=py*c+(ez*px-ex*pzz)*s,z1=pzz*c+ex*py*s+ez*dot;
  const u=((.5+Math.atan2(x1,-z1)/(2*Math.PI))%1+1)%1,v=Math.max(0,Math.min(.999999,.5-Math.asin(Math.max(-1,Math.min(1,y1/n)))/Math.PI));
  const i=(Math.floor(v*source.height)*source.width+Math.floor(u*source.width))*4,j=(y*width+x)*4;
  out[j]=source.data[i];out[j+1]=source.data[i+1];out[j+2]=source.data[i+2];out[j+3]=255;
 }
 return out;
}
export async function iniciarPanoramaLigero(){
 const old=document.getElementById('c'),canvas=old.cloneNode();old.replaceWith(canvas);canvas.style.cssText='width:100%;height:100%;touch-action:none';
 const ctx=canvas.getContext('2d'),params=new URLSearchParams(location.search),slider=document.getElementById('mezcla'),estado=document.getElementById('estado');
 document.querySelector('.mini').hidden=true;document.querySelector('.brujula').style.display='none';
 for(const id of ['bAuto','bAccion','bExportar'])document.getElementById(id).style.display='none';
 const google=document.createElement('a'),reintentar=document.getElementById('reintentar');
 google.textContent='Abrir Street View ↗';google.className='b enlace-ligero';google.target='_blank';google.rel='noreferrer';

 document.body.append(google);
 let disponibles, routes=[],route,index=0,yaw=0,pitch=-.11,apertura=92,before,after,request=0,queued=false,posicion,roll={},privado,renderSeq=0;
 const actualizarPasos=Camara360.navegacion(()=>go(index-1),()=>go(index+1));
 slider.disabled=true;estado.textContent='Cargando panorama…';
 const paint=()=>{if(!queued){queued=true;requestAnimationFrame(draw)}};
 let reposo, moviendo=false;
 function draw(){
  queued=false;if(!before||!ctx)return;
  // Un único factor de escala preserva proporciones también en 440×956.
  const W=Math.max(1,canvas.clientWidth),H=Math.max(1,canvas.clientHeight),k=Math.min(1,(moviendo?410:850)/Math.max(W,H));
  const w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const fov=Camara360.proyeccion(w,h,apertura).horizontal, nivel=roll[route.puntos[index].id];
  const mix=after?Number(slider.value)/100:0;
  const a=panoramaPixels(mix===1?after:before,w,h,yaw,pitch,fov,nivel);
  if(mix>0&&mix<1){const b=panoramaPixels(after,w,h,yaw,pitch,fov,nivel);for(let i=0;i<a.length;i++)a[i]=Math.round(a[i]*(1-mix)+b[i]*mix)}
  ctx.putImageData(new ImageData(a,w,h),0,0);
 }
 function imageData(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,c.width,c.height);resolve(g.getImageData(0,0,c.width,c.height));}catch(e){reject(e)}};img.onerror=()=>reject(Error('No se pudo abrir la fotografía.'));img.src=url;});}
 function sourceLink(){
  if(!route)return;
  const p=route.puntos[index],u=new URL('https://www.google.com/maps/@');
  u.search=new URLSearchParams({api:'1',map_action:'pano',viewpoint:p.lat+','+p.lng,heading:String((yaw*180/Math.PI%360+360)%360),pitch:String(pitch*180/Math.PI)});
  google.href=u.href;
 }
 function updateAfter(data){
  after=data;slider.disabled=!after;slider.value=after&&window.amalayaVersion==='amalaya'?100:0;
  document.querySelector('.slider').classList.toggle('apagado',!after);
  estado.textContent=after?'Panorama ligero · antes y después':window.amalayaVersion==='amalaya'?'Vista actual · pendiente de render':'Panorama ligero · arrastra para mirar';
  paint()
 }
 async function go(i,heading,repetir=false){
  const p=route?.puntos[i];if(!p)return;
  const siguiente=Camara360.destino(posicion,route,i,heading);
  Camara360.avisar(route,p);
  if(siguiente.igual&&!repetir){if(Number.isFinite(heading)){yaw=siguiente.rumbo;sourceLink();paint()}return}
  if(siguiente.rumbo!=null)yaw=siguiente.rumbo;
  if(siguiente.cambioRuta)pitch=roll[p.id]?.alto==null?-.075:Math.max(-.15,Math.min(.02,roll[p.id].alto-.18));
  const token=++request;renderSeq++;posicion=siguiente;index=i;
  actualizarPasos(index,route.puntos.length);sourceLink();
  reintentar.hidden=true;document.getElementById('titulo').firstChild.textContent=p.nombre;
  document.getElementById('sub').textContent=route.nombre+' · paso '+(index+1)+' de '+route.puntos.length;
  estado.textContent='Cargando panorama…';
  before=null;after=null;privado=null;ctx?.clearRect(0,0,canvas.width,canvas.height);slider.disabled=true;slider.value=0;
  document.querySelector('.slider').classList.add('apagado');
  try{
   const data=await imageData(encodeURIComponent(p.id)+'.jpg');if(token!==request)return;
   before=data;updateAfter(privado);
   if(!privado && (!Array.isArray(disponibles)||disponibles.includes(p.id))){
    const response=await fetch('despues/'+encodeURIComponent(p.id)+'.jpg');
    if(response.ok&&token===request&&!privado){
     const blob=URL.createObjectURL(await response.blob());
     try{const data=await imageData(blob);if(token===request&&!privado)updateAfter(data)}finally{URL.revokeObjectURL(blob)}
    }
   }
  }catch{if(token===request&&!before){estado.textContent='Fotografía no disponible';reintentar.hidden=false}}
 }
 reintentar.onclick=()=>go(index,null,true); slider.oninput=paint;
 Camara360.gestos(canvas,()=>({yaw,pitch,apertura}),v=>{
   yaw=v.yaw; pitch=v.pitch; apertura=v.apertura; moviendo=true;paint();sourceLink();
   clearTimeout(reposo);reposo=setTimeout(()=>{moviendo=false;paint()},125)
 });
 addEventListener('resize',paint);
 addEventListener('message',async e=>{
  if(e.origin!==location.origin||e.source!==parent)return;const d=e.data||{};
  if(d.tipo==='ir360'){
   const r=routes.find(r=>r.id===d.ruta&&r.puntos.some(p=>p.id===d.punto));
   if(r){route=r;document.getElementById('selRuta').value=r.id;go(r.puntos.findIndex(p=>p.id===d.punto),d.heading)}
  }
  if(d.tipo==='version360'){
   if(Number.isFinite(d.heading))yaw=d.heading*Math.PI/180;
   if(['actual','amalaya'].includes(d.version))window.amalayaVersion=d.version;
   if(before)updateAfter(after);sourceLink()
  }
  if(d.tipo==='render360'&&d.punto===route?.puntos[index]?.id&&typeof d.dataUrl==='string'&&d.dataUrl.startsWith('data:image/')){
   const sec=++renderSeq;
   try{const data=await imageData(d.dataUrl);if(sec===renderSeq){privado=data;if(before)updateAfter(data)}}catch{}
  }
 });
 try{
  const [red,niveles]=await Promise.all([Camara360.cargarRutas(),Camara360.niveles(params)]);
  routes=red.rutas;disponibles=red.renders;roll=niveles;
  route=routes.find(r=>r.id===params.get('r'))||routes.find(r=>r.puntos.some(p=>p.id===params.get('p')))||routes[0];
  const select=document.getElementById('selRuta');
  select.replaceChildren(...routes.map(r=>new Option(r.nombre,r.id)));select.value=route.id;
  select.onchange=()=>{route=routes.find(r=>r.id===select.value);go(0)};
  go(Math.max(0,route.puntos.findIndex(p=>p.id===params.get('p'))));
  if(parent!==window)parent.postMessage({tipo:'amalaya:360-ready'},location.origin);
 }catch{
  estado.textContent='No se pudo abrir el recorrido';reintentar.hidden=false;reintentar.onclick=()=>location.reload();google.style.display='none';
 }
}
