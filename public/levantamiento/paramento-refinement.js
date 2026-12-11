import { applyB302Front } from './c23-47-fachada.js?v=e54e264c52b0';
import {addC21BarraCrown} from './c21-42-crown.js?v=17eebe1805b5';
import {FRONT_BUILDINGS,ROUND2_BUILDINGS,HEIGHT_REVIEWS,COURTYARD_REVIEWS,JOIN_REVIEWS,PARAMENTO_VERSION} from './paramento-data.js?v=ebda05b2b885';
import {PARAMENTO_SIDEWALKS} from './paramento-sidewalks.js?v=e340a4ae2ece';
import {footprintColliderCells} from './isc58-refinement.js?v=76eca0365d35';
import {CUADRA_DETAILS} from './cuadra-detail-data.js?v=ade9bfa09eca';
import {applyObregonApprox} from './obregon-aproximado-data.js?v=007ebc27ff03';
import {addC113SouthRail} from './c1-13-barandal.js';
import {fachada as fachadaFabrica} from './fabrica-fachadas.js?v=3b7f2a768403';
import {applyC26Facade} from './c26-56-refinement.js?v=b7d3695115e6';
import {C24_64} from './c24-64-data.js?v=b29805b2a0d4';
import {C24_65_ACCESS} from './c24-65-data.js?v=491a2b0f1186';
import {addC32Extras} from './c32-extras.js?v=52e8ec5459fd';
import {applyC25Facades} from './fachadas-c25.js?v=1e4f0eb4468c';
import {prepararVisibilidadSerHsbc} from './ocultacion-58.js?v=f8165638f3a4';

// Rounded visual outline stays inside the existing convex surveyed/estimated envelope.
// Source distances preserve facade identity across the rounded corner; no new parcel anchors.
export function roundedFront(points,facades,radii={}){
 const n=points.length,L=points.map((a,i)=>Math.hypot(points[(i+1)%n][0]-a[0],points[(i+1)%n][1]-a[1]));
 const r=points.map((_,i)=>Math.min(radii[i]||0,L[(i+n-1)%n]*.4,L[i]*.4));
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),at=(i,x)=>lerp(points[i],points[(i+1)%n],x/L[i]);
 const spans=[];
 for(let i=0;i<n;i++){
  const j=(i+1)%n,lo=r[i],hi=L[i]-r[j];
  spans.push({a:at(i,lo),b:at(i,hi),edge:i,lo,hi});
  if(r[j]){const a=at(i,hi),b=points[j],c=at(j,r[j]),steps=8;
   const bez=t=>lerp(lerp(a,b,t),lerp(b,c,t),t);
   for(let k=0;k<steps;k++){const t=k/steps,u=(k+1)/steps,first=k<steps/2;
    spans.push({a:bez(t),b:bez(u),edge:first?i:j,lo:first?hi+2*t*r[j]:(2*t-1)*r[j],hi:first?hi+2*u*r[j]:(2*u-1)*r[j]});}
  }
 }
 return {points:spans.map(v=>v.a),facades:spans.map((v,edge)=>{
  const f=facades.find(f=>f.edge===v.edge)||{plain:true},len=Math.hypot(v.b[0]-v.a[0],v.b[1]-v.a[1]),scale=len/(v.hi-v.lo);
  const bays=(f.bays||[]).flatMap(b=>{const lo=Math.max(v.lo,b.x-b.w/2),hi=Math.min(v.hi,b.x+b.w/2);return hi-lo>.06?[{...b,x:((lo+hi)/2-v.lo)*scale,w:(hi-lo)*scale,frameWidth:.035,recess:b.recess??.025,fragment:true,frameLeft:lo<=b.x-b.w/2+.001,frameRight:hi>=b.x+b.w/2-.001}]:[]});
  const bands=(f.bands||[]).flatMap(b=>{if(b.x===undefined&&b.w===undefined)return[b];const lo=Math.max(v.lo,(b.x??L[v.edge]/2)-(b.w??L[v.edge])/2),hi=Math.min(v.hi,(b.x??L[v.edge]/2)+(b.w??L[v.edge])/2);return hi>lo?[{...b,x:((lo+hi)/2-v.lo)*scale,w:(hi-lo)*scale}]:[]});
  const fins=f.localizeFins?(f.fins||[]).filter(fin=>fin.x>=v.lo&&fin.x<=v.hi).map(fin=>({...fin,x:(fin.x-v.lo)*scale})):f.fins;
  return {...f,edge,bays,bands,fins};
 })};
}

// C1-13: local December 2023 facade observations, on the existing visual
// footprint. Positions and sizes are estimates; east coverage is a close crop,
// not a survey or a count of the complete side. No hidden openings are inferred.
export function registro82(p){
 if(p.id!=='C1-13')return p;
 const purple='#5b3c66',blue='#478eb7';
 const east=[
  {x:5.2,w:1.25,h:2.85,b:.05,archFrameColor:purple,fillColor:'#45545a',barColor:blue,frontBars:true},
  {x:8.7,w:1.35,h:2.9,b:.05,blind:true,archFrameColor:purple,fillColor:purple},
  {x:12.6,w:1.15,h:2.8,b:.05,noBars:true,archFrameColor:purple,fillColor:'#318cc8'}
 ];
 // Values below start at the curved corner; reverse them for the fitted
 // south edge, which runs from the courtyard toward the corner.
 const southFromCorner=[
  {x:4.0,w:1.45,h:2.45,b:.05,rect:true,door:true,frameColor:purple,fillColor:'#487991',barColor:blue,frontBars:true,paintedArch:purple},
  {x:6.3,w:1.6,h:1.65,b:.85,rect:true,frameColor:purple,fillColor:'#596c70',barColor:blue,frontBars:true,paintedArch:purple},
  {x:9.3,w:1.8,h:2.5,b:.05,rect:true,door:true,frameColor:purple,fillColor:'#596c70',barColor:blue,frontBars:true,paintedArch:purple},
  {x:12.6,w:1.35,h:2.45,b:.05,rect:true,door:true,frameColor:purple,fillColor:'#487991',barColor:blue,frontBars:true,paintedArch:purple},
  {x:2.25,w:.85,h:.7,b:3.3,rect:true,fillColor:'#4e6267',barColor:blue,frontBars:true},
  {x:5.5,w:1.55,h:.85,b:4.35,rect:true,mullion:true,frameColor:'#826d57',fillColor:'#4e6267',barColor:'#bdd4cb',frontBars:true},
  {x:14.1,w:1.1,h:.85,b:4.35,rect:true,fillColor:'#4e6267',barColor:'#bdd4cb',frontBars:true}
 ];
 const length=Math.hypot(p.points[3][0]-p.points[2][0],p.points[3][1]-p.points[2][1]);
 const south=southFromCorner.map(b=>({...b,x:length-b.x}));
 // The east frontage is split by an existing fitted-plan vertex. Retain only
 // the three observed local features; their progression is approximate.
 const eastNear=[{...east[0],x:6.05}];
 const eastFar=[{...east[1],x:3.2},{...east[2],x:6.7}];
 // Apply the photographed imposts at the springline of the existing arches.
 const imposts=bays=>bays.flatMap(bay=>[-1,1].flatMap(side=>{
  const x=bay.x+side*(bay.w/2+.13),spring=bay.b+bay.h-bay.w/2;
  return [
   {x,y:spring-.09,w:.30,h:.08,d:.16,color:purple,feature:'C1-13/Molduras de jambas este'},
   {x,y:spring,w:.38,h:.10,d:.22,color:'#6e5073',feature:'C1-13/Molduras de jambas este'},
  ];
 }));
 const pilaster={x:4.9,b:.7,h:4.47,w:.28,d:.12,color:purple};
 const capital=[
  {y:5.08,w:.40,h:.12,d:.17,color:purple},
  {y:5.19,w:.53,h:.10,d:.24,color:'#6e5073'},
  {y:5.28,w:.65,h:.08,d:.29,color:purple},
 ].map(tier=>({...tier,x:pilaster.x,feature:'C1-13/Coronación de pilastra este'}));
 return {...p,facades:p.facades.map(f=>{
  if(f.edge===2)return {...f,c113Side:'sur',bays:south};
  if(f.edge===3)return {...f,c113Side:'este',bays:eastNear,reverseBands:true,bands:[...(f.bands||[]),...imposts(eastNear)]};
  if(f.edge===4)return {...f,c113Side:'este',bays:eastFar,reverseBands:true,
   bands:[...(f.bands||[]),{x:3.2,w:1.0,y:5.93,h:.12,d:.20,color:purple},...imposts(eastFar),...capital],
   localizeFins:true,reverseFins:true,fins:[...(f.fins||[]),pilaster]};
  return f;
 })};
}

// Uses the scene's own constructors, including in the preserved compiled viewer.
export function applyParamento(world,colliders,R){
 const overview=R.overviewExport===true;
 if(world.userData.paramento)return world.userData.paramento;
 let template,boxTemplate,bufferTemplate;
 world.traverse(o=>{if(!bufferTemplate&&o.geometry?.type==='BufferGeometry')bufferTemplate=o.geometry;if(!template&&o.geometry?.type==='ExtrudeGeometry'&&o.geometry.parameters.shapes?.getPoints)template=o;if(!boxTemplate&&o.geometry?.type==='BoxGeometry')boxTemplate=o;});
 if(!template||!boxTemplate)throw Error('Paramento: missing native geometry templates');
 const Shape=template.geometry.parameters.shapes.constructor,Extrude=template.geometry.constructor,Box=boxTemplate.geometry.constructor,Mesh=template.constructor,Group=world.constructor;
 const material=(color)=>{const m=(Array.isArray(template.material)?template.material[0]:template.material).clone();for(const k of Object.keys(m))if(m[k]?.isTexture)m[k]=null;m.color.set(color);m.side=2;m.transparent=false;m.opacity=1;return m;};
 const mats=new Map();const mat=c=>{if(!mats.has(c))mats.set(c,material(c));return mats.get(c)};
 const shape=pts=>{const s=new Shape();s.moveTo(...pts[0]);for(const p of pts.slice(1))s.lineTo(...p);s.closePath();return s;};
 const extrude=(s,depth,curveSegments=14)=>new Extrude(s,{depth,bevelEnabled:false,curveSegments});
 // Preserve named features through per-material batching and phone export.
 function feature(m,name){m.userData.liteFeature='C30 · '+name;return m;}
 const ring=s=>{const pts=s.getPoints().map(v=>[v.x,-v.y]);if(pts.length>1&&Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<1e-7)pts.pop();return pts;};
 function solidCells(points,holes=[]){
  let cells=footprintColliderCells(points.map(([x,z])=>({x,z})),.2);
  for(const hole of holes)cells=clipCells(cells,hole);
  return cells;
 }
 // Keep collision above a recessed doorway and on both sides of its threshold.
 // With no head height the rectangular subtraction is the ordinary courtyard cut.
 function clipCells(cells,outline,headHeight){
  const cuts=footprintColliderCells(outline.map(([x,z])=>({x,z})),.2);
  for(const cut of cuts)cells=cells.flatMap(cell=>{
   const x0=Math.max(cell.minX,cut.minX),x1=Math.min(cell.maxX,cut.maxX);
   const z0=Math.max(cell.minZ,cut.minZ),z1=Math.min(cell.maxZ,cut.maxZ);
   if(x1<=x0||z1<=z0||headHeight!==undefined&&cell.minY>=headHeight)return [cell];
   const rest=[];
   if(cell.minZ<z0)rest.push({...cell,maxZ:z0});
   if(z1<cell.maxZ)rest.push({...cell,minZ:z1});
   if(cell.minX<x0)rest.push({...cell,maxX:x0,minZ:z0,maxZ:z1});
   if(x1<cell.maxX)rest.push({...cell,minX:x1,minZ:z0,maxZ:z1});
   if(headHeight!==undefined)rest.push({minX:x0,maxX:x1,minZ:z0,maxZ:z1,minY:headHeight});
   return rest;
  });
  return cells;
 }
 function sectionCells(section){
  let cells=solidCells(section.points,section.holes);
  for(const face of section.facades||[])for(const bay of face.bays||[]){
   if(!bay.storefront?.walkIn&&!bay.walkInRecess)continue;
   const a=section.points[face.edge],b=section.points[(face.edge+1)%section.points.length];
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
   // Same local frame as wall(): local +z is outside all oriented facade rings.
   const at=(x,z)=>[a[0]+ux*x-uz*z,a[1]+uz*x+ux*z];
   const left=bay.x-bay.w/2+.045,right=bay.x+bay.w/2-.045,back=-(bay.walkInRecess?bay.recess:bay.storefront.depth)+.06;
   cells=clipCells(cells,[at(left,.30),at(right,.30),at(right,back),at(left,back)],.05+bay.b+bay.h);
  }
  return cells;
 }
 function mesh(g,m,parent,name){const o=new Mesh(g,mat(m));o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 function block(parent,x,y,z,w,h,d,color,name){const m=mesh(new Box(w,h,d),color,parent,name);m.position.set(x,y,z);return m;}
 function rod(parent,a,b,width,color,name){const delta=new R.Vector3(...b).sub(new R.Vector3(...a)),length=delta.length();if(length<1e-5)return;
  const m=block(parent,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,length,width,width,color,name);m.quaternion.setFromUnitVectors(new R.Vector3(1,0,0),delta.normalize());return m;}
 function observedGrille(wall,bay){
  const group=new Group();
  wall.add(group);
  if(bay.cage){
   const {width,bottom,top,depth,barCount,railLevels,color,frame,plinth}=bay.cage;
   const half=width/2;
   const profile=[[-half,.07],[-half+.045,depth*.79],[-half+.16,depth],
                  [half-.16,depth],[half-.045,depth*.79],[half,.07]];
   const pointOnFront=x=>{
    const i=profile.findIndex(([px])=>px>=x);
    if(i===0)return profile[0][1];
    const [ax,az]=profile[i-1],[bx,bz]=profile[i];
    return az+(bz-az)*(x-ax)/(bx-ax);
   };
   const outline=[
    [bay.x-half-.04,0],...profile.map(([x,z])=>[bay.x+x,z+(plinth.depth-depth)]),
    [bay.x+half+.04,0]
   ];
   const sill=extrude(shape(outline.map(([x,z])=>[x,-z])),plinth.height);
   sill.rotateX(-Math.PI/2);
   mesh(sill,plinth.color,group,'Base de jaula');
   for(const sign of [-1,1]){
    block(group,bay.x+sign*(frame.width-frame.thickness)/2,frame.top/2,.023,
      frame.thickness,frame.top,.049,frame.color,'Marco oscuro');
   }
   block(group,bay.x,frame.top-frame.thickness/2,.024,frame.width,frame.thickness,.05,frame.color,'Marco oscuro');
   for(const y of railLevels){
    for(let i=1;i<profile.length;i++){
     const [a,b]=profile.slice(i-1,i+1);
     rod(group,[bay.x+a[0],y,a[1]],[bay.x+b[0],y,b[1]],.026,color,'Travesaños de jaula');
    }
   }
   for(let i=0;i<barCount;i++){
    const u=-half+i*width/(barCount-1),x=bay.x+u,z=pointOnFront(u);
    const finial=i===(barCount-1)/2?.195:.115;
    block(group,x,(bottom+top+finial)/2,z,.021,top+finial-bottom,.021,color,'Barrotes de jaula');
    const crown=shape([[x-.024,top+finial-.046],[x,top+finial+.018],
                       [x+.024,top+finial-.046],[x,top+finial-.06]]);
    mesh(extrude(crown,.018),color,group,'Coronamiento de jaula').position.z=z-.009;
   }
  }else{
   const {rows,color}=bay.horizontalGrille,pitch=bay.h/(rows+1);
   for(let i=1;i<=rows;i++){
    block(group,bay.x,bay.b+i*pitch,-.065,bay.w,.023,.025,color,'Barras horizontales');
    if(i===rows)continue;
    const cy=bay.b+(i+.5)*pitch;
    const circle=(r)=>Array.from({length:12},(_,j)=>{
     const angle=j*Math.PI/6;
     return [bay.x+r*Math.cos(angle),cy+r*1.15*Math.sin(angle)];
    });
    const loop=shape(circle(pitch*.45));
    loop.holes.push(shape(circle(pitch*.32)));
    mesh(extrude(loop,.017),color,group,'Aros centrales').position.z=-.067;
   }
  }
  // The overview emits its own quantized silhouette from the same bay data.
  for(const m of group.children){
   m.userData.lite='skip';
   m.userData.liteFeature='D1-12/Bavispe/'+m.name;
  }
 }
 function facetedFeature(parent,xyz,indices,color,label){
  const geo=new bufferTemplate.constructor();
  geo.setAttribute('position',new bufferTemplate.attributes.position.constructor(xyz,3));
  geo.setIndex(indices);geo.computeVertexNormals();return feature(mesh(geo,color,parent,label),label);
 }
 // A wire ribbon uses its observed width in the façade plane. Small depth
 // offsets separate crossed wires. The sill, reveal and backing retain volume.
 function ribbon(g,a,b,z,width,color,label){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  if(len<=width)return;
  const nx=-dy/len*width/2,ny=dx/len*width/2;
  const xyz=[a[0]-nx,a[1]-ny,z,b[0]-nx,b[1]-ny,z,b[0]+nx,b[1]+ny,z,a[0]+nx,a[1]+ny,z];
  facetedFeature(g,xyz,[0,1,2,0,2,3],color,label);
 }
 function chainLink(g,bay,spec,label){
  const w=bay.w-.08,h=bay.h-.08,x0=bay.x-w/2,y0=bay.b+.04;
  for(const slope of [-1,1]){
   for(let start=-h;start<w;start+=spec.spacing){
    const left=Math.max(0,start),right=Math.min(w,start+h);
    if(left>=right)continue;
    const y=x=>y0+(slope===1?x-start:h-x+start);
    ribbon(g,[x0+left,y(left)],[x0+right,y(right)],slope>0?.11:.12,spec.width,spec.color,label);
   }
  }
 }
 function arch(x,w,h,b=0){const r=w/2,s=new Shape();s.moveTo(x-r,b);s.lineTo(x+r,b);s.lineTo(x+r,b+h-r);s.absarc(x,b+h-r,r,0,Math.PI,false);s.closePath();return s;}
 function storefront(g,bay,color){
  const front=bay.storefront,d=front.depth,frame=front.frame||'#d1d0c8',y=bay.b;
  const left=bay.x-bay.w/2,right=bay.x+bay.w/2,back=-d+.035;
  if(front.walkIn){
   for(const x of [left,right])block(g,x,y+bay.h/2,-d/2,.09,bay.h,d,color,'Paramento · cierre jamba de pasaje');
  }
  block(g,bay.x,y+bay.h,-d/2,bay.w,.09,d,color,'Paramento · cierre cielo de pórtico');
  const glass=front.kind==='glass',pier=front.pierWidth??.12;
  for(const x of [left+pier/2,right-pier/2])
   block(g,x,y+bay.h/2,-d,pier,bay.h,.10,front.pierColor||color,'Paramento · cierre pilar posterior');
  const w=bay.w-2*pier;
  if(glass){
   const h=Math.min(bay.h,front.glassHeight??bay.h),frameWidth=.065;
   block(g,bay.x,y+bay.h/2,-d,bay.w-2*pier,bay.h,.08,color,'Paramento · cierre fondo del pórtico');
   block(g,bay.x,y+h/2,back,w,h,.065,bay.fillColor,'Paramento · cierre acristalado');
   const panels=front.panels??3;
   for(let i=0;i<=panels;i++)block(g,left+pier+w*i/panels,y+h/2,back+.04,frameWidth,h,.065,frame,'Paramento · cierre parteluz de vidrio');
   for(const dy of [.06,h*.76,h])block(g,bay.x,y+dy,back+.045,w,.06,.065,frame,'Paramento · cierre travesaño de vidrio');
  }else{
   block(g,bay.x,y+bay.h/2,-d,w,bay.h,.08,bay.fillColor,'Paramento · cierre cortina del pórtico');
   for(let dy=.14;dy<bay.h;dy+=.15)block(g,bay.x,y+dy,back+.018,w,.025,.045,'#a9a8a0','Paramento · cierre lama de cortina');
  }
 }
 function wall(parent,a,b,height,color,bays=[],ornament=false,details={}){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),g=new Group();g.position.set(a[0],.05,a[1]);g.rotation.y=Math.atan2(-dz,dx);parent.add(g);
  // On the phone's 5 cm grid, retain the face of the photographed C13 details.
  if(overview&&details.plain&&['D1-05','D1-06','D1-07'].includes(parent.userData.buildingId)){
   details={...details,liteExact:true,wideGrilles:true,
    liteFeaturePrefix:parent.userData.buildingId+'/'+a.join(',')+'/'+b.join(',')};
  }
  g.userData.c113Side=details.c113Side;
  // Limit the outside face of pieces along the narrow C14 street edge.
  const streetDepth=(offset,thickness)=>Math.min(offset,(details.streetProjectionLimit??Infinity)-thickness/2);
  const gableProfile=details.gableRise?[[0,height],[length/2,height+details.gableRise],[length,height]]:undefined;
  const eave=details.foldedEdge?.profile||gableProfile;
  const pitched=eave?.some(([,y])=>Math.abs(y-height)>1e-6);
  const face=shape([[0,0],[length,0],...(eave?[...eave].reverse():[[length,height],[0,height]])]);
  const opening=bay=>bay.rect?shape([[bay.x-bay.w/2,bay.b],[bay.x+bay.w/2,bay.b],[bay.x+bay.w/2,bay.b+bay.h],[bay.x-bay.w/2,bay.b+bay.h]]):arch(bay.x,bay.w,bay.h,bay.b);
  for(const bay of bays)face.holes.push(opening(bay));
  const oculus=({x,y,r})=>{const disk=new Shape();disk.absarc(x,y,r,0,2*Math.PI,false);return disk};
  for(const eye of details.oculi||[]){
   if(![eye.x,eye.y,eye.r].every(Number.isFinite)||eye.r<=0||eye.x-eye.r<0||eye.x+eye.r>length||eye.y-eye.r<0||eye.y+eye.r>height)throw Error('Paramento: óculo fuera de fachada');
   face.holes.push(oculus(eye));
  }
  const outside=[-dz/length,dx/length];
  const wallDepth=details.wallDepth??.22;
  const shell=mesh(extrude(face,wallDepth,details.curveSegments),color,g,'Paramento · muro con vanos reales');
  const liteSetback=overview&&bays.length?(details.liteWallSetback??0):0;
  shell.position.z=-wallDepth-liteSetback;
  if(details.feature)feature(shell,details.feature);
  for(const bay of bays){
   if(bay.storefront){
    storefront(g,bay,color);
   }else if(bay.portico){
    // Street View shows a recessed ground-floor frontage behind the columns.
    // Keep the setback as geometry, including the darker opening at the back.
    const back=mesh(extrude(opening(bay),.045),bay.fillColor||color,g,'Paramento · cierre del pórtico');back.position.z=-1.05;
    block(g,bay.x,bay.b+1.25,-.98,bay.w*.68,1.45,.055,'#465151','Paramento · cierre de ventana del pórtico');
   }else if(!bay.open){const fill=mesh(extrude(opening(bay),.045,details.curveSegments),bay.fillColor||(bay.blind?color:bay.wood?'#59472f':'#262e32'),g,'Paramento · cierre retranqueado');fill.position.z=-(bay.recess??.17);}
   if(bay.upperGrille){
    const panel=bay.upperGrille,cy=bay.b+panel.sill+panel.h/2;
    // Las piezas apoyan sobre la hoja retranqueada; el LOD proyecta sus caras visibles.
    const back=block(g,bay.x,cy,-(bay.recess??.17)+.055,panel.w,panel.h,.02,panel.backColor,'Paño de puerta');
    back.userData.liteFeature=panel.owner+' · paño de puerta';
    back.userData.lite='skip';
    for(let i=1;i<=panel.bars;i++){
     const x=bay.x-panel.w/2+i*panel.w/(panel.bars+1);
     const bar=block(g,x,cy,-(bay.recess??.17)+.08,panel.barWidth,panel.h,.03,panel.barColor,'Barrote de puerta');
     bar.userData.liteFeature=panel.owner+' · barrotes de puerta';
     bar.userData.lite='skip';
    }
   }
   if(bay.fragment&&bay.frameColor){const fw=bay.frameWidth;
    for(const y of [bay.b,bay.b+bay.h])block(g,bay.x,y,.04,bay.w,fw,.08,bay.frameColor,'Paramento · marco rectangular');
    if(bay.frameLeft)block(g,bay.x-bay.w/2,bay.b+bay.h/2,.04,fw,bay.h,.08,bay.frameColor,'Paramento · marco rectangular');
    if(bay.frameRight)block(g,bay.x+bay.w/2,bay.b+bay.h/2,.04,fw,bay.h,.08,bay.frameColor,'Paramento · marco rectangular');
   }else if(bay.rect&&bay.frameColor){const fw=bay.frameWidth??.10;const trim=shape([[bay.x-bay.w/2-fw,Math.max(0,bay.b-fw)],[bay.x+bay.w/2+fw,Math.max(0,bay.b-fw)],[bay.x+bay.w/2+fw,bay.b+bay.h+fw],[bay.x-bay.w/2-fw,bay.b+bay.h+fw]]);trim.holes.push(opening(bay));const frame=mesh(extrude(trim,.085),bay.frameColor,g,'Paramento · marco rectangular');frame.position.z=.005;}
   if(bay.recess>wallDepth){const depth=bay.recess-.11,shade=bay.revealColor||color;
    for(const x of [bay.x-bay.w/2,bay.x+bay.w/2])block(g,x,bay.b+bay.h/2,-depth/2-.1,.06,bay.h,depth,shade,'Paramento · cierre jamba profunda');
    for(const y of [bay.b,bay.b+bay.h])block(g,bay.x,y,-depth/2-.1,bay.w,.06,depth,shade,'Paramento · cierre dintel profundo');
   }
   if(bay.paintedArch&&(!bay.fragment||(bay.frameLeft&&bay.frameRight))){
    // Painted semicircle above the rectangular opening; does not cut the wall.
    const r=bay.w/2,paint=new Shape();paint.moveTo(bay.x-r,bay.b+bay.h);paint.absarc(bay.x,bay.b+bay.h,r,Math.PI,0,true);paint.closePath();
    const cap=mesh(extrude(paint,.025),bay.paintedArch,g,'Paramento · banda de fachada arco pintado');cap.position.z=.015;
   }
   if(bay.panelGrid){
    const {columns=[],rows=[],color,width=.075}=bay.panelGrid, z=-(bay.recess??.17)+.055;
    for(const x of columns)block(g,bay.x+(x-.5)*bay.w,bay.b+bay.h/2,z,width,bay.h-width,.075,color,'Paramento · despiece de vano');
    for(const y of rows)block(g,bay.x,bay.b+y*bay.h,z,bay.w-width,width,.075,color,'Paramento · despiece de vano');
   }
   const radius=bay.w/2,spring=bay.b+bay.h-radius;
   if(!bay.rect&&(bay.archUpperFill||bay.fanlight)){
    const cap=new Shape();cap.moveTo(bay.x-radius,spring);cap.lineTo(bay.x+radius,spring);
    cap.absarc(bay.x,spring,radius,0,Math.PI,false);cap.closePath();
    const panel=mesh(extrude(cap,.045,details.curveSegments),bay.fanlight?.glass||bay.archUpperFill,g,bay.fanlight?'Paramento · vidrio del abanico':'Paramento · tímpano de arco');
    const z=-(bay.recess??.17)+.050;panel.position.z=z;
    if(bay.fanlight){
     const color=bay.fanlight.frame||bay.archFrameColor, from=[bay.x,spring+.02,z+.08];
     block(g,bay.x,spring,z+.065,bay.w,.10,.10,color,'Paramento · travesaño del abanico');
     for(const angle of [35,62,90,118,145].map(x=>x*Math.PI/180))
      rod(g,from,[bay.x+radius*.86*Math.cos(angle),spring+radius*.86*Math.sin(angle),z+.08],.075,color,'Paramento · radios del abanico');
    }
   }
   if(bay.mullion){
    const {w=.075,d=.045,z=.13,color=bay.frameColor,feature}=bay.mullion;
    const mullion=block(g,bay.x,bay.b+bay.h/2,z,w,bay.h,d,color,'Paramento · marco rectangular parteluz');
    if(feature)mullion.userData.liteFeature=feature;
   }
   if(bay.infillHeight)block(g,bay.x,bay.b+bay.infillHeight/2,-.025,bay.w,bay.infillHeight,.10,color,'Paramento · cierre de vano tapiado');
   if(bay.chainLink){
    chainLink(g,bay,bay.chainLink,'malla de Serdán');
    for(const fraction of [.33,.67])feature(block(g,bay.x+(fraction-.5)*bay.w,bay.b+bay.h/2,.15,.07,bay.h,.075,bay.chainLink.color,'Poste'),'postes de malla');
    feature(block(g,bay.x,bay.b+bay.h/2,.14,bay.w,.065,.07,bay.chainLink.color,'Travesaño'),'postes de malla');
   }
   if(bay.chevrons){
    const iron=bay.chevrons.color,cy=bay.b+bay.h/2;
    const bar=(a,b,width)=>ribbon(g,[bay.x+a[0]*bay.w,cy+a[1]*bay.h],[bay.x+b[0]*bay.w,cy+b[1]*bay.h],.18,width,iron,'chevrones');
    chainLink(g,bay,{spacing:.34,width:.038,color:iron},'diagonales de Garmendia');
    if(bay.chevrons.door){
     const diamond=[[0,-.20],[.28,0],[0,.20],[-.28,0]];
     for(let i=0;i<4;i++)bar(diamond[i],diamond[(i+1)%4],.08);
    }else for(const sign of [-1,1]){
     for(const side of [-1,1]){
      bar([sign*.17,side*.18],[sign*.38,0],.105);
      bar([side*.16,sign*.44],[0,sign*.28],.085);
     }
    }
   }
   if(bay.screen){
    // Perforated terracotta screen observed on D1-06 east, January 2026.
    // Its holes are actual geometry; counts/proportions are visual approximations.
    const panel=opening(bay),cols=bay.screen.cols,rows=bay.screen.rows;
    const cw=bay.w/cols,ch=bay.h/rows;
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
     const x=bay.x-bay.w/2+(col+.5)*cw,y=bay.b+(row+.5)*ch;
     panel.holes.push(shape([[x,y-ch*.37],[x+cw*.25,y],[x,y+ch*.37],[x-cw*.25,y]]));
    }
    const screen=mesh(extrude(panel,.10),bay.screen.color,g,'Paramento · muro celosía perforada');screen.position.z=-.03;
   }
   if(bay.lintel){block(g,bay.x,bay.b+bay.h+.20,.05,bay.w+.52,.18,.22,bay.frameColor,'Paramento · banda de fachada dintel');block(g,bay.x,bay.b+bay.h+.33,.04,bay.w+.65,.08,.28,bay.frameColor,'Paramento · banda de fachada remate');}
   if(bay.lintelProfile){
    block(g,bay.x,bay.b+bay.h+.11,.055,bay.w+.34,.08,.19,bay.frameColor,'Paramento · banda de fachada escalón de dintel');
    block(g,bay.x,bay.b+bay.h+.38,.06,bay.w+.66,.045,.27,bay.frameColor,'Paramento · banda de fachada labio de dintel');
   }
   if(bay.panels)for(const dx of [-.55,.55])for(const y of [.65,1.75,2.85])block(g,bay.x+dx,y,-.10,.86,.86,.05,'#776345','Paramento · cierre panel de madera');
   if(bay.structuralSlats){
    // Representative ridges of the Garmendia shutter, in front of its recessed closure.
    for(let dy=.22;dy<bay.h-.1;dy+=.29)feature(block(g,bay.x,bay.b+dy,-.08,bay.w,.065,.075,'#757970','Lama'), 'lamas de cortina');
   }else if(bay.shutter){
    for(let y=bay.b+.16;y<bay.b+bay.h-.08;y+=.16){
     const slat=block(g,bay.x,y,-.10,bay.w,.018,.025,'#bdc1bb','Paramento · lama de portón');
     if(overview&&details.preserveFacadeMeshes)slat.userData.lite='skip';
    }
    if(overview&&details.preserveFacadeMeshes)for(const fraction of [.25,.5,.75]){
     const marker=block(g,bay.x,bay.b+bay.h*fraction,.1,bay.w,.065,.065,'#989a90','Paramento · lama de portón');
     marker.userData.liteStructural=true;
     marker.userData.liteFeature=(details.liteFeaturePrefix||parent.userData.buildingId)+'/'+marker.name;
     marker.userData.liteFront=outside;
    }
   }
   if(bay.ribbedLeaf){
    const {count,ribColor,headColor,handleColor}=bay.ribbedLeaf;
    const leafHeight=bay.h-.37,leafBottom=bay.b+.13;
    for(let i=1;i<=count;i++){
     const x=bay.x+(i/(count+1)-.5)*(bay.w-.19);
     block(g,x,leafBottom+leafHeight/2,-.088,.060,leafHeight,.050,ribColor,'Paramento · cierre estría vertical');
    }
    const head=bay.b+bay.h-.16;
    block(g,bay.x,head,-.078,bay.w-.15,.17,.055,headColor,'Paramento · cierre franja sobre hoja');
    block(g,bay.x,head-.12,-.063,bay.w-.16,.070,.060,ribColor,'Paramento · cierre junta bajo franja');
    block(g,bay.x+bay.w*.34,leafBottom+leafHeight*.43,-.002,.090,.14,.10,handleColor,'Paramento · cierre manija derecha');
   }
   if(!bay.rect){const trim=arch(bay.x,bay.w+.34,bay.h+.22,Math.max(0,bay.b-.08));trim.holes.push(opening(bay));
    const surround=mesh(extrude(trim,.09,details.curveSegments),bay.archFrameColor||'#e3dfcf',g,'Paramento · moldura de arco');surround.position.z=.005;}
   if(bay.cage||bay.horizontalGrille)observedGrille(g,bay);
   else if(bay.verticalGrille){
    const grille=bay.verticalGrille,z=streetDepth(.14,grille.width)-(details.grilleSetback??0);
    for(const position of grille.positions){
     block(g,bay.x+position*bay.w,bay.b+bay.h/2,z,grille.width,bay.h,.055,grille.color,'Paramento · reja vertical');
    }
   }else if(!bay.portico&&!bay.blind&&!bay.noBars){
    const barHeight=bay.grilleCrest?bay.h-.43:bay.fullBars?bay.h:bay.h-bay.w/2;
    const barWidth=bay.barWidth??(details.wideGrilles?.075:.025);
    const grilleSetback=details.grilleSetback??0;
    const barDepth=bay.frontBars?streetDepth(bay.barProjection??.12,barWidth):-.08;
    for(let x=bay.x-bay.w/2+.13;x<bay.x+bay.w/2;x+=.23)block(g,x,bay.b+barHeight/2,barDepth-grilleSetback,barWidth,barHeight,barWidth,bay.barColor||'#131c22','Paramento · reja');
    // Keep a sub-cell crossbar visible after rounding both edges to 5 cm.
    const crossbarHeight=details.wideGrilles?.075:overview&&details.liteExact&&!details.liteFullMesh?.06:.022;
    const crossbarDepth=details.wideGrilles?.075:.022;
    if(bay.fullBars&&!bay.noCrossBars)for(let y=bay.b+.4;y<bay.b+barHeight;y+=.45)block(g,bay.x,y,(bay.frontBars?streetDepth((bay.barProjection??.12)+.01,crossbarDepth):-.065)-grilleSetback,bay.w,crossbarHeight,crossbarDepth,bay.barColor||'#131c22','Paramento · travesaño de reja');
    if(bay.grilleCrest){
     const color='#333c40',y=bay.b+barHeight+.19,pairs=bay.grilleCrest.pairs;
     const pitch=(bay.w-.13)/pairs;
     block(g,bay.x,bay.b+barHeight,-.06,bay.w,.075,.070,color,'Paramento · reja travesaño bajo roleos');
     for(let i=0;i<pairs;i++)for(const sign of [-1,1]){
      const center=bay.x+(i+.5-pairs/2)*pitch+sign*pitch*.23;
      const arc=(rx,ry)=>Array.from({length:7},(_,n)=>{
       const angle=(n*50+30)*Math.PI/180;
       return [center+sign*rx*Math.cos(angle),y+ry*Math.sin(angle)];
      });
      const outline=[...arc(.113,.148),...arc(.046,.076).reverse()];
      const scroll=mesh(extrude(shape(outline),.046),color,g,'Paramento · reja roleo');
      scroll.position.z=-.068;
     }
    }
    if(bay.fanBars&&!bay.noBars){
     const radius=bay.w/2,cy=bay.b+bay.h-radius;
     for(let i=1;i<8;i++){const angle=Math.PI*i/8;rod(g,[bay.x,cy,-.075],[bay.x+radius*Math.cos(angle),cy+radius*Math.sin(angle),-.075],bay.fanBarWidth??.055,bay.barColor||'#131c22','Paramento · reja abanico');}
    }
    if(bay.door)block(g,bay.x,bay.h/2,-.04,.04,bay.h,.04,'#8e8a74','Paramento · encuentro de hojas');
   }
   if(bay.passageDepth){
    const depth=bay.passageDepth,left=bay.x-bay.w/2,right=bay.x+bay.w/2;
    for(const x of [left,right])block(g,x,bay.b+bay.h/2,-depth/2,.10,bay.h,depth,bay.frameColor||color,'Paramento · cierre jamba de paso');
    block(g,bay.x,bay.b+bay.h,-depth/2,bay.w,.10,depth,bay.frameColor||color,'Paramento · cierre cielo de paso');
    block(g,bay.x,bay.b+bay.h/2,-depth,bay.w,bay.h,.08,bay.passageBackColor||'#343330','Paramento · cierre fondo profundo de paso');
   }
  }
  if(ornament){
   const bands=ornament==='low'?[[height-.1,.18,.19]]:[[height-.85,.13,.17],[height-.69,.15,.23],[height-.50,.08,.18],[height-.10,.14,.19]];
   for(const [y,h,d] of bands)block(g,length/2,y,-.01,length,h,d,'#e3dfcf','Paramento · cornisa continua');
   for(const x of [.09,length-.09])block(g,x,(height-.82)/2,0,.18,height-.82,.08,'#e3dfcf','Paramento · pilastra de encuentro');
  }
  for(const band of details.bands||[]){
   const depth=Math.min(band.d,details.maxBandDepth??Infinity);
   let spans=[[(band.x??length/2)-(band.w??length)/2,(band.x??length/2)+(band.w??length)/2]];
   if(details.clipBands)for(const bay of bays){
    if(band.y+band.h/2<=bay.b||band.y-band.h/2>=bay.b+bay.h)continue;
    const lo=bay.x-bay.w/2-.02,hi=bay.x+bay.w/2+.02;
    spans=spans.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,Math.max(a,lo)],[Math.min(b,hi),b]].filter(([x,y])=>y-x>.02));
   }
   for(const [a,b] of spans){
    const eyes=(band.perforated?details.oculi||[]:[]).filter(eye=>eye.x-eye.r>=a&&eye.x+eye.r<=b&&eye.y-eye.r>=band.y-band.h/2&&eye.y+eye.r<=band.y+band.h/2);
    if(eyes.length){
     const panel=shape([[a,band.y-band.h/2],[b,band.y-band.h/2],[b,band.y+band.h/2],[a,band.y+band.h/2]]);
     for(const eye of eyes)panel.holes.push(oculus(eye));
     const perforated=mesh(extrude(panel,depth),band.color,g,'Paramento · banda perforada de fachada');perforated.position.z=.02-depth/2;
    }else{
     const relief=block(g,(a+b)/2,band.y,streetDepth(.02,depth),b-a,band.h,depth,band.color,band.label?'Paramento · '+band.label:'Paramento · banda de fachada');
     if(band.feature)relief.userData.liteFeature=band.feature;
     const back=relief.position.z-depth/2;
     // En el LOD cerrado de C14, el dorso de las bandas queda contra el paño.
     // Se mantienen el frente, los cantos y el remate superior.
     if(details.liteCasaC14){
      const geometry=relief.geometry,normals=geometry.attributes.normal;
      geometry.setIndex(Array.from(geometry.index.array).filter(i=>normals.getZ(i)>-.99));
     }else if(details.omitBuriedTrimBack&&back<=-.05&&back>=-.17&&a>=-1e-6&&b<=length+1e-6&&
        band.y-band.h/2>=0&&band.y+band.h/2<=height){
      const geometry=relief.geometry,normal=geometry.attributes.normal;
      geometry.setIndex(Array.from(geometry.index.array).filter(i=>normal.getZ(i)>-.999));
     }
    }
   }
  }
  for(const strip of details.foldedEdge?.fascia||[]){
   const top=eave.map(([x,y])=>[x,y-strip.offset]);
   const under=[...top].reverse().map(([x,y])=>[x,y-strip.height]);
   const trim=mesh(extrude(shape([...top,...under]),.06),strip.color,g,'Paramento · cubierta faldón plegado');
   trim.position.z=-.01;
  }
  if(details.projectingEave){
   const {depth,color,rafterColor,spacing}=details.projectingEave;
   const top=gableProfile.map(([x,y])=>[x,y+.05]);
   const under=top.slice().reverse().map(([x,y])=>[x,y-.13]);
   mesh(extrude(shape([...top,...under]),depth),color,g,'Paramento · cubierta vuelo de alero');
   const count=Math.round(length/spacing);
   for(let i=0;i<count;i++){
    const t=(i+.5)/count,y=height+details.gableRise*(1-Math.abs(2*t-1))-.13;
    block(g,t*length,y,(depth-.06)/2,.115,.12,depth-.055,rafterColor,'Paramento · cubierta cabio visible');
   }
  }
  for(const fin of details.fins||[]){
   if(fin.round){
    const disk=new Shape();disk.absarc(0,0,fin.w/2,0,2*Math.PI,false);
    const geometry=extrude(disk,fin.h);geometry.rotateX(-Math.PI/2);
    mesh(geometry,fin.color,g,'Paramento · muro columna redonda').position.set(fin.x,fin.b,-.10);
   }else{
    const label=fin.label?'Paramento · '+fin.label:'Paramento · parasol vertical';
    const part=block(g,fin.x,fin.b+fin.h/2,fin.d/2,fin.w,fin.h,fin.d,fin.color,label);
    if(fin.keepMeshName||(overview&&details.preserveFacadeMeshes))part.userData.liteFeature=(details.liteFeaturePrefix||parent.userData.buildingId)+'/'+label;
   }
  }
  for(const p of details.pediments||[]){
   const width=p.w/2, z=p.d/2;
   block(g,p.x,p.b,z,p.w,.12,p.d,p.color,'Paramento · dintel de frontón');
   for(const [inset,drop] of [[0,0],[.15,.16],[.30,.31]]){
    const a=[p.x-width+inset,p.b+.08,z], c=[p.x,p.b+p.h-drop,z], b=[p.x+width-inset,p.b+.08,z];
    rod(g,a,c,.095,p.color,'Paramento · moldura de frontón triangular');
    rod(g,c,b,.095,p.color,'Paramento · moldura de frontón triangular');
   }
  }
  // Opt-in historical frontage. Fractions are symmetric so winding reversal
  // cannot move a pier into an opening; dimensions remain visual estimates.
  for(const t of details.pilasters||[])block(g,length*t,2.55,.06,.32,5.1,.18,details.trimColor,'Paramento · banda de fachada pilastra');
  if(details.balustrade){
   const r=details.balustrade,base=height+.06;
   block(g,length/2,base+.06,-.1,length,.12,.3,r.trim,'Paramento · cubierta balaustrada base');
   block(g,length/2,base+.84,-.1,length,.14,.34,r.trim,'Paramento · cubierta balaustrada pasamanos');
   const bays=5;
   for(let j=0;j<=bays;j++)block(g,length*j/bays,base+.47,-.1,.36,.94,.36,r.trim,'Paramento · cubierta balaustrada pilar');
   for(let j=0;j<bays;j++)for(let k=1;k<10;k++){
    const x=length*(j+k/10)/bays;
    block(g,x,base+.43,-.1,.10,.64,.14,r.color,'Paramento · detalle balaustre');
    block(g,x,base+.35,-.1,.19,.23,.19,r.color,'Paramento · detalle balaustre vientre');
    block(g,x,base+.68,-.1,.17,.10,.18,r.color,'Paramento · detalle balaustre capitel');
   }
  }
  if(details.corrugatedEdge){
   const edge=details.corrugatedEdge;
   const ridge=[];
   const span=length/edge.repeats;
   for(let i=0;i<edge.repeats;i++){
    for(const [fraction,rise] of edge.profile)ridge.push([(i+fraction)*span,height+.07+rise]);
   }
   ridge.push([length,height+.07]);
   const underside=ridge.map(([x,y])=>[x,y-.045]).reverse();
   const sheet=mesh(extrude(shape([...ridge,...underside]),edge.depth),edge.color,g,'Paramento · cubierta remate de lámina plegada');
   sheet.position.z=-edge.depth;
   if(details.liteLod)sheet.userData.lite='caras';
  }
  if(details.gableRise){const t=mesh(extrude(shape([[0,height],[length,height],[length/2,height+details.gableRise]]),.22),color,g,'Paramento · muro tímpano');t.position.z=-.22;}
  if(details.pediment){const p=details.pediment,t=mesh(extrude(shape([[p.x-p.w/2,height],[p.x+p.w/2,height],[p.x,height+p.h]]),.18),color,g,'Paramento · cubierta frontón');t.position.z=-.18;
   for(const sign of [-1,1]){const cap=block(g,p.x+sign*p.w/4,height+p.h/2,.01,Math.hypot(p.w/2,p.h),.12,.25,p.color,'Paramento · cubierta frontón remate');cap.rotation.z=-sign*Math.atan2(p.h,p.w/2);}}
  if(details.crest){
   const profile=details.crest.map(([u,rise])=>[u*length,height+rise]);
   const crest=mesh(extrude(shape(profile),.15),color,g,'Paramento · muro pretil curvo');
   crest.position.z=-.15;
  }
  if(details.canopy){
   const c=details.canopy, pitch=Math.atan(.25/c.depth), center=c.depth/2-.1;
   const width=c.width??length+.15;
   const cover=block(g,c.x??length/2,c.y,center,width,.12,c.depth,c.color,c.posts?'Paramento · cubierta tejadillo inclinado':'Paramento · marquesina inclinada');
   cover.rotation.x=pitch;
   if(c.tileEdge){
    const tile=c.tileEdge, count=Math.round(width/tile.pitch), step=width/count;
    // Four short facets per crest preserve the scalloped lip visible from Hidalgo.
    const profile=[[-width/2,0]];
    for(let i=0;i<count;i++){
     const x=-width/2+i*step;
     for(const [fraction,rise] of [[.25,.7],[.5,1],[.75,.7],[1,0]])profile.push([x+fraction*step,tile.rise*rise]);
    }
    const underside=profile.slice().reverse().map(([x,y])=>[x,y-.035]);
    const eave=mesh(extrude(shape([...profile,...underside]),tile.depth),tile.color,cover,'Paramento · cubierta hilera de teja');
    eave.position.set(0,.065,c.depth/2-tile.depth+.04);
   }
   if(c.posts){
    const front=center+c.depth*.41, top=c.y-(front-center)*Math.tan(pitch)-.06/Math.cos(pitch);
    for(const u of c.posts){
     const post=block(g,u*length,top/2,front,c.postWidth,top,c.postWidth,c.postColor,'Paramento · muro apoyo de tejadillo');
     post.updateWorldMatrix(true,false);
     const box=new R.Box3().setFromObject(post);
     box.buildingId=parent.userData.buildingId;
     colliders.push(box);
    }
   }
  }
  if(overview&&details.preserveFacadeMeshes&&!details.liteExact){
   g.traverse(part=>{
    if(!part.isMesh||part.userData.lite==='skip'||part.userData.liteFeature)return;
    if(/^Paramento · (banda|moldura|marco|parasol|reja|travesaño|encuentro|lama|cornisa|pilastra)/.test(part.name)){
     part.userData.liteFeature=(details.liteFeaturePrefix||parent.userData.buildingId)+'/'+part.name;
     part.userData.liteFront=outside;
    }
   });
  }
  // Opt-in LOD for the precomputed phone overview only. The walk keeps the real
  // cut openings; the overview draws the outer face and each opening as flat
  // panels instead of re-triangulating every hole, reveal and recessed fill.
  if(details.liteExact&&!details.liteFullMesh){
   // Each exact street feature retains its front surface in the phone overview.
   // Pick it before batching, while the frame of this wall is still available.
   g.traverse(m=>{
    if(!m.isMesh)return;
    // A photographed frontage can keep all exact ornaments while its redundant
    // perforated shell/fills use the compact flat LOD. C20/35 edge 2 needs this
    // to retain frontons, grilles, mouldings and fanlight under the mobile budget.
    if(details.liteLodShell&&/^Paramento · (muro con vanos reales|cierre retranqueado)$/.test(m.name)){
     m.userData.lite='skip';
     return;
    }
    m.userData.liteFeature=details.liteFeaturePrefix+'/'+m.name;
    // An inclined awning is read from above, below and the ends as well as the street.
    if(m.name!=='Paramento · marquesina inclinada')m.userData.liteFront=outside;
   });
   if(details.liteLodShell)g.userData.liteLod={length,height,color,cutouts:bays.map(v=>({x:v.x,w:v.w,h:v.h,b:v.b})),bays:bays.map(v=>({x:v.x,w:v.w,h:v.fanlight?v.h-v.w/2:v.h,b:v.b,rect:v.fanlight?true:!!v.rect,...(v.infillHeight?{infill:v.infillHeight}:{}),color:v.screen?v.screen.color:v.portico||v.blind?(v.fillColor||color):v.open?'#262e32':(v.fillColor||(v.wood?'#59472f':'#262e32'))}))};
  }
  if(details.liteLod&&!details.liteExact&&!pitched&&!details.liteOpeningsExact){
   g.traverse(m=>{if(m.isMesh&&/^Paramento · (muro con vanos reales|cierre)/.test(m.name))m.userData.lite='skip';});
   if(details.occludedInLite)return g;
   g.userData.liteLod={length,height,color,bays:bays.map(v=>({x:v.x,w:v.w,h:v.h,b:v.b,rect:!!v.rect,...(v.liteDepth?{liteDepth:v.liteDepth}:{}),...(v.upperGrille?{upperGrille:v.upperGrille}:{}),...(v.overviewGrille?{overviewGrille:v.overviewGrille,frameWidth:v.frameWidth,frameColor:v.frameColor}:{}),...(v.cage?{cage:v.cage}:{}),...(v.horizontalGrille?{horizontalGrille:v.horizontalGrille}:{}),...(v.infillHeight?{infill:v.infillHeight}:{}),color:v.screen?v.screen.color:v.portico||v.blind?(v.fillColor||color):v.open?'#262e32':(v.fillColor||(v.wood?'#59472f':'#262e32'))}))};
   if(details.liteCasaC14){
    g.userData.liteLod.streetProjectionLimit=details.streetProjectionLimit;
    // Una ventana real del modelo por fachada, la más próxima al eje del paño.
    const candidates=bays.map((bay,index)=>({bay,index})).filter(({bay})=>bay.frontBars&&!bay.noBars);
    candidates.sort((a,b)=>Math.abs(a.bay.x-length/2)-Math.abs(b.bay.x-length/2));
    if(candidates.length)g.userData.liteLod.bays[candidates[0].index].grille=true;
   }
  }
  return g;
 }
 const result={version:PARAMENTO_VERSION,landSurvey:false,positionStatus:'visual estimate; no certified metric tolerance',removedOwners:[],replacedColliderCount:0,frontages:[],heightReviews:[],courtyards:[]};
 world.updateMatrixWorld(true);
 const removals=[{prefix:'La Barra Hidalgo',id:'EB-SW'},{prefix:'Club Obregón',id:'EB-SW'},...FRONT_BUILDINGS.filter(p=>p.replace||p.replacePrefix).map(p=>({prefix:p.replace||p.replacePrefix,id:p.id}))];
 function removeOwner(prefix,id,preserveUnowned=false){
  let owner;world.traverse(o=>{if(!owner&&o.name.startsWith(prefix))owner=o});if(!owner)throw Error('Paramento: owner missing '+prefix);
  const b=new R.Box3().setFromObject(owner);
  for(let i=colliders.length-1;i>=0;i--){const c=colliders[i];if(((!c.buildingId&&!preserveUnowned)||c.buildingId===id)&&c.min.x>=b.min.x-.2&&c.max.x<=b.max.x+.2&&c.min.z>=b.min.z-.2&&c.max.z<=b.max.z+.2){colliders.splice(i,1);result.replacedColliderCount++;}}
  result.removedOwners.push(owner.name);owner.parent.remove(owner);
 }
 for(const {prefix,id} of removals)removeOwner(prefix,id);
 function addFront(p,registeredCells){
  const g=new Group();g.name=p.owner;g.userData={buildingId:p.id,frontageId:p.part,photoEvidence:p.evidence,heightMeters:p.height,fittedPlan:{points:p.points,holes:p.holes||[]},heightStatus:'visual estimate, unmeasured'};world.add(g);
  let colliderCount=0;
  for(const section of p.sections||[p.bodyHeight?{...p,height:p.bodyHeight}:p]){
   const roof=shape(section.points.map(([x,z])=>[x,-z]));
   for(const hole of section.holes||[])roof.holes.push(shape(hole.map(([x,z])=>[x,-z])));
   const geom=extrude(roof,.12);geom.rotateX(-Math.PI/2);
   const folded=section.foldedCanopy?.(section.points,section.height);
   if(folded){
    for(const panel of folded.contour){
     const part=extrude(shape(panel.points.map(([x,z])=>[x,-z])),folded.thickness);
     part.rotateX(-Math.PI/2);
     const xyz=part.attributes.position,anchor=panel.anchor||[panel.anchorX,0],gradient=panel.gradient||[panel.slope,0];
     for(let i=0;i<xyz.count;i++)xyz.setY(i,xyz.getY(i)+panel.top-folded.thickness+(xyz.getX(i)-anchor[0])*gradient[0]+(xyz.getZ(i)-anchor[1])*gradient[1]);
     part.computeVertexNormals();
     const cover=mesh(part,section.roofColor,g,'Paramento · cubierta plegada');
     cover.userData.lite=gradient.some(value=>Math.abs(value)>1e-9)?'caras':'top';
    }
    for(const brace of folded.braces)rod(g,brace.foot,brace.head,brace.width,brace.color,'Paramento · muro apoyo inclinado de cubierta');
   }else if(section.gableRise){
    const [a,b,c,d]=section.points,mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],m=mid(a,b),n=mid(d,c),vx=b[0]-a[0],vz=b[1]-a[1],den=vx*vx+vz*vz;
    for(const pts of [[a,m,n,d],[m,b,c,n]]){const roofGeom=extrude(shape(pts.map(([x,z])=>[x,-z])),.12);roofGeom.rotateX(-Math.PI/2);const pos=roofGeom.attributes.position;
     for(let i=0;i<pos.count;i++){const t=((pos.getX(i)-a[0])*vx+(pos.getZ(i)-a[1])*vz)/den;pos.setY(i,pos.getY(i)+section.gableRise*(1-Math.abs(2*t-1)));}roofGeom.computeVertexNormals();const cap=mesh(roofGeom,section.roofColor,g,'Paramento · cubierta inclinada '+section.part);cap.position.y=section.height-.07;}
   }else{
    const panels=section.roofPanels||[], roofBase=section.height-.07;
    for(const panel of panels)roof.holes.push(shape(panel.points.map(([x,z])=>[x,-z])));
    const capGeom=panels.length?extrude(roof,.12).rotateX(-Math.PI/2):geom;
    const cap=mesh(capGeom,section.roofColor||p.roofColor||'#c2b9a4',g,'Paramento · cubierta '+section.part);
    cap.position.y=roofBase;
    if(p.liteLod&&!section.openCanopy)cap.userData.lite='top';
    for(const panel of panels){
     const plate=extrude(shape(panel.points.map(([x,z])=>[x,-z])),.12).rotateX(-Math.PI/2);
     mesh(plate,panel.color,g,'Paramento · cubierta paño posterior').position.y=roofBase+panel.offset;
    }
   }
   const floor=mesh(geom.clone(),section.color,g,'Paramento · base '+section.part);floor.position.y=.05;
   // Overview LOD: a closed section's floor slab is never visible from outside.
   if(p.liteLod&&!section.openCanopy)floor.userData.lite='skip';
   if(!section.openCanopy)for(let i=0;i<section.points.length;i++){
    const f=section.facades.find(f=>f.edge===i),a=section.points[i],b=section.points[(i+1)%section.points.length];
    const details=f||(p.liteLod?{liteLod:true}:{});
    const foldedEdge=folded?{profile:folded.edgeProfile(a,b),fascia:i<3?folded.fascia:[]}:undefined;
    wall(g,a,b,section.height,f?.wallColor??f?.color??section.color,f?.bays||[],f&&!f.plain?(f.cornice||true):false,foldedEdge?{...details,foldedEdge}:details);
   }
   // Existing courtyard rings remain open. Their unobserved inner walls stay plain.
   if(!section.openCanopy)for(const hole of section.holes||[])for(let i=0;i<hole.length;i++)wall(g,hole[i],hole[(i+1)%hole.length],section.height,section.color,[],false,p.liteLod?{liteLod:true}:{});
   // Low parapets and rooftop equipment are opt-in, interpreted from the
   // corresponding aerial image. They remain small actual meshes in both views.
   if(section.parapet||p.parapet){
    const center=section.points.reduce((s,v)=>[s[0]+v[0]/section.points.length,s[1]+v[1]/section.points.length],[0,0]);
    const inset=section.points.map(([x,z])=>{const dx=center[0]-x,dz=center[1]-z,l=Math.hypot(dx,dz)||1;return [x+dx*.20/l,z+dz*.20/l]});
    for(let i=0;i<inset.length;i++){const a=inset[i],b=inset[(i+1)%inset.length],dx=b[0]-a[0],dz=b[1]-a[1];const rim=block(g,(a[0]+b[0])/2,section.height+.13,(a[1]+b[1])/2,Math.hypot(dx,dz),.26,.14,section.parapetColor||section.color,'Paramento · cubierta pretil');rim.rotation.y=Math.atan2(-dz,dx);if(p.liteLod)rim.userData.lite='caras';}
   }
   // Each interpreted outline is supplied in clockwise XZ order. Only the five
   // exposed faces are emitted; the roof slab closes its underside at contact.
   for(const cap of section.hippedCaps||[]){
    const baseY=section.height+.05;
    const lower=cap.corners.map(([x,z])=>[x,baseY,z]);
    const upper=cap.crown.map(([x,z])=>[x,baseY+cap.rise,z]);
    function panel(points,color,surface){
     const label='Paramento · cubierta '+cap.id+' '+surface;
     const face=facetedFeature(g,points.flat(),[0,1,2,0,2,3],color,label);
     face.userData.liteFeature=p.id+'/'+label;
    }
    for(let i=0;i<4;i++){
     const next=(i+1)%4;
     panel([lower[i],lower[next],upper[next],upper[i]],cap.slopeColor,'faldón '+(i+1));
    }
    panel(upper,cap.crownColor,'corona');
   }
   for(const d of section.roofDetails||p.roofDetails||[]){const box=block(g,d.x,section.height+(d.baseOffset||0)+(d.h||.2)/2,d.z,d.w,d.h||.2,d.d,d.color||'#aaa9a0','Paramento · cubierta detalle');if(p.liteLod)box.userData.lite=d.liteTop?'top':'caras';}
   if(section.roofSign){
    const sign=section.roofSign,dx=sign.b[0]-sign.a[0],dz=sign.b[1]-sign.a[1];
    const panel=block(g,(sign.a[0]+sign.b[0])/2,(sign.top+sign.bottom)/2,(sign.a[1]+sign.b[1])/2,
     Math.hypot(dx,dz),sign.top-sign.bottom,sign.thickness,sign.color,'Paramento · cubierta tablero de esquina');
    panel.rotation.y=Math.atan2(-dz,dx);
    rod(g,[sign.b[0],sign.top-.04,sign.b[1]],sign.braceFoot,.06,sign.braceColor,'Paramento · cubierta tirante de tablero');
   }
   for(const rail of section.roofRails||[]){
    const y=section.height+rail.rise;
    rod(g,[rail.a[0],y,rail.a[1]],[rail.b[0],y,rail.b[1]],rail.width,rail.color,'Paramento · cubierta larguero');
   }
   if(section.openCanopy){
    // A canopy can have a hanging fascia on a street edge without a solid wall.
    for(const face of section.facades||[])for(const band of face.bands||[]){
     const a=section.points[face.edge],b=section.points[(face.edge+1)%section.points.length];
     const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),t=(band.x??length/2)/length;
     const fascia=block(g,a[0]+t*dx,band.y,a[1]+t*dz,band.w??length,band.h,band.d,band.color,'Paramento · cubierta faldón');
     fascia.rotation.y=Math.atan2(-dz,dx);
    }
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],center=section.points.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]);
    const pts=[...section.points,mid(section.points[1],section.points[2]),mid(section.points[3],section.points[0])];
    for(const v of pts){const dx=center[0]-v[0],dz=center[1]-v[1],len=Math.hypot(dx,dz),x=v[0]+dx*.16/len,z=v[1]+dz*.16/len;
     block(g,x,section.height/2+.05,z,.12,section.height,.12,'#697575','Paramento · muro pilar metálico');const b=new R.Box3(new R.Vector3(x-.06,.05,z-.06),new R.Vector3(x+.06,section.height+.05,z+.06));b.buildingId=p.id;colliders.push(b);colliderCount++;}
    for(let i=0;i<4;i++){const a=section.points[i],b=section.points[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);const beam=block(g,(a[0]+b[0])/2,section.height-.24,(a[1]+b[1])/2,L,.10,.10,'#c1c8c4','Paramento · muro viga metálica');beam.rotation.y=Math.atan2(-dz,dx);}
   }
   if(section.openCanopy&&section.detailedSteel){
    const pts=section.points,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),y=section.height-.12,low=y-.48;
    for(const [a,b] of [[pts[1],pts[2]],[pts[0],pts[3]]]){
     rod(g,[a[0],y,a[1]],[b[0],y,b[1]],.075,'#b8c3c0','Paramento · muro cordón superior');
     rod(g,[a[0],low,a[1]],[b[0],low,b[1]],.075,'#b8c3c0','Paramento · muro cordón inferior');
     for(let j=0;j<8;j++){const u=mix(a,b,j/8),v=mix(a,b,(j+1)/8);rod(g,[u[0],j%2?low:y,u[1]],[v[0],j%2?y:low,v[1]],.055,'#c4ccca','Paramento · muro diagonal de cercha');}
    }
    for(let i=0;i<=8;i++){const a=mix(pts[0],pts[3],i/8),b=mix(pts[1],pts[2],i/8);
     rod(g,[a[0],y-.1,a[1]],[b[0],y-.1,b[1]],.08,'#717e7e','Paramento · muro correa de cubierta');}
    for(let i=1;i<24;i++){const a=mix(pts[0],pts[3],i/24),b=mix(pts[1],pts[2],i/24);
     rod(g,[a[0],section.height+.06,a[1]],[b[0],section.height+.06,b[1]],.022,'#c0c6c1','Paramento · cubierta nervadura de lámina');}
   }
   const cells=registeredCells??(section.openCanopy?[]:sectionCells(section));colliderCount+=cells.length;
   for(const c of cells){const b=new R.Box3(new R.Vector3(c.minX,c.minY??.05,c.minZ),new R.Vector3(c.maxX,section.height+.05,c.maxZ));b.buildingId=p.id;b.frontageId=p.part;colliders.push(b);}
  }
  if(p.yardSurface){const floor=extrude(shape(p.yardSurface.points.map(([x,z])=>[x,-z])),.035);floor.rotateX(-Math.PI/2);mesh(floor,p.yardSurface.color,g,'Paramento · base patio').position.y=.05;}
  for(const [fenceIndex,f] of (p.fences||[]).entries()){const dx=f.b[0]-f.a[0],dz=f.b[1]-f.a[1],L=Math.hypot(dx,dz),steps=Math.ceil(L/2.2);
   if(f.plinth){
    const {height,depth,color}=f.plinth;
    const plinth=block(g,(f.a[0]+f.b[0])/2,.05+height/2,(f.a[1]+f.b[1])/2,L,height,depth,color,'Paramento · muro zócalo de cerco');
    plinth.rotation.y=Math.atan2(-dz,dx);
   }
   if(f.piers){
    const {positions,width,depth,color}=f.piers;
    for(const t of positions){
     const pier=block(g,f.a[0]+dx*t,f.height/2+.05,f.a[1]+dz*t,width,f.height,depth,color,'Paramento · muro pilar de cerco');
     pier.rotation.y=Math.atan2(-dz,dx);
    }
   }else for(let i=0;i<=steps;i++){const t=i/steps;block(g,f.a[0]+dx*t,f.height/2+.05,f.a[1]+dz*t,.055,f.height,.055,'#939d99','Paramento · muro poste de cerco');}
   if(f.diamond){
    const at=(x,y)=>[f.a[0]+dx*x/L,y+.065,f.a[1]+dz*x/L];
    for(const y of [.1,f.height])rod(g,at(0,y),at(L,y),.055,'#a7b1ab','Paramento · muro marco de malla');
    for(const sign of [-1,1])for(let c=-f.height;c<L+f.height;c+=.4){
     const hits=[];for(const x of [0,L]){const y=sign*(x-c);if(y>=0&&y<=f.height)hits.push([x,y]);}
     for(const y of [0,f.height]){const x=c+sign*y;if(x>0&&x<L)hits.push([x,y]);}
     if(hits.length===2)rod(g,at(...hits[0]),at(...hits[1]),.012,'#8d9b94','Paramento · muro malla romboidal');
    }
   }else if(f.verticalBars){
    const bars=f.verticalBars, bottom=f.plinth.height+.05, top=f.height+.05;
    const count=Math.ceil(L/bars.spacing);
    for(let i=1;i<count;i++){
     const u=i/count;
     block(g,f.a[0]+dx*u,(bottom+top)/2,f.a[1]+dz*u,bars.width,top-bottom,bars.width,bars.color,'Paramento · muro barrote frontal');
    }
    for(const y of [bottom+.04,top]){
     const rail=block(g,(f.a[0]+f.b[0])/2,y,(f.a[1]+f.b[1])/2,L,bars.rail,bars.rail,bars.color,'Paramento · muro travesaño frontal');
     rail.rotation.y=Math.atan2(-dz,dx);
    }
   }else{
    for(let y=.25;y<=f.height;y+=.35){const m=block(g,(f.a[0]+f.b[0])/2,y,(f.a[1]+f.b[1])/2,L,.018,.018,'#9aa6a0','Paramento · muro alambre');m.rotation.y=Math.atan2(-dz,dx);}
    for(let t=.15;t<L;t+=.35)block(g,f.a[0]+dx*t/L,f.height/2+.05,f.a[1]+dz*t/L,.018,f.height,.018,'#9aa6a0','Paramento · muro alambre');
   }
   // Thin measured-in-plan fences can fall between the rows used for footprint
   // solids. Bound short sections of their actual centreline and thickness.
   let cells;
   if(f.depth){
    const segments=Math.ceil(L/.20),halfX=Math.abs(dz/L)*f.depth/2,halfZ=Math.abs(dx/L)*f.depth/2;
    cells=Array.from({length:segments},(_,i)=>{
     const x0=f.a[0]+dx*i/segments,x1=f.a[0]+dx*(i+1)/segments;
     const z0=f.a[1]+dz*i/segments,z1=f.a[1]+dz*(i+1)/segments;
     return {minX:Math.min(x0,x1)-halfX,maxX:Math.max(x0,x1)+halfX,minZ:Math.min(z0,z1)-halfZ,maxZ:Math.max(z0,z1)+halfZ};
    });
   }else cells=solidCells([f.a,f.b,[f.b[0]-dz/L*.08,f.b[1]+dx/L*.08],[f.a[0]-dz/L*.08,f.a[1]+dx/L*.08]]);
   for(const c of cells){const b=new R.Box3(new R.Vector3(c.minX,.05,c.minZ),new R.Vector3(c.maxX,f.height,c.maxZ));b.buildingId=p.id;if(f.depth)b.fenceIndex=fenceIndex;colliders.push(b);colliderCount++;}
  }
  for(const w of p.lowWalls||[]){wall(g,w.a,w.b,w.height,w.color);const b=new R.Box3(new R.Vector3(Math.min(w.a[0],w.b[0])-.1,.05,Math.min(w.a[1],w.b[1])-.1),new R.Vector3(Math.max(w.a[0],w.b[0])+.1,w.height+.05,Math.max(w.a[1],w.b[1])+.1));b.buildingId=p.id;b.frontageId=p.part;colliders.push(b);}
  if(p.id==='EB-SW'&&p.part==='barra')addC21BarraCrown(g,p,{Group,Shape,extrude,mesh});
  result.frontages.push({id:p.id,part:p.part,points:p.points,heightMeters:p.height,colliders:colliderCount,round:p.round||1,sections:p.sections?.map(s=>({part:s.part,points:s.points,height:s.height}))});
 }
 for(const p of FRONT_BUILDINGS)addFront(p);
 for(const p of COURTYARD_REVIEWS){
  const m=world.getObjectByName('Planta física · '+p.id);if(!m?.geometry)throw Error('Paramento: courtyard owner missing '+p.id);
  const source=m.geometry.parameters.shapes,points=source.getPoints().map(v=>[v.x,-v.y]);
  const s=shape(points.map(([x,z])=>[x,-z]));for(const h of p.holes)s.holes.push(shape(h.map(([x,z])=>[x,-z])));
  const geom=extrude(s,m.userData.heightMeters);geom.rotateX(-Math.PI/2);m.geometry.dispose();m.geometry=geom;m.userData.fittedPlan={points,holes:p.holes};
  for(let i=colliders.length-1;i>=0;i--)if(colliders[i].buildingId===p.id)colliders.splice(i,1);
  const cells=solidCells(points,p.holes);
  for(const a of cells){const b=new R.Box3(new R.Vector3(a.minX,.05,a.minZ),new R.Vector3(a.maxX,m.userData.heightMeters+.05,a.maxZ));b.buildingId=p.id;colliders.push(b);}
  result.courtyards.push({id:p.id,holes:p.holes,reason:p.reason});
 }
 for(const p of HEIGHT_REVIEWS){
  const m=world.getObjectByName('Planta física · '+p.id);if(!m)throw Error('Paramento: height owner missing '+p.id);
  const previous=m.userData.heightMeters;
  m.geometry.scale(1,p.height/previous,1);m.userData.heightMeters=p.height;m.userData.heightStatus='visual estimate from Street View, unmeasured';m.material.color.set(p.color);
  for(const c of colliders)if(c.buildingId===p.id)c.max.y=p.height+.05;
  result.heightReviews.push({id:p.id,before:previous,after:p.height,reason:p.reason});
 }
 result.joins=[];
 for(const p of JOIN_REVIEWS){
  const m=world.getObjectByName('Planta física · '+p.id),source=m.geometry.parameters.shapes,points=ring(source),holes=source.holes.map(ring);
  for(const v of p.vertices)points[v.index]=v.point;
  const s=shape(points.map(([x,z])=>[x,-z]));for(const h of holes)s.holes.push(shape(h.map(([x,z])=>[x,-z])));
  const g=extrude(s,m.userData.heightMeters);g.rotateX(-Math.PI/2);m.geometry.dispose();m.geometry=g;m.userData.fittedPlan={points,holes};
  for(let i=colliders.length-1;i>=0;i--)if(colliders[i].buildingId===p.id)colliders.splice(i,1);
  for(const a of solidCells(points,holes)){const b=new R.Box3(new R.Vector3(a.minX,.05,a.minZ),new R.Vector3(a.maxX,m.userData.heightMeters+.05,a.maxZ));b.buildingId=p.id;colliders.push(b);}
  result.joins.push({id:p.id,points,holes,reason:p.reason});
 }
 for(const p of ROUND2_BUILDINGS){removeOwner(p.replace,p.id);addFront({...p,round:2});}
 // A small data packet adds only the active block's visible detail. Reuse native
 // geometry/materials and merge by material to avoid one draw call per fence bar.
 result.blockDetails=[];
 function compact(group,keepDetails=false,keepGrilles=false){
  group.updateMatrixWorld(true);const buckets=new Map();let count=0;
  group.traverse(m=>{if(!m.isMesh||Array.isArray(m.material))return;count++;const structural=!!m.userData.liteFeature||/^Paramento · (muro|cubierta|base|cierre)/.test(m.name)||(keepDetails&&/^Paramento · (marco rectangular|banda de fachada)/.test(m.name))||(keepGrilles&&/^Paramento · (reja|travesaño de reja|encuentro de hojas)/.test(m.name))||m.name==='Cuadra · cubierta del segundo nivel'||(group.userData.buildingId==='C1-13'&&/^(Paramento · moldura de arco|Paramento · parasol vertical)/.test(m.name)),key=m.material.uuid+'-'+structural;
   // Keep C1-13's observed features identifiable after batching, also in lite.
   const side=m.parent?.userData?.c113Side;
   const semantic=group.userData.buildingId==='C1-13'?(m.name.includes('barandal')?'barandal':side&&/reja|travesaño de reja/.test(m.name)?'reja '+side:side&&/moldura de arco|cierre retranqueado/.test(m.name)?'arco '+side:side&&m.name.includes('parasol vertical')?'pilastra '+side:side&&m.name.includes('arco pintado')?'arco pintado '+side:''):'';
   // Overview LOD modes ('skip' replaced, 'top' roof cap only) batch apart so the
   // flag survives merging; untouched buildings keep their exact buckets.
   const lite=m.userData.lite,feature=m.userData.liteFeature,bucketKey=key+'-'+(feature||semantic)+(lite?'-lite-'+lite:'');
   if(!buckets.has(bucketKey))buckets.set(bucketKey,{material:m.material,structural,semantic,feature,lite,liteFront:m.userData.liteFront,positions:[],normals:[]});
   const b=buckets.get(bucketKey),g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);
   b.positions.push(...g.attributes.position.array);b.normals.push(...g.attributes.normal.array);g.dispose();
  });
  let base;world.traverse(m=>{if(!base&&m.geometry?.type==='BufferGeometry')base=m.geometry});
  if(!base)return {before:count,after:count};
  const Attribute=base.attributes.position.constructor;
  const lods=[];group.traverse(o=>{if(o!==group&&o.userData.liteLod)lods.push({matrix:o.matrixWorld.elements.slice(),...o.userData.liteLod});});
  if(lods.length)group.userData.liteLod=lods;
  for(const child of [...group.children])group.remove(child);
  for(const b of buckets.values()){const geo=new base.constructor();geo.setAttribute('position',new Attribute(b.positions,3));geo.setAttribute('normal',new Attribute(b.normals,3));const m=new Mesh(geo,b.material);m.name=b.feature?b.feature.split('/').at(-1):(b.semantic?'C1-13 · '+b.semantic:b.structural?'Paramento · muro y cubierta agrupados':'Cuadra · detalle agrupado');m.userData.liteStructural=b.structural;if(b.liteFront){m.userData.liteFeature=b.feature;m.userData.liteFront=b.liteFront;}if(b.lite)m.userData.lite=b.lite;m.castShadow=m.receiveShadow=true;group.add(m)}
  return {before:count,after:buckets.size};
 }
 function wallColliders(a,b,height,owner,bays=[],depth=.22){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
  let spans=[[0,length]];for(const bay of bays.filter(v=>v.open))spans=spans.flatMap(([x,y])=>{const lo=bay.x-bay.w/2,hi=bay.x+bay.w/2;return hi<=x||lo>=y?[[x,y]]:[[x,Math.max(x,lo)],[Math.min(y,hi),y]].filter(([l,r])=>r-l>.02)});
  for(const [lo,hi] of spans){const p=[a[0]+ux*lo,a[1]+uz*lo],q=[a[0]+ux*hi,a[1]+uz*hi],poly=[p,q,[q[0]+uz*depth,q[1]-ux*depth],[p[0]+uz*depth,p[1]-ux*depth]];
   for(const c of solidCells(poly)){const box=new R.Box3(new R.Vector3(c.minX,.05,c.minZ),new R.Vector3(c.maxX,height+.05,c.maxZ));box.blockDetail=owner;colliders.push(box)}
  }
 }
 // Opt-in shallow CLOSED overlays preserve the native mass, courtyard and
 // collision raster. They are not a shortcut for real openings or interiors.
 function overlayFront(owner,p,plan){
  owner.parent.updateWorldMatrix(true,false);
  const nativeTransform=owner.parent.matrixWorld.elements.every((v,i)=>v===(i%5===0?1:0))&&owner.position.x===0&&owner.position.z===0&&owner.rotation.x===0&&owner.rotation.y===0&&owner.rotation.z===0&&owner.scale.toArray().every(v=>v===1);
  if(!owner.isMesh||!nativeTransform||p.points||p.sections||p.gableRise||p.roundCorners||p.height!==owner.userData.heightMeters)throw Error('Cuadra: overlay requires unchanged native mass '+p.id);
  const area=plan.points.reduce((s,a,i)=>{const b=plan.points[(i+1)%plan.points.length];return s+a[0]*b[1]-b[0]*a[1];},0),panels=[];
  for(const f of p.facades){
   if(!Number.isInteger(f.edge)||f.edge<0||f.edge>=plan.points.length||!f.plain||(f.fins||[]).length||f.cornice||f.balustrade)throw Error('Cuadra: unsupported overlay facade '+p.id);
   const a=plan.points[f.edge],b=plan.points[(f.edge+1)%plan.points.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/length,(b[1]-a[1])/length],out=area>0?[u[1],-u[0]]:[-u[1],u[0]];
   const boxes=[...(f.bands||[]),...(f.bays||[]).map(v=>{if(v.open!==false||!v.rect||!v.noBars||v.recess)throw Error('Cuadra: overlay cannot cut openings '+p.id);return {x:v.x,y:v.b+v.h/2,w:v.w,h:v.h,d:.02,color:v.fillColor||p.color};})];
   for(const v of boxes){const x=v.x??length/2,w=v.w??length,d=v.d??.02;if(![x,w,v.y,v.h,d,length].every(Number.isFinite)||w<=0||v.h<=0||d<=0||d>.08||x-w/2<-.00001||x+w/2>length+.00001||v.y-v.h/2<-.00001||v.y+v.h/2>p.height+.00001)throw Error('Cuadra: overlay outside facade '+p.id);panels.push({x:a[0]+u[0]*x+out[0]*(d/2+.006),z:a[1]+u[1]*x+out[1]*(d/2+.006),y:owner.position.y+v.y,w,h:v.h,d,color:v.color,rotation:Math.atan2(-u[1],u[0])});}
  }
  const group=new Group();group.name=owner.name;group.userData={...owner.userData,buildingId:p.id,frontageId:'cuadra-'+p.id,facadeOverlayOnly:true};world.add(group);owner.name='Paramento · muro base conservado';group.add(owner);
  for(const v of panels){const m=block(group,v.x,v.y,v.z,v.w,v.h,v.d,v.color,'Paramento · banda de fachada');m.rotation.y=v.rotation;}
  result.frontages.push({id:p.id,part:'cuadra-'+p.id,points:plan.points,heightMeters:p.height,colliders:colliders.filter(c=>c.buildingId===p.id).length,round:1,facadeOverlayOnly:true});return group;
 }
 for(const packet of CUADRA_DETAILS){
  const entry={block:packet.block,buildings:[],equipment:[],batches:[]};
  for(const item of packet.buildings){
   const prefix=item.ownerPrefix||'Planta física · '+item.id;let owner;world.traverse(o=>{if(!owner&&o.name.startsWith(prefix))owner=o});if(!owner)throw Error('Cuadra: missing '+item.id);
   const ownerName=owner.name,registered=item.points?{points:item.points,holes:[]}:owner.userData.fittedPlan||{points:ring(owner.geometry.parameters.shapes),holes:owner.geometry.parameters.shapes.holes.map(ring)};
   // Opt-in patios seen in the aerial (e.g. a pool courtyard the inventory covered):
   // `holes` replaces the registered holes; points stay those of the registered plan.
   const plan=item.holes?{points:registered.points,holes:item.holes}:registered;
   const walkPacket=item.preserveWalkGeometry&&!R.overviewExport?{...item,liteLod:false}:item;
   const p=item.id==='C1-13'?registro82({...walkPacket,points:plan.points}):walkPacket;
   // normalizeSections: each section is its own solid (patios are the gaps between
   // sections), so the registered footprint keeps its holes as inventory record only.
   if(plan.holes?.length&&((p.sections&&!p.normalizeSections)||p.gableRise))throw Error('Cuadra: courtyard sections require explicit hole support '+p.id);
   // Facade factory: an entry with `tipo` and no `bays` is expanded on the real
   // edge length of the plan it belongs to (typological estimate, not a photo).
   const expand=(pts,h,fs)=>(fs||[]).map(f=>f.tipo&&!f.bays?{...f,...fachadaFabrica(pts,f.edge,h,f.tipo,f)}:f);
   const planFacades=expand(plan.points,p.height,p.facades).map(f=>
    overview&&packet.block==='C18'&&f.fabrica&&!f.liteExact?{...f,omitBuriedTrimBack:true}:f);
   const visual=p.roundCorners?roundedFront(plan.points,planFacades,p.roundCorners):{points:plan.points,facades:planFacades};
   const orient=(vp,vf)=>{
    const n=vp.length,reverse=vp.reduce((a,p,i)=>a+p[0]*vp[(i+1)%n][1]-vp[(i+1)%n][0]*p[1],0)>0,points=reverse?[vp[0],...vp.slice(1).reverse()]:vp;
    const facades=vf.map(f=>{const a=vp[f.edge],b=vp[(f.edge+1)%n],length=Math.hypot(b[0]-a[0],b[1]-a[1]);const directMesh=f.bays?.some(v=>p.preserveWalkGeometry||v.chevrons||v.structuralSlats);return {...f,...(p.liteLod?{liteLod:f.liteLod!==false&&!directMesh}:{}),edge:reverse?n-1-f.edge:f.edge,liteFeaturePrefix:p.id+'/'+f.edge,liteCasaC14:overview&&packet.block==='C14'&&f.tipo==='casa',preserveFacadeMeshes:!!p.preserveFacadeMeshes&&!f.tipo&&!!f.bays?.length,wideGrilles:f.wideGrilles===true||(overview&&!!p.preserveFacadeMeshes)||(packet.block==='C20'&&f.liteExact),liteFullMesh:packet.block==='C23'&&f.liteExact,clipBands:true,canopy:f.canopy?.x!==undefined&&reverse?{...f.canopy,x:length-f.canopy.x}:f.canopy,bands:f.reverseBands&&reverse?(f.bands||[]).map(v=>v.x===undefined?v:{...v,x:length-v.x}):f.bands,fins:f.reverseFins&&reverse?(f.fins||[]).map(v=>({...v,x:length-v.x})):f.fins,oculi:f.oculi?.map(v=>({...v,x:reverse?length-v.x:v.x})),pediments:f.pediments?.map(v=>({...v,x:reverse?length-v.x:v.x})),bays:(f.bays||[]).map(v=>({...v,frameLeft:reverse?v.frameRight:v.frameLeft,frameRight:reverse?v.frameLeft:v.frameRight,fullBars:v.fullBars??!!v.rect,barColor:v.overviewGrille?v.overviewGrille.color:v.chevrons?v.chevrons.color:p.id==='D1-03'||p.id==='D1-04'||p.id==='C1-13'||packet.block==='C21'?v.barColor:p.id==='B2-01'||p.id==='B2-02'?v.barColor||'#bcaa62':undefined,x:reverse?length-v.x:v.x}))}});
    return {points,facades};
   };
   const {points,facades}=orient(visual.points,visual.facades);
   // Opt-in: sections get the same winding/edge normalisation as a single plan.
   const sections=p.normalizeSections?p.sections.map(section=>{
    const outline=(overview&&section.overviewPoints)||section.points;
    return {...section,...orient(outline,expand(outline,section.height,section.facades))};
   }):p.sections;
   if(p.facadeOverlayOnly)overlayFront(owner,p,plan);
   else{
    const preserve = p.id === 'EB-SE' && packet.evidence === 'M8-33/C23/R2';
    const baseColliders = preserve ? colliders.slice() : null;
    // An unchanged courtyard footprint may retain the registered owner’s collision cells.
    // Visual openings are allowed; walk-in recesses require sectionCells to cut a passage.
    let registeredCells;
    if(p.keepPlanColliders){
     if(p.points||p.holes||p.sections||p.roundCorners||p.openCanopy||p.foldedCanopy||p.gableRise||!plan.holes?.length||
        facades.some(f=>f.bays.some(v=>v.storefront?.walkIn||v.walkInRecess)))
      throw Error('Cuadra: las colisiones registradas requieren una planta con patio sin retrazar '+p.id);
     registeredCells=colliders.filter(box=>box.buildingId===p.id).map(({min,max})=>({
      minX:min.x,maxX:max.x,minZ:min.z,maxZ:max.z,minY:min.y
     }));
     if(!registeredCells.length)throw Error('Cuadra: sin colisiones registradas para '+p.id);
    }
    removeOwner(prefix,p.id,packet.preserveUnownedColliders);
    addFront({...p,...(sections?{sections}:{}),part:'cuadra-'+p.id,owner:ownerName,points,holes:plan.holes||[],facades,evidence:p.sources},registeredCells);
    if (baseColliders) {
     colliders.splice(0, colliders.length, ...baseColliders);
     result.frontages.at(-1).colliders = colliders.filter(c => c.buildingId === p.id).length;
    }
   }
   const added=world.getObjectByName(ownerName);if(p.id==='C1-13')added.userData.southRail=addC113SouthRail(added,plan.points,p.height,block);added.userData.fittedPlan=plan;if(p.roundCorners)added.userData.visualOutline=visual.points;added.userData.blockReview=packet.block;
   // The preserved viewer and the Node exporter can select different native
   // extrusion templates. Explicit per-building PBR must not inherit metalness
   // from that arbitrary first mesh, or mutate materials shared with neighbours.
   if(p.surfaceMaterial){const ownMaterials=new Map();added.traverse(m=>{if(!m.isMesh||Array.isArray(m.material))return;const original=m.material;let own=ownMaterials.get(original);if(!own){own=original.clone();for(const key of ['metalness','roughness'])if(p.surfaceMaterial[key]!==undefined)own[key]=p.surfaceMaterial[key];ownMaterials.set(original,own);}m.material=own;});}
   if(overview&&p.keepGrillesOverview){
    added.updateWorldMatrix(true,true);
    added.traverse(m=>{
     if(m.name!=='Paramento · reja')return;
     const {width,height}=m.geometry.parameters;
     m.scale.x=Math.max(1,.10/width);
     m.scale.y=Math.max(1,.10/height);
     const normal=new R.Vector3(0,0,1).transformDirection(m.matrixWorld);
     m.userData.liteFeature=p.id+'/herrajes de ventana norte';
     m.userData.liteFront=[normal.x,normal.z];
    });
   }
   entry.batches.push({id:p.id,...compact(added,!!p.keepDetails,!!p.keepGrilles)});entry.buildings.push({id:p.id,height:p.height,uncertainty:p.uncertainty,sources:p.sources,note:p.note});
   if(packet.block==='C32')addC32Extras(added,p.id,plan,{Box,mesh,block,rod});
  }
  for(const lot of packet.openLots||[]){
   const preserveLotColliders=lot.id==='EB-NE'&&packet.evidence==='M8-33/C23/R3';
   const baseLotColliders=preserveLotColliders?colliders.slice():null;
   removeOwner(lot.ownerPrefix,lot.id);
   const group=new Group();group.name=lot.ownerPrefix+' · recinto abierto';group.userData={buildingId:lot.id,frontageId:'cuadra-'+lot.id,openLot:true,fittedPlan:{points:lot.points,holes:[]}};world.add(group);
   const floor=extrude(shape(lot.points.map(([x,z])=>[x,-z])),.06);floor.rotateX(-Math.PI/2);
   mesh(floor,'#aaa49a',group,'Paramento · base del recinto').position.y=.05;
   for(const side of lot.walls){const a=lot.points[side.edge],b=lot.points[(side.edge+1)%lot.points.length];wall(group,a,b,lot.height,lot.color,side.bays,false,{clipBands:true});wallColliders(a,b,lot.height,lot.id);}
   entry.batches.push({id:lot.id,...compact(group,false,!!lot.keepGrilles)});entry.buildings.push({id:lot.id,height:lot.height,sources:lot.sources,note:lot.note,openLot:true});if(baseLotColliders)colliders.splice(0,colliders.length,...baseLotColliders);
  }
  const equipment=new Group();equipment.name='Cuadra · equipamiento · '+packet.block;world.add(equipment);
  const line=(a,b,y,h,d,color,name)=>{const dx=b[0]-a[0],dz=b[1]-a[1],m=block(equipment,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz),h,d,color,name);m.rotation.y=Math.atan2(-dz,dx);return m};
  if(packet.facadeJoin){
   const j=packet.facadeJoin,front=packet.buildings.find(b=>b.id==='A2-05');
   feature(line(j.a,j.b,j.height/2+.05,j.height,.18,front.color,'Junta'),'junta de Serdán');
   for(const band of front.facades[0].bands)feature(line(j.a,j.b,band.y+.05,band.h,band.d,band.color,'Junta'),'junta de Serdán');
   wallColliders(j.a,j.b,j.height,j.id);
   entry.equipment.push({id:j.id,a:j.a,b:j.b,source:j.source,measured:false});
  }
  if(packet.patioGate){
   const gate=packet.patioGate,at=t=>gate.a.map((v,i)=>v+t*(gate.b[i]-v));
   const paint='#3f4441';
   // Two leaves seen in line on Garmendia. The anchors follow the frontage;
   // only the thin gate has collision. The patio remains open to the sky.
   const span=Math.hypot(gate.b[0]-gate.a[0],gate.b[1]-gate.a[1]);
   const frame=new Group();frame.position.set(gate.a[0],0,gate.a[1]);
   frame.rotation.y=Math.atan2(gate.a[1]-gate.b[1],gate.b[0]-gate.a[0]);equipment.add(frame);
   for(const [lo,hi] of [[0,.41],[.42,1]]){
    for(const y of [.11,.82,gate.height])feature(line(at(lo),at(hi),y,.075,.085,paint,'Portón'),'portón del patio');
    for(const p of [at(lo),at(hi)])feature(block(equipment,p[0],gate.height/2,p[1],.08,gate.height,.08,paint,'Poste'),'portón del patio');
    chainLink(frame,{x:(lo+hi)*span/2,w:(hi-lo)*span,h:gate.height-.13,b:.095},{spacing:.30,width:.046,color:paint},'portón del patio');
   }
   wallColliders(gate.a,gate.b,gate.height,gate.id,[],.085);
   entry.equipment.push({id:gate.id,a:gate.a,b:gate.b,source:gate.source,openSky:true,measured:false});
  }
  if(packet.access){
   const e=packet.access,p=packet.buildings.find(p=>p.id===e.building),a=p.points[e.edge],b=p.points[(e.edge+1)%p.points.length];
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/length,(b[1]-a[1])/length];
   const at=(t,d)=>[a[0]+u[0]*t-u[1]*d,a[1]+u[1]*t+u[0]*d];
   const vertex=(t,d,y)=>{const [x,z]=at(t,d);return [x,y,z]};
   const openings=p.facades.find(f=>f.edge===e.edge).bays.filter(bay=>bay.walkInRecess).sort((a,b)=>a.x-b.x);
   if(openings.length!==2)throw Error('C30: se requieren los dos vanos observados de Serdán');
   const [east,west]=openings,totalRise=e.steps*e.rise,depth=e.steps*e.tread,top=.05+totalRise;
   function steps(left,right){
    for(let i=0;i<e.steps;i++){
     const h=(e.steps-i)*e.rise,d=-(e.steps-i-.5)*e.tread;
     feature(line(at(left,d),at(right,d),.05+h/2,h,e.tread,'#404343','Peldaño'),'peldaños del banco');
    }
   }
   function platform(left,right,outside,inside,h,label){
    feature(line(at(left,(outside+inside)/2),at(right,(outside+inside)/2),.05+h/2,h,outside-inside,'#505350','Descanso'),label);
   }
   function ramp(corners,color,label){
    const bottom=corners.map(([x,y,z])=>[x,.045,z]);
    const indices=[0,1,2,0,2,3];
    for(let i=0;i<4;i++){const j=(i+1)%4;indices.push(i,j,j+4,i,j+4,i+4);}
    facetedFeature(equipment,[...corners,...bottom].flat(),indices,color,label);
   }
   const westLeft=west.x-west.w/2,divider=westLeft+e.westRampWidth,westRight=west.x+west.w/2;
   steps(divider,westRight);
   ramp([vertex(westLeft,0,.06),vertex(divider,0,.06),vertex(divider,-depth,top),vertex(westLeft,-depth,top)],'#3477bd','rampa azul poniente');
   platform(westLeft,westRight,-depth,-west.recess,totalRise,'descanso poniente');
   for(let i=0;i<4;i++){
    const t=i/3,[x,z]=at(divider,-depth*t),base=.05+totalRise*t;
    feature(block(equipment,x,base+.45,z,e.railWidth,.9,e.railWidth,'#4d5960','Apoyo'),'apoyos del banco');
   }
   feature(rod(equipment,vertex(divider,0,.95),vertex(divider,-depth,top+.9),e.railWidth,'#4d5960','Pasamanos'),'pasamanos del banco');
   // The second ramp is parallel to Serdán, ascending westwards to the eastern doorway.
   const r=e.eastRamp,left=east.x-east.w/2,right=east.x+east.w/2;
   ramp([vertex(r.start,0,.06),vertex(r.start,r.width,.06),vertex(r.end,r.width,top),vertex(r.end,0,top)],'#9c9a91','rampa longitudinal oriente');
   const landingEnd=east.x+.45;
   platform(r.end,landingEnd,r.width,-depth,totalRise,'descanso oriente');
   platform(left,right,-depth,-east.recess,totalRise,'descanso oriente');
   steps(landingEnd,right);
   const side=r.width-.045;
   ramp([vertex(r.start,side-.06,.17),vertex(r.start,side+.06,.17),vertex(r.end,side+.06,top+.18),vertex(r.end,side-.06,top+.18)],'#d9d8cc','pretil de rampa oriente');
   feature(rod(equipment,vertex(r.start,side,.60),vertex(r.end,side,top+.56),.075,'#6a7174','Pasamanos'),'barandal de rampa oriente');
   for(let i=0;i<4;i++){
    const t=i/3,along=r.start+(r.end-r.start)*t,[x,z]=at(along,side);
    feature(block(equipment,x,.35+totalRise*t,z,.065,.51,.065,'#6a7174','Apoyo'),'barandal de rampa oriente');
   }
   entry.equipment.push({id:'acceso-banco',edge:e.edge,centers:openings.map(b=>b.x),steps:e.steps,sources:e.sources,dimensions:'visual estimate'});
  }
  if(packet.rail){const r=packet.rail,dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1],length=Math.hypot(dx,dz),a=[r.a[0]+dz/length*r.offset,r.a[1]-dx/length*r.offset],b=[r.b[0]+dz/length*r.offset,r.b[1]-dx/length*r.offset];
   for(const level of [.48,r.height]){const m=line(a,b,.195+level,.035,.035,r.color,'Cuadra · pasamanos');m.rotation.z=-Math.atan(.21/length)}
   for(let i=0;i<=6;i++){const t=i/6,x=a[0]+dx*t,z=a[1]+dz*t,base=.30-.21*t;block(equipment,x,base+r.height/2,z,.045,r.height,.045,r.color,'Cuadra · apoyo barandal')}
   // Closed at the upper landing only; the lower ramp approach stays open.
   line(r.a,a,.30+r.height,.035,.035,r.color,'Cuadra · retorno alto barandal');
   entry.equipment.push({id:'barandal-rampa',a,b,source:'c08-ne-foto.jpg',lowerEndOpen:true});
  }
  if(packet.fence){const f=packet.fence;
   for(let i=0;i<f.points.length-1;i++){const a=f.points[i],b=f.points[i+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    line(a,b,f.baseHeight/2,f.baseHeight,.16,'#c3bca5','Cuadra · murete');wallColliders(a,b,f.height,f.id);
    for(let d=0;d<=length;d+=2.4){const t=d/length;block(equipment,a[0]+(b[0]-a[0])*t,(f.height+f.baseHeight)/2,a[1]+(b[1]-a[1])*t,.045,f.height-f.baseHeight,.045,f.color,'Cuadra · poste de malla')}
    for(let y=f.baseHeight+.14;y<=f.height;y+=.20)line(a,b,y,.014,.014,f.color,'Cuadra · alambre horizontal');
    for(let d=.2;d<length;d+=.24){const t=d/length;block(equipment,a[0]+(b[0]-a[0])*t,(f.height+f.baseHeight)/2,a[1]+(b[1]-a[1])*t,.014,f.height-f.baseHeight,.014,f.color,'Cuadra · alambre vertical')}
   }entry.equipment.push({id:f.id,sources:f.sources});
  }
  for(const w of packet.walls||[]){const length=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),bays=(w.bays||[]).map(v=>({...v,x:length-v.x}));wall(equipment,w.b,w.a,w.height,w.color,bays,false,{...w,clipBands:true});wallColliders(w.a,w.b,w.height,w.id,w.bays);entry.equipment.push({id:w.id,sources:w.sources,openings:w.bays?.filter(b=>b.open).length||0});}
  if(packet.heritage){const h=packet.heritage;removeOwner(h.ownerPrefix,'ISC-58');
   const z=x=>h.a[1]+(x-h.a[0])*(h.b[1]-h.a[1])/(h.b[0]-h.a[0]),point=x=>[x,z(x)];
   const sections=[{a:h.a,b:point(h.westEndX),height:h.westHeight,color:'#c9967a',type:'west'},{a:point(h.westEndX),b:point(h.redStartX),height:h.height,color:'#c4b99e',type:'center'},{a:point(h.redStartX),b:h.b,height:h.height,color:'#aa5256',type:'red'}];
   // The facade proportions and architectural features below are interpreted from
   // c30-obregon-isc-20261008.jpg (Street View, December 2023); not measured.
   for(const s of sections){
    const length=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]);
    const count=s.type==='center'?h.centerArches:5,inset=s.type==='center'?2:0;
    const bayAxis=i=>inset+(length-2*inset)*i/count;
    const bays=Array.from({length:count},(_,i)=>({x:bayAxis(i+.5),
     w:s.type==='center'?3.7:s.type==='west'?3.4:3.15,
     h:s.type==='center'?5.2:4.1,b:.2,open:s.type==='center',noBars:s.type==='center',
     ...(s.type==='red'?{rect:true,frameColor:'#e3dfcf'}:{})}));
    if(s.type==='red')Object.assign(bays[2],{w:3.8,h:5.1,door:true});
    if(s.type==='west')bays.push(...Array.from({length:5},(_,i)=>({x:length*(i+.5)/5,w:3.4,h:2.3,b:6.6})));
    const details={clipBands:true,bands:[],fins:[]};
    if(s.type==='west'){
     details.bands.push({y:5.65,h:.22,d:.26,color:'#e0dac5'},{y:6.05,h:.12,d:.24,color:'#e0dac5'},
      {y:7.12,h:.08,d:.28,color:'#e0dac5'});
     // The upper balcony rail is in front of, not a substitute for, the arches.
     for(let x=.25;x<length;x+=.42)details.fins.push({x,b:6.64,h:.48,w:.055,d:.28,color:'#ded6c0'});
    }
    if(s.type==='red'){
     // White vertical pilasters, individual surrounds and the low roof parapet
     // distinguish the red wing from a generic row of arched openings.
     for(let i=0;i<=count;i++)details.fins.push({x:length*i/count,b:.25,h:6.35,w:.28,d:.18,color:'#e5e2d8'});
     details.bands.push({y:6.5,h:.2,d:.28,color:'#e4e0d7'},{y:7.15,h:.17,d:.32,color:'#e4e0d7'});
    }
    if(s.type==='center'){
     details.bands.push({y:6.62,h:.17,d:.3,color:'#e0dac8'},{y:7.08,h:.18,d:.34,color:'#e0dac8'});
     for(let x=.35;x<length;x+=.62)details.fins.push({x,b:7.08,h:.36,w:.08,d:.19,color:'#e0dac8'});
    }
    const face=wall(equipment,s.a,s.b,s.height,s.color,bays,true,{...details,curveSegments:s.type==='west'?4:5,feature:s.type==='center'?'cinco arcos del pórtico':undefined});
    const trim='#e6dfcc',dark='#535054';
    if(s.type==='center'||s.type==='red'){
     // Open balustrade above the cornice. Bay spacing and profile estimated from Obregón.
     const tint=s.type==='red'?'#a56b65':trim,top=s.height+.68;
     feature(block(face,length/2,top,0,length,.13,.32,trim,'Coronamiento'),'balaustrada');
     for(let i=0;i<=count;i++){
      feature(block(face,length*i/count,s.height+.33,0,.38,.68,.34,trim,'Remate'),'remates');
      if(i===count)break;
      for(let j=1;j<=5;j++){
       const x=length*(i+j/6)/count,y=s.height;
       // The waisted profile leaves the photographed openwork visible.
       facetedFeature(face,[x-.15,y+.035,.07,x+.15,y+.035,.07,x-.065,y+.33,.15,x+.065,y+.33,.15,x-.15,y+.645,.07,x+.15,y+.645,.07],
        [0,1,3,0,3,2,2,3,5,2,5,4],tint,'balaustrada');
      }
     }
    }
    if(s.type==='center'){
     for(let i=0;i<=count;i++){
      const x=bayAxis(i);
      feature(block(face,x,1.78,.12,.46,3.1,.45,dark,'Columna'),'columnas del pórtico');
      for(const y of [.36,3.27])feature(block(face,x,y,.14,.67,.28,.55,trim,'Capitel'),'molduras');
     }
     // The shaded portico ends in a recessed wall with a central entrance
     // and four separate glazed bays, visible in the Obregón photograph.
     const recess=2.45,backBays=Array.from({length:count},(_,i)=>({x:bayAxis(i+.5),w:i===2?2.1:1.75,
      h:i===2?3.65:2.9,b:i===2?.08:.46,rect:true,noBars:true,frameColor:'#a69d84',frameWidth:.13,
      fillColor:i===2?'#423a33':'#363c39',recess:.23}));
     const back=wall(face,[0,-recess],[length,-recess],6.15,'#867e6c',backBays,false,{feature:'fondo del pórtico'});
     for(const bay of backBays){
      feature(block(back,bay.x,bay.b+bay.h*.79,-.08,bay.w,.09,.09,'#756e5f','Travesaño'),'vanos del fondo del pórtico');
      feature(block(back,bay.x,bay.b+bay.h/2,-.08,.09,bay.h,.09,'#756e5f','Parteluz'),'vanos del fondo del pórtico');
     }
     for(const x of [.08,length-.08])feature(block(face,x,3.05,-recess/2,.16,6.1,recess,'#8c8370','Retorno'),'fondo del pórtico');
     // Two flank medallions, visible beside the arcades. A plain ring
     // represents each rosette; the carved motif is indistinct.
     for(const x of [1.05,length-1.05])for(let i=0;i<8;i++){
      const at=j=>[x+.40*Math.cos(j*Math.PI/4),5.18+.40*Math.sin(j*Math.PI/4)];
      ribbon(face,at(i),at(i+1),.17,.12,dark,'rosetones');
     }
     // Blue handrail descends east along the approach; the central opening is free.
     const start=length*.66,end=length-.25;
     for(const level of [.52,.95])feature(rod(face,[start,level+.34,1.45],[end,level,1.45],.09,'#417faf','Barandal'),'barandal de rampa');
     for(let i=0;i<=3;i++){
      const t=i/3,base=.34*(1-t);
      feature(block(face,start+(end-start)*t,base+.48,1.45,.09,.96,.09,'#417faf','Poste'),'barandal de rampa');
     }
    }
    if(s.type==='red')for(const bay of bays){
     // Fan-shaped transoms set against the dark glazing, inside the existing frame.
     const cy=bay.b+bay.h-.17-bay.w*.38,r=bay.w*.38;
     for(let i=0;i<8;i++){
      const a=Math.PI*i/8,b=Math.PI*(i+1)/8;
      ribbon(face,[bay.x+r*Math.cos(a),cy+r*Math.sin(a)],[bay.x+r*Math.cos(b),cy+r*Math.sin(b)],.15,.10,trim,'abanicos del paño rojo');
      if(i>0&&i%2===0)ribbon(face,[bay.x,cy],[bay.x+r*Math.cos(a),cy+r*Math.sin(a)],.15,.07,trim,'abanicos del paño rojo');
     }
    }
    // In the orthophoto the front-centre roof is pale and the eastern wing has
    // a warm-toned set-back patch. Extents and height are estimates; use is unknown.
    if(s.type==='center')feature(block(face,length/2,s.height+.13,-3.4,length-.6,.14,6.25,'#d4d0bd','Cubierta'),'cubierta central');
    if(s.type==='red'){
     // Four facets of the warm area inside the OSM ring. The ridge is estimated.
     const base=h.height+.16,roof=[[-.4,-45.0],[9.8,-45.8],[11.15,-34.2],[1.8,-33.2]],apex=[5.25,base+1.35,-40.0];
     facetedFeature(equipment,[...roof.flatMap(([x,z])=>[x,base,z]),...apex],
      [0,4,1,1,4,2,2,4,3,3,4,0],'#c88e76','cubierta oriental');
    }
    if(s.type==='west'){
     // Registered orthophoto, two western groups of parallel bands. Across
     // the inherited change in roof height, each patch stays on its own level.
     const groups=[[-54,-41,-35,-29],[-54,-41,-25,-19],[-53,-43,-13,-10],[-53,-44,-7,-2],
      [-39,-26,-38,-32],[-38,-26,-28,-22],[-37,-26,-19,-13],[-37,-26,-9,-5]];
     for(const [x0,x1,z0,z1] of groups){
      const y=z0>=-9?h.westHeight+.16:h.height+.20;
      const roofPoint=(fraction,near)=>[x0+(x1-x0)*fraction+(near?.65:0),y+(near?.08:0),
       (near?z1:z0)-fraction*.62];
      for(let i=0;i<6;i++){
       const lo=i/6,hi=(i+.81)/6;
       facetedFeature(equipment,[roofPoint(lo,false),roofPoint(hi,false),roofPoint(hi,true),roofPoint(lo,true)].flat(),
        [0,2,1,0,3,2],i%2?'#657372':'#536464','hileras de azotea poniente');
      }
     }
     for(const [x0,x1,z0,z1] of [[-23,-12,-38,-31],[-23,-13,-27,-21],[-22,-12,-17,-10],[-8,0,-46,-38]]){
      const y=h.height+.18;
      facetedFeature(equipment,[x0,y,z0,x1,y,z0-1,x1+.5,y,z1,x0+.5,y,z1+1],
       [0,2,1,0,3,2],'#e2dfcc','cubierta central');
     }
    }
    wallColliders(s.a,s.b,s.height,'C30-ISC-'+s.type,bays);
    if(s.type==='west'){
     const backA=[s.a[0],s.a[1]-8],backB=[s.b[0],s.b[1]-8],roof=shape([s.a,s.b,backB,backA].map(([x,z])=>[x,-z])),g=extrude(roof,.12);g.rotateX(-Math.PI/2);const cap=mesh(g,'#c0b49e',equipment,'Cuadra · cubierta del segundo nivel');cap.position.y=s.height;
     wall(equipment,s.b,backB,s.height,s.color);wall(equipment,backB,backA,s.height,s.color);wall(equipment,backA,s.a,s.height,s.color);
    }
   }entry.buildings.push({id:'ISC-58',sources:[h.source],frontHeights:[h.westHeight,h.height,h.height],note:h.note});
  }
  entry.batches.push({id:'equipamiento',...compact(equipment)});result.blockDetails.push(entry);
 }
 for(const cut of PARAMENTO_SIDEWALKS){
  const m=world.getObjectByName('Ajuste visual · sidewalk · '+cut.id);if(!m)throw Error('Paramento: sidewalk missing '+cut.id);
  const old=m.geometry,g=new old.constructor(),a=old.attributes.position,positions=[];
  for(let i=0;i<cut.triangles.length;i+=2)positions.push(cut.triangles[i],.09,cut.triangles[i+1]);
  g.setAttribute('position',new a.constructor(positions,3));g.computeVertexNormals();m.geometry=g;old.dispose();
 }
 result.obregonAprox=applyObregonApprox(world);
 // C24/64: closed exterior relief, isolated from the original footprint,
 // courtyard, roof and collision ownership. The shell sits close to the
 // native wall and leaves its openings visibly recessed in the skin.
 const chihuahua=world.getObjectByName('Planta física · A3-08');
 if(!chihuahua?.geometry?.parameters?.shapes||chihuahua.userData.heightMeters!==C24_64.height)throw Error('C24: invalid native A3-08');
 const points=ring(chihuahua.geometry.parameters.shapes);
 const facade=new Group();
 facade.name='C24 · A3-08 · frentes';
 facade.userData={buildingId:C24_64.id,heightStatus:'estimated',source:C24_64.evidence};
 world.add(facade);
 for(const side of C24_64.faces){
  const a=points[(side.edge+1)%points.length],b=points[side.edge];
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  const outward=[-dz/len,dx/len],shift=p=>[p[0]+.205*outward[0],p[1]+.205*outward[1]];
  const bays=side.bays.map(bay=>({...bay,fullBars:true,recess:.12}));
  const face=wall(facade,shift(a),shift(b),C24_64.height,'#e3e3dc',bays,false,{
   ...side,clipBands:true,preserveFacadeMeshes:true,wideGrilles:overview,liteFeaturePrefix:C24_64.id+'/'+side.edge
  });
  face.name='C24 · A3-08 · '+(side.edge===2?'Chihuahua':'Abasolo estimada');
  face.userData.evidenceStatus=side.status;
  facade.updateMatrixWorld(true);
  compact(face,true,true);
 }
 result.chihuahuaAprox={id:C24_64.id,source:C24_64.sources[0],courtPreserved:true,note:C24_64.evidence};
 // Projected storefront from the two jambs visible in the panorama reprojection.
 // Keep it as an exterior facade sample, distinct from the frozen native parcel.
 const access=C24_65_ACCESS;
 const frontage65=new Group();
 frontage65.name='C24 · CH-GA-OXXO · acceso observado, vinculación hipotética';
 frontage65.userData={buildingId:access.id,evidenceStatus:access.evidenceStatus};
 world.add(frontage65);
 // Reverse the source's west-to-east line so +z faces the street. Mirror the
 // frontage details in the wall's reference frame to retain their placement.
 const length65=Math.hypot(access.b[0]-access.a[0],access.b[1]-access.a[1]);
 const mirror65=p=>p.x===undefined?p:{...p,x:length65-p.x};
 const storefront65=wall(frontage65,access.b,access.a,access.height,access.color,access.bays.map(mirror65),false,{
  bands:access.bands.map(mirror65),fins:access.fins.map(mirror65),clipBands:true,preserveFacadeMeshes:true,
  wideGrilles:overview,liteFeaturePrefix:access.id+'/0'
 });
 const sign=access.sign,h=sign.glyphHeight,w=sign.glyphWidth;
 const oval=[[.22,0],[.78,0],[1,.22],[1,.78],[.78,1],[.22,1],[0,.78],[0,.22],[.22,0]];
 const cross=[[[0,0],[1,1]],[[0,1],[1,0]]];
 const glyphs=[[oval],cross,cross,[oval]];
 const start=length65-sign.center-(4*w+3*sign.gap)/2;
 for(const [i,glyph] of glyphs.entries()){
  const at=([x,y])=>[start+i*(w+sign.gap)+x*w,sign.bottom+y*h,.15];
  for(const strokes of glyph)for(let j=1;j<strokes.length;j++){
   const letterStroke=rod(storefront65,at(strokes[j-1]),at(strokes[j]),sign.stroke,sign.color,'C24 · rótulo del acceso');
   letterStroke.userData.liteFeature=access.id+'/C24 · rótulo del acceso';
  }
 }
 frontage65.updateMatrixWorld(true);
 compact(frontage65,true,true);
 applyB302Front({Shape,Extrude,Box,Mesh,Group},world);
 applyC26Facade(world);
 applyC25Facades(world);
 prepararVisibilidadSerHsbc(world);
 world.updateMatrixWorld(true);world.userData.paramento=result;return result;
}
