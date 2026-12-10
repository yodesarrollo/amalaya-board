// 47/B3-02, frente a Chihuahua, C23 R2. Fuente visual: R-002 P03/P04.
// Las posiciones sobre la arista norte son aproximadas. Se proyectaron
// las referencias de P03 usando rumbo 180°, campo horizontal de 90°,
// y el plano de la arista de inventario. La pose no está calibrada.
export const B302_FRONT_NAME = 'Planta física · B3-02 · fachada Chihuahua R4';

const sill = 0.12;
const openings = [
  { center: 10.45, width: 1.20, head: 3.25 },
  { center: 12.35, width: 1.85, head: 3.65, arch: true },
  { center: 20.05, width: 1.85, head: 3.20 },
  { center: 23.28, width: 1.55, head: 3.17 },
];
const returnOpenings = [
  { center: 2.70, width: 1.55, head: 3.18 },
  { center: 5.35, width: 1.45, head: 3.12 },
];

function closedShape(Shape, points) {
  const shape = new Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();
  return shape;
}

function openingShape(Shape,{center,width,head,arch}) {
  const left=center-width/2,right=center+width/2;
  if(!arch)return closedShape(Shape,[[left,sill],[left,head],[right,head],[right,sill]]);
  const radius=width/2,spring=head-radius,shape=new Shape();
  shape.moveTo(left,sill);shape.lineTo(right,sill);shape.lineTo(right,spring);
  shape.absarc(center,spring,radius,0,Math.PI,false);shape.closePath();
  return shape;
}

// Se conserva ExtrudeGeometry y su planta (incluido el hueco del patio).
// Sólo se retiran los dos triángulos del paño norte y se baja la orilla
// visual de cubierta que quedaba delante de la cornisa escalonada.
function removeFacadeFaces(owner, edges) {
  const geometry = owner.geometry.clone();
  const vertices = geometry.getAttribute('position');
  const onEdge=(index,[a,b])=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const x=vertices.getX(index),z=vertices.getZ(index);
    const cross=Math.abs((x-a[0])*dz-(z-a[1])*dx)/length;
    const dot=((x-a[0])*dx+(z-a[1])*dz)/(length*length);
    return cross<0.002&&dot>-0.001&&dot<1.001;
  };
  let replaced = 0;
  if (geometry.index || !Number.isFinite(owner.userData.heightMeters)) throw Error('B3-02: unexpected courtyard geometry');

  for (let i = 0; i < vertices.count; i += 3) {
    const face = [i, i + 1, i + 2];
    if (edges.some(edge=>face.every(index=>onEdge(index,edge)))) {
      const [x, y, z] = [vertices.getX(i), vertices.getY(i), vertices.getZ(i)];
      vertices.setXYZ(i + 1, x, y, z);
      vertices.setXYZ(i + 2, x, y, z);
      replaced++;
    }
  }
  if (replaced !== edges.length*2) throw Error('B3-02: observed facade edges did not match inventory');
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

// Pliega sólo la franja frontal de la cara superior. La proyección horizontal
// de cada triángulo se conserva: cambia la sección del remate, no la superficie
// cubierta ni el hueco del patio.
function foldRoofBehindProfile(owner, front, sections, setback=7) {
  const geometry=owner.geometry,positions=geometry.getAttribute('position');
  if(geometry.index)throw Error('B3-02: folded roof expects non-indexed geometry');
  const interpolate=(a,b,t)=>({o:a.o.clone().lerp(b.o,t),f:a.f.clone().lerp(b.f,t)});
  const clip=(poly,measure,keepPositive)=>{
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=measure(a),db=measure(b);
      const ina=keepPositive?da>=-1e-7:da<=1e-7,inb=keepPositive?db>=-1e-7:db<=1e-7;
      if(ina)out.push(a);
      if(ina!==inb)out.push(interpolate(a,b,da/(da-db)));
    }
    return out;
  };
  const emit=(poly,transform=p=>p.o)=>{
    if(poly.length<3)return;
    for(let i=1;i<poly.length-1;i++)for(const p of [poly[0],poly[i],poly[i+1]]){
      const q=transform(p);out.push(q.x,q.y,q.z);
    }
  };
  const out=[],roofY=owner.userData.heightMeters;
  owner.updateMatrixWorld(true);front.updateMatrixWorld(true);
  for(let i=0;i<positions.count;i+=3){
    const tri=[0,1,2].map(j=>{
      const o=owner.position.clone().fromBufferAttribute(positions,i+j),f=o.clone();
      owner.localToWorld(f);front.worldToLocal(f);return {o,f};
    });
    if(!tri.every(p=>Math.abs(p.f.y-roofY)<.002)){emit(tri);continue;}
    emit(clip(tri,p=>p.f.z-setback,true));
    for(const [sectionIndex,[start,end,height]] of sections.entries()){
      let part=clip(tri,p=>p.f.z-setback,false);
      if(sectionIndex>0)part=clip(part,p=>p.f.x-start,true);
      if(sectionIndex<sections.length-1)part=clip(part,p=>p.f.x-end,false);
      emit(part,p=>{
        const q=p.f.clone(),t=Math.max(0,Math.min(1,q.z/setback));
        q.y=height+(roofY-height)*t;
        front.localToWorld(q);owner.worldToLocal(q);return q;
      });
    }
  }
  // Cierra los tres saltos entre tramos hasta que convergen con la cubierta.
  for(let i=0;i<sections.length-1;i++){
    const x=sections[i][1],a=sections[i][2],b=sections[i+1][2];
    const points=[[x,a,0],[x,b,0],[x,roofY,setback]].map(([px,py,pz])=>{
      const q=owner.position.clone().set(px,py,pz);front.localToWorld(q);owner.worldToLocal(q);return q;
    });
    for(const q of points)out.push(q.x,q.y,q.z);
  }
  const rebuilt=geometry.clone(),Attribute=positions.constructor;
  rebuilt.setIndex(null);rebuilt.setAttribute('position',new Attribute(new Float32Array(out),3));
  for(const name of Object.keys(rebuilt.attributes))if(name!=='position')rebuilt.deleteAttribute(name);
  rebuilt.clearGroups();rebuilt.computeVertexNormals();rebuilt.computeBoundingBox();rebuilt.computeBoundingSphere();
  return rebuilt;
}

export function applyB302Front({ Shape, Extrude, Box, Mesh, Group }, world) {
  const existing = world.getObjectByName(B302_FRONT_NAME);
  if (existing) return existing;
  const owner = world.getObjectByName('Planta física · B3-02');
  const plan = owner?.userData.fittedPlan;
  if (plan?.holes?.length !== 1) throw Error('B3-02: courtyard must remain open');
  const frontage = plan.points.filter(([, z]) => z < -37).sort((a, b) => a[0] - b[0]);
  if (frontage.length !== 2) throw Error('B3-02: Chihuahua endpoints changed');
  const [west, east] = frontage;
  const dx = east[0] - west[0];
  const dz = east[1] - west[1];
  const length = Math.hypot(dx, dz);
  if (length < 30 || length > 32) throw Error('B3-02: inventory edge changed');
  const westIndex=plan.points.findIndex(([x,z])=>Math.hypot(x-west[0],z-west[1])<.01);
  const neighbours=[plan.points[(westIndex-1+plan.points.length)%plan.points.length],plan.points[(westIndex+1)%plan.points.length]];
  const returnEnd=neighbours.find(point=>Math.hypot(point[0]-east[0],point[1]-east[1])>.1&&point[1]>west[1]);
  if(!returnEnd)throw Error('B3-02: return edge changed');
  const returnLength=Math.hypot(returnEnd[0]-west[0],returnEnd[1]-west[1]);

  const front = new Group();
  front.name = B302_FRONT_NAME;
  front.position.set(west[0], owner.position.y, west[1]);
  front.rotation.y = -Math.atan2(dz, dx);
  front.userData.buildingId = 'B3-02';
  front.userData.heightStatus = 'visual estimate, unmeasured';
  const returnFront=new Group();
  returnFront.name='Planta física · B3-02 · retorno callejón R4';
  returnFront.position.set(west[0],owner.position.y,west[1]);
  returnFront.rotation.y=-Math.atan2(returnEnd[1]-west[1],returnEnd[0]-west[0]);
  returnFront.userData={buildingId:'B3-02',heightStatus:'visual estimate, unmeasured'};

  // La cubierta de 47 es una superficie física delgada. Se clona su material
  // sólo para este dueño y se habilita el reverso: los rayos que llegan desde
  // el callejón deben encontrar el intradós, sin alterar otros edificios.
  const ownerMaterials=(Array.isArray(owner.material)?owner.material:[owner.material]).map(source=>{
    const clone=source.clone();clone.side=2;return clone;
  });
  owner.material=Array.isArray(owner.material)?ownerMaterials:ownerMaterials[0];
  const template = ownerMaterials[0];
  const material = color => {
    const clone = template.clone();
    for (const key of Object.keys(clone)) if (clone[key]?.isTexture) clone[key] = null;
    clone.color.set(color);
    clone.side = 2;
    return clone;
  };
  const plaster = material('#ddc5b6');
  const stone = material('#a67e5c');
  const plinth = material('#9b8370');
  const steel = material('#352e2e');
  const recess = material('#4c5454');
  const mesh = (geometry, mat, name, parent=front) => {
    const child = new Mesh(geometry, mat);
    child.name = 'B3-02 · ' + name;
    child.castShadow = child.receiveShadow = true;
    child.userData.liteStructural = true;
    parent.add(child);
    return child;
  };
  const block = (x, y, z, width, height, depth, mat, name, parent=front) => {
    const element = mesh(new Box(width, height, depth), mat, name, parent);
    element.position.set(x, y, z);
    return element;
  };
  // El frente recupera la proporción observada en P03. El remate inclinado
  // enlaza por detrás con la cubierta a y=6.25 para que ésta no forme una
  // banda contra el cielo, sin alterar una sola cara del techo o del patio.
  const sections = [
    [0, 19.4, 5.65],
    [19.4, 21.1, 5.12],
    [21.1, 23.2, 4.83],
    [23.2, length, 5.16],
  ];
  const profile = [[0, 0], [length, 0], ...sections.toReversed()
    .flatMap(([start, end, height]) => [[end, height], [start, height]])];
  const facade = closedShape(Shape, profile);
  for (const opening of openings) facade.holes.push(openingShape(Shape,opening));
  mesh(new Extrude(facade, { depth: 0.24, bevelEnabled: false }), plaster, 'paño Chihuahua con cuatro vanos').position.z = 0.12;

  for (const [start, end, height] of sections) {
    block((start + end) / 2, height, 0.12, end - start, 0.16, 0.24, stone, 'cornisa escalonada');
  }
  let plinthStart = 0;
  for (const { center, width, head, arch } of openings) {
    const left = center - width / 2;
    const right = center + width / 2;
    block((plinthStart + left) / 2, 0.34, 0.10, left - plinthStart, 0.68, 0.12, plinth, 'zócalo');
    plinthStart = right;

    const jambHeight = head - sill;
    for (const x of [left - 0.08, right + 0.08]) {
      block(x, (head + sill) / 2, 0.10, 0.16, jambHeight, 0.13, stone, 'jamba');
    }
    if(!arch)block(center, head + 0.09, 0.10, width + 0.32, 0.18, 0.13, stone, 'dintel');
    else{
      const trim=openingShape(Shape,{center,width:width+.28,head:head+.14,arch:true});
      trim.holes.push(openingShape(Shape,{center,width,head,arch:true}));
      mesh(new Extrude(trim,{depth:.13,bevelEnabled:false}),stone,'moldura de arco').position.z=.04;
    }
    block(center, (head + sill) / 2, 0.59, width, jambHeight, 0.08, recess, 'fondo neutro estimado');

    const bars = Math.ceil(width / 0.22);
    const barTop=arch?head-width/2:head;
    for (let i = 0; i <= bars; i++) {
      block(left + i * width / bars, (barTop + sill) / 2, 0.10, 0.06, barTop-sill, 0.08, steel, 'barrote');
    }
    for (const height of [sill, sill + (barTop-sill) * 0.40, sill + (barTop-sill) * 0.65, barTop]) {
      block(center, height, 0.10, width, 0.06, 0.08, steel, 'travesaño');
    }
  }
  block((plinthStart + length) / 2, 0.34, 0.10, length - plinthStart, 0.68, 0.12, plinth, 'zócalo');

  // El retorno se despieza en rectángulos alrededor de los huecos. Evita que
  // la cuantización de 5 cm del BIN vuelva a tender triángulos sobre ellos.
  // El descenso observado se limita a los primeros 0.35 m de la esquina. El
  // paño sube enseguida al borde real de la cubierta plegada y lo acompaña
  // hasta la cota nominal: se conserva P04 sin abrir 24.33 m de claraboya.
  const returnRoofRun=7,returnRoofEnd=owner.userData.heightMeters;
  const roofAt=x=>sections[0][2]+(returnRoofEnd-sections[0][2])*Math.min(1,x/returnRoofRun);
  const returnProfile=closedShape(Shape,[[0,0],[returnLength,0],[returnLength,returnRoofEnd],[returnRoofRun,returnRoofEnd],[.65,roofAt(.65)],[.35,5.30],[0,5.30]]);
  for(const opening of returnOpenings)returnProfile.holes.push(openingShape(Shape,opening));
  mesh(new Extrude(returnProfile,{depth:.24,bevelEnabled:false}),plaster,'paño retorno cerrado hasta cubierta',returnFront).position.z=.12;
  block(returnLength/2,5.10,.12,returnLength,.18,.24,stone,'cornisa retorno descendente',returnFront);
  block(.14,2.65,.10,.28,5.30,.14,stone,'pilastra esquina',returnFront);
  let returnPlinth=0;
  for(const {center,width,head} of returnOpenings){
    const left=center-width/2,right=center+width/2,jambHeight=head-sill;
    block((returnPlinth+left)/2,.34,.10,left-returnPlinth,.68,.12,plinth,'zócalo retorno',returnFront);
    returnPlinth=right;
    for(const x of [left-.08,right+.08])block(x,(head+sill)/2,.10,.16,jambHeight,.13,stone,'jamba retorno',returnFront);
    block(center,head+.09,.10,width+.32,.18,.13,stone,'dintel retorno',returnFront);
    // En este paño el exterior está en +z. El fondo queda detrás de la cara
    // interior y el acero apenas delante de la cara exterior z=.36; así la
    // proyección oblicua P04 permanece dentro de los huecos también en BIN.
    block(center,(head+sill)/2,.05,width,jambHeight,.08,recess,'fondo retorno estimado',returnFront);
    const bars=Math.ceil(width/.22);
    for(let i=0;i<=bars;i++){
      const bar=block(left+i*width/bars,(head+sill)/2,.40,.10,jambHeight,.10,steel,'barrote retorno',returnFront);
      bar.material=Array(6).fill(steel); // BoxGeometry etiqueta seis caras.
    }
    for(const y of [sill,sill+jambHeight*.42,sill+jambHeight*.68,head]){
      const rail=block(center,y,.40,width,.10,.10,steel,'travesaño retorno',returnFront);
      rail.material=Array(6).fill(steel);
    }
  }
  block((returnPlinth+returnLength)/2,.34,.10,returnLength-returnPlinth,.68,.12,plinth,'zócalo retorno',returnFront);

  const previous = owner.geometry;
  owner.geometry = removeFacadeFaces(owner, [[west,east],[west,returnEnd]]);
  previous.dispose();
  world.add(front,returnFront);
  const unfolded=owner.geometry;
  owner.geometry=foldRoofBehindProfile(owner,front,sections);
  owner.userData.frontageId='B3-02-R7-remate';
  unfolded.dispose();
  return front;
}
