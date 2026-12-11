import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3} from 'three';
import {enterBoardPoint,shouldBuildOsmContextMass,c13WalkStation} from '../public/levantamiento/sector-visor.js';
import {createCollisionIndex,blocked,moveSafely} from '../public/levantamiento/walk-navigation.js';
import {createWorld} from '../public/levantamiento/world.js';
import {C13_80} from '../public/levantamiento/c13-80-data.js';
const oldFetch=globalThis.fetch;let world;try{globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile('public/levantamiento/'+url))});world=await createWorld('',undefined,'pilot',{overview:true});}finally{globalThis.fetch=oldFetch;}
const colliders=world.userData.navigationColliders,index=createCollisionIndex(colliders),point={x:(-110.9556997+110.9547151)*97200,z:(29.076115-29.0751079)*110950},camera={position:new Vector3(point.x,1.74,point.z)},previous=new Vector3(0,1.74,0),messages=[];
assert(blocked(index,{...point,y:.08}),'P111 se encuentra en colisión real de D1-09');
enterBoardPoint({camera,character:null,point,previous,yaw:0,mode:'walk',colliders,notify:x=>messages.push(x)});
const position={x:camera.position.x,y:.08,z:camera.position.z};assert(!blocked(index,position));assert(Math.hypot(position.x-point.x,position.z-point.z)>0.1);assert(messages.at(-1).includes('referencia fotográfica'));assert.notDeepEqual(moveSafely(index,position,1,0),position,'El punto permite caminar');
camera.position.set(point.x,8,point.z);enterBoardPoint({camera,character:null,point,previous,yaw:0,mode:'fly',colliders,notify:()=>{}});assert.equal(camera.position.x,point.x);assert.equal(camera.position.z,point.z);
let flightCalls=0;enterBoardPoint({camera,character:{enter:()=>flightCalls++},point,previous,yaw:0,mode:'fly',colliders,notify:()=>{}});assert.equal(flightCalls,0,'El vuelo no ajusta personaje ni cámara');
let actorPoint;camera.position.set(point.x,1.74,point.z);enterBoardPoint({camera,character:{enter:p=>{actorPoint=p.clone()}},point,previous,yaw:0,mode:'walk',colliders,notify:()=>{}});assert(actorPoint&&!blocked(index,actorPoint),'El personaje entra en posición libre');
console.log('P111: entrada caminable, referencia intacta en vuelo, aviso y personaje sincronizado.');

const {C04_WALK_START:h02}=await import('./preparar-navegacion.mjs');
const revision=JSON.parse(await readFile('public/levantamiento/evidence/paramento-ronda2-20261008/revision.json','utf8'));
assert.deepEqual([h02.id,h02.lat,h02.lon,h02.headingDegrees],revision.cameras.find(([id])=>id==='H02').slice(0,4));
const hidalgo={x:(h02.lon+110.9547151)*97200,z:(29.076115-h02.lat)*110950};
camera.position.set(hidalgo.x,1.74,hidalgo.z);
enterBoardPoint({camera,point:hidalgo,previous,yaw:-h02.headingDegrees*Math.PI/180,mode:'walk',colliders,notify:()=>{}});
const start={x:camera.position.x,y:.08,z:camera.position.z};
assert(Math.hypot(start.x-hidalgo.x,start.z-hidalgo.z)<2,'La entrada debe permanecer junto al punto de Hidalgo');
assert(!blocked(index,start),'La entrada de C04 debe quedar fuera de colisión');
assert(moveSafely(index,start,0,2).z>=start.z+1.9,'El punto de Hidalgo deja avanzar hacia los frentes');
console.log('C04: ancla H02 intacta, entrada de Hidalgo libre y paso hacia el sur.');

const routes=JSON.parse(await readFile('public/recorrido/rutas.json','utf8')).rutas;
const obregonRoute=routes.find(r=>r.id==='R-001');
const p05=obregonRoute.puntos.find(p=>p.orden===5);
const p06=obregonRoute.puntos.find(p=>p.orden===6);
assert.deepEqual([p05.id,p05.lat,p05.lng],['133OIriRrcYkbV0Y2VCPng',29.0759512,-110.9546564]);
const obregon={x:(p05.lng+110.9547151)*97200,y:.08,z:(29.076115-p05.lat)*110950};
camera.position.set(obregon.x,1.74,obregon.z);
enterBoardPoint({camera,point:obregon,previous,yaw:0,mode:'walk',colliders,notify:()=>{}});
assert.deepEqual([camera.position.x,camera.position.z],[obregon.x,obregon.z]);
const dx=(p06.lng-p05.lng)*97200,dz=(p05.lat-p06.lat)*110950,distance=Math.hypot(dx,dz);
for(const step of [-2,2]){
 const next=moveSafely(index,obregon,step*dx/distance,step*dz/distance);
 assert(Math.hypot(next.x-obregon.x-step*dx/distance,next.z-obregon.z-step*dz/distance)<.001);
}
console.log('C20: punto R-001/P05 y marcha sobre el eje de Obregón en ambos sentidos.');

const p03=routes.find(r=>r.id==='R-003').puntos.find(p=>p.orden===3);
assert.deepEqual([p03.id,p03.lat,p03.lng],['2MNg6Xk9_yV3lqEALqRg4Q',29.0771196,-110.9542297]);
const serdan={x:(p03.lng+110.9547151)*97200,z:(29.076115-p03.lat)*110950};
camera.position.set(serdan.x,1.74,serdan.z);
enterBoardPoint({camera,point:serdan,previous,yaw:0,mode:'walk',colliders,notify:()=>{}});
const entrada={x:camera.position.x,y:.08,z:camera.position.z};
assert.deepEqual([entrada.x,entrada.z],[serdan.x,serdan.z]);
for(const dz of [-2,2])assert(Math.abs(moveSafely(index,entrada,0,dz).z-entrada.z-dz)<.001);
console.log('C30: inicio exacto en R-003/P03 y avance libre de dos metros por sentido.');

// Two photographed bank entrances on the same Serdán edge; the middle stays solid.
const {CUADRA_DETAILS}=await import('../public/levantamiento/cuadra-detail-data.js');
const bank=CUADRA_DETAILS.find(k=>k.block==='C30').buildings.find(b=>b.id==='CH-YG-BBVA');
const [a,b]=bank.points,length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
const bankPoint=(along,depth)=>({x:a[0]+ux*along+uz*depth,y:.08,z:a[1]+uz*along-ux*depth});
const bays=bank.facades.find(f=>f.edge===0).bays.filter(v=>v.walkInRecess);
assert.equal(bays.length,2);
for(const bay of bays){
 assert(!blocked(index,bankPoint(bay.x,.40)),'Vestíbulo libre al frente del vidrio');
 assert(blocked(index,bankPoint(bay.x,bay.recess+.35)),'La masa cierra detrás del vidrio');
}
assert(blocked(index,bankPoint(22,.40)),'El paño central conserva su colisión');
console.log('C30: dos accesos de Serdán abren hasta el vidrio. El muro entre ambos conserva su masa.');

// R-003/P04–P05 grazed the padded box of a second OSM extrusion in the walking viewer.
const streetPoint={x:52.43208,y:.08,z:-74.74948};
assert.equal(shouldBuildOsmContextMass(499760720),false);
assert.equal(blocked(index,streetPoint),false,'R-003/P04–P05 debe quedar libre');
const shopIndex=createCollisionIndex(colliders.filter(c=>c.buildingId==='CH-GA-OXXO'));
assert(blocked(shopIndex,{x:63.8,y:.08,z:-90.97}),'El interior de 65 conserva su propia colisión');
console.log('R-003/P04–P05 libre; el dueño de 65 conserva su colisión interior.');

const c28Cameras=JSON.parse(await readFile('public/levantamiento/evidence/C28/20261110-modelado/camaras.json'));
const c28Point=(lat,lng)=>({x:(lng+110.9547151)*97200,y:.08,z:(29.076115-lat)*110950});
const c28Camera=name=>{
 const [,lat,lng]=c28Cameras.find(c=>c[0]===name);
 return c28Point(lat,lng);
};
const c28Start=c28Camera('foto-r001-14'),c28North=c28Camera('foto-r002-1');
for(const [route,order,pano,expected] of [
 ['R-001',14,'ywXPe_aoOm7HUa9l5NTdfg',c28Start],['R-002',1,'TMvGKzSUcJSVhkTRRxjHIA',c28North],
]){
 const p=routes.find(r=>r.id===route).puntos.find(p=>p.orden===order);
 assert.equal(p.id,pano);
 assert.deepEqual(c28Point(p.lat,p.lng),expected);
 assert(!blocked(index,expected),'La estación de C28 debe quedar libre');
}
function testC28Path(points){
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],end=moveSafely(index,a,b.x-a.x,b.z-a.z);
  assert(Math.hypot(end.x-b.x,end.z-b.z)<.001,'La caminata de C28 debe completar cada tramo');
 }
}
// Los dos puntos intermedios son de prueba. El segmento recto entre fotos toca EB-SE.
const c28East=p=>({...p,x:p.x+5});
const c28Path=[c28Camera('obregon'),c28Start,c28East(c28Start),c28East(c28North),c28North];
testC28Path(c28Path);
testC28Path(c28Path.toReversed());
console.log('C28: P14 y P01 libres. Trayecto de prueba transitable frente a Obregón y por Abasolo.');

// The C11 card uses the documented panorama south of building 89 on Bavispe.
const {C11_WALK_START:bavispe}=await import('./preparar-navegacion.mjs');
const cameras89=JSON.parse(await readFile('public/levantamiento/evidence/D1-12/20261110-modelado/camaras.json'));
const photo89=cameras89.find(([id])=>id==='foto-streetview');
assert.deepEqual([bavispe.lat,bavispe.lon,bavispe.headingDegrees],photo89.slice(1,4));
const bavispePoint={x:(bavispe.lon+110.9547151)*97200,y:.08,z:(29.076115-bavispe.lat)*110950};
camera.position.set(bavispePoint.x,1.74,bavispePoint.z);
enterBoardPoint({camera,point:bavispePoint,previous,yaw:0,mode:'walk',colliders,notify:()=>{}});
assert.deepEqual([camera.position.x,camera.position.z],[bavispePoint.x,bavispePoint.z]);
assert(!blocked(index,bavispePoint),'Bavispe: entrada exterior libre');
for(const dx of [-2,2]){
 const next=moveSafely(index,bavispePoint,dx,0);
 assert(Math.abs(next.x-bavispePoint.x-dx)<.001,'Bavispe: dos metros libres por sentido');
}
console.log('C11: cámara histórica del 89 en Bavispe y dos metros de marcha en ambos sentidos.');

// Both C12 building links use their attributed north photo and allow a real step.
const {c12WalkStart}=await import('../public/levantamiento/sector-visor.js');
for (const id of ['D1-03','D1-04']) {
 const params=new URLSearchParams({cuadra:'C12',edificio:id});
 const entry=c12WalkStart(params), file='public/levantamiento/evidence/'+id+'/20261028-calidad-r2.json';
 const reference=JSON.parse(await readFile(file)).sources.find(source=>source.side==='norte');
 assert.deepEqual([entry.id,entry.lat,entry.lon,entry.headingDegrees],[id,...reference.camera,reference.heading]);
 const origin={x:(entry.lon+110.9547151)*97200,y:.08,z:(29.076115-entry.lat)*110950};
 camera.position.set(origin.x,1.74,origin.z);
 enterBoardPoint({camera,character:null,point:origin,previous,yaw:-entry.headingDegrees*Math.PI/180,
  mode:'walk',colliders,notify:()=>{}});
 const start={x:camera.position.x,y:.08,z:camera.position.z};
 assert(!blocked(index,start));
 const radians=entry.headingDegrees*Math.PI/180;
 const next=moveSafely(index,start,Math.sin(radians),-Math.cos(radians));
 assert(Math.hypot(next.x-start.x,next.z-start.z)>.99,id+' debe permitir avanzar un metro');
 console.log(JSON.stringify({id,origin,start,driftM:Math.hypot(start.x-origin.x,start.z-origin.z),next}));
}
assert.equal(c12WalkStart(new URLSearchParams('cuadra=C12')).id,'D1-03');
assert.equal(c12WalkStart(new URLSearchParams('cuadra=C12&edificio=D1-05')),null);
assert.equal(c12WalkStart(new URLSearchParams('cuadra=C13&edificio=D1-04')),null);

// All three exact C13 links must land in the street with room to move along the facade.
const {points:westPlan,facades}=C13_80.buildings[0].sections[0];
const [westA,westB]=westPlan;
const westLength=Math.hypot(westB[0]-westA[0],westB[1]-westA[1]);
const westDoor=facades[0].bays[0];
const westTargets=[westDoor.x-westDoor.w/2,westDoor.x+westDoor.w/2,westLength/2]
 .map(d=>westA.map((v,i)=>v+(westB[i]-v)*d/westLength));
const c13Targets={'D1-05':[[-221.498,154.854]],'D1-06':[[-198.1645,184.1085]],'D1-07':westTargets};
for (const [id,targets] of Object.entries(c13Targets)) {
 const station=c13WalkStation('?cuadra=C13&edificio='+id);
 assert.equal(station.id,id);
 const point={x:(station.lon+110.9547151)*97200,y:.08,z:(29.076115-station.lat)*110950};
 const azimuth=station.headingDegrees*Math.PI/180;
 const halfView=Math.atan(Math.tan(63*Math.PI/360)*440/956);
 for(const [x,z] of targets){
  const error=Math.atan2(x-point.x,point.z-z)-azimuth;
  assert(Math.abs(Math.atan2(Math.sin(error),Math.cos(error)))<halfView,
   id+' debe encuadrar '+(id==='D1-07'?'ambas jambas y la cumbrera':'el centro de la fachada')+' en 440 × 956');
 }
 assert(!blocked(index,point),id+' debe llegar a un punto libre');
 for (const step of [-2,2]) {
  const dx=step*Math.cos(azimuth),dz=step*Math.sin(azimuth);
  const end=moveSafely(index,point,dx,dz);
  assert(Math.hypot(end.x-point.x-dx,end.z-point.z-dz)<.001,id+' debe permitir dos metros de marcha lateral');
 }
 console.log('C13 · '+id+' · entrada libre; dos metros de paso lateral en cada sentido');
}
assert.equal(c13WalkStation('?cuadra=C13&edificio=D1-08'),null);
assert.equal(c13WalkStation('?cuadra=C30&edificio=D1-05'),null);
