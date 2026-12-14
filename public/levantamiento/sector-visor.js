import {iluminarCalle} from "./luz-calle.js?v=22ebc7f02e50";
import {ajustarTerrenoC18} from './c18-terreno.js?v=35e205a0901c';
import {c18Camaras} from './c18-caminata.js?v=feb540d2d95c';
import {notaC18} from './c18-evidencia.js?v=82cea0a0f09e';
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

// Cámaras de revisión de C14, en coordenadas locales X/Z del modelo.
const c14Cameras = [
 {id:'D2-16', number:90, x:-64, z:171.5, headingDegrees:140},
 {id:'D2-17', number:91, x:-39.3, z:171.5, headingDegrees:180},
 {id:'D2-18', number:92, x:-19.4, z:171.5, headingDegrees:180},
 {id:'D2-19', number:93, x:4, z:172.8, headingDegrees:222},
 {id:'D2-20', number:94, x:-36, z:239.5, headingDegrees:355},
];
export function c14WalkReview(search) {
 const params = new URLSearchParams(search);
 if (params.get('cuadra') !== 'C14') return null;
 return c14Cameras.find(camera => camera.id === params.get('edificio')) ||
  {...c14Cameras[0], id:'C14'};
}

export function installC14WalkTour(entry, visit) {
 const route = document.getElementById('tour-route');
 const point = document.getElementById('tour-point');
 const previous = document.getElementById('tour-previous');
 const next = document.getElementById('tour-next');
 const reference = document.getElementById('tour-reference');
 const station = document.getElementById('station-status');
 const label = camera => `${camera.number}/${camera.id}`;

 route.replaceChildren(new Option('C14 · cámaras virtuales', 'C14'));
 route.disabled = true;
 point.replaceChildren(...c14Cameras.map(camera => new Option(label(camera), camera.id)));
 point.setAttribute('aria-label', 'Elegir cámara virtual de C14');
 point.disabled = false;
 reference.href = '?route=R-001&waypoint=1&view=street&movement=walk&clean=1';
 reference.textContent = 'R-001 · otro recorrido ↗';
 reference.closest('nav').querySelector('small').textContent = 'C14 · sin panorama 360° atribuido';
 document.getElementById('open-route-point').textContent = 'Street View de otro recorrido ↗';

 let selected = 0;
 function select(index) {
  const camera = c14Cameras[index];
  if (!camera) return;
  selected = index;
  point.value = camera.id;
  previous.disabled = index === 0;
  next.disabled = index === c14Cameras.length - 1;
  station.dataset.c14Camera = `C14 · ${label(camera)} · cámara virtual`;
  visit(camera);
 }
 // The original listeners navigate the georeferenced panorama route.
 // Consume these events here so a local selection never calls that route.
 for (const [button, offset] of [[previous,-1],[next,1]]) {
  button.addEventListener('click', event => {
   event.stopImmediatePropagation();
   select(selected + offset);
  }, true);
 }
 point.addEventListener('change', event => {
  event.stopImmediatePropagation();
  select(c14Cameras.findIndex(camera => camera.id === point.value));
 }, true);
 function restart(event) {
  event.stopImmediatePropagation();
  select(selected);
 }
 document.getElementById('reset').addEventListener('click', restart, true);
 window.addEventListener('keydown', event => {
  if (event.code === 'KeyR' && !event.target.closest?.('button, a, input, select, textarea, [contenteditable]')) restart(event);
 }, true);
 select(entry.id === 'C14' ? 0 : c14Cameras.findIndex(camera => camera.id === entry.id));
}

// Virtual front camera from C17/20261110-modelado/camaras.json (not a street photo).
export const C17_WALK_START={id:'enrique-quijada-frente', name:'118 · Profesor Enrique Quijada',
 lat:29.0743520437, lon:-110.9537439066, headingDegrees:81.6};

export function showC17WalkEntry(panel) {
 const details=document.createElement('details'),title=document.createElement('summary');
 title.textContent='118 · D3-18 · Profesor Enrique Quijada';
 const note=document.createElement('p'),back=document.createElement('a');
 note.textContent='Azotea blanca y franja abierta al oriente observadas en la aérea. Fachadas con cinco vanos y altura de 4,0 m estimadas por tipología.';
 back.textContent='Volver a la ficha de 118';
 back.href='../../modelo-completo.html?cuadra=C17&edificio=D3-18&identificar=1';
 details.append(title,note,back);
 // Keep the routes and their event handlers available when the visitor opens the controls.
 const routes=document.createElement('details'),label=document.createElement('summary');
 label.textContent='Otros recorridos';
 routes.append(label,...panel.childNodes);
 panel.replaceChildren(details,routes);
 document.getElementById('station-status').style.display='none';
}

// La clave de ficha se conserva también para casas interiores de C18.
export function abrirCaminataC18(query,enter) {
 if (query.get('cuadra')!=='C18') return;
 const id=query.get('edificio')||'C3-04';
 const camera=c18Camaras.get(id);
 if (!camera) return;
 enter(camera);
 const detail=document.createElement('details');
 detail.id='c18-ficha-caminata';
 detail.style.cssText='position:fixed;z-index:9;top:max(48px,env(safe-area-inset-top));left:8px;max-width:min(26em,calc(100% - 16px));box-sizing:border-box;border-radius:8px;padding:8px 12px;background:#17262def;color:white;font:14px/1.4 system-ui';
 const title=document.createElement('summary');
 title.textContent=camera.numero+' / '+id+' · '+camera.calle;
 const text=document.createElement('p');
 const interiores=['D3-07','D3-08','D3-10','D3-12'];
 text.textContent=notaC18(id)+(interiores.includes(id)?' Vista desde la calle hacia el interior de la cuadra. Los cuerpos de primera línea pueden ocultarlo.':'');
 detail.append(title,text);
 // Keep the route picker available inside the card. A default Guerrero route
 // and the PH station label would otherwise overlay this virtual street view.
 const routes=document.querySelector('.route-tour');
 const station=document.querySelector('#station-status');
 if (routes) {
  const routeHost=routes.parentElement;
  const originalStyle=routes.style.cssText;
  const reset=()=>{
   routes.style.cssText=originalStyle;
   routeHost.append(routes);
   if(station) station.style.removeProperty('display');
   document.querySelector('#reset')?.removeEventListener('click',reset);
   routes.removeEventListener('change',reset);
   routes.removeEventListener('click',onRouteClick);
   detail.remove();
  };
  const onRouteClick=event=>{if(event.target.closest('button')) reset();};
  routes.addEventListener('change',reset);
  routes.addEventListener('click',onRouteClick);
  document.querySelector('#reset')?.addEventListener('click',reset);
  routes.style.cssText='position:static;display:grid;width:auto;padding:8px';
  detail.append(routes);
 }
 if (station) station.style.display='none';
 document.body.append(detail);
}

// Street review points on the corresponding OSM centerlines, facing each owner.
const c33StreetEntries={
 // Rosales: midpoint of segment [5,6] of way 1128404333.
 'A1-01':{name:'74 · Rosales',lat:29.07725655,lon:-110.9571779,headingDegrees:79},
 // Plutarco Elías Calles: 66% along segment [0,1] of way 1294811486.
 'A1-04':{name:'75 · Plutarco Elías Calles',lat:29.07762492,lon:-110.956792122,headingDegrees:171}
};
// Sale a los ejes de calzada, con rumbo hacia la arista 4 o el encuentro 4/5.
const c33SerdanEntries={
 serdan:{name:'74 · Aquiles Serdán',lat:29.07674612,lon:-110.95672664,headingDegrees:349.5},
 esquina:{name:'74 · Rosales y Aquiles Serdán',lat:29.07667621,lon:-110.9570432002,headingDegrees:33.1},
};

export function c33WalkEntry(search){
 const params=new URLSearchParams(search);
 if(params.get('cuadra')!=='C33')return null;
 const id=params.get('edificio')||'A1-01';
 if(!Object.hasOwn(c33StreetEntries,id))return null;
 const point=params.get('punto');
 const street=id==='A1-01'&&Object.hasOwn(c33SerdanEntries,point)
  ? c33SerdanEntries[point] : c33StreetEntries[id];
 return {...street,id,captureDate:'posición modelada sobre el eje de calzada'};
}

const currentC33Entry=typeof location==='undefined'?null:c33WalkEntry(location.search);
let previousC33Stop;
export function c33StationStatus(position,stationStatus){
 if(!currentC33Entry)return stationStatus;
 const distance=entry=>Math.hypot((entry.lon-position.lon)*97200,(entry.lat-position.lat)*110950);
 const stop=distance(currentC33Entry)<20?currentC33Entry:Object.values(c33StreetEntries).find(entry=>distance(entry)<20);
 if(stop!==previousC33Stop){
  const tour=document.querySelector('.route-tour');
  if(tour)tour.style.display=stop?'none':'';
  previousC33Stop=stop;
 }
 if(stop)return 'C33 · '+stop.name+' · vista estimada';
 return stationStatus.startsWith('Entre PH-')?'Caminata libre · sin estación cercana':stationStatus;
}

const c32WalkEntry={
 id:'C32-P01',
 name:'Cuadra 20 · entrada simulada por Serdán',
 lat:29.076894810725552,
 lon:-110.95602409794239,
 headingDegrees:258.88819327515455,
 captureDate:'entrada simulada sin fecha de fotografía',
};

// Las llegadas de C13 usan el encuadre del visor móvil. Paliza parte desde la calzada digitalizada.
const c13Stations=new Map([
 ['D1-05',{name:'D1-05 · Fachada norte desde avenida Doctor Paliza',lat:29.0747991,lon:-110.9567727,headingDegrees:239,captureDate:'referencia de diciembre de 2023, punto de revisión estimado'}],
 ['D1-06',{name:'D1-06 · Celosía oriental desde Rosales',lat:29.0744924,lon:-110.9566576,headingDegrees:246,captureDate:'enero de 2026'}],
 ['D1-07',{name:'D1-07 · Cuerpo occidental desde Pedro Moreno',lat:29.0741796,lon:-110.9571595,headingDegrees:40,captureDate:'diciembre de 2023'}],
]);
export function c13WalkStation(search) {
 const params=new URLSearchParams(search);
 if(params.get('cuadra')!=='C13')return null;
 const id=params.get('edificio')||'D1-05',station=c13Stations.get(id);
 return station?{id,...station}:null;
}

export function showC13Station(entry) {
 const nav=document.querySelector('.route-tour');
 const link=nav?.querySelector('a');
 if(!link)return;
 document.body.dataset.c13Station=entry.id;
 link.textContent='← '+entry.id+' · Volver a la ficha';
 link.href='../../modelo-completo.html?cuadra=C13&edificio='+entry.id+'&identificar=1&vista=volumen';
}

export function hasBlockWalkEntry(search){
 const params=new URLSearchParams(search);
 return Boolean(resolveC29WalkEntry(search)||c09WalkEntry(search)||c19WalkEntry(search)||c16WalkCamera(search)||params.get('cuadra')==='C15'||params.get('cuadra')==='C11'||c12WalkStart(params)||getC06WalkEntry(search)||c14WalkReview(search)||params.get('cuadra')==='C17'||params.get('cuadra')==='C18'||c13WalkStation(search)||c33WalkEntry(search)||params.get('cuadra')==='C32');
}

export function applyBlockWalkEntry(search, ctx){
 const {camera,character,colliders,bounds,notify,setMode,setAnchor,toLocal,setYaw,setPitch,setStarted,clearKeys,expandBoundsZ,expandRouteBounds,eyeHeight,dismissIntro,applyClean,finish,degToRad}=ctx;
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
 if(params.get('cuadra')==='C14'){
  const entry=c14WalkReview(search);
  expandBoundsZ(250);
  installC14WalkTour(entry,cam=>{
   const previous=camera.position.clone();
   setMode('walk',false,true);setStarted();clearKeys();dismissIntro();
   camera.position.set(cam.x,1.74,cam.z);
   const yaw=-degToRad(cam.headingDegrees);setYaw(yaw);setPitch(-0.035);
   camera.rotation.set(-0.035,yaw,0);
   enterBoardPoint({camera,character,point:cam,previous,yaw,mode:'walk',colliders,bounds,notify});
   finish();notify(document.getElementById('station-status').dataset.c14Camera);
  });
  applyClean();finish();return true;
 }
 if(params.get('cuadra')==='C17'){
  showC17WalkEntry(document.querySelector('.route-tour'));
  const entry=C17_WALK_START,pt=toLocal(entry),previous=camera.position.clone();
  expandRouteBounds([{lat:entry.lat,lng:entry.lon}]);
  setMode('walk',false,true);setStarted();clearKeys();dismissIntro();
  camera.position.set(pt.x,eyeHeight(),pt.z);
  const yaw=-degToRad(entry.headingDegrees);setYaw(yaw);setPitch(-0.035);
  camera.rotation.set(-0.035,yaw,0);
  enterBoardPoint({camera,character,point:pt,previous,yaw,mode:'walk',colliders,bounds,notify});
  applyClean();finish();
  notify(entry.name+' · cámara de revisión, fachada estimada.');
  return true;
 }
 if(params.get('cuadra')==='C18'){
  abrirCaminataC18(params,entry=>{
   const previous=camera.position.clone();
   expandRouteBounds([{lat:29.076115-entry.z/110950,lng:-110.9547151+entry.x/97200}]);
   setMode('walk',false,true);setStarted();clearKeys();dismissIntro();
   camera.position.set(entry.x,eyeHeight(),entry.z);
   const yaw=-degToRad(entry.heading);setYaw(yaw);setPitch(-0.035);
   camera.rotation.set(-0.035,yaw,0);
   enterBoardPoint({camera,character,point:entry,previous,yaw,mode:'walk',colliders,bounds,notify});
   applyClean();finish();
  });
  return true;
 }
 const c13=c13WalkStation(search);
 if(c13){
  const previous=camera.position.clone();
  showC13Station(c13);
  expandRouteBounds([{lat:c13.lat,lng:c13.lon}]);
  setMode('walk',false,true);setAnchor(c13);
  enterBoardPoint({camera,character,point:toLocal(c13),previous,yaw:setYaw(),mode:'walk',colliders,bounds,notify});
  applyClean();finish();return true;
 }
 const c33=c33WalkEntry(search);
 if(c33){
  const previous=camera.position.clone();
  expandRouteBounds([{lat:c33.lat,lng:c33.lon}]);
  setMode('walk',false,true);setAnchor(c33);
  enterBoardPoint({camera,character,point:toLocal(c33),previous,yaw:setYaw(),mode:'walk',colliders,bounds,notify});
  applyClean();finish();return true;
 }
 if(params.get('cuadra')==='C32'){
  const entry=c32WalkEntry,previous=camera.position.clone();
  expandRouteBounds([{lat:entry.lat,lng:entry.lon}]);
  setMode('walk',false,true);setAnchor(entry);
  enterBoardPoint({camera,character,point:toLocal(entry),previous,yaw:setYaw(),mode:'walk',colliders,bounds,notify});
  applyClean();finish();return true;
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
export function ensureViewerSector(world,R){
 iluminarCalle(world,R,typeof location==='undefined'?null:new URLSearchParams(location.search));
 ajustarTerrenoC18(world);if(world.children.some(o=>o.name.startsWith('Sector Amalaya')))return;let template;world.traverse(o=>{if(!template&&o.geometry?.type==='ExtrudeGeometry'&&o.geometry.parameters.shapes?.getPoints)template=o});if(!template)throw Error('Round 01: sector source template missing');const sector=new (world.children.find(o=>o.name.startsWith('Bloque oriental')).constructor)();sector.name='Sector Amalaya · huellas OSM conservadas, alturas pendientes';sector.userData.catalog=[];for(const [i,id] of [499759728,499760720,1533334038].entries()){const way=R.osmContext?.elements.find(v=>v.type==='way'&&v.id===id&&v.tags?.building);if(!way||way.geometry.length<4)throw Error('Round 01: sector OSM source missing '+id);const pts=way.geometry.slice(0,-1).map(local),height=id===1533334038?8.5:6.2,shape=new R.Shape();shape.moveTo(pts[0].x,-pts[0].z);for(const p of pts.slice(1))shape.lineTo(p.x,-p.z);shape.closePath();const geometry=new template.geometry.constructor(shape,{depth:height,bevelEnabled:false});geometry.rotateX(-Math.PI/2);const mats=[R.createProceduralMaterial('#a49e90','concrete',{roughness:1}),R.createProceduralMaterial(['#b6aa94','#d2c5ae','#c3beae'][i],'stucco',{roughness:.98})];const body=new R.Mesh(geometry,mats);body.name='Huella OSM '+id+' · altura provisional, sin fachada restituida';body.position.y=.04;body.castShadow=body.receiveShadow=true;body.userData={osmWayId:id,footprintStatus:'OSM',heightStatus:'provisional',heightMeters:height};sector.add(body);sector.userData.catalog.push({wayId:id,footprintStatus:'OSM',heightStatus:'provisional',heightMeters:height});}world.add(sector);}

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
