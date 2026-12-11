// Overview LOD (opt-in liteLod): the phone binary must carry every LOD wall and
// opening panel, and none of the perforated surfaces it replaces; the walk view
// must keep those real openings. Generic for every building that opts in.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3,Color} from 'three';
import {crearMundoLigero} from './mundo-ligero.mjs';
import {lodTriangles,LOD_OFFSET} from './lod-ligero.mjs';
const root='public/levantamiento/';
const bytes=await readFile(root+'modelo-ligero.bin'),meta=JSON.parse(await readFile(root+'modelo-ligero.json'));
const key=(v,color)=>[v.slice(0,3).join(','),v.slice(3,6).join(','),v.slice(6,9).join(',')].sort().join(';')+';'+color;
const actual=new Set(),actualTriangles=[];
for(let i=0;i<bytes.length;i+=20){
 const xyz=Array.from({length:9},(_,j)=>bytes.readInt16LE(i+j*2));
 actual.add(key(xyz,meta.palette[bytes.readUInt16LE(i+18)]));actualTriangles.push(xyz);
}
// Same shading and 5 cm quantization as generar-vista-ligera.mjs.
const quantized=(vs,hex,minimum=.005)=>{
 const n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])),size=n.length();if(size<minimum)return null;
 const shade=.68+.32*Math.abs((n.x*-.3+n.y+n.z*.25)/(size*1.074));
 const color='#'+[(hex>>16)&255,(hex>>8)&255,hex&255].map(v=>Math.round(v*shade).toString(16).padStart(2,'0')).join('');
 const v=vs.flatMap(p=>p.toArray().map(x=>Math.round(x/.05))),a=[0,1,2].map(j=>v[3+j]-v[j]),b=[0,1,2].map(j=>v[6+j]-v[j]);
 if(a[1]*b[2]===a[2]*b[1]&&a[2]*b[0]===a[0]*b[2]&&a[0]*b[1]===a[1]*b[0])return null;
 return key(v,color);
};
{
 // Same world the generator exports (territorial material merge disabled).
 const {world}=await crearMundoLigero('public/levantamiento');world.updateMatrixWorld(true);
 // C30 keeps selected details as actual, quantized geometry. Check every
 // surviving face, including the wire mesh in front of its deep backing.
 const requiredC30=['malla de Serdán','postes de malla','lamas de cortina','chevrones','junta de Serdán',
  'diagonales de Garmendia','peldaños del banco','pasamanos del banco','apoyos del banco','rampa azul poniente','rampa longitudinal oriente',
  'descanso poniente','descanso oriente','pretil de rampa oriente','barandal de rampa oriente','fondo del pórtico','vanos del fondo del pórtico',
  'portón del patio','cinco arcos del pórtico','abanicos del paño rojo','remates','rosetones',
  'molduras','columnas del pórtico','balaustrada','barandal de rampa','hileras de azotea poniente','cubierta central','cubierta oriental'];
 const retained=new Map(requiredC30.map(name=>['C30 · '+name,new Set()]));
 world.traverse(m=>{
  const matched=retained.get(m.name);
  if(!m.isMesh||!matched)return;
  assert(m.userData.liteStructural&&m.userData.lite!=='skip',m.name+' debe exportarse');
  const pos=m.geometry.attributes.position;
  for(let i=0;i<pos.count;i+=3){
   const vs=[0,1,2].map(j=>new Vector3().fromBufferAttribute(pos,i+j).applyMatrix4(m.matrixWorld));
   const k=quantized(vs,m.material.color.getHex());
   if(k){assert(actual.has(k),m.name+': triángulo ausente del binario');matched.add(k);}
  }
 });
 for(const [name,matched] of retained)assert(matched.size>=2,name+': rasgo sin superficie legible en coordenadas cuantizadas');
 console.log(JSON.stringify({rasgosC30:Object.fromEntries([...retained].map(([name,matched])=>[name,matched.size]))}));
 // The C20 phone mesh uses the surface facing the street for each feature.
 // Check the exact quantized coordinates and baked color against the shipped file.
 const facadeTags=new Set(),represented=new Set();
 world.traverse(m=>{
  const front=m.userData?.liteFront;
  if(!m.isMesh||!front)return;
  assert(Math.abs(Math.hypot(...front)-1)<1e-6,'normal exterior de fachada');
  const tag=m.userData.liteFeature;
  facadeTags.add(tag);
  const positions=m.geometry.attributes.position;
  for(let i=0;i<positions.count;i+=3){
   const vs=[0,1,2].map(j=>new Vector3().fromBufferAttribute(positions,i+j).applyMatrix4(m.matrixWorld));
   const n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize();
   if(n.x*front[0]+n.z*front[1]<.70)continue;
   const k=quantized(vs,m.material.color.getHex());
   if(!k)continue;
   assert(actual.has(k),tag+': falta la superficie que mira a la calle');
   represented.add(tag);
  }
 });
 assert.deepEqual(represented,facadeTags,'todos los rasgos conservan superficie en el ligero');
 // P14, 124/C3-09: both directions of the observed grille and the inclined
 // awning survive in the packed overview. Its top and underside matter in a
 // street camera, so a single fascia is insufficient.
 for(const name of ['reja','travesaño de reja']){
  assert(represented.has('C3-09/0/Paramento · '+name),'C3-09: '+name+' ausente en la cara norte');
 }
 let canopyFaces=0;
 world.traverse(m=>{
  if(!m.isMesh||m.name!=='Paramento · marquesina inclinada')return;
  let owner=m.parent;
  while(owner&&!owner.userData.buildingId)owner=owner.parent;
  if(owner?.userData.buildingId!=='C3-09')return;
  const positions=m.geometry.attributes.position;
  for(let i=0;i<positions.count;i+=3){
   const vertices=[0,1,2].map(j=>new Vector3().fromBufferAttribute(positions,i+j).applyMatrix4(m.matrixWorld));
   const face=quantized(vertices,m.material.color.getHex());
   assert(face&&actual.has(face),'C3-09: cara de visera ausente en el binario');
   canopyFaces++;
  }
 });
 assert.equal(canopyFaces,12,'C3-09: seis caras de la marquesina del acceso');
 for(const id of ['C2-04','C2-05','C2-06','C2-07','C2-08']){
  assert([...represented].some(tag=>tag.startsWith(id+'/')),id+': frente sin geometría en el ligero');
 }
 // C20/35 Obregón must be exercised explicitly. Labels and palette entries can
 // change, so count real binary triangles only by their quantized position on
 // registered edge 2. This prevents a flat two-rectangle LOD from passing while
 // both frontons, both window grilles or the glazed fanlight are absent.
 let c20_35;world.traverse(o=>{if(o.userData?.buildingId==='C2-04')c20_35=o;});
 assert(c20_35?.userData?.fittedPlan?.points,'C2-04: planta registrada disponible');
 const [a,b]=[c20_35.userData.fittedPlan.points[2],c20_35.userData.fittedPlan.points[3]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];
 const positionCounts={fronton1:0,fronton2:0,rejas:0,abanico:0};
 for(const xyz of actualTriangles){
  const x=(xyz[0]+xyz[3]+xyz[6])*.05/3,y=(xyz[1]+xyz[4]+xyz[7])*.05/3,z=(xyz[2]+xyz[5]+xyz[8])*.05/3,dx=x-a[0],dz=z-a[1],s=dx*u[0]+dz*u[1],t=Math.abs(dx*u[1]-dz*u[0]);
  if(Math.abs(s-4.35)<.96&&y>3.70&&y<4.32&&t<.50)positionCounts.fronton1++;
  if(Math.abs(s-6.45)<.96&&y>3.70&&y<4.32&&t<.50)positionCounts.fronton2++;
  if((Math.abs(s-4.35)<.77||Math.abs(s-6.45)<.77)&&y>.48&&y<2.92&&t<.50)positionCounts.rejas++;
  if(Math.abs(s-1.75)<1.105&&y>3.25&&y<4.60&&t<.50)positionCounts.abanico++;
 }
 assert(positionCounts.fronton1>=6&&positionCounts.fronton2>=6,'C2-04 arista 2: ambos frontones presentes en binario');
 assert(positionCounts.rejas>=20,'C2-04 arista 2: rejas de ambas ventanas presentes en binario');
 assert(positionCounts.abanico>=20,'C2-04 arista 2: abanico acristalado presente en binario');
 console.log(JSON.stringify({rasgosC20_35_arista2:positionCounts}));
 // Presence is insufficient: R7 carried the fanlight triangles behind the proud
 // green LOD panel. From both archived 440×956 cameras, aim at quantized fanlight
 // surfaces and require their own component to win the first ray intersection.
 // Classification uses geometry only—neither palette values nor face counts.
 const geometryKey=q=>[q.slice(0,3).join(','),q.slice(3,6).join(','),q.slice(6,9).join(',')].sort().join(';');
 const binaryTriangles=actualTriangles.map(q=>({q,key:geometryKey(q),p:[0,1,2].map(i=>new Vector3(q[i*3]*.05,q[i*3+1]*.05,q[i*3+2]*.05))}));
 const componentKeys={vidrio:new Set(),travesano:new Set(),radios:new Set()},componentName={
  vidrio:'Paramento · vidrio del abanico',travesano:'Paramento · travesaño del abanico',radios:'Paramento · radios del abanico'};
 world.traverse(m=>{
  if(!m.isMesh||!m.userData?.liteFeature?.startsWith('C2-04/2/'))return;
  const component=Object.keys(componentName).find(k=>m.name===componentName[k]);if(!component)return;
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i+=3){
   const vs=[0,1,2].map(j=>new Vector3().fromBufferAttribute(p,i+j).applyMatrix4(m.matrixWorld));
   const q=vs.flatMap(v=>v.toArray().map(n=>Math.round(n/.05))),a1=[0,1,2].map(j=>q[3+j]-q[j]),b1=[0,1,2].map(j=>q[6+j]-q[j]);
   if(a1[1]*b1[2]===a1[2]*b1[1]&&a1[2]*b1[0]===a1[0]*b1[2]&&a1[0]*b1[1]===a1[1]*b1[0])continue;
   componentKeys[component].add(geometryKey(q));
  }
 });
 const componentIndices=Object.fromEntries(Object.entries(componentKeys).map(([k,keys])=>[k,new Set(binaryTriangles.flatMap((t,i)=>keys.has(t.key)?[i]:[]))]));
 for(const [name,indices] of Object.entries(componentIndices))assert(indices.size>0,'C2-04 abanico: '+name+' presente en binario');
 const rayHit=(origin,direction)=>{let best=Infinity,index=-1;
  for(let i=0;i<binaryTriangles.length;i++){
   const [v0,v1,v2]=binaryTriangles[i].p,e1=v1.clone().sub(v0),e2=v2.clone().sub(v0),h=direction.clone().cross(e2),det=e1.dot(h);if(Math.abs(det)<1e-9)continue;
   const inv=1/det,s=origin.clone().sub(v0),u1=inv*s.dot(h);if(u1<0||u1>1)continue;
   const q=s.clone().cross(e1),v=inv*direction.dot(q);if(v<0||u1+v>1)continue;
   const t=inv*e2.dot(q);if(t>1e-4&&t<best){best=t;index=i;}
  }return index;
 };
 const cameras=[
  {name:'35-estacion-1',position:new Vector3(-6.019389829384636,2.6,18.953668832386406),heading:166.13,pitch:2,fov:80},
  {name:'35-estacion-2',position:new Vector3(4.262654872866278,2.6,18.050394553252502),heading:229.51,pitch:2,fov:80}
 ],exposure={};
 for(const camera of cameras){
  const h=camera.heading*Math.PI/180,p=camera.pitch*Math.PI/180,forward=new Vector3(Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p)),right=new Vector3(Math.cos(h),0,Math.sin(h)),up=right.clone().cross(forward),f=440/(2*Math.tan(camera.fov*Math.PI/360));exposure[camera.name]={};
  for(const [component,indices] of Object.entries(componentIndices)){let visible=0,inFrame=0;
   for(const i of indices){const target=binaryTriangles[i].p.reduce((s,v)=>s.add(v),new Vector3()).multiplyScalar(1/3),rel=target.clone().sub(camera.position),depth=rel.dot(forward),x=220+f*rel.dot(right)/depth,y=478-f*rel.dot(up)/depth;if(depth<=.15||x<0||x>=440||y<0||y>=956)continue;inFrame++;
    const winner=rayHit(camera.position,target.clone().sub(camera.position).normalize());if(indices.has(winner))visible++;
   }
   assert(inFrame>0,camera.name+': '+component+' proyectado dentro de 440×956');
   assert(visible>0,camera.name+': '+component+' ocluido en primer impacto');exposure[camera.name][component]={inFrame,visible};
  }
 }
 console.log(JSON.stringify({exposicionC20_35_abanico_440x956:exposure}));
 const owners=[];world.traverse(o=>{if(o.userData.liteLod)owners.push(o);});
 assert(owners.length>=1,'Al menos un edificio con LOD de vista ligera');
 const ids=owners.map(o=>o.userData.buildingId);assert(ids.includes('D1-12'),'El 89 (D1-12) usa LOD');
 assert.equal(meta.lod?.walls,owners.reduce((s,o)=>s+o.userData.liteLod.length,0),'Muros LOD declarados en el binario');
 const report=[];
 for(const owner of owners){
  const id=owner.userData.buildingId,lodKeys=new Set(),grilleParts=new Set();let lodFaces=0,skipped=0,openings=0;
  for(const w of owner.userData.liteLod){
   assert(w.length>0&&w.height>0&&w.matrix.length===16&&w.matrix.every(Number.isFinite),id+': muro LOD válido');
   for(const v of w.bays){openings++;
    assert(v.x-v.w/2>=-1e-6&&v.x+v.w/2<=w.length+1e-6&&v.b>=-1e-6&&v.b+v.h<=w.height+1e-6,id+': vano dentro del muro');
    assert(/^#[0-9a-f]{6}$/i.test(v.color),id+': color del vano');
   }
   // Opening panels stand outside the wall plane: the outward normal is local +z.
   const e=w.matrix,normal=new Vector3(e[8],e[9],e[10]).normalize();
   for(const t of lodTriangles(w,Vector3)){
    if(t.part==='vano'){const origin=new Vector3(e[12],e[13],e[14]);assert(Math.abs(t.vs[0].clone().sub(origin).dot(normal)-LOD_OFFSET)<1e-6,id+': panel 6 cm al frente');}
    const grille=t.part.startsWith('reja-');
    const k=quantized(t.vs,new Color(t.color).getHex(),grille?1e-6:.005);if(!k)continue;
    assert(actual.has(k),id+': cara LOD ausente del binario ('+t.part+')');lodFaces++;lodKeys.add(k);
    if(grille)grilleParts.add(t.part);
   }
  }
  // Perforated shells, recessed fills and hidden floor slabs stay in the walk, but
  // not in the overview; roofs keep only their upward cap, boxes lose underside/ends.
  const skipMeshes=[],topMeshes=[],boxMeshes=[];owner.traverse(m=>{if(!m.isMesh)return;if(m.userData.lite==='skip')skipMeshes.push(m);if(m.userData.lite==='top')topMeshes.push(m);if(m.userData.lite==='caras')boxMeshes.push(m);});
  assert(skipMeshes.length>0,id+': el recorrido conserva los vanos perforados');
  assert(topMeshes.length>0,id+': cubierta con tapa superior en la vista ligera');
  let roofCap=0,roofKept=0;
  for(const m of topMeshes){const p=m.geometry.attributes.position,hex=m.material.color.getHex();
   for(let i=0;i<p.count;i+=3){const vs=[0,1,2].map(j=>new Vector3().fromBufferAttribute(p,i+j).applyMatrix4(m.matrixWorld)),n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])),size=n.length();if(size<.005)continue;
    const k=quantized(vs,hex);if(n.y/size>=.999){roofCap+=size/2;if(k){assert(actual.has(k),id+': tapa de cubierta ausente de la vista ligera');roofKept++;}}
    else if(k)assert(!actual.has(k),id+': canto o fondo de cubierta presente en la vista ligera');}}
  assert(roofCap>1&&roofKept>0,id+': área de cubierta conservada');
  if(id==='D1-12'){
   assert.equal(openings,72);
   for(const part of ['reja-baja-base','reja-baja-marco','reja-baja-barras','reja-baja-corona','reja-alta-barras','reja-alta-aros'])assert(grilleParts.has(part),'C11: falta '+part);
  }
  for(const m of boxMeshes){const p=m.geometry.attributes.position,hex=m.material.color.getHex();
   for(let i=0;i<p.count;i+=3){const vs=[0,1,2].map(j=>new Vector3().fromBufferAttribute(p,i+j).applyMatrix4(m.matrixWorld)),n=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])),size=n.length(),k=quantized(vs,hex);if(!k)continue;
    if(n.y/size<-.999||size<.05)assert(!actual.has(k),id+': fondo de pretil o equipo presente en la vista ligera');}}
  for(const m of skipMeshes){
   const p=m.geometry.attributes.position,hex=m.material.color.getHex();
   for(let i=0;i<p.count;i+=3){
    const vs=[0,1,2].map(j=>new Vector3().fromBufferAttribute(p,i+j).applyMatrix4(m.matrixWorld)),k=quantized(vs,hex);
    // A plain wall's outer face is the same surface as its LOD quad.
    if(!k||lodKeys.has(k))continue;assert(!actual.has(k),id+': superficie perforada presente en la vista ligera');skipped++;
   }
  }
  report.push({id,muros:owner.userData.liteLod.length,vanos:openings,carasLOD:lodFaces,carasReemplazadas:skipped,cubiertaM2:+roofCap.toFixed(1)});
 }
 console.log(JSON.stringify({pass:true,edificios:report}));
}
