import {C06_82} from './c06-82-data.js?v=31ae14f51970';
import {C06_83} from './c06-83-data.js?v=944360f12e85';
import {createCollisionIndex,safeSpawn} from './walk-navigation.js';
import {c19WalkEntry} from './c19-entradas.js';
import {startC15Walk} from './c15-walk.js';

export {c19WalkEntry, startC15Walk};

// Virtual inspection points from the C29 model, in WGS84 and degrees clockwise from north.
const c29Entries=new Map([
 ['C3-10',{id:'C3-10',name:'52 · frente norte',lat:29.076016654,lon:-110.952876206,headingDegrees:167.1052,captureDate:'sin captura desde este punto'}],
 ['C3-11',{id:'C3-11',name:'53 · frente oeste estimado',lat:29.075602081,lon:-110.952921329,headingDegrees:72.3667,captureDate:'sin captura desde este punto'}],
]);
export function resolveC29WalkEntry(search){
 const params=new URLSearchParams(search);
 return params.get('cuadra')==='C29'?c29Entries.get(params.get('edificio'))||null:null;
}

// C09 viewing positions on the OSM street axes, facing the inventory centroid.
// 101 is interior: its public approach on Mina does not establish a street frontage.
const c09Approaches = {
 'D2-03': ['Mina', 29.075209467, -110.955275546, 95.2],
 'D2-04': ['Juan Álvarez', 29.075274104, -110.954767731, 266.6],
 'D2-05': ['Juan Álvarez', 29.075086480, -110.954754991, 266.6],
 'D2-06': ['Juan Álvarez', 29.074897177, -110.954742136, 266.6],
 'D2-07': ['Mina', 29.074985178, -110.955298980, 95.2],
 'D2-08': ['Mina', 29.074807928, -110.955317499, 95.2],
 'D2-09': ['Mina · edificio interior', 29.074856231, -110.955312452, 95.2],
 'D2-10': ['Felipe Salido', 29.074534371, -110.954989101, 357.9],
};
export function c09WalkEntry(search) {
 const params = new URLSearchParams(search);
 if (params.get('cuadra') !== 'C09') return null;
 const id = params.get('edificio') || 'D2-03';
 if (!Object.hasOwn(c09Approaches, id)) return null;
 const [name, lat, lon, headingDegrees] = c09Approaches[id];
 return {id, name, lat, lon, headingDegrees};
}

// Virtual street cameras from evidence/C16/20261110-modelado/camaras.json.
const c16WalkCameras={
 'D3-16':{id:'garmendia',name:'116 · Garmendia',lat:29.074434063,lon:-110.954194524,headingDegrees:80},
 'D3-17':{id:'enrique-quijada',name:'117 · Profesor Enrique Quijada',lat:29.074411530,lon:-110.953756252,headingDegrees:282},
 block:{id:'felipe-salido',name:'Cuadra 31 · Felipe Salido',lat:29.074586384,lon:-110.953984647,headingDegrees:186}
};
export function c16WalkCamera(search){
 const params=new URLSearchParams(search);
 if(params.get('cuadra')!=='C16'||params.get('movement')!=='walk')return null;
 const building=params.get('edificio');
 return building==='D3-16'||building==='D3-17'?c16WalkCameras[building]:c16WalkCameras.block;
}

export const C11_WALK_START={id:'D1-12',name:'Edificio 89 · Bavispe',lat:29.0740423,lon:-110.9557832,headingDegrees:0,captureDate:'diciembre de 2023'};

// North photo stations from the individual 20261028-calidad-r2 camera manifests.
const c12Stations=new Map([
 ['D1-03',{id:'D1-03',name:'Llantera · frente norte',lat:29.075,lon:-110.9562665,headingDegrees:180,captureDate:'marzo de 2025'}],
 ['D1-04',{id:'D1-04',name:'Estacionamiento · acceso norte',lat:29.0746217,lon:-110.9565949,headingDegrees:150,captureDate:'mayo de 2024'}],
]);
export function c12WalkStart(params){
 const p=typeof params==='string'?new URLSearchParams(params):params;
 if(p.get('cuadra')!=='C12')return null;
 return c12Stations.get(p.get('edificio')||'D1-03')||null;
}
export function presentC12Station(panel,entry){
 const st=document.getElementById('station-status');if(st)st.style.display='none';
 const details=document.createElement('details');
 const summary=document.createElement('summary');summary.textContent='C12 · '+entry.id;
 const link=document.createElement('a');link.href='../../sector-amalaya/';link.textContent='Elegir otro recorrido';
 details.append(summary,document.createTextNode(entry.name+' · '+entry.captureDate+' '),link);
 panel.replaceChildren(details);panel.style.width='auto';panel.setAttribute('aria-label','Estación de revisión de C12');
}

const c06Buildings=[C06_82.buildings[0],C06_83.buildings[0]];
export function getC06WalkEntry(search){
 const params=new URLSearchParams(search);
 if(params.get('cuadra')!=='C06')return null;
 const id=params.get('edificio')||'C1-12';
 return c06Buildings.find(building=>building.id===id)?.walkEntry||null;
}
function showC06EntryReference(){
 const entry=getC06WalkEntry(location.search);
 const tour=document.querySelector('.route-tour');
 if(!entry||!tour||!document.body.classList.contains('clean-inspection'))return;
 const building=c06Buildings.find(b=>b.id===entry.id);
 const frontSource=building.sources.find(source=>source.includes('-sur-'));
 const panel=document.createElement('nav');panel.className='route-tour';panel.setAttribute('aria-label','Referencia de la entrada C06');
 const back=document.createElement('a');back.href='../../modelo-completo.html?cuadra=C06&edificio='+entry.id;back.textContent='← '+entry.id+' · '+entry.name;
 const photo=document.createElement('a');photo.href=new URL(frontSource,import.meta.url);photo.target='_blank';photo.rel='noopener noreferrer';photo.textContent='Foto del punto de entrada · '+entry.captureDate;
 panel.append(back,photo);tour.style.display='none';tour.before(panel);
}
if(typeof window!=='undefined')window.addEventListener('amalaya:world-ready',showC06EntryReference,{once:true});

export function hasBlockWalkEntry(search){
 const params=new URLSearchParams(search);
 return Boolean(resolveC29WalkEntry(search)||c09WalkEntry(search)||c19WalkEntry(search)||c16WalkCamera(search)||params.get('cuadra')==='C15'||params.get('cuadra')==='C11'||c12WalkStart(params)||getC06WalkEntry(search));
}

export function applyBlockWalkEntry(search, ctx){
 const {camera,character,colliders,bounds,notify,setMode,setAnchor,toLocal,setYaw,setPitch,setStarted,clearKeys,expandBoundsZ,dismissIntro,applyClean,finish,degToRad}=ctx;
 const params=new URLSearchParams(search);
 if(params.get('cuadra')==='C11'){
  const entry=C11_WALK_START,previous=camera.position.clone(),pt=toLocal(entry);
  expandBoundsZ(pt.z+38);
  setMode('walk',false,true);setAnchor(entry);
  enterBoardPoint({camera,character,point:pt,previous,yaw:setYaw(),mode:'walk',colliders,bounds,notify});
  applyClean();finish();return true;
 }
 const c12=c12WalkStart(params);
 if(c12){
  const previous=camera.position.clone(),pt=toLocal(c12);
  expandBoundsZ(pt.z+38);
  setMode('walk',false,true);setAnchor(c12);
  enterBoardPoint({camera,character,point:pt,previous,yaw:setYaw(),mode:'walk',colliders,bounds,notify});
  const tour=document.querySelector('.route-tour');if(tour)presentC12Station(tour,c12);
  applyClean();finish();return true;
 }
 const c06=getC06WalkEntry(search);
 if(c06){
  const previous=camera.position.clone(),pt=toLocal(c06);
  expandBoundsZ(pt.z+38);
  setMode('walk',false,true);setAnchor(c06);
  enterBoardPoint({camera,character,point:pt,previous,yaw:setYaw(),mode:'walk',colliders,bounds,notify});
  applyClean();finish();return true;
 }
 const c29=resolveC29WalkEntry(search);
 if(c29){
  const previous=camera.position.clone();
  setMode('walk',false,true);setAnchor(c29);
  enterBoardPoint({camera,character,point:toLocal(c29),previous,yaw:setYaw(),mode:'walk',colliders,bounds,notify});
  document.body.dataset.walkBuilding=c29.id;
  applyClean();finish();return true;
 }
 const c09=c09WalkEntry(search);
 if(c09){
  const previous=camera.position.clone();
  const pt=toLocal(c09);
  setMode('walk',false,true);setStarted();dismissIntro();
  camera.position.set(pt.x,camera.position.y,pt.z);
  const yaw=-degToRad(c09.headingDegrees);setYaw(yaw);setPitch(-0.035);
  camera.rotation.set(-0.035,yaw,0);
  notify(c09.id+' · Entrada del modelo desde '+c09.name);
  enterBoardPoint({camera,character,point:pt,previous,yaw,mode:'walk',colliders,bounds,notify});
  applyClean();finish();return true;
 }
 const c19=c19WalkEntry(search);
 if(c19){
  const previous=camera.position.clone();
  expandBoundsZ(c19.z+38);
  setMode('walk',false,true);setStarted();dismissIntro();
  camera.position.set(c19.x,camera.position.y,c19.z);
  const yaw=-degToRad(c19.headingDegrees);setYaw(yaw);setPitch(-0.035);
  camera.rotation.set(-0.035,yaw,0);
  notify(c19.label);
  enterBoardPoint({camera,character,point:c19,previous,yaw,mode:'walk',colliders,bounds,notify});
  applyClean();finish();return true;
 }
 const c16=c16WalkCamera(search);
 if(c16){
  const previous=camera.position.clone();
  const pt=toLocal(c16);
  expandBoundsZ(pt.z+38);
  setMode('walk',false,true);setStarted();clearKeys();dismissIntro();
  camera.position.set(pt.x,camera.position.y,pt.z);
  const yaw=-degToRad(c16.headingDegrees);setYaw(yaw);setPitch(-0.035);
  camera.rotation.set(-0.035,yaw,0);
  enterBoardPoint({camera,character,point:pt,previous,yaw,mode:'walk',colliders,bounds,notify});
  applyClean();finish();
  notify(c16.name+' · cámara de revisión, fachada estimada.');return true;
 }
 const c15Params=new URLSearchParams(search);
 if(c15Params.get('cuadra')==='C15'){
  startC15Walk(c15Params,entry=>{
   const previous=camera.position.clone();
   expandBoundsZ(entry.z+38);
   setStarted();dismissIntro();setMode('walk',false,true);
   const yaw=-degToRad(entry.heading);setYaw(yaw);setPitch(-0.035);
   camera.rotation.set(-0.035,yaw,0);
   enterBoardPoint({camera,character,point:entry,previous,yaw,mode:'walk',colliders,bounds,notify});
   applyClean();finish();
  });
  return true;
 }
 return false;
}

// These ways already have dedicated geometry. Keep the OSM source available for
// its other uses, but do not extrude a second building over the restored one.
const restoredBuildingWays = new Set([
  647917749,  // Catedral Metropolitana
  664499024,  // ISC-58
  499760720,  // C24: 65/CH-GA-OXXO, con su planta y sus colisiones propias sobre R-003
  499759374,  // C30: 32, BBVA Bancomer, Serdán y Yáñez
  1533334038, // C30: 33, Biblioteca Gerardo Cornejo Murrieta
  1503656715, // C03: 26/B1-08 y 27/B1-09, frente a Hidalgo
]);
export function shouldBuildOsmContextMass(wayId) {
  return !restoredBuildingWays.has(wayId);
}

// Restore the sector omitted by the preserved viewer using its already loaded OSM context.
const local=p=>({x:(p.lon+110.9547151)*97200,z:(29.076115-p.lat)*110950});
export function ensureViewerSector(world,R){if(world.children.some(o=>o.name.startsWith('Sector Amalaya')))return;let template;world.traverse(o=>{if(!template&&o.geometry?.type==='ExtrudeGeometry'&&o.geometry.parameters.shapes?.getPoints)template=o});if(!template)throw Error('Round 01: sector source template missing');const sector=new (world.children.find(o=>o.name.startsWith('Bloque oriental')).constructor)();sector.name='Sector Amalaya · huellas OSM conservadas, alturas pendientes';sector.userData.catalog=[];for(const [i,id] of [499759728,499760720,1533334038].entries()){const way=R.osmContext?.elements.find(v=>v.type==='way'&&v.id===id&&v.tags?.building);if(!way||way.geometry.length<4)throw Error('Round 01: sector OSM source missing '+id);const pts=way.geometry.slice(0,-1).map(local),height=id===1533334038?8.5:6.2,shape=new R.Shape();shape.moveTo(pts[0].x,-pts[0].z);for(const p of pts.slice(1))shape.lineTo(p.x,-p.z);shape.closePath();const geometry=new template.geometry.constructor(shape,{depth:height,bevelEnabled:false});geometry.rotateX(-Math.PI/2);const mats=[R.createProceduralMaterial('#a49e90','concrete',{roughness:1}),R.createProceduralMaterial(['#b6aa94','#d2c5ae','#c3beae'][i],'stucco',{roughness:.98})];const body=new R.Mesh(geometry,mats);body.name='Huella OSM '+id+' · altura provisional, sin fachada restituida';body.position.y=.04;body.castShadow=body.receiveShadow=true;body.userData={osmWayId:id,footprintStatus:'OSM',heightStatus:'provisional',heightMeters:height};sector.add(body);sector.userData.catalog.push({wayId:id,footprintStatus:'OSM',heightStatus:'provisional',heightMeters:height});}world.add(sector);}

// Preserve the photo anchor, but enter walking mode at the nearest free point.
export function enterBoardPoint({camera,character,point,previous,yaw,mode,colliders,bounds,notify}) {
 if(mode!=='walk')return;
 const original={x:point.x,y:.08,z:point.z};
 const safe=safeSpawn(createCollisionIndex(colliders),original,bounds);
 if(!safe){camera.position.copy(previous);notify('No hay paso libre cerca de este punto. Conservamos tu posición anterior.');return;}
 if(character)character.enter(camera.position.clone().set(safe.x,safe.y,safe.z),yaw);
 else camera.position.set(safe.x,camera.position.y,safe.z);
 if(Math.hypot(safe.x-original.x,safe.z-original.z)>.1)notify('Punto de caminata ajustado al paso libre más cercano; la referencia fotográfica conserva su posición.');
}
