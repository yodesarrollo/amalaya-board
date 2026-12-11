// Local graphic grading for 136/D3-12. Heights on the archived DEM are unmodified.
import {SHEET_PLANS} from './sheet-plan-data.js?v=9ae568697dde';

const footprint = SHEET_PLANS.find(plan => plan.id === 'D3-12').points;
const rim = 0.16;   // Model wall and parapet clearance in horizontal metres.
const fade = 0.80;  // Rejoin the original surface at this offset from the walls.
const twiceArea = footprint.reduce((a,[x,z],i) => {
  const [xx,zz] = footprint[(i+1)%footprint.length];
  return a+x*zz-xx*z;
},0);
const edges = footprint.map(([x,z],i)=>{
  const [xx,zz]=footprint[(i+1)%footprint.length];
  const dx=xx-x,dz=zz-z, length=Math.hypot(dx,dz);
  return p=>Math.sign(twiceArea)*(dz*(p[0]-x)-dx*(p[2]-z))/length;
});
const outsideDistance = p=>Math.max(...edges.map(edge=>edge(p)));

function split(poly, distance, offset) {
  const inside=[],outside=[];
  for (let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length];
    const da=distance(a)-offset,db=distance(b)-offset;
    if (da<=0) inside.push(a);
    if (da>=0) outside.push(a);
    if ((da<0 && db>0)||(db<0 && da>0)) {
      const fraction=da/(da-db), hit=a.map((v,j)=>v+(b[j]-v)*fraction);
      inside.push(hit);
      outside.push(hit);
    }
  }
  return [inside,outside];
}

export function ajustarTerrenoC18(world) {
  const names=[
    'Cerro de la Campana · superficie numérica Terrarium/INEGI calibrada a la cima OSM; malla original, sin textura',
    'Cerro de la Campana · malla radial desde contorno OSM; relieve aproximado, no DEM'
  ];
  const terrain=names.map(name=>world.getObjectByName(name)).find(Boolean);
  if (!terrain || terrain.userData.ajusteC18) return;
  const geometry=terrain.geometry;
  const position=geometry.getAttribute('position'), color=geometry.getAttribute('color');
  const xyz=Array.from(position.array), rgb=Array.from(color.array), faces=[], partitions=[];
  const bounds=[Math.min(...footprint.map(p=>p[0]))-2*fade,Math.max(...footprint.map(p=>p[0]))+2*fade,
                Math.min(...footprint.map(p=>p[1]))-2*fade,Math.max(...footprint.map(p=>p[1]))+2*fade];

  function appendPolygon(poly) {
    const indices=poly.map(p=>{
      const weight=Math.max(0,Math.min(1,(outsideDistance(p)-rim)/(fade-rim)));
      const i=xyz.length/3;
      xyz.push(p[0],p[1]*weight,p[2]); rgb.push(p[3],p[4],p[5]);
      return i;
    });
    for (let i=1;i+1<indices.length;i++) {
      const [a,b,c]=[poly[0],poly[i],poly[i+1]];
      if (Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))>1e-9)
        faces.push(indices[0],indices[i],indices[i+1]);
    }
  }
  for (let i=0;i<geometry.index.count;i+=3) {
    const ids=[geometry.index.getX(i),geometry.index.getX(i+1),geometry.index.getX(i+2)];
    if(ids.every(j=>position.getX(j)<bounds[0]) || ids.every(j=>position.getX(j)>bounds[1]) ||
       ids.every(j=>position.getZ(j)<bounds[2]) || ids.every(j=>position.getZ(j)>bounds[3])) {
      faces.push(...ids); continue;
    }
    const triangle=ids.map(j=>[position.getX(j),position.getY(j),position.getZ(j),color.getX(j),color.getY(j),color.getZ(j)]);
    let intersection=triangle;
    for (const distance of edges) intersection=split(intersection,distance,fade)[0];
    if (intersection.length<3) {faces.push(...ids);continue;}
    // Apply each line to EVERY piece. Both sides of a cut then have exactly
    // the same boundary vertices before heights change, including at corners.
    let pieces=[triangle];
    for (const offset of [fade,rim]) for (const distance of edges) {
      pieces=pieces.flatMap(poly=>split(poly,distance,offset).filter(side=>side.length>=3));
    }
    const first=faces.length/3;
    for(const poly of pieces) appendPolygon(poly);
    partitions.push([i/3,faces.length/3-first]);
  }
  if (!partitions.length) return;
  geometry.setAttribute('position',new position.constructor(xyz,3));
  geometry.setAttribute('color',new color.constructor(rgb,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  terrain.userData.ajusteC18={edificio:'D3-12',triangulosOriginalesAfectados:partitions.length,
    holgura:rim,transicion:fade,particiones:partitions};
}
